# 02 · Scenes & Backgrounds
Code: `code/scenes.js` → global `SC`. Preview: `previews/scenes_gallery.png`.

Available scenes: bedroom, street, office, boss_room, classroom, park, village, home, hospital, mosque, studio (`SC.NAMES`). `SC.desk(ctx,x)` draws a desk with a laptop in front of a character.

## Layout rules (9:16)
- World = canvas coordinates at zoom 1. **Ground (feet) y = 1560.** Draw from x = −600 to 1680 so camera moves never show empty edges.
- **Face zone x 300–780, y 330–760 stays calm:** plain wall or sky only.
- Props go on the sides (x < 260 or x > 820) or low (y > 1100): windows, clocks, plants, shelves, beds, sofas.
- Title box zone y 150–290 and caption zone y 1500–1700 should be fairly plain.
- Colours are warm and slightly desaturated so the characters pop. Props use the same outline (`#2a1b17`, 3–6 px).
- The background may move slowly (clouds, clock hands), always as a function of `t`.

## Adding a new scene (template)
```js
market(ctx,t){
  wall(ctx,'#f4e3c8','#e8cfa8');                 // or a sky gradient for outdoor
  floor(ctx,'#c9a27a','#9d7650','rgba(0,0,0,.08)');
  // side props only; keep x 300–780, y 330–760 clear
  rr(ctx,-80,1150,330,410,12); ol(ctx,'#e76f51');  // left stall
  rr(ctx,830,1150,330,410,12); ol(ctx,'#2a9d8f');  // right stall
}
```
Then add the name to the planner's scene list (`PLN.SCENES`) so Gemini can use it.
