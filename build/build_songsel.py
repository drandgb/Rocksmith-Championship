# The Songs Played sheet (in the Song Selection List spreadsheet), by week: refreshes songsel_byweek.json so the
# scoreboard checks can compare the scoreboard's song names with it.
# Reads the sheet's public CSV export; if it can't be read (for example the spreadsheet isn't shared for viewing),
# the last copy in build/data/cache (or the original snapshot) is used and the page says how old it is.
import urllib.parse
import csv, io, json, os, re, urllib.request, datetime
SSL_ID = os.environ.get("SSL_ID", "1HzgY90kLwyGqzJ-R64v8lmpeQMMhhxwGwUlenepIgms")
url = f"https://docs.google.com/spreadsheets/d/{SSL_ID}/gviz/tq?tqx=out:csv&sheet=Songs%20Played"
cached = "cache/songsel_byweek.json"
base = json.load(open(cached if os.path.exists(cached) else "songsel_byweek.json"))
info = {"live": False, "from": None}
try:
    text = urllib.request.urlopen(url, timeout=60).read().decode("utf-8")
    if text.lstrip().startswith("<"): raise ValueError("not shared (got a sign-in page)")
    rows = list(csv.reader(io.StringIO(text)))
    fresh = {}
    for r in rows:
        if len(r) < 2: continue
        m = re.fullmatch(r"\s*(\d+)(?:\.0+)?\s*", r[0] or "")
        if not m or not r[1].strip(): continue
        fresh.setdefault(str(int(m.group(1))), []).append(r[1].strip())
    if len(fresh) < 100: raise ValueError(f"only {len(fresh)} weeks found")
    base = fresh
    info = {"live": True, "from": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="minutes")}
    print(f"songsel: read Songs Played, {len(fresh)} weeks")
except Exception as e:
    prev = json.load(open("cache/songsel_info.json")) if os.path.exists("cache/songsel_info.json") else {}
    info = {"live": False, "from": prev.get("from")}
    print("songsel: couldn't read Songs Played, using the saved copy:", e)
json.dump(base, open("songsel_byweek.json", "w"))
json.dump(base, open(cached, "w"))
json.dump({**info, "last": max(map(int, base))}, open("cache/songsel_info.json", "w"))

# Tunings: the Song Selection List tab has Tuning Lead / Tuning Rhythm / Tuning Bass columns (P, Q, R). Songs leave that tab
# once they're played, so every tuning ever read is kept in the cache (a song's newest reading wins), and the other tabs that
# have Tuning columns are read too. For each song (artist - title) the most recently added row with a tuning wins.
# Written to tunings.json for the page; if nothing can be read, the saved copy is used.
def _key(s): return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()
tcache = "cache/tunings.json"
tunings = json.load(open(tcache)) if os.path.exists(tcache) else {}
TUNE_TABS = ["Song Selection List", "SSL - Played", "SSL - spare arrangements", "Xmas Song Selection List", "Only Bass Songs", "Only Guitar Songs", "Extra  Base"]
def read_tunings(tab):
    turl = f"https://docs.google.com/spreadsheets/d/{SSL_ID}/gviz/tq?tqx=out:csv&headers=0&sheet={urllib.parse.quote(tab)}"
    text = urllib.request.urlopen(turl, timeout=60).read().decode("utf-8")
    if text.lstrip().startswith("<"): raise ValueError("not shared (got a sign-in page)")
    rows = list(csv.reader(io.StringIO(text)))
    hdr = next((i for i, r in enumerate(rows[:8]) if any("tuning" in (c or "").lower() or "tunig" in (c or "").lower() for c in r)), None)
    if hdr is None: return {}
    h = [(c or "").lower() for c in rows[hdr]]
    col = lambda *names: next((i for i, c in enumerate(h) if any(n in c for n in names)), None)
    ca, ct, cd = col("artist"), col("title"), col("date added")
    cl, cr, cb = col("tuning lead", "tunig lead"), col("tuning rhythm", "tunig rhythm"), col("tunig bass", "tuning bass")
    fresh = {}
    for n, r in enumerate(rows[hdr + 1:]):
        g = lambda i: (r[i].strip() if i is not None and i < len(r) else "")
        a, t = g(ca), g(ct)
        tl = [g(cl), g(cr), g(cb)]
        if not a or not t or not any(tl): continue
        k = _key(f"{a} - {t}")
        when = (g(cd), n)
        if k not in fresh or when >= fresh[k][0]: fresh[k] = (when, tl)
    return {k: v[1] for k, v in fresh.items()}
# the NewWeek tab (and its saved copies) lists each week's songs per path with their tuning: a block per path whose first
# cell is "Lead", "Rhythm" or "Bass", then one row per class: Artist, Song Title (or "Artist - Song Title"), Rating, Tuning
NEWWEEK_TABS = ["NewWeek", "Bak_NewWeek", "Backup of NewWeek 20241025"]
def read_newweek(tab):
    turl = f"https://docs.google.com/spreadsheets/d/{SSL_ID}/gviz/tq?tqx=out:csv&headers=0&sheet={urllib.parse.quote(tab)}"
    text = urllib.request.urlopen(turl, timeout=60).read().decode("utf-8")
    if text.lstrip().startswith("<"): raise ValueError("not shared (got a sign-in page)")
    return newweek_rows(list(csv.reader(io.StringIO(text))))
def newweek_rows(rows):
    out, path, cols = {}, None, None
    for r in rows:
        c = [(x or "").strip() for x in r]
        low = [x.lower() for x in c]
        p = next((i for i, x in enumerate(low[:3]) if x in ("lead", "rhythm", "bass")), None)
        if p is not None:
            path = ["lead", "rhythm", "bass"].index(low[p])
            if "tuning" in low: cols = {"a": next((i for i, x in enumerate(low) if x.startswith("artist")), None),
                                        "t": next((i for i, x in enumerate(low) if x == "song title"), None),
                                        "u": low.index("tuning")}
            continue
        if path is None or not cols: continue
        g = lambda i: c[i] if i is not None and i < len(c) else ""
        tu = g(cols["u"])
        if not tu or tu.lower() in ("none", "tuning"): continue
        a, t = g(cols["a"]), g(cols["t"])
        if cols["t"] is None and " - " in a: a, t = a.split(" - ", 1)
        if not a or not t: continue
        out.setdefault(_key(f"{a} - {t}"), ["", "", ""])[path] = tu
    return out
read_any = False
for tab in NEWWEEK_TABS[::-1]:   # the live NewWeek tab last, so its readings win
    try:
        got = read_newweek(tab); read_any = True
        for k, v in got.items():
            old = tunings.get(k, ["", "", ""])
            tunings[k] = [v[i] or old[i] for i in range(3)]
        print(f"songsel: {len(got)} songs with tunings in {tab}")
    except Exception as e:
        print(f"songsel: couldn't read tunings from {tab}:", e)
for tab in reversed(TUNE_TABS):   # the main tab last, so its readings win
    try:
        got = read_tunings(tab); read_any = True
        for k, v in got.items():   # keep what an earlier reading knew for a path this one leaves blank
            old = tunings.get(k, ["", "", ""])
            tunings[k] = [v[i] or old[i] for i in range(3)]
        print(f"songsel: {len(got)} songs with tunings in {tab}")
    except Exception as e:
        print(f"songsel: couldn't read tunings from {tab}:", e)
if read_any:
    json.dump(tunings, open(tcache, "w"))
print(f"songsel: {len(tunings)} songs with tunings in all")
json.dump(tunings, open("tunings.json", "w"))

# Week Maker (Host tab area of the profile): the songs on the Song Selection List tab with their tab author and difficulty
# ratings, for proposing a week. Only artist, title, author, the Lead/Rhythm/Bass ratings (the first rating, averaged with the
# second tester's when there is one), the date added, the initial tester and the download link (as written in the sheet, for
# pasting into the NewWeek tab; it's never opened or checked) are kept. Written to weekmaker.json; the saved copy is used if it can't be read.
WM_GID = os.environ.get("SSL_WM_GID", "783523676")
wcache = "cache/weekmaker.json"
# "?": the arrangement exists but hasn't been tested yet (no rating from either tester); a song with one is left out of Week Maker
def _untested(*vals):
    return _rating(*vals) is None and any("?" in (v or "") for v in vals)
# a rating from either tester means the arrangement exists, even if the other tester marked it X (X only counts when nobody rated it)
def _rating(*vals):
    nums = []
    for v in vals:
        v = (v or "").strip().replace(",", ".")
        m = re.fullmatch(r"(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)", v)
        if m: nums.append((float(m.group(1)) + float(m.group(2))) / 2); continue
        if re.fullmatch(r"\d+(?:\.\d+)?", v): nums.append(float(v))
    if not nums: return None
    r = sum(nums) / len(nums)
    return min(10.0, max(1.0, round(r * 2) / 2))
try:
    wurl = f"https://docs.google.com/spreadsheets/d/{SSL_ID}/export?format=csv&gid={WM_GID}"
    text = urllib.request.urlopen(wurl, timeout=60).read().decode("utf-8")
    if text.lstrip().startswith("<"): raise ValueError("not shared (got a sign-in page)")
    rows = list(csv.reader(io.StringIO(text)))
    hdr = next(i for i, r in enumerate(rows[:6]) if len(r) > 2 and r[1].strip().lower() == "artist" and r[2].strip().lower() == "title")
    h = [(c or "").strip().lower() for c in rows[hdr]]
    ca = next((i for i, c in enumerate(h) if "charter" in c or "author" in c), None)
    cd = next((i for i, c in enumerate(h) if "date added" in c), None)
    cc = next((i for i, c in enumerate(h) if "comment" in c and "extra" not in c and "additional" not in c), None)
    ec = next((i for i, c in enumerate(h) if "comment" in c and ("additional" in c or "extra" in c)), None)   # Additional comments (column M): other testers' comments
    cm = lambda g: "\n".join(x for x in (g(cc), g(ec)) if x)   # a song's comments: Comment, then Extra comments
    tcols = [next((i for i, c in enumerate(h) if c.startswith("tun") and pn in c), None) for pn in ("lead", "rhythm", "bass")]   # Tuning Lead / Rhythm / Bass (P–R)
    songs, test = [], []
    for ri, r in enumerate(rows[hdr + 1:], start=hdr + 2):
        g = lambda i: (r[i].strip() if i is not None and i < len(r) else "")
        a, t = g(1), g(2)
        if not a or not t: continue
        rt = [_rating(g(4 + p), g(8 + p)) for p in range(3)]
        if not any(x is not None for x in rt): continue
        q = [p for p in range(3) if _untested(g(4 + p), g(8 + p))]
        if q:   # an arrangement still untested ("?"): not suggested, but kept for the Week Maker's Needs testing list,
            # with which arrangements are "?", the song's row in the sheet (for the link straight to it), each tester's boxes as
            # written (E, F, G and I, J, K: which ones a host can still fill) and the comments
            test.append([a, t, g(ca), rt, g(cd), g(0), g(3), g(11), q, ri, [g(4), g(5), g(6), g(8), g(9), g(10)] + [g(c) for c in tcols], cm(g)]); continue
        songs.append([a, t, g(ca), rt, g(cd), g(0), g(3), g(11), cm(g), ri, [g(4), g(5), g(6), g(8), g(9), g(10)] + [g(c) for c in tcols]])   # (then its row in the sheet and each tester's boxes, for Edit entry)   # (the last item: the song's comments in the sheet)   # (the last item: the second tester, when there is one)   # ... the initial tester (for the rating confidence) and the download link as written in the sheet
    if len(songs) < 50: raise ValueError(f"only {len(songs)} songs found")
    # songs already played (the Songs Played tab), for the option to fill empty bonus spots with songs played over a year ago:
    # [song, [Lead, Rhythm, Bass ratings, each from the latest row that has it], download link id, last week played, the row of that
    # last week in the tab (for the 📄 Played pill)]. Songs marked as turned into official DLC are left out.
    old = {}
    try:
        purl = f"https://docs.google.com/spreadsheets/d/{SSL_ID}/gviz/tq?tqx=out:csv&headers=0&sheet=Songs%20Played"
        prow = list(csv.reader(io.StringIO(urllib.request.urlopen(purl, timeout=60).read().decode("utf-8"))))
        num = lambda v: (float(v) if re.fullmatch(r"\d+(?:\.\d+)?", (v or "").strip()) else None)
        for ri, r in enumerate(prow, start=1):   # (headers=0: every row comes through, so ri is the sheet's row number)
            g = lambda i: (r[i].strip() if i < len(r) else "")
            m = re.fullmatch(r"(\d+)(?:\.0+)?", g(0))
            if not m or not g(1) or g(35).upper().startswith("Y"): continue
            w, song = int(m.group(1)), g(1)
            rt = [num(g(3)), num(g(5)), num(g(7))]
            lk = re.search(r"/cdlc/(\d+)", g(9))
            k = re.sub(r"[^a-z0-9]+", " ", song.lower()).strip()
            o = old.setdefault(k, [song, [None, None, None], None, 0, 0, [0, 0, 0]])   # (the last item: which week each rating is from)
            for p in range(3):
                if rt[p] is not None and w >= o[5][p]: o[1][p], o[5][p] = rt[p], w
            if lk and (o[2] is None or w >= o[3]): o[2] = int(lk.group(1))
            if w >= o[3]: o[0], o[3], o[4] = song, w, ri
        old = [v[:5] for v in old.values() if any(x is not None for x in v[1])]
        print(f"songsel: {len(old)} played songs for the Week Maker" + (f" (e.g. {old[-1][0]}: Week {old[-1][3]}, row {old[-1][4]})" if old else ""))
    except Exception as e:
        print("songsel: couldn't read Songs Played for the Week Maker:", e); old = []
    # the SSL - Played tab (Song Selection List rows moved there once played): each song's row, for the 📄 Played pill
    # {song key: row}. The header row is the one with Artist / Title in B and C, so it still works once a row is added above it.
    # Also its songs for God of… ([artist, title, charter, ratings (each path from both testers' boxes), link, submitter, second
    # tester, row, last week played, tunings]), leaving out ones whose CDLC can't be found.
    sslplayed, played = {}, []
    try:
        qurl = f"https://docs.google.com/spreadsheets/d/{SSL_ID}/export?format=csv&gid=2034139858"
        qtext = urllib.request.urlopen(qurl, timeout=60).read().decode("utf-8")
        if qtext.lstrip().startswith("<"): raise ValueError("not shared (got a sign-in page)")
        qrows = list(csv.reader(io.StringIO(qtext)))
        qh = next(i for i, r in enumerate(qrows[:6]) if len(r) > 2 and r[1].strip().lower() == "artist" and r[2].strip().lower() == "title")
        for ri, r in enumerate(qrows[qh + 1:], start=qh + 2):
            a, t = (r[1].strip() if len(r) > 1 else ""), (r[2].strip() if len(r) > 2 else "")
            if a and t: sslplayed[re.sub(r"[^a-z0-9]+", " ", f"{a} - {t}".lower()).strip()] = ri   # (the latest row wins)
            q = lambda i: (r[i].strip() if i < len(r) else "")
            if not a or not t or re.search(r"cdlc not found", q(7) + " " + q(12), re.I): continue
            rt = [_rating(q(4 + p), q(8 + p)) for p in range(3)]
            if not any(x is not None for x in rt): continue
            lw = int(q(20)) if re.fullmatch(r"\d+", q(20)) else max([int(x) for x in re.findall(r"\d+", q(19))] or [0])
            played.append([a, t, q(18), rt, q(3), q(0), q(11), ri, lw, [q(15), q(16), q(17)]])
        print(f"songsel: {len(sslplayed)} songs in SSL - Played, {len(played)} rated")
    except Exception as e:
        print("songsel: couldn't read SSL - Played:", e)
        try: sslplayed, played = (json.load(open(wcache)) or {}).get("sslplayed", {}), (json.load(open(wcache)) or {}).get("played", [])
        except Exception: sslplayed, played = {}, []
    # spare arrangements (the "SSL - spare arrangements" tab): songs already played on some paths, whose other arrangements are
    # still free. A path marked "w386" was used in week 386 and isn't needed again; a rated path is free to use, even when the song
    # was played within the last year. A used path is free again once that week is over a year ago (the page decides, by the
    # current week), with its rating from the second tester's box or else its latest rating in Songs Played. [artist, title, tab
    # author, ratings (None for used paths), date added, selected by, link, tester, comment, row, the week each path was used
    # (0 = not used), the used paths' ratings, each tester's boxes and the tunings (for Edit entry)]
    spare = []
    try:
        surl = f"https://docs.google.com/spreadsheets/d/{SSL_ID}/gviz/tq?tqx=out:csv&headers=0&sheet={urllib.parse.quote('SSL - spare arrangements')}"
        stext = urllib.request.urlopen(surl, timeout=60).read().decode("utf-8")
        if stext.lstrip().startswith("<"): raise ValueError("not shared (got a sign-in page)")
        srows = list(csv.reader(io.StringIO(stext)))
        sh = next(i for i, r in enumerate(srows[:6]) if len(r) > 2 and r[1].strip().lower() == "artist" and r[2].strip().lower() == "title")
        hh = [(c or "").strip().lower() for c in srows[sh]]
        sau = next((i for i, c in enumerate(hh) if "charter" in c or "author" in c), 18)   # (the tab author column has no header: column S)
        stc = [next((i for i, c in enumerate(hh) if c.startswith("tun") and pn in c), None) for pn in ("lead", "rhythm", "bass")]   # Tuning Lead / Rhythm / Bass
        scc = next((i for i, c in enumerate(hh) if "comment" in c and "extra" not in c and "additional" not in c), 7)
        sec = next((i for i, c in enumerate(hh) if "comment" in c and ("additional" in c or "extra" in c)), None)
        seen, oldr = set(), {re.sub(r"[^a-z0-9]+", " ", o[0].lower()).strip(): o[1] for o in old}
        for ri, r in enumerate(srows[sh + 1:], start=sh + 2):
            g = lambda i: (r[i].strip() if i is not None and i < len(r) else "")
            a, t = g(1), g(2)
            if not a or not t: continue
            k = re.sub(r"[^a-z0-9]+", " ", f"{a} - {t}".lower()).strip()
            if k in seen: continue
            used = [int(m.group(1)) if (m := re.fullmatch(r"[wW]\s*(\d+)", g(4 + p))) else 0 for p in range(3)]
            rt = [None if used[p] else _rating(g(4 + p), g(8 + p)) for p in range(3)]
            ur = [(_rating(g(8 + p)) or (oldr.get(k) or [None, None, None])[p]) if used[p] else None for p in range(3)]
            if not any(used) or not any(x is not None for x in rt + ur): continue
            seen.add(k)
            q = [p for p in range(3) if not used[p] and _untested(g(4 + p), g(8 + p))]
            raw = [g(4), g(5), g(6), g(8), g(9), g(10)] + [g(c) for c in stc]   # each tester's boxes and the tunings, for Edit entry
            scm = "\n".join(x for x in (g(scc), g(sec)) if x)   # its comments: Submission comment, then Additional comments
            if q:   # a free arrangement still untested ("?"): held back like on the main list, into Needs testing, with the
                # tab's used weeks so the page knows it's a spare song (Edit entry writes to the spare tab for it)
                test.append([a, t, g(sau), rt, g(13), g(0), g(3), g(11), q, ri, raw, scm, used, ur]); continue
            spare.append([a, t, g(sau), rt, g(13), g(0), g(3), g(11), scm, ri, used, ur, raw])
        print(f"songsel: {len(spare)} songs with spare arrangements for the Week Maker, {sum(1 for x in test if len(x) > 12)} waiting on a rating")
    except Exception as e:
        print("songsel: couldn't read the spare arrangements for the Week Maker:", e)
        try: spare = (json.load(open(wcache)) or {}).get("spare", [])
        except Exception: spare = []
    wm = {"from": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="minutes"), "songs": songs, "old": old, "test": test, "spare": spare, "sslplayed": sslplayed, "played": played}
    json.dump(wm, open(wcache, "w"))
    print(f"songsel: {len(songs)} songs for the Week Maker, {len(test)} waiting on a rating")
except Exception as e:
    wm = json.load(open(wcache)) if os.path.exists(wcache) else None
    print("songsel: couldn't read the Song Selection List for the Week Maker, using the saved copy:", e)
json.dump(wm, open("weekmaker.json", "w"))

# The newest week whose winners list has been made: the "Generate winners list" script writes "Week N Winners List" in the
# Song Selection List's NewWeekPost tab. Until it has run for a week, the page doesn't call that week final.
# Written to winners_week.txt (the saved copy, or 0 = unknown, if the tab can't be read).
ncache = "cache/winners_week.json"
try:
    nurl = f"https://docs.google.com/spreadsheets/d/{SSL_ID}/gviz/tq?tqx=out:csv&sheet=NewWeekPost"
    text = urllib.request.urlopen(urllib.request.Request(nurl, headers={"User-Agent": "Mozilla/5.0"}), timeout=60).read().decode("utf-8")
    found = [int(m) for m in re.findall(r"Week (\d+) Winners List", text)]
    if not found: raise ValueError("no 'Week N Winners List' header")
    ww = max(found); json.dump(ww, open(ncache, "w")); print("songsel: winners list made for Week", ww)
except Exception as e:
    ww = json.load(open(ncache)) if os.path.exists(ncache) else 0
    print("songsel: couldn't read the winners list header, using the saved copy:", e, ww)
open("winners_week.txt", "w").write(str(ww))
