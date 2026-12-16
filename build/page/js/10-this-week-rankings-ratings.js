// This Week: Rodman's Rankings over the 10 weeks up to the week shown (the week before, while a week is still running),
// worked out from the scoreboards like the Rankings tab's latest weeks; first place in each class (everyone sharing it)
function renderTwRk(){const w=twWeek, last=w===TW_LIVE?w-1:w, sec=$("tw-rksec"); if(!sec)return;
  if(!(last>=449&&last<=DATA_WEEK)){sec.hidden=true; return}
  const now=rkCompute(last), prev=rkCompute(last-1), LV=[["M","Masterclass"],["A","Advanced"],["I","Intermediate"],["B","Beginner"]];
  const ranked=o=>{const r=Object.entries(o||{}).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],undefined,{sensitivity:"base"})); let k=0; return r.map(([n,p],i)=>{if(i===0||p<r[i-1][1])k=i+1; return [k,n,p]})};
  // laid out like the Season box above: a heading line, then a column per path with each class's leader (shared firsts joined by =)
  const head=`<div class="tsh"><span class="tsn">👑 Rodman’s Rankings</span><span>Leaders over weeks ${last-9}–${last}, the last 10 finished weeks${w===TW_LIVE?" · this week counts once it's finished":""}</span></div>`;
  const cols=[0,1,2].map(pi=>{const rows=LV.map(([lv])=>{const N=ranked(now[pi+"|"+lv]), P={}; ranked(prev[pi+"|"+lv]).forEach(([k,n])=>P[n]=k);
      const top=N.filter(x=>x[0]===1); if(!top.length)return "";
      return `<li><span class="lvchip" style="--tc:${TIER_C[lv]}">${TIER_NAME[lv].slice(0,3)}</span><span class="tsl">${top.map(x=>"🥇 "+twName(x[1])).join(" = ")}</span><b>${top[0][2]}</b></li>`}).join("");
    return rows?`<div class="tsc" style="--pc:${PATH_C[pi]}"><h4>${PATHS[pi]}</h4><ul>${rows}</ul></div>`:""}).join("");
  sec.innerHTML=`<div class="twseasin" data-gorank role="button" tabindex="0" title="Open the Rankings tab">${head}<div class="tsgo"><span class="golink">All rankings ›</span></div><div class="tsg">${cols}</div></div>`;
  sec.hidden=false}
document.addEventListener("click",e=>{if(e.target.closest("[data-goskill]")){showView("skill"); scrollTo({top:0,behavior:"smooth"})}});
document.addEventListener("click",e=>{if(e.target.closest("[data-gorank]")&&!e.target.closest("[data-player],[data-goplayer],[data-name]")){showView("rankings"); scrollTo({top:0,behavior:"smooth"})}});
// beside the calendar: who's first on each challenge card of the week (the winner once the week is over), like the Season box
function renderTwLead(){const el=$("twlead"); if(!el)return; const w=twWeek, cards=(SB.weeks[w]||[]).filter(c=>c[3]&&!/^n\/a$/i.test(c[3])&&c[6].length);
  if(!cards.length){el.hidden=true; return}
  const live=w===TW_LIVE, cols=[0,1,2].map(pi=>{const rows=cards.filter(c=>c[0]===pi).map(c=>{const L=cardLv(c[2]), e=c[6].find(x=>x[1]!=null&&canWin(x));
      const chip=`<span class="lvchip" style="--tc:${TIER_C[L]||"var(--t-god)"}" data-tip="${esc(c[2])}">${L==="G"?"God":(TIER_NAME[L]||c[2]).slice(0,3)}${/bonus/i.test(c[2])?"+":""}</span>`;
      const cont=c[7]&&!live;   // a God challenge that carries on: its winner is decided in the final week
      return `<li data-tip="${esc(`${c[2]} · ${c[3]}`)}">${chip}${cont?`<span class="dim" data-tip="This God challenge continues next week, which decides the winner">Continues</span><b></b>`:e?`<span class="tslw"><span class="tsl">${twName(twCanon(SB.names[e[0]]))}</span>${lvChip(twCanon(SB.names[e[0]]),pi,1)}</span><b>${e[1]}%</b>`:(c[7]?`<span class="dim" data-tip="This God challenge continues next week, which decides the winner">Continues</span><b></b>`:live||w>DATA_WEEK?`<span class="dim">Nobody yet</span><b></b>`:`<span class="wlost" data-tip="Nobody in this class posted a score that can win it">LOST TROPHY</span><b></b>`)}</li>`}).join("");
    return rows?`<div class="tsc" style="--pc:${PATH_C[pi]}"><h4>${PATHS[pi]}</h4><ul>${rows}</ul></div>`:""}).join("");
  el.innerHTML=`<div class="twseasin"><div class="tsh"><span class="tsn">${live?"🥇 Leading now":"🥇 First place"}</span><span>Week ${w}</span></div><div class="tsnote">${live?"First place on each challenge so far (among players who can win it)":"First place on each challenge"}</div><div class="tsg">${cols}</div></div>`;
  el.hidden=false}
// a theme medal can be earned this week: one of its songs is on a challenge (shown for the week being played)
function renderTwTheme(w){const el=$("tw-theme"); if(!el)return; const live=w>DATA_WEEK;
  const got=live?THEME_MEDALS.map(T=>({T,cs:(SB.weeks[w]||[]).filter(c=>c[3]&&!/^n\/a$/i.test(c[3])&&T.re.test(c[3])).sort((a,b)=>a[0]-b[0]||a[1]-b[1])})).filter(x=>x.cs.length):[];
  el.hidden=!got.length; if(!got.length){el.innerHTML="";return}
  el.style.setProperty("--rc",got[0].T.col);   // the trim takes the (first) medal's color
  el.innerHTML=`<i class="trimspk t1"></i><i class="trimspk t2"></i><i class="trimspk t3"></i><i class="trimspk t4"></i><div class="panel-head"><h2>🎖️ Special medal${got.length>1?"s":""} up for grabs</h2></div><ul class="twthl">${got.map(({T,cs})=>{const songs=[...new Set(cs.map(c=>c[3]))];
    return `<li><span class="medal-m wm" style="--ec:${T.col}">${uniqIds(T.svg(),[T.id])}</span><div><b>${esc(T.name)}</b> · a special medal for scoring ${esc(T.what)}.<br>To get it: score ${T.best?(b=>b>T.over+.5?`${b}%`:`over ${T.over}%`)(themeBar(T.re,T.over,T.best,1e9)):T.over!=null?`over ${T.over}%`:"100%"} on ${songs.map(sg=>`<b>${esc(sg)}</b> (${cs.filter(c=>c[3]===sg).map(c=>`${PATHS[c[0]]} ${c[2]}`).join(", ")})`).join(" or ")}, in any class.${T.note?` ${esc(T.note)}.`:""}</div></li>`}).join("")}</ul>`}
function renderThisWeek(){try{twWrapTop()}catch(e){}
  // the calendar stays on the month it's showing when that month already has the week's row; otherwise it goes to the week's month
  try{const d=twWkStart(twWeek), f=twCalM, l=f&&new Date(f.getFullYear(),f.getMonth()+1,0,12);
    if(!f||d>l||new Date(d.getTime()+6*864e5)<f)twCalM=new Date(d.getFullYear(),d.getMonth(),1,12); renderTwCal()}catch(e){}
  try{renderTwLead()}catch(e){console.error(e)}
  setTimeout(()=>{try{twGoals()}catch(e){console.error(e)}renderNewWeekNote();renderTwPast();renderDownloads();try{renderTwElo()}catch(e){console.error(e)}try{renderTwRk()}catch(e){console.error(e)}},0);
  renderHostWarn(); if(renderNextPreview())return;
  const w=twWeek, W=WEEKS[w-1], live=w===TW_LIVE, names=twNames(w), set=new Set(names);
  try{renderTwTheme(w)}catch(e){console.error(e)}
  // the week's close countdown, set by the host: a big banner at the top of This Week
  {const b=$("cdbanner"), r=live&&closeFor(w); b.hidden=!r;
   if(r){const t=new Date(r.ends_at); b.innerHTML=`<span class="cdbi" aria-hidden="true">⏱️</span><div><div class="cdbl">Week ${w} countdown</div><div class="cdbt" data-cd="${esc(r.ends_at)}"><span class="cdt">${cdText(t-Date.now())}</span></div></div><div class="cdbw">${esc(t.toLocaleString(undefined,{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}))} your time<small>${esc(cetTxt(t))}${r.set_by?` · set by ${esc(r.set_by)}`:""}</small></div>`}}
  $("twprev").disabled=w<=TW_MIN; $("twnext").disabled=w>=TW_MAX&&!TW_NEXT;
  // the › arrow glows when next week's songs are up to preview
  $("twnext").classList.toggle("glow",w===TW_MAX&&!!TW_NEXT); $("twnext").title=w===TW_MAX&&TW_NEXT?`Preview next week (Week ${TW_NEXT})`:"Next week";
  $("twnow").hidden=w===TW_MAX; $("twsb").hidden=!SB.weeks[w]; $("twsb").dataset.sbw=w; $("twsb").title=`Open week ${w} on the Scoreboard`; $("twnow").textContent=`Back to ${TW_LIVE?"this":"the latest"} week (${TW_MAX}) ›`;
  const start=W?new Date(W[1]+"T12:00:00"):null, end=start?new Date(start.getTime()+7*864e5):null;   // a week ends on the day the next one starts
  const left=end?Math.ceil((new Date(W[1]+"T00:00:00").getTime()+7*864e5-Date.now())/864e5):0;
  $("tw-title").innerHTML=`${twWeekSel(w)}${live?' <span class="pill new" style="width:auto">IN PROGRESS</span>':' <span class="pill done" style="width:auto">CONCLUDED</span>'}`; twSelFit();
  $("tw-meta").innerHTML=W?`${fmtShort(W[1])} – ${fmt(iso(end))}${W[2]&&W[2]!==LOST?` · hosted by <span class="nm" data-name="${esc(W[2])}" data-gohost="${esc(W[2])}" style="cursor:pointer;font-weight:700;color:var(--fg)">${esc(W[2])}</span>`:""}${live&&closeFor(w)?"":live&&left>0?` · ${twPl(left,"day")} left`:""}`:"";
  const ents=SB.weeks[w]?twEntries(w):[];
  // back from a break
  const back=names.map(n=>{const prev=twPlayed(n,w-1)?null:twLastBefore(n,w); return prev?{n,prev,gap:w-prev-1}:null}).filter(Boolean).sort((a,b)=>b.gap-a.gap||a.n.localeCompare(b.n));
  const fresh=names.filter(n=>{const p=byName[n]; return live?!p:(p&&p[1]===w)}).sort((a,b)=>a.localeCompare(b));
  // anniversaries: players active in the past year whose first week was this calendar week in an earlier year
  const ann=[], annAll=[]; if(start){const s0=new Date(W[1]+"T00:00:00"), s1=new Date(s0.getTime()+7*864e5);
    PLAYERS.forEach(p=>{if(p[1]>=w)return; const fw=WEEKS[p[1]-1]; if(!fw)return; const fd=new Date(fw[1]+"T00:00:00");
      for(const y of [s0.getFullYear(),s1.getFullYear()]){const a=new Date(y,fd.getMonth(),fd.getDate()),yrs=y-fd.getFullYear(); if(yrs>0&&a>=s0&&a<s1){
        const active=set.has(p[0])||[...Array(52)].some((_,i)=>twPlayed(p[0],w-1-i)); annAll.push({n:p[0],yrs,first:p[1],fd:fw[1],active}); if(active)ann.push({n:p[0],yrs,first:p[1],fd:fw[1]}); break}}})}
  ann.sort((a,b)=>b.yrs-a.yrs||a.first-b.first); annAll.sort((a,b)=>b.yrs-a.yrs||a.first-b.first);
  // streaks: still to play this week (live) / ended this week (past weeks)
  let dng;
  if(live) dng=PLAYERS.map(p=>p[0]).filter(n=>!set.has(n)).map(n=>({n,k:twStreakTo(n,w-1)})).filter(x=>x.k>0).sort((a,b)=>b.k-a.k||a.n.localeCompare(b.n));
  else dng=PLAYERS.map(p=>p[0]).filter(n=>!set.has(n)&&twPlayed(n,w-1)).map(n=>({n,k:twStreakTo(n,w-1)})).filter(x=>x.k>=1).sort((a,b)=>b.k-a.k||a.n.localeCompare(b.n));
  // new medals
  const cand=new Set(names); if(!live){ann.forEach(a=>cand.add(a.n));
    // God challenge winners decided this week who didn't post a score this week (they posted earlier in the run)
    (SB.weeks[w]||[]).forEach(c=>c[6].forEach(e=>{const n=SB.names[e[0]].replace(/[*~]+$/,""); const real=PLAYERS.find(p=>p[0].toLowerCase()===n.toLowerCase()); if(real)cand.add(real[0])}))} if(W&&W[2]&&hosts[W[2]])cand.add(W[2]);
  const wHost=W&&W[2]&&W[2]!==LOST?W[2]:null; // the week's host comes first
  // players with exactly the same kinds of medals sit together: within the same total, the most shared set first
  // a medal's kind is the start of its hover text ("Played bass", "Gold medal", "Kintsugi gem"...)
  const medSig=m=>m.map(h=>((/data-tip="([^"]*)"/.exec(h)||[])[1]||"").split(" · ")[0]).sort().join("|");
  const med0=[...cand].map(n=>({n,m:twMedals(n,w,live&&set.has(n))})).filter(x=>x.m.length);
  const sigN={}; med0.forEach(x=>{x.sig=medalTotal(x.m)+"#"+medSig(x.m); sigN[x.sig]=(sigN[x.sig]||0)+1});
  const med=med0.sort((a,b)=>(b.n===wHost)-(a.n===wHost)||godRank(a.m)-godRank(b.m)||podNew(b.m,0)-podNew(a.m,0)||podNew(b.m,1)-podNew(a.m,1)||podNew(b.m,2)-podNew(a.m,2)||medalTotal(b.m)-medalTotal(a.m)||medTie(b.m)-medTie(a.m)||sigN[b.sig]-sigN[a.sig]||a.sig.localeCompare(b.sig)||a.n.localeCompare(b.n,undefined,{sensitivity:"base"}));
  // rival pairs for each path (mutual pairs shown once)
  const pairsFor=pi=>{const riv=SB.weeks[w]?rivalsOfWeek(w,pi):{}, pairs=[], done=new Set();
    const lvl=r=>"BIAM".indexOf(tierOf(r.best.c[2])||"M"); // Beginner first, then Intermediate, Advanced, Masterclass
    Object.values(riv).sort((a,b)=>lvl(a)-lvl(b)||a.avg-b.avg||b.k-a.k||a.savg-b.savg||a.me.localeCompare(b.me)).forEach(r=>{
      if(done.has(r.me))return; const o=riv[r.them], mutual=!!o&&o.them===r.me;
      if(mutual)done.add(r.them); done.add(r.me);
      // a mutual pair is listed from the alphabetically first player's side
      const lc=s=>s.toLowerCase(); pairs.push(mutual&&lc(r.them)<lc(r.me)?{...o,mutual}:{...r,mutual});
    });
    // grouped by level (Beginner first ... Masterclass), then alphabetical by the first name shown in each box
    pairs.sort((a,b)=>lvl(a)-lvl(b)||a.me.localeCompare(b.me,undefined,{sensitivity:"base"})||a.them.localeCompare(b.them,undefined,{sensitivity:"base"}));
    const f=twRivLv[pi]; return f?pairs.filter(r=>(tierOf(r.best.c[2])||"M")===f):pairs};
  // header stats
  const hol=W&&W[3]?W[3].split(/,\s*/).map(h=>`<span class="pill hol">${holEmoji(h)}${esc(holName(h))}</span>`).join(""):"";
  // hover lists: the players, how many entries each posted, who came back (and after how long) and who's new
  const abc=xs=>xs.slice().sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"}));
  const perP={}; ents.forEach(x=>perP[x.n]=(perP[x.n]||0)+1);
  const tipP=names.length?`Players${live?" so far":""}:\n`+abc(names).join(", "):"";
  const tipPh=plColorTip(w,names,live,"");   // the same list with colors (green: new streak; red: last week's, not this week)
  const tipE=ents.length?`Entries per player:\n`+Object.entries(perP).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],undefined,{sensitivity:"base"})).map(([n,k])=>`${n} (${k})`).join(", "):"";
  const tipB=back.length?`Back from a break:\n`+back.map(b=>`${b.n} (last played Week ${b.prev})`).join(", "):"Nobody back from a break";
  const tipN=fresh.length?`New this week:\n`+abc(fresh).join(", "):"No new players";
  $("tw-stats").innerHTML=`<span data-tip="${esc(tipP)}" data-tiph="${esc(tipPh)}"><b>${names.length}</b> player${names.length===1?"":"s"}${live?" so far":""}</span>${ents.length?`<span data-tip="${esc(tipE)}"><b>${ents.length}</b> entries</span>`:""}<span data-tip="${esc(tipB)}"><b>${back.length}</b> back</span><span data-tip="${esc(tipN)}"><b>${fresh.length}</b> new</span>${hol}`;
  // (just after the page shows: it needs the week bookkeeping, a sixth of a second on a slow phone; only if the week hasn't changed since)
  setTimeout(()=>{if(twWeek!==w)return; try{const h=twSeason(w,live); $("tw-seas").innerHTML=h; $("tw-seas").hidden=!h}catch(e){$("tw-seas").hidden=true}},0);
  {const html=!live&&w<=DATA_WEEK?twWinnersPost(w):""; $("tw-winsec").hidden=!html; $("tw-winpost").innerHTML=html;}
  // lists
  $("tw-back-sub").textContent=`Played week ${w} after missing week ${w-1}`;
  $("tw-back").innerHTML=back.length?back.map(x=>`<li>${twName(x.n)}<span class="dt">last played ${twWkS(x.prev)}</span><span class="rt">${x.gap>=52?`${(x.gap/52).toFixed(1).replace(/\.0$/,"")} yr`:twPl(x.gap,"wk")}<small>away</small></span></li>`).join(""):twEmpty(live?"Nobody back from a break yet.":"Nobody came back from a break this week.");
  $("tw-new-sub").textContent=live?"First scores ever, so far":"First week in the championship";
  // starting rank per path: the level they played at their own class (no * mark); playing up or down doesn't count
  // a FreeBird's scores carry the ~ mark: they show as F
  // PlayersList's class first (new players aren't in the player list until their first week is finished: PL_NEW has theirs),
  // then a prediction from how their scores compare with the players in each class (their place on each card they played,
  // among that class's own players): the highest class where they'd finish in the top half, or else the lowest one they tried
  const rsWhy={};
  const rsPredict=(n,pi)=>{const k=n.toLowerCase(), mine=ents.filter(x=>x.n.toLowerCase()===k&&x.c[0]===pi&&x.e[1]!=null);
    if(mine.length&&mine.every(x=>/~/.test(SB.names[x.e[0]])))return "F";
    const rows=mine.map(x=>{const L=tierOf(x.c[2]); if(!"BIAM".includes(L||"-"))return null;
      const others=x.c[6].filter(e=>e!==x.e&&e[1]!=null&&canWin(e)&&SB.names[e[0]].replace(/[*~]+$/,"").toLowerCase()!==k);
      const place=1+others.filter(e=>+e[1]>+x.e[1]).length, N=others.length+1; return {L,c:x.c,pct:+x.e[1],place,N,ok:place<=Math.ceil(N/2)}}).filter(Boolean);
    if(!rows.length)return null;
    const ord="BIAM", ok=rows.filter(r=>r.ok).sort((a,b)=>ord.indexOf(b.L)-ord.indexOf(a.L)), pick=ok.length?ok[0].L:rows.sort((a,b)=>ord.indexOf(a.L)-ord.indexOf(b.L))[0].L;
    rsWhy[n+"|"+pi]=rows.sort((a,b)=>ord.indexOf(a.L)-ord.indexOf(b.L)).map(r=>`${r.c[2]}: ${+r.pct.toFixed(2)}% would be ${r.place}${["th","st","nd","rd"][(r.place%100-20)%10]||["th","st","nd","rd"][r.place%100]||"th"} of ${r.N}`).join("\n");
    return pick+"*"};
  const rsPred={};
  const startRanks=n=>[0,1,2].map(pi=>{try{rsPred[n+"|"+pi]=rsPredict(n,pi)}catch(e){} const pl=String(((byName[n]||[])[8])||PL_NEW[n]||PL_NEW[Object.keys(PL_NEW).find(k=>k.toLowerCase()===n.toLowerCase())]||"").charAt(pi).toUpperCase(); if("BIAM".includes(pl||"-"))return pl;
    const pr=rsPred[n+"|"+pi]; if(pr)return pr;   // * = predicted, not from PlayersList
    const p=byName[n]; const t=p&&p[8]?p[8][pi].toUpperCase():"?"; return "FBIAM".includes(t)?t:"?"});
  $("tw-new").innerHTML=fresh.length?fresh.map(n=>{const r=startRanks(n); return `<li>${twName(n).replace('<span class="nm"',`<span class="nm twwelcome" data-tip="${esc(`Welcome to the championship, ${n}! 🎉`)}"`)}<span class="pill new" style="width:auto">NEW</span><div class="twtiers">${["Lead","Rhythm","Bass"].map((k,i)=>(()=>{const t=r[i].charAt(0), g=r[i].endsWith("*"); return `<div class="tier" style="--tc:${TIER_C[t]||"var(--muted)"}" data-tip="${esc(t==="?"?`No ${k} rank yet`:t==="F"?`Playing ${k} as a FreeBird for now`:g?`Predicted ${k} class: ${TIER_NAME[t]}*\n* Not in PlayersList yet: predicted from how their scores compare with the players in each class (the highest class where they'd finish in the top half)\n${rsWhy[n+"|"+i]||""}`:`Started ${k} as ${TIER_NAME[t]}${(()=>{const q=rsPred[n+"|"+i], qt=q&&q.charAt(0); return qt&&"BIAM".includes(qt)?`\nPredicted from their scores: ${TIER_NAME[qt]}${qt===t?" (the same)":""}\n${rsWhy[n+"|"+i]||""}`:""})()}`)}"><small>${k}</small><b>${t==="?"?"–":t}${g?"<sup>*</sup>":""}</b></div>`})()).join("")}</div></li>`}).join(""):twEmpty(live?"No new players yet this week.":"No new players this week.");
  // Played this year (default): only players who played in the past year; All: everyone whose first week was this week
  document.querySelectorAll("#annmode button").forEach(b=>b.setAttribute("aria-pressed",String((b.dataset.ann==="1")===twAnnAll)));
  $("tw-ann-sub").textContent=twAnnAll?"First played this week in an earlier year":"First played this week in an earlier year and last played within the past year";
  const annList=twAnnAll?annAll:ann;
  $("tw-ann").innerHTML=annList.length?annList.map(a=>`<li>${twName(a.n)}<span class="dt">joined ${twWkS(a.first)} · ${fmt(a.fd)}${!set.has(a.n)?(()=>{const lp=twLastBefore(a.n,w+1); return lp?` · last played ${twWkS(lp)}`:""})():""}${set.has(a.n)?` <span class="ok" data-tip="Played this week" style="cursor:help">✓ playing</span>`:""}</span><span class="rt">🎂 ${a.yrs}<small>year${a.yrs===1?"":"s"}</small></span></li>`).join(""):twEmpty(twAnnAll?"No anniversaries this week.":"No anniversaries this week among players who played in the past year.");
  $("tw-dng-h").textContent=live?"⏳ Streaks at stake":"💔 Streaks that ended";
  $("tw-dng-sub").textContent=live?`Active streaks with no score yet this week${left>0?` · ${twPl(left,"day")} left`:""}`:`Played week ${w-1} but not week ${w}`;
  // perfect streak lost: players who had played every week since joining and missed their first week this week.
  // They're in "Streaks that ended" with a different rim and a crumbled Perfect gem
  const lostP={}; if(!live&&w<=DATA_WEEK)PLAYERS.forEach(p=>{const bits=twBits[p[0]]||"", b0=p[1]-PRES_START; if(b0<0)return; let k=0; while(b0+k<bits.length&&bits[b0+k]==="1")k++;
    if(k>=1&&p[1]+k===w&&b0+k<bits.length)lostP[p[0]]={k,first:p[1]}});
  $("tw-dng").innerHTML=dng.length?dng.map(x=>{const lp=lostP[x.n]; return `<li${lp?` class="lostperf" data-tip="Perfect streak lost: played every week from joining in Week ${lp.first} until missing Week ${w}. The Perfect gem becomes a Kintsugi gem when they come back."`:""}>${twName(x.n)}${lp?crumbledGemSvg():""}<span class="rt ${x.k>=52?"crit":x.k>=10?"hot":""}">🔥 ${x.k}<small>week${x.k===1?"":"s"}</small></span></li>`}).join(""):twEmpty(live?"Every active streak is safe this week. 🎉":"No streaks ended this week.");
  $("tw-med-sub").textContent=live?"Collected this week · player medals are provisional, win medals are added when the week ends":"Collected this week · click a medal to see what it is for";
  $("tw-med").innerHTML=med.length?med.map(x=>{const g=x.m.some(h=>/diamond d0/.test(h)), hb=x.n===wHost;
    const cls=[g?"celestial":"",hb?"hostbox":""].filter(Boolean).join(" "), tipL=[hb?`Host of Week ${w}`:"",g?"Gold God winner this week":""].filter(Boolean).join(" · ");
    return `<li${cls?` class="${cls}" data-tip="${tipL}"`:""}>${g?celCorners():""}${hb?`<span class="hosttag">YOUR HOST</span>`:""}${twName(x.n)}<span class="dt">${twPl(medalTotal(x.m),"new medal")}</span><div class="medals">${x.m.join("")}</div></li>`}).join(""):twEmpty("No new medals this week.");
  uniqBoxIds($("tw-med"));
  // new records this week: championship records and personal bests on score and note streak, one line per player
  // (with each player's bests in a class too, after their overall ones; a score that's also an overall best shows once, as that)
  let recN=0; try{const by={}; recWeek(w).forEach(r=>(by[r.n]=by[r.n]||[]).push(r)); recWeekCls(w).forEach(r=>{const k=Object.keys(by).find(x=>x.toLowerCase()===r.n.toLowerCase())||r.n; (by[k]=by[k]||[]).push(r)});
    const P=Object.entries(by).map(([n,L])=>({n,L:L.sort((a,b)=>b.site-a.site||!!a.cl-!!b.cl||a.pi-b.pi||(a.t==="sc"?-1:1))}))
      .sort((a,b)=>b.L.filter(r=>r.site).length-a.L.filter(r=>r.site).length||b.L.filter(r=>!r.cl).length-a.L.filter(r=>!r.cl).length||b.L.length-a.L.length||a.n.localeCompare(b.n)); recN=P.length;
    $("tw-rec-sub").textContent=`Personal bests (overall and in each class) and championship records on score and note streak${live?" so far this week":" this week"}`;
    $("tw-rec").innerHTML=P.length?P.map(x=>`<li>${twName(x.n)}<span class="dt">${x.L.map(r=>`<span class="recit" style="--pc:${PATH_C[r.pi]}" data-tip="${esc(`${r.c[3]} · ${r.c[2]} · Week ${r.w}`+(r.site&&r.sitePrev!=null?`\nChampionship record: beat ${recNum(r.sitePrev)} by ${r.siteBy}`:"")+(r.prev!=null?`\nTheir best ${r.cl?`in ${r.cl==="G"?"God of…":TIER_NAME[r.cl]} `:""}before: ${recNum(r.prev)} (Week ${r.prevW})`:""))}"><b>${PATHS[r.pi]} ${r.t==="sc"?"score":"streak"}</b>${r.cl?` <span class="recls" style="--sc:${TIER_C[r.cl]}">${r.cl==="G"?"God of…":TIER_NAME[r.cl]}</span>`:r.site?"":` <span class="recls ovr"><span>OVERALL</span></span>`} ${recNum(r.v)}${r.site?`<span class="recsite">CHAMPIONSHIP RECORD</span>`:r.prev!=null?` <small>up from ${recNum(r.prev)}</small>`:""}</span>`).join("")}</span><span class="rt">${recCounts(x.L)}</span></li>`).join(""):twEmpty(`No new records ${live?"yet ":""}this week.`)}
  catch(e){console.error(e); $("tw-rec").innerHTML=twEmpty("No new records this week.")}
  try{const h=twMlChanges(w,live,med0); $("tw-mlchg").innerHTML=h; $("tw-mlchg").hidden=!h}catch(e){console.error(e); $("tw-mlchg").hidden=true}
  const lit=(id,on)=>$(id).closest("section").classList.toggle("lit",!!on);
  lit("tw-med",med.length); lit("tw-rec",recN); lit("tw-back",back.length);
  {const s=$("tw-dng").closest("section"); s.classList.toggle("amber",live); s.classList.toggle("fangs",live&&dng.length>0); s.classList.toggle("gloom",!live&&dng.length>0)} lit("tw-new",fresh.length); lit("tw-ann",(twAnnAll?annAll:ann).length); lit("tw-riv",SB.weeks[w]&&[0,1,2].some(pi=>Object.keys(rivalsOfWeek(w,pi)).length));
  $("tw-riv-sub").textContent=ents.length?"Each player's closest match within their own rank: smallest average % gap on the ranked challenges they both played (no playing up or down, no God challenges)":"";
  const r2=v=>Math.round(v*100)/100;
  $("tw-riv").innerHTML=!SB.weeks[w]?`<ul class="twl">${twEmpty(`No scoreboard for week ${w} (scoreboards start at week ${SB_W[0]}).`)}</ul>`:[0,1,2].map(pi=>{const pairs=pairsFor(pi);
    const f=twRivLv[pi];
    return `<div class="twpath" style="--pc:${PATH_C[pi]}"><h3>${PATHS[pi]}${f?`<button type="button" class="clear rivall" data-rivlv="${pi}" data-lv="${f}">${TIER_NAME[f]} only · show all</button>`:""}</h3><ul class="twl">${pairs.length?pairs.map(r=>{
    const c=r.best.c, g=r2(r.avg);
    // once the week is over, the rivalry goes to whoever beat the other on more shared challenges (level on challenges is a tie)
    // while the week is still running, the same rule shows who is ahead so far
    // level on challenges is a tie (while the week runs and once it ends)
    const res=r.w-r.l, wn=res>0?r.me:res<0?r.them:null;
    const nm=n=>!wn?twName(n):live?(n===wn?`<span class="rlead"><span class="rarrow" aria-hidden="true">▲</span>${twName(n)}</span>`:twName(n)):`<span class="${n===wn?"rwin":"rlose"}">${n===wn?'<span class="rcrown" aria-hidden="true">🏆</span>':""}${twName(n)}</span>`;
    const score=Math.max(r.w,r.l)+"–"+Math.min(r.w,r.l);
    const verdict=live?(wn?`<span class="rverdict rlive" data-tip="Ahead so far: won more of the challenges they both played. Final once the week ends.">${esc(wn)} leads ${score} so far</span>`:`<span class="rverdict rlive" data-tip="Level so far: each has won the same number of the challenges they both played">Tied ${score} so far</span>`):wn?`<span class="rverdict" data-tip="Won more of the challenges they both played">${esc(wn)} wins the rivalry ${score}</span>`:`<span class="rverdict" data-tip="Each won the same number of the challenges they both played">Rivalry tied ${score}</span>`;
    return `<li class="riv${g===0?" even":""}">${g===0?'<span class="evenbadge" title="Same average % on every shared challenge">🤝 Dead even</span>':""}${(()=>{const L=cardLv(c[2]);return L?`<button type="button" class="lvbox${twRivLv[pi]===L?" on":""}" data-rivlv="${pi}" data-lv="${L}" style="--tc:${TIER_C[L]}" title="${twRivLv[pi]===L?`Showing ${TIER_NAME[L]} rivals only · click to show all classes`:`Rivals at ${TIER_NAME[L]} · click to show only ${TIER_NAME[L]} ${PATHS[pi]} rivals`}">${L}</button>`:""})()}${nm(r.me)}<span class="vs" title="${r.mutual?"Each other's closest rival":"Closest rival"}">${r.mutual?"⇄":"→"}</span>${nm(r.them)}<span class="rshared">${r.list.map(s=>`<span class="rs"><span class="rsong" data-sbw="${w}" data-sbp="${pi}" data-sbn="${esc(r.me)}" title="${esc(s.c[2])} · open this challenge on the Scoreboard">${esc(s.c[3])}${(()=>{ // the same song twice (main and bonus): say which
        if(r.list.filter(t=>pastKey(t.c[3])===pastKey(s.c[3])).length<2)return ""; const code=arrP(w,s.c[0],s.c[1]), an=arrName(code);
        return ` <span class="rtag" style="--ac:${arrC(code)}" data-tip="${esc(s.c[2])} · played on the ${esc(an)} arrangement">${esc(an.replace(/^Alternate /,"Alt. "))}</span>`})()}</span><span class="rpct">${(()=>{
      // same mastery %: an asterisk on the winner, whose hover says what decided it (note streak, then score)
      let tie="";
      if(s.a===s.b){const fn=v=>v==null?"–":v.toLocaleString("en-US");
        tie=(s.sa||0)!==(s.sb||0)?`Same %, decided by note streak: ${fn(s.sa)} vs ${fn(s.sb)}`:(s.ca||0)!==(s.cb||0)?`Same % and note streak (${fn(s.sa)}), decided by score: ${fn(s.ca)} vs ${fn(s.cb)}`:"Same %, note streak and score";}
      const ast=side=>tie&&((side>0&&s.beat>0)||(side<0&&s.beat<0)||(!s.beat&&side>0))?`<span class="rtie" data-tip="${tie}">*</span>`:"";
      return `<b class="${s.beat>0?"up":""}">${s.a}%${ast(1)}</b> vs <b class="${s.beat<0?"up":""}">${s.b}%${ast(-1)}</b>`})()}</span></span>`).join("")}</span>${verdict}</li>`}).join(""):twEmpty(twRivLv[pi]?`No ${TIER_NAME[twRivLv[pi]]} ${PATHS[pi].toLowerCase()} rivals this week.`:`No ${PATHS[pi].toLowerCase()} rivals yet.`)}</ul></div>`}).join("");
}
// 📅 calendar: one row per championship week (rows start on the week's first day), click a row to open that week
let twCalM=null;   // first day of the month shown
function twWkOf(d){const s0=new Date(WEEKS[0][1]+"T12:00:00"); return WEEKS[0][0]+Math.floor((d-s0)/(7*864e5))}
function twWkStart(w){return new Date(weekAt(w-WEEKS[0][0])[1]+"T12:00:00")}
function renderTwCal(){const el=$("twcal"); if(!el||el.hidden)return;
  const hi=TW_NEXT||TW_MAX, minD=twWkStart(TW_MIN), maxD=new Date(twWkStart(hi).getTime()+7*864e5);
  if(!twCalM){const d=twWkStart(twWeek); twCalM=new Date(d.getFullYear(),d.getMonth(),1,12)}
  const y=twCalM.getFullYear(), m=twCalM.getMonth(), first=new Date(y,m,1,12), last=new Date(y,m+1,0,12);
  const s0=new Date(WEEKS[0][1]+"T12:00:00"), dow=s0.getDay(), today=iso(new Date());
  const DN=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  let w=twWkOf(first); const rows=[];
  for(;;){const st=twWkStart(w); if(st>last)break; const days=[...Array(7)].map((_,i)=>new Date(st.getTime()+i*864e5));
    const ok=w>=TW_MIN&&w<=hi, W=weekAt(w-WEEKS[0][0]), host=W[2]&&W[2]!==LOST?W[2]:"";
    rows.push(`<tr class="r${ok?"":" off"}${w===twWeek?" sel":""}${w===TW_LIVE?" live":""}"${ok?` data-twcal="${w}" title="Week ${w}${host?` · hosted by ${esc(host)}`:""}${w===TW_LIVE?" · in progress":""}"`:""}><td class="wk"><span class="wkl">Wk ${w}</span></td>${days.map((d,i)=>{const D=iso(d), lv=w===TW_LIVE; // the week being played: filled up to today, like a progress bar
      const cls=lv?(D<today?"done":D===today?"done today end":"fut"):`${d.getMonth()!==m?"om":""}${D===today?" today":""}`;
      // a week's last day is also the next week's first: that day's cell, in the row below, is half highlighted too (its top half),
      // and the highlighted week's own first day, shared with the week before, keeps only its bottom half
      // (while the highlighted week is still being played and that day hasn't come, its half is as faint as the week's days to come)
      return `<td class="${cls}${i===0&&w===twWeek+1?" ovl"+(twWeek===TW_LIVE&&D>today?" ovlf":""):i===0&&w===twWeek?" ovs":""}">${d.getDate()}</td>`}).join("")}</tr>`); w++}
  const ys=[]; for(let k=maxD.getFullYear();k>=minD.getFullYear();k--)ys.push(k);
  const canPrev=first>minD, canNext=last<maxD;
  el.innerHTML=`<div class="tch"><button type="button" class="twarrow" data-twcalm="-1" aria-label="Previous month"${canPrev?"":" disabled"}>‹</button><b><select data-twcalmo aria-label="Month">${[...Array(12)].map((_,k)=>{const a=new Date(y,k,1,12), z=new Date(y,k+1,0,12); return `<option value="${k}"${k===m?" selected":""}${z<minD||a>maxD?" disabled":""}>${a.toLocaleString(undefined,{month:"long"})}</option>`}).join("")}</select></b><select data-twcaly aria-label="Year">${ys.map(k=>`<option${k===y?" selected":""}>${k}</option>`).join("")}</select><button type="button" class="twarrow" data-twcalm="1" aria-label="Next month"${canNext?"":" disabled"}>›</button></div>
    <table><thead><tr><th></th>${[...Array(7)].map((_,i)=>`<th>${DN[(dow+i)%7]}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`}
$("twcal").addEventListener("click",e=>{const mb=e.target.closest("[data-twcalm]"); if(mb){twCalM=new Date(twCalM.getFullYear(),twCalM.getMonth()+ +mb.dataset.twcalm,1,12); renderTwCal(); return}
  const r=e.target.closest("[data-twcal]"); if(!r)return; twWeek=+r.dataset.twcal; renderThisWeek()});
$("twcal").addEventListener("change",e=>{if(e.target.matches("[data-twcalmo]")){twCalM=new Date(twCalM.getFullYear(),+e.target.value,1,12); renderTwCal(); return}
  if(!e.target.matches("[data-twcaly]"))return; twCalM=new Date(+e.target.value,twCalM.getMonth(),1,12); renderTwCal()});
$("twprev").addEventListener("click",()=>{if(twWeek>TW_MIN){twWeek--;renderThisWeek()}});
$("twnext").addEventListener("click",()=>{if(twWeek<TW_MAX){twWeek++;renderThisWeek()}else if(TW_NEXT&&twWeek===TW_MAX){twWeek=TW_NEXT;renderThisWeek()}});
$("twnow").addEventListener("click",()=>{twWeek=TW_MAX;renderThisWeek()});
$("view-thisweek").addEventListener("mousemove",e=>{if(window.twTipPin)return; const p=e.target.closest("[data-tip]");if(!p){tip.hidden=true;return}if(p.dataset.tiph)tip.innerHTML=p.dataset.tiph; else tip.textContent=p.dataset.tip;tip.hidden=false;placeTip(e.clientX,e.clientY)});
$("view-thisweek").addEventListener("mouseleave",()=>{if(!window.twTipPin)tip.hidden=true});
// click a new medal: ring it like in the lookups and show its hover text (handy on phones too)
$("view-thisweek").addEventListener("click",e=>{
  const rb=e.target.closest("[data-rivlv]"); // a rival pair's level box: show only that level on that path; click again for all
  if(rb){const i=+rb.dataset.rivlv, L=rb.dataset.lv; twRivLv[i]=twRivLv[i]===L?"":L; tip.hidden=true; renderThisWeek(); return}
  const m=e.target.closest(".medal-m[data-mk]");
  const on=m&&!m.classList.contains("act");
  $("view-thisweek").querySelectorAll(".medal-m.act").forEach(x=>x.classList.remove("act"));
  if(!m){return}
  if(on){m.classList.add("act"); tip.textContent=m.dataset.tip; tip.hidden=false; const r=m.getBoundingClientRect(); placeTip(r.left+r.width/2,r.bottom)}
  else tip.hidden=true;
});
// ---------- Rodman's Rankings (from the "Rodman's Rankings" tab of the scoreboard sheet) ----------
const RK=__RANKINGS__, RK_SHEET=RK;
// Latest 10 weeks: the same leaderboards worked out by the site from the scoreboards, for when Rodman's tab hasn't been
// updated yet. Rules (they reproduce Rodman's tab): the last 10 finished weeks, main challenges only (no bonus or God
// challenges); on each challenge the top 4 among players in that class or playing one class up (players playing down,
// two or more classes up, or marked as a new player / no class on the sheet don't count)
// get 10, 5, 3, 1 points, plus 1 point for a 100% score or a Master Mode score (a red % below 100 on the sheet), for any
// player who counts; players with the same points share a rank; arrows compare with the 10 weeks before.
let rkLive=null; // null: start on whichever is newer, Rodman's or the site's latest 10 weeks
function rkCompute(last,one){   // one: just that week (for adding up a whole year)
  const PTS=[10,5,3,1], LV={B:"Beginner",I:"Intermediate",A:"Advanced",M:"Masterclass"}, tot={};
  for(let w=one?last:last-9;w<=last;w++)(SB.weeks[w]||[]).forEach(c=>{const lv=cardLv(c[2]); if(!LV[lv]||/bonus/i.test(c[2])||c[7])return;
    c[6].filter(e=>e[4]===0||e[4]===1).forEach((e,i)=>{const v=(i<4?PTS[i]:0)+(e[1]>=100||e[5]===1?1:0); if(!v)return; const n=SB.names[e[0]].replace(/[*~]+$/,""), k=c[0]+"|"+lv; (tot[k]=tot[k]||{})[n]=(tot[k][n]||0)+v})});
  return tot}
// how close the site's math comes to Rodman's: his points against the site's for the same 10 weeks
function rkMatch(){if(rkMatch.d!==undefined)return rkMatch.d; rkMatch.d=null;
  try{const m=String(RK_SHEET.weeks||"").match(/(\d+)\D+(\d+)/); if(!m)return null; const T=rkCompute(+m[2]), LT={Beginner:"B",Intermediate:"I",Advanced:"A",Masterclass:"M"}; let n=0,same=0;
    (RK_SHEET.paths||[]).forEach((P,pi)=>P.levels.forEach(l=>{const t={}; Object.entries(T[pi+"|"+LT[l.level]]||{}).forEach(([k,v])=>t[lvKey(k)]=v); const seen={};
      l.rows.filter(r=>r[3]!=="Out").forEach(r=>{const k=lvKey(r[1]); seen[k]=1; n++; if(t[k]===+r[2])same++});
      Object.keys(t).forEach(k=>{if(!seen[k])n++})}));   // a player the site ranks and Rodman doesn't counts as a miss
    if(n)rkMatch.d={weeks:m[1]+"–"+m[2],n,same}}catch(e){console.error(e)}
  return rkMatch.d}
function rkLiveData(){
  if(rkLiveData.d)return rkLiveData.d;
  const last=TW_LIVE?TW_LIVE-1:DATA_WEEK, now=rkCompute(last), prev=rkCompute(last-1), LV={B:"Beginner",I:"Intermediate",A:"Advanced",M:"Masterclass"};
  const ranked=o=>{const r=Object.entries(o||{}).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],undefined,{sensitivity:"base"})); let k=0; return r.map(([n,p],i)=>{if(i===0||p<r[i-1][1])k=i+1; return [k,n,p]})};
  const paths=["Lead","Rhythm","Bass"].map((path,pi)=>({path,levels:Object.keys(LV).map(lv=>{
    const ord=i=>i+(["th","st","nd","rd"][(i%100-20)%10]||["th","st","nd","rd"][i%100]||"th");
    const P=ranked(prev[pi+"|"+lv]), N=ranked(now[pi+"|"+lv]), pr={}, pc={}, nc={}; P.forEach(([k,n])=>{pr[n]=k; pc[k]=(pc[k]||0)+1}); N.forEach(([k])=>nc[k]=(nc[k]||0)+1);
    const at=(k,c)=>`${c[k]>1?"shared ":""}${ord(k)}`;
    return {level:LV[lv],rows:N.map(([k,n,p])=>{const was=pr[n], ch=was==null?"new":was>k?"↑"+(was-k):was<k?"↓"+(k-was):"-";
      const tip=was==null?"New in the latest rankings this week":`${was>k?`Up ${was-k}`:was<k?`Down ${k-was}`:"No change"} · ${at(was,pc)===at(k,nc)?`${at(k,nc)} last week and now`:`${at(was,pc)} last week, ${at(k,nc)} now`}`;
      return [String(k),n,String(p),ch,tip]})}})}));
  const cnt=pi=>paths[pi].levels.reduce((a,l)=>a+l.rows.length,0);
  return rkLiveData.d={weeks:`${last-9}-${last}`,updated:"",listed:[String(cnt(0)+cnt(1)+cnt(2)),String(cnt(0)),String(cnt(1)),String(cnt(2))],paths};
}
const RK_CYC=["","B","I","A","M"]; let rkLv=["","",""]; // level shown per path (Lead, Rhythm, Bass); "" = all
// the rankings used for players' profiles and forum banners: Rodman's when his tab is up to date, otherwise the
// site's latest 10 weeks (whichever ends at the more recent week; Rodman's wins a tie)
function rkCurrent(){const end=d=>{const m=String(d&&d.weeks||"").match(/(\d+)\D+(\d+)/); return m?+m[2]:0};
  try{const L=rkLiveData(); return end(RK_SHEET)>=end(L)?RK_SHEET:L}catch(e){return RK_SHEET}}
// Year-end Rodman's Rankings: the leaderboard as it stood at the end of each year, from the year tabs in the championship sheet
let yeYear=null;   // the current year is shown first (All time is in the list)
// Years the sheet doesn't have year-end standings for yet (2025 on): worked out by the site the same way as Rodman's
// Rankings (each week's main challenge in each class, the top 4 of players in that class or playing one class up get
// 10/5/3/1 points, plus 1 for a 100% or Master Mode score), added up over the year. Marked * in the year menu. The current year counts the weeks so far.
let YE_EST=null;
function yeEnsure(){if(YE_EST||!Array.isArray(YEAREND))return; YE_EST=[];
  // the sheet's years are 52-week blocks (2024 = weeks 532-583), so the next ones follow on: 2025 = 584-635, 2026 = 636-687
  try{const lastY=YEAREND.reduce((m,x)=>x.year>m.year?x:m), lastEnd=+String(lastY.weeks||"").split("-")[1]; if(!lastEnd)return;
    for(let y=lastY.year+1;;y++){const a=lastEnd+1+52*(y-lastY.year-1), full=a+51; if(a>DATA_WEEK)break; const b=Math.min(full,DATA_WEEK), T={}; const ws=[]; for(let w=a;w<=b;w++)ws.push(w);
      ws.forEach(w=>{const t=rkCompute(w,true); Object.entries(t).forEach(([k,o])=>Object.entries(o).forEach(([n,p])=>{(T[k]=T[k]||{})[n]=(T[k][n]||0)+p}))});
      const paths=[0,1,2].map(pi=>["B","I","A","M"].map(c=>{const r=Object.entries(T[pi+"|"+c]||{}).sort((x,z)=>z[1]-x[1]||x[0].localeCompare(z[0],undefined,{sensitivity:"base"})); let k=0;
        return {cls:c,rows:r.map(([n,p],i)=>{if(i===0||p<r[i-1][1])k=i+1; return [k,twCanon(n),p]})}}));
      YEAREND.push({year:y,weeks:`${a}-${b}`,est:true,partial:b<full,paths}); YE_EST.push(y)}
    YEAREND.sort((x,z)=>z.year-x.year)}catch(e){console.error(e)}}
const YE_NOTE="Estimated by this site: Rodman's sheet doesn't have this year's standings yet. Worked out the same way as his rankings (each week's main challenge in each class: the top 4 of players in that class or playing one class up get 10, 5, 3 and 1 points, plus 1 point for a 100% or Master Mode score), added up over the year, so it can differ a little from his.";
function renderYearEnd(){const el=$("rk-year"); if(!el)return; if(!YEAREND||!YEAREND.length){el.hidden=true;return} yeEnsure();
  // "All time": every year's end-of-year points added up, per path and class
  const allTime=()=>{const paths=[0,1,2].map(pi=>["B","I","A","M"].map(c=>{const T={}; YEAREND.forEach(Y=>((Y.paths[pi]||[]).find(b=>b.cls===c)||{rows:[]}).rows.forEach(([rk,n,pt])=>{T[n]=(T[n]||0)+(+pt||0)}));
      const r=Object.entries(T).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])); let k=0; return {cls:c,rows:r.map(([n,p],i)=>{if(i===0||p<r[i-1][1])k=i+1; return [k,n,p]})}}));
    const ys=YEAREND.map(x=>x.year); return {year:"all",paths,label:`${Math.min(...ys)}–${Math.max(...ys)}`}};
  if(yeYear==null){const cy=+String((WEEKS[curIdx]||[])[1]||new Date().getFullYear()).slice(0,4), ys=YEAREND.map(x=>x.year).filter(y=>typeof y==="number");
    yeYear=ys.includes(cy)?cy:(ys.length?Math.max(...ys):"all")}
  const Y=yeYear==="all"?allTime():(YEAREND.find(x=>x.year===yeYear)||YEAREND[0]); yeYear=Y.year;
  const MED=["🥇","🥈","🥉"];
  // every path shows the same four classes in the same order (an empty one says so), so the boxes line up in rows
  const ORDER=["M","A","I","B"];
  const cols=Y.paths.map((blocks0,pi)=>{const blocks=ORDER.map(c=>blocks0.find(b=>b.cls===c)||{cls:c,rows:[]}); const boxes=blocks.map(b=>{if(!b.rows.length)return `<div class="yecls yenone" style="--tc:${TIER_C[b.cls]}"><h4>${TIER_NAME[b.cls]}</h4><p class="dim">Nobody ranked</p></div>`;const top=b.rows.slice(0,5), rest=b.rows.slice(5);
      return `<div class="yecls" style="--tc:${TIER_C[b.cls]}"><h4>${TIER_NAME[b.cls]}</h4><ol>${top.map(([rk,n,pt])=>`<li><span class="yer">${MED[rk-1]||rk}</span><span class="nm" data-profile="${esc(n)}" style="cursor:pointer">${esc(n)}</span><b>${pt}</b></li>`).join("")}${rest.length?`<li class="dim yemore" data-tip="${esc(rest.map(([rk,n,pt])=>`${rk}. ${n} · ${pt} pts`).join("\n"))}" style="cursor:help"><span></span><span>… and ${rest.length} more</span></li>`:""}</ol></div>`}).join("");
    return boxes?`<div class="yecol" style="--pc:${PATH_C[pi]}"><h3>${PATHS[pi]}</h3>${boxes}</div>`:""}).join("");
  el.innerHTML=`<div class="panel-head"><h2>📅 Year-end standings <select class="hlsel" id="yesel" aria-label="Year"><option value="all"${Y.year==="all"?" selected":""}>All time</option>${YEAREND.map(x=>`<option value="${x.year}"${x.year===Y.year?" selected":""}>${x.year}${x.est?"*":""}</option>`).join("")}</select>${Y.est||Y.year==="all"&&YE_EST&&YE_EST.length?`<span class="lvast" data-tip="${esc("* "+YE_NOTE)}">*</span>`:""}</h2>
    <span class="sub">${Y.year==="all"?`Every year's end-of-year points added up (${Y.label}${YE_EST&&YE_EST.length?`, with ${YE_EST.slice().sort().map(y=>y+"*").join(" and ")} estimated`:""})`:Y.est?`Estimated standings for ${Y.year}${Y.partial?" so far":""} · weeks ${Y.weeks.replace("-","–")} · places 1–4 score 10/5/3/1 points`:`Rodman's Rankings as they stood at the end of ${Y.year}${Y.weeks?` · weeks ${esc(Y.weeks.replace("-","–"))}`:""}${Y.rules?` · ${esc(Y.rules.replace(/^Rules:\s*/,"").replace(/\s+scored\s*$/,""))}`:""}`}</span></div><div class="yegrid">${cols}</div>`;
  el.hidden=false}
document.addEventListener("change",e=>{if(e.target.id!=="yesel")return; yeYear=e.target.value==="all"?"all":+e.target.value; renderYearEnd(); try{plHl()}catch(err){}});
function renderRankings(){
  try{renderYearEnd()}catch(e){console.error(e)} setTimeout(()=>{try{plHl()}catch(e){console.error(e)}},0);
  if(rkLive===null)rkLive=rkCurrent()!==RK_SHEET;
  const RK=rkLive?rkLiveData():RK_SHEET;
  $("rkpath").innerHTML=["Lead","Rhythm","Bass"].map((k,i)=>{const t=rkLv[i], nx=RK_CYC[(RK_CYC.indexOf(t)+1)%RK_CYC.length];
    return `<button type="button" class="tier" data-rk="${i}" style="--pc:${PATH_C[i]};--tc:${t?TIER_C[t]:"var(--fg)"}" title="${k}: showing ${t?TIER_NAME[t]:"all classes"} · click for ${nx?TIER_NAME[nx]:"all classes"}"><small>${k}</small><b>${t||"All"}</b><i>${t?TIER_NAME[t]:"all classes"}</i></button>`}).join("");
  // logged in: a Show my classes button on the left (like Show all classes on the right): only your own class on each path
  {const me=seMine(), b=$("rkmine"); b.hidden=!me||rkLv.join()===me.t.join(); if(me)b.title=`Show only ${me.n}'s own class on Lead, Rhythm and Bass`}
  $("rkall").hidden=!rkLv.some(Boolean);
  {const m=String(RK.weeks||"").match(/(\d+)\D+(\d+)/);
   $("rk-sub").innerHTML=RK.weeks?`<span class="rkweeks${rkLive?" live":""}" role="button" tabindex="0" data-tip="${rkLive?`Latest 10 finished weeks, worked out by the site from the scoreboards with Rodman's rules (main challenges only; the top 4 among players in that class or playing one class up get 10, 5, 3, 1 points, plus 1 for a 100% or Master Mode score). Rodman's own rankings may differ slightly. Click for Rodman's rankings (Weeks ${esc(RK_SHEET.weeks)})`:`Rodman's rankings for these 10 weeks, from his tab in the scoreboard sheet. Click for the latest 10 finished weeks, worked out by the site`}"><small>Weeks</small><b>${m?m[1]:esc(RK.weeks)}</b>${m?`<i>–</i><b>${m[2]}</b>`:""}<em>${rkLive?"Latest":"Rodman's"}</em></span><span class="rkupd"><span class="rkroll">A rolling 10-week performance indicator: points from the last 10 finished weeks<br>The top 4 on each challenge earn 10, 5, 3 and 1 points, plus 1 point for a 100% score or a Master Mode score (played from memory, no more than 2% below your own best)</span>${rkLive?`worked out by the site · may differ from Rodman's official rankings · tap for his${(()=>{const M=rkMatch(); return M?`<br>Checked against Rodman’s rankings for Weeks ${M.weeks}: the same points for ${M.same} of ${M.n} players (${Math.round(M.same/M.n*100)}%)`:""})()}`:(()=>{const lw=(()=>{try{return rkLiveData().weeks}catch(e){return null}})(), upd=RK.updated?`updated ${esc(RK.updated)} · `:"";
    return lw&&lw!==RK.weeks?`${upd}tap to see the latest weeks (${esc(lw)}), newer than this update`:`${upd}tap to see the latest weeks (the same as this update right now)`})()}</span>`:"Not available";}
  const L=RK.listed||[];
  // the sheet's "listed" total counts ranking places (a player ranked on two paths counts twice), so also show unique players
  const uniq=new Set((RK.paths||[]).flatMap(p=>p.levels.flatMap(l=>l.rows.filter(r=>r[3]!=="Out").map(r=>r[1])))).size;
  $("rk-stats").innerHTML=(L[0]?`<span data-tip="Ranking places across all paths (a player ranked on more than one path counts once for each)" style="cursor:help"><b>${esc(L[0])}</b> rankings</span>`:"")+(uniq?`<span data-tip="Different players ranked on at least one path" style="cursor:help"><b>${uniq}</b> players</span>`:"")+["Lead","Rhythm","Bass"].map((k,i)=>L[i+1]?`<span><b>${esc(L[i+1])}</b> ${k.toLowerCase()}</span>`:"").join("");
  const LT={Beginner:"B",Intermediate:"I",Advanced:"A",Masterclass:"M"};
  $("rk-body").innerHTML=(RK.paths||[]).map(p=>{const pi=PATHS.indexOf(p.path), sel=rkLv[pi]||"", lv=p.levels.filter(l=>!sel||LT[l.level]===sel).map((l,i)=>[l,i]).sort((a,b)=>((x=>x<0?9:x)("MAIB".indexOf(LT[a[0].level]))-(x=>x<0?9:x)("MAIB".indexOf(LT[b[0].level])))||a[1]-b[1]).map(x=>x[0]);   // Masterclass at the top, Beginner at the bottom
    return `<section class="panel rkpath${sel?"":" full"}" style="--pc:${PATH_C[pi]}"><div class="panel-head"><h2>${esc(p.path)}</h2><span class="sub">${lv.reduce((a,l)=>a+l.rows.filter(r=>r[3]!=="Out").length,0)} ranked</span></div><div class="rklevels">${lv.map(l=>{
      const tc=TIER_C[LT[l.level]]||"var(--fg)";
      return `<div class="rklv" style="--tc:${tc}"><h3>${esc(l.level)}<small>${l.rows.filter(r=>r[3]!=="Out").length} players</small></h3>${l.rows.length?`<ol>${l.rows.map(([rk,n,pts,ch,tip5])=>{
        const out=ch==="Out", cls=out?"out":rk==="1"?"p1":rk==="2"?"p2":rk==="3"?"p3":"";
        const cc=/↑/.test(ch)?"up":/↓/.test(ch)?"down":/new/i.test(ch)?"new":"";
        const tipc=tip5?tip5:/↑/.test(ch)?`Up ${ch.replace(/\D/g,"")} since last week`:/↓/.test(ch)?`Down ${ch.replace(/\D/g,"")} since last week`:/new/i.test(ch)?"New in the rankings this week":out?"Dropped out of the last 10 weeks":"No change";
        return `<li class="${cls}"><span class="rr">${esc(rk)}</span><span class="nmw"><span class="nm" data-name="${esc(n)}"${byName[n]?` data-goplayer="${esc(n)}"`:""}>${esc(n)}</span>${lvChip(n,pi)}</span><span class="pts">${esc(pts)}</span><span class="chg ${cc}" data-tip="${tipc}">${esc(ch)}</span></li>`}).join("")}</ol>`:`<div class="empty">Nobody ranked</div>`}</div>`}).join("")}</div></section>`}).join("")||`<div class="empty">The rankings tab wasn't found in the sheet.</div>`;
}
$("rkpath").addEventListener("click",e=>{const b=e.target.closest("button[data-rk]");if(!b)return;
  if(b.dataset.rk==="mine"){const me=seMine(); if(me)rkLv=rkLv.join()===me.t.join()?["","",""]:me.t.slice(); tip.hidden=true; renderRankings(); const f=$("rkpath").querySelector('[data-rk="mine"]'); if(f)f.focus(); return}
  const i=+b.dataset.rk;rkLv[i]=RK_CYC[(RK_CYC.indexOf(rkLv[i])+1)%RK_CYC.length];tip.hidden=true;renderRankings();$("rkpath").querySelector(`[data-rk="${i}"]`).focus()});
$("rkmine").addEventListener("click",()=>{const me=seMine(); if(me){rkLv=me.t.slice(); tip.hidden=true; renderRankings()}});
$("rkall").addEventListener("click",()=>{rkLv=["","",""];renderRankings()});
$("rk-sub").addEventListener("click",e=>{if(!e.target.closest(".rkweeks"))return; rkLive=!rkLive; tip.hidden=true; renderRankings()});
$("rk-sub").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.closest(".rkweeks")){e.preventDefault(); rkLive=!rkLive; renderRankings(); const b=$("rk-sub").querySelector(".rkweeks"); if(b)b.focus()}});
$("view-rankings").addEventListener("mousemove",e=>{if(typeof plTipPin!=="undefined"&&plTipPin)return; const p=e.target.closest("[data-tip]");if(!p){tip.hidden=true;return}tip.textContent=p.dataset.tip;tip.hidden=false;placeTip(e.clientX,e.clientY)});
$("view-rankings").addEventListener("mouseleave",()=>{if(!(typeof plTipPin!=="undefined"&&plTipPin))tip.hidden=true});
later("rankings",renderRankings);
window.__twReady=true;
if(curView()==="thisweek")renderThisWeek();

// ---------- accounts: log in with an emailed link, claim your player profile, rate this week's songs ----------
// Uses a Supabase project (set SUPA_URL and SUPA_KEY; both are public by design). Leave them empty to hide all of this.
// (SUPA_URL and SUPA_KEY are set in the small script at the top of the page)
var ACCT={on:false,sb:null,user:null,claim:null,admin:false,claims:[],hostSign:{},animal:null,animals:{},songs:null,mine:{},loading:0,weekLoading:false,tab:"me"};   // loading: account refreshes running; weekLoading: the ratings are being read
function acctSongKey(s){return String(s||"").toLowerCase().replace(/[^a-z0-9]+/g,"")}
function acctOn(){return typeof ACCT!=="undefined"&&!!ACCT&&ACCT.on}
// can the logged-in player rate this card? (any approved player can rate any song, played or not)
function acctCanRate(ents){return !!(ACCT.claim&&ACCT.claim.status==="approved")}
// the difficulty badge: the host's rating, or the average of the players' ratings once any are in.
// every week a song was used on a path, newest first, with the host's initial rating that week
// every challenge's host rating, indexed once by arrangement + song (the scoreboards don't change while the page is open)
var HR_INDEX=null; // (var: renderSongs can run before this line on first load)
function hrIndex(){if(HR_INDEX)return HR_INDEX; const I={}, add=(k,x)=>(I[k]=I[k]||[]).push(x);
  Object.entries(SB.weeks).forEach(([w,ch])=>ch.forEach(c=>{if(c[3])add(arrP(w,c[0],c[1])+"|"+acctSongKey(c[3]),{w:+w,t:tierOf(c[2]),d:(w+"|"+c[0]+"|"+c[1]) in HOSTORIG?HOSTORIG[w+"|"+c[0]+"|"+c[1]]:c[4],cp:c[0]})}));
  SONGS_OLD.forEach(([w,pp,tt,b,s,d])=>{if(s)add("LRB"[pp]+"|"+acctSongKey(s),{w,t:tt,d})});
  return HR_INDEX=I}
function hostRatingsOf(p,song){
  const out=(hrIndex()[p+"|"+acctSongKey(song)]||[]).slice();
  // a multi-week God run counts once, with its first week's host rating: the later weeks only carry it over (their
  // sheet rating is a copy, so it isn't their host's rating). That host rating gives way, as any does, when its host
  // rates the song on the website
  // (the run's first week that has a rating: some old runs only got theirs in a later week)
  const has=x=>x.d!=null&&x.d>0, god=out.filter(x=>x.t==="G").sort((a,b)=>a.w-b.w), keep=new Set(); let run=[];
  const end=()=>{if(run.length)keep.add(run.find(has)||run[0]); run=[]};
  god.forEach(x=>{if(run.length&&x.w!==run[run.length-1].w+1)end(); run.push(x)}); end();
  return out.filter(x=>x.t!=="G"||keep.has(x)).sort((a,b)=>b.w-a.w);
}
// The rating shown for a song on a path: the average of the hosts' initial ratings and the players' ratings.
// Each host counts once (their most recent initial rating for the song), a multi-week God run counts once,
// and a host who also rated the song as a player only counts with that player rating (their latest).
// Newer ratings count more: a rating's weight halves for every 2 years it's older than the song's newest rating (dates: a
// player's last change, or the week of a host's rating), but never drops below ¼, so a song rated only long ago isn't
// decided by its newest rating. Measured from the newest rating, not today, so a song nobody rates keeps its average.
// A host's initial rating and a rating for the same player: the player's rating counts if they gave it themselves on the
// site; one a host or admin gave for them ("Add ratings for a player") counts only if it's newer than that host rating
function voteOwn(v){return v.o!==false}   // o: the database's "own" (the player's own login, or one since deleted), so login ids stay private
function songRating(p,song){
  let players=acctOn()&&ACCT.songs?songVotes(p,song):[]; const pv={}; players.forEach(v=>pv[v.p.toLowerCase()]=v);
  const seen=new Set(), hosts=[], drop=new Set();
  hostRatingsOf(p,song).forEach(x=>{if(x.d==null||!(x.d>0))return; const h=(WEEKS[x.w-1]||[])[2]; const key=h&&h!==LOST?h.toLowerCase():"w"+x.w;
    if(seen.has(key))return; seen.add(key);
    const v=h&&h!==LOST?pv[h.toLowerCase()]:null, at=WEEKS[x.w-1]?new Date(WEEKS[x.w-1][1]+"T00:00:00Z"):null;
    const replaced=!!v&&(voteOwn(v)||!at||!v.t||new Date(v.t)>at);
    if(v&&!replaced)drop.add(v.p.toLowerCase());   // the host rating is newer than the one given for them: it stands
    hosts.push({w:x.w,t:x.t,d:x.d,cp:x.cp,h:h&&h!==LOST?h:null,replaced})});
  players=players.filter(v=>!drop.has(v.p.toLowerCase()));
  const RATE_HALF=2*365.25*864e5;
  players.forEach(v=>v.at=v.t?Date.parse(v.t):0); hosts.forEach(x=>x.at=WEEKS[x.w-1]?Date.parse(WEEKS[x.w-1][1]+"T00:00:00Z"):0);
  const newest=Math.max(0,...players.map(v=>v.at||0),...hosts.filter(x=>!x.replaced).map(x=>x.at||0));
  const wt=at=>at>0&&newest>0?Math.max(.25,Math.pow(.5,Math.max(0,newest-at)/RATE_HALF)):1;
  players.forEach(v=>v.wt=wt(v.at)); hosts.forEach(x=>x.wt=wt(x.at));
  const pool=players.map(v=>[v.r,v.wt]).concat(hosts.filter(x=>!x.replaced).map(x=>[x.d,x.wt]));
  const tw=pool.reduce((a,b)=>a+b[1],0), avg=pool.length?(Math.round(pool.reduce((a,b)=>a+b[0]*b[1],0)/tw*10)/10).toFixed(1):null;
  const cnt=w=>w<.95?` · counts ${w<.26?"¼":(Math.round(w*100)/100)}×`:"";
  // a host's initial rating counts as their own rating for the song (listed with the players' ratings) until they rate it
  // themselves; weeks without a host keep their initial rating on its own
  const lv=x=>`${TIER_LABEL[x.t]||x.t||""}${x.cp!=null&&"LRB"[x.cp]!==p?`, ${PATHS[x.cp]} challenge`:""}`;
  const named=hosts.filter(x=>x.h&&!x.replaced), anon=hosts.filter(x=>!x.h);
  const list=players.map(v=>`• ${v.p}: ${v.r}${cnt(v.wt)}`).concat(named.map(x=>`• ${x.h}: ${x.d} (host rating, Week ${x.w} · ${lv(x)})${cnt(x.wt)}`));
  // the rating on the scoreboard sheet now (its most recent week), which drandTools can set to the website's rating
  const lastW=hosts.length?Math.max(...hosts.map(x=>x.w)):null, lastC=lastW!=null?(SB.weeks[lastW]||[]).find(c=>c[3]&&arrP(lastW,c[0],c[1])===p&&acctSongKey(c[3])===acctSongKey(song)):null;
  const sheetNow=lastC&&typeof lastC[4]==="number"?`Scoreboard rating: ${lastC[4]} (Week ${lastW})\n\n`:"";
  const tip=sheetNow+(list.length?`Ratings:\n`+list.slice(0,24).join("\n")+(list.length>24?`\n… and ${list.length-24} more`:""):"No ratings yet")
    +(anon.length?`\n\nInitial rating${anon.length>1?"s":""} (no host that week):\n`+anon.slice(0,8).map(x=>`• Week ${x.w} · ${lv(x)}: ${x.d}${cnt(x.wt)}`).join("\n"):"")
    +(avg?`\n\nAverage: ${avg} from ${pool.length} rating${pool.length===1?"":"s"}`+(pool.some(x=>x[1]<.95)?" (newer ratings count more: half as much for every 2 years older than the newest, never less than ¼)":""):"");
  return {avg,players,hosts,n:pool.length,tip};
}
// the rating dropdown laid invisibly over a rating badge, so clicking the number opens the list.
// A player has one rating per song per path; it's stored against the song's latest challenge on that path.
function rateSelect(p,song,mine){
  const opts=[];for(let r=1;r<=10;r+=.5)opts.push(`<option value="${r}"${mine&&mine.r===r?" selected":""}>${r} · ${r<4?"BEG":r<6?"INT":r<8?"ADV":r<10?"MC":"GOG"}</option>`);
  return `<select data-rate="${p}" data-song="${esc(song)}" aria-label="Your difficulty rating for this song's ${arrName(p)} arrangement"><option value=""${mine?"":" selected"}>${mine?"Remove my rating":"Your rating…"}</option>${opts.join("")}</select>`;
}
function songVotes(p,song){return ((ACCT.songs||{})[p+"|"+acctSongKey(song)]||[]).slice().sort((a,b)=>a.p.localeCompare(b.p,undefined,{sensitivity:"base"}))}
// Scoreboard badge: hover shows the host's initial ratings and every player's rating of the song on this path;
// logged-in players click it to rate.
// a difficulty rating's class range (Beginner 1–3.5, Intermediate 4–5.5, Advanced 6–7.5, Masterclass 8–9.5, God 10; in between
// goes with the lower one), its color, and an arrow when it's out of the card's class range (▲ above it, ▼ below it).
// cls: the class letters of the card(s) it's on
// (the ranges live inside the function: the Scoreboard can draw before a const declared out here is ready)
function rateMark(v,cls){v=+v; if(!(v>0))return null; const RATE_RNG={B:"1–3.5",I:"4–5.5",A:"6–7.5",M:"8–9.5",G:"10"}, O="BIAMG", k=v>=10?"G":v>=8?"M":v>=6?"A":v>=4?"I":"B", ki=O.indexOf(k), nm=x=>TIER_NAME[x]||"God";
  const cl=(cls||[]).map(c=>O.indexOf(c)).filter(i=>i>=0), ar=!cl.length||cl.includes(ki)?"":ki>Math.max(...cl)?"▲":"▼", ref=ar?O[ar==="▲"?Math.max(...cl):Math.min(...cl)]:"";
  const tip=ar?`${ar==="▲"?"Above":"Below"} the ${nm(ref)} range (${RATE_RNG[ref]}): now rated like ${nm(k)} (${RATE_RNG[k]})`:"";
  return {k,col:k==="G"?"var(--t-god)":TIER_C[k],ar,tip,html:ar?`<span class="dlar" data-tip="${esc(tip)}">${ar}</span>`:""}}
function rateBadge(w,p,slot,diff,ents){
  const card=(SB.weeks[w]||[]).find(c=>c[0]===p&&c[1]===slot), mk=v=>rateMark(v,card?[cardLv(card[2])]:[]);
  const look=v=>{const M=mk(v); return M?{st:` style="--tc:${M.col}"`,cl:" rc",ar:M.html,tip:M.tip?"\n\n"+M.tip:""}:{st:"",cl:"",ar:"",tip:""}};
  const plain=diff!=null?(()=>{const L=look(diff); return `<span class="diff${L.cl}"${L.st} ${L.tip?`data-tip="${esc("Difficulty rating"+L.tip)}"`:`title="Difficulty rating"`}>${L.ar}${diff}</span>`})():"";
  if(!acctOn())return plain;
  if(!ACCT.songs){acctLoadWeek();return plain}
  if(!card||!card[3])return plain;
  const rp=arrP(w,p,slot), sw=rp!=="LRB"[p]?`Rating for the song's ${arrName(rp)} arrangement (played on this ${PATHS[p]} challenge)\n\n`:"";
  const list=songVotes(rp,card[3]), can=acctCanRate(ents);
  const R=songRating(rp,card[3]);
  if(!R.n&&!can)return plain;
  const mine=can?list.find(v=>v.p===ACCT.claim.player):null, hostMine=can&&!mine?myHostRating(R):null;
  const tipTxt=sw+R.tip+(can?(mine?`\n\nYour rating: ${mine.r} · click to change`:hostMine?hostTip(hostMine):"\n\nClick to give your rating"):"");
  const label=R.avg||(diff!=null?diff:"–"), L=look(label);
  if(!can)return `<span class="diff${list.length?" upd":""}${L.cl}"${L.st} data-tip="${esc(tipTxt+L.tip)}">${L.ar}${label}</span>`;
  return `<span class="diff canrate${list.length?" upd":""}${mine||hostMine?" mine":""}${L.cl}"${L.st} data-tip="${esc(tipTxt+L.tip)}">${L.ar}${label}${rateSelect(rp,card[3],mine)}</span>`;
}
// the rating picker on a card, opened by clicking its difficulty badge
function acctCard(){return ""} // (the rating dropdown lives inside the rating badge)
// all ratings are loaded at once (it's a small table) and grouped by path + song: ACCT.songs["path|song"] = [{p,r}].
// Each rating is saved with its song (older ones without it take the song of the card they were given on),
// so it follows the song wherever and whenever it's used. A player's newest rating counts.
function songAt(w,p,slot){const c=(SB.weeks[w]||[]).find(c=>c[0]===p&&c[1]===slot); if(c)return c[3];
  const o=SONGS_OLD.find(o=>o[0]===w&&o[1]===p&&TIER_ORDER.indexOf(o[2])===slot); return o?o[4]:null}
async function acctLoadWeek(){
  if(ACCT.weekLoading||!ACCT.sb)return; ACCT.weekLoading=true;   // one read at a time (each player card asks for them)
  const {data,error}=await ACCT.sb.from("votes_public").select("*"); // hidden ratings (removed claims) only reach admins, and never count
  ACCT.weekLoading=false; if(error)return;
  const best={}, mine={}, rows={}, me=ACCT.claim&&ACCT.claim.player, voters={}, rated={};
  (data||[]).forEach(v=>{
    if(v.hidden)return;
    (voters[v.week]=voters[v.week]||new Set()).add(v.player);   // who rated each week's songs (ratings a host put in for a player count as theirs)
    {const R=rated[v.week]=rated[v.week]||{}, k=v.player.toLowerCase(); (R[k]=R[k]||new Set()).add(v.path+"|"+v.slot)}   // which of the week's cards each player rated
    const song=v.song||songAt(v.week,v.path,v.slot); if(!song)return;
    const k=arrP(v.week,v.path,v.slot)+"|"+acctSongKey(song), id=k+"|"+v.player;
    (rows[k+"|"+v.player]=rows[k+"|"+v.player]||[]).push({week:v.week,path:v.path,slot:v.slot});
    if(v.player===me)(mine[k]=mine[k]||[]).push({week:v.week,path:v.path,slot:v.slot});
    if(!best[id]||String(v.updated_at)>String(best[id].t))best[id]={k,p:v.player,r:+v.rating,t:v.updated_at,o:v.own};
  });
  const S={}; Object.values(best).forEach(x=>(S[x.k]=S[x.k]||[]).push({p:x.p,r:x.r,o:x.o,t:x.t}));
  ACCT.songs=S; ACCT.mine=mine; ACCT.rows=rows; ACCT.voters=voters; ACCT.rated=rated; sbRenderSoon();
  {const t=document.querySelector(".acctdlg #hltext"), h=t&&t.closest(".hlbox"); if(h)h.outerHTML=hlSection()}   // the highlights thank the voters (only the Weekly highlights box: other boxes share its look, like the Friday post)
  if($("acct").open&&(ACCT.tab==="host"||ACCT.tab==="admin"))admRateRedraw();
  if($("acct").open&&ACCT.tab==="week"&&!ACCT.rateDrawn){ACCT.rateDrawn=true; try{acctDraw()}catch(e){console.error(e)}}
  {const tw=document.getElementById("acct-tw"); if(tw&&$("acct").open&&ACCT.claim)tw.innerHTML=acctThisWeek(ACCT.claim.player);} if(typeof renderSongs==="function"){if(!$("view-songs").hidden){SONGS_QUIET=true; renderSongs()} else window.__songsStale=true}
}
// a song's rating boxes on the Songs page, one per path in the path's color: the players' average for the song on
// that path (★), or the host ratings' average. Hover lists every week it was used; logged-in players click to rate.
function songRateBox(cards){
  if(acctOn()&&!ACCT.songs)acctLoadWeek();
  const can=acctOn()&&acctCanRate();
  const codeOf=c=>c.slot!=null?arrP(c.w,c.p,c.slot):"LRB"[c.p];
  return ARR_CODES.map(p=>{
    const pc=cards.filter(c=>codeOf(c)===p).sort((a,b)=>b.w-a.w); if(!pc.length)return "";
    const R=songRating(p,pc[0].song);
    if(!R.n&&!can)return "";
    const mine=can?R.players.find(v=>v.p===ACCT.claim.player):null, hostMine=can&&!mine?myHostRating(R):null;
    const tipTxt=`${arrName(p)}\n`+R.tip+(can?(mine?`\n\nYour rating: ${mine.r} · click to change`:hostMine?hostTip(hostMine):"\n\nClick to give your rating"):"");
    return `<span class="srate${R.players.length?" upd":""}${can?" canrate":""}${mine||hostMine?" mine":""}${p.length>1?" xarr":""}" style="--pc:${arrC(p)}" data-tip="${esc(tipTxt)}">${p.length>1?`<i>${p}</i>`:""}${R.avg||"–"}${can?rateSelect(p,pc[0].song,mine):""}</span>`;
  }).join("").replace(/^(.+)$/s,'<span class="srates">$1</span>');
}
document.addEventListener("change",async e=>{
  const s=e.target.closest("select[data-rate]"); if(!s)return;
  // data-as: a host or admin rating on behalf of another player (only offered in the Host tab)
  const as=s.dataset.as&&canRateFor()&&s.closest(".adm")?s.dataset.as:null; if(!as&&!ACCT.claim)return;
  const place=as&&s.closest("#admrate")?admPlace(s):null;   // where the changed rating sits on screen, to come back to once it's saved
  const p=s.dataset.rate, song=s.dataset.song, player=as||ACCT.claim.player, k=p+"|"+acctSongKey(song);
  const r=s.value?+s.value:null;
  // a rating the player gave themselves always wins: hosts and admins can't change it (player_rating_wins.sql enforces it too)
  const prevAs=as?songVotes(p,song).find(v=>v.p===as):null;
  if(as&&ownRating(as,prevAs)){alert(`${as} rated ${song} (${arrName(p)}) ${prevAs.r} themselves, so only they can change it.`);s.value=String(prevAs.r);return}
  // the song's latest challenge on this path holds the rating (Scoreboard weeks first, then the older weeks)
  let at=null;
  Object.entries(SB.weeks).forEach(([w,ch])=>ch.forEach(c=>{if(c[3]&&arrP(w,c[0],c[1])===p&&acctSongKey(c[3])===acctSongKey(song)&&(!at||+w>at.week))at={week:+w,path:c[0],slot:c[1],song:c[3]}}));
  if(!at)SONGS_OLD.forEach(o=>{if("LRB"[o[1]]===p&&o[4]&&acctSongKey(o[4])===acctSongKey(song)&&(!at||o[0]>at.week))at={week:o[0],path:o[1],slot:Math.max(0,TIER_ORDER.indexOf(o[2])),song:o[4]}});
  if(!at)return;
  // one rating per song per path: clear this player's other ratings of the song on this path first
  for(const x of ((ACCT.rows||{})[k+"|"+player]||[]))if(!(x.week===at.week&&x.path===at.path&&x.slot===at.slot)){
    const {error}=await ACCT.sb.from("votes").delete().match({player,week:x.week,path:x.path,slot:x.slot}); if(error){alert("Couldn't save your rating: "+error.message);return}}
  const q=r==null?ACCT.sb.from("votes").delete().match({player,week:at.week,path:at.path,slot:at.slot})
                 :ACCT.sb.from("votes").upsert({player,week:at.week,path:at.path,slot:at.slot,song:at.song,rating:r,user_id:ACCT.user.id,updated_at:new Date().toISOString()});
  const {error}=await q; if(error){alert("Couldn't save your rating: "+error.message);return}
  // changes on behalf of a player go in the ratings log (Host tab)
  if(as){await ACCT.sb.from("rating_log").insert({admin_player:ACCT.claim?ACCT.claim.player:null,player,path:at.path,song:at.song,old_rating:prevAs?prevAs.r:null,new_rating:r}); await ratingLogLoad()}
  ACCT.songs=null; await acctLoadWeek(); if(place)admPut(place);
});
// your profile in the account dialog: the real player, win and host lookup cards, moved into the dialog while it's open
// (so everything in them still works), and put back when it closes
var ACCT_CARDS=null;
function acctUnmount(){if(!ACCT_CARDS)return; ACCT_CARDS.forEach(([el,par,nx])=>par.insertBefore(el,nx)); ACCT_CARDS=null}
function acctMount(n){
  acctUnmount(); ACCT_CARDS=[];
  const put=(id,slot,show)=>{const el=$(id), s=$(slot); if(!el||!s)return; show(); ACCT_CARDS.push([el,el.parentNode,el.nextSibling]); s.appendChild(el)};
  if(byName[n])put("pcard","acct-p",()=>showPlayer(n));
  if(WR.wins[n])put("wcard","acct-w",()=>{showWinner(n);markHot()});
  if(hosts[n])put("hcard","acct-h",()=>showHost(n));
}
// ---------- host sign-ups ----------
// A verified host (an approved player who has hosted before) can sign up for an open week in the next HOST_AHEAD weeks;
// admins can sign anyone up. The schedule sheet wins: once it names a host for a week, that's who shows.
function canRateFor(){return acctOn()&&(ACCT.admin||hostVerified())} // admins and hosts can rate for other players (Host tab)
const wmTab=()=>{try{return hostVerified()}catch(e){return false}};   // the Week Maker: players who've hosted at least one week
function hostVerified(){if(!acctOn()||!ACCT.claim||ACCT.claim.status!=="approved")return false;
  const n=ACCT.claim.player.toLowerCase(); return Object.keys(hosts).some(h=>h.toLowerCase()===n)}
// the Score Assistant (React app) for the current week, for hosts and admins only
const reactUrl=w=>`https://rocksmith-cf-champ-assistant.web.app/scores/${w||Math.max(DATA_WEEK,cur[0])}`;
const reactOk=()=>{try{return acctOn()&&(ACCT.admin||hostVerified())}catch(e){return false}};
function reactBtn(){return reactOk()?`<p class="reactrow"><a class="btn" href="${reactUrl()}" target="_blank" rel="noopener">Open React App ↗</a> <span class="dim">Week ${Math.max(DATA_WEEK,cur[0])} in the Score Assistant</span></p>`:""}
function hostOpenWeeks(){const out=[];for(let i=0;i<=hostAhead();i++){const w=weekAt(curIdx+i);if(!w[2])out.push([w,i])}return out}
async function hostLoad(){if(!ACCT.sb)return;
  const {data,error}=await ACCT.sb.from("host_signups_public").select("week,player,created_at,mine,by_player").gte("week",WEEKS[curIdx][0]);
  closeLoad(); postsLoad();
  hostReady=true; if(error){renderHostWarn();return} ACCT.hostSign={}; (data||[]).forEach(r=>ACCT.hostSign[r.week]=r); hsSave(data); renderUpcoming(); renderNow(); renderHostWarn(); renderLog(); renderTL(); if(twWeek===TW_NEXT)renderThisWeek(); if(hName&&hosts[hName])showHost(hName);
}
// ---------- Host tab: ready-to-copy welcome messages for new players, and congratulations for milestone medals ----------
function hmWeeks(){return [TW_MAX,TW_MAX-1].filter(w=>SB.weeks[w])}
// each player's own classes in week w (cards they're on without the * mark; God challenges don't count)
function hmClasses(w){const C={}; (SB.weeks[w]||[]).forEach(c=>{const L=cardLv(c[2]); if(!L||L==="G")return;
  c[6].forEach(e=>{const raw=SB.names[e[0]]; if(raw.includes("*"))return; const n=raw.replace(/[*~]+$/,""); const x=C[n]=C[n]||{fb:false,p:{}}; if(raw.includes("~"))x.fb=true; else x.p[c[0]]=L})}); return C}
const andList=xs=>xs.length<2?xs.join(""):xs.slice(0,-1).join(", ")+" and "+xs[xs.length-1];
function hmWelcome(w){const byName=Object.fromEntries(PLAYERS.map(p=>[p[0].toLowerCase(),p])), C=hmClasses(w), live=w>DATA_WEEK;
  return Object.keys(C).filter(n=>{const p=byName[n.toLowerCase()]; return live?(!p||p[1]===w):(p&&p[1]===w)}).sort((a,b)=>a.localeCompare(b)).map(n=>{const x=C[n], cls=Object.entries(x.p).sort((a,b)=>a[0]-b[0]).map(([pi,L])=>`${TIER_NAME[L]} ${PATHS[pi]}`);
    return {n,c:cls.length?[0,1,2].map(pi=>x.p[pi]||""):null,t:cls.length?`Welcome to the championship @${n}, you have been placed in **${andList(cls)}**. Let us know if you prefer to be placed in a different difficulty bracket. 👋`
      :`Welcome to the championship @${n}! You're playing as a FreeBird for now. Let us know which difficulty bracket you'd like to be placed in. 👋`}})}
// a player's welcome counts as sent once any version of it was (their classes can change during the week); the paths each
// sent version named (from the saved sent marks): lowercased name -> Set of paths
function hmWelCov(P){const cov={}; Object.keys(P).forEach(k=>{const m=/^sent\|welcome to the championship @(.+?), you have been placed in (.+?)\. let us/.exec(k); if(!m)return;
  const S=cov[m[1]]=cov[m[1]]||new Set(); m[2].split(/, | and /).forEach(x=>{const i=["lead","rhythm","bass"].indexOf(x.trim().split(" ").pop()); if(i>=0)S.add(i)})}); return cov}
function hmSentFn(w,P){const base=t=>hmIsSent(P,t), cov=hmWelCov(P), WT={}; hmWelcome(w).forEach(x=>WT[x.t]=x); return t=>base(t)||!!(WT[t]&&cov[WT[t].n.toLowerCase()])}
// a follow-up for paths a player's sent welcome didn't name (they played another path later in the week)
function hmAlso(w,P){const cov=hmWelCov(P); return hmWelcome(w).map(x=>{const S=x.c&&cov[x.n.toLowerCase()]; if(!S)return null; const nw=[0,1,2].filter(pi=>x.c[pi]&&!S.has(pi)); if(!nw.length)return null;
  return {n:x.n,c:x.c,nw,t:`@${x.n}, you've also been placed in **${andList(nw.map(pi=>`${TIER_NAME[x.c[pi]]} ${PATHS[pi]}`))}**. Let us know if you prefer to be placed in a different difficulty bracket. ➕`}}).filter(Boolean)}
// a player's PlayersList classes as the site knows them ("LRB" letters, ? or blank for none), or null if they're not in it
const hmPlCls=n=>{const k=n.toLowerCase(), p=PLAYERS.find(q=>q[0].toLowerCase()===k); if(p&&p[8])return String(p[8]); const e=Object.entries(PL_NEW).find(([m])=>m.toLowerCase()===k); return e?String(e[1]):null};
