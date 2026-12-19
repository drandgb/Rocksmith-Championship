// Change starting class? A player in their first week, already in PlayersList (in the player list, or in PL_NEW while their
// first week runs) and whose welcome was sent, who played a main challenge above their class on a path (* on the sheet,
// playing up) and finished above at least one ranked player on it. One message per player and path, for the highest such class.
function hmUpClass(w,isSent){const O="BIAM", byN=Object.fromEntries(PLAYERS.map(p=>[p[0].toLowerCase(),p])), plNew=Object.fromEntries(Object.entries(PL_NEW).map(([k,v])=>[k.toLowerCase(),[k,v]]));
  const W=Object.fromEntries(hmWelcome(w).map(x=>[x.n.toLowerCase(),x])), best={};
  (SB.weeks[w]||[]).forEach(c=>{if(c[7])return; const L=cardLv(c[2]); if(!O.includes(L||"-"))return; const R=c[6].filter(canWin); if(!R.length)return; const low=c[6].indexOf(R[R.length-1]);
    c[6].forEach((e,i)=>{const raw=SB.names[e[0]]||""; if(i>low||!raw.includes("*")||!(e[4]>=1)||e[1]==null)return; const n=raw.replace(/[*~]+$/,"").trim(), k=n.toLowerCase(), p=byN[k];
      if(p?p[1]!==w:!(w>DATA_WEEK&&plNew[k]))return;   // their first week
      const cls=String((p?p[8]:plNew[k][1])||""), cur=cls[c[0]]; if(!O.includes(cur||"-")||O.indexOf(L)<=O.indexOf(cur))return;
      const wl=W[k]; if(!wl||!isSent(wl.t))return;   // after their welcome was sent
      const nm=p?p[0]:plNew[k][0], bk=k+"|"+c[0]; if(!best[bk]||O.indexOf(L)>O.indexOf(best[bk].L))best[bk]={n:nm,pi:c[0],L,cur,cls}})});
  // a class already changed with Change stays listed (its record in the posted marks: upcls|name|path|from|to), as Changed ✓
  const P=hmImpPosted()[w]||{}; Object.keys(P).filter(k=>/^upcls\|/.test(k)).forEach(k=>{const [,nm,pi,cur,L]=k.split("|"), bk=nm.toLowerCase()+"|"+pi;
    if(best[bk]&&best[bk].L===L){best[bk].changed=true; return} if(!best[bk])best[bk]={n:nm,pi:+pi,L,cur,changed:true}});
  return Object.values(best).sort((a,b)=>a.n.localeCompare(b.n)||a.pi-b.pi).map(x=>({...x,t:`@${x.n}, you placed above ranked players in **${TIER_NAME[x.L]} ${PATHS[x.pi]}** in your first week! Would you like to change your starting ${PATHS[x.pi]} class to **${TIER_NAME[x.L]}**?`}))}
// players back in week w after missing at least the week before, counted the same way as This Week's "Back from a break"
// (main challenges only: a week with only a God or bonus challenge doesn't count as played)
function hmBack(w){const names=[...new Set(twEntries(w).map(x=>x.n))].filter(n=>twPlayed(n,w));
  return names.map(n=>{const prev=twPlayed(n,w-1)?null:twLastBefore(n,w); if(!prev)return null; const away=w-prev-1;
    return {n,away,t:`Welcome back to the championship, @${n}! Great to see you again after ${away} week${away===1?"":"s"} away 😎`}}).filter(Boolean).sort((a,b)=>a.n.localeCompare(b.n))}
// lapsed players: played in week w-5, then missed the 4 weeks after it, and haven't played in week w yet, so they show once,
// in the week after their 4th week away. A message to ask how they've been and invite them back (one for several players)
const HM_LAPSED=4;
function hmLapsed(w){const w0=w-HM_LAPSED-1; return Object.keys(twBits).filter(n=>twPlayed(n,w0)&&![...Array(HM_LAPSED+1)].some((_,i)=>twPlayed(n,w0+1+i)))
  .sort((a,b)=>a.localeCompare(b)).map(n=>({n,last:w0,t:`Hey @${n}, we haven't seen you in the championship for a while! How have you been? We'd love to have you back 🎸`}))}
// big improvements in week w, at least HM_IMPROVE points: on a song played before on the same path, above the player's
// best on it before; or within the week, from their first score on a card to their best (WEEKLOG). The bigger jump
// per song and path is the one shown.
const HM_IMPROVE=10;
function hmImprove(w){const key=t=>String(t).toLowerCase().replace(/\s+/g," ").trim(), nm=i=>SB.names[i].replace(/[*~]+$/,""), ok=c=>!c[7]&&c[3]&&!/^n\/a$/i.test(c[3]), best={}, out={};
  Object.keys(SB.weeks).map(Number).filter(x=>x<w).forEach(x=>SB.weeks[x].forEach(c=>{if(!ok(c))return;
    c[6].forEach(e=>{if(typeof e[1]!=="number")return; const k=nm(e[0]).toLowerCase()+"|"+c[0]+"|"+key(c[3]); if(!(best[k]>=e[1]))best[k]=e[1]})}));
  (SB.weeks[w]||[]).forEach(c=>{if(!ok(c))return; c[6].forEach(e=>{if(typeof e[1]!=="number")return; const n=nm(e[0]), k=n.toLowerCase()+"|"+c[0]+"|"+key(c[3]), b=best[k];
    if(b==null||e[1]-b<HM_IMPROVE)return; const d=Math.round((e[1]-b)*10)/10; if(!out[k]||out[k].d<d)out[k]={k,n,pct:e[1],b,d,song:c[3],path:PATHS[c[0]]||""}})});
  const L=(typeof WEEKLOG!=="undefined"&&WEEKLOG&&WEEKLOG[w]&&WEEKLOG[w].rec)||{};
  Object.entries(L).forEach(([rk,v])=>{if(!v||!v[0]||!v[1])return; const [pi,slot,n]=[...rk.split("|").slice(0,2).map(Number),rk.split("|").slice(2).join("|")], c=(SB.weeks[w]||[]).find(c=>c[0]===pi&&c[1]===slot);
    if(!c||!ok(c))return; const f=v[0][0], b=v[1][0]; if(typeof f!=="number"||typeof b!=="number"||b-f<HM_IMPROVE)return; const d=Math.round((b-f)*10)/10, k=n.toLowerCase()+"|"+c[0]+"|"+key(c[3]);
    if(!out[k]||out[k].d<d)out[k]={k,n,pct:b,first:f,d,song:c[3],path:PATHS[c[0]]||""}});
  return Object.values(out).sort((a,b)=>b.d-a.d||a.n.localeCompare(b.n))}
// one message per player. Copying it marks those songs as congratulated (saved in the database, improve_posted.sql,
// so every admin and host sees it), and if the player improves on another song later in the week, their message is a
// fresh one with only the new songs. Until that table is set up, this browser remembers instead.
const HM_IMP_KEY="rsc-hm-improved", HM_IMP={st:undefined,t:0};   // st: undefined not loaded · null loading · false no table · {week:{item:1}}
function hmImpLocal(){try{return JSON.parse(localStorage.getItem(HM_IMP_KEY)||"{}")}catch(e){return {}}}
function hmImpPosted(){return HM_IMP.st&&typeof HM_IMP.st==="object"?HM_IMP.st:hmImpLocal()}
const hmSentKey=t=>"sent|"+String(t).replace(/\*\*/g,"").toLowerCase().replace(/\s+/g," ").trim().slice(0,400);
// a message marked sent before its emoji changed (👋 added to the welcomes, ➕ to the "also placed" follow-ups, 😎 for 🎸 in the
// welcome backs) still counts as sent
const hmSentOld=t=>hmSentKey(String(t).replace(/ ?(👋|➕)/g,"").replace(/😎/g,"🎸")), hmIsSent=(P,t)=>!!(P[hmSentKey(t)]||P[hmSentOld(t)]);
document.addEventListener("click",e=>{const b=e.target.closest("[data-hmsent]"); if(!b||b.disabled)return; let parts=[]; try{parts=JSON.parse(b.dataset.hmparts||"[]")}catch(x){}
  hmImpMark(+b.dataset.hmsent,[b.dataset.hmt,...parts].map(hmSentKey)); hmRedraw()});   // a joined message marks each of its parts too
// the Host tab's label with its badges (redrawn whole once the posted marks have loaded, whichever tab is open)
function hostTabLabel(){let x=""; try{x=hlBadge()+hmBadge()+cdBadge()+(()=>{const L=hostIssueList(), n=hostIssueN(); return n?`<span class="nbadge nbemo" title="${n} likely scoreboard issue${n===1?"":"s"} in ${L.map(H=>"Week "+H.w).join(" and ")}">🔧</span>`:""})()+friBadge()+lkBadge()}catch(e){} return "Host"+x}
function hmRedraw(){try{acctBtn()}catch(e){} try{const t=document.querySelector(".acctdlg #hltext"), h=t&&t.closest(".hlbox"); if(h)h.outerHTML=hlSection()}catch(e){}
  const el=document.querySelector(".acctdlg .hmsec:not(.hmhost)"); if(el)try{el.outerHTML=hmSection()}catch(e){}
  try{const T=document.querySelector('.accttabs [data-accttab="host"]'); if(T){const L=hostTabLabel(); if(T.innerHTML!==L)T.innerHTML=L}}catch(e){}}
// the posted marks (logged-in users only: visitors can't read them)
function hmImpLoad(){if(!ACCT.sb||!ACCT.user||HM_IMP.st===null||(HM_IMP.st!==undefined&&Date.now()-HM_IMP.t<30000))return; HM_IMP.st=null;
  ACCT.sb.from("improve_posted").select("week,item,at,by_player").gte("week",TW_MAX-12).then(({data,error})=>{HM_IMP.t=Date.now();
    if(error){HM_IMP.st=false}else{const P={}, G={}; (data||[]).forEach(r=>{(P[r.week]=P[r.week]||{})[r.item]=1; (G[r.week]=G[r.week]||[]).push(r)}); HM_IMP.st=P; HM_IMP.log=G} hmRedraw()},()=>{HM_IMP.t=Date.now(); HM_IMP.st=false; hmRedraw()})}
function hmImpMark(w,keys){
  if(HM_IMP.st&&typeof HM_IMP.st==="object"){const P=HM_IMP.st; P[w]=P[w]||{}; keys.forEach(k=>P[w][k]=1);
    const G=HM_IMP.log=HM_IMP.log||{}, at=new Date().toISOString(); G[w]=(G[w]||[]).concat(keys.map(item=>({week:w,item,at,by_player:ACCT.claim&&ACCT.claim.player||null})));
    ACCT.sb.from("improve_posted").upsert(keys.map(item=>({week:w,item,by_player:ACCT.claim&&ACCT.claim.player||null})),{onConflict:"week,item",ignoreDuplicates:true})
      .then(({error})=>{if(error)alert("Couldn't save that it was copied: "+error.message)}); return}
  const P=hmImpLocal(); P[w]=P[w]||{}; keys.forEach(k=>P[w][k]=1);
  Object.keys(P).forEach(x=>{if(+x<w-4)delete P[x]}); try{localStorage.setItem(HM_IMP_KEY,JSON.stringify(P))}catch(e){}}
function hmImproveMsgs(w){try{hmImpLoad()}catch(e){console.error(e)} const P=hmImpPosted()[w]||{}, by={};
  hmImprove(w).forEach(x=>(by[x.n]=by[x.n]||[]).push(x));
  const on=x=>`${x.song}${x.path?` (${x.path})`:""}`, up=x=>Math.floor(x.d);   // points up, rounded down to a whole number
  return Object.entries(by).map(([n,xs])=>{const fresh=xs.filter(x=>!P[x.k]), again=fresh.length>0&&fresh.length<xs.length, use=fresh.length?fresh:xs;
    let t;
    if(use.length===1){const x=use[0];
      t=x.first!=null?`${again?"Another big improvement":"Big improvement"} @${n}! From ${x.first}% to ${x.pct}% on ${on(x)} this week, up ${up(x)} points 📈`
        :`${again?"Another big improvement":"Big improvement"} @${n}! ${x.pct}% on ${on(x)}, up ${up(x)} points from your best of ${x.b}% before 📈`}
    else t=`${again?"More big improvements":"Big improvements"} @${n}! ${(L=>L.length>2?L.slice(0,-1).join(", ")+", and "+L[L.length-1]:L.join(", and "))(use.map((x,i)=>{const F=i?"f":"F"; return x.first!=null?`${F}rom ${x.first}% to ${x.pct}% on ${on(x)}${i===use.length-1?" this week":""}, up ${up(x)} points`:`${x.pct}% on ${on(x)}, up ${up(x)} points from your best of ${x.b}% before`}))} 📈`;   // each one worded like a single improvement
    return {n,t,keys:use.map(x=>x.k),done:!fresh.length,top:Math.max(...use.map(x=>x.d)),tag:use.map(x=>`+${up(x)}`).join(", ")+" points"}})
    .sort((a,b)=>a.done-b.done||b.top-a.top||a.n.localeCompare(b.n))}
// milestone medals collected in week w, as encouraging messages: new play streaks and hosting milestones, round numbers
// (every 50 weeks played, every 25 wins on a path), and firsts (the medal's all-time count is all from this week)
function hmMsg(n,tip){const k=tip.split(" · ")[0], all=+((/\((\d+) all time\)/.exec(tip)||[])[1]||0), plus=+((/\+(\d+) this week/.exec(tip)||[])[1]||0), first=all>0&&all===plus;
  let m;
  if((m=/^(\d+)-week play streak medal/.exec(k)))return `Congratulations @${n}, you've reached your first ${m[1]}-week play streak! 🔥`;
  if((m=/^(\d+)-week host medal/.exec(k)))return `Thank you @${n} for hosting ${m[1]} weeks! 🙌 The championship runs on hosts like you.`;
  if((m=/^Played (guitar|bass)/.exec(k))){const wk=+((/· (\d+) weeks \(/.exec(tip)||[])[1]||0); return wk&&wk%50===0?`Congratulations @${n} on ${wk} weeks playing ${m[1]} in the championship! 🎸`:""}
  if((m=/^Gold medal · (\w+)/.exec(tip)))return first?`Congratulations @${n} on your first ${m[1]} win! 🥇`:all%25===0&&all-plus<all-all%25+25&&all-plus<all?`@${n} has now won ${all} ${m[1]} challenges! 🏆`:"";
  if(!first)return "";
  if((m=/^(\w+) perfectionist/.exec(k)))return `Congratulations @${n} on your first 100% ${m[1]==="God"?"on a God challenge":`in ${m[1]}`}! 💯`;
  if(/^Catch ‘em all/.test(k))return `Amazing @${n}: your first Catch 'em all, a score on every challenge of the week! 🎯`;
  if((m=/^(\w+) completionist/.exec(k)))return `Nice one @${n}, you played every ${m[1]} challenge of the week for the first time! ✅`;
  if(/^Harder, Better, Faster, Stronger/.test(k))return `Harder, better, faster, stronger! @${n} beat their own past score on a returning song for the first time. 📈`;
  if(/^Still got it/.test(k))return `@${n} still got it! A first 100% again on a song they'd already perfected. 💪`;
  if((m=/^(\d+)-win week trophy/.exec(k)))return `Congratulations @${n} on your first ${m[1]}-win week! 🏆`;
  if(/^Gold God/.test(k))return `Congratulations @${n} on your first God challenge win! ⚡`;
  return ""}
function hmMilestones(w){const live=w>DATA_WEEK, names=[...new Set(twEntries(w).map(x=>x.n))], out=[];
  names.forEach(n=>{let ms=[]; try{ms=twMedals(n,w,live)}catch(e){}
    ms.forEach(h=>{const tip=(/data-tip="([^"]*)"/.exec(h)||[])[1]||"", t=hmMsg(n,tip.replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,"&")); if(t&&!out.some(x=>x.t===t))out.push({n,what:tip.split(" · ")[0],t})})});
  return out.sort((a,b)=>a.n.localeCompare(b.n))}
// Messages for players marked sent, as rows for the Posted log: one press of Sent saves the message and its parts at the
// same moment, so those show as one row with the message's own text
function hmSentRows(w,msgs){const G=(HM_IMP.log||{})[w]||[], text={}; msgs.forEach(x=>{text[hmSentKey(x.t)]=x.t; text[hmSentOld(x.t)]=text[hmSentOld(x.t)]||x.t; (x.parts||[]).forEach(t=>{text[hmSentKey(t)]=text[hmSentKey(t)]||t; text[hmSentOld(t)]=text[hmSentOld(t)]||t})});
  const by={}; G.filter(r=>/^sent\|/.test(r.item)).forEach(r=>{const k=r.at+"|"+(r.by_player||""); (by[k]=by[k]||[]).push(r)});
  return Object.values(by).map(R=>{const r=R.slice().sort((a,b)=>b.item.length-a.item.length)[0]; return {at:r.at,by:r.by_player,t:text[r.item]||r.item.slice(5)}})}
// joining messages: one player's path variants ("every Lead and Rhythm challenge"), then the same message for several
// players ("Congratulations @A, @B, and @C, ..."). Sent and not-yet-sent ones are joined separately, so a message
// that was sent stays as it was; each joined message keeps its parts (x.parts) for the Sent button.
const andListO=xs=>xs.length<3?andList(xs):xs.slice(0,-1).join(", ")+", and "+xs[xs.length-1];
const HM_PATHJOIN=[[/^Nice one @(.+?), you played every (\w+) challenge of the week for the first time! ✅$/,(n,L)=>`Nice one @${n}, you played every ${andList(L)} challenge of the week for the first time! ✅`],
  [/^Congratulations @(.+?) on your first 100% in (\w+)! 💯$/,(n,L)=>`Congratulations @${n} on your first 100% in ${andList(L)}! 💯`],
  [/^Congratulations @(.+?) on your first (\w+) win! 🥇$/,(n,L)=>`Congratulations @${n} on your first ${andList(L)} wins! 🥇`]];
function hmJoin(items,isSent){const out=[];
  [false,true].forEach(sentNow=>{let L=items.filter(x=>!!isSent(x.t)===sentNow).map(x=>({...x,parts:x.parts||[x.t]}));
    // 1. one player, the same message on several paths or classes
    HM_PATHJOIN.forEach(([re,mk])=>{const by={};
      L.forEach(x=>{const m=re.exec(x.t); if(m&&m[1]===x.n)(by[x.n]=by[x.n]||[]).push([x,m[2]])});
      Object.entries(by).forEach(([n,G])=>{if(G.length<2)return; const first=G[0][0];
        L=L.filter(x=>!G.some(g=>g[0]===x)); L.push({...first,t:mk(n,G.map(g=>g[1])),what:G.map(g=>g[0].what).join(" · "),parts:G.flatMap(g=>g[0].parts)})})});
    // 2. the same message for several players
    const key=x=>x.n&&x.t.split("@"+x.n).length===2?x.t.replace("@"+x.n,"@\u0000"):null, groups={}, rest=[];
    L.forEach(x=>{const k=key(x); if(k==null)rest.push(x); else (groups[k]=groups[k]||[]).push(x)});
    Object.entries(groups).forEach(([k,G])=>{if(G.length<2){rest.push(G[0]); return} G.sort((a,b)=>a.n.localeCompare(b.n,undefined,{sensitivity:"base"}));
      rest.push({...G[0],n:G.map(x=>x.n).join(", "),t:k.replace("@\u0000",andListO(G.map(x=>"@"+x.n))),parts:G.flatMap(x=>x.parts),many:G.length})});
    out.push(...rest)});
  return out.sort((a,b)=>String(a.n).localeCompare(String(b.n),undefined,{sensitivity:"base"}))}
// host medal milestones go to the Admin tab (hostMsgSection); the Host tab gets the players' welcome and milestone messages
const hmIsHost=x=>/host medal/i.test(x.what);
function hostMsgSection(){const ws=hmWeeks(); if(!ws.length)return ""; const w=ACCT.hmWeek&&ws.includes(ACCT.hmWeek)?ACCT.hmWeek:ws[0];
  const M=hmMilestones(w).filter(hmIsHost), row=(t,tag)=>`<li><div class="hmt">${tag?`<span class="hmk">${esc(tag)}</span>`:""}${esc(t)}</div><button type="button" class="btn ghost hmcp" data-hmcopy="${esc(t)}">Copy</button></li>`;
  return `<div class="adm acctsec hmsec hmhost"><h3>Host milestones <select class="hlsel" data-hmweek>${ws.map(x=>`<option value="${x}"${x===w?" selected":""}>Week ${x}</option>`).join("")}</select></h3>
    <p class="dim">Thank-you messages for hosts who reached a host medal, ready to copy.</p>${M.length?`<ul class="hml">${M.map(x=>row(x.t,x.what)).join("")}</ul>`:`<p class="dim">No host medal milestones in Week ${w}.</p>`}</div>`}
// how many messages for the current week aren't sent yet (the badge on Messages for players, the Admin tab and the
// profile button); worked out again only when the week's sent marks change
let HM_N={k:"",n:0};
// (the section is in the Host tab: this week's host and admins)
function hmUnsentN(){try{if(!((isCurHost()||ACCT.admin)&&hostTab()))return 0; const w=hmWeeks()[0]; if(!w)return 0; hmImpLoad(); const P=hmImpPosted()[w]||{}, k=w+"|"+Object.keys(P).length+"|"+(HM_IMP.t||0);
  if(HM_N.k===k)return HM_N.n; const sent=hmSentFn(w,P);
  const J=[...hmJoin(hmWelcome(w),sent),...hmAlso(w,P),...hmUpClass(w,sent),...hmJoin(hmBack(w),sent)];   // (players missing for 4 weeks are in Weekly highlights now)   // (milestones are in Weekly highlights now)
  const n=J.filter(x=>!(x.parts||[x.t]).every(sent)).length;
  HM_N={k,n}; return n}catch(e){return 0}}
const hmBadge=()=>{if(hmImpWait())return ""; const n=hmUnsentN(); return n?`<span class="nbadge nbemo" data-bk="hm" title="${n} message${n===1?"":"s"} for players not sent yet this week">💬</span>`:""};
function hmSection(){const ws=hmWeeks(); if(!ws.length)return ""; const w=ACCT.hmWeek&&ws.includes(ACCT.hmWeek)?ACCT.hmWeek:ws[0];
  const W=hmWelcome(w), B=hmBack(w), M=[], U=hmImproveMsgs(w), P=hmImpPosted()[w]||{};
  // Sent: marks the message as sent, for everyone who posts (saved with the copied improvements, improve_posted.sql)
  const sent=hmSentFn(w,P), sentBtn=(t,parts,done)=>{done=done==null?sent(t):done; return `<button type="button" class="btn ghost hmsentb" data-hmsent="${w}" data-hmt="${esc(t)}"${parts&&parts.length>1?` data-hmparts="${esc(JSON.stringify(parts))}"`:""}${done?" disabled":""}>${done?"Sent ✓":"Sent"}</button>`};
  const Wj=hmJoin(W,sent), Bj=hmJoin(B,sent), Mj=hmJoin(M,sent);
  // a joined message counts as sent once all its parts were (each part is marked when it's sent)
  const row=(t,tag,parts,add)=>{const done=parts?parts.every(sent):sent(t); return `<li${done?' class="hmdone"':""}><div class="hmt">${tag||done?`<span class="hmk">${esc(done?(tag?"Sent · "+tag:"Sent"):tag)}</span>`:""}${esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>")}</div><span class="hmbtns">${add||""}<button type="button" class="btn ghost hmcp" data-hmcopy="${esc(t)}">Copy</button>${sentBtn(t,parts,done)}</span></li>`};
  // Add (Welcome new players): the message's players into PlayersList with their classes, then the week's names formatted
  // (the sheet's script, drandAddNewPlayers_); a player counts as added once they're in the player list or were added here
  const WT=Object.fromEntries(W.map(x=>[x.t,x])), inList=n=>!!PLAYERS.find(p=>p[0].toLowerCase()===n.toLowerCase())||HM_ADD.done.has(n.toLowerCase());
  const who=x=>(x.parts||[x.t]).map(t=>WT[t]).filter(y=>y&&y.c), addBtn=x=>{const P=who(x); if(!P.length||!hostRunOk())return ""; const todo=P.filter(y=>!inList(y.n));
    return todo.length?`<button type="button" class="btn ghost hmaddb" data-hmadd="${w}" data-hmwho="${esc(JSON.stringify(todo.map(y=>({n:y.n,c:y.c}))))}" title="Add ${esc(andList(todo.map(y=>y.n)))} to PlayersList with ${todo.length===1?"this class":"these classes"}, then format the player names in Week ${w}"${HM_ADD.busy?" disabled":""}>Add</button>`:`<button type="button" class="btn ghost hmaddb" disabled title="In PlayersList">Added ✓</button>`};
  const allNew=W.filter(y=>y.c&&!inList(y.n)), allMsgs=[...Wj,...hmAlso(w,P),...hmUpClass(w,sent),...Bj], unsentKeys=allMsgs.filter(x=>!(x.parts||[x.t]).every(sent)).flatMap(x=>[x.t,...(x.parts||[])]);
  const nU=hmUnsentN();
  return `<div class="acctsec hmsec"><h3>Messages for players${nU?`<span class="nbadge tybadge" title="${nU} message${nU===1?"":"s"} not sent yet in Week ${ws[0]}">${nU}</span>`:""} <select class="hlsel" data-hmweek>${ws.map(x=>`<option value="${x}"${x===w?" selected":""}>Week ${x}</option>`).join("")}</select></h3>
    <p class="dim">Ready to copy into a forum reply or message.${w>DATA_WEEK?" This week is still running, so medals can still change.":""}</p>
    <h4>👋 Welcome new players</h4>${W.length?`<ul class="hml">${Wj.map(x=>row(x.t,x.many?`${x.many} players`:"",x.parts,addBtn(x))).join("")}</ul>`:`<p class="dim">No new players in Week ${w}.</p>`}${(()=>{const A=hmAlso(w,P); if(!A.length)return "";
      return `<h4>➕ Placed on another path</h4><ul class="hml">${A.map(x=>{const cl=hmPlCls(x.n)||"", todo=x.nw.filter(pi=>!/[BIAM]/.test(cl[pi]||"")&&HM_ADD.cls[x.n.toLowerCase()+"|"+pi]!==x.c[pi]);
        const ad=hostRunOk()?(todo.length?`<button type="button" class="btn ghost hmaddb" data-hmalso="${w}" data-hmwho="${esc(JSON.stringify({n:x.n,p:todo.map(pi=>[pi,x.c[pi]])}))}"${HM_ADD.busy?" disabled":""} title="Set ${esc(x.n)}'s ${esc(andList(todo.map(pi=>`${PATHS[pi]} class to ${TIER_NAME[x.c[pi]]}`)))} in PlayersList (only if it's still blank), then format the player names in Week ${w}">Add</button>`:`<button type="button" class="btn ghost hmaddb" disabled title="In PlayersList">Added ✓</button>`):"";
        return row(x.t,"",null,ad)}).join("")}</ul>`})()}${hmNewLog()}
    ${(()=>{const U=hmUpClass(w,sent); if(!U.length)return ""; return `<h4>⬆️ Change starting class?</h4><ul class="hml">${U.map(x=>{const done=x.changed||HM_ADD.cls[x.n.toLowerCase()+"|"+x.pi]===x.L;
      const ch=hostRunOk()?`<button type="button" class="btn ghost hmaddb" data-hmcls="${w}" data-hmwho="${esc(JSON.stringify({n:x.n,pi:x.pi,L:x.L,cur:x.cur}))}"${done||HM_ADD.busy?" disabled":""} title="${done?"Changed in PlayersList":`Change ${esc(x.n)}'s ${PATHS[x.pi]} class in PlayersList from ${TIER_NAME[x.cur]} to ${TIER_NAME[x.L]}, then format the player names in Week ${w}`}">${done?"Changed ✓":"Change"}</button>`:"";
      return row(x.t,`${PATHS[x.pi]}: ${TIER_NAME[x.cur]} → ${TIER_NAME[x.L]}`,null,ch)}).join("")}</ul>`})()}
    <h4>🔁 Welcome back</h4>${B.length?`<ul class="hml">${Bj.map(x=>row(x.t,`${x.away} weeks away${x.many?` · ${x.many} players`:""}`,x.parts)).join("")}</ul>`:`<p class="dim">Nobody back from a break in Week ${w}.</p>`}
    ${allMsgs.length?`<div class="hmall">${allNew.length&&hostRunOk()?`<button type="button" class="btn ghost" data-hmadd="${w}" data-hmwho="${esc(JSON.stringify(allNew.map(y=>({n:y.n,c:y.c}))))}"${HM_ADD.busy?" disabled":""}>Add all</button>`:""}<button type="button" class="btn ghost" data-hmcopy="${esc(allMsgs.map(x=>x.t).join("\n\n"))}">Copy all</button><button type="button" class="btn ghost" data-hmsentall="${w}" data-hmkeys="${esc(JSON.stringify(unsentKeys))}"${unsentKeys.length?"":" disabled"}>${unsentKeys.length?"Sent all":"All sent ✓"}</button></div>`:""}
    ${HM_ADD.res?`<p class="${HM_ADD.res.ok?"fetchok":"fetcherr"} hmaddres">${esc(HM_ADD.res.msg)}</p>`:""}</div>`}
// every player's first week, newest first, folded under Welcome new players
var HM_LOG=false;
function hmNewLog(){const by={}; PLAYERS.forEach(p=>{const w=+p[1]; if(w>0)(by[w]=by[w]||[]).push(p[0])}); const ws=Object.keys(by).map(Number).sort((a,b)=>b-a); if(!ws.length)return "";
  return `<details class="hmlog"${HM_LOG?" open":""}><summary>All new players (${PLAYERS.filter(p=>+p[1]>0).length})${(()=>{const m=PLAYERS.filter(p=>PL_MISS.has(p[0].toLowerCase())&&!HM_ADD.done.has(p[0].toLowerCase())).length; return m?` <span class="plmiss">· ${m} not in PlayersList</span>`:""})()}</summary><ul>${ws.map(w=>`<li><b>Week ${w}</b>${WEEKS[w-1]?` <span class="dim">${fmt(WEEKS[w-1][1])}</span>`:""} · ${by[w].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"})).map(n=>{const miss=PL_MISS.has(n.toLowerCase())&&!HM_ADD.done.has(n.toLowerCase()); return `<span class="nm${miss?" plmiss":""}" data-player="${esc(n)}"${miss?` title="Not in PlayersList"`:""}>${esc(n)}</span>`}).join(", ")}</li>`).join("")}</ul></details>`}
document.addEventListener("toggle",e=>{if(e.target.classList&&e.target.classList.contains("hmlog"))HM_LOG=e.target.open},true);
// Add / Add all: one request to the sheet's script at a time
var HM_ADD={busy:false,res:null,done:new Set(),cls:{}};
// Add (Placed on another path): each new path's class in PlayersList, only where it's still blank
document.addEventListener("click",async e=>{const b=e.target.closest("[data-hmalso]"); if(!b||b.disabled||HM_ADD.busy||!hostRunOk())return; let x=null; try{x=JSON.parse(b.dataset.hmwho)}catch(err){} if(!x||!x.p.length)return; const w=+b.dataset.hmalso;
  if(!confirm(`Set ${x.n}'s ${andList(x.p.map(([pi,L])=>`${PATHS[pi]} class to ${TIER_NAME[L]}`))} in PlayersList (only if it's still blank), then format the player names in Week ${w}?`))return;
  HM_ADD.busy=true; HM_ADD.res=null; hmRedraw(); const ok=[], bad=[];
  for(const [pi,L] of x.p){const r=await hostRunCall("setclass",undefined,{week:w,player:x.n,path:pi,cls:L,blank:true}); try{runLogSave("setclass",r)}catch(z){} if(r&&r.ok){ok.push(`${TIER_NAME[L]} ${PATHS[pi]}`); HM_ADD.cls[x.n.toLowerCase()+"|"+pi]=L} else {bad.push(r&&/Unknown request/.test(r.error||"")?"The sheet's script needs the updated drandTools.gs for this.":(r&&r.error)||`${PATHS[pi]} wasn't set.`); break}}
  HM_ADD.busy=false; HM_ADD.res=bad.length?{ok:false,msg:(ok.length?`${x.n} is now ${andList(ok)} in PlayersList. `:"")+bad.join(" ")}:{ok:true,msg:`${x.n} is now ${andList(ok)} in PlayersList. The website updates in a few minutes.`}; hmRedraw()});
// Change (Change starting class?): that path's class in PlayersList, then the week's names formatted (drandSetClass_)
document.addEventListener("click",async e=>{const b=e.target.closest("[data-hmcls]"); if(!b||b.disabled||HM_ADD.busy||!hostRunOk())return; let x=null; try{x=JSON.parse(b.dataset.hmwho)}catch(err){} if(!x)return; const w=+b.dataset.hmcls;
  if(!confirm(`Change ${x.n}'s ${PATHS[x.pi]} class in PlayersList from ${TIER_NAME[x.cur]} to ${TIER_NAME[x.L]}, then format the player names in Week ${w}?`))return;
  HM_ADD.busy=true; HM_ADD.res=null; hmRedraw();
  const r=await hostRunCall("setclass",undefined,{week:w,player:x.n,path:x.pi,cls:x.L,from:x.cur}); try{runLogSave("setclass",r)}catch(z){}
  HM_ADD.busy=false;
  if(r&&r.ok){HM_ADD.cls[x.n.toLowerCase()+"|"+x.pi]=x.L; try{hmImpMark(w,[`upcls|${x.n}|${x.pi}|${x.cur}|${x.L}`])}catch(err){}   // kept listed (Changed ✓) and in the Posted log
    HM_ADD.res={ok:true,msg:`${r.player}'s ${PATHS[x.pi]} class is now ${TIER_NAME[x.L]} in PlayersList${r.formatted?` and Week ${r.week} is formatted`:""}.${r.site?" The website updates in a few minutes.":""}`}}
  else HM_ADD.res={ok:false,msg:r&&/Unknown request/.test(r.error||"")?"The sheet's script needs the updated drandTools.gs for this.":(r&&r.error)||"It wasn't changed."};
  hmRedraw()});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-hmadd]"); if(!b||b.disabled||HM_ADD.busy||!hostRunOk())return; let P=[]; try{P=JSON.parse(b.dataset.hmwho||"[]")}catch(x){} if(!P.length)return;
  const w=+b.dataset.hmadd, cl=c=>[0,1,2].filter(pi=>c[pi]).map(pi=>`${PATHS[pi]} ${TIER_NAME[c[pi]]}`).join(", ");
  if(!confirm(`Add to PlayersList, then format the player names in Week ${w}?\n\n${P.map(y=>`${y.n}: ${cl(y.c)}`).join("\n")}`))return;
  HM_ADD.busy=true; HM_ADD.res=null; hmRedraw();
  const r=await hostRunCall("players",undefined,{week:w,players:P}); try{runLogSave("players",r)}catch(x){}
  HM_ADD.busy=false;
  if(r&&r.ok){(r.added||[]).concat(r.already||[]).forEach(n=>HM_ADD.done.add(n.toLowerCase()));
    HM_ADD.res={ok:true,msg:`${r.added&&r.added.length?`Added ${andList(r.added)} to PlayersList`:"Nobody new to add"}${r.already&&r.already.length?` (${andList(r.already)} already there)`:""}${r.formatted?` and formatted Week ${r.week}`:""}.${r.site?" The website updates in a few minutes.":""}`}}
  else HM_ADD.res={ok:false,msg:r&&/Unknown request/.test(r.error||"")?"The sheet's script needs the updated drandTools.gs for this.":(r&&r.error)||"It wasn't added."};
  hmRedraw()});
document.addEventListener("click",e=>{const b=e.target.closest("[data-hmsentall]"); if(!b||b.disabled)return; let K=[]; try{K=JSON.parse(b.dataset.hmkeys||"[]")}catch(x){} if(!K.length)return;
  hmImpMark(+b.dataset.hmsentall,[...new Set(K)].map(hmSentKey)); hmRedraw()});
// Posted log (Admin tab)
function postLogSection(){try{hmImpLoad()}catch(e){}
  return `<div class="adm acctsec postlogs"><h3>Posted log</h3>${HM_IMP.st===false?`<p class="dim">Not set up yet: run build/supabase/improve_posted.sql in Supabase.</p>`:hlPostLog()}</div>`}
document.addEventListener("change",e=>{const s=e.target.closest("[data-hmweek]"); if(!s)return; ACCT.hmWeek=+s.value; const el=document.querySelector(".acctdlg .hmsec:not(.hmhost)"); if(el)el.outerHTML=hmSection(); const eh=document.querySelector(".acctdlg .hmhost"); if(eh)eh.outerHTML=hostMsgSection()});
// copied for the forum: real bold (the forum's editor takes **…** as plain text), each line its own paragraph so the editor
// turns each @name into a tag; the plain-text copy has the ** taken out
function hmClip(t){const plain=t.replace(/\*\*(.+?)\*\*/g,"$1");
  try{if(window.ClipboardItem&&navigator.clipboard.write){const html=t.split(/\n/).map(x=>`<p>${x?esc(x).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>"):"<br>"}</p>`).join("");
    return navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([html],{type:"text/html"}),"text/plain":new Blob([plain],{type:"text/plain"})})]).catch(()=>navigator.clipboard.writeText(plain))}}catch(e){}
  return navigator.clipboard.writeText(plain)}
document.addEventListener("click",e=>{const b=e.target.closest("[data-hmcopy]"); if(!b)return; const lab=b.dataset.lab||(b.dataset.lab=b.textContent); try{hmClip(b.dataset.hmcopy).then(()=>{b.textContent="Copied ✓";
  const im=b.dataset.hmimp; if(im){const i=im.indexOf("|"); hmImpMark(+im.slice(0,i),JSON.parse(im.slice(i+1)))}   // a big improvement: remembered, so the next one is new
  setTimeout(()=>{b.textContent=lab; if(im)hmRedraw()},1500)})}catch(err){}});
// ---------- week close countdown (set in the Host tab by the next week's host, who closes the week, or an admin; week_close.sql) ----------
var WCLOSE={}, WCLOSE_ON=false;   // WCLOSE_ON: loaded from the database (so the ⏰ badge waits for it)
async function closeLoad(){if(!ACCT.sb)return; try{const {data,error}=await ACCT.sb.from("week_close").select("week,ends_at,set_by").gte("week",TW_MAX-1); if(error)return;
  WCLOSE={}; WCLOSE_ON=true; (data||[]).forEach(r=>WCLOSE[r.week]=r); try{acctBtn()}catch(e){} renderThisWeek(); if(typeof sbRender==="function")sbRender(); if($("acct").open&&(ACCT.tab==="host"||ACCT.tab==="admin"))acctDraw()}catch(e){}}
function closeFor(w){const r=typeof WCLOSE!=="undefined"&&WCLOSE?WCLOSE[w]:null; return r&&r.ends_at?r:null}
function cdText(ms){if(ms<=0)return "closing any moment"; const m=Math.floor(ms/6e4), d=Math.floor(m/1440), h=Math.floor(m%1440/60), mm=m%60;
  return "closes in "+(d?`${d}d ${h}h`:h?`${h}h ${mm}m`:`${mm}m`)}
function cdChip(w){const r=closeFor(w); if(!r)return ""; const t=new Date(r.ends_at);
  return `<span class="cdown" data-cd="${esc(r.ends_at)}" data-tip="${esc(`Week ${w} closes ${t.toLocaleString(undefined,{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})} your time${r.set_by?` · set by ${r.set_by}`:""}`)}">⏱ <span class="cdt">${cdText(t-Date.now())}</span></span>`}
setInterval(()=>document.querySelectorAll("[data-cd] .cdt").forEach(el=>{el.textContent=cdText(new Date(el.parentNode.dataset.cd)-Date.now())}),30000);
// ---------- Week links: the forum post and the scoreboard sheet ----------
// The link to each week's forum post and scoreboard sheet: This Week shows "Open forum post" and "Open scoreboard
// sheet" under Open scoreboard for the week shown. The current week's host sets them in the Host tab (an admin too,
// for any week they pick).
const WLINK={post:{table:"week_posts",title:"Forum post",what:"forum post",bar:"twforumbar",btn:"twforum"},
             sheet:{table:"week_sheets",title:"Scoreboard sheet",what:"scoreboard sheet",bar:"twsheetbar",btn:"twsheet"}};
var WPOSTS={}, WSHEETS={}, WL_LOADED=false;
const wlData=k=>k==="post"?WPOSTS:WSHEETS;
async function postsLoad(){if(!ACCT.sb)return;
  await Promise.all(Object.entries(WLINK).map(async([k,L])=>{try{const {data,error}=await ACCT.sb.from(L.table).select("week,url,set_by"); if(error)return;
    const o={}; (data||[]).forEach(r=>{if(/^https?:\/\//i.test(r.url||""))o[r.week]=r}); if(k==="post")WPOSTS=o; else WSHEETS=o}catch(e){}}));
  WL_LOADED=true; forumBar(); sbYwShow(); try{renderSbEmpty(); acctBtn(); hmRedraw()}catch(e){} if($("acct").open&&(ACCT.tab==="host"||ACCT.tab==="admin"))acctDraw()}
// 🔗 for the host and admins: the week's forum post or scoreboard sheet link hasn't been added yet (once the links have loaded):
// the current week (its host and admins) and the upcoming week once its songs are on the scoreboard sheet (its host and admins)
const lkWeeks=()=>[TW_MAX].concat(TW_NEXT?[TW_NEXT]:[]).filter(w=>{try{return acctOn()&&(ACCT.admin||canTune(w))}catch(e){return false}});
function lkMissingW(){try{if(!WL_LOADED)return []; return lkWeeks().flatMap(w=>Object.keys(WLINK).filter(k=>!wlData(k)[w]).map(k=>({k,w})))}catch(e){return []}}
function lkMissing(){return [...new Set(lkMissingW().map(m=>m.k))]}
const lkBadge=()=>{const M=lkMissingW(); return M.length?`<span class="nbadge nbemo" data-bk="lk" title="Links to add (Host tab): ${[...new Set(M.map(m=>m.w))].map(w=>`Week ${w}: ${M.filter(m=>m.w===w).map(m=>WLINK[m.k].what).join(" and ")}`).join(" · ")}">🔗</span>`:""};
function forumBar(){try{const w=typeof twWeek!=="undefined"?twWeek:TW_MAX;
  Object.entries(WLINK).forEach(([k,L])=>{const r=wlData(k)[w], bar=$(L.bar); if(!bar)return; bar.hidden=!r; if(r)$(L.btn).href=r.url})}catch(e){}
  // Play here (top of the page) opens the current week's forum post once it's added, otherwise the championship forum
  try{const ph=document.querySelector("a.playhere"), r=WPOSTS[TW_MAX]; if(ph){ph.dataset.forum=ph.dataset.forum||ph.href; ph.dataset.title=ph.dataset.title||ph.title;
    ph.href=r?r.url:ph.dataset.forum; ph.title=r?`Opens this week's forum post (Week ${TW_MAX}) on CustomsForge, where the songs are posted and scores are submitted`:ph.dataset.title}}catch(e){}}
{const _rtw=renderThisWeek; renderThisWeek=function(){const r=_rtw.apply(this,arguments); forumBar(); return r}}
function linkSection(k){const L=WLINK[k], D=wlData(k), adm=!!ACCT.admin, mine=lkWeeks(); if(!adm&&!mine.length)return "";
  // the week it opens on: the one picked (admins any week, a host the weeks they host), else one of theirs still missing this link
  const sel=ACCT.linkW&&ACCT.linkW[k], miss=mine.filter(x=>!D[x]), w=sel&&(adm||mine.includes(sel))?sel:miss[0]||mine[mine.length-1]||TW_MAX, r=D[w];
  const weeks=Object.keys(SB.weeks).map(Number).concat([TW_MAX]).filter((x,i,a)=>a.indexOf(x)===i).sort((a,b)=>b-a);
  return `<div class="acctsec postsec"><h3>${L.title}${lkMissing().includes(k)?`<span class="nbadge nbemo" title="${lkMissingW().filter(m=>m.k===k).map(m=>`Week ${m.w}'s`).join(" and ")} ${L.what} link isn't added yet">🔗</span>`:""}</h3>
    ${!adm&&mine.length>1?`<div class="row">${mine.map(x=>`<button type="button" class="btn ${x===w?"":"ghost "}small" data-linkwk="${k}|${x}">Week ${x}${D[x]?" ✓":""}</button>`).join(" ")}</div>`:""}
    ${adm?`<div class="row"><label class="dim" for="linkw-${k}" style="align-self:center;margin-right:6px">Week</label><div class="wkdd" data-wkdd="${k}"><button type="button" class="wkdd-b" id="linkw-${k}" aria-haspopup="listbox" aria-expanded="false">Week ${w}${D[w]?" ✓":""}<span aria-hidden="true">▾</span></button><ul class="wkdd-l" role="listbox" hidden>${weeks.map(x=>`<li role="option" data-wkopt="${x}" aria-selected="${x===w}">Week ${x}${D[x]?" ✓":""}</li>`).join("")}</ul></div></div>`:""}
    <p class="dim">The link to Week ${w}'s ${L.what}${r?`: <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.url)}</a>${r.set_by?` (added by ${esc(r.set_by)})`:""}`:". Not added yet."}</p>
    <div class="row"><input type="url" id="linkurl-${k}" placeholder="https://" value="${r?esc(r.url):""}" style="flex:1;min-width:0"><button type="button" class="btn" data-linkset="${k}|${w}">Save</button>${r?`<button type="button" class="btn ghost" data-linkclear="${k}|${w}">Clear</button>`:""}</div></div>`}
function postSection(){return linkSection("post")+linkSection("sheet")}
// the week list: it opens scrolled to the week it's on, with that week at the top (newer weeks are a scroll up)
document.addEventListener("click",e=>{const dd=e.target.closest(".wkdd"), o=e.target.closest("[data-wkopt]");
  if(o&&dd){ACCT.linkW=Object.assign(ACCT.linkW||{},{[dd.dataset.wkdd]:+o.dataset.wkopt}); acctDraw(); return}
  document.querySelectorAll(".wkdd-l:not([hidden])").forEach(l=>{if(!dd||l.parentNode!==dd||!e.target.closest(".wkdd-b")){l.hidden=true; l.previousElementSibling.setAttribute("aria-expanded","false")}});
  const b=e.target.closest(".wkdd-b"); if(!b)return; const l=b.nextElementSibling, open=b.getAttribute("aria-expanded")==="true";
  l.hidden=open; b.setAttribute("aria-expanded",String(!open));
  if(!open){const s=l.querySelector('[aria-selected="true"]'); if(s)l.scrollTop=s.offsetTop-4}});
document.addEventListener("click",e=>{const b=e.target.closest("[data-linkwk]"); if(!b)return; const [k,x]=b.dataset.linkwk.split("|"); ACCT.linkW=Object.assign(ACCT.linkW||{},{[k]:+x}); acctDraw()});
document.addEventListener("keydown",e=>{if(e.key!=="Escape")return; const l=document.querySelector(".wkdd-l:not([hidden])"); if(l){l.hidden=true; l.previousElementSibling.setAttribute("aria-expanded","false"); e.stopPropagation(); e.preventDefault()}},true);
document.addEventListener("click",async e=>{const s=e.target.closest("[data-linkset]"), c=e.target.closest("[data-linkclear]"); if(!s&&!c)return;
  const [k,ws]=(s?s.dataset.linkset:c.dataset.linkclear).split("|"), w=+ws, L=WLINK[k]; if(!L)return;
  if(!ACCT.admin&&!(canTune(w)&&(w===TW_MAX||w===TW_NEXT))){alert(`Only that week's host or an admin can add the ${L.what}.`);return}
  if(s){const v=($("linkurl-"+k).value||"").trim(); if(!/^https?:\/\/\S+$/i.test(v)){alert(`Paste the ${L.what}'s full address (starting with https://).`);return}
    const {error}=await ACCT.sb.from(L.table).upsert({week:w,url:v,set_by:ACCT.claim&&ACCT.claim.player||null,updated_at:new Date().toISOString()},{onConflict:"week"}); if(error){alert("Couldn't save it: "+error.message);return}}
  else{const {error}=await ACCT.sb.from(L.table).delete().eq("week",w); if(error){alert("Couldn't clear it: "+error.message);return}}
  await postsLoad()});
// Host tab: set or clear the countdown for the current week
// a time in Central European time, for the countdown box: "Sat 9:00 PM CET" (CEST in summer)
function cetTxt(t){try{const z=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Berlin",timeZoneName:"short"}).formatToParts(t).find(x=>x.type==="timeZoneName").value;
  return t.toLocaleString(undefined,{timeZone:"Europe/Berlin",weekday:"short",hour:"numeric",minute:"2-digit"})+" "+(/^(CET|CEST)$/.test(z)?z:"CET")}catch(e){return ""}}
// next week's host (who closes this week) and admins: a ⏰ badge on Saturdays (the day a week closes) until the week close countdown is set
// (only the Saturday the week closes: not the Saturday a week has just started, when its close is still a week away)
function cdDue(){try{if(!acctOn()||new Date().getDay()!==6||nyAt(weekAt(TW_MAX)[1])-Date.now()>36*36e5)return false; if(ACCT.admin)return WCLOSE_ON&&!closeFor(TW_MAX); if(!ACCT.claim||ACCT.claim.status!=="approved")return false; const w=TW_MAX, r=WEEKS.find(x=>x[0]===w+1), h=(r&&r[2])||(ACCT.hostSign&&ACCT.hostSign[w+1]&&ACCT.hostSign[w+1].player)||"";
  return WCLOSE_ON&&!!h&&String(h).toLowerCase()===ACCT.claim.player.toLowerCase()&&!closeFor(w)}catch(e){return false}}
const cdBadge=()=>cdDue()?`<span class="nbadge nbemo" data-bk="cd" title="${ACCT.admin?"The countdown isn't set yet":"You host next week"}: set when Week ${TW_MAX} closes (Week close countdown, Host tab)">⏰</span>`:"";
function closeSection(){const w=TW_MAX, r=closeFor(w), def=nyAt(weekAt(w)[1]), t=r?new Date(r.ends_at):new Date(def);
  if(!canTune(w+1))return "";   // shown only to the next week's host (who closes the week) and admins, who can set it
  const loc=new Date(t.getTime()-t.getTimezoneOffset()*6e4).toISOString().slice(0,16);
  return `<div class="acctsec cdsec"><h3>Week close countdown${cdBadge()}</h3><p class="dim">Set when Week ${w} closes, in your own time. This Week and the Scoreboard then show a countdown so players know how long they have. ${r?`Now set to <b>${esc(t.toLocaleString(undefined,{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}))}</b> (${esc(cetTxt(t))})${r.set_by?` by ${esc(r.set_by)}`:""}.`:"Not set yet."}</p>
    <div class="row"><input type="datetime-local" id="cdwhen" value="${loc}"><span class="dim" id="cdcet" style="margin:0 6px;white-space:nowrap;align-self:center">(${esc(cetTxt(t))})</span><button type="button" class="btn" data-cdset="${w}">${r?"Update":"Start countdown"}</button>${r?`<button type="button" class="btn ghost" data-cdclear="${w}">Clear</button>`:""}</div></div>`}
document.addEventListener("input",e=>{if(e.target.id!=="cdwhen")return; const t=new Date(e.target.value), o=$("cdcet"); if(o)o.textContent=isNaN(t)?"":`(${cetTxt(t)})`});
document.addEventListener("click",async e=>{const s=e.target.closest("[data-cdset]"), c=e.target.closest("[data-cdclear]"); if(!s&&!c)return;
  if(!canTune(+(s||c).dataset[s?"cdset":"cdclear"]+1)){alert("Only the next week's host or an admin can set the countdown.");return}
  if(s){const v=$("cdwhen").value; if(!v){alert("Pick a date and time first.");return} const at=new Date(v); if(isNaN(at)){alert("That date doesn't look right.");return}
    const {error}=await ACCT.sb.from("week_close").upsert({week:+s.dataset.cdset,ends_at:at.toISOString(),set_by:ACCT.claim&&ACCT.claim.player||null,updated_at:new Date().toISOString()},{onConflict:"week"}); if(error){alert("Couldn't save it: "+error.message);return}}
  else{const {error}=await ACCT.sb.from("week_close").delete().eq("week",+c.dataset.cdclear); if(error){alert("Couldn't clear it: "+error.message);return}}
  await closeLoad()});
// admin sign-up list: hosts by latest week hosted (most recently active first), then other players A–Z
// an upcoming week the schedule sheet already names a host for: shown like a sign-up (SIGNED UP, and ✕ for them or an admin)
function hostBooked(w){
  const on=typeof ACCT!=="undefined"&&ACCT&&acctOn();
  const mine=on&&ACCT.claim&&ACCT.claim.status==="approved"&&ACCT.claim.player.toLowerCase()===w[2].toLowerCase();
  return `<span class="who" data-name="${esc(w[2])}">${esc(w[2])}</span> <span class="pill signed" data-tip="${esc(w[2])} is booked to host this week in the schedule sheet.">SIGNED UP</span>${on&&mine?` <button type="button" class="hostx" data-hostsheet="${w[0]}" title="${mine?"Withdraw":"Remove this host"}">✕</button>`:""}`;
}
// ✕ on a week booked in the schedule sheet: the site can't change the sheet, so say who to ask (and drop any site sign-up)
document.addEventListener("click",async e=>{const x=e.target.closest("[data-hostsheet]"); if(!x)return; e.stopPropagation();
  const wk=+x.dataset.hostsheet, w=weekAt(curIdx+(wk-WEEKS[curIdx][0]));
  if(ACCT.hostSign[wk]&&ACCT.hostSign[wk].player.toLowerCase()===String(w[2]).toLowerCase()){if(!confirm(`Withdraw ${w[2]} from hosting Week ${wk}? It's taken off the website and the schedule sheet.`))return;
    const p=ACCT.hostSign[wk].player, {error}=await ACCT.sb.from("host_signups").delete().eq("week",wk); if(error){alert("Couldn't remove it: "+error.message);return} await hostLoad(); if($("acct").open)acctDraw(); hostSchedSync(wk,p); return}
  // booked only in the sheet: that host or an admin can take it off (the sheet's script clears the cell)
  const mine=ACCT.claim&&ACCT.claim.status==="approved"&&String(w[2]).toLowerCase()===ACCT.claim.player.toLowerCase();
  if(!(mine||ACCT.admin))return;
  if(!confirm(mine?`Withdraw from hosting Week ${wk} (${fmtShort(w[1])})? You're taken off the schedule sheet.`:`Remove ${w[2]} from hosting Week ${wk} (${fmtShort(w[1])})? They're taken off the schedule sheet.`))return;
  if(!FETCH_URL){alert("The schedule sheet can't be changed from here. Remove it in the sheet.");return}
  const r=await hostRunCall("schedule",undefined,{week:wk,player:String(w[2])});
  alert(r&&r.ok?(r.did==="cleared"?`Done. Week ${wk} is open again once the website next updates (a few minutes).`:`Week ${wk} in the schedule sheet doesn't have ${w[2]} any more, so nothing was changed.`):`The schedule sheet wasn't changed: ${r&&r.error||"no answer from the sheet"}`);
},true);
function hostOptions(){
  const hs=hostList.slice().sort((a,b)=>b.last-a.last||b.n-a.n), seen=new Set(hs.map(h=>h.name.toLowerCase()));
  const rest=PLAYERS.map(p=>p[0]).filter(n=>!seen.has(n.toLowerCase())).sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"}));
  return `<optgroup label="Hosts · most recently active first">${hs.map(h=>`<option value="${esc(h.name)}">${esc(h.name)} · last hosted wk ${h.last}</option>`).join("")}</optgroup><optgroup label="Other players">${rest.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join("")}</optgroup>`;
}
// what shows for a week the sheet has no host for: a sign-up, a sign-up button, or "HOST NEEDED"
function hostSlot(w,i,label,adm){
  label=label||"HOST NEEDED"; adm=!!adm&&ACCT.admin; // admin powers only inside the Admin tab
  const on=typeof ACCT!=="undefined"&&ACCT&&acctOn(), s=on?ACCT.hostSign[w[0]]:null;
  if(s){const mine=ACCT.claim&&ACCT.claim.status==="approved"&&s.player===ACCT.claim.player;
    return `<span class="who" data-name="${esc(s.player)}">${esc(s.player)}</span> <span class="pill signed" data-tip="${esc(s.player)} signed up to host this week. It goes into the schedule sheet straight away and shows here after the next website update.">SIGNED UP</span>${mine||adm?` <button type="button" class="hostx" data-hostdrop="${w[0]}" title="${mine?"Withdraw your sign-up":"Remove this sign-up"}">✕</button>`:""}`}
  if(!on||i>hostAhead())return `<span class="pill open" data-tip="${esc(hostWarnHelp())}">${label}</span>`;
  if(adm)return `<span class="pill open hostbtn" data-tip="Sign someone up to host Week ${w[0]}">${label} · SIGN UP<select data-hostpick="${w[0]}" aria-label="Sign someone up to host Week ${w[0]}"><option value="">Sign up a host…</option>${hostOptions()}</select></span>`;
  if(hostVerified())return `<button type="button" class="pill open hostbtn" data-hostsign="${w[0]}" data-tip="Sign up to host Week ${w[0]}">${label} · SIGN UP</button>`;
  return `<span class="pill open" data-tip="${esc(hostWarnHelp())}">${label}</span>`;
}
async function hostAct(week,player,drop){
  const w=WEEKS.concat().find(x=>x[0]===week)||weekAt(curIdx+(week-WEEKS[curIdx][0])), when=`Week ${week} (${fmtShort(w[1])})`;
  if(drop){const S=ACCT.hostSign[week], mine=S&&ACCT.claim&&ACCT.claim.status==="approved"&&S.player===ACCT.claim.player;
    if(!S||!(mine||ACCT.admin))return;   // only that host or an admin
    if(!confirm(mine?`Withdraw from hosting ${when}? You're taken off the website and the schedule sheet.`:`Remove ${S.player} from hosting ${when}? They're taken off the website and the schedule sheet.`))return;
    const {error}=await ACCT.sb.from("host_signups").delete().eq("week",week); if(error){alert("Couldn't remove it: "+error.message);return}}
  else{if(!confirm(`Sign ${player===ACCT.claim?.player?"yourself":player} up to host ${when}?`))return;
    const {error}=await ACCT.sb.from("host_signups").insert({week,player,user_id:ACCT.user.id});
    if(error){alert(/duplicate|unique/i.test(error.message)?"Someone just signed up for that week.":"Couldn't sign up: "+error.message); await hostLoad(); if($("acct").open)acctDraw(); return}}
  const who=drop?(ACCT.hostSign[week]||{}).player:player;
  await hostLoad(); if($("acct").open)acctDraw();
  hostSchedSync(week,who);
}
// copy a sign-up (or a withdrawal) to the Schedule sheet, through the sheet's script; the site shows it after its next update
async function hostSchedSync(week,player){if(!FETCH_URL||!player)return;
  const r=await hostRunCall("schedule",undefined,{week,player});
  if(!r||!r.ok)alert(`The sign-up is saved on the website, but the Schedule sheet wasn't changed: ${r&&r.error||"no answer from the sheet"}`)}
document.addEventListener("click",e=>{
  const a=e.target.closest("[data-hostsign]"); if(a&&ACCT.claim){e.stopPropagation();hostAct(+a.dataset.hostsign,ACCT.claim.player);return}
  const d=e.target.closest("[data-hostdrop]"); if(d){e.stopPropagation();hostAct(+d.dataset.hostdrop,null,true)}
},true);
document.addEventListener("change",e=>{const s=e.target.closest("select[data-hostpick]"); if(!s||!s.value)return; const v=s.value; s.value=""; hostAct(+s.dataset.hostpick,v)});
// the Hosting section in Your account, and Host sign-ups in Admin
// a week's holidays as small tags (same as on This Week and the week log)
const hostHol=w=>{if(!w)return ""; const a=w[3]?w[3].split(/,\s*/).map(h=>`<span class="pill hol">${holEmoji(h)}${esc(holName(h))}</span>`).join(""):"", b=holEarlyPills(w); return a||b?`<span class="hhol">${a}${b}</span>`:""};
function hostSection(admin){
  const open=hostOpenWeeks();
  if(admin){
    // site sign-ups, plus upcoming weeks already booked in the schedule sheet
    const all=Object.values(ACCT.hostSign).map(s=>({...s})), have=new Set(all.map(s=>s.week));
    for(let i=1;i<=hostAhead();i++){const w=weekAt(curIdx+i); if(w[2]&&w[2]!==LOST&&!have.has(w[0]))all.push({week:w[0],player:w[2],sheet:true})}
    all.sort((a,b)=>a.week-b.week);
    return `<div class="acctsec hostsec"><h3>Host sign-ups</h3><div class="row"><a class="btn ghost" href="${SCHED_URL}" target="_blank" rel="noopener">Open schedule sheet ↗</a></div><p>${all.length?"Upcoming hosts. Site sign-ups go into the schedule sheet by themselves; weeks marked “in the schedule sheet” are already there.":"No sign-ups yet."}</p><ul>${all.map(s=>{const w=weekAt(curIdx+(s.week-WEEKS[curIdx][0]));return `<li><span>Week ${s.week} · ${fmtShort(w[1])} · ${(()=>{ // once the week is in the schedule sheet, the sheet's host shows with "in the schedule sheet" (it replaces "signed up by")
        const inSheet=s.sheet||(w[2]&&w[2]!==LOST); if(inSheet)return `<b>${esc(w[2]||s.player)}</b> <small>in the schedule sheet</small>`;
        const by=s.by_player;return `<b>${esc(s.player)}</b> ${by&&by!==s.player?`<small>signed up by ${esc(by)}</small>`:""}`})()}</span><button type="button" class="btn ghost" ${s.sheet?"data-hostsheet":"data-hostdrop"}="${s.week}">Remove</button></li>`}).join("")}</ul>
      <p>Open weeks:</p><ul>${open.map(([w,i])=>`<li><span>Week ${w[0]} · ${fmtShort(w[1])}${hostHol(w)}</span><span class="hslot">${hostSlot(w,i,null,true).replace("HOST NEEDED · SIGN UP","SIGN UP")}</span></li>`).join("")||`<li>Every week in the next ${hostAhead()} has a host.</li>`}</ul></div>`}
  if(!hostVerified())return "";
  return `<div class="acctsec hostsec">${reactBtn()}<h3>Host sign-ups</h3><p>Open weeks coming up. Sign up to host one here.</p><ul>${open.map(([w,i])=>`<li><span>Week ${w[0]} · ${fmtShort(w[1])}${hostHol(w)}</span><span class="hslot">${hostSlot(w,i).replace("HOST NEEDED · SIGN UP","SIGN UP")}</span></li>`).join("")||`<li>Every week in the next ${hostAhead()} has a host.</li>`}</ul></div>`;
}
// verification animals: one per player, seen only by the player and admins (see animals.sql)
const VERIFY_EMOJI={"Aardvark": "🐜", "Alpaca": "🦙", "Armadillo": "🦔", "Axolotl": "🦎", "Badger": "🦡", "Bat": "🦇", "Bear": "🐻", "Beaver": "🦫", "Bee": "🐝", "Bison": "🦬", "Boar": "🐗", "Butterfly": "🦋", "Camel": "🐫", "Cat": "🐈", "Chameleon": "🦎", "Cheetah": "🐆", "Chicken": "🐔", "Chipmunk": "🐿️", "Cow": "🐄", "Crab": "🦀", "Crocodile": "🐊", "Deer": "🦌", "Dodo": "🦤", "Dog": "🐕", "Dolphin": "🐬", "Donkey": "🫏", "Dove": "🕊️", "Dragon": "🐉", "Duck": "🦆", "Eagle": "🦅", "Elephant": "🐘", "Flamingo": "🦩", "Fox": "🦊", "Frog": "🐸", "Giraffe": "🦒", "Goat": "🐐", "Gorilla": "🦍", "Hamster": "🐹", "Hedgehog": "🦔", "Hippo": "🦛", "Horse": "🐎", "Hummingbird": "🐦", "Jellyfish": "🪼", "Kangaroo": "🦘", "Koala": "🐨", "Ladybug": "🐞", "Leopard": "🐆", "Lion": "🦁", "Lizard": "🦎", "Llama": "🦙", "Lobster": "🦞", "Mammoth": "🦣", "Monkey": "🐒", "Moose": "🫎", "Mouse": "🐁", "Octopus": "🐙", "Orangutan": "🦧", "Otter": "🦦", "Owl": "🦉", "Ox": "🐂", "Panda": "🐼", "Parrot": "🦜", "Peacock": "🦚", "Penguin": "🐧", "Pig": "🐖", "Poodle": "🐩", "Rabbit": "🐇", "Raccoon": "🦝", "Ram": "🐏", "Rhino": "🦏", "Rooster": "🐓", "Scorpion": "🦂", "Seal": "🦭", "Shark": "🦈", "Sheep": "🐑", "Shrimp": "🦐", "Skunk": "🦨", "Sloth": "🦥", "Snail": "🐌", "Snake": "🐍", "Spider": "🕷️", "Squid": "🦑", "Swan": "🦢", "Tiger": "🐅", "Turkey": "🦃", "Turtle": "🐢", "T-Rex": "🦖", "Unicorn": "🦄", "Whale": "🐋", "Wolf": "🐺", "Zebra": "🦓"};
function animalTag(a){if(!a)return "";const base=a.replace(/ \d+$/,"");return `<span class="animal" data-tip="Verification animal">${VERIFY_EMOJI[base]||"🐾"} ${esc(a)}</span>`}
function animalNote(){return ACCT.animal?`<p class="animalnote">Your verification animal is ${animalTag(ACCT.animal)}. Keep it to yourself: if an admin needs to check that this account (or a host sign-up) is really yours, they'll ask you for it.</p>`:""}
// Your account: this week's scoreboard places, rivals and Rodman's Rankings positions for the player
// one challenge's rating box (players' average for the song on that path, else the host rating); click to rate
// the logged-in player's own initial rating as host of a week that used this song (counts like a rating they gave)
function myHostRating(R){if(!ACCT.claim||ACCT.claim.status!=="approved")return null; const me=ACCT.claim.player.toLowerCase();
  return R.hosts.find(x=>x.h&&x.h.toLowerCase()===me)||null}
const hostTip=h=>`\n\nYour host rating: ${h.d} (Week ${h.w}) · click to give a player rating`;
function cardRateBox(p,song,diff){
  if(acctOn()&&!ACCT.songs)acctLoadWeek();
  const R=songRating(p,song), can=acctCanRate(), mine=can?R.players.find(v=>v.p===ACCT.claim.player):null, hostMine=can&&!mine?myHostRating(R):null;
  const tipTxt=R.tip+(can?(mine?`\n\nYour rating: ${mine.r} · click to change`:hostMine?hostTip(hostMine):"\n\nClick to give your rating"):"");
  return `<span class="srate${R.players.length?" upd":""}${can?" canrate":""}${mine||hostMine?" mine":""}" style="--pc:${arrC(p)}" data-tip="${esc(tipTxt)}">${R.avg||(diff!=null?diff:"–")}${can?rateSelect(p,song,mine):""}</span>`;
}
// the log of ratings admins gave or changed on behalf of players (newest first)
async function ratingLogLoad(){if(!ACCT.sb||!canRateFor())return;
  const {data,error}=await ACCT.sb.from("rating_log").select("at,admin_player,player,path,song,old_rating,new_rating").order("at",{ascending:false}).limit(100);
  ACCT.ratingLog=error?null:(data||[]); const el=$("admratelog"); if(el)el.outerHTML=ratingLogSection()}
function ratingLogSection(){
  const L=ACCT.ratingLog;
  const rows=(L||[]).map(x=>{const d=new Date(x.at), when=logTime(d);
    const ch=x.old_rating==null?`gave <b>${x.new_rating}</b>`:x.new_rating==null?`removed <b>${x.old_rating}</b>`:`changed <b>${x.old_rating}</b> → <b>${x.new_rating}</b>`;
    return `<li><span><small>${esc(when)}</small> · <b>${esc(x.admin_player||"a host")}</b> ${ch} for <b>${esc(x.player)}</b> · ${esc(x.song||"")}${x.path!=null?` (${PATHS[x.path]})`:""}</span></li>`}).join("");
  // (part of "Add ratings for a player", under the player's list)
  return `<div id="admratelog" class="ratelogbox"><h4>Ratings log</h4>${L==null?`<p class="dim">The log isn't set up yet (run rating_log.sql in Supabase).</p>`:rows?`<ul class="ratelog">${rows}</ul>`:`<p class="dim">No ratings given for players yet.</p>`}</div>`;
}
// ---------- Admin: scoreboard checks (likely typos in the scoreboard sheet, every week since 440) ----------
// Runs in the browser from the scoreboard data the site already has, so it's as fresh as the last site update.
// The count on the Admin tab only counts issues in the newest scoreboard week.
var TYPO_CACHE=null;
// weeks 560-649 used 0 as the usual way to leave a score blank, so 0 scores are only checked from week 650 on
const ZERO_FROM=650;

function typoScan(){
  if(TYPO_CACHE)return TYPO_CACHE;
  const nm=i=>SB.names[i].replace(/[*~]+$/,""), weeks=Object.keys(SB.weeks).map(Number).filter(w=>w>=440).sort((a,b)=>a-b), NEW=weeks[weeks.length-1];   // the older scoreboards (before 440) aren't checked
  const out={big:[],year:[],high:[],zero:[],noscore:[],nopct:[],streak:[],dup:[],order:[],beyond:[],band:[],song:[],player:[],ssl:[]};
  // a 0 score is probably a typo, unless the player puts 0 on most of their entries (some always do)
  const sc={}; weeks.forEach(w=>SB.weeks[w].forEach(c=>c[6].forEach(e=>{const n=nm(e[0]).toLowerCase(), x=sc[n]=sc[n]||[0,0]; x[1]++; if(e[3]===0)x[0]++})));
  const usual=n=>{const x=sc[n.toLowerCase()]; return !(x&&x[0]/x[1]>=.5)};
  const arts={}, songs={};
  weeks.forEach(w=>SB.weeks[w].forEach(c=>{
    const song=String(c[3]||""), at={w,p:c[0],lv:c[2],song};
    if(/ - /.test(song)){const a=song.split(" - ")[0].trim(), ka=a.toLowerCase().replace(/[^a-z0-9]/g,""), ks=song.toLowerCase().replace(/[^a-z0-9]/g,"");
      ((arts[ka]=arts[ka]||{})[a]=arts[ka][a]||[]).push(w); ((songs[ks]=songs[ks]||{})[song.trim()]=songs[ks][song.trim()]||[]).push(w)}
    const seen={}; let prev=null;
    c[6].forEach(e=>{const n=nm(e[0]), k=n.toLowerCase(), it={...at,n};
      if(e[3]===0&&w>=ZERO_FROM&&usual(n))out.zero.push(it);
      if(fakeScore(e[3]))out.big.push({...it,note:`score ${(+e[3]).toLocaleString("en-US")}`});
      if(yearScore(e[3]))out.year.push({...it,note:`score ${e[3]}`});
      if(highScore(e[3]))out.high.push({...it,note:`score ${(+e[3]).toLocaleString("en-US")}`});
      if(e[1]==null)out.nopct.push(it);
      // a % with two decimals (like 96.66) comes from the game's results screen, which also shows the score
      if(e[1]!=null&&/\.\d\d$/.test(String(e[1]))&&(e[3]==null||e[3]===""))out.noscore.push({...it,note:`${e[1]}% · no score`});
      if(seen[k])out.dup.push(it); seen[k]=1;
      if(e[1]!=null){if(prev!=null&&e[1]>prev+1e-9)out.order.push({...it,note:`${e[1]}% is listed below ${prev}%`}); prev=e[1]}});
    // everyone at 100% on a card hit every note, so their streaks should all be the song's note count: the ones that
    // differ from the most common streak are flagged (all of them when no streak is the most common)
    {const full=c[6].filter(e=>+e[1]===100&&e[2]!=null&&e[2]!==""&&!isNaN(+e[2])), cnt={}; full.forEach(e=>cnt[+e[2]]=(cnt[+e[2]]||0)+1);
     const vals=Object.keys(cnt).map(Number); if(vals.length>1){const top=Math.max(...Object.values(cnt)), modes=vals.filter(v=>cnt[v]===top), mode=modes.length===1?modes[0]:null;
       full.forEach(e=>{if(+e[2]===mode)return; out.streak.push({...at,n:nm(e[0]),note:mode!=null?`streak ${e[2]} · the others at 100% have ${mode}`:`streak ${e[2]} · 100% streaks on this card: ${vals.sort((a,b)=>a-b).join(", ")}`})})}}
  }));
  // far above their usual: a player's % on a song well above their best on songs about as hard or harder (rated no more than
  // 1 lower), on the same path, from at least 2 other entries (any week since 440). Often a score entered on the wrong card
  {const by={}; weeks.forEach(w=>SB.weeks[w].forEach(c=>{const r=+c[4]; if(!(r>0))return; c[6].forEach(e=>{if(e[1]==null)return; const k=nm(e[0]).toLowerCase()+"|"+c[0];
      (by[k]=by[k]||[]).push({w,p:c[0],lv:c[2],song:String(c[3]||""),n:nm(e[0]),r,v:+e[1]})})}));
    Object.values(by).forEach(L=>L.forEach(x=>{if(x.v<85)return; const O=L.filter(y=>y!==x&&y.r>=x.r-1); if(O.length<2)return; const best=Math.max(...O.map(y=>y.v));
      if(x.v-best>=15)out.beyond.push({w:x.w,p:x.p,lv:x.lv,song:x.song,n:x.n,note:`${x.v}% on a ${x.r} · their best on ${PATHS[x.p]} songs rated ${x.r-1}+ is ${best}% (${O.length} other${O.length===1?"":"s"})`})}))}
  const variants=(map,kind)=>Object.values(map).forEach(v=>{const ks=Object.keys(v); if(ks.length<2)return;
    const top=ks.slice().sort((a,b)=>v[b].length-v[a].length);
    out[kind].push({w:Math.max(...ks.flatMap(x=>v[x])),forms:top.map(x=>({t:x,n:v[x].length,last:Math.max(...v[x])}))})});
  variants(arts,"band"); variants(songs,"song");
  const pn={}; SB.names.forEach(x=>{const n=x.replace(/[*~]+$/,""); (pn[n.toLowerCase()]=pn[n.toLowerCase()]||new Set()).add(n)});
  Object.values(pn).forEach(set=>{if(set.size>1){const ws=[]; weeks.forEach(w=>SB.weeks[w].forEach(c=>c[6].forEach(e=>{if(set.has(nm(e[0])))ws.push(w)})));
    out.player.push({w:Math.max(...ws),forms:[...set].map(t=>({t,n:0,last:0}))})}});
  // scoreboard song names that don't match the Songs Played sheet for the same week (found by the site update)
  ((SB.ssl&&SB.ssl.diff)||[]).forEach(x=>out.ssl.push({w:x.w,sb:x.sb,ssl:x.ssl,why:x.why}));
  const isNew=x=>x.w===NEW||(x.forms&&x.forms.some(f=>f.last===NEW));
  const nNew=Object.entries(out).reduce((a,[k,L])=>a+L.filter(x=>isNew(x)&&!tyDis(k,x)).length,0);
  return TYPO_CACHE={out,NEW,nNew,isNew};
}
function sslNote(){const i=SB.ssl||{}; return `The song names in the scoreboard and the Song Selection List's Songs Played sheet don't match`+(i.live?"":i.from?` (Songs Played as read on ${new Date(i.from).toLocaleDateString()})`:` (Songs Played copy up to week ${i.last||"?"}; the site couldn't read the live sheet)`)}
// this week's host: the scoreboard issues of the week before (e.g. Week 680's host sees Week 679's), in the Host tab with a 🔧 badge
// the Host tab's tools (week close, highlights, ratings for a player...); admins who have never hosted get them in the Admin tab
// ---------------------------------------------------------------------------------------------------------------------------
// Week Maker (profile tab for players who've hosted a week): proposes a week from the Song Selection List (weekmaker.json, read
// from the sheet on every update). Each class gets one song, ideally shared by Lead, Rhythm and Bass (another song fills any path
// it doesn't fit). Unplayed songs first, then songs not played for over a year; within those, songs that fit more paths, then
// the host's favorite tab authors, then songs whose submitter leaves the most difficulty ratings on this site. Optional
// bonus songs (not for God of…; left out on a path when 1 in 4 or more of its last 4 bonus trophies went unclaimed), and an
// optional God of… song when one isn't in progress. The favorites, options and proposal are saved per account (week_maker.sql),
// so the same proposal shows on every device until 🔀 suggests another.
// the Song Selection List data (about 1 MB) is in weekmaker.json next to the page, loaded only when a host opens the Week Maker;
// WM_DATA_V is its fingerprint ("" when the build had none), so a new copy is fetched whenever it changes
var WM_DATA=null, WM_DATA_V="__WMVER__", WM_DATA_ST=null;   // WM_DATA_ST: null, "loading" or "failed"
function wmDataLoad(){if(WM_DATA||!WM_DATA_V||WM_DATA_ST)return;   // after a failure, only "Try again" loads it again
  WM_DATA_ST="loading";
  fetch("weekmaker.json?v="+WM_DATA_V).then(r=>r.ok?r.json():Promise.reject(new Error("HTTP "+r.status)))
    .then(d=>{WM_DATA=d; WM_DATA_ST=null}).catch(e=>{console.error(e); WM_DATA_ST="failed"})
    .finally(()=>{if(typeof ACCT!=="undefined"&&ACCT.tab==="wm")acctDraw()})}
document.addEventListener("click",e=>{if(!e.target.closest("[data-wmdataretry]"))return; WM_DATA_ST=null; wmDataLoad(); acctDraw()});
let WM=null, WM_RJ=null;
const WM_CLS={B:"Beginner",I:"Intermediate",A:"Advanced",M:"Masterclass",G:"God of…"}, WM_CC={B:"var(--t-beg)",I:"var(--t-int)",A:"var(--t-adv)",M:"var(--t-mas)",G:"var(--t-god)"};
const wmCls=r=>r==null?null:r>=10?"G":r>=8?"M":r>=6?"A":r>=4?"I":"B";
const wmRnd=seed=>{let a=seed>>>0; return ()=>{a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296}};
function wmLast(){if(wmLast.v&&wmLast.n===Object.keys(SB.weeks).length)return wmLast.v; const m={};
  Object.entries(SB.weeks).forEach(([w,ch])=>ch.forEach(c=>{if(!c[3])return; const k=tuneKey(c[3]); m[k]=Math.max(m[k]||0,+w)}));
  (typeof SONGS_OLD!=="undefined"?SONGS_OLD:[]).forEach(o=>{if(!o[4])return; const k=tuneKey(o[4]); m[k]=Math.max(m[k]||0,o[0])});
  wmLast.n=Object.keys(SB.weeks).length; return wmLast.v=m}
// how many difficulty ratings each player has left on this site (from the ratings the Host tab loads)
function wmRaters(){const c={}; Object.keys(ACCT.rows||{}).forEach(k=>{const p=k.slice(k.lastIndexOf("|")+1).toLowerCase(); c[p]=(c[p]||0)+(ACCT.rows[k]||[]).length}); return c}
// a tester's rating confidence: their place among the list's testers (initial and second) by ratings left on the site (top third high,
// then medium, low)
function wmConf(){const R=wmRaters(), T=[...new Set(((WM_DATA&&WM_DATA.songs)||[]).flatMap(s=>[s[5],s[7]]).map(x=>(x||"").toLowerCase()).filter(Boolean))].sort((a,b)=>(R[b]||0)-(R[a]||0)), o={};
  T.forEach((t,i)=>o[t]={n:R[t]||0,lv:!(R[t]>0)?0:i<T.length/3?3:i<2*T.length/3?2:1}); return o}
const wmGodOn=()=>(SB.weeks[TW_MAX]||[]).some(c=>!c[7]&&cardLv(c[2])==="G");
// a path's bonus is left out when 1 in 4 or more of its last 4 bonus trophies went unclaimed (no one in that class played it)
function wmBonusSkip(pi,cls){const B=[]; Object.keys(SB.weeks).map(Number).filter(w=>w<=ELO_DONE).sort((a,b)=>b-a).some(w=>{(SB.weeks[w]||[]).forEach(c=>{if(c[0]===pi&&!c[7]&&/bonus/i.test(c[2])&&cardLv(c[2])===cls)B.push(c)}); return B.length>=4});
  const L=B.slice(0,4); if(!L.length)return null; const u=L.filter(c=>!c[6].some(e=>e[1]!=null&&canWin(e))).length;
  return u*4>=L.length?`${u} of the last ${L.length} ${PATHS[pi]} ${WM_CLS[cls]} bonus troph${L.length===1?"y":"ies"} went unclaimed`:null}
// songs already played (from the Songs Played tab), only for filling empty bonus spots: those last played over a year ago that aren't
// on the Song Selection List any more
// spare arrangements (the Song Selection List's spare arrangements tab): a song already played on some paths, offered for the
// paths it hasn't been used on, even when it was played within the last year (it counts as played over a year ago), and for the
// paths last used over a year ago (with their rating). Paths used within the last year aren't needed again, so they're never
// counted as unused. A song still on the main list is taken from there instead
function wmSpare(rnd,last,conf,fav,useConf){const S=(WM_DATA&&WM_DATA.songs)||[], main=new Set(S.map(s=>tuneKey(`${s[0]} - ${s[1]}`)));
  return ((WM_DATA&&WM_DATA.spare)||[]).map(s=>{const k=tuneKey(`${s[0]} - ${s[1]}`), lp=Math.max(last[k]||0,...(s[10]||[0]))||null, U=s[10]||[0,0,0],
      r=[0,1,2].map(pi=>U[pi]?(U[pi]<=TW_MAX-52?((s[11]||[])[pi]??null):null):s[3][pi]);
    return {a:s[0],t:s[1],au:s[2]||"",r,te:s[5]||"",te2:s[7]||"",ln:((/\/cdlc\/(\d+)/.exec(s[6]||"")||[])[1])||"",k,lp,tier:1,sp:s[10]||[0,0,0],
      fav:fav.has((s[2]||"").toLowerCase()),cf:useConf?(conf[(s[5]||"").toLowerCase()]||{lv:0}).lv+(s[7]?1+(conf[s[7].toLowerCase()]||{lv:0}).lv:0):0,rn:rnd()}}).filter(x=>x.r.some(v=>v!=null)&&(!main.has(x.k)||(last[x.k]||0)>TW_MAX-52))}
// a spare song's used paths, for its info line: "spare: Lead used Wk 683, Bass last used Wk 386" ("last": free again)
const wmSpareTxt=x=>x&&x.sp&&x.sp.some(Boolean)?` · spare: ${x.sp.map((w,pi)=>w?`${PATHS[pi]} ${w<=TW_MAX-52?"last ":""}used Wk ${w}`:"").filter(Boolean).join(", ")}`:"";
function wmOld(rnd,last){const on=new Set([...((WM_DATA&&WM_DATA.songs)||[]),...((WM_DATA&&WM_DATA.spare)||[])].map(s=>tuneKey(`${s[0]} - ${s[1]}`)));
  return ((WM_DATA&&WM_DATA.old)||[]).map(o=>{const i=o[0].indexOf(" - "), k=tuneKey(o[0]), lp=Math.max(last[k]||0,o[3]||0)||null;
    return {a:i>0?o[0].slice(0,i):o[0],t:i>0?o[0].slice(i+3):"",au:"",r:o[1],te:"",k,lp,tier:lp&&lp<=TW_MAX-52?1:2,fav:false,cf:0,rn:rnd(),id:o[2]}}).filter(x=>!on.has(x.k))}
// God of… can also take songs played over a year ago from SSL - Played (not on the Song Selection List or the spare tab; its
// CDLC-not-found rows are left out by the build), ones with a path rated 10: only those paths count, so they fill God of… spots
// and nothing else.
// (with "Played songs use all their arrangements" ticked, the other paths stay, so the song has to fill those spots too)
function wmOldGod(rnd,last){const D=WM_DATA&&WM_DATA.played, all=!!(WM&&WM.opts&&WM.opts.playedAll), g=r=>all?r.slice():r.map(v=>v!=null&&wmCls(v)==="G"?v:null);
  if(!D)return [];
  const on=new Set([...((WM_DATA&&WM_DATA.songs)||[]),...((WM_DATA&&WM_DATA.spare)||[])].map(s=>tuneKey(`${s[0]} - ${s[1]}`)));
  return D.map(s=>{const k=tuneKey(`${s[0]} - ${s[1]}`), lp=Math.max(last[k]||0,s[8]||0)||null, r=g(s[3]||[]);
    if(!TUNINGS[k]&&(s[9]||[]).some(Boolean))TUNINGS[k]=s[9];   // (its tunings, for the pick's line)
    return {a:s[0],t:s[1],au:s[2]||"",r,ra:(s[3]||[]).slice(),te:s[5]||"",te2:s[6]||"",ln:((/\/cdlc\/(\d+)/.exec(s[4]||"")||[])[1])||"",k,lp,tier:lp&&lp<=TW_MAX-52?1:2,fav:false,cf:0,rn:rnd()}})
    .filter(x=>!on.has(x.k)&&x.r.some(v=>v!=null&&wmCls(v)==="G"))}
// blocked artists
const wmLow=L=>(L||[]).map(x=>String(x).toLowerCase().trim());
function wmBlockedX(x){const A=wmLow((WM.opts||{}).blockArt); return A.includes((x.a||"").toLowerCase().trim())}
// prioritized tunings (ticked under Prioritize tunings; the old "Prioritize E Standard" box counts as E Standard ticked). Songs in them come
// first; when none is left, the closest tunings: distance is how many semitones the six strings differ in all (Drop D is 2 from E Standard,
// Eb Standard 6). "" is an arrangement with no tuning listed, which only matches itself
const wmTunes=()=>{const o=WM.opts||{}, T=wmLow(o.tunes); return T.length?T:o.estd?["e standard"]:[]};
const WM_NOTE={e:0,f:1,"f#":2,gb:2,g:3,eb:-1,"d#":-1,d:-2,"c#":-3,db:-3,c:-4,b:-5,bb:-6,"a#":-6,a:-7,ab:-8,"g#":-8};
function wmTuneStr(t){t=String(t||"").toLowerCase().trim(); let m;
  if(t==="drop d")return [-2,0,0,0,0,0];
  if((m=/^([a-g][#b]?) standard$/.exec(t))&&m[1] in WM_NOTE){const v=WM_NOTE[m[1]]; return [v,v,v,v,v,v]}
  if((m=/^([a-g][#b]?) drop ([a-g][#b]?)$/.exec(t))&&m[1] in WM_NOTE&&m[2] in WM_NOTE){const v=WM_NOTE[m[1]]; let lo=WM_NOTE[m[2]]; while(lo>v)lo-=12; return [lo,v,v,v,v,v]}
  return null}
function wmTuneDist(a,b){a=String(a||"").toLowerCase().trim(); b=String(b||"").toLowerCase().trim(); if(a===b)return 0; const x=wmTuneStr(a), y=wmTuneStr(b);
  return x&&y?x.reduce((n,v,i)=>n+Math.abs(v-y[i]),0):99}
function wmPool(rnd,rej,rejSpot,withOld){const useConf=(WM.opts||{}).conf!==false, blk=new Set((((WM.opts||{}).block)||[]).map(x=>x.toLowerCase())), fav=new Set((WM.favs||[]).map(x=>x.toLowerCase())), last=wmLast(), conf=wmConf(), R=new Set([...(rej||[]),...(((WM.opts||{}).never)||[]).map(x=>x.k)]), RS=new Set(rejSpot||[]);
  return ((WM_DATA&&WM_DATA.songs)||[]).map(s=>{const k=tuneKey(`${s[0]} - ${s[1]}`), lp=last[k]; return {a:s[0],t:s[1],au:s[2]||"",r:s[3],te:s[5]||"",te2:s[7]||"",ln:((/\/cdlc\/(\d+)/.exec(s[6]||"")||[])[1])||"",k,lp:lp||null,tier:lp==null?0:lp<=TW_MAX-52?1:2,
    fav:fav.has((s[2]||"").toLowerCase()),cf:useConf?(conf[(s[5]||"").toLowerCase()]||{lv:0}).lv+(s[7]?1+(conf[s[7].toLowerCase()]||{lv:0}).lv:0):0,rn:rnd()}}).filter(x=>!(x.tier===2&&((WM_DATA&&WM_DATA.spare)||[]).some(s=>tuneKey(`${s[0]} - ${s[1]}`)===x.k))).concat(wmSpare(rnd,last,conf,fav,useConf)).concat(withOld==="god"?wmOldGod(rnd,last):withOld?wmOld(rnd,last):[]).filter(x=>x.tier<2&&!R.has(x.k)&&!wmBlockedX(x)&&!blk.has((x.au||"").toLowerCase())).map(x=>(x.no=new Set([0,1,2].filter(pi=>RS.has(`${x.k}|${pi}|${wmCls(x.r[pi])}`))),x))}
// fill open path + class spots (main or bonus) with songs from the pool. A song can fill different classes on different paths
// (e.g. Lead Advanced and Bass Beginner), and songs are mixed and matched (one for Lead, another for Rhythm and Bass) rather than
// needing one song for all three. Order: songs that leave none of their arrangements unused, then never played (then not played
// for over a year), then songs in E Standard on the paths they fill (when that option is on), then fewer unused arrangements, then songs that fill more spots, then favorite tab authors, then the testers' rating confidence (a second tester counts extra; only when that option is on).
