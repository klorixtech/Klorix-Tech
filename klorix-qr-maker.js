// KLORIX TECH — Full-Screen Advanced Dynamic & Artistic QR Code Studio + Branded Scan Gateway (#/qr/<code>)
// Features: Pure-JS ISO/IEC 18004 QR Encoder (UTF-8 / Bangla, Level H & M), Artistic Silhouettes (Heart, Circle, Shield,
// Star, Gift, Phone, Scan-Me Banner), 7 Dot Styles, 5 Finder Eye Styles, Gradients, Center Logo/Photo & Photo-Art Blend,
// HD 1600px PNG & Vector SVG Export, Firestore Saved Dynamic QR Manager, and Branded KLORIX Redirect/Landing Gateway.

import {
  deleteDynamicQrCode,
  fetchMyQrCodes,
  fetchPublicQrCodeById,
  generateQrShortCode,
  recordQrCodeScan,
  sanitizeQrShortCode,
  saveDynamicQrCode,
} from './klorix-firebase.js?v=20261222c';

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ============================================================================
// 1. PURE-JS ISO/IEC 18004 QR CODE ENCODER (VERSIONS 1–15, BYTE/UTF-8, H & M)
// ============================================================================
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(deg) {
  let poly = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    for (let j = 0; j < ecLen - 1; j++) res[j] = res[j + 1];
    res[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j++) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return res;
}

// Alignment pattern center positions per version (1..15)
const ALIGN_POS = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
];

// RS Block specs: [ecPerBlock, g1Count, g1Data, g2Count, g2Data]
const RS_BLOCKS_H = [
  null,
  [17, 1, 9, 0, 0],
  [28, 1, 16, 0, 0],
  [22, 2, 13, 0, 0],
  [16, 4, 9, 0, 0],
  [22, 2, 11, 2, 12],
  [28, 4, 15, 0, 0],
  [26, 4, 13, 1, 14],
  [26, 4, 14, 2, 15],
  [24, 4, 12, 4, 13],
  [28, 6, 15, 2, 16],
  [24, 3, 12, 8, 13],
  [28, 7, 14, 4, 15],
  [22, 12, 11, 4, 12],
  [24, 11, 12, 5, 13],
  [24, 11, 12, 7, 13],
];

const RS_BLOCKS_M = [
  null,
  [10, 1, 16, 0, 0],
  [16, 1, 28, 0, 0],
  [26, 1, 44, 0, 0],
  [18, 2, 32, 0, 0],
  [24, 2, 43, 0, 0],
  [16, 4, 27, 0, 0],
  [18, 4, 31, 0, 0],
  [22, 2, 38, 2, 39],
  [22, 3, 36, 2, 37],
  [26, 4, 43, 1, 44],
  [30, 1, 50, 4, 51],
  [22, 6, 36, 2, 37],
  [22, 8, 37, 1, 38],
  [24, 4, 40, 5, 41],
  [24, 5, 41, 5, 42],
];

function computeBchFormat(ecBits, mask) {
  const data = (ecBits << 3) | mask;
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function computeBchVersion(version) {
  let rem = version << 12;
  for (let i = 17; i >= 12; i--) {
    if ((rem >> i) & 1) rem ^= 0x1f25 << (i - 12);
  }
  return (version << 12) | rem;
}

export function encodeQrMatrix(text, preferHighEc = true) {
  const utf8 = new TextEncoder().encode(String(text || 'https://klorixtech.sites.bd'));
  let ecLevel = preferHighEc ? 'H' : 'M';
  let table = ecLevel === 'H' ? RS_BLOCKS_H : RS_BLOCKS_M;
  let version = 0;

  const findVersion = (tbl) => {
    for (let v = 1; v <= 15; v++) {
      const [, g1c, g1d, g2c, g2d] = tbl[v];
      const totalDataBytes = g1c * g1d + g2c * g2d;
      const headerBits = 4 + (v <= 9 ? 8 : 16);
      const neededBytes = Math.ceil((headerBits + utf8.length * 8) / 8);
      if (neededBytes <= totalDataBytes) return v;
    }
    return 0;
  };

  version = findVersion(table);
  if (!version && ecLevel === 'H') {
    ecLevel = 'M';
    table = RS_BLOCKS_M;
    version = findVersion(table);
  }
  if (!version) {
    // Gracefully clamp super-long direct payloads so encoder never fails
    const trimmed = utf8.slice(0, 410);
    ecLevel = 'M';
    table = RS_BLOCKS_M;
    version = 15;
    return encodeQrMatrixFromBytes(trimmed, version, ecLevel, table);
  }
  return encodeQrMatrixFromBytes(utf8, version, ecLevel, table);
}

function encodeQrMatrixFromBytes(bytes, version, ecLevel, table) {
  const [ecPerBlock, g1c, g1d, g2c, g2d] = table[version];
  const totalDataBytes = g1c * g1d + g2c * g2d;

  // Build bit buffer: Mode (0100 = Byte) + Count + Data + Terminator + Pad
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
  const maxBits = totalDataBytes * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = new Uint8Array(totalDataBytes);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    dataBytes[byteIdx++] = b;
  }
  const padCycle = [0xec, 0x11];
  let padIdx = 0;
  while (byteIdx < totalDataBytes) {
    dataBytes[byteIdx++] = padCycle[padIdx++ & 1];
  }

  // Split into RS blocks & compute parity
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let b = 0; b < g1c; b++) {
    const slice = dataBytes.slice(offset, offset + g1d);
    offset += g1d;
    dataBlocks.push(slice);
    ecBlocks.push(rsEncode(slice, ecPerBlock));
  }
  for (let b = 0; b < g2c; b++) {
    const slice = dataBytes.slice(offset, offset + g2d);
    offset += g2d;
    dataBlocks.push(slice);
    ecBlocks.push(rsEncode(slice, ecPerBlock));
  }

  // Interleave codewords
  const maxDataLen = Math.max(g1d, g2d);
  const codewords = [];
  for (let i = 0; i < maxDataLen; i++) {
    for (let b = 0; b < dataBlocks.length; b++) {
      if (i < dataBlocks[b].length) codewords.push(dataBlocks[b][i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (let b = 0; b < ecBlocks.length; b++) {
      codewords.push(ecBlocks[b][i]);
    }
  }

  const size = 17 + 4 * version;
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
  const base = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      isFunc[r][c] = 1;
      base[r][c] = val ? 1 : 0;
    }
  };

  // Finder patterns + separators
  const placeFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (onBorder || inCore) ? 1 : 0);
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0 ? 1 : 0);
    setFunc(i, 6, i % 2 === 0 ? 1 : 0);
  }

  // Alignment patterns
  const centers = ALIGN_POS[version];
  for (let i = 0; i < centers.length; i++) {
    for (let j = 0; j < centers.length; j++) {
      const cr = centers[i];
      const cc = centers[j];
      if (isFunc[cr][cc]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(cr + dr, cc + dc, dist !== 1 ? 1 : 0);
        }
      }
    }
  }

  // Dark module & reserve format info areas
  setFunc(size - 8, 8, 1);
  for (let i = 0; i < 9; i++) {
    if (!isFunc[8][i]) setFunc(8, i, 0);
    if (!isFunc[i][8]) setFunc(i, 8, 0);
  }
  for (let i = size - 8; i < size; i++) {
    if (!isFunc[8][i]) setFunc(8, i, 0);
    if (!isFunc[i][8]) setFunc(i, 8, 0);
  }

  // Version info bits (version >= 7)
  if (version >= 7) {
    const vBits = computeBchVersion(version);
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >> i) & 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  // Place data bits in zigzag columns
  let bitIdx = 0;
  const totalCodeBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (!isFunc[r][c]) {
          let dark = 0;
          if (bitIdx < totalCodeBits) {
            dark = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          base[r][c] = dark;
        }
      }
    }
  }

  // Evaluate all 8 mask patterns & choose lowest penalty
  const maskFn = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_r, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ];

  const ecBits = ecLevel === 'H' ? 0b10 : 0b00; // ISO/IEC 18004: L=01, M=00, Q=11, H=10
  let bestScore = Infinity;
  let bestMatrix = null;

  for (let m = 0; m < 8; m++) {
    const mat = base.map((row) => new Uint8Array(row));
    const fn = maskFn[m];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && fn(r, c)) {
          mat[r][c] ^= 1;
        }
      }
    }

    // Write format info bits
    const fBits = computeBchFormat(ecBits, m);
    for (let i = 0; i <= 5; i++) mat[8][i] = (fBits >> (14 - i)) & 1;
    mat[8][7] = (fBits >> 8) & 1;
    mat[8][8] = (fBits >> 7) & 1;
    mat[7][8] = (fBits >> 6) & 1;
    for (let i = 9; i < 15; i++) mat[14 - i][8] = (fBits >> (14 - i)) & 1;

    for (let i = 0; i < 8; i++) mat[8][size - 1 - i] = (fBits >> i) & 1;
    for (let i = 0; i < 7; i++) mat[size - 1 - i][8] = (fBits >> (14 - i)) & 1;
    mat[size - 8][8] = 1;

    const score = scoreQrMask(mat, size);
    if (score < bestScore) {
      bestScore = score;
      bestMatrix = mat;
    }
  }

  return { size, version, ecLevel, matrix: bestMatrix };
}

function scoreQrMask(mat, size) {
  let score = 0;
  // Rule 1: Adjacent modules in row/column
  for (let r = 0; r < size; r++) {
    let runColor = mat[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (mat[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = mat[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c++) {
    let runColor = mat[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (mat[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = mat[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = mat[r][c];
      if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) {
        score += 3;
      }
    }
  }
  // Rule 4: Dark ratio balance
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) dark += mat[r][c];
  }
  const pct = (dark * 100) / (size * size);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

// ============================================================================
// 2. PRESETS, SILHOUETTE SHAPES & CENTER ICON DEFINITIONS
// ============================================================================
const COLOR_PRESETS = [
  { id: 'klorix', name: 'KLORIX Cyan', fg1: '#0284c7', fg2: '#0f172a', bg: '#ffffff', eye: '#ea580c', useGrad: true },
  { id: 'classic', name: 'Classic Ink', fg1: '#0f172a', fg2: '#0f172a', bg: '#ffffff', eye: '#0f172a', useGrad: false },
  { id: 'love', name: 'Love Crimson', fg1: '#e11d48', fg2: '#9f1239', bg: '#fff1f2', eye: '#be123c', useGrad: true },
  { id: 'emerald', name: 'Emerald Pro', fg1: '#059669', fg2: '#064e3b', bg: '#ffffff', eye: '#047857', useGrad: true },
  { id: 'violet', name: 'Royal Violet', fg1: '#7c3aed', fg2: '#1e1b4b', bg: '#ffffff', eye: '#c026d3', useGrad: true },
  { id: 'sunset', name: 'Sunset Flame', fg1: '#ea580c', fg2: '#be123c', bg: '#fffbeb', eye: '#9a3412', useGrad: true },
  { id: 'gold', name: 'Luxury Gold', fg1: '#92400e', fg2: '#451a03', bg: '#fefce8', eye: '#b45309', useGrad: true },
  { id: 'ocean', name: 'Deep Ocean', fg1: '#1d4ed8', fg2: '#0e7490', bg: '#f0f9ff', eye: '#1e3a8a', useGrad: true },
];

const ART_SHAPES = [
  { id: 'square', label: 'ক্লাসিক / ক্লিন', emoji: '⬜' },
  { id: 'banner', label: 'নেম কার্ড ব্যানার', emoji: '🏷️' },
  { id: 'circle', label: 'গোল ব্যাজ', emoji: '⭕' },
  { id: 'shield', label: 'শিল্ড ব্যাজ', emoji: '🛡️' },
  { id: 'phone', label: 'ফোন ফ্রেম', emoji: '📱' },
  { id: 'star', label: 'স্টার শেপ', emoji: '⭐' },
  { id: 'gift', label: 'গিফট বক্স', emoji: '🎁' },
  { id: 'heart', label: 'হার্ট শেপ', emoji: '❤️' },
];

const QUICK_STYLE_PRESETS = [
  {
    id: 'classic-minimal',
    name: 'Classic Black',
    desc: 'সিম্পল ও ক্লিন',
    preview: 'linear-gradient(135deg,#0f172a,#334155)',
    cfg: { artShape: 'square', dotStyle: 'square', eyeStyle: 'square', fg1: '#0f172a', fg2: '#0f172a', bg: '#ffffff', eyeColor: '#0f172a', useGrad: false, customEyeColor: false, centerIcon: 'none' },
  },
  {
    id: 'clean-rounded',
    name: 'Modern Clean',
    desc: 'স্মুথ রাউন্ডেড',
    preview: 'linear-gradient(135deg,#1e293b,#0284c7)',
    cfg: { artShape: 'square', dotStyle: 'rounded', eyeStyle: 'rounded', fg1: '#0f172a', fg2: '#0284c7', bg: '#ffffff', eyeColor: '#0284c7', useGrad: true, customEyeColor: true, centerIcon: 'none' },
  },
  {
    id: 'name-card',
    name: 'Pro Name Card',
    desc: 'নিচে নামের ব্যানার',
    preview: 'linear-gradient(135deg,#0369a1,#0f172a)',
    cfg: { artShape: 'banner', dotStyle: 'rounded', eyeStyle: 'rounded', fg1: '#0369a1', fg2: '#0f172a', bg: '#ffffff', eyeColor: '#0369a1', useGrad: true, customEyeColor: true, centerIcon: 'none', frameLabelFallback: 'SCAN ME' },
  },
  {
    id: 'klorix-brand',
    name: 'KLORIX Signature',
    desc: 'অফিসিয়াল ব্র্যান্ড',
    preview: 'linear-gradient(135deg,#0284c7,#ea580c)',
    cfg: { artShape: 'square', dotStyle: 'rounded', eyeStyle: 'rounded', fg1: '#0284c7', fg2: '#0f172a', bg: '#ffffff', eyeColor: '#ea580c', useGrad: true, customEyeColor: true, centerIcon: 'klorix' },
  },
  {
    id: 'navy-business',
    name: 'Navy Executive',
    desc: 'কর্পোরেট ও কার্ড',
    preview: 'linear-gradient(135deg,#1e3a8a,#1d4ed8)',
    cfg: { artShape: 'banner', dotStyle: 'square', eyeStyle: 'leaf', fg1: '#1e3a8a', fg2: '#1d4ed8', bg: '#f8fafc', eyeColor: '#0f172a', useGrad: true, customEyeColor: true, centerIcon: 'none', frameLabelFallback: 'SCAN ME' },
  },
  {
    id: 'emerald-badge',
    name: 'Emerald Circle',
    desc: 'গোল্ড/গ্রীন ব্যাজ',
    preview: 'linear-gradient(135deg,#059669,#064e3b)',
    cfg: { artShape: 'circle', dotStyle: 'dots', eyeStyle: 'circle', fg1: '#059669', fg2: '#064e3b', bg: '#ffffff', eyeColor: '#047857', useGrad: true, customEyeColor: true, centerIcon: 'none' },
  },
];

const DOT_STYLES = [
  { id: 'rounded', label: 'রাউন্ডেড' },
  { id: 'dots', label: 'গোল ডট' },
  { id: 'square', label: 'স্কয়ার' },
  { id: 'classy', label: 'ক্লাসি ফ্লুইড' },
  { id: 'diamond', label: 'ডায়মন্ড' },
  { id: 'heart', label: 'লাভ ডট ❤️' },
  { id: 'star', label: 'স্টার ডট ✨' },
];

const EYE_STYLES = [
  { id: 'rounded', label: 'রাউন্ডেড' },
  { id: 'square', label: 'স্কয়ার' },
  { id: 'circle', label: 'সার্কেল' },
  { id: 'leaf', label: 'লিফ / পাতা' },
  { id: 'heart', label: 'হার্ট আই ❤️' },
];

const CENTER_ICONS = [
  { id: 'none', label: 'লোগো ছাড়া', glyph: '✕', color: '#64748b' },
  { id: 'klorix', label: 'KLORIX', glyph: 'K', color: '#0284c7' },
  { id: 'heart', label: 'লাভ ❤️', glyph: '❤', color: '#e11d48' },
  { id: 'whatsapp', label: 'WhatsApp', glyph: 'WA', color: '#16a34a' },
  { id: 'facebook', label: 'Facebook', glyph: 'f', color: '#1877f2' },
  { id: 'youtube', label: 'YouTube', glyph: '▶', color: '#dc2626' },
  { id: 'link', label: 'Website', glyph: '🌐', color: '#0284c7' },
  { id: 'wifi', label: 'Wi-Fi', glyph: '📶', color: '#7c3aed' },
  { id: 'phone', label: 'Call', glyph: '📞', color: '#059669' },
  { id: 'gift', label: 'Gift', glyph: '🎁', color: '#ea580c' },
];

function getSiteGatewayBase() {
  const origin = window.location.origin;
  const pathname = window.location.pathname || '/';
  return `${origin}${pathname}#/qr/`;
}

function buildTargetPayload(st) {
  if (st.qrType === 'url') {
    const raw = String(st.url || '').trim();
    if (!raw) return 'https://klorixtech.sites.bd';
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  }
  if (st.qrType === 'text') {
    return String(st.text || '').trim() || 'KLORIX TECH — Dynamic QR Studio';
  }
  if (st.qrType === 'whatsapp') {
    const num = String(st.waPhone || '').replace(/[^\d]/g, '');
    const msg = encodeURIComponent(String(st.waMsg || '').trim());
    const cleanNum = num.startsWith('01') && num.length === 11 ? `88${num}` : num || '8801700000000';
    return msg ? `https://wa.me/${cleanNum}?text=${msg}` : `https://wa.me/${cleanNum}`;
  }
  if (st.qrType === 'phone') {
    const num = String(st.phoneNum || '').replace(/[^\d+]/g, '') || '+8801700000000';
    return `tel:${num}`;
  }
  if (st.qrType === 'email') {
    const addr = String(st.emailAddr || '').trim() || 'klorixtech@gmail.com';
    const sub = encodeURIComponent(String(st.emailSub || '').trim());
    return sub ? `mailto:${addr}?subject=${sub}` : `mailto:${addr}`;
  }
  if (st.qrType === 'wifi') {
    const ssid = String(st.wifiSsid || '').trim() || 'KLORIX-WiFi';
    const pass = String(st.wifiPass || '').trim();
    const enc = ['WPA', 'WEP', 'nopass'].includes(st.wifiEnc) ? st.wifiEnc : 'WPA';
    return `WIFI:T:${enc};S:${ssid.replace(/[;,:]/g, '')};P:${pass.replace(/[;,:]/g, '')};;`;
  }
  if (st.qrType === 'vcard') {
    const clean = (v) => String(v || '').replace(/[\r\n;]+/g, ' ').trim();
    const name = clean(st.vcName) || 'Your Name';
    const title = clean(st.vcTitle);
    const org = clean(st.vcOrg);
    const phone = String(st.vcPhone || '').replace(/[^\d+\-() ]/g, '').trim();
    const email = clean(st.vcEmail);
    const rawUrl = clean(st.vcUrl);
    const url = rawUrl ? (/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`) : '';
    const addr = clean(st.vcAddress);
    const note = clean(st.vcNote);
    const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${name}`, `N:${name};;;;`];
    if (org) lines.push(`ORG:${org}`);
    if (title) lines.push(`TITLE:${title}`);
    if (phone) lines.push(`TEL;TYPE=CELL:${phone}`);
    if (email) lines.push(`EMAIL:${email}`);
    if (url) lines.push(`URL:${url}`);
    if (addr) lines.push(`ADR:;;${addr};;;;`);
    if (note) lines.push(`NOTE:${note}`);
    lines.push('END:VCARD');
    return lines.join('\n');
  }
  return 'https://klorixtech.sites.bd';
}

function parseVcardPayload(payload) {
  const s = String(payload || '');
  const get = (re) => (s.match(re) || [])[1]?.trim() || '';
  return {
    name: get(/^FN:(.*)$/m),
    org: get(/^ORG:(.*)$/m),
    title: get(/^TITLE:(.*)$/m),
    phone: get(/^TEL[^:]*:(.*)$/m),
    email: get(/^EMAIL[^:]*:(.*)$/m),
    url: get(/^URL[^:]*:(.*)$/m),
    address: get(/^ADR[^:]*:;;([^;\r\n]*)/m),
    note: get(/^NOTE:(.*)$/m),
  };
}

function parseWifiPayload(payload) {
  const s = String(payload || '');
  const ssid = (s.match(/S:([^;]*)/) || [])[1] || '';
  const pass = (s.match(/P:([^;]*)/) || [])[1] || '';
  const enc = (s.match(/T:([^;]*)/) || [])[1] || 'WPA';
  return { ssid, pass, enc };
}

function isSafeOpenableUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(u.protocol);
  } catch {
    return false;
  }
}

// ============================================================================
// 3. ARTISTIC CANVAS & VECTOR SVG RENDERER (100% SCANNABLE SILHOUETTES!)
// ============================================================================
function drawHeartPath(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.86);
  ctx.bezierCurveTo(cx - r * 1.18, cy + r * 0.16, cx - r * 1.14, cy - r * 0.72, cx - r * 0.48, cy - r * 0.78);
  ctx.bezierCurveTo(cx - r * 0.14, cy - r * 0.82, cx, cy - r * 0.48, cx, cy - r * 0.36);
  ctx.bezierCurveTo(cx, cy - r * 0.48, cx + r * 0.14, cy - r * 0.82, cx + r * 0.48, cy - r * 0.78);
  ctx.bezierCurveTo(cx + r * 1.14, cy - r * 0.72, cx + r * 1.18, cy + r * 0.16, cx, cy + r * 0.86);
  ctx.closePath();
}

function drawShieldPath(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.94);
  ctx.lineTo(cx + r * 0.84, cy - r * 0.62);
  ctx.quadraticCurveTo(cx + r * 0.88, cy + r * 0.38, cx, cy + r * 0.96);
  ctx.quadraticCurveTo(cx - r * 0.88, cy + r * 0.38, cx - r * 0.84, cy - r * 0.62);
  ctx.closePath();
}

function drawStarBurstPath(ctx, cx, cy, outerR, innerR, points = 12) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const ang = (Math.PI * i) / points - Math.PI / 2;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawRoundedRectPath(ctx, x, y, w, h, rad) {
  const r = Math.min(rad, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMiniHeart(ctx, cx, cy, s) {
  const r = s * 0.52;
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.85);
  ctx.bezierCurveTo(cx - r * 1.15, cy + r * 0.1, cx - r * 1.08, cy - r * 0.72, cx - r * 0.45, cy - r * 0.75);
  ctx.bezierCurveTo(cx - r * 0.1, cy - r * 0.78, cx, cy - r * 0.42, cx, cy - r * 0.32);
  ctx.bezierCurveTo(cx, cy - r * 0.42, cx + r * 0.1, cy - r * 0.78, cx + r * 0.45, cy - r * 0.75);
  ctx.bezierCurveTo(cx + r * 1.08, cy - r * 0.72, cx + r * 1.15, cy + r * 0.1, cx, cy + r * 0.85);
  ctx.closePath();
  ctx.fill();
}

function drawMiniStar(ctx, cx, cy, s) {
  const rOut = s * 0.52;
  const rIn = s * 0.22;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? rOut : rIn;
    const ang = (Math.PI * i) / 4;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawModuleShape(ctx, x, y, cell, dotStyle) {
  const cx = x + cell / 2;
  const cy = y + cell / 2;
  if (dotStyle === 'dots') {
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.44, 0, Math.PI * 2);
    ctx.fill();
  } else if (dotStyle === 'rounded') {
    drawRoundedRectPath(ctx, x + cell * 0.06, y + cell * 0.06, cell * 0.88, cell * 0.88, cell * 0.32);
    ctx.fill();
  } else if (dotStyle === 'classy') {
    ctx.beginPath();
    const pad = cell * 0.04;
    const w = cell - pad * 2;
    const r = w * 0.44;
    ctx.moveTo(x + pad + r, y + pad);
    ctx.lineTo(x + pad + w, y + pad);
    ctx.lineTo(x + pad + w, y + pad + w - r);
    ctx.arcTo(x + pad + w, y + pad + w, x + pad + w - r, y + pad + w, r);
    ctx.lineTo(x + pad, y + pad + w);
    ctx.lineTo(x + pad, y + pad + r);
    ctx.arcTo(x + pad, y + pad, x + pad + r, y + pad, r);
    ctx.closePath();
    ctx.fill();
  } else if (dotStyle === 'diamond') {
    const r = cell * 0.49;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
  } else if (dotStyle === 'heart') {
    drawMiniHeart(ctx, cx, cy, cell * 0.96);
  } else if (dotStyle === 'star') {
    drawMiniStar(ctx, cx, cy, cell * 1.02);
  } else {
    ctx.fillRect(x - 0.25, y - 0.25, cell + 0.5, cell + 0.5);
  }
}

function drawFinderEye(ctx, x, y, cell, eyeStyle, eyeFill, bgFill) {
  const s7 = cell * 7;
  const s5 = cell * 5;
  const s3 = cell * 3;
  const cx = x + s7 / 2;
  const cy = y + s7 / 2;

  ctx.save();
  // Outer 7x7 ring
  ctx.fillStyle = eyeFill;
  if (eyeStyle === 'circle') {
    ctx.beginPath();
    ctx.arc(cx, cy, s7 / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bgFill;
    ctx.beginPath();
    ctx.arc(cx, cy, s5 / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = eyeFill;
    ctx.beginPath();
    ctx.arc(cx, cy, s3 / 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (eyeStyle === 'leaf') {
    drawRoundedRectPath(ctx, x, y, s7, s7, cell * 2.1);
    ctx.fill();
    ctx.fillStyle = bgFill;
    drawRoundedRectPath(ctx, x + cell, y + cell, s5, s5, cell * 1.4);
    ctx.fill();
    ctx.fillStyle = eyeFill;
    ctx.beginPath();
    const ix = x + cell * 2;
    const iy = y + cell * 2;
    const rad = cell * 1.4;
    ctx.moveTo(ix + rad, iy);
    ctx.lineTo(ix + s3, iy);
    ctx.lineTo(ix + s3, iy + s3 - rad);
    ctx.arcTo(ix + s3, iy + s3, ix + s3 - rad, iy + s3, rad);
    ctx.lineTo(ix, iy + s3);
    ctx.lineTo(ix, iy + rad);
    ctx.arcTo(ix, iy, ix + rad, iy, rad);
    ctx.closePath();
    ctx.fill();
  } else if (eyeStyle === 'heart') {
    drawRoundedRectPath(ctx, x, y, s7, s7, cell * 1.8);
    ctx.fill();
    ctx.fillStyle = bgFill;
    drawRoundedRectPath(ctx, x + cell, y + cell, s5, s5, cell * 1.2);
    ctx.fill();
    ctx.fillStyle = eyeFill;
    drawMiniHeart(ctx, cx, cy + cell * 0.1, s3 * 1.06);
  } else if (eyeStyle === 'rounded') {
    drawRoundedRectPath(ctx, x, y, s7, s7, cell * 1.7);
    ctx.fill();
    ctx.fillStyle = bgFill;
    drawRoundedRectPath(ctx, x + cell, y + cell, s5, s5, cell * 1.15);
    ctx.fill();
    ctx.fillStyle = eyeFill;
    drawRoundedRectPath(ctx, x + cell * 2, y + cell * 2, s3, s3, cell * 0.78);
    ctx.fill();
  } else {
    ctx.fillRect(x, y, s7, s7);
    ctx.fillStyle = bgFill;
    ctx.fillRect(x + cell, y + cell, s5, s5);
    ctx.fillStyle = eyeFill;
    ctx.fillRect(x + cell * 2, y + cell * 2, s3, s3);
  }
  ctx.restore();
}

function isFinderCell(r, c, n) {
  return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
}

// Deterministic pseudo-random for decorative silhouette fill dots
function decoHash(r, c) {
  const v = Math.sin(r * 127.1 + c * 311.7) * 43758.5453123;
  return v - Math.floor(v);
}

function createFillStyle(ctx, x0, y0, x1, y1, st) {
  if (!st.useGrad) return st.fg1;
  const g =
    st.gradType === 'radial'
      ? ctx.createRadialGradient((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 0.08, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 0.65)
      : st.gradType === 'vertical'
        ? ctx.createLinearGradient(x0, y0, x0, y1)
        : ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, st.fg1);
  g.addColorStop(1, st.fg2);
  return g;
}

export function renderArtisticQrToCanvas(canvas, qrText, st, uploadedImg = null, sizePx = 1000) {
  if (!canvas) return null;
  canvas.width = sizePx;
  canvas.height = sizePx;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const qr = encodeQrMatrix(qrText, true);
  const n = qr.size;
  const bg = st.bg || '#ffffff';

  ctx.clearRect(0, 0, sizePx, sizePx);
  if (!st.transparentBg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, sizePx, sizePx);
  }

  const cx = sizePx / 2;
  const cy = sizePx / 2;
  const mainFill = createFillStyle(ctx, sizePx * 0.1, sizePx * 0.1, sizePx * 0.9, sizePx * 0.9, st);
  const eyeFill = st.customEyeColor ? st.eyeColor : mainFill;

  // Determine QR placement box depending on artistic shape so the QR matrix is NEVER clipped!
  const hasSquareLabel = st.artShape === 'square' && Boolean(String(st.frameLabel || '').trim());
  let qrBox = hasSquareLabel ? sizePx * 0.7 : sizePx * 0.78;
  let qrX = (sizePx - qrBox) / 2;
  let qrY = hasSquareLabel ? sizePx * 0.095 : (sizePx - qrBox) / 2;
  let clipShapeFn = null;

  if (st.artShape === 'heart') {
    qrBox = sizePx * 0.47;
    qrX = cx - qrBox / 2;
    qrY = cy - qrBox * 0.56;
    clipShapeFn = () => drawHeartPath(ctx, cx, cy + sizePx * 0.03, sizePx * 0.45);
  } else if (st.artShape === 'circle') {
    qrBox = sizePx * 0.56;
    qrX = cx - qrBox / 2;
    qrY = cy - qrBox / 2;
    clipShapeFn = () => {
      ctx.beginPath();
      ctx.arc(cx, cy, sizePx * 0.455, 0, Math.PI * 2);
      ctx.closePath();
    };
  } else if (st.artShape === 'shield') {
    qrBox = sizePx * 0.5;
    qrX = cx - qrBox / 2;
    qrY = cy - qrBox * 0.58;
    clipShapeFn = () => drawShieldPath(ctx, cx, cy + sizePx * 0.01, sizePx * 0.455);
  } else if (st.artShape === 'star') {
    qrBox = sizePx * 0.51;
    qrX = cx - qrBox / 2;
    qrY = cy - qrBox / 2;
    clipShapeFn = () => drawStarBurstPath(ctx, cx, cy, sizePx * 0.47, sizePx * 0.37, 10);
  } else if (st.artShape === 'gift') {
    qrBox = sizePx * 0.58;
    qrX = cx - qrBox / 2;
    qrY = sizePx * 0.275;
  } else if (st.artShape === 'phone') {
    qrBox = sizePx * 0.54;
    qrX = cx - qrBox / 2;
    qrY = sizePx * 0.19;
  } else if (st.artShape === 'banner') {
    qrBox = sizePx * 0.64;
    qrX = cx - qrBox / 2;
    qrY = sizePx * 0.1;
  }

  const cell = qrBox / n;
  const quietPad = Math.max(cell * 2.1, sizePx * 0.025);

  // --- DRAW ARTISTIC SILHOUETTE / FRAME BACKGROUND ---
  if (clipShapeFn) {
    ctx.save();
    clipShapeFn();
    ctx.fillStyle = st.transparentBg ? '#ffffff' : bg;
    ctx.fill();

    // Fill silhouette outer zone with matching artistic QR-style decorative dots!
    ctx.save();
    ctx.clip();
    const decoCell = Math.max(cell * 1.05, sizePx / 56);
    const cols = Math.ceil(sizePx / decoCell);
    ctx.fillStyle = mainFill;
    ctx.globalAlpha = 0.24;
    const safeLeft = qrX - quietPad;
    const safeTop = qrY - quietPad;
    const safeRight = qrX + qrBox + quietPad;
    const safeBottom = qrY + qrBox + quietPad;
    for (let r = 0; r < cols; r++) {
      for (let c = 0; c < cols; c++) {
        const px = c * decoCell;
        const py = r * decoCell;
        if (px + decoCell > safeLeft && px < safeRight && py + decoCell > safeTop && py < safeBottom) continue;
        if (decoHash(r, c) > 0.46) {
          drawModuleShape(ctx, px, py, decoCell, st.dotStyle === 'square' ? 'rounded' : st.dotStyle);
        }
      }
    }
    ctx.restore();

    // Crisp outer silhouette border
    clipShapeFn();
    ctx.lineWidth = sizePx * 0.018;
    ctx.strokeStyle = mainFill;
    ctx.stroke();

    // Clean quiet-zone pad behind real QR code for 100% phone scannability
    ctx.fillStyle = st.transparentBg ? '#ffffff' : bg;
    drawRoundedRectPath(ctx, qrX - quietPad * 0.85, qrY - quietPad * 0.85, qrBox + quietPad * 1.7, qrBox + quietPad * 1.7, sizePx * 0.032);
    ctx.fill();
    ctx.restore();

    // Optional label on heart/circle/shield bottom if user typed a caption
    if (st.frameLabel && (st.artShape === 'circle' || st.artShape === 'shield')) {
      ctx.save();
      ctx.fillStyle = mainFill;
      ctx.font = `800 ${Math.round(sizePx * 0.042)}px "Plus Jakarta Sans", "Hind Siliguri", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.frameLabel.slice(0, 18), cx, qrY + qrBox + quietPad * 1.55);
      ctx.restore();
    }
  } else if (st.artShape === 'gift') {
    ctx.save();
    // Gift bow loops on top
    ctx.strokeStyle = mainFill;
    ctx.lineWidth = sizePx * 0.022;
    ctx.beginPath();
    ctx.ellipse(cx - sizePx * 0.12, sizePx * 0.135, sizePx * 0.11, sizePx * 0.062, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + sizePx * 0.12, sizePx * 0.135, sizePx * 0.11, sizePx * 0.062, 0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = mainFill;
    ctx.beginPath();
    ctx.arc(cx, sizePx * 0.16, sizePx * 0.038, 0, Math.PI * 2);
    ctx.fill();

    // Gift lid bar
    drawRoundedRectPath(ctx, sizePx * 0.11, sizePx * 0.18, sizePx * 0.78, sizePx * 0.075, sizePx * 0.02);
    ctx.fill();
    // Gift box frame
    ctx.lineWidth = sizePx * 0.018;
    ctx.strokeStyle = mainFill;
    ctx.fillStyle = st.transparentBg ? '#ffffff' : bg;
    drawRoundedRectPath(ctx, sizePx * 0.14, sizePx * 0.23, sizePx * 0.72, sizePx * 0.69, sizePx * 0.04);
    ctx.fill();
    ctx.stroke();
    // Ribbon label
    if (st.frameLabel) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(sizePx * 0.034)}px "Plus Jakarta Sans", "Hind Siliguri", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.frameLabel.slice(0, 20), cx, sizePx * 0.217);
    }
    ctx.restore();
  } else if (st.artShape === 'phone') {
    ctx.save();
    ctx.fillStyle = '#0f172a';
    drawRoundedRectPath(ctx, sizePx * 0.18, sizePx * 0.05, sizePx * 0.64, sizePx * 0.9, sizePx * 0.07);
    ctx.fill();
    // Inner screen
    ctx.fillStyle = st.transparentBg ? '#ffffff' : bg;
    drawRoundedRectPath(ctx, sizePx * 0.205, sizePx * 0.075, sizePx * 0.59, sizePx * 0.85, sizePx * 0.052);
    ctx.fill();
    // Dynamic island notch
    ctx.fillStyle = '#0f172a';
    drawRoundedRectPath(ctx, cx - sizePx * 0.09, sizePx * 0.095, sizePx * 0.18, sizePx * 0.034, sizePx * 0.017);
    ctx.fill();
    // Bottom pill CTA inside phone
    ctx.fillStyle = mainFill;
    drawRoundedRectPath(ctx, sizePx * 0.27, sizePx * 0.785, sizePx * 0.46, sizePx * 0.092, sizePx * 0.046);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(sizePx * 0.04)}px "Plus Jakarta Sans", "Hind Siliguri", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((st.frameLabel || 'SCAN ME').slice(0, 18), cx, sizePx * 0.832);
    ctx.restore();
  } else if (st.artShape === 'banner') {
    ctx.save();
    ctx.fillStyle = st.transparentBg ? '#ffffff' : bg;
    ctx.strokeStyle = mainFill;
    ctx.lineWidth = sizePx * 0.016;
    drawRoundedRectPath(ctx, sizePx * 0.1, sizePx * 0.05, sizePx * 0.8, sizePx * 0.74, sizePx * 0.045);
    ctx.fill();
    ctx.stroke();
    // Bottom callout ribbon
    ctx.fillStyle = mainFill;
    drawRoundedRectPath(ctx, sizePx * 0.1, sizePx * 0.815, sizePx * 0.8, sizePx * 0.125, sizePx * 0.036);
    ctx.fill();
    // Pointer triangle
    ctx.beginPath();
    ctx.moveTo(cx - sizePx * 0.045, sizePx * 0.82);
    ctx.lineTo(cx + sizePx * 0.045, sizePx * 0.82);
    ctx.lineTo(cx, sizePx * 0.772);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(sizePx * 0.052)}px "Plus Jakarta Sans", "Hind Siliguri", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((st.frameLabel || 'SCAN ME').slice(0, 20), cx, sizePx * 0.878);
    ctx.restore();
  } else {
    // Classic clean square card frame with optional crisp Name / Brand label below
    if (!st.transparentBg) {
      ctx.save();
      ctx.strokeStyle = 'rgba(15,23,42,0.10)';
      ctx.lineWidth = sizePx * 0.008;
      drawRoundedRectPath(ctx, sizePx * 0.04, sizePx * 0.04, sizePx * 0.92, sizePx * 0.92, sizePx * 0.044);
      ctx.stroke();
      ctx.restore();
    }
    const cleanLabel = String(st.frameLabel || '').trim();
    if (cleanLabel) {
      ctx.save();
      const dividerY = sizePx * 0.835;
      ctx.strokeStyle = 'rgba(15,23,42,0.08)';
      ctx.lineWidth = Math.max(2, sizePx * 0.003);
      ctx.beginPath();
      ctx.moveTo(sizePx * 0.14, dividerY);
      ctx.lineTo(sizePx * 0.86, dividerY);
      ctx.stroke();
      ctx.fillStyle = st.useGrad ? eyeFill : st.fg1 || '#0f172a';
      ctx.font = `800 ${Math.round(sizePx * 0.048)}px "Plus Jakarta Sans", "Hind Siliguri", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cleanLabel.slice(0, 26), cx, sizePx * 0.892);
      ctx.restore();
    }
  }

  // --- OPTIONAL PHOTO-ART OVERLAY BACKDROP (BLENDS UPLOADED PHOTO THROUGH QR!) ---
  const isPhotoArt = Boolean(uploadedImg && st.photoMode === 'art');
  if (isPhotoArt) {
    ctx.save();
    drawRoundedRectPath(ctx, qrX, qrY, qrBox, qrBox, sizePx * 0.02);
    ctx.clip();
    // Draw uploaded image cover-fitted inside QR box
    const iw = uploadedImg.naturalWidth || uploadedImg.width || 1;
    const ih = uploadedImg.naturalHeight || uploadedImg.height || 1;
    const scale = Math.max(qrBox / iw, qrBox / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(uploadedImg, qrX + (qrBox - dw) / 2, qrY + (qrBox - dh) / 2, dw, dh);
    // Light veil so dark/light contrast stays 100% scannable
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(qrX, qrY, qrBox, qrBox);
    ctx.restore();
  }

  // --- COMPUTE CENTER LOGO CUTOUT AREA (SAFE UNDER LEVEL-H 30% ERROR RECOVERY) ---
  const hasCenterBadge = (uploadedImg && st.photoMode === 'logo') || (!uploadedImg && st.centerIcon && st.centerIcon !== 'none');
  const cutoutRatio = hasCenterBadge ? 0.22 : 0;
  const cutMin = Math.floor(n * (0.5 - cutoutRatio / 2));
  const cutMax = Math.ceil(n * (0.5 + cutoutRatio / 2));

  // --- DRAW QR DATA MODULES ---
  const qrFill = createFillStyle(ctx, qrX, qrY, qrX + qrBox, qrY + qrBox, st);
  const qrEyeFill = st.customEyeColor ? st.eyeColor : qrFill;

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (isFinderCell(r, c, n)) continue;
      if (hasCenterBadge && r >= cutMin && r < cutMax && c >= cutMin && c < cutMax) continue;
      const x = qrX + c * cell;
      const y = qrY + r * cell;
      const dark = qr.matrix[r][c] === 1;

      if (isPhotoArt) {
        // High-contrast center micro-dots preserve the photo while guaranteeing camera scan!
        ctx.fillStyle = dark ? '#020617' : 'rgba(255,255,255,0.88)';
        ctx.beginPath();
        ctx.arc(x + cell / 2, y + cell / 2, cell * (dark ? 0.34 : 0.25), 0, Math.PI * 2);
        ctx.fill();
      } else if (dark) {
        ctx.fillStyle = qrFill;
        drawModuleShape(ctx, x, y, cell, st.dotStyle);
      }
    }
  }

  // --- DRAW 3 FINDER EYES ---
  const eyeBg = st.transparentBg && !isPhotoArt ? '#ffffff' : bg;
  if (isPhotoArt) {
    // Clean solid backing behind finder eyes in Photo-Art mode for instant lock-on
    ctx.fillStyle = '#ffffff';
    const pad = cell * 0.5;
    ctx.fillRect(qrX - pad, qrY - pad, cell * 7 + pad * 2, cell * 7 + pad * 2);
    ctx.fillRect(qrX + (n - 7) * cell - pad, qrY - pad, cell * 7 + pad * 2, cell * 7 + pad * 2);
    ctx.fillRect(qrX - pad, qrY + (n - 7) * cell - pad, cell * 7 + pad * 2, cell * 7 + pad * 2);
  }
  drawFinderEye(ctx, qrX, qrY, cell, st.eyeStyle, qrEyeFill, eyeBg);
  drawFinderEye(ctx, qrX + (n - 7) * cell, qrY, cell, st.eyeStyle, qrEyeFill, eyeBg);
  drawFinderEye(ctx, qrX, qrY + (n - 7) * cell, cell, st.eyeStyle, qrEyeFill, eyeBg);

  // --- DRAW CENTER LOGO / PHOTO BADGE ---
  if (hasCenterBadge) {
    const badgeSize = qrBox * 0.23;
    const bx = qrX + (qrBox - badgeSize) / 2;
    const by = qrY + (qrBox - badgeSize) / 2;
    const bcx = bx + badgeSize / 2;
    const bcy = by + badgeSize / 2;

    ctx.save();
    ctx.fillStyle = '#ffffff';
    if (st.logoShape === 'heart') {
      drawHeartPath(ctx, bcx, bcy + badgeSize * 0.02, badgeSize * 0.62);
      ctx.fill();
    } else if (st.logoShape === 'circle') {
      ctx.beginPath();
      ctx.arc(bcx, bcy, badgeSize * 0.56, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawRoundedRectPath(ctx, bx - badgeSize * 0.06, by - badgeSize * 0.06, badgeSize * 1.12, badgeSize * 1.12, badgeSize * 0.24);
      ctx.fill();
    }

    if (uploadedImg && st.photoMode === 'logo') {
      ctx.save();
      if (st.logoShape === 'heart') {
        drawHeartPath(ctx, bcx, bcy + badgeSize * 0.02, badgeSize * 0.52);
      } else if (st.logoShape === 'circle') {
        ctx.beginPath();
        ctx.arc(bcx, bcy, badgeSize * 0.48, 0, Math.PI * 2);
      } else {
        drawRoundedRectPath(ctx, bx, by, badgeSize, badgeSize, badgeSize * 0.2);
      }
      ctx.clip();
      const iw = uploadedImg.naturalWidth || uploadedImg.width || 1;
      const ih = uploadedImg.naturalHeight || uploadedImg.height || 1;
      const sc = Math.max(badgeSize / iw, badgeSize / ih);
      const dw = iw * sc;
      const dh = ih * sc;
      ctx.drawImage(uploadedImg, bcx - dw / 2, bcy - dh / 2, dw, dh);
      ctx.restore();
    } else {
      const iconDef = CENTER_ICONS.find((ic) => ic.id === st.centerIcon) || CENTER_ICONS[1];
      ctx.fillStyle = iconDef.color;
      if (st.logoShape === 'heart') {
        drawHeartPath(ctx, bcx, bcy + badgeSize * 0.02, badgeSize * 0.5);
        ctx.fill();
      } else if (st.logoShape === 'circle') {
        ctx.beginPath();
        ctx.arc(bcx, bcy, badgeSize * 0.46, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawRoundedRectPath(ctx, bx + badgeSize * 0.04, by + badgeSize * 0.04, badgeSize * 0.92, badgeSize * 0.92, badgeSize * 0.2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(badgeSize * (iconDef.glyph.length > 1 ? 0.38 : 0.52))}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(iconDef.glyph, bcx, bcy + badgeSize * 0.02);
    }
    ctx.restore();
  }

  return qr;
}

function buildQrSvgString(qrText, st) {
  const qr = encodeQrMatrix(qrText, true);
  const n = qr.size;
  const size = 1000;
  const cleanLabel = String(st.frameLabel || '').trim();
  const qrBox = cleanLabel ? 700 : 780;
  const qrX = (size - qrBox) / 2;
  const qrY = cleanLabel ? 92 : 110;
  const cell = qrBox / n;
  const fillRef = st.useGrad ? 'url(#kqrGrad)' : esc(st.fg1);
  const eyeRef = st.customEyeColor ? esc(st.eyeColor) : fillRef;
  const bg = esc(st.bg || '#ffffff');

  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">`);
  if (st.useGrad) {
    parts.push(
      `<defs><linearGradient id="kqrGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${esc(st.fg1)}"/><stop offset="100%" stop-color="${esc(st.fg2)}"/></linearGradient></defs>`,
    );
  }
  if (!st.transparentBg) {
    parts.push(`<rect width="${size}" height="${size}" rx="44" fill="${bg}"/>`);
    parts.push(`<rect x="40" y="40" width="920" height="920" rx="40" fill="none" stroke="rgba(15,23,42,0.10)" stroke-width="6"/>`);
  }

  // Modules
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (isFinderCell(r, c, n) || qr.matrix[r][c] !== 1) continue;
      const x = (qrX + c * cell).toFixed(2);
      const y = (qrY + r * cell).toFixed(2);
      const cx = (qrX + (c + 0.5) * cell).toFixed(2);
      const cy = (qrY + (r + 0.5) * cell).toFixed(2);
      if (st.dotStyle === 'dots') {
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${(cell * 0.44).toFixed(2)}" fill="${fillRef}"/>`);
      } else if (st.dotStyle === 'diamond') {
        const rr = cell * 0.48;
        parts.push(
          `<polygon points="${cx},${(Number(cy) - rr).toFixed(2)} ${(Number(cx) + rr).toFixed(2)},${cy} ${cx},${(Number(cy) + rr).toFixed(2)} ${(Number(cx) - rr).toFixed(2)},${cy}" fill="${fillRef}"/>`,
        );
      } else {
        const rad = st.dotStyle === 'square' ? 0 : (cell * 0.3).toFixed(2);
        parts.push(
          `<rect x="${x}" y="${y}" width="${(cell * 0.92).toFixed(2)}" height="${(cell * 0.92).toFixed(2)}" rx="${rad}" fill="${fillRef}"/>`,
        );
      }
    }
  }

  // Finder eyes
  const eyeCoords = [
    [qrX, qrY],
    [qrX + (n - 7) * cell, qrY],
    [qrX, qrY + (n - 7) * cell],
  ];
  const eyeRx = st.eyeStyle === 'square' ? 0 : st.eyeStyle === 'circle' ? cell * 3.5 : cell * 1.6;
  const innerRx = st.eyeStyle === 'square' ? 0 : st.eyeStyle === 'circle' ? cell * 1.5 : cell * 0.8;
  for (const [ex, ey] of eyeCoords) {
    parts.push(`<rect x="${ex.toFixed(2)}" y="${ey.toFixed(2)}" width="${(cell * 7).toFixed(2)}" height="${(cell * 7).toFixed(2)}" rx="${eyeRx.toFixed(2)}" fill="${eyeRef}"/>`);
    parts.push(`<rect x="${(ex + cell).toFixed(2)}" y="${(ey + cell).toFixed(2)}" width="${(cell * 5).toFixed(2)}" height="${(cell * 5).toFixed(2)}" rx="${(eyeRx * 0.7).toFixed(2)}" fill="${bg}"/>`);
    parts.push(`<rect x="${(ex + cell * 2).toFixed(2)}" y="${(ey + cell * 2).toFixed(2)}" width="${(cell * 3).toFixed(2)}" height="${(cell * 3).toFixed(2)}" rx="${innerRx.toFixed(2)}" fill="${eyeRef}"/>`);
  }

  if (cleanLabel) {
    parts.push(`<line x1="140" y1="835" x2="860" y2="835" stroke="rgba(15,23,42,0.08)" stroke-width="3"/>`);
    parts.push(
      `<text x="500" y="896" text-anchor="middle" dominant-baseline="middle" font-family="Plus Jakarta Sans, Hind Siliguri, sans-serif" font-size="46" font-weight="800" fill="${eyeRef}">${esc(cleanLabel.slice(0, 26))}</text>`,
    );
  }

  parts.push('</svg>');
  return parts.join('');
}

// ============================================================================
// 4. FULL-SCREEN KLORIX QR CODE STUDIO HTML + MOUNT / UNMOUNT
// ============================================================================
const DEFAULT_QR_STATE = () => ({
  activeTab: 'content', // content | design | logo | saved
  mode: 'direct', // direct (SIMPLE, offline, zero KLORIX redirect!) | dynamic (Advanced KLORIX gateway + saved)
  editingCode: null, // null for new, or existing codeId when editing saved QR
  draftCode: generateQrShortCode(6),
  savedNoticeCode: null,
  qrType: 'url',
  title: 'My QR Code',
  url: 'https://klorixtech.sites.bd',
  text: '',
  waPhone: '',
  waMsg: 'আসসালামু আলাইকুম, আমি আপনাদের সাথে যোগাযোগ করতে চাই।',
  phoneNum: '',
  emailAddr: '',
  emailSub: '',
  wifiSsid: '',
  wifiPass: '',
  wifiEnc: 'WPA',
  vcName: '',
  vcTitle: '',
  vcOrg: '',
  vcPhone: '',
  vcEmail: '',
  vcUrl: '',
  vcAddress: '',
  vcNote: '',
  note: '',
  autoRedirect: true,
  artShape: 'square',
  dotStyle: 'square',
  eyeStyle: 'square',
  fg1: '#0f172a',
  fg2: '#0f172a',
  bg: '#ffffff',
  eyeColor: '#0f172a',
  useGrad: false,
  gradType: 'diagonal',
  customEyeColor: false,
  transparentBg: false,
  frameLabel: '',
  centerIcon: 'none',
  logoShape: 'circle',
  photoMode: 'logo', // logo | art
  designMode: 'simple', // simple | advanced
});

let qrState = DEFAULT_QR_STATE();
let qrUploadedImg = null;
let qrMyList = [];
let qrLoadingList = false;
let qrCleanupFns = [];

export function renderQrMakerWorkspaceHtml() {
  return `
    <style id="klorix-qr-studio-css">
      body.klorix-qr-fullscreen footer,
      body.klorix-qr-fullscreen #floating-whatsapp-btn {
        display: none !important;
      }
      body.klorix-qr-fullscreen #app-view-root {
        min-height: 0 !important;
      }
      .kqr-shell {
        position: relative;
        margin-top: 76px;
        height: calc(100dvh - 76px);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        background: #f8fafc;
        color: #0f172a;
      }
      html.dark .kqr-shell {
        background: #060d1f;
        color: #f1f5f9;
      }
      .kqr-topbar {
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 18px;
        border-bottom: 1px solid rgba(15, 23, 42, 0.08);
        background: #ffffff;
      }
      html.dark .kqr-topbar {
        background: #0b1630;
        border-color: rgba(148, 163, 184, 0.14);
      }
      .kqr-tabs {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px;
        border-radius: 10px;
        background: #f1f5f9;
        border: 1px solid rgba(15, 23, 42, 0.06);
      }
      html.dark .kqr-tabs {
        background: #0f1f42;
        border-color: rgba(148, 163, 184, 0.16);
      }
      .kqr-tab {
        padding: 6px 13px;
        border-radius: 7px;
        font-size: 12px;
        font-weight: 700;
        color: #475569;
        cursor: pointer;
        transition: all 0.15s ease;
        white-space: nowrap;
      }
      html.dark .kqr-tab { color: #cbd5e1; }
      .kqr-tab.active {
        background: #0284c7;
        color: #ffffff;
        box-shadow: 0 2px 8px rgba(2, 132, 199, 0.25);
      }
      html.dark .kqr-tab.active {
        background: #00d2ff;
        color: #060d1f;
      }
      .kqr-body {
        flex: 1;
        min-height: 0;
        display: grid;
        grid-template-columns: minmax(440px, 1.08fr) minmax(380px, 0.92fr);
      }
      .kqr-left {
        min-height: 0;
        overflow-y: auto;
        padding: 18px 22px 24px;
        background: #ffffff;
        border-right: 1px solid rgba(15, 23, 42, 0.08);
      }
      html.dark .kqr-left {
        background: #09132a;
        border-color: rgba(148, 163, 184, 0.14);
      }
      .kqr-right {
        min-height: 0;
        display: flex;
        flex-direction: column;
        padding: 16px 20px;
        background: radial-gradient(circle at top right, rgba(2, 132, 199, 0.08), transparent 55%), #f1f5f9;
        overflow: hidden;
      }
      html.dark .kqr-right {
        background: radial-gradient(circle at top right, rgba(0, 210, 255, 0.08), transparent 55%), #071024;
      }
      .kqr-stage-wrap {
        flex: 1;
        min-height: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 6px;
      }
      .kqr-canvas-frame {
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 20px;
        padding: 12px;
        background: #ffffff;
        border: 1px solid rgba(15, 23, 42, 0.08);
        box-shadow: 0 18px 42px -18px rgba(15, 23, 42, 0.22);
      }
      html.dark .kqr-canvas-frame {
        background: #0f1b38;
        border-color: rgba(148, 163, 184, 0.18);
        box-shadow: 0 20px 48px -18px rgba(0, 0, 0, 0.65);
      }
      #kqr-live-canvas {
        display: block;
        border-radius: 12px;
        background-image: linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%);
        background-size: 16px 16px;
        background-position: 0 0, 0 8px, 8px -8px, -8px 0px;
      }
      .kqr-label {
        display: block;
        font-size: 11.5px;
        font-weight: 700;
        color: #334155;
        margin-bottom: 5px;
      }
      html.dark .kqr-label { color: #cbd5e1; }
      .kqr-input {
        width: 100%;
        border-radius: 9px;
        border: 1px solid rgba(15, 23, 42, 0.14);
        background: #f8fafc;
        color: #0f172a;
        padding: 8px 11px;
        font-size: 13px;
        outline: none;
        transition: border-color 0.15s;
      }
      .kqr-input:focus { border-color: #0284c7; background: #ffffff; }
      html.dark .kqr-input {
        background: #0f1f42;
        border-color: rgba(148, 163, 184, 0.22);
        color: #f8fafc;
      }
      html.dark .kqr-input:focus { border-color: #00d2ff; }
      .kqr-choice {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 3px;
        padding: 9px 8px;
        border-radius: 10px;
        border: 1px solid rgba(15, 23, 42, 0.1);
        background: #f8fafc;
        font-size: 11.5px;
        font-weight: 700;
        color: #334155;
        cursor: pointer;
        transition: all 0.15s;
      }
      html.dark .kqr-choice {
        background: #0f1f42;
        border-color: rgba(148, 163, 184, 0.18);
        color: #cbd5e1;
      }
      .kqr-choice.active {
        border-color: #0284c7;
        background: rgba(2, 132, 199, 0.1);
        color: #0369a1;
      }
      html.dark .kqr-choice.active {
        border-color: #00d2ff;
        background: rgba(0, 210, 255, 0.14);
        color: #38bdf8;
      }
      .kqr-deck {
        flex-shrink: 0;
        margin-top: 10px;
        border-radius: 14px;
        padding: 12px 14px;
        background: #ffffff;
        border: 1px solid rgba(15, 23, 42, 0.08);
      }
      html.dark .kqr-deck {
        background: #0b1630;
        border-color: rgba(148, 163, 184, 0.16);
      }
      @media (max-width: 960px) {
        .kqr-shell { height: auto; min-height: calc(100dvh - 76px); overflow: visible; }
        .kqr-topbar { flex-wrap: wrap; padding: 10px 12px; gap: 8px; }
        .kqr-tabs { width: 100%; overflow-x: auto; scrollbar-width: none; }
        .kqr-tabs::-webkit-scrollbar { display: none; }
        .kqr-tab { white-space: nowrap; flex-shrink: 0; font-size: 11px; padding: 6px 10px; }
        .kqr-body { grid-template-columns: 1fr; }
        .kqr-left { border-right: 0; border-bottom: 1px solid rgba(15, 23, 42, 0.08); padding: 14px 12px; }
        .kqr-right { min-height: 410px; padding: 14px 12px; }
        .kqr-input { font-size: 16px; }
      }
    </style>

    <section class="kqr-shell" id="klorix-qr-studio">
      <div class="kqr-topbar">
        <div class="flex items-center gap-2.5 min-w-0">
          <a href="#/tools" class="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">← টুলস</a>
          <div class="truncate">
            <h1 class="font-display text-sm font-extrabold tracking-tight sm:text-base">KLORIX QR Code Studio</h1>
          </div>
          <span class="hidden text-xs font-semibold text-emerald-600 dark:text-emerald-400 md:inline">১০০% ফ্রি · সিম্পল ও অ্যাডভান্সড</span>
        </div>

        <div class="kqr-tabs overflow-x-auto" role="tablist">
          <button type="button" class="kqr-tab active" data-kqr-tab="content">১. সিম্পল তৈরি</button>
          <button type="button" class="kqr-tab" data-kqr-tab="design">২. ডিজাইন ও রং</button>
          <button type="button" class="kqr-tab" data-kqr-tab="logo">৩. নিজের লোগো</button>
          <button type="button" class="kqr-tab" data-kqr-tab="saved">৪. সেভ করা (<span id="kqr-saved-count">0</span>)</button>
        </div>

        <div class="hidden items-center gap-2 lg:flex">
          <button type="button" id="kqr-btn-new-top" class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-sky-500 dark:border-slate-700 dark:text-slate-200">+ নতুন QR</button>
        </div>
      </div>

      <div class="kqr-body">
        <div class="kqr-left" id="kqr-left-pane"></div>

        <div class="kqr-right">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span id="kqr-mode-indicator" class="font-semibold text-emerald-700 dark:text-emerald-400">সিম্পল ডাইরেক্ট QR · সরাসরি স্ক্যান হয়ে ওপেন হবে</span>
            <span id="kqr-ec-indicator" class="font-mono text-[11px] text-slate-500 dark:text-slate-400">EC-H · 100% Scannable</span>
          </div>

          <div class="kqr-stage-wrap" id="kqr-stage-wrap">
            <div class="kqr-canvas-frame">
              <canvas id="kqr-live-canvas" width="900" height="900"></canvas>
            </div>
          </div>

          <div class="kqr-deck">
            <div class="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/70">
              <span id="kqr-encoded-url" class="truncate font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200"></span>
              <button type="button" id="kqr-btn-copy-link" class="shrink-0 font-bold text-sky-600 hover:underline dark:text-sky-400">কপি</button>
            </div>

            <div id="kqr-save-status" class="mt-2 hidden rounded-lg px-3 py-1.5 text-xs font-semibold"></div>

            <div class="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <button type="button" id="kqr-btn-dl-png" class="col-span-2 rounded-xl bg-orange-600 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-orange-500 sm:col-span-1">
                PNG ডাউনলোড (HD)
              </button>
              <button type="button" id="kqr-btn-dl-svg" class="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                SVG ভেক্টর
              </button>
              <button type="button" id="kqr-btn-save" class="rounded-xl bg-sky-600 px-3 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#060d1f]">
                ডায়নামিক সেভ
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function unmountQrMakerStudio() {
  document.body.classList.remove('klorix-qr-fullscreen');
  while (qrCleanupFns.length) {
    const fn = qrCleanupFns.pop();
    try {
      fn();
    } catch {
      // ignore
    }
  }
}

export function mountQrMakerStudio(appState) {
  unmountQrMakerStudio();
  const root = document.getElementById('klorix-qr-studio');
  if (!root) return;
  document.body.classList.add('klorix-qr-fullscreen');

  const leftPane = document.getElementById('kqr-left-pane');
  const stageWrap = document.getElementById('kqr-stage-wrap');
  const canvas = document.getElementById('kqr-live-canvas');
  const encodedUrlEl = document.getElementById('kqr-encoded-url');
  const modeIndicatorEl = document.getElementById('kqr-mode-indicator');
  const ecIndicatorEl = document.getElementById('kqr-ec-indicator');
  const saveStatusEl = document.getElementById('kqr-save-status');
  const saveBtn = document.getElementById('kqr-btn-save');
  const savedCountEl = document.getElementById('kqr-saved-count');

  const showNotice = (msg, isErr = false) => {
    if (!saveStatusEl) return;
    saveStatusEl.textContent = msg;
    saveStatusEl.className = isErr
      ? 'mt-2 rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300'
      : 'mt-2 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300';
  };

  const clearNotice = () => {
    if (saveStatusEl) saveStatusEl.className = 'mt-2 hidden rounded-lg px-3 py-1.5 text-xs font-semibold';
  };

  const getActiveQrEncodedText = () => {
    if (qrState.mode === 'dynamic') {
      const code = qrState.editingCode || sanitizeQrShortCode(qrState.draftCode) || generateQrShortCode(6);
      return `${getSiteGatewayBase()}${code}`;
    }
    return buildTargetPayload(qrState);
  };

  const fitCanvas = () => {
    if (!stageWrap || !canvas) return;
    const rect = stageWrap.getBoundingClientRect();
    const side = Math.max(200, Math.min(rect.width - 36, rect.height - 36, 440));
    canvas.style.width = `${Math.floor(side)}px`;
    canvas.style.height = `${Math.floor(side)}px`;
  };

  const redrawQr = () => {
    const encoded = getActiveQrEncodedText();
    const res = renderArtisticQrToCanvas(canvas, encoded, qrState, qrUploadedImg, 960);
    fitCanvas();
    if (encodedUrlEl) encodedUrlEl.textContent = encoded;
    if (modeIndicatorEl) {
      modeIndicatorEl.textContent =
        qrState.mode === 'dynamic'
          ? qrState.editingCode
            ? `অ্যাডভান্সড ডায়নামিক QR (#${qrState.editingCode}) · KLORIX হয়ে যাবে`
            : 'অ্যাডভান্সড ডায়নামিক QR · সেভ করলে KLORIX হয়ে ওপেন হবে'
          : 'সিম্পল ডাইরেক্ট QR · সরাসরি স্ক্যান হবে (কোনো KLORIX লিংক নেই)';
    }
    if (ecIndicatorEl && res) {
      ecIndicatorEl.textContent = `V${res.version} · EC-${res.ecLevel} · Scannable`;
    }
    if (saveBtn) {
      saveBtn.textContent =
        qrState.mode === 'direct'
          ? 'অ্যাডভান্সড সেভ'
          : qrState.editingCode
            ? 'আপডেট করুন'
            : 'ডায়নামিক সেভ';
    }
  };

  const loadSavedList = async () => {
    if (!appState?.user?.uid) return;
    qrLoadingList = true;
    if (qrState.activeTab === 'saved') renderLeftPane();
    qrMyList = await fetchMyQrCodes(appState.user.uid);
    qrLoadingList = false;
    if (savedCountEl) savedCountEl.textContent = String(qrMyList.length);
    if (qrState.activeTab === 'saved') renderLeftPane();
  };

  const renderLeftPane = () => {
    if (!leftPane) return;
    root.querySelectorAll('.kqr-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-kqr-tab') === qrState.activeTab);
    });

    if (qrState.activeTab === 'content') {
      const types = [
        { id: 'url', label: 'লিংক / URL', ico: '🌐' },
        { id: 'text', label: 'টেক্সট', ico: '📝' },
        { id: 'vcard', label: 'সম্পূর্ণ তথ্য', ico: '🪪' },
        { id: 'whatsapp', label: 'WhatsApp', ico: '💬' },
        { id: 'phone', label: 'ফোন কল', ico: '📞' },
        { id: 'email', label: 'ইমেইল', ico: '✉️' },
        { id: 'wifi', label: 'Wi-Fi', ico: '📶' },
      ];

      let typeFields = '';
      if (qrState.qrType === 'url') {
        typeFields = `
          <div>
            <label class="kqr-label">ওয়েবসাইট বা যেকোনো লিংক (URL)</label>
            <input id="kqr-in-url" type="url" class="kqr-input" placeholder="https://example.com বা যেকোনো পেজ লিংক" value="${esc(qrState.url)}" />
          </div>
        `;
      } else if (qrState.qrType === 'text') {
        typeFields = `
          <div>
            <label class="kqr-label">যেকোনো লেখা / টেক্সট / নোট (বাংলা বা ইংরেজি)</label>
            <textarea id="kqr-in-text" rows="4" class="kqr-input" placeholder="যে লেখাটি স্ক্যান করলে সরাসরি দেখাবে তা এখানে লিখুন...">${esc(qrState.text)}</textarea>
          </div>
        `;
      } else if (qrState.qrType === 'vcard') {
        typeFields = `
          <div class="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3">
            <p class="text-[11.5px] font-semibold text-emerald-800 dark:text-emerald-300">
              একটি QR কোডেই আপনার সম্পূর্ণ পরিচয় — নাম, পদবি, মোবাইল, ইমেইল, ওয়েবসাইট ও ঠিকানা। ফোন ক্যামেরা দিয়ে স্ক্যান করলেই সরাসরি <strong>Save to Contacts</strong> অপশন আসবে!
            </p>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="kqr-label">পুরো নাম (Full Name) *</label>
              <input id="kqr-in-vc-name" type="text" class="kqr-input" placeholder="যেমন: Tahasin Ahammed" value="${esc(qrState.vcName)}" />
            </div>
            <div>
              <label class="kqr-label">পদবি / পেশা (Title)</label>
              <input id="kqr-in-vc-title" type="text" class="kqr-input" placeholder="যেমন: Founder / Designer" value="${esc(qrState.vcTitle)}" />
            </div>
            <div>
              <label class="kqr-label">প্রতিষ্ঠান / শপ (Company)</label>
              <input id="kqr-in-vc-org" type="text" class="kqr-input" placeholder="যেমন: KLORIX TECH" value="${esc(qrState.vcOrg)}" />
            </div>
            <div>
              <label class="kqr-label">মোবাইল নাম্বার (Phone) *</label>
              <input id="kqr-in-vc-phone" type="tel" class="kqr-input" placeholder="+8801XXXXXXXXX" value="${esc(qrState.vcPhone)}" />
            </div>
            <div>
              <label class="kqr-label">ইমেইল (Email)</label>
              <input id="kqr-in-vc-email" type="email" class="kqr-input" placeholder="you@example.com" value="${esc(qrState.vcEmail)}" />
            </div>
            <div>
              <label class="kqr-label">ওয়েবসাইট / সোশ্যাল লিংক</label>
              <input id="kqr-in-vc-url" type="url" class="kqr-input" placeholder="https://..." value="${esc(qrState.vcUrl)}" />
            </div>
            <div class="sm:col-span-2">
              <label class="kqr-label">সম্পূর্ণ ঠিকানা (Full Address)</label>
              <input id="kqr-in-vc-address" type="text" class="kqr-input" placeholder="যেমন: House 12, Road 4, Comilla / Dhaka, Bangladesh" value="${esc(qrState.vcAddress)}" />
            </div>
            <div class="sm:col-span-2">
              <label class="kqr-label">অতিরিক্ত তথ্য / নোট (ঐচ্ছিক)</label>
              <input id="kqr-in-vc-note" type="text" class="kqr-input" placeholder="যেমন: WhatsApp Available · Digital Services" value="${esc(qrState.vcNote)}" />
            </div>
          </div>
        `;
      } else if (qrState.qrType === 'whatsapp') {
        typeFields = `
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="kqr-label">WhatsApp নাম্বার</label>
              <input id="kqr-in-wa-phone" type="text" class="kqr-input" placeholder="017XXXXXXXX বা 88017..." value="${esc(qrState.waPhone)}" />
            </div>
            <div>
              <label class="kqr-label">অটো মেসেজ (ঐচ্ছিক)</label>
              <input id="kqr-in-wa-msg" type="text" class="kqr-input" placeholder="হ্যালো, বিস্তারিত জানতে চাই..." value="${esc(qrState.waMsg)}" />
            </div>
          </div>
        `;
      } else if (qrState.qrType === 'phone') {
        typeFields = `
          <div>
            <label class="kqr-label">ফোন নাম্বার</label>
            <input id="kqr-in-phone" type="tel" class="kqr-input" placeholder="+8801700000000" value="${esc(qrState.phoneNum)}" />
          </div>
        `;
      } else if (qrState.qrType === 'email') {
        typeFields = `
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="kqr-label">ইমেইল অ্যাড্রেস</label>
              <input id="kqr-in-email" type="email" class="kqr-input" placeholder="name@example.com" value="${esc(qrState.emailAddr)}" />
            </div>
            <div>
              <label class="kqr-label">সাবজেক্ট (ঐচ্ছিক)</label>
              <input id="kqr-in-email-sub" type="text" class="kqr-input" placeholder="Inquiry via QR" value="${esc(qrState.emailSub)}" />
            </div>
          </div>
        `;
      } else if (qrState.qrType === 'wifi') {
        typeFields = `
          <div class="grid gap-3 sm:grid-cols-3">
            <div>
              <label class="kqr-label">Wi-Fi নাম (SSID)</label>
              <input id="kqr-in-wifi-ssid" type="text" class="kqr-input" placeholder="MyHomeWiFi" value="${esc(qrState.wifiSsid)}" />
            </div>
            <div>
              <label class="kqr-label">পাসওয়ার্ড</label>
              <input id="kqr-in-wifi-pass" type="text" class="kqr-input" placeholder="••••••••" value="${esc(qrState.wifiPass)}" />
            </div>
            <div>
              <label class="kqr-label">সিকিউরিটি</label>
              <select id="kqr-in-wifi-enc" class="kqr-input">
                <option value="WPA" ${qrState.wifiEnc === 'WPA' ? 'selected' : ''}>WPA / WPA2</option>
                <option value="WEP" ${qrState.wifiEnc === 'WEP' ? 'selected' : ''}>WEP</option>
                <option value="nopass" ${qrState.wifiEnc === 'nopass' ? 'selected' : ''}>Open (No Password)</option>
              </select>
            </div>
          </div>
        `;
      }

      leftPane.innerHTML = `
        <div class="space-y-4">
          <div class="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/60">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-extrabold">কিভাবে QR বানাতে চান?</span>
              <div class="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-950">
                <button type="button" data-kqr-mode="direct" class="rounded-md px-2.5 py-1.5 text-[11px] font-bold ${qrState.mode === 'direct' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'}">সিম্পল (সরাসরি QR)</button>
                <button type="button" data-kqr-mode="dynamic" class="rounded-md px-2.5 py-1.5 text-[11px] font-bold ${qrState.mode === 'dynamic' ? 'bg-sky-600 text-white dark:bg-[#00D2FF] dark:text-[#060d1f]' : 'text-slate-600 dark:text-slate-300'}">অ্যাডভান্সড (KLORIX)</button>
              </div>
            </div>
            <p class="mt-1.5 text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              ${
                qrState.mode === 'direct'
                  ? '<strong>সিম্পল ডাইরেক্ট মোড:</strong> আপনার লিংক, টেক্সট বা সম্পূর্ণ ঠিকানা/নাম্বার <strong>সরাসরি</strong> QR কোডে তৈরি হবে — কোনো KLORIX লিংক যাবে না এবং অফলাইনেও চিরদিন কাজ করবে।'
                  : '<strong>অ্যাডভান্সড ডায়নামিক মোড:</strong> সেভ করলে স্ক্যান প্রথমে KLORIX পেজে আসবে — এতে পরে QR কোড না বদলেই লিংক/তথ্য পরিবর্তন ও স্ক্যান সংখ্যা দেখা যাবে।'
              }
            </p>
          </div>

          <div>
            <label class="kqr-label">কনটেন্টের ধরন বাছাই করুন</label>
            <div class="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-7">
              ${types
                .map(
                  (t) => `
                <button type="button" data-kqr-type="${t.id}" class="kqr-choice ${qrState.qrType === t.id ? 'active' : ''}">
                  <span class="text-base leading-none">${t.ico}</span>
                  <span class="text-[10.5px] leading-tight">${t.label}</span>
                </button>
              `,
                )
                .join('')}
            </div>
          </div>

          ${typeFields}

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="kqr-label">QR-এর নিচে নাম / লেবেল (ঐচ্ছিক)</label>
              <input id="kqr-in-frame-label-quick" type="text" maxlength="26" class="kqr-input" placeholder="যেমন: আপনার নাম বা শপের নাম" value="${esc(qrState.frameLabel)}" />
            </div>
            ${
              qrState.mode === 'dynamic'
                ? `
              <div>
                <label class="kqr-label">সেভ করার শিরোনাম (Title)</label>
                <input id="kqr-in-title" type="text" class="kqr-input" placeholder="যেমন: আমার বিজনেস কার্ড" value="${esc(qrState.title)}" />
              </div>
            `
                : `
              <div class="flex items-end gap-2">
                <button type="button" data-kqr-tab="design" class="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">রং ও ডিজাইন →</button>
                <button type="button" data-kqr-tab="logo" class="flex-1 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2.5 text-xs font-bold text-sky-700 hover:border-sky-500 dark:text-[#00D2FF]">নিজের লোগো →</button>
              </div>
            `
            }
          </div>

          ${
            qrState.mode === 'dynamic'
              ? `
            <div class="grid gap-3 sm:grid-cols-2">
              <div>
                <label class="kqr-label">কাস্টম শর্ট কোড ${qrState.editingCode ? '(লক করা)' : '(ঐচ্ছিক)'}</label>
                <input id="kqr-in-code" type="text" class="kqr-input font-mono" ${qrState.editingCode ? 'disabled' : ''} placeholder="যেমন: myshop2026" value="${esc(qrState.editingCode || qrState.draftCode)}" />
              </div>
              <div>
                <label class="kqr-label">KLORIX পেজে দেখানোর ছোট নোট (ঐচ্ছিক)</label>
                <input id="kqr-in-note" type="text" class="kqr-input" placeholder="যেমন: স্বাগতম!" value="${esc(qrState.note)}" />
              </div>
            </div>
            ${
              ['url', 'whatsapp', 'phone', 'email'].includes(qrState.qrType)
                ? `
              <label class="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900/60">
                <input id="kqr-in-autoredirect" type="checkbox" ${qrState.autoRedirect ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
                <span>KLORIX পেজে ২.৫ সেকেন্ড পর অটোমেটিক ডেস্টিনেশন লিংকে নিয়ে যাবে</span>
              </label>
            `
                : ''
            }
          `
              : ''
          }
        </div>
      `;
    } else if (qrState.activeTab === 'design') {
      const isSimple = qrState.designMode !== 'advanced';
      leftPane.innerHTML = `
        <div class="space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/60">
            <div>
              <p class="text-xs font-extrabold">ডিজাইন মোড</p>
              <p class="text-[11px] text-slate-500 dark:text-slate-400">এক ক্লিকে প্রফেশনাল থিম নিন অথবা অ্যাডভান্সড কাস্টমাইজ করুন।</p>
            </div>
            <div class="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-950">
              <button type="button" data-kqr-dmode="simple" class="rounded-md px-3 py-1.5 text-[11px] font-bold ${isSimple ? 'bg-sky-600 text-white dark:bg-[#00D2FF] dark:text-[#060d1f]' : 'text-slate-600 dark:text-slate-300'}">সিম্পল / প্রিসেট</button>
              <button type="button" data-kqr-dmode="advanced" class="rounded-md px-3 py-1.5 text-[11px] font-bold ${!isSimple ? 'bg-sky-600 text-white dark:bg-[#00D2FF] dark:text-[#060d1f]' : 'text-slate-600 dark:text-slate-300'}">অ্যাডভান্সড</button>
            </div>
          </div>

          <div>
            <label class="kqr-label">রেডিমেড প্রফেশনাল ডিজাইন (১ ক্লিকে সেট করুন)</label>
            <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              ${QUICK_STYLE_PRESETS.map(
                (p) => `
                <button type="button" data-kqr-qpreset="${p.id}" class="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 text-left transition-colors hover:border-sky-500 dark:border-slate-700 dark:bg-slate-900/70">
                  <span class="h-8 w-8 shrink-0 rounded-lg shadow-inner" style="background:${p.preview}"></span>
                  <span class="min-w-0">
                    <span class="block truncate text-xs font-extrabold">${p.name}</span>
                    <span class="block truncate text-[10.5px] text-slate-500 dark:text-slate-400">${p.desc}</span>
                  </span>
                </button>
              `,
              ).join('')}
            </div>
          </div>

          <div>
            <label class="kqr-label">QR-এর নিচে বা ফ্রেমে নাম / লেখা (Name Label)</label>
            <input id="kqr-in-frame-label" type="text" class="kqr-input" maxlength="26" placeholder="যেমন: আপনার নাম, শপ বা SCAN ME (খালি রাখলে শুধু QR)" value="${esc(qrState.frameLabel)}" />
          </div>

          ${
            !isSimple
              ? `
          <div>
            <label class="kqr-label">আর্টিস্টিক শেপ ও ফ্রেম (ক্লাসিক, ব্যানার, গোল, শিল্ড, ফোন, হার্ট)</label>
            <div class="grid grid-cols-4 gap-2">
              ${ART_SHAPES.map(
                (s) => `
                <button type="button" data-kqr-shape="${s.id}" class="kqr-choice ${qrState.artShape === s.id ? 'active' : ''}">
                  <span class="text-lg leading-none">${s.emoji}</span>
                  <span class="text-[11px]">${s.label}</span>
                </button>
              `,
              ).join('')}
            </div>
          </div>
          `
              : ''
          }

          <div>
            <label class="kqr-label">QR ডট প্যাটার্ন (ডটের শেপ)</label>
            <div class="grid grid-cols-4 gap-2 sm:grid-cols-4">
              ${DOT_STYLES.map(
                (d) => `
                <button type="button" data-kqr-dot="${d.id}" class="kqr-choice ${qrState.dotStyle === d.id ? 'active' : ''}">
                  <span>${d.label}</span>
                </button>
              `,
              ).join('')}
            </div>
          </div>

          <div>
            <label class="kqr-label">কোনার আই স্টাইল (Finder Eyes)</label>
            <div class="grid grid-cols-5 gap-2">
              ${EYE_STYLES.map(
                (e) => `
                <button type="button" data-kqr-eye="${e.id}" class="kqr-choice ${qrState.eyeStyle === e.id ? 'active' : ''}">
                  <span class="text-[11px]">${e.label}</span>
                </button>
              `,
              ).join('')}
            </div>
          </div>

          <div>
            <label class="kqr-label">রেডিমেড প্রো কালার প্রিসেট</label>
            <div class="grid grid-cols-4 gap-2">
              ${COLOR_PRESETS.map(
                (p) => `
                <button type="button" data-kqr-preset="${p.id}" class="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left text-[11px] font-bold hover:border-sky-500 dark:border-slate-700 dark:bg-slate-900/60">
                  <span class="h-4 w-4 shrink-0 rounded-full" style="background:linear-gradient(135deg,${p.fg1},${p.fg2})"></span>
                  <span class="truncate">${p.name}</span>
                </button>
              `,
              ).join('')}
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label class="kqr-label">মূল রং ১</label>
              <input id="kqr-in-fg1" type="color" value="${esc(qrState.fg1)}" class="h-9 w-full cursor-pointer rounded-lg border border-slate-200 bg-transparent p-0.5 dark:border-slate-700" />
            </div>
            <div>
              <label class="kqr-label">গ্রেডিয়েন্ট রং ২</label>
              <input id="kqr-in-fg2" type="color" value="${esc(qrState.fg2)}" class="h-9 w-full cursor-pointer rounded-lg border border-slate-200 bg-transparent p-0.5 dark:border-slate-700" />
            </div>
            <div>
              <label class="kqr-label">ব্যাকগ্রাউন্ড</label>
              <input id="kqr-in-bg" type="color" value="${esc(qrState.bg)}" class="h-9 w-full cursor-pointer rounded-lg border border-slate-200 bg-transparent p-0.5 dark:border-slate-700" />
            </div>
            <div>
              <label class="kqr-label">কোনার আই রং</label>
              <input id="kqr-in-eye-color" type="color" value="${esc(qrState.eyeColor)}" class="h-9 w-full cursor-pointer rounded-lg border border-slate-200 bg-transparent p-0.5 dark:border-slate-700" />
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-4 text-xs font-semibold">
            <label class="flex cursor-pointer items-center gap-1.5">
              <input id="kqr-in-use-grad" type="checkbox" ${qrState.useGrad ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
              <span>গ্রেডিয়েন্ট কালার</span>
            </label>
            <label class="flex cursor-pointer items-center gap-1.5">
              <input id="kqr-in-custom-eye" type="checkbox" ${qrState.customEyeColor ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
              <span>আলাদা আই কালার</span>
            </label>
            <label class="flex cursor-pointer items-center gap-1.5">
              <input id="kqr-in-trans-bg" type="checkbox" ${qrState.transparentBg ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
              <span>ট্রান্সপারেন্ট PNG</span>
            </label>
          </div>
        </div>
      `;
    } else if (qrState.activeTab === 'logo') {
      leftPane.innerHTML = `
        <div class="space-y-5">
          <div class="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div class="text-xs font-extrabold">নিজের ছবি বা লোগো আপলোড করুন</div>
                <p class="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">মাঝখানে লোগো হিসেবে অথবা পুরো QR-এর পেছনে আর্ট-ফটো হিসেবে বসাতে পারবেন।</p>
              </div>
              <div class="flex items-center gap-2">
                <label class="cursor-pointer rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#060d1f]">
                  ছবি সিলেক্ট করুন
                  <input id="kqr-in-photo-file" type="file" accept="image/*" class="hidden" />
                </label>
                ${
                  qrUploadedImg
                    ? `<button type="button" id="kqr-btn-clear-photo" class="rounded-lg border border-rose-500/40 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-500/10">ছবি সরান</button>`
                    : ''
                }
              </div>
            </div>

            ${
              qrUploadedImg
                ? `
              <div class="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 dark:border-slate-700">
                <button type="button" data-kqr-photomode="logo" class="kqr-choice ${qrState.photoMode === 'logo' ? 'active' : ''}">
                  <span>মাঝখানে লোগো / ছবি</span>
                </button>
                <button type="button" data-kqr-photomode="art" class="kqr-choice ${qrState.photoMode === 'art' ? 'active' : ''}">
                  <span>পুরো ছবির উপর QR (Photo Art)</span>
                </button>
              </div>
            `
                : ''
            }
          </div>

          <div>
            <label class="kqr-label">লোগো বা ছবির শেপ</label>
            <div class="grid grid-cols-3 gap-2">
              <button type="button" data-kqr-logoshape="circle" class="kqr-choice ${qrState.logoShape === 'circle' ? 'active' : ''}">⭕ গোল (Circle)</button>
              <button type="button" data-kqr-logoshape="rounded" class="kqr-choice ${qrState.logoShape === 'rounded' ? 'active' : ''}">⬜ রাউন্ডেড বক্স</button>
              <button type="button" data-kqr-logoshape="heart" class="kqr-choice ${qrState.logoShape === 'heart' ? 'active' : ''}">❤️ লাভ (Heart)</button>
            </div>
          </div>

          <div>
            <label class="kqr-label">রেডিমেড সেন্টার আইকন (১ ক্লিকে বসান)</label>
            <div class="grid grid-cols-5 gap-2">
              ${CENTER_ICONS.map(
                (ic) => `
                <button type="button" data-kqr-icon="${ic.id}" class="kqr-choice ${!qrUploadedImg && qrState.centerIcon === ic.id ? 'active' : ''}">
                  <span class="flex h-7 w-7 items-center justify-center rounded-full text-xs font-black text-white" style="background:${ic.color}">${ic.glyph}</span>
                  <span class="text-[10.5px]">${ic.label}</span>
                </button>
              `,
              ).join('')}
            </div>
          </div>
        </div>
      `;
    } else {
      // Saved QRs Tab
      const listHtml = qrLoadingList
        ? `<div class="py-10 text-center text-xs text-slate-500">আপনার সেভ করা QR কোড লোড হচ্ছে...</div>`
        : qrMyList.length === 0
          ? `<div class="rounded-xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
               <p class="text-sm font-bold">এখনো কোনো ডায়নামিক QR কোড সেভ করা হয়নি</p>
               <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">‘১. কনটেন্ট’ ট্যাবে লিংক বা টেক্সট দিয়ে নিচের ‘ওয়েবসাইটে সেভ করুন’ বাটনে ক্লিক করুন।</p>
             </div>`
          : `<div class="space-y-2.5">
               ${qrMyList
                 .map((item) => {
                   const gwUrl = `${getSiteGatewayBase()}${item.code}`;
                   return `
                     <div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-900/60">
                       <div class="flex flex-wrap items-start justify-between gap-2">
                         <div class="min-w-0 flex-1">
                           <div class="flex items-center gap-2">
                             <span class="font-bold text-sm truncate">${esc(item.title)}</span>
                             <span class="font-mono text-[11px] font-semibold text-sky-600 dark:text-sky-400">#${esc(item.code)}</span>
                           </div>
                           <p class="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">${esc(item.targetValue)}</p>
                           <p class="mt-1 text-[11px] text-slate-400">ধরন: ${esc(item.qrType.toUpperCase())} · স্ক্যান: ${Number(item.scanCount || 0)}</p>
                         </div>
                         <div class="flex flex-wrap items-center gap-1.5">
                           <button type="button" data-kqr-load="${esc(item.code)}" class="rounded-lg bg-sky-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#060d1f]">এডিট / ডাউনলোড</button>
                           <a href="#/qr/${esc(item.code)}" class="rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-bold hover:border-sky-500 dark:border-slate-600">টেস্ট ওপেন</a>
                           <button type="button" data-kqr-copy-saved="${esc(gwUrl)}" class="rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-bold hover:border-sky-500 dark:border-slate-600">লিংক কপি</button>
                           <button type="button" data-kqr-del="${esc(item.code)}" class="rounded-lg border border-rose-500/40 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-500/10">ডিলিট</button>
                         </div>
                       </div>
                     </div>
                   `;
                 })
                 .join('')}
             </div>`;

      leftPane.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-extrabold">আপনার সেভ করা ডায়নামিক QR কোডসমূহ</h2>
              <p class="text-[11.5px] text-slate-500 dark:text-slate-400">যেকোনো সময় লিংক বা টেক্সট এডিট করুন—আগের প্রিন্ট করা QR কোডই নতুন লিংকে যাবে।</p>
            </div>
            <button type="button" id="kqr-btn-refresh-saved" class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold hover:border-sky-500 dark:border-slate-700">↻ রিফ্রেশ</button>
          </div>
          ${listHtml}
        </div>
      `;
    }
  };

  // --- DELEGATED EVENTS ---
  const onClick = async (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;

    const tabBtn = t.closest('[data-kqr-tab]');
    if (tabBtn) {
      qrState.activeTab = tabBtn.getAttribute('data-kqr-tab');
      renderLeftPane();
      if (qrState.activeTab === 'saved') void loadSavedList();
      return;
    }

    const modeBtn = t.closest('[data-kqr-mode]');
    if (modeBtn) {
      qrState.mode = modeBtn.getAttribute('data-kqr-mode');
      clearNotice();
      renderLeftPane();
      redrawQr();
      return;
    }

    const typeBtn = t.closest('[data-kqr-type]');
    if (typeBtn) {
      qrState.qrType = typeBtn.getAttribute('data-kqr-type');
      renderLeftPane();
      redrawQr();
      return;
    }

    const dmodeBtn = t.closest('[data-kqr-dmode]');
    if (dmodeBtn) {
      qrState.designMode = dmodeBtn.getAttribute('data-kqr-dmode') === 'advanced' ? 'advanced' : 'simple';
      renderLeftPane();
      return;
    }

    const qpBtn = t.closest('[data-kqr-qpreset]');
    if (qpBtn) {
      const qp = QUICK_STYLE_PRESETS.find((x) => x.id === qpBtn.getAttribute('data-kqr-qpreset'));
      if (qp) {
        const { frameLabelFallback, ...styleProps } = qp.cfg;
        Object.assign(qrState, styleProps);
        if (frameLabelFallback && !String(qrState.frameLabel || '').trim()) {
          qrState.frameLabel = frameLabelFallback;
        }
        renderLeftPane();
        redrawQr();
      }
      return;
    }

    const shapeBtn = t.closest('[data-kqr-shape]');
    if (shapeBtn) {
      qrState.artShape = shapeBtn.getAttribute('data-kqr-shape');
      renderLeftPane();
      redrawQr();
      return;
    }

    const dotBtn = t.closest('[data-kqr-dot]');
    if (dotBtn) {
      qrState.dotStyle = dotBtn.getAttribute('data-kqr-dot');
      renderLeftPane();
      redrawQr();
      return;
    }

    const eyeBtn = t.closest('[data-kqr-eye]');
    if (eyeBtn) {
      qrState.eyeStyle = eyeBtn.getAttribute('data-kqr-eye');
      renderLeftPane();
      redrawQr();
      return;
    }

    const presetBtn = t.closest('[data-kqr-preset]');
    if (presetBtn) {
      const p = COLOR_PRESETS.find((x) => x.id === presetBtn.getAttribute('data-kqr-preset'));
      if (p) {
        qrState.fg1 = p.fg1;
        qrState.fg2 = p.fg2;
        qrState.bg = p.bg;
        qrState.eyeColor = p.eye;
        qrState.useGrad = p.useGrad;
        qrState.customEyeColor = true;
        renderLeftPane();
        redrawQr();
      }
      return;
    }

    const logoShapeBtn = t.closest('[data-kqr-logoshape]');
    if (logoShapeBtn) {
      qrState.logoShape = logoShapeBtn.getAttribute('data-kqr-logoshape');
      renderLeftPane();
      redrawQr();
      return;
    }

    const photoModeBtn = t.closest('[data-kqr-photomode]');
    if (photoModeBtn) {
      qrState.photoMode = photoModeBtn.getAttribute('data-kqr-photomode');
      renderLeftPane();
      redrawQr();
      return;
    }

    const iconBtn = t.closest('[data-kqr-icon]');
    if (iconBtn) {
      qrUploadedImg = null;
      qrState.photoMode = 'logo';
      qrState.centerIcon = iconBtn.getAttribute('data-kqr-icon');
      renderLeftPane();
      redrawQr();
      return;
    }

    if (t.closest('#kqr-btn-clear-photo')) {
      qrUploadedImg = null;
      qrState.photoMode = 'logo';
      renderLeftPane();
      redrawQr();
      return;
    }

    if (t.closest('#kqr-btn-new-top')) {
      qrUploadedImg = null;
      qrState = DEFAULT_QR_STATE();
      clearNotice();
      renderLeftPane();
      redrawQr();
      return;
    }

    if (t.closest('#kqr-btn-refresh-saved')) {
      void loadSavedList();
      return;
    }

    const loadBtn = t.closest('[data-kqr-load]');
    if (loadBtn) {
      const code = loadBtn.getAttribute('data-kqr-load');
      const found = qrMyList.find((x) => x.code === code);
      if (found) {
        let style = {};
        try {
          style = JSON.parse(found.styleJson || '{}');
        } catch {
          style = {};
        }
        qrState = {
          ...DEFAULT_QR_STATE(),
          ...style,
          activeTab: 'content',
          mode: 'dynamic',
          editingCode: found.code,
          draftCode: found.code,
          title: found.title || 'My QR',
          qrType: found.qrType || 'url',
          note: found.note || '',
          autoRedirect: found.autoRedirect !== false,
        };
        // Populate type-specific input from targetValue
        if (found.qrType === 'url') qrState.url = found.targetValue;
        else if (found.qrType === 'text') qrState.text = found.targetValue;
        else if (found.qrType === 'phone') qrState.phoneNum = String(found.targetValue).replace(/^tel:/i, '');
        else if (found.qrType === 'email') {
          const [addr, q] = String(found.targetValue).replace(/^mailto:/i, '').split('?');
          qrState.emailAddr = addr || '';
          const params = new URLSearchParams(q || '');
          qrState.emailSub = params.get('subject') || '';
        } else if (found.qrType === 'whatsapp') {
          const m = String(found.targetValue).match(/wa\.me\/(\d+)(?:\?text=(.*))?/i);
          qrState.waPhone = m ? m[1] : found.targetValue;
          qrState.waMsg = m && m[2] ? decodeURIComponent(m[2]) : '';
        } else if (found.qrType === 'wifi') {
          const wf = parseWifiPayload(found.targetValue);
          qrState.wifiSsid = wf.ssid;
          qrState.wifiPass = wf.pass;
          qrState.wifiEnc = wf.enc;
        } else if (found.qrType === 'vcard') {
          const vc = parseVcardPayload(found.targetValue);
          qrState.vcName = vc.name;
          qrState.vcTitle = vc.title;
          qrState.vcOrg = vc.org;
          qrState.vcPhone = vc.phone;
          qrState.vcEmail = vc.email;
          qrState.vcUrl = vc.url;
          qrState.vcAddress = vc.address;
          qrState.vcNote = vc.note;
        }
        showNotice(`#${found.code} লোড করা হয়েছে — পরিবর্তন করে 'আপডেট করুন' চাপুন।`);
        renderLeftPane();
        redrawQr();
      }
      return;
    }

    const copySavedBtn = t.closest('[data-kqr-copy-saved]');
    if (copySavedBtn) {
      const url = copySavedBtn.getAttribute('data-kqr-copy-saved');
      try {
        await navigator.clipboard.writeText(url || '');
        showNotice('ডায়নামিক QR লিংক কপি হয়েছে!');
      } catch {
        // ignore
      }
      return;
    }

    const delBtn = t.closest('[data-kqr-del]');
    if (delBtn) {
      const code = delBtn.getAttribute('data-kqr-del');
      delBtn.setAttribute('disabled', 'true');
      delBtn.textContent = '...';
      try {
        await deleteDynamicQrCode(code);
        if (qrState.editingCode === code) {
          qrState.editingCode = null;
          qrState.draftCode = generateQrShortCode(6);
        }
        await loadSavedList();
        showNotice(`#${code} সফলভাবে ডিলিট করা হয়েছে।`);
        redrawQr();
      } catch (err) {
        showNotice(err?.message || 'ডিলিট করা যায়নি।', true);
      }
      return;
    }

    if (t.closest('#kqr-btn-copy-link')) {
      try {
        await navigator.clipboard.writeText(getActiveQrEncodedText());
        showNotice('QR লিংক ক্লিপবোর্ডে কপি হয়েছে!');
      } catch {
        // ignore
      }
      return;
    }

    if (t.closest('#kqr-btn-save')) {
      if (!appState?.user?.uid) {
        showNotice('ওয়েবসাইটে সেভ করতে আগে লগইন করুন।', true);
        return;
      }
      qrState.mode = 'dynamic';
      const targetValue = buildTargetPayload(qrState);
      const styleObj = {
        artShape: qrState.artShape,
        dotStyle: qrState.dotStyle,
        eyeStyle: qrState.eyeStyle,
        fg1: qrState.fg1,
        fg2: qrState.fg2,
        bg: qrState.bg,
        eyeColor: qrState.eyeColor,
        useGrad: qrState.useGrad,
        gradType: qrState.gradType,
        customEyeColor: qrState.customEyeColor,
        transparentBg: qrState.transparentBg,
        frameLabel: qrState.frameLabel,
        centerIcon: qrState.centerIcon,
        logoShape: qrState.logoShape,
      };
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'সেভ হচ্ছে...';
      }
      try {
        const res = await saveDynamicQrCode(
          appState.user,
          {
            code: qrState.editingCode || qrState.draftCode,
            title: qrState.title || 'My KLORIX QR',
            qrType: qrState.qrType,
            targetValue,
            note: qrState.note,
            autoRedirect: qrState.autoRedirect,
            styleJson: JSON.stringify(styleObj),
            isActive: true,
          },
          qrState.editingCode,
        );
        qrState.editingCode = res.code;
        qrState.draftCode = res.code;
        renderLeftPane();
        redrawQr();
        showNotice(
          res.updated
            ? `সফলভাবে আপডেট হয়েছে! স্ক্যান করলে KLORIX (#${res.code}) হয়ে নতুন কনটেন্টে যাবে।`
            : `ওয়েবসাইটে সেভ ও অ্যাক্টিভ হয়েছে! এখন HD PNG বা SVG ডাউনলোড করুন (#${res.code})।`,
        );
        void loadSavedList();
      } catch (err) {
        showNotice(err?.message || 'সেভ করা যায়নি — অন্য শর্ট কোড দিয়ে চেষ্টা করুন।', true);
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          redrawQr();
        }
      }
      return;
    }

    if (t.closest('#kqr-btn-dl-png')) {
      const offscreen = document.createElement('canvas');
      renderArtisticQrToCanvas(offscreen, getActiveQrEncodedText(), qrState, qrUploadedImg, 1600);
      const a = document.createElement('a');
      const slug = String(qrState.editingCode || qrState.title || 'klorix-qr')
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .slice(0, 36);
      a.download = `${slug || 'klorix-qr'}-HD.png`;
      a.href = offscreen.toDataURL('image/png');
      a.click();
      return;
    }

    if (t.closest('#kqr-btn-dl-svg')) {
      const svg = buildQrSvgString(getActiveQrEncodedText(), qrState);
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = `${qrState.editingCode || 'klorix-qr'}.svg`;
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      return;
    }
  };

  const onInput = (e) => {
    const el = e.target;
    if (!(el instanceof HTMLElement)) return;
    const id = el.id;
    if (id === 'kqr-in-url') qrState.url = el.value;
    else if (id === 'kqr-in-text') qrState.text = el.value;
    else if (id === 'kqr-in-wa-phone') qrState.waPhone = el.value;
    else if (id === 'kqr-in-wa-msg') qrState.waMsg = el.value;
    else if (id === 'kqr-in-phone') qrState.phoneNum = el.value;
    else if (id === 'kqr-in-email') qrState.emailAddr = el.value;
    else if (id === 'kqr-in-email-sub') qrState.emailSub = el.value;
    else if (id === 'kqr-in-wifi-ssid') qrState.wifiSsid = el.value;
    else if (id === 'kqr-in-wifi-pass') qrState.wifiPass = el.value;
    else if (id === 'kqr-in-wifi-enc') qrState.wifiEnc = el.value;
    else if (id === 'kqr-in-vc-name') qrState.vcName = el.value;
    else if (id === 'kqr-in-vc-title') qrState.vcTitle = el.value;
    else if (id === 'kqr-in-vc-org') qrState.vcOrg = el.value;
    else if (id === 'kqr-in-vc-phone') qrState.vcPhone = el.value;
    else if (id === 'kqr-in-vc-email') qrState.vcEmail = el.value;
    else if (id === 'kqr-in-vc-url') qrState.vcUrl = el.value;
    else if (id === 'kqr-in-vc-address') qrState.vcAddress = el.value;
    else if (id === 'kqr-in-vc-note') qrState.vcNote = el.value;
    else if (id === 'kqr-in-title') qrState.title = el.value;
    else if (id === 'kqr-in-code') qrState.draftCode = el.value;
    else if (id === 'kqr-in-note') qrState.note = el.value;
    else if (id === 'kqr-in-autoredirect') qrState.autoRedirect = el.checked;
    else if (id === 'kqr-in-frame-label' || id === 'kqr-in-frame-label-quick') qrState.frameLabel = el.value;
    else if (id === 'kqr-in-fg1') qrState.fg1 = el.value;
    else if (id === 'kqr-in-fg2') qrState.fg2 = el.value;
    else if (id === 'kqr-in-bg') qrState.bg = el.value;
    else if (id === 'kqr-in-eye-color') qrState.eyeColor = el.value;
    else if (id === 'kqr-in-use-grad') qrState.useGrad = el.checked;
    else if (id === 'kqr-in-custom-eye') qrState.customEyeColor = el.checked;
    else if (id === 'kqr-in-trans-bg') qrState.transparentBg = el.checked;
    else return;
    redrawQr();
  };

  const onChange = (e) => {
    const el = e.target;
    if (el instanceof HTMLInputElement && el.id === 'kqr-in-photo-file' && el.files?.[0]) {
      const file = el.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          qrUploadedImg = img;
          renderLeftPane();
          redrawQr();
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    }
  };

  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  root.addEventListener('change', onChange);
  qrCleanupFns.push(() => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('input', onInput);
    root.removeEventListener('change', onChange);
  });

  if (typeof ResizeObserver !== 'undefined' && stageWrap) {
    const ro = new ResizeObserver(() => fitCanvas());
    ro.observe(stageWrap);
    qrCleanupFns.push(() => ro.disconnect());
  }

  renderLeftPane();
  redrawQr();
  void loadSavedList();
}

// ============================================================================
// 5. BRANDED KLORIX DYNAMIC QR SCAN GATEWAY (#/qr/<code>) — PUBLIC, NO LOGIN!
// ============================================================================
let gatewayTimer = null;

export function unmountQrGatewayPage() {
  if (gatewayTimer) {
    clearInterval(gatewayTimer);
    gatewayTimer = null;
  }
}

export function renderQrGatewayPageHtml(appState, codeId) {
  const logoUrl = appState?.siteConfig?.logoUrl || './src/assets/klorix-logo.png';
  const brand = appState?.siteConfig?.brandName || 'KLORIX TECH';
  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container max-w-xl">
        <div id="kqr-gateway-card" class="kx-card overflow-hidden rounded-2xl p-7 text-center sm:p-10">
          <div class="mx-auto flex items-center justify-center gap-2.5">
            <img src="${esc(logoUrl)}" alt="${esc(brand)}" class="h-8 w-auto object-contain" />
          </div>
          <p class="mt-2 font-mono text-[11px] font-bold uppercase tracking-widest text-sky-600 dark:text-[#00D2FF]">
            Verified Dynamic QR · #${esc(codeId)}
          </p>
          <div id="kqr-gateway-body" class="mt-6">
            <p class="text-sm font-semibold kx-muted">QR ডেস্টিনেশন লোড হচ্ছে...</p>
          </div>
        </div>

        <div class="mt-5 text-center">
          <a href="#/tool/tool_inhouse_qr_studio" class="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:underline dark:text-[#00D2FF]">
            KLORIX দিয়ে সম্পূর্ণ ফ্রিতে নিজের ডায়নামিক QR কোড বানান →
          </a>
        </div>
      </div>
    </section>
  `;
}

export async function mountQrGatewayPage(codeId) {
  unmountQrGatewayPage();
  const bodyEl = document.getElementById('kqr-gateway-body');
  if (!bodyEl) return;

  const record = await fetchPublicQrCodeById(codeId);
  if (!record || record.isActive === false) {
    bodyEl.innerHTML = `
      <h1 class="font-display text-xl font-extrabold kx-text">এই QR কোডটি পাওয়া যায়নি</h1>
      <p class="mt-2 text-xs leading-relaxed kx-muted">কোডটি ডিলিট করা হয়ে থাকতে পারে অথবা ভুল লিংক ওপেন করা হয়েছে।</p>
      <a href="#/tool/tool_inhouse_qr_studio" class="mt-6 inline-block rounded-xl bg-sky-600 px-6 py-2.5 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#060d1f]">নতুন QR তৈরি করুন</a>
    `;
    return;
  }

  void recordQrCodeScan(record.code, record.scanCount);

  const type = record.qrType || 'url';
  const target = String(record.targetValue || '');
  const noteHtml = record.note
    ? `<p class="mt-2 text-xs leading-relaxed kx-muted">${esc(record.note)}</p>`
    : '';

  if (type === 'text') {
    bodyEl.innerHTML = `
      <h1 class="font-display text-2xl font-extrabold kx-text">${esc(record.title)}</h1>
      ${noteHtml}
      <div class="kx-card-alt mt-5 whitespace-pre-wrap break-words rounded-xl p-5 text-left text-sm leading-relaxed kx-text">${esc(target)}</div>
      <div class="mt-5 flex flex-wrap justify-center gap-2.5">
        <button type="button" id="kqr-gw-copy-text" class="rounded-xl bg-sky-600 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#060d1f]">টেক্সট কপি করুন</button>
      </div>
      <p id="kqr-gw-feedback" class="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400"></p>
    `;
    document.getElementById('kqr-gw-copy-text')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(target);
        const fb = document.getElementById('kqr-gw-feedback');
        if (fb) fb.textContent = 'টেক্সট ক্লিপবোর্ডে কপি হয়েছে!';
      } catch {
        // ignore
      }
    });
    return;
  }

  if (type === 'vcard') {
    const vc = parseVcardPayload(target);
    bodyEl.innerHTML = `
      <h1 class="font-display text-2xl font-extrabold kx-text">${esc(vc.name || record.title || 'Contact Card')}</h1>
      ${vc.title || vc.org ? `<p class="mt-1 text-xs font-semibold text-sky-600 dark:text-[#00D2FF]">${esc([vc.title, vc.org].filter(Boolean).join(' · '))}</p>` : ''}
      ${noteHtml}
      <div class="kx-card-alt mt-5 space-y-2.5 rounded-xl p-5 text-left text-xs">
        ${vc.phone ? `<div class="flex justify-between gap-2"><span class="kx-subtle">Phone</span><a href="tel:${esc(vc.phone)}" class="font-mono font-bold text-sky-600 hover:underline dark:text-[#00D2FF]">${esc(vc.phone)}</a></div>` : ''}
        ${vc.email ? `<div class="flex justify-between gap-2"><span class="kx-subtle">Email</span><a href="mailto:${esc(vc.email)}" class="truncate font-mono font-bold kx-text hover:underline">${esc(vc.email)}</a></div>` : ''}
        ${vc.url && isSafeOpenableUrl(vc.url) ? `<div class="flex justify-between gap-2"><span class="kx-subtle">Website</span><a href="${esc(vc.url)}" target="_blank" rel="noopener noreferrer" class="truncate font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">${esc(vc.url)}</a></div>` : ''}
        ${vc.address ? `<div class="flex justify-between gap-2"><span class="kx-subtle">Address</span><span class="text-right font-medium kx-text">${esc(vc.address)}</span></div>` : ''}
        ${vc.note ? `<div class="border-t kx-border pt-2 leading-relaxed kx-muted">${esc(vc.note)}</div>` : ''}
      </div>
      <div class="mt-5 flex flex-wrap justify-center gap-2.5">
        <button type="button" id="kqr-gw-dl-vcf" class="rounded-xl bg-sky-600 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#060d1f]">কন্ট্যাক্টে সেভ করুন (.vcf)</button>
      </div>
    `;
    document.getElementById('kqr-gw-dl-vcf')?.addEventListener('click', () => {
      const blob = new Blob([target], { type: 'text/vcard;charset=utf-8' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = `${String(vc.name || 'contact').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'contact'}.vcf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1500);
    });
    return;
  }

  if (type === 'wifi') {
    const wf = parseWifiPayload(target);
    bodyEl.innerHTML = `
      <h1 class="font-display text-2xl font-extrabold kx-text">${esc(record.title || 'Wi-Fi Access')}</h1>
      ${noteHtml}
      <div class="kx-card-alt mt-5 space-y-2.5 rounded-xl p-5 text-left text-xs">
        <div class="flex justify-between gap-2"><span class="kx-subtle">Network (SSID)</span><span class="font-mono font-bold kx-text">${esc(wf.ssid)}</span></div>
        <div class="flex justify-between gap-2"><span class="kx-subtle">Security</span><span class="font-mono font-bold kx-text">${esc(wf.enc)}</span></div>
        <div class="flex justify-between gap-2"><span class="kx-subtle">Password</span><span class="font-mono font-bold kx-text">${esc(wf.pass || '(Open)')}</span></div>
      </div>
      ${
        wf.pass
          ? `<button type="button" id="kqr-gw-copy-pass" class="mt-5 rounded-xl bg-sky-600 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#060d1f]">Wi-Fi পাসওয়ার্ড কপি করুন</button>`
          : ''
      }
      <p id="kqr-gw-feedback" class="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400"></p>
    `;
    document.getElementById('kqr-gw-copy-pass')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(wf.pass);
        const fb = document.getElementById('kqr-gw-feedback');
        if (fb) fb.textContent = 'পাসওয়ার্ড কপি হয়েছে!';
      } catch {
        // ignore
      }
    });
    return;
  }

  // Openable destination (URL / WhatsApp / Phone / Email)
  const safeHref = isSafeOpenableUrl(target) ? target : '';
  const actionLabel =
    type === 'whatsapp'
      ? 'WhatsApp চ্যাট ওপেন করুন →'
      : type === 'phone'
        ? 'এখনই কল করুন →'
        : type === 'email'
          ? 'ইমেইল পাঠান →'
          : 'লিংক ওপেন করুন →';

  bodyEl.innerHTML = `
    <h1 class="font-display text-2xl font-extrabold kx-text">${esc(record.title)}</h1>
    ${noteHtml}
    <div class="kx-card-alt mt-5 truncate rounded-xl px-4 py-3 font-mono text-xs font-semibold kx-text">${esc(target)}</div>
    <p id="kqr-gw-countdown" class="mt-3 text-xs font-semibold text-sky-600 dark:text-[#00D2FF]">
      ${record.autoRedirect && safeHref ? '২ সেকেন্ডের মধ্যে অটোমেটিক ওপেন হচ্ছে...' : 'নিচের বাটনে ক্লিক করে ওপেন করুন'}
    </p>
    <div class="mt-5 flex flex-wrap items-center justify-center gap-2.5">
      ${
        safeHref
          ? `<a href="${esc(safeHref)}" rel="noopener noreferrer" class="rounded-xl bg-sky-600 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#060d1f]">${actionLabel}</a>`
          : ''
      }
      ${
        record.autoRedirect && safeHref
          ? `<button type="button" id="kqr-gw-cancel" class="kx-card-alt rounded-xl px-4 py-2.5 text-xs font-bold kx-text">অটো-ওপেন থামান</button>`
          : ''
      }
      <button type="button" id="kqr-gw-copy-url" class="kx-card-alt rounded-xl px-4 py-2.5 text-xs font-bold kx-text">কপি</button>
    </div>
    <p id="kqr-gw-feedback" class="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400"></p>
  `;

  document.getElementById('kqr-gw-copy-url')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(target);
      const fb = document.getElementById('kqr-gw-feedback');
      if (fb) fb.textContent = 'লিংক কপি হয়েছে!';
    } catch {
      // ignore
    }
  });

  if (record.autoRedirect && safeHref) {
    let left = 2;
    const cdEl = document.getElementById('kqr-gw-countdown');
    document.getElementById('kqr-gw-cancel')?.addEventListener('click', () => {
      unmountQrGatewayPage();
      if (cdEl) cdEl.textContent = 'অটো-রিডাইরেক্ট থামানো হয়েছে। উপরের বাটনে ক্লিক করে ওপেন করতে পারেন।';
    });
    gatewayTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        unmountQrGatewayPage();
        window.location.assign(safeHref);
      } else if (cdEl) {
        cdEl.textContent = `${left} সেকেন্ডের মধ্যে অটোমেটিক ওপেন হচ্ছে...`;
      }
    }, 1000);
  }
}
