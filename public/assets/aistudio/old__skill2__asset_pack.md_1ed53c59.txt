# Asset Pack — 2D-in-3D Animated Story Shorts

> **Important generation reminder:** Every time you generate a character, pose, expression, or background image, **attach the verified reference screenshots AND your approved `char_sheet.png`** in your image generator as style references. Use a **completely new original character**—do not copy existing channel characters, logos, or scripts.

## STYLE LOCK (Paste at the start of every image prompt)

`2D minimalist cartoon character with an oversized pure-white circular head (#F5F5F7), small dark oval eyes, detached expressive dark eyebrows, simple mouth, compact pill/bean-shaped torso in flat costume colors, and thin dark stick-figure arms and legs without hands/fingers or necks. Drawn with thick uniform dark espresso-black ink outlines (#1E191B), subtle 1-to-2-tone cel shading, and crisp directional rim highlight. Designed to sit cleanly inside colorful, atmospheric stylized 3D environments with soft contact shadows. No text, no watermarks, no realistic human anatomy, no gradients on face, no film grain.`

## Built in Code (Do NOT generate as static images)

* Captions (`1–2` words, white fill `#FFFFFF`, heavy black stroke `#000000`) — rendered in Remotion.

* Volumetric light cones / god-ray overlays (`opacity: 0.25–0.40`) — CSS/Canvas radial/conic blend layers.

* Floating dust motes / sparks / rain streaks — procedural Remotion particles.

* Ground contact shadows — soft elliptical dark SVG/CSS gradients beneath feet.

* Camera shake, push-in, pan, blink timer, and subtle breathing stretch — Remotion transforms.

* Maps (if needed for any script) — `d3-geo` + Natural Earth / `world-atlas`.

## 1. Original Character Sheet

**Filename:** `char_sheet.png`
**Prompt:**
`[STYLE LOCK] Character turnaround sheet showing ONE brand-new original protagonist (a curious young inventor wearing a mustard-olive utility vest over a cream undershirt, navy cap with small brass badge, brown cuffed belt, and small round glasses sitting on the bridge above his simple oval eyes). Show 3 full-body views side by side: front view, side profile view, and 3/4 view. Neutral standing pose, calm curious smirk. Plain solid light-green chroma background (#00FF66) that does not appear anywhere on the character. Full body visible, nothing cropped, generous margins, no text, no labels.`

## 2. Character Poses & Expressions (Same Original Character)

Generate each on a **plain solid chroma background (`#00FF66` or `#FF00FF` that does not appear on the character)**, full body, nothing cropped, no text. Always attach `char_sheet.png` + reference screenshots.

1. **`char_pose_idle_smirk.png`** — `[STYLE LOCK] Full-body front 3/4 view of the exact inventor character from char_sheet.png standing casually with one stick hand on hip, relaxed confident smirk, raised left eyebrow. Plain solid #00FF66 background, full body, nothing cropped, no text.`

2. **`char_pose_pointing_explain.png`** — `[STYLE LOCK] Full-body 3/4 view of the exact inventor character leaning slightly forward, right stick arm pointing upward-right as if explaining a clever trick, wide curious eyes, small open "o" mouth. Plain solid #00FF66 background, full body, nothing cropped, no text.`

3. **`char_pose_digging_bend.png`** — `[STYLE LOCK] Full-body side 3/4 view of the exact inventor character bent forward at the waist holding a small shovel downward, focused narrowed eyes, slight grin. Plain solid #00FF66 background, full body, nothing cropped, no text.`

4. **`char_pose_shocked_back.png`** — `[STYLE LOCK] Full-body front view of the exact inventor character leaning backward in shock, both stick arms thrown up in the air, eyebrows raised high, mouth wide open in surprise. Plain solid #00FF66 background, full body, nothing cropped, no text.`

5. **`char_pose_holding_prop.png`** — `[STYLE LOCK] Full-body 3/4 view of the exact inventor character standing firmly holding a long wooden tool/device diagonally across his torso with both stick arms, determined eyebrows, tight smirk. Plain solid #00FF66 background, full body, nothing cropped, no text.`

6. **`char_pose_cranking.png`** — `[STYLE LOCK] Full-body side 3/4 view of the exact inventor character crouching slightly with both stick arms extended forward turning an invisible hand crank, annoyed squinting eyes, tiny open mouth. Plain solid #00FF66 background, full body, nothing cropped, no text.`

7. **`char_pose_seated_drive.png`** — `[STYLE LOCK] Full-body side 3/4 seated pose of the exact inventor character sitting upright with stick arms extended holding an invisible steering wheel and stick legs extended forward pressing pedals, big toothy confident grin. Plain solid #00FF66 background, full body, nothing cropped, no text.`

8. **`char_pose_waving_cheer.png`** — `[STYLE LOCK] Full-body front view of the exact inventor character standing straight with right stick arm raised high waving, left hand on hip, bright wide toothy smile. Plain solid #00FF66 background, full body, nothing cropped, no text.`

9. **`char_pose_skeptic_cross.png`** — `[STYLE LOCK] Full-body 3/4 view of the exact inventor character leaning slightly back with stick arms crossed over his vest, half-closed skeptical eyes, flat skeptical mouth. Plain solid #00FF66 background, full body, nothing cropped, no text.`

## 3. Secondary / Rival Character Sheet (Optional for Two-Character Stories)

**Filename:** `rival_sheet.png`
**Prompt:**
`[STYLE LOCK] Character turnaround sheet showing ONE brand-new rival/authority character (slightly wider pill torso in deep burgundy coat with gold buttons, tall flat-topped dark hat, tiny handlebar mustache, proud skeptical frown). Show front, side, and 3/4 full-body views. Plain solid #00FF66 background, full body, nothing cropped, no text, no labels.`

## 4. Rigged Parts (Optional — for Close-Up Talking/Movement in Remotion)

Generate on solid `#00FF66` background, centered, crisp outlines, no text:

* **`rig_mouth_set.png`** — Set of 5 isolated minimalist dark mouth shapes spaced evenly: closed smirk, small open "o", wide talking open, flat teeth grin, shocked oval. Same thick `#1E191B` ink style.

* **`rig_brow_set.png`** — Set of 4 isolated thick dark eyebrow pairs: neutral, angry/V-shaped, worried/raised-inner, skeptical (one raised, one flat).

* **`rig_head_blank.png`** — Blank white circular head (`#F5F5F7`) with cap/glasses/hair from `char_sheet.png`, NO eyes/brows/mouth, so Remotion can animate expressions dynamically.

## 5. Stylized 3D Environments (Backgrounds — 9:16 Vertical, Empty of Characters)

Generate at `1080×1920` (9:16 aspect ratio), NO characters, NO text. Leave clear ground space in the lower-middle third for placing 2D characters.

1. **`bg_rural_highway.png`** — Stylized 3D outdoor render of a dead-straight empty highway stretching to the horizon across flat golden farmland, wooden fence along bright green roadside grass, distant approaching silver car, soft overcast-daylight sky, crisp cast shadows, vertical 9:16, no characters, no text.

2. **`bg_mine_tunnel.png`** — Stylized 3D interior render of an underground wooden-beamed gold mine shaft with iron rail tracks leading into darkness, warm amber rocky walls, lantern dots in distance, overhead bright shaft space for spotlight beam, dramatic lighting, vertical 9:16, no characters, no text.

3. **`bg_castle_courtyard.png`** — Stylized 3D exterior render of a medieval stone castle wall with weathered grey blocks, arched doorway, royal blue hanging banner, dusty dirt path bordered by clumps of bright green grass, crisp sunlight, vertical 9:16, no characters, no text.

4. **`bg_car_interior.png`** — Stylized 3D interior render of a vintage/modern car cabin viewed from passenger-side angle: red-and-black seat, glowing blue/orange dashboard gauges, steering wheel, floor pedals, bright blue sky with puffy clouds visible through windshield, vertical 9:16, no characters, no text.

5. **`bg_theme_park_track.png`** — Stylized 3D exterior render of a sunny wooden roller coaster boarding platform looking toward a towering curved steel coaster loop against a vivid cobalt blue sky, green hills and distant white Ferris wheel below, vertical 9:16, no characters, no text.

6. **`bg_prison_cell.png`** — Stylized 3D interior render of a cool blue-grey brick cell room with a high barred window casting angled bright sunlight stripes across the wall, pale cloth drop-sheet covering the concrete floor, crisp shadows, vertical 9:16, no characters, no text.

## 6. Key Story Props (Transparent / Solid Chroma `#00FF66`)

1. **`prop_paint_roller.png`** — Stylized cartoon-3D paint roller on a wooden handle loaded with bright magenta paint, matching `#1E191B` outline, solid `#00FF66` background, no text.

2. **`prop_wooden_contraption.png`** — Stylized 3D medieval wooden crate-style mechanical box with metal crank handle and perforated front panel, crisp shadows, solid `#00FF66` background, no text.

3. **`prop_shovel_dirt.png`** — Simple stylized wooden-handled digging shovel with a small mound of dark brown earth, solid `#00FF66` background, no text.

4. **`prop_magnifying_glass.png`** — Chunky brass-rimmed magnifying glass with dark handle and clear tinted lens, `#1E191B` outline, solid `#00FF66` background, no text.