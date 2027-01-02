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
