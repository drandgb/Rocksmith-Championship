// Admin: browse every player's banner image (the list comes from cards/stamp.json, which the banner job writes)
let BNA=null, bnaI=0, BNA_REQ=null, BNA_ASK=undefined;
function bnaSection(){if(!ACCT.admin)return "";
  if(!BNA){BNA=[]; fetch(`cards/stamp.json?t=${Date.now()}`).then(r=>r.ok?r.json():null).catch(()=>null).then(j=>{BNA_REQ=j&&j.req||null;
      const ns=j&&j.names?Object.values(j.names):(ACCT.claims||[]).filter(c=>c.status==="approved").map(c=>c.player);
      BNA=[...new Set(ns)].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"})); bnaDraw()});}
  else setTimeout(bnaDraw,0);
  return `<div class="adm acctsec" id="bnadm"></div>`}
function bnaDraw(){const el=$("bnadm"); if(!el)return;
  if(!BNA||!BNA.length){el.innerHTML=`<h3>Player banners</h3><p class="dim">${BNA?"Loading banners…":"No banners yet."}</p>`;return}
  bnaI=(bnaI+BNA.length)%BNA.length; const n=BNA[bnaI], src=`cards/${bnSlug(n)}.png`;
  el.innerHTML=`<h3>Player banners <small class="dim">${BNA.length}</small></h3>
    <div class="row bnarow"><button type="button" class="btn ghost" data-bna="-1" aria-label="Previous banner">‹</button><select data-bnapick aria-label="Player banner">${BNA.map((x,i)=>`<option value="${i}"${i===bnaI?" selected":""}>${esc(x)}</option>`).join("")}</select><button type="button" class="btn ghost" data-bna="1" aria-label="Next banner">›</button></div>
    <a class="bnaimg" href="${src}" target="_blank" rel="noopener"><img src="${src}?t=${Date.now()}" alt="${esc(n)}'s banner" onerror="this.replaceWith(Object.assign(document.createElement('p'),{className:'dim',textContent:'No banner image for this player yet.'}))"></a>
    <div class="bnurl"><code>${esc(BN_SITE)}${src}</code></div>${bnaRedrawRow()}${bnaPreviewRow()}`; setTimeout(bnaPreviewFit,0)}
// Admin: preview any player's banner, drawn live on the page from today's data (only the one picked, nothing is saved)
var BNA_PV="";
function bnaPreviewRow(){const names=PLAYERS.map(p=>p[0]).sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"}));
  return `<div class="bnapv"><h4>Preview any player's banner</h4><p class="dim">Drawn here from the site's data, so you can see how a banner would look before the player claims their profile. Nothing is saved.</p>
    <div class="row"><input list="bnapvlist" data-bnapv placeholder="Type a player's name" value="${esc(BNA_PV)}" autocomplete="off"><datalist id="bnapvlist">${names.map(n=>`<option value="${esc(n)}">`).join("")}</datalist></div>
    ${BNA_PV&&byName[BNA_PV]?`<div class="bnprev" id="bnapvbox"><div>${bannerHtml(BNA_PV)}</div></div>`:BNA_PV?`<p class="dim">No player called “${esc(BNA_PV)}”.</p>`:""}</div>`}
function bnaPreviewFit(){const pv=$("bnapvbox"); if(!pv)return; const inner=pv.firstElementChild; bnFit(pv);
  const fit=()=>{const z=Math.min(1,pv.clientWidth/700); inner.style.transform=`scale(${z})`; pv.style.height=Math.ceil(150*z)+"px"}; fit(); requestAnimationFrame(fit)}
document.addEventListener("change",e=>{const i=e.target.closest("[data-bnapv]"); if(!i)return; const v=i.value.trim(); BNA_PV=PLAYERS.map(p=>p[0]).find(n=>n.toLowerCase()===v.toLowerCase())||v; bnaDraw()});
// Host tab: Fetch scores and Update website. They ask the scoreboard sheet's own script (drandTools, section 10) to run
// its "Faster fetch the latest scores" for the newest week, or to send the scoreboard (or the full sheet) to the website.
// The script checks that the caller is logged in here as an admin, or as a claimed player who has hosted.
// FETCH_URL is that script's web app address; while it's empty the sections aren't shown.
const FETCH_URL="https://script.google.com/macros/s/AKfycbwrgj1h9UXB4Syh3BTMe84t_5WLeNMTjAz91m5A2L2Am8sgTq0jpdPnSUAD6QFOxmlBog/exec";
let FETCH_ST={busy:"",res:null,at:0,what:""}, SITEUP_ST={busy:"",res:null,at:0,what:""};
const hostRunOk=()=>{try{return !!FETCH_URL&&acctOn()&&(ACCT.admin||hostVerified())}catch(e){return false}};
const hostRunAt=t=>t?new Date(t).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}):"";
async function hostRunCall(action,signal,extra,onWait){let token="";
  // each run gets an id; the sheet's script keeps its answer under it, so if the connection drops while it runs (phones often drop long requests) the page asks for the answer instead
  const runId=/^(fetch|add|update|rescan|check|correct|manual)$/.test(action)?Date.now().toString(36)+Math.random().toString(36).slice(2,8):"";
  const post=(body,sig)=>fetch(FETCH_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(body),signal:sig}).then(r=>r.json());
  const cancelled={ok:false,cancelled:true,error:"Canceled. If the sheet had already started the update, it will still finish."};
  try{const {data}=await ACCT.sb.auth.getSession(); token=data&&data.session&&data.session.access_token; if(!token)throw new Error("You're not logged in.");
    // (a plain-text body, so the browser sends it straight to the script without a separate permission request)
    return await post(Object.assign({},extra||{},{action,token},runId?{runId}:{},{byPlayer:ACCT.claim&&ACCT.claim.status==="approved"?ACCT.claim.player:null}),signal)}catch(x){if(x&&x.name==="AbortError")return cancelled;
    const lost="Couldn't reach the sheet's script: "+(x&&x.message||x)+". If it was running, it may still have finished; check the sheet.";
    if(!runId||!token)return {ok:false,error:lost};
    if(onWait)onWait(); const until=Date.now()+8*60000;
    while(Date.now()<until){await new Promise(res=>setTimeout(res,15000)); if(signal&&signal.aborted)return cancelled;
      let s=null; try{s=await post({action:"status",runId,token},signal)}catch(y){if(y&&y.name==="AbortError")return cancelled; continue}
      if(s&&s.pending)continue;
      if(s&&!s.ok&&/Unknown request/.test(s.error||""))return {ok:false,error:lost};   // the sheet's script is older and can't say
      if(s)return s}
    return {ok:false,unknown:true,error:"No answer: the connection dropped and the sheet's script hadn't reported back after 8 minutes. It may still have finished; check the sheet."}}}
const hostRunRedraw=()=>{try{if($("acct").open&&(ACCT.tab==="host"||ACCT.tab==="admin"))acctDraw()}catch(x){}};
// the week to fetch: any week from 440 to the newest on the scoreboard sheet; by default the newest one whose forum post link is added
let FETCH_W=null;
const fetchWeeks=()=>Object.keys(SB.weeks).map(Number).filter(w=>w>=440).sort((a,b)=>b-a);
// the Week row (React app and Fetch scores share the same pick)
const fetchWkRow=(id,off)=>{const fw=fetchWeek(); return `<div class="row fetchwk"><label class="dim" for="${id}">Week</label><select id="${id}" data-fetchw${off?" disabled":""}>${fetchWeeks().map(w=>`<option value="${w}"${w===fw?" selected":""}>Week ${w}${WPOSTS[w]?"":" (no forum post link yet)"}</option>`).join("")}</select></div>`};
const fetchWeek=()=>{const L=fetchWeeks(); if(FETCH_W&&L.includes(FETCH_W))return FETCH_W; return L.find(w=>typeof WPOSTS!=="undefined"&&WPOSTS[w])||L[0]};
function fetchSection(){if(!hostRunOk())return ""; const S=FETCH_ST, r=S.res, pl=(n,w)=>`${n} ${w}${n===1?"":"s"}`, fw=fetchWeek();
  const list=(t,L)=>L&&L.length?`<details class="fetchl"><summary>${esc(t)} (${L.length})</summary><ul>${L.map(x=>`<li>${esc(String(x).replace(/^\s*-\s*/,""))}</li>`).join("")}</ul></details>`:"";
  const out=!r?"":r.ok?`${S.week&&r.week&&+r.week!==S.week?`<p class="fetcherr">The sheet's script ran it for Week ${esc(String(r.week))}, not Week ${S.week}: it needs the updated drandTools.gs to pick a week.</p>`:""}<p class="fetchok">✓ Week ${esc(String(r.week))} at ${esc(hostRunAt(S.at))}: ${pl((r.added||[]).length,"new score")}, ${(r.updated||[]).length} updated, ${(r.skipped||[]).length} skipped · website update ${r.site==="full"?"started: the full update, since it's an older week (live in about 5 minutes)":r.site==="queued"?"starts within a minute":"started (live in about 3 minutes)"}${r.notMarked?` · ${pl(r.notMarked,"score")} still to mark in the Score Assistant: run ${S.what==="add"?"it":"the fetch"} again`:""}</p>${list("New scores",r.added)}${list("Updated",r.updated)}${list("Skipped",r.skipped)}${list("Not added: no table on the sheet has the song and path, so they stay approved in the Score Assistant",r.unmatched)}`:`<p class="fetcherr">${esc(/Unknown request/.test(r.error||"")&&S.what==="add"?"The sheet's script doesn't have this yet: paste the newest drandTools.gs into the sheet's script and deploy it again.":r.error||"The fetch didn't finish.")}</p>`;
  return `<div class="acctsec fetchsec"><h3>Fetch scores</h3><p class="dim">Runs the scoreboard sheet's “Faster fetch the latest scores (drand)” for the week you pick (back to Week 440), then updates the website. It can take up to 3 minutes. It finishes and goes in the log even if you close this page; keep it open to see the result here. “Add fetched scores” only adds the scores that were already fetched, for when a fetch ran out of time.</p>${fetchWkRow("fetchw",S.busy)}<div class="row"><button type="button" class="btn" data-fetchrun="fetch"${S.busy?" disabled":""}>${S.busy==="fetch"?(S.checking?"Connection dropped, checking with the sheet…":"Fetching… please wait"):"Fetch the latest scores"}</button> <button type="button" class="btn ghost" data-fetchrun="add"${S.busy?" disabled":""} title="The sheet's “Only add fetched scores (no fetch)”: adds the scores that were already fetched, without fetching again">${S.busy==="add"?(S.checking?"Connection dropped, checking with the sheet…":"Adding… please wait"):"Add fetched scores (no fetch)"}</button></div>${out}</div>`}
// (the second button is the sheet's "Only add fetched scores (no fetch)": the same, without fetching first)
document.addEventListener("click",async e=>{const b=e.target.closest("[data-fetchrun]"); if(!b||FETCH_ST.busy||!hostRunOk())return; const what=b.dataset.fetchrun==="add"?"add":"fetch";
  const week=fetchWeek();
  if(!confirm(what==="add"?`Add the scores that were already fetched to the Week ${week} sheet and update the website? (Nothing is fetched first.)`:`Fetch the latest scores, add them to the Week ${week} sheet and update the website?`))return;
  FETCH_ST={busy:what,res:null,at:0,week}; hostRunRedraw();
  const res=await hostRunCall(what,undefined,{week},()=>{FETCH_ST.checking=true; hostRunRedraw()}); FETCH_ST={busy:"",res,at:Date.now(),what,week}; hostRunRedraw(); runLogSave(what,res)});
document.addEventListener("change",e=>{if(e.target.matches&&e.target.matches("[data-fetchw]")){FETCH_W=+e.target.value; hostRunRedraw()}});
// Add a score by hand: one player's mastery %, streak and score on one scoreboard of the picked week (the sheet's script adds it like
// a fetched score: formatted for the player's class, a 100% in red, the table sorted, a lower or equal score skipped; then the website updates)
let ADD_ST={busy:false,res:null,at:0,f:{path:0,col:null,player:"",pct:"",streak:"",score:""}};
// Host tab: Change a player's class. Pick a player (this week's new ones first, then by the last week they played, like the
// other player lists), set Lead, Rhythm and Bass, and Change writes only the paths that changed to PlayersList (after an
// "Are you sure?"), formats the newest Week sheet and starts the website update (the sheet's script, drandSetClass_).
var CHC={n:"",v:[null,null,null],busy:false,res:null}, CHC_SET={};   // CHC_SET: classes changed here, until the website catches up
const CHC_OPT=["B","I","A","M","F"], CHC_NAME={...TIER_NAME,F:"FreeBird"};
function chClsSection(){if(!hostRunOk())return ""; const cur=CHC.n?(hmPlCls(CHC.n)||""):"", now=pi=>CHC_SET[CHC.n.toLowerCase()+"|"+pi]||(/[BIAMF]/.test(cur[pi]||"")?cur[pi]:""), val=pi=>CHC.v[pi]!=null?CHC.v[pi]:now(pi);
  const fresh=Object.keys(PL_NEW).filter(n=>!PLAYERS.some(p=>p[0].toLowerCase()===n.toLowerCase())).sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"}));
  const rest=PLAYERS.slice().sort((a,b)=>b[2]-a[2]||a[0].localeCompare(b[0],undefined,{sensitivity:"base"}));
  const changed=CHC.n?[0,1,2].filter(pi=>val(pi)!==now(pi)):[];
  return `<div class="acctsec fetchsec chcls"><h3>Change a player's class</h3><p class="dim">Changes their classes in PlayersList, then formats the player names in Week ${TW_MAX} and updates the website.</p>
    <div class="row"><select data-chcn aria-label="Player"${CHC.busy?" disabled":""}><option value="">Pick a player</option>${fresh.length?`<optgroup label="New this week">${fresh.map(n=>`<option value="${esc(n)}"${n===CHC.n?" selected":""}>${esc(n)}</option>`).join("")}</optgroup>`:""}<optgroup label="Most recently active first">${rest.map(p=>`<option value="${esc(p[0])}"${p[0]===CHC.n?" selected":""}>${esc(p[0])} · last played wk ${p[2]}</option>`).join("")}</optgroup></select></div>
    ${CHC.n?`<div class="row chclsp">${[0,1,2].map(pi=>`<label style="--pc:${PATH_C[pi]}"><b>${PATHS[pi]}</b><select data-chcp="${pi}"${CHC.busy?" disabled":""}>${now(pi)?"":`<option value=""${val(pi)===""?" selected":""}>none</option>`}${CHC_OPT.map(L=>`<option value="${L}"${val(pi)===L?" selected":""}>${CHC_NAME[L]}</option>`).join("")}</select></label>`).join("")}</div>
    ${cur?"":`<p class="dim">${esc(CHC.n)} isn't in PlayersList yet: add them first (Messages for players, or in the sheet).</p>`}
    <div class="row"><button type="button" class="btn" data-chcgo${!cur||!changed.length||CHC.busy?" disabled":""}>${CHC.busy?"Changing…":"Change"}</button>${changed.length?`<span class="dim">${esc(changed.map(pi=>`${PATHS[pi]}: ${now(pi)?CHC_NAME[now(pi)]:"none"} → ${CHC_NAME[val(pi)]}`).join(" · "))}</span>`:""}</div>`:""}
    ${CHC.res?`<p class="${CHC.res.ok?"fetchok":"fetcherr"}">${esc(CHC.res.msg)}</p>`:""}</div>`}
const chcDraw=()=>{const el=document.querySelector(".acctdlg .chcls"); if(el)el.outerHTML=chClsSection()};
document.addEventListener("change",e=>{const a=e.target.closest("[data-chcn]"); if(a){CHC={n:a.value,v:[null,null,null],busy:false,res:null}; chcDraw(); return}
  const b=e.target.closest("[data-chcp]"); if(b){CHC.v[+b.dataset.chcp]=b.value; CHC.res=null; chcDraw()}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-chcgo]"); if(!b||b.disabled||CHC.busy||!hostRunOk()||!CHC.n)return; const cur=hmPlCls(CHC.n)||"", now=pi=>CHC_SET[CHC.n.toLowerCase()+"|"+pi]||(/[BIAMF]/.test(cur[pi]||"")?cur[pi]:"");
  const ch=[0,1,2].filter(pi=>CHC.v[pi]!=null&&CHC.v[pi]!==now(pi)&&CHC.v[pi]); if(!ch.length)return;
  if(!confirm(`Are you sure you want to change ${CHC.n}'s class${ch.length>1?"es":""} in PlayersList?\n\n${ch.map(pi=>`${PATHS[pi]}: ${now(pi)?CHC_NAME[now(pi)]:"none"} → ${CHC_NAME[CHC.v[pi]]}`).join("\n")}\n\nThen the player names in Week ${TW_MAX} are formatted and the website updates.`))return;
  CHC.busy=true; CHC.res=null; chcDraw(); const ok=[], bad=[];
  for(const pi of ch){const r=await hostRunCall("setclass",undefined,{week:TW_MAX,player:CHC.n,path:pi,cls:CHC.v[pi],from:now(pi),blank:!now(pi)}); try{runLogSave("setclass",r)}catch(z){}
    if(r&&r.ok){ok.push(`${CHC_NAME[CHC.v[pi]]} ${PATHS[pi]}`); CHC_SET[CHC.n.toLowerCase()+"|"+pi]=CHC.v[pi]} else {bad.push(r&&/Unknown request/.test(r.error||"")?"The sheet's script needs the updated drandTools.gs for this.":(r&&r.error)||`${PATHS[pi]} wasn't changed.`); break}}
  CHC.busy=false; CHC.v=[null,null,null]; CHC.res=bad.length?{ok:false,msg:(ok.length?`Changed ${andList(ok)}. `:"")+bad.join(" ")}:{ok:true,msg:`${CHC.n} is now ${andList(ok)} in PlayersList. The website updates in a few minutes.`}; chcDraw()});
function addScoreSection(){if(!hostRunOk())return ""; const S=ADD_ST, F=S.f, w=fetchWeek(), cards=(SB.weeks[w]||[]).filter(c=>c[0]===F.path&&c[3]&&!/^n\/a$/i.test(c[3]));
  const col=cards.some(c=>(c[0]*9+c[1])*5===F.col)?F.col:cards.length?(cards[0][0]*9+cards[0][1])*5:null, r=S.res, dec=/[.,]\d/.test(F.pct);
  const out=!r?"":r.ok?`<p class="fetchok">✓ Week ${esc(String(r.week))} at ${esc(hostRunAt(S.at))}: ${(r.added||[]).length?"added":(r.updated||[]).length?"updated":"not changed (the sheet already has a higher or equal score for them)"}${r.site?" · website update started (live in about 3 minutes)":""}</p>`:`<p class="fetcherr">${esc(r.error||"It wasn't added.")}</p>`;
  return `<div class="acctsec fetchsec addsc"><h3>Add a score</h3><p class="dim">Adds one score to the picked week's sheet like a fetched one: the player's name is formatted for their class, a 100% shows in red and the scoreboard is sorted. A lower or equal score than theirs on the sheet is skipped. The mastery % and streak are needed, and the score too when the % has decimals.</p>${fetchWkRow("addw",S.busy)}
    <div class="row fetchwk"><label class="dim" for="addpath">Path</label><select id="addpath" data-addf="path"${S.busy?" disabled":""}>${PATHS.map((p,i)=>`<option value="${i}"${i===F.path?" selected":""}>${p}</option>`).join("")}</select></div>
    <div class="row fetchwk"><label class="dim" for="addcol">Scoreboard</label><select id="addcol" data-addf="col"${S.busy?" disabled":""}>${cards.map(c=>{const v=(c[0]*9+c[1])*5; return `<option value="${v}"${v===col?" selected":""}>${esc(c[2])} · ${esc(c[3])}</option>`}).join("")||`<option value="">No scoreboards</option>`}</select></div>
    <div class="row addin"><label><span class="dim">Player</span><input id="addplayer" data-addf="player" list="addplayers" autocomplete="off" value="${esc(F.player)}"></label><label><span class="dim">Mastery %</span><input id="addpct" data-addf="pct" inputmode="decimal" placeholder="98.5" value="${esc(F.pct)}"></label><label><span class="dim">Streak</span><input id="addstreak" data-addf="streak" inputmode="numeric" value="${esc(F.streak)}"></label><label><span class="dim" id="addscorel">Score${dec?"":" (optional)"}</span><input id="addscore" data-addf="score" inputmode="numeric" value="${esc(F.score)}"></label></div>
    <datalist id="addplayers">${PLAYERS.map(p=>p[0]).sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"})).map(n=>`<option value="${esc(n)}">`).join("")}</datalist>
    <div class="row"><button type="button" class="btn" data-addrun${S.busy||col==null?" disabled":""}>${S.busy?"Adding… please wait":"Add the score"}</button></div>${out}</div>`}
document.addEventListener("input",e=>{const k=e.target.dataset&&e.target.dataset.addf; if(!k||k==="path"||k==="col")return; ADD_ST.f[k]=e.target.value;
  if(k==="pct"&&$("addscorel"))$("addscorel").textContent=/[.,]\d/.test(e.target.value)?"Score":"Score (optional)"});
document.addEventListener("change",e=>{const k=e.target.dataset&&e.target.dataset.addf; if(k!=="path"&&k!=="col")return; ADD_ST.f[k]=+e.target.value; if(k==="path")ADD_ST.f.col=null; hostRunRedraw()});
document.addEventListener("click",async e=>{if(!e.target.closest("[data-addrun]")||ADD_ST.busy||!hostRunOk())return; const F=ADD_ST.f, w=fetchWeek();
  const sel=$("addcol"), col=sel&&sel.value!==""?+sel.value:null, card=(SB.weeks[w]||[]).find(c=>(c[0]*9+c[1])*5===col);
  const typed=(F.player||"").trim(), known=PLAYERS.map(p=>p[0]).find(n=>n.toLowerCase()===typed.toLowerCase()), player=known||typed;
  const pct=(F.pct||"").trim().replace(",","."), streak=(F.streak||"").trim(), score=(F.score||"").trim().replace(/[,\s]/g,"");
  const err=!card?"Pick a scoreboard.":!player?"Type the player.":!/^\d{1,3}(\.\d{1,2})?$/.test(pct)||+pct>100?"The mastery % must be a number from 0 to 100 (up to 2 decimals).":!/^\d+$/.test(streak)?"Type the streak (a whole number).":score&&!/^\d+$/.test(score)?"The score must be a whole number.":pct.includes(".")&&!score?"A mastery % with decimals needs the score too.":"";
  if(err){ADD_ST.res={ok:false,error:err}; ADD_ST.at=Date.now(); hostRunRedraw(); return}
  if(!confirm(`Add ${player}${known?"":" (a new name: not on the player list)"} to Week ${w} · ${PATHS[card[0]]} ${card[2]} · ${card[3]}: ${pct}% · streak ${streak}${score?` · score ${score}`:""}?`))return;
  ADD_ST.busy=true; ADD_ST.res=null; hostRunRedraw();
  const res=await hostRunCall("manual",undefined,{week:w,path:PATHS[card[0]],song:card[3],column:col,player,pct,streak,score});
  ADD_ST.busy=false; ADD_ST.res=res; ADD_ST.at=Date.now(); if(res&&res.ok)Object.assign(ADD_ST.f,{player:"",pct:"",streak:"",score:""}); hostRunRedraw(); try{runLogSave("manual",res)}catch(x){}});
// Check scores against the Score Assistant: scores on the newest week's sheet that don't match the player's best entry in the
// Score Assistant: higher than every entry (e.g. a misread streak corrected since), or lower than an entry that's already
// been added (corrected upwards after it was added, so the fetch won't add it again).
// Correct changes that row to the best entry, sorts the sheet and updates the website (the sheet script's check and correct)
let CHK_ST={busy:"",res:null,at:0,fix:{}};
function chkSection(){if(!hostRunOk())return ""; const S=CHK_ST, r=S.res, show=L=>(L||[]).map(v=>v==null||v===""?"–":typeof v==="number"&&v>=1000?v.toLocaleString("en-US"):v).join(" / ");
  const item=(m,i)=>{const f=S.fix[m.column+"|"+m.player]||{}, done=f.res&&f.res.ok;
    return `<li><span class="tylink" data-sbw="${r.week}" data-sbp="${PATHS.indexOf(m.path)}" data-sbn="${esc(m.player)}" title="Open on the Scoreboard">${esc(m.path)} ${esc(m.level)}</span> · <b>${esc(m.player)}</b> · ${esc(m.song)}${m.idx!=null&&m.idx!==""?` · <span class="dim">check entry #${esc(String(m.idx))} in the React app</span>`:""}<br><small>${m.direction==="moved"?`<b>left over</b> · ${esc(show(m.sheet))} has no entry here, and their entry with exactly these values is on ${esc(m.movedTo||"another challenge")} now`:m.direction==="missing"?`<b>missing from the sheet</b> · added in the Score Assistant: best entry ${esc(show(m.best))}`:`sheet ${esc(show(m.sheet))} → best entry ${esc(show(m.best))}${m.direction==="up"?" ▲":m.direction==="down"?" ▼":""}`} <span class="dim">(% / streak / score · ${m.entries} entr${m.entries===1?"y":"ies"})</span></small>
      ${done?`<p class="fetchok">✓ ${m.direction==="moved"?"Deleted":m.direction==="missing"?"Added":"Corrected"}${f.res.site==="full"?" · full website update started (older week: about 5 minutes)":f.res.site==="queued"?" · website update starts within a minute":" · website update started"}</p>`:`<button type="button" class="btn ghost" data-chkfix="${i}"${f.busy||S.busy?" disabled":""}>${m.direction==="moved"?(f.busy?"Deleting…":"Delete"):m.direction==="missing"?(f.busy?"Adding…":"Add"):(f.busy?"Correcting…":"Correct")}</button>${f.res&&!f.res.ok?`<p class="fetcherr">${esc(f.res.error||"It didn't work.")}</p>`:""}`}</li>`};
  const out=!r?"":r.ok?(r.mismatches&&r.mismatches.length?`<p class="fetcherr">Week ${esc(String(r.week))} at ${esc(hostRunAt(S.at))}: ${r.mismatches.length} score${r.mismatches.length===1?" doesn't":"s don't"} match the player's best entry in the Score Assistant (or ${r.mismatches.length===1?"is":"are"} missing from the sheet)</p><ul class="chklist">${r.mismatches.map(item).join("")}</ul>`:`<p class="fetchok">✓ Week ${esc(String(r.week))} at ${esc(hostRunAt(S.at))}: every score on the sheet matches the player's best entry in the Score Assistant</p>`)
    :`<p class="fetcherr">${esc(/Unknown request/.test(r.error||"")?"The sheet's script doesn't have this yet: paste the newest drandTools.gs into the sheet's script and deploy it again.":r.error||"The check didn't finish.")}</p>`;
  return `<div class="acctsec fetchsec"><h3>Check scores against the Score Assistant</h3><p class="dim">Finds scores on the picked week's sheet that don't match the player's best entry for that song and path in the Score Assistant, counting values corrected there: higher than every entry (for example a streak that was misread too high and corrected since), or lower than an entry that was corrected after it was added. Also finds players whose entry is marked added (PUSHED) but who aren't on that table at all. And a row with no entry whose exact %, streak and score are on one of the player's entries for another song or path that week: that entry was moved there in the Score Assistant, so the row is left over. Correct changes the row to their best entry, Add puts a missing one on the sheet and Delete takes a left-over row off; each sorts the sheet and updates the website (the full update for weeks older than the three newest). Scores with no entry at all (added to the sheet by hand) are left alone.</p>${fetchWkRow("chkw",S.busy)}<div class="row"><button type="button" class="btn" data-chkrun${S.busy?" disabled":""}>${S.busy?(S.checking?"Connection dropped, checking with the sheet…":"Checking…"):"Check scores"}</button></div>${out}</div>`}
document.addEventListener("click",async e=>{if(!e.target.closest("[data-chkrun]")||CHK_ST.busy||!hostRunOk())return;
  CHK_ST={busy:"check",res:null,at:0,fix:{}}; hostRunRedraw();
  const res=await hostRunCall("check",undefined,{week:fetchWeek()},()=>{CHK_ST.checking=true; hostRunRedraw()}); CHK_ST={busy:"",res,at:Date.now(),fix:{}}; hostRunRedraw(); runLogSave("check",res)});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-chkfix]"); if(!b||CHK_ST.busy||!hostRunOk())return; const r=CHK_ST.res, m=r&&r.mismatches&&r.mismatches[+b.dataset.chkfix]; if(!m)return;
  const k=m.column+"|"+m.player; if(CHK_ST.fix[k]&&CHK_ST.fix[k].busy)return;
  if(m.direction==="missing"){   // (added in the Score Assistant but not on the sheet: the same as Add a score by hand, with their best entry)
    const [pct,streak,score]=m.best.map(v=>v==null?"":String(v).replace(/[%,\s]/g,""));
    if(!confirm(`Add ${m.player} to the Week ${r.week} sheet · ${m.path} ${m.level} · ${m.song}: ${pct}% · streak ${streak}${score?` · score ${score}`:""}, sort the sheet and update the website?`))return;
    CHK_ST.fix[k]={busy:true}; hostRunRedraw();
    const res=await hostRunCall("manual",undefined,{week:r.week,path:m.path,song:m.song,column:m.column,player:m.player,pct,streak,score},()=>{});
    CHK_ST.fix[k]={res}; hostRunRedraw(); runLogSave("manual",res); return}
  if(m.direction==="moved"?!confirm(`Delete ${m.player}'s ${m.path} ${m.level} row (${m.sheet.join(" / ")}) from the Week${r.week} sheet? Their entry with these values is on ${m.movedTo||"another challenge"} now. Then sort the sheet and update the website.`):!confirm(`Change ${m.player}'s ${m.path} ${m.level} score on the Week${r.week} sheet from ${m.sheet.join(" / ")} to ${m.best.join(" / ")}, sort the sheet and update the website?`))return;
  CHK_ST.fix[k]={busy:true}; hostRunRedraw();
  const res=await hostRunCall("correct",undefined,{week:r.week,column:m.column,player:m.player,sheet:m.sheet.map(String)},()=>{});
  CHK_ST.fix[k]={res}; hostRunRedraw(); runLogSave("correct",res)});
// Update website: the sheet's "Send scoreboard to website now" and "Send full sheet to website now"
function siteUpSection(){if(!hostRunOk())return ""; const S=SITEUP_ST, r=S.res, full=S.what==="rescan";
  const out=!r?"":r.ok?`<p class="fetchok">✓ ${full?"Full update":"Website update"} started at ${esc(hostRunAt(S.at))} · live in about ${full?5:3} minutes</p>`:`<p class="fetcherr">${esc(r.error||"The update didn't start.")}</p>`;
  return `<div class="acctsec fetchsec"><h3>Update website</h3><p class="dim">Sends the scoreboard sheet to the website now. The latest scoreboard is the usual one (about 3 minutes). The full sheet re-reads every week, for after correcting an older week (about 5 minutes).</p><div class="row"><button type="button" class="btn" data-siteup="update"${S.busy?" disabled":""}>${S.busy==="update"?(S.checking?"Connection dropped, checking with the sheet…":"Starting… please wait"):"Update from the latest scoreboard"}</button> <button type="button" class="btn ghost" data-siteup="rescan"${S.busy?" disabled":""}>${S.busy==="rescan"?(S.checking?"Connection dropped, checking with the sheet…":"Starting… please wait"):"Update from the full sheet"}</button></div>${out}</div>`}
document.addEventListener("click",async e=>{const b=e.target.closest("[data-siteup]"); if(!b||!hostRunOk())return; const what=b.dataset.siteup;
  if(SITEUP_ST.busy)return;   // (no cancelling: once the sheet's script has the request, it finishes anyway)
  if(what==="rescan"&&!confirm("Re-read every week from the scoreboard sheet and update the website? It takes about 5 minutes."))return;
  SITEUP_ST={busy:what,res:null,at:0,what}; hostRunRedraw();
  const res=await hostRunCall(what,undefined,undefined,()=>{SITEUP_ST.checking=true; hostRunRedraw()}); SITEUP_ST={busy:"",res,at:Date.now(),what}; hostRunRedraw(); runLogSave(what,res)});
// Redraw all banners: asks the banner job (every 10 minutes) to redraw every banner on its next run (banner_redraw.sql)
function bnaRedrawRow(){if(BNA_ASK===undefined){BNA_ASK=null; ACCT.sb.from("banner_redraw").select("at,by_player").order("at",{ascending:false}).limit(1).then(({data,error})=>{BNA_ASK=error?false:(data&&data[0])||0; bnaDraw()})}
  const a=BNA_ASK, waiting=a&&(!BNA_REQ||new Date(a.at)>new Date(BNA_REQ)), when=t=>new Date(t).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
  return `<div class="row bnaredraw"><button type="button" class="btn" data-bnaredraw${waiting||a===false?" disabled":""}>Redraw all banners</button><span class="dim">${a===false?"Not set up yet: run build/supabase/banner_redraw.sql in Supabase.":waiting?`Asked ${esc(when(a.at))}${a.by_player?` by ${esc(a.by_player)}`:""} · redrawing within about 10 minutes`:BNA_REQ?`Last redrawn on request ${esc(when(BNA_REQ))}`:"Every banner is redrawn after a new week's results anyway"}</span></div>`}
document.addEventListener("click",async e=>{if(!e.target.closest("[data-bnaredraw]")||!ACCT.admin)return;
  const {error}=await ACCT.sb.from("banner_redraw").insert({by_player:ACCT.claim&&ACCT.claim.player||null});
  if(error){alert(/relation|does not exist|schema cache/i.test(error.message)?"Not set up yet: run build/supabase/banner_redraw.sql in Supabase.":"Couldn't ask for it: "+error.message);return}
  BNA_ASK=undefined; bnaDraw()});
document.addEventListener("click",e=>{const b=e.target.closest("[data-bna]"); if(!b)return; bnaI+=+b.dataset.bna; bnaDraw()});
document.addEventListener("change",e=>{const s=e.target.closest("[data-bnapick]"); if(!s)return; bnaI=+s.value; bnaDraw()});
function bnMount(n){
  const pv=$("bnprev"); if(!pv)return; const inner=pv.firstElementChild;
  bnFit(pv);
  const fit=()=>{const w=pv.clientWidth, z=Math.min(1,w/700); inner.style.transform=`scale(${z})`; pv.style.height=Math.ceil(150*z)+"px"};
  fit(); requestAnimationFrame(fit);
  const st=$("bnstat"), img=new Image();
  img.onload=()=>{if(st){st.className="bnstat ok";st.textContent="✓ Your banner image is live and ready to use."}};
  img.onerror=()=>{if(st){st.className="bnstat wait";st.textContent="Your banner image is being made. It's usually ready within 10 to 20 minutes of your claim being approved. You can add the link now; the picture appears as soon as it's ready."}};
  img.src=`cards/${bnSlug(n)}.png?t=${Date.now()}`;
}
function acctDraw(msg,err){
  acctUnmount();
  if(!ACCT.ready){$("acctbody").innerHTML=`<h3>Your profile</h3><p class="dim">Loading…</p>`;return}
  const b=$("acctbody"), note=(msg?`<p class="msg">${esc(msg)}</p>`:"")+(err?`<p class="err">${esc(err)}</p>`:"");
  if(!ACCT.user){b.innerHTML=`<h3>Log in</h3><p>Logging in lets you claim your player profile, so you can view your own stats page and submit one rating per song for each path (Lead, Rhythm and Bass) on the Scoreboard.</p><p>Type your email and we'll send you a login link. No password needed.</p><input id="acctemail" type="email" autocomplete="email" placeholder="you@example.com" value="${esc(ACCT.pendingEmail||"")}"><div class="row"><button type="button" class="btn" data-acct="send">Email me a login link</button></div>${note}
    <div class="acctsec"><h3>Got a code?</h3><p class="dim">Opened the email on another device? Type the code from the email here to log in on this one. Make sure your email is filled in above first.</p><input id="acctcode" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Code from the email"><div class="row"><button type="button" class="btn ghost" data-acct="code">Log in with code</button></div></div>`;return}
  const pendN=ACCT.admin?ACCT.claims.filter(c=>c.status==="pending").length:0;
  if(!ACCT.admin&&ACCT.tab==="admin")ACCT.tab="me";
  if(ACCT.tab==="host"&&!hostTab())ACCT.tab=ACCT.admin?"admin":"me"; if(ACCT.tab==="wm"&&!wmTab())ACCT.tab="me"; try{if(wmTab())wmDataLoad()}catch(e){}   // hosts: start loading the Week Maker's data before its tab is opened
  if(ACCT.tab==="banner"&&!(ACCT.claim&&ACCT.claim.status==="approved"))ACCT.tab="me";
  // tabs: Your profile, Manage account, and (for admins) Admin with a badge for claims waiting
  const tb=(k,label)=>`<button type="button" role="tab" data-accttab="${k}" aria-selected="${ACCT.tab===k}">${label}</button>`;
  const appr=ACCT.claim&&ACCT.claim.status==="approved";
  if((ACCT.tab==="week"||ACCT.tab==="learn"||ACCT.tab==="wrapped")&&!appr)ACCT.tab="me";
  if(ACCT.tab==="wrapped"&&!wrapTabOn(ACCT.claim&&ACCT.claim.player))ACCT.tab="me";
  // the passes stay (alert and badges) until you dismiss the alert with its ✕
  if(ACCT.tab==="week"){const n=ACCT.claim.player; ACCT.ywShown=ywUnseen(n)}
  const ywN=appr?ywUnseen(ACCT.claim.player).length:0, sdN=appr?seasUnseen(ACCT.claim.player).length:0;
  const tabs=`<div class="accttabs" role="tablist">${tb("me","Your profile")}${appr?tb("week",`Your week${ywN?`<span class="nbadge nbyel" title="Passed ${ywN} time${ywN===1?"":"s"} · the ✕ on the alert dismisses it">⬇️</span>`:""}${sdN?`<span class="nbadge nbyel" title="Your season ranking is in danger on ${sdN} path${sdN===1?"":"s"} · the ✕ on the alert dismisses it">🏁</span>`:""}`):""}${appr?tb("learn","Learning goals"):""}${hostTab()?tb("host",hostTabLabel()):""}${wmTab()?tb("wm","Week Maker"):""}${ACCT.admin?tb("admin",`Admin${rpBadge()}${(()=>{const t=tyNewN(); return t?`<span class="nbadge nbemo" title="${t} likely typo${t===1?"":"s"} in this week's scoreboard">🔍</span>`:""})()}${pendN?`<span class="nbadge nbemo" title="${pendN} claim${pendN===1?"":"s"} waiting for approval">👤</span>`:""}`):""}${appr&&wrapTabOn(ACCT.claim.player)?tb("wrapped","Restrung"):""}${ACCT.claim&&ACCT.claim.status==="approved"?tb("banner","Forum banner"):""}${tb("manage","Manage account")}</div>`;
  let h=tabs;
  if(ACCT.tab==="admin"){}
  else if(ACCT.tab==="host")h+=`${(()=>{try{return hostIssueList().map(H=>typoSection(H)).join("")}catch(e){console.error(e); return ""}})()}${(()=>{const rb=reactBtn(), run=(()=>{try{return fetchSection()+addScoreSection()+chClsSection()+chkSection()+siteUpSection()}catch(e){console.error(e); return ""}})(), hs=hostSection(!!ACCT.admin);
      if(!rb||!run)return hs.replace('class="acctsec hostsec"','class="acctsec hostsec hosttop"');
      return `<div class="acctsec hosttop fetchsec"><h3>React app</h3><p class="dim">Opens Week ${fetchWeek()} in the Score Assistant, where the week's scores are checked and approved.</p>${fetchWkRow("reactw")}<div class="row"><a class="btn" href="${reactUrl(fetchWeek())}" target="_blank" rel="noopener">Open React App ↗</a></div></div>${run}${hs.replace(rb,"")}`})()}${isCurHost()||ACCT.admin?(()=>{try{return friSection().replace('class="adm acctsec','class="acctsec')}catch(e){console.error(e); return ""}})():""}${hostTools()}`;
  else if(ACCT.tab==="banner")h+=bnTab(ACCT.claim.player);
  else if(ACCT.tab==="learn")h+=learnSection();
  else if(ACCT.tab==="wm")h+=(()=>{try{return wmSection()}catch(e){console.error(e); return ""}})();
  else if(ACCT.tab==="wrapped")h+=(()=>{try{return wrapSection(ACCT.claim.player)}catch(e){console.error(e); return ""}})();
  else if(ACCT.tab==="week"){const n=ACCT.claim.player; ACCT.twPart="week";
    h+=`${(()=>{try{return ywAlert(n)}catch(e){return ""}})()}${seasAlert(n)}${(()=>{try{return rateAlert(n)}catch(e){return ""}})()}${(()=>{try{return fwNudge(n)}catch(e){return ""}})()}${(()=>{try{return hrNextHtml(n,true)}catch(e){return ""}})()}${ywList(n)}<div id="acct-tw">${acctThisWeek(n,"week")}</div>`}   // You've been passed (at the top), alerts, how the week is going, rivals, Played before, then the scoreboard
  else if(ACCT.tab==="manage"){
    h+=`<div class="adm acctsec"><h3>Verification animal</h3>${animalNote()||`<p class="dim">You'll get a verification animal once you claim your player profile.</p>`}</div>
      <div class="acctsec"><h3>Log out</h3><p class="dim">Log out of the site on this device.</p><div class="row"><button type="button" class="btn ghost" data-acct="logout">Log out</button></div></div>
      <div class="acctsec"><h3>Unlink your email</h3><p class="dim">Deletes your login, so your email is no longer on the site.${ACCT.claim&&ACCT.claim.status==="approved"?` Your claim on <b>${esc(ACCT.claim.player)}</b> is released: the ratings you gave stay on the site under your player name, your forum banner keeps working, and if you claim ${esc(ACCT.claim.player)} again later (from any email) your ratings come back to you.`:""}</p><div class="row"><button type="button" class="btn ghost" data-acct="unlink">Unlink my email</button></div></div>`}
  else if(!ACCT.claim){const taken=new Set(ACCT.claims.map(c=>c.player));
    const names=PLAYERS.map(p=>p[0]).filter(n=>!taken.has(n)).sort((a,c)=>a.localeCompare(c,undefined,{sensitivity:"base"}));
    h+=`<p>Which player are you? Pick your name to claim your profile. An admin checks each claim before you can rate songs: after you claim, an admin will message you to confirm it's really you.</p><select id="acctname"><option value="">Choose your player name…</option>${names.map(n=>`<option>${esc(n)}</option>`).join("")}</select><div class="row"><button type="button" class="btn" data-acct="claim">Claim this profile</button></div>`}
  else if(ACCT.claim.status==="pending")h+=`<p>You've claimed <b>${esc(ACCT.claim.player)}</b>. It's waiting for approval: an admin will message you to confirm it's really you, then approve it. Your verification animal is under Manage account.</p><div class="row"><button type="button" class="btn ghost" data-acct="unclaim">Withdraw claim</button></div>`;
  else h+=`<p>Hi <b>${esc(ACCT.claim.player)}</b>! This is your personal stats page. You can submit your own ratings for any song by clicking its rating number anywhere it appears. You can also tag what's in a song (like palm mutes or tapping) by clicking the tag icon <span class="tagico" style="cursor:default;opacity:.8;margin:0 1px">${tagSvg()}</span> next to its title, and use tags to find songs in the Songs tab. You can get your forum signature banner from the <span class="ywlink" role="button" tabindex="0" data-accttab="banner">Forum banner</span> tab.</p><div id="acct-tw">${(ACCT.twPart="me",acctThisWeek(ACCT.claim.player,"me"))}</div>${rankupSection(ACCT.claim.player)}${acctProfile(ACCT.claim.player)}`;
  if(ACCT.admin&&ACCT.tab==="admin"){const pend=ACCT.claims.filter(c=>c.status==="pending"), appr=ACCT.claims.filter(c=>c.status==="approved").sort((a,c)=>a.player.localeCompare(c.player));
    // Claims & roles: the claims, the admins and their log, one section
    h+=`<div class="adm acctsec"><h3>Claims &amp; roles${pend.length?`<span class="nbadge nbemo" title="${pend.length} claim${pend.length===1?"":"s"} waiting for approval">👤</span>`:""}</h3><div class="ratelogbox"><h4 style="margin-top:4px">Claims</h4></div>${pend.length?`<p class="claimtip">Before approving, message the player on the CustomsForge forum to confirm the claim is really theirs: you can ask them for the verification animal shown next to their claim (they can see it under Manage account).</p>`:""}<p>${pend.length?"Waiting for approval:":"No claims waiting."}</p><ul>${pend.map(c=>`<li><span>${esc(c.player)} ${animalTag(ACCT.animals[c.user_id])} <small>${new Date(c.created_at).toLocaleDateString()}</small></span><span><button type="button" class="btn" data-acct="approve" data-uid="${c.user_id}">Approve</button> <button type="button" class="btn ghost" data-acct="reject" data-uid="${c.user_id}">Reject</button></span></li>`).join("")}</ul>${appr.length?`<p class="apprhead"><span>Approved (${appr.length}):</span><button type="button" class="btn ghost small" data-acct="editclaims">${ACCT.editClaims?"Done":"Edit"}</button></p><ul>${appr.map(c=>`<li><span>${esc(c.player)} ${animalTag(ACCT.animals[c.user_id])}</span>${ACCT.editClaims?`<button type="button" class="btn ghost" data-acct="removeask" data-player="${esc(c.player)}">Remove</button>`:""}</li>`).join("")}</ul>`:""}${removePanel()}${adminsSection()}${claimLogSection()}</div>${(()=>{try{return hostTab()?"":fetchSection().replace('class="acctsec','class="adm acctsec')+siteUpSection().replace('class="acctsec','class="adm acctsec')}catch(e){console.error(e); return ""}})()}${(()=>{try{return themeSection()}catch(e){console.error(e); return ""}})()}${(()=>{try{return siSection()}catch(e){return ""}})()}${(()=>{try{return engSection()}catch(e){console.error(e); return ""}})()}${(()=>{try{return bonusPartSection()}catch(e){console.error(e); return ""}})()}${(()=>{try{return bracketSection()}catch(e){return ""}})()}${(()=>{try{return activitySection()}catch(e){console.error(e); return ""}})()}${(()=>{try{return rpSection()}catch(e){return ""}})()}${(()=>{try{return hostMsgSection()}catch(e){return ""}})()}${(()=>{try{return bnaSection()}catch(e){return ""}})()}${removedSection()}${hostTab()?"":hostSection(true)}${typoSection()}${hostTab()?"":`<div class="adm acctsec"><h3>Host tools</h3><p class="dim">The Host tab's tools, here because you haven't hosted a week yet.</p></div>${hostTools()}`}<div class="adm acctsec logsbox"><h3>Logs</h3>${tuneLogSection()}${voteLogSection()}${tagLogSection()}${(()=>{try{return postLogSection()}catch(e){console.error(e); return ""}})()}${runLogSection()}</div>`}
  // redrawing keeps the popup where it was scrolled to (e.g. after changing a rating in the Admin tab)
  const dlg=$("acct"), keep=[dlg.scrollTop,b.scrollTop];
  b.innerHTML=h+note+TOTOP;   // ↑ Back to top at the bottom of every profile tab
  {const l=b.querySelector(".lapsed .lpscroll"), li=l&&l.children; if(li&&li.length>10)l.style.maxHeight=(li[10].offsetTop-li[0].offsetTop-6)+"px"}   // Lapsed players: 10 rows, then scroll
  if(ACCT.tab===ACCT.lastTab){dlg.scrollTop=keep[0];b.scrollTop=keep[1]} ACCT.lastTab=ACCT.tab;
  if(ACCT.tab==="me"&&ACCT.claim&&ACCT.claim.status==="approved")acctMount(ACCT.claim.player);
  if(ACCT.tab==="banner")bnMount(ACCT.claim.player);
  if(ACCT.tab==="admin"||ACCT.tab==="host"||ACCT.tab==="me")admFold(b);   // (every section on these tabs folds down to its title, remembered on this device)
}
// Admin and Host tabs: each section's orange title hides or shows what's under it (like This Week's download box), remembered on this device
const ADM_FOLD="rs-admfold", admFolds=()=>{try{return JSON.parse(lsGet(ADM_FOLD)||"[]")}catch(e){return []}};
function admFold(root){const F=admFolds(); root.querySelectorAll(".acctsec>h3:first-of-type").forEach(h=>{
  // a list or gray note in the title moves to its own line under it, so it folds with the section and the arrow follows the title
  const xs=[...h.children].filter(c=>!c.classList.contains("dlarw")&&!c.classList.contains("nbadge")&&/^(SELECT|SMALL|SPAN|BUTTON)$/.test(c.tagName));   // (count badges stay in the title)
  if(xs.length){const box=document.createElement("div"); box.className="admfoldx"; xs.forEach(c=>box.appendChild(c)); h.after(box); h.lastChild&&h.lastChild.nodeType===3&&(h.lastChild.textContent=h.lastChild.textContent.replace(/\s+$/,""))}
  const t=(h.dataset.fold=h.dataset.fold||h.textContent.replace(/[▾▸]/g,"").trim()), off=F.includes(t);
  if(!h.querySelector(".dlarw"))h.insertAdjacentHTML("beforeend",`<span class="dlarw"></span>`);
  const ar=h.querySelector(".dlarw"), tx=off?"▸":"▾", ti=off?"Show this section":"Hide this section";   // (only changed when different, so the watcher below doesn't loop)
  if(!h.classList.contains("admfoldh"))h.classList.add("admfoldh"); if(h.parentElement.classList.contains("admfolded")!==off)h.parentElement.classList.toggle("admfolded",off); if(ar.textContent!==tx)ar.textContent=tx; if(h.title!==ti)h.title=ti})}
// This Week: every box can be folded down to its title (remembered on this device). Boxes that already fold
// (the download list, past scores, goals) keep their own control; the week's title box doesn't fold (its Leading now box does).
const TW_FOLD="rs-twfold", twFolds=()=>{try{return JSON.parse(lsGet(TW_FOLD)||"[]")}catch(e){return []}};
function twFoldKey(sec){const h=sec.querySelector(".panel-head h2,.twseasin .tsn"); return sec.id||(h?h.textContent.replace(/[▾▸]/g,"").replace(/\d+/g,"#").trim():"")}
function twFold(){const F=twFolds(); document.querySelectorAll("#view-thisweek section.panel,#twlead").forEach(sec=>{
  if(sec.classList.contains("twhead")||sec.querySelector(".dlhead"))return;
  const ph=[...sec.children].find(c=>c.classList.contains("panel-head")), h=ph&&ph.querySelector("h2"), tsh=!h&&sec.querySelector(".twseasin>.tsh"); if(!h&&!tsh)return;
  const k=twFoldKey(sec); if(!k)return; const off=F.includes(k), tx=off?"▸":"▾", ti=off?"Show this box":"Hide this box";
  if(sec.dataset.twfold!==k)sec.dataset.twfold=k; if(sec.classList.contains("twfolded")!==off)sec.classList.toggle("twfolded",off);
  if(h){if(!h.classList.contains("twfoldh"))h.classList.add("twfoldh"); let ar=h.querySelector(".dlarw"); if(!ar){h.insertAdjacentHTML("beforeend",`<span class="dlarw"></span>`); ar=h.querySelector(".dlarw")} if(ar.textContent!==tx)ar.textContent=tx; if(h.title!==ti)h.title=ti}
  else {let ar=tsh.querySelector(".twfarw"); if(!ar){(tsh.querySelector(".tsn")||tsh).insertAdjacentHTML(tsh.querySelector(".tsn")?"afterend":"beforeend",`<span class="twfarw" role="button" tabindex="0"></span>`); ar=tsh.querySelector(".twfarw")} if(ar.textContent!==tx)ar.textContent=tx; if(ar.title!==ti)ar.title=ti}})}
{let q=0; new MutationObserver(()=>{if(q)return; q=requestAnimationFrame(()=>{q=0; try{twFold()}catch(e){}})}).observe($("view-thisweek"),{childList:true,subtree:true})}
$("view-thisweek").addEventListener("click",e=>{const t=e.target.closest(".twfoldh,.twfarw"); if(!t)return; const sec=t.closest("[data-twfold]"); if(!sec)return;
  if(t.closest("a,button,select,input,[data-goplayer]")&&!t.classList.contains("twfarw"))return; e.preventDefault(); e.stopPropagation();
  const k=sec.dataset.twfold, F=twFolds(), i=F.indexOf(k); if(i<0)F.push(k); else F.splice(i,1); lsSet(TW_FOLD,F.length?JSON.stringify(F):null); twFold()},true);
// sections that redraw on their own (logs loading, ratings changing) get their title control back straight away
{let q=0; new MutationObserver(()=>{if(q||!(ACCT.tab==="admin"||ACCT.tab==="host"||ACCT.tab==="me"))return; q=requestAnimationFrame(()=>{q=0; try{admFold($("acctbody"))}catch(e){}})}).observe($("acctbody"),{childList:true,subtree:true})}
$("acctbody").addEventListener("change",async e=>{const t=e.target.closest("[data-rmset]"); if(!t)return;
  const n=t.dataset.player, row=t.closest("li"), show=row.querySelector('[data-rmset="show"]').checked, carry=row.querySelector('[data-rmset="carry"]').checked, keep=row.querySelector('[data-rmset="keep"]').checked;
  const {error}=await ACCT.sb.rpc("set_removed_claim",{p_player:n,p_hide:!show,p_carry:carry,p_keep:keep}); if(error){alert("Couldn't save: "+error.message)}
  await removedLoad(); ACCT.songs=null; acctDraw()});
$("acctbody").addEventListener("click",async e=>{
  // (Scoreboard checks: to the Host tab's "Check scores against the Score Assistant", opened and scrolled to)
  if(e.target.closest("[data-gochk]")){const T="Check scores against the Score Assistant"; lsSet(ADM_FOLD,JSON.stringify(admFolds().filter(x=>x!==T))||null);
    if(hostTab())ACCT.tab="host"; acctDraw();
    setTimeout(()=>{const h=[...document.querySelectorAll("#acctbody .acctsec>h3")].find(x=>x.textContent.replace(/[▾▸]/g,"").trim()===T); if(h)h.scrollIntoView({behavior:"smooth",block:"start"})},60); return}
  const fh=e.target.closest("h3.admfoldh"); if(fh){const t=fh.dataset.fold, F=admFolds(), i=F.indexOf(t); if(i<0)F.push(t); else F.splice(i,1); lsSet(ADM_FOLD,F.length?JSON.stringify(F):null); admFold($("acctbody")); return}
  const tb=e.target.closest("[data-accttab]"); if(tb){ACCT.tab=tb.dataset.accttab; acctDraw(); if(ACCT.tab==="admin")runLogLoad(); return}   // (the Fetch & update log is fetched fresh each time the Admin tab opens)
  const cp=e.target.closest("[data-bncopy]"); if(cp&&ACCT.claim){const n=ACCT.claim.player, t=cp.dataset.bncopy==="img"?`${BN_SITE}cards/${bnSlug(n)}.png`:cp.dataset.bncopy==="share"?`${BN_SITE}cards/${bnSlug(n)}.html`:BN_SITE;
    const done=()=>{const o=cp.textContent; cp.textContent="Copied ✓"; setTimeout(()=>{cp.textContent=o},1500)};
    const old=()=>{const ta=document.createElement("textarea"); ta.value=t; ta.style.cssText="position:fixed;opacity:0"; cp.after(ta); ta.select(); try{document.execCommand("copy");done()}catch(_){} ta.remove()};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,old); else old(); return}
  const b=e.target.closest("[data-acct]"); if(!b)return; const a=b.dataset.acct, sb=ACCT.sb; b.disabled=true;
  try{
    if(a==="send"){const em=$("acctemail").value.trim(); if(!/^\S+@\S+\.\S+$/.test(em)){acctDraw("","Please type a valid email.");return}
      const {error}=await sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:location.origin+location.pathname}});
      ACCT.pendingEmail=em;
      error?acctDraw("",error.message):acctDraw("Check your inbox. Click the link on this device, or type the code from the email below if you open it somewhere else.");return}
    if(a==="code"){const em=($("acctemail").value||ACCT.pendingEmail||"").trim(), code=$("acctcode").value.replace(/\D/g,"");
      if(!/^\S+@\S+\.\S+$/.test(em)){acctDraw("","Type the email you asked for the code with first.");return}
      if(code.length<6){acctDraw("","Type the whole code from the email.");return}
      // first-time logins come from the "Confirm signup" email, later ones from the "Magic Link" email
      let {error}=await sb.auth.verifyOtp({email:em,token:code,type:"email"});
      if(error){const r=await sb.auth.verifyOtp({email:em,token:code,type:"signup"}); error=r.error}
      if(error){acctDraw("",/expired|invalid/i.test(error.message)?"That code didn't work. It may have expired: ask for a new email and use the newest code.":error.message);return}
      ACCT.pendingEmail=""; await acctRefresh(); acctDraw(); return}
    if(a==="unlink"){const n=ACCT.claim&&ACCT.claim.status==="approved"?ACCT.claim.player:null;
      if(!confirm(`Unlink your email and delete your login?${n?` Your claim on ${n} is released; your ratings and banner stay.`:""} This can't be undone, but you can log in and claim again later.`))return;
      const {error}=await sb.rpc("delete_my_login"); if(error){alert("Couldn't unlink: "+error.message);return}
      ACCT.tab="me"; await sb.auth.signOut(); await acctRefresh(); acctDraw("Your email has been unlinked and your login deleted."); return}
    if(a==="logout"){ACCT.tab="me"; await sb.auth.signOut(); await acctRefresh(); acctDraw(); return}
    if(a==="claim"){const n=$("acctname").value; if(!n){acctDraw("","Pick your player name first.");return}
      const {error}=await sb.from("claims").insert({user_id:ACCT.user.id,player:n}); if(error){acctDraw("",/duplicate|unique/i.test(error.message)?"Someone already claimed that name. Message the admin if it's yours.":error.message);return}}
    if(a==="unclaim"){const {error}=await sb.from("claims").delete().eq("user_id",ACCT.user.id); if(error){acctDraw("",error.message);return}}
    if(a==="approve"){const {error}=await sb.from("claims").update({status:"approved"}).eq("user_id",b.dataset.uid); if(error){acctDraw("",error.message);return}}
    if(a==="adminadd"){const n=$("admadd").value; if(!n){alert("Choose a player first.");return}
      if(!confirm(`Make ${n} an admin? They'll be able to approve and remove claims, give ratings for players, sign anyone up to host, see the logs and add or remove other admins.`))return;
      const {error}=await sb.rpc("set_admin",{p_player:n,p_on:true}); if(error){alert("Couldn't make them an admin: "+error.message);return}
      await adminsLoad(); await claimLogLoad(); acctDraw(); return}
    if(a==="adminrm"){const n=b.dataset.player, me=ACCT.claim&&ACCT.claim.player===n;
      if(!confirm(me?"Step down as an admin? You'll lose the Admin tab, and another admin would have to add you back.":`Remove ${n} as an admin?`))return;
      const {error}=await sb.rpc("set_admin",{p_player:n,p_on:false}); if(error){alert("Couldn't remove: "+error.message);return}
      if(me){await acctRefresh();return} await adminsLoad(); await claimLogLoad(); acctDraw(); return}
    if(a==="removeask"){ACCT.removing=b.dataset.player; ACCT.removeCount=null; acctDraw(); $("acctbody").scrollTop=0; $("acct").scrollTop=0;
      sb.from("votes_public").select("player",{count:"exact",head:true}).eq("player",ACCT.removing).then(({count})=>{if(ACCT.removing&&count!=null){ACCT.removeCount=count; acctDraw()}}); return}
    if(a==="removecancel"){ACCT.removing=null; acctDraw(); return}
    if(a==="editclaims"){ACCT.editClaims=!ACCT.editClaims; acctDraw(); return}
    if(a==="editadmins"){ACCT.editAdmins=!ACCT.editAdmins; acctDraw(); return}   // Remove / Step down only show while editing, like Claims
    if(a==="remove"){const n=b.dataset.player, show=$("rmshow").checked, carry=$("rmcarry").checked, keep=$("rmkeep").checked;
      let {error}=await sb.rpc("remove_claim",{p_player:n,p_hide:!show,p_carry:carry,p_keep:keep});
      // before claim_remove.sql is run: just remove the claim (ratings stay shown and go to whoever claims the name next; banner deleted)
      if(error&&/function|schema cache/i.test(error.message)){({error}=await sb.from("claims").delete().eq("player",n))}
      if(error){acctDraw("",error.message);return} ACCT.removing=null}
    if(a==="reject"){const c=ACCT.claims.find(c=>c.user_id===b.dataset.uid); if(!confirm(`Reject the claim for ${c?c.player:"this player"}?`))return; const {error}=await sb.from("claims").delete().eq("user_id",b.dataset.uid); if(error){acctDraw("",error.message);return}}
    await acctRefresh(); acctDraw();
  }finally{b.disabled=false}
});
$("acctbtn").addEventListener("click",()=>{acctDraw();$("acct").showModal();tipOver(true)});
document.addEventListener("click",e=>{if(!e.target.closest("[data-openhost]"))return; ACCT.tab="host"; acctDraw(); $("acct").showModal(); tipOver(true)});
document.addEventListener("click",e=>{if(!e.target.closest("[data-openyw]"))return; ACCT.tab="week"; acctDraw(); $("acct").showModal(); tipOver(true)});
$("acctclose").addEventListener("click",()=>$("acct").close());
// hover text inside the dialog (the tip moves into the dialog while it's open, so it shows above it)
// ✕ on "You've been passed": mark everything up to the newest pass as seen, then hide the alert and clear the badges
document.addEventListener("click",e=>{const b=e.target.closest("[data-seasdismiss]"); if(!b)return; e.stopPropagation(); const n=b.dataset.seasdismiss;
  lsSet(seasKey(n),seasSig(seasDanger(n))); const a=b.closest(".ywalert"); if(a)a.remove(); document.querySelectorAll('.accttabs .nbadge[title^="Your season"]').forEach(x=>x.remove()); try{acctBtn()}catch(e){console.error(e)}});
document.addEventListener("click",e=>{const b=e.target.closest("[data-ywdismiss]"); if(!b)return; e.stopPropagation(); const n=b.dataset.ywdismiss, last=ywPasses(n)[0];
  if(last)lsSet(ywKey(n),String(Date.parse(last.t))); ACCT.ywShown=[]; const a=b.closest(".ywalert"); if(a)a.remove(); try{acctBtn()}catch(e){console.error(e)}
  document.querySelectorAll('.accttabs .nbadge[title^="Passed"]').forEach(x=>x.remove())},true);
$("acct").addEventListener("close",()=>{tip.hidden=true;tipOver(false);acctUnmount();ACCT.ywShown=null});
// links inside the moved lookup cards go to other pages: close the dialog so the page shows
$("acct").addEventListener("click",e=>{const gv=e.target.closest("[data-goview]");if(gv){$("acct").close();showView(gv.dataset.goview);scrollTo({top:0});return}
  if(e.target.closest("#acct-tw")&&e.target.closest("[data-sbw],[data-goplayer]")){$("acct").close();return}
  if(e.target.closest("#acct-p,#acct-w,#acct-h")&&e.target.closest("[data-pwk],[data-wprofile],[data-gohost],[data-pbest],[data-goplayer],[data-player],[data-sbw],[data-goband],[data-gosongs]"))$("acct").close()});
$("acct").addEventListener("mousemove",e=>{const p=e.target.closest("[data-tip]");if(!p){tip.hidden=true;return}tip.textContent=p.dataset.tip;tip.hidden=false;placeTip(e.clientX,e.clientY)});
$("acct").addEventListener("click",e=>{if(e.target===$("acct"))$("acct").close()});
// only on the real site (copies of the page elsewhere, like a preview, can't reach the login server)
if(SUPA_URL&&SUPA_KEY&&/(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)){
  const s=document.createElement("script"); s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js";
  // the library's fingerprint: the browser refuses a copy that's been changed (a new version needs a new fingerprint)
  s.integrity="sha384-2zrRDgDHSYB/GN3nFW3fsZXoxEhKIr3N2h63Tc6DEOB9JJdFIu8xMJT2Cph/gBil"; s.crossOrigin="anonymous"; s.onerror=()=>{acctShow();hostReady=true;renderHostWarn();$("acctbtn").hidden=true};
  // show the button right away with what it said last visit, so it doesn't flash "Log in" before the login loads
  // its badges only if that was in the last 10 minutes (a reload): older ones may not be due anymore, and would show for a
  // moment and then disappear; the ones still due appear once the data has loaded
  {const b=$("acctbtn"); let last=null, at=0; try{last=localStorage.getItem("rsc-acctbtn"); at=+localStorage.getItem("rsc-acctbtn-t")||0}catch(e){}
   if(last){b.innerHTML=last; if(!(Date.now()-at<6e5))b.querySelectorAll(".nbadge").forEach(x=>x.remove())} b.hidden=false;}
  s.onload=()=>{ACCT.sb=window.supabase.createClient(SUPA_URL,SUPA_KEY); ACCT.on=true; acctRefresh();
    ACCT.sb.auth.onAuthStateChange((ev)=>{if(ev==="SIGNED_IN"||ev==="SIGNED_OUT")acctRefresh()})};
  document.head.appendChild(s);
}

// ---------- browser history: Back and Forward move between tabs, lookups and weeks ----------
// Each tab switch, lookup, Scoreboard or This Week week, and opening the profile window becomes a step in the browser's
// history, with the scroll position kept, and the address shows where you are (e.g. #players/Mikson) so it can be shared.
if(!/[?&](banner|mlpre)\b/.test(location.search)&&history.pushState){
  const NAV={p:null,w:null,h:null,restoring:false,ready:false,t:null,y:scrollY,pendingBack:false};
  try{history.scrollRestoration="manual"}catch(e){}
  const _sp=showPlayer,_sw=showWinner,_sh=showHost,_sb=showBand,_sv=showView,_sr=sbRender,_tw=renderThisWeek;
  const soon=()=>{if(NAV.restoring||!NAV.ready)return; clearTimeout(NAV.t); NAV.t=setTimeout(commit,0)};
  showPlayer=function(n){const r=_sp.apply(this,arguments); if(!NAV.restoring)NAV.p=n; soon(); return r};
  showWinner=function(n){const r=_sw.apply(this,arguments); if(!NAV.restoring)NAV.w=n; soon(); return r};
  showHost=function(n){const r=_sh.apply(this,arguments); if(!NAV.restoring)NAV.h=n; soon(); return r};
  showBand=function(){const r=_sb.apply(this,arguments); soon(); return r};
  showView=function(){const r=_sv.apply(this,arguments); soon(); return r};
  sbRender=function(){const r=_sr.apply(this,arguments); soon(); return r};
  renderThisWeek=function(){const r=_tw.apply(this,arguments); soon(); return r};
  const HASH={thisweek:"thisweek",level:"level",skill:"skill",rankings:"rankings",season:"season",hosting:"hosts",players:"players",winners:"winners",scores:"scoreboard",songs:"songs",faq:"faq"};
  const state=()=>{const v=curView(), st={v};
    if(v==="players"&&NAV.p)st.p=NAV.p; if(v==="winners"&&NAV.w)st.w=NAV.w; if(v==="hosting"&&NAV.h)st.h=NAV.h;
    if(v==="songs"&&bandName)st.b=bandName; if(v==="scores")st.sb=sbWeek; if(v==="thisweek"&&twWeek!==TW_MAX)st.tw=twWeek;
    st.k=JSON.stringify([st.v,st.p,st.w,st.h,st.b,st.sb,st.tw]); return st};
  const hashOf=st=>{const sub=st.p||st.w||st.h||st.b||st.sb||st.tw; return "#"+HASH[st.v]+(sub!=null?"/"+encodeURIComponent(sub):"")};
  // where you were just before a click or change (a click handler may scroll the page straight away)
  addEventListener("click",()=>{NAV.y=scrollY},true); addEventListener("change",()=>{NAV.y=scrollY},true);
  let sct=null; addEventListener("scroll",()=>{clearTimeout(sct); sct=setTimeout(()=>{NAV.y=scrollY},150)},{passive:true});
  // switch lookups without adding a back-button step (used when the lookups move to your own profile after logging in)
  window.navSilent=f=>{NAV.restoring=true; try{f()}finally{NAV.restoring=false}};
  window.navQuiet=f=>{NAV.restoring=true; try{f()}finally{NAV.restoring=false}
    NAV.p=$("pq").value.trim()||NAV.p; NAV.w=wName||NAV.w; NAV.h=hName||NAV.h;
    try{const st=state(); history.replaceState({...(history.state||{}),...st},"",location.hash?hashOf(st):location.pathname+location.search)}catch(e){}};
  function commit(){
    if(NAV.pendingBack){NAV.t=setTimeout(commit,30);return}
    const st=state(), old=history.state||{}; if(old.k===st.k&&!old.dlg)return;
    try{history.replaceState({...old,y:NAV.y},""); history.pushState({...st,y:0},"",hashOf(st))}catch(e){} // some embedded previews don't allow it
  }
  function restore(st){
    if(LATER.length)runLater();   // a link to a lookup or week: draw the tabs that were waiting first
    NAV.restoring=true;
    try{
      if(st.sb!=null&&SB.weeks[st.sb])sbWeek=st.sb;
      twWeek=st.tw!=null?st.tw:TW_MAX;
      if(st.p&&st.p!==NAV.p&&byName[st.p]){_sp(st.p);NAV.p=st.p}
      if(st.w&&st.w!==NAV.w){wPicked=true;_sw(st.w);NAV.w=st.w}
      if(st.h&&st.h!==NAV.h&&typeof hosts!=="undefined"&&hosts[st.h]){_sh(st.h);NAV.h=st.h}
      if(st.b&&st.b!==bandName)_sb(st.b);
      if(curView()!==st.v)_sv(st.v); else if(st.v==="thisweek")_tw();
      if(st.v==="scores")_sr();
    }finally{NAV.restoring=false}
    const y=st.y||0; NAV.y=y; scrollTo(0,y); requestAnimationFrame(()=>scrollTo(0,y)); setTimeout(()=>scrollTo(0,y),80);
  }
  addEventListener("popstate",e=>{
    let st=e.state;
    if(!st){const m=/^#([a-z]+)(?:\/(.+))?$/.exec(location.hash); st=m?hashState(m):null; if(!st)return; st.y=0; restore(st); history.replaceState({...state(),y:0},""); return}
    if(NAV.pendingBack){NAV.pendingBack=false; return} // the profile window closed itself: stay where you are
    if($("acct").open&&!st.dlg){NAV.closing=true; $("acct").close(); NAV.closing=false}
    if(!st.dlg)restore(st);
  });
  // the profile window: Back closes it (handy on phones); closing it any other way takes its step back off
  $("acctbtn").addEventListener("click",()=>{const old=history.state||{}; if(!old.dlg){history.replaceState({...old,y:scrollY},""); history.pushState({...old,dlg:1},"")}});
  $("acct").addEventListener("close",()=>{if(!NAV.closing&&history.state&&history.state.dlg){NAV.pendingBack=true; history.back()}});
  // a shared link to a lookup or week (#players/Mikson, #scoreboard/676, ...)
  function hashState(m){let sub=null; try{sub=m[2]!=null?decodeURIComponent(m[2]):null}catch(e){}
    const V={hosts:"hosting",players:"players",winners:"winners",songs:"songs",scoreboard:"scores",thisweek:"thisweek",level:"level",rankings:"rankings",season:"season",faq:"faq"}[m[1]]; if(!V)return null;
    const st={v:V}; if(sub!=null){if(V==="players")st.p=sub; else if(V==="winners")st.w=sub; else if(V==="hosting")st.h=sub; else if(V==="songs")st.b=sub;
      else if(V==="scores"&&SB.weeks[+sub])st.sb=+sub; else if(V==="thisweek"&&+sub>0&&+sub<=TW_MAX)st.tw=+sub}
    return st}
  {const m=/^#([a-z]+)\/(.+)$/.exec(location.hash); const st=m&&hashState(m); if(st)restore(st)}
  try{const st=state(); history.replaceState({...st,y:scrollY},"",location.hash?hashOf(st):location.pathname+location.search)}catch(e){}
  // the first profile is drawn before the rating and skill-rating code has loaded, so its charts are missing: draw it again now
  {const n=$("pq").value.trim(); if(n&&byName[n]&&!$("pcard").querySelector(".elochart"))showPlayer(n)}
  NAV.ready=true;
}

// ?banner=NAME: just that player's banner at the top left (build/banners.py screenshots it)
{const q=new URLSearchParams(location.search), bn=q.get("banner"); if(bn!=null){
  const st=document.createElement("style"); st.textContent="html,body{background:transparent!important;margin:0!important;overflow:hidden!important}body>*:not(#bnshot){display:none!important}#bnshot{position:fixed;left:0;top:0;z-index:2147483647}";
  document.head.appendChild(st); const d=document.createElement("div"); d.id="bnshot"; d.dataset.n=bn; d.innerHTML=bannerHtml(bn)||"<p style='color:red'>no such player</p>"; document.body.appendChild(d); bnFit(d)}}
// a tab that couldn't open at the start (see the early hash routing): open it now that everything is set up
if(window.__pendingView){const v=window.__pendingView; window.__pendingView=null; setTimeout(()=>{try{showView(v)}catch(e){console.error(e)}},0)}
// keyboard and screen readers: the clickable names, weeks, bands and host rows (opened by click handlers on the page) can be
// reached with Tab, are announced as links and open with Enter; ones drawn later are marked as they appear
const KB_SEL="[data-player],[data-sbw],[data-goband],[data-gosong],.golink,tr[data-host]";
function kbMark(root){const L=root.querySelectorAll?[...root.querySelectorAll(KB_SEL)]:[]; if(root.matches&&root.matches(KB_SEL))L.push(root);
  L.forEach(e=>{if(e.hasAttribute("tabindex")||/^(A|BUTTON|SELECT|INPUT|TEXTAREA|SUMMARY|OPTION)$/.test(e.tagName)||e.closest("a,button,label"))return;
    e.tabIndex=0; if(!e.hasAttribute("role")&&e.tagName!=="TR")e.setAttribute("role","link")})}   // (a row keeps its row role)
{let kbQ=[], kbT=0; const kbRun=()=>{kbT=0; const q=kbQ; kbQ=[]; q.forEach(n=>{try{if(n.isConnected)kbMark(n)}catch(e){}})};
  new MutationObserver(M=>{M.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)kbQ.push(n)})); if(kbQ.length&&!kbT)kbT=requestAnimationFrame(kbRun)}).observe(document.body,{childList:true,subtree:true});
  kbMark(document.body)}
document.addEventListener("keydown",e=>{if(e.key!=="Enter"||e.defaultPrevented)return; const t=e.target; if(!t.matches||!t.matches(KB_SEL)||t.tabIndex<0||/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(t.tagName))return;
  e.preventDefault(); t.click()});
// the site's saved copy between visits (sw.js, next to the page): only on the real site, not copies elsewhere or local files
if("serviceWorker" in navigator&&/(^|\.)github\.io$/.test(location.hostname))navigator.serviceWorker.register("sw.js").catch(e=>console.warn("Couldn't keep a copy of the site:",e));
// after "tap to refresh": take ?fresh back out of the address
try{const u=new URL(location.href); if(u.searchParams.has("fresh")){u.searchParams.delete("fresh"); history.replaceState(history.state,"",u.pathname+u.search+u.hash)}}catch(e){}
