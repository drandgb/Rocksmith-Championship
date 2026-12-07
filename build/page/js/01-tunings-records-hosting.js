// original host ratings that have since been changed in the sheet ("week|path|slot": rating; hostorig.js). The host's
// original rating keeps counting as their own rating for the song until they rate it themselves.
var HOSTORIG={}/*HOSTORIG*/;
// tunings per song from the Song Selection List (most recently added row): "artist title" key -> [Lead, Rhythm, Bass]
var TUNINGS=__TUNINGS__;
const tuneKey=song=>String(song||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
// the tuning of a song on a path: an admin's fix first, then the Song Selection List
// a tuning is always shown with every word's first letter capitalized (Drop D, E Standard), however it was typed in the sheet
// or on the site, so "drop D" and "Drop D" are one tuning everywhere (the Song lookup's tuning filter too)
// ("testing" in the sheet's Tuning columns is leftover test data, not a tuning: it counts as no tuning)
const tuneCap=t=>{const v=String(t||"").replace(/\s+/g," ").trim(); return /^testing$/i.test(v)?"":v.split(" ").map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(" ")};
function tuneOf(song,p){if(!song)return ""; const k=tuneKey(song), f=TUNE_FIX[k+"|"+p]; if(f)return tuneCap(f.t); const t=TUNINGS[k]; return t&&t[p]?tuneCap(t[p]):""}
// the capo fret an admin set for a song on a path (0 = none), and the tuning as shown, with the capo
const capoOf=(song,p)=>{const f=song&&TUNE_FIX[tuneKey(song)+"|"+p]; return f&&f.c>0?f.c:0};
function tuneShow(song,p){const t=tuneOf(song,p), c=capoOf(song,p); return c?`${t||"?"} · Capo ${c}`:t}
// who can fix a week's tunings: admins, and that week's host (from the schedule, or a site sign-up)
function canTune(w){try{if(!acctOn())return false; if(ACCT.admin)return true; const c=ACCT.claim; if(!c||c.status!=="approved")return false;
  const r=WEEKS.find(x=>x[0]===+w), h=(r&&r[2])||(ACCT.hostSign&&ACCT.hostSign[w]&&ACCT.hostSign[w].player)||""; return !!h&&String(h).toLowerCase()===c.player.toLowerCase()}catch(e){return false}}
// Admin or the week's host: fix a tuning on a Scoreboard card (an input with the tunings in use as suggestions; Reset goes back to the Song Selection List)
document.addEventListener("click",async e=>{const b=e.target.closest("[data-tunfix]");
  if(b){e.stopPropagation(); const song=b.dataset.tunfix, p=+b.dataset.tunp, wk=b.dataset.tunw, cur=tuneOf(song,p), fx=TUNE_FIX[tuneKey(song)+"|"+p];
    // spellings that only differ in capitals ("E standard") count as one, written the way it's used most
    const cnt={}; [...Object.values(TUNINGS).flatMap(x=>x.filter(Boolean)),...Object.values(TUNE_FIX).map(x=>x.t)].map(tuneCap).filter(Boolean).forEach(t=>{const k=t.toLowerCase(); (cnt[k]=cnt[k]||{})[t]=(cnt[k][t]||0)+1});
    const all=Object.values(cnt).map(o=>Object.keys(o).sort((a,b)=>o[b]-o[a])[0]).sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"}));
    if(cur&&!all.includes(cur)){const i=all.findIndex(t=>t.toLowerCase()===cur.toLowerCase()); i>=0?all.splice(i,1,cur):all.push(cur)}
    const ed=document.createElement("span"); ed.className="tunedit"; ed.dataset.song=song; ed.dataset.p=p; ed.dataset.w=wk;
    const cp=capoOf(song,p);
    // one box: pick from every tuning used so far (A–Z), or type one that hasn't been used yet
    ed.innerHTML=`<span class="tuncombo"><input data-tunin value="${esc(cur)}" placeholder="Pick or type a tuning" maxlength="40" autocomplete="off" data-cur="${esc(cur)}"><button type="button" class="tuncaret" data-tuncaret tabindex="-1" aria-label="Show all tunings">▾</button><div class="tunlist" hidden>${all.map(t=>`<div class="tunopt" data-tunopt="${esc(t)}">${esc(t)}</div>`).join("")}</div></span><select data-tuncapo title="Capo">${[...Array(13).keys()].map(n=>`<option value="${n}"${n===cp?" selected":""}>${n?"Capo "+n:"No capo"}</option>`).join("")}</select><button type="button" class="btn" data-tunsave>Save</button>${fx?`<button type="button" class="btn ghost" data-tunreset title="Use the Song Selection List's tuning again">Reset</button>`:""}<button type="button" class="btn ghost" data-tuncancel>Cancel</button>`;
    const row=b.closest(".artrow")||b.parentNode; [...row.querySelectorAll(".tunpill")].forEach(x=>x.remove()); row.appendChild(ed); const inp=ed.querySelector("[data-tunin]"); inp.focus(); inp.select(); tunList(ed,true);
    inp.addEventListener("input",()=>tunList(ed,false)); inp.addEventListener("blur",()=>setTimeout(()=>{if(!ed.contains(document.activeElement))ed.querySelector(".tunlist").hidden=true},150)); return}
  const ed=e.target.closest(".tunedit"); if(!ed)return; e.stopPropagation();
  const o=e.target.closest("[data-tunopt]"); if(o){const i=ed.querySelector("[data-tunin]"); i.value=o.dataset.tunopt; ed.querySelector(".tunlist").hidden=true; i.focus(); return}
  if(e.target.closest("[data-tuncaret]")){const l=ed.querySelector(".tunlist"); if(l.hidden)tunList(ed,true); else l.hidden=true; ed.querySelector("[data-tunin]").focus(); return}
  if(e.target.closest("[data-tunin]")){if(ed.querySelector(".tunlist").hidden)tunList(ed,true); return}
  if(e.target.closest("[data-tuncancel]")){sbRender();return}
  const song=ed.dataset.song, p=+ed.dataset.p, k=tuneKey(song);
  if(!ACCT.sb||!canTune(ed.dataset.w))return;
  const oldT=tuneOf(song,p), oldC=capoOf(song,p);
  const done=async(q,newT,newC)=>{const {error}=await q; if(error){alert(/capo/i.test(error.message)?"Capos aren't set up yet: run build/supabase/song_tunings.sql again in Supabase, then: notify pgrst, 'reload schema';\n\n("+error.message+")":/relation|does not exist|schema cache/i.test(error.message)?"Tuning fixes aren't set up yet: run build/supabase/song_tunings.sql once in Supabase.\n\n("+error.message+")":"Couldn't save: "+error.message);return}
    // the tuning log (tuning_log in song_tunings.sql): who changed what; skipped quietly if it isn't set up yet
    try{await ACCT.sb.from("tuning_log").insert({by_player:ACCT.claim&&ACCT.claim.player||null,week:+ed.dataset.w||null,song,path:p,old_tuning:oldT||null,old_capo:oldC||null,new_tuning:newT,new_capo:newC||null,reset:newT==null})}catch(x){}
    const {data}=await ACCT.sb.from("song_tunings").select("*"); tuneFixGot(data||[]); if(ACCT.admin)tuneLogLoad()};
  if(e.target.closest("[data-tunreset]")){const L=TUNINGS[k]; return done(ACCT.sb.from("song_tunings").delete().match({song:k,path:p}),L&&L[p]||null,0)}
  if(e.target.closest("[data-tunsave]")){const v=tuneCap(ed.querySelector("[data-tunin]").value); if(!v){alert("Pick or type a tuning first (or Reset).");return}
    const c=+ed.querySelector("[data-tuncapo]").value||0, row={song:k,path:p,tuning:v,set_by:ACCT.claim&&ACCT.claim.player||null,updated_at:new Date().toISOString()};
    if(c||capoOf(song,p))row.capo=c||null;   // only send the capo when one is set (or being cleared), so it saves before the capo column exists
    return done(ACCT.sb.from("song_tunings").upsert(row,{onConflict:"song,path"}),v,c)}},true);
// the list under the box: everything when it opens (or the box still holds the current tuning), otherwise the tunings matching what's typed
function tunList(ed,all){const i=ed.querySelector("[data-tunin]"), q=i.value.trim().toLowerCase(), l=ed.querySelector(".tunlist"); let n=0;
  l.querySelectorAll(".tunopt").forEach(o=>{const t=o.dataset.tunopt, show=all||!q||i.value===i.dataset.cur||t.toLowerCase().includes(q); o.hidden=!show; o.classList.remove("on"); if(show)n++});
  l.hidden=!n; if(n){const r=ed.querySelector(".tuncombo").getBoundingClientRect(), up=r.bottom+224>innerHeight&&r.top>224;   // fixed, so the card's edge doesn't cut it off
    Object.assign(l.style,{position:"fixed",left:r.left+"px",top:up?"":r.bottom+2+"px",bottom:up?innerHeight-r.top+2+"px":"",minWidth:r.width+"px"})}}
addEventListener("scroll",e=>{if(e.target.closest&&e.target.closest(".tunlist"))return; document.querySelectorAll(".tunlist:not([hidden])").forEach(l=>l.hidden=true)},true);
document.addEventListener("keydown",e=>{const i=e.target.closest&&e.target.closest(".tunedit [data-tunin]"); if(!i)return; const ed=i.closest(".tunedit"), l=ed.querySelector(".tunlist");
  const vis=[...l.querySelectorAll(".tunopt:not([hidden])")], k=vis.findIndex(o=>o.classList.contains("on"));
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault(); if(l.hidden){tunList(ed,true);return} if(!vis.length)return; const j=e.key==="ArrowDown"?Math.min(vis.length-1,k+1):Math.max(0,k-1); vis.forEach(o=>o.classList.remove("on")); vis[j].classList.add("on"); vis[j].scrollIntoView({block:"nearest"}); return}
  if(e.key==="Escape"&&!l.hidden){e.preventDefault(); l.hidden=true; return}
  if(e.key==="Enter"){e.preventDefault(); if(!l.hidden&&k>=0){i.value=vis[k].dataset.tunopt; l.hidden=true; return} ed.querySelector("[data-tunsave]").click()}});
function tuneFixGot(rows){if(!Array.isArray(rows))return; const m={}; rows.forEach(r=>m[r.song+"|"+r.path]={t:r.tuning,by:r.set_by,c:r.capo||0}); TUNE_FIX=m; try{localStorage.setItem("rsc-tunefix",JSON.stringify(m))}catch(e){}
  try{sbRenderSoon()}catch(e){console.error(e)} try{if(!$("view-songs").hidden)renderSongLookup()}catch(e){}}
// the Scoreboard drawn again now if it's open, else the next time it's opened (a hidden redraw at load cost a slow phone ¼ s)
function sbRenderSoon(){if($("view-scores").hidden)window.__sbStale=true; else sbRender()}
if(TUNE_EARLY)TUNE_EARLY.then(tuneFixGot);
var LEVEL=__LEVEL__;   // Rodman's PlayerLevel tab (build_level.py)
var YEAREND=__YEAREND__;   // year-end Rodman's Rankings (build_yearend.py)
const WEEKS = __WEEKS__; // [week, isoDate, host, holidays]
const PLAYERS = __PLAYERS__; // [name, firstWeek, latestWeek, played, playRate, activeStreak, longestStreak, presenceHex (from week 2), tiers L/R/B]
const PL_MISS = new Set(__PLMISS__.map(n=>n.toLowerCase()));   // on a scoreboard but not in PlayersList (red in the new player log)
const PL_NEW = __PLNEW__;   // PlayersList classes for names not in PLAYERS yet ({name: "LRB"})
const PARTS = __PARTS__; // players per week, starting week 2
const PRES_START=2;
const DATA_WEEK=PRES_START+PARTS.length-1;
const byName={}; PLAYERS.forEach(p=>byName[p[0]]=p); const BYLOW={}; PLAYERS.forEach(p=>BYLOW[String(p[0]).toLowerCase()]=p);
// PL_ROWS: the player list with the week in progress counted (set once the live week's scores are read, further down)
let PL_ROWS=null;
const topBy=(f,n=20,filt=()=>true)=>(PL_ROWS||PLAYERS).filter(filt).map(p=>[p,f(p)]).sort((a,b)=>b[1]-a[1]||b[0][3]-a[0][3]).slice(0,n);
let activeOnly=true;
try{activeOnly=localStorage.getItem("rsc-activeonly2")!=="0"}catch(e){}
document.body.classList.toggle("aonly",activeOnly);
const pAct=p=>DATA_WEEK-p[2]<52;
let RECORDS,PERFECT,ACTIVE_STREAKS;
function computeRecords(){
  const f=p=>!activeOnly||pAct(p);
  RECORDS={
    "Most weeks played":topBy(p=>p[3],20,f).map(([p,v])=>[p[0],v]),
    "Longest playing careers":topBy(p=>p[2]-p[1]+1,20,f).map(([p,v])=>[p[0],v]),
    "Highest play rates":topBy(p=>p[4],20,f).map(([p,v])=>[p[0],Math.round(v*10000)/100]),
    "Longest all-time play streaks":topBy(p=>p[6],20,f).map(([p,v])=>[p[0],v])
  };
  PERFECT=topBy(p=>p[3],99,p=>p[4]>=1&&f(p)).map(([p,v])=>[p[0],v]);
  ACTIVE_STREAKS=topBy(p=>p[5],20,f).filter(([,v])=>v>0).map(([p,v])=>[p[0],v]);
}
computeRecords();
const LOST="[LOST DATA]";
const $=id=>document.getElementById(id);
// dates formatted with one Intl formatter for each set of options (same text as toLocaleDateString("en-US", …), much faster)
// a log date as YYYY/MM/DD (local time); logTime adds the time, like 2026/12/06 8:25 PM
function logDay(d){d=new Date(d); return isNaN(d)?"":`${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}`}
function logTime(d){d=new Date(d); return isNaN(d)?"":logDay(d)+" "+fmtDate(d,{hour:"numeric",minute:"2-digit"})}
var FMT_DATE; function fmtDate(d,o){if(isNaN(d))return "Invalid Date"; const k=JSON.stringify(o); FMT_DATE=FMT_DATE||{}; return (FMT_DATE[k]||(FMT_DATE[k]=new Intl.DateTimeFormat("en-US",o))).format(d)}   // a function, so it works before this line runs
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
// date labels: one formatter each, and each date worked out once (they're called thousands of times while the page draws)
const FMT_L=new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric"}), FMT_S=new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric"}), FMT_C=new Map(), FMT_CS=new Map();
const fmt=iso=>{let v=FMT_C.get(iso); if(v===undefined){v=FMT_L.format(new Date(iso+"T12:00:00")); FMT_C.set(iso,v)} return v};
const fmtShort=iso=>{let v=FMT_CS.get(iso); if(v===undefined){v=FMT_S.format(new Date(iso+"T12:00:00")); FMT_CS.set(iso,v)} return v};

// current week = latest week whose start date is today or earlier
const todayISO=(()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)})();
// a new week starts once BOTH its WeekNNN tab is on the scoreboard sheet AND it's past 9 pm Central European time (CET/CEST)
// on its start Saturday; until then the previous week is still the current one
const SB_TAB_MAX=__SBMAX__;
function nyAt(iso){const [y,m,d]=iso.split("-").map(Number); let t=Date.UTC(y,m-1,d,20); // 9 pm CET (20:00 UTC); 19:00 UTC in summer (CEST)
  const hr=+(nyAt.f=nyAt.f||new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Berlin",hour:"numeric",hourCycle:"h23"})).format(new Date(t));
  return hr===21?t:t-36e5}
const WEEK_END_TXT="9 pm CET"; // when a week ends (Central European time)
let curIdx=0; WEEKS.forEach((w,i)=>{if(w[1]<=todayISO&&(i===0||(w[0]<=SB_TAB_MAX&&Date.now()>=nyAt(w[1]))))curIdx=i});
const cur=WEEKS[curIdx];
// a future year only shows up (timelines, year lists) once it has started or has a host booked
const SHOW_YEARS=new Set(WEEKS.filter((w,i)=>i<=curIdx||(w[2]&&w[2]!==LOST)).map(w=>w[1].slice(0,4)));
let lastHosted=null; for(let i=curIdx;i>=0;i--){if(WEEKS[i][2]&&WEEKS[i][2]!==LOST){lastHosted=WEEKS[i];break}}

// host stats from the schedule itself
const hosts={};
// count weeks that have started (this week included); booked weeks show in Coming up and the timeline
WEEKS.forEach(([w,d,h],i)=>{ if(i>curIdx||!h||h===LOST)return; const s=hosts[h]||(hosts[h]={name:h,n:0,first:w,last:w,firstD:d,lastD:d}); s.n++; s.last=w; s.lastD=d; });
const hostList=Object.values(hosts).filter(h=>h.n>0).sort((a,b)=>b.n-a.n||b.last-a.last);
const totalHosted=hostList.reduce((a,b)=>a+b.n,0);
const ACTIVE_WINDOW=26; // hosted within the last ~6 months (the same 26 weeks as active players)
const PAL=["var(--s-orange)","var(--s-blue)","var(--s-green)","var(--s-red)","var(--s-yellow)","var(--s-purple)","#5fd3d0","#ff7ab8","#c9e265","#e8a87c","#8fa8ff","#d98cd9"];
const activeList=hostList.filter(h=>cur[0]-h.last<=ACTIVE_WINDOW);
const color={}; activeList.forEach((h,i)=>color[h.name]=PAL[i%PAL.length]);
const OTHER="#6b7489";
const hc=h=>color[h]||OTHER;

let holF=null; // Week log: only weeks with this holiday
let selHost=null, hName=null, hYear=null; // hName/hYear: Host lookup
const CATS={"__other":"Inactive hosts","__open":"Open slots","__lost":"No record"};
const matches=h=>{
  if(!selHost)return true;
  if(selHost==="__other")return !!h&&h!==LOST&&!color[h];
  if(selHost==="__open")return !h;
  if(selHost==="__lost")return h===LOST;
  return h===selHost;
};

const ordinalRank=name=>{const h=hosts[name];if(!h)return 0;return 1+hostList.filter(x=>x.n>h.n).length};
function hostRankNote(){
  const h=cur[2]&&cur[2]!==LOST?cur[2]:null;
  if(!h)return lastHosted?`Last hosted: ${esc(lastHosted[2])}, wk ${lastHosted[0]}`:"&nbsp;";
  const r=ordinalRank(h), tie=hostList.filter(x=>x.n===hosts[h].n).length>1;
  // with the Year filter on: the rank in that year instead (weeks up to this one, like Host of the year)
  if(!hostYearF)return `#${r}${tie?" (tied)":""} in weeks hosted <span class="nw">· ${hosts[h].n} weeks</span>`;
  const y=String(hostYearF), c={}; WEEKS.forEach(([w,d,x],i)=>{if(i<=curIdx&&x&&x!==LOST&&String(d).startsWith(y))c[x]=(c[x]||0)+1});
  const yr=c[h]?(()=>{const ry=1+Object.values(c).filter(v=>v>c[h]).length, ty=Object.values(c).filter(v=>v===c[h]).length>1; return `#${ry}${ty?" (tied)":""} in weeks hosted in ${y} <span class="nw">· ${c[h]} week${c[h]===1?"":"s"}</span>`})():"";
  return yr||`not hosted in ${y}`;
}
function renderNow(){
  const established=WEEKS[0][1];
  const [ey,em,ed]=established.split("-").map(Number), [ty,tm,td]=todayISO.split("-").map(Number);
  let months=(ty-ey)*12+(tm-em); if(td<ed)months--;
  const yrs=Math.floor(months/12), mos=months%12;
  const span=`${yrs} year${yrs===1?"":"s"} ${mos} month${mos===1?"":"s"}`;
  const ym=todayISO.slice(0,7), monthName=new Date(todayISO+"T12:00:00").toLocaleDateString("en-US",{month:"long"});
  const monthWeeks=WEEKS.filter(w=>w[1].slice(0,7)===ym);
  const openM=monthWeeks.filter(w=>!w[2]);
  const openNote=openM.length?openM.map(w=>fmtShort(w[1])).join(", "):"Every week has a host";
  const curHost=cur[2]&&cur[2]!==LOST?`<span data-name="${esc(cur[2])}">${esc(cur[2])}</span>`:hostSlot(cur,0,"NEEDS HOST");
  $("now").innerHTML=`
   <div class="nowlink" data-sbw="${cur[0]}" title="Open Week ${cur[0]} on the Scoreboard"><div class="k">This week</div><div class="v num">Week ${cur[0]}</div><div class="n">Started ${fmt(cur[1])}</div></div>
   <div${cur[2]&&cur[2]!==LOST?` class="nowlink" data-gohost="${esc(cur[2])}" title="Open ${esc(cur[2])} in Host lookup"`:""}><div class="k">Current host</div><div class="v">${curHost}</div><div class="n">${hostRankNote()}</div></div>
   <div><div class="k">Open slots this month</div><div class="v num">${openM.length} <span class="of">of ${monthWeeks.length}</span></div><div class="n">${openNote}</div></div>
   <div><div class="k">Running for</div><div class="v num">${span}</div><div class="n" title="${esc(`${totalHosted} of them with a recorded host: weeks 1–16 have no recorded host in the source`)}">${cur[0]} weeks · ${hostList.length} hosts</div></div>`;   // every week so far, this one included (the first 16 have no recorded host)
}

const HOL_SHORT={"Portugal Restoration of Independence Day":"Portugal Independence Day"}, holName=h=>HOL_SHORT[h]||h;
const HOL_EMOJI={"Halloween":"🎃","Austrian National Day":"🇦🇹","Veterans Day":"🎖️","Poland National Day":"🇵🇱","Thanksgiving":"🦃","Portugal Restoration of Independence Day":"🇵🇹","Friday the 13th":"🔪","Christmas":"🎄","New Year's Eve":"🎆","Groundhog Day":"🐿️","Super Bowl Sunday":"🏈","Valentine's Day":"💘","Japan National Day":"🇯🇵","St. Patrick's Day":"☘️","Earth Day":"🌍","Easter Sunday":"🐣","Cinco de Mayo":"🌮","Mother's Day":"💐","U.K. National Day":"🇬🇧","Russia Day":"🇷🇺","Father's Day":"👔","U.S.A. Independence Day":"🇺🇸","Mexican Independence Day":"🇲🇽"};
const holEmoji=h=>{const e=/Anniversary/.test(h)?"🎸":HOL_EMOJI[h];return e?`<span aria-hidden="true">${e}</span> `:""};
// weeks past the end of the sheet: dates step forward 7 days; holidays computed from calendar rules
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const nthDow=(y,m,dow,n)=>{const d=new Date(y,m,1);d.setDate(1+((dow-d.getDay()+7)%7)+7*(n-1));return d};
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,da)}
function holidaysFor(startISO){return holidaysRaw(startISO).map(x=>x[1]).join(", ")}
function holidaysRaw(startISO){
  const s=new Date(startISO+"T12:00:00");
  const days=[...Array(7)].map((_,i)=>{const d=new Date(s);d.setDate(s.getDate()+i);return d});
  const out=[];
  const fixed=[[1,2,"Groundhog Day"],[1,11,"Japan National Day"],[1,14,"Valentine's Day"],[2,17,"St. Patrick's Day"],[3,22,"Earth Day"],[4,5,"Cinco de Mayo"],[5,2,"U.K. National Day"],[5,12,"Russia Day"],[6,4,"U.S.A. Independence Day"],[8,16,"Mexican Independence Day"],[9,26,"Austrian National Day"],[9,31,"Halloween"],[10,11,"Veterans Day"],[10,11,"Poland National Day"],[11,1,"Portugal Restoration of Independence Day"],[11,25,"Christmas"],[11,31,"New Year's Eve"]];
  days.forEach((d,i)=>{
    const Y=d.getFullYear(), same=x=>x.toDateString()===d.toDateString();
    fixed.forEach(([m,dd,n])=>{if(d.getMonth()===m&&d.getDate()===dd)out.push([i,n])});
    if(same(nthDow(Y,1,0,2)))out.push([i,"Super Bowl Sunday"]);
    if(same(easter(Y)))out.push([i,"Easter Sunday"]);
    if(same(nthDow(Y,4,0,2)))out.push([i,"Mother's Day"]);
    if(same(nthDow(Y,5,0,3)))out.push([i,"Father's Day"]);
    if(same(nthDow(Y,10,4,4)))out.push([i,"Thanksgiving"]);
    if(d.getDate()===13&&d.getDay()===5)out.push([i,"Friday the 13th"]);
  });
  return out.sort((a,b)=>a[0]-b[0]);
}
// holidays early in the next week (Saturday to Tuesday, before Wednesday): a host can choose to celebrate them this week instead
function holidaysEarly(w){const d=new Date(w[1]+"T12:00:00"); d.setDate(d.getDate()+7);
  return holidaysRaw(iso(d)).filter(x=>x[0]<4).map(([i,n])=>{const x=new Date(d); x.setDate(d.getDate()+i); return {n,day:x.toLocaleDateString(undefined,{weekday:"long",month:"short",day:"numeric"}),wk:w[0]+1}})}
const holEarlyPills=w=>holidaysEarly(w).map(h=>`<span class="pill hol holearly" data-tip="${esc(`${holName(h.n)} is on ${h.day}, early in Week ${h.wk}. You can celebrate it a week early, in Week ${w[0]}, instead.`)}">↩ ${holEmoji(h.n)}${esc(holName(h.n))}?</span>`).join("");
// replace the sheet's holiday column with calendar-correct holidays, keeping its anniversary markers
WEEKS.forEach(w=>{
  const ann=w[3].split(/,\s*/).filter(h=>/Anniversary/.test(h));
  w[3]=[...ann,holidaysFor(w[1])].filter(Boolean).join(", ");
});
function weekAt(i){
  if(i<WEEKS.length)return WEEKS[i];
  const last=WEEKS[WEEKS.length-1], k=i-WEEKS.length+1;
  const d=new Date(last[1]+"T12:00:00"); d.setDate(d.getDate()+7*k);
  const st=iso(d); return [last[0]+k,st,"",holidaysFor(st)];
}
function upRow(i){
  const w=weekAt(curIdx+i);
  const hol=w[3]?w[3].split(/,\s*/).map(h=>`<span class="pill hol holf" data-hol="${esc(h)}" title="Show only weeks with ${esc(h)}">${holEmoji(h)}${esc(holName(h))}</span>`).join(""):"";
  const noPill=s=>s.replace(/ <span class="pill signed"[^>]*>SIGNED UP<\/span>/,"");   // Coming up shows the name without the SIGNED UP pill
  const who=w[2]?(i>0&&w[2]!==LOST?noPill(hostBooked(w)):`<span class="who" data-name="${esc(w[2])}">${esc(w[2])}</span>`):noPill(hostSlot(w,i));
  const yr=w[1].slice(0,4)!==cur[1].slice(0,4)?`<span class="yy">${w[1].slice(0,4)}</span>`:"";
  return `<li class="${i===0?"cur":""}"><div class="wk"><b${i===0&&SB.weeks[w[0]]?` class="sblink" data-sbw="${w[0]}" title="Open Week ${w[0]} on the Scoreboard"`:""}>${w[0]}</b>${fmtShort(w[1])}${yr}</div><div>${who}${i===0?' <span class="sub">· now</span>':""}<div class="meta">${hol}${holEarlyPills(w)}</div></div></li>`;
}
// the next HOST_AHEAD weeks (not this week); hosts can sign up for any week shown here.
const HOST_AHEAD=10;
let upCount=HOST_AHEAD;
function hostAhead(){return HOST_AHEAD}
function renderUpcoming(){
  const ul=$("upcoming"); upCount=HOST_AHEAD;
  ul.innerHTML=[...Array(upCount)].map((_,i)=>upRow(i+1)).join("");
  $("upsub").textContent=`Next ${HOST_AHEAD} weeks`;
  fitLog();
}
// side by side, the Week log is as tall as Coming up and scrolls inside
function fitLog(){
  const sec=$("logsec"), box=sec&&sec.querySelector(".log"); if(!box)return;
  const upSec=$("upcoming").closest("section");
  const stacked=getComputedStyle(upSec.parentElement).gridTemplateColumns.split(" ").length<2;
  if(stacked||$("view-hosting").hidden){box.style.maxHeight="";return}
  const cs=getComputedStyle(sec);
  const h=upSec.offsetHeight-(box.getBoundingClientRect().top-sec.getBoundingClientRect().top)-parseFloat(cs.paddingBottom)-parseFloat(cs.borderBottomWidth);
  box.style.maxHeight=Math.max(200,h)+"px";
}
let upTimer; addEventListener("resize",()=>{clearTimeout(upTimer);upTimer=setTimeout(renderUpcoming,150)});
document.fonts&&document.fonts.ready.then(()=>renderUpcoming());

const hostActive=h=>cur[0]-(hosts[h.name]||h).last<=ACTIVE_WINDOW;   // (active: by their latest week overall, in a year view too)
// the Hosts tab's Year filter: the leaderboards, Hall of fame, timeline, Week log and Host lookup count only that year
let hostYearF=null, HOST_YR0=0;
function hostsOfYear(y){const o={}; WEEKS.forEach(([w,d,h],i)=>{if(i>curIdx||!h||h===LOST||!d.startsWith(y))return; const s=o[h]||(o[h]={name:h,n:0,first:w,last:w,firstD:d,lastD:d}); s.n++; s.last=w; s.lastD=d});
  return Object.values(o).sort((a,b)=>b.n-a.n||b.last-a.last)}
const hostsShown=()=>{const base=hostYearF?hostsOfYear(hostYearF):hostList; return activeOnly?base.filter(hostActive):base};
function hostYearHeads(y){const sub=(id,all,yr)=>{const el=$(id).closest("section").querySelector(".panel-head .sub"); if(el)el.textContent=y?yr:all},
    h2=(id,all,yr)=>{const el=$(id).closest("section").querySelector(".panel-head h2"); if(el)el.textContent=y?yr:all};
  h2("hpodium","Hall of fame",`Hall of fame · ${y}`); sub("hpodium","Most weeks hosted, all time",`Most weeks hosted in ${y}`);
  h2("lb","Weeks hosted",`Weeks hosted in ${y}`); h2("lbspan","Longest career span",`Longest span in ${y}`);
  document.querySelectorAll("#view-hosting [data-allonly]").forEach(el=>el.hidden=!!y);
  $("hostyear").value=y||""; $("hostyear").closest("label").classList.toggle("on",!!y)}
// nobody to show: a past year whose hosts aren't active any more, with Active players only on
const hostNone=()=>`<p class="dimtxt">${activeOnly?`None of ${hostYearF||"these"}'s hosts are active now. Turn off Active players only to see them.`:"No hosts yet."}</p>`;
function setHostYear(y){hostYearF=y||null; hostYearHeads(hostYearF); $("yr").value=hostYearF||""; hYear=hostYearF;
  try{renderNow()}catch(e){} renderHostPodium(); renderLB(); renderTL(); renderLog(); if(hName)showHost(hName); if(typeof updateBubble==="function")updateBubble()}
// Hosts: the average number of ranked players in each class (players scoring in their own class that week, on any of
// its challenges) over time, a line per class on each path, as a 10-week rolling average
let BRACKET_HTML=null;
function bracketSection(){if(BRACKET_HTML==null){try{BRACKET_HTML=bracketCharts()}catch(e){console.error(e); BRACKET_HTML=""}} if(!BRACKET_HTML)return "";
  return `<div class="acctsec bracketsec"><h3>Ranked players per class</h3><p class="dim">How many players each week play in their own class, on each path (10-week average).</p><div class="brgrid">${BRACKET_HTML}</div></div>`}
// Host tab: every player's level on a 0-100 scale, grouped by the class they're in on each path (PlayersList), so you
// can see who sits above or below their class. Rodman's level (or the site's, when his sheet is behind); a hollow dot
// is a level the site worked out because he has none for them yet. Shaded: the level bands for each class.
// each player's class on each path at week W, from the classes they played in without a * (their own class)
let LS_CLS=null;
function lsClassAt(pi,k,W){if(!LS_CLS){LS_CLS=[{},{},{}]; Object.keys(SB.weeks).map(Number).sort((a,b)=>a-b).forEach(w=>SB.weeks[w].forEach(c=>{const L=cardLv(c[2]); if(!"BIAM".includes(L)||!L)return;
    c[6].forEach(e=>{if(e[4]!==0||/[*~]$/.test(SB.names[e[0]]))return; const kk=lvKey(SB.names[e[0]]), a=LS_CLS[c[0]][kk]=LS_CLS[c[0]][kk]||[]; if(!a.length||a[a.length-1][1]!==L||a[a.length-1][0]!==w)a.push([w,L])})}))}
  const a=LS_CLS[pi][k]; if(!a)return null; let r=null; for(const x of a){if(x[0]>W)break; r=x} return r&&W-r[0]<=26?r[1]:null}
const LS_MIN=()=>Math.min(...Object.keys(SB.weeks).map(Number))+11;
// the rows for week W (now: PlayersList classes and the current levels; an earlier week: the classes and levels then)
function lsPaths(W){const pred=W!=null&&W>DATA_WEEK, now=W==null||W>=DATA_WEEK; let D=null; if(now){try{D=lvCur()}catch(e){}}
  const CL=["B","I","A","M"], X=v=>Math.max(0,Math.min(100,v));
  const band=(c)=>{const i=LV_BANDS.findIndex(b=>b[1]===c); const lo=LV_BANDS[i][0], hi=i>0?LV_BANDS[i-1][0]:100; return [lo,hi]};
  return [0,1,2].map(pi=>{const idx={}; if(D)(D.paths[pi]||[]).forEach(p=>{if(p.xp)idx[lvKey(p.n)]=p.xp});
    const people=now?PLAYERS.map(P=>({n:P[0],c:String(P[8]||"").charAt(pi).toUpperCase()}))
      :Object.keys((lvAt(pi,"",W),LV_ROLL[pi])).map(k=>({k,n:twCanon(k),c:lsClassAt(pi,k,W)}));
    const rows=CL.map(c=>{const pts=[];
      people.forEach(P=>{if(P.c!==c)return; const k=P.k||lvKey(P.n); let v=now?idx[k]:null, est=!now;
        if(!v&&now){v=lvAt(pi,k,DATA_WEEK); est=true; if(v==null){const o=lvLast(pi,k,DATA_WEEK); if(o&&DATA_WEEK-Math.max(...Object.keys(LV_ROLL[pi][k]||{}).map(Number))<12)v=o.v}}
        if(!now)v=lvAt(pi,k,W);
        if(pred){const p=lvAt(pi,k,W); if(p!=null){v=p; est=true}}
        if(v)pts.push({n:P.n,v,est})});
      pts.sort((a,b)=>a.v-b.v); const [lo,hi]=band(c), med=pts.length?pts[Math.floor((pts.length-1)/2)].v:null;
      const under=pts.filter(x=>x.v<lo).length, over=pts.filter(x=>x.v>=hi&&c!=="M").length;
      let last=-9, lane=0; const dots=pts.map(x=>{const pos=X(x.v); lane=pos-last<2.2?(lane+1)%3:0; last=pos; const b=lvBand(x.v);
        return `<i class="lsd${x.est&&now?" est":""}" style="left:${pos}%;--tc:${TIER_C[c]};--ln:${lane}" data-tip="${esc(`${x.n} · ${TIER_NAME[c]} ${PATHS[pi]}${pred?" (now, predicted)":now?" (last week)":` (Week ${W})`}\nLevel ${x.v.toFixed(1)} (${b[2]} band)${x.est&&now?"\nWorked out by the site":""}`)}"></i>`}).join("");
      return `<div class="lsrow"><span class="lvchip" style="--tc:${TIER_C[c]}">${TIER_NAME[c].slice(0,3)}</span><div class="lstrack">${LV_BANDS.map(([m,k])=>{const [a,z]=band(k); return `<span class="lsband" style="left:${a}%;width:${z-a}%;--tc:${TIER_C[k]}"></span>`}).join("")}<span class="lsown" style="left:${lo}%;width:${hi-lo}%;--tc:${TIER_C[c]}"></span>${med!=null?`<span class="lsmed" style="left:${X(med)}%" data-tip="Middle player in ${TIER_NAME[c]}: ${med.toFixed(1)}"></span>`:""}${dots}</div><span class="lscount" data-tip="${esc(`${pts.length} ${TIER_NAME[c]} ${PATHS[pi]} player${pts.length===1?"":"s"} with a level${under?`\n${under} below the ${TIER_NAME[c]} band (under ${lo})`:""}${over?`\n${over} above it (${hi}+)`:""}`)}">${pts.length}${under||over?` <small>${under?`↓${under}`:""}${over?` ↑${over}`:""}</small>`:""}</span></div>`}).join("");
    return `<div class="lspath" style="--pc:${PATH_C[pi]}"><h4>${PATHS[pi]}</h4>${rows}<div class="lsaxis"><span></span><div>${[0,20,40,60,80,100].map(v=>`<b style="left:${v}%">${v}</b>`).join("")}</div><span></span></div></div>`})}
