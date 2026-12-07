// Scoreboard checks: remember which groups you opened or closed, so they stay that way when the popup redraws
var TY_OPEN={};
const tyOpen=(k,def)=>k in TY_OPEN?TY_OPEN[k]:def;
document.addEventListener("toggle",e=>{const d=e.target; if(d&&d.dataset&&d.dataset.tyk)TY_OPEN[d.dataset.tyk]=d.open},true);
function typoSection(H){
  const S=typoScan(), out=H?H.out:S.out, NEW=S.NEW, isNew=H?(()=>false):S.isNew;
  const card=x=>`<span class="tylink" data-sbw="${x.w}" data-sbp="${x.p}" data-sbn="${esc(x.n||"")}" title="Open on the Scoreboard">Week ${x.w} · ${PATHS[x.p]} ${esc(x.lv)}</span>`;
  const disOn=tyDisOk(), plain=h=>String(h).replace(/<[^>]+>/g,"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,"&");
  // (each issue also gets a pill to open its week in the React app, for hosts and admins)
  const row=(k,x,body)=>{const key=tyKey(k,x), D=TY_DIS&&TY_DIS[key], id=Object.keys(TY_DATA).length+1+"", rw=x.w||(x.forms&&Math.max(...x.forms.map(f=>f.last||0)))||null;
    if(disOn)TY_DATA[id]={key,kind:k,week:x.w||(x.forms&&Math.max(...x.forms.map(f=>f.last||0)))||null,label:plain(body).slice(0,400)};
    return `<li class="${isNew(x)&&!D?"tynew":""}${D?" tydis":""}">${isNew(x)&&!D?'<span class="tytag">new</span>':""}${D?`<span class="tytag tydtag">dismissed</span>`:""}${body}${D?` <small class="dim">· by ${esc(D.by_player||"an admin")}, ${esc(new Date(D.at).toLocaleDateString())}</small>`:""}${disOn?` <button type="button" class="tydbtn" data-tydis="${id}" title="${D?"Show this issue again":"Not a real problem: gray it out and stop counting it"}">${D?"Restore":"Dismiss"}</button>`:""}${rw&&reactOk()?` <a class="dl tyreact" href="${reactUrl(rw)}" target="_blank" rel="noopener" title="Open Week ${rw} in the Score Assistant (React app)">⚛ React app</a>`:""}</li>`};
  const forms=x=>x.forms.map(f=>`“${esc(f.t)}”${f.n?` <small>${f.n}×, last Week ${f.last}</small>`:""}`).join(" vs ");
  const G=[["big","Placeholder score","Nine digits counting 1 to 9 (like 912,345,678), not a real score",x=>`${card(x)} · <b>${esc(x.n)}</b> · ${esc(x.note)} · ${esc(x.song)}`],
    ["year","Score looks like a year","A score from 1950 to next year is probably the song's release year recorded by mistake",x=>`${card(x)} · <b>${esc(x.n)}</b> · ${esc(x.note)} · ${esc(x.song)}`],
    ["high","Score over 5 million","Could be real, but higher than almost every score (the top ones are about 3.4 million), so worth checking. It still counts until it's corrected",x=>`${card(x)} · <b>${esc(x.n)}</b> · ${esc(x.note)} · ${esc(x.song)}`],
    ["zero","Score of 0","Since week 650 (before that, 0 was often used for a blank score)",x=>`${card(x)} · <b>${esc(x.n)}</b> · ${esc(x.song)}`],
    ["noscore","Missing score","A % with two decimals (like 96.66%) comes from the results screen, which shows the score too, so it was probably left out",x=>`${card(x)} · <b>${esc(x.n)}</b> · ${esc(x.note)} · ${esc(x.song)}`],
    ["nopct","Missing %","An entry with no percentage",x=>`${card(x)} · <b>${esc(x.n)}</b> · ${esc(x.song)}`],
    ["streak","100% streaks differ","Everyone at 100% on a card hit every note, so their streaks should match (the song's note count)",x=>`${card(x)} · <b>${esc(x.n)}</b> · ${esc(x.note)} · ${esc(x.song)}`],
    ["dup","Same player twice on a card","",x=>`${card(x)} · <b>${esc(x.n)}</b> · ${esc(x.song)}`],
    ["order","Rows out of order","A higher % listed below a lower one",x=>`${card(x)} · <b>${esc(x.n)}</b> · ${esc(x.note)}`],
    ["beyond","Far above their usual","A % at least 15 points above the player's best on songs about as hard or harder on that path: could be real, but often a score entered on the wrong card",x=>`${card(x)} · <b>${esc(x.n)}</b> · ${esc(x.note)} · ${esc(x.song)}`],
    ["band","Band name capitalization","The same band written differently",x=>forms(x)],
    ["song","Song title capitalization","The same song written differently",x=>forms(x)],
    ["player","Player name capitalization","The same player written differently",x=>forms(x)],
    ["ssl","Differs from Songs Played",sslNote(),x=>`<span class="tylink" data-sbw="${x.w}" title="Open on the Scoreboard">Week ${x.w}</span> · scoreboard “${esc(x.sb)}” · ${x.ssl?`Songs Played “${esc(x.ssl)}”`:"not in Songs Played for that week"}${x.why==="typo"?' <small class="dim">(different spelling)</small>':x.why==="space"?' <small class="dim">(extra spaces or a line break in Songs Played)</small>':""}`]];
  const total=G.reduce((s,g)=>s+out[g[0]].length,0);
  if(H)return `<div class="acctsec typos hostfix"><h3>🔧 Scoreboard issues in Week ${H.w}${H.live?" so far":""}</h3><p class="dim">Likely typos in ${H.live?"this week's scoreboard so far":"last week's scoreboard"}. Click a week to open it on the Scoreboard; fix it in the sheet and it disappears after the next site update.</p>
    ${total?G.map(([k,t,d,f])=>{const L=out[k]; if(!L.length)return "";
      return `<details data-tyk="h${H.w}|${k}"${tyOpen("h"+H.w+"|"+k,true)?" open":""}><summary>${t} <span class="tycount">${L.filter(x=>!tyDis(k,x)).length}</span>${d?` <small class="dim">${d}</small>`:""}</summary><ul class="tylist">${L.slice().sort((a,b)=>tyDis(k,a)-tyDis(k,b)).map(x=>row(k,x,f(x))).join("")}</ul></details>`}).join(""):`<p>No likely typos found. 👍</p>`}</div>`;
  // (the same count as the Admin tab's badge: new issues in the newest week)
  const nNew=tyNewN();
  return `<div class="adm acctsec typos"><h3>Scoreboard checks${nNew?`<span class="nbadge nbemo" title="${nNew} likely typo${nNew===1?"":"s"} in this week's scoreboard">🔍</span>`:""}</h3><p class="dim">Likely typos in the scoreboard sheet, every week since 440. Click a week to open it on the Scoreboard; fix it in the sheet and it disappears after the next site update. <b>New</b> marks issues in the newest week (${NEW}). <button type="button" class="btn ghost small" data-gochk>Open Check scores against the Score Assistant</button></p>
    ${total?G.map(([k,t,d,f])=>{const L=out[k].slice().sort((a,b)=>(tyDis(k,a)-tyDis(k,b))||(isNew(b)-isNew(a))||b.w-a.w), nd=L.filter(x=>tyDis(k,x)).length, nn=L.filter(x=>isNew(x)&&!tyDis(k,x)).length; if(!L.length)return "";
      return `<details data-tyk="a|${k}"${tyOpen("a|"+k,!!nn)?" open":""}><summary>${t} <span class="tycount">${L.length-nd}</span>${nd?` <small class="dim">+${nd} dismissed</small>`:""}${nn?`<span class="nbadge tybadge">${nn} new</span>`:""}${d?` <small class="dim">${d}</small>`:""}</summary><ul class="tylist">${L.map(x=>row(k,x,f(x))).join("")}</ul></details>`}).join(""):`<p>No likely typos found.</p>`}${fixLogSection()}</div>`;
}
// ---------- Admin: scoreboard fix log (issues from the scoreboard checks that went away, found by each site update) ----------
var FIXLOG=[]/*FIXLOG*/;
function fixLogSection(){
  const kinds={big:"Placeholder score",year:"Score looks like a year",high:"Score over 5 million",zero:"Score of 0",noscore:"Missing score",nopct:"Missing %",streak:"100% streak",dup:"Same player twice",order:"Row out of order",beyond:"Far above their usual",band:"Band name",song:"Song title",player:"Player name",ssl:"Differs from Songs Played"};
  const fixed=FIXLOG.map(f=>({d:new Date(f.d).getTime(),h:`<li><small>${logDay(f.d)}</small> · ${kinds[f.k]||f.k} · ${f.w?`<span class="tylink" data-sbw="${f.w}"${f.p!=null?` data-sbp="${f.p}" data-sbn="${esc(f.n||"")}"`:""} title="Open on the Scoreboard">Week ${f.w}${f.p!=null?` · ${PATHS[f.p]} ${esc(f.lv)}`:""}</span> · `:""}${esc(f.t)}</li>`}));
  // dismissed issues: who dismissed what and when
  const dis=TY_DIS?Object.values(TY_DIS).map(r=>({d:new Date(r.at).getTime(),h:`<li><small>${logDay(r.at)}</small> · <b>Dismissed</b> by ${esc(r.by_player||"an admin")} · ${kinds[r.kind]||esc(r.kind)} · ${r.week?`<span class="tylink" data-sbw="${r.week}" title="Open on the Scoreboard">Week ${r.week}</span> · `:""}${esc(r.label||"")}</li>`})):[];
  const rows=fixed.concat(dis).sort((a,b)=>b.d-a.d).slice(0,60).map(x=>x.h).join("");
  // (part of "Scoreboard checks", at its bottom)
  return `<div class="fixlog ratelogbox"><h4>Scoreboard fix log</h4><p class="dim">Scoreboard check issues that were fixed in the sheet, and those dismissed, newest first. Each site update compares the checks with the previous update.</p>${rows?`<ul class="ratelog">${rows}</ul>`:`<p class="dim">Nothing fixed since the log started.</p>`}</div>`;
}
// removing an approved claim: choose whether their ratings stay shown, and whether a new account claiming the same
// name gets them, and whether their forum banner stays (build/supabase/claim_remove.sql).
function removePanel(){
  const n=ACCT.removing; if(!n)return "";
  const cnt=ACCT.removeCount, rt=cnt==null?"their ratings":`their ${cnt} rating${cnt===1?"":"s"}`;
  return `<div class="rmpanel ratelogbox"><h4 style="margin-top:0">Remove ${esc(n)}'s claim?</h4>
    <p>${esc(n)} won't be able to rate songs or sign up to host until the name is claimed and approved again.</p>
    <label class="rmopt"><input type="checkbox" id="rmkeep" checked> <span><b>Keep their forum banner</b> so their signature keeps working (it keeps updating every week). Unticked, the banner image is deleted within about 10 minutes.</span></label>
    <label class="rmopt"><input type="checkbox" id="rmshow" checked> <span><b>Keep showing ${esc(rt)}</b> on the site. Unticked, they're hidden: saved, but they don't count anywhere.</span></label>
    <label class="rmopt"><input type="checkbox" id="rmcarry" checked> <span><b>If ${esc(n)} is claimed again</b> (for example from a different email), give that account these ratings. Unticked, the new account starts fresh and these are archived.</span></label>
    <div class="row"><button type="button" class="btn danger" data-acct="remove" data-player="${esc(n)}">Remove claim</button><button type="button" class="btn ghost" data-acct="removecancel">Cancel</button></div></div>`;
}
async function removedLoad(){if(!ACCT.sb||!ACCT.admin)return;
  const {data,error}=await ACCT.sb.from("removed_claims").select("*").order("removed_at",{ascending:false});
  ACCT.removed=error?null:(data||[])}
function removedSection(){
  const L=ACCT.removed; if(L==null||!L.length)return "";
  return `<div class="adm acctsec"><h3>Removed claims</h3><p class="dim">Change what happens to their banner and ratings.</p><ul>${L.map(r=>`<li class="rmrow"><span><b>${esc(r.player)}</b> <small>${new Date(r.removed_at).toLocaleDateString()}</small></span>
    <span class="rmtg"><label><input type="checkbox" data-rmset="keep" data-player="${esc(r.player)}"${r.keep_banner===false?"":" checked"}> banner kept</label><label><input type="checkbox" data-rmset="show" data-player="${esc(r.player)}"${r.hide_ratings?"":" checked"}> ratings shown</label><label><input type="checkbox" data-rmset="carry" data-player="${esc(r.player)}"${r.carry_over?" checked":""}> keep ratings on new claim</label></span></li>`).join("")}</ul></div>`;
}
// keep the database's list of host names (who may rate for other players) in step with the schedule; done by admins
async function hostsSync(){try{const rows=Object.keys(hosts).filter(Boolean).map(player=>({player}));
  if(rows.length)await ACCT.sb.from("hosts").upsert(rows,{onConflict:"player",ignoreDuplicates:true})}catch(e){}
  weekHostsSync()}
// each week's host from the Schedule tab, for the database (security_tighten.sql): a host can change the forum post,
// scoreboard sheet and ratings of the weeks they host, and the close countdown of the week before. Admins keep it up to
// date by opening the site: the last 12 weeks and every upcoming week the schedule names a host for.
async function weekHostsSync(){try{const from=cur[0]-12, want={};
  WEEKS.forEach(w=>{if(w[0]>=from&&w[2]&&w[2]!==LOST)want[w[0]]=String(w[2]).trim()});
  const {data,error}=await ACCT.sb.from("week_hosts").select("week,player").gte("week",from); if(error)return;   // (not set up yet)
  const have={}; (data||[]).forEach(r=>have[r.week]=r.player);
  const up=Object.entries(want).filter(([w,p])=>have[w]!==p).map(([w,p])=>({week:+w,player:p,updated_at:new Date().toISOString()}));
  const gone=Object.keys(have).filter(w=>!(w in want)).map(Number);
  if(up.length)await ACCT.sb.from("week_hosts").upsert(up,{onConflict:"week"});
  if(gone.length)await ACCT.sb.from("week_hosts").delete().in("week",gone)}catch(e){}}
async function claimLogLoad(){if(!ACCT.sb||!ACCT.admin)return;
  const {data,error}=await ACCT.sb.from("claim_log").select("at,admin_player,player,action").order("at",{ascending:false}).limit(100);
  ACCT.claimLog=error?null:(data||[]); const el=$("admclaimlog"); if(el)el.outerHTML=claimLogSection()}
function claimLogSection(){
  const L=ACCT.claimLog;
  const rows=(L||[]).map(x=>{const d=new Date(x.at), when=logTime(d);
    const what={approved:"approved the claim for",rejected:"rejected the claim for",removed:"removed the approved claim for"}[x.action]||esc(x.action)+" the claim for";
    // approvals from before the log started: the day the player claimed, shown at 8:00 AM like the other entries,
    // approved by drand (the only admin back then)
    if(x.action==="approved_before_log")return `<li><span><small>${esc(logDay(d))} 8:00 AM</small> · <b>${esc(x.admin_player||"drand")}</b> approved the claim for <b>${esc(x.player)}</b></span></li>`;
    if(x.action==="unlinked")return `<li><span><small>${esc(when)}</small> · <b>${esc(x.player)}</b> unlinked their email (claim released, ratings and banner kept)</span></li>`;
    if(x.action==="admin_added"||x.action==="admin_removed")return `<li><span><small>${esc(when)}</small> · <b>${esc(x.admin_player||"an admin")}</b> ${x.action==="admin_added"?`made <b>${esc(x.player)}</b> an admin`:x.admin_player===x.player?"stepped down as an admin":`removed <b>${esc(x.player)}</b> as an admin`}</span></li>`;
    return `<li><span><small>${esc(when)}</small> · <b>${esc(x.admin_player||"an admin")}</b> ${what} <b>${esc(x.player)}</b></span></li>`}).join("");
  // (part of "Claims & roles", at its bottom)
  return `<div id="admclaimlog" class="ratelogbox"><h4>Log</h4>${L==null?`<p class="dim">The log isn't set up yet (run claim_log.sql in Supabase).</p>`:rows?`<ul class="ratelog">${rows}</ul>`:`<p class="dim">No claims approved or removed since the log started.</p>`}</div>`;
}
// ---------- Admin: tuning log (every tuning fix or capo, by admins and hosts; song_tunings.sql) ----------
const logWhen=at=>logTime(at);
async function tuneLogLoad(){if(!ACCT.sb||!ACCT.admin)return;
  const {data,error}=await ACCT.sb.from("tuning_log").select("*").order("at",{ascending:false}).limit(200);
  ACCT.tuneLog=error?null:(data||[]); const el=$("admtunelog"); if(el)el.outerHTML=tuneLogSection()}
function tuneLogSection(){
  const L=ACCT.tuneLog, tc=(t,c)=>t||c?esc((t||"?")+(c?` · Capo ${c}`:"")):"none";
  const rows=(L||[]).map(x=>`<li><span><small>${esc(logWhen(x.at))}</small> · <b>${esc(x.by_player||"an admin")}</b> ${x.reset?"reset":"set"} the ${PATHS[x.path]||""} tuning of ${x.week?`<span class="tylink" data-sbw="${x.week}" title="Open on the Scoreboard">Week ${x.week}</span> · `:""}<b>${esc(x.song||"")}</b> ${x.reset?`to the Song Selection List's (<b>${tc(x.new_tuning,0)}</b>)`:`to <b>${tc(x.new_tuning,x.new_capo)}</b>`} <small class="dim">(was ${tc(x.old_tuning,x.old_capo)})</small></span></li>`).join("");
  return `<div class="adm acctsec" id="admtunelog"><h3>Tuning log</h3>${L==null?`<p class="dim">The log isn't set up yet (run song_tunings.sql in Supabase).</p>`:rows?`<ul class="ratelog">${rows}</ul>`:`<p class="dim">No tunings fixed since the log started.</p>`}</div>`;
}
// ---------- Admin: players' difficulty ratings log (every rating given, changed or removed; vote_log.sql) ----------
async function voteLogLoad(){if(!ACCT.sb||!ACCT.admin)return;
  const {data,error}=await ACCT.sb.from("vote_log").select("*").order("at",{ascending:false}).limit(300);
  ACCT.voteLog=error?null:(data||[]); const el=$("admvotelog"); if(el)el.outerHTML=voteLogSection()}
function voteLogSection(){
  const L=ACCT.voteLog;
  const rows=(L||[]).map(x=>{const ch=x.old_rating==null?`rated <b>${x.new_rating}</b>`:x.new_rating==null?`removed their <b>${x.old_rating}</b>`:`changed <b>${x.old_rating}</b> → <b>${x.new_rating}</b>`;
    const by=x.by_player&&x.by_player.toLowerCase()!==String(x.player).toLowerCase()?` <small class="dim">(by ${esc(x.by_player)})</small>`:"";
    return `<li><span><small>${esc(logWhen(x.at))}</small> · <b>${esc(x.player)}</b> ${ch}${by} · ${x.week?`<span class="tylink" data-sbw="${x.week}" title="Open on the Scoreboard">Week ${x.week}</span> · `:""}${esc(x.song||"")}${x.path!=null?` (${PATHS[x.path]})`:""}</span></li>`}).join("");
  return `<div class="adm acctsec" id="admvotelog"><h3>Difficulty ratings log</h3>${L==null?`<p class="dim">The log isn't set up yet (run vote_log.sql in Supabase).</p>`:rows?`<ul class="ratelog">${rows}</ul>`:`<p class="dim">No ratings since the log started.</p>`}</div>`;
}
// ---------- Admin: fetch & update log (every Fetch scores / Update website run from the Host tab, with the sheet script's steps; host_runs.sql) ----------
const RUN_NAME={fetch:"fetched the latest scores",add:"added fetched scores (no fetch)",update:"updated the website",rescan:"ran a full website update",correct:"corrected or deleted a score",check:"checked scores against the Score Assistant",manual:"added a score by hand",players:"added new players to PlayersList",setclass:"changed a player's class",ssl:"rated or commented in the Song Selection List"};
function runSummary(what,r){if(!r||!r.ok)return String(r&&r.error||"It didn't run.").slice(0,480);
  if(what==="fetch"||what==="add")return `Week ${r.week}: ${(r.added||[]).length} new, ${(r.updated||[]).length} updated, ${(r.skipped||[]).length} skipped${r.notMarked?`, ${r.notMarked} still to mark`:""}${(r.unmatched||[]).length?`, ${r.unmatched.length} not on the sheet (no table with that song and path)`:""}`;
  if(what==="check")return `Week ${r.week}: ${(r.mismatches||[]).length} to look at`;
  if(what==="correct")return `Week ${r.week} ${r.path} ${r.level}, ${r.player}: ${(r.from||[]).join(" / ")} ${r.deleted?"deleted (its entry was moved to another challenge)":`→ ${(r.to||[]).join(" / ")}`}${r.site==="full"?" · full website update":""}`;
  if(what==="manual")return `Week ${r.week}: ${(r.added||[]).length} new, ${(r.updated||[]).length} updated, ${(r.skipped||[]).length} skipped${r.site==="full"?" · full website update":""}`;
  if(what==="players")return `${(r.added||[]).length?`added ${(r.added||[]).join(", ")}`:"nobody new"}${(r.already||[]).length?` (already there: ${r.already.join(", ")})`:""}`;
  if(what==="setclass")return `${r.player}${r.path!=null?` ${PATHS[r.path]}`:""}: ${r.from||"none"} → ${r.to||"?"}${r.already?" (already)":""}`;
  if(what==="ssl")return `row ${r.row}: ${(r.rated||[]).length?`rated ${(r.rated||[]).join(", ")}`:"no ratings"}${r.comment?", comment added":""}`;
  return what==="rescan"?"full update started":"update started"}
// (the sheet's script saves the entry itself when it finishes, so the page only adds one when it didn't: the request
// never reached the script, or the script is an older version)
async function runLogSave(what,r){try{if(!ACCT.sb)return; if(r&&(r.logged||r.cancelled)){if(ACCT.admin)runLogLoad(); return}
    const row={by_player:ACCT.claim&&ACCT.claim.player||null,action:what,ok:!!(r&&r.ok),summary:runSummary(what,r),lines:(r&&Array.isArray(r.log)?r.log:[]).slice(0,200).map(x=>String(x).slice(0,300))};
    const {error}=await ACCT.sb.from("host_runs").insert(row); if(!error&&ACCT.admin)runLogLoad()}catch(e){}}
async function runLogLoad(){if(!ACCT.sb||!ACCT.admin)return;
  const {data,error}=await ACCT.sb.from("host_runs").select("*").order("at",{ascending:false}).limit(100);
  ACCT.runLog=error?null:(data||[]); const el=$("admrunlog"); if(el)el.outerHTML=runLogSection()}
function runLogSection(){
  const L=ACCT.runLog;
  const rows=(L||[]).map(x=>{const st=Array.isArray(x.lines)?x.lines:[];
    return `<li><span><small>${esc(logWhen(x.at))}</small> · <b>${esc(x.by_player||"an admin")}</b> ${esc(RUN_NAME[x.action]||x.action)} · <span class="${x.ok?"runok":/^No answer/.test(x.summary||"")?"dim":"runerr"}">${x.ok?"✓":/^No answer/.test(x.summary||"")?"?":"✗"} ${esc(x.summary||"")}</span>${st.length?`<details class="runsteps"><summary>Steps (${st.length})</summary><pre>${st.map(y=>esc(String(y))).join("\n")}</pre></details>`:""}</span></li>`}).join("");
  return `<div class="adm acctsec" id="admrunlog"><h3>Fetch &amp; update log</h3>${L==null?`<p class="dim">The log isn't set up yet (run host_runs.sql in Supabase).</p>`:rows?`<ul class="ratelog">${rows}</ul>`:`<p class="dim">No fetches or website updates since the log started.</p>`}</div>`;
}
// ---------- Admin: tag log (every song tag added or removed; song_tags.sql) ----------
async function tagLogLoad(){if(!ACCT.sb||!ACCT.admin)return;
  const {data,error}=await ACCT.sb.from("tag_log").select("*").order("at",{ascending:false}).limit(300);
  ACCT.tagLog=error?null:(data||[]); const el=$("admtaglog"); if(el)el.outerHTML=tagLogSection()}
function tagLogSection(){
  const L=ACCT.tagLog;
  const rows=(L||[]).map(x=>`<li><span><small>${esc(logWhen(x.at))}</small> · <b>${esc(x.player||"a player")}</b> ${x.removed?"removed":"added"} <b>${esc(tagShow(String(x.tag||"")))}</b> ${x.removed?"from":"to"} ${esc(x.song||"")}${x.path!=null?` (${tagAName(x.path)})`:""}</span></li>`).join("");
  return `<div class="adm acctsec" id="admtaglog"><h3>Tag log</h3>${L==null?`<p class="dim">The log isn't set up yet (run song_tags.sql in Supabase again).</p>`:rows?`<ul class="ratelog">${rows}</ul>`:`<p class="dim">No tags added or removed since the log started.</p>`}</div>`;
}
// ---------- Admin: the admins (admin_manage.sql). Any admin can add or remove admins, except the owner ----------
async function adminsLoad(){if(!ACCT.sb||!ACCT.admin)return; const {data,error}=await ACCT.sb.rpc("list_admins"); ACCT.admins=error?null:(data||[])}
function adminsSection(){
  const A=ACCT.admins;
  const iOwn=!!(A&&A.some(a=>a.is_me&&a.owner));   // only the owner can remove other admins; anyone can step down
  // (part of "Claims & roles")
  if(A==null)return `<div class="ratelogbox"><h4>Admins</h4><p class="dim">Adding and removing admins here isn't set up yet (run admin_manage.sql in Supabase).</p></div>`;
  const isAd=new Set(A.map(a=>String(a.player||"").toLowerCase()));
  const cand=ACCT.claims.filter(c=>c.status==="approved"&&!isAd.has(c.player.toLowerCase())).map(c=>c.player).sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"}));
  const dt=t=>t?fmtDate(new Date(t),{month:"short",day:"numeric",year:"numeric"}):"";
  return `<div class="ratelogbox"><h4>Admins</h4><p class="dim">Admins can approve and remove claims, give ratings for players, sign anyone up to host and see the logs. Any admin can add admins. Changes are listed in the log below.</p>
    ${A.some(a=>!(a.owner||!a.player||!(iOwn||a.is_me)))?`<p class="apprhead"><span>Admins (${A.length}):</span><button type="button" class="btn ghost small" data-acct="editadmins">${ACCT.editAdmins?"Done":"Edit"}</button></p>`:""}
    <ul>${A.map(a=>`<li><span><b>${esc(a.player||"(no claim)")}</b> <small class="dim">${[a.owner?"owner":"admin",a.is_me?"you":"",a.added_at?`since ${dt(a.added_at)}`:"",a.added_by?`added by ${esc(a.added_by)}`:""].filter(Boolean).join(" · ")}</small></span>${!ACCT.editAdmins||a.owner||!a.player||!(iOwn||a.is_me)?"<span></span>":`<button type="button" class="btn ghost" data-acct="adminrm" data-player="${esc(a.player)}">${a.is_me?"Step down":"Remove"}</button>`}</li>`).join("")}</ul>
    ${cand.length?`<div class="row" style="margin-top:8px"><select id="admadd"><option value="">Choose a player with an approved claim…</option>${cand.map(n=>`<option>${esc(n)}</option>`).join("")}</select><button type="button" class="btn" data-acct="adminadd">Make admin</button></div>`:""}</div>`;
}
// a rating the player gave themselves (their own login, or a login since deleted): only they can change it
function ownRating(as,cur){if(!cur)return false; const me=ACCT.claim&&ACCT.claim.player; if(me&&me.toLowerCase()===as.toLowerCase())return false;
  return cur.o!==false}
// Admin tab: give or change ratings on behalf of a player (e.g. one who sent their ratings by message)
function adminRateSection(){
  if(acctOn()&&!ACCT.songs)acctLoadWeek();
  // players by their latest week played (this week counts), most recent first; A–Z within the same week
  const lastOf=p=>typeof twLiveSet!=="undefined"&&twLiveSet.has(p[0])?TW_MAX:p[2];
  const ordered=PLAYERS.slice().sort((a,b)=>lastOf(b)-lastOf(a)||a[0].localeCompare(b[0],undefined,{sensitivity:"base"}));
  const groups=[]; ordered.forEach(p=>{const w=lastOf(p); if(!groups.length||groups[groups.length-1][0]!==w)groups.push([w,[]]); groups[groups.length-1][1].push(p[0])});
  const pl=ACCT.admRateP||"", wk=ACCT.admRateW||TW_MAX, weeks=SB_W.slice().reverse();
  let rows="";
  if(pl){const cards=(SB.weeks[wk]||[]).filter(c=>c[3]&&!/^n\/a$/i.test(c[3])).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const key=pl.toLowerCase();
    rows=cards.map(c=>{const L=cardLv(c[2]), rp=arrP(wk,c[0],c[1]), cur=songVotes(rp,c[3]).find(v=>v.p===pl);
      const ent=c[6].find(e=>SB.names[e[0]].replace(/[*~]+$/,"").toLowerCase()===key);
      const opts=[];for(let r=1;r<=10;r+=.5)opts.push(`<option value="${r}"${cur&&cur.r===r?" selected":""}>${r}</option>`);
      return `<li class="${ent?"aplayed":""}" style="--pc:${PATH_C[c[0]]}"${ent?` data-tip="${esc(pl)} posted a score on this one"`:""}><span class="apath">${PATHS[c[0]]}</span><span class="lvchip" style="--tc:${L==="G"?"var(--t-god)":TIER_C[L]||"var(--muted)"}">${L==="G"?esc(c[2]):TIER_NAME[L]||esc(c[2])}</span><span class="asong">${esc(c[3])}</span>${arrTag(wk,c[0],c[1])}${ent?`<span class="playedtag">PLAYED${ent[1]!=null?` · ${ent[1]}%`:""}</span>`:""}<span class="dim">host ${c[4]!=null?c[4]:"–"}</span>${ownRating(pl,cur)?`<span class="admown" data-tip="${esc(pl)} rated this themselves, so only they can change it">their own: <b>${cur.r}</b></span>`:`<select class="admrate" data-rate="${rp}" data-song="${esc(c[3])}" data-as="${esc(pl)}" aria-label="${esc(pl)}'s rating"><option value=""${cur?"":" selected"}>${cur?"Remove rating":"No rating"}</option>${opts.join("")}</select>`}</li>`}).join("")}
  return `<div class="adm acctsec" id="admrate"><h3>Add ratings for a player</h3><p class="dim">Hosts can give or change a player's ratings for them, for example for a player who sent their ratings by message. They count exactly like the player's own (one per song per path), and every change goes in the Ratings log at the bottom of this section. A player's own rating always wins: once they rate a song themselves, it can't be changed here.</p>
    <div class="row admrow"><select data-admrate="p" aria-label="Player"><option value="">Choose a player…</option>${groups.map(([w,ns])=>`<optgroup label="Last played Week ${w}">${ns.map(n=>`<option${n===pl?" selected":""}>${esc(n)}</option>`).join("")}</optgroup>`).join("")}</select>
    <select data-admrate="w" aria-label="Week">${weeks.map(w=>`<option value="${w}"${w===wk?" selected":""}>Week ${w}</option>`).join("")}</select></div>
    ${pl?(rows?`<ul class="alist">${rows}</ul>`:`<p class="dim">No challenges on the scoreboard for Week ${wk}.</p>`):""}${ratingLogSection()}</div>`;
}
document.addEventListener("change",e=>{const s=e.target.closest("select[data-admrate]"); if(!s)return;
  if(s.dataset.admrate==="p")ACCT.admRateP=s.value; else ACCT.admRateW=+s.value; admRateRedraw()});
// redraw only the ratings section, keeping the popup's scroll position (no jump back to the top)
function admRateRedraw(){const el=$("admrate"); if(!el){acctDraw();return} const a=admPlace(); el.outerHTML=adminRateSection(); admPut(a)}
// giving a player's rating redraws parts of the popup (the list, the highlights above it, the log) while it saves: the
// rating you just changed stays at the same spot on screen and keeps focus, so you stay where you were in the list
function admPlace(sel){const dlg=$("acct"), a=sel||document.activeElement, s=a&&a.matches&&a.matches("#admrate select")?a:null, l=document.querySelector("#admrate .alist");
  return {top:dlg.scrollTop, ltop:l&&!(s&&s.dataset.admrate)?l.scrollTop:0,   /* a new player or week starts the list at the top */ y:s?s.getBoundingClientRect().top:null,
    key:s&&(s.dataset.admrate?`select[data-admrate="${s.dataset.admrate}"]`:`select[data-rate="${CSS.escape(s.dataset.rate)}"][data-song="${CSS.escape(s.dataset.song)}"]`)}}
function admPut(a){const dlg=$("acct");
  // the arrangement list scrolls on its own (redrawing it puts it back at the top): its scroll comes back first, then the
  // list and the popup move so the rating is where it was
  const put=()=>{const n=a.key&&document.querySelector("#admrate "+a.key), l=document.querySelector("#admrate .alist");
    if(l)l.scrollTop=a.ltop; dlg.scrollTop=a.top;
    if(n&&a.y!=null){const d=n.getBoundingClientRect().top-a.y; if(d&&l&&l.contains(n))l.scrollTop+=d; const d2=n.getBoundingClientRect().top-a.y; if(d2)dlg.scrollTop+=d2;
      if(document.activeElement!==n)n.focus({preventScroll:true})}};
  put(); requestAnimationFrame(put); setTimeout(put,120)}
// ---------- Your week: first score -> best score this week, and who passed you (weeklog.js, built at each update) ----------
var WEEKLOG={}/*WEEKLOG*/;
var ACTIVITY=null/*ACTIVITY*/;   // filled in by build/activity.js: new and better scores by day of the week and hour (CET)
// Admin: which days of the week are busiest, from when new and better scores reached the scoreboard
function activitySection(){const A=ACTIVITY; if(!A||!A.n)return "";
  const order=[6,0,1,2,3,4,5], names=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"], mx=Math.max(...A.days), tot=A.n;
  const rank=order.slice().sort((a,b)=>A.days[b]-A.days[a]);
  const bars=order.map(d=>`<div class="actrow${d===rank[0]?" top":""}"><span>${names[d].slice(0,3)}</span><i style="--w:${(A.days[d]/mx*100).toFixed(1)}%"></i><b>${Math.round(A.days[d]/tot*100)}%</b><small>${A.days[d].toLocaleString()}</small></div>`).join("");
  const hb=A.hours.map((v,i)=>[i,v]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([i])=>`${String(i).padStart(2,"0")}:00`);
  return `<div class="adm acctsec actsec"><h3>Busiest days <small>${tot.toLocaleString()} new and better scores since ${new Date(A.since).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})}</small></h3>
    <p class="dim">Busiest: <b>${names[rank[0]]}</b>, then ${names[rank[1]]} and ${names[rank[2]]}. Busiest hours (CET): ${hb.join(", ")}. Counted when each score reached the scoreboard sheet, by day of the week in CET (the week runs Saturday to Friday). Hosts often add scores in batches, so this follows when scores were added as much as when they were played.</p>
    <div class="actbars">${bars}</div></div>`}
// A newer version of the site is live (the sheet changed since this page loaded): every minute while the page is open, check
// version.txt (a tiny file each site update writes) and offer a refresh. Browsers can keep showing a cached page for up to 10 minutes.
{const mine=(document.getElementById("builtat")||{}).dataset||{}, have=mine.iso||""; let shown=false;
 const check=()=>{if(shown||document.hidden||!/^https?:/.test(location.protocol))return;
   fetch("version.txt?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.text():"").then(t=>{const [iso,fp=""]=t.trim().split("\n"), [sc,cv]=fp.trim().split(" ");
     if(!iso||!have||Date.parse(iso)<=Date.parse(have))return;
     // only offer a refresh for something you'd notice: new scores, or a change to the site itself. Background data
     // (score-check times, rating snapshots, a tuning tweak) changes almost every run and just loads next time.
     if(sc&&cv&&mine.sc&&mine.cv&&sc===mine.sc&&cv===mine.cv)return;
     const scores=!sc||!mine.sc||sc!==mine.sc;
     shown=true; const b=document.createElement("button"); b.type="button"; b.className="freshbar"; b.textContent=scores?"🎸 New scores are in · tap to refresh":"✨ Site update · tap to refresh";
     // (with the saved copy from sw.js, ?fresh asks for the live page; the address is tidied once it opens)
     b.addEventListener("click",()=>{try{sessionStorage.setItem("rsc-refresh-y",JSON.stringify({h:location.hash,y:scrollY}))}catch(e){}
       if(SW_ON){const u=new URL(location.href); u.searchParams.set("fresh",Date.now()); location.replace(u.href)} else location.reload()}); document.body.appendChild(b); freshTop()}).catch(()=>{})};
  // the pill sits in the top layer (a popover), so it shows above an open profile or other dialog; re-raised whenever a dialog opens after it.
  // An open dialog makes everything outside it unclickable, so the pill moves inside the topmost open dialog (and back out when it closes)
  function freshTop(){const b=document.querySelector(".freshbar"); if(!b)return; const D=[...document.querySelectorAll("dialog[open]")].filter(d=>{try{return d.matches(":modal")}catch(e){return true}}), host=D.length?D[D.length-1]:document.body;
    try{if(b.matches&&b.matches(":popover-open"))b.hidePopover()}catch(e){} if(b.parentNode!==host)host.appendChild(b); if(!b.showPopover)return; try{b.popover="manual"; b.showPopover()}catch(e){}}
  try{const sm=HTMLDialogElement.prototype.showModal; HTMLDialogElement.prototype.showModal=function(){const r=sm.apply(this,arguments); freshTop(); return r}}catch(e){}
  document.addEventListener("close",()=>setTimeout(freshTop),true);
 // after a tap to refresh: scroll back to where you were once the page has drawn
 try{const st=JSON.parse(sessionStorage.getItem("rsc-refresh-y")||"null"); sessionStorage.removeItem("rsc-refresh-y");
   if(st&&st.h===location.hash&&st.y>0){if("scrollRestoration" in history)history.scrollRestoration="manual"; let moved=false; ["wheel","touchstart","keydown"].forEach(ev=>addEventListener(ev,()=>moved=true,{once:true,passive:true}));
     [300,1200,2500].forEach(t=>setTimeout(()=>{if(!moved&&Math.abs(scrollY-st.y)>40)scrollTo(0,st.y)},t))}}catch(e){}
 setInterval(check,60000); document.addEventListener("visibilitychange",()=>{if(!document.hidden)check()});
 if(SW_ON)setTimeout(check,2000);}   // opened from the saved copy: look for anything newer straight away
try{sbRenderSoon()}catch(e){console.error(e)}   // draw the Scoreboard again now the week log is here, for the NEW tags (when it's open)
const ywKey=n=>"rsc-passed-seen-"+n.toLowerCase();
function ywSeen(n){try{return +localStorage.getItem(ywKey(n))||0}catch(e){return 0}}
// every time this player was passed this week and last week, newest first
function ywPasses(n){const k=n.toLowerCase(), out=[]; Object.entries(WEEKLOG).forEach(([w,W])=>(W.ev||[]).forEach(e=>{if(e.n.toLowerCase()===k)out.push({...e,w:+w})}));
  return out.sort((a,b)=>Date.parse(b.t)-Date.parse(a.t))}
// only the current week: once a new week starts, last week's passes drop off on their own (no need to dismiss them)
function ywUnseen(n){const s=ywSeen(n); return ywPasses(n).filter(e=>e.w===TW_MAX&&Date.parse(e.t)>s)}
// ranked place with its medal: 🥇 1st, 🥈 2nd, 🥉 3rd, then just the place
const ywMed=i=>(["","🥇 ","🥈 ","🥉 "][i]||"")+ywOrd(i);
const ywOrd=i=>i+(["th","st","nd","rd"][(i%100-20)%10]||["th","st","nd","rd"][i%100]||"th");
function ywAlert(n){
  if(!ACCT.ywShown)ACCT.ywShown=ywUnseen(n);   // what's new since the last visit, kept while the popup is open
  const L=ACCT.ywShown; if(!L.length)return "";
  const day=t=>new Date(t).toLocaleDateString(undefined,{weekday:"short"});
  const sc=(p,st,tie)=>`${p}%${tie?` (streak ${st})`:""}`;
  return `<div class="ywalert"><button type="button" class="ywx" data-ywdismiss="${esc(n)}" title="Dismiss: mark these as seen" aria-label="Dismiss">✕</button><h4>⬇️ You've been passed · ${L.length}</h4><ul>${L.map(e=>{const tie=e.bp===e.mp;
    return `<li><span class="dn" data-tip="${esc(`Ranked place in your class: ${ywOrd(e.from)} → ${ywOrd(e.to)}${e.fp&&e.tp?`\nPosition on the card: #${e.fp} → #${e.tp}`:""}`)}">${ywMed(e.from)} → ${ywMed(e.to)}${e.fp&&e.tp&&e.tp>e.fp?` <small>#${e.fp} → #${e.tp}</small>`:""}</span> · <span class="ywgo"${SB.weeks[e.w]?` data-sbw="${e.w}" data-sbp="${e.p}"${e.s!=null?` data-sbs="${e.s}"`:""} data-sbn="${esc(n)}" title="Open this challenge on the Scoreboard (Week ${e.w})"`:""}>${PATHS[e.p]} ${esc(e.lv)}</span> · <b>${esc(e.by)}</b> ${sc(e.bp,e.bs,tie)} passed your ${sc(e.mp,e.ms,tie)} <small>· ${day(e.t)}</small></li>`}).join("")}</ul></div>`;
}
// Season ranking in danger: in the week still being played, the season standings if it ended now put you lower than you
// were after last week (in your own class on that path), and who would pass you
function seasonRanks(L){const m={}; let rk=0; L.forEach((x,i)=>{if(i===0||f1Cmp(L[i-1],x)!==0)rk=i+1; m[x.n.toLowerCase()]=rk}); return m}
function seasDanger(n){const w=TW_MAX; if(!(w>ELO_DONE))return []; const id=seasonOf(w), [a]=id?seasonRange(id):[]; if(!id||w-1<a||seasonOf(w-1)!==id)return [];
  const k=twCanon(n).toLowerCase(), out=[]; eloBuild();
  [0,1,2].forEach(pi=>{const B=seasonF1(pi,id,w-1), T=seasonF1(pi,id,w,true);
    Object.keys(T).forEach(c=>{const rb=seasonRanks(B[c]||[]), rt=seasonRanks(T[c]), was=rb[k], now=rt[k]; if(!was||!now||now<=was)return;
      const by=T[c].filter(x=>x.n.toLowerCase()!==k&&rt[x.n.toLowerCase()]<now&&!(rb[x.n.toLowerCase()]<was)).map(x=>x.n);
      out.push({pi,c,was,now,by})})});
  return out}
// dismissed: hidden until it changes (a new week, or a drop to a different place)
const seasKey=n=>"rsc-seas-seen-"+n.toLowerCase(), seasSig=L=>TW_MAX+":"+L.map(d=>d.pi+d.c+d.now).join(",");
function seasUnseen(n){let L=[]; try{L=seasDanger(n)}catch(e){return []} return L.length&&lsGet(seasKey(n))!==seasSig(L)?L:[]}
function seasAlert(n){const L=seasUnseen(n); if(!L.length)return "";
  const nm=x=>`<span class="nm" data-player="${esc(x)}">${esc(x)}</span>`;
  return `<div class="ywalert ywseas"><button type="button" class="ywx" data-seasdismiss="${esc(n)}" title="Dismiss until it changes" aria-label="Dismiss">✕</button><h4>🏁 Your season ranking is in danger · ${L.length}</h4><p>If the week ended now, you'd drop in the season standings:</p><ul>${L.map(d=>
    `<li><span class="nwp" style="color:${PATH_C[d.pi]}">${PATHS[d.pi]} ${TIER_NAME[d.c]}</span> · <span class="dn">${ywMed(d.was)} → ${ywMed(d.now)}</span>${d.by.length?` <small>passed by ${d.by.map(nm).join(", ")}</small>`:""}</li>`).join("")}</ul></div>`}
// ---------- Restrung: a claimed player's year in review (from the scoreboards and attendance) ----------
// a year's Restrung opens on December 2 of that year, like the music year-in-reviews (so 2026's arrives on 2 December 2026).
// It covers the year's weeks that ended by November 30, so it doesn't change once it's open; weeks ending in December aren't
// in any year's Restrung.
const WRAP_OPEN=()=>{const d=new Date(), y=d.getFullYear(); return d.getMonth()===11&&d.getDate()>=2?y:y-1};   // the newest year that's open
const wrapWk=(w,y)=>{const r=WEEKS[w-1]; if(!r||r[1].slice(0,4)!==y)return false; const e=new Date(r[1]+"T00:00:00Z"); e.setUTCDate(e.getUTCDate()+7); return e.toISOString().slice(0,10)<=`${y}-11-30`&&w<=DATA_WEEK};
// the week before it opens (November 25 to December 1): "arrives soon!" in the Restrung tab
const wrapSoon=()=>{const d=new Date(), m=d.getMonth(), day=d.getDate(); return (m===10&&day>=25)||(m===11&&day<2)?String(d.getFullYear()):null};
const wrapTabOn=n=>{try{return !!(n&&(wrapYears(n).length||wrapSoon()))}catch(e){return false}};
function wrapYears(n){const k=String(n).toLowerCase(), now=WRAP_OPEN(); return [...new Set((sbIx().ent[k]||[]).filter(x=>x.w<=DATA_WEEK).map(x=>yearOfWeek(x.w)))].filter(y=>y&&+y<=now&&(sbIx().ent[k]||[]).some(x=>wrapWk(x.w,y))).sort().reverse()}
function wrapData(n,y){const k=String(n).toLowerCase(), all=(sbIx().ent[k]||[]).filter(x=>wrapWk(x.w,y)&&!x.c[7]&&x.e[1]!=null);
  if(!all.length)return null; const D={y,n:all.length,weeks:new Set(all.map(x=>x.w)).size,paths:[0,0,0],wins:0,pods:0,perf:0,byWeek:{},bands:{}};
  all.forEach(x=>{const {w,c,e}=x; D.paths[c[0]]++; if(+e[1]>=100)D.perf++;
    const band=String(c[3]).split(" - ")[0].trim(); if(band)D.bands[band]=(D.bands[band]||0)+1;
    const ranked=c[6].filter(canWin), pl=canWin(e)?ranked.indexOf(e)+1:0, bw=D.byWeek[w]=D.byWeek[w]||{w,wins:0,pods:0,n:0,sum:0}; bw.n++; bw.sum+=+e[1];
    if(pl===1){D.wins++; bw.wins++; const r2=ranked[1]; if(r2&&r2[1]!=null){const m=+(e[1]-r2[1]).toFixed(2), ms=(e[2]||0)-(r2[2]||0), cand={x,by:r2,m,ms};
      if(!D.close||m<D.close.m||(m===D.close.m&&ms<D.close.ms))D.close=cand}}
    if(pl>=1&&pl<=3){D.pods++; bw.pods++}
    // best performance: like the Performance graphs, the highest-rated song scored 95% or better (then the higher %)
    const d=+c[4]; if(+e[1]>=95&&c[4]!=null&&c[4]!==""&&!isNaN(d)&&(!D.best||d>+D.best.c[4]||(d===+D.best.c[4]&&+e[1]>+D.best.e[1])))D.best=x;
    if(e[3]!=null&&(!D.score||+e[3]>+D.score.e[3]))D.score=x;
    if(e[2]!=null&&(!D.streak||+e[2]>+D.streak.e[2]))D.streak=x});
  D.bestWeek=Object.values(D.byWeek).sort((a,b)=>b.wins-a.wins||b.pods-a.pods||b.sum/b.n-a.sum/a.n)[0];
  D.band=Object.entries(D.bands).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];
  D.path=[0,1,2].sort((a,b)=>D.paths[b]-D.paths[a])[0];
  // longest run of weeks in a row within the year
  const p=byName[n]||PLAYERS.find(q=>q[0].toLowerCase()===k); if(p){const b=presOf(p); let run=0; WEEKS.forEach(w=>{if(w[0]<PRES_START||!wrapWk(w[0],y))return; if(b[w[0]-PRES_START]==="1"){run++; D.run=Math.max(D.run||0,run)}else run=0})}
  // biggest rival: the player who was your closest match (on Lead, Rhythm or Bass) in the most different weeks, medal or
  // not and whoever won; a week counts once even if they were your match on two paths; then the more recent one
  try{const ws=[...new Set(all.map(x=>x.w))], m={}; [0,1,2].forEach(pi=>rivalCounts(twCanon(n),ws,pi).forEach(([r,W])=>{const S=m[r]=m[r]||new Set(); W.forEach(w=>S.add(w))}));
    const top=Object.entries(m).sort((a,b)=>b[1].size-a[1].size||Math.max(...b[1])-Math.max(...a[1]))[0]; D.rival=top?{n:top[0],c:top[1].size}:null}catch(e){}
  return D}
// Restrung tiles always fill a full rectangle: 4 columns on wider screens, 2 on phones. Each layout packs the tiles row by
// row (a wide tile takes 2 columns); a row that can't be filled exactly has its last tile stretched to the edge.
// Order and width per layout go in CSS variables (--o4/--s4 and --o2/--s2), so the page switches with a media query.
function wrapPack(tiles){const W=tiles.map(h=>/wr-wide/.test(h)?2:1);
  const pack=C=>{const left=W.map((w,i)=>i), ord={}, span={}; let o=0;
    while(left.length){let room=C, row=[];
      while(room>0&&left.length){const k=left.findIndex(i=>Math.min(W[i],C)<=room); if(k<0)break; const i=left.splice(k,1)[0], w=Math.min(W[i],C); row.push(i); span[i]=w; room-=w}
      if(room>0&&row.length)span[row[row.length-1]]+=room;
      row.forEach(i=>ord[i]=o++)}
    return {ord,span}};
  const a=pack(4), b=pack(2);
  return tiles.map((h,i)=>h.replace('<div class="wr-t ',`<div style="--o4:${a.ord[i]};--s4:${a.span[i]};--o2:${b.ord[i]};--s2:${b.span[i]}" class="wr-t `)).join("")}
function wrapSection(n,only){const ys=only?[only]:wrapYears(n), soon=!only&&wrapSoon(), sh=soon?`<p class="wr-soon">🎁 <span>Your ${soon} Restrung arrives soon!</span></p>`:"";
  if(!ys.length)return sh?`<div class="acctsec">${sh}</div>`:"";
  const y=only||(ys.includes(ACCT.wrY)?ACCT.wrY:ys[0]), D=wrapData(n,y); if(!D)return "";
  const nm=x=>`<span class="nm" data-player="${esc(x)}">${esc(x)}</span>`, lv=c=>esc(c[2]), go=(x,t)=>`<span class="ywgo" data-sbw="${x.w}" data-sbp="${x.c[0]}" data-sbs="${x.c[1]}" data-sbn="${esc(n)}" title="Open this challenge on the Scoreboard (Week ${x.w})">${t}</span>`;
  const song=x=>`${go(x,esc(x.c[3]))}<small>${PATHS[x.c[0]]} · ${lv(x.c)} · rated ${x.c[4]} · Week ${x.w}</small>`;
  const live=y===yearOfWeek(DATA_WEEK)&&WEEKS.some(w=>w[1].slice(0,4)===y&&w[0]>DATA_WEEK);
  const T=(cls,lab,big,sub)=>`<div class="wr-t ${cls}"><div class="wr-l">${lab}</div><div class="wr-v">${big}</div>${sub?`<div class="wr-s">${sub}</div>`:""}</div>`;
  const tiles=[
    T("wr-a","Weeks played",D.weeks,`${D.n} challenge${D.n===1?"":"s"}${D.run>1?` · longest streak ${D.run} weeks in a row`:""}`),
    T("wr-b","Wins",D.wins,`${D.pods} podium${D.pods===1?"":"s"} · ${D.perf} perfect 100${D.perf===1?"":"s"}`),
    D.best?T("wr-c wr-wide","Best performance",`${D.best.e[1]}%`,song(D.best)):"",
    D.bestWeek?T("wr-d","Best week",`Week ${D.bestWeek.w}`,D.bestWeek.wins?`${D.bestWeek.wins} win${D.bestWeek.wins===1?"":"s"}${D.bestWeek.pods>D.bestWeek.wins?` · ${D.bestWeek.pods} podiums`:""}`:`${(D.bestWeek.sum/D.bestWeek.n).toFixed(1)}% average`):"",
    D.score?T("wr-e","Highest score",(+D.score.e[3]).toLocaleString(),song(D.score)):"",
    D.streak?T("wr-f","Longest note streak",D.streak.e[2],song(D.streak)):"",
    D.close?T("wr-g wr-wide","Closest victory",D.close.m>0?`by ${D.close.m}%`:D.close.ms>0?`on streak (+${D.close.ms})`:D.close.x.e[3]!=null&&D.close.by[3]!=null&&+D.close.x.e[3]!==+D.close.by[3]?`on score`:`a dead heat`,`${song(D.close.x)}<small>${D.close.x.e[1]}% vs ${nm(pvName(D.close.by))} ${D.close.by[1]}%</small>`):"",
    D.band?T("wr-h","Most played band",esc(D.band[0]),`${D.band[1]} challenge${D.band[1]===1?"":"s"}`):"",
    T("wr-i","Favorite path",PATHS[D.path],`${D.paths[D.path]} of ${D.n} challenges`),
    D.rival?T("wr-j","Biggest rival",nm(D.rival.n),`your rival for ${D.rival.c} week${D.rival.c===1?"":"s"}`):"",
  ].filter(Boolean), tilesHtml=wrapPack(tiles);
  // the card is one rectangle: the championship logo and name, the player and year, the tiles and the site address;
  // 📋 copies and 💾 saves (or shares, on phones) the same card drawn onto a canvas (see wrapImage)
  const tools=`<div class="wr-tools wr-under">${typeof ClipboardItem!=="undefined"&&navigator.clipboard&&navigator.clipboard.write?`<button type="button" class="btn ghost wr-ic" data-wrcopy title="Copy the image" aria-label="Copy the image">📋</button>`:""}<button type="button" class="btn ghost wr-ic" data-wrsave title="Save the image" aria-label="Save the image">💾</button></div>`;   // under the card
  return `${sh?`<div class="acctsec">${sh}</div>`:""}<div class="acctsec wrap">${ys.length>1?`<div class="wr-tools"><select class="hlsel" data-wry aria-label="Year">${ys.map(x=>`<option${x===y?" selected":""}>${x}</option>`).join("")}</select></div>`:""}
    <div class="rscard" data-wrn="${esc(n)}" data-wry="${y}"><div class="rs-top"><img class="rs-logo" src="${WR_LOGO}" alt=""><div class="rs-brand"><div class="rs-eye">CustomsForge · Weekly CDLC challenge</div><div class="rs-site">Rocksmith Championship</div><div class="rs-str">${["#e5484d","#f5c84a","#3f8cff","#ff9a2e","#3fcf7a","#a46bff"].map(c=>`<i style="background:${c}"></i>`).join("")}</div></div>
      <div class="rs-who"><div class="wr-title">${y} Restrung</div><div class="rs-name">${esc(n)}</div></div></div>
      <div class="wr-grid">${tilesHtml}</div><div class="rs-foot"><span>drandgb.github.io/Rocksmith-Championship</span><a href="${WR_FORUM}" target="_blank" rel="noopener">customsforge.com/forum/<wbr>38-rocksmith-championship</a></div></div>${tools}</div>`}
// the championship's forum section, on the card's right (and on the saved image)
const WR_FORUM="https://customsforge.com/forum/38-rocksmith-championship/";
// ---------- Restrung as an image: drawn on a canvas from the card on the page (same tiles, order and widths) ----------
// the championship logo (the site icon, 128 px), inline so the saved image never depends on loading a file
var WR_LOGO="data:image/png;base64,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";
const WR_GRAD={"wr-a":["#1db954","#0f6b34"],"wr-b":["#f5b52e","#c4521c"],"wr-c":["#8a4cf0","#d64fb8"],"wr-d":["#2f7fef","#1a3f9c"],"wr-e":["#ff6a4a","#a3243a"],"wr-f":["#17b5c4","#156b8a"],"wr-g":["#e9406b","#7a1f6b"],"wr-h":["#6b5cf0","#2b2a7a"],"wr-i":["#45d17a","#1c7a7a"],"wr-j":["#ff9a2e","#9c3d12"]};
async function wrapImage(card){const css=getComputedStyle(document.documentElement), fD=(css.getPropertyValue("--f-display")||"sans-serif").trim(), fB=(css.getPropertyValue("--f-body")||"sans-serif").trim();
  try{await document.fonts.ready}catch(e){}
  const W=1200, P=48, G=16, C=4, cw=(W-2*P-(C-1)*G)/C, cv=document.createElement("canvas"), x=cv.getContext("2d");
  const rr=(X,Y,w,h,r)=>{x.beginPath(); x.moveTo(X+r,Y); x.arcTo(X+w,Y,X+w,Y+h,r); x.arcTo(X+w,Y+h,X,Y+h,r); x.arcTo(X,Y+h,X,Y,r); x.arcTo(X,Y,X+w,Y,r); x.closePath()};
  const wrap=(t,maxW,font)=>{x.font=font; const words=String(t).split(/\s+/), L=[]; let line=""; words.forEach(w=>{const tt=line?line+" "+w:w; if(x.measureText(tt).width>maxW&&line){L.push(line); line=w}else line=tt}); if(line)L.push(line); return L};
  // the tiles, in the 4-column order the page uses
  const tiles=[...card.querySelectorAll(".wr-t")].map(el=>{const st=el.getAttribute("style")||"", o=+(/--o4:(\d+)/.exec(st)||[])[1]||0, sp=+(/--s4:(\d+)/.exec(st)||[])[1]||1;
    const g=Object.keys(WR_GRAD).find(k=>el.classList.contains(k)), sub=el.querySelector(".wr-s"); let lines=[];
    if(sub){const c=sub.cloneNode(true), sm=[...c.querySelectorAll("small")].map(s=>s.textContent.trim()); c.querySelectorAll("small").forEach(s=>s.remove()); const main=c.textContent.trim(); lines=[main,...sm].filter(Boolean)}
    return {o,sp,g:WR_GRAD[g]||["#3a4256","#1d2433"],lab:el.querySelector(".wr-l").textContent.trim(),big:el.querySelector(".wr-v").textContent.trim(),lines}}).sort((a,b)=>a.o-b.o);
  // rows of exactly 4 columns
  const rows=[]; let cur=[], used=0; tiles.forEach(t=>{cur.push(t); used+=t.sp; if(used>=C){rows.push(cur); cur=[]; used=0}}); if(cur.length)rows.push(cur);
  const pad=22, fl=`700 15px ${fB}`, fs=`500 19px ${fB}`, fss=`500 16px ${fB}`;
  const layout=rows.map(r=>{let col=0; const items=r.map(t=>{const w=t.sp*cw+(t.sp-1)*G, X=P+col*(cw+G); col+=t.sp; let big=58; x.font=`800 ${big}px ${fD}`; while(x.measureText(t.big).width>w-2*pad&&big>26){big-=2; x.font=`800 ${big}px ${fD}`}
      const L=t.lines.map((l,i)=>({f:i?fss:fs,ls:wrap(l,w-2*pad,i?fss:fs)})); const h=pad+20+big+14+L.reduce((a,l)=>a+l.ls.length*(l.f===fs?25:21),0)+pad; return {t,X,w,big,L,h}});
    return {items,h:Math.max(200,...items.map(i=>i.h))}});
  const HEAD=150, FOOT=64, H=P+HEAD+layout.reduce((a,r)=>a+r.h+G,0)-G+FOOT+P/2;
  const S=2; cv.width=W*S; cv.height=H*S; x.scale(S,S);
  // background card
  const bg=x.createLinearGradient(0,0,W,H); bg.addColorStop(0,"#171b26"); bg.addColorStop(1,"#0e1118"); x.fillStyle=bg; rr(0,0,W,H,28); x.fill();
  x.strokeStyle="rgba(255,255,255,.08)"; x.lineWidth=2; rr(1,1,W-2,H-2,27); x.stroke();
  // header: logo, championship name, color strings; the year and player on the right
  const logo=card.querySelector(".rs-logo"); let lx=P;
  if(logo&&logo.complete&&logo.naturalWidth){try{x.save(); rr(P,P,96,96,20); x.clip(); x.drawImage(logo,P,P,96,96); x.restore(); lx=P+96+22}catch(e){}}
  x.fillStyle="#8b93a7"; x.font=`600 15px ${fB}`; x.textBaseline="alphabetic"; x.fillText("CUSTOMSFORGE · WEEKLY CDLC CHALLENGE",lx,P+26);
  x.fillStyle="#f2f4f8"; x.font=`800 40px ${fD}`; x.fillText("Rocksmith Championship",lx,P+70);
  ["#e5484d","#f5c84a","#3f8cff","#ff9a2e","#3fcf7a","#a46bff"].forEach((c,i)=>{x.fillStyle=c; rr(lx+i*40,P+86,32,6,3); x.fill()});
  const y=card.dataset.wry, nmv=card.dataset.wrn; x.textAlign="right";
  x.font=`800 44px ${fD}`; const tw=x.measureText(`${y} Restrung`).width, tg=x.createLinearGradient(W-P-tw,0,W-P,0); ["#ff5fa2","#ffb03a","#45d17a","#3fa0ff","#b277ff"].forEach((c,i,a)=>tg.addColorStop(i/(a.length-1),c));
  x.fillStyle=tg; x.fillText(`${y} Restrung`,W-P,P+50); x.fillStyle="#f2f4f8"; x.font=`700 30px ${fD}`; x.fillText(nmv,W-P,P+92); x.textAlign="left";
  // tiles
  let Y=P+HEAD; layout.forEach(r=>{r.items.forEach(it=>{const g=x.createLinearGradient(it.X,Y,it.X+it.w,Y+r.h); g.addColorStop(0,it.t.g[0]); g.addColorStop(1,it.t.g[1]); x.fillStyle=g; rr(it.X,Y,it.w,r.h,22); x.fill();
      x.save(); rr(it.X,Y,it.w,r.h,22); x.clip(); x.fillStyle="rgba(255,255,255,.12)"; x.beginPath(); x.arc(it.X+it.w-30,Y+10,110,0,Math.PI*2); x.fill(); x.restore();
      let ty=Y+pad+14; x.fillStyle="rgba(255,255,255,.85)"; x.font=fl; x.fillText(it.t.lab.toUpperCase(),it.X+pad,ty);
      ty+=8+it.big; x.fillStyle="#fff"; x.font=`800 ${it.big}px ${fD}`; x.fillText(it.t.big,it.X+pad,ty); ty+=14;
      it.L.forEach(l=>{x.font=l.f; x.fillStyle=l.f===fs?"rgba(255,255,255,.95)":"rgba(255,255,255,.75)"; l.ls.forEach(s=>{ty+=l.f===fs?25:21; x.fillText(s,it.X+pad,ty-6)})})}); Y+=r.h+G});
  x.fillStyle="#8b93a7"; x.font=`600 17px ${fB}`; x.fillText("drandgb.github.io/Rocksmith-Championship",P,H-P/2-14);
  x.textAlign="right"; x.fillText("customsforge.com/forum/38-rocksmith-championship",W-P,H-P/2-14); x.textAlign="left";
  return cv}
document.addEventListener("click",async e=>{const b=e.target.closest("[data-wrsave]"); if(!b)return; const card=b.closest(".wrap").querySelector(".rscard"); if(!card)return; const lab=b.textContent; b.textContent="⏳"; b.disabled=true;
  try{const cv=await wrapImage(card), blob=await new Promise(r=>cv.toBlob(r,"image/png")), name=`restrung-${card.dataset.wry}-${card.dataset.wrn}.png`.replace(/[^\w.-]+/g,"_"), file=new File([blob],name,{type:"image/png"});
    if(navigator.canShare&&navigator.share&&/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:`${card.dataset.wry} Restrung`})}catch(err){}}
    else{const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove()},2000)}
    b.textContent="✅"}catch(err){console.error(err); b.textContent="⚠️"}
  setTimeout(()=>{b.textContent=lab; b.disabled=false},2000)});
// 📋: the same image onto the clipboard (the image is passed as a promise so Safari keeps the tap's permission)
document.addEventListener("click",e=>{const b=e.target.closest("[data-wrcopy]"); if(!b)return; const card=b.closest(".wrap").querySelector(".rscard"); if(!card)return; b.textContent="⏳"; b.disabled=true;
  const png=wrapImage(card).then(cv=>new Promise(r=>cv.toBlob(r,"image/png")));
  let w; try{w=navigator.clipboard.write([new ClipboardItem({"image/png":png})])}catch(err){w=Promise.reject(err)}
  w.then(()=>{b.textContent="✅"},err=>{console.error(err); b.textContent="⚠️"}).finally(()=>setTimeout(()=>{b.textContent="📋"; b.disabled=false},2000))});
// This Week, December 2 to 31: your new Restrung at the top, open during the week it came out (the week with December 2 in it),
// then folded (tap to open) for the rest of December; each phase remembers whether you opened or folded it
function twWrapTop(){const el=$("twwrap"); if(!el)return; const d=new Date(), y=String(d.getFullYear()), n=ACCT.claim&&ACCT.claim.status==="approved"&&ACCT.claim.player;
  const on=acctOn()&&n&&d.getMonth()===11&&d.getDate()>=2&&wrapYears(n).includes(y); el.hidden=!on; if(!on){$("twwrapb").innerHTML=""; return}
  const d2=`${y}-12-02`, wk=WEEKS.find(w=>{const e=new Date(w[1]+"T00:00:00Z"); e.setUTCDate(e.getUTCDate()+7); return w[1]<=d2&&d2<e.toISOString().slice(0,10)}), first=wk&&cur[0]<=wk[0];
  const key=`rs-twwrap-${y}-${first?1:2}`; let open=first; try{const v=localStorage.getItem(key); if(v!=null)open=v==="1"}catch(e){}
  el.dataset.key=key; el.querySelector("summary").innerHTML=`🎁 Your ${y} Restrung is here <span class="dim">· your year in review</span>`;
  if(open&&!$("twwrapb").innerHTML)$("twwrapb").innerHTML=(()=>{try{return wrapSection(n,y)}catch(e){console.error(e); return ""}})();
  if(el.open!==open){el.dataset.prog="1"; el.open=open}}
document.addEventListener("toggle",e=>{const el=e.target; if(el.id!=="twwrap")return; if(el.dataset.prog){delete el.dataset.prog; return}
  try{localStorage.setItem(el.dataset.key,el.open?"1":"0")}catch(err){}
  if(el.open&&!$("twwrapb").innerHTML){const n=ACCT.claim&&ACCT.claim.player; $("twwrapb").innerHTML=(()=>{try{return wrapSection(n,String(new Date().getFullYear()))}catch(err){return ""}})()}},true);
document.addEventListener("change",e=>{const s=e.target.closest("[data-wry]"); if(!s)return; ACCT.wrY=s.value; const el=document.querySelector(".acctdlg .wrap"); if(el)el.outerHTML=wrapSection(ACCT.claim.player)});
// Your week: a reminder to rate the arrangements you've posted a score on this week (it goes once each one is rated)
function rateTodo(n){if(!ACCT.songs||!acctCanRate())return null; const w=TW_MAX, key=n.toLowerCase(), me=ACCT.claim.player, seen=new Set(), out=[];
  (SB.weeks[w]||[]).slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]).forEach(c=>{if(!c[3]||/^n\/a$/i.test(c[3])||!c[6].some(e=>e[1]!=null&&pvName(e).toLowerCase()===key))return;
    const rp=arrP(w,c[0],c[1]), k=rp+"|"+acctSongKey(c[3]); if(seen.has(k))return; seen.add(k);
    if(songVotes(rp,c[3]).some(v=>v.p===me)||myHostRating(songRating(rp,c[3])))return; out.push({c,rp,w})});
  out.played=seen.size; return out}   // played: how many arrangements they posted a score on this week
// every arrangement they played this week is rated: the box turns green and says thanks
const rateThanks=()=>`<div class="ywalert ywrate ywrated"><h4>★ Thank you for rating all your arrangements!</h4></div>`;
// (the ratings are loaded once, not again for visitors who can't rate)
function rateAlert(n){const L=rateTodo(n); if(L==null){if(!ACCT.songs)acctLoadWeek(); return ""} ACCT.rateDrawn=false; if(!L.length)return L.played?rateThanks():"";
  return `<div class="ywalert ywrate"><h4>★ Rate your arrangements · ${L.length}</h4><p>You posted a score on ${L.length===1?"this one":"these"} this week: click ${L.length===1?"its":"each"} rating number to say how hard it felt. Your ratings set the difficulty everyone sees.</p><ul>${L.map(x=>`<li><span class="ywgo" data-sbw="${x.w}" data-sbp="${x.c[0]}" data-sbs="${x.c[1]}" data-sbn="${esc(n)}" title="Open this challenge on the Scoreboard"><b style="color:${arrC(x.rp)}">${arrName(x.rp)}</b> · ${esc(x.c[2])} · ${esc(x.c[3])}</span>${(()=>{const Rt=songRating(x.rp,x.c[3]); return `<span class="srate canrate${Rt.players.length?" upd":""}" style="--pc:${arrC(x.rp)}" data-tip="${esc(`${arrName(x.rp)}\n`+Rt.tip+"\n\nClick to give your rating")}">${Rt.avg||(typeof x.c[4]==="number"?x.c[4]:"–")}${rateSelect(x.rp,x.c[3],null)}</span>`})()}</li>`).join("")}</ul></div>`}
// rating from the reminder: the row goes as soon as a rating is picked (the change handler above saves it)
document.addEventListener("change",e=>{const s=e.target.closest(".ywrate select[data-rate]"); if(!s||!s.value)return; const box=s.closest(".ywrate"), li=s.closest("li"); if(li)li.remove();
  const left=box.querySelectorAll("li").length; if(!left)box.outerHTML=rateThanks(); else{const h=box.querySelector("h4"); if(h)h.textContent=`★ Rate your arrangements · ${left}`}});
function ywList(n){
  const w=TW_MAX, W=WEEKLOG[w], k=n.toLowerCase(), cards={};
  (SB.weeks[w]||[]).forEach(c=>cards[c[0]+"|"+c[1]]=c);
  const rows=W?Object.entries(W.rec).filter(([key])=>key.split("|").slice(2).join("|").toLowerCase()===k).map(([key,[f,b]])=>{const [p,sl]=key.split("|"), c=cards[p+"|"+sl]; return c?{c,p:+p,f,b,d:+(b[0]-f[0]).toFixed(2)}:null}).filter(Boolean):[];
  if(!rows.length)return `<div class="acctsec yw"><h3>This week's improvements <small>first score → best so far</small></h3><p class="dim">${W?"No scores from you this week yet.":"Your week's scores are recorded from now on: check back after your next score."}</p></div>`;
  rows.sort((a,b)=>a.p-b.p||a.c[1]-b.c[1]);
  // most improved: the biggest gain this week among everyone on the same challenge (ties share it)
  const topGain={}; Object.entries(W.rec).forEach(([key,[f,b]])=>{const card=key.split("|").slice(0,2).join("|"), d=+(b[0]-f[0]).toFixed(2); if(d>(topGain[card]||0))topGain[card]=d});
  rows.forEach(r=>{r.top=r.d>0&&r.d>=(topGain[r.p+"|"+r.c[1]]||0)});   // Lead, Rhythm, Bass; Beginner to God within each (the card order)
  // position on the card (#), as on the Scoreboard
  const pos=(a,b)=>!a||a===b?`#${b}`:`#${a} → <b class="${b<a?"pup":"pdn"}">#${b}</b>`;
  const li=r=>`<li><div class="ywc"><b>${esc(r.c[2])}</b><span class="song">${esc(r.c[3])}</span></div>
    <div class="ywn"><span>${r.f[0]}% → <b>${r.b[0]}%</b></span><span class="${r.d>0?"gain":"flat"}">${r.d>0?"▲ +"+r.d.toFixed(2):"no change"}</span><span class="plc">${pos(r.f[4],r.b[4]||r.b[2])}</span>${r.top?`<span class="ywtop" data-tip="Nobody on this challenge has improved more this week">★ Most improved</span>`:""}</div></li>`;
  const up=rows.filter(r=>r.d>0), same=rows.filter(r=>r.d<=0), best=up.slice().sort((a,b)=>b.d-a.d)[0];
  // grouped by path (Lead, Rhythm, Bass)
  const byPath=L=>[0,1,2].map(pi=>{const g=L.filter(r=>r.p===pi); return g.length?`<h4 class="ywp" style="--pc:${PATH_C[pi]}">${PATHS[pi]}</h4><ul class="ywl">${g.map(li).join("")}</ul>`:""}).join("");
  return `<div class="acctsec yw"><h3>This week's improvements <small>first score → best so far</small></h3>${up.length?byPath(up):`<p class="dim">No improvements yet this week: replay a challenge to improve.</p>`}
    ${same.length?`<details class="ywsame"><summary>No change on ${same.length} challenge${same.length===1?"":"s"}</summary>${byPath(same)}</details>`:""}
    ${(()=>{const t=rows.filter(r=>r.top).length; return t?`<p class="dim" style="margin-top:6px">You're the most improved player on <b>${t}</b> challenge${t===1?"":"s"} this week.</p>`:""})()}
    ${best?`<p class="dim" style="margin-top:6px">Biggest jump this week: <b>${PATHS[best.p]} ${esc(best.c[2])}</b>, +${best.d.toFixed(2)}${best.b[4]&&best.f[4]&&best.b[4]<best.f[4]?` and up to #${best.b[4]}`:""}.</p>`:""}</div>`;
}
// Your week: this week's challenges you've played before (same song and arrangement), your last score then vs now
// a player's class on a path in an earlier week: from their scoreboard mark when it says (own class, or 1-2 up), else from their rank changes
// each player's class changes, by lowercased name (rebuilt whenever the list of class changes is replaced or grows); the path is still matched exactly
var UPS_IX, UPS_SRC, UPS_N=-1;   // var: the ratings are first built while this script is still loading, before this line runs
function upsOf(p,k){const L=WR.ups||[]; if(UPS_SRC!==L||UPS_N!==L.length){UPS_SRC=L; UPS_N=L.length; UPS_IX=new Map(); L.forEach(u=>{const key=String(u[0]).toLowerCase(); if(!UPS_IX.has(key))UPS_IX.set(key,[]); UPS_IX.get(key).push(u)})}
  return (UPS_IX.get(k)||[]).filter(u=>u[1]===p).sort((a,b)=>a[4]-b[4])}
function classAt(n,p,w,e,lvl){const i=LVI.indexOf(cardLv(lvl));
  if(i>=0&&(e[4]===0||e[4]===1||e[4]===2)&&i-e[4]>=0)return LVI[i-e[4]];
  const k=n.toLowerCase(), ups=upsOf(p,k);
  const before=ups.filter(u=>u[4]<=w).pop(); if(before)return before[3]; if(ups.length)return ups[0][2];
  const cur=((byName[n]||[])[8]||[])[p]; return cur?String(cur).toUpperCase():""}
const rkBox=(p,c,t)=>c?`<span class="dlbx pvrk"${t?` data-tip="${esc(t)}"`:""}><i class="pl" style="color:${PATH_C[p]}">${"LRB"[p]}</i><b style="color:${TIER_C[c]||"var(--fg)"}">${c}</b></span>`:"";
function ywPastRows(n){const w=TW_MAX, k=n.toLowerCase(), rows=[];
  (SB.weeks[w]||[]).slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]).forEach(c=>{const past=pastPlays(w,c[0],c[1],c[3]);
    const mine=past.map(x=>{const i=x.c[6].findIndex(e=>pvName(e).toLowerCase()===k); return i<0?null:{w:x.w,p:x.c[0],lv:x.c[2],pct:x.c[6][i][1],pl:i+1,cl:classAt(n,x.c[0],x.w,x.c[6][i],x.c[2])}}).filter(Boolean);
    if(!mine.length)return; const cur=c[6].find(e=>pvName(e).toLowerCase()===k), now=cur?cur[1]:null, last=mine[0];
    const best=mine.reduce((a,b)=>(b.pct||0)>(a.pct||0)?b:a), d=now!=null&&last.pct!=null?+(now-last.pct).toFixed(2):null;
    rows.push(`<li style="--pc:${PATH_C[c[0]]}"><span><span class="pt" style="background:var(--pc)"></span> ${esc(c[3])} <small>${PATHS[c[0]]} ${esc(c[2])}</small><br><small class="pvwhen">${(()=>{const nowC=String(((byName[n]||[])[8]||[])[last.p]||"").toUpperCase(), changed=last.cl&&nowC&&nowC!==last.cl;
        return `Week ${last.w}${pastKey(last.lv)!==pastKey(c[2])?` (${esc(last.lv)})`:""} ${rkBox(last.p,last.cl,`Your rank in Week ${last.w} was ${TIER_NAME[last.cl]||last.cl} ${PATHS[last.p]}`)} ${last.pct}% · #${last.pl}`+(changed?` · now ${rkBox(last.p,nowC,`Your rank now is ${TIER_NAME[nowC]||nowC} ${PATHS[last.p]}`)}`:"")})()}${mine.length>1?` · played ${mine.length} times, best ${best.pct}% in Week ${best.w}`:""}</small></span>
      <span class="pvr"><span>${last.pct}% → ${now!=null?`<b>${now}%</b>`:`<small>not yet</small>`}</span>${now!=null?(d?`<span class="${d>0?"up":"dn"}">${d>0?"▲":"▼"} ${Math.abs(d)}</span>`:`<small>same</small>`):""}</span></li>`)});
  return rows}
function ywPast(n){const rows=ywPastRows(n); return rows.length?`<div class="acctsec yw ywpv"><h3>Played before <small>your last score then → this week</small></h3><ul class="ywl">${rows.join("")}</ul></div>`:""}
// This Week page: the same list for the logged-in player, above the downloads (folds like them)
const PV_FOLD="rsc-pv-fold";
function renderTwPast(){const el=$("twpast"); if(!el)return; const n=myPlayer(), w=TW_MAX;
  const rows=n&&twWeek===w?ywPastRows(n):[]; if(!rows.length){el.hidden=true;return}
  const fold=lsGet(PV_FOLD)===String(w);
  el.innerHTML=`<div class="panel-head dlhead" data-pv="fold" title="${fold?"Show":"Hide"} your past scores"><h2>↺ Your past scores on this week's songs<span class="dlarw">${fold?"▸":"▾"}</span></h2>
    ${fold?"":`<span class="sub">${rows.length} challenge${rows.length===1?"":"s"} you've played before · your last score then → this week</span>`}</div>${fold?"":`<div class="yw ywpv"><ul class="ywl">${rows.join("")}</ul></div>`}`;
  el.hidden=false}
document.addEventListener("click",e=>{if(e.target.closest("#twpast [data-pv=fold]")){lsSet(PV_FOLD,lsGet(PV_FOLD)===String(TW_MAX)?null:String(TW_MAX)); renderTwPast()}});
// Your profile: where you stand in this season, on each path (points place in your class, and Most improved if you qualify)
function seasonStanding(n){eloBuild(); const id=seasonOf(ELO_DONE); if(!id)return ""; const [a,b]=seasonRange(id), done=Math.min(b,ELO_DONE)-a+1, len=b-a+1, k=String(n).toLowerCase(), rows=[];
  [0,1,2].forEach(pi=>{const T=seasonF1(pi,id), M=seasonImproved(pi,id);
    Object.entries(T).forEach(([c,L])=>{const i=L.findIndex(x=>x.n.toLowerCase()===k); if(i<0)return; const x=L[i], lead=L[0];
      const mi=M[c]?M[c].findIndex(y=>y.n.toLowerCase()===k):-1;
      rows.push(`<li class="${i===0?"myrank":""}" style="--pc:${PATH_C[pi]};--rc:${TIER_C[c]}"><span class="apath">${PATHS[pi]}</span><span class="lvchip" style="--tc:${TIER_C[c]}">${TIER_NAME[c]}</span><span class="rkr"><span class="arank${i===0?" p1":i===1?" p2":i===2?" p3":""}">#${i+1}<small> of ${L.length}</small></span><span class="apts" data-tip="${esc(ptsBreak(x)+`\n\nPlayed ${x.ws.size} of ${done} weeks so far`+(i>0?`\n${lead.p-x.p} behind the leader, ${lead.n}`:"\nLeading the class"))}">${x.p} pts</span>${mi>=0?`<span class="chg up" data-tip="Most improved ${TIER_NAME[c]} ${PATHS[pi]}: ${miTxt(M[c][mi])}">📈 #${mi+1}</span>`:""}</span></li>`)})});
  return `<div class="acctsec"><h3>Season standing <small>Season ${seasonNum(id)} · ${id} · week ${Math.max(1,done)} of ${len}</small></h3>${rows.length?`<ul class="alist rkpts">${rows.join("")}</ul>`:`<p class="dim">No season points yet: finish in the top 10 of your class's main challenge to score.</p>`}<div class="row"><button type="button" class="btn ghost" data-goview="season">Open Season ›</button></div></div>`}
function acctThisWeek(n,part){ part=part||ACCT.twPart||"me";
  const w=TW_MAX, key=n.toLowerCase(), cards=SB.weeks[w]||[];
  // scoreboard: every challenge this week, with their place and %; ones they haven't played yet are dimmed
  // their rank on each path (from the player list): challenges at that level are their ranked ones
  const myT=((byName[n]||[])[8]||[]), rankOf=pi=>String(myT[pi]||"").toUpperCase();
  const sb=[]; cards.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]).forEach(c=>{if(!c[3]||/^n\/a$/i.test(c[3]))return;
    let place=0, me=null; c[6].forEach((e,i)=>{const elig=canWin(e); if(elig)place++; if(!me&&SB.names[e[0]].replace(/[*~]+$/,"").toLowerCase()===key)me={e,i,place:elig?place:0}});
    const L=cardLv(c[2]), id=SB.links&&SB.links[w]&&SB.links[w][c[0]*9+c[1]];
    const ranked=L&&L!=="G"&&L===rankOf(c[0]);
    // on their ranked challenge: their place among the players ranked in this class on this path too ("(#4) #10 of 12")
    let rp=0, rn=0; if(ranked&&me){const low=s=>String(s).replace(/[*~]+$/,"").toLowerCase(); c[6].forEach((e,i)=>{const p=BYLOW[low(SB.names[e[0]])]; if(String(((p||[])[8]||[])[c[0]]||"").toUpperCase()===L){rn++; if(i<=me.i)rp++}})}
    sb.push(`<li class="${me?"":"unpl"}${ranked?" myrank":""}" style="--pc:${PATH_C[c[0]]};--rc:${TIER_C[L]||"var(--fg)"}"${ranked?` data-tip="Your ranked challenge: you're ${TIER_NAME[L]} on ${PATHS[c[0]]}, so this one counts for Rodman's Rankings"`:""}><span class="ar1"><span class="apath">${PATHS[c[0]]}</span>${ranked?`<span class="rankedtag">RANKED</span>`:""}${L?`<span class="lvchip" style="--tc:${L==="G"?"var(--t-god)":TIER_C[L]}">${L==="G"?esc(c[2]):TIER_NAME[L]}</span>`:`<span class="lvchip">${esc(c[2])}</span>`}</span><span class="asong" data-sbw="${w}" data-sbp="${c[0]}"${me?` data-sbn="${esc(n)}"`:""} title="Open this challenge on the Scoreboard">${esc(c[3])}</span><span class="ar3">${arrTag(w,c[0],c[1])}${cardRateBox(arrP(w,c[0],c[1]),c[3],c[4])}${songPill(c[3],id)}${me?`<span class="aplace">${rp?`<span class="arkd" data-tip="${esc(`#${rp} of ${rn} players ranked ${TIER_NAME[L]} on ${PATHS[c[0]]}`)}">(#${rp})</span> `:""}#${me.i+1}<small> of ${c[6].length}</small></span><span class="apct">${me.e[1]!=null?me.e[1]+"%":"–"}</span>`:`<span class="aplace"><small>Not played yet<i class="npsep"> · </i><span class="npn">${c[6].length} played</span></small></span>`}</span></li>`)});
  // rivals: the This Week page's rival boxes that include them (all levels), copied over
  let riv="";
  if(part==="week"&&cards.length){const saveW=twWeek, saveLv=twRivLv.slice(); twWeek=w; twRivLv.fill(""); renderThisWeek();
    riv=[...document.querySelectorAll("#tw-riv .twpath")].map(pp=>{const lis=[...pp.querySelectorAll("li.riv")].filter(li=>[...li.querySelectorAll("[data-name]")].some(x=>x.dataset.name.toLowerCase()===key));
      if(!lis.length)return ""; const h=pp.querySelector("h3").firstChild.textContent, pi=PATHS.indexOf(h.trim());
      // their own rival on this path, and who it was the last week they had one (a new rival says so)
      let mine=null, prev=null; try{const me=twCanon(n); mine=((rivalsOfWeek(w,pi)||{})[me]||{}).them||null; for(let v=w-1;v>=w-8&&v>0;v--){const q=(rivalsOfWeek(v,pi)||{})[me]; if(q){prev=q.them; break}}}catch(e){}
      return `<div class="twpath" style="${pp.getAttribute("style")}"><h3>${esc(h)}</h3><ul class="twl">${lis.map(li=>{const c=li.cloneNode(true);c.querySelectorAll(".lvbox").forEach(b=>{const s=document.createElement("span");s.className="lvbox";s.style.cssText=b.style.cssText;s.textContent=b.textContent;b.replaceWith(s)});
        // from their side: the line is green when they lead, red when the other player does, blue when it's even
        const names=[...c.querySelectorAll(".nm[data-name]")].map(x=>x.dataset.name), other=names.find(x=>x.toLowerCase()!==key)||"", lead=c.querySelector(".rlead .nm"), v=c.querySelector(".rverdict");
        c.classList.add(!lead?"rvtie":lead.dataset.name.toLowerCase()===key?"rvwin":"rvlose");
        if(v&&mine&&other&&mine.toLowerCase()===other.toLowerCase()&&prev&&prev!==mine)v.insertAdjacentHTML("beforeend",` · a new rival <small>(before: <span class="nm" data-name="${esc(prev)}" data-goplayer="${esc(prev)}">${esc(prev)}</span>)</small>`);
        return c.outerHTML}).join("")}</ul></div>`}).join("");
    twWeek=saveW; twRivLv.splice(0,3,...saveLv); renderThisWeek();}
  // Rodman's Rankings: every path and level they're ranked in
  const RKc=rkCurrent(), rk=[]; (RKc.paths||[]).forEach(pp=>{const pi=PATHS.indexOf(pp.path); pp.levels.forEach(l=>l.rows.forEach(([r,nm,pts,ch])=>{if(String(nm).toLowerCase()!==key||ch==="Out")return;
    const LT={Beginner:"B",Intermediate:"I",Advanced:"A",Masterclass:"M"}[l.level], cc=/↑/.test(ch)?"up":/↓/.test(ch)?"down":/new/i.test(ch)?"new":"";
    const mine=LT&&LT===rankOf(pi); // the level they're ranked in now: outlined like their ranked challenges above
    rk.push(`<li class="${mine?"myrank":""}" style="--pc:${PATH_C[pi]};--rc:${TIER_C[LT]||"var(--fg)"}"${mine?` data-tip="Your class on ${PATHS[pi]}: ${TIER_NAME[LT]}"`:""}><span class="apath">${esc(pp.path)}</span><span class="lvchip" style="--tc:${TIER_C[LT]||"var(--fg)"}">${esc(l.level)}</span><span class="rkr"><span class="arank${r==="1"?" p1":r==="2"?" p2":r==="3"?" p3":""}">#${esc(r)}<small> of ${l.rows.filter(x=>x[3]!=="Out").length}</small></span><span class="apts">${esc(pts)} pts</span><span class="chg ${cc}">${esc(ch)}</span></span></li>`)}))});
  // last week's haul: the medals collected in the last finished week, as on that week's This Week page
  const lw=DATA_WEEK, haul=lw>=TW_MIN?twMedals(n,lw,false):[];
  const HAUL=`<div class="acctsec"><h3>Last week's haul <small>Week ${lw}</small></h3>${haul.length?(()=>{const g=haul.some(h=>/diamond d0/.test(h)), inner=`<div class="medals haul">${haul.join("")}</div><p class="dim" style="margin-top:6px">${twPl(medalTotal(haul),"new medal")}</p>`;
      return g?`<div class="haulbox celestial" data-tip="Gold God winner last week">${celCorners()}${inner}</div>`:inner})():`<p class="dim">No new medals last week.</p>`}</div>`;
  if(part==="week")return `    <div class="acctsec acctriv"><h3>This week's rivals</h3>${riv||`<p class="dim">No rivals this week yet.</p>`}</div>${ywPast(n)}
    <div class="acctsec"><h3>This week's scoreboard <small>Week ${w}</small></h3>${sb.length?`<ul class="alist">${sb.join("")}</ul>`:`<p class="dim">No scoreboard for this week yet.</p>`}</div>`;   // the scoreboard comes last in Your week
  // (the rating and skill-rating charts aren't repeated here: they're in the profile section further down)
  return HAUL+(()=>{try{return seasonStanding(n)}catch(e){return ""}})()+`
    <div class="acctsec"><h3>${RKc===RK_SHEET?"Rodman's Rankings":"Rankings"} ${RKc.weeks?`<small>Weeks ${esc(RKc.weeks)}</small>`:""}</h3>${RKc===RK_SHEET?"":`<p class="dim" style="margin:-4px 0 8px">Worked out by the site from the latest 10 weeks · may differ from Rodman's official rankings (Weeks ${esc(RK_SHEET.weeks)})</p>`}${rk.length?`<ul class="alist rkpts">${rk.join("")}</ul>`:`<p class="dim">Not ranked right now.</p>`}<div class="row"><button type="button" class="btn ghost" data-goview="rankings">Open Rodman's Rankings ›</button></div></div>`;
}
// ---------- rank-up readiness (private: only in the player's own profile) ----------
