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
