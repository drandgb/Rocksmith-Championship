// Host tab: players who stopped in the last year (or 2), with where they were when they left
// how often players came back after being away a while: every absence in the scoreboards (a stretch of weeks with no
// score), and how many of those that lasted at least t weeks ended with the player playing again. An absence still going
// counts as not back (yet), so the numbers for long absences are a little low.
let LP_ODDS=null;
function lpOdds(t){if(!LP_ODDS){const E=TW_MAX, I=sbIx(), A=[]; Object.values(I.wk).forEach(W=>{const ws=[...new Set(W)].filter(w=>w<=E).sort((a,b)=>a-b);
    for(let i=0;i<ws.length;i++){const nx=ws[i+1], len=(nx?nx:E+1)-ws[i]-1; if(len>0)A.push([len,!!nx])}}); LP_ODDS={A,m:{}}}
  if(LP_ODDS.m[t]==null){const L=LP_ODDS.A.filter(a=>a[0]>=t); LP_ODDS.m[t]=L.length>=20?Math.round(L.filter(a=>a[1]).length/L.length*100):null}
  return LP_ODDS.m[t]}
function lapsedSection(){const tw=TW_MAX, far=52, I=sbIx(), rows=[];
  Object.entries(I.wk).forEach(([k,W])=>{const last=W[W.length-1], gap=tw-last; if(gap<5||gap>far)return; const n=I.disp[k];
    const paths=[0,1,2].filter(pi=>(I.ent[k]||[]).some(x=>x.c[0]===pi));
    const info=paths.map(pi=>{let e=null; try{const x=skAtE(pi,skKey(n),last); e=x&&x[2]>=SKG_MIN?Math.round(x[1]):null}catch(err){} const h=hrAt(hrSeries(n,pi),last);
      return `<b style="color:${PATH_C[pi]}">${PATHS[pi]}</b>${e!=null?` Skill ${e}`:""}${h!=null?` · Performance ${h.toFixed(1)}`:""}`}).join(" &nbsp; ");
    // their level when they left: worked out from the 12 weeks up to their last week (they've no recent scores for a level now)
    const lv=paths.map(pi=>{let v=null; try{v=lvAt(pi,lvKey(n),last); if(v==null){const o=lvLast(pi,lvKey(n),last); if(o)v=o.v}}catch(err){}
      const c=v!=null?`<span class="lvc lve" style="--tc:${TIER_C[lvBand(v)[1]]}" data-tip="${esc(`${PATHS[pi]} player level when they left: ${v.toFixed(1)} (${lvBand(v)[2]})\nWorked out by the site from their 12 weeks up to Week ${last}`)}">${Math.floor(v)}</span>`
        :`<span class="lvc lvq" data-tip="${esc(`No ${PATHS[pi]} level when they left: fewer than 3 weeks with a score in their last 12 weeks`)}">?</span>`;
      return `<span class="fwlvp" style="--pc:${PATH_C[pi]}">${"LRB"[pi]}${c}</span>`}).join("");
    rows.push({n,last,gap,cnt:W.length,c6:W.filter(w=>w>tw-26).length,info,lv})});
  rows.sort((a,b)=>a.gap-b.gap);
  return `<div class="acctsec fwhost lapsed"><h3>Lapsed players <small>${rows.length} who stopped in the last year${rows.length>10?" · scroll for more":""}</small></h3>
    <p class="dim">Players who haven't posted a score for 4+ weeks, most recent first, with where they were when they left. A message from a host is often all it takes to bring someone back; when they return, their profile shows a Welcome back panel.</p>
    ${(()=>{try{const o=[[13,"3 months"],[26,"6 months"],[52,"1 year"],[104,"2 years"]].map(([t,l])=>[l,lpOdds(t)]).filter(x=>x[1]!=null); return o.length?`<p class="dim lpodds">How many come back, from every absence in the scoreboards: ${o.map(([l,v])=>`away ${l}, <b>${v}%</b>`).join(" · ")}. The biggest drop is in the first 6 months, so that's the best time to reach out.</p>`:""}catch(e){return ""}})()}
    ${rows.length?`<ul class="alist${rows.length>10?" lpscroll":""}">${rows.map(r=>`<li><span class="fwhn" data-fwp="${esc(r.n)}" title="Open ${esc(r.n)}'s profile">${esc(r.n)}</span><span class="fwlv">${r.lv}</span><span class="dim">last played Week ${r.last}${WEEKS[r.last-1]?" · "+fmt(WEEKS[r.last-1][1]):""} · away ${r.gap-1} weeks${(()=>{const v=lpOdds(r.gap-1); return v!=null?` <span class="lpchance" data-tip="${esc(`Of the players who were away ${r.gap-1}+ weeks, ${v}% came back (every absence in the scoreboards)`)}">(${v}% come back)</span>`:""})()} · ${r.cnt} week${r.cnt===1?"":"s"} played · ${r.c6} in the last 6 months</span><span class="fwhs">${r.info}</span></li>`).join("")}</ul>`:`<p class="dim">No lapsed players.</p>`}</div>`}

// Host tab: challenges from finished weeks whose trophy went unclaimed: no one who could win it (a player in the
// challenge's class, or a new player) posted a score; anyone who played was playing up or down. Most recent first.
function unclaimedSection(){const rows=[], st={}, W4=DATA_WEEK-3, god={};   // st: per challenge class and path, [all, unclaimed, last 4 weeks (God challenges: the last 4 of them): all, unclaimed]
  Object.keys(SB.weeks).map(Number).filter(w=>w<=DATA_WEEK).sort((a,b)=>b-a).forEach(w=>(SB.weeks[w]||[]).slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]).forEach(c=>{
    if(c[7]||!c[3]||/^n\/a$/i.test(c[3])||/^tribute/i.test(c[2])||/^int(er)?\/adv/i.test(c[2]))return;   // Tribute and Int/Adv Bonus challenges are no longer used
    const un=!c[6].some(e=>canWin(e)&&e[1]!=null&&!isNaN(+e[1])), s=((st[c[2]]=st[c[2]]||[[0,0,0,0],[0,0,0,0],[0,0,0,0]])[c[0]]);
    s[0]++; if(un)s[1]++;
    // God challenges run for several weeks, so for those it's the last 4 God challenges (newest first, each counted once)
    if(/^god/i.test(c[2])){const g=god[c[2]+"|"+c[0]]=god[c[2]+"|"+c[0]]||new Set(), k=c[3].trim().toLowerCase(); if(!g.has(k)&&g.size<4){g.add(k); s[2]++; if(un)s[3]++}}
    else if(w>=W4){s[2]++; if(un)s[3]++}
    if(!un)return;
    rows.push({w,c,n:c[6].filter(e=>e[1]!=null&&!isNaN(+e[1])).length})}));
  // which are most likely to go unclaimed: the share of each class's challenges on each path, the last 4 weeks first (the colors too) and all time under it
  const ord=k=>{const i=["Beginner","Intermediate","Advanced","Masterclass","God of"].findIndex(x=>k.startsWith(x)); return i<0||/\//.test(k)?99:i*2+(/bonus/i.test(k)?1:0)};
  const cls=Object.keys(st).sort((a,b)=>ord(a)-ord(b)||a.localeCompare(b)), pc=(a,b)=>b?Math.round(a/b*100):null;
  const top=[]; cls.forEach(k=>st[k].forEach((s,pi)=>{if(s[2]>=3&&s[3])top.push({k,pi,v:s[3]/s[2],n:s[3],a:s[0]?s[1]/s[0]:0})})); top.sort((a,b)=>b.v-a.v||b.n-a.n||b.a-a.a);
  const cell=(k,pi)=>{const s=st[k][pi]; if(!s[0])return `<td class="dim">–</td>`; const v=pc(s[1],s[0]), y=pc(s[3],s[2]);
    return `<td style="--uh:${y??0}%" data-tip="${esc(`${PATHS[pi]} ${k}${s[2]?`\n${/^god/i.test(k)?`Last ${s[2]} God challenge${s[2]===1?"":"s"}`:"Last 4 weeks"}: ${s[3]} of ${s[2]} unclaimed (${y}%)`:"\nNone in the last 4 weeks"}\nAll time: ${s[1]} of ${s[0]} (${v}%)`)}">${y!=null?`<b>${y}%</b> <small>${s[3]}/${s[2]}</small>`:`<b class="dim">–</b>`}<br><small>all time ${v}% · ${s[1]}/${s[0]}</small></td>`};
  const stats=`<p class="dim" style="margin-top:4px">${top.length?`Most likely to go unclaimed in the last 4 weeks (the last 4 challenges for God): ${top.slice(0,3).map(x=>`<b>${PATHS[x.pi]} ${esc(x.k)}</b> (${x.n} of ${st[x.k][x.pi][2]})`).join(", ")}.`:"Nothing went unclaimed in the last 4 weeks."}</p>
    <div class="ucwrap"><table class="uctab"><thead><tr><th></th>${[0,1,2].map(pi=>`<th style="color:${PATH_C[pi]}">${PATHS[pi]}</th>`).join("")}</tr></thead>
    <tbody>${cls.map(k=>{const L=cardLv(k); return `<tr><th><span class="lvchip" style="--tc:${L==="G"?"var(--t-god)":TIER_C[L]||"var(--muted)"}">${esc(k)}</span></th>${[0,1,2].map(pi=>cell(k,pi)).join("")}</tr>`}).join("")}</tbody></table></div>`;
  // the list opens scrolled to the first challenge played at least a year ago (its song can be used again)
  const yAgo=Date.now()-365*864e5, y1=rows.findIndex(r=>WEEKS[r.w-1]&&new Date(WEEKS[r.w-1][1]+"T12:00:00").getTime()<=yAgo);
  const li=({w,c,n},i)=>{const L=cardLv(c[2]);
    return `<li style="--pc:${PATH_C[c[0]]}"${i===y1?" data-yr1":""}><span class="dim">Week ${w}${WEEKS[w-1]?" · "+fmt(WEEKS[w-1][1]):""}</span><span class="apath">${PATHS[c[0]]}</span><span class="lvchip" style="--tc:${L==="G"?"var(--t-god)":TIER_C[L]||"var(--muted)"}">${esc(c[2])}</span><span class="asong">${esc(c[3])}</span><span class="dim">${n?`${n} played, none in the class`:"nobody played"}</span></li>`};
  return `<div class="acctsec unclaimed"><h3>Unclaimed trophies</h3>
    <p class="dim">Challenges where no ranked player in the class posted a score, so the trophy went unclaimed. Most recent first.</p>
    ${stats}
    ${rows.length?`<p class="dim" style="margin:12px 0 6px">${rows.length} challenge${rows.length===1?"":"s"}${rows.length>10?" · scroll for more":""}</p><ul class="alist">${rows.map(li).join("")}</ul>`:`<p class="dim">Every trophy has been claimed.</p>`}</div>`;
}
// when an Unclaimed trophies list first shows (it can start folded away), scroll it to the year-ago row
(()=>{if(typeof MutationObserver==="undefined"||typeof ResizeObserver==="undefined")return;
  const ro=new ResizeObserver(es=>es.forEach(e=>{const ul=e.target; if(!ul.clientHeight)return; ro.unobserve(ul); const r=ul.querySelector("[data-yr1]"); if(r)ul.scrollTop+=r.getBoundingClientRect().top-ul.getBoundingClientRect().top-4}));
  new MutationObserver(()=>document.querySelectorAll(".unclaimed .alist:not([data-sc])").forEach(ul=>{ul.dataset.sc=1; ro.observe(ul)})).observe(document.documentElement,{childList:true,subtree:true})})();
// Host tab: a week's highlights to paste into the weekly post. hlParts gives groups of lines, with **bold** marked;
// hlText is the plain text (a blank line between groups) and hlHtml the same with the bold kept, a paragraph per group
function hlEmo(name){const M=[[/^Silver god diamond/,"🥈💎"],[/^Bronze god diamond/,"🥉💎"],[/god diamond/,"🥇💎"],[/^Uncrowned silver/,"🥈💨"],[/^Uncrowned bronze/,"🥉💨"],[/^Uncrowned/,"🥇💨"],
    [/^Gold medal/,"🥇"],[/^Silver medal/,"🥈"],[/^Bronze medal/,"🥉"],[/^Close win/,"🟰"],[/trophy/i,"🏆"],[/perfectionist/i,"💯"],[/crown/i,"👑"],[/gem|diamond/i,"💎"],[/streak/i,"🔥"],[/host/i,"🎤"]];
  const m=M.find(x=>x[0].test(name)); return m?m[1]:"🏅"}
// the medal leaders' name for a medal, from its hover text (as in mlParse): the medal, with its path when it has one
function hlMlKey(tip){const p=tip.split(" · "); return p[0]+(PATHS.includes(p[1])?" · "+p[1]:"")}
// how many of a kind of medal a player added in a week
// A player's medals in a week, worked out once and kept (working them out is slow, and the highlights ask for the
// same ones many times): the medal icons, and for each its leaders' name and how many were added that week
const HL_MED=new Map();
function hlMed(n,x){const k=n+"|"+x; let r=HL_MED.get(k); if(r)return r; let ms=[]; try{ms=twMedals(n,x,x>DATA_WEEK)}catch(e){}
  r={ms,g:ms.map(h=>{const tip=((/data-tip="([^"]*)"/.exec(h)||[])[1]||"").replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,"&");
    return [hlMlKey(tip),+((/\+(\d+) this week/.exec(tip)||[])[1]||0)]})};
  HL_MED.set(k,r); return r}
// (medals come with a score that week: a player with none that week added none, so they aren't worked out)
const HL_PLAYED={}; function hlPlayed(x){return HL_PLAYED[x]||(HL_PLAYED[x]=new Set((SB.weeks[x]||[]).flatMap(c=>[...cardNames(c)])))}
function hlGain(n,key,x){let g=0; if(!hlPlayed(x).has(String(n).toLowerCase()))return 0; hlMed(n,x).g.forEach(([k,p])=>{if(k===key)g+=p}); return g}
// New medal leaders in week w. gains: the week's medal counts that went up. The standings today come from the medal
// leaders (the Winners and Players tabs); anything collected after week w is taken off again, so an older week reads
// as it stood then. A player is listed when they weren't at the top before the week (alone or tied) and are after it,
// or were tied and now lead alone.
function hlLeaders(w,gains){try{if(mlLeadWait())mlLeadLoad()}catch(e){}
  const out=[], pre=(typeof ML_PRE!=="undefined"&&ML_PRE)||{}, kinds={}; ["win","player"].forEach(k=>(pre[k]||[]).forEach(x=>kinds[x.key]=x));
  const later=(n,key)=>{let g=0; for(let x=w+1;x<=TW_MAX;x++)if(SB.weeks[x])g+=hlGain(n,key,x); return g};
  const seen=new Set();
  gains.forEach(c=>{const K=kinds[c.key]; if(!K||K.unit!=="×"&&K.unit!==" wk"||seen.has(c.key+"|"+c.n))return; seen.add(c.key+"|"+c.n);
    const me=K.rows.find(r=>r[0]===c.n); if(!me||me[1]!==c.all+later(c.n,c.key))return;   // (the two counts must agree, or the kind is counted another way)
    const before=c.all-c.plus; let topAfter=0, topBefore=0; const tied=[];
    K.rows.forEach(r=>{if(r[0]===c.n||r[1]<before)return; const a=r[1]-later(r[0],c.key), b=a-hlGain(r[0],c.key,w);
      topAfter=Math.max(topAfter,a); topBefore=Math.max(topBefore,b); if(a===c.all)tied.push(r[0])});
    if(c.all<topAfter)return;                       // not at the top
    const sole=c.all>topAfter, wasTop=before>=topBefore&&before>0, wasSole=before>topBefore;
    if(wasSole||(wasTop&&!sole))return;             // already there
    const what=`${hlEmo(c.name)} **${c.key}**`, val=`${c.all}${K.unit==="×"?"":K.unit}`;
    out.push(sole?(wasTop?`@${c.n} · now leads ${what} alone (${val})`:`@${c.n} · the new leader in ${what} (${val})`)
                 :(()=>{const who=[c.n,...tied].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"})), id=c.key+"="+who.join("|"); if(seen.has(id))return null; seen.add(id);   // one line for players who tie the same week
                    return `${who.map(x=>"@"+x).join(", ")} · now tied for the lead in ${what} (${val})`})())});
  return out.filter(Boolean)}
// the same for the two hosting records (most weeks hosted, longest hosting streak), counted from the schedule up to week w
function hlHostLeaders(w){const out=[], h=(WEEKS.find(x=>x[0]===w)||[])[2]; if(!h||h===LOST)return out;
  const stats=upTo=>{const S={}; let prev=null, run=0; WEEKS.forEach(([x,d,n])=>{if(x>upTo)return; if(!n||n===LOST){prev=null;return}
      run=prev===n?run+1:1; prev=n; const s=S[n]=S[n]||{tot:0,best:0}; s.tot++; if(run>s.best)s.best=run}); return S};
  const A=stats(w), B=stats(w-1);
  [["tot","Most weeks hosted"],["best","Longest hosting streak"]].forEach(([f,label])=>{const a=A[h][f], b=(B[h]||{})[f]||0; if(a===b)return;
    let top=0; const tied=[]; Object.keys(A).forEach(n=>{if(n===h)return; top=Math.max(top,A[n][f]); if(A[n][f]===a)tied.push(n)});
    if(a<top)return; const sole=a>top, wasTop=b>=top&&b>0, wasSole=b>top; if(wasSole||(wasTop&&!sole))return;
    const what=`🎤 **${label}**`, val=`${a} wk`;
    out.push(sole?(wasTop?`@${h} · now leads ${what} alone (${val})`:`@${h} · the new leader in ${what} (${val})`)
                 :`${[h,...tied].sort((x,y)=>x.localeCompare(y,undefined,{sensitivity:"base"})).map(x=>"@"+x).join(", ")} · now tied for the lead in ${what} (${val})`)});
  return out}
// Each week's highlights are worked out once: by the build for the weeks the Host tab offers (?mlpre, kept in
// ML_PRE.hl), otherwise once per visit. The voters' thank-you line is the only part that comes from the database, so
// it's left as a marker and filled in each time.
const HL_VOTERS="\u0000voters", HL_PARTS={};
function hlParts(w){const pre=typeof ML_PRE!=="undefined"&&ML_PRE&&ML_PRE.hl&&ML_PRE.hl[w], P=HL_PARTS[w]||(HL_PARTS[w]=pre||hlParts0(w)), V=ACCT.voters&&ACCT.voters[w];
  const line=V&&V.size?`🙏 **Thank you** to everyone who submitted their vote for the difficulty ratings of Week ${w}'s songs: ${[...V].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"})).map(n=>"@"+n).join(", ")}`:null;
  // how many of the week's players rated at least one of the songs they played, and how many rated every one
  const share=V&&V.size?hlRatedShare(w):null;
  return P.map(g=>g.flatMap(x=>x===HL_VOTERS?(line?[line].concat(share?[share]:[]):[]):[x])).filter(g=>g.length)}
function hlRatedShare(w){const R=(ACCT.rated||{})[w]||{}, cards={};
  (SB.weeks[w]||[]).forEach(c=>{if(!c[3]||/^n\/a$/i.test(c[3]))return; c[6].forEach(x=>{const k=SB.names[x[0]].replace(/[*~]+$/,"").toLowerCase(); (cards[k]=cards[k]||[]).push(c[0]+"|"+c[1])})});
  const ks=Object.keys(cards), n=ks.length; if(!n)return null;
  const some=ks.filter(k=>R[k]&&cards[k].some(x=>R[k].has(x))).length, all=ks.filter(k=>R[k]&&cards[k].every(x=>R[k].has(x))).length, pc=x=>Math.round(x/n*100)+"%";
  return `📝 **${pc(some)} of players** (${some} of ${n}) rated at least one song they played, and **${pc(all)}** (${all}) rated every song they played`}
function hlText(w){return hlParts(w).map(g=>g.join("\n").replace(/\*\*/g,"")).join("\n\n")}
function hlHtml(w){return hlParts(w).flat().map(x=>`<p>${esc(x).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>")}</p>`).join("")}   // every line its own paragraph, so the forum editor can turn each @name into a tag
let HL_WINW=null;   // each player's weeks with a win, for "Back on top"
function hlParts0(w){eloBuild(); const I=sbIx(), L=[], G1=[], G2=[], G2b=[], G3=[], G4=[], played=Object.keys(I.wk).filter(k=>I.wk[k].includes(w)), nm=k=>"@"+I.disp[k];   // names with @, as in the forum
  const both=xs=>xs.length>1?xs.slice(0,-1).join(", ")+" and "+xs[xs.length-1]:xs[0];
  const newc=played.filter(k=>I.wk[k][0]===w).map(nm); if(newc.length)G1.push(`🐣 **Welcome** to our new player${newc.length===1?"":"s"}: ${newc.join(", ")}`);
  // everyone back after missing at least the week before, the same as This Week's "Back from a break" and the Welcome back messages
  // players away for the same number of weeks share one "(after N weeks away)", after the last of them
  const bk=hmBack(w), aw=[...new Set(bk.map(x=>x.away))], back=aw.map(n=>`${both(bk.filter(x=>x.away===n).map(x=>"@"+x.n))} (after ${n} week${n===1?"":"s"} away)`);
  if(back.length)G1.push(`🎟️ **Welcome back** to the championship, ${both(back)}!`);
  // players away for the last 4 weeks (last played in Week w-4): invite them back (moved here from Messages for players).
  // hmLapsed(w+1) is that list: the week after their 4th week away, so each player shows in one week's highlights
  {const lp=hmLapsed(w+1).map(x=>"@"+x.n); if(lp.length)G1.push(`💭 **We miss you**, ${both(lp)}! We haven't seen you in the championship for ${HM_LAPSED} weeks. How have you been? We'd love to have you back 🎸`)}
  const ups=(WR.ups||[]).filter(u=>u[4]===w&&LVI.indexOf(u[3])>LVI.indexOf(u[2])).map(u=>`@${u[0]} (${PATHS[u[1]]} ${TIER_NAME[u[2]]||u[2]} → ${TIER_NAME[u[3]]||u[3]})`); if(ups.length)G1.push(`⬆️ **Rank-ups**: ${ups.join(", ")}`);
  // firsts: a medal collected for the first time ever this week, other than the ones the Host tab's player messages already cover
  const gains=[];   // every medal count that went up this week: who, which kind, the new total and how many were added
  {const fm=[]; played.forEach(k=>{const n=I.disp[k]; let ms=hlMed(n,w).ms;
     const got=[]; ms.forEach(h=>{const tip=((/data-tip="([^"]*)"/.exec(h)||[])[1]||"").replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,"&");
       const all=+((/\((\d+) all time\)/.exec(tip)||[])[1]||0), plus=+((/\+(\d+) this week/.exec(tip)||[])[1]||0), name=tip.split(" · ")[0];
       if(all>0&&plus>0&&name)gains.push({n,key:hlMlKey(tip),name,all,plus});
       if(!(all>0&&all===plus)||!name||/^(Joined|Played guitar|Played bass|Rivalry win|1-win week trophy$)/.test(name))return;   // (a first 1-win week comes with a first gold medal, so it isn't listed) if(/play streak medal|host medal/i.test(name))return;   // (first play streaks have their own line below; host medals go to Host milestones in the Admin tab)
       // what the medal is for: the hover text's first line without the name and the counts
       const what=tip.split("\n")[0].split(" · ").slice(1).filter(x=>!/this week|all time|^\d+ (weeks?|times?)\b|click to|scoreboards since/.test(x)).join(" · ");
       if(got.some(g=>g.name===name&&g.what===what))return; got.push({name,what})});   // (a medal won on two paths: once for each path)
     got.forEach(g=>{const what=g.what.replace(/, counting everyone not playing down, while/," while").replace(/ \(only players in that class can claim the place\)/,"");   // Uncrowned: short, without the explanation
       fm.push({n,name:g.name,what})})});
   // the same medal for several players: together, and only the first one says what it's for
   // one line per medal and path (a medal won on each path is a different medal, so each says which path): everyone who
   // got it for the first time, then what it's for. Gold, then silver, then bronze, each Lead, Rhythm, Bass, together where
   // the first of them would have been.
   const pathOf=x=>((/^(Lead|Rhythm|Bass) · /.exec(x.what||"")||[])[1]||""), keyOf=x=>x.name+"|"+pathOf(x);
   let ord=[...new Set(fm.map(keyOf))];
   {const MED=["Gold medal","Silver medal","Bronze medal"], isM=k=>MED.includes(k.split("|")[0]), i=ord.findIndex(isM);
    if(i>=0){const rest=ord.filter(k=>!isM(k)), at=ord.slice(0,i).filter(k=>!isM(k)).length, mk=ord.filter(isM).sort((a,b)=>{const [na,pa]=a.split("|"), [nb,pb]=b.split("|"); return MED.indexOf(na)-MED.indexOf(nb)||PATHS.indexOf(pa)-PATHS.indexOf(pb)});
      ord=[...rest.slice(0,at),...mk,...rest.slice(at)]}}
   const andL=L=>L.length<2?L.join(""):L.slice(0,-1).join(", ")+" and "+L[L.length-1];
   const fl=ord.map(k=>{const G=fm.filter(x=>keyOf(x)===k), name=G[0].name, who=[...new Set(G.map(x=>x.n))], what=(G.find(x=>x.what)||{}).what;
     return `${andL(who.map(n=>"@"+n))} · ${hlEmo(name)} **${name}**${what?`: ${what}`:""}`});
   if(fl.length)G2.push(`🎉 **Congratulations** on your first of these medals:`,...fl)}
  // new medal leaders: a player whose count this week took them to the top of a kind of medal, alone or tied
  // who collected the most medals this week (the same count as Medal leaders this week on This Week)
  try{const t=played.map(k=>({n:I.disp[k],c:medalTotal(hlMed(I.disp[k],w).ms)})), mx=Math.max(0,...t.map(x=>x.c)), top=t.filter(x=>x.c===mx).map(x=>"@"+x.n);
    if(mx>0)G2b.push(`🏅 **Congratulations** ${top.length>1?top.slice(0,-1).join(", ")+" and "+top[top.length-1]+`, tied for the most medals this week (${mx} each)!`:`${top[0]} for the most medals this week (${mx})!`}`)}catch(e){}
  try{const nl=hlLeaders(w,gains).concat(hlHostLeaders(w)); if(nl.length)G2b.push(`👑 **New medal leaders**:`,...nl)}catch(e){}   // each line starts with the @name, not indented: the forum doesn't tag a name right after the indent
  const nw=played.filter(k=>{const W=I.wk[k]; return W.length===2&&W[1]===w}).map(nm); if(nw.length)G3.push(`🔁 **One more time** (back for a second week): ${nw.join(", ")}`);
  const ht=played.filter(k=>{const W=I.wk[k], i=W.indexOf(w); if(i<2||W[i-1]!==w-1||W[i-2]!==w-2)return false; return !(i>=3&&W[i-3]===w-3)&&W.length<=FW_MAX}).map(nm); if(ht.length)G3.push(`🎩 **Hat trick** (first three weeks in a row): ${ht.join(", ")}`);
  // first play streak medals reached this week (One more time and Hat trick already say it for the 2- and 3-week ones); these are in the post, not in Messages for players
  try{const said={2:new Set(nw.map(x=>x.toLowerCase())),3:new Set(ht.map(x=>x.toLowerCase()))}, by={};
    hmMilestones(w).forEach(x=>{const m=/^(\d+)-week play streak medal/.exec(x.what); if(!m||(said[m[1]]&&said[m[1]].has(("@"+x.n).toLowerCase())))return; (by[m[1]]=by[m[1]]||[]).push("@"+x.n)});
    const L=Object.keys(by).map(Number).sort((a,b)=>b-a).map(k=>`${both(by[k])} (${k} weeks)`);
    if(L.length)G3.push(`🔥 **First play streak medals**: ${L.join(", ")}`)}catch(e){}
  // no play streak ended this week: everyone who played last week played again
  {const on=Object.keys(I.wk).filter(k=>I.wk[k].includes(w-1)), kept=on.filter(k=>I.wk[k].includes(w));
   if(on.length&&kept.length===on.length)G4.push(`🔥 **No streaks ended this week**: all ${on.length} players on a play streak kept it going!`)}
  // no lost trophies: every challenge decided this week has a winner (God challenges that carry on don't count yet)
  {const ch=(SB.weeks[w]||[]).filter(c=>c[3]&&!/^n\/a$/i.test(c[3])&&!c[7]);
   if(w<=DATA_WEEK&&ch.length&&ch.every(c=>c[6].some(x=>canWin(x))))G4.push(`🏆 **No lost trophies this week**: all ${ch.length} challenges have a winner!`)}
  // thank everyone who rated the week's songs
  // this week's number of players, when it's the most since a week over a year ago (or the most ever)
  {const cnt=x=>{const i=x-PRES_START; return i>=0&&i<PARTS.length?PARTS[i]:x===w?played.length:null}, n=cnt(w);
   if(n){let v=null; for(let x=w-1;x>=PRES_START;x--){const c=cnt(x); if(c!=null&&c>=n){v=x;break}}
     if(v==null&&w-PRES_START>52)G4.push(`📈 **${n} players this week**, the most ever!`);
     else if(v!=null&&w-v>52){const yrs=Math.floor((w-v)/52), d=WEEKS[v-1]; G4.push(`📈 **${n} players this week**, the most since Week ${v}${d?` (${fmtShort(d[1])}, ${d[1].slice(0,4)})`:""}, over ${yrs===1?"a year":yrs+" years"} ago!`)}}}
  G4.push(HL_VOTERS);   // the voters' thank-you comes from the database when the page is viewed (filled in by hlParts)
  // the last week of a season: announce the new one, with the champions of the one just finished
  const sNow=seasonOf(w), sNext=seasonOf(w+1);
  const sLine=(pi,up)=>{const T=seasonF1(pi,sNow,up), M=seasonImproved(pi,sNow,up);
    const c=["M","A","I","B"].filter(c=>(T[c]&&T[c].length)||M[c]).map(c=>`**${TIER_NAME[c]}**: ${T[c]&&T[c][0]?`@${T[c][0].n} (${T[c][0].p} pts)`:"no points yet"}${M[c]?` · most improved @${M[c][0].n} (${lvGain(M[c][0].d)} lvl)`:""}`);
    return c.length?[`${["🎸","🎶","🎵"][pi]} **${PATHS[pi]}**`,...c]:null};
  const out=[[`**Week ${w} Highlights** · Thanks for playing!`]];
  if(sNow&&sNext&&sNow!==sNext){const ch=[0,1,2].map(pi=>sLine(pi)).filter(Boolean);
    out.push([`🏁 **A new season starts this week: Season ${seasonNum(sNext)} (${sNext})!** Everyone starts on zero points: 25 for a win, 18 for 2nd, down to 1 for 10th on each week's main challenge in your class. Show up every week to keep scoring.`]);
    if(ch.length)out.push([`🏆 **Season ${seasonNum(sNow)} (${sNow}) champions**:`],...ch)}
  const G2c=[];
  // back on top: a win this week after at least 13 weeks (a season) without one (any path; a first win ever is in the medals above)
  try{if(!HL_WINW){HL_WINW={}; Object.keys(SB.weeks).map(Number).sort((a,b)=>a-b).forEach(x=>(SB.weeks[x]||[]).forEach(c=>{if(c[7])return; const e=c[6].find(y=>canWin(y)); if(!e)return;
      const k=SB.names[e[0]].replace(/[*~]+$/,"").trim(), L=HL_WINW[k.toLowerCase()]=HL_WINW[k.toLowerCase()]||{n:k,w:[]}; if(L.w[L.w.length-1]!==x)L.w.push(x)}))}
    const back=Object.values(HL_WINW).filter(L=>L.w.includes(w)).map(L=>{const prev=L.w.filter(x=>x<w).pop(); return prev&&w-prev>=13?{n:L.n,prev,gap:w-prev}:null}).filter(Boolean).sort((a,b)=>b.gap-a.gap);
    if(back.length)G2c.push(`🥇 **Back on top**: ${back.map(x=>`@${x.n} (first win since Week ${x.prev}, ${x.gap} weeks ago)`).join(", ")}`)}catch(e){}
  // big improvements over the whole week (moved here from Messages for players, so a later, better score isn't missed):
  // one line per player, starting with the @name; points up rounded down
  try{const by={}; hmImprove(w).forEach(x=>(by[x.n]=by[x.n]||[]).push(x));
    const L=Object.entries(by).sort((a,b)=>Math.max(...b[1].map(x=>x.d))-Math.max(...a[1].map(x=>x.d))||a[0].localeCompare(b[0])).map(([n,xs])=>`@${n} · `+xs.map(x=>`${x.song}${x.path?` (${x.path})`:""} ${x.first!=null?`from ${x.first}% to ${x.pct}%`:`${x.pct}%, up from a best of ${x.b}% before`} (+${Math.floor(x.d)})`).join(" · "));
    if(L.length)G2c.push(`📈 **Big improvements** this week (+${HM_IMPROVE} points or more):`,...L)}catch(e){}
  // new records: championship records, then personal bests (one line per player, starting with the @name)
  try{const R=recWeek(w), it=r=>`${recWhat(r)} ${recNum(r.v)} on ${r.c[3]}`, by=f=>{const o={}; R.filter(f).forEach(r=>(o[r.n]=o[r.n]||[]).push(r)); return Object.entries(o).sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0]))};
    const S=by(r=>r.site), P=by(r=>!r.site&&r.prev!=null);
    if(S.length)G2c.push(`🏆 **New championship records** this week:`,...S.map(([n,L])=>`@${n} · `+L.map(r=>`${it(r)}${r.sitePrev!=null?(r.siteBy&&r.siteBy.toLowerCase()===n.toLowerCase()?` (beating their own record of ${recNum(r.sitePrev)})`:` (previous record ${recNum(r.sitePrev)} by @${(typeof twCanon==="function"&&twCanon(r.siteBy))||r.siteBy})`):""}`).join(" · ")));
    if(P.length)G2c.push(`⭐ **New personal bests** this week:`,...P.map(([n,L])=>`@${n} · `+L.map(r=>`${it(r)} (up from ${recNum(r.prev)})`).join(" · ")))}catch(e){}
  [G1,G2,G2b,G2c,G3,G4].forEach(g=>{if(g.length)out.push(g)});
  if(!(G1.length||G2.length||G2b.length||G2c.length||G3.length||G4.length))out.push(["Nothing to highlight yet."]);
  if(sNow&&!(sNext&&sNow!==sNext)){const [a,b]=seasonRange(sNow);
    const ln=[0,1,2].map(pi=>sLine(pi,w)).filter(Boolean);
    if(ln.length)out.push([`🏁 **Season ${seasonNum(sNow)} (${sNow}) leaders after Week ${w}** (week ${w-a+1} of ${b-a+1}):`],...ln)}
  out.push(["**Keep going!**"]);
  return out}
// the first time, the highlights are worked out just after the tab shows (it takes a few seconds), then filled in
function hlLater(w){setTimeout(()=>{try{hlParts(w)}catch(e){console.error(e)} const el=$("hltext"); if(el&&+el.dataset.w===w)el.innerHTML=hlHtml(w)},60)}
// a 📰 badge for this week's host and admins once a week has finished (from the Sunday after), until someone marks its
// highlights as posted
// Posted log (Admin tab): Weekly highlights, Friday posts and Messages for players marked as posted, with the week,
// who marked it and when, newest first
function hlPostLog(){const G=HM_IMP.log||{}, L=[];
  Object.keys(G).forEach(w=>(G[w]||[]).forEach(r=>{if(r.item==="hlposted"||r.item==="friposted")L.push({at:r.at,by:r.by_player,w:+w,what:r.item==="friposted"?"Friday post":"Weekly highlights"})}));
  try{const P0=hmImpPosted(); hmWeeks().forEach(w=>{const P=P0[w]||{}, sent=t=>hmIsSent(P,t);
    hmSentRows(w,[...hmJoin(hmWelcome(w),sent),...hmAlso(w,P),...hmUpClass(w,sent),...hmJoin(hmBack(w),sent),...hmImproveMsgs(w)]).forEach(x=>L.push({at:x.at,by:x.by,w,what:"Message",t:x.t.replace(/\*\*/g,"")}));
    ((HM_IMP.log||{})[w]||[]).filter(r=>/^upcls\|/.test(r.item)).forEach(r=>{const [,nm,pi,cur,to]=r.item.split("|"); L.push({at:r.at,by:r.by_player,w,what:"class change",t:`${nm} ${PATHS[+pi]}: ${TIER_NAME[cur]||cur} → ${TIER_NAME[to]||to}`,verb:"made a"})})})}catch(e){console.error(e)}
  L.sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  return L.length?`<ul class="ratelog">${L.map(x=>`<li><small>${esc(logTime(x.at))}</small> · <b>${esc(x.by||"someone")}</b> ${x.verb?`${x.verb} Week ${x.w}`:`posted Week ${x.w}`} ${x.what}${x.t?`: ${esc(x.t)}`:""}</li>`).join("")}</ul>`:`<p class="dim">Nothing marked as posted yet.</p>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-hlposted]"); if(!b||b.disabled)return;
  if(!confirm(`Mark the Week ${ELO_DONE} highlights as posted? Everyone sees who marked it, and the 📰 reminder goes.`))return;
  hmImpMark(ELO_DONE,["hlposted"]); try{acctBtn(); if($("acct").open)acctDraw()}catch(err){}});
const hlPosted=w=>{try{hmImpLoad(); return (hmImpPosted()[w]||{}).hlposted?((HM_IMP.log||{})[w]||[]).find(r=>r.item==="hlposted")||{}:null}catch(e){return null}};
// (only once the forum post the highlights go in, Week ELO_DONE+1's, has its link added)
function hlDue(){try{return acctOn()&&(isCurHost()||!!ACCT.admin)&&hostTab()&&!!SB.weeks[ELO_DONE]&&!!WPOSTS[ELO_DONE+1]&&!hlPosted(ELO_DONE)}catch(e){return false}}
const hmImpWait=()=>{if(HM_IMP.st!==undefined&&HM_IMP.st!==null)return false; try{hmImpLoad()}catch(e){} return true};   // the posted marks aren't loaded yet
// the 📰 reminder waits for the Sunday after the week closes (the highlights themselves are there from Saturday)
const hlRemind=()=>{try{const c=new Date(nyAt(weekAt(ELO_DONE)[1])); c.setHours(24,0,0,0); return Date.now()>=+c}catch(e){return true}};
const hlBadge=()=>!hmImpWait()&&hlDue()&&hlRemind()?`<span class="nbadge nbemo" data-bk="hl" title="Week ${ELO_DONE} is finished: copy its Weekly highlights into the Week ${ELO_DONE+1} post">📰</span>`:"";
function hlSection(){const ws=[]; for(let w=ELO_DONE;w>ELO_DONE-6&&w>0;w--)if(SB.weeks[w])ws.push(w); const w=ACCT.hlWeek&&ws.includes(ACCT.hlWeek)?ACCT.hlWeek:ws[0]; if(!w)return ""; const P0=hlPosted(ELO_DONE);
  return `<div class="acctsec hlbox"><h3>Weekly highlights${hlBadge()} <select class="hlsel" data-hlweek>${ws.map(x=>`<option value="${x}"${x===w?" selected":""}>Week ${x}</option>`).join("")}</select></h3>
    <p class="dim">New players, welcome backs, rank-ups, first medals, newcomers' milestones and the season leaders for Week ${w}, ready to copy into the Week ${w+1} post.</p><div id="hltext" class="hlrich" data-w="${w}">${HL_PARTS[w]||(typeof ML_PRE!=="undefined"&&ML_PRE&&ML_PRE.hl&&ML_PRE.hl[w])?hlHtml(w):(hlLater(w),`<p class="dim">Working out Week ${w}'s highlights…</p>`)}</div><div class="row"><button type="button" class="btn ghost" data-hlcopy>Copy</button>${w===ELO_DONE?(P0?`<button type="button" class="btn ghost" disabled title="Marked as posted">Posted ✓</button>`:`<button type="button" class="btn ghost" data-hlposted title="Once it's in the forum: stop the 📰 reminder for Week ${w}">Mark as posted</button>`):""}</div></div>`}
// ---------- Admin: season introduction, ready to copy into a forum post (for new and current players) ----------
function siLab(w){const d=weekAt(w-1)[1], q=Math.floor((+d.slice(5,7)-1)/3); return ["Jan–Mar ","Apr–Jun ","Jul–Sep ","Oct–Dec "][q]+d.slice(0,4)}
function siRange(id,from){let a=null,b=null; for(let w=Math.max(1,from-20);w<from+40;w++){if(siLab(w)===id){if(a==null)a=w; b=w}else if(a!=null)break} return [a,b]}
function siText(id){const cur=TW_MAX, [a,b]=siRange(id,cur), n=b-a+1, need=Math.ceil(n/2), up=a>cur;
  return [`🏁 Season ${seasonNum(id)} of the Rocksmith 2014 Championship`,
    `${id}: Week ${a} to Week ${b} (${n} weeks), from ${fmt(weekAt(a-1)[1])} to ${fmt(weekAt(b)[1])}. ${up?`It starts with Week ${a}.`:`We're in week ${cur-a+1} of ${n}.`}`,
    "",
    `What it is: your main challenge results earn season points that add up over the ${n} weeks. Each class on each path is its own championship.`,
    "",
    "Points: on each week's main challenge (not bonus or God challenges), the top 10 in the class score 25, 18, 15, 12, 10, 8, 6, 4, 2 and 1. The same rules as winning a challenge decide who counts, so playing up or down a class doesn't score. Ties go to more wins, then more 2nd places and so on, then the higher average score over the season.",
    "",
    "Champions: whoever leads each class when the season ends is its season champion and claims the trophy.",
    "",
    `Most improved: in each class, the biggest player level gain over the season (at least 0.1 levels), for players who play at least ${need} of the ${n} weeks. A projected winner begins to show in week ${MI_PREVIEW} and adjusts as the season goes on.`,
    "",
    `New or coming back? Everyone starts the season on zero points and every week counts the same, so ${up?"the start of the season":"any week"} is a good time to join. Playing well will get you the most points, but playing consistently adds up.`,
    "",
    `Check your standings here: ${BN_SITE}#season`].join("\n")}
// ---------- Admin: recruitment post for the Steam discussion boards (title and post, ready to copy) ----------
function rpPlayers(){eloBuild(); const P={}; [0,1,2].forEach(pi=>Object.entries(ELO[pi].hist).forEach(([n,h])=>h.forEach(x=>{if(x[0]>ELO_DONE-13)(P[x[0]]=P[x[0]]||new Set()).add(n)})));
  const v=Object.values(P).map(s=>s.size); return v.length?Math.max(5,Math.round(v.reduce((a,b)=>a+b,0)/v.length/5)*5):20}   // players a week over the last 13 weeks, to the nearest 5
// this week's songs, each one once, as "Band - Song" in the scoreboard's order
function rpSongs(){const seen=new Set(), out=[]; (SB.weeks[TW_MAX]||[]).slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]).forEach(c=>{const t=String(c[3]||"").trim(); if(!t||/^n\/a$/i.test(t))return; const k=t.toLowerCase().replace(/\s+/g," "); if(seen.has(k))return; seen.add(k); out.push(t)}); return out}
const RP_TITLE="Want a reason to pick up your guitar every week? Join our free weekly Rocksmith 2014 challenge (all levels welcome)";
// Admin: a Friday reminder post for the forum: play streaks at stake (no score yet this week) and this week's trophies
// nobody can claim yet, with the players in that class who played other challenges this week but not that one
function friBlocks(){const w=TW_LIVE; if(!SB.weeks[w])return null; const names=twNames(w), set=new Set(names), at=n=>"@"+n;
  const tiersOf=n=>{const k=n.toLowerCase(), P=PLAYERS.find(x=>x[0].toLowerCase()===k); return String((P&&P[8])||PL_NEW[Object.keys(PL_NEW).find(x=>x.toLowerCase()===k)]||"").toUpperCase()};
  const stake=PLAYERS.map(p=>p[0]).filter(n=>!set.has(n)).map(n=>({n,k:twStreakTo(n,w-1)})).filter(x=>x.k>0).sort((a,b)=>b.k-a.k||a.n.localeCompare(b.n));
  const open=(SB.weeks[w]||[]).filter(c=>!c[7]&&c[3]&&!/^n\/a$/i.test(c[3])&&!c[6].some(e=>canWin(e))).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  // blocks of lines, as HTML (bold and emojis, like Weekly highlights); friText() is the plain text of the same
  const e=x=>esc(x), B=[["🎉 <b>Happy Friday everyone!</b> 1 day left!"]];
  if(stake.length)B.push(["🔥 <b>Streaks at stake:</b>",...stake.map(x=>`${e(at(x.n))} (${x.k} week${x.k===1?"":"s"})`)]);
  // season standings: players in their class's top 3 who dropped a place or more (on the podium or off it) in last week's
  // final standings because they didn't play that path last week
  try{eloBuild(); const lw=w-1, id=seasonOf(lw); if(id&&lw<=ELO_DONE){const a=seasonRange(id)[0], drop=[], ord=i=>["1st","2nd","3rd"][i-1]||i+"th";
    if(lw-1>=a)[0,1,2].forEach(pi=>{const T=seasonF1(pi,id,lw), P=seasonF1(pi,id,lw-1);
      ["M","A","I","B"].forEach(c=>{const rank=L=>{const R={}; let r=0; (L||[]).forEach((x,i,A)=>{if(i===0||f1Cmp(A[i-1],x)!==0)r=i+1; R[x.n]=r}); return R}, R0=rank(P[c]), R1=rank(T[c]);
        Object.keys(R0).forEach(n=>{if(R0[n]<=3&&(R1[n]||99)>R0[n]&&!(SB.weeks[lw]||[]).some(cd=>cd[0]===pi&&cd[6].some(e=>e[1]!=null&&pvName(e)===n)))drop.push({n,t:`${PATHS[pi]} ${TIER_NAME[c]}, ${ord(R0[n])} → ${ord(R1[n])}`})})})});
    if(drop.length){const by={}; drop.forEach(x=>{(by[x.n]=by[x.n]||[]).push(x.t)});
      B.push(["📉 <b>Slipped on the season podium last week:</b>",...Object.keys(by).sort((x,y)=>x.localeCompare(y,undefined,{sensitivity:"base"})).map(n=>`${e(at(n))} (${e(by[n].join(" · "))})`),"Post a score before this week ends to climb back!"])}}}catch(err){console.error(err)}
  B.push(["👋 Have a great weekend if we don't see you!"]);
  B.push(["🗳️ <b>Thank you</b> to everyone that has submitted their votes for this week's difficulty ratings so far, votes will be averaged tomorrow once the week ends!"]);
  if(open.length){const L=["🏆 <b>For active players, these trophies are yet to be claimed:</b>"];
    // tags the players this week whose class on that path is the card's (Masterclass players for a God of … card)
    open.forEach(c=>{const lv=cardLv(c[2])==="G"?"M":cardLv(c[2]), on=new Set(c[6].map(x=>SB.names[x[0]].replace(/[*~]+$/,"").toLowerCase()));
      const could="BIAM".includes(lv)&&lv?names.filter(n=>tiersOf(n).charAt(c[0])===lv&&!on.has(n.toLowerCase())).sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"})):[];
      L.push(`<b>${e(PATHS[c[0]])} ${e(c[2])}:</b> ${e(c[3])}${could.length?` · ${e(could.map(at).join(", "))}`:""}`)}); B.push(L)}
  B.push(["🎸 And if you've been thinking about joining us, <b>now is the time!</b> You only need to post one score to get started. Come on in 🤘"]);
  return B}
function friText(){const B=friBlocks(); return B?B.map(L=>L.join("\n")).join("\n\n").replace(/<[^>]+>/g,"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,"&"):""}
function friHtml(){const B=friBlocks(); return B?B.flat().map(x=>`<p>${x}</p>`).join(""):""}   // every line its own paragraph, so the forum editor can turn each @name into a tag
// ---------- Admin: engagement before and since the stat sheet (Jul 11, 2026) and the website (Oct 5, 2026) ----------
// complete weeks only (the week in progress isn't counted); the same weeks a year earlier show what the season alone does
const ENG_SHEET="2026-07-11", ENG_SITE="2026-10-05";
// the events marked on the chart and given a column each in the table (short label, the longer hover text, and the label of the event
// that ended it, if one did: the stat sheet ended when the website started; the others are still going)
const ENG_EV=[["2026-07-11","Stat sheet","The stat sheet started (Jul 11, 2026)","Website"],["2026-09-06","Ignition","The championship was added to Ignition (around Sep 6, 2026)"],
  ["2026-10-05","Website","The website started (Oct 5, 2026)"],["2026-11-19","GTA VI","GTA VI was released (Nov 19, 2026)"]];
let ENG_YOY=null, ENG_WIN=null;   // the period picked for "Compared with the same weeks a year earlier"; the window maker of the last engStats()
const engWin=(E,a,z)=>ENG_WIN?ENG_WIN(a,z):null;
document.addEventListener("change",e=>{if(e.target.id!=="engyoy")return; ENG_YOY=+e.target.value; try{acctDraw()}catch(x){}});
function engWeekOf(d){let w=null; WEEKS.forEach(x=>{if(x[1]<=d)w=x[0]}); return w}
function engStats(){const nm=i=>SB.names[i].replace(/[*~]+$/,"").toLowerCase(), first={}, set={}, sc={};
  PLAYERS.forEach(p=>{first[p[0].toLowerCase()]=p[1]});
  Object.keys(SB.weeks).map(Number).sort((a,b)=>a-b).forEach(w=>{const st=new Set(); let n=0; SB.weeks[w].forEach(c=>c[6].forEach(e=>{st.add(nm(e[0])); n++})); set[w]=st; sc[w]=n;
    st.forEach(k=>{if(first[k]==null||first[k]>w)first[k]=w})});
  const av=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
  const win=(a,z)=>{const ws=[]; for(let w=a;w<=z;w++)if(set[w])ws.push(w); if(!ws.length)return null;
    const pl=av(ws.map(w=>set[w].size)), scr=av(ws.map(w=>sc[w]));
    return {a,z,n:ws.length,players:pl,scores:scr,per:scr/pl,newp:av(ws.map(w=>[...set[w]].filter(k=>first[k]===w).length)),
      back:av(ws.filter(w=>set[w-1]).map(w=>[...set[w]].filter(k=>set[w-1].has(k)).length/set[w].size))}};
  ENG_WIN=win; const sw=engWeekOf(ENG_SHEET), tw=engWeekOf(ENG_SITE), last=TW_MAX-1;
  // a column per event: from its week up to the next event's; "Before all": the 12 weeks before the first
  const ev=ENG_EV.map(([dt,lab,tip,end])=>({w:engWeekOf(dt),lab,tip,end})), cols=[{lab:"Before all",tip:"The 12 weeks before the stat sheet started",x:win(ev[0].w-12,ev[0].w-1)}];
  ev.forEach((e,i)=>{const z=Math.min(i+1<ev.length?ev[i+1].w-1:last,last); cols.push({lab:e.lab,tip:e.tip,w:e.w,x:z>=e.w?win(e.w,z):null})});
  // for the year-earlier comparison too: each event that's still going, from its week to the latest finished week (when that's longer than its column)
  const since=ev.filter(e=>!e.end).map(e=>({lab:"Since "+(e.lab==="Website"?"the website":e.lab),tip:e.tip,w:e.w,x:last>=e.w?win(e.w,last):null}))
    .filter(c=>c.x&&!cols.some(k=>k.x&&k.x.a===c.x.a&&k.x.z===c.x.z));
  return {sw,tw,last,set,first,ev,cols,since,sheet:win(sw,tw-1),site:win(tw,last),yrSheet:win(sw-52,tw-53),yrSite:win(tw-52,last-52)}}
function engSection(){const E=engStats(); if(!E.sheet||!E.site)return "";
  const d=w=>{const r=WEEKS.find(x=>x[0]===w); return r?new Date(r[1]+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}):""};
  const span=x=>x?`Weeks ${x.a}–${x.z} · ${x.n} week${x.n===1?"":"s"}`:"";
  const R=[["Players per week",x=>x.players,x=>x.toFixed(1)],["Challenges entered per week",x=>x.scores,x=>x.toFixed(0)],["Challenges per player",x=>x.per,x=>x.toFixed(1)],
    ["New players per week",x=>x.newp,x=>x.toFixed(2)],["Came back from the week before",x=>x.back,x=>Math.round(x*100)+"%"]];
  const ch=(v,v0,pct)=>{if(v0==null||!v0)return ""; const c=pct?Math.round((v-v0)*100):Math.round((v/v0-1)*100); return ` <small class="${c>0?"up":c<0?"slip":""}">${c>0?"+":""}${c}${pct?" pts":"%"}</small>`};
  const cell=(x,f,g,prev,pct)=>x?`<td class="num">${g(f(x))}${prev?ch(f(x),f(prev),pct):""}</td>`:`<td class="num">–</td>`;
  const tbl=(cols)=>`<table class="engt"><thead><tr><th></th>${cols.map(c=>`<th title="${esc(c.tip||"")}">${c.h}<small>${c.x?span(c.x):c.w?`from Week ${c.w}, none finished yet`:""}</small></th>`).join("")}</tr></thead><tbody>${
    R.map(([lab,f,g],ri)=>`<tr><th>${lab}</th>${cols.map((c,i)=>cell(c.x,f,g,i?cols[i-1].x:null,ri===4)).join("")}</tr>`).join("")}</tbody></table>`;
  // compared with a year earlier: one period at a time, picked in the dropdown (the table's columns; by default the newest with 4+ finished weeks)
  const yrOf=x=>{if(!x)return null; let n=0; for(let w=x.a-52;w<=x.z-52;w++)if(E.set[w])n++; return n?engWin(E,x.a-52,x.z-52):null};
  const sep=E.cols.filter(c=>c.x), yoyCols=sep.concat(E.since||[]), yi=yoyCols[ENG_YOY]?ENG_YOY:Math.max(0,sep.map(c=>c.x.n>=4).lastIndexOf(true)), yc=yoyCols[yi];
  const yoy=cols=>`<table class="engt"><thead><tr><th></th>${cols.map(c=>`<th>${c.h}<small>${c.a&&c.b?`Weeks ${c.a.a}–${c.a.z} → ${c.b.a}–${c.b.z}`:""}</small></th>`).join("")}</tr></thead><tbody>${
    R.map(([lab,f,g],ri)=>`<tr><th>${lab}</th>${cols.map(c=>c.a&&c.b?`<td class="num">${g(f(c.a))} → ${g(f(c.b))}${ch(f(c.b),f(c.a),ri===4)}</td>`:`<td class="num">–</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  // players per week: the same weeks a year earlier with this year's on top, on one scale, with the event lines
  const wdate=w=>(WEEKS.find(x=>x[0]===w)||[])[1]||"", Y=String(new Date().getFullYear());
  const ws=[]; for(let w=TW_MAX-60;w<=TW_MAX;w++)if(E.set[w]&&wdate(w).slice(0,4)===Y)ws.push(w);
  const wsY=ws.map(w=>w-52).filter(w=>E.set[w]); if(wsY.length){const Yp=String(+Y-1); for(let w=wsY[wsY.length-1]+1;E.set[w]&&wdate(w).slice(0,4)===Yp;w++)wsY.push(w)}   // and the rest of last year
  const mx=Math.max(...ws.concat(wsY).map(w=>E.set[w].size)), W=620, H=120;
  // a recruitment post's dot sits at the top of its own week's bar (this year's, also on last year's chart)
  const rpY=w=>E.set[w]?H-E.set[w].size/mx*(H-44):44, rpNew=w=>E.set[w]?[...E.set[w]].filter(k=>E.first[k]===w).length:0;   // (+N above the dot: new players that week)
  const chart=(L,shift,last,over)=>{const bw=W/L.length, x=w=>L.indexOf(w)*bw;
    // +N labels sit above the taller of the week's two bars; last year's gray one first, this year's green or purple one above it
    const top=w=>Math.min(rpY(w),over&&E.set[w+shift]?rpY(w+shift):1e9), grey=w=>over&&rpNew(w)>0, upY=(w,y0)=>grey(w)?top(w)-15:y0;
    // a dashed line where something happened (hover for what); every other label is a row lower so close ones don't overlap; a label that would run off the end goes on the line's left
    const mark=(w,lab,row,tip)=>{if(!L.includes(w))return ""; const m=x(w)+bw/2, end=m+3+lab.length*5.4>W;   // (in the middle of its week, like the recruitment posts)
      return `<g${shift?' opacity=".55"':""}><title>${esc(tip||lab)}${shift?`, a year later`:""} (Week ${w+shift})</title><line x1="${m}" x2="${m}" y1="4" y2="${H}" stroke="var(--accent)" stroke-dasharray="3 3"/><text x="${end?m-3:m+3}" y="${12*(row||1)}" fill="var(--accent)" font-size="10"${end?' text-anchor="end"':""}>${lab}</text></g>`};
    return `<svg class="engchart" viewBox="0 0 ${W} ${H+16}" role="img" aria-label="Players per week, Weeks ${L[0]} to ${L[L.length-1]}">${L.map(w=>{const h=E.set[w].size/mx*(H-44);
      const o=over&&E.set[w+shift], ho=o?E.set[w+shift].size/mx*(H-44):0;
      const base=`<rect x="${x(w)+1}" y="${H-h}" width="${bw-2}" height="${h}" rx="1.5" fill="${shift?"#5b6478":w===TW_MAX?"var(--muted)":w>=E.tw?"var(--s-green)":w>=E.sw?"var(--s-blue)":"#3a4256"}"><title>Week ${w}${w===TW_MAX?" (so far)":""}: ${E.set[w].size} players</title></rect>`;
      if(!o)return base;
      // this year higher: its bar behind last year's; lower or the same: a line at its height across last year's bar, so the gray shows under it
      const tt=`<title>Week ${w+shift}${w+shift===TW_MAX?" (so far)":""}: ${E.set[w+shift].size} players · a year earlier, Week ${w}: ${E.set[w].size}</title>`;
      return E.set[w+shift].size>E.set[w].size?`<rect x="${x(w)+1}" y="${H-ho}" width="${bw-2}" height="${ho}" rx="1.5" fill="var(--accent)">${tt}</rect>`+base
        :base+`<rect x="${x(w)+1}" y="${H-ho-1.5}" width="${bw-2}" height="3" rx="1" fill="var(--accent)">${tt}</rect>`}).join("")}
      ${E.ev.map((e,i)=>mark(e.w-shift,e.lab,i%2?2:1,e.tip)).join("")}${rpW.filter(r=>L.includes(r.w-shift)).map(r=>`<g><title>Recruitment post${r.n>1?`s (${r.n})`:""}: ${esc(r.d)} (Week ${r.w}) · ${rpNew(r.w)} new player${rpNew(r.w)===1?"":"s"} that week</title><line x1="${x(r.w-shift)+bw/2}" x2="${x(r.w-shift)+bw/2}" y1="${rpY(r.w)}" y2="${H}" stroke="var(--s-purple)" stroke-width="2" stroke-dasharray="1 3"/><circle cx="${x(r.w-shift)+bw/2}" cy="${rpY(r.w)}" r="3" fill="var(--s-purple)"/><text x="${x(r.w-shift)+bw/2}" y="${upY(r.w-shift,rpY(r.w)-6)}" text-anchor="middle" font-size="9" font-weight="700" fill="var(--s-purple)" stroke="var(--panel,#161a22)" stroke-width="3" paint-order="stroke">+${rpNew(r.w)}</text></g>`).join("")}${over?L.filter(grey).map(w=>{const n=rpNew(w);   // a gray +N: last year's new players that week
        return `<text x="${x(w)+bw/2}" y="${top(w)-4}" text-anchor="middle" font-size="9" font-weight="700" fill="#8b93a7" stroke="var(--panel,#161a22)" stroke-width="3" paint-order="stroke"><title>Week ${w}: ${n} new player${n===1?"":"s"}</title>+${n}</text>`}).join(""):""}${L.filter(w=>!rpW.some(r=>r.w===w+shift)&&rpNew(w+shift)>0).map(w=>{const n=rpNew(w+shift);   // a green +N: new players in a week without a recruitment post
        return `<text x="${x(w)+bw/2}" y="${upY(w,top(w)-4)}" text-anchor="middle" font-size="9" font-weight="700" fill="var(--s-green)" stroke="var(--panel,#161a22)" stroke-width="3" paint-order="stroke"><title>Week ${w+shift}: ${n} new player${n===1?"":"s"}, no recruitment post</title>+${n}</text>`}).join("")}<text x="0" y="${H+13}" fill="var(--muted)" font-size="10">Week ${L[0]}${shift?` / ${L[0]+shift}`:""}</text><text x="${W}" y="${H+13}" fill="var(--muted)" font-size="10" text-anchor="end">Week ${L[L.length-1]}${shift&&E.set[L[L.length-1]+shift]?` / ${L[L.length-1]+shift}${L[L.length-1]+shift===TW_MAX?" (so far)":""}`:!shift&&last?" (so far)":""}</text></svg>`};
  // the recruitment posts' weeks (loaded with the Recruitment post section's list)
  if(ACCT.rposts===undefined){ACCT.rposts=[]; ACCT.rpLoading=true; rpLoad().finally(()=>{ACCT.rpLoading=false; try{if($("acct").open&&ACCT.tab==="admin")acctDraw()}catch(e){}})}
  const rpW=[]; (ACCT.rposts||[]).forEach(r=>{let w=0; try{w=weekOfDate(r.on)[0]}catch(e){} if(!w)return; const d=new Date(r.on+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}), o=rpW.find(x=>x.w===w); if(o){o.n++; o.d+=", "+d}else rpW.push({w,d,n:1})});
  const svgY=wsY.length?chart(wsY,52,false,true):"";
  const rpKey=rpW.length?` <span class="englg" style="background:var(--s-purple);width:3px;border-radius:0"></span> recruitment posts, with that week's new players (hover for the date).`:"";
  return `<div class="adm acctsec engsec"><h3>Engagement</h3>
    <p class="dim">Each column runs from its event to the next one (“Before all” is the 12 weeks before them). ${E.ev.map((e,i)=>{const t=e.tip.replace(/ \(.*\)$/,""); return `${esc(i&&/^[A-Z][a-z]/.test(t)?t.charAt(0).toLowerCase()+t.slice(1):t)} in Week ${e.w}`}).join(", ")}. Hover a heading or a dashed line for more. Complete weeks only: Week ${TW_MAX} isn't finished yet. Each change compares with the column to its left.</p>
    ${tbl(E.cols.map(c=>({h:c.lab,tip:c.tip,x:c.x,w:c.w})))}
    <h4>Compared with the same weeks a year earlier</h4><p class="dim">2025 → 2026 over the same stretch of weeks, so a seasonal rise isn't mistaken for the sheet's or website's doing.</p>
    ${yc?`<div class="row fetchwk"><label class="dim" for="engyoy">Weeks</label><select id="engyoy">${yoyCols.map((c,i)=>`<option value="${i}"${i===yi?" selected":""}>${esc(c.lab)} (Weeks ${c.x.a}–${c.x.z})</option>`).join("")}</select></div>
    ${yoy([{h:yc.lab,a:yrOf(yc.x),b:yc.x}])}`:""}
    ${svgY?`<h4>Players per week, ${+Y-1} and ${Y}</h4><p class="dim"><span class="englg" style="background:#5b6478"></span> ${+Y-1} and <span class="englg" style="background:var(--accent)"></span> ${Y}, week for week on the same scale (a line where ${Y} is lower or the same); the dashed lines are where this year's events fall.${rpKey} <span style="color:var(--s-green);font-weight:700">+N</span>: new players in a week without a recruitment post; <span style="color:#8b93a7;font-weight:700">+N</span>: ${+Y-1}'s new players.</p>${svgY}`:""}
    <p class="dim">These show what changed, not why: seasons, song picks and word of mouth play a part too.</p></div>`}
// Admin tab: do weeks with more bonus songs bring more players, or more scores from the same players? Finished weeks
// since the first bonus song, grouped by how many bonus challenges the week had. "Vs nearby weeks" compares each week's
// players with the median of the 4 weeks either side, so growth or a quiet season over the years doesn't count.
function bonusPartSection(){const I=sbIx(), end=TW_MAX-1, wk={};
  Object.entries(I.wk).forEach(([k,W])=>W.forEach(w=>{(wk[w]=wk[w]||{p:new Set()}).p.add(k)}));
  const ok=c=>c[3]&&!/^n\/a$/i.test(c[3]), rows=[];
  Object.keys(SB.weeks).map(Number).filter(w=>w<=end).forEach(w=>{const C=SB.weeks[w].filter(ok); if(!C.length)return;
    rows.push({w,b:C.filter(c=>/bonus/i.test(c[2])).length,n:new Set(C.flatMap(c=>c[6].map(x=>SB.names[x[0]].replace(/[*~]+$/,"").toLowerCase()))).size,
      e:C.reduce((a,c)=>a+c[6].length,0),nw:Object.values(I.wk).filter(W=>W[0]===w).length})});
  const first=(rows.find(r=>r.b>0)||{}).w; if(!first)return "";
  const by={}; rows.forEach(r=>by[r.w]=r);
  const med=a=>{const s=a.slice().sort((x,y)=>x-y), m=s.length>>1; return s.length?(s.length%2?s[m]:(s[m-1]+s[m])/2):null};
  rows.forEach(r=>{const near=[]; for(let y=r.w-4;y<=r.w+4;y++)if(y!==r.w&&by[y])near.push(by[y].n); const m=med(near); r.rel=m?r.n/m:null});
  const G=[["Few bonus songs (0–2)",r=>r.b<=2],["Some (3–6)",r=>r.b>=3&&r.b<=6],["Many (7+)",r=>r.b>=7]];
  const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
  const table=(from,lab)=>{const R=rows.filter(r=>r.w>=from);
    return `<h4>${lab} <small class="dim">Weeks ${from}–${end}</small></h4><table class="engt"><thead><tr><th></th><th>Weeks</th><th title="Players with a score that week">Players</th><th title="Each week's players compared with the median of the 4 weeks before and after it">Vs nearby weeks</th><th title="Scores per player that week">Scores each</th><th title="Players whose first week it was">New players</th></tr></thead><tbody>${
      G.map(([g,f])=>{const L=R.filter(f); if(!L.length)return `<tr><th>${g}</th><td class="num">0</td><td class="num">–</td><td class="num">–</td><td class="num">–</td><td class="num">–</td></tr>`;
        const rel=avg(L.map(r=>r.rel).filter(x=>x!=null)), d=rel!=null?Math.round((rel-1)*1000)/10:null;
        return `<tr><th>${g}</th><td class="num">${L.length}</td><td class="num">${avg(L.map(r=>r.n)).toFixed(1)}</td><td class="num">${d==null?"–":(d>0?"+":"")+d.toFixed(1)+"%"}</td><td class="num">${avg(L.map(r=>r.e/r.n)).toFixed(1)}</td><td class="num">${avg(L.map(r=>r.nw)).toFixed(2)}</td></tr>`}).join("")}</tbody></table>`};
  return `<div class="adm acctsec engsec"><h3>Bonus songs and participation</h3>
    <p class="dim">Finished weeks grouped by how many bonus challenges they had, on top of the main challenges (12 a week since Week 650). <b>Vs nearby weeks</b> compares each week's players with the 4 weeks either side, so the championship growing or a quiet season isn't mistaken for the bonus songs' doing. <b>Scores each</b>: scores per player that week.</p>
    ${end-103>first?table(end-103,"Last 2 years"):""}${table(first,"Since the first bonus song")}
    <p class="dim">These show what went together, not why: song picks, seasons and other changes play a part too.</p></div>`}
// the Friday post and the recruitment post remind you on their day: a badge on the profile button, the tab and the
// section, from Friday (Saturday) in your own time until you copy the post that day
const isCurHost=()=>{try{return !!hostIssueWeek()}catch(e){return false}};
// Friday post marked as posted (improve_posted, item "friposted" for the running week): {at, by_player} or null
const friPosted=w=>{try{hmImpLoad(); return (hmImpPosted()[w]||{}).friposted?((HM_IMP.log||{})[w]||[]).find(r=>r.item==="friposted")||{}:null}catch(e){return null}};
function friDue(){try{return (isCurHost()||!!ACCT.admin)&&hostTab()&&new Date().getDay()===5&&!friPosted(TW_MAX)&&!!friText()}catch(e){return false}}
// the recruitment post counts as done once a link for the running week is saved (or one posted today)
const rpDone=()=>{try{const L=ACCT.rposts||[], n=rpWeek(); return L.some(r=>{try{return weekOfDate(r.on)[0]>=n}catch(e){return false}})}catch(e){return false}};
// 📢 (admins): from when the new week has started until a recruitment post is added for it, on Saturday and Sunday only (your own time).
// A week has started once its forum post link is added, the week close countdown of the week before has run out, or the winners list
// of the week before has been made
function weekStarted(n){try{return !!(WPOSTS&&WPOSTS[n])||!!(closeFor(n-1)&&Date.now()>=new Date(closeFor(n-1).ends_at).getTime())||(WIN_WEEK>=n-1&&WIN_WEEK>0)}catch(e){return false}}
const rpWeek=()=>[TW_NEXT,TW_MAX].find(n=>n&&weekStarted(n))||0;
function rpDue(){try{if(!ACCT.admin||![6,0].includes(new Date().getDay())||!rpWeek())return false; if(ACCT.rposts===undefined){ACCT.rposts=[]; ACCT.rpLoading=true; rpLoad().finally(()=>{ACCT.rpLoading=false; try{acctBtn()}catch(e){}})} return !ACCT.rpLoading&&ACCT.rposts!=null&&!rpDone()}catch(e){return false}}
const friBadge=()=>!hmImpWait()&&friDue()?`<span class="nbadge nbemo" data-bk="fri" title="It's Friday: time for the Friday post">📣</span>`:"";
const rpBadge=()=>rpDue()?`<span class="nbadge nbemo" data-bk="rp" title="Week ${rpWeek()} has started: time for the recruitment post">📢</span>`:"";
function friSection(){if(new Date().getDay()!==5)return "";   // only on Fridays (your own time), and not worked out on other days
  const t=friText(); if(!t)return "";
  return `<div class="adm acctsec hlbox fribox"><h3>Friday post${friBadge()}</h3><p class="dim">A reminder for the forum thread before the weekend: play streaks with no score yet this week, and this week's challenges nobody can win yet, each with the players in that class who've played other challenges this week but not that one.</p>
    <div id="fritext" class="hlrich">${friHtml()}</div><div class="row"><button type="button" class="btn ghost" data-fricopy>Copy</button>${friPosted(TW_MAX)?`<button type="button" class="btn ghost" disabled title="Marked as posted">Posted ✓</button>`:`<button type="button" class="btn ghost" data-friposted title="Once it's in the forum: stop the 📣 reminder">Mark as posted</button>`}</div></div>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-friposted]"); if(!b||b.disabled)return;
  if(!confirm("Mark this Friday post as posted? Everyone sees who marked it, and the 📣 reminder goes."))return;
  hmImpMark(TW_MAX,["friposted"]); try{acctBtn(); if($("acct").open)acctDraw()}catch(err){}});
// Copy: formatted (bold kept, for the forum's editor) with the plain text alongside (copying doesn't mark it posted)
document.addEventListener("click",e=>{const b=e.target.closest("[data-fricopy]"); if(!b)return; const plain=friText(), lab=b.textContent, ok=()=>{b.textContent="Copied ✓"; setTimeout(()=>b.textContent=lab,1500)};
  try{if(b.dataset.fricopy!=="plain"&&window.ClipboardItem&&navigator.clipboard.write)
        navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([friHtml()],{type:"text/html"}),"text/plain":new Blob([plain],{type:"text/plain"})})]).then(ok,()=>navigator.clipboard.writeText(plain).then(ok));
      else navigator.clipboard.writeText(plain).then(ok)}catch(err){}});
// Recruitment posts (Admin tab): links to the recruitment posts already made, newest first, kept in the database
// (recruit_posts.sql). ACCT.rposts: undefined = not loaded yet, null = the table isn't set up, else the rows.
// Each link has the date it was posted (posted_on), set when it's added and correctable in Edit; its week comes from that date.
// ACCT.rpNoDate: the table is from before posted_on existed (the dates then are when the link was added).
async function rpLoad(){if(!ACCT.sb||!ACCT.admin)return;
  let {data,error}=await ACCT.sb.from("recruit_posts").select("id,url,week,set_by,created_at,posted_on"); ACCT.rpNoDate=false;
  if(error&&/posted_on/i.test(error.message||"")){({data,error}=await ACCT.sb.from("recruit_posts").select("id,url,week,set_by,created_at")); ACCT.rpNoDate=!error}
  ACCT.rposts=error?null:(data||[]).filter(r=>/^https?:\/\//i.test(r.url||"")).map(r=>({...r,on:r.posted_on||rpIso(new Date(r.created_at))})).sort((a,b)=>b.on.localeCompare(a.on)||String(b.created_at).localeCompare(String(a.created_at)));
  try{if($("acct").open&&ACCT.tab==="admin")acctDraw()}catch(e){}}
const rpIso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");   // a local date as YYYY-MM-DD
function rpSection(){const t=nyAt(weekAt(TW_MAX)[1]), when=new Date(t).toLocaleString(undefined,{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
  if(ACCT.rposts===undefined){ACCT.rposts=[]; ACCT.rpLoading=true; rpLoad().finally(()=>{ACCT.rpLoading=false})}
  const L=ACCT.rposts, ed=!!ACCT.editRp, day=d=>fmtDate(new Date(d+"T12:00:00"),{month:"short",day:"numeric",year:"numeric"}), wk=d=>{try{return weekOfDate(d)[0]}catch(e){return 0}};
  return `<div class="adm acctsec hlbox rpbox"><h3>Recruitment post${rpBadge()}</h3>
    <p class="dim">For Reddit. Best posted right after a new week starts, Saturdays at around ${WEEK_END_TXT} (next: about <b>${esc(when)}</b> your time; the exact time depends on when the host posts the new week), so readers get a fresh set of songs and the whole week to play. Replying to comments keeps the thread near the top.</p>
    ${L==null?`<p class="dim">Not set up yet: run build/supabase/recruit_posts.sql in Supabase.</p>`:`<p class="apprhead"><span class="dim">Links to the recruitment posts made so far, newest first.${ACCT.rpLoading?" Loading…":L.length?"":" None added yet."}</span>${L.length?`<button type="button" class="btn ghost small" data-rpedit>${ed?"Done":"Edit"}</button>`:""}</p>
    ${ACCT.rpNoDate?`<p class="dim">To give each post its own date, run build/supabase/recruit_posts.sql in Supabase again.</p>`:""}
    ${L.length?`<ul class="rplinks">${L.map(r=>`<li><span><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.url)}</a><small>${wk(r.on)?`Week ${wk(r.on)} · `:""}${esc(day(r.on))}${r.set_by?` · added by ${esc(r.set_by)}`:""}</small></span>${ed?`<span class="rped">${ACCT.rpNoDate?"":`<input type="date" data-rpdate="${esc(String(r.id))}" value="${esc(r.on)}" max="${rpIso(new Date())}" aria-label="Date posted">`}<button type="button" class="btn ghost" data-rpdel="${esc(String(r.id))}">Remove</button></span>`:""}</li>`).join("")}</ul>`:""}
    <div class="row rpadd">${ACCT.rpNoDate?"":`<input type="date" id="rpon" value="${rpIso(new Date())}" max="${rpIso(new Date())}" aria-label="Date posted" title="The date it was posted">`}<input type="url" id="rpurl" placeholder="https://" style="flex:1;min-width:0"><button type="button" class="btn" data-rpadd>Save</button></div>`}</div>`}
document.addEventListener("click",async e=>{if(e.target.closest("[data-rpedit]")){ACCT.editRp=!ACCT.editRp; acctDraw(); return}
  const a=e.target.closest("[data-rpadd]"), d=e.target.closest("[data-rpdel]"); if((!a&&!d)||!ACCT.admin)return;
  if(a){const v=($("rpurl").value||"").trim(), on=$("rpon")&&$("rpon").value; if(!/^https?:\/\/\S+$/i.test(v)){alert("Paste the post's full address (starting with https://).");return}
    if($("rpon")&&!/^\d{4}-\d\d-\d\d$/.test(on||"")){alert("Pick the date it was posted.");return}
    const row={url:v,week:on?(()=>{try{return weekOfDate(on)[0]}catch(x){return TW_MAX}})():TW_MAX,set_by:ACCT.claim&&ACCT.claim.player||null}; if(on)row.posted_on=on;
    const {error}=await ACCT.sb.from("recruit_posts").insert(row);
    if(error){alert(/duplicate|unique/i.test(error.message)?"That link is already in the list.":/relation|does not exist|schema cache/i.test(error.message)?"Not set up yet: run build/supabase/recruit_posts.sql in Supabase.":"Couldn't save it: "+error.message);return}
  }   // (a link for the running week clears Saturday's 📢 reminder)
  else{if(!confirm("Remove this link from the list?"))return; const {error}=await ACCT.sb.from("recruit_posts").delete().eq("id",d.dataset.rpdel); if(error){alert("Couldn't remove it: "+error.message);return}}
  await rpLoad(); try{acctBtn()}catch(x){}});
// Edit: correcting the date a post was made
document.addEventListener("change",async e=>{const i=e.target.closest&&e.target.closest("[data-rpdate]"); if(!i||!ACCT.admin)return; const on=i.value; if(!/^\d{4}-\d\d-\d\d$/.test(on))return;
  const {error}=await ACCT.sb.from("recruit_posts").update({posted_on:on,week:(()=>{try{return weekOfDate(on)[0]}catch(x){return null}})()}).eq("id",i.dataset.rpdate);
  if(error){alert(/permission|policy|posted_on/i.test(error.message)?"Dates can't be changed yet: run build/supabase/recruit_posts.sql in Supabase again.":"Couldn't change the date: "+error.message);return}
  await rpLoad()});
function siSection(){const cur=TW_MAX, now=siLab(cur), [a]=siRange(now,cur), ids=[now]; if(cur!==a)return "";   // only in a new season's first week
  const id=ACCT.siId&&ids.includes(ACCT.siId)?ACCT.siId:ids[0];
  return `<div class="adm acctsec hlbox sibox"><h3>Season introduction <select class="hlsel" data-siid>${ids.map(x=>`<option value="${x}"${x===id?" selected":""}>Season ${seasonNum(x)} (${x})</option>`).join("")}</select></h3>
    <p class="dim">What the season is, when it runs, how points are scored and the season awards, ready to copy into a forum post for new and current players.</p><pre id="sitext">${esc(siText(id))}</pre><div class="row"><button type="button" class="btn ghost" data-sicopy>Copy</button></div></div>`}
document.addEventListener("change",e=>{const s=e.target.closest("[data-siid]"); if(!s)return; ACCT.siId=s.value; const el=document.querySelector(".acctdlg .sibox"); if(el)el.outerHTML=siSection()});
document.addEventListener("click",e=>{const b=e.target.closest("[data-sicopy]"); if(!b)return; const t=$("sitext").textContent; try{navigator.clipboard.writeText(t).then(()=>{b.textContent="Copied ✓"; setTimeout(()=>b.textContent="Copy",1500)})}catch(err){}});
// first-visit explainer: shown until closed (remembered on this device)
(function(){const el=$("newhere"); if(!el)return; let seen=false; try{seen=localStorage.getItem("rsc-newhere")==="1"}catch(e){} if(!seen)el.hidden=false;
  $("newherex").addEventListener("click",()=>{el.hidden=true; lsSet("rsc-newhere","1")})})();
document.addEventListener("change",e=>{const s=e.target.closest("[data-hlweek]"); if(!s)return; ACCT.hlWeek=+s.value; const t=document.querySelector(".acctdlg #hltext"), el=t&&t.closest(".hlbox"); if(el)el.outerHTML=hlSection()});
// Copy: the formatted text (bold kept, for the forum's editor) with the plain text alongside it; "Copy as plain text": the plain text alone
document.addEventListener("click",e=>{const b=e.target.closest("[data-hlcopy]"); if(!b)return; const w=+$("hltext").dataset.w;
  const plain=hlText(w), lab=b.textContent, ok=()=>{b.textContent="Copied ✓"; setTimeout(()=>b.textContent=lab,1500)};
  try{if(b.dataset.hlcopy!=="plain"&&window.ClipboardItem&&navigator.clipboard.write)
        navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([hlHtml(w)],{type:"text/html"}),"text/plain":new Blob([plain],{type:"text/plain"})})]).then(ok,()=>navigator.clipboard.writeText(plain).then(ok));
      else navigator.clipboard.writeText(plain).then(ok)}catch(err){}});
// medals and glowing panels only animate while they're on screen: a profile can show hundreds of medals, and every glow, shine and sparkle costs a repaint
(function medalsOnScreen(){if(!("IntersectionObserver" in window)||!("MutationObserver" in window))return;
  const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle("moff",!e.isIntersecting)),{rootMargin:"80px"}), seen=new WeakSet();
  const add=m=>{if(!seen.has(m)){seen.add(m); m.classList.add("moff"); io.observe(m)}};
  const SEL=".medals,#perfect,.ring,.elogrid,.panel.hof,.panel.glowrim,.panel.starry,.panel.amber,.panel.gloom,.panel.rkhead";   // (everything that animates)
  const scan=n=>{if(n.nodeType!==1)return; if(n.matches(SEL))add(n); n.querySelectorAll(SEL).forEach(add)};
  scan(document.body); new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(scan))).observe(document.body,{childList:true,subtree:true})})();
// ---------- title decorations: the championship's anniversary week gets balloons; the rest of October, a ghost ----------
const THEME_NAMES={halloween:"👻 Halloween",fri13:"🐈‍⬛ Friday the 13th",xmas:"🎄 Christmas",newyear:"🎆 New Year",valentine:"💘 Valentine's Day",stpat:"🍀 St Patrick's Day",thanks:"🦃 Thanksgiving",easter:"🐣 Easter",fools:"🤡 April Fools",ann:"🎈 Championship Anniversary",mile:"💯 Milestone week (every 100th)",none:"No theme"};
// the week a date falls in (from the sheet's weeks, stepping on past its end)
function weekOfDate(iso){const d=new Date(iso+"T12:00:00"), c=new Date(cur[1]+"T12:00:00"); let i=curIdx+Math.floor((d-c)/(7*864e5)); while(i>0&&weekAt(i)[1]>iso)i--; while(weekAt(i+1)[1]<=iso)i++; return weekAt(i)}
// the automatic theme for a date: the championship's anniversary week first, then every 100th week, then the holidays
function autoTheme(iso){const wk=weekOfDate(iso), md=iso.slice(5), y=+iso.slice(0,4), td=new Date(iso+"T12:00:00");
  // Thanksgiving: the fourth Thursday of November, with the days around it (Monday to Sunday)
  const n1=new Date(y,10,1,12), tg=new Date(y,10,1+((4-n1.getDay()+7)%7)+21,12), dT=Math.round((td-tg)/864e5);
  const inR=(a,b)=>md>=a&&md<=b, e=easter(y), dE=Math.round((td-new Date(e.getFullYear(),e.getMonth(),e.getDate(),12))/864e5);
  return /Champ.*Anniversary/i.test(wk[3]||"")?"ann":wk[0]%100===0?"mile":md==="04-01"?"fools":(/Friday the 13th/.test(wk[3]||"")||(td.getDate()===13&&td.getDay()===5))?"fri13":(md==="12-31"||inR("01-01","01-06"))?"newyear":inR("12-01","12-26")?"xmas":(dT>=-3&&dT<=3)?"thanks":inR("02-11","02-17")?"valentine":inR("03-14","03-20")?"stpat":(dE>=-6&&dE<=1)?"easter":md.slice(0,2)==="10"?"halloween":""}
// an admin's choice for the date wins (the newest one, if they overlap); "none" switches the theme off
function themeSet(iso){return (THEMES_DB||[]).filter(t=>t.starts<=iso&&t.ends>=iso).sort((a,b)=>b.id-a.id)[0]||null}
function themeFor(iso){const o=themeSet(iso); return o?(o.theme==="none"?"":o.theme):autoTheme(iso)}
function titleDeco(){const h=$("sitetitle"); if(!h)return;
  const force=(/[?&]deco=(\w+)/.exec(location.search)||[])[1], pick=force||themeFor(todayISO);
  if(h.dataset.deco===pick)return; h.dataset.deco=pick; h.className=h.className.replace(/\bdeco-\w+/g,"").trim(); h.innerHTML="Rocksmith Championship"; h.title="";
  if(!pick)return;
  const T="Rocksmith Championship", css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const balloon=c=>`<svg viewBox="0 0 20 44" aria-hidden="true"><path d="M10 26c1 6-3 9 0 17" stroke="#c9ced8" stroke-width=".8" fill="none"/><ellipse cx="10" cy="12" rx="8.4" ry="10.6" fill="${c}"/><path d="M8.6 22.4h2.8l-1.4 2.6z" fill="${c}"/><ellipse cx="7" cy="8" rx="2.2" ry="3.4" fill="#fff" opacity=".35"/></svg>`;
  const balloons=t=>`<span class="balloons" title="${esc(t)}">${["--s-red","--s-yellow","--s-blue"].map(v=>balloon(css(v)||"#ef4e59")).join("")}</span>`;
  const D={
    ann:()=>{const yrs=(/(\d+)\s*Year/i.exec(cur[3]||"")||[])[1]; return [T+balloons((cur[3]||"Anniversary").replace(/\bRS ?2014\b/,"Rocksmith 2014").replace(/\bChamp\b/,"Championship")),`Happy ${yrs?yrs+"th ":""}anniversary, Rocksmith Championship!`]},
    mile:()=>[T+`<span class="goldnum" title="Week ${cur[0]} of the championship!">${cur[0]}</span>`,`Week ${cur[0]} of the championship!`],
    fools:()=>[`Rocksmith Ch<span class="afl">u</span>mpionship`,"April Fools!"],
    fri13:()=>[T+`<span class="deco cat" aria-hidden="true">🐈‍⬛</span>`,"Friday the 13th"],
    newyear:()=>[T+`<span class="deco fw" aria-hidden="true">🎆<i>✦</i><i>✦</i><i>✦</i></span>`,"Happy New Year!"],
    xmas:()=>[T+`<span class="deco tree" aria-hidden="true">🎄</span><span class="snow" aria-hidden="true"><i>✻</i><i>✼</i><i>✻</i><i>❋</i><i>✼</i></span>`,"Merry Christmas!"],
    valentine:()=>[T+`<span class="deco hearts" aria-hidden="true">💘<i>💗</i><i>💗</i></span>`,"Happy Valentine's Day!"],
    stpat:()=>[T+`<span class="deco clover" aria-hidden="true">🍀</span>`,"Happy St Patrick's Day!"],
    easter:()=>[T+`<span class="deco chick" aria-hidden="true">🐣</span>`,"Happy Easter!"],
    thanks:()=>[T+`<span class="deco turkey" aria-hidden="true">🦃</span><span class="snow leaves" aria-hidden="true"><i>🍂</i><i>🍁</i><i>🍂</i><i>🍁</i><i>🍂</i></span>`,"Happy Thanksgiving!"],
    halloween:()=>[T+`<span class="deco boo" aria-hidden="true">👻</span>`,"Happy Halloween!"]};
  if(!D[pick])return; const [html,tt]=D[pick](); h.innerHTML=html; h.title=tt; h.classList.add("deco-"+pick);
  if(pick==="fools")setTimeout(()=>{const u=h.querySelector(".afl"); if(u){u.classList.add("fix"); setTimeout(()=>{u.textContent="a"; u.classList.remove("fix"); u.style.color="inherit"; h.insertAdjacentHTML("beforeend",`<span class="deco clown" title="April Fools!">🤡</span>`)},260)}},2600)}   // (the title corrects itself)
titleDeco();
function themesGot(d){if(!Array.isArray(d))return; THEMES_DB=d; try{localStorage.setItem("rsc-themes",JSON.stringify(d))}catch(e){} titleDeco();
  const el=document.querySelector(".acctdlg .thsec"); if(el)el.outerHTML=themeSection()}
if(THEMES_EARLY)THEMES_EARLY.then(themesGot);
// ---------- Admin: the website theme schedule ----------
function themeSection(){const today=todayISO, ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`, add=(x,n)=>{const d=new Date(x+"T12:00:00"); d.setDate(d.getDate()+n); return ymd(d)};
  const nm=t=>THEME_NAMES[t]||t||"No theme", fd=x=>new Date(x+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
  // the next 12 months, day by day, grouped into runs of the same theme
  const runs=[]; for(let i=0;i<366;i++){const dIso=add(today,i), o=themeSet(dIso), t=o?(o.theme==="none"?"":o.theme):autoTheme(dIso), src=o?"set":"auto", L=runs[runs.length-1];
    if(L&&L.t===t&&L.src===src&&L.o===o)L.b=dIso; else runs.push({t,src,o,a:dIso,b:dIso})}
  const sched=runs.filter(r=>r.t||r.src==="set");
  const mine=(THEMES_DB||[]).filter(t=>t.ends>=today).sort((a,b)=>a.starts.localeCompare(b.starts));
  const now=themeFor(today), opts=Object.keys(THEME_NAMES).map(k=>`<option value="${k}">${esc(THEME_NAMES[k])}</option>`).join("");
  return `<div class="adm acctsec thsec"><h3>Website theme</h3>
    <p>Showing now: <b>${esc(nm(now))}</b>${themeSet(today)?" <small class=\"dim\">(set by an admin)</small>":" <small class=\"dim\">(automatic)</small>"}</p>
    <div class="thform"><select data-thpick>${opts}</select><label>From <input type="date" data-thfrom value="${today}"></label><label>To <input type="date" data-thto value="${add(today,7)}"></label><button type="button" class="btn" data-thadd>Add</button></div>
    <p class="dim">Your dates win over the automatic holiday themes. Pick “No theme” to switch the automatic one off for those dates.${THEMES_DB===null?" (The schedule couldn't be read: run build/supabase/site_themes.sql once in Supabase.)":""}</p>
    ${mine.length?`<h4>Set by admins</h4><ul class="thl">${mine.map(t=>`<li><span>${esc(nm(t.theme))} · ${fd(t.starts)} – ${fd(t.ends)}${t.set_by?` <small class="dim">by ${esc(t.set_by)}</small>`:""}</span><button type="button" class="btn ghost small" data-thdel="${t.id}">Remove</button></li>`).join("")}</ul>`:""}
    <h4>Schedule for the next 12 months</h4><ul class="thl">${sched.map(r=>`<li><span>${fd(r.a)}${r.b!==r.a?` – ${fd(r.b)}`:""}</span><span>${esc(nm(r.t))} <small class="dim">${r.src==="set"?"set by an admin":"automatic"}</small>${r.t?` <a href="?deco=${r.t}" target="_blank" rel="noopener">preview ↗</a>`:""}</span></li>`).join("")}</ul></div>`}
async function themesReload(){const {data}=await ACCT.sb.from("site_themes").select("id,theme,starts,ends,set_by,created_at").order("id"); themesGot(data||[])}
document.addEventListener("click",async e=>{const a=e.target.closest("[data-thadd]"), d=e.target.closest("[data-thdel]"); if(!a&&!d)return; if(!ACCT.sb||!ACCT.admin)return;
  if(a){const box=a.closest(".thsec"), theme=box.querySelector("[data-thpick]").value, starts=box.querySelector("[data-thfrom]").value, ends=box.querySelector("[data-thto]").value;
    if(!starts||!ends||ends<starts){alert("Pick a From date on or before the To date.");return}
    const {error}=await ACCT.sb.from("site_themes").insert({theme,starts,ends,set_by:ACCT.claim&&ACCT.claim.player||null}); if(error){alert("Couldn't save: "+error.message);return}}
  else{const {error}=await ACCT.sb.from("site_themes").delete().eq("id",+d.dataset.thdel); if(error){alert("Couldn't remove: "+error.message);return}}
  await themesReload()});
// ---------- head-to-head (Players tab): every challenge two players both played, and who finished higher ----------
// finishing order is the scoreboard's (accuracy, then streak, then score); identical results count as a tie
const h2hNm=i=>SB.names[i].replace(/[*~]+$/,"").toLowerCase();
function h2hName(q){const k=String(q||"").trim().toLowerCase(); const p=PLAYERS.find(p=>p[0].toLowerCase()===k); return p?p[0]:null}
function h2hGames(a,b){const ka=a.toLowerCase(), kb=b.toLowerCase(), out=[];
  Object.keys(SB.weeks).map(Number).sort((x,y)=>x-y).forEach(w=>SB.weeks[w].forEach(c=>{if(!c[3]||/^n\/a$/i.test(c[3]))return;
    const ia=c[6].findIndex(e=>h2hNm(e[0])===ka), ib=c[6].findIndex(e=>h2hNm(e[0])===kb); if(ia<0||ib<0)return;
    const ea=c[6][ia], eb=c[6][ib], same=ea[1]===eb[1]&&ea[2]===eb[2]&&ea[3]===eb[3];
    out.push({w,c,ea,eb,r:same?0:ia<ib?1:-1})})); return out}
// the opponent to start with: who they've shared the most challenges with over the last year
function h2hRival(a){const ka=a.toLowerCase(), cnt={}; for(let w=TW_MAX-51;w<=TW_MAX;w++)(SB.weeks[w]||[]).forEach(c=>{if(!c[6].some(e=>h2hNm(e[0])===ka))return;
    c[6].forEach(e=>{const k=h2hNm(e[0]); if(k!==ka)cnt[k]=(cnt[k]||0)+1})});
  const k=Object.keys(cnt).sort((x,y)=>cnt[y]-cnt[x])[0]; return k?h2hName(k)||k:null}
function h2hRender(){const a=h2hName($("h2a").value), b=h2hName($("h2b").value), el=$("h2hbody");
  if(!a||!b){el.innerHTML=`<p class="dimtxt">${$("h2a").value&&!a||$("h2b").value&&!b?"Pick both names from the list as you type.":"Pick two players."}</p>`; return}
  if(a===b){el.innerHTML=`<p class="dimtxt">Pick two different players.</p>`; return}
  const G=h2hGames(a,b); if(!G.length){el.innerHTML=`<p class="dimtxt">${esc(a)} and ${esc(b)} haven't played the same challenge yet.</p>`; return}
  const rec=gs=>({w:gs.filter(x=>x.r>0).length,l:gs.filter(x=>x.r<0).length,t:gs.filter(x=>!x.r).length});
  const R=rec(G), tot=G.length, pa=Math.round(R.w/tot*100), pt=Math.round(R.t/tot*100);
  const avg=gs=>{const xs=gs.filter(x=>typeof x.ea[1]==="number"&&typeof x.eb[1]==="number"); return xs.length?xs.reduce((s,x)=>s+x.ea[1]-x.eb[1],0)/xs.length:null};
  const gap=avg(G);
  const elo=n=>[0,1,2].map(pi=>{try{const x=skAtE(pi,skKey(n),skW()); return x&&x[2]>=SKG_MIN?Math.round(x[1]):null}catch(e){return null}});
  const ea=elo(a), eb=elo(b);
  const paths=[0,1,2].map(pi=>{const gs=G.filter(x=>x.c[0]===pi); if(!gs.length)return ""; const r=rec(gs);
    return `<tr><th style="color:${["var(--s-orange)","var(--s-green)","var(--s-blue)"][pi]}">${PATHS[pi]}${ea[pi]!=null&&eb[pi]!=null?`<small class="h2helo" data-tip="Their Relative skill now on ${PATHS[pi]} (10+ games)">Skill ${ea[pi]} · ${eb[pi]}</small>`:""}</th><td class="num${r.w>r.l?" h2hw":""}">${r.w}</td><td class="num dim">${r.t||""}</td><td class="num${r.l>r.w?" h2hw":""}">${r.l}</td></tr>`}).join("");
  const pct=v=>typeof v==="number"?`${v}%`:"–";
  const last=G.slice(-10).reverse().map(x=>`<tr class="${x.r>0?"h2hrw":x.r<0?"h2hrl":""}"><td class="num"><span data-sbw="${x.w}" title="Open Week ${x.w} on the Scoreboard">${x.w}</span></td><td>${esc(x.c[3])} <small class="dim">${PATHS[x.c[0]]||""} · ${esc(x.c[2])}</small></td><td class="num${x.r>0?" h2hw":""}">${pct(x.ea[1])}</td><td class="num${x.r<0?" h2hw":""}">${pct(x.eb[1])}</td></tr>`).join("");
  el.innerHTML=`<div class="h2hrec"><div class="h2hn${R.w>R.l?" h2hw":""}"><b class="nm" data-goplayer="${esc(a)}">${esc(a)}</b><span>${R.w}</span></div>
      <div class="h2hmid">${R.t?`${R.t} tied`:""}<small>${tot} challenge${tot===1?"":"s"} together</small></div>
      <div class="h2hn r${R.l>R.w?" h2hw":""}"><b class="nm" data-goplayer="${esc(b)}">${esc(b)}</b><span>${R.l}</span></div></div>
    <div class="h2hbar" role="img" aria-label="${esc(a)} ${R.w}, tied ${R.t}, ${esc(b)} ${R.l}"><i style="width:${pa}%"></i><i class="t" style="width:${pt}%"></i><i class="b"></i></div>
    ${gap!=null?`<p class="dim h2hgap">${Math.abs(gap)<.05?`On those challenges they averaged the same accuracy.`:`On those challenges ${esc(gap>0?a:b)} averaged ${Math.abs(gap).toFixed(1)} points of accuracy higher.`}</p>`:""}
    <table class="h2ht"><thead><tr><th>Path</th><th class="num">${esc(a)}</th><th class="num">Tied</th><th class="num">${esc(b)}</th></tr></thead><tbody>${paths}</tbody></table>
    <h4>Latest challenges together</h4>
    <table class="h2ht"><thead><tr><th class="num">Wk</th><th>Song</th><th class="num">${esc(a)}</th><th class="num">${esc(b)}</th></tr></thead><tbody>${last}</tbody></table>`}
