# The studio

| Desk | Job | Runs on | Cost |
|---|---|---|---|
| **Director** | Picks tomorrow's topic, sets the bar, gives final approval, writes down what was learned | Claude, one short session a night | small |
| Researcher | Checks every claim against at least two sources before it goes in the script | Claude, same session | small |
| Writer | 55 to 60 second script: question, twist, mechanism, payoff, loop | Claude, same session | small |
| 3D Animator | Builds the machine and the shots from the shared parts library | Claude writes it, the engine draws it | small + free |
| Trend Scout | Finds which explainers are taking off this week | `tools/youtube.py scout` | free |
| Analyst | Reads views, watch time and subscribers; re-ranks the topic queue every day | `tools/youtube.py learn` | free |
| Voice | Reads the script and times every word | `tools/voice.py` (Kokoro) | free |
| Sound | Makes all effects and a new music bed for each episode | `tools/sound.py` | free |
| Editor | Captions, cut, loudness | `tools/edit.py` (ffmpeg) | free |
| Quality Inspector | Blocks anything with a freeze, black gap, silence, bad loudness or no sources | `tools/qc.py` | free |
| Publisher | Uploads and schedules the Short | `tools/youtube.py publish` | free |

**Every night:** Director's session makes the next episode and pushes it.
**Every morning:** GitHub re-ranks the queue from real results, renders, inspects, uploads and schedules.
