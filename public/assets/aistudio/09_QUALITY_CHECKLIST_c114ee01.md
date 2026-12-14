# 09 · Quality Checklist (the AI must verify before finishing)
Render frames at the start, middle and end of several lines and check:

**Faces**
- [ ] Face ≥ 230 px wide in wide shots. Eyes show white + iris + pupil + highlight. Brows, nose and mouth are clearly visible.
- [ ] Same outline colour on every shape. No skin gradients. Hair is behind or in front correctly (long hair behind the body).
- [ ] Hands show separate fingers. The hand pose matches the gesture: pointing uses `point`, approval uses `thumbs_up`, lists use `count1`–`count5`.
- [ ] Seated characters have a chair or a desk; their feet touch the ground.
- [ ] Expressions match the line (sad lines → sad face, surprise → surprised).

**Motion**
- [ ] No frozen frame: idle bob, blinks and gestures are visible.
- [ ] Only the speaking character's mouth moves, in sync with the audio.
- [ ] Shots change smoothly; scene changes crossfade; nothing jitters.

**Text**
- [ ] Captions highlight the right word within about ±0.2 s and never cover a face.
- [ ] Bangla conjuncts render correctly (Hind Siliguri loaded).
- [ ] The title box shows the title, then line labels; the end card appears on the last line.

**Layout**
- [ ] At most 2 characters per frame, both fully inside the frame in medium and wide shots.
- [ ] Bottom 220 px and right 140 px have nothing important.

**App**
- [ ] Gemini errors show in plain language; the app falls back to `PLN.autoPlan`.
- [ ] Preview and export stay in sync with the audio; the export is 1080×1920 at 30 fps.
- [ ] No console errors.
