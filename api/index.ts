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
  ...(process.env.APP_URL ? [process.env.APP_URL.trim().replace(/\/$/, '')] : []),
]);

app.use((req, res, next) => {
  const origin = String(req.headers.origin || '').trim();
  if (origin && (ALLOWED_CORS_ORIGINS.has(origin) || /^https:\/\/[a-z0-9-]+\.run\.app$/i.test(origin))) {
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

// ---------- MULTI-KEY SERVER-SIDE GEMINI POOL + AES-256-GCM RUNTIME VAULT ----------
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

function maskApiKey(rawKey: string): string {
  const k = String(rawKey || '').trim();
  if (k.length <= 8) return '••••';
  return `${k.slice(0, 4)}••••${k.slice(-4)}`;
}

function getVaultAesKey(): Buffer {
  const material =
    process.env.AI_VAULT_SECRET?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    `${FIREBASE_PROJECT_ID}:${FIRESTORE_DB_ID}:klorix-ai-vault-v1`;
  return crypto.createHash('sha256').update(material, 'utf8').digest();
}

function sealApiKey(rawKey: string): string {
  const clean = String(rawKey || '').trim();
  const key = getVaultAesKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(clean, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${enc.toString('base64')}`;
}

function unsealApiKey(payload: string): string {
  const raw = String(payload || '').trim();
  const parts = raw.split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') return '';
  try {
    const key = getVaultAesKey();
    const iv = Buffer.from(parts[1], 'base64');
    const tag = Buffer.from(parts[2], 'base64');
    const enc = Buffer.from(parts[3], 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8').trim();
    return dec.length >= 10 ? dec : '';
  } catch {
    return '';
  }
}

function buildFreeModelPriorityList(rawModels: any[], mode: 'fast' | 'director' = 'fast'): string[] {
  const eligible = (rawModels || [])
    .filter((m) => {
      const methods: string[] = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      const name = String(m?.name || '');
      if (!methods.includes('generateContent')) return false;
      if (!/^models\/gemini-(4-hydrogen|3\.8|3\.7|3\.6|3\.5|3\.1|3-|flash-lite-latest|2\.5)/i.test(name)) return false;
      if (!/(flash|hydrogen)/i.test(name)) return false;
      if (/(pro|tts|image|embedding|aqa|live|audio|transcribe|vision-only|robotics|computer-use|thinking|exp|customtools|omni|banana)/i.test(name)) {
        return false;
      }
      return true;
    })
    .map((m) => String(m.name));

  const tierOf = (n: string) => {
    const low = n.toLowerCase();
    if (mode === 'director') {
      if (/gemini-3-flash-preview/.test(low)) return 0;
      if (/gemini-3\.5-flash-lite$/.test(low)) return 1;
      if (/gemini-3\.1-flash-lite$/.test(low)) return 2;
      if (/gemini-flash-lite-latest/.test(low)) return 3;
      if (/gemini-3\.5-flash$/.test(low)) return 4;
      if (/gemini-3\.1-flash-lite-preview/.test(low)) return 5;
      if (/gemini-3\.7-flash$/.test(low)) return 6;
      if (/gemini-3\.8-flash$/.test(low)) return 7;
      if (/gemini-4-hydrogen/.test(low)) return 8;
      if (/gemini-3\.6-flash/.test(low)) return 12;
      if (/gemini-2\.5/.test(low)) return 13;
      return 20;
    }
    if (/gemini-3\.5-flash-lite$/.test(low)) return 0;
    if (/gemini-3\.1-flash-lite$/.test(low)) return 1;
    if (/gemini-flash-lite-latest/.test(low)) return 2;
    if (/gemini-3\.1-flash-lite-preview/.test(low)) return 3;
    if (/gemini-3-flash-preview/.test(low)) return 4;
    if (/gemini-3\.5-flash$/.test(low)) return 5;
    if (/gemini-3\.7-flash$/.test(low)) return 6;
    if (/gemini-3\.8-flash$/.test(low)) return 7;
    if (/gemini-4-hydrogen/.test(low)) return 8;
    if (/gemini-3\.6-flash/.test(low)) return 12;
    if (/gemini-2\.5/.test(low)) return 13;
    return 20;
  };
  const subRank = (n: string) => {
    const low = n.toLowerCase();
    const isLite = /lite/.test(low);
    const isPreview = /preview|-\d{2}-\d{4}|-\d{3}$/.test(low);
    return (isLite ? 0 : 1) * 10 + (isPreview ? 1 : 0);
  };

  const unique = Array.from(new Set(eligible));
  unique.sort((a, b) => tierOf(a) - tierOf(b) || subRank(a) - subRank(b) || a.localeCompare(b));
  return unique.slice(0, 30);
}

function buildFreeTtsModelPriorityList(rawModels: any[]): string[] {
  const eligible = (rawModels || [])
    .filter((m) => {
      const methods: string[] = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      const name = String(m?.name || '');
      if (!methods.includes('generateContent')) return false;
      if (!/^models\/gemini-/i.test(name)) return false;
      if (!/tts/i.test(name)) return false;
      if (/(pro|3\.1-flash-tts-preview)/i.test(name)) return false;
      return true;
    })
    .map((m) => String(m.name));

  const tierOf = (n: string) => {
    const low = n.toLowerCase();
    if (/gemini-3\.8-flash-lite-tts$/.test(low)) return 0;
    if (/gemini-3\.8-flash-tts$/.test(low)) return 1;
    if (/gemini-3\.8.*tts/.test(low)) return 2;
    if (/gemini-2\.5-flash-preview-tts/.test(low)) return 3;
    return 9;
  };

  const unique = Array.from(
    new Set([
      ...eligible,
      'models/gemini-3.8-flash-lite-tts',
      'models/gemini-3.8-flash-tts',
      'models/gemini-2.5-flash-preview-tts',
    ]),
  );
  unique.sort((a, b) => tierOf(a) - tierOf(b) || a.localeCompare(b));
  return unique.slice(0, 12);
}

interface ProbeKeyResult {
  ok: boolean;
  maskedKey: string;
  models: string[];
  ttsModels: string[];
  error?: string;
}

const discoveredModelsCache = new Map<string, { checkedAt: number; models: string[]; ttsModels: string[] }>();

function normalizeInputApiKey(rawKey: unknown): string {
  let clean = String(rawKey || '').trim().replace(/^['"`]+|['"`]+$/g, '');
  if (/^[A-Z0-9_]+=\s*/i.test(clean)) {
    clean = clean.replace(/^[A-Z0-9_]+=\s*/i, '').trim().replace(/^['"`]+|['"`]+$/g, '');
  }
  return clean.replace(/\s+/g, '');
}

async function probeGeminiApiKey(rawKey: string): Promise<ProbeKeyResult> {
  const clean = normalizeInputApiKey(rawKey);
  const maskedKey = maskApiKey(clean);
  if (clean.length < 16 || /[\s\u0000-\u001f]/.test(clean)) {
    return {
      ok: false,
      maskedKey,
      models: [],
      ttsModels: [],
      error: 'সঠিক Google AI Studio API Key (অন্তত ১৬ অক্ষরের বৈধ কী) দিন।',
    };
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 14000);
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', {
      headers: { 'x-goog-api-key': clean },
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    const d = (await r.json().catch(() => ({}))) as { models?: any[]; error?: { message?: string; status?: string } };
    if (!r.ok) {
      const apiMsg = String(d?.error?.message || '').trim();
      const friendly = /API key not valid|API_KEY_INVALID/i.test(apiMsg)
        ? 'API Key-টি সঠিক নয় বা নিষ্ক্রিয় (Invalid API Key)। Google AI Studio থেকে নতুন সচল কী কপি করে দিন।'
        : apiMsg || `Google AI Studio যাচাই ব্যর্থ হয়েছে (HTTP ${r.status})।`;
      return {
        ok: false,
        maskedKey,
        models: [],
        ttsModels: [],
        error: friendly,
      };
    }
    const models = buildFreeModelPriorityList(d.models || [], 'fast');
    const ttsModels = buildFreeTtsModelPriorityList(d.models || []);
    if (!models.length) {
      return {
        ok: false,
        maskedKey,
        models: [],
        ttsModels: [],
        error: 'এই API Key-তে কোনো সচল ফ্রি Gemini মডেল পাওয়া যায়নি।',
      };
    }
    const keyFp = crypto.createHash('sha256').update(clean).digest('hex').slice(0, 16);
    discoveredModelsCache.set(keyFp, { checkedAt: Date.now(), models, ttsModels });
    return { ok: true, maskedKey, models, ttsModels };
  } catch (err) {
    clearTimeout(timer);
    const rawMsg = err instanceof Error ? err.message : '';
    const isTimeout = /abort/i.test(rawMsg);
    return {
      ok: false,
      maskedKey,
      models: [],
      ttsModels: [],
      error: isTimeout
        ? 'Google AI Studio-এর সাথে সংযোগে সময় বেশি লেগেছে (Timeout)। অনুগ্রহ করে আবার চেষ্টা করুন।'
        : rawMsg || 'Google AI Studio-এর সাথে সংযোগ ব্যর্থ হয়েছে।',
    };
  }
}

interface PoolKeyEntry {
  keyId: string;
  label: string;
  rawKey: string;
  isDefault: boolean;
  isEnv: boolean;
  models: string[];
  ttsModels: string[];
}

function getEnvPoolEntries(): PoolKeyEntry[] {
  const keys = getConfiguredGeminiKeys();
  return keys.map((k, idx) => ({
    keyId: idx === 0 ? 'env_default' : `env_key_${idx + 1}`,
    label: idx === 0 ? 'Server Default API' : `Server Backup API #${idx + 1}`,
    rawKey: k,
    isDefault: idx === 0,
    isEnv: true,
    models: [],
    ttsModels: [],
  }));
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
  executor: (ai: GoogleGenAI, model: string, entry: PoolKeyEntry) => Promise<T | null>,
  poolOverride?: PoolKeyEntry[],
): Promise<{ result: T | null; modelUsed: string; keyUsed: PoolKeyEntry | null; lastErr: unknown }> {
  const rawPool = poolOverride && poolOverride.length ? poolOverride : getEnvPoolEntries();
  const orderedKeys =
    rawPool.length <= 1
      ? rawPool
      : (() => {
          const def = rawPool.filter((e) => e.isDefault);
          const rest = rawPool.filter((e) => !e.isDefault);
          if (rest.length > 1) {
            const start = geminiKeyCursor % rest.length;
            geminiKeyCursor = (geminiKeyCursor + 1) % rest.length;
            return [...def, ...rest.slice(start), ...rest.slice(0, start)];
          }
          return [...def, ...rest];
        })();

  let lastErr: unknown = null;
  let modelUsed = models[0] || 'gemini-3.5-flash-lite';

  for (const entry of orderedKeys) {
    const keyModels = entry.models.length ? entry.models : models;
    const mergedModels = Array.from(new Set([...models, ...keyModels]));
    for (const model of mergedModels) {
      const cleanModel = model.replace(/^models\//, '');
      try {
        const ai = createGeminiClientForKey(entry.rawKey);
        const out = await executor(ai, cleanModel, entry);
        if (out !== null && out !== undefined) {
          return { result: out, modelUsed: cleanModel, keyUsed: entry, lastErr: null };
        }
      } catch (err) {
        lastErr = err;
        modelUsed = cleanModel;
      }
    }
  }

  return { result: null, modelUsed, keyUsed: null, lastErr };
}

// ---------- FIREBASE ID TOKEN CRYPTOGRAPHIC VERIFICATION (ZERO IAM REQUIRED) ----------
let cachedCerts: Record<string, string> = {};
let certsExpireAt = 0;

async function getGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && now < certsExpireAt && Object.keys(cachedCerts).length > 0) {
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

    let certs = await getGooglePublicCerts(false);
    let certPem = certs[header.kid];
    if (!certPem) {
      certs = await getGooglePublicCerts(true);
      certPem = certs[header.kid];
    }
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

// ---------- SITE CONFIG, ADMIN CHECK, RUNTIME VAULT & USAGE TELEMETRY ----------
interface SiteAiSettings {
  aiAutoServeEnabled: boolean;
  aiEnvPoolEnabled: boolean;
  aiCvEnabled: boolean;
  aiReelsEnabled: boolean;
  aiDefaultModel: string;
}

let cachedSiteAiSettings: { fetchedAt: number; data: SiteAiSettings } | null = null;

function parseFsBool(field: any, fallback: boolean): boolean {
  if (field && typeof field.booleanValue === 'boolean') return field.booleanValue;
  return fallback;
}

function parseFsString(field: any, fallback = ''): string {
  if (field && typeof field.stringValue === 'string') return field.stringValue;
  return fallback;
}

function parseFsStringArray(field: any): string[] {
  const vals = field?.arrayValue?.values;
  if (!Array.isArray(vals)) return [];
  return vals.map((v: any) => String(v?.stringValue || '').trim()).filter(Boolean);
}

async function readSiteAiSettings(idToken?: string, forceRefresh = false): Promise<SiteAiSettings> {
  const now = Date.now();
  if (!forceRefresh && cachedSiteAiSettings && now - cachedSiteAiSettings.fetchedAt < 2_000) {
    return cachedSiteAiSettings.data;
  }
  const fallback: SiteAiSettings = {
    aiAutoServeEnabled: true,
    aiEnvPoolEnabled: true,
    aiCvEnabled: true,
    aiReelsEnabled: true,
    aiDefaultModel: 'gemini-3.5-flash-lite',
  };
  try {
    const headers: Record<string, string> = {};
    if (idToken) headers.Authorization = `Bearer ${idToken}`;
    const resp = await fetch(`${FIRESTORE_DOC_BASE}/siteConfig/main`, { method: 'GET', headers });
    if (!resp.ok) return fallback;
    const doc = (await resp.json()) as { fields?: Record<string, any> };
    const f = doc?.fields || {};
    const parsed: SiteAiSettings = {
      aiAutoServeEnabled: parseFsBool(f.aiAutoServeEnabled, true),
      aiEnvPoolEnabled: parseFsBool(f.aiEnvPoolEnabled, true),
      aiCvEnabled: parseFsBool(f.aiCvEnabled, true),
      aiReelsEnabled: parseFsBool(f.aiReelsEnabled, true),
      aiDefaultModel: parseFsString(f.aiDefaultModel, 'gemini-3.5-flash-lite'),
    };
    cachedSiteAiSettings = { fetchedAt: now, data: parsed };
    return parsed;
  } catch {
    return fallback;
  }
}

async function isVerifiedAdminUser(user: VerifiedFirebaseUser | null): Promise<boolean> {
  if (!user) return false;
  if (user.email === PRIMARY_ADMIN_EMAIL) return true;
  try {
    const resp = await fetch(`${FIRESTORE_DOC_BASE}/admins/${encodeURIComponent(user.uid)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${user.idToken}` },
    });
    return resp.ok;
  } catch {
    return false;
  }
}

async function readRuntimeVaultEntries(idToken: string): Promise<PoolKeyEntry[]> {
  try {
    const resp = await fetch(`${FIRESTORE_DOC_BASE}/aiRuntimeVault/main`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!resp.ok) return [];
    const doc = (await resp.json()) as { fields?: Record<string, any> };
    const values = doc?.fields?.entries?.arrayValue?.values;
    if (!Array.isArray(values)) return [];

    const out: PoolKeyEntry[] = [];
    for (const item of values) {
      const mf = item?.mapValue?.fields;
      if (!mf) continue;
      const isActive = parseFsBool(mf.isActive, true);
      if (!isActive) continue;
      const cipher = parseFsString(mf.cipher, '');
      const rawKey = unsealApiKey(cipher);
      if (!rawKey) continue;
      out.push({
        keyId: parseFsString(mf.id, 'key_custom'),
        label: parseFsString(mf.label, 'Custom API Key'),
        rawKey,
        isDefault: parseFsBool(mf.isDefault, false),
        isEnv: false,
        models: parseFsStringArray(mf.models),
        ttsModels: parseFsStringArray(mf.ttsModels),
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function resolveActiveKeyPool(idToken?: string, siteCfgOverride?: SiteAiSettings): Promise<PoolKeyEntry[]> {
  const siteCfg = siteCfgOverride || (await readSiteAiSettings(idToken));
  const vaultEntries = idToken ? await readRuntimeVaultEntries(idToken) : [];
  const envEntries = siteCfg.aiEnvPoolEnabled !== false ? getEnvPoolEntries() : [];

  const merged: PoolKeyEntry[] = [];
  const seenKeys = new Set<string>();

  // Admin custom keys tagged isDefault first, then remaining active Admin keys, then env_default keys as built-in default/failover
  const orderedVault = [...vaultEntries.filter((e) => e.isDefault), ...vaultEntries.filter((e) => !e.isDefault)];
  for (const e of orderedVault) {
    if (!seenKeys.has(e.rawKey)) {
      seenKeys.add(e.rawKey);
      merged.push(e);
    }
  }
  for (const e of envEntries) {
    if (!seenKeys.has(e.rawKey)) {
      seenKeys.add(e.rawKey);
      // Only keep env_default marked primary if no custom admin key is set as default
      merged.push({ ...e, isDefault: !orderedVault.some((v) => v.isDefault) && e.isDefault });
    }
  }
  return merged;
}

async function ensureEntryModelsDiscovered(entry: PoolKeyEntry): Promise<PoolKeyEntry> {
  if (entry.models.length > 0 && entry.ttsModels.length > 0) return entry;
  const keyFp = crypto.createHash('sha256').update(entry.rawKey).digest('hex').slice(0, 16);
  const cached = discoveredModelsCache.get(keyFp);
  if (cached && Date.now() - cached.checkedAt < 5 * 60_000) {
    return {
      ...entry,
      models: entry.models.length ? entry.models : cached.models,
      ttsModels: entry.ttsModels.length ? entry.ttsModels : cached.ttsModels,
    };
  }
  const probed = await probeGeminiApiKey(entry.rawKey);
  if (probed.ok) {
    return {
      ...entry,
      models: entry.models.length ? entry.models : probed.models,
      ttsModels: entry.ttsModels.length ? entry.ttsModels : probed.ttsModels,
    };
  }
  return entry;
}

type AiToolName = 'cv-maker' | 'reels-script' | 'reels-plan' | 'reels-transcribe' | 'reels-tts';

async function recordAiUsageEvent(
  user: VerifiedFirebaseUser,
  ev: {
    keyId: string;
    keyLabel: string;
    tool: AiToolName;
    model: string;
    credits: number;
    tokensUsed: number;
    status: 'ok' | 'error';
    errorCode?: string;
  },
): Promise<void> {
  try {
    const eventId = `ai_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const docPath = `projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DB_ID}/documents/aiUsageEvents/${eventId}`;
    const commitUrl = `${FIRESTORE_DOC_BASE}:commit`;
    const body = {
      writes: [
        {
          update: {
            name: docPath,
            fields: {
              uid: { stringValue: user.uid },
              userEmail: { stringValue: user.email.slice(0, 160) },
              userName: { stringValue: (user.name || user.email.split('@')[0] || 'Client').slice(0, 80) },
              keyId: { stringValue: String(ev.keyId || 'env_default').slice(0, 128) },
              keyLabel: { stringValue: String(ev.keyLabel || 'Server Default API').slice(0, 80) },
              tool: { stringValue: ev.tool },
              model: { stringValue: String(ev.model || 'gemini-3.5-flash-lite').slice(0, 100) },
              credits: { integerValue: String(Math.max(0, Math.min(100, Math.round(ev.credits)))) },
              tokensUsed: { integerValue: String(Math.max(0, Math.min(2000000, Math.round(ev.tokensUsed)))) },
              status: { stringValue: ev.status === 'error' ? 'error' : 'ok' },
              errorCode: { stringValue: String(ev.errorCode || '').slice(0, 120) },
            },
          },
          updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }],
        },
      ],
    };
    await fetch(commitUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${user.idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    // Non-blocking audit telemetry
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

async function verifyReelsGeminiConnection(
  forceRefresh = false,
  idToken?: string,
  siteCfgOverride?: SiteAiSettings,
): Promise<GeminiStatusResult> {
  const now = Date.now();
  const siteCfg = siteCfgOverride || (await readSiteAiSettings(idToken, forceRefresh));
  const vaultEntries = idToken ? await readRuntimeVaultEntries(idToken) : [];
  const envKeys = siteCfg.aiEnvPoolEnabled !== false ? getConfiguredGeminiKeys() : [];
  const totalCount = vaultEntries.length + envKeys.length;

  if (!idToken && !forceRefresh && reelsStatusCache && now - reelsStatusCache.checkedAt < 60_000) {
    return reelsStatusCache;
  }
  if (totalCount === 0) {
    const resObj: GeminiStatusResult = {
      checkedAt: now,
      connected: false,
      keyCount: 0,
      activeKeyCount: 0,
      message: 'কোনো সক্রিয় AI API Key যুক্ত করা নেই। অ্যাডমিন প্যানেল বা নিজস্ব API Key ব্যবহার করুন।',
      availableIds: [],
    };
    if (!idToken) reelsStatusCache = resObj;
    return resObj;
  }

  const availableIdSet = new Set<string>();
  let activeKeyCount = vaultEntries.length;

  for (const key of envKeys) {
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
    const resObj: GeminiStatusResult = {
      checkedAt: now,
      connected: false,
      keyCount: totalCount,
      activeKeyCount: 0,
      message: 'AI সার্ভিসটি এই মুহূর্তে যাচাই করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।',
      availableIds: [],
    };
    if (!idToken) reelsStatusCache = resObj;
    return resObj;
  }

  const availableIds = availableIdSet.size > 0 ? Array.from(availableIdSet) : FREE_REELS_MODELS.map((m) => m.id);
  const resObj: GeminiStatusResult = {
    checkedAt: now,
    connected: true,
    keyCount: totalCount,
    activeKeyCount,
    message: 'KLORIX Auto AI সংযুক্ত আছে',
    availableIds,
  };
  if (!idToken) reelsStatusCache = resObj;
  return resObj;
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
      error: 'AI সার্ভিসটি এই মুহূর্তে সাময়িকভাবে অনুপলব্ধ। কিছুক্ষণ পর আবার চেষ্টা করুন।',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
    return {
      status: 429,
      error: 'এই মুহূর্তে ফ্রি AI কোটা ব্যস্ত আছে। কিছুক্ষণ পর আবার চেষ্টা করুন বা অন্য API Key ব্যবহার করুন।',
    };
  }
  return { status: 502, error: 'AI এই মুহূর্তে রেসপন্স করতে পারেনি। আবার চেষ্টা করুন।' };
}

// ---------- ADMIN AI KEY POOL ROUTES (SEAL & LIVE MODEL PROBE) ----------
app.post('/api/admin/ai-keys/seal', jsonSmall, async (req, res) => {
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  if (!(await isVerifiedAdminUser(user))) {
    res.status(403).json({ error: 'শুধুমাত্র KLORIX Admin নতুন API Key যোগ ও যাচাই করতে পারবেন (সেশন রিফ্রেশ করে আবার চেষ্টা করুন)।' });
    return;
  }

  const apiKey = normalizeInputApiKey(req.body?.apiKey);
  const label = cleanStr(req.body?.label, 80) || 'Gemini API Key';
  const note = cleanStr(req.body?.note, 300);
  const isDefault = Boolean(req.body?.isDefault);
  const isActive = req.body?.isActive !== false;
  const validateOnly = Boolean(req.body?.validateOnly);

  const probed = await probeGeminiApiKey(apiKey);
  if (!probed.ok) {
    res.status(400).json({ error: probed.error || 'API Key কাজ করছে না।' });
    return;
  }

  if (validateOnly) {
    res.json({
      ok: true,
      validateOnly: true,
      label,
      maskedKey: probed.maskedKey,
      models: probed.models,
      ttsModels: probed.ttsModels,
    });
    return;
  }

  cachedSiteAiSettings = null;
  reelsStatusCache = null;

  const keyId = `key_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
  const cipher = sealApiKey(apiKey);

  res.json({
    ok: true,
    keyId,
    label,
    note,
    maskedKey: probed.maskedKey,
    isDefault,
    isActive,
    models: probed.models,
    ttsModels: probed.ttsModels,
    cipher,
    lastStatus: 'ok',
  });
});

app.post('/api/admin/ai-keys/probe', jsonSmall, async (req, res) => {
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  if (!(await isVerifiedAdminUser(user)) || !user) {
    res.status(403).json({ error: 'শুধুমাত্র KLORIX Admin API Key পরীক্ষা করতে পারবেন।' });
    return;
  }

  cachedSiteAiSettings = null;
  reelsStatusCache = null;

  const targetKeyId = cleanStr(req.body?.keyId, 128);
  const results: Array<{
    keyId: string;
    label: string;
    maskedKey: string;
    isEnv: boolean;
    ok: boolean;
    models: string[];
    ttsModels: string[];
    error?: string;
  }> = [];

  // Probe runtime vault keys (both active & paused if requested by admin)
  try {
    const resp = await fetch(`${FIRESTORE_DOC_BASE}/aiRuntimeVault/main`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${user.idToken}` },
    });
    if (resp.ok) {
      const doc = (await resp.json()) as { fields?: Record<string, any> };
      const values = doc?.fields?.entries?.arrayValue?.values || [];
      for (const item of values) {
        const mf = item?.mapValue?.fields;
        if (!mf) continue;
        const keyId = parseFsString(mf.id, '');
        if (targetKeyId && targetKeyId !== 'all' && keyId !== targetKeyId) continue;
        const label = parseFsString(mf.label, 'Custom API Key');
        const cipher = parseFsString(mf.cipher, '');
        const rawKey = unsealApiKey(cipher);
        if (!rawKey) {
          results.push({
            keyId,
            label,
            maskedKey: '••••',
            isEnv: false,
            ok: false,
            models: [],
            ttsModels: [],
            error: 'এনক্রিপ্টেড কী ডিক্রিপ্ট করা যায়নি (AI_VAULT_SECRET চেক করুন বা কী পুনরায় যোগ করুন)।',
          });
          continue;
        }
        const probed = await probeGeminiApiKey(rawKey);
        results.push({
          keyId,
          label,
          maskedKey: probed.maskedKey,
          isEnv: false,
          ok: probed.ok,
          models: probed.models,
          ttsModels: probed.ttsModels,
          error: probed.error,
        });
      }
    }
  } catch {
    // Ignore vault read failure on probe
  }

  // Also probe Server Env default key(s) if requested
  if (!targetKeyId || targetKeyId === 'all' || targetKeyId.startsWith('env_')) {
    const envEntries = getEnvPoolEntries();
    for (const e of envEntries) {
      if (targetKeyId && targetKeyId !== 'all' && e.keyId !== targetKeyId) continue;
      const probed = await probeGeminiApiKey(e.rawKey);
      results.push({
        keyId: e.keyId,
        label: e.label,
        maskedKey: probed.maskedKey,
        isEnv: true,
        ok: probed.ok,
        models: probed.models,
        ttsModels: probed.ttsModels,
        error: probed.error,
      });
    }
  }

  res.json({ ok: true, results });
});

app.post('/api/admin/ai-cache/invalidate', jsonSmall, async (req, res) => {
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  if (!(await isVerifiedAdminUser(user))) {
    res.status(403).json({ error: 'শুধুমাত্র KLORIX Admin ক্যাশ রিফ্রেশ করতে পারবেন।' });
    return;
  }
  cachedSiteAiSettings = null;
  reelsStatusCache = null;
  res.json({ ok: true });
});

// ---------- STATUS ROUTES ----------
app.get('/api/cv/ai-status', async (req, res) => {
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  const siteCfg = await readSiteAiSettings(user?.idToken);
  const pool = await resolveActiveKeyPool(user?.idToken, siteCfg);
  res.json({
    ok: true,
    aiReady: pool.length > 0 && siteCfg.aiAutoServeEnabled && siteCfg.aiCvEnabled,
    autoServeEnabled: siteCfg.aiAutoServeEnabled,
    envPoolEnabled: siteCfg.aiEnvPoolEnabled !== false,
    cvEnabled: siteCfg.aiCvEnabled,
    keyCount: pool.length,
    maxFreeUses: MAX_FREE_AI_USES,
    models: FREE_REELS_MODELS,
  });
});

app.get('/api/ai/status', async (req, res) => {
  const force = req.query.refresh === '1';
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  const isAdm = req.query.admin === '1' ? await isVerifiedAdminUser(user) : false;
  const siteCfg = await readSiteAiSettings(user?.idToken, force);
  const pool = await resolveActiveKeyPool(user?.idToken, siteCfg);
  const envEntries = getEnvPoolEntries();
  const envEnabled = siteCfg.aiEnvPoolEnabled !== false;
  const status = await verifyReelsGeminiConnection(force, user?.idToken, siteCfg);
  const models = FREE_REELS_MODELS.filter((m) => status.availableIds.includes(m.id));
  const managedReady = Boolean(siteCfg.aiAutoServeEnabled && pool.length > 0);

  const payload: Record<string, unknown> = {
    ok: true,
    isAdmin: isAdm,
    connected: pool.length > 0,
    managedReady,
    autoServeEnabled: siteCfg.aiAutoServeEnabled,
    envPoolEnabled: envEnabled,
    cvEnabled: siteCfg.aiCvEnabled,
    reelsEnabled: siteCfg.aiReelsEnabled,
    keyCount: pool.length,
    activeKeyCount: pool.length,
    envKeyCount: envEnabled ? envEntries.length : 0,
    envTotalCount: envEntries.length,
    message: !siteCfg.aiAutoServeEnabled
      ? 'অ্যাডমিন পাবলিক অটো AI ডিঅ্যাক্টিভ রেখেছেন (ইউজারদের পার্সোনাল API Key ব্যবহার করতে হবে)'
      : managedReady
        ? 'KLORIX Auto AI সংযুক্ত আছে'
        : status.message,
    models: models.length ? models : FREE_REELS_MODELS,
    audioModel: 'gemini-3.5-transcribe',
    maxFreeCvUses: MAX_FREE_AI_USES,
  };

  if (isAdm) {
    payload.envKeys = envEntries.map((e) => ({
      keyId: e.keyId,
      label: e.label,
      maskedKey: maskApiKey(e.rawKey),
      isDefault: e.isDefault,
      isActive: envEnabled,
    }));
  }
  res.json(payload);
});

app.get('/api/reels/status', async (req, res) => {
  const force = req.query.refresh === '1';
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  const siteCfg = await readSiteAiSettings(user?.idToken, force);
  const status = await verifyReelsGeminiConnection(force, user?.idToken, siteCfg);
  const models = FREE_REELS_MODELS.filter((m) => status.availableIds.includes(m.id));
  res.json({
    ok: true,
    connected: status.connected,
    managedReady: Boolean(siteCfg.aiAutoServeEnabled && siteCfg.aiReelsEnabled && status.connected),
    autoServeEnabled: siteCfg.aiAutoServeEnabled,
    envPoolEnabled: siteCfg.aiEnvPoolEnabled !== false,
    reelsEnabled: siteCfg.aiReelsEnabled,
    keyCount: status.keyCount,
    activeKeyCount: status.activeKeyCount,
    message: status.message,
    models: models.length ? models : FREE_REELS_MODELS,
    audioModel: 'gemini-3.5-transcribe',
  });
});

// ---------- UNIFIED MANAGED AI PROXY ROUTES (CV MAKER, REELS STUDIO, TTS) ----------
app.post('/api/ai/proxy', jsonLarge, async (req, res) => {
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  if (!user) {
    res.status(401).json({ error: 'KLORIX Auto AI ব্যবহার করতে অনুগ্রহ করে আপনার অ্যাকাউন্ট দিয়ে লগইন করুন।' });
    return;
  }
  if (!checkReelsRateLimit(user.uid)) {
    res.status(429).json({ error: 'অনেকগুলো রিকোয়েস্ট পাঠানো হয়েছে। কয়েক মিনিট পর আবার চেষ্টা করুন।' });
    return;
  }

  const rawTool = cleanStr(req.body?.tool, 40);
  const tool: AiToolName =
    rawTool === 'cv-maker' ||
    rawTool === 'reels-script' ||
    rawTool === 'reels-plan' ||
    rawTool === 'reels-transcribe'
      ? rawTool
      : 'reels-script';

  const siteCfg = await readSiteAiSettings(user.idToken);
  if (!siteCfg.aiAutoServeEnabled) {
    res.status(403).json({
      code: 'AUTO_SERVE_OFF',
      error: 'অ্যাডমিন অটো AI সার্ভিস বন্ধ রেখেছেন। অনুগ্রহ করে আপনার নিজের API Key কানেক্ট করুন।',
    });
    return;
  }
  if (tool === 'cv-maker' && !siteCfg.aiCvEnabled) {
    res.status(403).json({
      code: 'TOOL_DISABLED',
      error: 'CV Maker অটো AI বর্তমানে সাময়িকভাবে বন্ধ আছে। নিজের API Key ব্যবহার করতে পারেন।',
    });
    return;
  }
  if (tool.startsWith('reels-') && !siteCfg.aiReelsEnabled) {
    res.status(403).json({
      code: 'TOOL_DISABLED',
      error: 'Reels Maker অটো AI বর্তমানে সাময়িকভাবে বন্ধ আছে। নিজের API Key ব্যবহার করতে পারেন।',
    });
    return;
  }

  const pool = await resolveActiveKeyPool(user.idToken);
  if (!pool.length) {
    res.status(503).json({
      code: 'NO_ACTIVE_KEYS',
      error: 'অ্যাডমিন প্যানেলে কোনো সক্রিয় AI API Key পাওয়া যায়নি। নিজের API Key ব্যবহার করুন।',
    });
    return;
  }

  if (inFlightReelsUsers.has(user.uid)) {
    res.status(429).json({ error: 'আপনার আগের AI রিকোয়েস্টটি প্রসেস হচ্ছে, কয়েক সেকেন্ড অপেক্ষা করুন।' });
    return;
  }

  const contents = Array.isArray(req.body?.contents)
    ? req.body.contents
    : Array.isArray(req.body?.parts)
      ? [{ role: 'user', parts: req.body.parts }]
      : null;
  if (!contents || !contents.length) {
    res.status(400).json({ error: 'রিকোয়েস্ট কনটেন্ট খালি রয়েছে।' });
    return;
  }

  const wantJson = req.body?.json !== false;
  const temperature = Math.max(0, Math.min(1.5, Number(req.body?.temperature ?? 0.6)));
  const maxOutputTokens = Math.max(256, Math.min(8192, Math.round(Number(req.body?.maxOutputTokens ?? 8192))));
  const systemInstructionText = typeof req.body?.systemInstruction === 'string' ? req.body.systemInstruction.trim() : '';
  const modePref: 'fast' | 'director' = req.body?.fast === false ? 'director' : 'fast';

  inFlightReelsUsers.add(user.uid);
  try {
    // Rotate non-default keys in round-robin while always prioritizing Default active key(s) first
    const defaults = pool.filter((e) => e.isDefault);
    const others = pool.filter((e) => !e.isDefault);
    let orderedPool: PoolKeyEntry[];
    if (others.length > 1) {
      const start = geminiKeyCursor % others.length;
      geminiKeyCursor = (geminiKeyCursor + 1) % others.length;
      orderedPool = [...defaults, ...others.slice(start), ...others.slice(0, start)];
    } else {
      orderedPool = [...defaults, ...others];
    }

    let lastStatus = 502;
    let lastErrorMsg = 'AI এই মুহূর্তে রেসপন্স করতে পারেনি। কিছুক্ষণ পর আবার চেষ্টা করুন।';
    let lastKeyAttempted = orderedPool[0];
    let lastModelAttempted = 'gemini-3.5-flash-lite';

    for (const rawEntry of orderedPool) {
      const entry = await ensureEntryModelsDiscovered(rawEntry);
      const baseList =
        entry.models.length > 0
          ? modePref === 'director'
            ? [...entry.models].sort((a, b) => (/3-flash-preview/i.test(a) ? -1 : /3-flash-preview/i.test(b) ? 1 : 0))
            : entry.models
          : ['models/gemini-3.5-flash-lite', 'models/gemini-3.1-flash-lite', 'models/gemini-3-flash-preview', 'models/gemini-4-hydrogen'];

      for (const rawModelName of baseList) {
        const modelPath = rawModelName.startsWith('models/') ? rawModelName : `models/${rawModelName}`;
        const shortModel = modelPath.replace(/^models\//, '');
        lastKeyAttempted = entry;
        lastModelAttempted = shortModel;

        const isGemini4 = /gemini-4-/i.test(modelPath);
        const isGemini3or4 = /gemini-(3|4)/i.test(modelPath);
        const is35Lite = /gemini-3\.5-flash-lite/i.test(modelPath);

        const buildBody = (withThinking: boolean) => {
          const genCfg: Record<string, unknown> = isGemini4 ? { maxOutputTokens } : { temperature, maxOutputTokens };
          if (wantJson) genCfg.responseMimeType = 'application/json';
          if (withThinking && isGemini3or4 && tool !== 'cv-maker') {
            genCfg.thinkingConfig = { thinkingLevel: is35Lite ? 'MINIMAL' : 'LOW' };
          }
          const payload: Record<string, unknown> = {
            contents,
            generationConfig: genCfg,
          };
          if (systemInstructionText) {
            payload.systemInstruction = { parts: [{ text: systemInstructionText }] };
          }
          return payload;
        };

        let useThinking = isGemini3or4 && tool !== 'cv-maker';
        for (let attempt = 0; attempt < 2; attempt++) {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), tool === 'reels-plan' ? 35000 : 24000);
          try {
            const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/${modelPath}:generateContent`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': entry.rawKey,
              },
              body: JSON.stringify(buildBody(useThinking)),
              signal: ctrl.signal,
            });
            clearTimeout(timer);
            const data = (await resp.json().catch(() => ({}))) as any;

            if (resp.ok) {
              const parts = data?.candidates?.[0]?.content?.parts || [];
              const text = parts
                .filter((p: any) => !p?.thought)
                .map((p: any) => String(p?.text || ''))
                .join('');
              if (!text) break;

              let parsed: unknown = null;
              if (wantJson) {
                try {
                  parsed = extractJsonObject(text);
                } catch {
                  if (attempt === 0) continue;
                  break;
                }
              }

              const tokensUsed = Number(data?.usageMetadata?.totalTokenCount || 0) || Math.max(120, Math.round(text.length / 3));
              await recordAiUsageEvent(user, {
                keyId: entry.keyId,
                keyLabel: entry.label,
                tool,
                model: shortModel,
                credits: 1,
                tokensUsed,
                status: 'ok',
              });

              res.json({
                ok: true,
                text,
                parsed,
                modelUsed: shortModel,
                keyLabel: entry.label,
                tokensUsed,
                managed: true,
              });
              return;
            }

            const errMsg = String(data?.error?.message || '');
            lastStatus = resp.status || 502;
            lastErrorMsg = formatGeminiRouteError(new Error(errMsg)).error;

            if ((resp.status === 401 || resp.status === 403) && /API_KEY_INVALID|PERMISSION_DENIED|key not valid/i.test(errMsg)) {
              // Key rejected -> stop trying remaining models on THIS key and immediately fail over to NEXT key in pool!
              break;
            }
            if (resp.status === 429 || /RESOURCE_EXHAUSTED/i.test(errMsg)) {
              lastStatus = 429;
              break;
            }
            if (resp.status === 400 && useThinking && /thinking/i.test(errMsg)) {
              useThinking = false;
              continue;
            }
            if (resp.status >= 500 && attempt === 0) {
              await new Promise((r) => setTimeout(r, 800));
              continue;
            }
            break;
          } catch (err) {
            clearTimeout(timer);
            lastErrorMsg = formatGeminiRouteError(err).error;
            break;
          }
        }
        if (lastStatus === 401 || lastStatus === 403) {
          break; // Move directly to next key in pool
        }
      }
    }

    await recordAiUsageEvent(user, {
      keyId: lastKeyAttempted?.keyId || 'env_default',
      keyLabel: lastKeyAttempted?.label || 'Server Default API',
      tool,
      model: lastModelAttempted,
      credits: 0,
      tokensUsed: 0,
      status: 'error',
      errorCode: `HTTP_${lastStatus}`,
    });

    res.status(lastStatus >= 400 && lastStatus < 600 ? lastStatus : 502).json({ error: lastErrorMsg });
  } finally {
    inFlightReelsUsers.delete(user.uid);
  }
});

app.post('/api/ai/tts', jsonSmall, async (req, res) => {
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  if (!user) {
    res.status(401).json({ error: 'AI ভয়েস ওভার তৈরি করতে অনুগ্রহ করে লগইন করুন।' });
    return;
  }
  if (!checkReelsRateLimit(user.uid)) {
    res.status(429).json({ error: 'অনেকগুলো রিকোয়েস্ট পাঠানো হয়েছে। কয়েক মিনিট পর চেষ্টা করুন।' });
    return;
  }

  const siteCfg = await readSiteAiSettings(user.idToken);
  if (!siteCfg.aiAutoServeEnabled || !siteCfg.aiReelsEnabled) {
    res.status(403).json({
      code: 'AUTO_SERVE_OFF',
      error: 'অ্যাডমিন অটো AI ভয়েস সার্ভিস বন্ধ রেখেছেন। আপনার নিজের API Key ব্যবহার করুন।',
    });
    return;
  }

  const pool = await resolveActiveKeyPool(user.idToken);
  if (!pool.length) {
    res.status(503).json({
      code: 'NO_ACTIVE_KEYS',
      error: 'কোনো সক্রিয় AI API Key পাওয়া যায়নি। নিজের API Key ব্যবহার করুন।',
    });
    return;
  }

  const text = String(req.body?.text || '').trim().slice(0, 6000);
  if (!text) {
    res.status(400).json({ error: 'ভয়েস ওভারের জন্য টেক্সট দিন।' });
    return;
  }
  const voiceName = cleanStr(req.body?.voiceName, 40) || 'Puck';
  const styleDesc = cleanStr(req.body?.styleDesc, 400);
  const promptFallback = cleanStr(req.body?.promptFallback, 6500);

  if (inFlightReelsUsers.has(user.uid)) {
    res.status(429).json({ error: 'আপনার আগের AI রিকোয়েস্টটি প্রসেস হচ্ছে, কয়েক সেকেন্ড অপেক্ষা করুন।' });
    return;
  }

  inFlightReelsUsers.add(user.uid);
  try {
    const defaults = pool.filter((e) => e.isDefault);
    const others = pool.filter((e) => !e.isDefault);
    const orderedPool = [...defaults, ...others];

    let lastStatus = 502;
    let lastError = 'ভয়েস ওভার তৈরি করা যায়নি। একটু পর আবার চেষ্টা করুন।';
    let lastKey = orderedPool[0];
    let lastModel = 'gemini-3.8-flash-lite-tts';

    for (const rawEntry of orderedPool) {
      const entry = await ensureEntryModelsDiscovered(rawEntry);
      const ttsQueue =
        entry.ttsModels.length > 0
          ? entry.ttsModels
          : ['models/gemini-3.8-flash-lite-tts', 'models/gemini-3.8-flash-tts', 'models/gemini-2.5-flash-preview-tts'];

      for (const rawModel of ttsQueue) {
        const modelPath = rawModel.startsWith('models/') ? rawModel : `models/${rawModel}`;
        const shortModel = modelPath.replace(/^models\//, '');
        lastKey = entry;
        lastModel = shortModel;
        const is38 = /gemini-3\.8/i.test(modelPath);

        const attempts = is38
          ? [
              ...(styleDesc
                ? [
                    {
                      contents: [{ role: 'user', parts: [{ text, speechMetadata: { style: styleDesc } }] }],
                      generationConfig: {
                        responseModalities: ['AUDIO'],
                        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
                      },
                    },
                  ]
                : []),
              {
                contents: [{ role: 'user', parts: [{ text }] }],
                generationConfig: {
                  responseModalities: ['AUDIO'],
                  speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
                },
              },
            ]
          : [
              {
                contents: [{ role: 'user', parts: [{ text: promptFallback || `Speak naturally:\n\n${text}` }] }],
                generationConfig: {
                  responseModalities: ['AUDIO'],
                  speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
                },
              },
            ];

        for (const payload of attempts) {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 60000);
          try {
            const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/${modelPath}:generateContent`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': entry.rawKey,
              },
              body: JSON.stringify(payload),
              signal: ctrl.signal,
            });
            clearTimeout(timer);
            const data = (await resp.json().catch(() => ({}))) as any;
            if (resp.ok) {
              const parts = data?.candidates?.[0]?.content?.parts || [];
              const audioPart = parts.find(
                (p: any) => (p?.inlineData && p.inlineData.data) || (p?.inline_data && p.inline_data.data),
              );
              const inline = audioPart?.inlineData || audioPart?.inline_data;
              if (inline?.data) {
                const tokensUsed = Number(data?.usageMetadata?.totalTokenCount || 0) || Math.max(150, Math.round(text.length / 2));
                await recordAiUsageEvent(user, {
                  keyId: entry.keyId,
                  keyLabel: entry.label,
                  tool: 'reels-tts',
                  model: shortModel,
                  credits: 1,
                  tokensUsed,
                  status: 'ok',
                });
                res.json({
                  ok: true,
                  audioBase64: inline.data,
                  mimeType: inline.mimeType || inline.mime_type || 'audio/wav',
                  modelUsed: shortModel,
                  keyLabel: entry.label,
                  tokensUsed,
                });
                return;
              }
            }
            const errMsg = String(data?.error?.message || '');
            lastStatus = resp.status || 502;
            lastError = formatGeminiRouteError(new Error(errMsg)).error;
            if ((resp.status === 401 || resp.status === 403) && /API_KEY_INVALID|PERMISSION_DENIED/i.test(errMsg)) {
              break;
            }
            if (resp.status === 400 && is38) continue;
            break;
          } catch (err) {
            clearTimeout(timer);
            lastError = formatGeminiRouteError(err).error;
            break;
          }
        }
        if (lastStatus === 401 || lastStatus === 403) break;
      }
    }

    await recordAiUsageEvent(user, {
      keyId: lastKey?.keyId || 'env_default',
      keyLabel: lastKey?.label || 'Server Default API',
      tool: 'reels-tts',
      model: lastModel,
      credits: 0,
      tokensUsed: 0,
      status: 'error',
      errorCode: `HTTP_${lastStatus}`,
    });

    res.status(lastStatus >= 400 && lastStatus < 600 ? lastStatus : 502).json({ error: lastError });
  } finally {
    inFlightReelsUsers.delete(user.uid);
  }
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

  const siteCfg = await readSiteAiSettings(user.idToken);
  if (!siteCfg.aiAutoServeEnabled || !siteCfg.aiCvEnabled) {
    res.status(403).json({
      code: 'AUTO_SERVE_OFF',
      error: 'অ্যাডমিন অটো AI সার্ভিস বন্ধ রেখেছেন। আপনি নিজস্ব API Key দিয়ে বা ম্যানুয়ালি সিভি তৈরি করতে পারবেন।',
    });
    return;
  }

  const pool = await resolveActiveKeyPool(user.idToken);
  if (pool.length === 0) {
    res.status(503).json({
      code: 'NO_ACTIVE_KEYS',
      error: 'AI অটো-ফিল এই মুহূর্তে সাময়িকভাবে অনুপলব্ধ। তবে আপনি নিচের সব অপশন থেকে ম্যানুয়ালি আনলিমিটেড সিভি তৈরি ও ডাউনলোড করতে পারবেন।',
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

    const discoveredPool = await Promise.all(pool.map((e) => ensureEntryModelsDiscovered(e)));
    const candidateModels = buildReelsModelCandidates(req.body?.model);
    let tokensUsed = 0;
    const { result: responseText, modelUsed, keyUsed, lastErr } = await runWithModelAndKeyPool<string>(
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
        if (txt) {
          tokensUsed = Number((resp as any)?.usageMetadata?.totalTokenCount || 0) || Math.max(120, Math.round(txt.length / 3));
        }
        return txt || null;
      },
      discoveredPool,
    );

    if (!responseText) {
      const formatted = formatGeminiRouteError(lastErr);
      await recordAiUsageEvent(user, {
        keyId: discoveredPool[0]?.keyId || 'env_default',
        keyLabel: discoveredPool[0]?.label || 'Server Default API',
        tool: 'cv-maker',
        model: modelUsed,
        credits: 0,
        tokensUsed: 0,
        status: 'error',
        errorCode: `HTTP_${formatted.status}`,
      });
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

    await recordAiUsageEvent(user, {
      keyId: keyUsed?.keyId || discoveredPool[0]?.keyId || 'env_default',
      keyLabel: keyUsed?.label || discoveredPool[0]?.label || 'Server Default API',
      tool: 'cv-maker',
      model: modelUsed,
      credits: 1,
      tokensUsed,
      status: 'ok',
    });

    res.json({
      ok: true,
      cvData,
      modelUsed,
      keyLabel: keyUsed?.label || 'Server Default API',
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

  const siteCfg = await readSiteAiSettings(user.idToken);
  if (!siteCfg.aiAutoServeEnabled || !siteCfg.aiReelsEnabled) {
    res.status(403).json({
      code: 'AUTO_SERVE_OFF',
      error: 'অ্যাডমিন অটো AI সার্ভিস বন্ধ রেখেছেন। আপনি নিজস্ব API Key দিয়ে স্ক্রিপ্ট জেনারেট করতে পারবেন।',
    });
    return;
  }

  const pool = await resolveActiveKeyPool(user.idToken);
  if (pool.length === 0) {
    res.status(503).json({
      code: 'NO_ACTIVE_KEYS',
      error: 'AI স্ক্রিপ্ট জেনারেশন এই মুহূর্তে সাময়িকভাবে অনুপলব্ধ। আপনি নিচে ম্যানুয়ালি স্ক্রিপ্ট লিখে ভিডিও তৈরি করতে পারবেন।',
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
    const discoveredPool = await Promise.all(pool.map((e) => ensureEntryModelsDiscovered(e)));
    let tokensUsed = 0;
    const { result: rawText, modelUsed, keyUsed, lastErr } = await runWithModelAndKeyPool<string>(
      candidates,
      async (ai, model) => {
        const resp = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        });
        const txt = String(resp.text || '').trim();
        if (txt) {
          tokensUsed = Number((resp as any)?.usageMetadata?.totalTokenCount || 0) || Math.max(120, Math.round(txt.length / 3));
        }
        return txt || null;
      },
      discoveredPool,
    );

    if (!rawText) {
      const formatted = formatGeminiRouteError(lastErr);
      await recordAiUsageEvent(user, {
        keyId: discoveredPool[0]?.keyId || 'env_default',
        keyLabel: discoveredPool[0]?.label || 'Server Default API',
        tool: 'reels-script',
        model: modelUsed,
        credits: 0,
        tokensUsed: 0,
        status: 'error',
        errorCode: `HTTP_${formatted.status}`,
      });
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

    await recordAiUsageEvent(user, {
      keyId: keyUsed?.keyId || discoveredPool[0]?.keyId || 'env_default',
      keyLabel: keyUsed?.label || discoveredPool[0]?.label || 'Server Default API',
      tool: 'reels-script',
      model: modelUsed,
      credits: 1,
      tokensUsed,
      status: 'ok',
    });

    res.json({
      ok: true,
      modelUsed,
      keyLabel: keyUsed?.label || 'Server Default API',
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

  const siteCfg = await readSiteAiSettings(user.idToken);
  if (!siteCfg.aiAutoServeEnabled || !siteCfg.aiReelsEnabled) {
    res.status(403).json({ code: 'AUTO_SERVE_OFF', error: 'অ্যাডমিন অটো AI সার্ভিস বন্ধ রেখেছেন। আপনার নিজের API Key ব্যবহার করুন।' });
    return;
  }

  const pool = await resolveActiveKeyPool(user.idToken);
  if (pool.length === 0) {
    res.status(503).json({ code: 'NO_ACTIVE_KEYS', error: 'AI অডিও ট্রান্সক্রিপশন এই মুহূর্তে সাময়িকভাবে অনুপলব্ধ। আপনি ম্যানুয়ালি স্ক্রিপ্ট পেস্ট করে ভিডিও বানাতে পারবেন।' });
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
    const discoveredPool = await Promise.all(pool.map((e) => ensureEntryModelsDiscovered(e)));
    let tokensUsed = 0;
    const { result: rawText, modelUsed, keyUsed, lastErr } = await runWithModelAndKeyPool<string>(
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
        if (txt) {
          tokensUsed = Number((resp as any)?.usageMetadata?.totalTokenCount || 0) || Math.max(150, Math.round(txt.length / 3));
        }
        return txt || null;
      },
      discoveredPool,
    );

    if (!rawText) {
      const formatted = formatGeminiRouteError(lastErr);
      await recordAiUsageEvent(user, {
        keyId: discoveredPool[0]?.keyId || 'env_default',
        keyLabel: discoveredPool[0]?.label || 'Server Default API',
        tool: 'reels-transcribe',
        model: modelUsed,
        credits: 0,
        tokensUsed: 0,
        status: 'error',
        errorCode: `HTTP_${formatted.status}`,
      });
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

    await recordAiUsageEvent(user, {
      keyId: keyUsed?.keyId || discoveredPool[0]?.keyId || 'env_default',
      keyLabel: keyUsed?.label || discoveredPool[0]?.label || 'Server Default API',
      tool: 'reels-transcribe',
      model: modelUsed,
      credits: 1,
      tokensUsed,
      status: 'ok',
    });

    res.json({ ok: true, modelUsed, keyLabel: keyUsed?.label || 'Server Default API', lines });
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

  const siteCfg = await readSiteAiSettings(user.idToken);
  if (!siteCfg.aiAutoServeEnabled || !siteCfg.aiReelsEnabled) {
    res.status(403).json({ code: 'AUTO_SERVE_OFF', error: 'অ্যাডমিন অটো AI সার্ভিস বন্ধ রেখেছেন। নিজস্ব API Key ব্যবহার করুন।' });
    return;
  }

  const pool = await resolveActiveKeyPool(user.idToken);
  if (pool.length === 0) {
    res.status(503).json({ code: 'NO_ACTIVE_KEYS', error: 'AI দৃশ্য পরিকল্পনা এই মুহূর্তে সাময়িকভাবে অনুপলব্ধ। ম্যানুয়াল মোডে ভিডিও তৈরি করুন।' });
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
    const discoveredPool = await Promise.all(pool.map((e) => ensureEntryModelsDiscovered(e)));
    let tokensUsed = 0;
    const { result: rawText, modelUsed, keyUsed, lastErr } = await runWithModelAndKeyPool<string>(
      candidates,
      async (ai, model) => {
        const resp = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        });
        const txt = String(resp.text || '').trim();
        if (txt) {
          tokensUsed = Number((resp as any)?.usageMetadata?.totalTokenCount || 0) || Math.max(150, Math.round(txt.length / 3));
        }
        return txt || null;
      },
      discoveredPool,
    );

    if (!rawText) {
      const formatted = formatGeminiRouteError(lastErr);
      await recordAiUsageEvent(user, {
        keyId: discoveredPool[0]?.keyId || 'env_default',
        keyLabel: discoveredPool[0]?.label || 'Server Default API',
        tool: 'reels-plan',
        model: modelUsed,
        credits: 0,
        tokensUsed: 0,
        status: 'error',
        errorCode: `HTTP_${formatted.status}`,
      });
      res.status(formatted.status).json({ error: formatted.error });
      return;
    }

    const plan = extractJsonObject(rawText);
    await recordAiUsageEvent(user, {
      keyId: keyUsed?.keyId || discoveredPool[0]?.keyId || 'env_default',
      keyLabel: keyUsed?.label || discoveredPool[0]?.label || 'Server Default API',
      tool: 'reels-plan',
      model: modelUsed,
      credits: 1,
      tokensUsed,
      status: 'ok',
    });

    res.json({ ok: true, modelUsed, keyLabel: keyUsed?.label || 'Server Default API', plan });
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
