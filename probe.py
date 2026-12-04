import csv,sys
rows=list(csv.reader(open("x.csv",encoding="utf-8",errors="replace")))
print("rows",len(rows),"cols",max((len(r) for r in rows),default=0))
for i,r in enumerate(rows[:8]): print(i+1,r[:30])
import collections
filled=collections.Counter()
for r in rows[1:]:
    for j,c in enumerate(r):
        if c.strip(): filled[j]+=1
print("filled per column:",sorted(filled.items()))
for i,r in enumerate(rows[-3:]): print("last",r[:30])
