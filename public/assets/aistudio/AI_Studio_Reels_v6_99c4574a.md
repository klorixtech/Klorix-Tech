# Clear-Face Reels v6 (একটি ফাইলে সম্পূর্ণ প্যাকেজ)

## Instructions for AI Studio
1. Update the existing app with the files below. Keep my current UI and features unchanged.
2. Use every code block exactly as written, under the file name in its heading. Never shorten a file or write "rest unchanged".
3. Script load order: character.js, scenes.js, captions.js, audio_sync.js, props.js, extra.js, planner.js, engine.js, export.js. demo.html is the wiring reference.
4. After the update, list the looks, scenes and objects you can see, then test one Bangla script.

## নতুন জিনিস যোগ করার নিয়ম (practice)
Add new items only in `extra.js`; do not edit the other files except the name lists in `planner.js`.
- Character: add `name: mk('man'|'woman'|'old_man'|'boy'|'girl'|'hijabi', {shirt:'#hex', pants:'#hex'})`, then add the name to LOOKS in planner.js.
- Object: add `[emoji, 'বাংলা|শব্দ', 'hand'|'place'|'popup']` to the object list.
- Scene: add `name(c,t){...}` to NEW, then add the name to SCENES in planner.js. Keep the face area (x 300-780, y 330-760) clear.
- Character designs must be original.

## code/character.js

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
   HANDS v2 — five fingers, knuckles, nails, poses
   drawHand(ctx, lk, pose, mirror)  — origin at the wrist, local +y points along the forearm (toward the fingertips)
   Hand poses: relaxed | open | wave | point | fist | thumbs_up | pray | hold | ok | count1..count5
===================================================================== */
const HANDS = {
  relaxed:{curl:[0.22,0.28,0.34,0.4], spread:0.06, thumb:'side'},
  open:   {curl:[0,0,0,0],            spread:0.16, thumb:'out'},
  wave:   {curl:[0,0,0,0],            spread:0.30, thumb:'out'},
  point:  {curl:[0,1,1,1],            spread:0,    thumb:'across'},
  fist:   {curl:[1,1,1,1],            spread:0,    thumb:'across'},
  thumbs_up:{curl:[1,1,1,1],          spread:0,    thumb:'up'},
  pray:   {curl:[0,0,0,0],            spread:0,    thumb:'side'},
  hold:   {curl:[0.62,0.62,0.62,0.62],spread:0.04, thumb:'side'},
  ok:     {curl:[0.9,0,0,0],          spread:0.14, thumb:'ok'},
  count1: {curl:[0,1,1,1],            spread:0,    thumb:'across'},
  count2: {curl:[0,0,1,1],            spread:0.18, thumb:'across'},
  count3: {curl:[0,0,0,1],            spread:0.16, thumb:'across'},
  count4: {curl:[0,0,0,0],            spread:0.16, thumb:'across'},
  count5: {curl:[0,0,0,0],            spread:0.2,  thumb:'out'},
};
const FINGER = { bx:[10,0,-10,-19], len:[34,37,34,27], w:[11,11.5,11,9.5] };   // index, middle, ring, pinky
function capsule(ctx,ax,ay,bx,by,w,fill,lw=3.2){
  ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(bx,by);
  ctx.lineWidth=w+lw*2; ctx.strokeStyle=OUT; ctx.stroke(); ctx.lineWidth=w; ctx.strokeStyle=fill; ctx.stroke();
}
function drawThumb(ctx,lk,mode){
  const sk=lk.skin;
  let pts;
  switch(mode){
    case 'out':    pts=[[19,16],[34,34],[44,52]]; break;
    case 'side':   pts=[[19,18],[27,38],[29,55]]; break;
    case 'across': pts=[[18,30],[10,50],[-8,56]]; break;      // folded over curled fingers
    case 'up':     pts=[[16,30],[25,54],[31,78]]; break;      // sticks out past the fist, along the forearm
    case 'ok':     pts=[[19,16],[27,36],[14,52]]; break;      // touches the curled index tip
    default:       pts=[[19,18],[27,38],[29,55]];
  }
  const w = mode==='across'?12:(mode==='up'?17:14);
  ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]); ctx.lineTo(...pts[2]);
  ctx.lineWidth=w+6.4; ctx.strokeStyle=OUT; ctx.stroke(); ctx.lineWidth=w; ctx.strokeStyle=sk; ctx.stroke();
  const [x1,y1]=pts[1],[x2,y2]=pts[2], an=Math.atan2(y2-y1,x2-x1);
  ctx.save(); ctx.translate(x2-Math.cos(an)*3,y2-Math.sin(an)*3); ctx.rotate(an); ell(ctx,0,0,4.5,3.6); ctx.fillStyle=tone(sk,1.12); ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.moveTo(x1-Math.sin(an)*4,y1+Math.cos(an)*4); ctx.lineTo(x1+Math.sin(an)*4,y1-Math.cos(an)*4); ctx.lineWidth=1.8; ctx.strokeStyle=tone(sk,0.62); ctx.stroke();
}
function fingerGeom(hp,i){ const c=hp.curl[i], bx=FINGER.bx[i], by=40, L=FINGER.len[i]*(1-0.7*c), w=FINGER.w[i], fan=(1.5-i)*hp.spread; return {c,bx,by,L,w,ex:bx+Math.sin(fan)*L,ey:by+Math.cos(fan)*L}; }
function drawHand(ctx, lk, poseName='relaxed', mirror=1){
  const hp = HANDS[poseName] || HANDS.relaxed, sk=lk.skin;
  ctx.save(); ctx.scale(mirror,1);
  const thumbFirst = hp.thumb==='out'||hp.thumb==='side';
  if(thumbFirst) drawThumb(ctx,lk,hp.thumb);
  // palm
  ctx.beginPath(); ctx.moveTo(-20,2); ctx.quadraticCurveTo(-24,26,-22,44); ctx.quadraticCurveTo(-4,52,20,44); ctx.quadraticCurveTo(24,24,18,2); ctx.quadraticCurveTo(0,-4,-20,2); ctx.closePath();
  outlineFill(ctx,sk,3.2);
  // straight / slightly bent fingers: pinky → index, each outlined so they read as separate fingers
  for(let i=3;i>=0;i--){ const g=fingerGeom(hp,i); if(g.c>=0.5) continue;
    capsule(ctx,g.bx,g.by,g.ex,g.ey,g.w,sk);
    const ux=(g.ex-g.bx)/(g.L||1), uy=(g.ey-g.by)/(g.L||1);
    ctx.save(); ctx.translate(g.ex-ux*4,g.ey-uy*4); ctx.rotate(Math.atan2(uy,ux)); ell(ctx,0,0,4,3.3); ctx.fillStyle=tone(sk,1.12); ctx.fill(); ctx.restore();
    const mx=g.bx+ux*g.L*0.55, my=g.by+uy*g.L*0.55; ctx.beginPath(); ctx.moveTo(mx-uy*3.5,my+ux*3.5); ctx.lineTo(mx+uy*3.5,my-ux*3.5); ctx.lineWidth=1.6; ctx.strokeStyle=tone(sk,0.62); ctx.stroke();
  }
  // hide straight-finger roots inside the palm (palm outline stays)
  ctx.beginPath(); ctx.moveTo(-18,6); ctx.quadraticCurveTo(-21,26,-19,40); ctx.lineTo(16,40); ctx.quadraticCurveTo(21,24,16,6); ctx.closePath(); ctx.fillStyle=sk; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-14,28); ctx.quadraticCurveTo(0,22,12,30); ctx.lineWidth=1.6; ctx.strokeStyle=tone(sk,0.7); ctx.stroke();
  // curled fingers: folded in front of the palm, a row of outlined knuckle pads
  for(let i=3;i>=0;i--){ const g=fingerGeom(hp,i); if(g.c<0.5) continue;
    const top=34, bot=top+Math.max(14,g.L+4);
    capsule(ctx,g.bx,top,g.bx,bot,g.w+1.5,sk);
    ctx.beginPath(); ctx.moveTo(g.bx-4.5,top+6); ctx.lineTo(g.bx+4.5,top+6); ctx.lineWidth=1.6; ctx.strokeStyle=tone(sk,0.62); ctx.stroke();
    ell(ctx,g.bx,bot-1,3.2,2); ctx.fillStyle=tone(sk,1.12); ctx.fill();
  }
  if(!thumbFirst) drawThumb(ctx,lk,hp.thumb);
  ctx.restore();
}
/* =====================================================================
   BODY (front / 3-4 view)
===================================================================== */
const POSE_DEFAULT_ = {armL:[0.18,0.15], armR:[0.18,0.15], legL:0.04, legR:0.04, lean:0, tilt:0, bob:0, turn:0.15, look:[0.15,0]};
function drawCharacter(ctx, lk, pose, x, ground, scale, t, exprName='neutral', talk=0){
  const p=Object.assign({},POSE_DEFAULT_,pose||{});
  const e=Object.assign({},EXPR.neutral, typeof exprName==='string' ? (EXPR[exprName]||{}) : (exprName||{}));
  if(talk>0.05){ e.mouthOpen=Math.max(e.mouthOpen,talk); if(e.shape==='o' && talk<0.3) e.shape=null; }
  const blink = ((t+ (lk.seed||0))%3.4)<0.14 ? Math.sin(((t+(lk.seed||0))%3.4)/0.14*Math.PI) : 0;
  const kid=lk.kid?0.78:1;
  ctx.save(); ctx.translate(x,ground); ctx.scale(scale*kid,scale*kid);
  // shadow
  ell(ctx,0,0,120,18); ctx.fillStyle='rgba(0,0,0,.15)'; ctx.fill();
  ctx.translate(0,-p.bob);
  const sit = !!p.sit;
  const hipY = sit ? -222 : -330, shY = hipY-310;
  // legs: thigh + shin with a knee; standing, walking or sitting (thigh foreshortened toward the viewer)
  for(const [s,a,kn] of [[-1,p.legL,p.kneeL||0],[1,p.legR,p.kneeR||0]]){
    const hip=[s*42,hipY];
    let knee, foot;
    if(sit){ knee=[s*58,hipY+58]; foot=[s*62,hipY+222]; tube(ctx,[hip,knee],72,lk.pants); tube(ctx,[knee,foot],58,lk.pants);
      ell(ctx,s*58,hipY+56,26,14); ctx.fillStyle=tone(lk.pants,1.15); ctx.fill(); }
    else { knee=seg(hip,162,s*a); foot=seg(knee,160,s*(a+kn)); tube(ctx,[hip,knee,foot],60,lk.pants);
      ctx.beginPath(); ctx.moveTo(knee[0]-14,knee[1]); ctx.quadraticCurveTo(knee[0],knee[1]+6,knee[0]+14,knee[1]); ctx.lineWidth=2.5; ctx.strokeStyle=tone(lk.pants,0.7); ctx.stroke(); }
    // shoe with sole and lace
    ctx.save(); ctx.translate(foot[0],foot[1]-6);
    ctx.beginPath(); ctx.moveTo(-28+s*16,4); ctx.quadraticCurveTo(-30+s*16,-20,-6+s*16,-20); ctx.quadraticCurveTo(30+s*16,-18,44+s*16,2); ctx.quadraticCurveTo(46+s*16,14,30+s*16,16); ctx.lineTo(-24+s*16,16); ctx.closePath(); outlineFill(ctx,lk.shoe,4);
    ctx.beginPath(); ctx.moveTo(-26+s*16,12); ctx.lineTo(40+s*16,12); ctx.lineWidth=4; ctx.strokeStyle=tone(lk.shoe,1.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2+s*16,-14); ctx.lineTo(10+s*16,-8); ctx.moveTo(-6+s*16,-8); ctx.lineTo(6+s*16,-2); ctx.lineWidth=2; ctx.strokeStyle=tone(lk.shoe,2.2); ctx.stroke();
    ctx.restore();
  }
  ctx.save(); ctx.rotate(p.lean);
  // long hair hangs BEHIND the body
  if(lk.hairStyle==='long'||lk.hairStyle==='ponytail'){ ctx.save(); ctx.translate(0,shY-150); ctx.rotate(p.tilt); hairBack(ctx,lk); ctx.restore(); }
  // back arm drawn before torso when arm crosses behind? keep both after torso (front view)
  // torso
  const long = lk.top==='kameez'||lk.top==='panjabi'||lk.top==='saree'||lk.top==='coat';
  const bottom = long? hipY+160 : hipY+20;
  ctx.beginPath();
  ctx.moveTo(-108,shY+20); ctx.quadraticCurveTo(-110,shY,-80,shY-6); ctx.lineTo(80,shY-6); ctx.quadraticCurveTo(110,shY,108,shY+20);
  ctx.lineTo(long?112:92,bottom); ctx.lineTo(long?-112:-92,bottom); ctx.closePath();
  outlineFill(ctx, lk.top==='coat'?'#f4f7fa':lk.shirt);
  ctx.save(); ctx.clip(); ctx.fillStyle=tone(lk.top==='coat'?'#f4f7fa':lk.shirt,0.86); ctx.fillRect(-130,shY-20,44,700); ctx.restore();
  if(lk.top==='shirt'){
    ctx.beginPath(); ctx.moveTo(0,shY-4); ctx.lineTo(0,hipY+10); ctx.lineWidth=3; ctx.strokeStyle=tone(lk.shirt,0.7); ctx.stroke();
    for(const s of [-1,1]){ ctx.beginPath(); ctx.moveTo(0,shY+6); ctx.lineTo(s*44,shY-8); ctx.lineTo(s*30,shY+34); ctx.closePath(); outlineFill(ctx,tone(lk.shirt,1.12),4); }
    ctx.beginPath(); ctx.roundRect(-74,shY+70,44,48,6); ctx.lineWidth=3; ctx.strokeStyle=tone(lk.shirt,0.72); ctx.stroke();
    for(const yy of [40,100,160,220]){ ell(ctx,0,shY+yy,4.5,4.5); ctx.fillStyle=tone(lk.shirt,0.6); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-70,hipY-30); ctx.quadraticCurveTo(-50,hipY-40,-34,hipY-26); ctx.moveTo(40,hipY-34); ctx.quadraticCurveTo(58,hipY-42,72,hipY-28); ctx.lineWidth=2.5; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-94,hipY-6,188,24,6); outlineFill(ctx,'#3a2a20',4); ctx.beginPath(); ctx.roundRect(-14,hipY-4,28,20,4); outlineFill(ctx,'#c9a24a',3);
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
  if(lk.wear) lk.wear(ctx,shY);
  for(const [s,arm] of [[-1,p.armL],[1,p.armR]]){
    const sh=[s*100,shY+22]; const el=seg(sh,150,s*arm[0]); const wr=seg(el,140,s*(arm[0]+arm[1]));
    const sleeve = lk.top==='coat'?'#f4f7fa':(lk.top==='tshirt'?null:lk.shirt);
    if(sleeve) tube(ctx,[sh,el,wr],46,sleeve); else { tube(ctx,[sh,el,wr],40,lk.skin); tube(ctx,[sh,seg(sh,70,s*arm[0])],50,lk.shirt); }
    const fa=s*(arm[0]+arm[1]);
    if(sleeve){ const cf=seg(el,118,fa); tube(ctx,[cf,seg(el,136,fa)],50,tone(sleeve,0.9)); }
    { const ux=Math.sin(s*arm[0]), uy=Math.cos(s*arm[0]); ctx.beginPath(); ctx.moveTo(el[0]-uy*12,el[1]+ux*12); ctx.quadraticCurveTo(el[0]+ux*8,el[1]+uy*8,el[0]+uy*12,el[1]-ux*12); ctx.lineWidth=2.5; ctx.strokeStyle=tone(sleeve||lk.skin,0.68); ctx.stroke(); }
    ctx.save(); ctx.translate(wr[0],wr[1]); ctx.rotate(-fa); ctx.scale(1.05,1.05);
    drawHand(ctx, lk, (s<0?p.handL:p.handR)||'relaxed', -s);
    if(s>0 && lk.holdItem) lk.hand=ctx.getTransform();
    ctx.restore();
  }
  // head
  ctx.save(); ctx.translate(0,shY-150); ctx.rotate(p.tilt); drawHead(ctx,lk,e,p.turn,p.look,blink,true); ctx.restore();
  ctx.restore(); ctx.restore();
}
/* lip-sync helper: audio loudness (0..1) → mouth opening */
function talkFromLoudness(v){ return v<0.06?0:clamp(0.15+v*0.85); }
return {LOOKS, EXPR, HANDS, POSE_DEFAULT:POSE_DEFAULT_, drawCharacter, drawHead, drawHand, talkFromLoudness};
})();
```

## code/scenes.js

```js
/* =====================================================================
   SCENES — flat vector backgrounds for a 1080×1920 (9:16) Reel
   SC.draw(ctx, name, t)   draws in WORLD coordinates (same as canvas at zoom 1)
   GROUND = 1560 (feet line). World is drawn from x -600..1680 so camera pans/zooms never show empty edges.
   Layout rule: keep the face zone (x 300–780, y 330–760) free of busy detail.
   Props go on the sides (x < 260 or x > 820) or low (y > 1100).
===================================================================== */
const SC = (() => {
const TAU=Math.PI*2, G=1560, OUT='#2a1b17';
const X0=-600, XW=2280;
function rr(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.roundRect(x,y,w,h,r); }
function fill(ctx,c){ ctx.fillStyle=c; ctx.fill(); }
function ol(ctx,c,w=4){ ctx.fillStyle=c; ctx.fill(); ctx.lineWidth=w; ctx.strokeStyle=OUT; ctx.stroke(); }
function grad(ctx,y0,y1,c0,c1){ const g=ctx.createLinearGradient(0,y0,0,y1); g.addColorStop(0,c0); g.addColorStop(1,c1); return g; }
function wall(ctx,c0,c1,top=-700){ ctx.fillStyle=grad(ctx,0,G,c0,c1); ctx.fillRect(X0,top,XW,G-top); }
function floor(ctx,c0,c1,lines){ ctx.fillStyle=grad(ctx,G,1920,c0,c1); ctx.fillRect(X0,G,XW,700); if(lines){ ctx.strokeStyle=lines; ctx.lineWidth=3; for(let i=-6;i<20;i++){ ctx.beginPath(); ctx.moveTo(i*120,G); ctx.lineTo(i*170-300,2000); ctx.stroke(); } } }
function hash(n){ const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); }
function windowBox(ctx,x,y,w,h,sky=['#8fd0f5','#dff3ff']){ rr(ctx,x-14,y-14,w+28,h+28,10); ol(ctx,'#fffaf0'); ctx.fillStyle=grad(ctx,y,y+h,sky[0],sky[1]); ctx.fillRect(x,y,w,h); ctx.fillStyle='#fffaf0'; ctx.fillRect(x+w/2-5,y,10,h); ctx.fillRect(x,y+h/2-5,w,10); }
function clock(ctx,x,y,r,t){ ctx.beginPath(); ctx.arc(x,y,r,0,TAU); ol(ctx,'#fff',6); for(let i=0;i<12;i++){ const a=i*Math.PI/6; ctx.beginPath(); ctx.moveTo(x+Math.sin(a)*r*.8,y-Math.cos(a)*r*.8); ctx.lineTo(x+Math.sin(a)*r*.68,y-Math.cos(a)*r*.68); ctx.lineWidth=i%3?3:6; ctx.strokeStyle=OUT; ctx.stroke(); }
  const ma=(t/60)*TAU, ha=ma/12+Math.PI*1.6; for(const [a,l,w] of [[ha,.45,9],[ma,.68,6]]){ ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+Math.sin(a)*r*l,y-Math.cos(a)*r*l); ctx.lineWidth=w; ctx.lineCap='round'; ctx.strokeStyle=OUT; ctx.stroke(); } }
function plant(ctx,x,y,s=1){ ctx.save(); ctx.translate(x,y); ctx.scale(s,s); for(const a of [-0.9,-0.45,0,0.45,0.9]){ ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0,-90,22,70,0,0,TAU); ol(ctx,'#4f9d5d',3); ctx.restore(); } rr(ctx,-50,-40,100,90,10); ol(ctx,'#d9783f'); ctx.restore(); }
function tree(ctx,x,y,s=1,col='#5fae6a'){ ctx.save(); ctx.translate(x,y); ctx.scale(s,s); rr(ctx,-16,-160,32,160,8); ol(ctx,'#7a5235',3); for(const [dx,dy,r] of [[0,-240,90],[-70,-180,70],[70,-180,70]]){ ctx.beginPath(); ctx.arc(dx,dy,r,0,TAU); ol(ctx,col,3); } ctx.restore(); }
function cloud(ctx,x,y,s,col='rgba(255,255,255,.9)'){ ctx.fillStyle=col; for(const [dx,dy,r] of [[0,0,50],[52,-22,62],[112,0,48],[56,14,55]]){ ctx.beginPath(); ctx.arc(x+dx*s,y+dy*s,r*s,0,TAU); ctx.fill(); } }
function frame(ctx,x,y,w,h,c='#a8d5ba'){ rr(ctx,x,y,w,h,6); ol(ctx,'#d4af37'); rr(ctx,x+12,y+12,w-24,h-24,4); fill(ctx,c); }
function sofa(ctx,x,y,col='#4f6d94'){ rr(ctx,x,y,460,110,30); ol(ctx,col); rr(ctx,x,y+80,460,140,30); ol(ctx,col); rr(ctx,x+20,y+210,26,60,6); ol(ctx,'#2c3e55',3); rr(ctx,x+414,y+210,26,60,6); ol(ctx,'#2c3e55',3); }

const S = {
  bedroom(ctx,t){ wall(ctx,'#f6e7cf','#ecd3b0'); ctx.fillStyle='rgba(227,201,162,.45)'; for(let i=-6;i<16;i++) ctx.fillRect(i*120,0,3,G);
    ctx.fillStyle='#e0c49c'; ctx.fillRect(X0,1360,XW,200); floor(ctx,'#b9814f','#8c5a33','rgba(122,75,42,.35)');
    windowBox(ctx,820,470,220,300); clock(ctx,150,470,78,t*60+480);
    rr(ctx,-120,1300,400,200,20); ol(ctx,'#6b4a2d'); rr(ctx,-120,1360,440,120,22); ol(ctx,'#f2f2f2'); rr(ctx,-120,1400,440,110,22); ol(ctx,'#5d7fc4'); plant(ctx,930,1560,1.1); },
  street(ctx,t){ ctx.fillStyle=grad(ctx,-700,1100,'#5fb3ec','#d7efff'); ctx.fillRect(X0,-700,XW,1900);
    for(let i=0;i<3;i++) cloud(ctx,((hash(i)*1400+t*8)%1700)-300,180+i*90,1);
    for(let i=0;i<14;i++){ const bx=-560+i*170, bw=120+hash(i)*90, bh=380+hash(i+9)*420, c=['#9fb4c9','#b7c6d6','#8ea5bd','#c4cfdb','#a8b9cc'][i%5]; ctx.fillStyle=c; ctx.fillRect(bx,1250-bh,bw,bh); ctx.fillStyle='rgba(234,244,255,.7)'; for(let wy=1250-bh+30;wy<1210;wy+=56) for(let wx=bx+16;wx<bx+bw-34;wx+=38) ctx.fillRect(wx,wy,20,32); }
    tree(ctx,-40,1300,1); tree(ctx,1120,1300,1.1);
    ctx.fillStyle=grad(ctx,1250,1600,'#d9cbb5','#c9b89e'); ctx.fillRect(X0,1250,XW,350); ctx.fillStyle='#9b9b9b'; ctx.fillRect(X0,1600,XW,26);
    ctx.fillStyle=grad(ctx,1626,1920,'#5a5f66','#43474d'); ctx.fillRect(X0,1626,XW,400); ctx.fillStyle='rgba(255,255,255,.8)'; for(let i=-4;i<12;i++) ctx.fillRect(i*200,1790,110,14);
    rr(ctx,970,700,18,560,6); ol(ctx,'#3b4048',3); rr(ctx,900,690,90,22,10); ol(ctx,'#3b4048',3); },
  office(ctx,t){ wall(ctx,'#e3ecf1','#cfdde5'); ctx.fillStyle='#3f6f84'; ctx.fillRect(X0,1150,XW,410); ctx.fillStyle='#2f566a'; ctx.fillRect(X0,1150,XW,14);
    floor(ctx,'#d8d2c6','#b9b1a2','rgba(165,156,140,.6)');
    rr(ctx,40,420,200,330,8); ol(ctx,'#cfe6f3'); for(let y=440;y<740;y+=26){ ctx.fillStyle='rgba(120,150,170,.35)'; ctx.fillRect(52,y,176,10); }
    frame(ctx,850,460,190,150,'#ffffff'); ctx.fillStyle='#4a8ae8'; for(let i=0;i<4;i++){ const h=20+i*22; ctx.fillRect(880+i*36,590-h-10,22,h); }
    plant(ctx,960,1560,1); clock(ctx,945,300,60,t*60+540); },
  boss_room(ctx,t){ wall(ctx,'#3e5c6e','#2f4858'); ctx.fillStyle='rgba(41,64,80,.6)'; for(let i=-6;i<16;i++) ctx.fillRect(i*110,0,4,G);
    floor(ctx,'#6b4a35','#4b3122');
    rr(ctx,30,420,220,360,8); ol(ctx,'#1e2f3a'); ctx.fillStyle=grad(ctx,435,765,'#8ec9ef','#e2f4ff'); ctx.fillRect(45,435,190,330);
    rr(ctx,830,400,240,520,8); ol(ctx,'#5a3b26'); const cols=['#e76f51','#2a9d8f','#e9c46a','#264653','#f4a261','#8ab17d'];
    for(let r=0;r<3;r++){ ctx.fillStyle='#3e2817'; ctx.fillRect(845,560+r*160,210,10); for(let b=0;b<6;b++){ ctx.fillStyle=cols[(b+r)%6]; ctx.fillRect(850+b*34,460+r*160+(b%3)*8,28,98-(b%3)*8); } } },
  classroom(ctx,t){ wall(ctx,'#fdf1d6','#f3e0b8'); rr(ctx,60,300,960,380,14); ol(ctx,'#6b4a2d'); rr(ctx,80,320,920,340,8); fill(ctx,'#2f5d4a');
    ctx.strokeStyle='rgba(255,255,255,.55)'; ctx.lineWidth=7; ctx.lineCap='round'; for(const [x,y,w] of [[130,380,220],[130,440,160],[700,380,240],[700,440,180]]){ ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+w,y); ctx.stroke(); }
    floor(ctx,'#c79a6b','#9c6f45','rgba(110,70,40,.3)'); clock(ctx,960,200,56,t*60+600);
    for(const x of [-60,860]){ rr(ctx,x,1380,260,40,8); ol(ctx,'#b0763f'); rr(ctx,x+20,1420,20,140,4); ol(ctx,'#6b4a2d',3); rr(ctx,x+220,1420,20,140,4); ol(ctx,'#6b4a2d',3); } },
  park(ctx,t){ ctx.fillStyle=grad(ctx,-700,1200,'#6cc0f0','#e0f4ff'); ctx.fillRect(X0,-700,XW,1900); for(let i=0;i<3;i++) cloud(ctx,((hash(i+4)*1400+t*7)%1700)-300,200+i*100,1.1);
    for(let i=0;i<8;i++){ ctx.beginPath(); ctx.ellipse(-400+i*300,1260,240,140,0,0,TAU); ctx.fillStyle=i%2?'#7cc47f':'#6ab86d'; ctx.fill(); }
    tree(ctx,-20,1330,1.2); tree(ctx,1100,1320,1.3);
    ctx.fillStyle=grad(ctx,1250,1920,'#84c96e','#4f9a49'); ctx.fillRect(X0,1250,XW,700);
    ctx.fillStyle='#d9c59a'; ctx.beginPath(); ctx.moveTo(240,1920); ctx.bezierCurveTo(400,1600,500,1400,500,1260); ctx.lineTo(580,1260); ctx.bezierCurveTo(580,1400,680,1600,840,1920); ctx.closePath(); ctx.fill();
    for(let i=0;i<18;i++){ ctx.beginPath(); ctx.arc(hash(i)*1300-100,1320+hash(i+3)*560,6,0,TAU); ctx.fillStyle=['#ff6b6b','#ffd54a','#fff'][i%3]; ctx.fill(); } },
  village(ctx,t){ ctx.fillStyle=grad(ctx,-700,1200,'#f7c873','#fde8c2'); ctx.fillRect(X0,-700,XW,1900); ctx.beginPath(); ctx.arc(900,560,90,0,TAU); fill(ctx,'rgba(255,170,60,.9)');
    for(let i=0;i<6;i++){ ctx.beginPath(); ctx.ellipse(-300+i*320,1220,270,90,0,0,TAU); fill(ctx,'#8bbf6a'); }
    ctx.fillStyle='#7fb2d9'; ctx.fillRect(X0,1230,XW,70); ctx.fillStyle=grad(ctx,1300,1920,'#9ccc65','#689f38'); ctx.fillRect(X0,1300,XW,700);
    rr(ctx,-60,1060,300,240,6); ol(ctx,'#c8955a'); ctx.beginPath(); ctx.moveTo(-90,1080); ctx.lineTo(90,930); ctx.lineTo(270,1080); ctx.closePath(); ol(ctx,'#8d6e3f');
    for(const px of [900,1080]){ ctx.beginPath(); ctx.moveTo(px,1320); ctx.lineTo(px+20,880); ctx.lineWidth=18; ctx.strokeStyle='#8a6a3d'; ctx.stroke(); for(let k=0;k<6;k++){ ctx.save(); ctx.translate(px+20,880); ctx.rotate(k*1.05+0.2); ctx.beginPath(); ctx.ellipse(0,-60,16,70,0,0,TAU); fill(ctx,'#3f8f4a'); ctx.restore(); } } },
  home(ctx,t){ wall(ctx,'#eaf0f4','#d5e0e8'); floor(ctx,'#c9a27a','#9d7650','rgba(120,80,50,.3)');
    windowBox(ctx,830,430,210,290); frame(ctx,40,430,200,150); sofa(ctx,-260,1290); plant(ctx,960,1560,0.9); rr(ctx,820,1420,200,140,10); ol(ctx,'#8d6748'); },
  hospital(ctx,t){ wall(ctx,'#f2f7fa','#dde9ef'); ctx.fillStyle='#bfe3e0'; ctx.fillRect(X0,1180,XW,380); floor(ctx,'#e7eef2','#c3d1d8','rgba(150,170,180,.4)');
    rr(ctx,880,380,150,150,24); ol(ctx,'#2a9d8f'); ctx.fillStyle='#fff'; ctx.fillRect(938,405,34,100); ctx.fillRect(905,438,100,34);
    rr(ctx,-140,1280,380,150,16); ol(ctx,'#fff'); rr(ctx,-140,1430,380,30,8); ol(ctx,'#9fb3c8',3); rr(ctx,-110,1230,120,70,20); ol(ctx,'#f4f7fa',3);
    ctx.beginPath(); ctx.moveTo(1000,1560); ctx.lineTo(1000,1050); ctx.lineWidth=8; ctx.strokeStyle='#9fb3c8'; ctx.stroke(); rr(ctx,970,1020,60,90,12); ol(ctx,'#bfe3f7',3); },
  mosque(ctx,t){ ctx.fillStyle=grad(ctx,-700,1250,'#f6b26b','#fde3c0'); ctx.fillRect(X0,-700,XW,1950);
    ctx.fillStyle='#e9c79f'; ctx.beginPath(); ctx.arc(540,1000,300,Math.PI,0); ctx.fill(); ctx.fillRect(140,1000,800,300);
    for(const x of [80,1000]){ rr(ctx,x-30,560,60,740,10); fill(ctx,'#e2bd92'); ctx.beginPath(); ctx.arc(x,560,42,Math.PI,0); fill(ctx,'#d8ae80'); }
    ctx.fillStyle='#f3dcc0'; ctx.fillRect(X0,1300,XW,260);
    for(let i=-2;i<7;i++){ const x=i*220; ctx.fillStyle='#e3c39c'; ctx.fillRect(x,1300,26,260); ctx.beginPath(); ctx.moveTo(x+26,1300); ctx.quadraticCurveTo(x+123,1200,x+220,1300); ctx.lineWidth=18; ctx.strokeStyle='#e3c39c'; ctx.stroke(); }
    floor(ctx,'#d8b98c','#b8956a'); },
  studio(ctx,t){ ctx.fillStyle=grad(ctx,-700,1920,'#121a2b','#1e2b45'); ctx.fillRect(X0,-700,XW,2700);
    const g=ctx.createRadialGradient(540,1500,40,540,1500,700); g.addColorStop(0,'rgba(255,255,255,.12)'); g.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=g; ctx.fillRect(X0,600,XW,1400);
    ctx.beginPath(); ctx.ellipse(540,G,360,50,0,0,TAU); fill(ctx,'rgba(255,255,255,.07)'); },
};
const NAMES = Object.keys(S);
function draw(ctx,name,t){ (S[name]||S.home)(ctx,t); }
/* Is a desk drawn in front of characters in this scene when "prop":"desk"? */
function desk(ctx,x){ rr(ctx,x-250,1290,500,280,10); ol(ctx,'#6e4127'); rr(ctx,x-270,1270,540,36,8); ol(ctx,'#8a5634'); ctx.save(); ctx.translate(x+120,1270); ctx.beginPath(); ctx.moveTo(-70,0); ctx.lineTo(-45,-150); ctx.lineTo(75,-150); ctx.lineTo(62,0); ctx.closePath(); ol(ctx,'#2b3440'); ctx.restore(); }
return {draw, NAMES, GROUND:G, desk};
})();
```

## code/captions.js

```js
/* =====================================================================
   CAPTIONS & TEXT OVERLAYS (screen space, 1080×1920)
   Requires the Google Font "Hind Siliguri" (400–700). Load it and await
   document.fonts.load("700 64px 'Hind Siliguri'") before the first frame.
===================================================================== */
const CAP = (() => {
const FONT="'Hind Siliguri', 'Noto Sans Bengali', sans-serif", TAU=Math.PI*2;
const YELLOW='#ffd54a', GOLD='#e9b949', NAVY='#1b2340';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
function setFont(ctx,size,w=700){ ctx.font=`${w} ${size}px ${FONT}`; ctx.textBaseline='middle'; }
/* split a line into words and give each a share of the line's time (length + 2) */
function wordsFor(text,s,e){
  const ws=text.replace(/[,"“”‘’'—–:;]/g,' ').split(/\s+/).filter(Boolean);
  const wt=ws.map(w=>w.length+2), tot=wt.reduce((a,b)=>a+b,0)||1; let acc=s;
  return ws.map((w,i)=>{ const d=(e-s)*wt[i]/tot; const o={w,t0:acc,t1:acc+d}; acc+=d; return o; });
}
function wrap(ctx,words,size,maxW,gap){
  setFont(ctx,size); const lines=[[]]; let lw=0;
  for(const w of words){ const ww=ctx.measureText(w.w).width; if(lines[lines.length-1].length && lw+gap+ww>maxW){ lines.push([]); lw=0; } lines[lines.length-1].push(Object.assign({ww},w)); lw+=(lw?gap:0)+ww; }
  return lines;
}
/* Top title box: navy box, gold border; words listed in `gold` are drawn in gold */
function titleBox(ctx,text,alpha=1,gold=[]){
  if(!text) return; ctx.save(); ctx.globalAlpha=alpha;
  setFont(ctx,58); const w=Math.min(960,ctx.measureText(text).width+90);
  ctx.beginPath(); ctx.roundRect(540-w/2,150,w,140,26); ctx.fillStyle=NAVY; ctx.fill(); ctx.lineWidth=5; ctx.strokeStyle=GOLD; ctx.stroke();
  const ws=text.split(/\s+/); let tw=ws.reduce((s,x)=>s+ctx.measureText(x).width,0)+16*(ws.length-1); let x=540-tw/2;
  for(const wd of ws){ const ww=ctx.measureText(wd).width; ctx.fillStyle=gold.includes(wd)?GOLD:'#ffffff'; ctx.textAlign='left'; ctx.fillText(wd,x,222); x+=ww+16; }
  ctx.restore();
}
/* Bottom caption with karaoke highlight */
function caption(ctx,words,t,opts={}){
  const size=opts.size||64, gap=18, yc=opts.y||1600, maxW=880;
  const rows=wrap(ctx,words,size,maxW,gap).slice(0,2), lh=size*1.35;
  const a=smooth((t-(words[0]?.t0??0)+0.12)/0.15);
  ctx.save(); ctx.globalAlpha=a; ctx.translate(0,14*(1-a));
  rows.forEach((r,ri)=>{
    const tot=r.reduce((s,w)=>s+w.ww,0)+gap*(r.length-1); let x=540-tot/2; const y=yc+(ri-(rows.length-1)/2)*lh;
    for(const w of r){
      const cur=t>=w.t0&&t<w.t1, done=t>=w.t1;
      ctx.save(); ctx.translate(x+w.ww/2,y); if(cur) ctx.scale(1.08,1.08);
      setFont(ctx,size); ctx.textAlign='center'; ctx.lineJoin='round';
      ctx.lineWidth=12; ctx.strokeStyle='#000'; ctx.strokeText(w.w,0,0);
      ctx.fillStyle=cur?YELLOW:'#ffffff'; ctx.globalAlpha=a*(cur||done?1:0.6); ctx.fillText(w.w,0,0);
      ctx.restore(); x+=w.ww+gap;
    }
  });
  ctx.restore();
}
/* Badge (e.g. "২০ মিনিট দেরি") */
function badge(ctx,text,x,y,t0,t,color='#e63946'){
  const k=smooth((t-t0)/0.2); if(k<=0) return; const sc=0.7+0.3*k;
  ctx.save(); ctx.translate(x,y); ctx.scale(sc,sc); setFont(ctx,46); const w=ctx.measureText(text).width+70;
  ctx.beginPath(); ctx.roundRect(-w/2,-42,w,84,42); ctx.fillStyle=color; ctx.fill(); ctx.lineWidth=5; ctx.strokeStyle='#2a1b17'; ctx.stroke();
  ctx.fillStyle='#fff'; ctx.textAlign='center'; ctx.fillText(text,0,3); ctx.restore();
}
/* Emoji in a white bubble */
function emojiBubble(ctx,e,x,y,t0,t){
  if(!e) return; const k=smooth((t-t0)/0.25); if(k<=0) return; const sc=0.6+0.4*k, fy=Math.sin(t*2.2)*8;
  ctx.save(); ctx.translate(x,y+fy); ctx.scale(sc,sc);
  ctx.beginPath(); ctx.arc(0,0,92,0,TAU); ctx.fillStyle='#fff'; ctx.fill(); ctx.lineWidth=6; ctx.strokeStyle='#2a1b17'; ctx.stroke();
  ctx.font=`104px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(e,0,6);
  ctx.restore();
}
/* End card: big moral line, words appear one by one, optional page name + follow pill */
function endcard(ctx,words,t,opts={}){
  const g=ctx.createLinearGradient(0,0,0,1920); g.addColorStop(0,'#0f1d3d'); g.addColorStop(1,'#1f4e6e'); ctx.fillStyle=g; ctx.fillRect(0,0,1080,1920);
  for(let i=0;i<24;i++){ const x=(Math.sin(i*91.7)*0.5+0.5)*1080, y=((Math.sin(i*37.3)*0.5+0.5)*2100-t*25)%2100; const yy=y<-100?y+2100:y; ctx.beginPath(); ctx.arc(x,yy,20+(i%5)*14,0,TAU); ctx.fillStyle='rgba(255,213,74,.07)'; ctx.fill(); }
  if(opts.emoji){ ctx.font=`200px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(opts.emoji,540,560); }
  const rows=wrap(ctx,words,92,900,26), lh=128, y0=1000-(rows.length-1)*lh/2;
  rows.forEach((r,ri)=>{ const tot=r.reduce((s,w)=>s+w.ww,0)+26*(r.length-1); let x=540-tot/2;
    for(const w of r){ const a=smooth((t-w.t0+0.12)/0.2), cur=t>=w.t0&&t<w.t1+0.05;
      ctx.save(); ctx.globalAlpha=a; ctx.translate(x+w.ww/2,y0+ri*lh+30*(1-a)); if(cur) ctx.scale(1.08,1.08); setFont(ctx,92); ctx.textAlign='center'; ctx.fillStyle=cur?YELLOW:'#fff'; ctx.fillText(w.w,0,0); ctx.restore(); x+=w.ww+26; } });
  if(opts.page){ const a=smooth((t-(opts.pageAt||0))/0.4); ctx.save(); ctx.globalAlpha=a; setFont(ctx,48); const w=ctx.measureText(opts.page).width+260;
    ctx.beginPath(); ctx.roundRect(540-w/2,1500,w,116,58); ctx.fillStyle='#e63946'; ctx.fill(); ctx.textAlign='left'; ctx.fillStyle='#ffe5e5'; setFont(ctx,38,600); ctx.fillText('ফলো করুন',540-w/2+40,1560); setFont(ctx,48); ctx.fillStyle='#fff'; ctx.fillText(opts.page,540-w/2+230,1560); ctx.restore(); }
}
return {wordsFor, titleBox, caption, badge, emojiBubble, endcard, FONT};
})();
```

## code/audio_sync.js

```js
/* =====================================================================
   AUDIO SYNC — voiceover → line timing + lip-sync loudness (no AI needed)
   AS.analyze(audioBuffer)        → analysis {dur, pauses[], speechStart, speechEnd, env (30 fps 0..1)}
   AS.fitLines(lines, analysis)   → [{s,e}] one per script line (dynamic programming over pauses)
   AS.loudness(analysis, t)       → 0..1 at time t (for mouth opening)
   Tested: 16 lines / 16 pauses matched within ±0.02 s of ffmpeg silencedetect.
===================================================================== */
const AS = (() => {
const FPS=30;
function analyze(buf){
  const sr=buf.sampleRate, n=buf.length, data=new Float32Array(n);
  for(let c=0;c<buf.numberOfChannels;c++){ const ch=buf.getChannelData(c); for(let i=0;i<n;i++) data[i]+=ch[i]/buf.numberOfChannels; }
  const hop=Math.floor(sr/100), frames=Math.floor(n/hop), rms=new Float32Array(frames);
  for(let f=0;f<frames;f++){ let s=0; const o=f*hop; for(let i=0;i<hop*2&&o+i<n;i++) s+=data[o+i]*data[o+i]; rms[f]=Math.sqrt(s/(hop*2)); }
  const sorted=Array.from(rms).sort((a,b)=>a-b), p95=sorted[Math.floor(sorted.length*0.95)]||0.1, thr=Math.max(0.006,p95*0.07);
  const pauses=[]; let st=-1;
  for(let f=0;f<=frames;f++){ const sil=f<frames&&rms[f]<thr; if(sil&&st<0) st=f; if(!sil&&st>=0){ if(f-st>=8) pauses.push({s:st/100,e:f/100}); st=-1; } }
  let a=0,b=frames-1; while(a<frames&&rms[a]<thr) a++; while(b>0&&rms[b]<thr) b--;
  const speechStart=a/100, speechEnd=Math.min(buf.duration,(b+1)/100);
  const nf=Math.ceil(buf.duration*FPS)+2, env=new Float32Array(nf), step=sr/FPS;
  for(let f=0;f<nf;f++){ let s=0,c=0; const o=Math.floor(f*step); for(let i=0;i<step&&o+i<n;i+=2){ s+=data[o+i]*data[o+i]; c++; } env[f]=c?Math.sqrt(s/c):0; }
  const es=Array.from(env).sort((x,y)=>x-y), mx=es[Math.floor(es.length*0.95)]||0.1;
  const envN=env.map((v,i)=>Math.min(1,Math.max(0,((v+(env[i-1]||v)+(env[i+1]||v))/3/mx-0.12)/0.75)));
  return {dur:buf.duration, rms, pauses:pauses.filter(p=>p.s>speechStart+0.05&&p.e<speechEnd-0.05), speechStart, speechEnd, env:envN};
}
function fitLines(lines, A){
  const N=lines.length, a0=A.speechStart, a1=A.speechEnd, C=A.pauses, M=C.length;
  const chars=lines.map(l=>Math.max(4,l.replace(/\s/g,'').length)), tot=chars.reduce((x,y)=>x+y,0), exp=chars.map(c=>(a1-a0)*c/tot);
  let bounds=[];
  if(N>1 && M>=N-1){
    const INF=1e18, sOf=k=>k<0?a0:C[k].e, eOf=k=>k>=M?a1:C[k].s;
    const cost=(i,ks,ke)=>{ const d=eOf(ke)-sOf(ks); if(d<=0.05) return INF; const r=(d-exp[i])/exp[i]; return r*r; };
    const bonus=k=>k>=M?0:2.2*Math.min(C[k].e-C[k].s,0.6);
    const dp=Array.from({length:N},()=>new Float64Array(M+1).fill(INF)), bk=Array.from({length:N},()=>new Int32Array(M+1).fill(-2));
    for(let k=0;k<M;k++) dp[0][k]=cost(0,-1,k)-bonus(k);
    for(let i=1;i<N-1;i++) for(let k=i;k<M;k++){ let best=INF,arg=-2; for(let j=i-1;j<k;j++){ if(dp[i-1][j]>=INF) continue; const v=dp[i-1][j]+cost(i,j,k)-bonus(k); if(v<best){best=v;arg=j;} } dp[i][k]=best; bk[i][k]=arg; }
    let best=INF,arg=-1; for(let j=N-2;j<M;j++){ if(dp[N-2][j]>=INF) continue; const v=dp[N-2][j]+cost(N-1,j,M); if(v<best){best=v;arg=j;} }
    const ks=[]; let k=arg; for(let i=N-2;i>=0;i--){ ks.unshift(k); k=bk[i][k]; }
    bounds=ks.map(k=>({s:C[k].s,e:C[k].e}));
  } else if(N>1){
    let acc=a0; for(let i=0;i<N-1;i++){ acc+=exp[i]; const near=C.find(p=>Math.abs((p.s+p.e)/2-acc)<0.6); bounds.push(near?{s:near.s,e:near.e}:{s:acc-0.05,e:acc+0.05}); }
  }
  return lines.map((_,i)=>({s:i===0?a0:bounds[i-1].e, e:i===N-1?a1:bounds[i].s}));
}
/* Without audio (preview / testing): even timing at ~13 characters per second */
function fakeTiming(lines,gap=0.45){ let t=0.2; return lines.map(l=>{ const d=Math.max(0.9,l.replace(/\s/g,'').length/13); const o={s:t,e:t+d}; t+=d+gap; return o; }); }
function loudness(A,t){ if(!A||!A.env) return 0; const i=Math.round(t*FPS); return A.env[Math.max(0,Math.min(A.env.length-1,i))]||0; }
return {analyze, fitLines, fakeTiming, loudness};
})();
```

## code/props.js

```js
/* v5: words in a script line -> object appears (held, worn, placed, or popup). */
const PROPS = (() => {
  const INK = '#2a1b17';
  const S = (c, fill, path, w = 5) => { c.beginPath(); path(); c.fillStyle = fill; c.fill(); c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); };
  const box = (c, col, x, y, w, h, r = 8) => S(c, col, () => c.roundRect(x, y, w, h, r));
  // icons are drawn around (0,0), about 160px
  const ART = {
    phone: c => { box(c,'#222c3d',-36,-70,72,140,14); box(c,'#8fd3ff',-28,-54,56,100,6); },
    umbrella: c => { c.fillStyle = INK; c.fillRect(-4,-30,8,100); S(c,'#27477d',() => { c.arc(0,-25,85,Math.PI,0); c.closePath(); }); },
    book: c => { box(c,'#c0392b',-58,-70,116,140); box(c,'#fdf6e3',-44,-58,90,116,3); box(c,'#c0392b',-58,-70,26,140,6); },
    bag: c => { S(c,'rgba(0,0,0,0)',() => c.arc(0,-28,30,Math.PI,0),9); box(c,'#8a5634',-65,-30,130,95,16); box(c,'#f4c542',-12,0,24,20,4); },
    money: c => { for (const d of [18,0,-18]) box(c,'#5fae6b',-70+d/2,-35+d,140,70,8); S(c,'#d8f0d0',() => c.arc(-9,-18,22,0,7),4); },
    tea: c => { box(c,'#fff',-45,-25,90,80,14); S(c,'rgba(0,0,0,0)',() => c.arc(48,12,20,-1.5,1.5),8); box(c,'#a86432',-36,-18,72,14,5); for (const x of [-18,14]) S(c,'rgba(0,0,0,0)',() => { c.moveTo(x,-35); c.bezierCurveTo(x+22,-52,x-18,-62,x+5,-82); },5); },
    house: c => { box(c,'#f1d9a7',-70,-10,140,90,4); S(c,'#b5483a',() => { c.moveTo(-90,-8); c.lineTo(0,-82); c.lineTo(90,-8); c.closePath(); }); box(c,'#7a4a2b',-18,25,36,55,4); box(c,'#8fd3ff',28,12,28,26,3); },
    chador: c => S(c,'#8e3b46',() => { c.moveTo(-70,-55); c.lineTo(70,-55); c.lineTo(48,65); c.lineTo(-48,65); c.closePath(); })
  };
  const emo = e => c => { c.font = "130px 'Noto Color Emoji','Apple Color Emoji','Segoe UI Emoji'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(e,0,5); };
  // [id, Bangla words, place]
  const LIST = [
    ['chador','চাদর|শাল','wear'], ['phone','মোবাইল|ফোন','hand'], ['umbrella','ছাতা','hand'], ['book','বই|খাতা','hand'],
    ['bag','ব্যাগ|থলে','hand'], ['money','টাকা|বেতন','hand'], ['tea','চা','hand'], ['house','ঘর|বাড়ি|বাসা','place'],
    ['🚲','সাইকেল','place'], ['🛺','রিকশা','place'], ['🚗','গাড়ি','place'], ['⛵','নৌকা','place'], ['🌳','গাছ','place'],
    ['🌹','ফুল','popup'], ['🍚','ভাত|খাবার','popup'], ['✉️','চিঠি','popup'], ['⏰','ঘড়ি|সময়','popup'], ['💊','ওষুধ','popup'], ['🌧️','বৃষ্টি','popup']
  ].map(([id, words, place]) => ({ id, place, art: ART[id] || emo(id),
    re: new RegExp(`(?<![\\u0980-\\u09FF])(${words})(টা|টি|টাই|টাও|ের|র|ে|তে|য়|কে|গুলো)?(?![\\u0980-\\u09FF])`, 'u') }));
  const detect = text => LIST.filter(p => p.re.test((text || '').normalize('NFC')));
  const pop = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7*(k-1)**3 + 1.7*(k-1)**2;
  const at = (c, p, x, y, s) => { c.save(); c.translate(x,y); c.scale(s,s); p.art(c); c.restore(); };

  // attach to the speaking/focus actor for this line
  function dress(look, items) {
    const o = Object.assign({}, look);
    o.holdItem = items.find(p => p.place === 'hand'); o.hand = null;
    if (items.some(p => p.id === 'chador')) o.wear = (c, y) => {
      for (const s of [-1,1]) S(c,'#8e3b46',() => { c.moveTo(s*30,y-8); c.quadraticCurveTo(s*125,y+5,s*118,y+95); c.lineTo(s*70,y+290); c.lineTo(s*12,y+270); c.closePath(); });
    };
    return o;
  }
  function held(c, look) {
    if (!look.holdItem || !look.hand) return;
    const m = look.hand, q = m.transformPoint(new DOMPoint(0,30)), s = Math.hypot(m.a,m.b);
    c.save(); c.setTransform(1,0,0,1,q.x,q.y); c.scale(s*.8,s*.8); look.holdItem.art(c); c.restore();
  }
  function placed(c, items, age, ground) {
    items.filter(p => p.place === 'place').slice(0,2).forEach((p,i) => at(c, p, i ? 920 : 160, ground-190, 1.8*pop(age/.35 - i*.3)));
  }
  function popups(c, items, age) {
    items.slice(0,3).forEach((p,i) => { const k = pop(age/.35 - i*.35); if (!k) return;
      c.save(); c.translate(150 + i*190, 430 + Math.sin(age*3+i)*8); c.scale(k,k);
      S(c,'#fff',() => c.arc(0,0,82,0,7),7); at(c,p,0,0,.7); c.restore(); });
  }
  function front(c, t) { // foreground layer
    for (let i = 0; i < 14; i++) { const x = (i*97 + t*(25+i%4*9)) % 1180 - 50, y = (i*211 + t*40) % 1200 + 200;
      c.save(); c.translate(x,y); c.rotate(t+i); c.fillStyle = i%2 ? 'rgba(111,160,80,.7)' : 'rgba(226,166,60,.7)'; c.beginPath(); c.ellipse(0,0,12,5,0,0,7); c.fill(); c.restore(); }
  }
  const BASE = CF.LOOKS;
  Object.assign(BASE, {
    farmer:     Object.assign({}, BASE.man,     {shirt:'#e9e2cf', pants:'#3f7d6b', top:'tshirt', skin:'#c98a62'}),
    shopkeeper: Object.assign({}, BASE.old_man, {hair:'#2b1b14', shirt:'#7a5c8e', glasses:false}),
    teacher:    Object.assign({}, BASE.hijabi,  {hijab:'#8e3b46', shirt:'#d8a657', pants:'#4a3b52', glasses:true}),
    grandma:    Object.assign({}, BASE.woman_bun, {hair:'#dedbd5', shirt:'#e8e1d0', pants:'#e8e1d0', dupatta:'#8a9bb0', glasses:true})
  });
  return { detect, dress, held, placed, popups, front, LIST };
})();
```

## code/extra.js

```js
/* v6: more characters, objects, backgrounds, layout tags. Load after props.js, before planner.js. */
(() => {
  const L = CF.LOOKS, mk = (base, o) => Object.assign({}, L[base], o);
  Object.assign(L, {
    young_man: mk('man',{shirt:'#e76f51',hairStyle:'spiky'}), father: mk('man',{shirt:'#6c757d',beard:true}),
    imam: mk('old_man',{hair:'#3a2a20',shirt:'#f7f7f2',glasses:false}), rickshaw_puller: mk('man',{top:'tshirt',shirt:'#8d6e63',pants:'#2a6f97',skin:'#b97a52'}),
    police: mk('man',{shirt:'#2f5d8a',pants:'#1d2d44'}), engineer: mk('man',{shirt:'#f4a261',glasses:true}),
    student_boy: mk('boy',{shirt:'#f8f9fa',pants:'#1d3557'}), student_girl: mk('girl',{shirt:'#457b9d',pants:'#f1faee'}),
    mother: mk('woman_bun',{shirt:'#2a9d8f',pants:'#2a9d8f',dupatta:'#e9c46a'}), nurse: mk('hijabi',{hijab:'#f1f5f9',shirt:'#8ecae6',pants:'#e0eef5'}),
    office_woman: mk('woman',{shirt:'#355070',pants:'#22223b',dupatta:'#b56576'}), businessman: mk('man',{shirt:'#343a40',pants:'#212529',glasses:true})
  });
  const INK = '#2a1b17';
  const S = (c, col, path) => { c.beginPath(); path(); c.fillStyle = col; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); };
  const R = (c, col, x, y, w, h, r = 8) => S(c, col, () => c.roundRect(x,y,w,h,r));
  const O = (c, col, x, y, r) => S(c, col, () => c.arc(x,y,r,0,7));
  const band = (c, col, y, h) => { c.fillStyle = col; c.fillRect(-600,y,2280,h); };
  const sky = (c, a, b) => { const g = c.createLinearGradient(0,-700,0,1300); g.addColorStop(0,a); g.addColorStop(1,b); band(c,g,-700,2700); };
  const tree = (c, x, y) => { R(c,'#7a5232',x-18,y-200,36,200); for (const [dx,dy,r] of [[-70,-220,80],[70,-220,80],[0,-290,100]]) O(c,'#4f9a57',x+dx,y+dy,r); };
  const stall = (c, x, roof) => { R(c,'#b08158',x,1190,300,210); for (const p of [x+15,x+270]) R(c,'#7a5232',p,900,15,300,3);
    for (let i = 0; i < 6; i++) R(c, i%2 ? '#fff' : roof, x-20+i*57, 870, 57, 80, 10);
    for (let i = 0; i < 7; i++) O(c, ['#e63946','#f4a261','#6aa84f'][i%3], x+30+i*40, 1180, 22); };
  const NEW = {
    market(c) { sky(c,'#9ed0f0','#e8f4fb'); stall(c,-90,'#e63946'); stall(c,870,'#2a9d8f'); band(c,'#c9b08a',1400,600); },
    tea_stall(c) { sky(c,'#f7c873','#fdebc8'); tree(c,990,1420); stall(c,-100,'#8a5634'); band(c,'#b9966b',1400,600); R(c,'#8a5634',800,1360,260,35); R(c,'#adb5bd',80,1070,90,115,24); },
    river_ghat(c,t) { sky(c,'#f2a65a','#fde3b0'); O(c,'#e4572e',880,620,95); band(c,'#5d8c57',1000,100); band(c,'#3b8aa3',1080,360);
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 5; for (let i = 0; i < 24; i++) { const x = (i*173+t*30)%1600-300, y = 1110+i*13%300; c.beginPath(); c.moveTo(x,y); c.lineTo(x+60,y); c.stroke(); }
      S(c,'#6b3f35',() => { c.moveTo(-60,1180); c.lineTo(300,1180); c.lineTo(230,1250); c.lineTo(10,1250); c.closePath(); });
      for (let i = 0; i < 5; i++) R(c,'#b7a99a',-600,1420+i*110,2280,110,0); },
    school_yard(c) { sky(c,'#a9d6f5','#eef8fe'); R(c,'#f1d9a7',-200,820,1480,420); for (let i = 0; i < 7; i++) R(c,'#5b8db8',-130+i*200,900,100,130);
      R(c,'#b5483a',-230,780,1540,50); R(c,'#adb5bd',950,620,10,620,2); R(c,'#1f7a4d',960,620,130,85,2); O(c,'#d62828',1020,662,27); band(c,'#8fbf6a',1240,800); },
    paddy_field(c,t) { sky(c,'#8ecdf2','#e9f7ff'); band(c,'#5f9e4a',1050,100); band(c,'#c9c04a',1140,900); tree(c,60,1150); tree(c,1030,1150);
      c.strokeStyle = '#8f8a2e'; c.lineWidth = 4; for (let i = 0; i < 260; i++) { const x = (i*97)%1800-360, y = 1160+(i*53)%700; c.beginPath(); c.moveTo(x,y); c.lineTo(x+Math.sin(t*2+i)*8,y-38); c.stroke(); } },
    night_street(c,t) { sky(c,'#0d1b3d','#31406e'); O(c,'#fdf3c4',890,480,70); c.fillStyle = '#fff'; for (let i = 0; i < 50; i++) c.fillRect((i*131)%1500-200,(i*71)%800,4,4);
      for (let i = 0; i < 7; i++) { R(c,'#1c2748',-300+i*250,850+(i%3)*80,200,600); for (let k = 0; k < 8; k++) if ((i+k)%3) R(c,'#ffd56b',-270+i*250+(k%2)*90,900+(i%3)*80+Math.floor(k/2)*110,45,55,3); } band(c,'#2b2f3a',1400,600); },
    rainy_road(c,t) { sky(c,'#6c7a89','#b9c3cc'); tree(c,40,1420); tree(c,1040,1420); band(c,'#4a515a',1400,600);
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; for (let i = 0; i < 130; i++) { const x = (i*89)%1500-200, y = (i*167+t*1100)%1900; c.beginPath(); c.moveTo(x,y); c.lineTo(x-10,y+45); c.stroke(); } },
    kitchen(c) { sky(c,'#fdf0d5','#f6e3bd'); for (const y of [650,800]) { R(c,'#8a5634',-100,y,330,25); R(c,'#8a5634',850,y,330,25); for (let i = 0; i < 4; i++) { R(c,'#adb5bd',-70+i*75,y-65,55,65,16); R(c,'#e76f51',870+i*75,y-60,55,60,16); } }
      R(c,'#c8955a',-200,1240,500,300); R(c,'#343a40',0,1190,160,50); band(c,'#b98d66',1540,500); }
  };
  const draw0 = SC.draw;
  SC.draw = (c, name, t) => NEW[name] ? NEW[name](c, t || 0) : draw0(c, name, t);
  SC.EXTRA = Object.keys(NEW);
  // more objects: [emoji, Bangla words, place]
  [['🧢','টুপি|ক্যাপ','popup'],['🐄','গরু','place'],['🐐','ছাগল','place'],['🐟','মাছ','hand'],['🥭','আম','hand'],['✏️','কলম|পেন্সিল','hand'],
   ['💻','ল্যাপটপ|কম্পিউটার','popup'],['🔑','চাবি','hand'],['🎁','উপহার','hand'],['💡','আইডিয়া|বুদ্ধি','popup'],['🏫','স্কুল|বিদ্যালয়','popup'],
   ['🏥','হাসপাতাল','popup'],['🕌','মসজিদ','popup'],['⚽','বল','place'],['🚌','বাস','place'],['🚆','ট্রেন','popup'],['🪔','বাতি|প্রদীপ','popup'],['🩺','ডাক্তার','popup']
  ].forEach(([e, words, place]) => PROPS.LIST.push({ id: e, place,
    art: c => { c.font = "130px 'Noto Color Emoji','Apple Color Emoji','Segoe UI Emoji'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(e,0,5); },
    re: new RegExp(`(?<![\\u0980-\\u09FF])(${words})(টা|টি|ের|র|ে|তে|য়|কে|গুলো)?(?![\\u0980-\\u09FF])`,'u') }));
  // layout tag: time or place phrase -> banner under the title
  PROPS.tag = (c, text, age) => {
    const m = (text || '').match(/অনেক বছর পর|কিছুদিন পর|পরদিন|সেদিন রাতে|সকালে|বিকেলে|রাতে|হঠাৎ/); if (!m || age < 0) return;
    const k = Math.min(1, age/.3); c.save(); c.globalAlpha = k; c.font = "700 40px 'Hind Siliguri','Noto Sans Bengali',sans-serif";
    const w = c.measureText(m[0]).width + 60; c.beginPath(); c.roundRect(540-w/2, 270+(1-k)*30, w, 70, 35); c.fillStyle = '#d62f3c'; c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m[0], 540, 307+(1-k)*30); c.restore();
  };
})();
```

## code/planner.js

```js
/* =====================================================================
   PLANNER — Gemini prompts + strict validation of the AI's JSON
   PLN.scriptPrompt({mode,topic,seconds,page})  → prompt text for the voiceover
   PLN.planPrompt({mode,lines,meta})            → prompt text for the scene plan
   PLN.sanitize(plan, lines, mode)              → always-valid plan (unknown values → safe defaults)
   PLN.autoPlan(lines, mode, meta)              → plan without AI (fallback)
   PLN.gemini(key, model, parts, json)          → calls the Gemini REST API
===================================================================== */
const PLN = (() => {
const SCENES=['bedroom','street','office','boss_room','classroom','park','village','home','hospital','mosque','studio','endcard','market','tea_stall','river_ghat','school_yard','paddy_field','night_street','rainy_road','kitchen'];
const LOOKS=['man','woman','woman_bun','hijabi','old_man','boy','girl','doctor','farmer','shopkeeper','teacher','grandma','young_man','father','imam','rickshaw_puller','police','engineer','student_boy','student_girl','mother','nurse','office_woman','businessman'];
const GESTURES=['stand','talk','explain','point','point_up','wave','think','celebrate','thumbs_up','count','shock','namaste','sit','sit_talk','walk_in','walk_out','walk'];
const EXPRS=['neutral','happy','laugh','surprised','sad','angry','thinking','worried','confident'];
const POS=['left','center','right'], CAMS=['wide','medium','close','zoom_in'];
const pick=(v,list,d)=>list.includes(v)?v:d;

function scriptPrompt({mode='story',topic='',seconds=40,page='তফাৎ জোন'}){
  const n=Math.round(seconds/2.6);
  if(mode==='compare') return `You write viral Bangla voiceovers for a comparison Reel page named "${page}".
TOPIC: ${topic||'Choose two things people often confuse (science, health, technology, daily life, nature, money). Avoid politics and religious controversy.'}
LENGTH: about ${seconds} seconds = exactly ${n} short sentences.
STRUCTURE: line 1 hook question; line 2 says we will learn the difference; then one clear, ACCURATE difference per line, alternating sides; last line exactly "এমন আরও তফাৎ জানতে ফলো করুন ${page}।"
RULES: natural spoken Bangla, 5-14 words per sentence, no emojis.
Return JSON only: {"title":"X বনাম Y","left":"X","right":"Y","lines":["..."],"caption":"2-4 line Bangla caption ending with a question","hashtags":["#..."]}`;
  return `You write viral Bangla voiceovers for short animated story Reels (Facebook, TikTok, Instagram).
TOPIC: ${topic||'Choose a fresh emotional or surprising everyday-life story (Bangladesh context).'}
LENGTH: about ${seconds} seconds = exactly ${n} short sentences.
RULES: simple spoken Bangla, 4-12 words per sentence; sentence 1 is a strong hook; problem → choice → twist near the end → last sentence is a one-line moral; max 3 characters, give names; dialogue in quotes; no stage directions, no emojis.
Return JSON only: {"title":"short Bangla title","lines":["..."],"caption":"2-4 line Bangla caption ending with a question","hashtags":["#..."]}`;
}
function planPrompt({mode='story',lines=[],meta={}}){
  const N=lines.length, num=lines.map((l,i)=>`${i}: ${l}`).join('\n');
  if(mode==='compare') return `Design a 2D comparison Reel. Fixed layout: LEFT item card, RIGHT item card, bullet points under each, a presenter in the middle pointing at the side being discussed.
VOICEOVER LINES:
${num}
${meta.left?`Items: LEFT = ${meta.left}, RIGHT = ${meta.right}`:''}
For each line: "side" (intro|left|right|both|none), "left_point"/"right_point" (Bangla bullet, max 6 words, or ""), presenter "gesture" (point|talk|think|shock|wave|stand) and "expr" (${EXPRS.join('|')}). Last line uses scene "endcard", all others "studio".
"lines" MUST have exactly ${N} items. Return JSON only:
{"mode":"compare","title":"X বনাম Y","compare":{"left":{"name":"X","emoji":"🦠","color":"#e63946"},"right":{"name":"Y","emoji":"🧫","color":"#2a9d8f"}},"characters":[{"id":"p","look":"man","shirt":"#e76f51"}],"lines":[{"scene":"studio","side":"intro","left_point":"","right_point":"","actors":[{"id":"p","gesture":"talk","expr":"happy"}]}]}`;
  return `You are the director of a 2D flat-vector animated Reel (9:16). The renderer only understands the values below. Plan every voiceover line.
VOICEOVER LINES:
${num}
ALLOWED: scene ${SCENES.join('|')} ("endcard" only for the final moral line) · look ${LOOKS.join('|')} · gesture ${GESTURES.join('|')} · expr ${EXPRS.join('|')} · pos ${POS.join('|')} · camera ${CAMS.join('|')} · prop "desk" or "".
DIRECTION RULES:
- Max 2 actors per line so faces stay big. Keep each character's look and position consistent; change scene only when the location changes.
- "speaking": true ONLY for the character whose quoted dialogue is in that line.
- camera "close" on emotional or surprising lines, "wide" when a new place starts, "medium" for normal talk, "zoom_in" for build-up.
- "label": optional top-box text (max 5 Bangla words) e.g. time or place; "sign": optional badge like "২০ মিনিট দেরি"; "emoji": one emoji for the key idea or "".
- "turn": -0.5..0.5 so characters face each other (left actor positive, right actor negative).
- Give every character a distinct shirt hex colour.
"lines" MUST have exactly ${N} items, in order. Return JSON only:
{"mode":"story","title":"...","characters":[{"id":"c1","name":"রাফি","look":"man","shirt":"#3d7be0"}],"lines":[{"scene":"street","camera":"wide","focus":"c1","label":"","sign":"","emoji":"","actors":[{"id":"c1","pos":"center","gesture":"walk_in","expr":"worried","speaking":false,"turn":0.2,"prop":""}]}]}`;
}
function sanitize(p,lines,mode){
  p=(p&&typeof p==='object')?p:{}; const N=lines.length;
  let chars=(Array.isArray(p.characters)?p.characters:[]).slice(0,4).map((c,i)=>({id:String(c.id||('c'+(i+1))),name:c.name||'',look:pick(c.look,LOOKS,'man'),shirt:/^#[0-9a-f]{6}$/i.test(c.shirt||'')?c.shirt:null}));
  if(!chars.length) chars=[{id:'c1',name:'',look:'man',shirt:null}];
  const ids=chars.map(c=>c.id), L=Array.isArray(p.lines)?p.lines:[], out=[];
  for(let i=0;i<N;i++){
    const l=L[i]||L[L.length-1]||{};
    const o={scene:pick(l.scene,SCENES,mode==='compare'?'studio':'home'),camera:pick(l.camera,CAMS,'wide'),
      label:typeof l.label==='string'?l.label.slice(0,40):'', sign:typeof l.sign==='string'?l.sign.slice(0,30):'', emoji:typeof l.emoji==='string'?[...l.emoji].slice(0,2).join(''):'',
      side:pick(l.side,['intro','left','right','both','none'],'none'), left_point:String(l.left_point||'').slice(0,40), right_point:String(l.right_point||'').slice(0,40)};
    if(mode==='compare') o.scene = i===N-1?'endcard':'studio';
    o.actors=(Array.isArray(l.actors)?l.actors:[]).filter(a=>a&&ids.includes(String(a.id))).slice(0,2).map(a=>({id:String(a.id),pos:pick(a.pos,POS,'center'),gesture:pick(a.gesture,GESTURES,'stand'),expr:pick(a.expr,EXPRS,'neutral'),speaking:!!a.speaking,turn:Math.max(-0.6,Math.min(0.6,+a.turn||0)),prop:a.prop==='desk'?'desk':''}));
    o.focus=ids.includes(l.focus)?l.focus:(o.actors[0]?.id||ids[0]);
    out.push(o);
  }
  const res={mode,title:p.title||'',characters:chars,lines:out};
  if(mode==='compare'){ const c=p.compare||{}; const sd=(x,d,col,em)=>({name:(x&&x.name)||d,emoji:(x&&x.emoji)||em,color:/^#[0-9a-f]{6}$/i.test((x&&x.color)||'')?x.color:col});
    res.compare={left:sd(c.left,'প্রথমটি','#e63946','🔴'),right:sd(c.right,'দ্বিতীয়টি','#2a9d8f','🔵')}; }
  return res;
}
function autoPlan(lines,mode='story',meta={}){
  const N=lines.length;
  if(mode==='compare') return sanitize({title:meta.title,compare:{left:{name:meta.left},right:{name:meta.right}},characters:[{id:'p',look:'man'}],
    lines:lines.map((t,i)=>{ const side=i<2?'intro':(i===N-1?'none':(i%2?'left':'right')); const pt=t.split(/\s+/).slice(0,5).join(' ');
      return {side,left_point:side==='left'?pt:'',right_point:side==='right'?pt:'',actors:[{id:'p',gesture:side==='intro'?'talk':'point',expr:'happy'}]}; })},lines,'compare');
  return sanitize({characters:[{id:'c1',look:'man'}],lines:lines.map((t,i)=>({scene:i===N-1?'endcard':'home',camera:['wide','medium','close','zoom_in'][i%4],actors:[{id:'c1',pos:'center',gesture:i%2?'talk':'stand',expr:['neutral','thinking','happy','worried'][i%4]}]}))},lines,'story');
}
async function gemini(key,model,parts,json=true){
  const body={contents:[{role:'user',parts}],generationConfig:{temperature:0.8}}; if(json) body.generationConfig.responseMimeType='application/json';
  let last;
  for(let a=0;a<3;a++){
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/${model.startsWith('models/')?model:'models/'+model}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify(body)});
    const d=await r.json().catch(()=>({}));
    if(r.ok){ const txt=(d.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join(''); if(!json) return txt; const t=txt.replace(/```json|```/g,''); return JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1)); }
    last=new Error(d.error?.message||('HTTP '+r.status)); if(r.status===429||r.status>=500){ await new Promise(s=>setTimeout(s,2500*(a+1))); continue; } break;
  }
  throw last;
}
return {scriptPrompt, planPrompt, sanitize, autoPlan, gemini, SCENES, LOOKS, GESTURES, EXPRS};
})();
```

## code/engine.js

```js
/* =====================================================================
   ENGINE — timeline + frame renderer (needs character.js, scenes.js, captions.js, audio_sync.js)
   const T = ENG.build(plan, lines, times)          // times from AS.fitLines or AS.fakeTiming
   ENG.render(ctx, T, t, {analysis, page, captions:true})   // draw one 1080×1920 frame at time t
===================================================================== */
const ENG = (() => {
const W=1080, H=1920, G=1560;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), smooth=x=>{x=clamp(x);return x*x*(3-2*x);}, lerp=(a,b,k)=>a+(b-a)*k;
const POS1={left:300,center:540,right:780};

/* ---------- gestures → pose for CF.drawCharacter ---------- */
function gesture(g,t,off=0){
  const s=Math.sin;
  switch(g){
    case 'talk': { const k=s(t*4+off); return {armR:[0.6+0.25*k,1.0], handR:k>0?'open':'relaxed', armL:[0.2,0.2+0.1*s(t*3+off)]}; }
    case 'explain': { const k=s(t*3+off); return {armL:[0.55+0.15*k,1.1],armR:[0.55-0.15*k,1.1],handL:'open',handR:'open'}; }
    case 'point': return {armR:[1.45,0.05+0.04*s(t*3)], handR:'point'};
    case 'point_up': return {armR:[0.3,2.7], handR:'point', look:[0.4,-0.6]};
    case 'wave': return {armR:[2.6,0.3+0.35*s(t*9)], handR:'wave'};
    case 'think': return {armR:[0.3,2.4], handR:'relaxed', turn:0.45, look:[0.6,-0.8]};
    case 'celebrate': return {armL:[2.6,0.2],armR:[2.6,0.2],handL:'fist',handR:'fist',bob:60*Math.abs(s(t*6))};
    case 'thumbs_up': return {armR:[0.4,2.6], handR:'thumbs_up'};
    case 'count': { const n=1+Math.floor((t*1.2)%5); return {armR:[0.35,2.6], handR:'count'+n}; }
    case 'shock': return {armL:[0.55,0.3],armR:[0.55,0.3],handL:'open',handR:'open',lean:-0.05};
    case 'namaste': return {armL:[0.35,-1.6],armR:[0.35,-1.6],handL:'pray',handR:'pray'};
    case 'sit': return {sit:true, armL:[0.25,0.9], armR:[0.25,0.9], handL:'relaxed', handR:'relaxed'};
    case 'sit_talk': { const k=s(t*4+off); return {sit:true, armL:[0.25,0.9], armR:[0.5+0.2*k,1.2], handR:'open'}; }
    case 'walk': case 'walk_in': case 'walk_out': { const p=s(t*7+off); return {legL:0.3*p,legR:-0.3*p,kneeL:Math.max(0,-p)*0.25,kneeR:Math.max(0,p)*0.25,armL:[0.18-0.3*p,0.25],armR:[0.18+0.3*p,0.25],bob:8*Math.abs(Math.cos(t*7+off))}; }
    default: return {};
  }
}
function idle(t,off){ return {bob:4*Math.sin(t*2+off), tilt:0.03*Math.sin(t*1.3+off)}; }
function lerpPose(a,b,k){ const o=Object.assign({},b); for(const key of Object.keys(b)){ const va=a[key], vb=b[key]; if(Array.isArray(vb)&&Array.isArray(va)) o[key]=vb.map((x,i)=>lerp(va[i]??x,x,k)); else if(typeof vb==='number'&&typeof va==='number') o[key]=lerp(va,vb,k); } return o; }
function lerpExpr(a,b,k){ const o={}; for(const key of new Set([...Object.keys(a),...Object.keys(b)])){ const va=a[key], vb=b[key]; if(typeof va==='number'&&typeof vb==='number') o[key]=lerp(va,vb,k); else o[key]=k<0.5?(va??vb):(vb??va); } return o; }

/* ---------- timeline ---------- */
function build(plan, lines, times){
  const T={plan, lines:[], looks:{}};
  plan.characters.forEach((c,i)=>{ T.looks[c.id]=Object.assign({},CF.LOOKS[c.look]||CF.LOOKS.man, c.shirt?(c.look==='hijabi'?{hijab:c.shirt}:{shirt:c.shirt}):{}, {seed:i*1.37}); });
  const N=lines.length;
  for(let i=0;i<N;i++){ const L=Object.assign({},plan.lines[i],{text:lines[i],start:times[i].s,end:times[i].e,words:CAP.wordsFor(lines[i],times[i].s,times[i].e)}); T.lines.push(L); }
  T.lines.forEach((L,i)=>{ L.a=i===0?0:Math.max(T.lines[i-1].end,L.start-0.15); L.b=i===N-1?L.end+3:Math.max(L.end,T.lines[i+1].start-0.15); });
  // actor states per line
  let present={}, prevScene=null;
  T.lines.forEach((L,i)=>{
    if(L.scene!==prevScene) present={};
    const st={};
    for(const id in present) st[id]=Object.assign({},present[id],{gesture:'stand',speaking:false,x0:present[id].x,mv:0,exit:false});
    for(const a of L.actors||[]) st[a.id]=Object.assign({},a,{x:0,x0:present[a.id]?.x,exit:a.gesture==='walk_out'});
    const vis=Object.values(st), n=vis.length, scale=n>1?1.1:1.3;
    vis.sort((p,q)=>(POS1[p.pos]||540)-(POS1[q.pos]||540));
    vis.forEach((o,k)=>{ o.x = n===1?540:(k===0?300:780); o.scale=scale;
      if(o.gesture==='walk_in'){ o.x0=o.x<540?-250:1330; } else if(o.gesture==='walk_out'){ o.x0=o.x; o.x=o.x<540?-280:1360; }
      if(o.x0===undefined) o.x0=o.x;
      if(typeof o.turn!=='number'||!(L.actors||[]).some(a=>a.id===o.id)) o.turn = n>1?(k===0?0.3:-0.3):0.15; });
    L.st=st;
    const np={}; for(const o of vis){ if(!o.exit) np[o.id]={id:o.id,x:o.x,expr:o.expr,turn:o.turn,pos:o.pos,prop:o.prop}; } present=np; prevScene=L.scene;
  });
  return T;
}
function lineAt(T,t){ for(let i=T.lines.length-1;i>=0;i--) if(t>=T.lines[i].a) return i; return 0; }

/* ---------- actor at time t ---------- */
function actor(T,L,o,t,an){
  const lk=T.looks[o.id], off=lk.seed||0;
  const mvDur=Math.min(1.2,(L.b-L.a)*0.6), k=o.x0!==o.x?smooth((t-L.a)/mvDur):1;
  const x=lerp(o.x0,o.x,k), moving=k<1&&o.x0!==o.x;
  let pose=Object.assign({}, idle(t,off), gesture(moving?'walk':o.gesture,t,off), {turn:moving?(o.x>o.x0?0.5:-0.5):o.turn});
  let ex=Object.assign({},CF.EXPR.neutral,CF.EXPR[o.expr]||{});
  const talk = o.speaking && t>=L.start-0.05 && t<=L.end+0.05 && an ? CF.talkFromLoudness(AS.loudness(an,t)) : (o.speaking&&!an&&t>=L.start&&t<=L.end ? Math.max(0,Math.sin(t*18))*0.6 : 0);
  return {lk,x,pose,ex,talk,scale:o.scale};
}
function camFor(T,L,t){
  const o=L.st[L.focus]||Object.values(L.st)[0]; let fx=540, sc=1.3; if(o){ fx=o.x; sc=o.scale; }
  const headY=G-790*sc, dur=Math.max(0.5,L.b-L.a);
  switch(L.camera){
    case 'medium': return Object.keys(L.st).length>1 ? [540, G-600*sc, 1.22] : [clamp(fx,420,660), G-560*sc, 1.45];
    case 'close':  return [clamp(fx,300,780), headY+40, 2.2];
    case 'zoom_in':{ const k=smooth((t-L.a)/dur); return [lerp(540,clamp(fx,380,700),k), lerp(960,headY+120,k), lerp(1,1.6,k)]; }
    default: return [540,960,1];
  }
}

function chair(ctx,x,sc){ const seatY=G-222*sc; ctx.save(); ctx.lineJoin='round';
  const f=(c)=>{ ctx.fillStyle=c; ctx.fill(); ctx.lineWidth=5; ctx.strokeStyle='#2a1b17'; ctx.stroke(); };
  ctx.beginPath(); ctx.roundRect(x-150*sc,seatY-430*sc,300*sc,440*sc,30*sc); f('#8a5634');
  ctx.beginPath(); ctx.roundRect(x-170*sc,seatY,340*sc,40*sc,12*sc); f('#a0673e');
  for(const dx of [-150,130]){ ctx.beginPath(); ctx.roundRect(x+dx*sc,seatY+40*sc,20*sc,G-seatY-40*sc,6); f('#6e4127'); }
  ctx.restore(); }
/* ---------- story frame ---------- */
function renderStory(ctx,T,i,t,opts){
  const L=T.lines[i], P=T.lines[i-1], same=P&&P.scene===L.scene;
  let c=camFor(T,L,t); if(same){ const k=smooth((t-L.a)/0.5); const pc=camFor(T,P,Math.min(t,P.b)); c=c.map((v,j)=>lerp(pc[j],v,k)); }
  c[2]*=1+0.012*Math.sin(t*0.7);
  ctx.save(); ctx.translate(W/2,H/2); ctx.scale(c[2],c[2]); ctx.translate(-c[0],-c[1]);
  SC.draw(ctx,L.scene,t);
  const items=PROPS.detect(L.text);
  PROPS.placed(ctx,items,t-L.a,G);
  const desks=[];
  for(const o of Object.values(L.st)){
    const r=actor(T,L,o,t,opts.analysis);
    const po=same&&P.st[o.id];
    if(po){ const k=smooth((t-L.a)/0.35); if(k<1){ const rp=actor(T,P,po,t,opts.analysis); r.pose=lerpPose(rp.pose,r.pose,k); r.ex=lerpExpr(rp.ex,r.ex,k); } }
    if(r.pose.sit && o.prop!=='desk') chair(ctx,r.x,r.scale);
    const lk=o.id===L.focus?PROPS.dress(r.lk,items):r.lk;
    CF.drawCharacter(ctx,lk,r.pose,r.x,G,r.scale,t,r.ex,r.talk);
    PROPS.held(ctx,lk);
    if(o.prop==='desk') desks.push(r.x);
  }
  desks.forEach(x=>SC.desk(ctx,x));
  ctx.restore();
  // overlays (screen space)
  PROPS.front(ctx,t);
  PROPS.popups(ctx,items,t-L.a);
  PROPS.tag(ctx,L.text,t-L.a);
  const fo=L.st[L.focus];
  if(L.emoji) CAP.emojiBubble(ctx,L.emoji,fo&&fo.x>540?220:860,560,L.a+0.1,t);
  if(L.sign) CAP.badge(ctx,L.sign,540,400,L.a+0.1,t);
  const title = t<3 ? (T.plan.title||L.label) : L.label;
  if(title) CAP.titleBox(ctx,title,smooth((t-(t<3?0:L.a))/0.3));
}

/* ---------- comparison frame ---------- */
function renderCompare(ctx,T,i,t,opts){
  const L=T.lines[i], cmp=T.plan.compare;
  SC.draw(ctx,'studio',t);
  for(const [x,col] of [[150,cmp.left.color],[930,cmp.right.color]]){ const g=ctx.createRadialGradient(x,800,40,x,800,700); g.addColorStop(0,col+'55'); g.addColorStop(1,col+'00'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
  CAP.titleBox(ctx,`${cmp.left.name} বনাম ${cmp.right.name}`,smooth(t/0.4),[cmp.left.name,cmp.right.name]);
  const side=L.side, act={left:['left','both','intro'].includes(side), right:['right','both','intro'].includes(side)};
  for(const [sd,cx,item] of [['left',220,cmp.left],['right',860,cmp.right]]){
    const ink=smooth((t-(sd==='right'?0.35:0.1))/0.5), on=act[sd], pulse=on&&side!=='intro'?1+0.03*Math.sin(t*6):1;
    ctx.save(); ctx.translate(cx+(sd==='left'?-1:1)*(1-ink)*500,590); ctx.scale(pulse,pulse); ctx.globalAlpha=on||side==='none'?1:0.55;
    ctx.beginPath(); ctx.roundRect(-170,-180,340,360,34); ctx.fillStyle='#fff'; ctx.fill(); ctx.lineWidth=on&&side!=='intro'?10:6; ctx.strokeStyle=on&&side!=='intro'?item.color:'#2a1b17'; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-170,-180,340,64,[34,34,0,0]); ctx.fillStyle=item.color; ctx.fill();
    ctx.font=`150px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(item.emoji,0,20);
    ctx.font=`700 ${item.name.length>9?36:46}px ${CAP.FONT}`; ctx.fillStyle='#1a2233'; ctx.fillText(item.name,0,140); ctx.restore();
  }
  const vk=smooth((t-0.6)/0.3); ctx.save(); ctx.translate(540,590); ctx.scale(0.5+0.5*vk,0.5+0.5*vk); ctx.globalAlpha=vk; ctx.beginPath(); ctx.arc(0,0,66,0,Math.PI*2); ctx.fillStyle='#e63946'; ctx.fill(); ctx.lineWidth=8; ctx.strokeStyle='#fff'; ctx.stroke();
  ctx.font=`800 54px Inter, sans-serif`; ctx.fillStyle='#fff'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('VS',0,4); ctx.restore();
  // bullet chips accumulated up to this line
  for(const [sd,x0,key,col] of [['left',30,'left_point',cmp.left.color],['right',690,'right_point',cmp.right.color]]){
    const chips=T.lines.slice(0,i+1).map((l,k)=>({text:l[key],t:l.start,cur:k===i})).filter(c=>c.text).slice(-4);
    chips.forEach((c,k)=>{ const a=smooth((t-c.t+0.05)/0.3); ctx.save(); ctx.globalAlpha=a; ctx.translate(x0+(sd==='left'?-1:1)*(1-a)*100,820+k*120);
      ctx.beginPath(); ctx.roundRect(0,0,360,100,22); ctx.fillStyle=c.cur?'#fff':'rgba(255,255,255,.85)'; ctx.fill(); ctx.beginPath(); ctx.roundRect(0,0,14,100,7); ctx.fillStyle=col; ctx.fill();
      ctx.font=`700 32px ${CAP.FONT}`; ctx.fillStyle='#1a2233'; ctx.textAlign='left'; ctx.textBaseline='middle';
      const ws=c.text.split(/\s+/); let lines=['']; for(const w of ws){ const tt=(lines[lines.length-1]+' '+w).trim(); if(ctx.measureText(tt).width>310&&lines[lines.length-1]) lines.push(w); else lines[lines.length-1]=tt; }
      lines.slice(0,2).forEach((s,li)=>ctx.fillText(s,30,50+(li-(Math.min(2,lines.length)-1)/2)*38)); ctx.restore(); });
  }
  // presenter (faceless allowed via look.faceless)
  const o=Object.values(L.st)[0]; if(o){ const r=actor(T,L,o,t,opts.analysis); const f=side==='left'?-1:(side==='right'?1:0);
    if(o.gesture==='point'&&f){ r.pose.armR=f>0?[1.45,0.05]:[0.18,0.15]; r.pose.armL=f<0?[1.45,0.05]:[0.18,0.15]; }
    r.pose.turn=f*0.4; CF.drawCharacter(ctx,r.lk,r.pose,540,G,1.0,t,r.ex,r.talk||(opts.analysis?CF.talkFromLoudness(AS.loudness(opts.analysis,t)):0)); }
}

/* ---------- main ---------- */
let BUF=null;
function render(ctx,T,t,opts={}){
  ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1;
  const i=lineAt(T,t), L=T.lines[i], P=T.lines[i-1];
  const draw=(c,k)=>{ const LL=T.lines[k]; if(LL.scene==='endcard') CAP.endcard(c,LL.words,t,{emoji:LL.emoji,page:opts.page,pageAt:LL.start+0.4}); else if(T.plan.mode==='compare') renderCompare(c,T,k,t,opts); else renderStory(c,T,k,t,opts); };
  draw(ctx,i);
  if(P&&P.scene!==L.scene&&t<L.a+0.25){ if(!BUF){ BUF=document.createElement('canvas'); BUF.width=W; BUF.height=H; } const b=BUF.getContext('2d'); b.setTransform(1,0,0,1,0,0); b.clearRect(0,0,W,H); draw(b,i-1); ctx.save(); ctx.globalAlpha=1-(t-L.a)/0.25; ctx.drawImage(BUF,0,0); ctx.restore(); }
  if(opts.captions!==false && L.scene!=='endcard'){ let ci=-1; T.lines.forEach((l,k)=>{ const nx=T.lines[k+1]?T.lines[k+1].start:1e9; if(t>=l.start-0.12&&t<nx-0.1) ci=k; }); if(ci>=0&&T.lines[ci].scene!=='endcard') CAP.caption(ctx,T.lines[ci].words,t); }
}
function duration(T){ return T.lines[T.lines.length-1].end+2.5; }
return {build, render, duration, gesture};
})();
```

## code/export.js

```js
/* =====================================================================
   EXPORT — record the canvas + voiceover into a downloadable video
   EXP.record({canvas, audioBuffer, duration, renderAt(t), onProgress(p)}) → {blob, ext, mime}
   Records in real time (a 40 s video takes ~40 s). Keep the tab visible while recording.
===================================================================== */
const EXP = (() => {
const MIMES=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
function pickMime(){ return MIMES.find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))||''; }
async function record({canvas,audioBuffer,duration,renderAt,onProgress}){
  const mime=pickMime(); if(!mime) throw new Error('This browser cannot record video. Use Chrome or Edge.');
  const ac=new (window.AudioContext||window.webkitAudioContext)(); await ac.resume();
  const dest=ac.createMediaStreamDestination(); let src=null;
  if(audioBuffer){ src=ac.createBufferSource(); src.buffer=audioBuffer; src.connect(dest); src.connect(ac.destination); }
  const stream=new MediaStream([...canvas.captureStream(30).getVideoTracks(),...dest.stream.getAudioTracks()]);
  const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:12_000_000,audioBitsPerSecond:192_000});
  const chunks=[]; rec.ondataavailable=e=>{ if(e.data.size) chunks.push(e.data); }; const done=new Promise(r=>rec.onstop=r);
  renderAt(0); rec.start(500); const t0=ac.currentTime+0.25; if(src) src.start(t0);
  await new Promise(res=>{ const loop=()=>{ const t=ac.currentTime-t0; renderAt(Math.max(0,t)); onProgress&&onProgress(Math.min(1,Math.max(0,t/duration))); if(t>=duration+0.2) return res(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
  rec.stop(); await done; ac.close();
  return {blob:new Blob(chunks,{type:mime.split(';')[0]}), ext:mime.startsWith('video/mp4')?'mp4':'webm', mime, h264:/avc1/.test(mime)};
}
function download(blob,name){ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),20000); }
return {record, download, pickMime};
})();
```

## code/demo.html

```html
<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Clear-Face Reels — Reference Demo</title>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Hind Siliguri',system-ui,sans-serif;background:#0d1117;color:#e8edf3}
main{display:grid;grid-template-columns:minmax(340px,480px) 1fr;gap:20px;padding:20px;max-width:1400px;margin:auto}@media(max-width:900px){main{grid-template-columns:1fr}}
.card{background:#151b24;border:1px solid #2a3442;border-radius:14px;padding:16px;margin-bottom:14px}h2{font-size:16px;margin-bottom:10px}
label{display:block;font-size:13px;color:#8b98a9;margin:8px 0 4px}input,select,textarea{width:100%;background:#1c2430;border:1px solid #2a3442;color:#e8edf3;border-radius:9px;padding:9px;font-family:inherit;font-size:14px}
textarea{min-height:140px;line-height:1.7}.row{display:flex;gap:8px;margin-top:10px}.row>*{flex:1}
button{background:#1c2430;color:#e8edf3;border:1px solid #2a3442;border-radius:9px;padding:9px 12px;font-family:inherit;font-weight:600;cursor:pointer}button.p{background:#ffd54a;color:#111;border-color:#ffd54a}
#stage{width:min(380px,calc((100vh - 200px)*.5625));aspect-ratio:9/16;border-radius:18px;background:#000;display:block;margin:auto}
.log{font-size:13px;color:#8b98a9;margin-top:8px;white-space:pre-wrap}
</style>
</head>
<body>
<main>
<section>
  <div class="card"><h2>1 · Gemini API</h2>
    <div class="row"><input id="key" type="password" placeholder="AIza..."><button id="connect" style="flex:none">Connect</button></div>
    <select id="model" style="margin-top:8px"><option value="">Connect first</option></select></div>
  <div class="card"><h2>2 · Script</h2>
    <div class="row"><select id="mode"><option value="story">গল্প (Story)</option><option value="compare">তফাৎ (Comparison)</option></select><input id="page" value="তফাৎ জোন"></div>
    <label>Topic (empty = AI chooses)</label><input id="topic">
    <div class="row"><button id="genScript">Write voiceover</button><button id="sampleStory">Sample story</button><button id="sampleCmp">Sample তফাৎ</button></div>
    <label>Script (one sentence per line)</label><textarea id="script"></textarea></div>
  <div class="card"><h2>3 · Voiceover audio</h2><input type="file" id="audio" accept="audio/*"><div class="log" id="ainfo"></div></div>
  <div class="card"><h2>4 · Make video</h2>
    <label><input type="checkbox" id="faceless" style="width:auto"> Faceless presenter (no eyes/mouth)</label>
    <div class="row"><button class="p" id="make">Generate video</button></div><div class="log" id="log"></div></div>
</section>
<section>
  <canvas id="stage" width="1080" height="1920"></canvas>
  <div class="row" style="max-width:420px;margin:12px auto"><button id="play">▶ Play</button><button id="export" class="p">⬇ Export</button></div>
  <div class="log" id="xinfo" style="text-align:center"></div>
</section>
</main>
<script src="character.js"></script>
<script src="scenes.js"></script>
<script src="captions.js"></script>
<script src="audio_sync.js"></script>
<script src="props.js"></script>
<script src="extra.js"></script>
<script src="planner.js"></script>
<script src="engine.js"></script>
<script src="export.js"></script>
<script>
const $=id=>document.getElementById(id), cv=$('stage'), ctx=cv.getContext('2d');
const S={key:'',model:'',buf:null,an:null,T:null,plan:null,meta:{},playing:false,ac:null,src:null,t0:0,off:0};
const log=m=>{$('log').textContent+=m+'\n';};
const SAMPLE_STORY={lines:["সকাল আটটা। আজ রাফির চাকরির ইন্টারভিউ।","রাস্তায় হঠাৎ দেখলো, একজন বৃদ্ধ লোক পড়ে গেছেন।","রাফি থামলো, তাকে তুলে পানি খাওয়ালো।","অফিসে পৌঁছাতে বিশ মিনিট দেরি।","দরজা খুলতেই রাফি থমকে গেল।","\"আমার ঠিক এমন একজন মানুষই দরকার ছিল।\"","ভালো কাজের জন্য একটু দেরি হলেও, সেটাই সবচেয়ে বড় জয়।"],
 plan:{mode:'story',title:'দেরি',characters:[{id:'r',name:'রাফি',look:'man',shirt:'#3d7be0'},{id:'o',look:'old_man'}],lines:[
  {scene:'bedroom',camera:'wide',label:'সকাল ৮টা',emoji:'⏰',actors:[{id:'r',pos:'center',gesture:'talk',expr:'happy'}]},
  {scene:'street',camera:'wide',actors:[{id:'r',pos:'left',gesture:'walk_in',expr:'surprised',turn:0.3},{id:'o',pos:'right',gesture:'shock',expr:'worried',turn:-0.3}]},
  {scene:'street',camera:'medium',focus:'r',emoji:'💧',actors:[{id:'r',pos:'left',gesture:'talk',expr:'confident',turn:0.3},{id:'o',pos:'right',gesture:'namaste',expr:'happy',turn:-0.3}]},
  {scene:'office',camera:'wide',sign:'২০ মিনিট দেরি',actors:[{id:'r',pos:'center',gesture:'shock',expr:'worried'}]},
  {scene:'boss_room',camera:'close',focus:'r',actors:[{id:'r',pos:'center',gesture:'shock',expr:'surprised'}]},
  {scene:'boss_room',camera:'medium',focus:'o',actors:[{id:'r',pos:'left',gesture:'stand',expr:'happy',turn:0.3},{id:'o',pos:'right',gesture:'point',expr:'happy',speaking:true,turn:-0.3,prop:'desk'}]},
  {scene:'endcard',emoji:'🏆',actors:[]}]}};
const SAMPLE_CMP={meta:{title:'ভাইরাস বনাম ব্যাকটেরিয়া',left:'ভাইরাস',right:'ব্যাকটেরিয়া'},lines:["জ্বর হলেই কি অ্যান্টিবায়োটিক খাওয়া ঠিক?","আগে জানুন ভাইরাস আর ব্যাকটেরিয়ার তফাৎ।","ব্যাকটেরিয়া এককোষী জীব, নিজেই বংশবৃদ্ধি করে।","ভাইরাস একা বাঁচতে পারে না, কোষে ঢুকতে হয়।","অ্যান্টিবায়োটিক কাজ করে শুধু ব্যাকটেরিয়ার বিরুদ্ধে।","এমন আরও তফাৎ জানতে ফলো করুন তফাৎ জোন।"],
 plan:{mode:'compare',title:'ভাইরাস বনাম ব্যাকটেরিয়া',compare:{left:{name:'ভাইরাস',emoji:'🦠',color:'#e63946'},right:{name:'ব্যাকটেরিয়া',emoji:'🧫',color:'#2a9d8f'}},characters:[{id:'p',look:'man',shirt:'#e76f51'}],lines:[
  {side:'intro',actors:[{id:'p',gesture:'think',expr:'thinking'}]},{side:'intro',actors:[{id:'p',gesture:'talk',expr:'happy'}]},
  {side:'right',right_point:'এককোষী জীব',actors:[{id:'p',gesture:'point',expr:'confident'}]},{side:'left',left_point:'কোষ ছাড়া বাঁচে না',actors:[{id:'p',gesture:'point',expr:'confident'}]},
  {side:'right',right_point:'অ্যান্টিবায়োটিকে মরে',left_point:'অ্যান্টিবায়োটিক কাজ করে না',actors:[{id:'p',gesture:'talk',expr:'worried'}]},{side:'none',actors:[{id:'p',gesture:'wave',expr:'happy'}]}]}};
function getLines(){ return $('script').value.split('\n').map(s=>s.trim()).filter(Boolean); }
function build(plan){
  const lines=getLines(); const mode=$('mode').value; S.plan=PLN.sanitize(plan,lines,mode);
  if($('faceless').checked) S.plan.characters.forEach(c=>c.faceless=true);
  const times=S.an?AS.fitLines(lines,S.an):AS.fakeTiming(lines);
  S.T=ENG.build(S.plan,lines,times); if($('faceless').checked) Object.values(S.T.looks).forEach(l=>l.faceless=true);
  S.dur=S.buf?S.buf.duration:ENG.duration(S.T); S.off=0; draw(0);
}
function draw(t){ if(S.T) ENG.render(ctx,S.T,t,{analysis:S.an,page:$('mode').value==='compare'?$('page').value:''}); }
$('connect').onclick=async()=>{ S.key=$('key').value.trim(); const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000',{headers:{'x-goog-api-key':S.key}}); const d=await r.json();
  if(!r.ok) return alert(d.error?.message||'Failed'); const ms=(d.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')&&/gemini/.test(m.name)&&!/(tts|image|embedding|live)/.test(m.name));
  $('model').innerHTML=ms.map(m=>`<option value="${m.name}">${m.name.replace('models/','')}</option>`).join(''); const f=ms.find(m=>/flash/.test(m.name)&&!/lite/.test(m.name)); if(f) $('model').value=f.name; };
$('genScript').onclick=async()=>{ try{ const r=await PLN.gemini(S.key,$('model').value,[{text:PLN.scriptPrompt({mode:$('mode').value,topic:$('topic').value,seconds:40,page:$('page').value})}]); S.meta=r; $('script').value=r.lines.join('\n'); }catch(e){ alert(e.message); } };
$('sampleStory').onclick=()=>{ $('mode').value='story'; $('script').value=SAMPLE_STORY.lines.join('\n'); build(SAMPLE_STORY.plan); };
$('sampleCmp').onclick=()=>{ $('mode').value='compare'; S.meta=SAMPLE_CMP.meta; $('script').value=SAMPLE_CMP.lines.join('\n'); build(SAMPLE_CMP.plan); };
$('audio').onchange=async e=>{ const f=e.target.files[0]; if(!f) return; const ac=new AudioContext(); S.buf=await ac.decodeAudioData(await f.arrayBuffer()); ac.close(); S.an=AS.analyze(S.buf); $('ainfo').textContent=`${S.buf.duration.toFixed(1)} s · ${S.an.pauses.length} pauses`; };
$('make').onclick=async()=>{ $('log').textContent=''; const lines=getLines(); if(!lines.length) return alert('Script is empty');
  let plan=null; if(S.key&&$('model').value){ try{ log('Planning scenes with Gemini...'); plan=await PLN.gemini(S.key,$('model').value,[{text:PLN.planPrompt({mode:$('mode').value,lines,meta:S.meta})}]); log('✓ plan ready'); }catch(e){ log('AI plan failed: '+e.message); } }
  build(plan||PLN.autoPlan(lines,$('mode').value,S.meta)); log('✓ video ready — press Play'); };
$('play').onclick=()=>{ if(!S.T) return; if(S.playing){ S.playing=false; S.off=S.ac.currentTime-S.t0; if(S.src) S.src.stop(); $('play').textContent='▶ Play'; return; }
  S.ac=S.ac||new AudioContext(); S.ac.resume(); if(S.off>=S.dur) S.off=0; if(S.buf){ S.src=S.ac.createBufferSource(); S.src.buffer=S.buf; S.src.connect(S.ac.destination); S.src.start(0,S.off); }
  S.t0=S.ac.currentTime-S.off; S.playing=true; $('play').textContent='❚❚ Pause';
  const loop=()=>{ if(!S.playing) return; const t=S.ac.currentTime-S.t0; draw(t); if(t>=S.dur){ S.playing=false; S.off=0; $('play').textContent='▶ Play'; return; } requestAnimationFrame(loop); }; loop(); };
$('export').onclick=async()=>{ if(!S.T) return; $('xinfo').textContent='Recording... keep this tab open';
  try{ const r=await EXP.record({canvas:cv,audioBuffer:S.buf,duration:S.dur,renderAt:draw,onProgress:p=>$('xinfo').textContent=`Recording ${Math.round(p*100)}%`}); EXP.download(r.blob,'reel.'+r.ext); $('xinfo').textContent=`✓ Saved ${r.ext.toUpperCase()}${r.h264?' (H.264)':''}`; }catch(e){ $('xinfo').textContent=e.message; } };
document.fonts.load("700 64px 'Hind Siliguri'").finally(()=>{ $('sampleStory').click(); });
</script>
</body>
</html>
```
