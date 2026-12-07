// One row per player (the same rows whatever week is picked), so each player's dot can be followed as it moves along
// the level axis with the slider. Players who had a level at some point; sorted by their latest level, highest first.
let LS_TRK=null; const LS_REG=52;   // regulars: had a level in at least 52 weeks of the slider's range
function lsTrackPlayers(){if(LS_TRK)return LS_TRK; lvAt(0,"",DATA_WEEK); const mn=LS_MIN();
  LS_TRK=[0,1,2].map(pi=>Object.keys(LV_ROLL[pi]).map(k=>{let lastV=null; const ws=Object.keys(LV_ROLL[pi][k]).map(Number).filter(w=>w>=mn&&w<=DATA_WEEK).sort((a,b)=>b-a);
      for(const w of ws){const v=lvAt(pi,k,w); if(v!=null){lastV=v; break}} if(lastV==null)return null;
      let wk=0; for(let w=mn;w<=DATA_WEEK;w++)if(lvAt(pi,k,w)!=null)wk++;
      return {k,n:twCanon(k),last:lastV,reg:wk>=LS_REG,act:!!ws.length&&DATA_WEEK-ws[0]<ACTIVE_PLAYER_WINDOW}}).filter(Boolean).sort((a,b)=>b.last-a.last));
  return LS_TRK}
function lsTrackHtml(W){const T=lsTrackPlayers();
  return `<div class="lstrk m-reg"><h3 class="lstrkh">Each player over time <span class="seg lstrkseg" role="radiogroup" aria-label="Which players"><button type="button" class="s-all" data-lstrk="reg" aria-pressed="true">Regulars</button><button type="button" class="s-all" data-lstrk="act" aria-pressed="false">Active</button><button type="button" class="s-all" data-lstrk="all" aria-pressed="false">Everyone</button></span></h3><p class="dim lsnote">One row per player; drag the slider to watch each dot move. Dots take the color of the class the player was in that week. Regulars: players who had a level for at least a year's worth of weeks on that path. Active: players who played that path in the last 26 weeks. Faint rows: no level that week (not enough scores in the 12 weeks up to it).</p><div class="lstrkg">${T.map((L,pi)=>`<div class="lstp" style="--pc:${PATH_C[pi]}"><h4>${PATHS[pi]} <small class="lstc">${L.filter(x=>x.reg).length}</small></h4>
    <div class="lstr lstax"><span></span><div>${LV_BANDS.slice().reverse().map(([m,k],i,a)=>`<span class="lsband" style="left:${m}%;width:${(i<a.length-1?a[i+1][0]:100)-m}%;--tc:${TIER_C[k]}"></span>`).join("")}${[0,20,40,60,80,100].map(v=>`<b style="left:${v}%">${v}</b>`).join("")}</div></div>
    ${L.map(x=>`<div class="lstr${x.reg?" reg":""}${x.act?" act":""}" data-k="${esc(x.k)}" data-pi="${pi}"><span class="lstn" title="${esc(x.n)}">${esc(x.n)}</span><div class="lstt">${LV_BANDS.slice().reverse().map(([m,k],i,a)=>`<span class="lsband" style="left:${m}%;width:${(i<a.length-1?a[i+1][0]:100)-m}%;--tc:${TIER_C[k]}"></span>`).join("")}<i class="lsd"></i></div></div>`).join("")}${lsSlider(W,1)}</div>`).join("")}</div></div>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-lstrk]"); if(!b)return; const t=b.closest(".lstrk"); ["reg","act","all"].forEach(m=>t.classList.toggle("m-"+m,b.dataset.lstrk===m)); t.querySelectorAll("[data-lstrk]").forEach(x=>x.setAttribute("aria-pressed",x===b)); lsTrackCount(t.closest(".lvscale"))});
// move every player's dot to week W
function lsTrackMove(box,W){const now=W>=DATA_WEEK; box.querySelectorAll(".lstr[data-k]").forEach(r=>{const pi=+r.dataset.pi, k=r.dataset.k, d=r.querySelector(".lsd"), v=lvAt(pi,k,W);
    let c=lsClassAt(pi,k,W); if(!c&&now){const P=byName[twCanon(k)]; c=P?String(P[8]||"").charAt(pi).toUpperCase():null}
    r.classList.toggle("off",v==null); if(v==null)return; d.style.left=Math.max(0,Math.min(100,v))+"%"; d.style.setProperty("--tc","BIAM".includes(c||"-")?TIER_C[c]:"var(--muted)");
    d.dataset.tip=`${twCanon(k)} · ${PATHS[pi]}${W>DATA_WEEK?" · now (predicted)":now?" · last week":` · Week ${W}`}\nLevel ${v.toFixed(1)} (${lvBand(v)[2]} band)${c&&"BIAM".includes(c)?`\nPlaying in ${TIER_NAME[c]}`:""}`});
  lsTrackCount(box)}
// the number by each path: rows shown for the chosen group (fixed while sliding)
function lsTrackCount(box){const t=box.querySelector(".lstrk"); if(!t)return; const m=["reg","act"].find(x=>t.classList.contains("m-"+x));
  t.querySelectorAll(".lstp").forEach(pp=>{const n=[...pp.querySelectorAll(".lstr[data-k]")].filter(r=>!m||r.classList.contains(m)).length; const c=pp.querySelector(".lstc"); if(c)c.textContent=n})}
const lsWeekTxt=W=>W>DATA_WEEK?`Now (Week ${W}, predicted)`:W===DATA_WEEK?`Last week (Week ${W})`:`Week ${W}${WEEKS[W-1]?" · "+fmt(WEEKS[W-1][1]):""}`;
function levelScaleSection(track=true){try{lvCur()}catch(e){return ""}   // track: also "Each player over time" (Level tab only)
  return `<div class="panel-head"><h2>Player levels in each class</h2></div><p class="dim lsnote">Each dot is a player in that class (from PlayersList), placed by their player level and colored by that class. The bright strip is the class's level band; the line marks the middle player; ↓/↑ count players below or above it. Hollow dots: levels worked out by the site. Slide back in time to see how the classes looked then.</p>
    <div class="lsbody">${lsPaths(DATA_WEEK).map((h,pi)=>`<div class="lspb" data-pi="${pi}">${h}</div>${lsSlider(DATA_WEEK)}`).join("")}</div>
    <p class="dim lsnote2">Earlier weeks use the classes players were playing in then and the site's own levels for that time (from the 12 weeks up to it).${TW_MAX>DATA_WEEK?` Now (the far right) predicts this week's levels from this week's scores so far and the 11 weeks before.`:""}</p>${lsMcNote()}${track?lsTrackHtml(DATA_WEEK):""}`}
// why many Masterclass players sit in the Advanced band: the Masterclass cards of the last 26 weeks, players in their own class
function lsMcNote(){const r=[0,1,2].map(()=>({rt:[],pc:[],lv:[]}));
  Object.keys(SB.weeks).map(Number).filter(w=>w>DATA_WEEK-26).forEach(w=>SB.weeks[w].forEach(c=>{if(c[2]!=="Masterclass"||!c[4]||!c[6])return; const R=r[c[0]]; if(!R)return; R.rt.push(+c[4]);
    c[6].forEach(e=>{if((e[4]===0||e[4]===9)&&!isFB(e)&&e[1]>0){R.pc.push(+e[1]); R.lv.push(c[4]*e[1]/10)}})}));
  const avg=a=>a.reduce((x,y)=>x+y,0)/a.length; if(r.some(R=>!R.rt.length||!R.pc.length))return "";
  const pc=r.map(R=>avg(R.pc)), lv=r.map(R=>avg(R.lv)), f=(a,d=0)=>`${Math.min(...a).toFixed(d)}–${Math.max(...a).toFixed(d)}`;
  return `<p class="dim lsnote2"><b>Why are many Masterclass players in the Advanced band?</b> A player level is roughly the song's rating × your accuracy (an 8.0 song at 95% is worth 76), and the bands assume perfect accuracy on songs rated like the class. Over the last 26 weeks, Masterclass songs averaged a rating of ${r.map((R,pi)=>`${avg(R.rt).toFixed(1)} on ${PATHS[pi]}`).join(", ").replace(/, ([^,]*)$/," and $1")}, played at about ${f(pc)}% accuracy, which works out to around ${f(lv)}. So a player doing well in Masterclass can still land in the Advanced band; it doesn't mean they're in the wrong class.</p>`}
// a week slider; there's one under each graph and they all move together
const lsSlider=(W,mini)=>`<div class="lsslide${mini?" mini":""}"><input type="range" min="${LS_MIN()}" max="${Math.max(DATA_WEEK,TW_MAX)}" step="1" value="${W}" data-lsslide aria-label="Week"><span class="lswk">${lsWeekTxt(W)}</span></div>`;
// the sliders: keep them all on the same week and redraw the graphs for it (at most once a frame)
document.addEventListener("input",e=>{const r=e.target.closest("[data-lsslide]"); if(!r)return; const box=r.closest(".lvscale"); if(!box)return;
  const W=+r.value; box.querySelectorAll("[data-lsslide]").forEach(x=>{if(x!==r)x.value=W}); box.querySelectorAll(".lswk").forEach(x=>x.textContent=lsWeekTxt(W));
  cancelAnimationFrame(box._raf); box._raf=requestAnimationFrame(()=>{const H=lsPaths(W); box.querySelectorAll(".lspb").forEach(x=>x.innerHTML=H[+x.dataset.pi]); lsTrackMove(box,W)})});
// place the dots once a scale section is on the page
new MutationObserver(()=>document.querySelectorAll(".lvscale:not(.skscale)").forEach(b=>{if(b.querySelector(".lstr[data-k]")&&!b.querySelector(".lstr[data-k] .lsd[style]")){const r=b.querySelector("[data-lsslide]"); lsTrackMove(b,r?+r.value:DATA_WEEK)}})).observe(document.body,{childList:true,subtree:true});
function bracketCharts(){
  const ws=Object.keys(SB.weeks).map(Number).filter(w=>w<=DATA_WEEK&&(SB.weeks[w]||[]).length).sort((a,b)=>a-b), CL=["B","I","A","M"], AVG=10;
  const cnt=[0,1,2].map(()=>CL.map(()=>[]));   // [path][class][week index] = players
  ws.forEach((w,i)=>{const S=[0,1,2].map(()=>CL.map(()=>new Set()));
    SB.weeks[w].forEach(c=>{const L=CL.indexOf(cardLv(c[2])); if(L<0)return; c[6].forEach(e=>{if(e[1]!=null&&canWin(e))S[c[0]][L].add(lvKey(SB.names[e[0]]))})});
    S.forEach((P,pi)=>P.forEach((set,li)=>cnt[pi][li][i]=set.size))});
  const roll=a=>a.map((_,i)=>{const s=a.slice(Math.max(0,i-AVG+1),i+1); return s.reduce((x,y)=>x+y,0)/s.length});
  const yr=w=>lvYearOf(w), years=[...new Set(ws.map(yr))];
  return [0,1,2].map(pi=>{const R=CL.map((_,li)=>roll(cnt[pi][li])), mx=Math.max(4,...R.flat()), hi=Math.ceil(mx/2)*2;
    const W=360,H=190,L=22,Rt=6,T=10,B=22, X=i=>L+(ws.length<2?0:i/(ws.length-1)*(W-L-Rt)), Y=v=>T+(1-v/hi)*(H-T-B);
    let g=""; for(let v=0;v<=hi;v+=hi>8?4:2)g+=`<line x1="${L}" x2="${W-Rt}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)"/><text x="${L-5}" y="${(Y(v)+3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#8b93a7">${v}</text>`;
    // a band per year with that year's averages on hover
    let bands=""; years.forEach(y=>{const idx=ws.map((w,i)=>yr(w)===y?i:-1).filter(i=>i>=0); if(!idx.length)return; const a=idx[0], b=idx[idx.length-1];
      const av=CL.map((c,li)=>idx.reduce((s,i)=>s+cnt[pi][li][i],0)/idx.length);
      bands+=`<rect x="${X(a).toFixed(1)}" y="${T}" width="${Math.max(2,X(b)-X(a)).toFixed(1)}" height="${H-T-B}" fill="transparent" data-tip="${esc(`${PATHS[pi]} · ${y} (weeks ${ws[a]}–${ws[b]})\nAverage ranked players per week:\n`+CL.map((c,li)=>`${TIER_NAME[c]}: ${av[li].toFixed(1)}`).join("\n"))}"/>`+
        (years.length>1&&X(b)-X(a)<18?"":`<text x="${X(a).toFixed(1)}" y="${H-7}" font-size="10" fill="#8b93a7">’${String(y).slice(2)}</text>`)});   // no label for a year too short to fit one (the first few weeks in 2013)
    const lines=R.map((r,li)=>`<path d="${r.map((v,i)=>(i?"L":"M")+X(i).toFixed(1)+","+Y(v).toFixed(1)).join("")}" fill="none" stroke="${TIER_C[CL[li]]}" stroke-width="2" stroke-linejoin="round"/>`).join("");
    const now=CL.map((c,li)=>`<span class="brnow" style="--tc:${TIER_C[c]}" data-tip="${esc(`${TIER_NAME[c]} ${PATHS[pi]}: ${R[li][R[li].length-1].toFixed(1)} ranked players a week over the last ${AVG} weeks (all-time average ${(cnt[pi][li].reduce((x,y)=>x+y,0)/cnt[pi][li].length).toFixed(1)})`)}"><i></i>${TIER_NAME[c].slice(0,3)} <b>${R[li][R[li].length-1].toFixed(1)}</b></span>`).join("");
    return `<div class="brcol" style="--pc:${PATH_C[pi]}"><h3>${PATHS[pi]}</h3><div class="brnowrow">${now}</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ranked players per class on ${PATHS[pi]}">${g}${lines}${bands}</svg></div>`}).join("")+
    `<p class="dimtxt brnote">Numbers on top: the last ${AVG} weeks. Hover a year on a chart for that year's averages.</p>`}
function renderHostPodium(){
  const M=["#f5c84a","#c9d0dc","#d8925a"], top=hostsShown().slice(0,3), max=top.length?top[0].n:1;
  if(!top.length){$("hpodium").innerHTML=hostNone(); return}
  $("hpodium").innerHTML=[1,0,2].filter(i=>top[i]).map(i=>{const h=top[i], ht=Math.round(70+130*h.n/max);
    return `<div class="pod" style="--m:${M[i]}"><div class="medal">${i+1}</div><div class="pname" data-hpick="${esc(h.name)}" title="Highlight ${esc(h.name)}'s weeks">${esc(h.name)}</div><div class="block" style="height:${ht}px;animation-delay:${[150,0,300][i]}ms"><b>${h.n}</b><small>weeks</small><small>hosted</small></div></div>`}).join("");
}
$("hpodium").addEventListener("click",e=>{const el=e.target.closest("[data-hpick]");if(el)setHost(el.dataset.hpick)});
function renderLB(){
  const wk=w=>`<span${SB.weeks[w]?` data-sbw="${w}" title="Open Week ${w} on the Scoreboard"`:""}>${w}</span>`;
  const row=(h,val,max,extra,spanRow)=>{const active=hostActive(h);
    return `<tr data-host="${esc(h.name)}" class="${selHost&&matches(h.name)?"sel":""}" tabindex="0">
      <td><div class="hostcell"><span class="sw" style="background:${hc(h.name)}"></span>${esc(h.name)} ${active?`<span class="pill on" data-tip="Hosted at least once in the last ${ACTIVE_WINDOW} weeks (around 6 months).">ACTIVE</span>`:`<span class="pill off" data-tip="Hasn't hosted in the last ${ACTIVE_WINDOW} weeks (around 6 months).">INACTIVE</span>`}</div></td>
      ${spanRow?`<td class="r num">${wk(h.first)}</td><td><div class="bar"><span style="width:${val/max*100}%;background:${hc(h.name)}"></span></div></td><td class="num">${wk(h.last)}</td><td class="r num">${val}</td>`
      :`<td class="r num">${val}</td><td><div class="bar"><span style="width:${val/max*100}%;background:${hc(h.name)}"></span></div></td>`}${extra}</tr>`};
  const list=hostsShown(), maxN=list.length?list[0].n:1;
  if(!list.length){$("lb").innerHTML=$("lbspan").innerHTML=`<tbody><tr><td>${hostNone()}</td></tr></tbody>`; return}
  $("lb").innerHTML=`<thead><tr><th>Host</th><th class="r" data-tip="Weeks hosted, this week included">Weeks</th><th></th></tr></thead><tbody>`+
    list.map(h=>row(h,h.n,maxN,"")).join("")+"</tbody>";
  const span=h=>h.last-h.first+1, bySpan=list.slice().sort((a,b)=>span(b)-span(a)||b.n-a.n);
  const maxS=bySpan.length?span(bySpan[0]):1;
  $("lbspan").innerHTML=`<thead><tr><th>Host</th><th class="r">First</th><th></th><th>Latest</th><th class="r" data-tip="Weeks from their first hosted week to their latest, including the weeks in between">Span</th></tr></thead><tbody>`+
    bySpan.map(h=>row(h,span(h),maxS,"",true)).join("")+"</tbody>";
}

function renderTL(){
  // rows by season year (week 1 = Oct 2013); rows of 52 weeks aligned to the anniversary week
  const el=$("tl"); let html="";
  const byYear={};
  WEEKS.forEach((w,i)=>{const y=w[1].slice(0,4);if(SHOW_YEARS.has(y)&&(!hostYearF||y===hostYearF))(byYear[y]=byYear[y]||[]).push(i)});
  Object.keys(byYear).forEach(y=>{
    const idxs=byYear[y];
    const firstWeekOfYear=Math.floor((new Date(WEEKS[idxs[0]][1]+"T12:00:00")-new Date(y+"-01-01T12:00:00"))/604800000);
    html+=`<div class="yr">${y}</div>`;
    for(let k=0;k<firstWeekOfYear;k++)html+=`<div></div>`;
    idxs.forEach(i=>{
      let [wk,d,h]=WEEKS[i];
      // upcoming weeks aren't hosted yet: a booked host (sheet or sign-up) is an outline in their color
      const sg=!h&&i>curIdx&&typeof ACCT!=="undefined"&&ACCT&&acctOn()&&ACCT.hostSign[wk]?ACCT.hostSign[wk].player:null; if(sg)h=sg;
      let cls="c", st="";
      if(h===LOST)cls+=" lost"; else if(!h)cls+=" open"; else if(i>curIdx){cls+=" sched";st=`--sc:${hc(h)}`} else st=`background:${hc(h)}`;
      if(i===curIdx)cls+=" cur";
      if(!matches(h))cls+=" fade";
      html+=`<div class="${cls}" style="${st}" data-w="${i}"></div>`;
    });
    const used=firstWeekOfYear+idxs.length;
    for(let k=used;k<53;k++)html+=`<div></div>`;
  });
  el.innerHTML=html;
  const lb=(key,label,sw)=>`<button type="button" data-host="${esc(key)}" class="${selHost===key?"sel":""}" aria-pressed="${selHost===key}"><i class="sw" style="${sw}"></i>${esc(label)}</button>`;
  $("legend").classList.toggle("has-sel",!!selHost);
  $("legend").innerHTML=activeList.map(h=>lb(h.name,h.name,`background:${hc(h.name)}`)).join("")+
   `<button type="button" data-host="__all" class="${selHost?"":"sel"}" aria-pressed="${!selHost}"><i class="sw" style="background:conic-gradient(var(--s-red) 0 25%,var(--s-yellow) 0 50%,var(--s-blue) 0 75%,var(--s-green) 0)"></i>All hosts</button>`+
   lb("__open","Open",`box-shadow:inset 0 0 0 1px var(--open)`);
}

function fillYears(){
  const ys=[...new Set(WEEKS.map(w=>w[1].slice(0,4)))].filter(y=>SHOW_YEARS.has(y)).reverse();
  $("yr").innerHTML=`<option value="">All years</option>`+ys.map(y=>`<option>${y}</option>`).join("");
  const hy=[...new Set(WEEKS.filter((w,i)=>i<=curIdx&&w[2]&&w[2]!==LOST).map(w=>w[1].slice(0,4)))].reverse();
  $("hostyear").innerHTML=`<option value="">All time</option>`+hy.map(y=>`<option value="${y}">${y}</option>`).join("");
}
$("hostyear").addEventListener("change",e=>setHostYear(e.target.value));

// the Week log opens scrolled so this week is at the top (once, the first time the Hosts tab is shown)
let logScrolled=false;
function scrollLogToCurrent(){
  const box=$("logbody").closest(".log"), row=box&&box.querySelector("tr.cur");
  if(!row||!box.offsetHeight)return;
  const head=box.querySelector("thead"); box.scrollTop=row.offsetTop-(head?head.offsetHeight:0); logScrolled=true;
}
function renderLog(){
  const q=$("q").value.trim().toLowerCase(), yr=$("yr").value, show=$("show").value;
  $("holbar").hidden=!holF; $("holname").innerHTML=holF?holEmoji(holF)+esc(holName(holF)):"";
  const rows=WEEKS.map((w,i)=>[w,i]).filter(([w,i])=>{
    if(i>curIdx)return false; // no future weeks: those are under Coming up
    if(!matches(w[2]))return false;
    if(yr&&!w[1].startsWith(yr))return false;
    if(show==="hosted"&&(!w[2]||w[2]===LOST))return false;
    if(show==="open"&&w[2])return false;
    if(show==="hol"&&!w[3])return false;
    if(holF&&!w[3].split(/,\s*/).includes(holF))return false;
    if(q&&!(String(w[0])===q||w[2].toLowerCase().includes(q)||w[3].toLowerCase().includes(q)))return false;
    return true;
  }).reverse();
  $("logcount").textContent=`${rows.length} week${rows.length===1?"":"s"}`;
  $("logbody").innerHTML=rows.map(([w,i])=>{
    const host=w[2]===LOST?'<span class="dimtxt">No record</span>':w[2]?`<span class="hostcell" data-name="${esc(w[2])}"><span class="sw" style="background:${hc(w[2])}"></span>${esc(w[2])}</span>`:(i>=curIdx?hostSlot(w,i-curIdx):'<span class="dimtxt">—</span>');
    return `<tr class="${i===curIdx?"cur":""}" id="wk-${w[0]}"><td class="w"${SB.weeks[w[0]]?` data-sbw="${w[0]}" title="Open Week ${w[0]} on the Scoreboard"`:""}>${w[0]}</td><td class="d">${fmt(w[1])}</td><td>${host}</td><td>${w[3]?w[3].split(/,\s*/).map(h=>`<span class="holf${holF===h?" sel":""}" data-hol="${esc(h)}" title="Show only weeks with ${esc(h)}">${esc(h)}</span>`).join(", "):""}</td></tr>`;
  }).join("") || `<tr><td colspan="4" class="dimtxt" style="padding:16px 0">No weeks match. Clear the search or pick another year.</td></tr>`;
}

const numOf=v=>parseFloat(String(v).replace(/[^\d.]/g,""));
function barRows(list,color,unit="",tags=true){
  const max=Math.max(...list.map(([,v])=>numOf(v)));
  return list.map(([n,v],i)=>{
    const x=numOf(v), pct=Math.max(2,x/max*100);
    const c=typeof color==="function"?color(n,i):color;
    return `<div class="brow${i<3?" top":""}${i===0?" first":""}${tags?"":" notag"}${tags&&!isActivePlayer(n)?" inactive":""}" style="--c:${c}"><span class="rk">${i+1}</span><span class="nm" data-player="${esc(n)}" title="${esc(n)}">${esc(n)}</span>${tags?`<span class="act">${actPill(n)}</span>`:""}<span class="track"><span class="fill" style="width:${pct}%;animation-delay:${i*30}ms"></span></span><span class="val">${typeof v==="string"&&/^\d+\.\d$/.test(v)?v:x}${unit}</span></div>`;
  }).join("");
}
const ACTIVE_PLAYER_WINDOW=26;   // active: played at least once in the last 26 weeks (around 6 months), the same as on the Skill tab
const isActivePlayer=n=>{const p=byName[n];return !!p&&DATA_WEEK-p[2]<ACTIVE_PLAYER_WINDOW};
const NEW_YEAR=(WEEKS[DATA_WEEK-1]||WEEKS[WEEKS.length-1])[1].slice(0,4);
const NEW_WINDOW=52;
const isNewPlayer=n=>{const p=byName[n];return !!p&&DATA_WEEK-p[1]<NEW_WINDOW};
// empty space the size of a NEW pill, so every row of rings is the same height
const RING_PILL_SPACE=`<span class="pill new" style="visibility:hidden" aria-hidden="true">NEW</span>`;
const newPill=n=>isNewPlayer(n)?`<span class="pill new" data-tip="Joined in the last ${NEW_WINDOW} weeks (around 1 year).">NEW</span>`:"";
const actPill=n=>isNewPlayer(n)?newPill(n):(isActivePlayer(n)?`<span class="pill on" data-tip="Played at least once in the last ${ACTIVE_PLAYER_WINDOW} weeks (around 6 months).">ACTIVE</span>`:(byName[n]?`<span class="pill off" data-tip="Hasn't played in the last ${ACTIVE_PLAYER_WINDOW} weeks (around 6 months).">INACTIVE</span>`:""));
const STR=["var(--s-red)","var(--s-yellow)","var(--s-blue)","var(--s-orange)","var(--s-green)","var(--s-purple)"];
const STAR_PATH="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z";
const shinyStar=i=>`<svg class="shiny" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="sg${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#e79a1e"/></linearGradient><linearGradient id="sh${i}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="sc${i}"><path d="${STAR_PATH}"/></clipPath></defs><path fill="url(#sg${i})" stroke="#b8741a" stroke-width=".5" d="${STAR_PATH}"/><path d="M12 2.5l2.9 6L12 12z M12 12l9.5-2.6-6.6-.9z" fill="#fff" opacity=".28"/><g clip-path="url(#sc${i})"><g class="shg" style="animation-delay:${(i*0.4).toFixed(1)}s"><rect x="-14" y="-4" width="8" height="32" fill="url(#sh${i})" transform="rotate(20 12 12)"/></g></g></svg>`;
const STAR=`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="var(--s-yellow)" d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>`;
const RATE_BRACKETS=[[100,"var(--s-yellow)","100%"],[90,"var(--s-green)","90s"],[80,"var(--s-blue)","80s"],[70,"var(--s-purple)","70s"],[60,"var(--s-orange)","60s"],[50,"var(--s-red)","50s"],[0,"#6b7489","Under 50"]];
const rateColor=p=>RATE_BRACKETS.find(([min])=>p>=min)[1];
// calendar-year view of the Players tab: the year's weeks, and each player's weeks played, longest run and play rate in it
let plYearF=null;
function yearWeeks(y){return WEEKS.filter(w=>w[0]>=PRES_START&&w[0]<=DATA_WEEK&&w[1].slice(0,4)===y).map(w=>w[0])}
function yearPlayerStats(y){const ws=yearWeeks(y), last=ws[ws.length-1];
  return PLAYERS.filter(p=>!activeOnly||pAct(p)).map(p=>{const b=presOf(p); let c=0,run=0,best=0,bestEnd=null,first=null;
    ws.forEach(w=>{if(b[w-PRES_START]==="1"){c++; run++; if(first==null)first=w; if(run>best){best=run;bestEnd=w}}else run=0});
    const since=first==null?0:ws.filter(w=>w>=first).length;
    return {n:p[0],c,best,bestEnd,first,since,joined:ws.includes(p[1]),all:first!=null&&c===since&&b[last-PRES_START]==="1",tot:p[3]}}).filter(x=>x.c>0)}
function renderRecordsYear(y){const ys=yearPlayerStats(y), ws=yearWeeks(y), M=["#f5c84a","#c9d0dc","#d8925a"], R=34, C=2*Math.PI*R;
  // each one's current play streak (through the newest finished week; decoded here: this can run before twStreakTo and presOf exist); the last tiebreak in the lists below
  const curK=n=>{let k=0; try{const pr=byName[n], b=pr?[...pr[7]].map(h=>parseInt(h,16).toString(2).padStart(4,"0")).join(""):""; let w=DATA_WEEK; while(w>=PRES_START&&b[w-PRES_START]==="1"){k++; w--}}catch(e){} return k};
  ys.forEach(x=>x.k=curK(x.n));
  const played=ys.slice().sort((a,b)=>b.c-a.c||b.best-a.best||b.k-a.k||b.tot-a.tot).map(x=>[x.n,x.c]);
  // when the year's top three are all tied (several players played every week), the podium shows all time instead
  const tied=played.length&&played.filter(x=>x[1]===played[0][1]).length, allT=tied>=3;
  const top=allT?RECORDS["Most weeks played"].slice(0,3).map(([n,v])=>[n,numOf(v)]):played.slice(0,3), maxP=Math.max(1,top[0]?top[0][1]:1);
  $("podium").innerHTML=[1,0,2].filter(i=>top[i]).map(i=>{const [n,v]=top[i], h=Math.round(70+130*v/maxP);
    return `<div class="pod" style="--m:${M[i]}"><div class="medal">${i+1}</div><div class="pname" data-player="${esc(n)}">${esc(n)}</div><div class="block" style="height:${h}px;animation-delay:${[150,0,300][i]}ms"><b>${v}</b><small>weeks</small><small>${allT?"played":"in "+y}</small></div></div>`}).join("");
  {const pn=$("podium").closest(".panel"), h2=pn&&pn.querySelector(".panel-head h2"), sb=pn&&pn.querySelector(".panel-head .sub");
    if(allT){if(h2)h2.textContent="Hall of fame · all time"; if(sb)sb.textContent=`Most weeks played, all time · ${tied} players tied for the most weeks in ${y} (${played[0][1]})`}}
  $("b-played").innerHTML=barRows(played.slice(0,20),(n,i)=>STR[i%6]);
  $("b-alltime").innerHTML=barRows(ys.slice().sort((a,b)=>b.best-a.best||b.bestEnd-a.bestEnd||b.c-a.c||b.k-a.k).slice(0,20).map(x=>[x.n,x.best]),(n,i)=>STR[(i+4)%6]," wks");
  const rates=ys.filter(x=>x.since>=Math.min(10,ws.length)).map(x=>[x.n,Math.round(x.c/x.since*1000)/10,x]).sort((a,b)=>b[1]-a[1]||b[2].c-a[2].c||b[2].best-a[2].best||b[2].k-a[2].k).slice(0,20);
  $("rings").innerHTML=rates.map(([n,p,x],i)=>{const col=rateColor(p);
    return `<div class="ring${p>=100?" full":""}" style="--gc:${col}" data-tip="${esc(`${x.c} of ${x.since} weeks in ${y} since their first week of the year`)}"><svg viewBox="0 0 84 84" role="img" aria-label="${esc(n)} ${p}%"><circle class="rt" cx="42" cy="42" r="${R}"/><circle class="rv" cx="42" cy="42" r="${R}" stroke="${col}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-p/100)).toFixed(1)}"/><text x="42" y="42">${p%1===0?p:p.toFixed(1)}%</text></svg><span class="nmrow"><span class="nm" data-player="${esc(n)}">${esc(n)}</span>${RING_PILL_SPACE}</span></div>`}).join("");
  const perf=ys.filter(x=>x.all&&x.c>=Math.min(4,ws.length)).sort((a,b)=>b.k-a.k||b.c-a.c||a.n.localeCompare(b.n)), pmax=Math.max(1,...perf.map(x=>x.c));
  $("perfect").innerHTML=perf.length?perf.map((x,i)=>`<div class="badge pbar" style="--h:${Math.round(52+120*x.c/pmax)}px">${shinyStar(i)}<div class="pnm"><div class="nmrow"><span class="nm" data-player="${esc(x.n)}">${esc(x.n)}</span></div>${(()=>{const k=x.k, st=DATA_WEEK-k+1, j=byName[x.n]&&byName[x.n][1]; return k>x.c?`<small class="pall">Currently on a ${k}-week play streak · ${j===st?`since joining in Week ${st}`:`since Week ${st}${j?` · joined Week ${j}`:""}`}</small>`:""})()}</div><div class="wk">${x.c}<small>${x.c===1?"week":"weeks"}</small></div></div>`).join(""):`<p class="dimtxt">Nobody played every week of ${y} from their first week that year.</p>`;
  const nw=ys.filter(x=>x.joined).sort((a,b)=>b.first-a.first||a.n.localeCompare(b.n));
  $("new-h").textContent=`New in ${y}`;
  $("new-sub").textContent=`${nw.length} player${nw.length===1?"":"s"} joined in ${y} · newest first`;
  $("newlist").innerHTML=nw.map(x=>{const w=WEEKS[x.first-1];
    return `<div class="nrow"><div><span class="nm" data-player="${esc(x.n)}" title="${esc(x.n)}">${esc(x.n)}</span><span class="j">Joined wk ${x.first}${w?" · "+fmtShort(w[1]):""}</span></div><span class="track"><span class="fill" style="width:${Math.max(3,x.c/x.since*100)}%;background:${x.c/x.since>=.5?"var(--s-green)":"var(--s-red)"}" title="${x.c/x.since>=.5?"Played half or more of the weeks since joining":"Played less than half of the weeks since joining"}"></span></span><span class="val" title="${x.c} of ${x.since} weeks in ${y}">${x.c}/${x.since}</span></div>`}).join("");
}
// the sections that only have an all-time view are hidden while a year is picked, and the headings say which year
function plYearHeads(y){
  const set=(id,all,yr)=>{const el=$(id); if(el)el.textContent=y?yr:all};
  document.querySelectorAll("#view-players [data-allonly]").forEach(el=>el.hidden=!!y);
  [["#podium","Most weeks played, all time",`Most weeks played in ${y}`],["#perfect","Never missed a week since joining",`Played every week of ${y} from their first week that year`],
   ["#b-played","Top 20",`Top 20 · weeks played in ${y}`],["#b-alltime","Top 20 · any era",`Top 20 · longest run of weeks in a row within ${y}`],
   ["#rings","Top 20 · share of weeks played since a player's first week",`Top 20 · share of ${y}'s weeks played from their first week that year · 10+ weeks`]].forEach(([sel,all,yr])=>{
    const sub=$(sel.slice(1)).closest("section").querySelector(".panel-head .sub"); if(sub)sub.textContent=y?yr:all});
  const h=(sel,all,yr)=>{const el=$(sel).closest("section").querySelector(".panel-head h2"); if(el)el.textContent=y?yr:all};
  h("b-alltime","Longest all-time play streaks",`Longest play streaks in ${y}`); h("b-played","Most weeks played",`Most weeks played in ${y}`);
  h("rings","Highest play rates",`Highest play rates in ${y}`); h("perfect","Perfect attendance",`Perfect attendance in ${y}`); h("podium","Hall of fame",`Hall of fame · ${y}`); h("parts","Players per week",`Players per week · ${y}`);
  $("plyear").value=y||""; $("plyear").closest("label").classList.toggle("on",!!y);
}
function renderRecords(){
  plYearHeads(plYearF);
  if(plYearF){renderRecordsYear(plYearF); renderParts(); return}
  const played=RECORDS["Most weeks played"];
  const M=["#f5c84a","#c9d0dc","#d8925a"];
  const top=played.slice(0,3), maxP=numOf(top[0][1]);
  $("podium").innerHTML=[1,0,2].map(i=>{
    const [n,v]=top[i], h=Math.round(70+130*numOf(v)/maxP);
    return `<div class="pod" style="--m:${M[i]}"><div class="medal">${i+1}</div><div class="pname" data-player="${esc(n)}">${esc(n)}</div><div class="block" style="height:${h}px;animation-delay:${[150,0,300][i]}ms"><b>${numOf(v)}</b><small>weeks</small><small>played</small></div></div>`;
  }).join("");
  if(!$("podium").nextElementSibling||!$("podium").nextElementSibling.classList.contains("podium-base"))$("podium").insertAdjacentHTML("afterend",'<div class="podium-base" aria-hidden="true"></div>');
  $("b-played").innerHTML=barRows(played,(n,i)=>STR[i%6]);
  $("b-careers").innerHTML=barRows(RECORDS["Longest playing careers"],(n,i)=>STR[(i+2)%6]," wks");
  $("b-alltime").innerHTML=barRows(RECORDS["Longest all-time play streaks"],(n,i)=>STR[(i+4)%6]," wks");
  $("streaks").innerHTML=barRows(ACTIVE_STREAKS,"var(--s-orange)"," wks",false);
  const R=34, C=2*Math.PI*R;
  const ringGlow=(id,col)=>`<defs><filter id="${id}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5"/></filter></defs><circle class="rglow" cx="42" cy="42" r="${R}" fill="none" stroke="${col}" stroke-width="13" filter="url(#${id})"/>`;
  $("rings").innerHTML=RECORDS["Highest play rates"].map(([n,v],i)=>{
    const p=numOf(v), full=p>=100, col=rateColor(p);
    return `<div class="ring${full?" full glow":""}" style="--gc:${col}"><svg viewBox="0 0 84 84" role="img" aria-label="${esc(n)} ${p}%">${full?ringGlow("rgr"+i,col):""}<circle class="rt" cx="42" cy="42" r="${R}"/><circle class="rv" cx="42" cy="42" r="${R}" stroke="${col}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-p/100)).toFixed(1)}"/><text x="42" y="42">${p%1===0?p:p.toFixed(1)}%</text></svg><span class="nmrow"><span class="nm" data-player="${esc(n)}">${esc(n)}</span>${newPill(n)||RING_PILL_SPACE}</span></div>`;
  }).join("");
  {const Y=52, end=PL_ROWS&&TW_LIVE?TW_LIVE:DATA_WEEK, from=end-Y+1;   // the last 52 weeks, up to the week in progress once it has scores
   const yr=(PL_ROWS||PLAYERS).map(p=>{const b=presOf(p);let c=p.live?1:0;for(let w=from;w<=Math.min(end,DATA_WEEK);w++)if(b[w-PRES_START]==="1")c++;return [p[0],c,p[3]]}).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||b[2]-a[2]).slice(0,20);
   const W1=WEEKS[from-1], W2=WEEKS[end-1];
   $("yr-sub").textContent=`Top 20 · weeks played out of the last ${Y} (weeks ${from}–${end}${end>DATA_WEEK?" so far":""}${W1&&W2?", "+fmtShort(W1[1])+" "+W1[1].slice(0,4)+" – "+fmtShort(W2[1])+" "+W2[1].slice(0,4):""})`;
   $("yrings").innerHTML=yr.map(([n,c],i)=>{const p=c/Y*100, col=p>=75?"var(--s-green)":p>=50?"var(--s-blue)":p>=25?"var(--s-orange)":"var(--s-red)";
     return `<div class="ring${c>=Y?" glow":""}" style="--gc:${col}"${c>=Y?` data-tip="Played all ${Y} of the last ${Y} weeks"`:""}><svg viewBox="0 0 84 84" role="img" aria-label="${esc(n)} ${c} of ${Y} weeks">${c>=Y?ringGlow("rgy"+i,col):""}<circle class="rt" cx="42" cy="42" r="${R}"/><circle class="rv" cx="42" cy="42" r="${R}" stroke="${col}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-c/Y)).toFixed(1)}"/><text x="42" y="38">${c}</text><text class="of" x="42" y="54">of ${Y}</text></svg><span class="nmrow"><span class="nm" data-player="${esc(n)}">${esc(n)}</span>${newPill(n)||RING_PILL_SPACE}</span></div>`}).join("");}
  {const list=PLAYERS.filter(p=>isNewPlayer(p[0])&&(!activeOnly||pAct(p))).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
   $("new-h").textContent="New in past year";
   $("new-sub").textContent=`${list.length} player${list.length===1?"":"s"} joined in the last ${NEW_WINDOW} weeks · newest first`;
   $("newlist").innerHTML=list.map(p=>{const [n,first,last,played]=p, since=DATA_WEEK-first+1, w=WEEKS[first-1];
     return `<div class="nrow"><div><span class="nm" data-player="${esc(n)}" title="${esc(n)}">${esc(n)}</span><span class="j">Joined wk ${first}${w?" · "+fmtShort(w[1]):""}</span></div><span class="track"><span class="fill" style="width:${Math.max(3,played/since*100)}%"></span></span><span class="val" title="${played} of ${since} weeks since joining">${played}/${since} wks<span class="j">Last played wk ${last}</span></span></div>`}).join("")||`<div class="empty">No new players yet this year.</div>`;}
  // one column, highest first; each box's height grows with the number of weeks
  const pmax=Math.max(...PERFECT.map(p=>p[1]),1);
  $("perfect").innerHTML=PERFECT.slice().sort((a,b)=>b[1]-a[1]).map(([n,v],i)=>`<div class="badge pbar" style="--h:${Math.round(52+120*v/pmax)}px">${shinyStar(i)}<div class="pnm"><div class="nmrow"><span class="nm" data-player="${esc(n)}">${esc(n)}</span>${newPill(n)}</div></div><div class="wk">${v}<small>${v===1?"week":"weeks"}</small></div></div>`).join("");
  renderParts();
  $("plist").innerHTML=PLAYERS.slice().sort((a,b)=>b[3]-a[3]).map(p=>`<option value="${esc(p[0])}"></option>`).join("");
}

// players-per-week table (See table): every week from the first one to this week, newest first; this week so far from its scoreboard
function ppTable(){const live=WEEKS[curIdx]?WEEKS[curIdx][0]:0, last=PRES_START+PARTS.length-1, rows=[];
  if(live>last&&SB.weeks[live]){const n=new Set(SB.weeks[live].flatMap(c=>c[6].map(e=>SB.names[e[0]].replace(/[*~]+$/,"").toLowerCase()))).size; rows.push([live,n,true])}
  for(let i=PARTS.length-1;i>=0;i--)rows.push([PRES_START+i,PARTS[i],false]);
  return `<h3>Players per week</h3><p class="dim">Every week from Week ${PRES_START} to ${rows[0][0]}, newest first.</p><div class="pptwrap"><table class="ppt"><thead><tr><th>Week</th><th>Date</th><th class="r">Players</th></tr></thead><tbody>${rows.map(([w,n,so])=>{const d=WEEKS[w-1];
    return `<tr${so?' class="so"':""} data-ppn="${n}"><td${SB.weeks[w]?` class="ppw" data-ppw="${w}" title="Open Week ${w} on the Scoreboard"`:""}>Week ${w}</td><td>${d?esc(fmtShort(d[1])+", "+d[1].slice(0,4)):""}</td><td class="r" title="Click to highlight every week with ${n} players, and the weeks with more (green) and fewer (red)"><b>${n}</b>${so?" <small>so far</small>":""}</td></tr>`}).join("")}</tbody></table></div>`}
$("ppopen").addEventListener("click",()=>{$("ppbody").innerHTML=ppTable(); const d=$("ppdlg"); d.showModal?d.showModal():d.setAttribute("open",""); const w=d.querySelector(".pptwrap"); if(w)w.scrollTop=0});
$("ppdlg").addEventListener("click",e=>{if(e.target.closest("[data-ppclose]")||e.target===e.currentTarget){e.currentTarget.close();return}
  // a week: open it on the Scoreboard (weeks since 440, the ones with a scoreboard)
  const wk=e.target.closest("[data-ppw]"); if(wk){e.currentTarget.close(); sbWeek=+wk.dataset.ppw; tip.hidden=true; showView("scores"); sbRender(); scrollTo({top:0,behavior:"auto"}); return}
  // a week's player count: highlight every week with the same number, and the weeks with more and with fewer
  // players in two other colors (click it again to clear)
  const c=e.target.closest(".ppt td.r"); if(!c)return; const n=+c.parentNode.dataset.ppn, on=c.parentNode.classList.contains("pphl");
  e.currentTarget.querySelectorAll(".ppt tbody tr").forEach(r=>{const v=+r.dataset.ppn; r.classList.toggle("pphl",!on&&v===n); r.classList.toggle("pphi",!on&&v>n); r.classList.toggle("pplo",!on&&v<n)})});
// players-per-week chart
function renderParts(){
  // with a year picked in the Players tab, only that year's weeks
  const yw=plYearF?yearWeeks(plYearF):null, o=yw&&yw.length?yw[0]-PRES_START:0, ALL=PARTS, PARTS_=yw&&yw.length?ALL.slice(o,o+yw.length):ALL, P0=PRES_START+o, LASTW=P0+PARTS_.length-1;
  const W=1000,H=240,L=34,Rr=14,T=14,B=26, n=PARTS_.length;
  const max=Math.ceil(Math.max(...PARTS_)/10)*10;
  const x=i=>L+(W-L-Rr)*i/(n-1), y=v=>T+(H-T-B)*(1-v/max);
  const avg=PARTS_.map((_,i)=>{const a=ALL.slice(Math.max(0,o+i-9),o+i+1);return a.reduce((s,v)=>s+v,0)/a.length});
  let g="";
  for(let v=0;v<=max;v+=max/4){g+=`<line class="gl" x1="${L}" x2="${W-Rr}" y1="${y(v)}" y2="${y(v)}"/><text class="tk" x="${L-6}" y="${y(v)+4}" text-anchor="end">${v}</text>`}
  // year ticks from the schedule dates (month ticks in a single year)
  if(yw)WEEKS.forEach(w=>{const i=w[0]-P0; if(i<=0||i>=n)return; const prev=WEEKS[w[0]-2]; if(prev&&prev[1].slice(5,7)!==w[1].slice(5,7)){g+=`<line class="gl" x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H-B}" stroke-dasharray="2 4"/><text class="tk" x="${x(i)}" y="${H-8}" text-anchor="middle">${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+w[1].slice(5,7)-1]}</text>`}});
  else   WEEKS.forEach(w=>{const i=w[0]-P0; if(i<0||i>=n)return; const prev=WEEKS[w[0]-2]; if(prev&&prev[1].slice(0,4)!==w[1].slice(0,4)){g+=`<line class="gl" x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H-B}" stroke-dasharray="2 4"/><text class="tk" x="${x(i)}" y="${H-8}" text-anchor="middle">${w[1].slice(0,4)}</text>`}});
  const area=`M${x(0)},${y(0)} `+PARTS_.map((v,i)=>`L${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")+` L${x(n-1)},${y(0)} Z`;
  const line="M"+avg.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" L");
  const last=PARTS_[n-1];
  $("parts").innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Players per week from week ${P0} to ${LASTW}">
    <defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--s-blue)" stop-opacity=".45"/><stop offset="1" stop-color="var(--s-blue)" stop-opacity=".03"/></linearGradient></defs>
    ${g}<path d="${area}" fill="url(#pg)"/><path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2.2"/>
    <circle cx="${x(n-1)}" cy="${y(last)}" r="4.5" fill="var(--accent)" stroke="var(--bg)" stroke-width="2"/>
    <line class="hov" id="phov" y1="${T}" y2="${H-B}" x1="-10" x2="-10"/>
    <rect x="${L}" y="${T}" width="${W-L-Rr}" height="${H-T-B}" fill="transparent" id="phit"/></svg>`;
  const peak=PARTS_.indexOf(Math.max(...PARTS_));
  $("parts-sub").innerHTML=`Week ${LASTW}: <b>${last}</b> players · <span style="color:var(--accent)">━</span> 10-week average <b>${Math.round(avg[n-1])}</b> · peak ${PARTS_[peak]} in week ${peak+P0}`;
  const svg=$("parts").querySelector("svg"), hov=$("phov");
  $("phit").addEventListener("mousemove",e=>{
    const r=svg.getBoundingClientRect(), sx=(e.clientX-r.left)/r.width*W;
    const i=Math.max(0,Math.min(n-1,Math.round((sx-L)/(W-L-Rr)*(n-1))));
    hov.setAttribute("x1",x(i));hov.setAttribute("x2",x(i));
    const wk=WEEKS[i+P0-1];
    tip.innerHTML=`<b class="num">Week ${i+P0}</b>${wk?" · "+fmt(wk[1]):""}<br>${PARTS_[i]} players · avg ${avg[i].toFixed(1)}`;
    tip.hidden=false; placeTip(e.clientX,e.clientY);
  });
  $("phit").addEventListener("mouseleave",()=>{tip.hidden=true;hov.setAttribute("x1",-10);hov.setAttribute("x2",-10)});
}

// player lookup
// the weeks of a run of `len` weeks ending at `end`, for highlighting streak medals
const weekRange=(end,len)=>end==null?"":Array.from({length:len},(_,i)=>end-len+1+i).join(",");
const presOf=p=>{const bits=[...p[7]].map(h=>parseInt(h,16).toString(2).padStart(4,"0")).join("");return bits.slice(0,PARTS.length)};
const TIER_C={M:"var(--t-mas)",A:"var(--t-adv)",I:"var(--t-int)",B:"var(--t-beg)",G:"var(--t-god)",F:"var(--t-free)"};

// milestone medals: years in the championship (since first week) and longest play streak
const MEDAL_STEPS=[[10,"#f5c84a","10"],[5,"#c9d0dc","5"],[1,"#d8925a","1"]];
function medalSvg(kind,col,label){
  if(kind==="tenure") return `<svg viewBox="0 0 28 32" aria-hidden="true"><path d="M8 0h5l2 9-4 2zM20 0h-5l-2 9 4 2z" fill="var(--s-blue)"/><circle cx="14" cy="20" r="10" fill="${col}"/><circle cx="14" cy="20" r="7.2" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/><text x="14" y="20.5" text-anchor="middle" dominant-baseline="central" font-size="${label.length>1?8:10}" font-weight="800" fill="#1a1406" font-family="Oxanium,sans-serif">${label}</text></svg>`;
  return `<svg viewBox="0 0 28 32" aria-hidden="true"><path d="M14 1c3 6 9 9 9 17a9 9 0 0 1-18 0c0-4 2-6 4-8 0 3 1 5 3 5-1-6 0-10 2-14z" fill="${col}"/><path d="M14 31a6 6 0 0 1-6-6c0-3 2-4 3-6 1 3 2 3 3 3 0-2 1-4 3-5 2 3 3 5 3 8a6 6 0 0 1-6 6z" fill="rgba(0,0,0,.18)"/><text x="14" y="23" text-anchor="middle" dominant-baseline="central" font-size="${label.length>1?8:10}" font-weight="800" fill="#1a1406" font-family="Oxanium,sans-serif">${label}</text></svg>`;
}
// flame heat: yellow at 1 year, through orange and red, to blue-hot at 10+
// ember heat for the under-a-year streak medals: dull red embers warming to bright orange
// streak medal steps: 2, 3, 4, 5, then 10, 15… (embers stop below a year, where the year flames take over)
const STREAK_STEPS=[2,3,4,5,10,15,20,25,30,40,50,75,100], EMBER_STEPS=STREAK_STEPS.filter(k=>k<52);
const EMBER_HEAT=["#8a3a2a","#9c3f2a","#ad452b","#c04d2c","#d1572d","#e0632f","#ec7232","#f58337","#fb963e","#ffaa48"];
const FLAME_HEAT=["#ffe45c","#ffc93c","#ffa630","#ff8030","#ff5a3a","#f0446e","#c84cc8","#8f63ff","#4f8cff","#3fc6ff"];
// lunar (Chinese) new year dates, used to color each year gem by that year's element
const LNY=[["2013-02-10","Snake","Water"],["2014-01-31","Horse","Wood"],["2015-02-19","Goat","Wood"],["2016-02-08","Monkey","Fire"],["2017-01-28","Rooster","Fire"],["2018-02-16","Dog","Earth"],["2019-02-05","Pig","Earth"],["2020-01-25","Rat","Metal"],["2021-02-12","Ox","Metal"],["2022-02-01","Tiger","Water"],["2023-01-22","Rabbit","Water"],["2024-02-10","Dragon","Wood"],["2025-01-29","Snake","Wood"],["2026-02-17","Horse","Fire"],["2027-02-06","Goat","Fire"],["2028-01-26","Monkey","Earth"]];
const ANIMAL_EMOJI={Rat:"🐀",Ox:"🐂",Tiger:"🐅",Rabbit:"🐇",Dragon:"🐉",Snake:"🐍",Horse:"🐎",Goat:"🐐",Monkey:"🐒",Rooster:"🐓",Dog:"🐕",Pig:"🐖"};
const ELEMENT_COL={Wood:"#3fcf7a",Fire:"#ef4e59",Earth:"#e0a94a",Metal:"#dfe4ec",Water:"#4f7dff"};
function lunarYear(d){let r=null;for(const [ds,animal,element] of LNY){if(new Date(ds+"T00:00:00")<=d)r={animal,element};else break}return r}

// class gem: highest class the player has reached on any path (player list or rank history)
// class gems: one for every class up to the highest the player has reached on any path (player list or rank history).
