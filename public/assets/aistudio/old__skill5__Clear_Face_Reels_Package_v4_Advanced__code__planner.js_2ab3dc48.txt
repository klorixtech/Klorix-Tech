/* =====================================================================
   PLANNER — Gemini prompts + strict validation of the AI's JSON
   PLN.scriptPrompt({mode,topic,seconds,page})  → prompt text for the voiceover
   PLN.planPrompt({mode,lines,meta})            → prompt text for the scene plan
   PLN.sanitize(plan, lines, mode)              → always-valid plan (unknown values → safe defaults)
   PLN.autoPlan(lines, mode, meta)              → plan without AI (fallback)
   PLN.gemini(key, model, parts, json)          → calls the Gemini REST API
===================================================================== */
const PLN = (() => {
const SCENES=['bedroom','street','office','boss_room','classroom','park','village','home','hospital','mosque','studio','endcard'];
const LOOKS=['man','woman','woman_bun','hijabi','old_man','boy','girl','doctor'];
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
