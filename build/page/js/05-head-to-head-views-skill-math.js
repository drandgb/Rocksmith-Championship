// The second player is a list: active players who played at least one challenge with the first, most shared first
function h2hOpps(a){const ka=a.toLowerCase(), cnt={}; Object.values(SB.weeks).forEach(ch=>ch.forEach(c=>{if(!c[6].some(e=>h2hNm(e[0])===ka))return;
    const seen=new Set(); c[6].forEach(e=>{const k=h2hNm(e[0]); if(k!==ka&&!seen.has(k)){seen.add(k); cnt[k]=(cnt[k]||0)+1}})}));
  return Object.keys(cnt).map(k=>[h2hName(k),cnt[k]]).filter(([n])=>n&&isActivePlayer(n)).sort((x,y)=>y[1]-x[1]||x[0].localeCompare(y[0],undefined,{sensitivity:"base"}))}
function h2hOptions(keep){const s=$("h2b"), a=h2hName($("h2a").value), cur=keep!=null?keep:s.value;
  if(!a){s.innerHTML=`<option value="">Pick the first player</option>`; s.disabled=true; return}
  const L=h2hOpps(a); s.disabled=!L.length;
  s.innerHTML=L.length?L.map(([n,k])=>`<option value="${esc(n)}">${esc(n)} · ${k} challenge${k===1?"":"s"} together</option>`).join(""):`<option value="">No active players played with ${esc(a)}</option>`;
  if(cur&&L.some(([n])=>n===cur))s.value=cur}
["h2a","h2b"].forEach(id=>$(id).addEventListener("input",()=>{const v=$(id).value; if(id==="h2a"&&(!v||h2hName(v)))h2hOptions(); if(!v||h2hName(v))h2hRender()}));
// follows the Player lookup: their usual opponent comes in until you pick someone else
let h2hPicked=false; $("h2b").addEventListener("input",()=>{h2hPicked=!!$("h2b").value});
function h2hFollow(n){if(!$("h2a"))return; $("h2a").value=n; const keep=h2hPicked&&$("h2b").value.toLowerCase()!==n.toLowerCase()?$("h2b").value:(h2hPicked=false,h2hRival(n)||""); h2hOptions(keep); h2hRender()}
function showPlayer(name){
  const p=byName[name];
  if(!p){$("pcard").innerHTML=`<div class="empty">No player named “${esc(name)}”. Pick a name from the list as you type.</div>`;return}
  let [n,first,latest,played,rate,streak,longest,,tiers]=p;
  try{h2hFollow(n)}catch(e){console.error(e)}
  let pres=presOf(p);
  // the week in progress: once they've a score on one of its main challenges (not a God challenge), weeks played, play
  // rate, streaks, latest week and the grid count it straight away (medals and anything ranked against others wait for the week to end)
  try{const LW=TW_LIVE; if(LW&&LW>(latest||0)&&twEntries(LW).some(x=>x.n===n&&!twIsGod(x.c[2]))){
    const A=pres.split(""), i=LW-PRES_START; while(A.length<=i)A.push("0"); A[i]="1"; pres=A.join("");
    streak=latest===LW-1?streak+1:1; longest=Math.max(longest,streak); played++; latest=LW; rate=played/(LW-first+1)}}catch(e){}
  const fw=WEEKS[first-1], lw=WEEKS[latest-1];
  const tierHtml=tiers?["Lead","Rhythm","Bass"].map((k,i)=>{const t=tiers[i].toUpperCase();return `<div class="tier" style="--tc:${TIER_C[t]||"var(--muted)"}"><small>${k}</small><b>${t==="?"?"–":t}</b></div>`}).join(""):`<span class="sub">No skill tiers on the player list</span>`;
  // runs of consecutive played weeks, for highlighting the best and active streaks
  const runs=[];let rs=null;
  for(let i=0;i<=pres.length;i++){const on=pres[i]==="1";if(on&&rs==null)rs=i;if(!on&&rs!=null){runs.push([rs+PRES_START,i-1+PRES_START]);rs=null}}
  const span=r=>r?Array.from({length:r[1]-r[0]+1},(_,i)=>r[0]+i).join(","):"";
  let bestR=null;runs.forEach(r=>{if(!bestR||r[1]-r[0]>=bestR[1]-bestR[0])bestR=r});
  const lastR=runs[runs.length-1], actR=streak>0&&lastR&&lastR[1]-lastR[0]+1===streak?lastR:null;
  if(bestR&&bestR[1]-bestR[0]+1!==longest)bestR=null;
  // presence grid by calendar year
  const byYear={};
  for(let i=0;i<pres.length;i++){const wk=i+PRES_START, w=WEEKS[wk-1]; if(!w)continue; (byYear[w[1].slice(0,4)]=byYear[w[1].slice(0,4)]||[]).push([wk,pres[i]==="1",w[1]])}
  let grid="";
  Object.keys(byYear).forEach(y=>{
    const arr=byYear[y], off=Math.floor((new Date(arr[0][2]+"T12:00:00")-new Date(y+"-01-01T12:00:00"))/604800000);
    grid+=`<div class="yr pyr${pYear===y?" sel":""}" data-pyear="${y}" title="${pYear===y?"Show all years":`Show stats for ${y} only`}">${y}</div>`+"<i class='pre'></i>".repeat(off)+arr.map(([wk,on])=>`<i data-w="${wk}" class="${on?"on":wk<first?"pre":""}${SB.weeks[wk]?" sbk":""}${pYear===y?" iny":""}" ${SB.weeks[wk]?`data-pwk="${wk}"`:""} title="Week ${wk}${on?" · played":""}${SB.weeks[wk]?" · click to open the Scoreboard":""}"></i>`).join("")+"<i class='pre'></i>".repeat(Math.max(0,53-off-arr.length));
  });
  if(pYear&&!byYear[pYear])pYear=null;
  // what the stat boxes show: all time, or just the picked year (the active streak always stays as it is now)
  const D={played,latest,first,rate,longest,bestR};
  if(pYear){
    const arr=byYear[pYear].filter(([wk,o])=>wk>=first&&(wk<cur[0]||o)), on=arr.filter(x=>x[1]);
    D.played=on.length; D.first=on.length?on[0][0]:null; D.latest=on.length?on[on.length-1][0]:null;
    D.rate=arr.length?on.length/arr.length:0;
    let r=null,b=null; arr.forEach(([wk,o])=>{if(o){r=r&&r[1]===wk-1?[r[0],wk]:[wk,wk]; if(!b||r[1]-r[0]>b[1]-b[0])b=r.slice()}else r=null});
    D.bestR=b; D.longest=b?b[1]-b[0]+1:0;
  }
  const dfw=D.first?WEEKS[D.first-1]:null, dlw=D.latest?WEEKS[D.latest-1]:null;
  // highest score and highest note streak on any scoreboard card (weeks 440 on), within the chosen year if one is picked
  // for each path (Lead, Rhythm, Bass); scores too big to be real (typos in the sheet) are left out
  const PB=(()=>{const sc=[null,null,null],st=[null,null,null];
    Object.keys(SB.weeks).forEach(wk=>{const w=+wk, d=WEEKS[w-1]; if(pYear&&!(d&&String(d[1]).startsWith(pYear)))return;
      SB.weeks[w].forEach(card=>{if(card[7])return; const pi=card[0]; card[6].forEach(e=>{if(SB.names[e[0]].replace(/[*~]+$/,"")!==n)return;
        if(e[3]!=null&&!fakeScore(e[3])&&(!sc[pi]||e[3]>sc[pi].v))sc[pi]={v:e[3],w,c:card};
        if(e[2]!=null&&(!st[pi]||e[2]>st[pi].v))st[pi]={v:e[2],w,c:card};})})});
    return {sc,st,any:sc.some(Boolean)||st.some(Boolean)}})();
  const pbCell=(r,what)=>{if(!r)return `<td class="dim">–</td>`;
    const song=r.c[3]&&r.c[3]!=="n/a"?r.c[3].replace(/^.*? - /,""):"";
    return `<td class="pbx" data-pbest="${r.w}|${r.c[0]}" data-tip="${what} · ${esc(r.c[3]||"")} · ${PATHS[r.c[0]]} ${esc(r.c[2])} · Week ${r.w} · click to open it on the Scoreboard"><b>${r.v.toLocaleString("en-US")}</b><span class="sub">Wk ${r.w} · ${esc(song)}</span></td>`};
  const pbTable=PB.any?`<table class="pbt"><thead><tr><th></th><th>Highest score</th><th>Highest note streak</th></tr></thead><tbody>${[0,1,2].map(pi=>`<tr><th style="color:${PATH_C[pi]}">${PATHS[pi]}</th>${pbCell(PB.sc[pi],`Highest ${PATHS[pi]} score`)}${pbCell(PB.st[pi],`Longest ${PATHS[pi]} note streak`)}</tr>`).join("")}</tbody></table>`:"";
  $("pcard").innerHTML=`<div class="pc">
    <div>
      <h3>${esc(n)} ${actPill(n)}</h3>
      <div class="tiers">${tierHtml}</div>
      ${pYear?`<div class="yrtag"><b>${pYear} only</b><button type="button" class="clear" data-pyear="${pYear}">Show all years</button></div>`:""}
      <div class="stats">
        <div><small>Weeks played</small><b>${D.played}</b></div>
        <div><small>Play rate</small><b>${(D.rate*100).toFixed(D.rate>=1?0:1)}%</b></div>
        <div${actR?` data-hl="${span(actR)}" data-tip="(Week ${actR[0]}${actR[1]>actR[0]?`–${actR[1]}`:""})"`:""}><small>Active streak</small><b>${streak} wk${streak===1?"":"s"}</b></div>
        <div${D.bestR?` data-hl="${span(D.bestR)}" data-tip="(Week ${D.bestR[0]}${D.bestR[1]>D.bestR[0]?`–${D.bestR[1]}`:""})"`:""}><small>Best streak</small><b>${D.longest} wk${D.longest===1?"":"s"}</b></div>
        <div${D.first?` data-hl="${D.first}" data-tip="Click to highlight Week ${D.first}"`:""}><small>First week</small><b>${D.first??"–"}</b>${dfw?`<span class="sub"> · ${fmt(dfw[1])}</span>`:""}</div>
        <div${D.latest?` data-hl="${D.latest}" data-tip="Click to highlight Week ${D.latest}"`:""}><small>Latest week</small><b>${D.latest??"–"}</b>${dlw?`<span class="sub"> · ${fmt(dlw[1])}</span>`:""}</div>
      </div>
      ${pbTable}
      ${WR.wins[n]||hosts[n]?`<div class="golinks">${WR.wins[n]?`<button type="button" class="clear" data-wprofile="${esc(n)}">Open win profile ›</button>`:""}${hosts[n]?`<button type="button" class="clear" data-gohost="${esc(n)}">Open host profile ›</button>`:""}</div>`:""}
    </div>
    <div style="min-width:0">
      ${medalsFor(p)}
      <div class="scroll"><div class="pres${pYear?" yf":""}" id="ppres">${grid}</div></div>
      <div class="pres-legend"><span><i class="sw" style="background:var(--s-green)"></i>Played</span><span><i class="sw" style="background:var(--panel2)"></i>Missed</span></div>
      <div class="preshint">Tip: click a year on the left of the grid to filter the stats to that year; click it again to show all years.</div>
      ${(()=>{const u=WR.ups.filter(x=>x[0]===n).sort((a,b)=>b[4]-a[4]||b[1]-a[1]);return u.length?`<div class="ups pupr">Rank changes: ${u.map(([,p,a,b,w])=>`<span class="pill hol rkpath" data-hl="${w}" data-tip="Click to highlight Week ${w}" style="cursor:pointer;--pc:${PATH_C[p]}">${PATHS[p]} ${a}${"BIAM".indexOf(b)<"BIAM".indexOf(a)?"↘":"↗"}${b} · wk ${w}</span>`).join("")}</div>`:""})()}
    </div>
    ${(()=>{try{return fwPanel(n)}catch(e){return ""}})()}
    ${(()=>{try{return wbPanel(n)}catch(e){return ""}})()}
    <div class="plead" data-n="${esc(n)}">${plLeads(n)}</div>
      ${(()=>{try{const c=hrChart(n), pl=`<p class="pcwide pnolin">Remember, progress isn’t linear! 🌱</p>`, pr=c?hrProfile(n):"";
        // the reminder sits under the Performance table, in the space beside the chart (above everything when there's no table)
        return pr?pr.replace(/<\/div>$/,`<p class="pnolin pnin">Remember, progress isn’t linear! 🌱</p></div>`)+`<div class="pcwide">${c}</div>`:pl+(c?`<div class="pcwide">${c}</div>`:hrNote(n))}catch(e){return ""}})()}
      ${(()=>{try{const c=lvChart(n); return c?`<div class="pcwide pclv">${c}</div>`:""}catch(e){return ""}})()}
      ${(()=>{try{const c=skChart(n); return c?skProfile(n)+`<div class="pcwide">${c}</div>`:""}catch(e){console.error(e); return ""}})()}
      ${(()=>{try{return hrNextHtml(n)}catch(e){return ""}})()}
    </div>`;
  $("pq").value=n;
}
$("pq").addEventListener("change",e=>showPlayer(e.target.value.trim()));
// phones and tablets (no hover): the first tap on a highest score / note streak shows its details, the second opens the Scoreboard
var pbArmed=null;
document.addEventListener("click",e=>{if(!matchMedia("(hover: none)").matches)return; const pb=e.target.closest("[data-pbest]");
  if(!pb){pbArmed=null; return}
  if(pbArmed===pb)return;   // second tap: carry on to the Scoreboard
  e.preventDefault(); e.stopPropagation(); pbArmed=pb;
  const r=pb.getBoundingClientRect(); tip.textContent=pb.dataset.tip.replace(/ · click to open it on the Scoreboard$/,"\nTap again to open it on the Scoreboard"); tip.hidden=false; placeTip(r.left,r.bottom-8)},true);
addEventListener("scroll",()=>{if(pbArmed&&matchMedia("(hover: none)").matches){tip.hidden=true; pbArmed=null}},{passive:true});
// the same for a card's rating badge on the Scoreboard: the first tap shows every rating so far, the second opens your rating picker
document.addEventListener("click",e=>{if(!matchMedia("(hover: none)").matches)return; const rb=e.target.closest(".diff.canrate");
  document.querySelectorAll(".diff.canrate.armed").forEach(x=>{if(x!==rb)x.classList.remove("armed")});
  if(!rb||rb.classList.contains("armed"))return;   // second tap: the picker opens
  e.preventDefault(); e.stopPropagation(); rb.classList.add("armed");
  const r=rb.getBoundingClientRect(); tip.textContent=(rb.dataset.tip||"").replace(/ · click to change$/," · tap again to change").replace(/Click to give your rating$/,"Tap again to give your rating"); tip.hidden=false; placeTip(r.left,r.bottom-8)},true);
document.addEventListener("change",e=>{const rb=e.target.closest&&e.target.closest(".diff.canrate"); if(rb){rb.classList.remove("armed"); tip.hidden=true}},true);
addEventListener("scroll",()=>{const a=document.querySelector(".diff.canrate.armed"); if(a&&matchMedia("(hover: none)").matches){a.classList.remove("armed"); tip.hidden=true}},{passive:true});
$("pcard").addEventListener("click",e=>{
  const yb=e.target.closest("[data-pyear]");
  if(yb){pYear=pYear===yb.dataset.pyear?null:yb.dataset.pyear;showPlayer($("pq").value.trim());return}
  const wb=e.target.closest("[data-wprofile]");
  if(wb){const n=wb.dataset.wprofile;wPicked=true;showView("winners");showWinner(n);markHot();$("wcard").closest("section").scrollIntoView({block:"start"});return}
  const pb=e.target.closest("[data-pbest]");
  if(pb){const [w,pp]=pb.dataset.pbest.split("|").map(Number); sbWeek=w; sbPath=pp; sbLv[pp]=""; sbFind=$("pq").value.trim(); tip.hidden=true;
    showView("scores"); sbRender(); scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}); return}
  const h=e.target.closest("[data-hl]");
  if(h){
    const g=$("ppres"), was=h.classList.contains("act");
    $("pcard").querySelectorAll("[data-hl].act").forEach(x=>x.classList.remove("act"));
    g.querySelectorAll("i.hit").forEach(x=>x.classList.remove("hit"));
    g.classList.toggle("hl",!was);
    if(!was){
      h.classList.add("act");
      const set=new Set(h.dataset.hl.split(","));
      let first=null;
      g.querySelectorAll("i[data-w]").forEach(x=>{if(set.has(x.dataset.w)){x.classList.add("hit");first=first||x}});
      if(first){const sc=g.parentElement;sc.scrollTo({left:Math.max(0,first.offsetLeft-sc.clientWidth/3),behavior:"smooth"})}
    }
    return;
  }
  const c=e.target.closest("[data-pwk]"); if(!c)return; e.stopPropagation();
  const w=+c.dataset.pwk; if(!SB.weeks[w])return;
  sbWeek=w; sbFind=$("pq").value.trim(); $("sbfind").value=sbFind;
  showView("scores"); sbRender();
  scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
});
$("pq").addEventListener("keydown",e=>{if(e.key==="Enter")showPlayer(e.target.value.trim())});
$("view-players").addEventListener("click",e=>{const el=e.target.closest("[data-player]");if(!el)return;showPlayer(el.dataset.player);$("pcard").closest("section").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"})});

function setHost(h){
  selHost=(selHost===h)?null:h;
  $("filterbar").hidden=!selHost; $("fhost").textContent=CATS[selHost]||selHost||"";
  // host medals and Host lookup are set up further down; when a saved host is restored at load, they fill in once ready
  if(window.__hostReady){$("hmedals").innerHTML=selHost&&hosts[selHost]?hostMedals(selHost):""; if(selHost&&hosts[selHost])showHost(selHost)}
  try{localStorage.setItem("rsc-host",selHost||"")}catch(e){}
  renderLB(); renderTL(); renderLog();
}

["lb","lbspan"].forEach(id=>$(id).addEventListener("click",e=>{const tr=e.target.closest("tr[data-host]");if(!tr||e.target.closest("[data-sbw]"))return;setHost(tr.dataset.host);if(selHost&&hosts[selHost])$("hcard").closest("section").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"})}));
["lb","lbspan"].forEach(id=>$(id).addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){const tr=e.target.closest("tr[data-host]");if(tr){e.preventDefault();setHost(tr.dataset.host)}}}));
$("fclear").addEventListener("click",()=>setHost(selHost));
$("legend").addEventListener("click",e=>{const b=e.target.closest("button[data-host]");if(!b)return; if(b.dataset.host==="__all"){if(selHost)setHost(selHost)} else setHost(b.dataset.host)});
["q","yr","show"].forEach(id=>$(id).addEventListener("input",renderLog));

const tip=$("tip");
// Over the profile popup the tooltip has to sit above it. It used to be moved inside the popup, which made the popup
// change size while hovering in Firefox; now it's shown as a popover (above everything, outside the popup) and it follows
// its hidden attribute. Browsers without popovers still get it moved inside the popup.
const TIP_POP=typeof tip.showPopover==="function";
function tipOver(on){if(!TIP_POP){if(on)$("acct").appendChild(tip); else document.body.appendChild(tip); return}
  if(on)tip.setAttribute("popover","manual"); else{try{tip.hidePopover()}catch(e){} tip.removeAttribute("popover")}}
if(TIP_POP)new MutationObserver(()=>{if(!tip.hasAttribute("popover"))return; try{if(tip.hidden)tip.hidePopover(); else if(!tip.matches(":popover-open"))tip.showPopover()}catch(e){}}).observe(tip,{attributes:true,attributeFilter:["hidden"]});
$("tl").addEventListener("mousemove",e=>{
  const c=e.target.closest("[data-w]"); if(!c){tip.hidden=true;return}
  const w=WEEKS[+c.dataset.w];
  const i=+c.dataset.w, sg=!w[2]&&i>curIdx&&typeof ACCT!=="undefined"&&ACCT&&acctOn()&&ACCT.hostSign[w[0]]?ACCT.hostSign[w[0]].player:null;
  tip.innerHTML=`<b class="num">Week ${w[0]}</b> · ${fmt(w[1])}<br>${w[2]===LOST?"No host on record":w[2]?(i>curIdx?"Scheduled: ":i===curIdx?"Hosting this week: ":"")+esc(w[2]):sg?"Signed up: "+esc(sg):"Open slot"}${w[3]?`<br><span class="sub">${esc(w[3])}</span>`:""}`;
  tip.hidden=false;
  const x=Math.min(e.clientX+12,innerWidth-tip.offsetWidth-8); tip.style.left=x+"px"; tip.style.top=(e.clientY+14)+"px";
});
$("tl").addEventListener("mouseleave",()=>tip.hidden=true);
function placeTip(x,y){tip.style.left=Math.max(8,Math.min(x+12,innerWidth-tip.offsetWidth-8))+"px";const h=tip.offsetHeight;tip.style.top=Math.max(8,(y+14+h>innerHeight-8?y-h-10:y+14))+"px"}
["lbs","logsec"].forEach(id=>{$(id).addEventListener("mousemove",e=>{
  const p=e.target.closest("[data-tip]"); if(!p){tip.hidden=true;return}
  tip.textContent=p.dataset.tip; tip.hidden=false; placeTip(e.clientX,e.clientY);
});
$(id).addEventListener("mouseleave",()=>tip.hidden=true)});
$("view-players").addEventListener("mousemove",e=>{
  if(e.target.closest("#parts"))return;
  const p=e.target.closest("[data-tip]"); if(!p){tip.hidden=true;return}
  tip.textContent=p.dataset.tip; tip.hidden=false; placeTip(e.clientX,e.clientY);
});
$("view-players").addEventListener("mouseleave",()=>{if(!pbArmed)tip.hidden=true});   // a phone's tap can fire mouseleave: keep a tapped best's details open
$("tl").addEventListener("click",e=>{
  const c=e.target.closest("[data-w]"); if(!c)return;
  const w=WEEKS[+c.dataset.w];
  $("q").value=String(w[0]); $("yr").value=""; $("show").value="all";
  if(!matches(w[2])){selHost=null;$("filterbar").hidden=true;renderLB();renderTL();}
  renderLog(); document.getElementById("wk-"+w[0])?.scrollIntoView({block:"nearest"});
});

// phones: keep the open tab in view in the swipeable tab row, and fade the edges that have more tabs
function tabEdges(){const r=$("tabrow"); if(!r)return; r.classList.toggle("more-l",r.scrollLeft>4); r.classList.toggle("more-r",r.scrollLeft+r.clientWidth<r.scrollWidth-4)}
function tabReveal(v){const r=$("tabrow"), b=$("tab-"+v); if(!r||!b||r.scrollWidth<=r.clientWidth)return tabEdges();
  const L=b.getBoundingClientRect().left-r.getBoundingClientRect().left+r.scrollLeft, R=L+b.offsetWidth; if(L<r.scrollLeft+24||R>r.scrollLeft+r.clientWidth-24)r.scrollTo({left:Math.max(0,L-(r.clientWidth-b.offsetWidth)/2),behavior:"smooth"}); setTimeout(tabEdges,350)}
// warm-up: what the tabs drawn in the background need the first time (each week's rivals, the profile charts' comparison
// lines, each season's standings and most improved), worked out in short bursts first, so no single step freezes a slow phone. They're kept as they're
// worked out (rivalCache, SEAS_TAB), so the results are the same as working them out when first needed.
var WARM=null, WARM_WAIT=[];
function warmJobs(){const J=[], ws=Object.keys(SB.weeks).map(Number).filter(w=>w<=DATA_WEEK).sort((a,b)=>a-b);
  ws.forEach(w=>[0,1,2].forEach(pi=>J.push(()=>rivalsOfWeek(w,pi))));
  J.push(hrBuild,...[0,1,2].flatMap(pi=>[()=>hrPool(pi),()=>skPool(pi)]));   // the profile charts' comparison lines
  J.push(()=>{J.push(...seasonList().filter(id=>seasonRange(id)[1]<=ELO_DONE).flatMap(id=>[0,1,2].map(pi=>()=>{seasonF1(pi,id); seasonImproved(pi,id)})),seasonChamps,seasonMIChamps)});
  return J}
function warmLater(done){if(WARM&&WARM.done)return done&&done(); if(done)WARM_WAIT.push(done); if(WARM)return; WARM={J:null,i:0};
  const go=()=>{if(!WARM.J)WARM.J=warmJobs(); const until=performance.now()+8;
    while(WARM.i<WARM.J.length){try{WARM.J[WARM.i]()}catch(e){console.error(e)} WARM.i++; if(performance.now()>until)return setTimeout(go,0)}
    WARM.done=true; const W=WARM_WAIT; WARM_WAIT=[]; W.forEach(f=>{try{f()}catch(e){console.error(e)}})};
  setTimeout(go,0)}
// Tabs that aren't open are drawn just after the page first shows (or straight away when you open one), so the
// page appears sooner, most of all on phones. later(tabs, fn): run fn now if one of those tabs is open, else queue it.
var LATER=[];
function later(vs,fn){vs=[].concat(vs); if(vs.includes(curView()))return fn(); LATER.push([vs,fn]); if(LATER.length===1)requestAnimationFrame(()=>setTimeout(laterStep,0))}
// (drawn as at startup: not counted as you picking someone, so the back button and the link don't change)
const laterRun=fn=>{try{(window.navSilent||(f=>f()))(fn)}catch(e){console.error(e)}};
// (relative skill first, then the warm-up, in short bursts: most tabs use them)
function laterStep(){if(typeof TSX!=="undefined"&&!TSX)return tsBuildLater(laterStep); if(!(WARM&&WARM.done))return warmLater(laterStep);
  const x=LATER.shift(); if(!x)return; laterRun(x[1]); if(LATER.length)setTimeout(laterStep,0)}
function runLater(v){for(let i=0;i<LATER.length;){if(v==null||LATER[i][0].includes(v))laterRun(LATER.splice(i,1)[0][1]); else i++}}
function showView(v){
  if(LATER&&LATER.length)runLater(v);
  try{tabReveal(v)}catch(e){console.error(e)}
  ["thisweek","level","skill","rankings","season","hosting","players","winners","scores","songs","faq"].forEach(k=>{const on=k===v;$("view-"+k).hidden=!on;$("tab-"+k).setAttribute("aria-selected",on)});
  tip.hidden=true;
  $("pfilter").hidden=v==="scores"||v==="songs"||v==="thisweek"||v==="rankings"||v==="season"||v==="faq"||v==="level";
  // the Year picker of the Players, Hosts and Winners tabs (and Songs' Selected by) sits on the same row as the All / Active only toggle
  document.querySelectorAll("#navyear [data-yv],#navpath [data-yv],#navright [data-yv]").forEach(l=>l.hidden=l.dataset.yv!==v); $("navright").hidden=!$("navright").querySelector(`[data-yv="${v}"]`); $("navopts").dataset.v=v; $("navopts").hidden=$("pfilter").hidden&&!document.querySelector(`#navyear [data-yv="${v}"],#navpath [data-yv="${v}"],#navright [data-yv="${v}"]`);   // (Songs: its Selected by picker, no toggle)
  if(v==="season")setTimeout(()=>{try{renderSeason()}catch(e){console.error(e)}},0);
  if(v==="level")setTimeout(()=>{try{renderLevel()}catch(e){console.error(e)}},0);
  if(v==="skill")setTimeout(()=>{try{renderSkill()}catch(e){console.error(e)}},0);
  if(v==="season"||v==="level"||v==="rankings")setTimeout(()=>{try{plHl()}catch(e){console.error(e)}},30);   // (after the page has finished loading: opening the site on #season runs this first)
  if(v==="thisweek"&&window.__twReady)renderThisWeek();
  if(v==="winners"||v==="players"||v==="hosting")setTimeout(()=>mlEnsure(v==="winners"?"win":v==="players"?"player":"host"),50);
  if(v==="songs"&&window.__songsStale){window.__songsStale=false; renderSongs()} // player ratings arrived while another page was open
  if(v==="scores"&&window.__sbStale){window.__sbStale=false; sbRender()} // tunings or ratings arrived while another page was open
  if(v==="hosting"){renderUpcoming(); if(!logScrolled)requestAnimationFrame(scrollLogToCurrent)}
}
$("tabrow").addEventListener("scroll",tabEdges,{passive:true}); addEventListener("resize",tabEdges);
document.addEventListener("click",e=>{const a=e.target.closest("[data-faqgo]"); if(a){e.preventDefault(); showView(a.dataset.faqgo); scrollTo({top:0,behavior:"smooth"}); return}
  const j=e.target.closest(".faqjump a"); if(j){e.preventDefault(); const t=document.querySelector(j.getAttribute("href")); if(t){const d=t.querySelector("details"); if(d)d.open=true; t.scrollIntoView({behavior:"smooth"})}}});
document.querySelector(".tabs").addEventListener("click",e=>{const b=e.target.closest("button[data-view]");if(b)showView(b.dataset.view)});
{const H={"#thisweek":"thisweek","#level":"level","#skill":"skill","#rankings":"rankings","#season":"season","#hosts":"hosting","#players":"players","#winners":"winners","#scoreboard":"scores","#songs":"songs","#faq":"faq"};let v=H[location.hash.split("/")[0]]||null; v=["thisweek","rankings","season","hosting","scores","winners","songs","players","faq","level","skill"].includes(v)?v:"thisweek";
 // some tabs (Hosts) need data set up further down: if opening one this early fails, start on This Week and open it once the page is ready
 try{showView(v)}catch(e){window.__pendingView=v; try{showView("thisweek")}catch(e2){}}}
const SB=__SCORES__;
// a placeholder score typed into the sheet: nine digits counting up 1 to 9, wrapping round (123456789, 912345678, 891234567…)
// a real-looking score over 5 million: possible, but higher than almost every score (the top ones are about 3.4 million), so
// worth a check. It still counts everywhere (players' highest scores included) until someone corrects it
const HIGH_SCORE=5e6, highScore=v=>+v>HIGH_SCORE&&!fakeScore(v);
// a score that looks like a year (1950 to next year): a score app sometimes records the song's release year as the score
const yearScore=v=>{const n=+v; return Number.isInteger(n)&&n>=1950&&n<=new Date().getFullYear()+1};
const fakeScore=v=>{const t=String(v); if(!/^[1-9]{9}$/.test(t))return false; for(let i=1;i<9;i++)if(+t[i]!==+t[i-1]%9+1)return false; return true};
// new records on the scoreboards: an entry whose score or note streak beats the player's own best on that path before it
// (a personal best; a first score on a path doesn't count) or everyone's best on that path before it (a championship record).
// The same cards as the profile's Highest score / Highest note streak table, in week order and card order; scores the
// Scoreboard flags (placeholders, years, over 5 million) are left out.
// M: entry -> {sc, st}; W: week -> records set that week
let REC_IX=null;
// Also each player's best in each class on a path (cb): a score above their best in that class before it, when it isn't an
// overall personal best, is a class best (M only: the star in the class's color; the week's records lists stay overall).
function recIx(){if(REC_IX)return REC_IX; const M=new Map(), W={}, me={}, all={}, cb={};
  Object.keys(SB.weeks).map(Number).sort((a,b)=>a-b).forEach(w=>(SB.weeks[w]||[]).forEach(c=>{if(c[7])return; const pi=c[0], cl=cardLv(c[2]);
    c[6].forEach(e=>{const raw=SB.names[e[0]]||"", base=raw.replace(/[*~]+$/,"").trim(), k=base.toLowerCase(); if(!k||k==="#ref!"||k==="player name")return;
      [["sc",3],["st",2]].forEach(([t,j])=>{const v=e[j]; if(v==null||v===""||isNaN(+v)||(t==="sc"&&(fakeScore(v)||yearScore(v)||highScore(v))))return; const x=+v; if(!(x>0))return;
        const pk=k+"|"+pi+"|"+t, gk=pi+"|"+t, pb=me[pk], gb=all[gk], isPb=!!pb&&x>pb.v, site=!!gb&&x>gb.v;
        if(isPb||site){const r={t,pi,w,c,e,n:(typeof twCanon==="function"&&twCanon(raw))||base,v:x,prev:pb?pb.v:null,prevW:pb?pb.w:null,site,sitePrev:gb?gb.v:null,siteBy:gb?gb.n:null};
          const m=M.get(e)||{}; m[t]=r; M.set(e,m); (W[w]=W[w]||[]).push(r)}
        else if(cl){const ck=pk+"|"+cl, cp=cb[ck]; if(cp&&x>cp.v){const m=M.get(e)||{}; m["c"+t]={t,pi,w,c,e,cl,n:(typeof twCanon==="function"&&twCanon(raw))||base,v:x,prev:cp.v,prevW:cp.w}; M.set(e,m)}}
        if(cl){const ck=pk+"|"+cl; if(!cb[ck]||x>cb[ck].v)cb[ck]={v:x,w}}
        if(!pb||x>pb.v)me[pk]={v:x,w}; if(!gb||x>gb.v)all[gk]={v:x,w,n:base}})})}));
  return REC_IX={M,W}}
// a week's records, one per player, path and kind (the best of the week, against the best before the week)
function recWeek(w){const g={}; (recIx().W[w]||[]).forEach(r=>{const k=r.n.toLowerCase()+"|"+r.pi+"|"+r.t, x=g[k];
    if(!x)g[k]={...r}; else{if(r.v>x.v)Object.assign(x,{v:r.v,c:r.c,e:r.e,w:r.w}); x.site=x.site||r.site}});
  return Object.values(g)}
// a player's records counted with the Scoreboard's stars: glowing for championship records, the rainbow for overall bests,
// and the class's color for bests in a class
const recCounts=L=>{const n=f=>L.filter(f).length, st=(cls,style,k,tip)=>k?`<span class="recn" title="${tip}"><span class="sbrec${cls}"${style}>★</span>${k}</span>`:"";
  return st(" site","",n(r=>r.site),"Championship records")+st("","",n(r=>!r.cl&&!r.site),"Overall personal bests")
    +["B","I","A","M","G"].map(c=>st(" cls",` style="--sc:${TIER_C[c]}"`,n(r=>r.cl===c),`Bests in ${c==="G"?"God of…":TIER_NAME[c]}`)).join("")};
// a week's bests in a class (not overall bests, which recWeek has): one per player, path, class and kind, the best of the week
function recWeekCls(w){const g={}; recIx().M.forEach(m=>["csc","cst"].forEach(k=>{const r=m[k]; if(!r||r.w!==w)return; const key=r.n.toLowerCase()+"|"+r.pi+"|"+r.cl+"|"+r.t, x=g[key];
    if(!x||r.v>x.v)g[key]={...r,prev:x&&x.prev<r.prev?x.prev:r.prev,prevW:x&&x.prev<r.prev?x.prevW:r.prevW}}));
  return Object.values(g)}
const recWhat=r=>`${PATHS[r.pi]} ${r.t==="sc"?"score":"note streak"}`, recNum=v=>(+v).toLocaleString("en-US");
const SONGS_OLD=__SONGS_OLD__; // weeks before the scoreboards: [week, path, tier, bonus, song, difficulty]
// ---------- win rates & rank-ups (from scoreboards, weeks 440+) ----------
const WR=__WINS__;
const TIER_NAME={B:"Beginner",I:"Intermediate",A:"Advanced",M:"Masterclass"};
const PATHS=["Lead","Rhythm","Bass"], PATH_C=["var(--s-orange)","var(--s-green)","var(--s-blue)"];
let wPath=-1;
const PATH_WORD=["lead","rhythm","bass"];
// seasons (calendar years): win totals recomputed from the scoreboards, same rules as the all-time totals
let wSeason=null;
const seasonCache={};
function seasonTable(y){
  if(seasonCache[y])return seasonCache[y];
  const out={};
  Object.keys(SB.weeks).map(Number).filter(w=>w<=DATA_WEEK&&(WEEKS[w-1]||[])[1]?.slice(0,4)===y).forEach(w=>SB.weeks[w].forEach(card=>{
    if(card[7])return; // a God challenge still running next week
    card[6].filter(e=>canWin(e)).forEach((e,i)=>{const n=SB.names[e[0]].replace(/[*~]+$/,""); const v=(out[n]=out[n]||[[0,0,0],[0,0,0],[0,0,0]])[card[0]]; v[0]++; if(i===0)v[1]++; if(i<3)v[2]++});
  }));
  return seasonCache[y]=out;
}
const winSrc=()=>wSeason?seasonTable(wSeason):WR.wins;
const wv=(n,p)=>{const v=winSrc()[n];if(!v)return null;return p<0?v.reduce((a,x)=>[a[0]+x[0],a[1]+x[1],a[2]+x[2]],[0,0,0]):v[p]};
const winEntries=()=>Object.keys(winSrc()).filter(n=>!activeOnly||isActivePlayer(n)).map(n=>[n,wv(n,wPath)]).filter(([,v])=>v&&v[0]>0);
function renderWinnersPodium(){
  const M=["#f5c84a","#c9d0dc","#d8925a"], where=wPath<0?"":` on ${PATH_WORD[wPath]}`;
  const sorted=winEntries().sort((a,b)=>b[1][1]-a[1][1]);
  const top=sorted.slice(0,3), max=top.length?top[0][1][1]||1:1;
  $("whof-sub").textContent=`Most challenge wins${where} ${wSeason?`in ${wSeason}`:"since week __SBMIN__"} · own class or playing up`;
  $("wpodium").innerHTML=[1,0,2].filter(i=>top[i]).map(i=>{const [n,v]=top[i], h=Math.round(70+130*v[1]/max);
    return `<div class="pod" style="--m:${M[i]}"><div class="medal">${i+1}</div><div class="pname" data-player="${esc(n)}">${esc(n)}</div><div class="block" style="height:${h}px;animation-delay:${[150,0,300][i]}ms"><b>${v[1]}</b><small>${wPath<0?"challenge":PATH_WORD[wPath]}</small><small>wins</small></div></div>`}).join("");
  $("wmost-sub").textContent=`Top 20 · 1st-place finishes${where}${wSeason?` in ${wSeason}`:""}`;
  $("b-mostwins").innerHTML=barRows(sorted.slice(0,20).map(([n,v])=>[n,v[1]]),(n,i)=>STR[(i+3)%6]);
}
function renderWins(){
  const min=wSeason?(wPath<0?10:5):(wPath<0?25:15);
  const list=winEntries().filter(([,v])=>v[0]>=min).map(([n,v])=>[n,Math.round(v[1]/v[0]*1000)/10,v]).sort((a,b)=>b[1]-a[1]||b[2][1]-a[2][1]).slice(0,20);
  $("wrate-sub").textContent=`Top 20 · 1st places per ${wPath<0?"":PATH_WORD[wPath]+" "}challenge entered${wSeason?` in ${wSeason}`:""} · min ${min} entries`;
  const max=list.length?list[0][1]:1;
  $("b-wins").innerHTML=list.map(([n,r,v],i)=>`<div class="brow${i<3?" top":""}${!isActivePlayer(n)?" inactive":""}" style="--c:${STR[(i+1)%6]}"><span class="rk">${i+1}</span><span class="nm" data-player="${esc(n)}" title="${esc(n)}">${esc(n)}</span><span class="act">${actPill(n)}</span><span class="track" data-tip="${v[1]} win${v[1]===1?"":"s"} in ${v[0]} entries" style="cursor:help"><span class="fill" style="width:${Math.max(2,r/max*100)}%;animation-delay:${i*30}ms"></span></span><span class="val">${r}%</span></div>`).join("");
}
let ruPath=-1;
function renderRankups(){
  document.querySelectorAll("#rufilter button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.rp===ruPath));
  const list=WR.ups.filter(u=>(ruPath<0||u[1]===ruPath)&&(!activeOnly||isActivePlayer(u[0])));
  const nUp=list.filter(isUp).length, nDown=list.length-nUp;
  $("ru-sub").textContent=`${nUp} ${ruPath<0?"":PATH_WORD[ruPath]+" "}rank-up${nUp===1?"":"s"}${nDown?` and ${nDown} move${nDown===1?"":"s"} down`:""} since week __SBMIN__ · newest first`;
  $("rulist").innerHTML=list.map(([n,p,a,b,w])=>{const wk=WEEKS[w-1];return `<li><div class="w"${SB.weeks[w]?` data-sbw="${w}" data-sbp="${p}" data-sbn="${esc(n)}" title="Open Week ${w} on the Scoreboard"`:""}><b>Wk ${w}</b>${wk?fmtShort(wk[1])+", "+wk[1].slice(0,4):""}</div><div class="who"><span data-player="${esc(n)}">${esc(n)}</span><span class="path" style="--pc:${PATH_C[p]}">${PATHS[p]}</span></div><div class="move${LVI.indexOf(b)<LVI.indexOf(a)?" down":""}" title="${TIER_NAME[a]} → ${TIER_NAME[b]}${LVI.indexOf(b)<LVI.indexOf(a)?" (moved down)":""}"><span style="--tc:${TIER_C[a]}">${a}</span><i>${LVI.indexOf(b)<LVI.indexOf(a)?"↘":"↗"}</i><span style="--tc:${TIER_C[b]}">${b}</span></div></li>`}).join("")||`<li class="empty">No rank-ups on this path.</li>`;
}

// winner lookup: one player's weeks with a win
const SB_W=Object.keys(SB.weeks).map(Number).sort((a,b)=>a-b);
// ---------- Level: Rodman's PlayerLevel tab, read as a level you can picture ----------
// His XP level lines up with song rating × accuracy (an XP of 70 is like scoring 100% on songs rated 7, or 93% on 7.5s),
// taken from a player's recent scores; the sheet doesn't spell out its formula, so this is the site's reading of it.
const LV_BANDS=[[80,"M","Masterclass"],[60,"A","Advanced"],[40,"I","Intermediate"],[0,"B","Beginner"]];
const lvBand=x=>LV_BANDS.find(b=>x>=b[0]);
let lvMode="m6", lvYear=null;   // Last 6 months first, then By year
function lvSpark(p,years){const pts=years.slice().reverse().map(y=>p.y[y]||null); if(p.m6)pts.push(p.m6); if(p.xp)pts.push(p.xp);
  const v=pts.filter(x=>x!=null); if(v.length<2)return ""; const W=60,H=18, n=pts.length, lo=Math.min(...v)-2, hi=Math.max(...v)+2;
  let d="", pen=false; pts.forEach((x,i)=>{if(x==null)return; const X=(i/(n-1)*W).toFixed(1), Y=(H-(x-lo)/(hi-lo)*H).toFixed(1); d+=(pen?"L":"M")+X+","+Y; pen=true});
  return `<svg class="lvsp" viewBox="-1 -1 ${W+2} ${H+2}" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
function lvTip(p,years){const L=[`${p.n}`]; if(p.xp)L.push(`Now: ${p.xp.toFixed(1)} · ${lvSay(p.xp)}`); if(p.m6)L.push(`Last 6 months: ${p.m6.toFixed(1)}`);
  const ys=years.filter(y=>p.y[y]); if(ys.length)L.push("",...ys.map(y=>`${y}: ${p.y[y].toFixed(1)}${lvIsEst(y)?"*":""}`),...(ys.some(lvIsEst)?["","* "+LV_EST_SHORT]:[])); return L.join("\n")}
const lvSay=x=>{const r=x/10, b=lvBand(x); return `like 100% on songs rated ${(Math.round(r*2)/2).toFixed(1)} (${b[2]})`};
// ---------- our own estimates for the years the sheet doesn't have yet (2025 on) ----------
// Same idea as the sheet: each week, the player's best card on the path (song rating × accuracy, not playing down), then the
// year's average without its lowest and highest week, for players with 5+ weeks that year. Close to Rodman's numbers, not exact.
let LV_EST=null;
let lvLive=null;   // Rodman's levels or the site's latest (see lvLiveData); null: start on the newer of the two, everywhere on the site
// the level data the whole site shows: Rodman's, or the site's own when his tab is behind (or the viewer picked it on the Level tab)
function lvCur(){lvEnsure(); if(lvLive===null)lvLive=(LEVEL.last||0)<DATA_WEEK; return lvLive?lvLiveData():LEVEL}
function lvYearOf(w){const W=weekAt(w-WEEKS[0][0]); if(!W)return 0; const d=new Date(W[1]+"T12:00:00"); d.setDate(d.getDate()+3); return d.getFullYear()}
const lvKey=n=>{let b=String(n).replace(/[*~]+$/,"").trim(); b=TW_ALIAS[b]||b; return b.toLowerCase()};
function lvEnsure(){if(LV_EST||typeof LEVEL==="undefined"||!LEVEL||!LEVEL.paths)return; LV_EST=[];
  // the sheet's rule: XP now (last 12 weeks) and the last 6 months (26 weeks) need 3+ scores on the path, so a level from
  // one or two scores isn't shown
  try{const end=LEVEL.last||DATA_WEEK, n12=[{},{},{}], n26=[{},{},{}];
    for(let w=end-25;w<=end;w++)(SB.weeks[w]||[]).forEach(c=>{if(c[7])return; c[6].forEach(e=>{if(e[1]==null)return; const k=lvKey(SB.names[e[0]]); n26[c[0]][k]=(n26[c[0]][k]||0)+1; if(w>end-12)n12[c[0]][k]=(n12[c[0]][k]||0)+1})});
    LEVEL.paths.forEach((L,pi)=>L.forEach(p=>{const k=lvKey(p.n); if(p.xp&&(n12[pi][k]||0)<3)p.xp=null; if(p.m6&&(n26[pi][k]||0)<3)p.m6=null}));
  }catch(e){console.error(e)}
  try{const last=Math.max(...LEVEL.years), best=[{},{},{}], disp={};
    Object.keys(SB.weeks).map(Number).filter(w=>w<=DATA_WEEK).forEach(w=>{const y=lvYearOf(w); if(y<=last)return;
      SB.weeks[w].forEach(c=>{if(c[7]||c[4]==null||!c[3]||/^n\/a$/i.test(c[3]))return; c[6].forEach(e=>{if(e[1]==null||e[4]<0)return;
        const raw=SB.names[e[0]], k=lvKey(raw); if(!k||k==="#ref!"||k==="player name")return; disp[k]=disp[k]||twCanon(raw);
        const v=c[4]*e[1]/10, B=best[c[0]][k]=best[c[0]][k]||{}; const o=B[y]=B[y]||{}; o[w]=Math.max(o[w]||0,v)})})});
    const ys=new Set();
    best.forEach((B,pi)=>{const L=LEVEL.paths[pi]=LEVEL.paths[pi]||[], idx={}; L.forEach(p=>{const k=lvKey(p.n); if(!idx[k]||p.n.toLowerCase()===k)idx[k]=p});   // an old name (AndreCardoso) goes with the current one (ALSRC)
      Object.entries(B).forEach(([k,Y])=>Object.entries(Y).forEach(([y,o])=>{const v=Object.values(o); if(v.length<5)return; v.sort((a,b)=>a-b);
        const t=v.slice(1,-1), x=Math.round(t.reduce((a,b)=>a+b,0)/t.length*100)/100; ys.add(+y);
        let p=idx[k]; if(!p){p=idx[k]={n:disp[k],xp:null,m6:null,y:{}}; L.push(p)} p.y[y]=x}))});
    LV_EST=[...ys].sort((a,b)=>b-a); LEVEL.years=[...LV_EST,...LEVEL.years.filter(y=>!ys.has(y))];
  }catch(e){console.error(e)}}
const lvIsEst=y=>!!LV_EST&&LV_EST.includes(+y);
const lvYl=y=>`${y}${lvIsEst(y)?"*":""}`;
const LV_EST_SHORT="Estimated by this site, as Rodman's sheet doesn't have this year yet";
const lvAst=()=>`<span class="lvast" data-tip="${esc("* "+LV_EST_NOTE)}">*</span>`;   // the * after an estimated year, with the explanation on hover
const LV_EST_NOTE="Estimated by this site from the scoreboard (each week's best card: song rating × accuracy, the year's average without its lowest and highest week, 5+ weeks needed). Rodman's sheet doesn't have this year yet, so it can differ by a few points.";
// a player's level on each path: {pi: entry}
function lvOf(n){const D=lvCur(), k=lvKey(n); return [0,1,2].map(pi=>(D.paths[pi]||[]).find(p=>lvKey(p.n)===k)||null)}
// small level chip next to a name (Scoreboard, Rodman's Rankings): the player's XP now on that path
let LV_NOW=null;
function lvChip(n,pi,q){if(typeof LEVEL==="undefined"||!LEVEL||!LEVEL.paths)return ""; lvEnsure();
  if(!LV_NOW){const D=lvCur(); LV_NOW=[0,1,2].map(i=>{const m={}; (D.paths[i]||[]).forEach(p=>{if(p.xp)m[lvKey(p.n)]=p.xp}); return m})}
  const v=LV_NOW[pi]&&LV_NOW[pi][lvKey(n)]; if(!v)return q?lvQChip(n,pi):""; const b=lvBand(v);
  return `<span class="lvc" style="--tc:${TIER_C[b[1]]}" data-tip="${lvLive?"Player level":"Rodman’s Player Level"} on ${PATHS[pi]}: ${v.toFixed(1)} (${b[2]})${lvLive?`\nWorked out by the site from the scoreboards up to Week ${DATA_WEEK}`:""}">${Math.floor(v)}</span>`}
// "?" chip on the Scoreboard for a player with no level on the path yet: how many scores they have and how many they need
function lvQChip(n,pi){const k=lvKey(n), W=Math.max(DATA_WEEK,cur[0]);   // (the This Week constant isn't set yet when the Scoreboard first draws)
  // the site counts their scores itself, this week included
  let have=0; const best={};
  for(let w=W-11;w<=W;w++)(SB.weeks[w]||[]).forEach(c=>{if(c[0]!==pi||c[7])return; c[6].forEach(e=>{if(e[1]==null||lvKey(SB.names[e[0]])!==k)return; have++;
    if(c[4]!=null&&e[4]>=0)best[w]=Math.max(best[w]||0,c[4]*e[1]/10)})});
  const v=Object.values(best).sort((a,b)=>a-b);
  if(have>=3&&v.length){const t=v.length>=3?v.slice(1,-1):v, x=t.reduce((a,b)=>a+b,0)/t.length, bd=lvBand(x);
    return `<span class="lvc lve" style="--tc:${TIER_C[bd[1]]}" data-tip="${esc(`${PATHS[pi]} player level: ${x.toFixed(1)} (${bd[2]})\nWorked out by the site from ${have} ${PATHS[pi]} scores in the last 12 weeks, as Rodman’s sheet doesn’t have a level for them yet`)}">${Math.floor(x)}</span>`}
  const need=3-have;
  // back after a break with only a score or two: keep showing the level they had before
  const old=lvLast(pi,k,W); if(old){const bd=lvBand(old.v);
    return `<span class="lvc lve" style="--tc:${TIER_C[bd[1]]}" data-tip="${esc(`${PATHS[pi]} player level: ${old.v.toFixed(1)} (${bd[2]}), their last one\nFrom their 12 weeks up to Week ${old.w}. ${have} ${PATHS[pi]} score${have===1?"":"s"} in the last 12 weeks: ${need} more for a new one`)}">${Math.floor(old.v)}</span>`}
  return `<span class="lvc lvq" data-tip="${esc(`No ${PATHS[pi]} player level yet\n${have} ${PATHS[pi]} score${have===1?"":"s"} in the last 12 weeks, 3 needed · ${need} more to get a level`)}">?</span>`}
// profile chart: the player's level every 4 weeks on each path (the 12 weeks up to that week, worked out from the scoreboards)
function lvChart(n){if(typeof LEVEL==="undefined"||!LEVEL||!LEVEL.paths)return ""; lvEnsure(); const k=lvKey(n), E=DATA_WEEK, STEP=4;
  const wks=[]; for(let w=E;w>=2;w-=STEP)wks.unshift(w);
  const S=[0,1,2].map(pi=>wks.map(w=>{const v=lvAt(pi,k,w); return v==null?null:v}));
  const firstI=Math.min(...S.map(a=>a.findIndex(v=>v!=null)).filter(i=>i>=0)); if(!isFinite(firstI))return "";
  const C=wks.slice(firstI), A=S.map(a=>a.slice(firstI)); const all=A.flat().filter(v=>v!=null); if(all.length<2)return "";
  let W=640,H=190,L=34,R=12,T=14,B=26; const lo=Math.max(0,Math.floor((Math.min(...all)-4)/10)*10), hi=Math.min(100,Math.ceil((Math.max(...all)+4)/10)*10);
  const w0=C[0], w1=C[C.length-1], X=w=>L+(w1===w0?0:(w-w0)/(w1-w0)*(W-L-R)), Y=v=>T+(1-(v-lo)/(hi-lo))*(H-T-B);
  // rank changes, as on the other charts: a pill at the top (B→I) and a dotted line down; pills close together drop to a second row
  const UPS=[], prow=[]; try{(WR.ups||[]).filter(u=>String(u[0]).toLowerCase()===String(n).toLowerCase()&&u[4]>=w0&&u[4]<=w1&&A[u[1]].some(v=>v!=null)).sort((a,b)=>a[4]-b[4]||a[1]-b[1]).forEach(u=>{
    const xx=X(u[4]), row=prow.findIndex(r=>xx-r>=32), ri=row<0?Math.min(prow.length,2):row; prow[ri]=xx; UPS.push({u,xx,ri})})}catch(e){}
  if(UPS.length){const extra=(Math.max(...UPS.map(o=>o.ri))+1)*15; T+=extra; H+=extra}
  // the line's value at a week between two points (for the ring on the line at a rank change)
  const at=(pi,w)=>{const a=A[pi]; let j=C.findIndex(x=>x>=w); if(j<0)return null; if(C[j]===w||j===0)return a[j]; const p=a[j-1], q=a[j]; if(p==null||q==null)return p!=null?p:q; return p+(q-p)*(w-C[j-1])/(C[j]-C[j-1])};
  let g=""; for(let v=lo;v<=hi;v+=10)g+=`<line x1="${L}" x2="${W-R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)" stroke-width="1"/><text x="${L-6}" y="${(Y(v)+3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#8b93a7">${v}</text>`;
  LV_BANDS.forEach(([m,kk])=>{if(m>lo&&m<hi)g+=`<line x1="${L}" x2="${W-R}" y1="${Y(m).toFixed(1)}" y2="${Y(m).toFixed(1)}" stroke="${TIER_C[kk]}" stroke-width="1" stroke-dasharray="2 4" opacity=".7"/>`});
  // the x axis: a tick at the first week of each year, labeled with the year
  const wd=w=>(WEEKS[w-1]||[])[1]||"", yrs=[]; for(let w=w0;w<=w1;w++){const y=wd(w).slice(0,4); if(y&&(w===w0||wd(w-1).slice(0,4)!==y))yrs.push([w,y])}
  const ytk=yrs.filter((x,i)=>yrs.length<=8||i%2===0);
  let xl=ytk.map(([w,y])=>`<line x1="${X(w).toFixed(1)}" x2="${X(w).toFixed(1)}" y1="${T}" y2="${H-B}" stroke="var(--line)" stroke-width="1" opacity=".6"/><text x="${Math.max(L+8,X(w)).toFixed(1)}" y="${H-8}" text-anchor="${X(w)<L+8?"start":"middle"}" font-size="10" fill="#8b93a7">’${y.slice(2)}</text>`).join("");
  xl+=`<text x="${W-R}" y="${H-8}" text-anchor="end" font-size="10" fill="#8b93a7">Now</text>`;
  const dt=w=>{const d=wd(w); return d?fmtDate(new Date(d+"T12:00:00"),{month:"short",year:"numeric"}):""};
  let ln="";
  A.forEach((a,pi)=>{let seg=[];
    const flush=()=>{if(seg.length>1)ln+=`<polyline points="${seg.join(" ")}" fill="none" stroke="${ELO_C[pi]}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`; seg=[]};
    a.forEach((v,i)=>{if(v==null){flush(); return} seg.push(`${X(C[i]).toFixed(1)},${Y(v).toFixed(1)}`)}); flush();
    a.forEach((v,i)=>{if(v==null)return; const last=i===a.length-1; ln+=`<circle cx="${X(C[i]).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${last?3.6:1.8}" fill="${ELO_C[pi]}"><title>${PATHS[pi]} · Week ${C[i]}${dt(C[i])?" ("+dt(C[i])+")":""}: ${v.toFixed(1)} (${lvBand(v)[2]})</title></circle>`})});
  let rk=""; UPS.forEach(({u,xx,ri})=>{const c=ELO_C[u[1]], py=4+ri*15, v=at(u[1],u[4]);
    g+=`<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${py+13}" y2="${H-B}" stroke="${c}" stroke-opacity=".55" stroke-dasharray="3 3"/>`;
    rk+=`<g><title>${PATHS[u[1]]} rank change · Week ${u[4]}${dt(u[4])?" ("+dt(u[4])+")":""}: ${TIER_NAME[u[2]]||u[2]} → ${TIER_NAME[u[3]]||u[3]}</title><rect x="${(xx-15).toFixed(1)}" y="${py}" width="30" height="13" rx="6.5" fill="${c}"/><text x="${xx.toFixed(1)}" y="${py+9.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#0d0f14">${u[2]}→${u[3]}</text></g>`+(v!=null?`<circle cx="${xx.toFixed(1)}" cy="${Y(v).toFixed(1)}" r="4" fill="#0d0f14" stroke="${c}" stroke-width="2"/>`:"")});
  const leg=[0,1,2].filter(pi=>A[pi].some(v=>v!=null)).map(pi=>`<span class="lvlg" style="--pc:${ELO_C[pi]}">${PATHS[pi]}</span>`).join("");
  return `<div class="elochart lvchart"><div class="echhead"><h4>Player level over the years</h4><span class="echleg">${leg}</span></div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(n)}'s player level over time">${g}${xl}${ln}${rk}</svg>
    <p class="echnote">Player level (song rating × accuracy) every 4 weeks, each point from the 12 weeks up to it, worked out by this site from the scoreboards · gaps: not enough scores on that path · dotted lines: class bands · colored pill: rank change</p></div>`}
// Level tab extra: the biggest climbers on each path
function lvExtra(val,what,years,D){const el=$("lv-extra"); if(!el)return; D=D||LEVEL;
  // climbers follow the Now / Last 6 months / By year switch: Now = the last 6 months → now; Last 6 months = the last full
  // year → the last 6 months; By year = the year before → the year picked
  const ey=years.slice().sort((a,b)=>b-a), yNow=new Date().getFullYear(), prevY=ey.find(y=>y<yNow)||ey[1];
  const yh=y=>`${y}${lvIsEst(y)?lvAst():""}`;   // a year in the heading, with the hoverable * when it's estimated
  let A,B,la,lb,ha,hb,none="";
  // Now: this year against last year; Last 6 months: the level 6 months ago against the level now (both worked out by the site
  // the same way, from the 12 weeks up to each point)
  if(lvMode==="now"){const y1=ey[0], y0=y1-1; A=p=>p.y[y0]; B=p=>p.y[y1]; la=lvYl(y0); lb=lvYl(y1); ha=yh(y0); hb=yh(y1)}
  else if(lvMode==="m6"){const at=LV_AT&&LV_AT<DATA_WEEK?LV_AT:null, W1=at||DATA_WEEK, W0=W1-26; A=(p,pi)=>lvAt(pi,lvKey(p.n),W0); B=(p,pi)=>lvAt(pi,lvKey(p.n),W1); la=ha=`6 months before (Week ${W0})`; lb=hb=at?`Week ${W1}`:`now (Week ${W1})`; if(!at)la=ha=`6 months ago (Week ${W0})`}   // (follows the week slider)
  else{const y1=+lvYear, y0=y1-1; A=p=>p.y[y0]; B=p=>p.y[y1]; la=lvYl(y0); lb=lvYl(y1); ha=yh(y0); hb=yh(y1); if(!years.includes(y0))none=`No year before ${y1} to compare with`}
  const cl=D.paths.map((L,pi)=>{const seen=new Set(); return L.slice().sort((x,y)=>(twCanon(y.n)===y.n)-(twCanon(x.n)===x.n)).filter(p=>{const k=lvKey(p.n); if(seen.has(k))return false; seen.add(k); return true})   // one row per player (an old name like AndreCardoso goes with ALSRC)
    .map(p=>{const a=A(p,pi), b=B(p,pi); return a&&b?{n:twCanon(p.n),a,b,d:b-a}:null}).filter(x=>x&&x.d>0).sort((x,y)=>y.d-x.d)});   // everyone who climbed, biggest first
  el.innerHTML=`<section class="panel lvcl"><div class="panel-head"><h2>📈 Biggest climbers</h2><span class="sub">${none?"":`${ha} → ${hb}`}</span></div>${none?`<p class="dim">${none}</p>`:`
      <div class="lvclg">${cl.map((L,pi)=>`<div class="lvclp" style="--pc:${ELO_C[pi]}"><h4>${PATHS[pi]}</h4>${L.length?`<ol>${L.map((x,i)=>{return `<li class="${i<3?"elo-t"+(i+1):""}" data-tip="${esc(x.n)} · ${PATHS[pi]}\n${la}: ${x.a.toFixed(1)}\n${lb}: ${x.b.toFixed(1)}"><span class="er">${i+1}</span><span class="nm" data-player="${esc(x.n)}">${esc(x.n)}</span><b class="up">+${x.d.toFixed(1)}</b><small>${x.a.toFixed(1)} → ${x.b.toFixed(1)}</small></li>`}).join("")}</ol>`:`<p class="dim">Nobody climbed</p>`}</div>`).join("")}</div>`}
</section>`}
// Like Rodman's Rankings: when his PlayerLevel tab is behind the latest finished week, the site can show its own "Now" and
// "Last 6 months" levels worked out from the scoreboards (each week's best card on the path, rating × accuracy, the average
// without the lowest and highest week; 3+ scores needed in the last 12 or 26 finished weeks). The years stay the same.
function lvLiveData(){if(lvLiveData.d)return lvLiveData.d; return lvLiveData.d=lvCalcAt(DATA_WEEK)}
function lvCalcAt(end){lvEnsure();
  const paths=LEVEL.paths.map((L,pi)=>{const by={}, n12={}, n26={}, disp={};
    for(let w=end-25;w<=end;w++)(SB.weeks[w]||[]).forEach(c=>{if(c[0]!==pi||c[7])return; c[6].forEach(e=>{if(e[1]==null)return; const raw=SB.names[e[0]], k=lvKey(raw); if(!k||k==="#ref!"||k==="player name")return;
      disp[k]=disp[k]||twCanon(raw); n26[k]=(n26[k]||0)+1; if(w>end-12)n12[k]=(n12[k]||0)+1;
      if(c[4]!=null&&e[4]>=0&&c[3]&&!/^n\/a$/i.test(c[3])){const o=by[k]=by[k]||{}; o[w]=Math.max(o[w]||0,c[4]*e[1]/10)}})});
    const tm=(o,from)=>{const v=Object.entries(o).filter(([w])=>+w>=from).map(x=>x[1]).sort((a,b)=>a-b); if(!v.length)return null; const t=v.length>=3?v.slice(1,-1):v; return Math.round(t.reduce((a,b)=>a+b,0)/t.length*100)/100};
    const idx={}, out=L.map(p=>{const q={...p,xp:null,m6:null}, k=lvKey(p.n); if(!idx[k]||p.n.toLowerCase()===k)idx[k]=q; return q});
    Object.keys(by).forEach(k=>{let q=idx[k]; if(!q){q=idx[k]={n:disp[k],xp:null,m6:null,y:{}}; out.push(q)} if((n12[k]||0)>=3)q.xp=tm(by[k],end-11); if((n26[k]||0)>=3)q.m6=tm(by[k],end-25)});
    return out});
  return {...LEVEL,paths,last:end,weeks:12}}
// how close the site's math comes to Rodman's: his "Now" levels against the site's for the same 12 weeks
function lvMatch(){if(lvMatch.d!==undefined)return lvMatch.d; lvMatch.d=null;
  try{const end=LEVEL.last; if(!end)return null; const S=lvCalcAt(end); let n=0,w1=0,band=0,sum=0;
    LEVEL.paths.forEach((L,pi)=>{const s={}; S.paths[pi].forEach(q=>s[lvKey(q.n)]=q.xp);
      L.forEach(q=>{const a=q.xp, c=s[lvKey(q.n)]; if(a==null||c==null)return; n++; const d=Math.abs(a-c); sum+=d; if(d<=1)w1++; if(lvBand(a)[1]===lvBand(c)[1])band++})});
    if(n)lvMatch.d={end,n,w1,band,avg:sum/n}}catch(e){console.error(e)}
  return lvMatch.d}
document.addEventListener("click",e=>{if(!e.target.closest("[data-lvlive]"))return; lvLive=!lvLive; LV_NOW=null; tip.hidden=true; renderLevel()});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.closest("[data-lvlive]")){e.preventDefault(); lvLive=!lvLive; LV_NOW=null; renderLevel(); const b=document.querySelector("[data-lvlive]"); if(b)b.focus()}});
// ---------- Skill ----------
// A Bayesian free-for-all rating: each challenge is one game, its players ranked by accuracy, then streak, then score
// (all 100% scores tie). Settings: μ 25, σ 25/3, β σ/2, τ σ/100, 10% draws. A God challenge that runs several weeks
// counts once, in its final week (as for the head-to-head rating). Each path has its own ratings. The update is a factor graph: skill,
// performance and the differences between neighbors in the ranking, passed back and forth until it settles.
const TS_MU=25, TS_SIG=25/3, TS_BETA=TS_SIG/2, TS_TAU=TS_SIG/100, TS_DRAW=.1;
function tsGauss(pi,tau){return {pi,tau}}
const tsMul=(a,b)=>tsGauss(a.pi+b.pi,a.tau+b.tau), tsDiv=(a,b)=>tsGauss(a.pi-b.pi,a.tau-b.tau), tsMu=g=>g.pi?g.tau/g.pi:0;
const tsPdf=x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
function tsCdf(x){const z=Math.abs(x)/Math.SQRT2, t=1/(1+.5*z), r=t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))));
  return x>=0?1-r/2:r/2}
function tsPpf(p){let lo=-10, hi=10; for(let i=0;i<100;i++){const m=(lo+hi)/2; if(tsCdf(m)<p)lo=m; else hi=m} return (lo+hi)/2}
const TS_EPS=tsPpf((TS_DRAW+1)/2)*Math.SQRT2*TS_BETA;   // the draw margin for two single players
const tsVwin=(d,e)=>{const x=d-e, c=tsCdf(x); return c?tsPdf(x)/c:-x}, tsWwin=(d,e)=>{const x=d-e, v=tsVwin(d,e); return v*(v+x)};
const tsVdraw=(d,e)=>{const a=e-Math.abs(d), b=-e-Math.abs(d), den=tsCdf(a)-tsCdf(b), num=tsPdf(b)-tsPdf(a); return (den?num/den:a)*(d<0?-1:1)};
const tsWdraw=(d,e)=>{const ad=Math.abs(d), a=e-ad, b=-e-ad, den=tsCdf(a)-tsCdf(b); const v=tsVdraw(ad,e); return den?v*v+(a*tsPdf(a)-b*tsPdf(b))/den:1};
function tsVar(){return {v:tsGauss(0,0), m:new Map()}}
const tsMsg=(V,f)=>V.m.get(f)||tsGauss(0,0);
function tsSet(V,g){const dpi=Math.abs(V.v.pi-g.pi), d=dpi===Infinity?0:Math.max(Math.abs(V.v.tau-g.tau),Math.sqrt(dpi)); V.v=g; return d}
function tsUpdMsg(V,f,g){const old=tsMsg(V,f); V.m.set(f,g); return tsSet(V,tsMul(tsDiv(V.v,old),g))}
function tsUpdVal(V,f,g){const old=tsMsg(V,f); V.m.set(f,tsDiv(tsMul(g,old),V.v)); return tsSet(V,g)}
function tsSum(f,sumV,terms,coeffs){let piInv=0, mu=0; terms.forEach((V,i)=>{const d=tsDiv(V.v,tsMsg(V,f)); mu+=coeffs[i]*tsMu(d); if(piInv!==Infinity)piInv=d.pi?piInv+coeffs[i]**2/d.pi:Infinity});
  const pi=1/piInv; return tsUpdMsg(sumV,f,tsGauss(pi,pi*mu))}
// players: [{mu,sig,rank}] (rank: lower is better, equal ranks are a draw); returns [{mu,sig}] in the same order
function tsRate(players){const n=players.length; if(n<2)return players.map(p=>({mu:p.mu,sig:p.sig}));
  const ord=players.map((p,i)=>i).sort((a,b)=>players[a].rank-players[b].rank), P=ord.map(i=>players[i]);
  const S=P.map(tsVar), Q=P.map(tsVar), D=P.slice(1).map(tsVar), F={};
  const prior=P.map((p,i)=>{const f={}; const sg=Math.sqrt(p.sig*p.sig+TS_TAU*TS_TAU); tsUpdVal(S[i],f,tsGauss(1/(sg*sg),p.mu/(sg*sg))); return f});
  const like=P.map((p,i)=>({}));
  const lDown=i=>{const f=like[i], m=tsDiv(S[i].v,tsMsg(S[i],f)), a=1/(1+TS_BETA*TS_BETA*m.pi); return tsUpdMsg(Q[i],f,tsGauss(a*m.pi,a*m.tau))};
  const lUp=i=>{const f=like[i], m=tsDiv(Q[i].v,tsMsg(Q[i],f)), a=1/(1+TS_BETA*TS_BETA*m.pi); return tsUpdMsg(S[i],f,tsGauss(a*m.pi,a*m.tau))};
  const dif=D.map(()=>({})), tr=D.map(()=>({}));
  const dDown=i=>tsSum(dif[i],D[i],[Q[i],Q[i+1]],[1,-1]);
  const dUp=(i,k)=>k===0?tsSum(dif[i],Q[i],[D[i],Q[i+1]],[1,1]):tsSum(dif[i],Q[i+1],[Q[i],D[i]],[1,-1]);
  const tUp=i=>{const V=D[i], d=tsDiv(V.v,tsMsg(V,tr[i])), sp=Math.sqrt(d.pi), draw=P[i].rank===P[i+1].rank, x=d.tau/sp, e=TS_EPS*sp;
    const v=draw?tsVdraw(x,e):tsVwin(x,e), w=draw?tsWdraw(x,e):tsWwin(x,e), den=1-w; return tsUpdVal(V,tr[i],tsGauss(d.pi/den,(d.tau+sp*v)/den))};
  P.forEach((p,i)=>lDown(i));
  const L=D.length;
  for(let it=0;it<10;it++){let delta=0;
    if(L===1){dDown(0); delta=tUp(0)}
    else{for(let x=0;x<L-1;x++){dDown(x); delta=Math.max(delta,tUp(x)); dUp(x,1)}
      for(let x=L-1;x>0;x--){dDown(x); delta=Math.max(delta,tUp(x)); dUp(x,0)}}
    if(delta<=1e-4)break}
  dUp(0,0); dUp(L-1,1); P.forEach((p,i)=>lUp(i));
  const out=[]; ord.forEach((oi,k)=>{const g=S[k].v; out[oi]={mu:tsMu(g),sig:Math.sqrt(1/g.pi)}}); return out}
let TSX=null;
// The games, the same for both versions: [{w, pi, pl:[{n, acc, rank}]}] in week order
let TSG=null;
function tsGames(){if(TSG)return TSG; const out=[]; tsWeeks().forEach(w=>tsGamesWeek(w,out)); TSG=out; return TSG}
const tsWeeks=()=>Object.keys(SB.weeks).map(Number).sort((a,b)=>a-b);
// one week's challenges, added to the list
function tsGamesWeek(w,TSG){(SB.weeks[w]||[]).forEach(c=>{if(c[7])return;
    {const gw=/Week\s*(\d+)\s*\/\s*(\d+)/i.exec(c[5]||""); if(gw&&+gw[1]<+gw[2])return}
    const best={}; c[6].forEach(e=>{if(e[1]==null||isNaN(+e[1]))return; const n=pvName(e); const k=[+e[1],+e[2]||0,+e[3]||0]; if(!best[n]||k[0]>best[n][0]||(k[0]===best[n][0]&&(k[1]>best[n][1]||(k[1]===best[n][1]&&k[2]>best[n][2]))))best[n]=k});
    const ns=Object.keys(best); if(ns.length<2)return;
    const key=n=>{const k=best[n]; return k[0]>=100?"100":k.join("|")}, keys=[...new Set(ns.map(key))].sort((a,b)=>{const A=a==="100"?[100,1e9,1e12]:a.split("|").map(Number), B=b==="100"?[100,1e9,1e12]:b.split("|").map(Number); return B[0]-A[0]||B[1]-A[1]||B[2]-A[2]});
    TSG.push({w,pi:c[0],lv:c[2],song:c[3],pl:ns.map(n=>({n,acc:Math.min(100,best[n][0]),rank:keys.indexOf(key(n))}))})})}
// One run over every game. o: {tauW: extra uncertainty for each week away, mc/mv: how much the accuracy margin counts
// (a skill reading of mc × the player's accuracy z-score in that game, with variance mv), ex/exG: experience (μ grows by
// ex × e^(−games/exG) after each game)}. o.plain: none of those (for comparing). score: adds up how well the ratings before each
// game predicted it (pairwise log loss), from week from.
// one challenge's games, for every player on it (T: the running totals for scoring the settings)
function tsOne(o,R,G,T,score,from){const P=R[G.pi], lg=o.logFrom&&G.w>=o.logFrom;
    const pl=G.pl.map(x=>{let r=P[x.n]; if(!r)r=P[x.n]={mu:TS_MU,sig:TS_SIG,g:0,w:0,last:0,first:G.w};
      let sig=r.sig, gap=0; if(!o.plain&&r.g&&o.tauW){gap=Math.max(0,G.w-r.last-1); sig=Math.sqrt(sig*sig+o.tauW*o.tauW*gap)}
      return {r,n:x.n,acc:x.acc,rank:x.rank,mu:r.mu,sig,sig0:r.sig,gap}});
    if(score&&G.w>=from){for(let a=0;a<pl.length;a++)for(let b=a+1;b<pl.length;b++){const A=pl[a], B=pl[b]; if(A.rank===B.rank)continue;
      const p=tsCdf((A.mu-B.mu)/Math.sqrt(2*TS_BETA*TS_BETA+A.sig*A.sig+B.sig*B.sig)), y=A.rank<B.rank?1:0, q=Math.min(1-1e-9,Math.max(1e-9,y?p:1-p));
      T.ll-=Math.log(q); T.np++; if(q>.5)T.hit++}}
    const out=tsRate(pl);
    let zs=null; if(!o.plain&&o.mc){const m=pl.reduce((s,x)=>s+x.acc,0)/pl.length, sd=Math.sqrt(pl.reduce((s,x)=>s+(x.acc-m)**2,0)/pl.length);
      zs=pl.map(x=>sd>.5?Math.max(-3,Math.min(3,(x.acc-m)/sd)):0)}
    const gm=out.reduce((s,x)=>s+x.mu,0)/out.length;
    out.forEach((x,i)=>{const r=pl[i].r; let mu=x.mu, sig=x.sig;
      if(zs){const obs=gm+o.mc*zs[i], K=sig*sig/(sig*sig+o.mv); mu+=K*(obs-mu); sig=Math.sqrt((1-K)*sig*sig)}
      if(!o.plain&&o.ex)mu+=o.ex*Math.exp(-r.g/(o.exG||20));
      // the game log behind the hover text on a gain (the last 12 weeks): what each challenge did to the shown rating
      if(lg){const q=pl[i], L=(TS_LOG[G.pi][q.n]=TS_LOG[G.pi][q.n]||{}), wk=(L[G.w]=L[G.w]||{tau:0,games:[]});
        if(q.gap)wk.tau+=TS_ELO*3*(q.sig-q.sig0);   // how much the break lowered it
        wk.games.push({lv:G.lv,song:G.song,place:q.rank,n:pl.length,beat:pl.filter(z=>z.rank>q.rank).length,lost:pl.filter(z=>z.rank<q.rank).length,tied:pl.filter(z=>z!==q&&z.rank===q.rank).length,acc:q.acc,
          dP:TS_ELO*(x.mu-q.mu), dM:TS_ELO*(mu-x.mu), dS:TS_ELO*3*(q.sig-sig)})}
      r.mu=mu; r.sig=sig; r.g++; if(pl[i].rank===0)r.w++; r.last=G.w;
      const sk=tsShow(mu-3*sig), h=r.h||(r.h=[]); if(h.length&&h[h.length-1][0]===G.w){h[h.length-1][1]=sk; h[h.length-1][2]=r.g; h[h.length-1][3]=r.w} else h.push([G.w,sk,r.g,r.w])})}   // the skill at the end of each week they played
function tsRun(o,score,from){const R=[{},{},{}], A={ll:0,np:0,hit:0};
  tsGames().forEach(G=>tsOne(o,R,G,A,score,from));
  return {R,ll:A.np?A.ll/A.np:0,acc:A.np?A.hit/A.np:0,np:A.np}}
// The settings, picked by testing on past weeks: the values that best predicted each next week's results
// (fitted on Weeks 560–640 and checked on 641–680, which it wasn't fitted on: pairwise log loss 0.483 vs 0.486 without
// time and margin, the winner of a head-to-head picked 77.6% vs 77.5%; the experience boost didn't help, so it's off)
const TSX_O={tauW:.4,mc:1.5,mv:100,ex:0,exG:20};
let TS_LOG=[{},{},{}];
// worked out in the background in short bursts after the page shows (tsBuildLater), so a slow phone doesn't freeze for a second;
// anything that needs it sooner finishes the rest straight away (tsBuildX). Same steps, same results either way.
let TS_BG=null, TS_WAIT=[];
// first the list of challenges, a week at a time (unless it's already made), then the challenges themselves
function tsBgStart(){if(TS_BG)return; TS_BG={R:[{},{},{}],i:0,G:TSG,ws:TSG?null:tsWeeks(),wi:0,L:[],A:{ll:0,np:0,hit:0}}}
function tsBgRun(until){const B=TS_BG;
  if(!B.G){while(B.wi<B.ws.length){tsGamesWeek(B.ws[B.wi++],B.L); if(until&&performance.now()>until)return false} if(!TSG)TSG=B.L; B.G=TSG}
  if(!B.o){const mx=B.G.length?B.G[B.G.length-1].w:0; TS_LOG=[{},{},{}]; B.o={...TSX_O,logFrom:mx-11}}
  while(B.i<B.G.length){tsOne(B.o,B.R,B.G[B.i],B.A); B.i++; if(until&&(B.i&15)===0&&performance.now()>until)return false}
  TSX=B.R; const W=TS_WAIT; TS_WAIT=[]; W.forEach(f=>{try{f()}catch(e){console.error(e)}}); return true}
function tsBuildX(){if(!TSX){tsBgStart(); tsBgRun()} return TSX}
function tsBuildLater(done){if(TSX)return done&&done(); if(done)TS_WAIT.push(done); if(TS_BG&&TS_BG.go)return;
  tsBgStart(); TS_BG.go=true; const go=()=>{if(TSX)return; if(!tsBgRun(performance.now()+8))setTimeout(go,0)}; setTimeout(go,0)}
// hover text on a skill gain: how it was worked out, challenge by challenge (weeks w0..w1, from the last 12 weeks)
function skWhy(pi,n,w0,w1){tsBuildX(); const L=TS_LOG[pi][n]; if(!L)return ""; const ws=Object.keys(L).map(Number).filter(w=>w>=w0&&w<=w1).sort((a,b)=>a-b); if(!ws.length)return "";
  const f=x=>(x>=0?"+":"−")+Math.abs(Math.round(x)), th=i=>{const v=i+1, s=["th","st","nd","rd"], m=v%100; return v+(s[(m-20)%10]||s[m]||s[0])};
  const wkTot=w=>L[w].games.reduce((a,g)=>a+g.dP+g.dM+g.dS,0)-L[w].tau;
  const head="Skill = μ − 3σ. Each challenge ranks everyone on it: finishing ahead of players moves μ up, more for beating stronger players or a better result than expected, and a wide accuracy margin adds more. Every game also makes the rating more certain (σ shrinks), which raises Skill too; weeks away make it less certain.";
  if(ws.length===1){const W=L[ws[0]], out=[];
    if(W.tau>.5)out.push(`Time away: less certain after a break, ${f(-W.tau)}`);
    W.games.slice().sort((a,b)=>(b.dP+b.dM+b.dS)-(a.dP+a.dM+a.dS)).forEach(g=>{if(out.length)out.push("");
      out.push(`▸ ${g.lv} · ${g.song}: ${f(g.dP+g.dM+g.dS)}`);
      out.push(`\u00a0\u00a0\u00a0\u00a0${th(g.place)} of ${g.n} at ${(+g.acc).toFixed(2).replace(/\.?0+$/,"")}% · beat ${g.beat}${g.lost?`, behind ${g.lost}`:""}${g.tied?`, tied with ${g.tied}`:""}`);
      out.push(`\u00a0\u00a0\u00a0\u00a0finish ${f(g.dP)} · margin ${f(g.dM)} · more certain ${f(g.dS)}`)});
    const t=wkTot(ws[0]); return `Week ${ws[0]}: ${f(t)} from ${W.games.length} challenge${W.games.length===1?"":"s"}\n\n${out.join("\n")}\n\n${head}`}
  const lines=ws.map(w=>{const W=L[w], t=wkTot(w), best=W.games.slice().sort((a,b)=>(b.dP+b.dM+b.dS)-(a.dP+a.dM+a.dS))[0];
    return `Week ${w}: ${f(t)} from ${W.games.length} challenge${W.games.length===1?"":"s"}${best?` (best: ${best.song}, ${th(best.place)} of ${best.n}, ${f(best.dP+best.dM+best.dS)})`:""}${W.tau>.5?` · time away ${f(-W.tau)}`:""}`});
  return `${lines.join("\n")}\n\n${head}`}
let tsPath=0;   // Active only / All follows the page-wide toggle (activeOnly), like Winners
// shown on a chess-style scale: the points are matched so a gap means about the same win chance as the same gap in a chess rating
// (400 points ≈ 10 to 1), and 1500 is an average player once their rating is settled (μ = 25, σ near 0); a new player
// (μ − 3σ = 0) starts at about 325. Never below 0.
const TS_ELO=1600/(Math.sqrt(2*Math.PI)*Math.SQRT2*TS_BETA*Math.LN10);   // ≈ 47 points per unit of μ
const tsShow=x=>Math.max(0,1500+TS_ELO*(x-TS_MU));   // μ − 3σ (or μ) to the shown scale
const SK_TOP=2400;   // right end of the class charts' axis
// the last year's skill as a small line (like the Level tab's)
function skSpark(r,at){const h=(r.h||[]).filter(x=>x[0]>=(at||TW_MAX)-52&&(!at||x[0]<=at)); if(h.length<2)return ""; const W=60,H=18, w0=h[0][0], w1=h[h.length-1][0], v=h.map(x=>x[1]), lo=Math.min(...v)-40, hi=Math.max(...v)+40;
  const d=h.map((x,i)=>(i?"L":"M")+(w1===w0?0:(x[0]-w0)/(w1-w0)*W).toFixed(1)+","+(H-(x[1]-lo)/(hi-lo)*H).toFixed(1)).join("");
  return `<svg class="lvsp" viewBox="-1 -1 ${W+2} ${H+2}" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
// ---------- Skill tab: the same week-slider charts as Player levels ----------
// skill at week W: the last week they played up to W (none after 26 weeks without playing that path)
function skAt(r,W){const h=r&&r.h; if(!h)return null; let v=null; for(const x of h){if(x[0]>W)break; v=x} return v&&W-v[0]<=26?v[1]:null}
const SK_MIN=()=>Math.min(...Object.keys(SB.weeks).map(Number))+11;
const skWeekTxt=W=>W>=TW_MAX?`Now (Week ${W})`:`Week ${W}${WEEKS[W-1]?" · "+fmt(WEEKS[W-1][1]):""}`;
const skSlider=(W,mini)=>`<div class="lsslide${mini?" mini":""}"><input type="range" min="${SK_MIN()}" max="${TW_MAX}" step="1" value="${W}" data-skslide aria-label="Week"><span class="lswk">${skWeekTxt(W)}</span></div>`;
// each class on each path: a dot per player in that class at week W, placed by skill, with the middle player marked
function skPaths(W){const T=tsBuildX(), now=W>=TW_MAX, CL=["B","I","A","M"], X=v=>Math.max(0,Math.min(100,v/SK_TOP*100));
  return [0,1,2].map(pi=>{const R=T[pi];
    const rows=CL.map(c=>{const pts=[];
      Object.entries(R).forEach(([n,r])=>{if(r.g<10)return; let cl=lsClassAt(pi,lvKey(n),Math.min(W,DATA_WEEK)); if(!cl&&now){const P=byName[twCanon(lvKey(n))]||byName[n]; cl=P?String(P[8]||"").charAt(pi).toUpperCase():null}
        if(cl!==c)return; const v=skAt(r,W); if(v!=null)pts.push({n,v})});
      pts.sort((a,b)=>a.v-b.v); const med=pts.length?pts[Math.floor((pts.length-1)/2)].v:null;
      let last=-9, lane=0; const dots=pts.map(x=>{const pos=X(x.v); lane=pos-last<2.2?(lane+1)%3:0; last=pos;
        return `<i class="lsd" style="left:${pos}%;--tc:${TIER_C[c]};--ln:${lane}" data-tip="${esc(`${x.n} · ${TIER_NAME[c]} ${PATHS[pi]} · ${now?"now":`Week ${W}`}\nSkill ${Math.round(x.v)}`)}"></i>`}).join("");
      return `<div class="lsrow"><span class="lvchip" style="--tc:${TIER_C[c]}">${TIER_NAME[c].slice(0,3)}</span><div class="lstrack">${med!=null?`<span class="lsmed" style="left:${X(med)}%" data-tip="Middle player in ${TIER_NAME[c]}: ${Math.round(med)}"></span>`:""}${dots}</div><span class="lscount" data-tip="${pts.length} ${TIER_NAME[c]} ${PATHS[pi]} player${pts.length===1?"":"s"} with a skill">${pts.length}</span></div>`}).join("");
    return `<div class="lspath" style="--pc:${PATH_C[pi]}"><h4>${PATHS[pi]}</h4>${rows}<div class="lsaxis"><span></span><div>${[0,400,800,1200,1600,2000,2400].map(v=>`<b style="left:${v/SK_TOP*100}%">${v}</b>`).join("")}</div><span></span></div></div>`})}
// one row per player, the dot moving with the slider (Regulars: a skill for a year's worth of weeks; Active: as elsewhere)
let SK_TRK=null;
function skTrackPlayers(){if(SK_TRK)return SK_TRK; const T=tsBuildX(), mn=SK_MIN();
  SK_TRK=[0,1,2].map(pi=>Object.entries(T[pi]).filter(([n,r])=>r.g>=10).map(([n,r])=>{let wk=0; for(let w=mn;w<=TW_MAX;w++)if(skAt(r,w)!=null)wk++;
    return {n,r,last:skAt(r,TW_MAX)??(r.h[r.h.length-1][1]),reg:wk>=52,act:isActivePlayer(n)}}).sort((a,b)=>b.last-a.last));
  return SK_TRK}
function skScaleHtml(){const W=TW_MAX, T=skTrackPlayers();
  return `<section class="panel lvscale skscale" style="margin-top:14px"><div class="panel-head"><h2>Skill in each class</h2></div><p class="dim lsnote">Each dot is a player in that class on that path, placed by their skill (players with 10 or more games). The line marks the middle player. Drag a slider to see an earlier week: earlier weeks use the class each player was playing in then.</p>
    <div class="lsbody">${skPaths(W).map((h,pi)=>`<div class="lspb" data-pi="${pi}">${h}</div>${skSlider(W)}`).join("")}</div>
    <div class="lstrk m-reg"><h3 class="lstrkh">Each player over time <span class="seg lstrkseg" role="radiogroup" aria-label="Which players"><button type="button" class="s-all" data-lstrk="reg" aria-pressed="true">Regulars</button><button type="button" class="s-all" data-lstrk="act" aria-pressed="false">Active</button><button type="button" class="s-all" data-lstrk="all" aria-pressed="false">Everyone</button></span></h3><p class="dim lsnote">One row per player; drag the slider to watch each dot move. Dots take the color of the class the player was in that week. Regulars: players who had a skill for at least a year's worth of weeks on that path. Active: players who played in the last 26 weeks. Faint rows: no skill that week (not played that path in the 26 weeks up to it).</p><div class="lstrkg">${T.map((L,pi)=>`<div class="lstp" style="--pc:${PATH_C[pi]}"><h4>${PATHS[pi]} <small class="lstc">${L.filter(x=>x.reg).length}</small></h4>
      <div class="lstr lstax"><span></span><div>${[0,400,800,1200,1600,2000,2400].map(v=>`<b style="left:${v/SK_TOP*100}%">${v}</b>`).join("")}</div></div>
      ${L.map(x=>`<div class="lstr${x.reg?" reg":""}${x.act?" act":""}" data-k="${esc(x.n)}" data-pi="${pi}"><span class="lstn" title="${esc(x.n)}">${esc(x.n)}</span><div class="lstt"><i class="lsd"></i></div></div>`).join("")}${skSlider(W,1)}</div>`).join("")}</div></div></section>`}
function skTrackMove(box,W){const T=tsBuildX(), now=W>=TW_MAX; box.querySelectorAll(".lstr[data-k]").forEach(row=>{const pi=+row.dataset.pi, n=row.dataset.k, r=T[pi][n], d=row.querySelector(".lsd"), v=skAt(r,W);
    let c=lsClassAt(pi,lvKey(n),Math.min(W,DATA_WEEK)); if(!c&&now){const P=byName[twCanon(lvKey(n))]||byName[n]; c=P?String(P[8]||"").charAt(pi).toUpperCase():null}
    row.classList.toggle("off",v==null); if(v==null)return; d.style.left=Math.max(0,Math.min(100,v/SK_TOP*100))+"%"; d.style.setProperty("--tc","BIAM".includes(c||"-")?TIER_C[c]:"var(--muted)");
    d.dataset.tip=`${n} · ${PATHS[pi]} · ${now?"now":`Week ${W}`}\nSkill ${Math.round(v)}${c&&"BIAM".includes(c)?`\nPlaying in ${TIER_NAME[c]}`:""}`});
  lsTrackCount(box)}
document.addEventListener("input",e=>{const s=e.target.closest("[data-skslide]"); if(!s)return; const box=s.closest(".skscale"); if(!box)return;
  const W=+s.value; box.querySelectorAll("[data-skslide]").forEach(x=>{if(x!==s)x.value=W}); box.querySelectorAll(".lswk").forEach(x=>x.textContent=skWeekTxt(W));
  cancelAnimationFrame(box._raf); box._raf=requestAnimationFrame(()=>{const H=skPaths(W); box.querySelectorAll(".lspb").forEach(x=>x.innerHTML=H[+x.dataset.pi]); skTrackMove(box,W)})});
// ---------- Relative skill lookups (the Skill tab's rating), used everywhere a rating is shown ----------
// each player's history on a path is [week, rating, games so far] at the end of every week they played it
const SKG_MIN=10;   // games on a path before a player is ranked
let SK_KEYS=null, SK_WMAX=null, SK_POOL=[null,null,null];
function skKey(n){if(!SK_KEYS){SK_KEYS={}; tsBuildX().forEach(P=>Object.keys(P).forEach(m=>{SK_KEYS[m.toLowerCase()]=SK_KEYS[m.toLowerCase()]||m}))} return SK_KEYS[String(n).toLowerCase()]||n}
function skW(){if(SK_WMAX==null){let m=0; tsBuildX().forEach(P=>Object.values(P).forEach(r=>{const h=r.h; if(h&&h.length)m=Math.max(m,h[h.length-1][0])})); SK_WMAX=m} return SK_WMAX}
const skStart=()=>tsShow(TS_MU-3*TS_SIG);
function skAtE(pi,k,w){const r=tsBuildX()[pi][k], h=r&&r.h; if(!h)return null; let x=null; for(const e of h){if(e[0]<=w)x=e; else break} return x}
// everyone ranked on a path after week w: [name, rating, games], best first
function skTable(pi,w,keep){const out=[]; Object.keys(tsBuildX()[pi]).forEach(n=>{if(keep&&!keep(n))return; const x=skAtE(pi,n,w); if(x&&x[2]>=SKG_MIN)out.push([n,x[1],x[2]])}); return out.sort((a,b)=>b[1]-a[1])}
const skKeep=n=>isActivePlayer(n)?isActivePlayer:null;
function skRivals(pi,k,w,kp){const T=skTable(pi,w,kp), i=T.findIndex(x=>x[0]===k); if(i<0)return "";
  const up=T[i-1], dn=T[i+1], me=T[i][1], nm=n=>`<span class="nm" data-player="${esc(n)}">${esc(n)}</span>`;
  const a=up?`<b>${Math.max(1,Math.round(up[1]-me))}</b> behind ${nm(up[0])}`:"top of the list", b=dn?`<b>${Math.max(1,Math.round(me-dn[1]))}</b> ahead of ${nm(dn[0])}`:"";
  return `<span class="nwriv">${up?"▲ ":"★ "}${a}${b?` · ▼ ${b}`:""}</span>`}
function skAround(pi,k,w,kp){const T=skTable(pi,w,kp), i=T.findIndex(x=>x[0]===k); if(i<0)return "";
  return `${kp?"Active players":"Everyone"} on ${PATHS[pi]} after Week ${w}:\n`+T.slice(Math.max(0,i-10),i+11).map(x=>`${x[0]===k?"▶ ":"    "}#${T.indexOf(x)+1} ${x[0]} · ${Math.round(x[1])}`).join("\n")}
function skRankMap(pi,w,kp){const r={}; skTable(pi,w,kp).forEach((x,i)=>r[x[0]]=i+1); return r}
// why a rank moved in week w: who they passed, who passed them, who entered the ranking above them or left it
function skRankWhy(pi,k,w,kp,a,b){const r0=skRankMap(pi,w-1,kp), r1=skRankMap(pi,w,kp), L=xs=>xs.length>3?xs.slice(0,3).join(", ")+` and ${xs.length-3} more`:xs.length>1?xs.slice(0,-1).join(", ")+" and "+xs[xs.length-1]:xs[0];
  const past=Object.keys(r0).filter(n=>n!==k&&r0[n]<a&&r1[n]&&r1[n]>b), by=Object.keys(r1).filter(n=>n!==k&&r1[n]<b&&r0[n]&&r0[n]>a),
    ins=Object.keys(r1).filter(n=>!r0[n]&&r1[n]<b).sort((x,y)=>r1[x]-r1[y]), out=Object.keys(r0).filter(n=>!r1[n]&&r0[n]<a);
  const up=[], dn=[];
  if(past.length)up.push(`up ${past.length} past ${L(past)}`);
  if(out.length)up.push(`up ${out.length} because ${L(out)} left the ${kp?"active players":"ranking"}`);
  if(ins.length)dn.push(`down ${ins.length} because ${L(ins.map(n=>`${n} entered the ranking at #${r1[n]}`))}`);
  if(by.length)dn.push(`down ${by.length}: passed by ${L(by)}`);
  const t=[...up,...dn].join(", "); return t?t[0].toUpperCase()+t.slice(1):""}
// a rank and how it moved in week w ("entered #15", "#31 → #32"), with the why and the players around them in the hover text
function skMove(pi,k,w,kp,sep){const a=skRankMap(pi,w-1,kp)[k], b=skRankMap(pi,w,kp)[k], ar=skAround(pi,k,w,kp); if(!b)return null;
  if(!a){const x=skAtE(pi,k,w-1), why=!x||x[2]<SKG_MIN?`reached ${SKG_MIN} games`:"came back among the active players";
    return `<small class="eloin" data-tip="${esc(`New to the ranking this week: ${why}, so ${k} comes in at #${b}\n\n${ar}`)}">entered #${b}</small>`}
  const why=skRankWhy(pi,k,w,kp,a,b), wt=why?why+"\n\n":"";
  if(a===b)return `<small data-tip="${esc(wt+ar)}">#${b}</small>`;
  return `<small class="${b<a?"up":"slip"}" data-tip="${esc(wt+ar)}">#${a}${sep}#${b}</small>`}
// the typical active player on a path: the median rating, every 2 weeks, of players with 10+ games who played it in the 52 weeks before
function skPool(pi){if(SK_POOL[pi])return SK_POOL[pi]; const P=tsBuildX()[pi], ev={};
  Object.entries(P).forEach(([n,r])=>(r.h||[]).forEach(e=>(ev[e[0]]=ev[e[0]]||[]).push([n,e[1],e[2]])));
  const ws=Object.keys(ev).map(Number).sort((a,b)=>a-b), st={}, out=[]; let i=0;
  if(ws.length)for(let w=ws[0];w<=skW();w++){while(i<ws.length&&ws[i]<=w){ev[ws[i]].forEach(([n,v,g])=>{st[n]=[v,g,ws[i]]}); i++}
    if((w-ws[0])%2)continue; const v=Object.values(st).filter(x=>x[1]>=SKG_MIN&&w-x[2]<52).map(x=>x[0]).sort((a,b)=>a-b); if(v.length>=5)out.push([w,v[v.length>>1]])}
  return SK_POOL[pi]=out}
function skPoolAt(pi,w){let v=null; for(const e of skPool(pi)){if(e[0]>w)break; v=e[1]} return v}
// profiles: rating, level, rank and the change over the last 10 weeks on each path (10+ games), with the players either side
function skProfile(n){const w=skW(), k=skKey(n), kp=skKeep(k), T=tsBuildX();
  const rows=[0,1,2].map(pi=>{const r=T[pi][k]; if(!r||r.g<SKG_MIN)return ""; const x=skAtE(pi,k,w); if(!x)return "";
    const tb=skTable(pi,w,kp), rk=tb.findIndex(z=>z[0]===k)+1, o=skAtE(pi,k,w-10), d=o?Math.round(x[1]-o[1]):0, t=rk&&rk<=3?" elo-t"+rk:"";
    const rr=rk?`<small data-tip="${esc(`#${rk} of ${tb.length} ${kp?"active players":"players (inactive, so ranked among everyone)"} · ${x[2]} games\n\n${skAround(pi,k,w,kp)}`)}">#${rk}</small>`:"";
    return `<li class="${t.trim()}" style="--pc:${PATH_C[pi]}"><span class="nwp">${PATHS[pi]}</span><b class="nwv" style="color:${eloBand(x[1],pi)[2]}" data-tip="${esc(skAround(pi,k,w,kp))}">${Math.round(x[1])}</b><span class="nwd" data-tip="${esc("Change over the last 10 weeks"+(()=>{const t=d>0?skWhy(pi,k,w-9,w):""; return t?"\n\n"+t:""})())}">${d>0?eloD(d):"–"}</span><span class="nwr">${eloBandTag(x[1],pi)}${rr}</span>${rk?skRivals(pi,k,w,kp):""}</li>`}).join("");
  return rows?`<div class="pcwide nwelo pelo"><div class="nwelo-h">Relative skill after Week ${w} <span class="elohelp" data-tip="${esc(SK_TIP)}">ⓘ</span> <span class="pelo-sub">▲ last 10 weeks</span></div><ul>${rows}</ul></div>`:""}
// a player's relative skill over time: one line per path, range buttons (all / last year / 6 months), path pills,
// weekly or a 4-week trend, the level bands behind, dotted lines for the typical player, and rank-change pills (B→I)
function skChart(n,opt){opt=opt||{}; const T=tsBuildX(), k=skKey(n), w1=skW(), rng=opt.r||"all", hid=opt.h||"", mode=opt.t==="t"?"t":"w", only=mode==="t";
  const all=[0,1,2].map(pi=>{const r=T[pi][k]; return r&&r.g>=SKG_MIN?(r.h||[]).filter(e=>e[0]<=w1):[]}); if(!all.some(s=>s.length>=2))return "";
  const first=Math.min(...all.filter(s=>s.length).map(s=>s[0][0]));
  const w0=Math.min(w1-1,rng==="1y"?Math.max(first,w1-52):rng==="6m"?Math.max(first,w1-26):first);
  const ser=all.map((s,pi)=>{if(hid.includes("LRB"[pi]))return []; const prev=s.filter(e=>e[0]<w0).pop(), pts=s.filter(e=>e[0]>=w0); return prev?[[w0,prev[1],prev[2]],...pts]:pts});
  const pools=[0,1,2].map(pi=>ser[pi].length?skPool(pi).filter(e=>e[0]>=w0&&e[0]<=w1):[]);
  const vals=[...ser.flat(),...pools.flat()].map(e=>e[1]); let lo=Math.min(...vals), hi=Math.max(...vals); lo=Math.max(0,Math.floor((lo-20)/100)*100); hi=Math.ceil((hi+20)/100)*100;
  const W=660,H=210,L=40,R=12,Tp=10,B=22, X=w=>L+(w-w0)/(w1-w0||1)*(W-L-R), Y=v=>Tp+(hi-v)/(hi-lo||1)*(H-Tp-B);
  let g=""; const step=hi-lo>800?200:100;
  for(let v=lo;v<=hi;v+=step)g+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#232a38"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end" font-size="10" fill="#8b93a7">${v}</text>`;
  const bp=(()=>{const v=[0,1,2].filter(pi=>ser[pi].length); return v.length===1?v[0]:-1})(); ELO_BANDS.forEach((b0,bi)=>{const b=[b0[0],b0[1],lvMix(bp,ELO_BANDS.length-1-bi)];const top=bi?ELO_BANDS[bi-1][0]:1e9, bot=b[0]; if(top<=lo||bot>=hi)return; const y1=Y(Math.min(hi,top)), y2=Y(Math.max(lo,bot));
    g+=`<rect x="${L}" y="${y1.toFixed(1)}" width="${W-L-R}" height="${(y2-y1).toFixed(1)}" fill="${b[2]}" opacity="${bi%2?.05:.09}"/>`+(y2-y1>=13?`<text x="${W-R-4}" y="${(y1+11).toFixed(1)}" text-anchor="end" font-size="9" font-weight="700" fill="${b[2]}" opacity=".85">${b[1]}</text>`:"")});
  let ly=null, lx=-99; for(let w=w0;w<=w1;w++){const y=yearOfWeek(w); if(y!==ly){if(w>w0&&X(w)-lx<34)g=g.replace(/<text[^>]*>\d{4}<\/text>$/,""); g+=`<line x1="${X(w)}" x2="${X(w)}" y1="${Tp}" y2="${H-B}" stroke="#1d2330"/><text x="${X(w)+3}" y="${H-6}" font-size="10" fill="#8b93a7">${y}</text>`; lx=X(w); ly=y}}
  const at=(pi,w)=>{let x=null; for(const e of all[pi]){if(e[0]<=w)x=e; else break} return x?x[1]:null};
  const avg=(pi,w)=>{const v=[0,1,2,3].map(d=>at(pi,w-d)).filter(v=>v!=null); return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  let rk=""; const rows=[]; (WR.ups||[]).filter(u=>String(u[0]).toLowerCase()===k.toLowerCase()&&u[4]>=w0&&u[4]<=w1&&!hid.includes("LRB"[u[1]])&&all[u[1]].length).sort((a,b)=>a[4]-b[4]||a[1]-b[1]).forEach(u=>{const yv=only?avg(u[1],u[4]):at(u[1],u[4]); if(yv==null)return;
    const xx=X(u[4]), c=ELO_C[u[1]], row=rows.findIndex(r=>xx-r>=32), ri=row<0?Math.min(rows.length,2):row; rows[ri]=xx; const py=Tp+ri*15;
    g+=`<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${py+13}" y2="${H-B}" stroke="${c}" stroke-opacity=".55" stroke-dasharray="3 3"/>`;
    rk+=`<rect x="${(xx-15).toFixed(1)}" y="${py}" width="30" height="13" rx="6.5" fill="${c}"/><text x="${xx.toFixed(1)}" y="${py+9.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#0d0f14">${u[2]}→${u[3]}</text><circle cx="${xx.toFixed(1)}" cy="${Y(yv).toFixed(1)}" r="4" fill="#0d0f14" stroke="${c}" stroke-width="2"/>`});
  const tr=only?ser.map((s,pi)=>s.length<2?"":`<polyline fill="none" stroke="${ELO_C[pi]}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" points="${s.map(e=>X(e[0]).toFixed(1)+","+Y(avg(pi,e[0])).toFixed(1)).join(" ")}"/><circle cx="${X(s[s.length-1][0]).toFixed(1)}" cy="${Y(avg(pi,s[s.length-1][0])).toFixed(1)}" r="3.5" fill="${ELO_C[pi]}"/>`).join(""):"";
  const lines=only?"":ser.map((s,pi)=>s.length?`<polyline fill="none" stroke="${ELO_C[pi]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${s.map(e=>X(e[0]).toFixed(1)+","+Y(e[1]).toFixed(1)).join(" ")}"/><circle cx="${X(s[s.length-1][0]).toFixed(1)}" cy="${Y(s[s.length-1][1]).toFixed(1)}" r="3.5" fill="${ELO_C[pi]}"/>`:"").join("");
  const leg=[0,1,2].filter(pi=>all[pi].length).map(pi=>`<button type="button" class="echp${hid.includes("LRB"[pi])?" off":""}" data-skc-p="${"LRB"[pi]}" style="--pc:${ELO_C[pi]}" title="Show just ${PATHS[pi]}, or add it to the paths shown">${PATHS[pi]}</button>`).join("");
  const rb=[["all","All"],["1y","Last year"],["6m","6 months"]].map(([v,t])=>`<button type="button" class="echr${rng===v?" on":""}" data-skc-r="${v}">${t}</button>`).join("");
  return `<div class="elochart skchart" data-n="${esc(k)}" data-r="${rng}" data-h="${hid}" data-t="${mode}" data-w0="${w0}" data-w1="${w1}"><div class="echhead"><h4>Relative skill over time</h4><span class="echleg">${leg}</span><span class="echrs">${rb}</span><span class="echts">${[["w","Weekly","The rating after each week"],["t","Trend","The 4-week average: smoother, shows the direction"]].map(([v,t,d])=>`<button type="button" class="echt${mode===v?" on":""}" data-skc-t="${v}" title="${d}">${t}</button>`).join("")}</span></div>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" data-skc="1">${g}${pools.map((s,pi)=>s.length>1?`<polyline fill="none" stroke="${ELO_C[pi]}" stroke-width="1.3" stroke-opacity=".5" stroke-dasharray="3 3" points="${s.map(e=>X(e[0]).toFixed(1)+","+Y(e[1]).toFixed(1)).join(" ")}"/>`:"").join("")}${tr}${lines}${rk}<line class="echx" x1="0" x2="0" y1="${Tp}" y2="${H-B}" stroke="#8b93a7" stroke-width="1" opacity="0"/></svg>
    <p class="echnote">Shaded bands: rating levels · dotted: the typical active player · colored pill: rank change${only?" · lines: 4-week average":""} · on each path with 10 or more games · hover or tap the chart for a week's ratings</p></div>`}
document.addEventListener("click",e=>{const b=e.target.closest(".skchart [data-skc-p],.skchart [data-skc-r],.skchart [data-skc-t]"); if(!b)return; e.stopPropagation();
  const c=b.closest(".skchart"); let r=c.dataset.r, h=c.dataset.h, t=c.dataset.t;
  if(b.dataset.skcR)r=b.dataset.skcR; else if(b.dataset.skcT)t=b.dataset.skcT; else h=chartPick(c,"skcP",b.dataset.skcP,h);
  c.outerHTML=skChart(c.dataset.n,{r,h,t})},true);
// hover (or tap): the week under the pointer and each shown path's rating then
function skChartTip(e){const sv=e.target.closest(".skchart svg[data-skc]"); if(!sv)return; const c=sv.closest(".skchart"), rc=sv.getBoundingClientRect(), T=tsBuildX();
  const w0=+c.dataset.w0, w1=+c.dataset.w1, k=c.dataset.n, f=(e.clientX-rc.left)/rc.width, W=660, L=40, R=12;
  const fx=Math.max(0,Math.min(1,(f*W-L)/(W-L-R))), w=Math.round(w0+fx*(w1-w0));
  const rows=[0,1,2].filter(pi=>!c.dataset.h.includes("LRB"[pi])).map(pi=>{const r=T[pi][k], h=r&&r.g>=SKG_MIN?r.h:null; if(!h)return null; const i=h.findIndex(x=>x[0]>w), j=(i<0?h.length:i)-1; if(j<0)return null;
    const cur=h[j], played=cur[0]===w, d=played?Math.round(cur[1]-(j>0?h[j-1][1]:skStart())):0, tp=skPoolAt(pi,w);
    if(c.dataset.t==="t"){const v=[0,1,2,3].map(dd=>{const q=h.filter(x=>x[0]<=w-dd).pop(); return q?q[1]:null}).filter(v=>v!=null); return `${PATHS[pi]} ${Math.round(v.reduce((a,b)=>a+b,0)/v.length)} (4-week avg)${tp!=null?` · typical ${Math.round(tp)}`:""}`}
    return `${PATHS[pi]} ${Math.round(cur[1])}${played&&d>0?` ▲${d}`:""} · ${eloBand(cur[1],pi)[1]}${tp!=null?` · typical ${Math.round(tp)}`:""}`}).filter(Boolean);
  const ln=sv.querySelector(".echx"), xx=L+fx*(W-L-R); ln.setAttribute("x1",xx); ln.setAttribute("x2",xx); ln.setAttribute("opacity",".5");
  const ups=(WR.ups||[]).filter(u=>Math.abs(u[4]-w)<=1&&String(u[0]).toLowerCase()===k.toLowerCase()&&!c.dataset.h.includes("LRB"[u[1]])).map(u=>`Rank ${LVI.indexOf(u[3])>LVI.indexOf(u[2])?"up":"down"} on ${PATHS[u[1]]} (Week ${u[4]}): ${TIER_NAME[u[2]]||u[2]} → ${TIER_NAME[u[3]]||u[3]}`);
  tip.textContent=`Week ${w}${rows.length?"\n"+rows.join("\n"):""}${ups.length?"\n\n"+ups.join("\n"):""}`; tip.hidden=false; placeTip(e.clientX,e.clientY)}
document.addEventListener("mousemove",e=>{if(e.target.closest(".skchart svg[data-skc]"))skChartTip(e); else document.querySelectorAll(".skchart .echx[opacity='.5']").forEach(l=>l.setAttribute("opacity","0"))});
document.addEventListener("click",e=>{if(e.target.closest(".skchart svg[data-skc]"))skChartTip(e)});
var TS_AT=null;   // Skill tab: the week the slider shows (null: now)
function renderSkill(){const R0=tsBuildX()[tsPath], el=$("ts-body"); if(!el)return;
  $("ts-about").innerHTML=TS_ABOUT;
  // the slider under the about text: the ranking as it stood at the end of any week
  const WS=[...new Set(Object.values(tsBuildX()).flatMap(P=>Object.values(P).flatMap(r=>(r.h||[]).map(x=>x[0]))))].sort((a,b)=>a-b), wMax=WS[WS.length-1]||0, wMin=WS[0]||0;
  const at=TS_AT&&TS_AT>=wMin&&TS_AT<wMax?TS_AT:null;
  {const box=$("ts-wk"); if(box){const dt=w=>{const x=WEEKS.find(y=>y[0]===w); return x?" · "+fmt(x[1]):""};
    if(!box.querySelector("input"))box.innerHTML=`<input type="range" id="ts-wkr" min="${wMin}" max="${wMax}" step="1" aria-label="Week shown"><div class="tswkl"><span id="ts-wkt"></span><button type="button" class="clear" id="ts-wknow" hidden>Show now</button></div>`;
    const inp=box.querySelector("input"); inp.min=wMin; inp.max=wMax; if(document.activeElement!==inp)inp.value=at||wMax;
    $("ts-wkt").innerHTML=at?`<b>After Week ${at}</b>${dt(at)}`:`Now · after Week ${wMax}${dt(wMax)}`; $("ts-wknow").hidden=!at;
    inp.style.setProperty("--p",((at||wMax)-wMin)/Math.max(1,wMax-wMin)*100+"%")}}
  // at a past week: each player's rating after their last week up to then (games and wins to then too)
  const R=!at?R0:Object.fromEntries(Object.entries(R0).map(([n,r])=>{const h=(r.h||[]).filter(x=>x[0]<=at); if(!h.length)return null; const z=h[h.length-1];
    return [n,{...r,h,g:z[2],w:z[3]||0,last:z[0],skAt:z[1]}]}).filter(Boolean));
  const actAt=n=>!at?isActivePlayer(n):R[n].last>at-ACTIVE_PLAYER_WINDOW;
  // the title in the shown path's level colors, white (Bedroom Player) through to Legend
  try{const t=document.querySelector(".tshead .lvtitle"); if(t)t.style.backgroundImage=`linear-gradient(90deg,${ELO_BANDS.map((b,i)=>lvMix(tsPath,i)).join(",")})`}catch(e){}
  const rows=Object.entries(R).filter(([n,r])=>r.g>=10&&(!activeOnly||actAt(n))).map(([n,r])=>({n,...r,sk:at?r.skAt:tsShow(r.mu-3*r.sig)})).sort((a,b)=>b.sk-a.sk);
  $("ts-sub").textContent=`${PATHS[tsPath]} · ${rows.length} player${rows.length===1?"":"s"}${activeOnly?` who played in the last ${ACTIVE_PLAYER_WINDOW} weeks${at?` up to Week ${at}`:""}`:""} · 10 or more games`;
  document.querySelectorAll("#tspath [data-tsp]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.tsp===tsPath));
  el.innerHTML=`<section class="panel tspanel" style="--pc:${PATH_C[tsPath]}"><table class="tstab"><thead><tr><th>#</th><th>Player</th><th data-tip="μ − 3σ: the careful estimate the list is sorted by (hover a number for its μ ± σ)">Skill</th><th data-tip="The level for that rating, from lowest to highest: Bedroom Player, Busker, Open Mic, Opening Act, Session Player, Headliner, Arena Act, Superstar, Legend">Level</th><th data-tip="Challenges played on this path">Games</th><th data-tip="Challenges won (first place, ties included)">Wins</th><th>Last played</th><th data-tip="The last year's skill">Trend</th></tr></thead>
    <tbody>${rows.map((r,i)=>`<tr><td class="dim">${i+1}</td><td><span class="pname" data-player="${esc(r.n)}"${(()=>{const P=byName[twCanon(lvKey(r.n))]||byName[r.n], c=P?String(P[8]||"").charAt(tsPath).toUpperCase():""; return TIER_C[c]?` style="color:${TIER_C[c]}"`:""})()}>${esc(r.n)}</span></td><td><b style="color:${eloBand(r.sk,tsPath)[2]};cursor:help" data-tip="${esc(at?`${eloBandTip(r.sk)}\n\nAfter Week ${at}`:`${eloBandTip(r.sk)}\n\nμ ± σ: ${Math.round(tsShow(r.mu))} ± ${Math.round(TS_ELO*r.sig)}\nμ: the estimated skill · σ: how unsure it still is${(()=>{const t=skAround(tsPath,r.n,skW(),activeOnly?isActivePlayer:null); return t?"\n\n"+t:""})()}`)}">${Math.round(r.sk)}</b></td><td>${eloBandTag(r.sk,tsPath)}</td><td>${r.g}</td><td>${r.w}</td><td class="dim">Wk ${r.last}</td><td class="tssp">${skSpark(r,at)}</td></tr>`).join("")}</tbody></table>
    ${rows.length?"":`<p class="dim">No players yet.</p>`}</section>`;
  if(!$("sk-scale")){const d=document.createElement("div"); d.id="sk-scale"; d.innerHTML=skScaleHtml(); el.after(d); const b=d.querySelector(".skscale"); skTrackMove(b,TW_MAX)}
  try{plHl()}catch(e){}}
document.addEventListener("click",e=>{const p=e.target.closest("[data-tsp]"); if(!p)return; tsPath=+p.dataset.tsp; renderSkill()});
document.addEventListener("input",e=>{if(e.target.id!=="ts-wkr")return; const v=+e.target.value; TS_AT=v>=+e.target.max?null:v; renderSkill()});
document.addEventListener("click",e=>{if(!e.target.closest("#ts-wknow"))return; TS_AT=null; renderSkill()});
const TS_ABOUT=`Skill rates everyone with a free-for-all model: every challenge is one game, and everyone who played it is ranked by accuracy, then streak, then score (all 100% scores tie). Each player has an estimated skill (μ) and how unsure that estimate still is (σ). It also counts <b>time</b>, so the longer someone has been away the less sure their rating is and the faster it moves when they're back, and <b>how much you won by</b>, so beating everyone by a wide accuracy margin counts for more than a close win. The list is sorted by <b>μ − 3σ</b>, a careful estimate that rises as you play more and win, shown on a chess-style scale, where a 400-point gap means about 10-to-1 odds: a new player starts at about 325 and an average player whose rating has settled is around 1500. Each path has its own ratings. Its settings were picked by testing on past weeks: on Weeks 641–680, which weren't used to pick them, it predicts the winner of a head-to-head 77.6% of the time.`;
function renderLevel(){
  if(!LEVEL||!LEVEL.paths){$("lv-body").innerHTML=`<div class="empty">The PlayerLevel tab wasn't found in the sheet.</div>`; return}
  const D=lvCur(), years=D.years||[], sheetEnd=LEVEL.last||0, newer=sheetEnd<DATA_WEEK;
  const wk=`<span class="rkweeks${lvLive?" live":""}" role="button" tabindex="0" data-lvlive="1" data-tip="${lvLive?`“Now” and “Last 6 months” worked out by the site from the scoreboards up to Week ${DATA_WEEK} (each week's best card: song rating × accuracy, the average without the lowest and highest week, 3+ scores needed). Rodman’s own levels may differ a little. Click for Rodman’s levels (to Week ${sheetEnd})`:`Rodman’s levels from his PlayerLevel tab (to Week ${sheetEnd}). Click for levels the site works out up to Week ${DATA_WEEK}`}"><small>Weeks</small><b>${D.last-11}</b><i>–</i><b>${D.last}</b><em>${lvLive?"Latest":"Rodman's"}</em></span> <span class="dim">${lvLive?"worked out by the site · may differ from Rodman’s · tap for his":newer?`tap to see the latest weeks (to Week ${DATA_WEEK}), newer than Rodman’s`:"tap to see the site’s own numbers (the same weeks right now)"}</span><br>`;
  $("lv-sub").innerHTML=wk+`${lvLive?"Player levels worked out by the site the way Rodman’s are":"Rodman’s XP levels from the championship sheet"}: a number for how hard the songs you play are and how well you play them.<br>Roughly <b>song rating × accuracy</b>: an XP of <b>70</b> is like scoring 100% on songs rated 7, or 93% on 7.5s. Each week counts your best card, and the average leaves out your best and worst week, so one lucky week or one bad rating doesn't swing it. <span class="dim">“Last 6 months” needs 3+ score entries in those 26 weeks (to Week ${D.last||"?"}); each year needs 5+ entries that year.</span>${(()=>{const M=lvLive&&lvMatch(); return M?`<span class="dim">Checked against Rodman’s levels for Weeks ${M.end-11}–${M.end}: ${M.w1} of ${M.n} players’ “Now” levels are within 1 point of his (${Math.round(M.w1/M.n*100)}%), ${M.band} of ${M.n} are in the same band (${Math.round(M.band/M.n*100)}%), and they differ by ${M.avg.toFixed(1)} points on average.</span>`:""})()}<br><span class="lvnolin">Remember, progress isn’t linear! 🌱</span>`;
  $("lv-bands").innerHTML=LV_BANDS.slice().reverse().map(([min,k,name],i,a)=>`<span class="lvband" style="--tc:${TIER_C[k]}"><b>${name}</b> ${i===a.length-1?`${min}+`:`${min}–${a[i+1][0]-1}`}</span>`).join("");
  if(!lvYear||!years.includes(+lvYear))lvYear=String(years[0]);
  $("lvyear").innerHTML=years.map(y=>`<option value="${y}"${String(y)===lvYear?" selected":""}>${lvYl(y)}</option>`).join("");
  $("lvyrl").hidden=lvMode!=="year";
  document.querySelectorAll("#lvmode button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.lvm===lvMode));
  const val=p=>lvMode==="now"?p.xp:lvMode==="m6"?p.m6:p.y[lvYear];
  const what=lvMode==="now"?"now":lvMode==="m6"?"over the last 6 months":`in ${lvYl(lvYear)}`;
  // the slider over the three tables (Last 6 months): the levels as they were after any week (Biggest climbers follows it too)
  const lvW=lvWeekSlider(), DD=lvW.at?lvCalcAtC(lvW.at):D, yAt=lvW.at?lvYearOf(lvW.at):0, ys=lvW.at?years.filter(y=>+y<yAt):years;
  const what2=lvW.at?`over the 6 months to Week ${lvW.at}`:what;
  try{lvExtra(val,what,years,DD)}catch(e){console.error(e)}
  $("lv-body").innerHTML=DD.paths.map((L,pi)=>{const rows=L.filter(p=>val(p)).sort((a,b)=>val(b)-val(a)); const max=Math.max(90,...rows.map(val));
    let rk=0; const body=rows.map((p,i)=>{const v=val(p); if(i===0||v<val(rows[i-1]))rk=i+1; const b=lvBand(v), tr=lvMode==="now"&&p.m6?v-p.m6:null;
      return `<li class="${rk<=3?"p"+rk:""}" data-tip="${esc(lvTip(p,ys))}"><span class="rr">${rk}</span><span class="nm" data-player="${esc(p.n)}">${esc(p.n)}</span><span class="lvbar" style="--tc:${TIER_C[b[1]]}"><i style="width:${(v/max*100).toFixed(1)}%"></i></span><b class="lvv" style="color:${TIER_C[b[1]]}">${v.toFixed(1)}</b><span class="lvtr ${tr==null||Math.abs(tr)<.5?"":tr>0?"up":"down"}">${tr==null||Math.abs(tr)<.5?"":tr>0?"▲":"▼"}</span><span class="lvspw" style="color:${TIER_C[b[1]]}">${lvSpark(p,ys)}</span></li>`}).join("");
    return `<section class="panel rkpath" style="--pc:${PATH_C[pi]}"><div class="panel-head"><h2>${PATHS[pi]}</h2><span class="sub">${rows.length} player${rows.length===1?"":"s"} ${what2}</span></div>${rows.length?`<ol class="lvlist">${body}</ol>`:`<div class="empty">Nobody ${what2}</div>`}</section>`}).join("");
  if(lvMode==="year"&&lvIsEst(lvYear))$("lv-body").insertAdjacentHTML("afterbegin",`<p class="lvestn">${lvAst()} <span data-tip="${esc("* "+LV_EST_NOTE)}">${esc(LV_EST_SHORT)}</span></p>`);
  try{const h=levelScaleSection(); $("lv-scale").innerHTML=h; $("lv-scale").hidden=!h}catch(e){console.error(e)}
  lvHl();
}
function lvHl(){try{plHl()}catch(e){console.error(e)}}
