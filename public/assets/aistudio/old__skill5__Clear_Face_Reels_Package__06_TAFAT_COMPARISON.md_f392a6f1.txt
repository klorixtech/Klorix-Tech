# 06 · তফাৎ (Comparison) Mode
Rendered by `ENG.render` when `plan.mode === 'compare'`. Preview: `previews/tafat_mode.png`.

## Layout (1080×1920)
| Zone | Content |
|---|---|
| y 150–290 | Title box: "X বনাম Y", with both names in gold |
| y 410–770 | LEFT card (x 50–390) · red **VS** circle (centre) · RIGHT card (x 690–1030). Each card has a white body, a coloured top band, a big emoji and the name. |
| y 820–1300 | Bullet chips under each card: the last 4 per side, each a white pill with a coloured side bar, max 2 lines, Bangla size 32 |
| centre | Presenter (scale 1.0, ground 1560). Points left or right at the active side; talks with lip sync. |
| y 1600 | Karaoke caption |
| last line | End card + "ফলো করুন <page name>" pill |

## Behaviour
- `side` of each line decides which card glows and pulses: intro / left / right / both / none. Inactive cards fade to 55%.
- A chip slides in when its line starts.
- The cards slide in from the sides in the first 0.8 s, and the VS badge pops in at 0.6 s.
- **Faceless presenter** (halal-conscious option): set `look.faceless = true`.

## Voiceover pattern (from `PLN.scriptPrompt` compare mode)
1. Hook question
2. "আগে জানুন X আর Y এর তফাৎ"
3. One accurate difference per line, alternating sides
4. Last line "এমন আরও তফাৎ জানতে ফলো করুন <page>।"
