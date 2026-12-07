// NEW PLAYER on a player's first week in the championship; RETURNING on the week they come back from a break; FIRST LEAD / RHYTHM / BASS in a later week, on the first
// week they post a score on that path
let SB_FIRSTP=null;
function firstTag(n,p,w){try{const I=sbIx(), k=String(n).toLowerCase(), ws=I.wk[k]; if(!ws||!ws.length)return "";
  if(ws[0]===w)return `<span class="rkup rknew" data-tip="${esc(n)}'s first week in the championship">NEW PLAYER</span>`;
  // RETURNING: back this week after missing at least the week before
  try{const prev=twPlayed(n,w-1)?null:twLastBefore(n,w); if(prev){const away=w-prev-1; return `<span class="rkup rknew" data-tip="${esc(n)} is back after ${away} week${away===1?"":"s"} away (last played Week ${prev})">RETURNING</span>`}}catch(e){}   // (the same test as This Week's Back from a break)
  if(!SB_FIRSTP){SB_FIRSTP={}; Object.entries(I.ent).forEach(([kk,L])=>L.forEach(x=>{const q=kk+"|"+x.c[0]; if(!(SB_FIRSTP[q]<=x.w))SB_FIRSTP[q]=x.w}))}
  return SB_FIRSTP[k+"|"+p]===w?`<span class="rkup rkfirst" data-tip="${esc(n)}'s first ${PATHS[p]} score in the championship">FIRST ${PATHS[p].toUpperCase()}</span>`:""}catch(e){return ""}}
const RU_KEY=new Set(WR.ups.filter(isUp).map(([n,p,a,b,w])=>`${w}|${n}|${p}|${b}`));
try{const r=localStorage.getItem("rsc-wpath");if(r!==null&&["0","1","2"].includes(r))wPath=+r}catch(e){}
later(["winners","players"],()=>{renderWinners(); if(window.__twReady)try{renderEloBox()}catch(e){console.error(e)}}); setTimeout(()=>{try{renderEloBox()}catch(e){console.error(e)}},0);
function setActiveOnly(v){
  activeOnly=v; try{localStorage.setItem("rsc-activeonly2",v?"1":"0")}catch(e){} document.body.classList.toggle("aonly",!!v);
  document.querySelectorAll("#pfilter button").forEach(b=>b.setAttribute("aria-pressed",(b.dataset.af==="1")===activeOnly));
  computeRecords(); renderRecords(); renderWinners(); renderHostPodium(); renderLB(); renderUpcoming();
  try{renderEloBox()}catch(e){console.error(e)}
  try{if(!$("view-skill").hidden)renderSkill()}catch(e){console.error(e)}
  ["win","player","host"].forEach(k=>{if(typeof ML!=="undefined"&&ML[k]&&ML[k].done)mlRender(k)});
}
$("pfilter").addEventListener("click",e=>{const b=e.target.closest("button[data-af]");if(b)setActiveOnly(b.dataset.af==="1")});
document.querySelectorAll("#pfilter button").forEach(b=>b.setAttribute("aria-pressed",(b.dataset.af==="1")===activeOnly));
$("view-winners").addEventListener("click",e=>{
  const pb=e.target.closest("[data-profile]");
  if(pb){const n=pb.dataset.profile;if(byName[n]){showView("players");showPlayer(n);$("pcard").closest("section").scrollIntoView({block:"start"})}return}
  const el=e.target.closest("[data-player]"); if(!el||el.closest("#wcard"))return;
  wPicked=true; showWinner(el.dataset.player); markHot(); $("wcard").closest("section").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
});
$("view-winners").addEventListener("mousemove",e=>{if(e.target.closest("#wcard"))return;const p=e.target.closest("[data-tip]");if(!p){tip.hidden=true;return}tip.textContent=p.dataset.tip;tip.hidden=false;placeTip(e.clientX,e.clientY)});
$("view-winners").addEventListener("mouseleave",()=>tip.hidden=true);

later("hosting",()=>{fillYears(); renderNow(); renderHostPodium(); renderUpcoming(); if(!HOST_YR0){HOST_YR0=1; const y=($("hostyear").options[1]||{}).value; if(y){$("hostyear").value=y; setTimeout(()=>setHostYear(y),0)}}});   // (after the page has finished setting up, for a page opened at #hosts)   // Hosts starts on the current year
later("players",renderRecords);
var LOOKUP_DEF={p:RECORDS["Most weeks played"][0][0]};   // the lookups' starting picks (switched to your own once you're logged in)
later("players",()=>showPlayer(LOOKUP_DEF.p));
try{const s=localStorage.getItem("rsc-host"); if(s&&(hosts[s]||CATS[s])){selHost=s;$("filterbar").hidden=false;$("fhost").textContent=CATS[s]||s}}catch(e){}
later("hosting",()=>{renderLB(); renderTL(); renderLog(); renderUpcoming()});
// ---------- scoreboard ----------
const SB_WEEKS=Object.keys(SB.weeks).map(Number).sort((a,b)=>b-a);
let sbWeek=SB.weeks[cur[0]]?cur[0]:SB_WEEKS.find(w=>w<=cur[0])||SB_WEEKS[0], sbPath=0, sbFind="", sbWant3=false;
const SB_HOME=sbWeek; // "this week" on the Scoreboard (a later week on the sheet is a preview of next week)
const SB_CYC=["","B","I","A","M","G"]; let sbLv=["","",""]; // level shown per path; "" = all cards
const cardLv=l=>/god/i.test(l)?"G":/master/i.test(l)?"M":/^adv/i.test(l)?"A":/^int/i.test(l)?"I":/begin/i.test(l)?"B":"";
const LV_NAME={...TIER_NAME,G:"God of…"};
const tierColor=l=>/god/i.test(l)?"var(--t-god)":/master/i.test(l)?"var(--t-mas)":/adv/i.test(l)?"var(--t-adv)":/inter|int\//i.test(l)?"var(--t-int)":/begin/i.test(l)?"var(--t-beg)":"var(--s-orange)";
const fmtNum=v=>v==null?"":v.toLocaleString("en-US");
// New scores on the Scoreboard: a score that appeared (or improved) since your last visit, or in the last 24 hours on a first
// visit, gets a NEW (or ▲) tag. The times come from the week log the site keeps from one update to the next.
// "Your last visit" is when the page you last opened was built, not when you opened it: a browser can show a cached page
// for a few minutes, and opening one mustn't count as having seen scores that weren't on it yet.
var SB_SEEN=(()=>{let prev=null; try{prev=localStorage.getItem("rsc-seen")}catch(e){} const now=Date.now(), built=Date.parse("__BUILT_ISO__")||now;
  const t=prev&&+prev<now?+prev:now-864e5;
  try{localStorage.setItem("rsc-seen",String(Math.max(prev&&+prev<now?+prev:0,built)))}catch(e){}
  return {t,first:!prev}})();
// the players list in a hover, with colors: green = starting a new streak (didn't play the week before), then in red
// the week before's players who haven't played this week (yet). intro: plain text above it.
function plColorTip(w,names,live,intro){const abc=xs=>[...xs].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"}));
  // twNames is set further down the page: when the Scoreboard is drawn before that (a link or reload straight to
  // #scoreboard/681), leave the colored list out for now; it's drawn again once everything has loaded
  try{twNames}catch(e){return ""}
  const prevL=w>PRES_START?twNames(w-1):[], prevK=new Set(prevL.map(x=>x.toLowerCase())), curK=new Set(names.map(x=>x.toLowerCase())), gone=abc(prevL.filter(x=>!curK.has(x.toLowerCase())));
  if(!names.length&&!gone.length)return "";
  return `${intro?esc(intro).replace(/\n/g,"<br>")+"<br><br>":""}${names.length?`<b>Players${live?" so far":""}:</b><br>${abc(names).map(x=>prevK.has(x.toLowerCase())?esc(x):`<span class="tipnew">${esc(x)}</span>`).join(", ")}`:""}${gone.length?`${names.length?"<br><br>":""}<b>Players last week but not ${live?"yet ":""}this week:</b><br><span class="tipgone">${gone.map(esc).join(", ")}</span>`:""}`}
function sbAgo(ms){const m=Math.round((Date.now()-ms)/6e4); return m<60?`${Math.max(1,m)} min ago`:m<1440?`${Math.round(m/60)} h ago`:`${Math.round(m/1440)} day${Math.round(m/1440)===1?"":"s"} ago`}
// Click a score: the player's earlier tries at this challenge. This week: their first score if they've since improved
// (from the site's update log); earlier weeks: every time the same song and arrangement was played, newest first.
function sbAttempts(w,p,slot,n){const card=(SB.weeks[w]||[]).find(c=>c[0]===p&&c[1]===slot); if(!card)return "";
  const k=n.toLowerCase(), L=[`${n} · ${PATHS[p]} ${card[2]}`, card[3]||""];
  const r=typeof WEEKLOG!=="undefined"&&WEEKLOG[w]&&WEEKLOG[w].rec&&WEEKLOG[w].rec[`${p}|${slot}|${n}`];
  const cur=card[6].find(e=>pvName(e).toLowerCase()===k);
  L.push("", `This week: ${cur?`${cur[1]}% · streak ${cur[2]??"–"}${cur[3]!=null&&cur[3]!==""?` · ${fmtNum(cur[3])}`:""}`:"–"}`);
  if(r&&(r[0][0]!==r[1][0]||r[0][1]!==r[1][1]))L.push(`  first posted: ${r[0][0]}% · streak ${r[0][1]} (${sbAgo(Date.parse(r[0][3]))})`);
  const past=pastPlays(w,p,slot,card[3]).map(x=>{const e=x.c[6].find(e=>pvName(e).toLowerCase()===k); return e?{w:x.w,c:x.c,e}:null}).filter(Boolean);
  if(past.length){L.push("","Earlier weeks:"); past.slice(0,12).forEach(x=>L.push(`  Week ${x.w} (${x.c[2]}): ${x.e[1]}% · streak ${x.e[2]??"–"}${x.e[3]!=null&&x.e[3]!==""?` · ${fmtNum(x.e[3])}`:""}`)); if(past.length>12)L.push(`  … and ${past.length-12} more`)}
  else L.push("","No earlier weeks with this song" + (card[3]?"":"") );
  return L.join("\n")}
function sbNewMark(w,p,slot,n){const W=typeof WEEKLOG!=="undefined"&&WEEKLOG[w]; if(!W||!W.rec)return ""; const r=W.rec[`${p}|${slot}|${n}`]; if(!r)return "";
  const t1=Date.parse(r[1][3]), t0=Date.parse(r[0][3]), since=SB_SEEN.first?"in the last 24 hours":"since your last visit";
  if(t0>SB_SEEN.t)return `<span class="sbnew" data-tip="New on the board ${since} (${sbAgo(t1)})" aria-label="New"><i></i></span>`;
  // (the log also updates when only the place changes, so it counts as improved only if the % or streak went up)
  if(!(t1>SB_SEEN.t)||(r[0][0]===r[1][0]&&r[0][1]===r[1][1]))return "";
  return `<span class="sbnew up" data-tip="Improved ${since} (${sbAgo(t1)}): ${r[0][0]}% → ${r[1][0]}%${r[0][1]!==r[1][1]?`, streak ${r[0][1]} → ${r[1][1]}`:""}">▲</span>`}
// Scoreboard: Your week, only on the current week and for a player with an approved claim (like on This Week)
function sbYwShow(){try{const b=$("sbyw"); if(b)b.hidden=!(sbWeek===SB_HOME&&ACCT.claim&&ACCT.claim.status==="approved")}catch(e){}
  // and Forum post: that week's forum post, once it's been added
  try{const f=$("sbforum"), r=typeof WPOSTS!=="undefined"&&WPOSTS[sbWeek]; if(f){f.hidden=!r; if(r){f.href=r.url; f.title=`Opens Week ${sbWeek}'s forum post on CustomsForge`}}}catch(e){}}
function sbRender(){
  const ch=SB.weeks[sbWeek]||[], wk=WEEKS[sbWeek-1];
  $("sbweek").value=sbWeek;
  $("sbprev").disabled=sbWeek===SB_WEEKS[SB_WEEKS.length-1];
  $("sbnext").disabled=sbWeek===SB_WEEKS[0];
  $("sblatest").hidden=sbWeek===SB_HOME;
  {const twMax=Math.max(DATA_WEEK,cur[0]), twNext=SB.weeks[twMax+1]&&SB.weeks[twMax+1].length?twMax+1:null; // (TW_MIN/TW_MAX aren't defined yet on first render)
   const ok=(sbWeek>=3&&sbWeek<=twMax)||sbWeek===twNext; $("sbtw").hidden=!ok; $("sbtw").title=`Open week ${sbWeek} on the This Week page`; $("sbtw").textContent="This week ›"} sbYwShow(); $("sblatest").textContent=`Back to this week (${SB_HOME}) ›`;
  const sbLive=sbWeek>DATA_WEEK&&sbWeek===cur[0];
  const sbNext=sbWeek>cur[0];
  $("sbmeta").innerHTML=`<div>${(wk?`${fmt(wk[1])}${wk[2]&&wk[2]!==LOST?` · hosted by <b>${esc(wk[2])}</b>`:""}`:"")}${sbLive&&typeof closeFor==="function"&&closeFor(sbWeek)?` · ${cdChip(sbWeek)}`:""}</div><div class="sbstat">${(sbNext?'<span class="pill nextwk" style="width:auto" data-tip="Next week: scores can be posted already. It becomes the current week, and this week&#39;s winners are decided, at 9 pm CET (Central European time) on its start Saturday">UPCOMING</span> ':sbLive?'<span class="pill new" style="width:auto">IN PROGRESS</span> ':'<span class="pill done" style="width:auto">CONCLUDED</span> ')}</div>`;
  $("sbseg").innerHTML=["Lead","Rhythm","Bass"].map((k,i)=>{const t=sbLv[i], on=i===sbPath, nx=SB_CYC[(SB_CYC.indexOf(t)+1)%SB_CYC.length];
    return `<button type="button" class="tier" data-path="${i}" aria-pressed="${on}" style="--pc:${PATH_C[i]};--tc:${t?(TIER_C[t]||"var(--s-red)"):"var(--fg)"}" title="${on?`${k}: showing ${t?LV_NAME[t]:"all levels"} · click for ${nx?LV_NAME[nx]:"all levels"}`:`Show ${k}`}"><small>${k}</small><b>${t||"All"}</b><i>${t?LV_NAME[t]:"all levels"}</i></button>`}).join("");
  // "Your cards": every card where the highlighted player (or you, when logged in) is ranked in their own class, Lead, Rhythm and Bass together
  const mineWho=(sbFind||myPlayer()||"").toLowerCase();
  // Your cards was open last time but the login hasn't loaded yet: show Lead for now and go back to Your cards once it has
  if(sbPath===3&&!mineWho){sbPath=0; sbWant3=true} else if(sbWant3&&mineWho){sbPath=3; sbWant3=false}
  $("sbseg").insertAdjacentHTML("afterbegin",mineWho?`<button type="button" class="tier mine" data-path="3" aria-pressed="${sbPath===3}" style="--pc:var(--s-yellow);--tc:var(--fg)" title="All of ${esc(sbFind||myPlayer())}'s ranked cards this week (their own class on Lead, Rhythm and Bass) in one place"><small>Your cards</small><b aria-hidden="true">👤</b><i>L · R · B</i></button>`:"");
  // "All cards": every card this week, Lead, Rhythm and Bass side by side
  $("sbseg").insertAdjacentHTML("beforeend",`<button type="button" class="tier allc" data-path="4" aria-pressed="${sbPath===4}" style="--pc:var(--accent);--tc:var(--fg)" title="Every card this week, Lead, Rhythm and Bass side by side"><small>All cards</small><b>All</b><i>L · R · B</i></button>`);
  const all=ch.flatMap(c=>c[6]), players=new Set(all.map(e=>SB.names[e[0]].replace(/[*~]+$/,"")));
  const pathEnts=ch.filter(c=>c[0]===sbPath).flatMap(c=>c[6]);
  // players this week = posted a score this week (as on the Players page chart); competing = everyone on the board,
  // which also counts God challenge scores carried over from earlier weeks of the run
  const posted=new Set(twEntries(sbWeek).map(x=>x.n)), carried=players.size-posted.size;
  const compTip=`Everyone on this week's scoreboard, including ${carried} player${carried===1?"":"s"} whose only entries are God challenge scores posted in an earlier week of the run (a God challenge runs for several weeks and keeps its scores)`;
  const postTip=`Players who posted a score this week. This is the number on the Players page chart; God challenge scores carried over from earlier weeks of the run don't count`;
  // hover lists, like on This Week: the players, and entries per player for all paths / this path
  const abc=xs=>[...xs].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"}));
  const nm=e=>SB.names[e[0]].replace(/[*~]+$/,"");
  const perList=es=>{const m={}; es.forEach(e=>{const n=nm(e); m[n]=(m[n]||0)+1}); return Object.entries(m).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],undefined,{sensitivity:"base"})).map(([n,k])=>`${n} (${k})`).join(", ")};
  const carriedOnly=abc([...players].filter(n=>!posted.has(twCanon(n))&&!posted.has(n)));
  const pathName=["Lead","Rhythm","Bass","All paths"][sbPath];
  const compTipL=compTip+`\n\nPlayers:\n${abc(players).join(", ")}${carriedOnly.length?`\n\nOnly carried-over God scores:\n${carriedOnly.join(", ")}`:""}`;
  const postTipL=postTip+`\n\nPlayers:\n${abc(posted).join(", ")}`;
  const plainTip=players.size?`Players:\n${abc(players).join(", ")}`:"";
  const allTip=all.length?`Entries per player, all paths:\n${perList(all)}`:"";
  const pathTip=pathEnts.length?`${pathName} entries per player:\n${perList(pathEnts)}`:"";
  // TW_LIVE is set further down the page: a link straight to the Scoreboard (#scoreboard/681) draws it before that, so
  // don't let it stop the page (it's drawn again once everything has loaded)
  let liveSb=false; try{liveSb=sbWeek===TW_LIVE}catch(e){}
  const postH=plColorTip(sbWeek,abc(posted),liveSb,postTip), plainH=plColorTip(sbWeek,abc(players),liveSb,"");
  $("sbstats").innerHTML=(carried>0?`<span data-tip="${esc(compTipL)}"><b>${players.size}</b> players competing</span><span data-tip="${esc(postTipL)}" data-tiph="${esc(postH)}"><b>${posted.size}</b> players this week</span>`:`<span data-tip="${esc(plainTip)}" data-tiph="${esc(plainH)}"><b>${players.size}</b> players this week</span>`)+`<span data-tip="${esc(allTip)}"><b>${all.length}</b> entries in all paths</span>${sbPath<3?`<span data-tip="${esc(pathTip)}"><b>${pathEnts.length}</b> ${["lead","rhythm","bass"][sbPath]} entries</span>`:""}`;
  // Your cards: the cards you're ranked on, plus every card in your own class on each path (from the player list), played or not yet
  const myTiers=sbPath===3?String(((PLAYERS.find(P=>P[0].toLowerCase()===mineWho)||[])[8])||PL_NEW[Object.keys(PL_NEW).find(k=>k.toLowerCase()===mineWho)]||"").toUpperCase():"";
  const cards=sbPath===3?ch.filter(c=>cardLv(c[2])!=="G"&&(cardLv(c[2])===myTiers.charAt(c[0])||c[6].some(e=>{const r=SB.names[e[0]]; return r.replace(/[*~]+$/,"").toLowerCase()===mineWho&&!r.includes("*")}))).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
    :sbPath===4?ch.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1])
    :ch.filter(c=>c[0]===sbPath&&(!sbLv[sbPath]||cardLv(c[2])===sbLv[sbPath]));
  const findLc=sbPath===3&&!sbFind?mineWho:sbFind.toLowerCase();
  // "Highlight a player" only suggests players on the cards being shown (this week, path and level)
  // (a plain dropdown so it works on iPhone Safari, which doesn't show datalist suggestions)
  {const names=[...new Set(cards.flatMap(c=>c[6].map(e=>SB.names[e[0]].replace(/[*~]+$/,""))))].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"}));
   const hit=names.find(n=>n.toLowerCase()===findLc);
   $("sbfind").innerHTML=`<option value="">${names.length?"Highlight a player":"No players here"}</option>`+(sbFind&&!hit?`<option value="${esc(sbFind)}">${esc(sbFind)} ${(()=>{const k=sbFind.toLowerCase(); return cards.some(c=>pastPlays(sbWeek,c[0],c[1],c[3]).some(x=>x.c[6].some(e=>pvName(e).toLowerCase()===k)))?"(only in past weeks below)":"(not on these cards)"})()}</option>`:"")+names.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join("");
   $("sbfind").value=hit||sbFind;}
  {const me=myPlayer(), b=$("sbme"); b.hidden=!me; if(me){const on=sbFind.toLowerCase()===me.toLowerCase(); b.setAttribute("aria-pressed",on); b.textContent=on?`Highlighting ${me} ✓`:`Highlight ${me}`; b.title=on?"Click to clear the highlight":"Highlight your own scores on every card"}}
  $("sbcards").innerHTML=cards.map(([p,slot,lvl,song,diff,extra,ents,cont])=>{
    const tc=tierColor(lvl), dash=song.indexOf(" - ");
    const songHtml=song&&song!=="n/a"?(dash>0?`<b class="golink" data-goband="${esc(song.slice(0,dash).trim())}" data-gosong="${esc(song.slice(dash+3).trim())}" title="Show this song in Band lookup">${esc(song.slice(dash+3))}${tagIco(song,tagAs([{w:sbWeek,p,slot}]))}</b><small class="golink" data-goband="${esc(song.slice(0,dash).trim())}" title="Show this band in Band lookup">${esc(song.slice(0,dash))}</small>`:`<b>${esc(song)}${tagIco(song,tagAs([{w:sbWeek,p,slot}]))}</b>`):`<small>No song this week</small>`;
    let place=0, openPlace=0; // openPlace: place among everyone not playing down (own class and playing up)
    const rows=ents.map((e,i)=>{
      const elig=canWin(e); if(elig)place++; if(e[4]>=0)openPlace++;
      const raw=SB.names[e[0]]; const base=raw.replace(/[*~]+$/,"");
      const MK={"-1":"Playing down, below their own class (not counted for wins)","1":"Playing up one class (can't claim the win unless they rank up)","2":"Playing up two or more classes (can't claim the win unless they rank up)","0":"Played outside their own class"};
      const marks=(raw.includes("*")?`<span class="mk" data-tip="${MK[e[4]||0]}">*</span>`:"")+(raw.includes("~")?`<span class="mk" data-tip="FreeBird">~</span>`:"");
      const rk=elig&&place<=3?`<span class="rkb" style="--m:${["#f5c84a","#c9d0dc","#d8925a"][place-1]}" title="${["1st","2nd","3rd"][place-1]} among players who can claim the win (their own class)">${i+1}</span>`:(e[4]===1||e[4]===2||(e[4]>=0&&isFB(e)))&&openPlace<=3?`<span class="rkb rko" style="--m:${["#f5c84a","#c9d0dc","#d8925a"][openPlace-1]}" title="${["1st","2nd","3rd"][openPlace-1]} (uncrowned) ${isFB(e)?"as a FreeBird, who can't claim the place":"counting players playing up, who can't claim the place from a lower class"}">${i+1}</span>`:`<span class="rkn">${i+1}</span>`;
      const pct=e[1]==null?"":`<span class="${e[1]>=100?"pct100":""}">${e[1]}%</span>`;
      // ★ on a score or note streak that set a new personal best (a rainbow of the class colors), a best in that class only (in its color) or a championship record (glowing)
      const rx=recIx().M.get(e)||{}, recStar=t=>{const r=rx[t];
        if(!r){const q=rx["c"+t]; if(!q)return ""; const cn=q.cl==="G"?"God of…":TIER_NAME[q.cl];   // (a best in this class only: the class's color)
          return `<span class="sbrec cls" style="--sc:${TIER_C[q.cl]}" data-tip="${esc(`Personal best in ${cn}: ${q.n}'s highest ${PATHS[q.pi]} ${q.t==="sc"?"score":"note streak"} in ${cn}, up from ${recNum(q.prev)} (Week ${q.prevW})`)}">★</span>`}
        const what=recWhat(r);
        return `<span class="sbrec${r.site?" site":""}" data-tip="${esc(r.site?`Championship record: the highest ${what} anyone had posted${r.sitePrev!=null?`, beating ${recNum(r.sitePrev)} by ${r.siteBy}`:""}${r.prev!=null?`\nAlso a personal best, up from ${recNum(r.prev)} (Week ${r.prevW})`:""}`:`Personal best: ${r.n}'s highest ${what}, up from ${recNum(r.prev)} (Week ${r.prevW})`)}">★</span>`};
      const me=findLc&&base.toLowerCase()===findLc?" me":"";
      const lvLetter=/master/i.test(lvl)?"M":/^adv/i.test(lvl)?"A":/^int/i.test(lvl)?"I":/begin/i.test(lvl)?"B":"";
      const nw=sbNewMark(sbWeek,p,slot,base);
      // hover the %: their first score this week, when they've improved on it since (the site's update log)
      const fr=typeof WEEKLOG!=="undefined"&&WEEKLOG[sbWeek]&&WEEKLOG[sbWeek].rec&&WEEKLOG[sbWeek].rec[`${p}|${slot}|${base}`],
        ftip=fr&&(fr[0][0]!==fr[1][0]||fr[0][1]!==fr[1][1])?`First score this week: ${fr[0][0]}% · streak ${fr[0][1]} (${sbAgo(Date.parse(fr[0][3]))})\nNow: ${e[1]}% · streak ${e[2]??"–"}`:"";
      // the name in the player's own class color that week, on this card's path (FreeBirds gray)
      const own=(()=>{if(isFB(e))return "F"; const li=lvLetter?"BIAM".indexOf(lvLetter):-1, f=+e[4]||0;   // (God cards have no letter) if(li>=0&&f>=0)return "BIAM"[Math.max(0,li-f)];
        try{const k=classAt(pvName(e),p,sbWeek,e,lvl); if(k&&"BIAM".includes(k))return k}catch(x){} return lsClassAt(p,lvKey(base),sbWeek)})();
      const ft=firstTag(base,p,sbWeek), up=(!raw.includes("*")&&lvLetter&&!/RETURNING/.test(ft)&&RU_KEY.has(`${sbWeek}|${base}|${p}|${lvLetter}`)?`<span class="rkup" data-tip="First week in ${TIER_NAME[lvLetter]} ${PATHS[p]} after ranking up">RANKED UP</span>`:"")+ft;   // (no RANKED UP with RETURNING: the class changed during the break)
      return `<tr class="${me}${e[4]<0?" down":""}" data-tip="${me?`Click the row to clear the highlight`:`Click the row to highlight ${esc(base)} on every card · click the name to open their profile`}"><td>${rk}</td><td class="n"><div class="sbnm"><span data-player="${esc(base)}"${own&&TIER_C[own]?` style="color:${TIER_C[own]}"`:""}>${esc(base)}</span><span class="sbtags">${marks}${lvChip(base,p,1)}${nw}</span></div>${up}${SB.aka&&SB.aka[e[0]]?`<span class="aka">as ${esc(SB.aka[e[0]])}</span>`:""}</td><td${ftip?` data-tip="${esc(ftip)}"`:""}>${pct}</td><td>${recStar("st")}${fmtNum(e[2])}</td><td>${recStar("sc")}${fakeScore(e[3])?`<span class="sbbad" data-tip="${esc(`This score looks like a placeholder in the scoreboard sheet: ${(+e[3]).toLocaleString("en-US")} is the digits 1 to 9 in a row, not a real score. It needs correcting in the sheet.`)}">⚠️ ${fmtNum(e[3])}</span>`:yearScore(e[3])?`<span class="sbbad" data-tip="${esc(`A score of ${e[3]} looks like a year, probably the song's release year recorded as the score by mistake. It needs correcting in the sheet.`)}">⚠️ ${e[3]}</span>`:highScore(e[3])?`<span class="sbchk" data-tip="${esc(`${(+e[3]).toLocaleString("en-US")} is over 5 million, higher than almost every score (the top ones are about 3.4 million). Worth checking it's right in the sheet.`)}">${fmtNum(e[3])} ⚠</span>`:fmtNum(e[3])}</td></tr>`;
    }).join("");
    return `<article class="card" data-slot="${slot}" data-p="${p}" style="--tc:${tc}"><div class="ch"><div class="lv"><span${/^(intermediate|masterclass) bonus$/i.test(lvl)?` title="${esc(lvl)}"`:""}>${esc(String(lvl).replace(/^intermediate bonus$/i,"INT Bonus").replace(/^masterclass bonus$/i,"MC Bonus"))}</span><div class="lvr">${(()=>{const id=SB.links&&SB.links[sbWeek]&&SB.links[sbWeek][p*9+slot];return songPill(song,id)})()}${rateBadge(sbWeek,p,slot,diff,ents)}</div></div><div class="song">${(()=>{const t=tuneShow(song,p), fx=TUNE_FIX[tuneKey(song)+"|"+p], adm=typeof ACCT!=="undefined"&&canTune(sbWeek), isAdm=adm&&ACCT.admin; if(!t&&!adm)return songHtml;
      // admins: the tuning itself is clickable to fix it (a "+ tuning" pill when there's none)
      const tip=isAdm?`${PATHS[p]} tuning (${fx?`fixed by ${esc(fx.by||"an admin")}`:"Song Selection List"})\nClick to fix it or set a capo`:adm?`${PATHS[p]} tuning\nClick to fix it or set a capo`:`${PATHS[p]} tuning`;   // who fixed it: admins only
      const pill=t?`<span class="tunpill${adm?" tunadm":""}" data-tip="${tip}"${adm?` data-tunfix="${esc(song)}" data-tunp="${p}" data-tunw="${sbWeek}" role="button" tabindex="0"`:""}>${esc(t)}</span>`:`<span class="tunpill tunadm tunnone" data-tunfix="${esc(song)}" data-tunp="${p}" data-tunw="${sbWeek}" role="button" tabindex="0" data-tip="No tuning in the Song Selection List · click to add it or set a capo">+ tuning</span>`;
      // the tuning goes on the band's line (under the title), right-aligned, so the title keeps the full width
      const withArt=songHtml.replace(/(<small class="golink" data-goband[^>]*>[^<]*<\/small>)/,`<span class="artrow">$1${pill}</span>`); return withArt!==songHtml?withArt:songHtml+`<span class="artrow"><span></span>${pill}</span>`})()}</div>${(()=>{const t=arrTag(sbWeek,p,slot); return t?`<div class="arrrow">${t}</div>`:""})()}${extra?`<div class="note">${esc(extra)}</div>`:""}${cont?`<div class="note">⏳ Continues next week · the winner is decided in its final week</div>`:""}${acctCard(sbWeek,p,slot,ents,sbLive)}</div>${ents.length?`<table><thead><tr><th>#</th><th>Player</th><th>%</th><th>Streak</th><th>Score</th></tr></thead><tbody>${rows}</tbody></table>`:`<div class="empty">No entries yet</div>`}${pvStrip(sbWeek,p,slot,song,ents)}</article>`;
  }).join("")||(sbPath===3?`<div class="empty">No ranked cards for ${esc(sbFind||myPlayer())} this week yet</div>`:sbPath===4?`<div class="empty">No cards this week yet</div>`:sbLv[sbPath]?`<div class="empty">No ${LV_NAME[sbLv[sbPath]]} ${PATHS[sbPath]} challenge this week</div>`:"");
  // Your cards: Lead, Rhythm and Bass side by side in their own columns, like Rodman's Rankings
  $("sbcards").classList.toggle("sbmine",sbPath>=3); $("sbcards").classList.toggle("sball",sbPath===4);
  if(sbPath>=3&&cards.length){const box=$("sbcards"), arts=[...box.querySelectorAll("article.card")];
    box.innerHTML=[0,1,2].map(pi=>`<section class="panel rkpath sbcol" style="--pc:${PATH_C[pi]}"><div class="panel-head"><h2>${PATHS[pi]}</h2><span class="sub"></span></div><div class="sbcolc"></div></section>`).join("");
    const cols=box.querySelectorAll(".sbcolc"); arts.forEach(x=>cols[+x.dataset.p].appendChild(x));
    // All cards: each class starts at the same height in all three columns (like the Season tab), Beginner first
    if(sbPath===4){const lvOf={}, first={}; cards.forEach(c=>{const L=cardLv(c[2])||"?"; lvOf[c[0]+"|"+c[1]]=L; first[L]=Math.min(first[L]??99,c[1])});
      const G=Object.keys(first).sort((a,b)=>first[a]-first[b]); box.style.setProperty("--sbrows",G.length+1);
      cols.forEach((c,pi)=>{const a=[...c.children]; c.innerHTML=G.map(L=>`<div class="sbgrp" data-lv="${L}"></div>`).join(""); a.forEach(x=>{const g=c.querySelector(`.sbgrp[data-lv="${lvOf[pi+"|"+x.dataset.slot]||"?"}"]`); if(g)g.appendChild(x)})})}
    cols.forEach((c,pi)=>{const n=c.children.length; c.previousElementSibling.querySelector(".sub").textContent=n?`${n} card${n===1?"":"s"}`:""; if(!n)c.innerHTML=`<div class="empty">No ${sbPath===3?"ranked ":""}${PATHS[pi]} cards this week</div>`})}
  try{markCrowdFav($("sbcards"))}catch(e){}
  try{localStorage.setItem("rsc-sb",JSON.stringify({w:sbWeek,p:sbWant3?3:sbPath,lv:sbLv}))}catch(e){}
}

// "Played before" strip under a scoreboard card: one pill per earlier week (newest first); a pill opens that week's results
var SHEET_URL="https://docs.google.com/spreadsheets/d/1WN-m8wF0lVkQ4cLWHBa009SkqDoPk0xN-C4-llcrXXs/edit";
var SCHED_URL="https://docs.google.com/spreadsheets/d/1WN-m8wF0lVkQ4cLWHBa009SkqDoPk0xN-C4-llcrXXs/edit?gid=760975442#gid=760975442";   // the Schedule tab
// plays before the site's scoreboards start (Week 440): only the week and class are known (Songs Played)
function pastOld(w,p,slot,song){const pi=p, k=pastKey(song), out=[];   // same path (the arrangement played back then isn't recorded)
  if(!k||k==="n/a")return out;
  SONGS_OLD.filter(o=>o[1]===pi&&o[0]<w&&pastKey(o[4])===k).sort((a,b)=>b[0]-a[0]).forEach(o=>{if(o[2]==="G"&&out.some(x=>x.w===o[0]+1&&x.t==="G"))return; out.push({w:o[0],t:o[2],b:o[3]})});   // a God run counts once
  return out}
function pvStrip(w,p,slot,song,ents){const past=pastPlays(w,p,slot,song), old=pastOld(w,p,slot,song); if(!past.length&&!old.length)return ""; if(!sbPv)sbPv={};  // (the first render runs before sbPv is set)
  const id=p+"|"+slot, now={}, xk=x=>id+"|"+x.w+"-"+x.c[0]+"-"+x.c[1], dup=w=>past.filter(y=>y.w===w).length>1; ents.forEach(e=>{const n=pvName(e).toLowerCase(); if(!(n in now))now[n]=e[1]});
  const me=(myPlayer()||"").toLowerCase(), hl=(sbFind||"").toLowerCase();
  // one box per earlier week (newest first), each opened on its own
  return `<div class="pvwrap">`+past.map(x=>{const auto=!!hl&&x.c[6].some(e=>pvName(e).toLowerCase()===hl), on=sbPv[xk(x)]!=null?!!sbPv[xk(x)]:auto;  // a highlighted player opens the weeks they played
    let body="";
    if(on){const es=x.c[6], arr=arrOf(x.w,x.c[0],x.c[1]);
      // the top 5, plus anyone on this week's card, you, and the highlighted player
      const keep=es.map((e,i)=>({e,i,n:pvName(e)})).filter(r=>r.i<5||r.n.toLowerCase() in now||r.n.toLowerCase()===me||(hl&&r.n.toLowerCase()===hl));
      let last=-1;
      body=`<div class="pvbody"><div class="pvhd">Week ${x.w} · ${/^god/i.test(x.c[2])?"":PATHS[x.c[0]]+" "}${esc(x.c[2])}${arr?` · ${esc(arr)} arrangement`:""} · ${es.length} player${es.length===1?"":"s"}</div><table class="pvt">${keep.map(r=>{const gap=r.i>last+1?`<tr class="pvgap"><td colspan="3">…</td></tr>`:""; last=r.i;
        const k=r.n.toLowerCase(), n=now[k], d=n!=null&&r.e[1]!=null?+(n-r.e[1]).toFixed(2):null;
        const cls=(k===me?" mine":"")+(hl&&k===hl?" me":"");
        return gap+`<tr class="${cls.trim()}${r.e[4]<0?" down":""}" data-tip="${hl&&k===hl?`Click the row to clear the highlight`:`Click the row to highlight ${esc(r.n)} on every card · click the name to open their profile`}"><td>${r.i+1}</td><td class="n"><span data-player="${esc(r.n)}">${esc(r.n)}</span>${n!=null?`<span class="pvnow">now ${n}%${d?` <b class="${d>0?"up":"dn"}">${d>0?"▲":"▼"}${Math.abs(d)}</b>`:""}</span>`:""}</td><td>${r.e[1]==null?"":r.e[1]+"%"}</td></tr>`}).join("")}${es.length>last+1?`<tr class="pvgap"><td colspan="3">…</td></tr>`:""}</table>
        <button type="button" class="pvopen" data-pvgo="${x.w}" data-pvpath="${x.c[0]}">Open Week ${x.w} ›</button></div>`}
    return `<div class="pvbar"><span class="pvlab">↺ Played before in <b>Week ${x.w}</b>${dup(x.w)?` <small>(${esc(x.c[2])})</small>`:""}</span><button type="button" class="pvw${on?" on":""}" data-pvw="${xk(x)}" aria-expanded="${on}" title="${on?"Hide":"Show"} Week ${x.w}'s results">${on?"Hide":"Show"} <i>${on?"▾":"▸"}</i></button></div>${body}`}).join("")+(old.length?(()=>{const lab=o=>`${TIER_NAME[o.t]||(o.t==="G"?"God":o.t)}${o.b?" Bonus":""}`, ws=old.map(o=>o.w);
    const list=ws.length===1?`Week ${ws[0]}`:`Weeks ${ws.slice(0,-1).join(", ")} and ${ws[ws.length-1]}`;
    const tipT=`Older than Week 440: the site has no scores for these, so open the scoreboard sheet to see them · ${old.map(o=>`Week ${o.w} (${lab(o)})`).join(", ")}. The arrangement played back then isn't recorded.`;
    return `<div class="pvbar pvold" data-tip="${esc(tipT)}"><span class="pvlab">↺ Played before in <b>${list}</b></span><a class="pvw" href="${SHEET_URL}" target="_blank" rel="noopener">Sheet ↗</a></div>`})():"")+"</div>"}
$("sbweek").innerHTML=SB_WEEKS.map(w=>`<option value="${w}">Week ${w}</option>`).join("");
$("sbweek").addEventListener("change",e=>{sbWeek=+e.target.value;sbPv={};sbRender()});
$("sbprev").addEventListener("click",()=>{const i=SB_WEEKS.indexOf(sbWeek);if(i<SB_WEEKS.length-1){sbWeek=SB_WEEKS[i+1];sbRender()}});
$("sbnext").addEventListener("click",()=>{const i=SB_WEEKS.indexOf(sbWeek);if(i>0){sbWeek=SB_WEEKS[i-1];sbRender()}});
// click a path to show it; click the shown path again to cycle its level: All → B → I → A → M → God → All
$("sbseg").addEventListener("click",e=>{const b=e.target.closest("button[data-path]");if(!b)return;const i=+b.dataset.path; sbWant3=false;
  if(i>=3){sbPath=i; tip.hidden=true; sbRender(); return}
  if(i===sbPath)sbLv[i]=SB_CYC[(SB_CYC.indexOf(sbLv[i])+1)%SB_CYC.length]; else sbPath=i;
  tip.hidden=true;sbRender();$("sbseg").querySelector(`[data-path="${i}"]`).focus()});
$("sbfind").addEventListener("change",e=>{sbFind=e.target.value.trim();sbPv={};sbRender()});
$("sbme").addEventListener("click",()=>{const me=myPlayer(); if(!me)return; sbFind=sbFind.toLowerCase()===me.toLowerCase()?"":me; sbPv={}; sbRender()});
$("sbcards").addEventListener("click",e=>{const b=e.target.closest("[data-pvw]"); if(b){const k=b.dataset.pvw; if(!sbPv)sbPv={}; sbPv[k]=b.getAttribute("aria-expanded")!=="true"; tip.hidden=true; sbRender(); return}
  const g=e.target.closest("[data-pvgo]"); if(g){sbWeek=+g.dataset.pvgo; sbPath=+g.dataset.pvpath; sbLv[sbPath]=""; sbPv={}; sbRender(); $("sbcards").scrollIntoView({block:"start"})}});
// clicking a row anywhere that isn't a link (like the name, which opens the profile) highlights that player; clicking their row again clears it
$("sbcards").addEventListener("click",e=>{const tr=e.target.closest("tr"); if(!tr||e.target.closest("[data-player],a,button,.golink,[data-goband]"))return;
  const n=tr.querySelector("[data-player]"); if(!n)return;   // clicking a row (not the name): highlight that player, or clear it if it's already them
  sbFind=sbFind.toLowerCase()===n.dataset.player.toLowerCase()?"":n.dataset.player; sbPv={}; tip.hidden=true; sbRender()});
$("view-scores").addEventListener("click",e=>{
  const el=e.target.closest("[data-player]"); if(!el)return;
  const n=el.dataset.player; if(!byName[n])return;
  showView("players"); showPlayer(n); $("pcard").closest("section").scrollIntoView({block:"start"});
});
let sbTipPin=null;   // a hover text a phone tap opened (stays until the next tap)
$("view-scores").addEventListener("mousemove",e=>{if(sbTipPin)return; const p=e.target.closest("[data-tip]");if(!p){tip.hidden=true;return}if(p.dataset.tiph)tip.innerHTML=p.dataset.tiph; else tip.textContent=p.dataset.tip;tip.hidden=false;placeTip(e.clientX,e.clientY)});
$("view-scores").addEventListener("mouseleave",()=>{if(!sbTipPin)tip.hidden=true});
// clicking a score (%, streak or score) shows the player's earlier tries at that challenge, until the next click
$("sbcards").addEventListener("click",e=>{const td=e.target.closest("#sbcards tbody td"); if(!td||td.classList.contains("n")||!td.previousElementSibling)return;
  const tr=td.closest("tr"), nm=tr&&tr.querySelector("[data-player]"), art=td.closest("article.card"); if(!nm||!art)return;
  const t=sbAttempts(sbWeek,+art.dataset.p,+art.dataset.slot,nm.dataset.player); if(!t)return;
  e.stopPropagation(); sbTipPin=td; tip.textContent=t; tip.hidden=false; const r=td.getBoundingClientRect(); placeTip(Math.max(8,Math.min(r.left-120,innerWidth-300)),r.bottom-4)},true);
document.addEventListener("pointerdown",e=>{if(sbTipPin&&!sbTipPin.contains(e.target)&&!e.target.closest("#sbcards tbody td:not(.n)")){sbTipPin=null; tip.hidden=true}},true);
// phones: tapping something with hover text (a level box, a mark, a badge) keeps the text up until the next tap, instead of the
// tap also counting as a click on the row (which redraws the cards and hides it)
{let touch=false;
 $("view-scores").addEventListener("pointerdown",e=>{touch=e.pointerType!=="mouse"},true);
 document.addEventListener("pointerdown",e=>{if(sbTipPin&&!sbTipPin.contains(e.target)){sbTipPin=null; tip.hidden=true}},true);
 $("view-scores").addEventListener("click",e=>{if(!touch)return; const p=e.target.closest("[data-tip]");
   if(!p||p.tagName==="TR"||p.closest("button,a,select,.golink,[data-pvw],[data-pvgo],[data-player]"))return;
   e.preventDefault(); e.stopPropagation(); sbTipPin=p; if(p.dataset.tiph)tip.innerHTML=p.dataset.tiph; else tip.textContent=p.dataset.tip; tip.hidden=false;
   const r=p.getBoundingClientRect(); placeTip(Math.max(8,r.left-12),r.bottom-4)},true);
 addEventListener("scroll",()=>{if(sbTipPin){sbTipPin=null; tip.hidden=true}},{passive:true});}
try{const st=JSON.parse(localStorage.getItem("rsc-sb")||"null");if(st){if(SB.weeks[st.w])sbWeek=st.w;if([0,1,2,3,4].includes(st.p))sbPath=st.p; if(Array.isArray(st.lv)&&st.lv.length===3&&st.lv.every(x=>SB_CYC.includes(x)))sbLv=st.lv}}catch(e){}
later("scores",()=>sbRender());

// ---------- songs ----------
const TIER_ORDER=["B","I","A","M","G"], TIER_LABEL={B:"Beginner",I:"Intermediate",A:"Advanced",M:"Masterclass",G:"God of…"};
const TIER_SHORT={B:"Beg",I:"Int",A:"Adv",M:"Mas",G:"God"};   // level pills on the Songs tab, like This Week's
const TIER_COL={B:"var(--t-beg)",I:"var(--t-int)",A:"var(--t-adv)",M:"var(--t-mas)",G:"var(--t-god)"};
const tierOf=l=>/^god/i.test(l)?"G":/master/i.test(l)?"M":/^adv/i.test(l)?"A":/^int/i.test(l)?"I":/begin/i.test(l)?"B":null;
// level from the difficulty rating when there is one: under 4 Beginner, 4–5.5 Intermediate, 6–7.5 Advanced, 8–9.5 Masterclass, 10+ God tier
const tierByRating=(t,d)=>d==null||d<=0?t:d<4?"B":d<6?"I":d<8?"A":d<10?"M":"G";
// official Rocksmith songs (on-disc and DLC):
// they can't be used as CDLC, so they get an "Official" pill instead of an Ignition link
function offNorm(s){return String(s||"").toLowerCase().replace(/\(.*?\)|\[.*?\]/g,"").trim().replace(/^the /,"").replace(/[^a-z0-9]+/g,"")}
// (function declarations, so the Scoreboard can use them before this part of the script has run)
function isOfficial(sg){const S=isOfficial.set||(isOfficial.set=new Set(__OFFICIAL__)); const i=String(sg||"").indexOf(" - "); if(i<0)return false; return S.has(offNorm(sg.slice(0,i))+"|"+offNorm(sg.slice(i+3)))}
function offPill(){return `<span class="dl offpill" data-tip="Official Rocksmith song · not available on Ignition" title="Official Rocksmith song · not available on Ignition"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1l1.5 3.1 3.4.5-2.5 2.4.6 3.4L6 8.8 3 10.4l.6-3.4L1.1 4.6l3.4-.5z" fill="currentColor"/></svg>Official</span>`}
// song pill: Official if it's an official song, otherwise the Ignition link when there is one
// a challenge whose song arrangement isn't its path's own (the sheet's L/R/B letter after the level), e.g. a Lead challenge played on the Rhythm arrangement
// The arrangement actually played on a challenge, as a code: L, R, B (the path's own), BL/BR/BB (a bonus arrangement
// inside the song) or AL/AR/AB (an alternate arrangement). The sheet shows it next to the level; it's normally the path's own.
// Ratings follow the arrangement played, so a Lead challenge played on the Rhythm arrangement is rated as the song's Rhythm,
// and a bonus or alternate arrangement has a rating of its own.
const ARR_CODES=["L","R","B","BL","BR","BB","AL","AR","AB"];
// ---------- Elo ratings: head-to-head on the same challenge, like chess (one rating per path) ----------
// every pair of players on a challenge is a game: the higher % wins, then the longer note streak, then the higher score;
// equal on all three is a draw. FIDE-style: a new player starts at their class's base (ELO_BASE), a game moves a rating by
// at most 40 points for the first 30 games, then 20, then 10 from 2400 up (ELO_K). Games between players from different
// classes (each player's own class that week, whatever card they're on) count at quarter stakes, so trying another class costs little. Below Masterclass, own-class wins can't lift a rating past the next
// class's base (ELO_CAP), so nobody out-rates a higher class just by beating their own; a rank change doesn't move it. Weeks are
// played in order from the first scoreboard; a multi-week God challenge counts at the end of its run (the week in
// progress counts provisionally). Ratings with fewer than 20 games are provisional ("new").
// a player's own class that week: from the card and their flag (own class or playing up), or, when they're playing down
// (the flag doesn't say how far), from their rank history
function eloOwn(e,c,w,pi,li){if(li<0)return null; const f=+e[4]||0; if(f>=0)return "BIAM"[Math.max(0,li-f)];
  try{const k=classAt(pvName(e),pi,w,e,c[2]); if(k&&"BIAM".includes(k)&&"BIAM".indexOf(k)>li)return k}catch(x){} return "BIAM"[Math.min(3,li+1)]}
var ELO=null, ELO_MIN=20, ELO_LIVE=null, ELO_DONE=null, ELO_LOG=null;   // ELO_LOG: every game of the last 12 weeks, for the "how it was worked out" hover text
const ELO_BASE={B:900,I:1200,A:1500,M:1900}, ELO_CAP={B:1200,I:1500,A:1900};   // each class's average is held here (anchoring); new players start at it; the ceiling is the next class's average
function ELO_K(r,g){return g<30?40:r>=2400?10:20}
// rating levels, named for a guitarist's career from the bedroom to legend; shown beside ratings and as bands on the Elo chart
const ELO_BANDS=[[2300,"Legend","#f5192b"],[2200,"Superstar","#f62821"],[2000,"Arena Act","#f64829"],[1800,"Headliner","#f66731"],[1600,"Session Player","#f78339"],[1400,"Opening Act","#f79e41"],[1200,"Open Mic","#f7b749"],[1000,"Busker","#f8ce51"],[-1e9,"Bedroom Player","#f8e359"]];   // the rating levels, colored yellow (lowest) to red (highest)   // (same rating steps as the chess ladder they replaced)
// a level's color on a path: white for the lowest, the path's own color in the middle (Session Player), then deeper,
// more vivid shades as the hue shifts on up to Legend (Lead to red, Rhythm to teal, Bass to indigo)
// (pi −1: white to gray, then darker grays, for a chart showing more than one path; no pi: the levels' own colors)
const LV_PATH_HEX=["#ff9a2e","#45d17a","#3fa0ff"], LV_TOP=[[355,92,55],[182,95,46],[238,92,66]], LV_MIXC={}, LV_MID=4;
const lvHsl=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255), mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2; let H=0,S=0;
  if(mx!==mn){const d=mx-mn; S=l>.5?d/(2-mx-mn):d/(mx+mn); H=(mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4)*60} return [H,S*100,l*100]};
const lvHex=(h,s,l)=>{s/=100; l/=100; const k=n=>(n+h/30)%12, a=s*Math.min(l,1-l), f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1))); return "#"+[0,8,4].map(n=>Math.round(f(n)*255).toString(16).padStart(2,"0")).join("")};
function lvMix(pi,i){const k=pi+"|"+i; if(LV_MIXC[k])return LV_MIXC[k]; const to=pi>=0?LV_PATH_HEX[pi]:"#8c94a8", top=ELO_BANDS.length-1;
  if(i<=LV_MID)return LV_MIXC[k]="#"+[1,3,5].map(j=>Math.round(255+(parseInt(to.slice(j,j+2),16)-255)*(i/LV_MID)).toString(16).padStart(2,"0")).join("");
  const u=(i-LV_MID)/(top-LV_MID);
  if(pi<0)return LV_MIXC[k]="#"+[1,3,5].map(j=>Math.round(parseInt(to.slice(j,j+2),16)*(1-.5*u)).toString(16).padStart(2,"0")).join("");
  const a=lvHsl(to), t=LV_TOP[pi]; let dh=t[0]-a[0]; if(dh>180)dh-=360; if(dh<-180)dh+=360;
  return LV_MIXC[k]=lvHex((a[0]+dh*u+360)%360,a[1]+(t[1]-a[1])*u,a[2]+(t[2]-a[2])*u)}
function eloBand(v,pi){const b=ELO_BANDS.find(b=>v>=b[0]); return pi==null?b:[b[0],b[1],lvMix(pi,ELO_BANDS.length-1-ELO_BANDS.indexOf(b))]}
function eloBandTip(v){const i=ELO_BANDS.indexOf(eloBand(v)), b=ELO_BANDS[i], up=i>0?ELO_BANDS[i-1][0]:null; return `${b[1]}: ${b[0]<0?"under "+up:up?b[0]+"–"+up:b[0]+" and up"}`}
function eloBandTag(v,pi){const b=eloBand(v,pi); return `<span class="eloband" style="--bc:${b[2]}" data-tip="${esc(eloBandTip(v))}">${b[1]}</span>`}
function eloStart(pi,n){return ELO&&ELO[pi].start[n]||1500}
function eloBuild(){if(ELO)return ELO; const ws=Object.keys(SB.weeks).map(Number).sort((a,b)=>a-b), mx=ws[ws.length-1];
  ELO_LIVE=mx>DATA_WEEK?mx:null; ELO_DONE=ELO_LIVE?ELO_LIVE-1:mx;
  ELO_LOG=[{},{},{}]; const logFrom=ws[ws.length-1]-12;
  ELO=[0,1,2].map(pi=>{const r={}, g={}, hist={}, start={}, lc={}, last={}, cls={}, CS={B:0,I:0,A:0,M:0}, cs={};
    ws.forEach(w=>{const touched=new Set();
      (SB.weeks[w]||[]).forEach(c=>{if(c[0]!==pi||(c[7]&&w!==ELO_LIVE))return;
        // a God challenge that runs several weeks counts once, in its final week: skip its earlier weeks, including the week
        // being played when the card says so ("Week 2/4")
        {const gw=/Week\s*(\d+)\s*\/\s*(\d+)/i.exec(c[5]||""); if(gw&&+gw[1]<+gw[2])return}
        const li=Math.min(3,"BIAMG".indexOf(cardLv(c[2])));
        const es=c[6].filter(e=>e[1]!=null).map(e=>({n:pvName(e),p:e[1],s:e[2],c:e[3],up:e[4]===1||e[4]===2,dn:e[4]===-1,own:eloOwn(e,c,w,pi,li)}));
        const dv=Math.sqrt(Math.max(1,new Set(es.map(e=>e.n)).size-1));   // a card with more players is more games: each one counts K ÷ √(opponents), so a big card doesn't swing ratings much more than a small one
        es.forEach(e=>{if(r[e.n]==null){r[e.n]=start[e.n]=ELO_BASE[e.own]||1500; lc[e.n.toLowerCase()]=e.n} last[e.n]=w; if(e.own)cls[e.n]=e.own});   // first game: start at their class's average
        for(let i=0;i<es.length;i++)for(let j=i+1;j<es.length;j++){const a=es[i], b=es[j]; if(a.n===b.n)continue;
          const ra=r[a.n], rb=r[b.n];
          if(a.p>=100&&b.p>=100)continue;   // two 100% scores aren't a game, whatever the streak or score: nobody could have done better, and a later chart update can change those numbers
          let sa=a.p>b.p?1:a.p<b.p?0:null;
          if(sa==null&&a.s!=null&&b.s!=null&&a.s!==b.s)sa=a.s>b.s?1:0;
          if(sa==null&&a.c!=null&&b.c!=null&&a.c!==b.c)sa=a.c>b.c?1:0;
          if(sa==null)sa=.5;
          const half=a.own!==b.own?.25:1;   // players from different classes (by each one's own class that week): quarter stakes
          const ea=1/(1+10**((rb-ra)/400)), ka=ELO_K(ra,g[a.n]||0)*half/dv, kb=ELO_K(rb,g[b.n]||0)*half/dv; let na=ra+ka*(sa-ea), nb=rb-kb*(sa-ea);
          // class ceiling: a gain can't take a player past the next class's base (losses always count)
          const ca=ELO_CAP[a.own], cb=ELO_CAP[b.own]; if(ca&&na>ra&&na>ca)na=Math.max(ra,ca); if(cb&&nb>rb&&nb>cb)nb=Math.max(rb,cb);
          r[a.n]=na; r[b.n]=nb;
          if(w>=logFrom){const L=ELO_LOG[pi], add=(me,op,rm,ro,res,d,k,capd)=>{((L[me]=L[me]||{})[w]=L[me][w]||[]).push({lv:c[2],song:c[3],op,rm,ro,res,d,k,half:half<1,cap:capd})};
            add(a.n,b.n,ra,rb,sa,na-ra,ka,ca&&na===Math.max(ra,ca)&&ra+ka*(sa-ea)>ca); add(b.n,a.n,rb,ra,1-sa,nb-rb,kb,cb&&nb===Math.max(rb,cb)&&rb-kb*(sa-ea)>cb)}
          g[a.n]=(g[a.n]||0)+1; g[b.n]=(g[b.n]||0)+1; touched.add(a.n); touched.add(b.n)}});
      // anchoring: nudge each class (everyone whose latest class it is) a quarter of the way back to its average, so ratings
      // don't drift as players are promoted in with lower ratings or leave; it moves a whole class together, so order within it stays
      const grp={}; Object.keys(r).forEach(n=>{if(last[n]>w-26&&(g[n]||0)>=ELO_MIN&&cls[n])(grp[cls[n]]=grp[cls[n]]||[]).push(r[n])});
      const D={}; Object.entries(grp).forEach(([c,v])=>{if(v.length<3)return; const d=(ELO_BASE[c]-v.reduce((a,x)=>a+x,0)/v.length)*.25; if(!d)return; CS[c]+=d; D[c]=d});
      Object.keys(r).forEach(n=>{const d=D[cls[n]]; if(d&&last[n]>w-26)r[n]+=d});   // only players active on this path (last 6 months); one pass for every class
      cs[w]={...CS};
      touched.forEach(n=>(hist[n]=hist[n]||[]).push([w,r[n],g[n]||0,cls[n],cls[n]?CS[cls[n]]:0]))});
    return {hist,start,cs,ws}});
  return ELO}
// a player's [week, rating, games] at the end of week w (their latest week up to w), or null
function eloAt(pi,n,w){eloBuild(); const h=ELO[pi].hist[n]; if(!h)return null; let x=null; for(const e of h){if(e[0]<=w)x=e; else break} if(!x||!x[3])return x;
  // add the class adjustments made since they last played, so a rating is up to date at week w
  const W=ELO[pi].ws, wt=Math.min(w,x[0]+25); let lo=0,hi=W.length-1,k=-1; while(lo<=hi){const m=(lo+hi)>>1; if(W[m]<=wt){k=m;lo=m+1}else hi=m-1}   // adjustments stop 6 months after their last game
  const c=k>=0?ELO[pi].cs[W[k]]:null; return c?[x[0],x[1]+(c[x[3]]-x[4]),x[2]]:x}
function eloKey(n){eloBuild(); const k=String(n).toLowerCase(); for(const pi of [0,1,2])for(const m of Object.keys(ELO[pi].hist))if(m.toLowerCase()===k)return m; return n}
// established ratings (20+ games) at the end of week w, best first
function eloTable(pi,w,keep){eloBuild(); const out=[]; Object.keys(ELO[pi].hist).forEach(n=>{if(keep&&!keep(n))return; const x=eloAt(pi,n,w); if(x&&x[2]>=ELO_MIN)out.push([n,x[1],x[2]])}); return out.sort((a,b)=>b[1]-a[1])}
// ranks among active players (as on the Winners page by default); an inactive player is ranked among everyone
function eloRanks(pi,w,keep){const r={}; eloTable(pi,w,keep).forEach(([n],i)=>r[n]=i+1); return r}
const eloKeep=n=>isActivePlayer(n)?isActivePlayer:null;
const ELO_TIP="Elo correctly predicts who will win a head-to-head (the better score of two players on the same challenge) about 75% of the time, for players with 20+ games (checked against every game since Week 440).\n\nElo ratings, like chess: every time two players post on the same challenge it counts as a game. The higher % wins; the same % goes to the longer note streak, then the higher score; the same on all three is a draw. Two 100% scores never count as a game, whatever the streak or score: nobody could have done better, so a 100% can't lose you rating to another 100% (and a later chart update changing streaks or scores can't either).\n\nOn a chess-like scale: a new player starts at their class's average (Beginner 900, Intermediate 1200, Advanced 1500, Masterclass 1900). A game moves a rating by at most 40 points for the first 30 games, then 20, then 10 from 2400 up. Beating a higher-rated player earns more than beating a lower-rated one. On a busy card each game counts for less (divided by the square root of the number of opponents: 4 opponents ÷ 2, 9 opponents ÷ 3), so one big week doesn't swing a rating too far.\n\nGames against a player from another class count at quarter stakes (it goes by each player's own class, whatever card you're both on): you win and lose a quarter as much, so trying another class costs little. Below Masterclass, wins can't lift a rating past the next class's average (Beginner 1200, Intermediate 1500, Advanced 1900): to go higher, rank up.\n\nEach class's average is held steady: every week, everyone in a class is nudged up or down by the same small amount to bring the class back to its average. Without it, ratings drift down as players are promoted in with lower ratings. It never changes anyone's place within their class.\n\nRating levels, a guitarist’s career: Legend 2300+, Superstar 2200–2300, Arena Act 2000–2200, Headliner 1800–2000, Session Player 1600–1800, Opening Act 1400–1600, Open Mic 1200–1400, Busker 1000–1200, Bedroom Player under 1000.\n\nOne rating per path, from every week since the scoreboards start (Week __SBMIN__), in order. A rating is provisional (new) until 20 games; the rankings list players with 20 or more.";
const eloD=d=>d>0?`<span class="up">▲${d}</span>`:"";   // Elo losses are never shown
// Winners: top 10 per path (follows All / Active only), with the change over the last 10 weeks
function renderEloBox(){const el=$("elo-box"); if(!el)return; const w=skW();
  $("elo-sub").innerHTML=`From who finished ahead of whom on every challenge · after Week ${w} · ▲ last 10 weeks · rating color: level, from Bedroom Player to Legend (hover a rating) <span class="elohelp" data-tip="${esc(SK_TIP)}">ⓘ</span>`;
  el.innerHTML=[0,1,2].map(pi=>{const rows=skTable(pi,w,n=>!activeOnly||isActivePlayer(n)).slice(0,20);   // the top 20
    return `<div class="elocol" style="--pc:${PATH_C[pi]}"><h3>${PATHS[pi]}</h3><ol>${rows.map(([n,v,g],i)=>{const o=skAtE(pi,n,w-10), d=o?Math.round(v-o[1]):null;
      return `<li class="${i===0?"top":""}${i<3?" elo-t"+(i+1):""}${!isActivePlayer(n)?" inactive":""}"><span class="er">${i+1}</span><span class="nm" data-player="${esc(n)}">${esc(n)}</span><span class="ed" data-tip="${esc("Change over the last 10 weeks"+(()=>{const t=d>0?skWhy(pi,n,w-9,w):""; return t?"\n\n"+t:""})())}">${d==null?"":eloD(d)}</span><b class="ev" style="color:${eloBand(v,pi)[2]}" data-tip="${esc(`${eloBandTip(v)} · ${g} games\n\n${skAround(pi,n,w,activeOnly?isActivePlayer:null)}`)}">${Math.round(v)}</b></li>`}).join("")||`<li class="dim">No ratings yet</li>`}</ol></div>`}).join("")}
// This Week: who gained relative skill (the Skill tab's rating) with the week's scores (provisional while the week runs)
function skRanks(pi,W){const T=tsBuildX(), r={}; Object.entries(T[pi]).filter(([n,x])=>x.g>=10&&isActivePlayer(n)).map(([n,x])=>[n,skAt(x,W)]).filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1]).forEach(([n],i)=>r[n]=i+1); return r}
const SK_TIP=TS_ABOUT.replace(/<[^>]+>/g,"");
function renderTwElo(){const el=$("tw-elo"); if(!el)return; const T=tsBuildX(), w=twWeek, live=w>DATA_WEEK, aroundTip=(pi,n)=>{const t=skAround(pi,n,w,isActivePlayer); return t?"\n\n"+t:""};
  if(!SB.weeks[w]){el.closest("section").hidden=true;return} el.closest("section").hidden=false;
  $("tw-elo-h").textContent=w===TW_MAX?"🎯 Relative skill gains this week":`🎯 Relative skill gains in Week ${w}`;
  $("tw-elo-sub").innerHTML=`Who gained skill with ${live?`Week ${w}'s scores so far · provisional until the week ends`:`Week ${w}'s scores`} · rank among active players with 10+ games <span class="elohelp" data-tip="${esc(SK_TIP)}">ⓘ</span>`;
  const start=tsShow(TS_MU-3*TS_SIG);
  el.innerHTML=[0,1,2].map(pi=>{const r0=skRanks(pi,w-1), r1=skRanks(pi,w);
    const rows=Object.entries(T[pi]).map(([n,r])=>{const h=r.h||[], i=h.findIndex(x=>x[0]===w); if(i<0)return null; const was=i>0?h[i-1][1]:start, now=h[i][1];
      return {n,r,now,was,d:Math.round(now-was)}}).filter(x=>x&&x.d>0).sort((a,b)=>b.d-a.d||b.now-a.now);   // gains only
    if(!rows.length)return "";
    return `<div class="elocol" style="--pc:${PATH_C[pi]}"><h3>${PATHS[pi]}</h3><ol>${rows.map((x,i)=>{const a=r0[x.n], b=r1[x.n];
      const mv=x.r.g<10?`<small class="elonew" data-tip="Provisional: ${x.r.g} of 10 games">new</small>`:skMove(pi,x.n,w,isActivePlayer,"→")||`<small class="elonew" data-tip="Not in the ranking (not active)">new</small>`;
      return `<li class="${i===0?"top":""}">${twName(x.n)}${mv}<span class="ed" data-tip="${esc(`From ${Math.round(x.was)} to ${Math.round(x.now)}`+(()=>{const t=skWhy(pi,x.n,w,w); return t?"\n\n"+t:""})())}">${eloD(x.d)}</span><b class="ev" style="color:${eloBand(x.now,pi)[2]}" data-tip="${esc(eloBandTip(x.now)+aroundTip(pi,x.n))}">${Math.round(x.now)}</b></li>`}).join("")}</ol></div>`}).join("")||`<p class="dim">No skill gains yet this week.</p>`}
// Elo over time: one line per path (in its color), from the week they first played it to the latest finished week.
// Range buttons (all / last year / last 6 months), tap a path in the legend to hide it, hover or tap for the week's numbers.
const ELO_C=["#ff9a2e","#45d17a","#3fa0ff"];
function eloChart(n,opt){opt=opt||{}; eloBuild(); const k=eloKey(n), w1=ELO_DONE, rng=opt.r||"all", hid=opt.h||"", mode=opt.t==="w"?"w":"t", trend=mode!=="w", only=mode==="t";   // w: weekly line, t: trend only (the default)
  const all=[0,1,2].map(pi=>(ELO[pi].hist[k]||[]).filter(e=>e[0]<=w1)); if(!all.some(s=>s.length))return "";
  const first=Math.min(...all.filter(s=>s.length).map(s=>s[0][0]));
  const w0=Math.min(w1-1,rng==="1y"?Math.max(first,w1-52):rng==="6m"?Math.max(first,w1-26):first);
  const ser=all.map((s,pi)=>{if(hid.includes("LRB"[pi]))return []; const prev=s.filter(e=>e[0]<w0).pop(), pts=s.filter(e=>e[0]>=w0); return prev?[[w0,prev[1],prev[2]],...pts]:pts});
  const pools=[0,1,2].map(pi=>ser[pi].length?eloPool(pi).filter(e=>e[0]>=w0&&e[0]<=w1):[]);
  const vals=[...ser.flat(),...pools.flat()].map(e=>e[1]); let lo=Math.min(...vals), hi=Math.max(...vals); lo=Math.floor((lo-20)/100)*100; hi=Math.ceil((hi+20)/100)*100;
  const W=660,H=210,L=40,R=12,T=10,B=22, X=w=>L+(w-w0)/(w1-w0||1)*(W-L-R), Y=v=>T+(hi-v)/(hi-lo||1)*(H-T-B);
  let g=""; const step=hi-lo>800?200:100;
  for(let v=lo;v<=hi;v+=step)g+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#232a38"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end" font-size="10" fill="#8b93a7">${v}</text>`;
  // rating-level bands behind the lines, each named at its top right
  ELO_BANDS.forEach((b,bi)=>{const top=bi?ELO_BANDS[bi-1][0]:1e9, bot=b[0]; if(top<=lo||bot>=hi)return; const y1=Y(Math.min(hi,top)), y2=Y(Math.max(lo,bot));
    g+=`<rect x="${L}" y="${y1.toFixed(1)}" width="${W-L-R}" height="${(y2-y1).toFixed(1)}" fill="${b[2]}" opacity="${bi%2?.05:.09}"/>`+(y2-y1>=13?`<text x="${W-R-4}" y="${(y1+11).toFixed(1)}" text-anchor="end" font-size="9" font-weight="700" fill="${b[2]}" opacity=".85">${b[1]}</text>`:"")});
  let ly=null, lx=-99; for(let w=w0;w<=w1;w++){const y=yearOfWeek(w); if(y!==ly){if(w>w0&&X(w)-lx<34)g=g.replace(/<text[^>]*>\d{4}<\/text>$/,""); g+=`<line x1="${X(w)}" x2="${X(w)}" y1="${T}" y2="${H-B}" stroke="#1d2330"/><text x="${X(w)+3}" y="${H-6}" font-size="10" fill="#8b93a7">${y}</text>`; lx=X(w); ly=y}}
  let rk=""; const rows=[]; (WR.ups||[]).filter(u=>String(u[0]).toLowerCase()===k.toLowerCase()&&u[4]>=w0&&u[4]<=w1&&!hid.includes("LRB"[u[1]])).sort((a,b)=>a[4]-b[4]||a[1]-b[1]).forEach(u=>{const x=all[u[1]].filter(e=>e[0]<=u[4]).pop(); const yv=!x?0:!only?x[1]:(()=>{const v=[0,1,2,3].map(d=>{const q=all[u[1]].filter(e=>e[0]<=u[4]-d).pop(); return q?q[1]:null}).filter(v=>v!=null); return v.reduce((a,b)=>a+b,0)/v.length})(); if(!x)return;
    // rank change: a dashed line down the chart and a pill at the top (B→I); pills close together drop to a second row
    const xx=X(u[4]), c=ELO_C[u[1]], row=rows.findIndex(r=>xx-r>=32), ri=row<0?Math.min(rows.length,2):row; rows[ri]=xx; const py=T+ri*15;
    g+=`<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${py+13}" y2="${H-B}" stroke="${c}" stroke-opacity=".55" stroke-dasharray="3 3"/>`;
    rk+=`<rect x="${(xx-15).toFixed(1)}" y="${py}" width="30" height="13" rx="6.5" fill="${c}"/><text x="${xx.toFixed(1)}" y="${py+9.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#0d0f14">${u[2]}→${u[3]}</text><circle cx="${xx.toFixed(1)}" cy="${Y(yv).toFixed(1)}" r="4" fill="#0d0f14" stroke="${c}" stroke-width="2"/>`});
  // trend: a soft 4-week rolling average (each played week averages the ratings at the end of it and the 3 weeks before)
  const at=(pi,w)=>{const h=all[pi]; let x=null; for(const e of h){if(e[0]<=w)x=e; else break} return x?x[1]:null};
  const avg=(pi,w)=>{const v=[0,1,2,3].map(d=>at(pi,w-d)).filter(v=>v!=null); return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const tr=trend?ser.map((s,pi)=>s.length<2?"":(only?`<polyline fill="none" stroke="${ELO_C[pi]}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`:`<polyline fill="none" stroke="${ELO_C[pi]}" stroke-width="5" stroke-opacity=".28" stroke-linejoin="round" stroke-linecap="round"`)+` points="${s.map(e=>X(e[0]).toFixed(1)+","+Y(avg(pi,e[0])).toFixed(1)).join(" ")}"/>`+(only?`<circle cx="${X(s[s.length-1][0]).toFixed(1)}" cy="${Y(avg(pi,s[s.length-1][0])).toFixed(1)}" r="3.5" fill="${ELO_C[pi]}"/>`:"")).join(""):"";
  const lines=ser.map((s,pi)=>s.length?`<polyline fill="none" stroke="${ELO_C[pi]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${s.map(e=>X(e[0]).toFixed(1)+","+Y(e[1]).toFixed(1)).join(" ")}"/><circle cx="${X(s[s.length-1][0]).toFixed(1)}" cy="${Y(s[s.length-1][1]).toFixed(1)}" r="3.5" fill="${ELO_C[pi]}"/>`:"").join("");
  const leg=[0,1,2].filter(pi=>all[pi].length).map(pi=>`<button type="button" class="echp${hid.includes("LRB"[pi])?" off":""}" data-ech-p="${"LRB"[pi]}" style="--pc:${ELO_C[pi]}" title="Show just ${PATHS[pi]}, or add it to the paths shown">${PATHS[pi]}</button>`).join("");
  const rb=[["all","All"],["1y","Last year"],["6m","6 months"]].map(([v,t])=>`<button type="button" class="echr${rng===v?" on":""}" data-ech-r="${v}">${t}</button>`).join("");
  return `<div class="elochart" data-n="${esc(k)}" data-r="${rng}" data-h="${hid}" data-t="${opt.t||""}" data-mode="${mode}" data-w0="${w0}" data-w1="${w1}"><div class="echhead"><h4>Elo over time</h4><span class="echleg">${leg}</span><span class="echrs">${rb}</span><span class="echts">${[["w","Weekly","The real rating after each week"],["t","Trend","The 4-week average: smoother, shows the direction"]].map(([v,t,d])=>`<button type="button" class="echt${mode===v?" on":""}" data-ech-t="${v}" title="${d}">${t}</button>`).join("")}</span></div>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" data-ech="1">${g}${pools.map((s,pi)=>s.length>1?`<polyline fill="none" stroke="${ELO_C[pi]}" stroke-width="1.3" stroke-opacity=".5" stroke-dasharray="3 3" points="${s.map(e=>X(e[0]).toFixed(1)+","+Y(e[1]).toFixed(1)).join(" ")}"/>`:"").join("")}${tr}${only?"":lines}${rk}<line class="echx" x1="0" x2="0" y1="${T}" y2="${H-B}" stroke="#8b93a7" stroke-width="1" opacity="0"/></svg>
    <p class="echnote">Shaded bands: rating levels · dotted: the typical active player · colored pill: rank change (hover it for details)${only?" · lines: 4-week average":trend?" · soft band: 4-week trend":""} · hover or tap the chart for a week's ratings</p></div>`}
// the typical active player on a path: the median rating, every 2 weeks, of players with 20+ games who played that path
// in the 52 weeks before (dotted reference lines on the Elo chart)
function eloPool(pi){eloBuild(); const E=ELO[pi]; if(E.pool)return E.pool; const ev={};
  Object.keys(E.hist).forEach(n=>E.hist[n].forEach(e=>(ev[e[0]]=ev[e[0]]||[]).push([n,e[1],e[2]])));
  const ws=Object.keys(ev).map(Number).sort((a,b)=>a-b), st={}, out=[]; let i=0;
  if(ws.length)for(let w=ws[0];w<=ELO_DONE;w++){while(i<ws.length&&ws[i]<=w){ev[ws[i]].forEach(([n,r,g])=>{st[n]=[r,g,ws[i]]}); i++}
    if((w-ws[0])%2)continue; const v=Object.values(st).filter(x=>x[1]>=ELO_MIN&&w-x[2]<52).map(x=>x[0]).sort((a,b)=>a-b); if(v.length>=5)out.push([w,v[v.length>>1]])}
  return E.pool=out}
function eloPoolAt(pi,w){let v=null; for(const e of eloPool(pi)){if(e[0]>w)break; v=e[1]} return v}
// path pills on the charts: with every path showing, a click shows just that path; clicking others adds them back
// (all of them showing again once every one is picked); clicking a picked path drops it (back to all if none are left)
function chartPick(c,key,p,h){const avail=[...c.querySelectorAll(".echleg button")].map(b=>b.dataset[key]).filter(Boolean); let shown=avail.filter(x=>!h.includes(x));
  if(shown.length===avail.length)shown=[p]; else if(shown.includes(p))shown=shown.filter(x=>x!==p); else shown.push(p);
  if(!shown.length||shown.length===avail.length)return ""; return avail.filter(x=>!shown.includes(x)).join("")}
// legend and range buttons redraw the chart in place
document.addEventListener("click",e=>{const b=e.target.closest(".elochart [data-ech-p],.elochart [data-ech-r],.elochart [data-ech-t]"); if(!b)return; e.stopPropagation();
  const c=b.closest(".elochart"); let r=c.dataset.r, h=c.dataset.h, t=c.dataset.t;
  if(b.dataset.echR)r=b.dataset.echR; else if(b.dataset.echT)t=b.dataset.echT; else h=chartPick(c,"echP",b.dataset.echP,h)
  c.outerHTML=eloChart(c.dataset.n,{r,h,t})},true);
// hover (or tap): the week under the pointer and each shown path's rating then
function eloChartTip(e){const sv=e.target.closest(".elochart svg[data-ech]"); if(!sv)return; const c=sv.closest(".elochart"), rc=sv.getBoundingClientRect();
  const w0=+c.dataset.w0, w1=+c.dataset.w1, k=c.dataset.n, f=(e.clientX-rc.left)/rc.width, x=40+0*0, W=660, L=40, R=12;
  const fx=Math.max(0,Math.min(1,(f*W-L)/(W-L-R))), w=Math.round(w0+fx*(w1-w0));
  const rows=[0,1,2].filter(pi=>!c.dataset.h.includes("LRB"[pi])).map(pi=>{const h=ELO[pi].hist[k]; if(!h)return null; const i=h.findIndex(x=>x[0]>w), j=(i<0?h.length:i)-1; if(j<0)return null;
    const cur=h[j], played=cur[0]===w, d=played?Math.round(cur[1]-(j>0?h[j-1][1]:eloStart(pi,k))):0;
    if(c.dataset.mode==="t"){const v=[0,1,2,3].map(dd=>{const q=h.filter(x=>x[0]<=w-dd).pop(); return q?q[1]:null}).filter(v=>v!=null); const tp=eloPoolAt(pi,w); return `${PATHS[pi]} ${Math.round(v.reduce((a,b)=>a+b,0)/v.length)} (4-week avg)${tp!=null?` · typical ${Math.round(tp)}`:""}`}
    return `${PATHS[pi]} ${Math.round(cur[1])}${played&&d>0?` ▲${d}`:""} · ${eloBand(cur[1])[1]}${eloPoolAt(pi,w)!=null?` · typical ${Math.round(eloPoolAt(pi,w))}`:""}`}).filter(Boolean);
  const ln=sv.querySelector(".echx"), xx=L+fx*(W-L-R); ln.setAttribute("x1",xx); ln.setAttribute("x2",xx); ln.setAttribute("opacity",".5");
  const ups=(WR.ups||[]).filter(u=>Math.abs(u[4]-w)<=1&&String(u[0]).toLowerCase()===k.toLowerCase()&&!c.dataset.h.includes("LRB"[u[1]])).map(u=>`Rank ${LVI.indexOf(u[3])>LVI.indexOf(u[2])?"up":"down"} on ${PATHS[u[1]]} (Week ${u[4]}): ${TIER_NAME[u[2]]||u[2]} → ${TIER_NAME[u[3]]||u[3]}`);
  tip.textContent=`Week ${w}${rows.length?"\n"+rows.join("\n"):""}${ups.length?"\n\n"+ups.join("\n"):""}`; tip.hidden=false; placeTip(e.clientX,e.clientY)}
document.addEventListener("mousemove",e=>{if(e.target.closest(".elochart svg[data-ech]"))eloChartTip(e); else document.querySelectorAll(".elochart:not(.skchart) .echx[opacity='.5']").forEach(l=>l.setAttribute("opacity","0"))});
document.addEventListener("click",e=>{if(e.target.closest(".elochart svg[data-ech]"))eloChartTip(e)});
// hover text: how a rating change was worked out, game by game (weeks w0..w1, from the last 12 weeks' games)
function eloWhy(pi,n,w0,w1){eloBuild(); const L=ELO_LOG&&ELO_LOG[pi][n]; if(!L)return "";
  const f=x=>(x>=0?"+":"−")+Math.abs(x).toFixed(1), res=v=>v===1?"beat":v===0?"lost to":"drew with";
  const out=[], weeks=Object.keys(L).map(Number).filter(w=>w>=w0&&w<=w1).sort((a,b)=>a-b); if(!weeks.length)return "";
  if(w0!==w1){ const e1=eloAt(pi,n,w1), e0=eloAt(pi,n,w0-1); if(e1&&e1[1]-(e0?e0[1]:eloStart(pi,n))<0)return ""; }   // no 10-week breakdown for a net loss (one week's breakdown shows gains and losses)
  const head="Each game: points = K × (result − expected). Result: 1 for a win, ½ a draw, 0 a loss. Expected = 1 ÷ (1 + 10^((their rating − yours) ÷ 400)). K = 40 for your first 30 games, then 20 (10 from 2400), a quarter of that against a player from another class, and divided by the square root of how many opponents were on the card (9 opponents: ÷ 3). (ceiling): held at the class ceiling.";
  if(weeks.length===1){const G=L[weeks[0]], by={};
    G.forEach(x=>{const k=x.lv+" · "+x.song; (by[k]=by[k]||[]).push(x)});
    const IN="\u00a0\u00a0\u00a0\u00a0• ";   // no-break spaces: the tooltip would collapse ordinary ones
    // one week: every challenge's net change, with the games that moved it most, gains and losses
    Object.entries(by).sort((a,b)=>b[1].reduce((s,x)=>s+x.d,0)-a[1].reduce((s,x)=>s+x.d,0)).forEach(([k,xs0])=>{const xs=xs0.filter(x=>Math.abs(x.d)>=.05), t=xs0.reduce((a,x)=>a+x.d,0); if(!xs.length)return; if(out.length)out.push(""); out.push(`▸ ${k}: ${f(t)}`);
      xs.slice().sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,6).sort((a,b)=>b.d-a.d).forEach(x=>{   // the 6 that mattered most, gains first, then losses
        const e=1/(1+10**((x.ro-x.rm)/400));
        out.push(`${IN}${res(x.res)} ${x.op} (${Math.round(x.ro)}): ${+x.k.toFixed(1)} × (${x.res===.5?"½":x.res} − ${e.toFixed(2)}) = ${f(x.d)}${x.cap?" (ceiling)":""}`)});
      if(xs.length>6)out.push(`${IN}… and ${xs.length-6} smaller changes`)});
    const gsum=G.reduce((a,x)=>a+x.d,0), a1=eloAt(pi,n,weeks[0]), a0=eloAt(pi,n,weeks[0]-1), adj=a1&&a0?(a1[1]-a0[1])-gsum:0;
    return `Week ${weeks[0]}: ${f(gsum+adj)} from ${G.length} game${G.length===1?"":"s"}\n\n${out.join("\n")}\n\n${head}`}
  weeks.forEach(w=>{const G=L[w], t=G.reduce((a,x)=>a+x.d,0), wn=G.filter(x=>x.res===1).length, ls=G.filter(x=>x.res===0).length; if(t>0)out.push(`Week ${w}: ${f(t)} (${wn} won, ${ls} lost${G.length-wn-ls?`, ${G.length-wn-ls} drawn`:""})`)});
  const all=weeks.flatMap(w=>L[w].map(x=>({...x,w}))), big=all.filter(x=>x.d>0).sort((a,b)=>b.d-a.d).slice(0,4);
  const a1=eloAt(pi,n,w1), a0=eloAt(pi,n,w0-1), gs=all.reduce((a,x)=>a+x.d,0), adj=a1&&a0?(a1[1]-a0[1])-gs:0;
  if(adj>=.1)out.push(`Class adjustment: ${f(adj)}`);
  return `${out.join("\n")}\n\nBiggest gains:\n${big.map(x=>`\u00a0\u00a0\u00a0\u00a0• Week ${x.w}: ${res(x.res)} ${x.op} (${Math.round(x.ro)}) on ${x.song}: ${f(x.d)}`).join("\n")}\n\n${head}`}
// hover text on a rank: the 10 players above and the 10 below in that list
// players who entered the ranking in week w (ranked after it, not before): they reached the games needed, or came back
function eloEntered(pi,w,keep){const r0=eloRanks(pi,w-1,keep), r1=eloRanks(pi,w,keep);
  return Object.keys(r1).filter(n=>!r0[n]).map(n=>{const b=eloAt(pi,n,w-1); return {n,r:r1[n],why:!b||b[2]<ELO_MIN?`reached ${ELO_MIN} games`:"came back among the active players"}}).sort((a,b)=>a.r-b.r)}
// why a rank moved (or stayed put while things moved around it): who they passed, who passed them, who entered
// the ranking above them, and who above them left it. "" when nothing around them changed.
function eloRankWhy(pi,k,w,keep,a,b){const r0=eloRanks(pi,w-1,keep), r1=eloRanks(pi,w,keep), L=xs=>xs.length>3?xs.slice(0,3).join(", ")+` and ${xs.length-3} more`:xs.length>1?xs.slice(0,-1).join(", ")+" and "+xs[xs.length-1]:xs[0];
  const past=Object.keys(r0).filter(n=>n!==k&&r0[n]<a&&r1[n]&&r1[n]>b), by=Object.keys(r1).filter(n=>n!==k&&r1[n]<b&&r0[n]&&r0[n]>a),
    ins=Object.keys(r1).filter(n=>!r0[n]&&r1[n]<b).sort((x,y)=>r1[x]-r1[y]), out=Object.keys(r0).filter(n=>!r1[n]&&r0[n]<a);
  const up=[], dn=[];
  if(past.length)up.push(`Up ${past.length} past ${L(past)}`);
  if(out.length)up.push(`up ${out.length} because ${L(out)} left the active players`);
  if(ins.length)dn.push(`down ${ins.length} because ${L(ins.map(n=>`${n} entered the ranking at #${r1[n]}`))}`);
  if(by.length)dn.push(`down ${by.length}: passed by ${L(by)}`);
  const t=[...up,...dn].join(", "); return t?t[0].toUpperCase()+t.slice(1):""}
function eloAround(pi,k,w,keep){const T=eloTable(pi,w,keep), R=eloRanks(pi,w,keep), i=T.findIndex(x=>x[0]===k); if(i<0)return "";
  return T.slice(Math.max(0,i-10),i+11).map(([n,v])=>`${n===k?"▶ ":"\u00a0\u00a0\u00a0\u00a0"}#${R[n]} ${n} · ${Math.round(v)}`).join("\n")}
// ---------- skill rating ----------
// For each week: the second-best song rating a player scored 95% or more on over the last 6 months, on each path
// (second-best, so one lucky week doesn't count), from a player's 4th week on that path. Straight from the scores, no estimating; it climbs as players start
// scoring 95% on harder songs, which is what earns rank-ups. Points start 6 months into the data so the window is full.
var HR=null;
const HR_TIP="Your second-best song rating with a 95% or better score in the last 6 months (second-best, so one lucky week doesn't count). It goes up when you start scoring 95% on harder songs. It shows from your 4th week playing that path.";
function hrBuild(){if(HR)return HR; eloBuild(); const by={}, w1=ELO_DONE; let w0=1e9;   // eloBuild first: this needs its last finished week
  Object.keys(SB.weeks).map(Number).sort((a,b)=>a-b).forEach(w=>{if(w>w1)return; (SB.weeks[w]||[]).forEach(c=>{const r=+c[4]; if(c[7]||c[4]==null||c[4]===""||isNaN(r))return;
    c[6].forEach(e=>{if(e[1]==null||isNaN(+e[1]))return; const k=pvName(e).toLowerCase()+"|"+c[0]; (by[k]=by[k]||[]).push({w,r,pc:+e[1]}); if(w<w0)w0=w})})});
  HR={by,w0,w1,pool:{},ser:{}}; return HR}
function hrSeries(n,pi){const H=hrBuild(), key=String(n).toLowerCase()+"|"+pi; if(H.ser[key])return H.ser[key];
  const xs=H.by[key]||[], out=[]; if(xs.length){let a=0,b=0;
    let nw=0, lw=null;   // weeks played on this path so far: a rating shows from the 4th (a new player's first weeks are untested)
    for(let w=Math.max(xs[0].w,H.w0+25);w<=H.w1;w++){while(b<xs.length&&xs[b].w<=w){if(xs[b].w!==lw){nw++; lw=xs[b].w} b++} while(a<b&&xs[a].w<=w-26)a++;
      if(nw<4){out.push([w,null]); continue}
      let r1=-1,r2=-1; for(let i=a;i<b;i++)if(xs[i].pc>=95){const r=xs[i].r; if(r>r1){r2=r1;r1=r}else if(r>r2)r2=r} out.push([w,r2>=0?r2:null])}}
  while(out.length&&out[out.length-1][1]==null)out.pop(); while(out.length&&out[0][1]==null)out.shift();
  return H.ser[key]=out}
// no skill rating to show yet: say why, and the best score so far on each path (the one to beat)
function hrNote(n){const H=hrBuild(), k=String(n).toLowerCase(), paths=[0,1,2].filter(pi=>(H.by[k+"|"+pi]||[]).length); if(!paths.length)return "";
  const any95=paths.some(pi=>H.by[k+"|"+pi].some(x=>x.pc>=95));
  const best=paths.map(pi=>{const b=H.by[k+"|"+pi].reduce((a,x)=>!a||x.pc>a.pc||(x.pc===a.pc&&x.r>a.r)?x:a,null); return `<span class="hrn-b" style="--pc:${PATH_C[pi]}"><b>${PATHS[pi]}</b> ${b.pc}% on a ${b.r} <small>(Week ${b.w})</small></span>`}).join("");
  return `<div class="pcwide nwelo pelo hrnote"><div class="nwelo-h">Performance <span class="elohelp" data-tip="${esc(HR_TIP)}">ⓘ</span></div>
    <p>${any95?"Not enough 95% scores yet: it shows once you have 95% or better on two songs within 6 months, from your 4th week on a path.":"No 95% scores yet: it shows once you have 95% or better on two songs within 6 months."} Best so far:</p><div class="hrn-list">${best}</div></div>`}
// the typical (median) player on a path, every 2 weeks, for the dotted reference lines
function hrPool(pi){const H=hrBuild(); if(H.pool[pi])return H.pool[pi];
  const ss=Object.keys(H.by).filter(k=>k.endsWith("|"+pi)).map(k=>{const m={}; hrSeries(k.slice(0,k.lastIndexOf("|")),pi).forEach(e=>{if(e[1]!=null)m[e[0]]=e[1]}); return m}), out=[];
  for(let w=H.w0+25;w<=H.w1;w+=2){const v=ss.map(m=>m[w]).filter(v=>v!=null).sort((a,b)=>a-b); if(v.length>=5)out.push([w,v[v.length>>1]])}
  return H.pool[pi]=out}
function hrAt(s,w){let v=null; for(const e of s){if(e[0]>w)break; if(e[1]!=null)v=e[1]} return v}
// profile rows: the rating now (6-month window), the change over a year and the typical player on that path
function hrProfile(n){const H=hrBuild(), w1=H.w1;
  const rows=[0,1,2].map(pi=>{const s=hrSeries(n,pi,26); if(!s.length)return ""; const last=s.filter(e=>e[1]!=null).pop(), now=last[1], old=last[0]>w1-52?hrAt(s,last[0]-52):null, d=old==null?null:now-old, typ=hrAt(hrPool(pi,26),last[0]);
    const dd=d==null?`<small data-tip="Less than a year of scores on this path">new</small>`:Math.abs(d)<.05?"–":`<span class="${d>0?"up":"dn hrdn"}">${d>0?"▲":"▼"}${Math.abs(d).toFixed(1)}</span>`;
    return `<li style="--pc:${PATH_C[pi]}"><span class="nwp">${PATHS[pi]}</span><b class="nwv">${now.toFixed(1)}</b><span class="nwd" data-tip="Change over the last year">${dd}</span><span class="nwr"><small data-tip="The typical ${PATHS[pi]} player${last[0]<w1?` in Week ${last[0]}, your last week with enough scores`:""}">${last[0]<w1?`Week ${last[0]} · `:""}typical ${typ!=null?typ.toFixed(1):"–"}</small></span></li>`}).join("");
  // just the year-by-year table now (the current-rating rows were dropped: its last column says the same)
  const yrs=rows?hrYears(n):""; return yrs?`<div class="pcwide nwelo pelo hrrows">${yrs}</div>`:""}
// year by year: the skill rating at the end of each year on each path, with the change from the year before
function hrYears(n){const H=hrBuild(), first=[], by=[0,1,2].map(pi=>{const m={}; hrSeries(n,pi).forEach(e=>{if(e[1]==null)return; if(!first[pi])first[pi]=e; m[yearOfWeek(e[0])]=e[1]}); return m});
  const Y=[...new Set(by.flatMap(m=>Object.keys(m)))].sort(); if(!Y.length)return "";
  const nowY=String(yearOfWeek(H.w1)), paths=[0,1,2].filter(pi=>first[pi]);
  const chg=(d,from)=>d==null?`<span class="hry-eq"></span>`:Math.abs(d)<.05?`<span class="hry-eq">±0</span>`:`<span class="${d>0?"up":"dn hrdn"}">${d>0?"▲":"▼"}${Math.abs(d).toFixed(1)}</span>`;
  const cell=(pi,y,i)=>{const v=by[pi][y]; if(v==null)return `<td><b class="hry-eq">–</b><span class="hry-eq"></span></td>`;
    let pv=null, from=null; for(let k=i-1;k>=0;k--)if(by[pi][Y[k]]!=null){pv=by[pi][Y[k]]; from=Y[k]; break} const d=pv==null?null:v-pv, tipT=`${PATHS[pi]} ${y===nowY?"now":"at the end of "+y}: ${v.toFixed(1)}`+(d==null?"":Math.abs(d)<.05?` (same as ${from})`:` (${d>0?"up":"down"} ${Math.abs(d).toFixed(1)} from ${from})`);
    return `<td data-tip="${esc(tipT)}"><b>${v.toFixed(1)}</b>${chg(d)}</td>`};
  return `<div class="hryears"><div class="nwelo-h">Performance <span class="elohelp" data-tip="${esc(HR_TIP)}">ⓘ</span> <span class="pelo-sub">at each year's end</span></div><div class="hry-scroll"><table><tr><th></th>${Y.map(y=>`<th>${y}${y===nowY?"<small> so far</small>":""}</th>`).join("")}</tr>${paths.map(pi=>`<tr style="--pc:${PATH_C[pi]}"><td>${PATHS[pi]}</td>${Y.map((y,i)=>cell(pi,y,i)).join("")}</tr>`).join("")}</table></div></div>`}
function hrChart(n,opt){opt=opt||{}; const H=hrBuild(), w1=H.w1, win=+opt.win||26, rng=opt.r||"all", hid=opt.h||"";
  const all=[0,1,2].map(pi=>hrSeries(n,pi,win)); if(!all.some(s=>s.length))return "";
  const first=Math.min(...all.filter(s=>s.length).map(s=>s[0][0])), w0=Math.min(w1-1,rng==="1y"?Math.max(first,w1-52):first);
  const shown=[0,1,2].filter(pi=>all[pi].length&&!hid.includes("LRB"[pi]));
  const ser=shown.map(pi=>[pi,all[pi].filter(e=>e[0]>=w0)]), pools=shown.map(pi=>[pi,hrPool(pi,win).filter(e=>e[0]>=w0)]);
  const vals=[...ser,...pools].flatMap(([,s])=>s.map(e=>e[1]).filter(v=>v!=null)); let lo=Math.max(0,Math.floor((Math.min(...vals,6)-.3)/2)*2), hi=Math.min(12,Math.ceil((Math.max(...vals,8)+.3)/2)*2);
  const W=660,H2=210,L=40,R=12,T=10,B=22, X=w=>L+(w-w0)/(w1-w0||1)*(W-L-R), Y=v=>T+(hi-v)/(hi-lo||1)*(H2-T-B);
  let g=""; for(let v=lo;v<=hi;v+=2)g+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#232a38"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end" font-size="10" fill="#8b93a7">${v}</text>`;
  let ly=null, lx=-99; for(let w=w0;w<=w1;w++){const y=yearOfWeek(w); if(y!==ly){if(w>w0&&X(w)-lx<34)g=g.replace(/<text[^>]*>\d{4}<\/text>$/,""); g+=`<line x1="${X(w)}" x2="${X(w)}" y1="${T}" y2="${H2-B}" stroke="#1d2330"/><text x="${X(w)+3}" y="${H2-6}" font-size="10" fill="#8b93a7">${y}</text>`; lx=X(w); ly=y}}
  const segs=s=>{const out=[]; let cur=[]; s.forEach(e=>{if(e[1]==null){if(cur.length)out.push(cur); cur=[]} else cur.push(e)}); if(cur.length)out.push(cur); return out};
  const pts=s=>s.map(e=>X(e[0]).toFixed(1)+","+Y(e[1]).toFixed(1)).join(" ");
  const pl=pools.map(([pi,s])=>s.length?`<polyline fill="none" stroke="${ELO_C[pi]}" stroke-width="1.3" stroke-opacity=".45" stroke-dasharray="3 3" points="${pts(s)}"/>`:"").join("");
  const ln=ser.map(([pi,s])=>{const sg=segs(s), l=sg.length?sg[sg.length-1]:null; return sg.map(q=>q.length>1?`<polyline fill="none" stroke="${ELO_C[pi]}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="${pts(q)}"/>`:`<circle cx="${X(q[0][0]).toFixed(1)}" cy="${Y(q[0][1]).toFixed(1)}" r="2" fill="${ELO_C[pi]}"/>`).join("")+(l?`<circle cx="${X(l[l.length-1][0]).toFixed(1)}" cy="${Y(l[l.length-1][1]).toFixed(1)}" r="3.5" fill="${ELO_C[pi]}"/>`:"")}).join("");
  // rank changes, as on the Elo chart: a dashed line and a pill at the top (B→I)
  let rk=""; const rows=[]; (WR.ups||[]).filter(u=>String(u[0]).toLowerCase()===String(n).toLowerCase()&&u[4]>=w0&&u[4]<=w1&&shown.includes(u[1])).sort((a,b)=>a[4]-b[4]||a[1]-b[1]).forEach(u=>{
    const xx=X(u[4]), c=ELO_C[u[1]], row=rows.findIndex(r=>xx-r>=32), ri=row<0?Math.min(rows.length,2):row; rows[ri]=xx; const py=T+ri*15, v=hrAt(all[u[1]],u[4]);
    g+=`<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${py+13}" y2="${H2-B}" stroke="${c}" stroke-opacity=".55" stroke-dasharray="3 3"/>`;
    rk+=`<rect x="${(xx-15).toFixed(1)}" y="${py}" width="30" height="13" rx="6.5" fill="${c}"/><text x="${xx.toFixed(1)}" y="${py+9.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#0d0f14">${u[2]}→${u[3]}</text>`+(v!=null?`<circle cx="${xx.toFixed(1)}" cy="${Y(v).toFixed(1)}" r="4" fill="#0d0f14" stroke="${c}" stroke-width="2"/>`:"")});
  const leg=[0,1,2].filter(pi=>all[pi].length).map(pi=>`<button type="button" class="echp${hid.includes("LRB"[pi])?" off":""}" data-hr-p="${"LRB"[pi]}" style="--pc:${ELO_C[pi]}" title="Show just ${PATHS[pi]}, or add it to the paths shown">${PATHS[pi]}</button>`).join("");
  const rb=[["all","All"],["1y","Last year"]].map(([v,t])=>`<button type="button" class="echr${rng===v?" on":""}" data-hr-r="${v}">${t}</button>`).join("");
  return `<div class="elochart hrchart" data-n="${esc(n)}" data-r="${rng}" data-h="${hid}" data-win="${win}" data-w0="${w0}" data-w1="${w1}"><div class="echhead"><h4>Performance over time</h4><span class="echleg">${leg}</span><span class="echrs">${rb}</span></div>
    <svg viewBox="0 0 ${W} ${H2}" preserveAspectRatio="none" data-hr="1">${g}${pl}${ln}${rk}<line class="echx" x1="0" x2="0" y1="${T}" y2="${H2-B}" stroke="#8b93a7" stroke-width="1" opacity="0"/></svg>
    <p class="echnote">Your second-best song rating with a 95%+ score in the last 6 months · colored pill: rank change · dotted: the typical player on each path · hover or tap the chart for a week</p></div>`}
document.addEventListener("click",e=>{const b=e.target.closest(".hrchart [data-hr-p],.hrchart [data-hr-r]"); if(!b)return; e.stopPropagation();
  const c=b.closest(".hrchart"); let r=c.dataset.r, h=c.dataset.h, win=c.dataset.win;
  if(b.dataset.hrR)r=b.dataset.hrR; else h=chartPick(c,"hrP",b.dataset.hrP,h)
  c.outerHTML=hrChart(c.dataset.n,{r,h,win})},true);
function hrChartTip(e){const sv=e.target.closest(".hrchart svg[data-hr]"); if(!sv)return; const c=sv.closest(".hrchart"), rc=sv.getBoundingClientRect();
  const w0=+c.dataset.w0, w1=+c.dataset.w1, win=+c.dataset.win, W=660, L=40, R=12, fx=Math.max(0,Math.min(1,((e.clientX-rc.left)/rc.width*W-L)/(W-L-R))), w=Math.round(w0+fx*(w1-w0));
  const rows=[0,1,2].filter(pi=>!c.dataset.h.includes("LRB"[pi])).map(pi=>{const s=hrSeries(c.dataset.n,pi,win); if(!s.length)return null; const e2=s.find(q=>q[0]===w), v=e2?e2[1]:null, t=hrAt(hrPool(pi,win),w);
    return v==null?null:`${PATHS[pi]} ${v.toFixed(1)}${t!=null?` (typical ${t.toFixed(1)})`:""}`}).filter(Boolean);
  const ln=sv.querySelector(".echx"), xx=L+fx*(W-L-R); ln.setAttribute("x1",xx); ln.setAttribute("x2",xx); ln.setAttribute("opacity",".5");
  tip.textContent=`Week ${w}${rows.length?"\n"+rows.join("\n"):"\nNot enough scores this week"}`; tip.hidden=false; placeTip(e.clientX,e.clientY)}
document.addEventListener("mousemove",e=>{if(e.target.closest(".hrchart svg[data-hr]"))hrChartTip(e); else document.querySelectorAll(".hrchart .echx[opacity='.5']").forEach(l=>l.setAttribute("opacity","0"))});
document.addEventListener("click",e=>{if(e.target.closest(".hrchart svg[data-hr]"))hrChartTip(e)});
// earlier weeks where this challenge's song was played on the same arrangement (any path); a God run counts once, at its last week
function pastKey(t){return String(t||"").toLowerCase().replace(/\s+/g," ").trim()}
function pastPlays(w,p,slot,song){const k=pastKey(song); if(!k||k==="n/a")return [];
  // one index of every challenge by song + arrangement, built on first use (scanning every week per card was slow on load)
  if(!pastPlays.ix){const ix={}; Object.keys(SB.weeks).map(Number).sort((a,b)=>b-a).forEach(pw=>(SB.weeks[pw]||[]).forEach(d=>{if(d[7]||!d[6].length)return; const key=pastKey(d[3])+"|"+arrP(pw,d[0],d[1]); (ix[key]=ix[key]||[]).push({w:pw,c:d})})); pastPlays.ix=ix}
  return (pastPlays.ix[k+"|"+arrP(w,p,slot)]||[]).filter(x=>x.w<w)}   // newest first
var PVN=[]; function pvName(e){if(!PVN)PVN=[]; const i=e[0]; let v=PVN[i]; if(v===undefined)v=PVN[i]=SB.names[i].replace(/[*~]+$/,""); return v}
var sbPv={};   // which "Played before" week is open on each card ("p|slot" -> week); all closed to start
function arrP(w,p,slot){const a=SB.arr&&SB.arr[w]&&SB.arr[w][p*9+slot]; return a||"LRB"[p]}
// a path pill never breaks onto two lines (e.g. "Alt. Lead")
function arrName(code){return (code.length>1?(code[0]==="B"?"Bonus ":"Alternate "):"")+PATHS["LRB".indexOf(code.slice(-1))]}
function arrC(code){return PATH_C["LRB".indexOf(code.slice(-1))]}
function arrOf(w,p,slot){const a=SB.arr&&SB.arr[w]&&SB.arr[w][p*9+slot]; return a?arrName(a):null}
function arrTag(w,p,slot){const a=SB.arr&&SB.arr[w]&&SB.arr[w][p*9+slot]; if(!a)return ""; const n=arrName(a);
  return `<span class="arrtag" style="--ac:${arrC(a)}" data-tip="This ${PATHS[p]} challenge is played on the song's ${n} arrangement${a.length>1?` (a ${a[0]==="B"?"bonus":"alternate"} arrangement inside the song)`:""}, not its ${PATHS[p]} one">Play ${n}</span>`}
function songPill(sg,id){return isOfficial(sg)?offPill():id?igPill(id):""}
