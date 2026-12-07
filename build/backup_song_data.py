# Backup of what players add to the songs: every rating (player, week, path, slot, song, rating, when, and whether the
# player gave it themselves), every song tag and every tuning, plus the approved claims, read from the database's public
# views (no emails, no login ids). Enough to put them all back: each player is matched to their account again through
# the claims.
#   python3 backup_song_data.py out.json
# Fails (so GitHub emails) if the database can't be read or has no ratings.
import datetime, json, os, re, sys, urllib.request

here = os.path.dirname(os.path.abspath(__file__))
early = open(os.path.join(here, "page", "early.js"), encoding="utf-8").read()
url = re.search(r'SUPA_URL="([^"]+)"', early).group(1)
key = re.search(r'SUPA_KEY="([^"]+)"', early).group(1)   # the site's public key


def read(view, select, order):
    rows, start = [], 0
    while True:   # the database returns at most 1000 rows at a time
        req = urllib.request.Request(f"{url}/rest/v1/{view}?select={select}&order={order}",
                                     headers={"apikey": key, "Authorization": f"Bearer {key}", "Range": f"{start}-{start + 999}"})
        part = json.load(urllib.request.urlopen(req, timeout=60))
        rows += part
        if len(part) < 1000: return rows
        start += 1000


ratings = read("votes_public", "player,week,path,slot,song,rating,updated_at,hidden,own", "week,path,slot,player")
tags = read("song_tags_public", "id,song,path,tag,player,created_at", "id")
tunings = read("song_tunings", "song,path,tuning,capo,set_by,updated_at", "song,path")
claims = [c for c in read("claims_public", "player,status,created_at", "player") if c.get("status") == "approved"]
if not ratings:
    sys.exit("song data backup: the database returned no ratings, so nothing was saved")
out = {"made": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
       "about": "Rocksmith 2014 Championship song ratings, tags and tunings. path: 0 Lead, 1 Rhythm, 2 Bass. own: the "
                "player gave the rating themselves (otherwise a host or admin gave it for them). Restore by matching "
                "each player to the account that claims that player.",
       "ratings": ratings, "tags": tags, "tunings": tunings, "claims": claims}
json.dump(out, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(f"song data backup: {len(ratings)} ratings by {len({r['player'] for r in ratings})} players, {len(tags)} tags, "
      f"{len(tunings)} tunings, {len(claims)} approved claims")
