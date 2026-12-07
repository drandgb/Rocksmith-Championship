# Fill the page template with the built data and write ../index.html
import json, datetime, os, hashlib, re
d = datetime.date.fromisoformat(os.environ["BUILD_DATE"]) if os.environ.get("BUILD_DATE") else datetime.date.today()
sb = json.load(open("scores.json"))
t = open("template.html").read()
h = lambda b: hashlib.md5(b).hexdigest()[:10]   # fingerprints the refresh bar uses to say "new scores" or "site update"
cv = h(t.encode() + open("render.py", "rb").read()); sc = h(json.dumps([sb["names"], sb["weeks"]], sort_keys=True).encode())   # only the scores (the rest of scores.json, like the score-check times, changes every run)
for key, f in [("__WEEKS__", "weeks.json"), ("__PLAYERS__", "players.json"), ("__PARTS__", "parts.json"),
               ("__SCORES__", "scores.json"), ("__WINS__", "wins.json"), ("__SONGS_OLD__", "songs_old.json"), ("__RANKINGS__", "rankings.json"), ("__OFFICIAL__", "official.json")]:
    assert t.count(key) == 1, f"{key} must appear exactly once in template.html (found {t.count(key)}): another placeholder shares its name"
    data = open(f).read()
    if key == "__SONGS_OLD__":   # songs of the weeks that have no scoreboard on the site; a week with one is read from it instead
        data = json.dumps([r for r in json.loads(data) if not sb["weeks"].get(str(r[0]))], separators=(",", ":"))
    t = t.replace(key, data)
# "Site last updated" / "Scores last updated": kept from the previous page until the page code (cv) or the scores (sc) change
out = os.environ.get("OUT", "../../index.html")
now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
prev = open(out).read() if os.path.exists(out) else ""
# medal leaders (ml_pre.json, counted by a first build of the page): the highlights and This Week parts stay in the page,
# the leader lists (win, player, host) go in medal_leaders.json next to it, loaded when something shows them
ml_inline, ml_v = "null", ""
if os.path.exists("ml_pre.json"):
    ml = json.load(open("ml_pre.json"))
    if isinstance(ml, dict):
        lists = {k: ml.pop(k) for k in ("win", "player", "host") if k in ml}
        ml_inline = json.dumps(ml, separators=(",", ":")).replace("<", "\\u003c")
        if lists:
            body = json.dumps(lists, separators=(",", ":")).encode()
            ml_v = h(body); open(os.path.join(os.path.dirname(out) or ".", "medal_leaders.json"), "wb").write(body)
# the Week Maker's data goes in its own file next to the page, loaded only by hosts; the page gets its fingerprint
wm_v = ""
if os.path.exists("weekmaker.json"):
    wm = open("weekmaker.json", "rb").read()
    if wm.strip() not in (b"", b"null"):
        wm_v = h(wm); open(os.path.join(os.path.dirname(out) or ".", "weekmaker.json"), "wb").write(wm)
pm = lambda pat: (re.search(pat, prev) or [None, ""])[1]
p_sc, p_cv, p_built = pm(r'data-sc="([^"]*)"'), pm(r'data-cv="([^"]*)"'), pm(r'id="builtat" data-iso="([^"]*)"')
site_iso = now if p_cv != cv else (pm(r'id="siteat" data-iso="([^"]*)"') or p_built or now)
scores_iso = now if p_sc != sc else (pm(r'id="scoresat" data-iso="([^"]*)"') or p_built or now)
day = lambda iso: (lambda x: f"{x:%B} {x.day}, {x.year}")(datetime.datetime.fromisoformat(iso))
t = (t.replace("__SITE_ISO__", site_iso).replace("__SITE_DAY__", day(site_iso))
      .replace("__SCORES_ISO__", scores_iso).replace("__SCORES_DAY__", day(scores_iso))
      .replace("__BUILT__", f"{d:%B} {d.day}, {d.year}")
      .replace("__SCHASH__", sc).replace("__CODEHASH__", cv)
      .replace("__BUILT_ISO__", now)
      .replace("__SHEET_EDITED__", (json.load(open("cache/sheet_edited.json")) if os.path.exists("cache/sheet_edited.json") else ""))
      .replace("__TUNINGS__", open("tunings.json").read() if os.path.exists("tunings.json") else "{}")
      .replace("__WMVER__", wm_v)
      .replace("__YEAREND__", open("yearend.json").read() if os.path.exists("yearend.json") else "[]")
      .replace("__PLNEW__", open("plist_new.json").read() if os.path.exists("plist_new.json") else "{}")
      .replace("__PLMISS__", open("plist_miss.json").read() if os.path.exists("plist_miss.json") else "[]")
      .replace("__LEVEL__", open("level.json").read() if os.path.exists("level.json") else "null")
      .replace("__DATAWEEK__", open("data_week.txt").read().strip())
      .replace("__WINWEEK__", open("winners_week.txt").read().strip() if os.path.exists("winners_week.txt") else "0")
      .replace("__SBMAX__", str(max(map(int, sb["weeks"]))))
      .replace("__SBMIN__", str(min(map(int, sb["weeks"]))))
      # medal leaders worked out by a first build of the page in headless Chrome (build.sh); null if that step was skipped
      .replace("__MLPRE__", ml_inline).replace("__MLLEADV__", ml_v))
left = sorted(set(re.findall(r"__[A-Z][A-Z0-9_]*__", t)))
assert not left, f"placeholders left unfilled in the page: {', '.join(left)}"
open(out, "w").write(t)
print("wrote", out, f"({len(t)//1024} KB)")
