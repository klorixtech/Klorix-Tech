# 03 · Captions & On-screen Text
Code: `code/captions.js` → global `CAP`.

| Element | Function | Style |
|---|---|---|
| Top title box | `CAP.titleBox(ctx,text,alpha,goldWords)` | Navy `#1b2340` rounded box, 5 px gold border `#e9b949`, white text at size 58; the key words are gold. It shows the video title for the first 3 s, then each line's `label`. |
| Karaoke caption | `CAP.caption(ctx,words,t)` | Size 64, centred at y = 1600, at most 2 lines and 880 px wide, black 12 px outline. Current word: yellow `#ffd54a`, scale 1.08. Spoken words: white. Upcoming words: white at 60%. |
| Badge | `CAP.badge(ctx,text,x,y,t0,t)` | Red pill with white text and a pop-in animation. Use for times or counts ("২০ মিনিট দেরি"). |
| Emoji bubble | `CAP.emojiBubble(ctx,emoji,x,y,t0,t)` | White circle with an outline, floating. Place it on the side **away from the focused face**. |
| End card | `CAP.endcard(ctx,words,t,{emoji,page,pageAt})` | Navy gradient, words fade in one by one at size 92, optional red "ফলো করুন <page>" pill |

## Rules
- Always use the font Hind Siliguri 700 (it handles Bangla conjuncts). Await `document.fonts.load` first.
- Captions show from 0.12 s before a line starts until just before the next line.
- Word timing: `CAP.wordsFor(text,start,end)` gives each word a share of the time in proportion to (word length + 2).
- Remove commas and quotes from captions; keep the danda (।) and question marks.
- Never put text over a face. When the camera is on a close-up, the caption still stays at y = 1600.
