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
  const desks=[];
  for(const o of Object.values(L.st)){
    const r=actor(T,L,o,t,opts.analysis);
    const po=same&&P.st[o.id];
    if(po){ const k=smooth((t-L.a)/0.35); if(k<1){ const rp=actor(T,P,po,t,opts.analysis); r.pose=lerpPose(rp.pose,r.pose,k); r.ex=lerpExpr(rp.ex,r.ex,k); } }
    if(r.pose.sit && o.prop!=='desk') chair(ctx,r.x,r.scale);
    CF.drawCharacter(ctx,r.lk,r.pose,r.x,G,r.scale,t,r.ex,r.talk);
    if(o.prop==='desk') desks.push(r.x);
  }
  desks.forEach(x=>SC.desk(ctx,x));
  ctx.restore();
  // overlays (screen space)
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
