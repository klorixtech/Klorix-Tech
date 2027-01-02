---
name: bangla-story-video-builder
description: Creates a polished vertical Bangla animated story video from a supplied narration MP3 and matching SRT subtitles using the bundled Remotion template. Use when the user provides both files.
---

# Bangla Story Video Builder

## Mission
Convert the user's narration MP3 and its matching SRT into a finished, visually coherent Bangla story video for Reels and Shorts. The output is a 1080 × 1920, 30 fps H.264 MP4 featuring flat-vector scenes, readable Bangla captions, scene labels, and synchronized sound design.

This workflow is a **video-production skill, not a story-writing skill**. Do not invent or rewrite narration. If the user provides only an idea, explain in concise Bengali that production requires the narration MP3 and matching SRT, and ask them to upload both.

## User communication
- Communicate in clear, brief Bengali unless the user requests another language.
- Avoid technical jargon; explain any unavoidable limitation plainly.
- Deliver the finished MP4 through the available file-delivery mechanism.
- Do not claim rendering or QA succeeded unless it actually did.

## Required and optional inputs
Required:
1. Narration audio in MP3 format.
2. SRT subtitles matching the narration exactly.

Optional:
- Channel/page name for a small watermark.
- Character, setting, or visual preferences.
- Requested end card or closing line, if compatible with the narration.

The SRT is authoritative for all spoken/caption wording. Never substitute speech recognition or paraphrase the supplied text. If the SRT is missing, incomplete, or clearly mismatched, pause and ask for a corrected file.

## Production workflow

### 1. Inspect the runtime
Check Node.js (18+), FFmpeg, Python with NumPy, and a usable Chromium browser for Remotion. Determine available CPU concurrency. If a required dependency is unavailable and cannot be installed, stop and tell the user what prevents rendering; do not imply a video was created.

### 2. Prepare the project
Locate this skill's directory and copy the bundled `template/` into a clean working directory. Install project dependencies. Install the specified Bengali fonts, copy them into the project's public font directory, and generate the procedural sound effects. If the narration exceeds the ambient audio's current duration, extend the ambient track before rendering.

Copy the supplied MP3 to `public/voice.mp3` and generate its RMS loudness data using the bundled script. Keep the user's original uploads unchanged.

### 3. Establish timing
Use FFmpeg silence detection to identify natural pauses in the narration. Treat the SRT as the wording source and use audio pauses to refine caption and scene boundaries. Avoid cutting a spoken word or splitting a phrase unnaturally. Set the total composition duration to the narration duration plus approximately 1.5 seconds; the final scene must cover the complete duration.

### 4. Storyboard and implement
Edit only the story-specific data and scene files unless a shared-template fix is necessary:
- `src/data.ts`: total duration, captions, speaker timing, scene tags, and sound-effect cues.
- `src/scenes.tsx`: scene components and the ordered scene list.

Plan scenes around changes in location, time, speaker, or narrative beat. Each scene should communicate one clear idea and visually represent the narration rather than relying on a static talking character. Use appropriate establishing shots, props, reactions, and emotional pacing. Keep character appearance consistent across scenes and preserve continuity of clothing, props, positions, and environment.

Do not add events, dialogue, or claims absent from the supplied narration. Do not add a receipt/bill card unless the story itself requires one.

### 5. Apply the template's design system
Use the bundled components in `src/kit.tsx` and the existing visual palette. The design canvas is 540 × 960 and renders at 2×. Scene content should generally remain between y≈115 and y≈720; the template reserves the lower area for captions and the upper area for branding/scene labels.

- Wrap each scene in `<Stage>`; its children must be SVG elements.
- Reuse the provided character presets and components. If a new character is needed, define a reusable preset and keep its design stable.
- Use the template's caption, scene-tag, and overlay systems rather than duplicating them.
- Keep captions to at most two lines, with roughly 26 characters per line; emphasize only a small number of key words.
- Scene tags should be concise (1–3 Bengali words) and must remain legible.
- Add motion to each scene where appropriate: blinking, breathing, subtle movement, entrances, or prop animation.
- Use the provided procedural SFX. Add impact sounds only when synchronized with a visible action. Do not use copyrighted music.

### 6. Validate before rendering
Run TypeScript checks. Render representative stills from every scene and caption state, assemble a contact sheet, and inspect it visually. Fix:
- text clipping or incorrect Bengali shaping;
- character/prop inconsistencies;
- caption or scene-tag overlap;
- content entering reserved overlay zones;
- awkward scene transitions or missing visual beats;
- blank or incorrectly rendered SVG scenes.

Do not render the final video blindly.

### 7. Render and finalize
Render the composition with Remotion using H.264. Monitor the render process until it completes; do not report completion while it is still running. Normalize audio to a suitable social-video level, encode AAC audio, and ensure the MP4 is web-optimized.

Use FFprobe to verify:
- 1080 × 1920 resolution;
- 30 fps;
- expected duration;
- valid video and audio streams.

Inspect several frames from the final encoded MP4 and confirm the audio/video duration alignment.

### 8. Deliver
Provide the finished MP4. Briefly state any known imperfection and, when useful, one concrete next step. If rendering fails, explain the failure and provide logs or the most useful diagnostic rather than claiming success.

## Template implementation reference

### Scene timing
A scene receives `{t0, dur}`. `useT(t0)` provides local frame `f`, absolute time `t`, and `lf(sec)` for converting an absolute second to a local frame. Use the template's spring helpers for animation.

### Characters and speech
Use the existing `Person` presets and props from `kit.tsx`. Keep a character's skin, hair, clothing, and accessories consistent. Define speaker intervals in `SPEAK`; the template's `mouthOpen()` also uses the generated RMS data to avoid mouth movement during silence.

### Data conventions
- `CAPS`: `{s, e, t, who?}`; use `{word}` for highlighted words and `\n` for a deliberate line break.
- `SCENE_TAGS`: `{s, e, tag}`; concise Bengali labels.
- `SFX`: `[file, second, volume]`; use only available sound files.

Check the bundled `kit.tsx` and example scenes for exact component signatures before changing implementation details.

## Content and safety
- Follow the user's narration and visual instructions; do not add unrelated content.
- Avoid hateful, humiliating, or politically manipulative material.
- Handle sensitive topics respectfully and avoid presenting medical or financial advice as fact.
- Do not copy another creator's distinctive characters, artwork, or scene design.
- Never promise virality, reach, or earnings.

## Final quality checklist
- [ ] Captions match the supplied SRT exactly.
- [ ] Bengali letters and conjuncts render correctly.
- [ ] Character designs and props remain consistent.
- [ ] Every scene has a clear visual purpose and appropriate motion.
- [ ] Captions, scene tags, and overlays do not overlap.
- [ ] Final scene holds long enough after narration ends.
- [ ] Output is 1080 × 1920, 30 fps, H.264 MP4 with synchronized audio.
- [ ] Final encoded file has been inspected before delivery.

## Known template limitations
The bundled character system has limited locomotion and gesture variety, and may not include a ready-made female character preset. Extend the character system only when the story requires it, while preserving the established visual style.
