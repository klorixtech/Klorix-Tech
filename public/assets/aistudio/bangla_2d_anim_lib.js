/* =====================================================================
   BANGLA 2D ANIMATION PRO — Canvas 2D Engine Library
   Deterministic frame-based (30fps) jointed 2D character rig, IK limbs,
   7 presets (+ custom Look builder), 7 emotions, 8 smooth-blended gestures,
   walking, lip-sync, camera zoom/shake, 7 backgrounds, and 23 animated props.
   Logical stage: 540 × 960 (scales cleanly 2× to 1080 × 1920).
   NO Math.random() anywhere — renders are 100% deterministic.
===================================================================== */
(function () {
  'use strict';

  const STAGE_W = 540;
  const STAGE_H = 960;
  const LINE = '#2A1A12';
  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;

  /* -------------------------------------------------------------------
     MOTION HELPERS (exact bangla-2d-animation-pro formulas)
  ------------------------------------------------------------------- */
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const prog = (f, start, len) => clamp01((f - start) / Math.max(0.0001, len));
  const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const backOut = (p) => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);

  function keys(f, k) {
    if (!k || !k.length) return 0;
    if (f <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) {
      if (f <= k[i][0]) {
        const span = Math.max(0.0001, k[i][0] - k[i - 1][0]);
        return lerp(k[i - 1][1], k[i][1], easeInOut((f - k[i - 1][0]) / span));
      }
    }
    return k[k.length - 1][1];
  }

  function applyCamera(ctx, zoom, fx = 270, fy = 480) {
    const z = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
    ctx.translate(fx, fy);
    ctx.scale(z, z);
    ctx.translate(-fx, -fy);
  }

  function applyShake(ctx, f, amp) {
    if (!amp) return;
    ctx.translate(Math.sin(f * 2.3) * amp, Math.cos(f * 3.1) * amp * 0.6);
  }

  /* -------------------------------------------------------------------
     PRESETS, EMOTIONS, GESTURES, HAIR STYLES & LABELS
  ------------------------------------------------------------------- */
  const PRESETS = {
    youngMan: {
      skin: '#B7774A', hair: '#1b130f', top: '#4F86B5', bottom: '#27324C',
      hairStyle: 'side', labelBn: 'তরুণ (রাকিব)', labelEn: 'Young Man'
    },
    youngWoman: {
      skin: '#C4855A', hair: '#1d1310', top: '#C85470', bottom: '#4B2E4F',
      hairStyle: 'long', female: true, labelBn: 'তরুণী (নাদিয়া)', labelEn: 'Young Woman'
    },
    hijabWoman: {
      skin: '#C08157', hair: '#2F6F68', top: '#3F837A', bottom: '#27504B',
      hairStyle: 'hijab', female: true, labelBn: 'হিজাবী নারী (সুমাইয়া)', labelEn: 'Hijab Woman'
    },
    mother: {
      skin: '#B5764C', hair: '#20150f', top: '#A8473A', bottom: '#7C2F28',
      hairStyle: 'bun', female: true, labelBn: 'মা (আয়েশা)', labelEn: 'Mother'
    },
    elder: {
      skin: '#A66B42', hair: '#C9C5BF', top: '#EFE5CC', bottom: '#77818C',
      hairStyle: 'short', beard: '#D8D4CE', glasses: true, labelBn: 'মুরুব্বি (দাদা)', labelEn: 'Elder'
    },
    boy: {
      skin: '#B7774A', hair: '#1b130f', top: '#E0A63C', bottom: '#36506B',
      hairStyle: 'short', scale: 0.7, labelBn: 'ছেলে শিশু (রাফি)', labelEn: 'Boy'
    },
    girl: {
      skin: '#C4855A', hair: '#1d1310', top: '#7E67B5', bottom: '#45386A',
      hairStyle: 'bun', female: true, scale: 0.68, labelBn: 'মেয়ে শিশু (তানিয়া)', labelEn: 'Girl'
    }
  };

  const EMOTIONS = ['neutral', 'happy', 'sad', 'angry', 'surprised', 'worried', 'thinking'];
  const EMOTION_LABELS = {
    neutral: 'স্বাভাবিক',
    happy: 'খুশি',
    sad: 'দুঃখিত',
    angry: 'রাগান্বিত',
    surprised: 'বিস্মিত',
    worried: 'চিন্তিত',
    thinking: 'ভাবুক'
  };

  const GESTURES = ['idle', 'wave', 'point', 'explain', 'think', 'cheer', 'hold', 'hips'];
  const GESTURE_LABELS = {
    idle: 'স্থির',
    wave: 'হাত নাড়া',
    point: 'ইশারা',
    explain: 'বোঝানো',
    think: 'ভাবা',
    cheer: 'উল্লাস',
    hold: 'ধরা',
    hips: 'কোমরে হাত'
  };

  const HAIR_STYLES = [
    { id: 'short', label: 'ছোট চুল' },
    { id: 'side', label: 'সাইড সিঁথি' },
    { id: 'long', label: 'লম্বা চুল' },
    { id: 'bun', label: 'খোঁপা' },
    { id: 'hijab', label: 'হিজাব' },
    { id: 'bald', label: 'মাথা খালি' }
  ];

  /* -------------------------------------------------------------------
     PATH / RECT HELPERS FOR CANVAS 2D
  ------------------------------------------------------------------- */
  function roundRectPath(ctx, x, y, w, h, rx) {
    const r = Math.max(0, Math.min(rx || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  function fillRect(ctx, x, y, w, h, fill, rx = 4, stroke = LINE, strokeWidth = 3) {
    roundRectPath(ctx, x, y, w, h, rx);
    if (fill && fill !== 'none') {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke && strokeWidth > 0) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokeWidth;
      ctx.stroke();
    }
  }

  function drawCircle(ctx, cx, cy, r, fill, stroke = LINE, strokeWidth = 3) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    if (fill && fill !== 'none') {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke && strokeWidth > 0) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokeWidth;
      ctx.stroke();
    }
  }

  function drawEllipse(ctx, cx, cy, rx, ry, fill, stroke = LINE, strokeWidth = 3) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    if (fill && fill !== 'none') {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke && strokeWidth > 0) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokeWidth;
      ctx.stroke();
    }
  }

  function strokeAndFill(ctx, d, fill, stroke = LINE, strokeWidth = 3) {
    const p = new Path2D(d);
    if (fill && fill !== 'none') {
      ctx.fillStyle = fill;
      ctx.fill(p);
    }
    if (stroke && strokeWidth > 0) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokeWidth;
      ctx.stroke(p);
    }
  }

  /* -------------------------------------------------------------------
     TWO-BONE INVERSE KINEMATICS & CHARACTER RIG
  ------------------------------------------------------------------- */
  function ik(s, t, a, b, bend) {
    let dx = t[0] - s[0];
    let dy = t[1] - s[1];
    const d0 = Math.hypot(dx, dy) || 0.001;
    const d = Math.min(d0, a + b - 0.01);
    dx /= d0;
    dy /= d0;
    const x = (a * a - b * b + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, a * a - x * x)) * bend;
    return {
      j: [s[0] + dx * x - dy * h, s[1] + dy * x + dx * h],
      e: [s[0] + dx * d, s[1] + dy * d]
    };
  }

  function drawLimb(ctx, a, b, c, w, color) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.strokeStyle = LINE;
    ctx.lineWidth = w + 5;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke();
    ctx.restore();
  }

  function handTarget(g, side, f) {
    if (g === 'wave' && side === 1) return [108 + Math.sin(f / 3.5) * 14, -258];
    if (g === 'point' && side === 1) return [112, -212];
    if (g === 'explain') return [side * (84 + Math.sin(f / 11 + side) * 8), -166 + Math.sin(f / 9 + side * 2) * 10];
    if (g === 'think' && side === 1) return [16, -218];
    if (g === 'cheer') return [side * 98, -282 + Math.sin(f / 4) * 8];
    if (g === 'hold') return [side * 26, -160];
    if (g === 'hips') return [side * 34, -128];
    return [side * 54, -112];
  }

  const BROW_OFFSETS = {
    neutral: [0, 0],
    happy: [-2, -3],
    sad: [3, -5],
    angry: [-5, 5],
    surprised: [-9, -9],
    worried: [1, -7],
    thinking: [-7, 0]
  };

  function drawCharacter(ctx, opts) {
    const L = opts.look || PRESETS.youngMan;
    const f = Number.isFinite(opts.frame) ? opts.frame : 0;
    const x = Number.isFinite(opts.x) ? opts.x : 270;
    const y = Number.isFinite(opts.y) ? opts.y : 690;
    const emotion = BROW_OFFSETS[opts.emotion] ? opts.emotion : 'neutral';
    const gesture = GESTURES.includes(opts.gesture) ? opts.gesture : 'idle';
    const fromGesture = GESTURES.includes(opts.fromGesture) ? opts.fromGesture : 'idle';
    const blend = Number.isFinite(opts.blend) ? clamp01(opts.blend) : 1;
    const talk = Number.isFinite(opts.talk) ? Math.max(0, opts.talk) : 0;
    const walking = Boolean(opts.walking);
    const flip = Boolean(opts.flip);
    const lookAt = Number.isFinite(opts.lookAt) ? Math.max(-1, Math.min(1, opts.lookAt)) : 0;
    const hideLegs = Boolean(opts.hideLegs);
    const k = Number.isFinite(L.scale) ? L.scale : 1;
    const skin = L.skin || '#B7774A';
    const hair = L.hair || '#1b130f';
    const top = L.top || '#4F86B5';
    const bottom = L.bottom || '#27324C';
    const shoe = L.shoe || '#33241B';
    const hs = L.hairStyle || 'short';
    const female = Boolean(L.female);

    const w = f / 5;
    const bob = walking ? -Math.abs(Math.sin(w)) * 7 : Math.sin(f / 20) * 1.8;
    const tiltDeg = Math.sin(f / 37) * 1.5 + (emotion === 'sad' ? 6 : emotion === 'thinking' ? -5 : 0) + talk * 2;

    const foot = (side) => {
      if (!walking) return [side * 22, -8];
      const ph = w + (side > 0 ? Math.PI : 0);
      return [side * 10 + Math.cos(ph) * 34, -8 - Math.max(0, Math.sin(ph)) * 24];
    };

    const drawLeg = (side) => {
      const hip = [side * 18, -112 + bob];
      const r = ik(hip, foot(side), 55, 54, walking ? -1 : -side * 0.2);
      drawLimb(ctx, hip, r.j, r.e, 23, bottom);
      drawEllipse(ctx, r.e[0] + side * 4, r.e[1] + 3, 19, 9, shoe, LINE, 2.5);
    };

    const drawArm = (side) => {
      const sh = [side * (female ? 34 : 40), -208 + bob];
      const a = handTarget(fromGesture, side, f);
      const b = handTarget(gesture, side, f);
      let t = [a[0] + (b[0] - a[0]) * blend, a[1] + (b[1] - a[1]) * blend + bob];
      if (walking && gesture === 'idle') t = [t[0] + Math.sin(w) * side * 22, t[1]];
      const r = ik(sh, t, 54, 52, gesture === 'explain' || gesture === 'hold' ? side : -side);
      drawLimb(ctx, sh, r.j, r.e, 17, top);
      drawCircle(ctx, r.e[0], r.e[1], 11, skin, LINE, 2.5);
      if (gesture === 'point' && side === 1 && blend > 0.6) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(r.e[0] + 6, r.e[1] - 3);
        ctx.lineTo(r.e[0] + 24, r.e[1] - 3);
        ctx.strokeStyle = skin;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }
    };

    ctx.save();
    ctx.translate(x, y);
    ctx.scale((flip ? -1 : 1) * k, k);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Ground drop shadow
    if (!hideLegs) {
      ctx.save();
      ctx.globalAlpha = 0.18;
      drawEllipse(ctx, 0, 2, 62, 9, '#000', null, 0);
      ctx.restore();
      drawLeg(-1);
      drawLeg(1);
    }

    // Torso
    const torsoPath = female
      ? `M-34 ${-222 + bob} Q0 ${-234 + bob} 34 ${-222 + bob} L46 ${-92 + bob} Q0 ${-80 + bob} -46 ${-92 + bob} Z`
      : `M-43 ${-220 + bob} Q0 ${-236 + bob} 43 ${-220 + bob} L32 ${-106 + bob} Q0 ${-98 + bob} -32 ${-106 + bob} Z`;
    strokeAndFill(ctx, torsoPath, top, LINE, 3);

    // Subtle right-side torso shadow
    ctx.save();
    ctx.globalAlpha = 0.13;
    strokeAndFill(ctx, `M12 ${-220 + bob} Q34 ${-170 + bob} 24 ${-108 + bob} L32 ${-108 + bob} L42 ${-218 + bob} Z`, '#000', null, 0);
    ctx.restore();

    // Head
    ctx.save();
    ctx.translate(0, -270 + bob);
    ctx.rotate(tiltDeg * DEG);

    if (hs === 'long') {
      strokeAndFill(ctx, 'M-46 -8 Q-56 56 -38 70 L38 70 Q56 56 46 -8 Z', hair, LINE, 3);
    }
    if (hs === 'bun') {
      drawCircle(ctx, 0, -48, 19, hair, LINE, 3);
    }
    if (hs === 'hijab') {
      strokeAndFill(ctx, 'M-52 0 Q-52 -60 0 -60 Q52 -60 52 0 Q52 50 40 70 L-40 70 Q-52 50 -52 0 Z', hair, LINE, 3);
    }
    if (hs !== 'hijab') {
      ctx.fillStyle = skin;
      ctx.fillRect(-11, 30, 22, 24);
      drawCircle(ctx, -39, 2, 9, skin, LINE, 2.5);
      drawCircle(ctx, 39, 2, 9, skin, LINE, 2.5);
    }

    // Face shape
    strokeAndFill(ctx, 'M-39 -10 Q-39 -45 0 -45 Q39 -45 39 -10 Q39 42 0 44 Q-39 42 -39 -10 Z', skin, LINE, 3);

    // Subtle right cheek shadow
    ctx.save();
    ctx.globalAlpha = 0.1;
    strokeAndFill(ctx, 'M20 -36 Q40 -8 30 24 Q18 40 2 43 Q34 42 38 6 Q42 -24 20 -36 Z', '#000', null, 0);
    ctx.restore();

    // Front hair / hijab wrap
    if (hs === 'short' || hs === 'bun') {
      strokeAndFill(ctx, 'M-41 -8 Q-44 -52 0 -51 Q44 -52 41 -8 Q30 -32 0 -31 Q-30 -32 -41 -8 Z', hair, LINE, 2.5);
    } else if (hs === 'side' || hs === 'long') {
      strokeAndFill(ctx, 'M-42 -4 Q-48 -56 4 -53 Q46 -52 42 -4 Q36 -26 20 -33 Q0 -14 -34 -20 Z', hair, LINE, 2.5);
    } else if (hs === 'hijab') {
      strokeAndFill(ctx, 'M-39 -14 Q-20 -40 0 -40 Q20 -40 39 -14 Q34 -52 0 -52 Q-34 -52 -39 -14 Z', hair, LINE, 2);
    }

    // Beard
    if (L.beard) {
      strokeAndFill(ctx, 'M-34 10 Q-18 16 0 12 Q18 16 34 10 Q30 52 0 54 Q-30 52 -34 10 Z', L.beard, LINE, 2);
    }

    // Eyes, brows, lashes, blush
    const blink = (f + Math.round(Math.abs(x))) % 96 < 4;
    const eyeR = emotion === 'surprised' ? 7 : 5;
    const [bo, bi] = BROW_OFFSETS[emotion];

    [-1, 1].forEach((s) => {
      // Eyebrow
      ctx.beginPath();
      ctx.moveTo(s * 24, -16 + bo);
      ctx.lineTo(s * 8, -16 + bi);
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      if (blink) {
        ctx.beginPath();
        ctx.moveTo(s * 16 - 6, -3);
        ctx.lineTo(s * 16 + 6, -3);
        ctx.strokeStyle = LINE;
        ctx.lineWidth = 3;
        ctx.stroke();
      } else {
        drawEllipse(ctx, s * 16, -3, eyeR + 3, eyeR + 2, '#fff', LINE, 1.5);
        drawCircle(ctx, s * 16 + lookAt * 3, -2, eyeR - 1, '#22140E', null, 0);
        drawCircle(ctx, s * 16 + lookAt * 3 + 1.5, -4, 1.4, '#fff', null, 0);
      }

      if (female) {
        ctx.beginPath();
        ctx.moveTo(s * 23, -8);
        ctx.lineTo(s * 23 + s * 5, -11);
        ctx.strokeStyle = LINE;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (emotion === 'happy') {
        ctx.save();
        ctx.globalAlpha = 0.35;
        drawEllipse(ctx, s * 25, 11, 7, 4, '#E2645A', null, 0);
        ctx.restore();
      }
    });

    // Glasses
    if (L.glasses) {
      drawCircle(ctx, -16, -3, 12, null, LINE, 2.5);
      drawCircle(ctx, 16, -3, 12, null, LINE, 2.5);
      ctx.beginPath();
      ctx.moveTo(-4, -3);
      ctx.lineTo(4, -3);
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Nose
    ctx.save();
    ctx.globalAlpha = 0.6;
    strokeAndFill(ctx, `M${lookAt * 3} 0 q5 10 -2 11`, null, LINE, 2);
    ctx.restore();

    // Mustache
    if (L.mustache) {
      strokeAndFill(ctx, 'M-15 16 Q0 8 15 16', null, L.mustache, 6);
    }

    // Mouth (RMS lip-sync overrides static emotion mouth while speaking)
    const open = talk > 0.12
      ? 3 + Math.min(1, talk) * 11 * (0.65 + 0.35 * Math.abs(Math.sin(f * 1.7)))
      : 0;
    const mouthY = 22;
    if (open) {
      drawEllipse(ctx, lookAt * 3, mouthY, 9 + (f % 6 < 3 ? 2 : -1), open / 2 + 1, '#5A1F1A', LINE, 2);
    } else if (emotion === 'surprised') {
      drawCircle(ctx, 0, mouthY, 6, '#5A1F1A', null, 0);
    } else {
      const curve = emotion === 'happy' ? 13 : (emotion === 'sad' || emotion === 'angry') ? -9 : emotion === 'worried' ? -5 : 3;
      strokeAndFill(ctx, `M-12 ${mouthY} Q0 ${mouthY + curve} 12 ${mouthY}`, null, LINE, 3);
    }

    ctx.restore(); // end head

    drawArm(-1);
    drawArm(1);

    ctx.restore(); // end character
  }

  /* -------------------------------------------------------------------
     23 ANIMATED PROPS LIBRARY (exact coordinates & colors, origin=bottom centre)
  ------------------------------------------------------------------- */
  function withProp(ctx, x, y, s, drawFn) {
    const scale = Number.isFinite(s) ? s : 1;
    ctx.save();
    ctx.translate(x || 0, y || 0);
    ctx.scale(scale, scale);
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawFn(ctx);
    ctx.restore();
  }

  const PROPS = {
    Table(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        fillRect(g, -70, -62, 10, 62, '#7A4B2B', 4);
        fillRect(g, 60, -62, 10, 62, '#7A4B2B', 4);
        fillRect(g, -84, -76, 168, 16, '#A5683A', 4);
      });
    },
    Chair(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        fillRect(g, -32, -110, 10, 110, '#8A5732', 4);
        fillRect(g, -32, -56, 64, 12, '#A5683A', 4);
        fillRect(g, 22, -46, 10, 46, '#8A5732', 4);
      });
    },
    Bed(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        fillRect(g, -110, -100, 16, 100, '#7A4B2B', 4);
        fillRect(g, -96, -50, 200, 34, '#E9E1D2', 4);
        fillRect(g, -40, -54, 144, 40, '#5E7FA8', 4);
        fillRect(g, -88, -66, 46, 18, '#fff', 9);
        fillRect(g, 94, -18, 10, 18, '#7A4B2B', 4);
      });
    },
    Book(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        strokeAndFill(g, 'M0 -8 Q-24 -22 -46 -12 V-46 Q-24 -56 0 -42 Q24 -56 46 -46 V-12 Q24 -22 0 -8 Z', '#FBF5E6', LINE, 3);
        strokeAndFill(g, 'M0 -42 V-8', null, LINE, 3);
      });
    },
    Laptop(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        fillRect(g, -44, -66, 88, 56, '#39424E', 6);
        fillRect(g, -37, -60, 74, 44, '#9FD3F2', 2);
        strokeAndFill(g, 'M-58 0 L-46 -10 H46 L58 0 Z', '#C3CAD3', LINE, 3);
      });
    },
    Phone(ctx, x, y, s = 1, f = 0) {
      withProp(ctx, x, y, s, (g) => {
        fillRect(g, -18, -68, 36, 68, '#222', 8);
        fillRect(g, -13, -60, 26, 50, (Math.floor(f) % 30) < 15 ? '#8FE3C0' : '#9FD3F2', 2);
      });
    },
    TeaCup(ctx, x, y, s = 1, f = 0) {
      withProp(ctx, x, y, s, (g) => {
        strokeAndFill(g, 'M-18 -30 H18 L13 0 H-13 Z', '#fff', LINE, 3);
        strokeAndFill(g, 'M17 -24 q15 2 -3 15', null, LINE, 3);
        g.save();
        g.globalAlpha = 0.7;
        [-7, 7].forEach((i) => {
          const sx = 6 * Math.sin(f / 8 + i);
          strokeAndFill(g, `M${i} -38 q${sx} -9 0 -18 t0 -18`, null, '#fff', 3);
        });
        g.restore();
      });
    },
    Lamp(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        fillRect(g, -22, -8, 44, 8, '#555', 4);
        strokeAndFill(g, 'M0 -8 L-14 -52 L12 -78', null, LINE, 6);
        strokeAndFill(g, 'M2 -90 L36 -76 L28 -56 L-6 -72 Z', '#E4A22E', LINE, 3);
      });
    },
    Clock(ctx, x, y, s = 1, f = 0) {
      withProp(ctx, x, y, s, (g) => {
        drawCircle(g, 0, -34, 34, '#fff', LINE, 3);
        g.save();
        g.translate(0, -34);
        g.rotate((f * 6) * DEG);
        strokeAndFill(g, 'M0 0 V-22', null, LINE, 3);
        g.restore();
        g.save();
        g.translate(0, -34);
        g.rotate((f * 0.5) * DEG);
        strokeAndFill(g, 'M0 0 H16', null, LINE, 3);
        g.restore();
      });
    },
    Tree(ctx, x, y, s = 1, f = 0) {
      withProp(ctx, x, y, s, (g) => {
        fillRect(g, -10, -90, 20, 90, '#7A4B2B', 4);
        g.save();
        g.translate(0, -90);
        g.rotate((Math.sin(f / 30) * 2) * DEG);
        [[-34, -16], [34, -18], [0, -50], [0, -10]].forEach(([a, b], i) => {
          drawCircle(g, a, b, 38, i % 2 ? '#4E8B4A' : '#5E9E55', LINE, 3);
        });
        g.restore();
      });
    },
    House(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        fillRect(g, -80, -100, 160, 100, '#EBD9B4', 4);
        strokeAndFill(g, 'M-98 -96 L0 -166 L98 -96 Z', '#B5503A', LINE, 3);
        fillRect(g, -20, -58, 40, 58, '#7A4B2B', 4);
        fillRect(g, -64, -74, 30, 28, '#9FD3F2', 4);
        fillRect(g, 34, -74, 30, 28, '#9FD3F2', 4);
      });
    },
    School(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        fillRect(g, -120, -100, 240, 100, '#E8C07D', 4);
        strokeAndFill(g, 'M-40 -100 L0 -140 L40 -100 Z', '#B5503A', LINE, 3);
        [-100, -62, 40, 78].forEach((a) => fillRect(g, a, -76, 24, 30, '#9FD3F2', 4));
        fillRect(g, -20, -56, 40, 56, '#7A4B2B', 4);
        strokeAndFill(g, 'M0 -140 V-184', null, LINE, 3);
        strokeAndFill(g, 'M0 -184 h34 v22 h-34 Z', '#1F7A4D', LINE, 3);
      });
    },
    TeaStall(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        fillRect(g, -96, -150, 8, 150, '#7A4B2B', 4);
        fillRect(g, 88, -150, 8, 150, '#7A4B2B', 4);
        strokeAndFill(g, 'M-118 -146 L-92 -186 H92 L118 -146 Z', '#8E9AA3', LINE, 3);
        fillRect(g, -92, -62, 184, 62, '#A5683A', 4);
        [-60, -30, 0].forEach((a) => fillRect(g, a, -84, 20, 22, '#F3D58A', 4));
        drawEllipse(g, 52, -80, 24, 18, '#C3CAD3', LINE, 3);
      });
    },
    Rickshaw(ctx, x, y, s = 1, f = 0) {
      withProp(ctx, x, y, s, (g) => {
        const rot = (f * 8) * DEG;
        [-60, 62].forEach((c) => {
          g.save();
          g.translate(c, -32);
          drawCircle(g, 0, 0, 32, null, LINE, 6);
          g.rotate(rot);
          strokeAndFill(g, 'M-30 0 H30 M0 -30 V30', null, LINE, 3);
          g.restore();
        });
        strokeAndFill(g, 'M-60 -32 L-10 -38 L62 -32 M-10 -38 L30 -86 L62 -32 M30 -86 h24', null, LINE, 6);
        fillRect(g, -92, -84, 62, 28, '#C8451E', 4);
        strokeAndFill(g, 'M-94 -84 Q-96 -150 -36 -142 L-40 -120 Q-74 -122 -72 -84 Z', '#2F6F68', LINE, 3);
      });
    },
    Car(ctx, x, y, s = 1, f = 0) {
      withProp(ctx, x, y, s, (g) => {
        strokeAndFill(g, 'M-90 -18 V-46 L-52 -52 L-30 -84 H34 L58 -52 L90 -46 V-18 Z', '#C8451E', LINE, 3);
        strokeAndFill(g, 'M-40 -54 L-24 -76 H-2 V-54 Z M8 -54 V-76 H30 L46 -54 Z', '#9FD3F2', LINE, 3);
        const rot = (f * 8) * DEG;
        [-52, 52].forEach((c) => {
          g.save();
          g.translate(c, -16);
          g.rotate(rot);
          drawCircle(g, 0, 0, 17, '#222', LINE, 3);
          strokeAndFill(g, 'M-8 0 H8', null, '#ddd', 3);
          g.restore();
        });
      });
    },
    Money(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        [0, 1, 2].forEach((i) => {
          g.save();
          g.translate(i * 4, -i * 9);
          fillRect(g, -36, -20, 72, 20, '#7FBF86', 4);
          drawCircle(g, 0, -10, 6, '#D9F0D9', LINE, 3);
          g.restore();
        });
      });
    },
    Bag(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        strokeAndFill(g, 'M-16 -58 q16 -26 32 0', null, LINE, 3);
        fillRect(g, -34, -58, 68, 58, '#3F5F8A', 14);
        fillRect(g, -22, -30, 44, 22, '#56789F', 4);
      });
    },
    Paper(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        fillRect(g, -32, -86, 64, 86, '#fff', 4);
        [-68, -54, -40, -26].forEach((a) => strokeAndFill(g, `M-20 ${a} H20`, null, '#999', 3));
      });
    },
    Trophy(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        fillRect(g, -24, -12, 48, 12, '#7A4B2B', 4);
        strokeAndFill(g, 'M0 -12 V-34', null, LINE, 8);
        strokeAndFill(g, 'M-30 -78 H30 Q26 -34 0 -34 Q-26 -34 -30 -78 Z', '#F2C14E', LINE, 3);
        strokeAndFill(g, 'M-30 -70 q-20 4 2 24 M30 -70 q20 4 -2 24', null, LINE, 3);
      });
    },
    Bulb(ctx, x, y, s = 1, f = 0) {
      withProp(ctx, x, y, s, (g) => {
        g.save();
        g.globalAlpha = 0.25 + 0.15 * Math.sin(f / 6);
        drawCircle(g, 0, -44, 40, '#FFE27A', null, 0);
        g.restore();
        drawCircle(g, 0, -44, 22, '#FFD84D', LINE, 3);
        fillRect(g, -10, -23, 20, 18, '#AAB2BA', 4);
      });
    },
    Cloud(ctx, x, y, s = 1) {
      withProp(ctx, x, y, s, (g) => {
        strokeAndFill(g, 'M-52 0 Q-70 -30 -34 -32 Q-22 -62 10 -46 Q44 -58 46 -28 Q72 -22 52 0 Z', '#fff', LINE, 3);
      });
    },
    Sun(ctx, x, y, s = 1, f = 0) {
      withProp(ctx, x, y, s, (g) => {
        g.save();
        g.rotate((f * 0.6) * DEG);
        [0, 45, 90, 135, 180, 225, 270, 315].forEach((a) => {
          g.save();
          g.rotate(a * DEG);
          strokeAndFill(g, 'M0 -42 V-56', null, '#E4A22E', 6);
          g.restore();
        });
        g.restore();
        drawCircle(g, 0, 0, 30, '#FFCB47', LINE, 3);
      });
    },
    Rain(ctx, f = 0) {
      ctx.save();
      ctx.strokeStyle = '#9FC3E8';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      for (let i = 0; i < 60; i++) {
        const rx = (i * 97) % 560;
        const ry = (i * 173 + f * 22) % 980;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 5, ry + 18);
      }
      ctx.stroke();
      ctx.restore();
    }
  };

  const PROP_META = [
    { id: 'Table', label: 'টেবিল', defaultY: 695, defaultS: 1, defaultLayer: 'near' },
    { id: 'Chair', label: 'চেয়ার', defaultY: 690, defaultS: 0.95, defaultLayer: 'far' },
    { id: 'Bed', label: 'বিছানা', defaultY: 690, defaultS: 1, defaultLayer: 'far' },
    { id: 'Book', label: 'বই', defaultY: 620, defaultS: 0.85, defaultLayer: 'near' },
    { id: 'Laptop', label: 'ল্যাপটপ', defaultY: 622, defaultS: 0.85, defaultLayer: 'near' },
    { id: 'Phone', label: 'ফোন', defaultY: 560, defaultS: 0.8, defaultLayer: 'near' },
    { id: 'TeaCup', label: 'চায়ের কাপ', defaultY: 620, defaultS: 0.85, defaultLayer: 'near' },
    { id: 'Lamp', label: 'ল্যাম্প', defaultY: 620, defaultS: 0.9, defaultLayer: 'far' },
    { id: 'Clock', label: 'ঘড়ি', defaultY: 260, defaultS: 0.9, defaultLayer: 'far' },
    { id: 'Tree', label: 'গাছ', defaultY: 660, defaultS: 1.25, defaultLayer: 'far' },
    { id: 'House', label: 'বাড়ি', defaultY: 650, defaultS: 1.1, defaultLayer: 'far' },
    { id: 'School', label: 'স্কুল', defaultY: 645, defaultS: 1.05, defaultLayer: 'far' },
    { id: 'TeaStall', label: 'চায়ের দোকান', defaultY: 670, defaultS: 1.15, defaultLayer: 'far' },
    { id: 'Rickshaw', label: 'রিকশা', defaultY: 690, defaultS: 1.05, defaultLayer: 'far' },
    { id: 'Car', label: 'গাড়ি', defaultY: 690, defaultS: 1.05, defaultLayer: 'far' },
    { id: 'Money', label: 'টাকা', defaultY: 618, defaultS: 0.85, defaultLayer: 'near' },
    { id: 'Bag', label: 'ব্যাগ', defaultY: 690, defaultS: 0.85, defaultLayer: 'near' },
    { id: 'Paper', label: 'কাগজ', defaultY: 520, defaultS: 0.85, defaultLayer: 'near' },
    { id: 'Trophy', label: 'ট্রফি', defaultY: 618, defaultS: 0.9, defaultLayer: 'near' },
    { id: 'Bulb', label: 'বাল্ব আইডিয়া', defaultY: 320, defaultS: 0.9, defaultLayer: 'far' },
    { id: 'Cloud', label: 'মেঘ', defaultY: 210, defaultS: 1.05, defaultLayer: 'far' },
    { id: 'Sun', label: 'সূর্য', defaultY: 185, defaultS: 1, defaultLayer: 'far' },
    { id: 'Rain', label: 'বৃষ্টি', defaultY: 0, defaultS: 1, defaultLayer: 'effect' }
  ];

  const PROP_NAMES = PROP_META.map((p) => p.id);

  /* -------------------------------------------------------------------
     BACKGROUNDS (flat warm editorial aesthetic, floor line = y 690)
  ------------------------------------------------------------------- */
  const BACKGROUNDS = [
    { id: 'cream', label: 'ক্রিম স্টুডিও' },
    { id: 'room', label: 'ঘরের ভেতর' },
    { id: 'village', label: 'গ্রামের পথ' },
    { id: 'school', label: 'স্কুল প্রাঙ্গণ' },
    { id: 'teastall', label: 'বিকেলের বাজার' },
    { id: 'rainy', label: 'বৃষ্টির রাস্তা' },
    { id: 'night', label: 'রাতের আকাশ' }
  ];

  function drawBackground(ctx, id, f = 0) {
    const floorY = 670;
    if (id === 'room') {
      ctx.fillStyle = '#F2E7D3';
      ctx.fillRect(0, 0, STAGE_W, floorY);
      // Warm window
      fillRect(ctx, 320, 170, 150, 180, '#B9DCF0', 8, LINE, 3);
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(395, 170); ctx.lineTo(395, 350);
      ctx.moveTo(320, 260); ctx.lineTo(470, 260);
      ctx.stroke();
      // Wall baseboard
      ctx.fillStyle = '#D9C3A3';
      ctx.fillRect(0, floorY - 24, STAGE_W, 24);
      // Wooden floor
      ctx.fillStyle = '#B8895D';
      ctx.fillRect(0, floorY, STAGE_W, STAGE_H - floorY);
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, floorY); ctx.lineTo(STAGE_W, floorY);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(42,26,18,0.16)';
      ctx.lineWidth = 2;
      for (let i = 1; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(0, floorY + i * 48); ctx.lineTo(STAGE_W, floorY + i * 48);
        ctx.stroke();
      }
      return;
    }

    if (id === 'village') {
      const sky = ctx.createLinearGradient(0, 0, 0, floorY);
      sky.addColorStop(0, '#9ED1F0');
      sky.addColorStop(1, '#E6F3F8');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, STAGE_W, floorY);
      // Distant soft hills
      strokeAndFill(ctx, 'M-20 670 Q120 520 270 610 Q420 510 560 670 Z', '#87BA7A', null, 0);
      // Ground & dirt path
      ctx.fillStyle = '#73AD5F';
      ctx.fillRect(0, floorY - 25, STAGE_W, STAGE_H - floorY + 25);
      ctx.fillStyle = '#C9A87C';
      ctx.fillRect(0, 680, STAGE_W, 120);
      ctx.fillStyle = '#5D924D';
      ctx.fillRect(0, 800, STAGE_W, STAGE_H - 800);
      ctx.strokeStyle = 'rgba(42,26,18,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 680); ctx.lineTo(STAGE_W, 680);
      ctx.stroke();
      return;
    }

    if (id === 'school') {
      const sky = ctx.createLinearGradient(0, 0, 0, floorY);
      sky.addColorStop(0, '#8CC8ED');
      sky.addColorStop(1, '#F5EEDB');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, STAGE_W, floorY);
      ctx.fillStyle = '#8BC06E';
      ctx.fillRect(0, floorY - 22, STAGE_W, 90);
      ctx.fillStyle = '#D6C4A4';
      ctx.fillRect(0, 682, STAGE_W, STAGE_H - 682);
      ctx.strokeStyle = 'rgba(42,26,18,0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 682); ctx.lineTo(STAGE_W, 682);
      ctx.stroke();
      return;
    }

    if (id === 'teastall') {
      const sky = ctx.createLinearGradient(0, 0, 0, floorY);
      sky.addColorStop(0, '#F5B885');
      sky.addColorStop(0.65, '#FBE2BC');
      sky.addColorStop(1, '#EFE1CA');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, STAGE_W, floorY);
      // Warm street ground
      ctx.fillStyle = '#B89B7A';
      ctx.fillRect(0, floorY - 8, STAGE_W, STAGE_H - floorY + 8);
      ctx.fillStyle = '#8F7A65';
      ctx.fillRect(0, 710, STAGE_W, STAGE_H - 710);
      return;
    }

    if (id === 'rainy') {
      const sky = ctx.createLinearGradient(0, 0, 0, floorY);
      sky.addColorStop(0, '#4E6278');
      sky.addColorStop(1, '#8FA3B5');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, STAGE_W, floorY);
      // Wet asphalt road
      ctx.fillStyle = '#4B5561';
      ctx.fillRect(0, floorY - 10, STAGE_W, STAGE_H - floorY + 10);
      ctx.fillStyle = '#3B444E';
      ctx.fillRect(0, 715, STAGE_W, STAGE_H - 715);
      // Gentle puddle shimmer
      ctx.save();
      ctx.fillStyle = 'rgba(159,195,232,0.22)';
      drawEllipse(ctx, 160, 735, 70 + Math.sin(f / 9) * 3, 10, 'rgba(159,195,232,0.22)', null, 0);
      drawEllipse(ctx, 390, 755, 58 + Math.cos(f / 11) * 3, 8, 'rgba(159,195,232,0.20)', null, 0);
      ctx.restore();
      return;
    }

    if (id === 'night') {
      const sky = ctx.createLinearGradient(0, 0, 0, floorY);
      sky.addColorStop(0, '#14203B');
      sky.addColorStop(1, '#2D3E63');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, STAGE_W, floorY);
      // Deterministic stars
      ctx.save();
      ctx.fillStyle = '#FFF3C4';
      for (let i = 0; i < 24; i++) {
        const sx = (i * 83 + 25) % STAGE_W;
        const sy = (i * 47 + 40) % 420;
        const sr = 1.5 + (i % 3) * 0.9 + Math.sin(f / 14 + i) * 0.4;
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(f / 18 + i * 2);
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.8, sr), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      // Moon
      drawCircle(ctx, 435, 175, 34, '#FFE9A3', null, 0);
      drawCircle(ctx, 422, 168, 30, '#1F2E4F', null, 0);
      // Ground
      ctx.fillStyle = '#263042';
      ctx.fillRect(0, floorY - 8, STAGE_W, STAGE_H - floorY + 8);
      return;
    }

    // Default: 'cream' warm studio canvas (matches character-preview.png)
    ctx.fillStyle = '#E8DFCC';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = '#DED2B8';
    ctx.fillRect(0, 682, STAGE_W, STAGE_H - 682);
  }

  /* -------------------------------------------------------------------
     LAYERED SCENE COMPOSITOR (in 540×960 space)
  ------------------------------------------------------------------- */
  function drawScene(ctx, scene, frame, opts = {}) {
    const f = Number.isFinite(frame) ? frame : 0;
    const width = opts.width || 1080;
    const height = opts.height || 1920;
    const scaleX = width / STAGE_W;
    const scaleY = height / STAGE_H;

    ctx.save();
    ctx.scale(scaleX, scaleY);

    // Optional camera transform
    const cam = scene.camera || { zoom: 1, fx: 270, fy: 480, shake: 0 };
    if (cam.shake) applyShake(ctx, f, cam.shake);
    if (cam.zoom && cam.zoom !== 1) applyCamera(ctx, cam.zoom, cam.fx ?? 270, cam.fy ?? 480);

    // 1. Background
    drawBackground(ctx, scene.bg || 'cream', f);

    const propsList = Array.isArray(scene.props) ? scene.props : [];
    const drawPropItem = (item) => {
      if (!item || !item.type || item.type === 'Rain') return;
      const fn = PROPS[item.type];
      if (!fn) return;
      fn(ctx, item.x ?? 270, item.y ?? 680, item.s ?? 1, f);
    };

    // 2. Far props
    propsList.filter((p) => (p.layer || 'far') === 'far').forEach(drawPropItem);

    // 3. Characters
    const chars = Array.isArray(scene.chars) ? scene.chars : [];
    chars.forEach((ch) => {
      const look = ch.look || PRESETS[ch.preset] || PRESETS.youngMan;
      const scScale = Number.isFinite(look.scale) ? look.scale : 1;
      const walkDelta = ch.walking ? (ch.flip ? -1 : 1) * (f - (ch.walkStart || 0)) * 3.5 * scScale : 0;
      let cx = (ch.x ?? 270) + walkDelta;
      // Gently loop walking characters across stage during long previews
      if (ch.walking && ch.loopWalk !== false) {
        cx = ((cx + 120) % (STAGE_W + 240) + (STAGE_W + 240)) % (STAGE_W + 240) - 120;
      }
      drawCharacter(ctx, {
        look,
        frame: f,
        x: cx,
        y: ch.y ?? 690,
        emotion: ch.emotion || 'neutral',
        gesture: ch.gesture || 'idle',
        fromGesture: ch.fromGesture || 'idle',
        blend: Number.isFinite(ch.blend) ? ch.blend : 1,
        talk: ch.talk || 0,
        walking: Boolean(ch.walking),
        flip: Boolean(ch.flip),
        lookAt: Number.isFinite(ch.lookAt) ? ch.lookAt : 0,
        hideLegs: Boolean(ch.hideLegs)
      });
    });

    // 4. Near props (e.g., desk in front of seated character)
    propsList.filter((p) => p.layer === 'near').forEach(drawPropItem);

    // 5. Effects (Rain)
    if (scene.rain || propsList.some((p) => p.type === 'Rain')) {
      PROPS.Rain(ctx, f);
    }

    ctx.restore();
  }

  window.BANGLA_2D_ANIM = {
    STAGE_W,
    STAGE_H,
    LINE,
    motion: { clamp01, lerp, prog, easeInOut, easeOut, backOut, keys, applyCamera, applyShake },
    PRESETS,
    EMOTIONS,
    EMOTION_LABELS,
    GESTURES,
    GESTURE_LABELS,
    HAIR_STYLES,
    PROPS,
    PROP_META,
    PROP_NAMES,
    BACKGROUNDS,
    ik,
    drawCharacter,
    drawBackground,
    drawScene
  };
})();
