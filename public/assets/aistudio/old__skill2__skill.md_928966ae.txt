---
name: ricks-clips-2d-in-3d-shorts
description: Use when given a voiceover and SRT to build a vertical 9:16 animated story Short in the 2D-character-in-3D-world style of Ricks Clips (@RicksClips3000).
---

# Ricks Clips Style Guide (2D Characters in 3D Stylized Worlds)

## 1. Style Summary & 5 Signature Traits
Fast-paced, 60-second vertical animated storytelling Shorts explaining real historical tricks, engineering paradoxes, and psychology phenomena. Every frame blends minimalist 2D stick-limb/bean-torso cartoon characters seamlessly into richly lit, colorful, stylized 3D environments with grounded contact shadows and crisp 1-to-2-word captions.

**5 Recognisable Traits:**
1. **White Circular Head + Bean Torso + Stick Limbs:** Oversized pure-white circular heads (`#F5F5F7`) with thick dark brown-black ink outlines (`#1E191B`), tiny expressive pill/dot eyes, detached eyebrows, simple capsule torsos in costume colors, and thin dark stick arms/legs (`~0.8%` frame height stroke).
2. **2D-in-3D Hybrid Lighting Integration:** Flat-to-cel 2D characters sit inside textured, atmospheric 3D-rendered worlds featuring real directional sun shadows, volumetric light shafts (`god rays`), dust motes, and subtle rim highlights on the character's head/torso edge facing the key light.
3. **Cold-Open Paradox Hook:** Narration begins at `0.0s` mid-action with an absurd-sounding true claim (*"He sawed gaps into a railroad..."*, *"He loaded the shotgun with gold..."*), paired immediately with the character performing that exact action.
4. **Minimalist Center-Low Captions:** Bold, chunky white sans-serif words (`1–2` words per beat) with a thick black outline placed at `~68–73%` vertical frame height—never a box, pill, or highlight bar.
5. **Relentless 215–225 WPM Momentum:** Zero intro, zero outro, zero subscribe CTA. The final sentence cuts right at the climax/twist punchline for maximum loopability.

## 2. Required Inputs
- Voiceover audio file (`.mp3` / `.wav`, English, mono or stereo, `-14 LUFS` target).
- Timestamped SRT subtitle file (word- or short-phrase-aligned for 1–2 word captions).
- This `SKILL.md` file.
- Reference screenshots (6 verified 9:16 frames covering outdoor road, mine interior, castle wall, car interior, roller coaster, and prison cell).
- Generated image assets from `asset-pack.md` (character sheet, poses, expressions, optional rigged parts, 3D-style backgrounds, props).

## 3. Output Spec & Audio Mix Levels
- **Resolution:** `1080 × 1920` (9:16 vertical).
- **Frame Rate:** `30 fps` smooth motion for camera/3D parallax; subtle pose snaps/stepped anticipation allowed on quick comedic reactions (`12–15 fps` feel optional).
- **Duration:** `57–67 seconds` (sweet spot: `60–64s`).
- **Codec:** H.264 `.mp4`, `yuv420p`, `8–12 Mbps`.
- **Audio Mix (Estimated — verify by ear on final export):**
  - Voiceover: `-14 LUFS` integrated, peaks `-1.5 dBFS`, centered.
  - Background Music: `-26 to -30 dB` under voice (ducks `-3 dB` further on reveals/punchlines).
  - SFX (foley hits, clangs, whooshes, wood/metal clicks): `-12 to -18 dB` relative to voice peaks, aligned to exact action frame.

## 4. Design Tokens (TypeScript Theme)
```ts
export const THEME = {
  colors: {
    inkOutline: '#1E191B',      // Character & prop outline (dark espresso-black)
    characterHead: '#F5F5F7',   // Primary face/head fill (off-white with soft shade)
    headShadow: '#D4D6DC',      // Cool subtle bottom/back head cel shadow
    captionFill: '#FFFFFF',     // Pure white caption text
    captionStroke: '#000000',   // Thick black caption outline
    skyDayTop: '#1663C7',       // Deep cobalt daylight sky
    skyDayHorizon: '#7DA8D8',   // Atmospheric daylight horizon
    grassBright: '#62A843',     // Stylized meadow/roadside grass
    grassDeep: '#3E6E30',       // Shaded grass/ground contact
    dirtBrown: '#5B4033',       // Dug earth / mine dirt
    mineWarmBeam: '#E5CFA3',    // Volumetric spotlight cone / dust glow
    mineCaveDark: '#2A1D13',    // Deep tunnel shadow
    prisonBlueWall: '#3A6B82',  // Cool blue-grey brick wall
    prisonPinkAccent: '#D92B7A',// High-contrast focal prop/paint accent
    tunicCrimson: '#A82A46',    // Period costume crimson
    overallDenim: '#5882B4',    // Worker denim blue
    shirtYellow: '#E8C536',     // High-vis protagonist shirt
    shirtTeal: '#158A94',       // Protagonist teal torso
  },
  typography: {
    fontFamily: '"Montserrat", "Rubik", "Poppins", sans-serif',
    fontWeight: 900,
    fontSizePx: 72,             // ~3.75% of 1920px height
    strokeWidthPx: 12,          // Thick outer black stroke
    textTransform: 'none' as const, // Natural lowercase/sentence case as spoken
    letterSpacing: '-0.02em',
  },
  layout: {
    width: 1080,
    height: 1920,
    safeTopPct: 8,
    safeBottomPct: 18,
    captionYPct: 70,            // Observed across screenshots: 68%–73% from top
    characterFootYPct: 82,      // Standing characters ground line
    outlinePctHeight: 0.45,     // ~8–9px at 1920px height
  },
  motion: {
    fps: 30,
    defaultEase: [0.22, 1, 0.36, 1] as const,
    snapEase: [0.34, 1.56, 0.64, 1] as const, // Mild overshoot for pop-ins
  },
} as const;
```

## 5. Layout & Layer Rules (% Coordinates)
- **Z-Order (back to front):**
  1. Sky / far environment backdrop (`0%–100%` full bleed).
  2. Midground 3D set (walls, tracks, roads, trees, structures).
  3. Ground contact shadows (soft dark ovals at `0.35–0.50` opacity directly under character feet/props).
  4. Hero prop layer (cars, roller coaster carts, machinery, weapons, crates).
  5. 2D character layer (scaled `35%–58%` of frame height in medium shots; positioned off-center at `X: 30%–75%` during action scenes or centered `X: 50%` for dramatic reveals).
  6. Foreground framing props (grass blades, brake pedal, paint tray, mine rail edges).
  7. Atmospheric FX (volumetric light cones, dust motes, sparks, motion lines).
  8. Captions layer (`X: 50%`, `Y: 68%–73%`, centered, max width `80%`, always legible over bright or dark regions).
- **Safe Zones:** Keep key faces/props out of top `10%` (YouTube Shorts UI) and bottom `18%` (title/sound UI). Captions sit cleanly above the bottom safe line.

## 6. Scene Templates (10 Core Templates)
1. **Cold-Open Action Hook (`0.0s–3.5s`):** Character mid-action performing the absurd central verb (digging, sawing, pouring, loading). Medium shot, character `42%–55%` height, fast `100% -> 108%` push-in over `2.5s`, immediate foley SFX.
2. **Establishing Wide Environment (`3.5s–7.0s`):** Full 3D set reveal (canyon, straight highway, castle wall, coaster hill). Character smaller (`25%–35%` height), subtle slow pan or dolly forward, sets stakes immediately.
3. **Spotlight Dramatic Reveal:** Dark interior (mine shaft, prison, night deck) with overhead volumetric beam (`#E5CFA3` at `25%–40%` opacity) and floating dust particles illuminating the hero character holding a key prop.
4. **Two-Character Conflict / Reaction:** Split foreground/midground blocking. Speaker leans in or gestures; listener shows exaggerated skeptic/smug/shocked brow swap (`0.12s` snap).
5. **Inside-Vehicle POV / Action:** Character seated inside a detailed 3D interior (car cabin, cockpit, cart). Foreground dashboard/pedals/phone add depth; steering wheel/limbs rotate smoothly with bumps.
6. **Mechanism / Contraption Close-Up:** Character beside an interactive mechanical object (crank machine, loop track, rail gap). Camera tracks hand motion; numeric or physical tension builds clearly.
7. **Escalation Montage (Quick Cuts):** `3–4` fast beats (`1.0s–1.8s` each) showing escalating attempts/failures (crashes, crowds lining up, rivals tampering). Hard cuts on verb beats with punchy whoosh/impact SFX.
8. **Physics / Everyday Analogy Cutaway:** Visual metaphor illustrating *why* the trick works (soup ripples vs oil patch, hairpin turn speed, perfect circle vs teardrop loop). Clean, readable side-profile angle.
9. **Side-by-Side Comparison / Rivalry Beat:** Protagonist's "flawed" version vs rival's "perfect" version—shown either in quick alternating cuts or contrasting depth layers.
10. **Climax Twist Cut:** Final payoff moment (`last 3–5s`) showing the rival failing or the hidden discovery revealed. Hard cut on the final word with subtle camera shake or impact flash—zero outro card.

## 7. Camera Presets
- `PUSH_HOOK`: Scale `1.00 → 1.10`, `2.5s`, ease-out. Trigger: opening hook or revelation line.
- `DRIFT_ESTABLISH`: Scale `1.00 → 1.04`, X/Y pan `±2%`, `3.5s`, linear-to-ease-out. Trigger: wide scenes.
- `PUNCH_IN_REACTION`: Instant cut to `1.18–1.28` scale focused on character head, optional `0.15s` settle. Trigger: dialogue punchline or disbelief.
- `SHAKE_IMPACT`: `±1.2%` X/Y damped sine shake over `0.28s`. Trigger: gunshot, crash, hammer hit, explosion.
- `TRACK_VERTICAL`: Y pan `-4% → +3%`, `2.0s`, ease-in-out. Trigger: tall objects (roller coaster loop, prison wall stripe, cliff).

## 8. Animation Presets
- `BLINK_IDLE`: Eyes switch to flat horizontal line for `0.10s` every `2.6–4.2s`.
- `TALK_BOUNCE`: Subtle head Y bob (`±0.6%` frame height) and mouth-shape swap synced to voiceover energy peaks.
- `BREATH_SCALE`: Gentle torso Y stretch `1.00 → 1.02` over `2.2s` loop so characters never feel frozen.
- `POP_PROP`: Scale `0.0 → 1.08 → 1.00` over `0.22s` (`snapEase`). Trigger: sudden prop appearance.
- `LIMB_SWING`: Single-axis stick-arm rotation (`-25° → +35°`) around shoulder pivot using clean rounded line caps.
- `DUST_DRIFT`: Low-opacity particles drifting diagonally across volumetric light beams (`0.15–0.35` opacity, slow linear drift).

## 9. Transition Presets
- **Hard Cut (Primary, ~85%):** Instant frame switch aligned to narration sentence/clause beat or SFX hit.
- **Whip-Pan / Fast Slide (~10%):** `0.18s` directional push with subtle motion blur + whoosh SFX for scene location jumps.
- **Match-Zoom Cut (~5%):** End shot zooms `1.00 → 1.25` over `0.20s` directly into the next scene's focal object.
- **Never use:** Star wipes, slow cross-dissolves (`>0.3s`), page curls, or flashy neon glitch transitions.

## 10. Caption Rules
- **Words per caption:** `1–2 words` (max `3` only for short connectors like *"into the"*).
- **Case:** Natural lowercase/sentence case matching spoken word (observed: `"plant"`, `"loaded"`, `"82"`, `"brakes"`, `"to go"`, `"and not"`).
- **Style:** White fill (`#FFFFFF`), heavy black outer stroke (`#000000`, `~12px` at `1080p`), subtle drop shadow for dark-or-bright legibility.
- **Position:** Horizontally centered (`X: 50%`), vertically at `68%–73%` from top.
- **Animation:** Instant pop-on synced to SRT word start; optional tiny `0.94 → 1.00` scale snap over `0.08s`. **No colored karaoke boxes, no emojis, no bouncing multi-line paragraphs.**

## 11. Sound Map & Music Rules
- **Music Mood:** Light, quirky, curiosity-driven tension underscore (plucked strings, pizzicato, marimba, subtle ticking percussion or western/adventure motifs depending on story era). No loud vocals.
- **Tempo (Estimated):** `105–128 BPM` steady pulse to support `~217 WPM` narration.
- **SFX Triggers:** Tie every physical verb on screen to a crisp foley hit (shovel dirt thud, shotgun cock/blast, crank ratchet, car brake screech, hammer clang, wave roar, paint roller roll).
- **Silences:** Brief `0.2–0.4s` music drop right before the twist line or physics reveal to punch the payoff.

## 12. Pacing & Full Video Skeleton
- **Target Word Count:** `215–236 words` (observed average: `226 words`) for `60–64s` at `215–225 WPM`.
- **Average Shot Length (Estimated):** `1.5–2.8 seconds` (faster in montage beats, slightly longer during spotlight/physics analogies).
- **Skeleton:**
  - `0–3s`: Cold-open absurd action hook.
  - `3–15s`: Setup, stakes, and skeptical authority/buddy reaction.
  - `15–38s`: Escalation (rivals, tests, public mockery, tension builds).
  - `38–55s`: **"You see..."** reveal — plain-English analogy explaining the real principle.
  - `55–64s`: Climax twist / payoff ending mid-impact (no CTA, loops cleanly back to `0s`).

## 13. Character Bible
- **Head-to-Body Ratio:** Roughly `1 : 1.15` to `1 : 1.35` (large round head dominates silhouette; torso is a compact vertical capsule; legs are long thin sticks).
- **Body Build:** Minimalist bean/pill torso (`~14–18%` head width wider at center, flat/rounded bottom), zero anatomical muscles, zero neck or minimal collar overlap.
- **Face Design:** Solid white circular face (`#F5F5F7`) with subtle cool rim/side shadow. Small solid dark oval/dot eyes (`no sclera/iris`), expressive angled floating dark eyebrows, tiny curved/grinned mouth with occasional flat teeth block or tongue dot, minimal/no nose (tiny line or mustache accessory only when defining a role like police officer).
- **Hair & Hats:** Flat cel-colored hair caps or role-defining hats (trucker cap, miner helmet with headlamp, police peaked cap, headband) rendered in the same thick dark outline.
- **Skin / Base Tone:** Pure stylized white (`#F5F5F7`), NOT realistic flesh tones.
- **Outline:** Thick uniform dark espresso-black (`#1E191B`), `~0.45%` of frame height (`8–9px` on `1920px` tall canvas).
- **Shading Method:** Soft 1-to-2-tone cel shading with a subtle directional highlight curve on the side facing the 3D scene's key light (e.g., white-blue window sheen on police hat/torso, warm cave bounce on miner).
- **Movement:** Pose swaps + simple puppet rigging (rotate stick arms/legs at shoulders/hips, swap face expressions, subtle squash-and-stretch bounces). No realistic skeletal bend deformation or heavy lip-sync phonetics required—clean simple mouth-open/closed/smirk swaps match the style.

*(Note: Map sequences were NOT observed in the 6 genuine reference screenshots. If a script requires geography, use `d3-geo` + Natural Earth in muted vector colors matching the scene's era palette.)*

## 14. NEVER List (Verified from Reference Frames & Channel DNA)
1. **Never** use realistic human anatomy, necks, detailed fingers, or flesh-toned skin on characters.
2. **Never** put captions inside colored pill boxes, gradient bars, or rounded cards.
3. **Never** display progress bars, chapter tabs, step numbers, or corner subscribe badges.
4. **Never** place emojis inside on-screen captions or floating UI overlays.
5. **Never** put a bordered rectangular card/frame around characters.
6. **Never** add heavy film grain, VHS scanlines, or gritty analog overlays over the crisp 3D worlds.
7. **Never** leave the background as a flat empty solid color (always build a lit, depth-layered 3D environment).
8. **Never** use multi-sentence subtitle blocks (strictly `1–2` words at a time).
9. **Never** start with *"Hey guys"*, *"Did you know"*, or a channel intro logo.
10. **Never** end with a *"Like and subscribe!"* outro screen—always cut cleanly on the final story twist.
11. **Never** use neon/rainbow karaoke word highlighting on captions.
12. **Never** leave characters floating with no grounded shadow beneath their stick feet.

## 15. Claude Workflow (Copy Verbatim Rules)
a) Priority: reference frames > this file > any other skill, template or default habit. Do not add grain, gradients, badges, cards or effects that the reference does not have.
b) If reference frames or assets are missing, ask for them before building.
c) Never draw characters or detailed illustrations with SVG, CSS or shapes. Use the image assets and only animate them.
d) For maps use real geographic data (d3-geo with world-atlas / Natural Earth, or a supplied map image). Never draw borders by hand.
e) Make a scene plan from the SRT: time | line | template | assets | camera | transition | sound.
f) STYLE TEST FIRST: render 3 still frames, place each beside the closest reference frame, list every difference (character, color, layout, type, spacing), fix, repeat. Show me the comparison and wait for my approval before rendering the full video.
g) Render, inspect frames from every scene, fix, re-render. Check sync against the SRT.

## 16. Final Checklist & Match Scorecard
Rate each category `1–10` before delivery. Any score `< 8` must be fixed or honestly flagged:
- [ ] Character style & silhouette (`__/10`)
- [ ] Color palette & lighting integration (`__/10`)
- [ ] Layout, safe zones & ground shadows (`__/10`)
- [ ] Typography & 1–2 word captions (`__/10`)
- [ ] Camera movement & framing (`__/10`)
- [ ] Motion timing & expression swaps (`__/10`)
- [ ] Sound mix, SFX sync & SRT accuracy (`__/10`)
- [ ] Originality check (new characters, original story, no copied channel branding/assets)
