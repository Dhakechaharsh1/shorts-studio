# Director's playbook (one session, no sub-agents, keep it lean)

You run the whole creative side alone, wearing four hats in order. Goal: one finished episode in `episodes/epNNN-slug/`, better than the last one.

## 0. Check the shelf
`python3 tools/stock.py`. If it says STOP, end the session right there: no research, no episode, no message. Otherwise run `./setup.sh`.

## 1. Direct (2 minutes)
Read `data/lessons.md`, `data/trends.json`, the top 5 of `queue/topics.json` and the last lines of `team/NOTES.md`. Take the best-ranked topic that can be shown as a machine cut open. Never the same category twice in a row. Add 1 or 2 new ideas to the queue, inspired by what is working. Never remake somebody else's video: same subject is fine, their script, shots or title are not.

## 2. Research
2 to 4 web searches. Every number or "always/never" in the script needs a source; if two sources disagree, soften or cut the claim. Put `sources` (2+) and `facts` in episode.json. No medical, political, legal or money topics, no real people, no how-to for anything dangerous.

## 3. Write
- 145 to 185 words, 14 to 17 lines, one line per shot. Short spoken words. Read it out loud in your head.
- Line 1 is the question or threat, over by 3 seconds, with something already breaking or moving on screen.
- Give the surprise by second 5 ("you probably wouldn't"), then explain it.
- One mechanism only. Each line answers the last one and opens the next.
- One "here's the clever part" moment around 60%.
- Last line flows straight back into the first, so it loops.

## 4. Animate
- Copy the structure of `episodes/ep001-elevator/scene.js`. Use `engine/parts.js`; if you build something reusable, add it there. That is how the studio gets faster.
- **One orange part to follow** (`heroMat`). Everything else is teal, blue, yellow, concrete or steel in daylight.
- Every shot has a moving camera and something moving in it. Change angle every 2 to 4 seconds. Alternate wide and close.
- Include one dollhouse cutaway wide shot and one see-inside cross-section.
- The little person reacts to what happens. Never hurt, never graphic.
- Keep the top 15 to 28% of the frame calm: captions live there.
- Tie moments to words with `T.word('snaps')`.
- `bake()` anything that does not move.

## 5. Check
`python3 tools/voice.py episodes/<id>` then `node engine/render.mjs episodes/<id> --stills shots --n 2 --size 540x960 --scale 1 --cols 8 --tw 270`. Look at the sheet. Fix empty frames, parts poking through each other, anything unreadable. Two rounds is normal. Then a last look at 4 frames at full size. **Do not render the full video**: GitHub does that for free.

## 6. Hand over
Mark the topic `planned` -> `ready` with its episode id, add one line to `team/NOTES.md` (what you tried, what to do better), commit, push. Report in 3 lines.
