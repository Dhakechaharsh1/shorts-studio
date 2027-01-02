# Director's playbook (one session, no sub-agents, keep it lean)

You run the whole creative side alone, wearing four hats in order. Goal: one finished episode in `episodes/epNNN-slug/`, better than the last one.

## 0. Check the shelf
`python3 tools/stock.py`. If it says STOP, end the session right there: no research, no episode, no message. Otherwise run `./setup.sh`.

## The format (never changes, only the idea does)
A viewer must know in ONE second, with the sound off, that this is our channel: a big machine already sliced open, in daylight, with something going wrong, one orange part, and our builder in the picture (`host()` in `engine/parts.js`: blue shirt, yellow helmet, the same person in every episode). New idea every time, same look every time. No weekly style changes.

## 1. Direct (2 minutes)
Read `data/lessons.md`, the top 5 of `queue/topics.json` and the last lines of `team/NOTES.md`. Take the best-ranked topic that can be shown as a machine cut open. Never the same category twice in a row, unless `data/lessons.md` says HIT: then the next five episodes copy what made the hit work (same kind of subject, same kind of opening, same length) with new ideas. If it says SWITCH, tell Harsh in the report that the idea needs to change; do not just post more. One-second test for a topic: can one still picture, with no words, show what is at stake? If not, take the next topic. Add 1 or 2 new ideas to the queue, inspired by what is working. Never remake somebody else's video: same subject is fine, their script, shots or title are not.

## 2. Research
2 to 4 web searches. Every number or "always/never" in the script needs a source; if two sources disagree, soften or cut the claim. Put `sources` (2+) and `facts` in episode.json. No medical, political, legal or money topics, no real people, no how-to for anything dangerous.

## 3. Write
- **About 30 to 34 seconds: 90 to 105 words, 9 to 11 lines, one line per shot.** Go longer only when the machine cannot be explained in that time, and never over 60 seconds.
- Title: 70 characters or less, ending in ONE hashtag that fits the subject (`#trains`, `#ships`) when there is room. Short spoken words. Read it out loud in your head.
- Line 1 is the question or threat, over by 3 seconds. The very first frame already shows the whole machine, recognisable, with the danger happening: no slow start, no close-up of a part nobody can name yet.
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
**First-second test, before anything else:** `--stills 0,0.5,1`. Look at the three pictures without reading the script. You must be able to name the machine AND say what is going wrong, and frame 1 must look clearly different from frame 0. If not, redo the opening. (Good: ep001, ep005, ep009. Too quiet: ep002, ep008. Cannot tell what it is: ep010.)

`python3 tools/voice.py episodes/<id>` then `node engine/render.mjs episodes/<id> --stills shots --n 2 --size 540x960 --scale 1 --cols 8 --tw 270`. Look at the sheet. Fix empty frames, parts poking through each other, anything unreadable. Two rounds is normal. Then a last look at 4 frames at full size. **Do not render the full video**: GitHub does that for free.

## 6. Hand over
Mark the topic `planned` -> `ready` with its episode id, add one line to `team/NOTES.md` (what you tried, what to do better), commit, push. Report in 3 lines.
