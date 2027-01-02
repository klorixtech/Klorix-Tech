# 07 · Camera, Transitions & Motion
Code: `code/engine.js` → global `ENG`.

## Camera shots (zoom about world point cx, cy)
| Shot | Value |
|---|---|
| wide | (540, 960) × 1.0 |
| medium | one person: waist-up × 1.45 on the focus; two people: centred × 1.22 |
| close | face fills the frame × 2.2, centred on the focus head |
| zoom_in | eases from wide to × 1.6 over the line |

- Inside the same scene the camera eases over 0.5 s (smoothstep).
- When the scene changes, crossfade over 0.25 s using an offscreen buffer.
- Always add "breathing": zoom × (1 + 0.012·sin 0.7t).

## Motion
- **Idle** (never frozen): bob 4·sin(2t), head tilt 0.03·sin(1.3t), plus automatic blinks every ~3.4 s.
- **Gestures** (`ENG.gesture(name,t)`): talk, point, wave, think, celebrate, shock, namaste, walk / walk_in / walk_out. Pose values are in the code.
- `walk_in` enters from the nearest side, `walk_out` exits to the nearest side; each takes ≤ 1.2 s or 60% of the line.
- Between lines, pose and expression numbers blend over 0.35 s. Never snap.
- Speaking characters: `talk` = loudness → mouth opening. Others keep their mouths closed.
