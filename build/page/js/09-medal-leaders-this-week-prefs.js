// Counted medals (gold medals, close wins, perfectionist…) rank by how many times; tiered ones (streaks, year medals,
// N-win week trophies, N weeks hosted…) rank by the highest tier reached. Worked out in small steps when the page is
// first opened, so the site doesn't stall.
const ML={};
// medal leaders worked out when the site was built (see build.sh), so visitors don't have to count; null on a copy
// built without it, and then the page counts them itself
var ML_PRE=__MLPRE__;
// the medal leader lists (win, player and host kinds, about 270 KB) are in medal_leaders.json next to the page, loaded the
// first time something shows them; ML_LEAD_V is its fingerprint ("" when the build had none: they're counted in the page instead).
// XMLHttpRequest, not fetch: the build opens the page straight from a file (banners.py), where only XMLHttpRequest can read it.
var ML_LEAD_V="__MLLEADV__", ML_LEAD_ST=null;   // ML_LEAD_ST: null, "loading", "done" or "failed"
function mlLeadLoad(){if(ML_LEAD_ST||!ML_LEAD_V||ML_PRECOMPUTING)return; ML_LEAD_ST="loading";
  const x=new XMLHttpRequest(); x.open("GET","medal_leaders.json?v="+ML_LEAD_V);
  const done=ok=>{if(ML_LEAD_ST!=="loading")return; let d=null; if(ok)try{d=JSON.parse(x.responseText)}catch(e){}
    if(d){ML_PRE=Object.assign(ML_PRE||{},d); ML_LEAD_ST="done"} else {console.error("Couldn't load the medal leaders"); ML_LEAD_ST="failed"}
    ["player","win","host"].forEach(k=>{try{if(!ML[k])mlEnsure(k)}catch(e){}});   // draws them (or counts them here if the file couldn't be read)
    try{const d2=document.getElementById("bnshot"); if(d2&&d2.dataset.n!=null){d2.innerHTML=bannerHtml(d2.dataset.n)||""; bnFit(d2)}}catch(e){}   // a banner picture waiting on its places
    try{if($("acct").open)acctDraw()}catch(e){}};
  x.onload=()=>done((x.status===200||x.status===0)&&x.responseText); x.onerror=()=>done(false); x.send()}
function mlLeadWait(){return !!ML_LEAD_V&&!ML_PRECOMPUTING&&ML_LEAD_ST!=="done"&&ML_LEAD_ST!=="failed"}   // the lists are still on their way
var ML_PRECOMPUTING=/[?&]mlpre\b/.test(location.search); // the build's own count (see ml_pre.py): nothing else may start one
// real values behind the tiered medals (the medals themselves stop at fixed steps)
function mlHostStats(n){const ws=[]; WEEKS.forEach(([w,d,h],i)=>{if(i<=curIdx&&h===n)ws.push(w)}); let run=0,best=0,prev=null; ws.forEach(w=>{run=prev===w-1?run+1:1;prev=w;if(run>best)best=run}); return {tot:ws.length,best}}
function mlParse(html,person,acc){const d=document.createElement("div"); d.innerHTML=html;
  [...d.querySelectorAll(".medal-m")].forEach((m,idx)=>{const tip=m.dataset.tip||""; const parts=tip.split(" · "), name=parts[0]; if(!name)return;
    let key,label,val,unit="×";
    const tm=/^(\d+)-(week|year|win) (.+)$/.exec(name);
    // one medal per calendar year: the hosting ones rank who hosted in the most years; the rest have nothing to rank
    if(/^\d{4} host medal$/.test(name)){const k=acc.hostyears||(acc.hostyears={label:"Most years hosted",unit:" yr",pos:idx,rows:[]});
      const ys=new Set(); WEEKS.forEach(([w,d,h],i)=>{if(i<=curIdx&&h===person)ys.add(d.slice(0,4))});
      const prev=k.rows.find(r=>r.n===person); if(prev)prev.icon=m; else k.rows.push({n:person,v:ys.size,t:0,icon:m}); return}   // (the icon: their newest year)
    if(/^\d{4} /.test(name))return;
    // Host of the year, Silver and Bronze host of the year: ranked by how many years each host won it
    const hy=/^(Host|Silver host|Bronze host) of the year \d{4}$/.exec(name);
    if(hy){const pl=["Host","Silver host","Bronze host"].indexOf(hy[1])+1; key="hoy"+pl; label=`${hy[1]} of the year`; unit="×";
      val=Object.values(HOST_YEAR).filter(Y=>{const H=pl===1?Y:Y.pod[pl]; return H&&H.who.includes(person)}).length}
    else if(tm){const what=tm[3];
      if(/play streak medal|^streak medal/.test(what)){key="playstreak";label="Longest play streak";unit=" wk";val=(byName[person]||[])[6]||+tm[1]}
      else if(what==="medal"&&tm[2]==="year"){key="years";label="Years in the championship";unit=" yr";val=+tm[1]}
      else if(what==="win streak medal"){key="winstreak";label="Longest win streak";unit=" wk";val=+tm[1]}
      else if(what==="week trophy"){key="bestweek";label="Most wins in one week";unit=" wins";val=+tm[1]}
      else if(what==="host medal"){key="hosted";label="Most weeks hosted";unit=" wk";val=mlHostStats(person).tot}
      else if(what==="hosting streak medal"){key="hoststreak";label="Longest hosting streak";unit=" wk";val=mlHostStats(person).best}
      else return}
    else{const c=/(\d+) (times?|weeks?)\b/.exec(parts.slice(1).join(" · ")); if(!c)return; val=+c[1]; unit=/^week/.test(c[2])?" wk":"×";
      key=name+(PATHS.includes(parts[1])?" · "+parts[1]:""); label=key}
    const k=acc[key]||(acc[key]={label,unit,pos:idx,rows:[]}); k.pos=Math.min(k.pos,idx);
    // keep each person's best; the icon is their highest medal of this kind (later in their list = higher tier)
    // Most wins in one week: ties on the wins are broken by how many weeks they did it (t)
    let t=0; if(key==="bestweek"){const c=/(\d+) times?\b/.exec(tip); t=c?+c[1]:1}
    const prev=k.rows.find(r=>r.n===person); if(prev){if(val>=prev.v){prev.t=val>prev.v?t:Math.max(prev.t||0,t); prev.v=val; prev.icon=m}} else k.rows.push({n:person,v:val,t,icon:m})})}
// medal leaders order: the value, then the tiebreak (Most wins in one week: how many weeks), then the name
const mlCmp=(a,b)=>b.v-a.v||(b.t||0)-(a.t||0)||a.n.localeCompare(b.n,undefined,{sensitivity:"base"});
const mlSame=(a,b)=>a.v===b.v&&(a.t||0)===(b.t||0);
const mlVal=(r,k)=>`${r.v}${k.unit}${r.t>1?` ×${r.t}`:""}`;
// plain descriptions for the medals whose own hover text is all about one player's numbers
const ML_DESC={"Pick of Destiny":"scored 100% on a Tenacious D song · ranked by how many times","Certified Blue":"scored 100% on Blue (Da Ba Dee) by Eiffel 65 · ranked by how many times","Hee Hee":"scored 100% on a Michael Jackson song · ranked by how many times","Elusive nuggies":"over 90% on The Ol' Grizz by Primus, a moving goalpost (95%, then 100%, once someone reaches it)","Season most improved":"the biggest player level gain in their class on a path over a season, with games in 5+ of its weeks · ranked by how many seasons","Masterclass season champion":"had the most season points among Masterclass players on a path · ranked by how many seasons","Advanced season champion":"had the most season points among Advanced players on a path · ranked by how many seasons","Intermediate season champion":"had the most season points among Intermediate players on a path · ranked by how many seasons","Beginner season champion":"had the most season points among Beginner players on a path · ranked by how many seasons","Still got it":"scored 100% again on a challenge they'd scored 100% on the last time they played it · ranked by how many times","Harder, Better, Faster, Stronger":"beat their own score from the last time they played the same challenge (a higher %, then a longer note streak, then a higher score) · ranked by how many times","Kintsugi gem":"played every week from joining until the first missed week, then mended with gold on coming back · ranked by how many weeks that first unbroken run lasted",
  "Perfect gem":"played every week since joining, never missing one · ranked by weeks so far",
  playstreak:"most weeks played in a row",years:"time since first joining the championship",
  winstreak:"most weeks in a row winning at least one challenge",bestweek:"the most challenges won in a single week · ×N is how many weeks they did it, which breaks ties",
  hosted:"total weeks hosted",hoststreak:"most weeks hosted in a row"};
// medals counted from the scoreboards, which only go back to Week 440: say so wherever they show
const mlSbNote=()=>`Counted from scoreboards since Week ${SB_W[0]} (earlier weeks have no scoreboard on the site)`;
const mlFromSb=(kind,key)=>kind==="win"||/^(Played guitar|Played bass|Catch ‘em all|Lead completionist|Rhythm completionist|Bass completionist|Harder, Better, Faster, Stronger|Still got it|Pick of Destiny|Certified Blue|Hee Hee|Elusive nuggies|Perfect God medal)$| perfectionist$/.test(key);
function mlRender(kind){const acc=ML[kind].acc, link=kind==="win"?"data-gowin":kind==="host"?"data-gohost":"data-goplayer";
  // fixed order, like the medal rows: god diamonds, gold/silver/bronze (Lead, Rhythm, Bass), then the rest
  const ORDER=["Masterclass season champion","Advanced season champion","Intermediate season champion","Beginner season champion","Season most improved","Gold god diamond","Silver god diamond","Bronze god diamond","Gold medal","Silver medal","Bronze medal","Triple crown","Close win medal","Rivalry win","Uncrowned","Uncrowned silver","Uncrowned bronze","Most wins in one week","Longest win streak",
    "Years in the championship","Longest play streak","Perfect gem","Kintsugi gem","Played guitar","Played bass","Catch ‘em all","Lead completionist","Rhythm completionist","Bass completionist","Harder, Better, Faster, Stronger","Still got it","Pick of Destiny","Certified Blue","Hee Hee","Elusive nuggies","Beginner perfectionist","Intermediate perfectionist","Advanced perfectionist","Masterclass perfectionist","Perfect God medal","God tier perfectionist",
    "Most weeks hosted","Longest hosting streak","Host of the year","Silver host of the year","Bronze host of the year","Most years hosted"];
  const ordOf=k=>{const [base,path]=k.label.split(" · "); const i=ORDER.indexOf(base); return (i<0?999:i)*4+(path?PATHS.indexOf(path)+1:0)};
  const cards=Object.entries(acc).filter(([,k])=>k.rows.length).sort(([,a],[,b])=>ordOf(a)-ordOf(b)||a.pos-b.pos).map(([key,k])=>{
    // the page's Everyone / Active filter applies here too
    const act=n=>!activeOnly||(kind==="host"?(()=>{const h=hostList.find(x=>x.name===n); return !!h&&hostActive(h)})():isActivePlayer(n));
    const rows=k.rows.filter(r=>act(r.n)).sort(mlCmp);
    if(!rows.length)return "";
    // places 1-3 with ties sharing a place (a tie at third can add a fourth or fifth name)
    const out=[]; let place=0,last=null; for(let i=0;i<rows.length;i++){if(!last||!mlSame(rows[i],last)){place=i+1;last=rows[i]} if(place>3||out.length>=5)break; out.push({...rows[i],place})}
    const top=rows[0].icon?rows[0]:{icon:k.icon}; // precomputed data keeps one icon per medal (its overall leader's)
    const holder=document.createElement("div"); holder.innerHTML=typeof top.icon==="string"?top.icon:top.icon.outerHTML; const ic=holder.firstElementChild;
    const fullTip=ic.dataset.tip||k.tip||"";
    const miL=/most improved/i.test(k.label)?miSeasons(fullTip):"";   // the leader's seasons, with path and class
    ic.querySelector("b")&&ic.querySelector("b").remove(); ic.removeAttribute("data-hl"); ic.removeAttribute("data-all"); ic.removeAttribute("data-tip"); ic.style.cursor="";
    if(key==="bestweek"){const sv=ic.querySelector("svg"); if(sv)sv.outerHTML=trophiesSvg("#f5c84a",rows[0].v)}
    const what=(fullTip).split(" · ").slice(1).filter(x=>!PATHS.includes(x)&&!/click to highlight|\d+ (times?|weeks?)\b|collected Week/.test(x)).join(" · "); // (the path is already in the label)
    // first place on the card (everyone tied for it); second and third in the hover text
    const first=out.filter(r=>r.place===1), rest=out.filter(r=>r.place>1);
    const desc=ML_DESC[key]||ML_DESC[k.label]||what;
    const tipT=k.label+(desc?" · "+desc:"")+(mlFromSb(kind,key)?"\n"+mlSbNote():"")+(miL&&first.length===1?`\n\n${first[0].n}:\n${miL}`:"")+(rest.length?"\n\n"+rest.map(r=>`${r.place}. ${r.n} · ${mlVal(r,k)}`).join("\n"):"");
    // a tile: the medal, its name, the leader (or everyone tied for the lead) and the count; runners-up in the hover text
    const v=String(mlVal(first[0],k)), vm=v.match(/^([\d,.]+)\s*(.*)$/), vh=vm?`${vm[1]}<small>${vm[2]}</small>`:v;
    return {con:first.length>1, h:`<div class="mlt${first.length>1?" con":""}" data-tip="${esc(tipT)}">${reIds(ic.outerHTML)}<div class="mlt-lab">${esc(k.label)}</div><div class="mlt-who">${first.map(r=>`<span class="nm" ${link}="${esc(r.n)}">${esc(r.n)}</span>`).join("")}</div><div class="mlt-v">${vh}</div></div>`}}).filter(Boolean);
  // sole leaders first, then the medals where two or more players share the lead
  const solo=cards.filter(c=>!c.con), con=cards.filter(c=>c.con);
  $("ml-"+kind+"-g").innerHTML=cards.length?(solo.length?`<div class="mlt-grid">${solo.map(c=>c.h).join("")}</div>`:"")+(con.length?`<div class="mlt-h">Contested <small>tied for the lead</small></div><div class="mlt-grid">${con.map(c=>c.h).join("")}</div>`:""):`<p class="dimtxt">No medals yet.</p>`;
  document.querySelectorAll(".plead[data-n]").forEach(el=>{el.innerHTML=plLeads(el.dataset.n)}); // profiles waiting on the count
  const ap=document.getElementById("acct-lead"); if(ap){ap.innerHTML=plLeads(ap.dataset.n); ap.closest(".acctlead").hidden=!ap.innerHTML}}
// a player's profile: every kind of medal (player, win or host) where nobody has more
// the "• season · path class (gain)" lines of a season most improved medal's hover text
const miSeasons=t=>String(t).split("\n").filter(x=>/^• /.test(x)).join("\n");
function plLeads(n){try{
  const out=[];
  ["player","win","host"].forEach(kind=>{if(!ML_PRECOMPUTING)mlEnsure(kind); const M=ML[kind]; if(!M||!M.done)return;
    Object.entries(M.acc).forEach(([key,k])=>{if(!k.rows.length)return; const best=k.rows.slice().sort(mlCmp)[0], top=best.v; if(!(top>0))return;
      const me=k.rows.find(r=>r.n===n); if(!me||!mlSame(me,best))return;
      const others=k.rows.filter(r=>mlSame(r,best)&&r.n!==n).map(r=>r.n);
      const src=me.icon||k.icon, h=document.createElement("div"); h.innerHTML=typeof src==="string"?src:src.outerHTML; const ic=h.firstElementChild; if(!ic)return;
      const miL=/most improved/i.test(k.label)?miSeasons(ic.dataset.tip||""):"";
      ic.querySelector("b")&&ic.querySelector("b").remove(); ["data-hl","data-all","data-tip"].forEach(a=>ic.removeAttribute(a)); ic.style.cursor="";
      if(key==="bestweek"){const sv=ic.querySelector("svg"); if(sv)sv.outerHTML=trophiesSvg("#f5c84a",top)}
      const desc=ML_DESC[key]||ML_DESC[k.label]||"";
      const tipT=`Most of anyone · ${k.label} · ${mlVal(me,k)}${desc?"\n"+desc:""}${others.length?`\nTied for first with ${others.join(", ")}`:""}${mlFromSb(kind,key)?"\n"+mlSbNote():""}${miL?"\n\n"+miL:""}`;
      out.push({o:["player","win","host"].indexOf(kind)*1000+k.pos,h:`<span class="plchip" data-tip="${esc(tipT)}">${reIds(ic.outerHTML)}<span>${esc(k.label)}</span><b>${esc(mlVal(me,k))}</b>${others.length?`<small>tied</small>`:""}</span>`})})});
  if(!out.length)return "";
  out.sort((a,b)=>a.o-b.o);
  return `<div class="plh">🏅 Medal leader <small>most of anyone, ${out.length} kind${out.length===1?"":"s"}</small></div><div class="plchips">${out.map(x=>x.h).join("")}</div>`;
}catch(e){return ""}}
// the medal leaders as plain data: [{key,label,unit,pos,icon,rows:[[name,value],...]}], best first
function mlExport(kind){return Object.entries(ML[kind].acc).map(([key,k])=>{const rows=k.rows.slice().sort(mlCmp);
  return {key,label:k.label,unit:k.unit,pos:k.pos,icon:rows[0].icon.outerHTML,rows:rows.slice(0,30).map(r=>r.t?[r.n,r.v,r.t]:[r.n,r.v])}})}
function mlEnsure(kind,sync){if(ML[kind])return;
  if(mlLeadWait()&&!(ML_PRE&&ML_PRE[kind])){mlLeadLoad(); return}   // drawn once the file arrives
  if(ML_PRE&&ML_PRE[kind]){const acc={}; ML_PRE[kind].forEach(x=>acc[x.key]={label:x.label,unit:x.unit,pos:x.pos,icon:x.icon,rows:x.rows.map(([n,v,t])=>({n,v,t:t||0}))});
    ML[kind]={acc,done:true}; mlRender(kind); return}
  ML[kind]={acc:{}};
  const names=kind==="host"?Object.keys(hosts).filter(h=>h&&h!==LOST):kind==="win"?Object.keys(WR.wins):PLAYERS.map(p=>p[0]);
  const src=n=>{if(kind==="host")return hostMedals(n); if(kind==="player")return byName[n]?medalsFor(byName[n])||"":"";
    const h=allMedalsHtml(n), i=h.indexOf('<div class="ms">Win medals</div>'); if(i<0)return ""; const j=h.indexOf('<div class="ms">',i+10); return h.slice(i,j<0?undefined:j)};
  let i=0; const step=()=>{const end=Math.min(names.length,i+25); for(;i<end;i++){try{mlParse(src(names[i]),names[i],ML[kind].acc)}catch(e){}}
    if(i<names.length){if(sync)step(); else setTimeout(step,0)} else {ML[kind].done=true; mlRender(kind)}};
  step()}
if(ML_PRECOMPUTING){ML_PRE=null; setTimeout(()=>{const out={}; ["win","player","host"].forEach(k=>{delete ML[k]; mlEnsure(k,true); out[k]=mlExport(k)});
  // the Host tab's weekly highlights (the same weeks hlSection offers)
  ML_PRE=out;   // (the new medal leaders lines read the medal leaders just worked out)
  out.hl={}; for(let w=ELO_DONE;w>ELO_DONE-6&&w>0;w--)if(SB.weeks[w])try{out.hl[w]=hlParts0(w)}catch(e){}
  out.twm={}; Object.keys(twMedalCache).forEach(k=>{if(+k.split("|").pop()===TW_MAX)out.twm[k]=twMedalCache[k]});   // This Week's new medals
  const el=document.createElement("script"); el.type="application/json"; el.id="mlpre-out"; el.textContent=JSON.stringify(out).replace(/</g,"\\u003c"); document.body.appendChild(el)},0)}
// ---------- the website's rating for each recent challenge, worked out by the build (ratings_pre.py, ?rateout) ----------
if(/[?&]rateout\b/.test(location.search))setTimeout(async()=>{
  const data=window.__VOTES||[]; ACCT.on=true; ACCT.sb={from:()=>({select:async()=>({data,error:null})})};
  ACCT.claims=window.__CLAIMS||[]; ACCT.claimsLoaded=!!window.__CLAIMS;   // who gave each rating themselves (see songRating)
  ACCT.songs=null; await acctLoadWeek(); for(let i=0;i<200&&!ACCT.songs;i++)await new Promise(r=>setTimeout(r,50));   // (another caller may have started the load)
  // the last 12 weeks in full (for drandTools' Update ratings), and before them every challenge players rated (for the
  // second ratings in SSL - Played)
  const ws=Object.keys(SB.weeks).map(Number).sort((a,b)=>b-a), out={made:new Date().toISOString(),weeks:{}};
  ws.forEach((w,i)=>{const o={}; (SB.weeks[w]||[]).forEach(c=>{if(!c[3]||/^n\/a$/i.test(c[3]))return;
    const R=songRating(arrP(w,c[0],c[1]),c[3]); if(i>=12&&!R.players.length)return; o[c[0]+"|"+c[1]]=[R.avg==null?null:+R.avg,R.players.length,c[3],c[4]]});
    if(i<12||Object.keys(o).length)out.weeks[w]=o});
  const el=document.createElement("script"); el.type="application/json"; el.id="rateout"; el.textContent=JSON.stringify(out).replace(/</g,"\\u003c"); document.body.appendChild(el)},0);
// ---------- links between Player, Winner and Host lookup ----------
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-goplayer],[data-gowin],[data-gohost]"); if(!b)return;
  {const d=document.getElementById("acct"); if(d&&d.open&&d.contains(b)&&b.closest("#acct-tw"))d.close();}
  e.stopPropagation(); tip.hidden=true; mcard.hidden=true;
  if(b.dataset.goplayer){const n=b.dataset.goplayer;showView("players");showPlayer(n);$("pcard").closest("section").scrollIntoView({block:"start"})}
  else if(b.dataset.gowin){const n=b.dataset.gowin;wPicked=true;showView("winners");showWinner(n);markHot();$("wcard").closest("section").scrollIntoView({block:"start"})}
  else {const n=b.dataset.gohost;showView("hosting");showHost(n);$("hcard").closest("section").scrollIntoView({block:"start"})}
},true);

// ---------- click a holiday (Coming up or Week log) to show only weeks with that holiday ----------
function setHoliday(h){
  holF=holF===h?null:h;
  if(holF){$("q").value="";$("show").value="all";$("yr").value=""}
  renderLog();
  if(holF)$("logbody").closest("section").scrollIntoView({block:"start"});
  updateBubble();
}
$("view-hosting").addEventListener("click",e=>{const h=e.target.closest("[data-hol]");if(!h)return;e.stopPropagation();setHoliday(h.dataset.hol)});
$("holclear").addEventListener("click",()=>{holF=null;renderLog();updateBubble()});

// ---------- clicking any medal in a lookup highlights the week it was collected ----------
function addMedalHl(box){
  box.querySelectorAll(".medal-m:not([data-hl])").forEach(m=>{
    const k=/collected Week (\d+)/.exec(m.dataset.tip||""); if(!k)return;
    m.dataset.hl=k[1]; m.style.cursor="pointer";
  });
}
{const _w=showWinner; showWinner=function(n){_w(n);addMedalHl($("wcard"))};
 const _p=showPlayer; showPlayer=function(n){_p(n);addMedalHl($("pcard"))};
 const _h=showHost; showHost=function(n){_h(n);addMedalHl($("hcard"))};
 addMedalHl($("wcard")); addMedalHl($("pcard")); addMedalHl($("hcard"));}

// ---------- Songs: filter to one host's song picks ----------
$("shost").innerHTML=`<option value="">All hosts</option>`+hostList.map(h=>`<option value="${esc(h.name)}">${esc(h.name)} (${h.n})</option>`).join("");
$("shost").addEventListener("change",e=>{sHost=e.target.value||null; bandName=null; renderSongs(); updateBubble()});
// ---------- Songs: filter to one calendar year ----------
$("syear").innerHTML=`<option value="">All years</option>`+[...new Set(WEEKS.filter(w=>w[0]<=DATA_WEEK+1).map(w=>w[1].slice(0,4)))].sort().reverse().map(y=>`<option value="${y}">${y}</option>`).join("");
$("syear").value=sYear||""; $("syear").closest("label").classList.toggle("on",!!sYear);   // (the list is filled after the tab may have drawn)
$("syear").addEventListener("change",e=>{sYear=e.target.value||null; bandName=null; renderSongs(); updateBubble()});
document.addEventListener("click",e=>{const b=e.target.closest("[data-gosongs]"); if(!b)return; e.stopPropagation(); tip.hidden=true; mcard.hidden=true;
  sHost=b.dataset.gosongs; bandName=null; showView("songs"); renderSongs(); updateBubble(); scrollTo({top:0})},true);

// ---------- Rodman's Rankings header: bulls, a wand, scattered wand sparkles and lightning around the border ----------
document.querySelectorAll(".panel.rkhead").forEach(p=>{
  // a front-facing bull's head with big curved horns (an original drawing: brown head, ivory horns, nose ring)
  const bullHead=`<svg viewBox="0 0 40 32" aria-hidden="true"><path d="M13 9C8 9 3 6 1 1c4 2 8 3 12 3z" fill="#f3e9d2" stroke="#6b5a3a" stroke-width=".8"/><path d="M27 9c5 0 10-3 12-8-4 2-8 3-12 3z" fill="#f3e9d2" stroke="#6b5a3a" stroke-width=".8"/><path d="M9 9.5c-2.2.2-4.2 1.4-5 3.2 1.8.8 4 .6 5.6-.5zM31 9.5c2.2.2 4.2 1.4 5 3.2-1.8.8-4 .6-5.6-.5z" fill="#5a3a22"/><path d="M12 7c2.4-1.6 13.6-1.6 16 0 1.6 3 1.6 8 .4 12-1 3.6-3.2 7.4-8.4 7.4s-7.4-3.8-8.4-7.4C10.4 15 10.4 10 12 7z" fill="#6b4226" stroke="#2a180c" stroke-width=".8"/><path d="M15 7.2c1.6 1.4 3 4 5 4s3.4-2.6 5-4c-3-.8-7-.8-10 0z" fill="#3a2414"/><ellipse cx="20" cy="22" rx="5.6" ry="4" fill="#b98a6a" stroke="#2a180c" stroke-width=".6"/><ellipse cx="17.9" cy="22.2" rx="1" ry="1.3" fill="#2a180c"/><ellipse cx="22.1" cy="22.2" rx="1" ry="1.3" fill="#2a180c"/><path d="M17.6 25.2a2.6 2.4 0 0 0 4.8 0" fill="none" stroke="#e8c45a" stroke-width="1.2" stroke-linecap="round"/><circle cx="16" cy="14.6" r="1.6" fill="#fff"/><circle cx="24" cy="14.6" r="1.6" fill="#fff"/><circle cx="16.3" cy="14.9" r=".9" fill="#1a0f08"/><circle cx="23.7" cy="14.9" r=".9" fill="#1a0f08"/><path d="M14.2 12.6l3.4 1M25.8 12.6l-3.4 1" stroke="#1a0f08" stroke-width="1" stroke-linecap="round"/></svg>`;
  // the lightning flashes are big wand-style sparkles (same timing as the box flash)
  const bolt=`<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C8.6 5.4 10.6 7.4 16 8 10.6 8.6 8.6 10.6 8 16 7.4 10.6 5.4 8.6 0 8 5.4 7.4 7.4 5.4 8 0z" fill="#ffd23f"/><path d="M8 4.5C8.3 7 9 7.7 11.5 8 9 8.3 8.3 9 8 11.5 7.7 9 7 8.3 4.5 8 7 7.7 7.7 7 8 4.5z" fill="#fffbe0"/></svg>`;
  const items=[["bull",0,0,bullHead,22,-8],["bolt",32,0,bolt,0,-12],["wand",50,0,"🪄",20,-20],["bolt",80,0,bolt,0,14],
               ["bull",100,100,bullHead,22,-8],["bolt",84,100,bolt,0,170],["bolt",18,100,bolt,0,-170]];   // (two bulls, on opposite corners)
  // scattered four-point sparkles like the ones off the wand, at uneven spots along (and just off) the border
  const spark=`<svg viewBox="0 0 16 16"><path d="M8 0C8.6 5.4 10.6 7.4 16 8 10.6 8.6 8.6 10.6 8 16 7.4 10.6 5.4 8.6 0 8 5.4 7.4 7.4 5.4 8 0z" fill="#ffd23f"/><path d="M8 4.5C8.3 7 9 7.7 11.5 8 9 8.3 8.3 9 8 11.5 7.7 9 7 8.3 4.5 8 7 7.7 7.7 7 8 4.5z" fill="#fffbe0"/></svg>`;
  const rnd=(i,k)=>{const x=Math.sin(i*12.9898+k*78.233)*43758.5453; return x-Math.floor(x)};
  // fewer of them, kept clear of the bulls in the corners and the wand/bolts on the edges
  const busy=[[0,0],[100,0],[100,100],[0,100],[50,0],[32,0],[80,0],[84,100],[18,100]];
  for(let i=0,n=0;n<14&&i<200;i++){const side=i%4, along=12+rnd(i,1)*76, off=(rnd(i,2)-.5)*12;
    const [x,y]=side===0?[along,off/2.2]:side===1?[100+off/6,28+rnd(i,3)*44]:side===2?[along,100+off/2.2]:[off/6,28+rnd(i,3)*44];
    if(busy.some(([bx,by])=>Math.abs(bx-x)<(bx%100?6:12)&&Math.abs(by-y)<20)) continue;
    if(items.some(([c,sx,sy])=>c==="spark"&&Math.abs(sx-x)<7&&Math.abs(sy-y)<20)) continue;
    items.push(["spark",+x.toFixed(1),+y.toFixed(1),spark,0,Math.round(rnd(i,4)*40-20),6+Math.round(rnd(i,5)*6)]); n++}
  p.insertAdjacentHTML("beforeend",`<div class="rknotes" aria-hidden="true">${items.map(([c,x,y,ch,fs,r,sz],i)=>`<span class="${c}" style="left:${x}%;top:${y}%;${fs?`--fs:${fs}px;`:""}${sz?`--sz:${sz}px;`:""}--r:${r}deg;--d:${(2.2+(i*0.33)%1.4).toFixed(2)}s;--dl:${c==="bolt"?(i*0.13%0.6).toFixed(2):((i*0.27)%1.6).toFixed(2)}s">${ch}</span>`).join("")}</div>`);
});

// ---------- Hall of fame: musical notes around the border ----------
document.querySelectorAll(".panel.hof").forEach(p=>{
  const N=["♪","♫","♬","♩","♪","♫"], spots=[[3,0],[18,0],[36,0],[64,0],[82,0],[97,0],[100,28],[100,64],[96,100],[74,100],[52,100],[28,100],[6,100],[0,70],[0,32]];
  p.insertAdjacentHTML("beforeend",`<div class="hofnotes" aria-hidden="true">${spots.map(([x,y],i)=>`<span style="left:${x}%;top:${y}%;--fs:${16+(i*7)%10}px;--r:${(i%2?1:-1)*(8+(i*5)%14)}deg;--d:${(2.6+(i*0.37)%1.6).toFixed(2)}s;--dl:${((i*0.29)%1.5).toFixed(2)}s">${N[i%N.length]}</span>`).join("")}</div>`);
});

// ---------- the six string colors under the title light up as you pass over them (or tap them) ----------
document.querySelectorAll(".strings i").forEach(s=>{
  const on=()=>{s.classList.remove("on"); void s.offsetWidth; s.classList.add("on")};
  s.addEventListener("mouseenter",on); s.addEventListener("mouseleave",()=>s.classList.remove("on"));
  s.addEventListener("touchstart",()=>{on(); setTimeout(()=>s.classList.remove("on"),700)},{passive:true});
});

// ↑ Back to top: at the bottom of every tab and every profile tab (the profile popup scrolls inside itself)
const TOTOP=`<button type="button" class="totop" data-totop>↑ Back to top</button>`;
document.querySelectorAll(".view").forEach(v=>v.insertAdjacentHTML("beforeend",TOTOP));
document.addEventListener("click",e=>{if(!e.target.closest("[data-totop]"))return; const d=e.target.closest("dialog"), sm=matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth";
  if(d)d.scrollTo({top:0,behavior:sm}); else window.scrollTo({top:0,behavior:sm})});

// ---------- show "Site last updated" and "Scores last updated" in the viewer's own time zone ----------
// "Site last updated": the last build in which the page's own code changed. "Scores last updated": the last build in
// which the scores changed (render.py keeps each time from the previous page until its fingerprint changes).
// "Sheet last edited": the time the scoreboard sheet was last changed (sent by the sheet's updateWebsite script)
{const el=$("sheetedit"), d=new Date(el.dataset.iso||"");
 if(el.dataset.iso&&!isNaN(d)){el.textContent=d.toLocaleString(undefined,{year:"numeric",month:"long",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"});$("sheetedit-row").hidden=false}}
["siteat","scoresat"].forEach(id=>{const el=$(id), d=new Date(el.dataset.iso||"");
  if(el.dataset.iso&&!isNaN(d))el.textContent=d.toLocaleString(undefined,{year:"numeric",month:"long",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"})});

// ---------- one highlighted player across the Scoreboard, Season, Level and Rankings tabs ----------
// The same player as the Scoreboard's "Highlight a player" (sbFind). On Season, Level and Rankings: clicking a row
// highlights that player everywhere on the tab (and keeps them highlighted on the other tabs); clicking a name the
// first time highlights it too (on Level a name opens the profile straight away). Clicking their row again,
// or the ✕ on the filter bubble, clears it.
const PL_VIEWS=["view-season","view-level","view-rankings"], PL_ATTR="[data-profile],[data-player],[data-goplayer],[data-name]";
const plNameOf=el=>el.dataset.profile||el.dataset.player||el.dataset.goplayer||el.dataset.name||"";
function plHl(){const k=String(sbFind||"").toLowerCase();
  PL_VIEWS.forEach(id=>{const v=$(id); if(!v)return; v.querySelectorAll(".plhl").forEach(el=>el.classList.remove("plhl"));
    if(!k)return; v.querySelectorAll(PL_ATTR).forEach(el=>{if(plNameOf(el).toLowerCase()!==k)return; el.classList.add("plhl"); const row=el.closest("li,tr,.sc,.smi"); if(row)row.classList.add("plhl")})})}
function plClick(e){const view=e.target.closest("#view-season,#view-level,#view-rankings"); if(!view)return;
  if(e.target.closest("a,button,select,input,[data-goseason],[data-gorank],.lvchip,.tier,[data-rk]"))return;
  const nmEl=e.target.closest(PL_ATTR), row=e.target.closest("li,tr,.sc,.smi"), el=nmEl||(row&&row.querySelector(PL_ATTR)); if(!el)return;
  const n=plNameOf(el); if(!n)return; const same=String(sbFind||"").toLowerCase()===n.toLowerCase();
  if(nmEl&&view.id==="view-level"){const m=byName[n]?n:Object.keys(byName).find(x=>x.toLowerCase()===n.toLowerCase()); if(m){e.preventDefault(); e.stopPropagation(); tip.hidden=true; showView("players"); showPlayer(m); $("pcard").closest("section").scrollIntoView({block:"start"}); return}}   // Level: a name opens the profile (a click elsewhere on the row highlights)
  if(nmEl&&same)return;
  e.preventDefault(); e.stopPropagation(); tip.hidden=true;
  sbFind=same?"":n; try{$("sbfind").value=sbFind}catch(err){} plHl(); if(typeof updateBubble==="function")updateBubble()};
window.addEventListener("click",plClick,true);
// phones: on Season, Level and Rankings a tap shows that spot's hover text and keeps it up until the next tap (a tap that
// highlights a player used to hide it straight away)
let plTipPin=null, plPtr="mouse";
window.addEventListener("pointerdown",e=>{plPtr=e.pointerType||"mouse"; if(plTipPin&&!plTipPin.contains(e.target)){plTipPin=null; tip.hidden=true}},true);
window.addEventListener("click",e=>{if(plPtr==="mouse")return; const t=e.target.closest("#view-season [data-tip],#view-level [data-tip],#view-rankings [data-tip],#view-skill [data-tip]"); if(!t)return;
  plTipPin=t; tip.textContent=t.dataset.tip; tip.hidden=false; const r=t.getBoundingClientRect(); placeTip(Math.max(8,Math.min(r.left,innerWidth-40)),r.bottom-4)},true);
addEventListener("scroll",()=>{if(plTipPin){plTipPin=null; tip.hidden=true}},{passive:true});
// ---------- level pills in Most popular / Most replayed songs filter that list ----------
["sl-f","rl-f","songlist","replaylist"].forEach(id=>$(id).addEventListener("click",e=>{
  const b=e.target.closest("[data-lvp],[data-lvr]"); if(!b)return; e.stopPropagation(); tip.hidden=true;
  songLvToggle((b.dataset.lvp!=null?b.dataset.lvp:b.dataset.lvr)||null);
}));

// ---------- This Week: who's back, who's new, anniversaries, new medals, streaks in danger and rivals ----------
// The newest week is "live" while it's still running: attendance for it comes straight from its scoreboard, and its
// player medals are provisional (win medals are added once the week is over).
const TW_LIVE=cur[0]>DATA_WEEK?cur[0]:null;
const TW_MIN=3, TW_MAX=Math.max(DATA_WEEK,cur[0]);
// next week, once its tab is on the scoreboard sheet: a preview one step past the current week
const TW_NEXT=SB.weeks[TW_MAX+1]&&SB.weeks[TW_MAX+1].length?TW_MAX+1:null;
let twWeek=TW_MAX;
// the week in the title is a list to pick any week from, like the Scoreboard's (the Scoreboard button opens the scoreboard)
function twWeekSel(w){const hi=TW_NEXT||TW_MAX; let o=""; for(let x=hi;x>=TW_MIN;x--)o+=`<option value="${x}"${x===w?" selected":""}>Week ${x}</option>`;
  return `<select class="twwsel" data-twsel aria-label="Week">${o}</select>`}
document.addEventListener("change",e=>{const s=e.target.closest("[data-twsel]"); if(!s)return; twWeek=+s.value; renderThisWeek()});
// the picker is as wide as the week it shows, in the title's own lettering (a browser sizes it by its options, in their
// smaller lettering, which cut "WEEK 682" off)
function twSelFit(){try{const s=document.querySelector("#tw-title .twwsel"); if(!s||!s.options.length)return; const cs=getComputedStyle(s), m=document.createElement("span");
  m.style.cssText=`position:absolute;visibility:hidden;white-space:pre;font:${cs.font};letter-spacing:${cs.letterSpacing};text-transform:${cs.textTransform}`; m.textContent=s.options[s.selectedIndex].text;
  document.body.appendChild(m); s.style.width=Math.ceil(m.getBoundingClientRect().width+30)+"px"; m.remove()}catch(e){}}
try{document.fonts&&document.fonts.ready.then(twSelFit)}catch(e){}
let twAnnAll=false; // Anniversaries: false = players who played in the past year, true = everyone
document.addEventListener("click",e=>{const b=e.target.closest("#annmode button"); if(!b)return; twAnnAll=b.dataset.ann==="1"; renderThisWeek()});
const twRivLv=["","",""]; // rivals level filter per path ("" = all)
const twBits={}; PLAYERS.forEach(p=>twBits[p[0]]=presOf(p));
const twLiveSet=TW_LIVE?new Set(twEntries(TW_LIVE).map(x=>x.n)):new Set();
// the Players tab counts the week in progress too: a player with a score on one of its main challenges (not a God
// challenge) gets it in weeks played, play rate, streaks and latest week, the same as on their profile
try{if(TW_LIVE){const on=new Set(twEntries(TW_LIVE).filter(x=>!twIsGod(x.c[2])).map(x=>x.n)), LW=TW_LIVE;
  PL_ROWS=PLAYERS.map(p=>{if(!on.has(p[0])||p[2]>=LW)return p; const q=p.slice(); q[2]=LW; q[3]=p[3]+1; q[5]=p[2]===LW-1?p[5]+1:1; q[6]=Math.max(p[6],q[5]); q[4]=q[3]/(LW-p[1]+1); q.live=1; return q});
  computeRecords()}}catch(e){console.error(e)}
// did name play week w?
// is the player on week w's scoreboard at all? (a multi-week God challenge keeps scores posted in earlier weeks of
// the run, so its winner can be decided in a week they didn't post in)
const twOnBoard=(n,w)=>{const k=String(n).toLowerCase(); return (SB.weeks[w]||[]).some(c=>c[6].some(e=>SB.names[e[0]].replace(/[*~]+$/,"").toLowerCase()===k))};
const twPlayed=(n,w)=>{if(w===TW_LIVE)return twLiveSet.has(n); const b=twBits[n]; return !!b&&b[w-PRES_START]==="1"};
const twLastBefore=(n,w)=>{const b=twBits[n]; if(!b)return null; for(let i=Math.min(w-1,DATA_WEEK)-PRES_START;i>=0;i--)if(b[i]==="1")return i+PRES_START; return null};
const twStreakTo=(n,w)=>{let k=0; while(w>=PRES_START&&twPlayed(n,w)){k++;w--} return k};
const twNames=w=>w===TW_LIVE?[...twLiveSet]:PLAYERS.filter(p=>twBits[p[0]][w-PRES_START]==="1").map(p=>p[0]);
// a finished week's winners, laid out like the forum post: each path, then each challenge in sheet order with its
// winner and their % (the best entry that counts for the win, so players playing down are skipped), or LOST TROPHY
function twWinnersPost(w){const ch=(SB.weeks[w]||[]).filter(c=>c[3]&&!/^n\/a$/i.test(c[3])); if(!ch.length)return "";
  const pct=x=>x==null?"":` <span class="wpct">(${+(+x).toFixed(2)})</span>`;
  const cols=[0,1,2].map(p=>{const cs=ch.filter(c=>c[0]===p).sort((a,b)=>a[1]-b[1]); if(!cs.length)return "";
    return `<div class="wpath" style="--pc:${PATH_C[p]}"><h4>${PATHS[p]}:</h4><ul>${cs.map(c=>{
      // the level label shows the challenge's song on hover (or tap)
      const sw=arrOf(w,c[0],c[1]), songTip=`${c[3]}${sw?`\nPlayed on the song's ${sw} arrangement`:""}\n${c[6].length} entr${c[6].length===1?"y":"ies"}`;
      const lv=`<span class="wlvt" data-tip="${esc(songTip)}">${esc(c[2]||"")}</span>`;
      if(c[7])return `<li><span class="wlv">${lv}:</span> <span class="wlost">continues next week${c[5]?` (${esc(c[5])})`:""}</span></li>`;
      const e=c[6].find(x=>canWin(x)); if(!e)return `<li><span class="wlv">${lv}:</span> <span class="wlost">LOST TROPHY</span></li>`;
      const n=SB.names[e[0]].replace(/[*~]+$/,""), real=(PLAYERS.find(q=>q[0].toLowerCase()===n.toLowerCase())||[n])[0];
      return `<li><span class="wlv">${lv}:</span> <span class="wat">@</span>${twName(real)}${pct(e[1])}</li>`}).join("")}</ul></div>`}).join("");
  return `<div class="wcols">${cols}</div>`}
const twName=n=>`<span class="nm" data-name="${esc(n)}"${byName[n]?` data-goplayer="${esc(n)}"`:""}>${esc(n)}</span>`;
const twWkS=w=>SB.weeks[w]?`<span class="wkl" data-sbw="${w}" title="Open week ${w} on the Scoreboard">Wk ${w}</span>`:`Wk ${w}`;   // short, for Anniversaries
const twEmpty=t=>`<li class="empty">${t}</li>`;
const twPl=(k,w)=>`${k} ${w}${k===1?"":"s"}`;
// how many medals a list of new-medal badges adds up to (a "+4" badge counts as 4)
const medalTotal=arr=>arr.reduce((s,h)=>{const m=/data-k="(\d+)"/.exec(h);return s+(m?+m[1]:1)},0);
// medals collected in week w, grouped: [{kind:"player"|"win"|"host", html}]
// (worked out by the build for the week being played, ml_pre.py: This Week then shows without counting every medal again)
const twMedalCache=(typeof ML_PRE!=="undefined"&&ML_PRE&&ML_PRE.twm)||{};
// where a player finished on each challenge of week w (top 3 among eligible entries; God challenges only in the
// final week of their run): [{c: card, place: 0-2, god, tie: won on the tiebreak with the same % as the runner-up}]
function twFinishes(n,w){const k=String(n).toLowerCase(), out=[];
  (SB.weeks[w]||[]).forEach(c=>{if(c[7])return; const el=c[6].filter(x=>canWin(x));
    el.slice(0,3).forEach((e,i)=>{if(SB.names[e[0]].replace(/[*~]+$/,"").toLowerCase()!==k)return;
      out.push({c,place:i,god:/^god|tribute/i.test(c[2]),tie:i===0&&el.length>1&&Math.round((el[0][1]-el[1][1])*100)===0})})});
  return out}
// every copy of a player's new medals gets its own gradient/filter ids: the list is cached, and an id whose first
// copy sits in a hidden page (This Week, the Scoreboard) doesn't paint, which left medals gray in Last week's haul
var svgIdN=0;
function svgFreshIds(h){const ids=[...new Set([...h.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]))]; if(!ids.length)return h; const u="_"+(++svgIdN);
  ids.forEach(id=>{h=h.split(`id="${id}"`).join(`id="${id}${u}"`).split(`url(#${id})`).join(`url(#${id}${u})`).split(`href="#${id}"`).join(`href="#${id}${u}"`)}); return h}
// This Week: medal leaders (Players and Winners tabs) that changed this week, or would change with this week's scores so far.
// Each new medal's hover says "+k this week (N all time)": N is the count after this week, N-k before it. Only for the
// latest finished week and the week being played.
// Every finished week also gets a line for who collected the most medals that week.
function twMlChanges(w,live,med0){
  let most=""; if(!live&&w<=DATA_WEEK&&med0&&med0.length){const t=med0.map(x=>({n:x.n,k:medalTotal(x.m)})), mx=Math.max(0,...t.map(x=>x.k));
    if(mx>0){const top=t.filter(x=>x.k===mx).map(x=>`<b class="nm" data-goplayer="${esc(x.n)}">${esc(x.n)}</b>`);
      most=`<li>${top.length>1?top.slice(0,-1).join(", ")+" and "+top[top.length-1]+` tied for the most medals this week (${mx} each)`:`${top[0]} got the most medals this week (${mx})`}</li>`}}
  const rest=twMlChanges1(w,live,med0); if(!most)return rest;
  return rest?rest.replace("<ul>","<ul>"+most):`<div class="twmlh">🏅 Medal leaders this week</div><ul>${most}</ul>`}
function twMlChanges1(w,live,med0){if(!(w===DATA_WEEK||(live&&w===DATA_WEEK+1)))return "";
  const gain={}; med0.forEach(x=>x.m.forEach(h=>{const tip=((/data-tip="([^"]*)"/.exec(h)||[])[1]||"").replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,"&"), parts=tip.split(" · "), m=/\+(\d+) this week \((\d+) all time\)/.exec(tip); if(!m||!parts[0])return;
    const key=parts[0]+(PATHS.includes(parts[1])?" · "+parts[1]:""); ((gain[key]=gain[key]||{})[x.n.toLowerCase()]={k:+m[1],N:+m[2]})}));
  const out=[];
  ["player","win"].forEach(kind=>{mlEnsure(kind,true); const M=ML[kind]; if(!M||!M.done)return;
    Object.entries(M.acc).forEach(([key,k])=>{const g=gain[key]; if(!g||!k.rows.length||k.unit!=="×"&&!/ wk$/.test(k.unit||""))return;
      const cur=new Map(k.rows.map(r=>[r.n,r.v])), bef=new Map(), aft=new Map();
      cur.forEach((v,n)=>{const x=g[n.toLowerCase()]; if(live){bef.set(n,v); aft.set(n,x?x.N:v)} else {aft.set(n,v); bef.set(n,x?v-x.k:v)}});
      Object.keys(g).forEach(lc=>{if([...cur.keys()].some(n=>n.toLowerCase()===lc))return; const n=(med0.find(x=>x.n.toLowerCase()===lc)||{}).n||lc; bef.set(n,live?0:g[lc].N-g[lc].k); aft.set(n,g[lc].N)});
      const top=m=>{const mx=Math.max(0,...m.values()); return mx>0?[...m].filter(([,v])=>v===mx).map(([n])=>n):[]}, b=top(bef), a=top(aft);
      const nw=a.filter(n=>!b.includes(n)); if(!nw.length)return;
      const v=aft.get(a[0]), lab=k.label, val=`${v}${k.unit==="×"?"×":k.unit}`;
      const who=nw.map(n=>`<b class="nm" data-goplayer="${esc(n)}">${esc(n)}</b>`).join(" and ");
      out.push(`<li>${who} ${live?(a.length>1?"would tie for the lead":"would take the lead"):(a.length>1?"tied for the lead":"took the lead")} in <b>${esc(lab)}</b> (${val})${b.length&&a.length===nw.length?` <small class="dim">from ${esc(b.join(", "))}</small>`:""}</li>`)})});
  return out.length?`<div class="twmlh">🏅 Medal leaders ${live?"(if this week ended now)":"this week"}</div><ul>${out.join("")}</ul>`:""}
function twMedals(n,w,live){return twMedals0(n,w,live).map(svgFreshIds)}
function twMedals0(n,w,live){
  const k=n+"|"+w; if(twMedalCache[k])return twMedalCache[k];
  const box=document.createElement("div"), out=[];
  // a medal is new this week if it was collected this week, or (for medals counted every time, like gold medals,
  // trophies, triple crowns and close wins) if this week is one of the weeks it was earned. Same order as the lookups.
  const isNew=m=>{const tp=m.dataset.tip||""; if(/collected Week \d+\)/.test(tp))return new RegExp(`collected Week ${w}\\)`).test(tp); return (m.dataset.hl||"").split(",").includes(String(w))};
  // medals earned again and again show "+N" for how many were earned this week (the career total is in the hover text)
  const thisWeekOnly=m=>{const tp=m.dataset.tip||""; if(/collected Week \d+\)/.test(tp))return;
    const k=(m.dataset.all||m.dataset.hl||"").split(",").filter(x=>x===String(w)).length||1, b=m.querySelector("b");
    const tot=b?b.textContent:""; if(b)b.textContent="+"+k; m.dataset.k=k;
    // drop the career count from the text ("· 3 times" or "on a God challenge 3 times"): the all-time total is added at the end
    let t=tp.split("\n\n")[0].replace(/ · click to highlight$/,"")   /* (the profile's career list after a blank line is dropped too) */.replace(/ (?:· )?\d+ times?$/,"");
    // rivalry wins: who they beat that week, on which path, and the challenge score
    if(/^Rivalry win/.test(t)){const me=twCanon(n), beat=[0,1,2].map(pi=>{const r=rivalsOfWeek(w,pi)[me]; return r&&r.w>r.l?`${r.them} on ${PATHS[pi]} (${r.w}–${r.l})`:""}).filter(Boolean);
      if(beat.length)t=`Rivalry win · beat ${beat.join(", ")} · closest rival of the week (same rank, ranked challenges)`}
    // which songs the medal came from this week
    const fin=twFinishes(n,w), lvOf=c=>{const L=cardLv(c[2]); return L&&L!=="G"?TIER_NAME[L]:c[2]};
    const list=xs=>xs.map(x=>`• ${x.c[3]} (${x.god?x.c[2]:`${PATHS[x.c[0]]}, ${lvOf(x.c)}`})${x.gain||""}`).join("\n");
    let from=[], pm=/^(Gold|Silver|Bronze) (god diamond|medal)/.exec(t);
    if(pm){const i=POD_NAME.indexOf(pm[1]), god=pm[2]==="god diamond", pp=m.dataset.path!=null?+m.dataset.path:-1;
      from=fin.filter(x=>x.place===i&&x.god===god&&(pp<0||x.c[0]===pp))}
    else if(/^Close win/.test(t))from=fin.filter(x=>x.place===0&&x.tie);
    else if(/^Harder, Better, Faster, Stronger/.test(t))from=hbfsWins(n,[w]).map(x=>({c:x.c,god:/^god|tribute/i.test(x.c[2]),gain:` · Week ${x.ow}: ${hbfsGain(x)}`}));
    else if(THEME_MEDALS.some(T=>t.startsWith(T.name+" · "))){const T=THEME_MEDALS.find(T=>t.startsWith(T.name+" · ")); from=themeWins(n,[w],T.re,T.over,T.best).map(x=>({c:x.c,god:/^god|tribute/i.test(x.c[2])}))}
    else if(/^Still got it/.test(t))from=sgaWins(n,[w]).map(x=>({c:x.c,god:/^god|tribute/i.test(x.c[2]),gain:` · 100% in Week ${x.ow} too`}));
    else if(/season champion/.test(t)){const c=Object.keys(TIER_NAME).find(x=>t.startsWith(TIER_NAME[x])); const ws=seasonChamps().filter(x=>x.k===String(n).toLowerCase()&&x.end===w&&x.c===c);
      if(ws.length)t=`${TIER_NAME[c]} season champion · ${ws.map(x=>`${x.s} · ${PATHS[x.pi]} (${x.p} pts)`).join(", ")}`}
    else if(/^Season most improved/.test(t)){const ws=seasonMIChamps().filter(x=>x.k===String(n).toLowerCase()&&x.end===w);
      if(ws.length)t=`Season most improved · ${ws.map(x=>`${x.s} · ${PATHS[x.pi]} ${TIER_NAME[x.c]||""} (${miTxt(x)})`).join(", ")}`}
    else if(/-win week trophy/.test(t))from=fin.filter(x=>x.place===0);
    else if(/^Uncrowned/.test(t)){const key=String(n).toLowerCase(), pos=/^Uncrowned silver/.test(t)?1:/^Uncrowned bronze/.test(t)?2:0;
      (SB.weeks[w]||[]).forEach(c=>{if(c[7])return; const e=c[6].filter(x=>x[4]>=0)[pos];
        if(e&&(e[4]===1||e[4]===2||isFB(e))&&SB.names[e[0]].replace(/[*~]+$/,"").toLowerCase()===key)from.push({c,god:/^god|tribute/i.test(c[2])})})}
    else{const mm=/^Perfect God medal/.test(t)?[0,"God"]:/^(.+) perfectionist/.exec(t), mc=mm&&MAST_CLASSES.find(x=>x[1]===mm[1]);
      if(mc){const key=String(n).toLowerCase(); (SB.weeks[w]||[]).forEach(c=>{if(c[7]||masteryClassOf(c[2])!==mc[0])return;
        if(c[6].some(e=>e[1]!=null&&e[1]>=100&&SB.names[e[0]].replace(/[*~]+$/,"").toLowerCase()===key))from.push({c,god:mc[0]==="G"})})}}
    m.dataset.tip=t+` · +${k} this week${tot?` (${tot} all time)`:""}`+(from.length?`\nFrom:\n${list(from)}`:"")};
  const grab=(html,kind)=>{box.innerHTML=html; box.querySelectorAll(".medal-m").forEach(m=>{if(isNew(m)){thisWeekOnly(m);m.removeAttribute("data-hl");m.style.cursor="";m.dataset.mk=kind;m.dataset.mn=n;out.push(m.outerHTML)}})};
  // host medals come first, before the player and win medals
  if(hosts[n])grab(hostMedals(n),"host");
  let p=byName[n];
  if(live){ // provisional: this week's attendance added to the player's history
    const pad="0".repeat(Math.max(0,w-1-DATA_WEEK)), bits=(twBits[n]||"")+pad+"1";
    let best=0,r=0; for(const ch of bits){r=ch==="1"?r+1:0;if(r>best)best=r}
    const first=p?p[1]:w, played=(p?p[3]:0)+1;
    grab(medalsFor([n,first,w,played,played/(w-first+1),twStreakTo(n,w),best,"",p?p[8]:""],p?bits:"0".repeat(w-PRES_START)+"1"),"player");
  } else {
    if(p&&p[2]>=w)grab(medalsFor(p),"player");
    if((twPlayed(n,w)||twOnBoard(n,w))&&/Win medals/.test(allMedalsHtml(n))){box.innerHTML=allMedalsHtml(n); const ms=[...box.children]; let sec=""; const win=[]; ms.forEach(el=>{if(el.classList.contains("ms"))sec=el.textContent;else if(/Win/.test(sec))win.push(el.outerHTML)}); grab(win.join(""),"win")}
  }
  return twMedalCache[k]=out;
}
// red banner on This Week while next week has no host in the sheet and nobody has signed up
// On the real site sign-ups load a moment after the page: wait for them (up to 6 s) so the banner doesn't flash
// and then vanish when someone has already signed up.
const HOST_WAIT=/(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
let hostReady=!HOST_WAIT||!!HS_PRE; if(HOST_WAIT&&!hostReady)setTimeout(()=>{if(!hostReady){hostReady=true;renderHostWarn()}},6000);
function hsSave(rows){HS_PRE={}; (rows||[]).forEach(r=>HS_PRE[r.week]=r.player); try{localStorage.setItem("rsc-hostsign",JSON.stringify(HS_PRE))}catch(e){}}
if(HS_EARLY)HS_EARLY.then(d=>{if(d)hsSave(d); if(d||!hostReady){hostReady=true; renderHostWarn()}});
// what the banner tells someone who can't sign up yet
function hostWarnHelp(){
  const on=typeof ACCT!=="undefined"&&ACCT&&acctOn();
  if(!on)return "Want to host? Message Rodman.";
  if(!ACCT.user)return "Hosted before? Log in and claim your player profile; once an admin approves it, you can sign up here. First time hosting? Message Rodman.";
  if(!ACCT.claim)return "Hosted before? Claim your player profile from the 👤 Profile button; once an admin approves it, you can sign up here. First time hosting? Message Rodman.";
  if(ACCT.claim.status!=="approved")return "Your profile claim is waiting for admin approval. Once it's approved you can sign up here.";
  return "Want to host? Message Rodman.";
}
function renderHostWarn(){
  const el=$("twwarn"); if(!el)return; const w=weekAt(curIdx+1);
  if(!hostReady){el.hidden=true;return}
  const signed=typeof ACCT!=="undefined"&&ACCT&&acctOn()?ACCT.hostSign[w[0]]:HS_PRE&&HS_PRE[w[0]];
  if(w[2]||signed){el.hidden=true;return}
  el.hidden=false;
  const act=hostSlot(w,1,"HOST NEEDED"), can=/data-host(sign|pick)/.test(act);
  el.innerHTML=`<span class="ic">⚠</span><div><b>Host still needed for next week!</b><small>Week ${w[0]} starts ${fmt(w[1])} and nobody has signed up to host it yet.${can?"":" "+hostWarnHelp()}${(()=>{try{
    // logged in as someone who has hosted before: how long since their last week
    if(!acctOn()||!ACCT.claim||ACCT.claim.status!=="approved")return ""; const me=ACCT.claim.player.toLowerCase();
    let i=curIdx; while(i>=0&&!(WEEKS[i][2]&&WEEKS[i][2].toLowerCase()===me))i--; if(i<0)return "";
    const n=WEEKS[curIdx][0]-WEEKS[i][0]; return n>0?`<br>It's been ${n} week${n===1?"":"s"} since you last hosted.`:""}catch(e){return ""}})()}</small></div>${can?act.replace(/HOST NEEDED · SIGN UP/,"SIGN UP TO HOST"):""}`;
}
// the week started on Saturday and its scoreboard sheet still has no scores once Saturday is over: say so, and point to the
// forum post (it's linked once a host has added it)
function renderSbEmpty(){const el=$("twsbempty"); if(!el)return; try{const w=WEEKS[curIdx], wk=w&&w[0];
    const empty=wk&&!(SB.weeks[wk]||[]).some(c=>(c[6]||[]).some(e=>e[1]!=null)), sun=w&&new Date(w[1]+"T00:00:00").getTime()+864e5;
    if(!empty||Date.now()<sun){el.hidden=true; return}
    const r=typeof WPOSTS!=="undefined"&&WPOSTS[wk];
    el.hidden=false; el.innerHTML=`<span class="ic">⏳</span><div><b>Score collection has not started yet, check back later!</b><small>The scoreboard sheet is empty; you can see scores on ${r?`<a href="${esc(r.url)}" target="_blank" rel="noopener">this week's forum post</a>`:"this week's forum post"} for now.</small></div>${(()=>{try{return acctOn()&&(ACCT.admin||isCurHost())?`<a class="pill open hostbtn" href="${reactUrl()}" target="_blank" rel="noopener" title="Week ${wk} in the Score Assistant, where the week's scores are checked and approved">OPEN REACT APP ↗</a>`:""}catch(e){return ""}})()}`}catch(e){el.hidden=true}}   // (the button: admins and this week's host)
{const _rhw=renderHostWarn; renderHostWarn=function(){const r=_rhw.apply(this,arguments); renderSbEmpty(); return r}}
// next week's preview (the › arrow past the current week, once next week's tab is on the scoreboard sheet)
function renderNextPreview(){
  const el=$("twpreview"), nw=TW_NEXT, ch=nw&&SB.weeks[nw]; if(!el)return;
  const on=!!ch&&twWeek===nw;
  // in the preview, only the week header, the preview and the download list show
  [...$("view-thisweek").children].forEach(c=>{if(c.id==="twpreview"||c.classList.contains("twhead")||c.id==="twwarn"||c.id==="twdl")return; c.classList.toggle("twpv-hide",on)});
  if(!on){el.hidden=true;return false}
  const W=weekAt(curIdx+(nw-cur[0])), sg=acctOn()&&ACCT.hostSign[nw]?ACCT.hostSign[nw].player:null, host=W&&W[2]&&W[2]!==LOST?W[2]:sg;
  const ents=ch.flatMap(c=>c[6]), players=new Set(ents.map(e=>SB.names[e[0]].replace(/[*~]+$/,"")));
  $("twprev").disabled=false; $("twnext").disabled=true; $("twnext").classList.remove("glow");
  $("twnow").hidden=false; $("twnow").textContent=`Back to this week (${TW_MAX}) ›`;
  $("tw-winsec").hidden=true;
  $("twsb").hidden=false; $("twsb").dataset.sbw=nw; $("twsb").title=`Open week ${nw} on the Scoreboard`;
  $("tw-title").innerHTML=`${twWeekSel(nw)} <span class="pill nextwk" style="width:auto">UPCOMING</span>`; twSelFit();
  $("tw-meta").innerHTML=W?`Starts ${fmt(W[1])} at 9 pm CET${host?` · hosted by <span class="nm" data-name="${esc(host)}" data-gohost="${esc(host)}" style="cursor:pointer;font-weight:700;color:var(--fg)">${esc(host)}</span>${W[2]?"":" (signed up)"}`:` · <span data-tip="No host for Week ${nw} in the schedule sheet yet, and nobody has signed up on the site">host needed</span>`}`:"";
  $("tw-seas").hidden=true;
  $("tw-stats").innerHTML=`<span><b>${players.size}</b> player${players.size===1?"":"s"} posted so far</span><span><b>${ents.length}</b> entr${ents.length===1?"y":"ies"}</span>`;
  const cols=[0,1,2].map(p=>{const cs=ch.filter(c=>c[0]===p&&c[3]&&!/^n\/a$/i.test(c[3])).sort((a,b)=>a[1]-b[1]); if(!cs.length)return "";
    return `<div class="twnp" style="--pc:${PATH_C[p]}"><h3>${PATHS[p]}</h3><ul>${cs.map(c=>{const L=cardLv(c[2]), id=SB.links&&SB.links[nw]&&SB.links[nw][c[0]*9+c[1]];
      return `<li><span class="lvchip" style="--tc:${L==="G"?"var(--t-god)":TIER_C[L]||"var(--muted)"}">${L==="G"?esc(c[2]):TIER_NAME[L]||esc(c[2])}</span><span class="npsong" data-sbw="${nw}" data-sbp="${p}" title="Open on the Scoreboard">${esc(c[3])}${c[6].length?`<small class="npn">${c[6].length} posted so far</small>`:""}</span><span class="nprate" title="Initial host rating">${c[4]!=null?c[4]:"–"}</span>${arrTag(nw,c[0],c[1])}${songPill(c[3],id)}</li>`}).join("")}</ul></div>`}).join("");
  el.hidden=false;
  el.innerHTML=`<div class="panel-head"><h2>Week ${nw}'s songs</h2><span class="sub">Scores can be posted already</span></div>
    <p class="sub" style="margin:0 0 12px">Week ${nw} becomes the current week, and Week ${TW_MAX}'s winners are decided, at 9 pm CET (Central European time) on ${W?fmt(W[1]):"its start Saturday"}. Scores posted before then already count for Week ${nw}.</p><div class="twnpcols">${cols}</div>`;
  return true;
}
// ---------- This Week: the new-week notification and the week's song downloads ----------
// Notification: shown on This Week in the first 3 days of a new week (once the new week's sheet is on the site), until
// closed. A logged-in player also sees the medals they collected last week (hover for what each is for).
// Downloads: each song of the newest week once, with the challenges that use it as L / R / B class boxes (a dash
// where the song isn't used on that path), and its Ignition pill. A logged-in player's own classes are highlighted,
// and their songs come first. The section can be collapsed; that's remembered until the next week's songs arrive.
const NW_SEEN="rsc-newweek-seen", DL_FOLD="rsc-dl-fold";
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsSet(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){} if(prefSynced(k))prefPush()}
// Popups and folds you close follow your login: saved with your account (Supabase user metadata, "closed") as well as on this device,
// and brought onto any device you log in on. Logged out, they're only kept on this device.
function prefSynced(k){return k.startsWith("rsc-seas-seen-")||k==="rsc-newhere"||k==="rsc-newweek-seen"||k==="rsc-dl-fold"||k==="rsc-pv-fold"||k.startsWith("rsc-passed-seen-")}
function prefLocal(){const o={}; try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i); if(prefSynced(k))o[k]=localStorage.getItem(k)}}catch(e){} return o}
let prefT=null;
function prefPush(){clearTimeout(prefT); prefT=setTimeout(()=>{try{if(window.ACCT&&ACCT.user&&ACCT.sb)ACCT.sb.auth.updateUser({data:{closed:prefLocal()}}).catch(()=>{})}catch(e){}},800)}
async function prefPull(){try{const {data}=await ACCT.sb.auth.getUser(); const u=data&&data.user; if(!u)return;
  const R=(u.user_metadata&&u.user_metadata.closed)||{}, L=prefLocal(); let changed=false, more=false;
  Object.entries(R).forEach(([k,v])=>{if(!prefSynced(k)||v==null)return; const l=L[k];
    // seen-up-to values (a week, a time, "1"): keep the later one; folds: take the account's if this device has none
    const later=k.endsWith("-fold")?l==null:(l==null||parseFloat(v)>parseFloat(l));
    if(later){try{localStorage.setItem(k,String(v))}catch(e){} changed=true}});
  Object.keys(L).forEach(k=>{if(!(k in R)||(!k.endsWith("-fold")&&parseFloat(L[k])>parseFloat(R[k])))more=true});
  if(more)prefPush();
  if(changed){if(lsGet("rsc-newhere")==="1"){const el=$("newhere"); if(el)el.hidden=true}
    [()=>renderNewWeekNote(),()=>renderDownloads(),()=>renderTwPast(),()=>acctBtn()].forEach(f=>{try{f()}catch(e){}})}}catch(e){}}
function myPlayer(){return typeof ACCT!=="undefined"&&ACCT&&ACCT.claim&&ACCT.claim.status==="approved"?ACCT.claim.player:null}
function myTiers(){const n=myPlayer(), p=n&&byName[n]; return p?String(p[8]||"").split(""):null}
// when a week is called final, with its winners in: a week close countdown set for it decides (final once it has run out);
// without one, once the sheet's "Generate winners list" has run for it (WIN_WEEK: the newest week it has run for; 0 if unknown)
const WIN_WEEK=+"__WINWEEK__"||0;
function weekFinal(w){const c=closeFor(w); if(c)return Date.now()>=new Date(c.ends_at).getTime(); return !WIN_WEEK||WIN_WEEK>=w}
function renderNewWeekNote(){
  const el=$("twnote"); if(!el)return; const w=TW_MAX, W=WEEKS[w-1];
  const days=W?(Date.now()-new Date(W[1]+"T00:00:00").getTime())/864e5:99;
  const fin=weekFinal(w-1);   // (closed before the winners were in, saved as w-0.5: it shows again once they are)
  if(!TW_LIVE||twWeek!==w||!SB.weeks[w]||days>3||lsGet(NW_SEEN)===String(w)||(!fin&&lsGet(NW_SEEN)===String(w-0.5))){el.hidden=true;return}
  const n=myPlayer(); let meds=[]; try{if(n)meds=twMedals(n,w-1,false)}catch(e){meds=[]}
  const songs=new Set((SB.weeks[w]||[]).filter(c=>c[3]&&!/^n\/a$/i.test(c[3])).map(c=>c[3].toLowerCase())).size;
  el.innerHTML=`<button type="button" class="nwx" data-nw="x" aria-label="Close" title="Close">✕</button><div class="nwbody"><h2>${fin?`Week ${w-1} is final · `:""}Week ${w} is on</h2>
    <div class="sub">${n&&meds.length?`Your medals from Week ${w-1}${fin?"":" so far"} (hover one to see what it's for). `:fin?`Week ${w-1}'s winners are in. `:""}The new songs are out: ${songs} to download.</div>
    ${n&&meds.length?`<div class="nwmeds">${meds.join("")}</div>`:""}${n?`<div class="nwgrid">${["nwSeason","nwRodman","nwElo"].map(f=>{try{return window[f](n,w-1)}catch(e){return ""}}).join("")}</div>`:""}
    <div class="nwbtns"><button type="button" class="clear" data-nw="dl" style="background:var(--accent);color:#1a1004;font-weight:800">Download Week ${w} songs ↓</button>${n?`<button type="button" class="clear" data-nw="me">Go to my profile ›</button>`:""}</div></div>`;   // (the buttons go under the lists, so the lists get the card's full width)
  el.hidden=false;
}
// the new-week note: the player's season standing after the week that just finished (their best class on each path),
// with the points and places it moved, in the same layout as the rating rows
const nwTag=c=>`<span class="eloband" style="--bc:${TIER_C[c]}">${TIER_NAME[c]}</span>`;
const nwMv=(r0,r1)=>r0&&r1&&r0!==r1?`<small class="${r1<r0?"up":"slip"}">#${r0} → #${r1}</small>`:r1?`<small>#${r1}</small>`:"";
function nwSeason(n,w){eloBuild(); const id=seasonOf(w); if(!id)return ""; const [a,b]=seasonRange(id), key=n.toLowerCase();
  const rows=[0,1,2].map(pi=>{const T1=seasonF1(pi,id,w), T0=w>a?seasonF1(pi,id,w-1):{}; let best=null;
    Object.entries(T1).forEach(([c,L])=>{const i=L.findIndex(x=>x.n.toLowerCase()===key); if(i>=0&&(!best||i<best.i))best={c,i,p:L[i].p}}); if(!best)return "";
    const L0=T0[best.c]||[], i0=L0.findIndex(x=>x.n.toLowerCase()===key), p0=i0>=0?L0[i0].p:0, d=best.p-p0, r1=best.i+1;
    return `<li class="${r1<=3?"elo-t"+r1:""}" style="--pc:${PATH_C[pi]}"><span class="nwp">${PATHS[pi]}</span><b class="nwv">${best.p}<small> pts</small></b><span class="nwd" data-tip="Season points you scored in Week ${w}">${d>0?`<span class="up">▲${d}</span>`:"–"}</span><span class="nwr">${nwTag(best.c)}${nwMv(i0>=0?i0+1:null,r1)}</span></li>`}).join("");
  return rows?`<div class="nwelo"><div class="nwelo-h">Season ${seasonNum(id)} after Week ${w}</div><div class="nwelo-s">Season points in your class (week ${w-a+1} of ${b-a+1}) · ▲ points from Week ${w} · your place</div><ul>${rows}</ul></div>`:""}
// ...and in Rodman's Rankings (the 10 weeks up to that week, worked out like the Rankings tab's latest weeks)
function nwRodman(n,w){const now=rkCompute(w), prev=rkCompute(w-1), key=n.toLowerCase();
  const rank=(o,k)=>{const r=Object.entries(o||{}).sort((x,y)=>y[1]-x[1]); const i=r.findIndex(([m])=>m.toLowerCase()===k); if(i<0)return null; return {r:1+r.filter(x=>x[1]>r[i][1]).length,p:r[i][1]}};
  const P=byName[twCanon(lvKey(n))]||byName[n], own=P?String(P[8]||"").toUpperCase():"";
  const rows=[0,1,2].map(pi=>{let best=null; const oc=own.charAt(pi), ox=TIER_NAME[oc]?rank(now[pi+"|"+oc],key):null; if(ox)best={...ox,c:oc};   // your own class first
    else ["M","A","I","B"].forEach(c=>{const x=rank(now[pi+"|"+c],key); if(x&&(!best||x.r<best.r))best={...x,c}}); if(!best)return "";
    const o=rank(prev[pi+"|"+best.c],key), d=best.p-(o?o.p:0);
    return `<li class="${best.r<=3?"elo-t"+best.r:""}" style="--pc:${PATH_C[pi]}"><span class="nwp">${PATHS[pi]}</span><b class="nwv">${best.p}<small> pts</small></b><span class="nwd" data-tip="How your points changed with Week ${w} (the 10-week window moved on a week)">${d>0?`<span class="up">▲${d}</span>`:d<0?`<span class="dn">▼${-d}</span>`:"–"}</span><span class="nwr">${nwTag(best.c)}${nwMv(o?o.r:null,best.r)}</span></li>`}).join("");
  return rows?`<div class="nwelo"><div class="nwelo-h">Rodman’s Rankings after Week ${w}</div><div class="nwelo-s">Points over Weeks ${w-9}–${w} in your class · ▲▼ change with Week ${w} · your place</div><ul>${rows}</ul></div>`:""}
// the new-week note: how the player's relative skill moved in the week that just finished, on each path they played
function nwElo(n,w){const k=skKey(n), kp=skKeep(k), T=tsBuildX();
  const rows=[0,1,2].map(pi=>{const r=T[pi][k]; if(!r)return ""; const x=skAtE(pi,k,w); if(!x||x[0]!==w)return ""; const b=skAtE(pi,k,w-1), was=b?b[1]:skStart(), d=Math.round(x[1]-was);
    const t0=skTable(pi,w-1,kp), t1=skTable(pi,w,kp), r0=t0.findIndex(z=>z[0]===k)+1, r1=t1.findIndex(z=>z[0]===k)+1, t=r1&&r1<=3?" elo-t"+r1:"";
    const mv=x[2]<SKG_MIN?`<small data-tip="Provisional: ${x[2]} of ${SKG_MIN} games">new</small>`:skMove(pi,k,w,kp," → ")||"";
    return `<li class="${t.trim()}" style="--pc:${PATH_C[pi]}"><span class="nwp">${PATHS[pi]}</span><b class="nwv" style="color:${eloBand(x[1],pi)[2]}">${Math.round(x[1])}</b><span class="nwd" data-tip="${esc(`From ${Math.round(was)} to ${Math.round(x[1])}`+(()=>{const t=skWhy(pi,k,w,w); return t?"\n\n"+t:""})())}">${d>0?eloD(d):"–"}</span><span class="nwr">${eloBandTag(x[1],pi)}${mv}</span></li>`}).join("");
  return rows?`<div class="nwelo"><div class="nwelo-h">Relative skill after Week ${w} <span class="elohelp" data-tip="${esc(SK_TIP)}">ⓘ</span></div><div class="nwelo-s">Your rating · ▲ gained in Week ${w} · your rank</div><ul>${rows}</ul></div>`:""}
// the song's tunings on the paths it's played on: one line if they're all the same, else grouped by tuning (L, R: E Standard · B: Drop D),
// each path letter in its path's color
function dlTune(s){const ps=[...new Set(s.ch.map(c=>c[0]))].sort(), t=ps.map(p=>[p,tuneShow(s.song,p)]).filter(x=>x[1]); if(!t.length)return "";
  const same=t.every(x=>x[1]===t[0][1]), g=[...new Set(t.map(x=>x[1]))].map(v=>[t.filter(x=>x[1]===v).map(x=>x[0]),v]);
  return `<small class="dltun"><span class="tunpill" data-tip="Tuning (Song Selection List)">${same?esc(t[0][1]):`<span>${g.map(([P,v])=>`${P.map(p=>`<b style="color:${PATH_C[p]}">${"LRB"[p]}</b>`).join(", ")}: ${esc(v)}`).join(" · ")}</span>`}</span></small>`}
function renderDownloads(){
  const el=$("twdl"); if(!el)return; const w=twWeek;   // the week shown on This Week (any week with a scoreboard)
  const cards=(SB.weeks[w]||[]).filter(c=>c[3]&&!/^n\/a$/i.test(c[3]));
  if(!cards.length){el.hidden=true;return}
  // your classes as they were that week (from your class changes), so an earlier week highlights what you played then;
  // nothing before your first week
  const me=myPlayer(), first=me&&byName[me]?byName[me][1]:null;
  const T=w===TW_MAX?myTiers():me&&first!=null&&w>=first?[0,1,2].map(p=>classAt(me,p,w,[],"")):null, mine=c=>!!T&&cardLv(c[2])===T[c[0]], L=(SB.links&&SB.links[w])||{};
  const m=new Map(); cards.forEach(c=>{const k=c[3].toLowerCase().replace(/\s+/g," ").trim(); if(!m.has(k))m.set(k,{song:c[3],id:null,ch:[]}); const s=m.get(k); s.ch.push(c); if(!s.id&&L[c[0]*9+c[1]])s.id=L[c[0]*9+c[1]]});
  // order: yours first, then by the song's classes lowest first (B, I, A, M, God), compared one by one, so AA comes before AM
  const lvI=c=>{const i="BIAMG".indexOf(cardLv(c[2])||"G");return i<0?4:i}, lvCmp=(x,y)=>{for(let i=0;i<Math.min(x.length,y.length);i++)if(x[i]!==y[i])return x[i]-y[i];return x.length-y.length};
  const list=[...m.values()].map(s=>({...s,my:s.ch.some(mine),lv:s.ch.map(lvI).sort((a,b)=>a-b),o:Math.min(...s.ch.map(c=>c[1]*3+c[0]))})).sort((a,b)=>(b.my-a.my)||lvCmp(a.lv,b.lv)||a.o-b.o);
  const box=(p,cs)=>{if(!cs.length)return `<span class="dlbx"><i class="pl" style="color:${PATH_C[p]}">${"LRB"[p]}</i><b style="color:#8b93a7">–</b></span>`;
    const me=cs.find(mine), col=c=>{const lv=cardLv(c[2]); return lv==="G"?"var(--t-god)":TIER_C[lv]||"var(--muted)"};
    const tip=cs.map(c=>`${PATHS[p]} ${c[2]}`).join(", ")+(tuneShow(cs[0][3],p)?` · tuning: ${tuneShow(cs[0][3],p)}`:"");
    // the song's current difficulty rating on that path (players' and hosts' average, else the scoreboard's rating)
    const R=(()=>{try{return songRating(arrP(w,p,cs[0][1]),cs[0][3])}catch(e){return null}})(), rt=R&&R.avg||(typeof cs[0][4]==="number"?cs[0][4].toFixed(1):null);
    return `<span class="dlbx${me?" me":""}"${me?` style="--mc:${col(me)}"`:""} data-tip="${esc(tip)}${me?" · your class":""}${rt?esc(`\nDifficulty: ${rt}${R&&R.n?` (average of ${R.n} rating${R.n===1?"":"s"})`:""}`):""}"><i class="pl" style="color:${PATH_C[p]}">${"LRB"[p]}</i><b>${cs.map(c=>`<span style="color:${col(c)}">${cardLv(c[2])||"?"}${/bonus/i.test(c[2])?"<sup>+</sup>":""}</span>`).join("·")}</b>${rt?(()=>{const M=rateMark(rt,cs.map(c=>cardLv(c[2]))); return M?`<i class="dlrt" style="color:${M.col}">${M.html}${rt}</i>`:`<i class="dlrt">${rt}</i>`})():""}</span>`};
  const fold=lsGet(DL_FOLD)===String(TW_MAX);
  el.innerHTML=`<div class="panel-head dlhead" data-dl="fold" title="${fold?"Show":"Hide"} the download list"><h2>⬇ Download Week ${w}'s songs<span class="dlarw">${fold?"▸":"▾"}</span></h2>
    ${fold?"":`<span class="sub">${list.length} song${list.length===1?"":"s"} for ${cards.length} challenge${cards.length===1?"":"s"}${T?" · your classes are highlighted":""}</span>`}</div>
    ${fold?"":`<ul>${list.map(s=>{const pill=songPill(s.song,s.id);
      return `<li class="${s.my?"mine":""}"><span class="dls">${esc(s.song)}${tagIco(s.song,tagAs(s.ch.map(c=>({w,p:c[0],slot:c[1]}))))}${s.my?`<span class="yours">yours</span>`:""}${dlTune(s)}</span><span class="dlbxs">${[0,1,2].map(p=>box(p,s.ch.filter(c=>c[0]===p))).join("")}</span><span class="dlpill">${pill}</span></li>`}).join("")}</ul>`}`;
  el.hidden=false;
}
document.addEventListener("click",e=>{
  const nw=e.target.closest("[data-nw]");
  if(nw){const a=nw.dataset.nw;
    if(a==="x"){lsSet(NW_SEEN,String(weekFinal(TW_MAX-1)?TW_MAX:TW_MAX-0.5)); renderNewWeekNote(); return}
    if(a==="dl"){lsSet(DL_FOLD,null); renderDownloads(); const d=$("twdl"); if(d&&!d.hidden)d.scrollIntoView({behavior:"smooth",block:"start"}); return}
    if(a==="me"){const b=$("acctbtn"); if(b)b.click(); return}}
  if(e.target.closest("#twdl [data-dl=fold]")){lsSet(DL_FOLD,lsGet(DL_FOLD)===String(TW_MAX)?null:String(TW_MAX)); renderDownloads(); return}
});
