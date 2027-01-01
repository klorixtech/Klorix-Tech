/* ============================================================================
 * cinematic_fx.js — Lightweight 30 FPS Cinematic Layer for KLORIX Reels Maker
 * Pure HTML5 Canvas 2D (zero ctx.filter) + Procedural OfflineAudioContext SFX
 * Works seamlessly on both Default Vector & Paper-Cut Collage (1080×1920).
 * ============================================================================ */
(function (root) {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, k) => a + (b - a) * k;

  // Smooth easing curves for camera & caption spring pops
  function easeInOutSine(x) {
    const t = clamp(x, 0, 1);
    return -(Math.cos(Math.PI * t) - 1) * 0.5;
  }

  function easeOutCubic(x) {
    const t = clamp(x, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  }

  function easeOutBack(x) {
    const t = clamp(x, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function hasAny(str, re) {
    return re.test(String(str || ''));
  }

  // ---------------------------------------------------------------------------
  // 1. Dynamic Camera Rig (Ken Burns, speaker pan, smooth cross-zoom cut)
  // ---------------------------------------------------------------------------
  function computeCameraRig(opts) {
    const o = opts || {};
    const t = Number(o.t) || 0;
    const a = Number(o.sceneStart) || 0;
    const b = Math.max(a + 0.4, Number(o.sceneEnd) || a + 4);
    const dur = b - a;
    const u = easeInOutSine((t - a) / dur);
    const sceneIndex = Number(o.sceneIndex) || 0;
    const isMulti = Boolean(o.isMultiActor);
    const isEmotional = Boolean(o.isEmotional);
    const shot = String(o.shotType || '').toLowerCase();
    const cutElapsed = t - a;
    const cutFade = o.sceneChanged ? easeOutCubic(clamp(cutElapsed / 0.25, 0, 1)) : 1;

    // Gentle Ken Burns slow zoom-in (1.00 -> 1.07), speaker focus (1.08), wide (1.00)
    const baseStart = shot === 'wide' || isMulti ? 1.00 : 1.01;
    const baseEnd = shot === 'closeup' || isEmotional ? 1.085 : (isMulti ? 1.045 : 1.07);
    let camZoom = lerp(baseStart, baseEnd, u);
    // Subtle cross-zoom kick on scene cut (0.25s settle)
    if (o.sceneChanged && cutElapsed >= 0 && cutElapsed < 0.25) {
      camZoom += (1 - cutFade) * 0.055;
    }

    const driftAmp = isMulti ? 18 : 28;
    let camX = Math.sin(t * 0.42 + sceneIndex * 1.37) * driftAmp;
    if (!isMulti && typeof o.focusX === 'number') {
      camX += clamp((o.focusX - 540) * 0.14, -44, 44) * u;
    }
    if (o.sceneChanged && cutElapsed >= 0 && cutElapsed < 0.25) {
      const dir = sceneIndex % 2 === 0 ? 1 : -1;
      camX += (1 - cutFade) * 34 * dir;
    }
    const camY = Math.cos(t * 0.36 + sceneIndex * 0.9) * 8 - (isEmotional ? 12 * u : 0);

    return { camX, camY, camZoom, cutFade, u };
  }

  // ---------------------------------------------------------------------------
  // 2. Atmospheric Depth Haze (zero ctx.filter — pure linear gradient mist)
  // ---------------------------------------------------------------------------
  function drawAtmosphericHaze(ctx, opts) {
    if (!ctx) return;
    const o = opts || {};
    const W = o.W || 1080;
    const H = o.H || 1920;
    const groundY = o.groundY || 1495;
    const isNight = Boolean(o.isNight);
    const isRain = Boolean(o.isRain);
    const isPaper = o.styleId === 'paper_cut';

    ctx.save();
    const g = ctx.createLinearGradient(0, groundY - 760, 0, groundY + 20);
    if (isNight) {
      g.addColorStop(0, 'rgba(30, 48, 92, 0.00)');
      g.addColorStop(0.60, 'rgba(42, 64, 118, 0.07)');
      g.addColorStop(1, 'rgba(18, 28, 56, 0.09)');
    } else if (isRain) {
      g.addColorStop(0, 'rgba(148, 176, 206, 0.00)');
      g.addColorStop(0.62, 'rgba(164, 192, 218, 0.08)');
      g.addColorStop(1, 'rgba(110, 136, 166, 0.05)');
    } else if (isPaper) {
      g.addColorStop(0, 'rgba(255, 244, 224, 0.00)');
      g.addColorStop(0.64, 'rgba(255, 242, 214, 0.08)');
      g.addColorStop(1, 'rgba(255, 236, 200, 0.02)');
    } else {
      g.addColorStop(0, 'rgba(220, 240, 255, 0.00)');
      g.addColorStop(0.64, 'rgba(232, 244, 255, 0.06)');
      g.addColorStop(1, 'rgba(255, 246, 220, 0.01)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(-120, groundY - 760, W + 240, 780);
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // 3. Grounded Contact Shadow (pure radial gradient AO ellipse)
  // ---------------------------------------------------------------------------
  function drawContactShadow(ctx, x, groundY, rx, ry, liftPx, baseAlpha) {
    if (!ctx) return;
    const lift = Math.max(0, Number(liftPx) || 0);
    const scale = clamp(1 - lift / 260, 0.48, 1.0);
    const radX = Math.max(12, (rx || 76) * scale);
    const radY = Math.max(4, (ry || 18) * scale);
    const alpha = clamp((baseAlpha ?? 0.30) * scale, 0.08, 0.42);

    ctx.save();
    ctx.translate(x, groundY + 4);
    ctx.scale(1, radY / radX);
    const g = ctx.createRadialGradient(0, 0, radX * 0.12, 0, 0, radX);
    g.addColorStop(0, `rgba(14, 18, 28, ${alpha})`);
    g.addColorStop(0.62, `rgba(14, 18, 28, ${alpha * 0.48})`);
    g.addColorStop(1, 'rgba(14, 18, 28, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radX, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // 4. Volumetric Sunbeams, Soft Radial Bloom & Actor Rim Highlight (no filter)
  // ---------------------------------------------------------------------------
  function drawRadialBloom(ctx, x, y, r, colorRgb, alpha) {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(${colorRgb}, ${alpha})`);
    g.addColorStop(0.38, `rgba(${colorRgb}, ${alpha * 0.42})`);
    g.addColorStop(1, `rgba(${colorRgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function drawVolumetricLighting(ctx, opts) {
    if (!ctx) return;
    const o = opts || {};
    const W = o.W || 1080;
    const H = o.H || 1920;
    const t = Number(o.t) || 0;
    const groundY = o.groundY || 1495;
    const isNight = Boolean(o.isNight);
    const isRain = Boolean(o.isRain);
    const isOutdoor = Boolean(o.isOutdoor);
    const sceneName = String(o.sceneName || '');
    const narration = String(o.narration || '');
    const actors = Array.isArray(o.actors) ? o.actors : [];
    const hasLightProp = hasAny(
      sceneName + ' ' + narration,
      /lantern|hurricane|lamp|bulb|idea|moon|candle|light|firefly|rooftop_night|eid_fair|street|লণ্ঠন|হারিকেন|বাতি|চাঁদ|জোনাকি|আইডিয়া|আইডিয়া/i
    );

    ctx.save();
    if (!isNight && !isRain && (isOutdoor || /village|rice|garden|park|field|ghat|market|school|road|street|courtyard/i.test(sceneName))) {
      // Golden Hour diagonal crepuscular sunbeams (screen blend — ultra lightweight)
      ctx.globalCompositeOperation = 'screen';
      const sway = Math.sin(t * 0.35) * 32;
      for (let i = 0; i < 3; i++) {
        const x0 = 640 + i * 165 + sway * (0.7 + i * 0.25);
        const wTop = 105 + i * 35;
        const wBot = 240 + i * 70;
        const pulse = 0.04 + 0.016 * Math.sin(t * 0.9 + i * 1.7);
        const g = ctx.createLinearGradient(x0, -60, x0 - 380, groundY + 40);
        g.addColorStop(0, `rgba(255, 232, 168, ${pulse * 1.45})`);
        g.addColorStop(0.55, `rgba(255, 214, 130, ${pulse * 0.9})`);
        g.addColorStop(1, 'rgba(255, 200, 110, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x0, -60);
        ctx.lineTo(x0 + wTop, -60);
        ctx.lineTo(x0 + wBot - 390, groundY + 40);
        ctx.lineTo(x0 - 460, groundY + 40);
        ctx.closePath();
        ctx.fill();
      }
      // Upper-right warm sun halo (stays behind foreground actors)
      drawRadialBloom(ctx, 940, 160, 380, '255, 224, 150', 0.11);
    } else if (isNight || hasLightProp) {
      // Soft radial bloom pass for night / lantern / moon / idea_bulb scenes
      ctx.globalCompositeOperation = 'lighter';
      const flicker = 0.92 + 0.08 * Math.sin(t * 5.2) * Math.cos(t * 3.1);
      if (isNight) {
        drawRadialBloom(ctx, 815, 310, 290, '186, 214, 255', 0.14);
        drawRadialBloom(ctx, 540, 860, 320, '255, 198, 112', 0.06 * flicker);
      }
      if (hasLightProp) {
        drawRadialBloom(ctx, 540, groundY - 430, 190, '255, 214, 120', 0.10 * flicker);
      }
      if (/street|eid_fair|market|tea_stall/i.test(sceneName)) {
        drawRadialBloom(ctx, 180, 620, 200, '255, 202, 110', 0.09 * flicker);
        drawRadialBloom(ctx, 900, 620, 200, '255, 202, 110', 0.09 * flicker);
      }
    }

    // Soft rim backlight halo behind shoulders/head (strictly behind actor layer)
    if (actors.length) {
      ctx.globalCompositeOperation = 'screen';
      const rimCol = isNight ? '156, 202, 255' : (isRain ? '196, 220, 245' : '255, 238, 178');
      const rimAlpha = isNight ? 0.12 : (isRain ? 0.08 : 0.11);
      const maxRim = Math.min(actors.length, 3);
      for (let i = 0; i < maxRim; i++) {
        const a = actors[i];
        const ax = typeof a.px === 'number' ? a.px : (typeof a.x === 'number' ? (a.x <= 1.2 ? a.x * W : a.x) : 540);
        const ay = (a.py || groundY) - 430;
        drawRadialBloom(ctx, ax + (isNight ? -18 : 26), ay, 195, rimCol, rimAlpha);
      }
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // 5. Viral Karaoke Word-Timed Captions (safe zone y = 1600–1610)
  // ---------------------------------------------------------------------------
  function drawKaraokeCaptionBar(ctx, opts) {
    if (!ctx) return;
    const o = opts || {};
    const t = Number(o.t) || 0;
    const rows = Array.isArray(o.rows) ? o.rows : [];
    if (!rows.length) return;
    const W = o.W || 1080;
    const yc = clamp(Number(o.yc) || 1605, 1595, 1615);
    const size = Number(o.size) || 64;
    const gap = Number(o.gap) || 20;
    const lh = Number(o.lh) || 84;
    const a = clamp(o.alpha ?? 1, 0, 1);
    const font = o.font || "'Hind Siliguri','Plus Jakarta Sans',system-ui,sans-serif";
    const isPaper = o.styleId === 'paper_cut';

    ctx.save();
    // Subtle dark readability scrim strictly in bottom band (never touches faces)
    const scrim = ctx.createLinearGradient(0, 1450, 0, 1920);
    scrim.addColorStop(0, 'rgba(10,14,24,0)');
    scrim.addColorStop(0.42, isPaper ? 'rgba(28,16,38,0.42)' : 'rgba(10,14,24,0.40)');
    scrim.addColorStop(1, isPaper ? 'rgba(28,16,38,0.68)' : 'rgba(10,14,24,0.64)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 1450, W, 470);

    ctx.translate(0, 10 * (1 - a));
    ctx.globalAlpha = a;
    ctx.font = `800 ${size}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    rows.forEach((r, ri) => {
      const tot = r.reduce((s, w) => s + (w.ww || ctx.measureText(w.w).width), 0) + gap * (r.length - 1);
      let x = W / 2 - tot / 2;
      const y = yc + (ri - (rows.length - 1) / 2) * lh;
      for (const w of r) {
        const ww = w.ww || ctx.measureText(w.w).width;
        const cur = t >= w.t0 && t < w.t1;
        const spoken = t >= w.t1;
        ctx.save();
        ctx.translate(x + ww / 2, y);

        if (cur) {
          const wDur = Math.max(0.10, w.t1 - w.t0);
          const popU = clamp((t - w.t0) / Math.min(0.20, wDur * 0.65), 0, 1);
          const sc = 1.0 + 0.12 * easeOutBack(popU);
          ctx.scale(sc, sc);

          // Vibrant highlight pill + soft glow (pure roundRect gradient — zero ctx.filter)
          const padX = 16;
          const padY = 10;
          const pw = ww + padX * 2;
          const ph = size + padY * 2;
          ctx.fillStyle = isPaper ? 'rgba(245, 158, 11, 0.24)' : 'rgba(250, 204, 21, 0.22)';
          ctx.beginPath();
          ctx.roundRect(-pw / 2 - 5, -ph / 2 - 5, pw + 10, ph + 10, 22);
          ctx.fill();

          ctx.fillStyle = isPaper ? 'rgba(46, 20, 62, 0.88)' : 'rgba(15, 23, 42, 0.86)';
          ctx.strokeStyle = isPaper ? '#fbbf24' : '#fde047';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 16);
          ctx.fill();
          ctx.stroke();
        }

        ctx.globalAlpha = a * (cur || spoken ? 1 : 0.66);
        ctx.lineWidth = cur ? 10 : 12;
        ctx.strokeStyle = isPaper ? '#1e1228' : '#0a0e14';
        ctx.strokeText(w.w, 0, 2);
        ctx.fillStyle = cur ? '#fde047' : '#ffffff';
        ctx.fillText(w.w, 0, 2);
        ctx.restore();

        x += ww + gap;
      }
    });

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // 6. Lightweight Procedural SFX Mixing (15–20% volume, exact sample length)
  // ---------------------------------------------------------------------------
  function createNoiseBuffer(ac, seconds) {
    const len = Math.max(1, Math.floor(ac.sampleRate * seconds));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04; // gentle pink-ish smoothing
      d[i] = last * 2.2;
    }
    return buf;
  }

  function scheduleWhoosh(ac, dest, noiseBuf, startT, vol) {
    const dur = 0.24;
    if (startT < 0 || startT >= ac.length / ac.sampleRate) return;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ac.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.setValueAtTime(1.1, startT);
    flt.frequency.setValueAtTime(260, startT);
    flt.frequency.exponentialRampToValueAtTime(1350, startT + dur * 0.45);
    flt.frequency.exponentialRampToValueAtTime(320, startT + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, startT);
    g.gain.linearRampToValueAtTime(vol, startT + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, startT + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    src.start(startT);
    src.stop(startT + dur + 0.02);
  }

  function schedulePop(ac, dest, startT, vol, pitch) {
    const dur = 0.14;
    if (startT < 0 || startT >= ac.length / ac.sampleRate) return;
    const osc = ac.createOscillator();
    osc.type = 'sine';
    const f0 = pitch || 540;
    osc.frequency.setValueAtTime(f0, startT);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.45, startT + 0.055);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.72, startT + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, startT);
    g.gain.linearRampToValueAtTime(vol, startT + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, startT + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(startT);
    osc.stop(startT + dur + 0.02);
  }

  function scheduleRainBed(ac, dest, noiseBuf, startT, endT, vol) {
    const total = ac.length / ac.sampleRate;
    const s = Math.max(0, startT);
    const e = Math.min(total, endT);
    if (e - s < 0.2) return;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 650;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2800;
    const g = ac.createGain();
    const fade = Math.min(0.4, (e - s) * 0.25);
    g.gain.setValueAtTime(0.0001, s);
    g.gain.linearRampToValueAtTime(vol, s + fade);
    g.gain.setValueAtTime(vol, Math.max(s + fade, e - fade));
    g.gain.linearRampToValueAtTime(0.0001, e);
    src.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(dest);
    src.start(s);
    src.stop(e + 0.05);
  }

  async function buildCinematicSfxBuffer(baseBuf, timelineLines, opts) {
    if (!baseBuf || typeof OfflineAudioContext === 'undefined') return baseBuf;
    const o = opts || {};
    const masterSfx = clamp(o.sfxVolume ?? 0.17, 0.08, 0.22); // Gentle 15–20% range
    const sr = baseBuf.sampleRate;
    const len = baseBuf.length;
    const ch = Math.max(1, baseBuf.numberOfChannels);
    const off = new OfflineAudioContext(ch, len, sr);

    // 1. Original voiceover at full clarity (1.0)
    const voiceSrc = off.createBufferSource();
    voiceSrc.buffer = baseBuf;
    voiceSrc.connect(off.destination);
    voiceSrc.start(0);

    // 2. Soft SFX bus with slight compression headroom
    const sfxGain = off.createGain();
    sfxGain.gain.value = 1.0;
    sfxGain.connect(off.destination);

    const noiseBuf = createNoiseBuffer(off, 2.0);
    const lines = Array.isArray(timelineLines) ? timelineLines : [];

    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      if (!ln || ln.scene === 'endcard') continue;
      const startT = Number(ln.a ?? ln.start ?? 0);
      const endT = Number(ln.b ?? ln.end ?? startT + 2);
      const prev = i > 0 ? lines[i - 1] : null;
      const text = String(ln.text || ln.narration || '');
      const sceneName = String(ln.scene || ln.setting || '');
      const weather = String(ln.weather || '');

      // Soft whoosh on scene cut
      if (prev && (prev.scene !== ln.scene || prev.setting !== ln.setting)) {
        scheduleWhoosh(off, sfxGain, noiseBuf, Math.max(0, startT - 0.05), masterSfx * 0.92);
      }

      // Gentle pop on idea / heart / sparkle / twist / happy cue
      const hasIdea = hasAny(text, /আইডিয়া|আইডিয়া|বুদ্ধি|উপায়|idea|bulb|plan/i) || (Array.isArray(ln.fx) && ln.fx.includes('idea_bulb'));
      const hasHeart = hasAny(text, /ভালোবাস|মা|হৃদয়|হৃদয়|আলিঙ্গন|love|heart|hug/i) || (Array.isArray(ln.fx) && ln.fx.includes('heart_pop'));
      const hasSparkle = hasAny(text, /জিত|পুরস্কার|সফল|অবাক|চমৎকার|sparkle|confetti|trophy|win|twist/i) || Boolean(ln.isTwist);
      if (hasIdea) schedulePop(off, sfxGain, startT + 0.14, masterSfx * 0.85, 620);
      else if (hasHeart) schedulePop(off, sfxGain, startT + 0.16, masterSfx * 0.72, 480);
      else if (hasSparkle) schedulePop(off, sfxGain, startT + 0.12, masterSfx * 0.76, 560);

      // Soft rain bed during rainy/stormy scenes
      const isRainy = weather === 'rain' || weather === 'storm' || sceneName === 'rainy_street' || hasAny(text, /বৃষ্টি|ঝড়|ঝড়|rain|storm/i);
      if (isRainy) {
        scheduleRainBed(off, sfxGain, noiseBuf, startT, endT, masterSfx * (weather === 'storm' ? 0.82 : 0.56));
      }
    }

    const rendered = await off.startRendering();
    // Soft peak limiter safety so voice + SFX never clip
    for (let c = 0; c < rendered.numberOfChannels; c++) {
      const data = rendered.getChannelData(c);
      let peak = 0;
      for (let i = 0; i < data.length; i++) {
        const av = Math.abs(data[i]);
        if (av > peak) peak = av;
      }
      if (peak > 0.96) {
        const k = 0.94 / peak;
        for (let i = 0; i < data.length; i++) data[i] *= k;
      }
    }
    return rendered;
  }

  root.CINEMATIC_FX = {
    easeInOutSine,
    easeOutCubic,
    easeOutBack,
    computeCameraRig,
    drawAtmosphericHaze,
    drawContactShadow,
    drawVolumetricLighting,
    drawKaraokeCaptionBar,
    buildCinematicSfxBuffer,
  };
})(typeof window !== 'undefined' ? window : globalThis);
