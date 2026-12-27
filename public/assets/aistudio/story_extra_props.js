/* =====================================================================
   OPTIONAL EXTRA PROPS & CUSTOM JSON OBJECT OVERLAY FOR STORY REELS
   Keeps the original Animation Story Reels characters, fingers, scenes,
   and timing 100% untouched. Only draws extra items if the user adds them.
   Uses window.BANGLA_2D_ANIM (23 props) and UNCHANGED window.S2D.object().
===================================================================== */
(function () {
  'use strict';

  const B = window.RMS_BRIDGE;
  const A = window.BANGLA_2D_ANIM;
  const S2D = window.S2D;
  if (!B) return;

  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const STATE = {
    props: [],        // [{ kind:'a2d', type, x, y, s }, { kind:'s2d', name, spec, x, y, s }]
    rain: false,
    busy: false
  };

  // Cache rendered SVG data-URLs for custom S2D JSON objects
  const s2dImgCache = new Map();
  function getS2dImage(spec, tBucket) {
    if (!S2D || !spec || !Array.isArray(spec.parts)) return null;
    const key = (spec.name || 'obj') + ':' + tBucket;
    let entry = s2dImgCache.get(key);
    if (entry) return entry.ready ? entry.img : null;

    const svgBody = S2D.object(spec, tBucket / 10, { x: 270, y: 700, scale: 1 });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 960" width="540" height="960">${svgBody}</svg>`;
    const img = new Image();
    entry = { img, ready: false };
    img.onload = () => {
      entry.ready = true;
      if (typeof window.storyRedrawNow === 'function') window.storyRedrawNow();
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    if (s2dImgCache.size > 160) s2dImgCache.clear();
    s2dImgCache.set(key, entry);
    return null;
  }

  function hasAnimatedPart(spec) {
    if (!spec || !Array.isArray(spec.parts)) return false;
    return spec.parts.some((p) => p && (p.anim || hasAnimatedPart(p)));
  }

  function setStatus(msg, cls = '') {
    const el = $('storyExtraStatus');
    if (!el) return;
    if (!msg) { el.style.display = 'none'; el.textContent = ''; el.className = 'td-status'; return; }
    el.style.display = 'block';
    el.textContent = msg;
    el.className = 'td-status' + (cls ? ' ' + cls : '');
  }

  function updateSummary() {
    const sum = $('storyExtraSummary');
    if (!sum) return;
    const total = STATE.props.length + (STATE.rain ? 1 : 0);
    sum.textContent = total > 0
      ? `অতিরিক্ত প্রপস ও কাস্টম অবজেক্ট (${total}টি যুক্ত)`
      : 'অতিরিক্ত প্রপস ও কাস্টম অবজেক্ট (ঐচ্ছিক)';
  }

  function renderPalette() {
    const pal = $('storyPropPalette');
    if (!pal || !A || !Array.isArray(A.PROP_META)) return;
    pal.innerHTML = A.PROP_META.map((m) =>
      `<button type="button" class="sx-pill" data-sx-add="${esc(m.id)}">+ ${esc(m.label)}</button>`
    ).join('');
    pal.querySelectorAll('[data-sx-add]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-sx-add');
        if (id === 'Rain') {
          STATE.rain = !STATE.rain;
          updateSummary();
          renderActiveList();
          if (typeof window.storyRedrawNow === 'function') window.storyRedrawNow();
          return;
        }
        const meta = A.PROP_META.find((m) => m.id === id);
        STATE.props.push({
          kind: 'a2d',
          type: id,
          label: meta ? meta.label : id,
          x: 270,
          y: meta ? meta.defaultY : 680,
          s: meta ? meta.defaultS : 1
        });
        updateSummary();
        renderActiveList();
        if (typeof window.storyRedrawNow === 'function') window.storyRedrawNow();
      };
    });
  }

  function renderActiveList() {
    const box = $('storyActiveProps');
    if (!box) return;
    const rows = [];
    if (STATE.rain) {
      rows.push(`
        <div class="sx-row">
          <strong>বৃষ্টি ইফেক্ট</strong>
          <div class="sx-inputs">
            <button type="button" class="td-mini-btn del" id="sxRemoveRain" title="মুছুন">×</button>
          </div>
        </div>
      `);
    }
    STATE.props.forEach((p, i) => {
      const name = p.kind === 's2d' ? `${p.name} (JSON)` : (p.label || p.type);
      rows.push(`
        <div class="sx-row">
          <strong>${esc(name)}</strong>
          <div class="sx-inputs">
            <input type="number" data-sx-x="${i}" value="${Math.round(p.x)}" min="10" max="530" title="X">
            <input type="number" data-sx-y="${i}" value="${Math.round(p.y)}" min="80" max="900" title="Y">
            <input type="number" data-sx-s="${i}" value="${Number(p.s || 1).toFixed(2)}" step="0.1" min="0.3" max="2.2" title="Scale">
            <button type="button" class="td-mini-btn del" data-sx-del="${i}" title="মুছুন">×</button>
          </div>
        </div>
      `);
    });
    box.innerHTML = rows.join('');

    const rainBtn = $('sxRemoveRain');
    if (rainBtn) {
      rainBtn.onclick = () => {
        STATE.rain = false;
        updateSummary();
        renderActiveList();
        if (typeof window.storyRedrawNow === 'function') window.storyRedrawNow();
      };
    }
    box.querySelectorAll('[data-sx-x]').forEach((el) => {
      el.oninput = () => {
        const idx = Number(el.getAttribute('data-sx-x'));
        if (STATE.props[idx]) STATE.props[idx].x = clamp(Number(el.value) || 270, 10, 530);
        if (typeof window.storyRedrawNow === 'function') window.storyRedrawNow();
      };
    });
    box.querySelectorAll('[data-sx-y]').forEach((el) => {
      el.oninput = () => {
        const idx = Number(el.getAttribute('data-sx-y'));
        if (STATE.props[idx]) STATE.props[idx].y = clamp(Number(el.value) || 680, 80, 900);
        if (typeof window.storyRedrawNow === 'function') window.storyRedrawNow();
      };
    });
    box.querySelectorAll('[data-sx-s]').forEach((el) => {
      el.oninput = () => {
        const idx = Number(el.getAttribute('data-sx-s'));
        if (STATE.props[idx]) STATE.props[idx].s = clamp(Number(el.value) || 1, 0.3, 2.2);
        if (typeof window.storyRedrawNow === 'function') window.storyRedrawNow();
      };
    });
    box.querySelectorAll('[data-sx-del]').forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute('data-sx-del'));
        STATE.props.splice(idx, 1);
        updateSummary();
        renderActiveList();
        if (typeof window.storyRedrawNow === 'function') window.storyRedrawNow();
      };
    });
  }

  async function generateCustomObjectJson() {
    const api = B.getApiState();
    if (!api.hasAccess) { setStatus('আগে উপরে API সংযোগ বা আপনার Google AI API Key দিন।', 'err'); return; }
    const desc = ($('storyObjPrompt')?.value || '').trim();
    if (!desc) { setStatus('যে অবজেক্ট বানাতে চান তার নাম লিখুন।', 'err'); return; }

    STATE.busy = true;
    const btn = $('btnStoryGenObj');
    if (btn) { btn.disabled = true; btn.textContent = 'তৈরি হচ্ছে...'; }
    setStatus(`"${desc}" অবজেক্টের JSON পার্ট লিস্ট তৈরি হচ্ছে...`);

    const prompt = `Return only JSON {"name":"...","parts":[...]} for a flat 2D cartoon ${desc}. Origin at bottom centre, negative y is up, height 160 units. Use only these part types: rect, circle, ellipse, poly, path, line, text, group. Hex colours, 8-25 parts, back to front. Add "anim" only to parts that move (types: spin, swing, bob, pulse, rise with speed, amount, optional pivot:[x,y]). No markdown fences, valid JSON only.`;

    try {
      const spec = await B.gemini([{ text: prompt }], { temperature: 0.6, maxOutputTokens: 2500, fast: true });
      if (!spec || !Array.isArray(spec.parts) || !spec.parts.length) {
        throw new Error('parts অ্যারে পাওয়া যায়নি।');
      }
      const name = String(spec.name || desc).replace(/[^a-zA-Z0-9_\u0980-\u09FF]+/g, '_').slice(0, 26) || 'custom_obj';
      spec.name = name;
      if ($('storyObjJson')) $('storyObjJson').value = JSON.stringify(spec, null, 2);
      s2dImgCache.clear();
      STATE.props.push({ kind: 's2d', name, spec, x: 270, y: 690, s: 1 });
      updateSummary();
      renderActiveList();
      if (typeof window.storyRedrawNow === 'function') window.storyRedrawNow();
      setStatus(`✓ "${name}" (${spec.parts.length} পার্ট) যোগ হয়েছে!`, 'ok');
    } catch (err) {
      setStatus('✕ ' + (err?.message || 'অবজেক্ট তৈরি হয়নি।'), 'err');
    } finally {
      STATE.busy = false;
      if (btn) { btn.textContent = 'AI অবজেক্ট বানাও'; btn.disabled = !B.getApiState().hasAccess; }
    }
  }

  function applyManualJson() {
    const raw = ($('storyObjJson')?.value || '').trim();
    if (!raw) { setStatus('JSON পার্ট লিস্ট পেস্ট করুন।', 'err'); return; }
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.parts)) throw new Error('"parts" অ্যারে থাকতে হবে।');
      const name = String(parsed.name || 'custom_obj').replace(/[^a-zA-Z0-9_\u0980-\u09FF]+/g, '_').slice(0, 26) || 'custom_obj';
      parsed.name = name;
      s2dImgCache.clear();
      STATE.props.push({ kind: 's2d', name, spec: parsed, x: 270, y: 690, s: 1 });
      updateSummary();
      renderActiveList();
      if (typeof window.storyRedrawNow === 'function') window.storyRedrawNow();
      setStatus(`✓ "${name}" (${parsed.parts.length} পার্ট) যোগ হয়েছে!`, 'ok');
    } catch (err) {
      setStatus('✕ JSON ত্রুটি: ' + (err?.message || 'অবৈধ JSON'), 'err');
    }
  }

  // Called inside renderFrame(t) of Story Reels — returns immediately when empty
  function drawOverlays(ctx, t, width, height) {
    if (!STATE.rain && !STATE.props.length) return;
    const f = Math.floor(t * 30);
    ctx.save();
    ctx.scale(width / 540, height / 960);

    STATE.props.forEach((item) => {
      if (item.kind === 'a2d' && A && A.PROPS && A.PROPS[item.type]) {
        A.PROPS[item.type](ctx, item.x ?? 270, item.y ?? 680, item.s ?? 1, f);
      } else if (item.kind === 's2d' && item.spec && S2D) {
        const anim = hasAnimatedPart(item.spec);
        const bucket = anim ? Math.floor(t * 10) % 60 : 0;
        const img = getS2dImage(item.spec, bucket);
        if (img) {
          const sc = Number.isFinite(item.s) ? item.s : 1;
          ctx.save();
          ctx.translate(item.x ?? 270, item.y ?? 690);
          ctx.scale(sc, sc);
          ctx.translate(-270, -700);
          ctx.drawImage(img, 0, 0, 540, 960);
          ctx.restore();
        }
      }
    });

    if (STATE.rain && A && A.PROPS && A.PROPS.Rain) {
      A.PROPS.Rain(ctx, f);
    }
    ctx.restore();
  }

  function updateApiButtons() {
    const btn = $('btnStoryGenObj');
    if (btn && !STATE.busy) {
      btn.disabled = !B.getApiState().hasAccess;
    }
  }

  function wire() {
    renderPalette();
    renderActiveList();
    updateSummary();
    if ($('btnStoryGenObj')) $('btnStoryGenObj').onclick = generateCustomObjectJson;
    if ($('btnStoryAddObjJson')) $('btnStoryAddObjJson').onclick = applyManualJson;
    if ($('btnStoryClearProps')) {
      $('btnStoryClearProps').onclick = () => {
        STATE.props = [];
        STATE.rain = false;
        s2dImgCache.clear();
        updateSummary();
        renderActiveList();
        if (typeof window.storyRedrawNow === 'function') window.storyRedrawNow();
      };
    }
    updateApiButtons();
  }

  window.STORY_EXTRA_PROPS = {
    drawOverlays,
    onApiStateChange: updateApiButtons
  };

  wire();
})();
