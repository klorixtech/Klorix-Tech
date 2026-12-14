# CLEAR-FACE REELS — Spec Package v4 (advanced hands & body)
Everything an AI coder (Google AI Studio **Build**, Claude, ChatGPT, Cursor…) needs to build a Bangla animated Reels maker whose videos look professional: **clear faces, readable captions, smooth motion, audio-synced**.

## What is new in v4
- Five-finger hands with 15 hand poses: point, thumbs-up, counting 1–5, OK, pray, fist, wave and more.
- Knees, sitting on a chair or at a desk, and walking with knee bends.
- Clothing details: pocket, buttons, folds, cuffs, elbow creases, shoe soles and laces.
- New gestures: explain, point_up, thumbs_up, count, sit, sit_talk.
- See `previews/v3_vs_v4.png`, `previews/hand_poses.png` and `previews/gestures_v4.png`.

## How to use (AI Studio Build)
1. Upload the whole folder (or the ZIP). If only single files can be uploaded, upload `00_START_HERE.md` first, then the rest.
2. Paste this prompt:

```
Read every file in this package, starting with 00_START_HERE.md.
Build the Reels Maker app exactly as specified.
The JavaScript files in /code are TESTED reference modules: include them unchanged
(character.js, scenes.js, captions.js, audio_sync.js, planner.js, engine.js, export.js)
and build the UI around them like /code/demo.html does.
Do not redraw characters, faces or scenes from scratch. Do not simplify any module.
When you finish, go through 09_QUALITY_CHECKLIST.md and fix anything that fails.
```

3. To add a feature later, say which file it belongs to, e.g. "Add a new scene 'market' following 02_SCENES.md rules".

## Package map
| File | What it controls |
|---|---|
| 01_CHARACTERS.md | Face and body style, proportions, expressions, lip sync. Code: `code/character.js` |
| 02_SCENES.md | Backgrounds, layout safe zones, adding new scenes. Code: `code/scenes.js` |
| 03_CAPTIONS_TEXT.md | Title box, karaoke captions, badges, emoji bubble, end card. Code: `code/captions.js` |
| 04_AUDIO_SYNC.md | Voiceover → line timing, word timing, mouth movement. Code: `code/audio_sync.js` |
| 05_AI_PROMPTS_AND_PLAN.md | Gemini prompts, scene-plan JSON schema, validation. Code: `code/planner.js` |
| 06_TAFAT_COMPARISON.md | Comparison layout for the "তফাৎ জোন" page |
| 07_CAMERA_MOTION.md | Camera shots, transitions, gestures, idle motion. Code: `code/engine.js` |
| 08_EXPORT.md | Preview and recording to MP4/WebM. Code: `code/export.js` |
| 09_QUALITY_CHECKLIST.md | Final acceptance tests |
| code/demo.html | Working reference app that wires every module together (open it in Chrome) |
| previews/*.png | What correct output looks like |

## App flow (must match)
1. **Connect:** API key → list the Gemini models that support `generateContent` → choose one (default: newest "flash").
2. **Script:** Story or তফাৎ mode, optional topic, length 30/40/50/60 s → Gemini writes the voiceover (one sentence per line) plus a caption and hashtags. The user can edit the script.
3. **Audio:** the user uploads the voiceover (ElevenLabs or AI Studio TTS) → `AS.analyze` → show the duration and number of pauses.
4. **Generate:**
   - `AS.fitLines` gives the line timing, shown in an editable table.
   - Gemini writes the scene plan using `PLN.planPrompt`; the app checks it with `PLN.sanitize`. If that fails, use `PLN.autoPlan`.
   - `ENG.build` turns it into a timeline.
5. **Preview:** `ENG.render(ctx,T,t,{analysis,page})` every animation frame, synced to `AudioContext.currentTime`.
6. **Export:** `EXP.record(...)`, then download.

## Non-negotiables
- Canvas 1080×1920, 30 fps. Fonts: Hind Siliguri (Google Fonts), loaded before the first frame.
- At most 2 characters on screen. Faces at least 230 px wide in wide shots.
- One outline colour `#2a1b17` everywhere. Flat fills plus one shadow tone.
- Everything moves smoothly. Use no `Math.random()` inside the render loop; motion must be a deterministic function of time.
- Captions never cover a face. The bottom 220 px and the right 140 px stay clear for the Reels UI.
