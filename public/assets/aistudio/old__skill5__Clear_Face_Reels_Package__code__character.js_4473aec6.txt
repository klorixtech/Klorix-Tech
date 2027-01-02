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
return {LOOKS, EXPR, POSE_DEFAULT:POSE_DEFAULT_, drawCharacter, drawHead, talkFromLoudness};
})();
