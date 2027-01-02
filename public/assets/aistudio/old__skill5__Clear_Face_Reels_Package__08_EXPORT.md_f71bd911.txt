# 08 · Preview & Export
Code: `code/export.js` → global `EXP`.

## Preview
Use `AudioContext` + `AudioBufferSourceNode`. Time = `ac.currentTime − startTime`. Render with `requestAnimationFrame`. Seeking stops the source and restarts it at an offset.

## Export
```js
const r = await EXP.record({canvas, audioBuffer, duration, renderAt:t=>ENG.render(ctx,T,t,opts), onProgress:p=>…});
EXP.download(r.blob, 'reel.'+r.ext);   // r.h264 true when it recorded MP4/H.264
```
- It prefers `video/mp4;codecs=avc1…` (current Chrome and Edge), and otherwise falls back to WebM.
- Recording runs in real time. Tell the user to keep the tab visible, because background tabs throttle `requestAnimationFrame`.
- If the result is WebM, show: "Facebook accepts this file; for Instagram/TikTok update Chrome or convert to MP4."
- Output: 1080×1920, 30 fps, about 12 Mbps video, 192 kbps audio.
