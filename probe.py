import csv,re,collections,unicodedata
def key(t):
    t=unicodedata.normalize("NFKD",t.lower()); t="".join(c for c in t if not unicodedata.combining(c))
    return re.sub(r"[^\w]+"," ",t).replace("_"," ").strip()
S=list(csv.reader(open("sp.csv",encoding="utf-8",errors="replace")))
W=collections.defaultdict(set)
for r in S:
    m=re.fullmatch(r"\s*(\d+)(?:\.0+)?\s*",r[0] if r else "")
    if not m or len(r)<2 or not r[1].strip(): continue
    k=key(r[1]); W[k].add(int(m.group(1)))
    if len(r)>36: W[k].update(int(x) for x in re.findall(r"\d+",r[36]) if int(x)>0)
P=list(csv.reader(open("pl.csv",encoding="utf-8",errors="replace")))
a=b=c=0; mx=[]
for r in P[2:]:
    if len(r)<3 or not (r[1].strip() or r[2].strip()): continue
    w=set(W.get(key(r[1]+" - "+r[2]),set())|W.get(key(r[2]+" - "+r[1]),set()))
    h={int(x) for x in re.findall(r"week\s*(\d+)",r[7],re.I) if 0<int(x)<2000}
    if w: a+=1
    elif h: b+=1
    else: c+=1; mx.append(r[1][:22]+" - "+r[2][:28]+" | H: "+r[7][:40])
print("from Songs Played:",a,"· only from the Comment's week:",b,"· none:",c)
for e in mx[:25]: print(" none:",e)
