import csv,re,json,collections,unicodedata,sys,difflib
def key(t):
    t=unicodedata.normalize("NFKD",str(t).lower()); t="".join(c for c in t if not unicodedata.combining(c))
    return re.sub(r"[^\w]+"," ",t).replace("_"," ").strip()
h=open("main/index.html",encoding="utf-8").read(); i=h.index("const SB=")+9
SB=json.JSONDecoder().raw_decode(h[i:])[0]
LB=collections.defaultdict(set); NAME={}; CH=collections.defaultdict(set)
for w,cards in SB["weeks"].items():
    for c in cards:
        s=str(c[3] or "").strip()
        if not s: continue
        k=key(s); LB[k].add(int(w)); NAME.setdefault(k,s); CH[k].add(str(c[2]))
R=lambda f: list(csv.reader(open(f,encoding="utf-8",errors="replace")))
PL=R("ssl_played.csv")
hr=next(i for i,r in enumerate(PL[:5]) if len(r)>2 and r[1].strip().lower()=="artist")
pl={}; plw=collections.defaultdict(set); rows=0
for ri,r in enumerate(PL[hr+1:],start=hr+2):
    if len(r)>2 and (r[1].strip() or r[2].strip()):
        rows+=1; k=key(r[1]+" - "+r[2]); k2=key(r[2]+" - "+r[1])
        pl.setdefault(k,ri); pl.setdefault(k2,ri)
        ws={int(x) for x in re.findall(r"\d+",r[19] if len(r)>19 else "") if int(x)>0}
        plw[k]|=ws; plw[k2]|=ws
lbmax=max(int(w) for w in SB["weeks"])
print("SSL - Played rows:",rows,"· scoreboard songs:",len(LB),"· weeks",min(int(w) for w in SB["weeks"]),"-",lbmax)
dup=collections.Counter(key(r[1]+" - "+r[2]) for r in PL[hr+1:] if len(r)>2 and (r[1].strip() or r[2].strip()))
d=[k for k,n in dup.items() if n>1]; print("\n== Songs with more than one row in SSL - Played:",len(d),"==")
for k in d[:40]: print("  ",k)
keys=list(pl.keys())
print("\n== On the scoreboard but not in SSL - Played (closest name there, if any) ==")
miss=[]
for k,ws in LB.items():
    if k in pl: continue
    near=difflib.get_close_matches(k,keys,n=1,cutoff=0.85)
    miss.append((max(ws),NAME[k],sorted(ws),near[0] if near else "",sorted(CH[k])))
miss.sort()
for m in miss: print(f"  wk {', '.join(map(str,m[2]))}: {m[1]}  [{'; '.join(m[4])[:60]}]" + (f"  ~ close to: {m[3]} (row {pl[m[3]]})" if m[3] else ""))
print("count",len(miss),"· with a close name:",sum(1 for m in miss if m[3]))
print("\n== In SSL - Played, but its Weeks played (T) is missing scoreboard weeks ==")
n=0
for k,ws in sorted(LB.items(),key=lambda x:max(x[1])):
    if k in pl and ws-plw[k]:
        n+=1; print(f"  {NAME[k]} (row {pl[k]}): scoreboard wk {sorted(ws-plw[k])} not in T")
print("count",n)
print("\n== Weeks in T that aren't on the scoreboard for that song ==")
n=0; seen=set()
for k,ws in plw.items():
    r=pl[k]
    if r in seen or k not in LB: continue
    seen.add(r); x={w for w in ws-LB[k] if w<=lbmax}
    if x: n+=1; print(f"  row {r} {k}: wk {sorted(x)}")
print("count",n)
