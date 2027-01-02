# 01 · Characters, Faces & Hands (v4)
Code: `code/character.js` → global `CF`. **Use it unchanged.** Preview: `previews/characters_and_expressions.png`.

## Why these faces read clearly (do not break these)
| Rule | Value |
|---|---|
| Head : body | 1 : 3.6 (big head) |
| Face width | ≥ 230 px (wide shot), 450–600 px (close-up) |
| Outline | `#2a1b17`, 5 units, on every shape |
| Fill | Flat colour + one shadow tone (× 0.86–0.9). No gradients on skin. |
| Eyes | Almond shape with a white sclera, iris r = 15, pupil r = 8, 2 white highlights, a thick upper lash line and a thin lower lid. Women get one outer lash flick. |
| Brows | Filled tapered shapes that move up/down and tilt |
| Nose | Shadow shape + nostril curve + highlight |
| Mouth | Closed curve (bend = smile); open = dark interior + teeth band + tongue; "O" for surprise |
| Extras | Cheek blush, visible ears, neck shadow, hair highlight stroke |
| Turn | `turn` from −1 to 1 shifts the eyes, nose and mouth sideways. Never a pure side profile. |

## API
```js
CF.drawCharacter(ctx, look, pose, x, groundY, scale, timeSec, expr, talk)
// look : CF.LOOKS.man | woman | woman_bun | hijabi | old_man | boy | girl | doctor (+ overrides: shirt, hijab, hair, skin, faceless:true, seed)
// pose : {armL:[shoulder,elbow], armR:[..], legL, legR, lean, tilt, bob, turn, look:[x,y]}  (angles in radians, + = outward)
// expr : 'neutral'|'happy'|'laugh'|'surprised'|'sad'|'angry'|'thinking'|'worried'|'confident'  or an expression object
// talk : 0..1 mouth opening (use CF.talkFromLoudness(AS.loudness(analysis,t)))
CF.drawHead(ctx, look, exprObject, turn, look:[x,y], blink)   // face only, for close-ups/stickers
```
Size: the character is 930 units tall at scale 1. Use **scale 1.3** with one person on screen and **1.1** with two, ground y = 1560.

## Adding a new character look
Copy a preset and change only the colours, `hairStyle` (short | spiky | long | ponytail | bun | bald | hijab), `top` (shirt | tshirt | kameez | panjabi | saree | coat), `female`, `beard`, `glasses` and `kid`. Skin tones should stay warm (`#d9a07a`–`#f3c6a2`). Every character needs a **different shirt colour**.

## Faceless mode (halal-conscious option)
Set `look.faceless = true`. The head keeps its shape, hair and ears, but no eyes, brows, nose or mouth are drawn. The UI offers this as a checkbox.

## Layer order (already done in the code — keep it)
ground shadow → legs/shoes → long hair back → torso/clothes → neck → arms/hands → head (hijab back → ears → face → shading → front hair → brows → eyes → blush → nose → beard → mouth → moustache → glasses)

## v4: five-finger hands (`CF.drawHand`, `CF.HANDS`)
Every hand is drawn with a palm, **five separate outlined fingers** (index, middle, ring, pinky and a two-joint thumb), nails, joint creases, knuckle pads on curled fingers, and a palm line. Preview: `previews/hand_poses.png`.

| Hand pose | Use it for |
|---|---|
| relaxed | default, arms down |
| open | explaining, presenting, "এই দেখুন" |
| wave | hello / goodbye |
| point | pointing at something (index straight, others curled, thumb folded) |
| fist | celebrate, determination |
| thumbs_up | approval, "ঠিক আছে" |
| pray | namaste / dua / thanks (both hands) |
| hold | holding a cup, phone or bag |
| ok | OK sign |
| count1 … count5 | counting points ("প্রথমত, দ্বিতীয়ত…") |

Set them in the pose: `{armR:[1.45,0.05], handR:'point', handL:'relaxed'}`.

**How the fingers stay readable** (don't change this):
1. Thumb behind the palm when it points out or sideways.
2. Palm fill + outline.
3. Straight fingers drawn from pinky to index, each with its own outline, so they read as separate fingers.
4. A palm patch hides the finger roots.
5. Curled fingers are drawn as outlined knuckle pads in front of the palm.
6. Thumb last when it is folded across the fingers or raised.

Hands are drawn about 1.05× the wrist width. Never smaller, or the fingers turn into a blob on a phone.

## v4: body detail
- **Knees:** each leg is thigh + shin with a knee crease. `pose.kneeL` and `pose.kneeR` bend the knee when walking.
- **Sitting:** `pose.sit = true` lowers the hips and foreshortens the thighs toward the viewer. The engine draws a chair automatically, or put the character behind a desk with `prop:"desk"`.
- **Clothes:** shirt pocket, buttons, waist folds, belt buckle, sleeve cuffs and elbow creases.
- **Shoes:** a light sole line and laces.
