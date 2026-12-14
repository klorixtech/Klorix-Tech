# 05 · Gemini Prompts & Scene Plan
Code: `code/planner.js` → global `PLN`. All prompts are inside the code; **use them as they are**.

| Step | Prompt | Output |
|---|---|---|
| Voiceover | `PLN.scriptPrompt({mode,topic,seconds,page})` | `{title,lines[],caption,hashtags[]}` (compare mode also returns `left` and `right`) |
| Scene plan | `PLN.planPrompt({mode,lines,meta})` | Plan JSON (below) |
| Validate | `PLN.sanitize(plan,lines,mode)` | Always valid; unknown values are replaced with defaults |
| Fallback | `PLN.autoPlan(lines,mode,meta)` | Plan without AI |
| API call | `PLN.gemini(key,model,parts,json)` | Uses `responseMimeType: application/json`, retries on 429/5xx, skips "thought" parts |

## Story plan schema
```json
{"mode":"story","title":"দেরি",
 "characters":[{"id":"r","name":"রাফি","look":"man","shirt":"#3d7be0"},{"id":"o","look":"old_man"}],
 "lines":[{"scene":"street","camera":"wide|medium|close|zoom_in","focus":"r","label":"","sign":"","emoji":"",
   "actors":[{"id":"r","pos":"left|center|right","gesture":"stand|talk|explain|point|point_up|wave|think|celebrate|thumbs_up|count|shock|namaste|sit|sit_talk|walk_in|walk_out|walk",
              "expr":"neutral|happy|laugh|surprised|sad|angry|thinking|worried|confident","speaking":false,"turn":0.3,"prop":"desk|"}]}]}
```
## Directing rules (they are in the prompt; enforce them in validation too)
- `lines.length` must equal the number of script lines. At most 2 actors per line.
- `speaking:true` only for the character whose quoted dialogue is in the line; narration moves no mouths.
- Shots: `close` for emotion or surprise, `wide` when a new place starts, `medium` for normal talk, `zoom_in` for build-up.
- The scene changes only when the place changes. Characters keep their position and look.
- The last moral line uses `endcard`.
- Give each character a different shirt colour.

## Good voiceover (what the prompt asks for)
- 30–60 s means about 12–23 short sentences.
- A hook in the first line.
- Story structure: problem → choice → twist → one-line moral.
- Simple spoken Bangla, with dialogue in quotes.
