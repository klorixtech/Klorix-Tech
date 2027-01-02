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
