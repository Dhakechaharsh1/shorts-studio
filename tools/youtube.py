"""Posts finished videos straight to YouTube, for free. Needs three GitHub secrets: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN.
  python tools/youtube.py check     is the right channel connected? (posts nothing)
  python tools/youtube.py post      upload waiting videos; each stays private until its own time, then YouTube makes it public
  python tools/youtube.py stats     write views, likes and comments to data/stats.json
  python tools/youtube.py login     run once on your own computer: sign in and get the refresh token"""
import datetime as dt, json, os, sys, tempfile, urllib.error, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import outbox
CHANNEL = "UCTqFEnK1vqwQlq9_oMcDXvQ"                      # Unseen Parts. Anything else is refused.
API, UP, TOKEN = "https://www.googleapis.com/youtube/v3", "https://www.googleapis.com/upload/youtube/v3", "https://oauth2.googleapis.com/token"
SCOPES = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly"
MAX_PER_RUN = 3

def call(url, data=None, headers=None, method=None, timeout=120):
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, data=data, headers=headers or {}, method=method), timeout=timeout); return r, r.read()
    except urllib.error.HTTPError as e:
        b = e.read().decode("utf8", "replace")
        try: j = json.loads(b); x = j.get("error"); why = x.get("message") if isinstance(x, dict) else f"{x}: {j.get('error_description', '')}"
        except ValueError: why = b[:200]
        raise SystemExit(f"YouTube said no ({e.code}): {why}")

def token():
    v = {k: os.environ.get("YT_" + k.upper(), "").strip() for k in ("client_id", "client_secret", "refresh_token")}
    if not all(v.values()): raise SystemExit("missing keys: " + ", ".join("YT_" + k.upper() for k, x in v.items() if not x))
    return json.loads(call(TOKEN, urllib.parse.urlencode({**v, "grant_type": "refresh_token"}).encode())[1])["access_token"]

def get(tok, path, **q): return json.loads(call(f"{API}/{path}?{urllib.parse.urlencode(q)}", headers={"Authorization": "Bearer " + tok})[1])

def channel(tok):
    it = get(tok, "channels", part="snippet,contentDetails", mine="true").get("items", [])
    if [c["id"] for c in it] != [CHANNEL]: raise SystemExit(f"wrong channel connected ({', '.join(c['snippet']['title'] for c in it) or 'none'}). Sign in again and pick Unseen Parts.")
    return it[0]

def uploads(tok, ch):                                     # newest 50 on the channel, scheduled ones too: {title: video id}
    try: it = get(tok, "playlistItems", part="snippet", playlistId=ch["contentDetails"]["relatedPlaylists"]["uploads"], maxResults=50).get("items", [])
    except SystemExit as e:
        if "404" in str(e): return {}                     # a channel with no videos yet has no list
        raise
    return {i["snippet"]["title"]: i["snippet"]["resourceId"]["videoId"] for i in it}

def upload(tok, b, live):
    ep = json.load(open(f"episodes/{b['id']}/episode.json")); at = dt.datetime.fromisoformat(live).astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    meta = {"snippet": {"title": b["title"], "description": b["text"], "tags": ep.get("tags", []), "categoryId": b["youtube_category_id"], "defaultLanguage": "en"},
            "status": {"privacyStatus": "private", "publishAt": at, "selfDeclaredMadeForKids": False, "embeddable": True}}
    with tempfile.NamedTemporaryFile(suffix=".mp4") as f:
        f.write(call(b["url"], timeout=600)[1]); f.flush(); n = os.path.getsize(f.name)
        if n < 1_000_000: raise SystemExit(f"{b['id']}: the video file looks broken ({n} bytes)")
        r, _ = call(f"{UP}/videos?uploadType=resumable&part=snippet,status", json.dumps(meta).encode(), {"Authorization": "Bearer " + tok, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(n)}, "POST")
        v = json.loads(call(r.headers["Location"], open(f.name, "rb").read(), {"Authorization": "Bearer " + tok, "Content-Type": "video/mp4"}, "PUT", 1800)[1])
    return v["id"]

def post():
    stats()                                               # first learn what is already public, so free days are right
    tok = token(); ch = channel(tok); there = uploads(tok, ch); box = outbox.load(); w = [b for b in box if not b["buffer_post_id"]]
    if not w: return print("nothing waiting")
    soon = dt.datetime.now(dt.timezone.utc) + dt.timedelta(minutes=30); fixed = lambda b: b["live_at"] and dt.datetime.fromisoformat(b["live_at"]) > soon      # a video that already has a time keeps it
    free = iter(outbox.slots({x["live_at"] for x in box if x["live_at"]}, sum(not fixed(b) for b in w)))
    for b, live in [(b, b["live_at"] if fixed(b) else next(free)) for b in w][:MAX_PER_RUN]:
        v = there.get(b["title"]); print(b["id"], "is already on the channel, not posting it twice" if v else "uploading...", flush=True)
        outbox.main(["mark", b["id"], "yt:" + (v or upload(tok, b, live)), live])

def stats():
    tok = token(); there = uploads(tok, channel(tok)); ids = {there[b["title"]]: b["id"] for b in outbox.load() if b["title"] in there}
    if not ids: return print("no videos to count yet")
    out = {}
    items = get(tok, "videos", part="snippet,statistics,status", id=",".join(ids)).get("items", [])
    for v in items:
        if v["status"]["privacyStatus"] == "public": s = v["statistics"]; out[ids[v["id"]]] = {k: int(s[f]) for k, f in (("views", "viewCount"), ("likes", "likeCount"), ("comments", "commentCount")) if f in s}
    box = outbox.load(); now = dt.datetime.now(dt.timezone.utc)      # made public by hand before its time? then remember the real time, so its day is free again
    pub = {ids[v["id"]]: v["snippet"]["publishedAt"] for v in items if v["status"]["privacyStatus"] == "public"}
    for b in box:
        if b["id"] in pub and (not b["live_at"] or dt.datetime.fromisoformat(b["live_at"]) > now): b["live_at"] = dt.datetime.fromisoformat(pub[b["id"]].replace("Z", "+00:00")).astimezone(outbox.TZ).isoformat(); print(b["id"], "is already public")
    outbox.save(box)
    json.dump(out, open("data/stats.json", "w")); print("counted", len(out), "videos")

def login():
    import getpass, http.server, secrets, webbrowser
    cid = input("Client ID: ").strip(); sec = getpass.getpass("Client secret (hidden while you paste): ").strip(); red = "http://127.0.0.1:8765"; state = secrets.token_urlsafe(16); got = {}
    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(s): got.update(urllib.parse.parse_qsl(urllib.parse.urlparse(s.path).query)); s.send_response(200); s.end_headers(); s.wfile.write(b"Done. Go back to the other window.")
        def log_message(s, *a): pass
    srv = http.server.HTTPServer(("127.0.0.1", 8765), H); u = "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode({"client_id": cid, "redirect_uri": red, "response_type": "code", "scope": SCOPES, "access_type": "offline", "prompt": "consent", "state": state})
    print("Opening your browser. If nothing opens, go to:\n" + u); webbrowser.open(u)
    while "code" not in got and "error" not in got: srv.handle_request()
    if got.get("state") != state or "code" not in got: raise SystemExit("sign-in was cancelled: " + got.get("error", "please try again"))
    j = json.loads(call(TOKEN, urllib.parse.urlencode({"client_id": cid, "client_secret": sec, "code": got["code"], "redirect_uri": red, "grant_type": "authorization_code"}).encode())[1])
    channel(j["access_token"]); print("\nRight channel. Save this as the GitHub secret YT_REFRESH_TOKEN and show it to nobody:\n\n" + j["refresh_token"])

if __name__ == "__main__":
    c = sys.argv[1] if len(sys.argv) > 1 else ""
    if c == "check": print("connected to", channel(token())["snippet"]["title"])
    elif c in ("post", "stats", "login"): globals()[c]()
    else: raise SystemExit(__doc__)
