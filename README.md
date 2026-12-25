# Shorts Studio
A 3D explainer channel that runs itself. One question, one machine, one orange part to follow.

`./make.sh ep001-elevator` runs the full line: voice, animation, sound, edit, quality check.
The team is in `team/TEAM.md`. The nightly playbook is `team/DIRECTOR.md`. Settings (videos per day, publish times, public or private) are in `config.json`.

## Connect YouTube (about 15 minutes, once)
1. **Google Cloud** (console.cloud.google.com, signed in as the channel owner): create a project, then under *APIs & Services > Library* enable **YouTube Data API v3** and **YouTube Analytics API**.
2. *Google Auth Platform*: set up the app as **External**, then under *Audience* press **Publish app** so it says **In production**. If it stays in "Testing", the connection dies every 7 days.
3. *Clients > Create client > Web application*. Add the redirect address `https://developers.google.com/oauthplayground`. Keep the client ID and secret open.
4. Go to `https://developers.google.com/oauthplayground`, press the gear, tick **Use your own OAuth credentials**, paste both. In the scope box paste:
   `https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly`
   Press **Authorize**, choose the channel. Google shows "hasn't verified this app": that is your own app, choose *Advanced > continue*. Press **Exchange authorization code for tokens** and copy the **refresh token**.
5. In this GitHub repo: *Settings > Secrets and variables > Actions > New repository secret*. Add `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`. Never put these in a file or a chat.
6. *Actions > Daily Short > Run workflow*, privacy **private**. Check the private video in YouTube Studio, then delete it there (tests are not counted, so the episode still goes out publicly on its day). After that the daily run publishes on its own.

To stop everything: *Actions > Daily Short > ... > Disable workflow*.
