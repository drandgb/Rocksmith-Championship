# Backup of the players' song ratings: every rating (player, week, path, slot, song, rating, when, and whether the player
# gave it themselves) and the approved claims, read from the database's public views (no emails, no login ids).
# Enough to put every rating back: each rating's player is matched to that player's account again through the claims.
#   python3 backup_ratings.py out.json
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
claims = [c for c in read("claims_public", "player,status,created_at", "player") if c.get("status") == "approved"]
if not ratings:
    sys.exit("ratings backup: the database returned no ratings, so nothing was saved")
out = {"made": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
       "about": "Rocksmith 2014 Championship song ratings. path: 0 Lead, 1 Rhythm, 2 Bass. own: the player gave it "
                "themselves (otherwise a host or admin gave it for them). Restore by matching each rating's player to "
                "the account that claims that player.",
       "ratings": ratings, "claims": claims}
json.dump(out, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(f"ratings backup: {len(ratings)} ratings by {len({r['player'] for r in ratings})} players, {len(claims)} approved claims")
