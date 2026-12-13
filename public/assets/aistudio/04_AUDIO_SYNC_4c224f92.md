# 04 · Audio Sync & Lip Sync
Code: `code/audio_sync.js` → global `AS`. Tested: 16 of 16 lines matched ffmpeg silence detection within ±0.02 s.

```js
const buf = await new AudioContext().decodeAudioData(await file.arrayBuffer());
const an  = AS.analyze(buf);          // {dur, pauses, speechStart, speechEnd, env}
const times = AS.fitLines(lines, an); // [{s,e}] per script line
const mouth = CF.talkFromLoudness(AS.loudness(an, t));   // per frame, speaking character only
```
## How it works (keep this algorithm)
1. Mix to mono and compute RMS over 20 ms windows every 10 ms. Threshold = max(0.006, p95 × 0.07). A pause = silence ≥ 80 ms.
2. **Dynamic programming** picks N−1 pauses as line boundaries. Each line's expected length = speech span × its character share.
   - Cost per line = ((actual − expected)/expected)².
   - Bonus per boundary = 2.2 × min(pause, 0.6 s).
   - This survives extra pauses (commas) and missing pauses.
3. The mouth envelope is sampled at 30 fps, normalised to the 95th percentile and smoothed over 3 frames.

## Voiceover tips to show the user
Leave about 0.5 s of pause between lines. Keep the text exactly as the script. Export as WAV or MP3.

## Manual fix
Show a table of each line with its start and end time (editable). On change, rebuild the timeline with `ENG.build`.

## No script?
Send the audio to Gemini as `inline_data` with the prompt: *"Transcribe this Bangla voiceover exactly. Split it into sentences at natural pauses. JSON: {"lines":[...]}"*.
