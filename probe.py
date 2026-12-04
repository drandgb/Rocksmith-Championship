import csv,sys,re,collections
rows=list(csv.reader(open("x.csv",encoding="utf-8",errors="replace")))
print("rows",len(rows),"cols",max((len(r) for r in rows),default=0))
for i,r in enumerate(rows[:6]): print(i+1,[c[:40] for c in r[:40]])
filled=collections.Counter()
for r in rows:
    for j,c in enumerate(r):
        if c.strip(): filled[j]+=1
print("filled per column:",sorted(filled.items()))
for r in rows[-2:]: print("last",[c[:40] for c in r[:40]])
