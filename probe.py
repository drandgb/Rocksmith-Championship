import csv,re,json,collections,unicodedata
def key(t):
    t=unicodedata.normalize("NFKD",str(t).lower()); t="".join(c for c in t if not unicodedata.combining(c))
    return re.sub(r"[^\w]+"," ",t).replace("_"," ").strip()
h=open("main/index.html",encoding="utf-8").read(); i=h.index("const SB=")+9
SB=json.JSONDecoder().raw_decode(h[i:])[0]
LB=collections.defaultdict(set)
for w,cards in SB["weeks"].items():
    for c in cards:
        s=str(c[3] or "").strip()
        if s: LB[key(s)].add(int(w))
R=lambda f: list(csv.reader(open(f,encoding="utf-8",errors="replace")))
SP=R("songs_played.csv"); spw=collections.defaultdict(set)
for r in SP:
    m=re.fullmatch(r"\s*(\d+)(?:\.0+)?\s*",r[0] if r else "")
    if not m or len(r)<2 or not r[1].strip(): continue
    k=key(r[1]); spw[k].add(int(m.group(1)))
    if len(r)>36: spw[k].update(int(x) for x in re.findall(r"\d+",r[36]) if int(x)>0)
PL=R("ssl_played.csv"); hr=next(i for i,r in enumerate(PL[:5]) if len(r)>2 and r[1].strip().lower()=="artist")
print("SSL - Played header:",PL[hr][:21])
out=[]
for ri,r in enumerate(PL[hr+1:],start=hr+2):
    if len(r)<3 or not (r[1].strip() or r[2].strip()): continue
    k=key(r[1]+" - "+r[2]); k2=key(r[2]+" - "+r[1])
    T=r[19].strip() if len(r)>19 else ""
    onsb=k in LB or k2 in LB; insp=k in spw or k2 in spw
    if not onsb and not insp:
        out.append((ri,r[1],r[2],T,r[0],r[13] if len(r)>13 else "",(r[7] or "")[:60],(r[12] or "")[:80]))
print("rows in SSL - Played whose song is on neither the scoreboard nor Songs Played:",len(out))
for o in out: print(f"  row {o[0]}: {o[1]} - {o[2]} | T='{o[3]}' | submitter {o[4]} | added {o[5]} | H: {o[6]} | M: {o[7]}")
emptyT=[(ri,r[1],r[2]) for ri,r in enumerate(PL[hr+1:],start=hr+2) if len(r)>2 and (r[1].strip() or r[2].strip()) and not (len(r)>19 and r[19].strip())]
print("rows with no Weeks played (T):",len(emptyT))
for e in emptyT[:80]: print("  row",e[0],e[1],"-",e[2])
