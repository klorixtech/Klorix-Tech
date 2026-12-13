# CLEAR-FACE REELS — Build Spec & Character Skill
Version 2.0 · For Google AI Studio "Build" (or any code-writing AI)

> **How to use this file:** Upload this file in AI Studio Build and write:
> "Read CLEAR_FACE_REELS_SKILL.md completely and rebuild/upgrade my Reels Maker app exactly as specified. Use the character engine code in Section 9 as-is."

---

## 0. THE ONE RULE THAT MATTERS MOST
Faces must be **clear, large and readable on a phone screen**, in the style of Indian/Bangla explainer reels (flat 2D, bold outline, big expressive eyes).

**Do NOT redraw characters from scratch.** The face and body drawing code in **Section 9** is already tested, and it produces clear faces. Copy it into the project as `character.js` (or paste it into the main script) and call `CF.drawCharacter(...)`. Only change its colours and presets. Never simplify the eye, brow, nose or mouth functions.

---

## 1. WHAT THE APP DOES (user flow)
1. **Connect API:** the user pastes a Google AI Studio API key and clicks Connect. Call `GET https://generativelanguage.googleapis.com/v1beta/models` with header `x-goog-api-key` and fill a model dropdown with the Gemini models that support `generateContent`. Save the key in localStorage, wrapped in try/catch. Retry on 429 or 5xx.
2. **Voiceover script:**
   - Modes: *Story* or *Comparison (তফাৎ)*.
   - If the topic is empty, the AI picks a topic itself.
   - Output: JSON `{title, lines[], caption, hashtags[]}` in natural spoken Bangla, one sentence per line.
3. **Upload audio:** the user uploads the voiceover (MP3, WAV or M4A), made in ElevenLabs or AI Studio.
4. **Generate video:** the app does these in order:
   1. Detects the pauses and fits each script line to its speech segment (Section 6).
   2. Asks Gemini for a scene plan in JSON (Section 7).
   3. Renders the animation on a 1080×1920 canvas (Section 3).
5. **Preview:** play, pause and seek. The audio and the canvas stay in sync, using `AudioContext.currentTime`.
6. **Export:** MP4 using `canvas.captureStream(30)` plus the audio through `MediaStreamDestination`, recorded with `MediaRecorder`.
   - Prefer `video/mp4;codecs=avc1.640028,mp4a.40.2`; otherwise use `video/webm`.
   - Download the file automatically.
   - Keep the tab visible while recording.

---

## 2. CHARACTER STYLE RULES (why the reference faces look clear)
| Rule | Value |
|---|---|
| Head : full body height | **1 : 3.6** (head is big; never smaller than 1 : 4) |
| Face width on a 1080×1920 frame | **at least 230 px** in wide shots, **450–600 px** in close-ups |
| Outline | One dark brown colour `#2a1b17`, **5 units** wide (it scales with the character), on EVERY shape: face, ears, hair, clothes, hands, shoes |
| Fill | Flat colours. One shadow tone only (base colour × 0.86–0.9). No gradients on skin. |
| Eyes | Almond shape, **white sclera**, big iris (r = 15), dark pupil (r = 8), **two white highlights**, thick upper lash line (6), thin lower lid line. Women get one small lash flick at the outer corner. |
| Eyebrows | Filled, tapered shapes (not lines), in the hair colour. They move up and down and tilt with the expression. |
| Nose | Small shadow shape plus a curved nostril line plus a tiny highlight. Always visible. |
| Mouth | Closed: a curved line whose bend follows the smile. Open: dark red interior, white upper teeth band, pink tongue, outlined. "O" shape for surprise. |
| Cheeks | Soft blush ellipses (rgba 235,110,100,.28) |
| Ears | Visible (except with hijab), with an inner ear shadow |
| Neck | Skin rectangle with a shadow under the chin |
| Face shading | The far side of the face plus a band under the hairline, in skin × 0.88, clipped inside the face |
| Hair | Big solid shapes with one soft highlight stroke. Long hair and ponytails are drawn **behind the body**. Hijab back is drawn **in front**. |
| Hands | Mitten shape plus a thumb (no fingers) |
| Head turn | `turn` from −1 to 1 shifts the eyes, nose and mouth sideways (fx = turn × 22) and shrinks the far eye. Never draw a pure side profile. |

### Layer order (must follow exactly)
1. ground shadow
2. legs + shoes
3. long hair back (behind the body)
4. torso + clothing details + dupatta
5. neck
6. arms + hands
7. **head**, in this order: hijab/bun back → ears → face fill + outline → face shading → front hair → brows → eyes → cheeks → nose → beard → mouth → moustache → glasses

### DON'T
- Don't use tiny dot eyes, eyes without white or eyes without highlights.
- Don't make faces smaller than 230 px wide.
- Don't use thin (≤ 2 px) or missing outlines.
- Don't use realistic shading or gradients on the skin.
- Don't animate with `Math.random()` per frame; it causes jitter. Use deterministic functions of time.
- Don't let captions or text overlap the face.

---

## 3. FRAME, LAYOUT & CAMERA (9:16 Reel)
- Canvas: **1080×1920**, 30 fps. The preview canvas is scaled with CSS only.
- Ground line: y = 1560 in wide shots. Character scale: **1.3** for one character, which makes the character about 1210 px tall with the face about 275 px wide. Use scale 1.1 when two characters share the frame. The caption may overlap the legs, never the face.
- **Safe zones:**
  - Top title box: y 120–330.
  - Character face: y 400–900.
  - Captions: y 1500–1700.
  - Keep the bottom 220 px and the right 140 px clear (the Reels UI covers them).
- **Camera presets:**
  - `wide`: whole body.
  - `medium`: waist up, zoom 1.5.
  - `close`: face fills the screen, zoom 2.4, centred on the head.
  - `zoom_in`: slow push from wide to medium over the line.
- Change camera smoothly over 0.5 s with smoothstep easing. Cut instantly when the scene changes, with a 0.25 s crossfade.
- Keep a gentle "breathing" motion: zoom × (1 + 0.012·sin t).

## 4. CAPTIONS & TITLE (like the reference)
- **Font:** Hind Siliguri 700 from Google Fonts. Wait for `document.fonts.load()` before rendering.
- **Top title box:**
  - Dark navy rounded rectangle (`#1b2340`) with a 4 px gold border (`#e9b949`).
  - Text: white, with the **key word in gold**, size 62.
  - Shows the video title for the first 3 s, then the current scene's label if the plan has one.
- **Bottom caption:**
  - One line at a time, centred, size 64.
  - Black outline (`lineWidth 10`, `strokeText` before `fillText`).
  - Spoken words are white. The **currently spoken word is yellow `#ffd54a`** and scaled to 1.08.
  - Upcoming words are white at 60% opacity.
  - Wrap at 880 px, two lines maximum.
- **Word timing:** split each line's time across its words, in proportion to (word length + 2).
- Drop commas and quotes from captions; keep the danda (।) and question marks.

## 5. ANIMATION RULES
- **Blink:** automatic, every ~3.4 s, 0.14 s long. Give each character its own offset (`look.seed`).
- **Lip sync:**
  - Compute the audio loudness per frame (RMS, normalised to the 95th percentile).
  - Pass `CF.talkFromLoudness(v)` as the `talk` argument, only for the character who is speaking dialogue.
  - The narrator's lines don't move any mouth.
- **Expressions** (`CF.EXPR`): neutral, happy, laugh, surprised, sad, angry, thinking, worried, confident. Blend into a new expression over 0.3 s by interpolating the numbers.
- **Idle motion:** body bob 4 units (sin t·2), head tilt ±0.03 rad, arms sway ±0.04 rad. Characters must never be fully frozen.
- **Gestures** (arm angle values `[shoulder, elbow]`, in radians, positive = outward):
  | Gesture | Arm values |
  |---|---|
  | stand | `[0.18, 0.15]` |
  | talk / explain | right `[0.6 + 0.25·sin(4t), 1.0]` |
  | point | right `[1.45, 0.05]` |
  | wave | right `[2.6, 0.3 + 0.35·sin(9t)]` |
  | think (hand to chin) | right `[0.3, 2.4]`, turn 0.5 |
  | celebrate | both `[2.6, 0.2]` + jump (bob = 60·\|sin 6t\|) |
  | shock | both `[0.5, 0.3]`, lean −0.05 |
  | namaste / greeting | both `[0.55, 2.2]` |
  | walk | legs ±0.35·sin, opposite arm swing, bob |

## 6. AUDIO → LINE TIMING (no AI needed)
1. Decode the audio with `decodeAudioData`, mix to mono, and compute RMS over 20 ms windows every 10 ms.
2. Silence threshold = max(0.006, p95 × 0.07). A pause = silence lasting ≥ 80 ms.
3. **Dynamic programming:** choose N−1 of the pauses as line boundaries so that each line's length matches its expected length (`speechSpan × chars_i / totalChars`).
   - Cost per line = ((d − e)/e)².
   - Bonus for each boundary used = 2.2 × min(pause length, 0.6).
   - This handles both extra pauses and missing pauses.
4. Show an editable table of the start and end time of every line, so the user can fix the timing by hand.
5. If there is no script, ask Gemini to transcribe the audio, sending it as `inline_data`.

## 7. SCENE PLAN JSON (ask Gemini, then validate every field)
```json
{
 "title": "short Bangla title",
 "characters": [{"id":"c1","name":"রাফি","look":"man","shirt":"#3d7be0"}],
 "lines": [{
   "scene": "bedroom|street|office|boss_room|classroom|park|village|home|hospital|temple|studio|endcard",
   "camera": "wide|medium|close|zoom_in",
   "focus": "c1",
   "label": "optional short top-box text, max 5 words",
   "actors": [{"id":"c1","pos":"left|center|right","gesture":"stand|talk|point|wave|think|celebrate|shock|namaste|walk_in|walk_out|sit","expr":"neutral|happy|laugh|surprised|sad|angry|thinking|worried|confident","speaking":false,"turn":0.2}],
   "emoji": "one emoji or empty",
   "sign": "short badge text or empty"
 }]
}
```
- `look` must be one of the keys of `CF.LOOKS` (man, woman, woman_bun, hijabi, old_man, boy, girl, doctor).
- `lines.length` must equal the number of voiceover lines. Anything invalid is replaced by a safe default.
- At most 2 characters on screen at a time in 9:16, so the faces stay big.
- Use `close` on emotional or surprising lines, and `wide` when a new place is introduced.
- `speaking: true` only when the line contains that character's quoted dialogue.
- The last line (the moral) uses `endcard`: a big centred text card, with words appearing one by one.

## 8. BACKGROUNDS
- Flat vector rooms and outdoor scenes, using simple shapes and gradients: bedroom, street, office, boss room, classroom, park, village, home, hospital, temple/prayer room, studio.
- Backgrounds use slightly **desaturated, warm** colours so the characters stand out.
- Draw a soft ground line and props (window, clock, plant, desk, door).
- Never put busy detail behind a face.

---

## 9. CHARACTER ENGINE CODE (use exactly; tested)
Usage:
```js
// in the render loop, after drawing the background with the camera transform:
const look = Object.assign({}, CF.LOOKS.man, {shirt:'#3d7be0', seed:1.3});
CF.drawCharacter(ctx, look,
   {armR:[0.6+0.25*Math.sin(t*4),1.0], turn:0.2, look:[0.3,0], bob:4*Math.sin(t*2)},   // pose
   540, 1560, 1.3, t,            // x, groundY, scale, time in seconds
   'happy',                       // expression
   isSpeaking ? CF.talkFromLoudness(loudness) : 0);   // mouth opening
// Close-up of the face only:
ctx.save(); ctx.translate(540,800); ctx.scale(2.2,2.2);
CF.drawHead(ctx, look, Object.assign({},CF.EXPR.neutral,CF.EXPR.surprised), 0, [0,0], 0); ctx.restore();
```

```js
/* =====================================================================
   CLEAR-FACE CHARACTER ENGINE  (Canvas 2D, no libraries)
   drawCharacter(ctx, look, pose, x, groundY, scale, timeSec)
   Character is ~930 units tall at scale 1 (feet at groundY).
   Head is drawn LARGE (head : body ≈ 1 : 3.6) so the face stays readable on a phone.
===================================================================== */
const CF = (() => {
const TAU = Math.PI * 2;
const OUT = '#2a1b17';          // one outline colour for everything
const LW = 5;                   // base outline width (scaled with the character)

/* ---------- colour helpers ---------- */
function hex(h){ h=h.replace('#',''); if(h.length===3) h=h.split('').map(c=>c+c).join(''); return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]; }
function tone(h,f){ const c=hex(h); return `rgb(${Math.min(255,c[0]*f)|0},${Math.min(255,c[1]*f)|0},${Math.min(255,c[2]*f)|0})`; }
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,k)=>a+(b-a)*k;

/* ---------- presets ---------- */
const LOOKS = {
  man:        {skin:'#f1c19b', hair:'#2b1b14', hairStyle:'short',  top:'shirt',  shirt:'#3d7be0', pants:'#26324a', shoe:'#3b2618', female:false},
  woman:      {skin:'#f3c6a2', hair:'#2a1712', hairStyle:'long',   top:'kameez', shirt:'#d9486a', pants:'#f0d6df', shoe:'#6b2c2c', dupatta:'#f4c14e', female:true},
  woman_bun:  {skin:'#eab48f', hair:'#24140f', hairStyle:'bun',    top:'saree',  shirt:'#e0663a', pants:'#e0663a', shoe:'#6b2c2c', dupatta:'#f7c948', female:true},
  hijabi:     {skin:'#f0c09c', hair:'#24140f', hairStyle:'hijab',  hijab:'#2a8c82', top:'kameez', shirt:'#2f4f68', pants:'#2f4f68', shoe:'#222', female:true},
  old_man:    {skin:'#dba27c', hair:'#e8e6e1', hairStyle:'bald',   top:'panjabi',shirt:'#f0e4c8', pants:'#f4f1ea', shoe:'#6a4a2d', beard:true, glasses:true, female:false},
  boy:        {skin:'#e8b58d', hair:'#1f1410', hairStyle:'spiky',  top:'tshirt', shirt:'#f2a541', pants:'#2d3d5c', shoe:'#333', female:false, kid:true},
  girl:       {skin:'#f2c4a0', hair:'#2a1712', hairStyle:'ponytail',top:'tshirt',shirt:'#9b5de5', pants:'#3c3c5a', shoe:'#5a2b2b', female:true, kid:true},
  doctor:     {skin:'#e9b48c', hair:'#2b1b14', hairStyle:'short',  top:'coat',   shirt:'#7fb3d5', pants:'#2e3a4f', shoe:'#222', glasses:true, female:false},
};

/* ---------- expression presets (all values 0..1 or -1..1) ---------- */
const EXPR = {
  neutral:  {brow:0,   browTilt:0,    eyeOpen:1,   smile:0.25, mouthOpen:0,   squint:0},
  happy:    {brow:0.2, browTilt:0,    eyeOpen:0.9, smile:0.85, mouthOpen:0.15,squint:0.2},
  laugh:    {brow:0.4, browTilt:0,    eyeOpen:0,   smile:1,    mouthOpen:0.6, squint:1},
  surprised:{brow:1,   browTilt:0,    eyeOpen:1.25,smile:0,    mouthOpen:0.55,shape:'o'},
  sad:      {brow:0.3, browTilt:1,    eyeOpen:0.75,smile:-0.7, mouthOpen:0,   look:[0,0.6]},
  angry:    {brow:-0.4,browTilt:-1,   eyeOpen:0.8, smile:-0.5, mouthOpen:0.1},
  thinking: {brow:0.4, browTilt:-0.5, eyeOpen:0.85,smile:0,    mouthOpen:0,   look:[0.7,-0.8], side:1},
  worried:  {brow:0.6, browTilt:0.9,  eyeOpen:1,   smile:-0.35,mouthOpen:0.1},
  confident:{brow:-0.1,browTilt:-0.2, eyeOpen:0.9, smile:0.6,  mouthOpen:0,   squint:0.25},
};

/* ---------- path helpers ---------- */
function outlineFill(ctx, fill, w=LW){ ctx.fillStyle=fill; ctx.fill(); ctx.lineWidth=w; ctx.strokeStyle=OUT; ctx.lineJoin='round'; ctx.stroke(); }
function ell(ctx,x,y,rx,ry,r=0){ ctx.beginPath(); ctx.ellipse(x,y,Math.max(rx,0.1),Math.max(ry,0.1),r,0,TAU); }
function tube(ctx, pts, w, fill){       // limb = thick outlined stroke
  ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.beginPath(); ctx.moveTo(pts[0][0],pts[0][1]); for(const p of pts.slice(1)) ctx.lineTo(p[0],p[1]);
  ctx.lineWidth=w+LW*2; ctx.strokeStyle=OUT; ctx.stroke();
  ctx.lineWidth=w; ctx.strokeStyle=fill; ctx.stroke();
}
function seg(p,len,ang){ return [p[0]+Math.sin(ang)*len, p[1]+Math.cos(ang)*len]; }

/* =====================================================================
   HEAD  — local coords, head centre (0,0), face ≈ 212 wide × 250 tall
   turn: -1 (looking left) .. 0 (front) .. 1 (looking right)
===================================================================== */
function facePath(ctx){
  ctx.beginPath();
  ctx.moveTo(0,-125);
  ctx.bezierCurveTo(72,-125,108,-80,106,-8);
  ctx.bezierCurveTo(104,52,78,100,38,121);
  ctx.bezierCurveTo(22,129,-22,129,-38,121);
  ctx.bezierCurveTo(-78,100,-104,52,-106,-8);
  ctx.bezierCurveTo(-108,-80,-72,-125,0,-125);
  ctx.closePath();
}
function hairBack(ctx,lk){
  const h=lk.hair;
  if(lk.hairStyle==='long'){
    ctx.beginPath(); ctx.moveTo(-112,-60); ctx.bezierCurveTo(-140,40,-140,170,-110,235); ctx.lineTo(110,235); ctx.bezierCurveTo(140,170,140,40,112,-60); ctx.closePath(); outlineFill(ctx,h);
  }
  if(lk.hairStyle==='ponytail'){
    ctx.beginPath(); ctx.moveTo(90,-90); ctx.bezierCurveTo(190,-110,200,40,150,120); ctx.bezierCurveTo(150,40,130,-20,80,-40); ctx.closePath(); outlineFill(ctx,h);
  }
  if(lk.hairStyle==='bun'){ ell(ctx,0,-150,62,52); outlineFill(ctx,h); ell(ctx,0,-150,30,22); ctx.fillStyle=tone(h,1.35); ctx.fill(); }
  if(lk.hairStyle==='hijab'){
    ell(ctx,0,-8,138,152); outlineFill(ctx,lk.hijab);
    ctx.beginPath(); ctx.moveTo(-132,40); ctx.bezierCurveTo(-160,150,-150,230,-130,270); ctx.lineTo(130,270); ctx.bezierCurveTo(150,230,160,150,132,40); ctx.closePath(); outlineFill(ctx,lk.hijab);
  }
}
function hairFront(ctx,lk){
  const h=lk.hair, hi=tone(h,1.9);
  switch(lk.hairStyle){
    case 'short': case 'spiky':
      ctx.beginPath(); ctx.moveTo(-110,-4);
      ctx.bezierCurveTo(-122,-96,-70,-156,2,-154); ctx.bezierCurveTo(76,-152,122,-100,110,-4);
      ctx.bezierCurveTo(102,-40,98,-62,84,-74);
      if(lk.hairStyle==='spiky'){ ctx.lineTo(60,-62); ctx.lineTo(48,-84); ctx.lineTo(24,-66); ctx.lineTo(4,-90); ctx.lineTo(-18,-66); ctx.lineTo(-40,-86); ctx.lineTo(-60,-62); }
      else { ctx.bezierCurveTo(50,-56,10,-64,-16,-84); ctx.bezierCurveTo(-40,-62,-72,-58,-90,-66); }
      ctx.bezierCurveTo(-100,-44,-104,-24,-110,-4); ctx.closePath(); outlineFill(ctx,h);
      ctx.beginPath(); ctx.moveTo(-30,-138); ctx.quadraticCurveTo(20,-146,58,-124); ctx.lineWidth=6; ctx.strokeStyle=hi; ctx.globalAlpha=0.35; ctx.stroke(); ctx.globalAlpha=1;
      break;
    case 'long': case 'ponytail': case 'bun':
      ctx.beginPath(); ctx.moveTo(-112,10);
      ctx.bezierCurveTo(-124,-96,-70,-156,0,-154); ctx.bezierCurveTo(70,-156,124,-96,112,10);
      ctx.bezierCurveTo(100,-40,80,-80,40,-92); ctx.quadraticCurveTo(8,-100,0,-120);
      ctx.quadraticCurveTo(-8,-100,-40,-92); ctx.bezierCurveTo(-80,-80,-100,-40,-112,10); ctx.closePath(); outlineFill(ctx,h);
      ctx.beginPath(); ctx.moveTo(-60,-130); ctx.quadraticCurveTo(-20,-146,0,-120); ctx.lineWidth=6; ctx.strokeStyle=hi; ctx.globalAlpha=0.35; ctx.stroke(); ctx.globalAlpha=1;
      break;
    case 'bald':
      for(const s of [-1,1]){ ctx.beginPath(); ctx.moveTo(s*108,30); ctx.bezierCurveTo(s*122,-30,s*110,-70,s*80,-90); ctx.bezierCurveTo(s*92,-50,s*96,-10,s*92,30); ctx.closePath(); outlineFill(ctx,h,4); }
      ell(ctx,-20,-100,34,12,-0.2); ctx.fillStyle='rgba(255,255,255,.35)'; ctx.fill();
      break;
    case 'hijab':
      ctx.beginPath(); ctx.moveTo(-112,30); ctx.bezierCurveTo(-118,-100,-60,-150,0,-150); ctx.bezierCurveTo(60,-150,118,-100,112,30);
      ctx.bezierCurveTo(100,-60,60,-98,0,-98); ctx.bezierCurveTo(-60,-98,-100,-60,-112,30); ctx.closePath(); outlineFill(ctx,lk.hijab);
      ctx.beginPath(); ctx.moveTo(-112,30); ctx.bezierCurveTo(-110,120,-60,150,0,156); ctx.bezierCurveTo(60,150,110,120,112,30);
      ctx.bezierCurveTo(118,140,70,178,0,180); ctx.bezierCurveTo(-70,178,-118,140,-112,30); ctx.closePath(); outlineFill(ctx,lk.hijab);
      break;
  }
}
function eye(ctx, x, y, side, e, lk, look, blink, sizeK){
  const w=27*sizeK, open=clamp(e.eyeOpen*(1-blink),0,1.3), h=20*open*(1-0.35*e.squint);
  ctx.save(); ctx.translate(x,y);
  if(e.squint>=1 || open<0.12){              // closed / laughing eye = curved line
    ctx.beginPath(); if(e.squint>=1){ ctx.moveTo(-w,4); ctx.quadraticCurveTo(0,-18,w,4); } else { ctx.moveTo(-w,0); ctx.quadraticCurveTo(0,10,w,0); }
    ctx.lineWidth=6; ctx.lineCap='round'; ctx.strokeStyle=OUT; ctx.stroke(); ctx.restore(); return;
  }
  const shape=()=>{ ctx.beginPath(); ctx.moveTo(-w,2); ctx.quadraticCurveTo(0,-h*1.25,w,2); ctx.quadraticCurveTo(0,h*0.95,-w,2); ctx.closePath(); };
  shape(); ctx.fillStyle='#ffffff'; ctx.fill();
  ctx.save(); shape(); ctx.clip();
  const ix=look[0]*w*0.42, iy=look[1]*h*0.35;
  ell(ctx,ix,iy+1,15*sizeK,15*sizeK); ctx.fillStyle=lk.iris||'#4a2b17'; ctx.fill();
  ell(ctx,ix,iy+1,8*sizeK,8*sizeK); ctx.fillStyle='#120a06'; ctx.fill();
  ell(ctx,ix-5*sizeK,iy-5*sizeK,4.5*sizeK,4.5*sizeK); ctx.fillStyle='#fff'; ctx.fill();
  ell(ctx,ix+5*sizeK,iy+5*sizeK,2*sizeK,2*sizeK); ctx.fill();
  ctx.restore();
  // upper lash line (thick) + lower lid (thin)
  ctx.beginPath(); ctx.moveTo(-w-2,3); ctx.quadraticCurveTo(0,-h*1.3-2,w+2,3); ctx.lineWidth=6; ctx.lineCap='round'; ctx.strokeStyle=OUT; ctx.stroke();
  if(lk.female){ ctx.beginPath(); ctx.moveTo(side*(w-2),-2); ctx.lineTo(side*(w+10),-12); ctx.lineWidth=4; ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-w*0.8,4+h*0.55); ctx.quadraticCurveTo(0,h*1.0+4,w*0.8,4+h*0.55); ctx.lineWidth=2.5; ctx.strokeStyle=tone(lk.skin,0.62); ctx.stroke();
  ctx.restore();
}
function brow(ctx,x,y,side,e,lk){
  const c = lk.hairStyle==='bald' ? '#cfccc5' : (lk.hairStyle==='hijab'?'#2a1712':tone(lk.hair,0.9));
  ctx.save(); ctx.translate(x,y-e.brow*12); ctx.rotate(side*e.browTilt*0.22);
  ctx.beginPath(); ctx.moveTo(-side*30,6); ctx.quadraticCurveTo(0,-12,side*30,0); ctx.quadraticCurveTo(side*4,-2,-side*30,12); ctx.closePath();
  ctx.fillStyle=c; ctx.fill(); ctx.restore();
}
function nose(ctx,x,lk){
  ctx.save(); ctx.translate(x,0);
  ctx.beginPath(); ctx.moveTo(4,0); ctx.quadraticCurveTo(14,28,6,44); ctx.quadraticCurveTo(-2,50,-12,44); ctx.closePath(); ctx.fillStyle=tone(lk.skin,0.86); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-14,40); ctx.quadraticCurveTo(-4,52,8,44); ctx.quadraticCurveTo(16,38,12,30); ctx.lineWidth=4; ctx.lineCap='round'; ctx.strokeStyle=tone(lk.skin,0.55); ctx.stroke();
  ell(ctx,-4,34,6,4); ctx.fillStyle='rgba(255,255,255,.45)'; ctx.fill();
  ctx.restore();
}
function mouth(ctx,x,y,e,lk){
  ctx.save(); ctx.translate(x,y);
  const sm=e.smile, op=e.mouthOpen, lip=lk.lip||(lk.female?'#c2504e':tone(lk.skin,0.72));
  if(e.shape==='o' && op>0.1){
    ell(ctx,0,4,13+op*4,15+op*14); outlineFill(ctx,'#5a1a1a',4); ell(ctx,0,12+op*8,8,6); ctx.fillStyle='#d9706f'; ctx.fill();
  } else if(op>0.08){
    const w=26+sm*6, h=6+op*30;
    const shp=()=>{ ctx.beginPath(); ctx.moveTo(-w,-sm*4); ctx.quadraticCurveTo(0,-6+sm*2,w,-sm*4); ctx.quadraticCurveTo(0,h+sm*8,-w,-sm*4); ctx.closePath(); };
    shp(); ctx.fillStyle='#5a1a1a'; ctx.fill();
    ctx.save(); shp(); ctx.clip();
    ctx.fillStyle='#fff'; ctx.fillRect(-w,-12,w*2,10+op*4);
    ell(ctx,0,h+sm*6,w*0.6,h*0.45); ctx.fillStyle='#e07a7a'; ctx.fill();
    ctx.restore();
    shp(); ctx.lineWidth=4.5; ctx.strokeStyle=OUT; ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-24,-sm*3); ctx.quadraticCurveTo(0,sm*16,24,-sm*3);
    ctx.lineWidth=5; ctx.lineCap='round'; ctx.strokeStyle=OUT; ctx.stroke();
    if(lk.female){ ctx.beginPath(); ctx.moveTo(-14,6+sm*4); ctx.quadraticCurveTo(0,14+sm*6,14,6+sm*4); ctx.lineWidth=5; ctx.strokeStyle=lip; ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(-8,12+sm*5); ctx.lineTo(8,12+sm*5); ctx.lineWidth=3; ctx.strokeStyle=tone(lk.skin,0.7); ctx.stroke(); }
    if(sm>0.4){ for(const s of [-1,1]){ ctx.beginPath(); ctx.moveTo(s*24,-sm*3); ctx.quadraticCurveTo(s*30,-sm*3-4,s*29,-sm*3-8); ctx.lineWidth=3; ctx.strokeStyle=OUT; ctx.stroke(); } }
  }
  ctx.restore();
}
function drawHead(ctx, lk, e, turn, look, blink, skipBack=false){
  const sk=lk.skin, fx=turn*22;
  if(!skipBack || lk.hairStyle==='hijab' || lk.hairStyle==='bun') hairBack(ctx,lk);
  // ears (hidden by hijab)
  if(lk.hairStyle!=='hijab'){
    for(const s of [-1,1]){ if(turn*s<-0.6) continue; ell(ctx,s*104+fx*0.2,8,20,30); outlineFill(ctx,sk); ell(ctx,s*106+fx*0.2,8,9,16); ctx.fillStyle=tone(sk,0.8); ctx.fill(); }
  }
  facePath(ctx); outlineFill(ctx,sk);
  // one-tone shading: far side of face + under hairline
  ctx.save(); facePath(ctx); ctx.clip();
  ell(ctx,-turn*20+ (turn>=0?-120:120), 20, 50, 150); ctx.fillStyle=tone(sk,0.88); ctx.fill();
  ell(ctx,0,-112,120,30); ctx.fillStyle=tone(sk,0.9); ctx.fill();
  ctx.restore();
  hairFront(ctx,lk);
  if(lk.faceless) return;
  const ex=44, ey=-2, k=lk.kid?1.12:1;
  brow(ctx,-ex+fx,-44,-1,e,lk); brow(ctx,ex+fx,-44,1,e,lk);
  const lookV = e.look||look;
  eye(ctx,-ex+fx,ey,-1,e,lk,lookV,blink,k*(turn>0.3?0.9:1));
  eye(ctx, ex+fx,ey, 1,e,lk,lookV,blink,k*(turn<-0.3?0.9:1));
  ell(ctx,-62+fx,44,17,10); ctx.fillStyle='rgba(235,110,100,.28)'; ctx.fill();
  ell(ctx, 62+fx,44,17,10); ctx.fill();
  nose(ctx,fx*1.1,lk);
  if(lk.beard){ ctx.beginPath(); ctx.moveTo(-96,30); ctx.bezierCurveTo(-90,110,-40,150,0,152); ctx.bezierCurveTo(40,150,90,110,96,30); ctx.bezierCurveTo(80,80,50,98,0,98); ctx.bezierCurveTo(-50,98,-80,80,-96,30); ctx.closePath(); outlineFill(ctx,lk.hair,4); }
  mouth(ctx,fx*0.9,80,e,lk);
  if(lk.beard){ ctx.beginPath(); ctx.moveTo(-34+fx,70); ctx.quadraticCurveTo(-16+fx,54,0+fx,64); ctx.quadraticCurveTo(16+fx,54,34+fx,70); ctx.quadraticCurveTo(0+fx,62,-34+fx,70); ctx.closePath(); outlineFill(ctx,lk.hair,3); }
  if(lk.glasses){ ctx.lineWidth=5; ctx.strokeStyle='#3a2a1e'; for(const s of [-1,1]){ ell(ctx,s*ex+fx,ey,36,28); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-8+fx,ey-4); ctx.lineTo(8+fx,ey-4); ctx.stroke(); }
}

/* =====================================================================
   BODY (front / 3-4 view)
===================================================================== */
const POSE_DEFAULT = {armL:[0.18,0.15], armR:[0.18,0.15], legL:0.04, legR:0.04, lean:0, tilt:0, bob:0, turn:0.15, look:[0.15,0]};
function drawCharacter(ctx, lk, pose, x, ground, scale, t, exprName='neutral', talk=0){
  const p=Object.assign({},POSE_DEFAULT,pose||{});
  const e=Object.assign({},EXPR.neutral,EXPR[exprName]||{});
  if(talk>0.05){ e.mouthOpen=Math.max(e.mouthOpen,talk); if(e.shape==='o' && talk<0.3) e.shape=null; }
  const blink = ((t+ (lk.seed||0))%3.4)<0.14 ? Math.sin(((t+(lk.seed||0))%3.4)/0.14*Math.PI) : 0;
  const kid=lk.kid?0.78:1;
  ctx.save(); ctx.translate(x,ground); ctx.scale(scale*kid,scale*kid);
  // shadow
  ell(ctx,0,0,120,18); ctx.fillStyle='rgba(0,0,0,.15)'; ctx.fill();
  ctx.translate(0,-p.bob);
  const hipY=-330, shY=-640;
  // legs
  const legW=60;
  for(const [s,a] of [[-1,p.legL],[1,p.legR]]){
    const hip=[s*40,hipY], foot=seg(hip,322,s*a);
    tube(ctx,[hip,foot],legW,lk.pants);
    ctx.save(); ctx.translate(foot[0],foot[1]-6); ell(ctx,s*16,0,46,22); outlineFill(ctx,lk.shoe); ctx.restore();
  }
  ctx.save(); ctx.rotate(p.lean);
  // long hair hangs BEHIND the body
  if(lk.hairStyle==='long'||lk.hairStyle==='ponytail'){ ctx.save(); ctx.translate(0,shY-150); ctx.rotate(p.tilt); hairBack(ctx,lk); ctx.restore(); }
  // back arm drawn before torso when arm crosses behind? keep both after torso (front view)
  // torso
  const long = lk.top==='kameez'||lk.top==='panjabi'||lk.top==='saree'||lk.top==='coat';
  const bottom = long? -170 : hipY+20;
  ctx.beginPath();
  ctx.moveTo(-108,shY+20); ctx.quadraticCurveTo(-110,shY,-80,shY-6); ctx.lineTo(80,shY-6); ctx.quadraticCurveTo(110,shY,108,shY+20);
  ctx.lineTo(long?112:92,bottom); ctx.lineTo(long?-112:-92,bottom); ctx.closePath();
  outlineFill(ctx, lk.top==='coat'?'#f4f7fa':lk.shirt);
  ctx.save(); ctx.clip(); ctx.fillStyle=tone(lk.top==='coat'?'#f4f7fa':lk.shirt,0.86); ctx.fillRect(-130,shY-20,44,700); ctx.restore();
  if(lk.top==='shirt'){
    ctx.beginPath(); ctx.moveTo(0,shY-4); ctx.lineTo(0,hipY+10); ctx.lineWidth=3; ctx.strokeStyle=tone(lk.shirt,0.7); ctx.stroke();
    for(const s of [-1,1]){ ctx.beginPath(); ctx.moveTo(0,shY+6); ctx.lineTo(s*44,shY-8); ctx.lineTo(s*30,shY+34); ctx.closePath(); outlineFill(ctx,tone(lk.shirt,1.12),4); }
    ctx.beginPath(); ctx.roundRect(-94,hipY-6,188,24,6); outlineFill(ctx,'#3a2a20',4);
  }
  if(lk.top==='coat'){
    ctx.beginPath(); ctx.moveTo(-30,shY-4); ctx.lineTo(0,shY+80); ctx.lineTo(30,shY-4); ctx.lineTo(30,bottom); ctx.lineTo(-30,bottom); ctx.closePath(); outlineFill(ctx,lk.shirt,4);
    ctx.beginPath(); ctx.moveTo(-60,shY+40); ctx.bezierCurveTo(-70,shY+170,40,shY+170,30,shY+70); ctx.lineWidth=6; ctx.strokeStyle='#444'; ctx.stroke();
  }
  if(lk.top==='panjabi'){ ctx.beginPath(); ctx.moveTo(0,shY-4); ctx.lineTo(0,shY+110); ctx.lineWidth=4; ctx.strokeStyle=tone(lk.shirt,0.75); ctx.stroke(); for(const yy of [30,60,90]){ ell(ctx,0,shY+yy,5,5); ctx.fillStyle='#b08d57'; ctx.fill(); } }
  if(lk.top==='tshirt'){ ctx.beginPath(); ctx.moveTo(-36,shY-6); ctx.quadraticCurveTo(0,shY+30,36,shY-6); ctx.lineWidth=5; ctx.strokeStyle=OUT; ctx.stroke(); }
  if(lk.dupatta){ ctx.beginPath(); ctx.moveTo(-100,shY+10); ctx.bezierCurveTo(-20,shY+150,60,shY+150,104,shY); ctx.lineTo(112,shY+60); ctx.bezierCurveTo(60,shY+220,-40,shY+220,-108,shY+80); ctx.closePath(); outlineFill(ctx,lk.dupatta,4); }
  // neck
  ctx.beginPath(); ctx.roundRect(-30,shY-60,60,70,14); outlineFill(ctx,lk.skin,4);
  ell(ctx,0,shY-44,32,14); ctx.fillStyle=tone(lk.skin,0.8); ctx.fill();
  // arms
  for(const [s,arm] of [[-1,p.armL],[1,p.armR]]){
    const sh=[s*100,shY+22]; const el=seg(sh,150,s*arm[0]); const wr=seg(el,140,s*(arm[0]+arm[1]));
    const sleeve = lk.top==='coat'?'#f4f7fa':(lk.top==='tshirt'?null:lk.shirt);
    if(sleeve) tube(ctx,[sh,el,wr],46,sleeve); else { tube(ctx,[sh,el,wr],40,lk.skin); tube(ctx,[sh,seg(sh,70,s*arm[0])],50,lk.shirt); }
    ell(ctx,wr[0],wr[1]+6,27,30); outlineFill(ctx,lk.skin,4);
    ell(ctx,wr[0]-s*20,wr[1]-4,11,16,s*0.5); outlineFill(ctx,lk.skin,3.5);
  }
  // head
  ctx.save(); ctx.translate(0,shY-150); ctx.rotate(p.tilt); drawHead(ctx,lk,e,p.turn,p.look,blink,true); ctx.restore();
  ctx.restore(); ctx.restore();
}
/* lip-sync helper: audio loudness (0..1) → mouth opening */
function talkFromLoudness(v){ return v<0.06?0:clamp(0.15+v*0.85); }
return {LOOKS, EXPR, drawCharacter, drawHead, talkFromLoudness};
})();

```

---

## 10. ACCEPTANCE CHECKLIST (test before finishing)
- [ ] On a 1080×1920 frame, every face in a wide shot is ≥ 230 px wide, and the eyes show white, iris, pupil and highlight.
- [ ] All shapes have the same dark outline; there are no gradients on skin.
- [ ] Characters blink, breathe and gesture; there is no frame where they look frozen.
- [ ] The mouth moves only for the speaking character and follows the audio.
- [ ] The caption highlights the correct word within about ±0.2 s, and never covers a face.
- [ ] Bangla conjuncts render correctly (Hind Siliguri loaded).
- [ ] Preview and export are in sync with the audio; the export is 1080×1920 at 30 fps.
- [ ] There are no console errors. Gemini errors are shown to the user in plain language.
