import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const FIREBASE_PROJECT_ID = 'klorix-tech';
const FIRESTORE_DB_ID = 'ai-studio-5d16b6b5-c9c7-4063-9e97-75fec0416d6b';
const PRIMARY_ADMIN_EMAIL = 'klorixtech@gmail.com';
const MAX_FREE_AI_USES = 3;
const GOOGLE_CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '512kb' }));

// ---------- FIREBASE ID TOKEN CRYPTOGRAPHIC VERIFICATION (ZERO IAM REQUIRED) ----------
let cachedCerts: Record<string, string> = {};
let certsExpireAt = 0;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpireAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(GOOGLE_CERTS_URL);
  if (!resp.ok) {
    throw new Error('Could not fetch Google Auth certificates.');
  }
  const cc = resp.headers.get('cache-control') || '';
  const match = cc.match(/max-age=(\d+)/i);
  const maxAgeSec = match ? Math.max(60, Number(match[1])) : 3600;
  cachedCerts = (await resp.json()) as Record<string, string>;
  certsExpireAt = now + maxAgeSec * 1000;
  return cachedCerts;
}

function base64UrlToBuffer(str: string): Buffer {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  name: string;
  idToken: string;
}

async function verifyFirebaseIdToken(authHeader: string | undefined): Promise<VerifiedFirebaseUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;

  try {
    const [rawHeader, rawPayload, rawSig] = parts;
    const header = JSON.parse(base64UrlToBuffer(rawHeader).toString('utf8')) as { alg?: string; kid?: string };
    const payload = JSON.parse(base64UrlToBuffer(rawPayload).toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    if (header.alg !== 'RS256' || !header.kid) return null;
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp <= nowSec) return null;
    if (!payload.iat || payload.iat > nowSec + 300) return null;
    if (!payload.sub || typeof payload.sub !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(payload.sub)) return null;
    if (!payload.email || payload.email_verified !== true) return null;

    const certs = await getGooglePublicCerts();
    const certPem = certs[header.kid];
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${rawHeader}.${rawPayload}`);
    verifier.end();
    const sigBuf = base64UrlToBuffer(rawSig);
    if (!verifier.verify(certPem, sigBuf)) return null;

    return {
      uid: payload.sub,
      email: String(payload.email).toLowerCase(),
      name: String(payload.name || ''),
      idToken,
    };
  } catch {
    return null;
  }
}

// ---------- FIRESTORE REST QUOTA HELPERS (PERSISTENT 3-USE LIMIT PER GMAIL) ----------
const FIRESTORE_DOC_BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DB_ID}/documents`;
const inFlightUsers = new Set<string>();
const memoryFallbackUsage = new Map<string, number>();

interface UsageRecord {
  exists: boolean;
  usedCount: number;
  maxUses: number;
}

async function readUserAiQuota(user: VerifiedFirebaseUser): Promise<UsageRecord | null> {
  try {
    const url = `${FIRESTORE_DOC_BASE}/aiCvUsage/${encodeURIComponent(user.uid)}`;
    const resp = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${user.idToken}` },
    });
    if (resp.status === 404) {
      return { exists: false, usedCount: 0, maxUses: MAX_FREE_AI_USES };
    }
    if (!resp.ok) return null;
    const doc = (await resp.json()) as {
      fields?: {
        usedCount?: { integerValue?: string; doubleValue?: number };
        maxUses?: { integerValue?: string; doubleValue?: number };
      };
    };
    const usedRaw = doc.fields?.usedCount?.integerValue ?? doc.fields?.usedCount?.doubleValue ?? 0;
    const maxRaw = doc.fields?.maxUses?.integerValue ?? doc.fields?.maxUses?.doubleValue ?? MAX_FREE_AI_USES;
    return {
      exists: true,
      usedCount: Math.max(0, Number(usedRaw) || 0),
      maxUses: Math.max(1, Number(maxRaw) || MAX_FREE_AI_USES),
    };
  } catch {
    return null;
  }
}

async function persistUserAiQuota(user: VerifiedFirebaseUser, nextCount: number, maxUses: number): Promise<boolean> {
  try {
    const docPath = `projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DB_ID}/documents/aiCvUsage/${encodeURIComponent(user.uid)}`;
    const commitUrl = `${FIRESTORE_DOC_BASE}:commit`;
    const body = {
      writes: [
        {
          update: {
            name: docPath,
            fields: {
              uid: { stringValue: user.uid },
              email: { stringValue: user.email.slice(0, 160) },
              usedCount: { integerValue: String(nextCount) },
              maxUses: { integerValue: String(maxUses) },
            },
          },
          updateTransforms: [
            { fieldPath: 'lastUsedAt', setToServerValue: 'REQUEST_TIME' },
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ],
    };
    const resp = await fetch(commitUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${user.idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

// ---------- GEMINI AI CV STRUCTURED PARSER ----------
function createGeminiClient(): GoogleGenAI | null {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const CV_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING, description: 'Full name of the candidate.' },
    title: { type: Type.STRING, description: 'Professional job title, headline, or academic designation.' },
    phone: { type: Type.STRING, description: 'Phone or mobile number.' },
    email: { type: Type.STRING, description: 'Email address.' },
    address: { type: Type.STRING, description: 'Full street/city/country address.' },
    web: { type: Type.STRING, description: 'Website, portfolio, LinkedIn, or GitHub URL.' },
    about: { type: Type.STRING, description: 'Concise 2-3 sentence ATS-ready Professional Summary.' },
    core: {
      type: Type.ARRAY,
      description: 'List of 4-8 core professional skills or competencies.',
      items: {
        type: Type.OBJECT,
        properties: { n: { type: Type.STRING } },
        required: ['n'],
      },
    },
    projects: {
      type: Type.ARRAY,
      description: 'Academic or professional projects with newline-separated bullet points in d.',
      items: {
        type: Type.OBJECT,
        properties: {
          n: { type: Type.STRING, description: 'Project title.' },
          d: { type: Type.STRING, description: '2-3 concise impact bullet lines separated by newline.' },
        },
        required: ['n', 'd'],
      },
    },
    tech: {
      type: Type.ARRAY,
      description: 'Technical & software skill categories.',
      items: {
        type: Type.OBJECT,
        properties: {
          n: { type: Type.STRING, description: 'Category name (e.g. Office Applications, Design Tools).' },
          d: { type: Type.STRING, description: 'Comma-separated tools/technologies.' },
        },
        required: ['n', 'd'],
      },
    },
    edu: {
      type: Type.ARRAY,
      description: 'Education entries ordered newest first.',
      items: {
        type: Type.OBJECT,
        properties: {
          deg: { type: Type.STRING, description: 'Degree or exam name.' },
          inst: { type: Type.STRING, description: 'University, college, or school name.' },
          period: { type: Type.STRING, description: 'Passing year or duration.' },
          note: { type: Type.STRING, description: 'CGPA, GPA, or honors.' },
        },
        required: ['deg', 'inst', 'period', 'note'],
      },
    },
    exp: {
      type: Type.ARRAY,
      description: 'Work or internship experience ordered newest first.',
      items: {
        type: Type.OBJECT,
        properties: {
          role: { type: Type.STRING, description: 'Job title or role.' },
          org: { type: Type.STRING, description: 'Company or organization name.' },
          period: { type: Type.STRING, description: 'Duration (e.g. 2023 - Present).' },
          desc: { type: Type.STRING, description: 'Key achievements separated by newline.' },
        },
        required: ['role', 'org', 'period', 'desc'],
      },
    },
    skills: {
      type: Type.ARRAY,
      description: 'Optional skills with proficiency percentage 50-100.',
      items: {
        type: Type.OBJECT,
        properties: {
          n: { type: Type.STRING },
          l: { type: Type.INTEGER },
        },
        required: ['n', 'l'],
      },
    },
    langs: {
      type: Type.ARRAY,
      description: 'Languages known and proficiency level.',
      items: {
        type: Type.OBJECT,
        properties: {
          n: { type: Type.STRING },
          l: { type: Type.STRING },
        },
        required: ['n', 'l'],
      },
    },
    certs: {
      type: Type.ARRAY,
      description: 'Certifications, courses, or trainings.',
      items: {
        type: Type.OBJECT,
        properties: { n: { type: Type.STRING } },
        required: ['n'],
      },
    },
    refs: {
      type: Type.ARRAY,
      description: 'References with name and designation/contact.',
      items: {
        type: Type.OBJECT,
        properties: {
          n: { type: Type.STRING },
          t: { type: Type.STRING },
        },
        required: ['n', 't'],
      },
    },
  },
  required: ['name', 'title', 'phone', 'email', 'address', 'web', 'about', 'core', 'projects', 'tech', 'edu', 'exp', 'skills', 'langs', 'certs', 'refs'],
};

function cleanStr(v: unknown, max = 300): string {
  return String(v ?? '').trim().slice(0, max);
}

function sanitizeParsedCv(raw: Record<string, unknown>) {
  const arr = (val: unknown) => (Array.isArray(val) ? val : []);
  return {
    name: cleanStr(raw.name, 100),
    title: cleanStr(raw.title, 120),
    phone: cleanStr(raw.phone, 50),
    email: cleanStr(raw.email, 140),
    address: cleanStr(raw.address, 260),
    web: cleanStr(raw.web, 220),
    about: cleanStr(raw.about, 900),
    core: arr(raw.core)
      .slice(0, 12)
      .map((o: any) => ({ n: cleanStr(o?.n, 140) }))
      .filter((o) => o.n),
    projects: arr(raw.projects)
      .slice(0, 8)
      .map((o: any) => ({ n: cleanStr(o?.n, 140), d: cleanStr(o?.d, 650) }))
      .filter((o) => o.n || o.d),
    tech: arr(raw.tech)
      .slice(0, 8)
      .map((o: any) => ({ n: cleanStr(o?.n, 120), d: cleanStr(o?.d, 400) }))
      .filter((o) => o.n || o.d),
    edu: arr(raw.edu)
      .slice(0, 8)
      .map((o: any) => ({
        deg: cleanStr(o?.deg, 120),
        inst: cleanStr(o?.inst, 180),
        period: cleanStr(o?.period, 50),
        note: cleanStr(o?.note, 140),
      }))
      .filter((o) => o.deg || o.inst),
    exp: arr(raw.exp)
      .slice(0, 8)
      .map((o: any) => ({
        role: cleanStr(o?.role, 120),
        org: cleanStr(o?.org, 160),
        period: cleanStr(o?.period, 60),
        desc: cleanStr(o?.desc, 650),
      }))
      .filter((o) => o.role || o.org),
    skills: arr(raw.skills)
      .slice(0, 10)
      .map((o: any) => ({
        n: cleanStr(o?.n, 80),
        l: Math.max(10, Math.min(100, Math.round(Number(o?.l) || 75))),
      }))
      .filter((o) => o.n),
    langs: arr(raw.langs)
      .slice(0, 8)
      .map((o: any) => ({ n: cleanStr(o?.n, 60), l: cleanStr(o?.l, 60) }))
      .filter((o) => o.n),
    certs: arr(raw.certs)
      .slice(0, 10)
      .map((o: any) => ({ n: cleanStr(o?.n, 180) }))
      .filter((o) => o.n),
    refs: arr(raw.refs)
      .slice(0, 5)
      .map((o: any) => ({ n: cleanStr(o?.n, 100), t: cleanStr(o?.t, 220) }))
      .filter((o) => o.n || o.t),
  };
}

// ---------- API ROUTES ----------
app.get('/api/cv/ai-status', (_req, res) => {
  res.json({
    ok: true,
    aiReady: Boolean(createGeminiClient()),
    maxFreeUses: MAX_FREE_AI_USES,
  });
});

app.post('/api/cv/ai-parse', async (req, res) => {
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  if (!user) {
    res.status(401).json({ error: 'এআই অটো-ফিল ব্যবহার করতে আপনার জিমেইল অ্যাকাউন্ট দিয়ে লগইন করুন।' });
    return;
  }

  const rawText = String(req.body?.rawText || '').trim();
  const outputLang = req.body?.outputLang === 'bn' ? 'bn' : 'en';
  if (rawText.length < 15) {
    res.status(400).json({ error: 'দয়া করে আপনার নাম, শিক্ষাগত যোগ্যতা, দক্ষতা বা অভিজ্ঞতার অন্তত কিছু তথ্য লিখুন।' });
    return;
  }
  if (rawText.length > 12000) {
    res.status(400).json({ error: 'তথ্য অনেক বড় হয়ে গেছে (সর্বোচ্চ ১২,০০০ অক্ষর)। একটু সংক্ষিপ্ত করে দিন।' });
    return;
  }

  const ai = createGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI সার্ভিসটি এই মুহূর্তে কনফিগার করা হয়নি। অ্যাডমিন Settings > Secrets প্যানেলে GEMINI_API_KEY সেট করলে এটি সচল হবে।',
    });
    return;
  }

  if (inFlightUsers.has(user.uid)) {
    res.status(429).json({ error: 'আপনার আগের এআই রিকোয়েস্টটি প্রসেস হচ্ছে, কয়েক সেকেন্ড অপেক্ষা করুন।' });
    return;
  }

  inFlightUsers.add(user.uid);
  try {
    const isPrimaryAdmin = user.email === PRIMARY_ADMIN_EMAIL;
    const fsQuota = await readUserAiQuota(user);
    const maxUses = fsQuota?.maxUses ?? MAX_FREE_AI_USES;
    const currentUsed = fsQuota ? fsQuota.usedCount : (memoryFallbackUsage.get(user.uid) ?? 0);

    if (!isPrimaryAdmin && currentUsed >= maxUses) {
      res.status(429).json({
        error: `আপনার জিমেইল (${user.email}) থেকে ফ্রি ৩ বার AI ব্যবহারের লিমিট শেষ হয়ে গেছে। এখন আপনি বাম পাশের অপশনগুলো থেকে ম্যানুয়ালি আনলিমিটেড এডিট ও ডাউনলোড করতে পারবেন।`,
        usage: { usedCount: currentUsed, maxUses, remaining: 0, isAdminUnlimited: false },
      });
      return;
    }

    const langDirective =
      outputLang === 'bn'
        ? 'Write all section descriptions, titles, and summary in clean, formal Bengali (keep proper nouns, emails, URLs, and standard technical software names accurate).'
        : 'Write all section descriptions, job titles, skills, and Professional Summary in crisp, ATS-friendly professional English (translate Bengali or Banglish input cleanly into polished English while keeping names, institutions, and contact details accurate).';

    const systemInstruction = [
      'You are KLORIX AI Resume Architect. Your job is to transform messy, unstructured personal bio notes (in Bengali, English, or Banglish) into a clean, ATS-optimized structured JSON CV.',
      langDirective,
      'Rules:',
      '1. Extract EVERY real piece of information into the matching field: name, title, phone, email, address, web, about, core, projects, tech, edu, exp, skills, langs, certs, refs.',
      '2. Write a polished 2-3 sentence Professional Summary in "about" based strictly on the candidate facts.',
      '3. NEVER invent fake universities, companies, phone numbers, or degrees that are not mentioned in the input. Leave truly missing sections as empty arrays [] or empty strings "".',
      '4. For projects[].d and exp[].desc, format 2-3 concise achievement lines separated by a single newline (\\n).',
      '5. Order education and work experience newest first. Normalize Bangladeshi phone numbers cleanly if provided.',
    ].join('\n');

    const candidateModels = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
    let responseText = '';
    let modelUsed = candidateModels[0];
    let lastErr: unknown = null;

    for (const model of candidateModels) {
      try {
        const resp = await ai.models.generateContent({
          model,
          contents: `Unstructured candidate information:\n\n${rawText}`,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: CV_RESPONSE_SCHEMA,
          },
        });
        const txt = String(resp.text || '').trim();
        if (txt) {
          responseText = txt;
          modelUsed = model;
          break;
        }
      } catch (err) {
        lastErr = err;
      }
    }

    if (!responseText) {
      const msg = lastErr instanceof Error ? lastErr.message : 'Gemini AI service error.';
      if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(msg)) {
        res.status(502).json({ error: 'AI API Key টি সঠিক নয় বা পারমিশন নেই। Settings > Secrets প্যানেলে GEMINI_API_KEY চেক করুন।' });
      } else if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
        res.status(429).json({ error: 'এই মুহূর্তে AI কোটা ব্যস্ত আছে। ১ মিনিট পর আবার চেষ্টা করুন।' });
      } else {
        res.status(502).json({ error: 'AI এই মুহূর্তে রেসপন্স করতে পারেনি। আবার চেষ্টা করুন।' });
      }
      return;
    }

    let parsedJson: Record<string, unknown>;
    try {
      parsedJson = JSON.parse(responseText) as Record<string, unknown>;
    } catch {
      const firstBrace = responseText.indexOf('{');
      const lastBrace = responseText.lastIndexOf('}');
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        parsedJson = JSON.parse(responseText.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
      } else {
        res.status(502).json({ error: 'AI আউটপুট ফরম্যাট করা যায়নি। আরেকটু পরিষ্কার তথ্য দিয়ে আবার চেষ্টা করুন।' });
        return;
      }
    }

    const cvData = sanitizeParsedCv(parsedJson);
    const nextUsed = isPrimaryAdmin ? currentUsed : currentUsed + 1;
    if (!isPrimaryAdmin) {
      memoryFallbackUsage.set(user.uid, nextUsed);
      await persistUserAiQuota(user, nextUsed, maxUses);
    }

    res.json({
      ok: true,
      cvData,
      modelUsed,
      usage: {
        usedCount: nextUsed,
        maxUses,
        remaining: isPrimaryAdmin ? maxUses : Math.max(0, maxUses - nextUsed),
        isAdminUnlimited: isPrimaryAdmin,
      },
    });
  } finally {
    inFlightUsers.delete(user.uid);
  }
});

// ---------- VITE DEV MIDDLEWARE OR PRODUCTION STATIC SERVER ----------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        next();
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KLORIX TECH full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start KLORIX server:', err);
  process.exit(1);
});
