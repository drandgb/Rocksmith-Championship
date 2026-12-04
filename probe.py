import csv,re,json,collections,unicodedata,sys
def key(t):
    t=unicodedata.normalize("NFKD",str(t).lower()); t="".join(c for c in t if not unicodedata.combining(c))
    return re.sub(r"[^\w]+"," ",t).replace("_"," ").strip()
h=open("main/index.html",encoding="utf-8").read(); i=h.index("const SB=")+9
SB=json.JSONDecoder().raw_decode(h[i:])[0]
LB=collections.defaultdict(set); NAME={}
for w,cards in SB["weeks"].items():
    for c in cards:
        s=str(c[3] or "").strip()
        if not s or " - " not in s: continue
        if re.search(r"tribute|bonus challenge|god of",str(c[2]),re.I) and False: pass
        k=key(s); LB[k].add(int(w)); NAME.setdefault(k,s)
R=lambda f: list(csv.reader(open(f,encoding="utf-8",errors="replace")))
SP=R("songs_played.csv"); PL=R("ssl_played.csv"); SSL=R("ssl.csv"); SPARE=R("spare.csv")
spw=collections.defaultdict(set)
for r in SP[2:]:
    m=re.fullmatch(r"\s*(\d+)(?:\.0+)?\s*",r[0] if r else "")
    if not m or len(r)<2 or not r[1].strip(): continue
    k=key(r[1]); spw[k].add(int(m.group(1))); NAME.setdefault(k,r[1].strip())
    if len(r)>36: spw[k].update(int(x) for x in re.findall(r"\d+",r[36]) if int(x)>0)
def tabkeys(rows):
    hr=next(i for i,r in enumerate(rows[:5]) if len(r)>2 and r[1].strip().lower()=="artist")
    out={}
    for r in rows[hr+1:]:
        if len(r)>2 and (r[1].strip() or r[2].strip()):
            out[key(r[1]+" - "+r[2])]=r; out.setdefault(key(r[2]+" - "+r[1]),r)
    return out
pl=tabkeys(PL); ssl=tabkeys(SSL); spare=tabkeys(SPARE)
plw=collections.defaultdict(set)
for k,r in pl.items():
    if len(r)>19: plw[k].update(int(x) for x in re.findall(r"\d+",r[19]))
allw=[w for s in plw.values() for w in s]
print("SSL - Played weeks (column T): earliest",min(allw) if allw else None,"latest",max(allw) if allw else None)
cnt=collections.Counter((w//50)*50 for s in plw.values() for w in s); print("SSL - Played weeks by 50s:",sorted(cnt.items()))
lbmax=max(int(w) for w in SB["weeks"]); print("scoreboard weeks",min(int(w) for w in SB["weeks"]),"-",lbmax)
spmax=max(w for s in spw.values() for w in s); print("Songs Played latest week",spmax)
START=int(sys.argv[1]) if len(sys.argv)>1 else 575
print(f"\n== Played in weeks {START}-{lbmax} (scoreboard) but not in SSL - Played ==")
miss=[]
for k,ws in LB.items():
    W=sorted(w for w in ws if w>=START)
    if W and k not in pl: miss.append((W[-1],NAME[k],W,"still on Song Selection List" if k in ssl else "on spare tab" if k in spare else ""))
miss.sort()
for m in miss: print(f"  wk {', '.join(map(str,m[2]))}: {m[1]}{' ['+m[3]+']' if m[3] else ''}")
print("count",len(miss), "· still on SSL:",sum(1 for m in miss if m[3].startswith("still")), "· on spare:",sum(1 for m in miss if m[3]=="on spare tab"))
print(f"\n== Weeks {START}+: scoreboard vs Songs Played ==")
for k,ws in sorted(LB.items(), key=lambda x: max(x[1])):
    a={w for w in ws if w>=START}; b={w for w in spw.get(k,set()) if w>=START}
    if a-b: print(f"  not in Songs Played: {NAME[k]} wk {sorted(a-b)}")
for k,ws in spw.items():
    a={w for w in ws if w>=START}; b={w for w in LB.get(k,set()) if w>=START}
    if a-b and a-b!={lbmax+1}: print(f"  in Songs Played, not on the scoreboard: {NAME.get(k,k)} wk {sorted(a-b)}")
