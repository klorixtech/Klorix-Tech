import crypto from 'crypto';
import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';

const FIREBASE_PROJECT_ID = 'klorix-tech';
const FIRESTORE_DB_ID = 'ai-studio-5d16b6b5-c9c7-4063-9e97-75fec0416d6b';
const PRIMARY_ADMIN_EMAIL = 'klorixtech@gmail.com';
const MAX_FREE_AI_USES = 3;
const GOOGLE_CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const app = express();
app.disable('x-powered-by');

const ALLOWED_CORS_ORIGINS = new Set([
  'https://klorixtech.sites.bd',
  'https://www.klorixtech.sites.bd',
  'https://klorixtech.vercel.app',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

app.use((req, res, next) => {
  const origin = String(req.headers.origin || '').trim();
  if (origin && ALLOWED_CORS_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

const jsonSmall = express.json({ limit: '512kb' });
const jsonLarge = express.json({ limit: '18mb' });

// ---------- MULTI-KEY SERVER-SIDE GEMINI POOL (AUTO-ROTATION & QUOTA FAILOVER) ----------
let geminiKeyCursor = 0;

function parseKeyList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[\r\n,;]+/)
    .map((k) => k.trim().replace(/^['"]|['"]$/g, ''))
    .filter((k) => Boolean(k) && k !== 'MY_GEMINI_API_KEY' && k.length >= 10);
}

function getConfiguredGeminiKeys(): string[] {
  const seen = new Set<string>();
  const keys: string[] = [];
  const pushKeys = (raw: string | undefined) => {
    for (const k of parseKeyList(raw)) {
      if (!seen.has(k)) {
        seen.add(k);
        keys.push(k);
      }
    }
  };

  pushKeys(process.env.GEMINI_API_KEY);
  pushKeys(process.env.GEMINI_API_KEYS);
  for (let i = 1; i <= 10; i++) {
    pushKeys(process.env[`GEMINI_API_KEY_${i}`]);
  }
  return keys;
}

function getOrderedGeminiKeys(): string[] {
  const keys = getConfiguredGeminiKeys();
  if (keys.length <= 1) return keys;
  const start = geminiKeyCursor % keys.length;
  geminiKeyCursor = (geminiKeyCursor + 1) % keys.length;
  return [...keys.slice(start), ...keys.slice(0, start)];
}

function createGeminiClientForKey(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function runWithModelAndKeyPool<T>(
  models: string[],
  executor: (ai: GoogleGenAI, model: string) => Promise<T | null>,
): Promise<{ result: T | null; modelUsed: string; lastErr: unknown }> {
  const orderedKeys = getOrderedGeminiKeys();
  let lastErr: unknown = null;
  let modelUsed = models[0] || 'gemini-4-hydrogen';

  for (const model of models) {
    for (const key of orderedKeys) {
      try {
        const ai = createGeminiClientForKey(key);
        const out = await executor(ai, model);
        if (out !== null && out !== undefined) {
          return { result: out, modelUsed: model, lastErr: null };
        }
      } catch (err) {
        lastErr = err;
        modelUsed = model;
        // Automatically fail over to the next key in the pool (for 429 quota, invalid key, or transient errors)
      }
    }
  }

  return { result: null, modelUsed, lastErr };
}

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

// ---------- CV PARSER SCHEMA & SANITIZER ----------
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

// ---------- FREE MODEL ALLOWLIST & CONNECTION CHECK ----------
const FREE_REELS_MODELS = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    tag: 'দ্রুত ও ক্রিয়েটিভ · Free',
    recommended: true,
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash Lite',
    tag: 'আল্ট্রা-ফাস্ট · Free',
    recommended: false,
  },
] as const;

const ALLOWED_FREE_REELS_MODEL_IDS = new Set<string>(FREE_REELS_MODELS.map((m) => m.id));
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/ogg',
  'audio/webm',
  'audio/aac',
  'audio/flac',
]);

const inFlightReelsUsers = new Set<string>();
const reelsRateWindow = new Map<string, number[]>();
const REELS_RATE_LIMIT_MAX = 25;
const REELS_RATE_WINDOW_MS = 10 * 60 * 1000;

function checkReelsRateLimit(uid: string): boolean {
  const now = Date.now();
  const prev = (reelsRateWindow.get(uid) || []).filter((ts) => now - ts < REELS_RATE_WINDOW_MS);
  if (prev.length >= REELS_RATE_LIMIT_MAX) {
    reelsRateWindow.set(uid, prev);
    return false;
  }
  prev.push(now);
  reelsRateWindow.set(uid, prev);
  return true;
}

function extractJsonObject(rawText: string): Record<string, unknown> {
  let t = rawText.trim().replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  const firstObj = t.indexOf('{');
  const firstArr = t.indexOf('[');
  const start = firstObj >= 0 && firstArr >= 0 ? Math.min(firstObj, firstArr) : Math.max(firstObj, firstArr);
  if (start >= 0) t = t.slice(start);
  const end = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (end > 0) t = t.slice(0, end + 1);
  return JSON.parse(t) as Record<string, unknown>;
}

interface GeminiStatusResult {
  checkedAt: number;
  connected: boolean;
  keyCount: number;
  activeKeyCount: number;
  message: string;
  availableIds: string[];
}

let reelsStatusCache: GeminiStatusResult | null = null;

async function verifyReelsGeminiConnection(forceRefresh = false): Promise<GeminiStatusResult> {
  const now = Date.now();
  if (!forceRefresh && reelsStatusCache && now - reelsStatusCache.checkedAt < 60_000) {
    return reelsStatusCache;
  }
  const keys = getConfiguredGeminiKeys();
  if (keys.length === 0) {
    reelsStatusCache = {
      checkedAt: now,
      connected: false,
      keyCount: 0,
      activeKeyCount: 0,
      message: 'Vercel Environment Variables অথবা AI Studio Secrets-এ GEMINI_API_KEY সেট করা নেই।',
      availableIds: [],
    };
    return reelsStatusCache;
  }

  const availableIdSet = new Set<string>();
  let activeKeyCount = 0;

  for (const key of keys) {
    const ai = createGeminiClientForKey(key);
    let keyRejected = false;
    for (const m of FREE_REELS_MODELS) {
      try {
        await ai.models.get({ model: m.id });
        availableIdSet.add(m.id);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(msg)) {
          keyRejected = true;
          break;
        }
      }
    }
    if (!keyRejected) {
      activeKeyCount += 1;
    }
  }

  if (activeKeyCount === 0) {
    reelsStatusCache = {
      checkedAt: now,
      connected: false,
      keyCount: keys.length,
      activeKeyCount: 0,
      message: 'API Key যাচাই ব্যর্থ হয়েছে। Vercel Environment Variables বা AI Studio Secrets-এ GEMINI_API_KEY চেক করুন।',
      availableIds: [],
    };
    return reelsStatusCache;
  }

  const availableIds = availableIdSet.size > 0 ? Array.from(availableIdSet) : FREE_REELS_MODELS.map((m) => m.id);
  reelsStatusCache = {
    checkedAt: now,
    connected: true,
    keyCount: keys.length,
    activeKeyCount,
    message:
      keys.length > 1
        ? `Gemini API সংযুক্ত আছে (${activeKeyCount}/${keys.length}টি Key অটো-রোটেশনে সক্রিয়)`
        : 'Gemini API সংযুক্ত আছে',
    availableIds,
  };
  return reelsStatusCache;
}

function buildReelsModelCandidates(requested: unknown): string[] {
  const cleanReq = String(requested || '').replace(/^models\//, '').trim();
  const base = FREE_REELS_MODELS.map((m) => m.id);
  if (ALLOWED_FREE_REELS_MODEL_IDS.has(cleanReq)) {
    return [cleanReq, ...base.filter((id) => id !== cleanReq)];
  }
  return base;
}

function formatGeminiRouteError(err: unknown): { status: number; error: string } {
  const msg = err instanceof Error ? err.message : 'Gemini AI service error.';
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(msg)) {
    return {
      status: 502,
      error: 'Gemini API Key সঠিক নয় বা পারমিশন নেই। Vercel Environment Variables বা AI Studio Secrets-এ GEMINI_API_KEY যাচাই করুন।',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
    return {
      status: 429,
      error: 'এই মুহূর্তে ফ্রি AI কোটা ব্যস্ত আছে। কিছুক্ষণ পর আবার চেষ্টা করুন বা অন্য ফ্রি মডেল সিলেক্ট করুন।',
    };
  }
  return { status: 502, error: 'AI এই মুহূর্তে রেসপন্স করতে পারেনি। আবার চেষ্টা করুন।' };
}

// ---------- STATUS ROUTES ----------
app.get('/api/cv/ai-status', (_req, res) => {
  const keys = getConfiguredGeminiKeys();
  res.json({
    ok: true,
    aiReady: keys.length > 0,
    keyCount: keys.length,
    maxFreeUses: MAX_FREE_AI_USES,
    models: FREE_REELS_MODELS,
  });
});

app.get('/api/ai/status', async (req, res) => {
  const force = req.query.refresh === '1';
  const status = await verifyReelsGeminiConnection(force);
  const models = FREE_REELS_MODELS.filter((m) => status.availableIds.includes(m.id));
  res.json({
    ok: true,
    connected: status.connected,
    keyCount: status.keyCount,
    activeKeyCount: status.activeKeyCount,
    message: status.message,
    models: models.length ? models : FREE_REELS_MODELS,
    audioModel: 'gemini-3.5-transcribe',
    maxFreeCvUses: MAX_FREE_AI_USES,
    host: process.env.VERCEL ? 'vercel' : 'node',
  });
});

app.get('/api/reels/status', async (req, res) => {
  const force = req.query.refresh === '1';
  const status = await verifyReelsGeminiConnection(force);
  const models = FREE_REELS_MODELS.filter((m) => status.availableIds.includes(m.id));
  res.json({
    ok: true,
    connected: status.connected,
    keyCount: status.keyCount,
    activeKeyCount: status.activeKeyCount,
    message: status.message,
    models: models.length ? models : FREE_REELS_MODELS,
    audioModel: 'gemini-3.5-transcribe',
  });
});

// ---------- CV MAKER AI PARSER ----------
app.post('/api/cv/ai-parse', jsonSmall, async (req, res) => {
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

  if (getConfiguredGeminiKeys().length === 0) {
    res.status(503).json({
      error: 'AI সার্ভিসটি কনফিগার করা হয়নি। Vercel Environment Variables অথবা AI Studio Secrets-এ GEMINI_API_KEY সেট করলে এটি সচল হবে।',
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

    const candidateModels = buildReelsModelCandidates(req.body?.model);
    const { result: responseText, modelUsed, lastErr } = await runWithModelAndKeyPool<string>(
      candidateModels,
      async (ai, model) => {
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
        return txt || null;
      },
    );

    if (!responseText) {
      const formatted = formatGeminiRouteError(lastErr);
      res.status(formatted.status).json({ error: formatted.error });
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

// ---------- REELS MAKER STUDIO AI ROUTES ----------
app.post('/api/reels/script', jsonSmall, async (req, res) => {
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  if (!user) {
    res.status(401).json({ error: 'Reels Maker AI ব্যবহার করতে আপনার জিমেইল অ্যাকাউন্ট দিয়ে লগইন করুন।' });
    return;
  }
  if (!checkReelsRateLimit(user.uid)) {
    res.status(429).json({ error: 'খুব দ্রুত অনেকগুলো রিকোয়েস্ট পাঠানো হয়েছে। কয়েক মিনিট পর আবার চেষ্টা করুন।' });
    return;
  }
  if (inFlightReelsUsers.has(user.uid)) {
    res.status(429).json({ error: 'আপনার আগের AI রিকোয়েস্টটি চলছে, কয়েক সেকেন্ড অপেক্ষা করুন।' });
    return;
  }

  if (getConfiguredGeminiKeys().length === 0) {
    res.status(503).json({
      error: 'Gemini AI কনফিগার করা নেই। Vercel Environment Variables অথবা AI Studio Secrets-এ GEMINI_API_KEY সেট করুন।',
    });
    return;
  }

  const mode = req.body?.mode === 'compare' ? 'compare' : 'story';
  const sec = Math.max(20, Math.min(90, Math.round(Number(req.body?.duration) || 40)));
  const n = Math.max(6, Math.min(30, Math.round(sec / 2.6)));
  const topic = cleanStr(req.body?.topic, 220);
  const pageName = cleanStr(req.body?.pageName, 80) || 'আমাদের পেজ';
  const candidates = buildReelsModelCandidates(req.body?.model);

  const prompt =
    mode === 'story'
      ? `You write viral Bangla voiceovers for short animated story videos (Facebook Reels, TikTok, Instagram).
MODE: STORY. TOPIC: ${topic || 'Choose a fresh, emotional or surprising everyday-life story yourself (Bangladesh context). Avoid the most overused plots.'}
LENGTH: about ${sec} seconds spoken, so exactly ${n} short sentences.
RULES:
- Natural spoken Bangla, simple words, each sentence 4-12 words.
- First sentence is a strong hook. Then a problem, a choice, a surprising twist near the end, and the LAST sentence is a one-line moral.
- At most 3 characters, give the main character a Bangla name. Dialogue goes in quotes inside the sentence.
- No stage directions, no emojis, no numbering inside the lines.
Return JSON only:
{"title":"short Bangla title","topic":"...","lines":["sentence 1","sentence 2"],"caption":"2-4 line Bangla Facebook caption ending with a question for comments","hashtags":["#tag", "... 10-14 tags, Bangla and English"]}`
      : `You write viral Bangla voiceovers for a comparison video page named "${pageName}" that explains the difference between two things.
MODE: COMPARISON. TOPIC: ${topic || 'Choose two things people commonly confuse and that the audience will find useful or surprising (science, health, technology, daily life, nature, money). Do not choose political or religious-controversy topics.'}
LENGTH: about ${sec} seconds spoken, so exactly ${n} short sentences.
STRUCTURE:
- Line 1: a hook question.
- Line 2: says we will learn the difference between the two.
- Next lines: one clear, ACCURATE difference per line, alternating sides, using simple analogies where helpful.
- Last line exactly: "এমন আরও তফাৎ জানতে ফলো করুন ${pageName}।"
RULES: Natural spoken Bangla, each sentence 5-14 words, facts must be correct and not exaggerated. No emojis.
Return JSON only:
{"title":"X বনাম Y","left":"X","right":"Y","topic":"...","lines":["..."],"caption":"2-4 line Bangla Facebook caption ending with a question","hashtags":["#tag", "... 10-14 tags"]}`;

  inFlightReelsUsers.add(user.uid);
  try {
    const { result: rawText, modelUsed, lastErr } = await runWithModelAndKeyPool<string>(
      candidates,
      async (ai, model) => {
        const resp = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        });
        const txt = String(resp.text || '').trim();
        return txt || null;
      },
    );

    if (!rawText) {
      const formatted = formatGeminiRouteError(lastErr);
      res.status(formatted.status).json({ error: formatted.error });
      return;
    }

    const parsed = extractJsonObject(rawText);
    const rawLines = Array.isArray(parsed.lines) ? parsed.lines : [];
    const lines = rawLines.map((l) => cleanStr(l, 240)).filter(Boolean);
    if (!lines.length) {
      res.status(502).json({ error: 'স্ক্রিপ্ট ফরম্যাট ঠিকমতো তৈরি হয়নি। আবার চেষ্টা করুন।' });
      return;
    }

    const hashtags = Array.isArray(parsed.hashtags)
      ? parsed.hashtags.map((h) => cleanStr(h, 60)).filter(Boolean).slice(0, 18)
      : [];

    res.json({
      ok: true,
      modelUsed,
      data: {
        title: cleanStr(parsed.title, 120),
        topic: cleanStr(parsed.topic, 160),
        left: cleanStr(parsed.left, 60),
        right: cleanStr(parsed.right, 60),
        lines,
        caption: cleanStr(parsed.caption, 800),
        hashtags,
      },
    });
  } catch (err) {
    const formatted = formatGeminiRouteError(err);
    res.status(formatted.status).json({ error: formatted.error });
  } finally {
    inFlightReelsUsers.delete(user.uid);
  }
});

app.post('/api/reels/transcribe', jsonLarge, async (req, res) => {
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  if (!user) {
    res.status(401).json({ error: 'অডিও ট্রান্সক্রিপশন ব্যবহার করতে লগইন করুন।' });
    return;
  }
  if (!checkReelsRateLimit(user.uid)) {
    res.status(429).json({ error: 'অনেকগুলো রিকোয়েস্ট পাঠানো হয়েছে। কয়েক মিনিট পর চেষ্টা করুন।' });
    return;
  }
  if (inFlightReelsUsers.has(user.uid)) {
    res.status(429).json({ error: 'আগের AI রিকোয়েস্টটি চলছে, একটু অপেক্ষা করুন।' });
    return;
  }

  if (getConfiguredGeminiKeys().length === 0) {
    res.status(503).json({ error: 'Gemini AI কনফিগার করা নেই।' });
    return;
  }

  const mimeRaw = String(req.body?.mimeType || 'audio/mpeg').toLowerCase().split(';')[0].trim();
  const mimeType = ALLOWED_AUDIO_MIMES.has(mimeRaw) ? mimeRaw : 'audio/mpeg';
  const audioBase64 = String(req.body?.audioBase64 || '').trim();
  if (!audioBase64 || audioBase64.length > 16 * 1024 * 1024) {
    res.status(400).json({ error: 'অডিও ফাইলটি সঠিক নয় বা ১২MB-এর বেশি বড়।' });
    return;
  }

  const candidates = ['gemini-3.5-transcribe', ...buildReelsModelCandidates(req.body?.model)];
  inFlightReelsUsers.add(user.uid);
  try {
    const { result: rawText, modelUsed, lastErr } = await runWithModelAndKeyPool<string>(
      candidates,
      async (ai, model) => {
        const resp = await ai.models.generateContent({
          model,
          contents: {
            parts: [
              { inlineData: { mimeType, data: audioBase64 } },
              {
                text: 'Transcribe this Bangla voiceover accurately as spoken. Split it into short natural sentences at pauses. Return JSON only: {"lines":["sentence 1", "sentence 2"]}',
              },
            ],
          },
          config: { responseMimeType: 'application/json' },
        });
        const txt = String(resp.text || '').trim();
        return txt || null;
      },
    );

    if (!rawText) {
      const formatted = formatGeminiRouteError(lastErr);
      res.status(formatted.status).json({ error: formatted.error });
      return;
    }

    let lines: string[] = [];
    try {
      const parsed = extractJsonObject(rawText);
      if (Array.isArray(parsed.lines)) {
        lines = parsed.lines.map((l) => cleanStr(l, 240)).filter(Boolean);
      }
    } catch {
      lines = rawText
        .split(/\n+/)
        .map((s) => cleanStr(s, 240))
        .filter(Boolean);
    }

    if (!lines.length) {
      res.status(502).json({ error: 'অডিও থেকে লেখা বের করা যায়নি। স্ক্রিপ্ট বক্সে লেখা পেস্ট করে চেষ্টা করুন।' });
      return;
    }

    res.json({ ok: true, modelUsed, lines });
  } catch (err) {
    const formatted = formatGeminiRouteError(err);
    res.status(formatted.status).json({ error: formatted.error });
  } finally {
    inFlightReelsUsers.delete(user.uid);
  }
});

app.post('/api/reels/plan', jsonSmall, async (req, res) => {
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  if (!user) {
    res.status(401).json({ error: 'ভিডিও দৃশ্য পরিকল্পনা করতে লগইন করুন।' });
    return;
  }
  if (!checkReelsRateLimit(user.uid)) {
    res.status(429).json({ error: 'অনেকগুলো রিকোয়েস্ট পাঠানো হয়েছে। কয়েক মিনিট পর চেষ্টা করুন।' });
    return;
  }
  if (inFlightReelsUsers.has(user.uid)) {
    res.status(429).json({ error: 'আগের AI রিকোয়েস্টটি চলছে, একটু অপেক্ষা করুন।' });
    return;
  }

  if (getConfiguredGeminiKeys().length === 0) {
    res.status(503).json({ error: 'Gemini AI কনফিগার করা নেই।' });
    return;
  }

  const mode = req.body?.mode === 'compare' ? 'compare' : 'story';
  const rawLines = Array.isArray(req.body?.lines) ? req.body.lines : [];
  const lines: string[] = rawLines.map((l: unknown) => cleanStr(l, 260)).filter(Boolean).slice(0, 40);
  if (!lines.length) {
    res.status(400).json({ error: 'কমপক্ষে ১টি স্ক্রিপ্ট লাইন দিন।' });
    return;
  }

  const metaLeft = cleanStr(req.body?.meta?.left, 60);
  const metaRight = cleanStr(req.body?.meta?.right, 60);
  const numbered = lines.map((l: string, i: number) => `${i}: ${l}`).join('\n');
  const common = `Return JSON only, matching this schema exactly. "lines" MUST contain exactly ${lines.length} objects, in the same order as the voiceover lines.`;

  const prompt =
    mode === 'story'
      ? `You are the director of a short 2D flat-vector animated story video (9:16 Reel). The renderer is code-driven and only understands the values listed below. Plan every voiceover line.

VOICEOVER LINES:
${numbered}

ALLOWED VALUES
- scene: bedroom, street, office, boss_room, classroom, park, village, home, hospital, endcard  ("endcard" = big text card, use it ONLY for the final moral line)
- character type: young_man, man, old_man, woman, woman_hijab, boy, girl, doctor
- action: stand, talk, walk_in, walk_out, run_in, run_out, point, wave, think, shock, sit, fall, handshake, give, phone, jump, cry
- expr: neutral, happy, laugh, shock, sad, worried, angry, think, determined, pain
- pos: far_left, left, center, right, far_right
- camera: wide, medium, close, zoom_in

DIRECTION RULES
- Keep the same characters and their positions consistent; change scene only when the story's location changes.
- Max 3 actors per line. Only list actors visible in that line.
- "speaking": true ONLY when the line contains that character's quoted dialogue.
- Use close-ups for emotional beats and surprises, wide for establishing a new place.
- "emoji": one emoji that visualizes the key idea of the line (or "" if none needed). "sign": optional short Bangla label of max 4 words, e.g. a time or "২০ মিনিট দেরি" (or "").
- "hold": an emoji the actor holds in hand, or "".
- shirt colors: give each character a distinct hex color.

${common}
{"mode":"story","title":"...","characters":[{"id":"c1","name":"রাফি","type":"young_man","shirt":"#4a8ae8"}],
 "lines":[{"scene":"street","camera":"wide","focus":"c1","actors":[{"id":"c1","pos":"left","action":"run_in","expr":"worried","speaking":false,"hold":"","facing":"auto"}],"emoji":"⏰","sign":""}]}`
      : `You are designing a 2D animated comparison video (9:16 Reel) for a page that explains the difference between two things. Layout is fixed: a card for the LEFT item, a card for the RIGHT item, short bullet points stacking under each card, and a presenter in the middle who points at the side being discussed.

VOICEOVER LINES:
${numbered}
${metaLeft && metaRight ? `Known items: LEFT = ${metaLeft}, RIGHT = ${metaRight}` : ''}

For each line decide:
- "side": "intro" (hook/introduction), "left", "right", "both" or "none"
- "left_point" / "right_point": a SHORT Bangla bullet (max 6 words) summarizing what this line says about that item, or "" if nothing new
- presenter action: one of point, talk, think, shock, wave, stand; expr one of neutral, happy, laugh, shock, sad, worried, angry, think, determined, pain
- the LAST line (follow call-to-action) uses scene "endcard"; every other line uses scene "studio".
Pick a fitting emoji and a distinct hex color for each item.

${common}
{"mode":"compare","title":"X বনাম Y","compare":{"left":{"name":"X","emoji":"🦠","color":"#e63946"},"right":{"name":"Y","emoji":"🧫","color":"#2a9d8f"}},
 "characters":[{"id":"p","name":"","type":"young_man","shirt":"#e76f51"}],
 "lines":[{"scene":"studio","side":"intro","left_point":"","right_point":"","actors":[{"id":"p","action":"talk","expr":"happy"}]}]}`;

  const candidates = buildReelsModelCandidates(req.body?.model);
  inFlightReelsUsers.add(user.uid);
  try {
    const { result: rawText, modelUsed, lastErr } = await runWithModelAndKeyPool<string>(
      candidates,
      async (ai, model) => {
        const resp = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        });
        const txt = String(resp.text || '').trim();
        return txt || null;
      },
    );

    if (!rawText) {
      const formatted = formatGeminiRouteError(lastErr);
      res.status(formatted.status).json({ error: formatted.error });
      return;
    }

    const plan = extractJsonObject(rawText);
    res.json({ ok: true, modelUsed, plan });
  } catch (err) {
    const formatted = formatGeminiRouteError(err);
    res.status(formatted.status).json({ error: formatted.error });
  } finally {
    inFlightReelsUsers.delete(user.uid);
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

export default app;
