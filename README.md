# Shorts Studio
A 3D explainer channel that runs itself. One question, one machine, one orange part to follow.

`./make.sh ep001-elevator` runs the full line: voice, animation, sound, edit, quality check.
The team is in `team/TEAM.md`. The nightly playbook is `team/DIRECTOR.md`. Settings (videos per day, publish times, public or private) are in `config.json`.

## How a video gets to YouTube
1. The director writes a new episode at night and pushes it here.
2. GitHub makes the video, checks it, and puts it in *Releases* (free).
3. The director schedules it in Buffer, which posts it to the Unseen Parts YouTube channel at the time in `config.json`.
4. Buffer's view counts go into `data/stats.json`; `tools/learn.py` re-ranks the next topics.

No API keys anywhere. To stop: pause the "Shorts Studio nightly director" scheduled task in Claude.
