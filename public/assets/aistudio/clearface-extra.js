// clearface-extra.js: add-on for the Clear Face engine (global CF). Load after character.js. Ground y = 1560.
const CFX = (() => {
  const O='#2a1b17', G=1560;
  const ink=(c,f,w=4)=>{ if(f){c.fillStyle=f;c.fill();} c.lineWidth=w;c.strokeStyle=O;c.stroke(); };
  const R=(c,x,y,w,h,f,r=8)=>{c.beginPath();c.roundRect(x,y,w,h,r);ink(c,f);};
  const E=(c,x,y,rx,ry,f)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);ink(c,f);};
  const P=(c,p,f,w)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));if(f){c.closePath();}ink(c,f,w);};
  const T=(c,s,x,y,z,col=O)=>{c.fillStyle=col;c.font=`700 ${z}px "Hind Siliguri",sans-serif`;c.textAlign='center';c.fillText(s,x,y);};
  const bg=(c,top,low,floor)=>{const g=c.createLinearGradient(0,0,0,G);g.addColorStop(0,top);g.addColorStop(1,low);c.fillStyle=g;c.fillRect(-600,-700,2280,G+700);c.fillStyle=floor;c.fillRect(-600,G-120,2280,1200);};

  // ---------- characters: CF.LOOKS base + colour overrides + accessory ----------
  const LOOKS={
    beggar:{base:'old_man',shirt:'#8d7b68',pants:'#6f6256',glasses:false,acc:'stick',seed:2},
    judge:{base:'man',shirt:'#23232b',pants:'#1c1c22',hair:'#b9b6b0',glasses:true,acc:'bands',seed:3},
    thief:{base:'man',top:'tshirt',shirt:'#3b3b46',pants:'#222831',acc:'mask',seed:4},
    rider:{base:'man',top:'tshirt',shirt:'#e63946',pants:'#2d3d5c',acc:'helmet',seed:5},
    mechanic:{base:'man',shirt:'#3a6ea5',pants:'#3a6ea5',acc:'cap',seed:6},
    child:{base:'boy',shirt:'#48b89f',seed:7},
    reporter:{base:'woman',top:'shirt',shirt:'#6a4c93',pants:'#2e3a4f',dupatta:null,acc:'mic',seed:8},
    village_elder:{base:'old_man',shirt:'#dfe7d8',acc:'turban',seed:9},
  };
  const look=name=>{const {base,...o}=LOOKS[name]||{base:name};return Object.assign({},CF.LOOKS[base],o);};
  function accessory(c,a,sy){ // local space of the character; head centre = (0, sy)
    if(a==='cap'){c.beginPath();c.ellipse(0,sy-82,112,66,0,Math.PI,0);c.closePath();ink(c,'#f2a541');R(c,-30,sy-92,150,20,'#d98b25');}
    if(a==='helmet'){c.beginPath();c.ellipse(0,sy-52,145,122,0,Math.PI,0);c.closePath();ink(c,'#e63946',5);R(c,-148,sy-62,296,22,'#222831');}
    if(a==='turban'){E(c,0,sy-108,128,56,'#fffaf0');P(c,[[-105,sy-118],[60,sy-145]]);P(c,[[-90,sy-85],[112,sy-118]]);}
    if(a==='mask'){R(c,-92,sy+28,184,82,'#1f2430',36);P(c,[[-92,sy+50],[-120,sy+20]]);P(c,[[92,sy+50],[120,sy+20]]);}
    if(a==='bands'){R(c,-30,sy+152,22,90,'#fff',3);R(c,8,sy+152,22,90,'#fff',3);}
  }
  function draw(ctx,name,pose,x,ground,scale,t,expr,talk){
    const lk=look(name);
    CF.drawCharacter(ctx,lk,pose,x,ground,scale,t,expr,talk);
    if(!lk.acc) return;
    const k=scale*(lk.kid?0.78:1), p=pose||{};
    ctx.save();ctx.translate(x,ground);ctx.scale(k,k);ctx.translate(0,-(p.bob||0));ctx.rotate(p.lean||0);
    const sy=(p.sit?-222:-330)-460;
    if(lk.acc==='stick'){P(ctx,[[190,-330],[215,0]],null,16);}
    else if(lk.acc==='mic'){R(ctx,-16,sy+245,32,100,'#444');E(ctx,0,sy+230,34,34,'#c9d1d9');}
    else { ctx.translate(0,sy);ctx.rotate(p.tilt||0);ctx.translate(0,-sy);accessory(ctx,lk.acc,sy); }
    ctx.restore();
  }

  // ---------- actions: return a pose; t in seconds ----------
  const ACTIONS={
    run:t=>{const s=Math.sin(t*10);return {legL:Math.max(0,s)*0.5,legR:Math.max(0,-s)*0.5,kneeL:-Math.max(0,s)*0.9,kneeR:-Math.max(0,-s)*0.9,armL:[0.5-s*0.6,1.5],armR:[0.5+s*0.6,1.5],bob:Math.abs(s)*22,lean:0.09,handL:'fist',handR:'fist'};},
    dua:()=>({armL:[0.4,-2.1],armR:[0.4,-2.1],handL:'open',handR:'open',tilt:0.06}),
    give:()=>({armR:[1.1,0.4],armL:[0.15,0.1],handR:'hold',lean:0.04}),
    hug:()=>({armL:[1.35,-0.5],armR:[1.35,-0.5],handL:'open',handR:'open'}),
    phone_call:()=>({armR:[1.5,2.4],handR:'hold',armL:[0.15,0.1],tilt:0.08}),
    eat:t=>({armR:[0.5,-2.9+Math.sin(t*5)*0.12],handR:'hold',armL:[0.3,-1.2]}),
    sorry:()=>({tilt:0.24,lean:0.05,armL:[0.1,-0.5],armR:[0.1,-0.5]}),
  };

  // ---------- scenes (face zone kept calm) ----------
  const win=(c,x,y,w,h,f='#bfe6ff')=>{R(c,x,y,w,h,f,w/2);P(c,[[x+w/2,y],[x+w/2,y+h]]);};
  const SCENES={
    madrasa(c){bg(c,'#eaf4e4','#d5e8cf','#a8744f');for(const x of [60,430,800])win(c,x,260,220,380);for(const x of [90,800]){P(c,[[x,1330],[x+190,1420]],null,12);P(c,[[x+190,1330],[x,1420]],null,12);R(c,x+10,1280,170,55,'#2a8c82');}},
    graveyard(c){bg(c,'#3d4470','#9a93b8','#55704f');E(c,860,300,90,90,'#fff3c4');for(const x of [40,200,850,1000]){R(c,x-55,1250,110,200,'#c9ccd6',50);}R(c,-40,1080,26,380,'#5a4030');E(c,-20,1030,170,130,'#3f6b4a');},
    bank(c){bg(c,'#f3f6fa','#dbe4ee','#8d99ae');R(c,290,190,500,110,'#1d3557');T(c,'ব্যাংক',540,268,64,'#fff');R(c,-40,1190,1160,300,'#457b9d');for(const x of [90,780]){R(c,x,700,210,430,'rgba(190,225,255,.55)');R(c,x+55,1060,100,45,'#222831');}},
    atm_booth(c){bg(c,'#dff3ef','#c3e3dc','#6c757d');R(c,700,640,340,800,'#2a9d8f');R(c,745,720,250,190,'#8fd3ff');R(c,780,960,180,130,'#e9ecef');T(c,'ATM',870,700,60,'#fff');R(c,60,320,260,380,'#fff');},
    pharmacy(c){bg(c,'#f4fbf6','#ddf0e4','#9db5a8');R(c,390,170,300,120,'#2a9d55');T(c,'ফার্মেসি',540,252,60,'#fff');for(const y of [520,760,1000])for(const x0 of [-20,800]){R(c,x0,y,300,22,'#8a5634');for(let i=0;i<5;i++)R(c,x0+14+i*56,y-90,42,90,['#e63946','#f4c14e','#457b9d','#fff','#9b5de5'][i]);}},
    garage(c){bg(c,'#c9c4bc','#a9a39a','#5c5751');R(c,180,300,720,900,'#8d99ae');for(let y=370;y<1200;y+=75)P(c,[[180,y],[900,y]]);for(const x of [60,1010]){E(c,x,1360,100,100,'#222831');E(c,x,1360,42,42,'#c9d1d9');}},
    wedding(c,t=0){bg(c,'#7b1e3a','#c0353a','#8a5634');for(let i=0;i<22;i++){const x=i*52;for(let j=0;j<4+(i%3)*2;j++)E(c,x,90+j*48+Math.sin(t*2+i)*4,18,18,j%2?'#ffb703':'#fb8500');}R(c,140,1180,800,250,'#d4a017',60);},
    conference(c){bg(c,'#14213d','#2b3f6b','#3a2a20');R(c,130,230,820,480,'#e9f1ff');T(c,'সম্মেলন',540,500,90,'#1d3557');for(const x of [90,990]){c.save();c.globalAlpha=.16;c.fillStyle='#fff';c.beginPath();c.moveTo(x,0);c.lineTo(x-170,1440);c.lineTo(x+170,1440);c.fill();c.restore();}},
  };

  // ---------- props: 100x100 box, bottom centre (0,0) ----------
  const wheel=(c,x,r=14)=>{E(c,x,-r,r,r,'#222831');E(c,x,-r,r/3,r/3,'#c9d1d9');};
  const PROPS={
    cng(c){P(c,[[-42,-18],[-42,-62],[-24,-80],[22,-80],[44,-46],[44,-18]],'#2a9d55',2);R(c,-26,-70,42,28,'#bfe6ff',4);wheel(c,-26);wheel(c,28);},
    bus(c){R(c,-50,-68,100,54,'#e63946',10);for(let i=0;i<4;i++)R(c,-43+i*23,-60,18,20,'#bfe6ff',3);wheel(c,-28);wheel(c,28);},
    ambulance(c){R(c,-48,-66,66,52,'#fff',6);P(c,[[18,-54],[34,-54],[48,-34],[48,-14],[18,-14]],'#fff',2);R(c,-22,-56,10,32,'#e63946',1);R(c,-33,-45,32,10,'#e63946',1);R(c,-20,-76,16,10,'#457b9d',3);wheel(c,-26);wheel(c,28);},
    bicycle(c){for(const x of [-28,28])E(c,x,-22,20,20);P(c,[[-28,-22],[-8,-52],[20,-52],[2,-22],[-28,-22]],null,3);P(c,[[28,-22],[16,-64],[28,-66]],null,3);P(c,[[-16,-56],[0,-56]],null,4);},
    motorbike(c){wheel(c,-30,18);wheel(c,30,18);P(c,[[-34,-36],[-10,-52],[20,-46],[30,-18],[-30,-18]],'#e63946',2);P(c,[[30,-18],[18,-66],[32,-68]],null,3);},
    boat(c){P(c,[[-50,-30],[50,-30],[30,-4],[-30,-4]],'#8a5634',2);c.beginPath();c.ellipse(0,-30,26,26,0,Math.PI,0);ink(c,'#d9a86c',2);},
    rice_plate(c){E(c,0,-14,46,14,'#e9ecef');c.beginPath();c.ellipse(-6,-18,26,24,0,Math.PI,0);ink(c,'#fff',2);E(c,24,-20,12,8,'#f4a261');},
    clay_pot(c){E(c,0,-34,34,32,'#b5653f');R(c,-14,-80,28,18,'#b5653f',3);E(c,0,-80,20,6,'#8f4a2c');},
    hurricane(c){R(c,-22,-16,44,16,'#c0353a',4);E(c,0,-42,20,28,'rgba(255,235,150,.7)');E(c,0,-40,6,12,'#ff9f1c');R(c,-16,-80,32,12,'#c0353a',3);c.beginPath();c.arc(0,-78,26,Math.PI,0);ink(c,null,3);},
    tasbih(c){for(let i=0;i<20;i++){const a=i/20*6.283;E(c,Math.cos(a)*28,-56+Math.sin(a)*30,5,5,'#2a8c82');}P(c,[[0,-26],[0,-2]],null,3);},
    handcuffs(c){E(c,-24,-40,20,20);E(c,24,-40,20,20);P(c,[[-6,-40],[6,-40]],null,6);},
    mic(c){P(c,[[0,0],[0,-60]],null,5);R(c,-22,-5,44,6,'#444',2);E(c,0,-74,15,18,'#c9d1d9');},
    deed(c){R(c,-34,-88,68,88,'#fff6d8',3);for(let y=-72;y<-30;y+=12)P(c,[[-24,y],[24,y]],null,2);E(c,16,-18,10,10,'#c0353a');},
    trophy(c){P(c,[[-28,-88],[28,-88],[16,-48],[-16,-48]],'#ffc93c',2);R(c,-5,-48,10,28,'#ffc93c',1);R(c,-24,-20,48,20,'#8a5634',3);},
    stethoscope(c){P(c,[[-24,-90],[-20,-52],[0,-36],[20,-52],[24,-90]],null,5);P(c,[[0,-36],[4,-14],[24,-12]],null,5);E(c,32,-14,11,11,'#c9d1d9');},
  };
  const prop=(c,n,x,y=G,size=260)=>{if(!PROPS[n])return;c.save();c.translate(x,y);c.scale(size/100,size/100);c.lineJoin=c.lineCap='round';PROPS[n](c);c.restore();};
  return {LOOKS,ACTIONS,SCENES,PROPS,draw,prop,scene:(c,n,t)=>SCENES[n]?(SCENES[n](c,t),true):false};
})();
