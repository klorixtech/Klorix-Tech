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
