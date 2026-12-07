// Returns the picks (one entry per song and class) and any spot left without a song.
// God of… paths by how many ranked players their God of… challenges usually get (last 2 years): the most played path is worth 4,
// the next 2, the least 1, so a God of… song covering the most played path is picked first and the least played is the one left out
let WM_GW=null;
function wmGodW(){if(WM_GW)return WM_GW; const n=[0,0,0], k=[0,0,0];
  Object.entries(SB.weeks).forEach(([w,ch])=>{if(+w<TW_MAX-104)return; ch.forEach(c=>{if(c[7]||cardLv(c[2])!=="G"||!c[3]||/^n\/a$/i.test(c[3]))return; n[c[0]]+=c[6].filter(canWin).length; k[c[0]]++})});
  const avg=[0,1,2].map(pi=>k[pi]?n[pi]/k[pi]:0), ord=[0,1,2].sort((a,b)=>avg[b]-avg[a]||a-b), W=[0,0,0]; ord.forEach((pi,i)=>W[pi]=4>>i); return WM_GW={W,avg,ord}}
// side (Make, with "Played songs use all their arrangements" ticked): the bonus spots this week still has open; a played song's
// arrangements that don't fit a main spot can go to one of them (one that takes played songs), so it uses them all
function wmFill(pool,used,kind,open,loose,strict,side,bo){const out=[], O=new Set(open.map(o=>o.pi+"|"+o.cls)), S=side?new Set(side.map(b=>b.pi+"|"+b.cls)):null, took=[];
  // a song played before: its arrangements don't all have to be used (they don't count as unused), unless "Played songs use all
  // their arrangements" is ticked: then it's only taken when it leaves nothing unused
  const pAll=!!(WM&&WM.opts&&WM.opts.playedAll), played=x=>!!(x.lp||x.old)&&!(x.sp&&x.sp.some(Boolean));
  const left=(x,f)=>[0,1,2].filter(pi=>x.r[pi]!=null&&!f.includes(pi)),
    toSide=(x,f)=>{const L=left(x,f); return !!(S&&pAll&&played(x)&&L.length&&L.every(pi=>S.has(pi+"|"+wmCls(x.r[pi]))&&!(x.no&&x.no.has(pi))&&wmBonusOk(bo,wmCls(x.r[pi]),pi,x)))};
  const pr=(x,f)=>kind==="main"?f.filter(pi=>wmPromo(wmCls(x.r[pi]),x.r[pi])).length:0;   /* main spots: promotion opportunities first (wmPromo) */
  const fits=x=>[0,1,2].filter(pi=>O.has(pi+"|"+wmCls(x.r[pi]))&&!(x.no&&x.no.has(pi))), unused=(x,f)=>(!pAll&&played(x))||toSide(x,f)?0:left(x,f).length,
    gOpen=open.some(o=>o.cls==="G"), wasteG=(x,f)=>gOpen&&[0,1,2].some(pi=>x.r[pi]!=null&&!f.includes(pi)&&wmCls(x.r[pi])==="G"),   /* while God of… is proposed, a song is left out if it would leave a God of… arrangement unused */
    GW=open.some(o=>o.cls==="G")?wmGodW().W:null, gs=(x,f)=>GW?f.filter(pi=>wmCls(x.r[pi])==="G").reduce((t,pi)=>t+GW[pi],0):0,   /* God of… paths it fills, most played first */
    tP=wmTunes(), td=(x,f)=>tP.length?Math.max(...f.map(pi=>{let t=""; try{t=tuneOf(`${x.a} - ${x.t}`,pi)}catch(e){} return Math.min(...tP.map(q=>wmTuneDist(t,q)))})):0;   /* how far the paths it fills are from the prioritized tunings (0: in one of them) */
  for(;;){let best=null, bf=null;
    for(const x of pool){if(used.has(x.k))continue; const f=fits(x); if(!f.length||(((kind==="bonus"&&!loose)||strict||(pAll&&played(x)))&&unused(x,f))||wasteG(x,f))continue;   /* a bonus only goes to a song it leaves nothing unused for */
      if(!best||((unused(x,f)>0)-(unused(best,bf)>0)||pr(best,bf)-pr(x,f)||gs(best,bf)-gs(x,f)||x.tier-best.tier||td(x,f)-td(best,bf)||unused(x,f)-unused(best,bf)||bf.length-f.length||best.fav-x.fav||best.cf-x.cf||x.rn-best.rn)<0){best=x; bf=f}}
    if(!best)break; used.add(best.k);
    [...new Set(bf.map(pi=>wmCls(best.r[pi])))].forEach(cls=>out.push({cls,kind,paths:bf.filter(pi=>wmCls(best.r[pi])===cls),a:best.a,t:best.t,au:best.au,r:best.r,...(best.ra?{ra:best.ra}:{}),te:best.te,te2:best.te2||"",ln:best.ln||"",lp:best.lp,sp:best.sp}));
    if(toSide(best,bf)){const L=left(best,bf); [...new Set(L.map(pi=>wmCls(best.r[pi])))].forEach(cls=>out.push({cls,kind:"bonus",paths:L.filter(pi=>wmCls(best.r[pi])===cls),a:best.a,t:best.t,au:best.au,r:best.r,...(best.ra?{ra:best.ra}:{}),te:best.te,te2:best.te2||"",ln:best.ln||"",lp:best.lp,sp:best.sp}));
      L.forEach(pi=>{const k=pi+"|"+wmCls(best.r[pi]); S.delete(k); took.push(k)})}   /* (its other arrangements, as bonus songs) */
    bf.forEach(pi=>O.delete(pi+"|"+wmCls(best.r[pi])))}
  return {out,took,none:[...O].map(k=>{const [pi,cls]=k.split("|"); return {cls,kind,pi:+pi}})}}
// the harder song (higher rating) in a class is the main song and the easier one the bonus: when a path's bonus is rated higher than
// its main song, they swap, as whole songs when that leaves no path easier, otherwise just on that path
// a picked song with an unused arrangement takes the spot for it (that path and class, main or bonus) when the spot is empty or held by a
// song that fills only that one spot (that song is dropped); repeated until nothing changes
function wmRepair(P){const key=s=>tuneKey(`${s.a} - ${s.t}`), RS=new Set(P.rejSpot||[]);
  for(let go=true,n=0;go&&n<40;n++){go=false;
    const spots=new Map(); P.slots.forEach(s=>s.paths.forEach(pi=>spots.set(`${pi}|${s.cls}|${s.kind}`,s)));
    /* a bonus left out for unclaimed trophies is put back when a picked song would otherwise leave that arrangement unused */
    const open=new Set((P.none||[]).map(x=>`${x.pi}|${x.cls}|${x.kind}`).concat((P.skips||[]).map(x=>`${x.pi}|${x.cls}|bonus`))), count=k=>P.slots.filter(s=>key(s)===k).reduce((t,s)=>t+s.paths.length,0);
    for(const s of P.slots){const k=key(s), mine=P.slots.filter(x=>key(x)===k), used=new Set(mine.flatMap(x=>x.paths));
      for(const pi of [0,1,2]){if(used.has(pi)||s.r[pi]==null)continue; const c=wmCls(s.r[pi]); if(RS.has(`${k}|${pi}|${c}`))continue;
        for(const kind of [s.kind,s.kind==="main"?"bonus":"main"]){const sp=`${pi}|${c}|${kind}`, T=spots.get(sp);
          if(kind==="bonus"&&!wmBonusOk(P.opts,c,pi,s))continue;   // (only what that bonus spot allows: new / spare / played)
          if(!open.has(sp)&&!(T&&key(T)!==k&&count(key(T))===1&&!(P.locked||[]).includes(key(T))))continue;
          if(T)P.slots=P.slots.filter(x=>x!==T); else P.none=P.none.filter(x=>`${x.pi}|${x.cls}|${x.kind}`!==sp);
          const sk=kind==="bonus"&&(P.skips||[]).find(x=>x.pi===pi&&x.cls===c); if(sk){P.skips=P.skips.filter(x=>x!==sk); (P.kept=P.kept||[]).push({...sk,song:`${s.a} - ${s.t}`})}
          const e=P.slots.find(x=>key(x)===k&&x.cls===c&&x.kind===kind); if(e)e.paths=[...e.paths,pi].sort(); else P.slots.push({...s,cls:c,kind,paths:[pi]});
          go=true; break}
        if(go)break}
      if(go)break}}
  return P}
// after the first fill: for each picked song that leaves an arrangement unused, try the week without it (its spots refilled, a bonus
// put back for it left out again); keep the change when the week has fewer empty spots, or as many and fewer unused arrangements
function wmUnused(P){const by=new Map(); P.slots.forEach(s=>{const k=tuneKey(`${s.a} - ${s.t}`); if(!by.has(k))by.set(k,{r:s.r,u:new Set()}); s.paths.forEach(pi=>by.get(k).u.add(pi))});
  let n=0; const bad=[]; by.forEach((v,k)=>{const u=[0,1,2].filter(pi=>v.r[pi]!=null&&!v.u.has(pi)).length; if(u){n+=u; bad.push(k)}}); return {n,bad}}
function wmImprove(P,seed){for(let round=0;round<3;round++){let better=false;
  for(const k of wmUnused(P).bad){if((P.locked||[]).includes(k))continue; const cur=wmUnused(P).n, empty=(P.none||[]).length, mine=P.slots.filter(s=>tuneKey(`${s.a} - ${s.t}`)===k); if(!mine.length)continue;
    const Q=JSON.parse(JSON.stringify(P)); Q.slots=Q.slots.filter(s=>tuneKey(`${s.a} - ${s.t}`)!==k);
    (Q.kept||[]).filter(x=>x.song===`${mine[0].a} - ${mine[0].t}`).forEach(x=>{Q.kept=Q.kept.filter(y=>y!==x); Q.skips.push({cls:x.cls,pi:x.pi,why:x.why})});
    const spots=mine.flatMap(s=>s.paths.map(pi=>({pi,cls:s.cls,kind:s.kind}))).filter(o=>!(Q.skips||[]).some(x=>x.kind!=="main"&&o.kind==="bonus"&&x.cls===o.cls&&x.pi===o.pi));
    const used=new Set(Q.slots.map(s=>tuneKey(`${s.a} - ${s.t}`)).concat([k])), pool=wmPool(wmRnd(seed+round*31+7),[...(Q.rej||[]),k],Q.rejSpot,"god");
    ["main","bonus"].forEach(kind=>{const o=spots.filter(x=>x.kind===kind); if(o.length){const F=kind==="bonus"?wmFillBonus(Q.opts,old=>old?wmPool(wmRnd(seed+round*31+8),[...(Q.rej||[]),k],Q.rejSpot,true):pool,used,o):wmFill(pool,used,kind,o,false,false,Q.opts.playedAll&&Q.opts.bonus?spots.filter(x=>x.kind==="bonus"):null,Q.opts); Q.slots.push(...F.out); (F.took||[]).forEach(t=>{const i=spots.findIndex(x=>x.kind==="bonus"&&x.pi+"|"+x.cls===t); if(i>=0)spots.splice(i,1)}); Q.none=(Q.none||[]).concat(F.none)}});
    wmRepair(Q); const after=wmUnused(Q).n, e2=(Q.none||[]).length;
    if(e2<empty||(e2===empty&&after<cur)){Object.assign(P,Q); better=true}}
  if(!better)break}
  return P}
function wmRankUp(P){const key=s=>`${s.a} - ${s.t}`, find=(cls,kind,pi)=>P.slots.find(s=>s.cls===cls&&s.kind===kind&&s.paths.includes(pi));
  const put=(src,cls,kind,pi)=>{const e=P.slots.find(s=>key(s)===key(src)&&s.cls===cls&&s.kind===kind); if(e){if(!e.paths.includes(pi))e.paths=[...e.paths,pi].sort()} else P.slots.push({...src,cls,kind,paths:[pi]})};
  for(const cls of ["B","I","A","M"])for(const pi of [0,1,2]){const m=find(cls,"main",pi), b=find(cls,"bonus",pi); if(!m||!b||!(b.r[pi]>m.r[pi])||[m,b].some(s=>(P.locked||[]).includes(tuneKey(key(s))))||!wmBonusOk(P.opts,cls,pi,m)||(wmSrcOf(b)==="p"&&wmSrcOf(m)==="n"&&!(wmPromo(cls,b.r[pi])&&!wmPromo(cls,m.r[pi]))))continue;   /* (a played song stays the bonus when the main song is new, unless only the played one is a promotion opportunity) */
    if(m.paths.length===b.paths.length&&m.paths.every(q=>b.paths.includes(q)&&b.r[q]>=m.r[q])){m.kind="bonus"; b.kind="main"; continue}
    m.paths=m.paths.filter(q=>q!==pi); b.paths=b.paths.filter(q=>q!==pi); put(b,cls,"main",pi); put(m,cls,"bonus",pi)}
  P.slots=P.slots.filter(s=>s.paths.length); return wmMerge(P)}
// one row per song, class and main/bonus: rows for the same song (split while filling or swapping) are joined
function wmMerge(P){const out=[]; P.slots.forEach(s=>{const k=tuneKey(`${s.a} - ${s.t}`), e=out.find(x=>tuneKey(`${x.a} - ${x.t}`)===k&&x.cls===s.cls&&x.kind===s.kind);
  if(e){e.paths=[...new Set([...e.paths,...s.paths])].sort(); const rx=[...new Set([...(e.rx||[]),...(s.rx||[])])].sort(); if(rx.length)e.rx=rx} else out.push({...s,paths:[...s.paths]})}); P.slots=out; return P}
// keep: the locked songs' rows, kept as they are; the rest of the week is filled around them
// the classes that get bonus songs (all four unless some are unticked under Bonus songs)
const WM_BCLS=["B","I","A","M"], wmBonusCls=o=>Array.isArray(o&&o.bonusCls)?WM_BCLS.filter(c=>o.bonusCls.includes(c)):WM_BCLS;
// the bonus spots on (class and path, like "B|0" for Beginner Lead): all of them unless some are unticked under Bonus songs;
// a week saved before paths could be picked keeps its ticked classes, on every path
const wmBonusSpots=o=>{const all=WM_BCLS.flatMap(c=>[0,1,2].map(pi=>c+"|"+pi)); if(o&&Array.isArray(o.bonusSpots))return all.filter(k=>o.bonusSpots.includes(k));
  const C=wmBonusCls(o); return all.filter(k=>C.includes(k[0]))};
const wmBonusHas=(o,cls,pi)=>wmBonusSpots(o).includes(cls+"|"+pi);
// what each bonus spot may be filled with: n never played, s a spare arrangement, p played over a year ago (the Song Selection
// List's, then, for a spot nothing else fills, a song from the Songs Played tab). All three unless some are unticked.
const wmBonusSrc=(o,cls,pi)=>{const v=o&&o.bonusSrc&&o.bonusSrc[cls+"|"+pi]; return typeof v==="string"?"nsp".split("").filter(c=>v.includes(c)).join(""):"nsp"};
const wmBonusSrcAll=o=>Object.fromEntries(WM_BCLS.flatMap(c=>[0,1,2].map(pi=>[c+"|"+pi,wmBonusSrc(o,c,pi)])));
// (a song in the pool, or a pick: picks carry no tier, so never played is no last-played week)
const wmSrcOf=x=>x.sp&&x.sp.some(Boolean)?"s":x.old?"p":(x.tier!=null?x.tier===0:!x.lp)?"n":"p";
const wmBonusOk=(o,cls,pi,x)=>wmBonusSrc(o,cls,pi).includes(wmSrcOf(x));
// fill bonus spots, each only with what it allows: grouped by what they allow, a group at a time; spots that allow played and are
// still empty then get a song from the Songs Played tab (mkPool(true) adds those). args: wmFill's loose / strict
function wmFillBonus(o,mkPool,used,open,args){const out=[], none=[], G={};
  open.forEach(n=>{const A=wmBonusSrc(o,n.cls,n.pi); (G[A]=G[A]||[]).push(n)});
  Object.entries(G).forEach(([A,spots])=>{if(!A){none.push(...spots.map(n=>({...n,kind:"bonus"}))); return}
    const F=wmFill(mkPool(false).filter(x=>A.includes(wmSrcOf(x))),used,"bonus",spots,...(args||[])); out.push(...F.out); let left=F.none;
    if(A.includes("p")&&left.length){const H=wmFill(mkPool(true).filter(x=>x.tier===1&&wmSrcOf(x)==="p"),used,"bonus",left.map(n=>({pi:n.pi,cls:n.cls})),true); H.out.forEach(x=>x.old=1); out.push(...H.out); left=H.none}
    none.push(...left)});
  return {out,none}}
// a promotion opportunity: a song rated high enough in its class that 99%+ (Bass 99.5%+) moves a player up automatically
// (Beginner 3+, Intermediate 5+, Advanced 7+). It belongs in the main spot first of all.
const wmPromo=(cls,r)=>r!=null&&((cls==="B"&&r>=3)||(cls==="I"&&r>=5)||(cls==="A"&&r>=7));
// a song played before is better as a bonus song when a new song can take its main spot: each main pick that was played before
// (God of… aside, which has no bonus) moves to its bonus spot when that spot is open and takes played songs, and a never-played
// song that leaves nothing unused takes the main spot. Locked songs stay where they are.
function wmPlayedToBonus(Q,pool){if(!Q.opts||!Q.opts.bonus)return; const key=s=>tuneKey(`${s.a} - ${s.t}`), used=new Set(Q.slots.map(key)), L=new Set(Q.locked||[]);
  const O=new Set(wmEmpty(Q,"bonus").map(o=>o.pi+"|"+o.cls)), fresh=pool.filter(x=>wmSrcOf(x)==="n");
  for(const s of Q.slots.slice()){if(s.kind!=="main"||wmSrcOf(s)!=="p"||L.has(key(s))||!s.paths.every(pi=>O.has(pi+"|"+s.cls)&&wmBonusOk(Q.opts,s.cls,pi,s)))continue;
    const pr=s.paths.filter(pi=>wmPromo(s.cls,s.r[pi]));   /* (a promotion opportunity only gives way to a new song that's one too) */
    const before=new Set(used), F=wmFill(pr.length?fresh.filter(x=>pr.every(pi=>wmPromo(s.cls,x.r[pi]))):fresh,used,"main",s.paths.map(pi=>({pi,cls:s.cls})),false,true);
    if(F.none.length){used.clear(); before.forEach(k=>used.add(k)); continue}   /* (only when a new song takes all of it) */
    s.kind="bonus"; s.paths.forEach(pi=>O.delete(pi+"|"+s.cls)); Q.slots.push(...F.out);
    Q.none=(Q.none||[]).filter(n=>!(n.kind==="bonus"&&n.cls===s.cls&&s.paths.includes(n.pi)))}}
function wmMake(seed,rej,rejSpot,keep){const o=WM.opts||{}, fav=new Set((WM.favs||[]).map(x=>x.toLowerCase())), skips=[], none=[];
  keep=JSON.parse(JSON.stringify(keep||[])); const slots=[...keep], used=new Set(keep.map(s=>tuneKey(`${s.a} - ${s.t}`))), occ=new Set(keep.flatMap(s=>s.paths.map(pi=>`${pi}|${s.cls}|${s.kind}`)));
  const pool=wmPool(wmRnd(seed),rej,rejSpot,"god"), classes=["B","I","A","M"].concat(o.god&&!wmGodOn()?["G"]:[]);
  const main=classes.flatMap(cls=>[0,1,2].map(pi=>({pi,cls}))).filter(x=>!occ.has(`${x.pi}|${x.cls}|main`));
  const bonus=o.bonus?WM_BCLS.flatMap(cls=>[0,1,2].filter(pi=>wmBonusHas(o,cls,pi)).filter(pi=>!occ.has(`${pi}|${cls}|bonus`)).filter(pi=>{const why=wmBonusSkip(pi,cls); if(why)skips.push({cls,pi,why}); return !why}).map(pi=>({pi,cls}))):[];
  if(main.length){const F=wmFill(pool,used,"main",main,false,false,o.playedAll&&bonus.length?bonus:null,o); slots.push(...F.out); none.push(...F.none);
    if(F.took.length){const T=new Set(F.took); for(let i=bonus.length-1;i>=0;i--)if(T.has(bonus[i].pi+"|"+bonus[i].cls))bonus.splice(i,1)}   /* (bonus spots a played song's other arrangements took) */
    wmPlayedToBonus({slots,opts:o,skips,none:[],locked:[...used].filter(k=>keep.some(s=>tuneKey(`${s.a} - ${s.t}`)===k))},pool);
    for(let i=bonus.length-1;i>=0;i--)if(slots.some(s=>s.kind==="bonus"&&s.cls===bonus[i].cls&&s.paths.includes(bonus[i].pi)))bonus.splice(i,1)}
  if(bonus.length){const F=wmFillBonus(o,old=>old?wmPool(wmRnd(seed+99),rej,rejSpot,true):pool,used,bonus); slots.push(...F.out); none.push(...F.none)}
  return wmRankUp(wmImprove(wmRepair({seed,week:TW_MAX,opts:{bonus:!!o.bonus,bonusSpots:wmBonusSpots(o),bonusSrc:wmBonusSrcAll(o),god:!!o.god,conf:o.conf!==false,playedAll:!!o.playedAll},favs:[...fav].sort(),block:((o.block)||[]).map(x=>x.toLowerCase()).sort(),blockX:[wmLow(o.blockArt).sort(),[...wmTunes()].sort()],slots,skips,none,rej:[...(rej||[])],rejSpot:[...(rejSpot||[])],locked:[...used].filter(k=>keep.some(s=>tuneKey(`${s.a} - ${s.t}`)===k))}),seed))}
// the locked songs' rows of a proposal (they stay put through 🔀 and option changes)
const wmLocked=P=>{const L=new Set((P&&P.locked)||[]); return P&&P.slots?P.slots.filter(s=>L.has(tuneKey(`${s.a} - ${s.t}`))):[]};
// ✕ on a pick: that song is left out from now on, and only the spots it filled are filled again (the rest of the proposal stays)
function wmReject(i){const P=WM.prop, s=P&&P.slots[i]; if(!s)return; const k=tuneKey(`${s.a} - ${s.t}`); P.rej=[...new Set([...(P.rej||[]),k])]; P.locked=(P.locked||[]).filter(x=>x!==k);
  const mine=P.slots.filter(x=>tuneKey(`${x.a} - ${x.t}`)===k), rest=P.slots.filter(x=>tuneKey(`${x.a} - ${x.t}`)!==k), used=new Set(rest.map(x=>tuneKey(`${x.a} - ${x.t}`)));
  // its spots are left empty (Needs testing suggests songs for them, and "Fill empty spots" refills them with rated songs)
  P.slots=rest}
// ✕ → one spot: the song comes out of just that path + class (it stays everywhere else) and the spot is left empty
// ↩ Put back: undo ✕ on one arrangement. The song gets that path back in its own class; a song that has since filled the
// spot (Fill empty spots) loses that path, and goes if that was its only one
const wmBackable=s=>{const P=WM.prop, k=tuneKey(`${s.a} - ${s.t}`); return [0,1,2].filter(pi=>s.r[pi]!=null&&!s.paths.includes(pi)&&wmCls(s.r[pi])===s.cls&&(P.rejSpot||[]).includes(`${k}|${pi}|${s.cls}`))};
function wmPutBack(i,pi){const P=WM.prop, s=P&&P.slots[i]; if(!s)return; const k=tuneKey(`${s.a} - ${s.t}`);
  P.rejSpot=(P.rejSpot||[]).filter(x=>x!==`${k}|${pi}|${s.cls}`);
  P.slots.forEach(x=>{if(x!==s&&x.kind===s.kind&&x.cls===s.cls&&x.paths.includes(pi)){x.paths=x.paths.filter(q=>q!==pi); if(x.rx)x.rx=x.rx.filter(q=>q!==pi)}});
  P.slots=P.slots.filter(x=>x===s||x.paths.length); s.paths=[...s.paths,pi].sort(); P.none=(P.none||[]).filter(n=>!(n.pi===pi&&n.cls===s.cls&&n.kind===s.kind))}
document.addEventListener("click",e=>{const b=e.target.closest("[data-wmback]"); if(!b||!WM||WM.busy)return; const [i,pi]=b.dataset.wmback.split("|").map(Number); wmPutBack(i,pi); WM_RJ=null; wmSave(); acctDraw()});
function wmRejectSpot(i,pi){const P=WM.prop, s=P&&P.slots[i]; if(!s||!s.paths.includes(pi))return; const k=tuneKey(`${s.a} - ${s.t}`);
  P.rejSpot=[...new Set([...(P.rejSpot||[]),`${k}|${pi}|${s.cls}`])]; s.paths=s.paths.filter(x=>x!==pi); if(s.rx)s.rx=s.rx.filter(x=>x!==pi); if(!s.paths.length)P.slots.splice(i,1)}
function wmLoad(){if(WM||!ACCT.sb||!ACCT.user)return; WM={busy:1};
  ACCT.sb.from("week_maker").select("*").eq("user_id",ACCT.user.id).maybeSingle().then(({data,error})=>{
    WM={err:error?error.message:null,favs:(data&&data.favs)||[],opts:(data&&data.opts)||{bonus:false,god:false},prop:(data&&data.proposal)||null}; if(ACCT.tab==="wm")acctDraw()})}
function wmSave(){if(!WM||WM.err||!ACCT.user)return; ACCT.sb.from("week_maker").upsert({user_id:ACCT.user.id,favs:WM.favs,opts:WM.opts,proposal:WM.prop,updated_at:new Date().toISOString()},{onConflict:"user_id"})
  .then(({error})=>{if(error){WM.saveErr=error.message; if(ACCT.tab==="wm")acctDraw()}})}
// the saved proposal stays until 🔀 (also as weeks go by), unless the options or favorites changed; locked songs stay either way
// a saved week's songs are brought up to date with the Song Selection List (a fixed artist or title, tab author, ratings or testers), locked or not:
// found by their Ignition link, or else by name (a small typo fixed in the title still finds it)
function wmFresh(P){if(!P||!P.slots)return false; const S=(WM_DATA&&WM_DATA.songs)||[], id=u=>((/\/cdlc\/(\d+)/.exec(u||"")||[])[1])||"", tk=x=>tuneKey(x||"");
  const lev=(a,b)=>{if(Math.abs(a.length-b.length)>2)return 9; let d=[...Array(b.length+1).keys()]; for(let i=1;i<=a.length;i++){const e=[i]; for(let j=1;j<=b.length;j++)e[j]=Math.min(d[j]+1,e[j-1]+1,d[j-1]+(a[i-1]===b[j-1]?0:1)); d=e} return d[b.length]};
  let ch=false; const ren={};
  P.slots.forEach(s=>{if(s.old)return; const k=tuneKey(`${s.a} - ${s.t}`);
    let x=(s.ln&&S.find(y=>id(y[6])===s.ln))||S.find(y=>tuneKey(`${y[0]} - ${y[1]}`)===k);
    if(!x){const c=S.filter(y=>tk(y[0])===tk(s.a)&&(tk(y[1]).startsWith(tk(s.t))||tk(s.t).startsWith(tk(y[1]))||lev(tk(y[1]),tk(s.t))<=2)); if(c.length===1)x=c[0]}
    if(!x)return; const n={a:x[0],t:x[1],au:x[2]||"",r:x[3],te:x[5]||"",te2:x[7]||"",ln:id(x[6])};
    if(Object.keys(n).some(f=>JSON.stringify(s[f]==null?"":s[f])!==JSON.stringify(n[f]==null?"":n[f]))){const k2=tuneKey(`${n.a} - ${n.t}`); if(k2!==k)ren[k]=k2; Object.assign(s,n); ch=true}});
  if(Object.keys(ren).length)P.locked=(P.locked||[]).map(k=>ren[k]||k); return ch}
function wmCurrent(){if(wmFresh(WM.prop))wmSave(); const P=WM.prop, last=wmLast(), o=WM.opts||{}, favs=(WM.favs||[]).map(x=>x.toLowerCase()).sort();
  const gWaste=P&&P.slots&&P.opts&&P.opts.god&&P.slots.some(x=>x.paths.some(pi=>wmCls(x.r[pi])==="G")&&[0,1,2].some(pi=>x.r[pi]!=null&&wmCls(x.r[pi])==="G"&&!P.slots.some(y=>tuneKey(`${y.a} - ${y.t}`)===tuneKey(`${x.a} - ${x.t}`)&&y.paths.includes(pi))));   /* a saved week from before God of… songs had to use all their God of… arrangements */
  const stale=gWaste||!P||!P.slots||P.opts.bonus!==!!o.bonus||(!!o.bonus&&JSON.stringify(wmBonusSpots(P.opts))!==JSON.stringify(wmBonusSpots(o)))||P.opts.god!==!!o.god||(!!o.bonus&&JSON.stringify(wmBonusSrcAll(P.opts))!==JSON.stringify(wmBonusSrcAll(o)))||(P.opts.conf!==false)!==(o.conf!==false)||!!P.opts.playedAll!==!!o.playedAll||JSON.stringify(P.favs||[])!==JSON.stringify(favs)||JSON.stringify(P.block||[])!==JSON.stringify(((o.block)||[]).map(x=>x.toLowerCase()).sort())||JSON.stringify(P.blockX||[[],P.opts&&P.opts.estd?["e standard"]:[]])!==JSON.stringify([wmLow(o.blockArt).sort(),[...wmTunes()].sort()]);
  if(P&&P.slots&&!stale)wmMerge(P);
  if(stale){WM.prop=wmMake(P&&P.seed&&P.slots?P.seed:Math.floor(Math.random()*2**31),P&&P.rej||[],P&&P.rejSpot||[],wmLocked(P)); wmSave()} return WM.prop}
// the song's download link as written on the Song Selection List (shown as the Ignition pill, like the Scoreboard's)
// a picked song's comments in the Song Selection List (shown under it)
const wmComment=s=>{const k=tuneKey(`${s.a} - ${s.t}`), S=(WM_DATA&&WM_DATA.songs)||[], x=(s.ln&&S.find(y=>((/\/cdlc\/(\d+)/.exec(y[6]||"")||[])[1])===s.ln))||S.find(y=>tuneKey(`${y[0]} - ${y[1]}`)===k);
  if(x)return x[8]||""; const sp=((WM_DATA&&WM_DATA.spare)||[]).find(y=>tuneKey(`${y[0]} - ${y[1]}`)===k); if(sp)return sp[8]||""; const q=((WM_DATA&&WM_DATA.test)||[]).find(y=>tuneKey(`${y[0]} - ${y[1]}`)===k); return q?q[11]||"":""};
const wmLink=s=>{const k=tuneKey(`${s.a} - ${s.t}`), x=((WM_DATA&&WM_DATA.songs)||[]).find(y=>tuneKey(`${y[0]} - ${y[1]}`)===k); if(x&&x[6])return x[6];
  const sp=((WM_DATA&&WM_DATA.spare)||[]).find(y=>tuneKey(`${y[0]} - ${y[1]}`)===k); if(sp&&sp[6])return sp[6];
  const o=((WM_DATA&&WM_DATA.old)||[]).find(y=>tuneKey(y[0])===k); return o&&o[2]?`https://ignition4.customsforge.com/cdlc/${o[2]}`:""};
const wmAz=L=>[...(L||[])].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"}));   // tab author chips in A–Z order (ignoring case)
// 🔗: a song from the Song Selection List or the Songs Played sheet, found by its Ignition link, takes the main (or bonus) spot of each of its
// arrangements' classes (God of… only when a God of… song is proposed, and never as a bonus); songs there give up that spot. It's locked so 🔀 keeps it.
var WM_LN={open:false};
function wmAddLink(id,kind){kind=kind==="bonus"?"bonus":"main"; const P=wmCurrent();
  const S=((WM_DATA&&WM_DATA.songs)||[]).find(y=>((/\/cdlc\/(\d+)/.exec(y[6]||"")||[])[1])===id), o=S?null:((WM_DATA&&WM_DATA.old)||[]).find(y=>String(y[2])===id);
  if(!S&&!o)return {err:`Link ${id} isn't on the Song Selection List or the Songs Played sheet.`};
  const i=o?o[0].indexOf(" - "):0, x=S?{a:S[0],t:S[1],au:S[2]||"",r:S[3],te:S[5]||"",te2:S[7]||"",ln:id}:{a:i>0?o[0].slice(0,i):o[0],t:i>0?o[0].slice(i+3):"",au:"",r:o[1],te:"",te2:"",ln:id,old:1};
  const k=tuneKey(`${x.a} - ${x.t}`); x.lp=wmLast()[k]||(o&&o[3])||null;
  const god=P.opts.god&&!wmGodOn(), by={};
  [0,1,2].forEach(pi=>{if(x.r[pi]==null)return; const c=wmCls(x.r[pi]); if(c==="G"&&!god)return; if(c==="G"&&kind==="bonus")return; (by[c]=by[c]||[]).push(pi)});
  if(!Object.keys(by).length)return {err:`${x.a} - ${x.t} has no arrangement for a ${kind==="bonus"?"bonus ":""}spot this week.`};
  P.slots=P.slots.filter(s=>tuneKey(`${s.a} - ${s.t}`)!==k);
  Object.entries(by).forEach(([c,ps])=>{P.slots.forEach(s=>{if(s.cls===c&&s.kind===kind)s.paths=s.paths.filter(q=>!ps.includes(q))});
    P.none=(P.none||[]).filter(n=>!(n.cls===c&&n.kind===kind&&ps.includes(n.pi))); if(kind==="bonus")P.skips=(P.skips||[]).filter(n=>!(n.cls===c&&ps.includes(n.pi)));
    P.slots.push({...x,cls:c,kind,paths:ps})});
  P.slots=P.slots.filter(s=>s.paths.length); P.rej=(P.rej||[]).filter(r=>r!==k); P.locked=[...new Set([...(P.locked||[]),k])]; wmMerge(P); WM_RJ=null; wmSave(); return {song:`${x.a} - ${x.t}`}}
// the week's empty spots of one kind: every path + class a week has (God of… when proposed; bonus spots when bonus songs are on and
// not left out for unclaimed trophies) with no song in it
// a pick's paths minus the ones rejected (tapped L, R or B): a rejected arrangement stays listed, grayed out, and its spot is left empty
const wmOn=s=>s.paths.filter(pi=>!(s.rx||[]).includes(pi));
function wmEmpty(P,kind){const occ=new Set(P.slots.filter(s=>s.kind===kind).flatMap(s=>wmOn(s).map(pi=>pi+"|"+s.cls)));
  const cls=kind==="bonus"?(P.opts.bonus?WM_BCLS:[]):["B","I","A","M"].concat(P.opts.god&&!wmGodOn()?["G"]:[]);
  return cls.flatMap(c=>[0,1,2].filter(pi=>kind!=="bonus"||wmBonusHas(P.opts,c,pi)).map(pi=>({pi,cls:c}))).filter(o=>!occ.has(o.pi+"|"+o.cls)&&!(kind==="bonus"&&(P.skips||[]).some(x=>x.cls===o.cls&&x.pi===o.pi)))}
// fill the empty spots of one kind with songs that leave none of their arrangements unused (the rest of the week stays as it is)
function wmFillEmpty(kind){const P=wmCurrent(); let E=wmEmpty(P,kind); if(!E.length&&!(kind==="bonus"&&P.opts.bonus))return;
  const pool=wmPool(Math.random,P.rej,P.rejSpot,"god"), used=new Set(P.slots.map(s=>tuneKey(`${s.a} - ${s.t}`)));
  if(kind==="bonus"){wmPlayedToBonus(P,pool); E=wmEmpty(P,kind); used.clear(); P.slots.forEach(s=>used.add(tuneKey(`${s.a} - ${s.t}`)))}   /* (played main songs to bonus first, when a new song can take their main spot) */
  const F=kind==="bonus"?wmFillBonus(P.opts,old=>wmPool(Math.random,P.rej,P.rejSpot,old),used,E,[false,true]):wmFill(pool,used,kind,E,false,true,P.opts.playedAll&&P.opts.bonus?wmEmpty(P,"bonus"):null,P.opts); P.slots.push(...F.out); let left=F.none;
  if(kind==="main"){if(F.took&&F.took.length)P.none=(P.none||[]).filter(n=>!(n.kind==="bonus"&&F.took.includes(n.pi+"|"+n.cls))); wmPlayedToBonus(P,pool)}
  P.none=(P.none||[]).filter(n=>n.kind!==kind).concat(left); WM_FILLMSG[kind]=F.out.length||left.length<E.length?"":"none"; wmMerge(P); WM_RJ=null; wmSave()}
var WM_FILLMSG={};
// Needs testing: songs held back because an arrangement is still "?" (WM_DATA.test), listed for the host to test. Only songs with a
// tested arrangement that fills a spot left empty this week (main or bonus, including spots left empty by a rejected arrangement),
// not played in the last year, not left out (✕, never suggested, blocked tab author or artist), and every tested arrangement in a
// class this week has (God of… only while one is proposed). Order: songs that fill more empty spots, then never played, then nearer the prioritized tunings, then more tested arrangements, favorite tab authors, the testers'
// rating confidence, then A–Z.
function wmTest(P,anySpot){const D=(WM_DATA&&WM_DATA.test)||[]; if(!D.length)return []; const o=WM.opts||{}, last=wmLast(), conf=wmConf(), fav=new Set((WM.favs||[]).map(x=>x.toLowerCase())),
    blk=new Set((o.block||[]).map(x=>x.toLowerCase())), R=new Set([...(P.rej||[]),...(o.never||[]).map(x=>x.k)]), cls=new Set(["B","I","A","M"].concat(P.opts.god?["G"]:[])),
    E=new Set(["main","bonus"].flatMap(kd=>wmEmpty(P,kd).map(n=>n.pi+"|"+n.cls+"|"+kd))), tP=wmTunes(), on=new Set(P.slots.map(x=>tuneKey(`${x.a} - ${x.t}`)));
  // (a spare song, from the spare arrangements tab, has its used weeks: its paths used within the last year are left out, and
  // it counts as played over a year ago, as in wmSpare)
  return D.map(s=>{const k=tuneKey(`${s[0]} - ${s[1]}`), U=s[12]||null, lp=U?Math.max(last[k]||0,...U)||null:last[k]||null,
      x={a:s[0],t:s[1],au:s[2]||"",r:U?[0,1,2].map(pi=>U[pi]?(U[pi]<=TW_MAX-52?((s[13]||[])[pi]??null):null):s[3][pi]):s[3],te:s[5]||"",te2:s[7]||"",dl:s[6]||"",q:s[8]||[],row:s[9]||0,raw:s[10]||null,cm:s[11]||"",k,lp,tier:U?1:lp==null?0:lp<=TW_MAX-52?1:2,sp:U,gid:U?"1528231165":"783523676"};
      x.f=[0,1,2].filter(pi=>x.r[pi]!=null); x.fill=x.f.filter(pi=>["main","bonus"].some(kd=>E.has(pi+"|"+wmCls(x.r[pi])+"|"+kd)));
      x.td=tP.length&&x.f.length?Math.max(...x.f.map(pi=>{let t=""; try{t=tuneOf(`${x.a} - ${x.t}`,pi)}catch(e){} return Math.min(...tP.map(q=>wmTuneDist(t,q)))})):0;
      x.fav=fav.has(x.au.toLowerCase()); x.cf=(conf[x.te.toLowerCase()]||{lv:0}).lv+(x.te2?1+(conf[x.te2.toLowerCase()]||{lv:0}).lv:0); return x})
    .filter(x=>(anySpot||x.fill.length)&&x.tier<2&&!on.has(x.k)&&!R.has(x.k)&&!wmBlockedX(x)&&!blk.has(x.au.toLowerCase())&&x.f.every(pi=>cls.has(wmCls(x.r[pi]))))
    .sort((a,b)=>b.fill.length-a.fill.length||a.tier-b.tier||a.td-b.td||b.f.length-a.f.length||b.fav-a.fav||b.cf-a.cf||`${a.a} - ${a.t}`.localeCompare(`${b.a} - ${b.t}`))}
// ✏️ Edit entry (hosts and admins): your ratings go in the song's empty or "?" boxes in the Song Selection List (the second
// tester's, or your own if you're its first tester), with your name as second tester; a comment is added after the ones there.
// The sheet's script does the writing and uses your profile's name.
var WM_SSL={k:"",busy:false,res:null};
// the standard comment for a song whose download is gone; saving it also turns the song's row dark gray in the sheet
// common tunings, offered while typing a tuning (any other text works too)
const WM_TUNE_LIST=["E Standard","Eb Standard","D Standard","C# Standard","C Standard","B Standard","F Standard","Drop D","Eb Drop Db","D Drop C","C# Drop B","C Drop Bb","B Drop A","Open D","Open E","Open G","DADGAD"];
document.addEventListener("click",e=>{const b=e.target.closest("[data-wmssledit]"); if(!b)return; const f=b.closest(".wmssl"), box=f&&f.querySelector(`[data-wmssled="${b.dataset.wmssledit}"]`); if(!box)return;
  box.hidden=!box.hidden; b.setAttribute("aria-expanded",String(!box.hidden)); b.classList.toggle("on",!box.hidden); if(!box.hidden){const i=box.querySelector("input"); i&&i.focus()}});
// the tags: a button adds its tag to the comment box (or takes it out again); saving puts it in bold at the end of the comment's
// column (the Submission comment for the song's submitter, else Additional comments), and the sheet colors the row: (CDLC not found) dark gray, (Abandoned) light red, (New charter) / (New update) light green
document.addEventListener("click",e=>{const b=e.target.closest("[data-wmssltag]"); if(!b)return; const t=b.closest(".wmssl").querySelector("#wmsslc"); if(!t)return;
  const tag=`(${b.dataset.wmssltag})`, has=t.value.toLowerCase().includes(tag.toLowerCase());
  t.value=has?t.value.replace(new RegExp(tag.replace(/[()]/g,"\\$&"),"ig"),"").replace(/\s+/g," ").trim():(t.value.trim()?t.value.trim()+" ":"")+tag; t.focus()});
function wmSslForm(x){const me=((ACCT.claim&&ACCT.claim.status==="approved"&&ACCT.claim.player)||"").toLowerCase(), first=me&&me===String(x.te||"").toLowerCase(), raw=x.raw||[], open=v=>!v||(/\?/.test(v)&&!/\d/.test(v));
  const box=pi=>{const t1=String(raw[pi]||""), b=first?t1:String(raw[3+pi]||"");
    if(t1.trim().toUpperCase()==="X")return `<span class="dim">no ${PATHS[pi]} arrangement</span>`;
    return open(b.trim())?`<input type="text" inputmode="decimal" maxlength="4" data-wmsslr="${pi}" placeholder="1–10" title="A whole number or a .5 from 1 to 10 (like 4 or 4.5)" aria-label="Your ${PATHS[pi]} rating">`:`<span class="dim">rated ${esc(b)}</span>`};
  const r=WM_SSL.res;
  return `<span class="wmssl">${[0,1,2].map(pi=>`<label style="--pc:${PATH_C[pi]}"><b>${PATHS[pi]}</b> ${box(pi)}</label>`).join("")}
    <textarea id="wmsslc" rows="2" maxlength="500" placeholder="Add a comment (added after the ones already there)"></textarea>
    <span class="wmssled" data-wmssled="ch" hidden><label>Charter <input type="text" id="wmsslau" maxlength="60" value="${esc(x.au||"")}" placeholder="Tab author" aria-label="Charter (tab author)"></label></span>
    <span class="wmssled" data-wmssled="tu" hidden>${[0,1,2].map(pi=>`<label style="--pc:${PATH_C[pi]}"><b>${PATHS[pi]}</b> <input type="text" list="wmtunes" maxlength="40" data-wmsslt="${pi}" value="${esc(String((x.raw||[])[6+pi]||""))}" placeholder="${String(raw[pi]||"").trim().toUpperCase()==="X"?"no arrangement":"tuning"}" aria-label="${PATHS[pi]} tuning"></label>`).join("")}<datalist id="wmtunes">${WM_TUNE_LIST.map(t=>`<option value="${t}">`).join("")}</datalist></span>
    <span class="wmsslb"><button type="button" class="btn ghost small" data-wmssledit="ch" aria-expanded="false" title="Change who charted this song (the Charter column)">✍️ Edit charter</button><button type="button" class="btn ghost small" data-wmssledit="tu" aria-expanded="false" title="Change the tunings (the Tuning Lead, Rhythm and Bass columns). An empty box clears that tuning">🎸 Edit tunings</button><button type="button" class="btn ghost small" data-wmssltag="CDLC not found" title="Tags it (CDLC not found): the CDLC can't be found. The row turns dark gray, ratings too">🚫 CDLC not found</button><button type="button" class="btn ghost small" data-wmssltag="Abandoned" title="Tags it (Abandoned): its creator no longer keeps it up. The row turns light red (the ratings keep their colors, since it can still be played)">🏚️ Abandoned</button><button type="button" class="btn ghost small" data-wmssltag="New charter" title="Tags it (New charter): played before, but this is a version by a new charter. The row turns light green">🆕 New charter</button><button type="button" class="btn ghost small" data-wmssltag="New update" title="Tags it (New update): played before, but the CDLC has been updated since. The row turns light green">🔄 New update</button><button type="button" class="btn small" data-wmsslgo${WM_SSL.busy?" disabled":""}>${WM_SSL.busy?"Saving…":`Save to ${wmTabName(x)}`}</button><button type="button" class="btn ghost small" data-wmssl="${esc(x.k)}">Close</button></span>
    <span class="dim">${first?"You're its first tester, so your ratings go in your own boxes.":`Your ratings go in the second tester's boxes, with your name as second tester.`} A comment shows as “…” - comment by ${esc((ACCT.claim&&ACCT.claim.player)||"you")} on ${(()=>{const d=new Date(); return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}`})()}, ${first?"in the Submission comment column":"in the Additional comments column (you aren't its submitter)"}. 🚫 CDLC not found, 🏚️ Abandoned, 🆕 New charter and 🔄 New update add their tag (tap again to take it out); saved, it goes in bold at the end of the same column as a comment, and the row turns dark grey, light red or light green.</span>
    ${r?r.ok?`<span class="fetchok">✓ Saved in row ${esc(String(r.row))}${r.rated&&r.rated.length?`: ${esc(r.rated.join(", "))} rated`:""}${r.comment?`${r.rated&&r.rated.length?", comment added":": comment added"}`:""}${r.tags&&r.tags.length?`, tagged ${esc(r.tags.map(x=>`(${x})`).join(" "))}`:""}${r.greyed?", row turned dark gray":r.abandoned?", row turned light red":r.newer?", row turned light green":""}${r.edited&&r.edited.length?`${(r.rated&&r.rated.length)||r.comment?", ":": "}${esc(r.edited.join(", "))} changed`:""}.${r.skipped&&r.skipped.length?` Not written: ${esc(r.skipped.join(", "))}.`:""} It shows here now; the next site update (🔄 Recheck the list) reads it back from the sheet.</span>`:`<span class="fetcherr">${esc(r.error||"It wasn't saved.")}</span>`:""}</span>`}
// the song an Edit entry form is for: a held-back song (Needs testing) or any song in the Song Selection List. A form opened
// on a song in this week's picks is keyed "song@spot", so a song in two spots opens its form under the one tapped
// 📄 SSL: a green pill that opens the Song Selection List at a song's row (the spare arrangements tab for a spare song). A song that's
// no longer on either (an older song, from "Fill empty bonus spots with songs played over a year ago") gets 📄 Played instead: the
// SSL - Played tab at its row, or else the Songs Played tab at the row of the last week it was played
function wmSslPill(k){const f=(L,gid)=>{const s=(L||[]).find(y=>tuneKey(`${y[0]} - ${y[1]}`)===k); return s&&s[9]?{row:s[9],gid}:null},
    m=f(WM_DATA&&WM_DATA.songs,"783523676")||f(WM_DATA&&WM_DATA.spare,"1528231165")||(()=>{const r=WM_DATA&&WM_DATA.sslplayed&&WM_DATA.sslplayed[k]; if(r)return {row:r,gid:"2034139858",pl:"the SSL - Played tab"};
      const o=((WM_DATA&&WM_DATA.old)||[]).find(y=>tuneKey(y[0])===k); return o&&o[4]?{row:o[4],gid:"714157890",pl:`the Songs Played tab at the last week it was played (Week ${o[3]})`}:null})(); if(!m)return "";
  if(m.pl)return `<a class="dl wmsslp" href="https://docs.google.com/spreadsheets/d/1HzgY90kLwyGqzJ-R64v8lmpeQMMhhxwGwUlenepIgms/edit?gid=${m.gid}#gid=${m.gid}&range=A${m.row}" target="_blank" rel="noopener" title="Open ${m.pl}, row ${m.row}">📄 Played</a>`;
  return `<a class="dl wmsslp" href="https://docs.google.com/spreadsheets/d/1HzgY90kLwyGqzJ-R64v8lmpeQMMhhxwGwUlenepIgms/edit?gid=${m.gid}#gid=${m.gid}&range=A${m.row}" target="_blank" rel="noopener" title="Open the Song Selection List${m.gid!=="783523676"?"'s spare arrangements tab":""} at this song (row ${m.row})">📄 SSL</a>`}
function wmSslItem(key){const k=String(key||"").split("@")[0]; if(!k)return null; const P=wmCurrent(), x=wmTest(P,true).find(y=>y.k===k); if(x)return x;
  const s=((WM_DATA&&WM_DATA.songs)||[]).find(y=>tuneKey(`${y[0]} - ${y[1]}`)===k); if(s&&s[10])return {a:s[0],t:s[1],te:s[5]||"",row:s[9]||0,raw:s[10],k:key};
  const sp=((WM_DATA&&WM_DATA.spare)||[]).find(y=>tuneKey(`${y[0]} - ${y[1]}`)===k); return sp&&sp[12]?{a:sp[0],t:sp[1],te:sp[5]||"",row:sp[9]||0,raw:sp[12],k:key,gid:"1528231165"}:null}
// can Edit entry write to this song: on the Song Selection List, or on the spare arrangements tab (with its boxes from the build)
const wmEditable=k=>((WM_DATA&&WM_DATA.songs)||[]).some(s=>s[10]&&tuneKey(`${s[0]} - ${s[1]}`)===k)||((WM_DATA&&WM_DATA.spare)||[]).some(s=>s[12]&&tuneKey(`${s[0]} - ${s[1]}`)===k);
const wmTabName=x=>x&&x.gid==="1528231165"?"the spare arrangements tab":"the Song Selection List";
document.addEventListener("click",e=>{const b=e.target.closest("[data-wmssl]"); if(!b||!WM||WM_SSL.busy)return; WM_SSL={k:WM_SSL.k===b.dataset.wmssl?"":b.dataset.wmssl,busy:false,res:null}; acctDraw()});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-wmsslgo]"); if(!b||!WM||WM_SSL.busy||!hostRunOk())return; const x=wmSslItem(WM_SSL.k); if(!x)return;
  const f=b.closest(".wmssl"), rate={}; f.querySelectorAll("[data-wmsslr]").forEach(i=>{const v=i.value.trim().replace(",","."); if(v)rate[i.dataset.wmsslr]=v}); const comment=(f.querySelector("#wmsslc")||{}).value||"";
  const chBox=f.querySelector('[data-wmssled="ch"]'), tuBox=f.querySelector('[data-wmssled="tu"]'), raw=x.raw||[];
  const author=chBox&&!chBox.hidden?f.querySelector("#wmsslau").value.trim():null, tunings={};
  if(tuBox&&!tuBox.hidden)tuBox.querySelectorAll("[data-wmsslt]").forEach(i=>{const v=i.value.trim(), pi=+i.dataset.wmsslt; if(v!==String(raw[6+pi]||"").trim())tunings[pi]=v});
  const chEd=author!=null&&author!==String(x.au||"").trim(), tuEd=Object.keys(tunings).length;
  for(const [pi,v] of Object.entries(rate))if(!/^(10|[1-9])(\.5)?$/.test(v)||+v>10){WM_SSL.res={ok:false,error:`${PATHS[pi]}: a rating is a whole number or a .5 from 1 to 10 (like 4 or 4.5).`}; acctDraw(); return}
  if(!Object.keys(rate).length&&!comment.trim()&&!chEd&&!tuEd){WM_SSL.res={ok:false,error:"Type a rating or a comment, or change the charter or a tuning."}; acctDraw(); return}
  if(!confirm(`Write to ${wmTabName(x)} for ${x.a} - ${x.t}?${Object.keys(rate).length?"\n"+Object.entries(rate).map(([pi,v])=>`${PATHS[pi]}: ${v}`).join(", "):""}${comment.trim()?`\nComment: “${comment.trim()}”`:""}${chEd?`\nCharter: ${author||"(empty)"}`:""}${tuEd?"\n"+Object.entries(tunings).map(([pi,v])=>`${PATHS[pi]} tuning: ${v||"(cleared)"}`).join("\n"):""}`))return;
  WM_SSL.busy=true; WM_SSL.res=null; acctDraw();
  const res=await hostRunCall("ssl",undefined,{row:x.row,artist:x.a,title:x.t,...(x.gid==="1528231165"?{gid:x.gid}:{}),rate,comment,...(chEd?{author}:{}),...(tuEd?{tunings}:{})}); try{runLogSave("ssl",res)}catch(z){}
  if(res&&res.ok)try{wmSslApply(x,{rate,comment:comment.trim(),author:chEd?author:null,tunings:tuEd?tunings:null},res)}catch(z){}
  WM_SSL.busy=false; WM_SSL.res=res&&!res.ok&&/Unknown request/.test(res.error||"")?{ok:false,error:"The sheet's script needs the updated drandTools.gs for this."}:res; acctDraw()});
// After a save, the page shows it straight away (the sheet has it already; the next site update reads it back): the charter,
// the tunings, the ratings (each box as the sheet's script wrote it, and the song's rating from its boxes as the build works
// it out) and the comment, in the song's lists here and in this week's picks. A song in Needs testing stays there until the next
// site update, even once it's rated.
const wmRating=(...v)=>{const n=[]; v.forEach(y=>{y=String(y||"").trim().replace(",","."); const m=/^(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)$/.exec(y); if(m)n.push((+m[1]+ +m[2])/2); else if(/^\d+(?:\.\d+)?$/.test(y))n.push(+y)}); if(!n.length)return null; return Math.min(10,Math.max(1,Math.round(n.reduce((a,b)=>a+b,0)/n.length*2)/2))};
function wmSslApply(x,ed,res){const k=tuneKey(`${x.a} - ${x.t}`), D=WM_DATA||{}, d=new Date(), day=`${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}`;
  const who=(ACCT.claim&&ACCT.claim.player)||"", cmt=(ed.comment||"").replace(/\((cdlc not found|abandoned|new charter|new update)\)/ig," ").replace(/\s+/g," ").trim(), line=cmt?`"${cmt}" - comment by ${who} on ${day}`:"", done=new Set((res.rated||[]).map(n=>PATHS.indexOf(n)));
  // [list, its charter, ratings, comments and boxes positions]
  [[D.songs,2,3,8,10],[D.test,2,3,11,10],[D.spare,2,3,8,12]].forEach(([L,ia,ir,ic,ib])=>(L||[]).forEach(s=>{if(tuneKey(`${s[0]} - ${s[1]}`)!==k)return;
    if(ed.author!=null)s[ia]=ed.author;
    const b=s[ib]; if(Array.isArray(b)){
      done.forEach(pi=>{if(pi<0)return; const v=ed.rate[pi]; if(v==null)return; b[res.asFirst?pi:3+pi]=String(v);
        if(Array.isArray(s[ir])&&s[ir][pi]!==null||L!==D.spare)s[ir][pi]=wmRating(b[pi],b[3+pi])});
      if(ed.tunings)Object.entries(ed.tunings).forEach(([pi,v])=>{b[6+ +pi]=v})}
    else if(L===D.spare)done.forEach(pi=>{if(pi>=0&&ed.rate[pi]!=null&&s[ir][pi]!==null)s[ir][pi]=+ed.rate[pi]});
    if(L===D.test&&Array.isArray(s[8]))s[8]=s[8].filter(pi=>!done.has(pi));
    if(line)s[ic]=s[ic]?`${s[ic]}\n${line}`:line}));
  if(ed.tunings){const t=TUNINGS[k]=(TUNINGS[k]||["","",""]).slice(); Object.entries(ed.tunings).forEach(([pi,v])=>{t[+pi]=v})}
  // this week's picks keep their own copy of the charter and ratings
  const P=WM&&WM.prop; if(P&&P.slots){let ch=false; P.slots.forEach(z=>{if(tuneKey(`${z.a} - ${z.t}`)!==k)return; if(ed.author!=null){z.au=ed.author; ch=true}
    done.forEach(pi=>{if(pi>=0&&ed.rate[pi]!=null&&Array.isArray(z.r)){const src=[...(D.songs||[]),...(D.test||[])].find(s=>tuneKey(`${s[0]} - ${s[1]}`)===k); const v=src&&src[3]?src[3][pi]:+ed.rate[pi]; if(v!=null){z.r=z.r.slice(); z.r[pi]=v; ch=true}}})}); if(ch)try{wmSave()}catch(z){}}}
// a band's songs played in the championship: the average difficulty rating on each path (each song and path once, its latest
// rating), to help guess a "?" (Needs testing). band (lowercased) -> {n: songs, p: [[sum, count] × 3]}
// the past year's crowd favorites: like the Songs tab's pink bands, the top 20 most popular bands (different players) that aren't
// in the top 20 most featured, counting only the challenges of the last 52 weeks (this week included)
let WM_CFY=null;
function wmCrowdYear(){if(WM_CFY)return WM_CFY; const Y=cur[0]-51, feat={}, play={}, low=a=>String(a).toLowerCase().replace(/\s+/g," ").trim();
  Object.entries(SB.weeks).forEach(([w,ch])=>{if(+w>cur[0]||+w<Y)return; ch.forEach(c=>{if(!c[3]||/^n\/a$/i.test(c[3])||!tierOf(c[2]))return; const a=low(splitSong(c[3])[0]); feat[a]=(feat[a]||0)+1;
    const st=play[a]=play[a]||new Set(); st.sc=(st.sc||0)+c[6].length; c[6].forEach(e=>st.add(SB.names[e[0]].replace(/[*~]+$/,"").toLowerCase()))})});
  const top=(o,sc={})=>new Set(Object.entries(o).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||(sc[b[0]]||0)-(sc[a[0]]||0)||a[0].localeCompare(b[0])).slice(0,20).map(x=>x[0]));
  const F=top(feat), Pp=top(Object.fromEntries(Object.entries(play).map(([a,st])=>[a,st.size])),Object.fromEntries(Object.entries(play).map(([a,st])=>[a,st.sc]))); return WM_CFY={Y,set:new Set([...Pp].filter(a=>!F.has(a))),pop:Object.fromEntries(Object.entries(play).map(([a,st])=>[a,[st.size,st.sc]]))}}
let WM_BAND=null;
function wmBandAvg(){if(WM_BAND)return WM_BAND; const last={};
  Object.keys(SB.weeks).map(Number).sort((a,b)=>a-b).forEach(w=>SB.weeks[w].forEach(c=>{const t=String(c[3]||""), i=t.indexOf(" - "), r=+c[4]; if(i<1||c[4]==null||c[4]===""||isNaN(r))return;
    last[t.toLowerCase()+"|"+c[0]]={b:t.slice(0,i).trim().toLowerCase(),song:t.toLowerCase(),pi:c[0],r}}));
  const B={}; Object.values(last).forEach(x=>{const o=B[x.b]=B[x.b]||{songs:new Set(),p:[[0,0],[0,0],[0,0]]}; o.songs.add(x.song); o.p[x.pi][0]+=x.r; o.p[x.pi][1]++});
  return WM_BAND=B}
// Temporarily removed: songs taken out with ✕ (the whole song, or one arrangement) stay out, 🔀 and Fill and new weeks included,
// until restored ("Restore", or "Restore all"; an arrangement taken off a song still in the week is put back on it instead)
function wmRemovedSection(P){const nm=k=>{const x=(WM_DATA.songs||[]).find(s=>tuneKey(`${s[0]} - ${s[1]}`)===k)||((WM_DATA.test||[]).find(s=>tuneKey(`${s[0]} - ${s[1]}`)===k)); return x?`${x[0]} - ${x[1]}`:k};
  const R=(P.rej||[]).map(k=>({k,t:nm(k),what:"the whole song"})), S=(P.rejSpot||[]).map(v=>{const [k,pi,cls]=v.split("|"); return {k,v,t:nm(k),what:cls==="G"?`God of ${PATHS[+pi]}`:`${PATHS[+pi]} ${WM_CLS[cls]||cls}`}});
  const all=[...R,...S]; if(!all.length)return "";
  return `<details class="wmfold wmremoved" data-wmdet="removed"${WM_DET.removed?" open":""}><summary>Temporarily removed (${all.length})</summary><p class="dim wmnote">Taken out with ✕, so 🔀 and the Fill buttons skip them until you restore them. <button type="button" class="btn ghost small" data-wmunall>↩ Restore all</button></p>
    <ul class="wmrml">${all.map(x=>`<li><span>${esc(x.t)} <span class="dim">· ${esc(x.what)}</span></span><button type="button" class="btn ghost small" ${x.v?`data-wmunspot="${esc(x.v)}"`:`data-wmunrej="${esc(x.k)}"`}>↩ Restore</button></li>`).join("")}</ul></details>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-wmunall]"); if(!b||!WM||!WM.prop||WM.busy)return; const P=WM.prop;
  (P.rejSpot||[]).slice().forEach(v=>{const [k,pi,cls]=v.split("|"), i=P.slots.findIndex(x=>tuneKey(`${x.a} - ${x.t}`)===k&&x.cls===cls&&!x.paths.includes(+pi)); if(i>=0)wmPutBack(i,+pi)});
  P.rej=[]; P.rejSpot=[]; WM_RJ=null; wmSave(); acctDraw()});
document.addEventListener("click",e=>{const a=e.target.closest("[data-wmunrej],[data-wmunspot]"); if(!a||!WM||!WM.prop||WM.busy)return; const P=WM.prop;
  if(a.dataset.wmunrej!=null)P.rej=(P.rej||[]).filter(k=>k!==a.dataset.wmunrej);
  else{const v=a.dataset.wmunspot, [k,pi,cls]=v.split("|"), i=P.slots.findIndex(x=>tuneKey(`${x.a} - ${x.t}`)===k&&x.cls===cls&&!x.paths.includes(+pi));
    if(i>=0)wmPutBack(i,+pi); else P.rejSpot=(P.rejSpot||[]).filter(x=>x!==v)}
  WM_RJ=null; wmSave(); acctDraw()});
// a tester's name with their rating confidence, as on the Week Maker's picks. A second tester cell naming several
// testers ("L: Mikson R, B: drand") is shown as written
function wmConfTxt(n,C){n=String(n||""); const c=(C||wmConf())[n.toLowerCase()]; if(!c&&/[:,]/.test(n))return esc(n); const k=c||{n:0,lv:0};
  return `${esc(n)} (${k.lv?`${["","low","medium","high"][k.lv]} confidence: ${k.n} rating${k.n===1?"":"s"} on this site`:"low confidence: no ratings on this site"})`}
function wmTestSection(P){const L=wmTest(P), n=((WM_DATA&&WM_DATA.test)||[]).length; if(!n)return "";
  const SSL=`https://docs.google.com/spreadsheets/d/1HzgY90kLwyGqzJ-R64v8lmpeQMMhhxwGwUlenepIgms/edit?gid=783523676#gid=783523676`, tune=(x,pi)=>{try{return tuneOf(`${x.a} - ${x.t}`,pi)}catch(e){return ""}};
  const show=WM_DET.testAll?L:L.slice(0,20), conf=wmConf();
  // held-back songs by this year's crowd favorite bands (those not already listed above)
  const CY=wmCrowdYear(), inL=new Set(L.map(x=>x.k)), CF=wmTest(P,true).filter(x=>!inL.has(x.k)&&CY.set.has(String(x.a).toLowerCase().replace(/\s+/g," ").trim())),
    // crowd favorites go from the band's lowest average difficulty to the highest: its average on the paths this song needs
    // rated, or on all its paths when it has none there; bands with no average yet go last
    BA=wmBandAvg(), cfAvg=x=>{const o=BA[String(x.a).toLowerCase().trim()]; if(!o)return Infinity; const av=ps=>{const v=ps.filter(pi=>o.p[pi][1]).map(pi=>o.p[pi][0]/o.p[pi][1]); return v.length?v.reduce((t,y)=>t+y,0)/v.length:null};
      const q=av(x.q||[]); return q!=null?q:av([0,1,2])??Infinity};
  CF.sort((a,b)=>{const A=cfAvg(a), B=cfAvg(b); return (A===B?0:A-B)||`${a.a} - ${a.t}`.localeCompare(`${b.a} - ${b.t}`)});
  const row=x=>{const tu=[...new Set(x.f.map(pi=>tune(x,pi)).filter(Boolean))];
    return `<li><span class="wmp">${[0,1,2].map(pi=>x.q.includes(pi)?`<span class="wmq" title="${PATHS[pi]}: not rated yet"><b>${"LRB"[pi]}</b><i>?</i></span>`:`<span class="${x.r[pi]!=null?"on":""}"${x.r[pi]!=null?` title="${PATHS[pi]} ${x.r[pi]}: ${WM_CLS[wmCls(x.r[pi])]}"`:""}><b>${"LRB"[pi]}</b><i>${x.r[pi]!=null?x.r[pi]:""}</i></span>`).join("")}</span>
      <span class="wmbtns">${(()=>{const m=/\/cdlc\/(\d+)/.exec(x.dl||""); return m?igPill(m[1]):""})()}${x.row?`<a class="dl wmsslp" href="${SSL.replace("gid=783523676#gid=783523676",`gid=${x.gid}#gid=${x.gid}&range=A${x.row}`)}" target="_blank" rel="noopener" title="Open the Song Selection List${x.sp?"'s spare arrangements tab":""} at this song (row ${x.row})">📄 SSL</a>`:""}${x.raw&&hostRunOk()?`<button type="button" class="wmlock wmrate${WM_SSL.k===x.k?" on":""}" data-wmssl="${esc(x.k)}" aria-expanded="${WM_SSL.k===x.k}" title="Edit entry: your ratings, a comment, the charter or the tunings for this song in the Song Selection List" aria-label="Edit the entry for ${esc(x.a)} - ${esc(x.t)}">✏️</button>`:""}</span>
      <span class="wms"><b>${esc(x.a)} - ${esc(x.t)}</b><small>${x.au?esc(x.au)+" · ":""}${tu.length?esc(tu.join(" / "))+" · ":""}${x.lp?`last played Wk ${x.lp}`:"never played"}${esc(wmSpareTxt(x))}${x.te?` · rated by ${wmConfTxt(x.te,conf)}${x.te2?` and checked by ${wmConfTxt(x.te2,conf)}`:""}`:""}</small>
      ${(()=>{const o=wmBandAvg()[String(x.a).trim().toLowerCase()]; if(!o)return `<span class="wmband">No ${esc(x.a)} songs played in the championship yet</span>`;
        return `<span class="wmband">${esc(x.a)} songs played: ${[0,1,2].map(pi=>`<b style="color:${PATH_C[pi]}">${"LRB"[pi]}</b> ${o.p[pi][1]?`${(o.p[pi][0]/o.p[pi][1]).toFixed(1)} (avg from ${o.p[pi][1]} song${o.p[pi][1]===1?"":"s"})`:"–"}`).join(" · ")}</span>`})()}
      <span class="wmqn">Needs a rating: ${esc(x.q.map(pi=>PATHS[pi]).join(", "))}${x.fill.length?` · could fill the empty ${esc(x.fill.map(pi=>`${PATHS[pi]} ${WM_CLS[wmCls(x.r[pi])]}`).join(", "))} spot${x.fill.length>1?"s":""}`:""}</span>${x.cm?`<span class="wmcm">${esc(x.cm).replace(/\n/g,"<br>")}</span>`:""}</span>${WM_SSL.k===x.k?wmSslForm(x):""}</li>`};
  return `<details class="wmfold wmtest" data-wmdet="test"${WM_DET.test?" open":""}><summary>🧪 Needs testing to fill (${L.length})${CF.length?` <span class="cfav">and crowd favorites (${CF.length})</span>`:""}</summary>
    <p class="dim wmnote">Songs held back from the Week Maker because an arrangement isn't rated yet (“?”), ${n} in all. ${L.length?`These ${L.length} could fill a spot left empty this week with the ratings they have, so they're worth testing first.`:wmEmpty(P,"main").length||wmEmpty(P,"bonus").length?"None could fill a spot left empty this week with the ratings they have.":"No spot is empty this week."} Once the “?” has a rating in the Song Selection List, the song is suggested again from the next site update.</p>
    ${L.length?`<ul class="wml">${show.map(row).join("")}</ul>${L.length>20?`<button type="button" class="btn ghost small" data-wmtestall>${WM_DET.testAll?"Show the first 20":`Show all ${L.length}`}</button>`:""}`:""}${CF.length?`<p class="wmnote"><b class="cfav">${CF.length} by the past year's crowd favorite bands</b> <span class="dim">(the most popular bands that aren't among the most featured ones), worth testing too:</span></p><ul class="wml">${CF.map(row).join("")}</ul>`:""}</details>`}
// 🎯 Fill pool: for every spot this week (empty or not), the top 5 songs the Week Maker could pick from for it (never played, or
// played over a year ago; not taken out, blocked or already in this week), in the order Fill ranks them: nothing left unused first,
// then (God of…) the most played paths, never played before played over a year ago, the prioritized tunings, fewer unused, more
// spots filled, favorite tab authors, the testers' rating confidence. Any arrangement it would leave unused is named (its class on
// that path already has a song); Fill only takes the ones that leave nothing unused
function wmPoolSection(P){const o=P.opts||{}, cl=["B","I","A","M"], E=["main","bonus"].flatMap(kd=>wmEmpty(P,kd).map(n=>n.pi+"|"+n.cls+"|"+kd)), EK=new Set(E),
    spots=cl.concat(o.god&&!wmGodOn()?["G"]:[]).flatMap(c=>[0,1,2].map(pi=>({pi,cls:c,kd:"main"}))).concat(o.bonus?WM_BCLS.flatMap(c=>[0,1,2].filter(pi=>wmBonusHas(o,c,pi)).map(pi=>({pi,cls:c,kd:"bonus"}))).filter(n=>!(P.skips||[]).some(x=>x.cls===n.cls&&x.pi===n.pi)):[]);
  if(!spots.length)return "";
  const ES=new Set(E.map(k=>k.split("|").slice(0,2).join("|"))), on=new Set(P.slots.map(x=>tuneKey(`${x.a} - ${x.t}`))), pool=wmPool(()=>0,P.rej,P.rejSpot,"god").filter(x=>!on.has(x.k)),
    tune=(x,pi)=>{try{return tuneOf(`${x.a} - ${x.t}`,pi)}catch(e){return ""}}, tP=wmTunes(), GW=wmGodW().W,
    td=(x,f)=>tP.length?Math.max(...f.map(pi=>Math.min(...tP.map(q=>wmTuneDist(tune(x,pi),q))))):0;
  const groups=spots.map(n=>{const now=P.slots.find(x=>x.kind===n.kd&&x.cls===n.cls&&wmOn(x).includes(n.pi)), open=new Set([...ES,n.pi+"|"+n.cls]);
    const L=pool.filter(x=>x.r[n.pi]!=null&&wmCls(x.r[n.pi])===n.cls&&!x.no.has(n.pi)&&(n.kd!=="bonus"||wmBonusSrc(o,n.cls,n.pi).includes(wmSrcOf(x)))).map(x=>{const un=[0,1,2].filter(pi=>x.r[pi]!=null&&!open.has(pi+"|"+wmCls(x.r[pi]))),
        also=[0,1,2].filter(pi=>pi!==n.pi&&x.r[pi]!=null&&ES.has(pi+"|"+wmCls(x.r[pi]))), f=[n.pi,...also];
      return {x,un,also,gs:n.cls==="G"?f.filter(pi=>wmCls(x.r[pi])==="G").reduce((t,pi)=>t+GW[pi],0):0,td:td(x,f),nf:f.length}})
    .sort((a,b)=>(a.un.length>0)-(b.un.length>0)||b.gs-a.gs||a.x.tier-b.x.tier||a.td-b.td||a.un.length-b.un.length||b.nf-a.nf||b.x.fav-a.x.fav||b.x.cf-a.x.cf||`${a.x.a} - ${a.x.t}`.localeCompare(`${b.x.a} - ${b.x.t}`));
    return {n,L,now,empty:EK.has(n.pi+"|"+n.cls+"|"+n.kd)}});
  const max=5;
  const row=(g,y)=>{const x=y.x, n=g.n, sk=`${x.k}@pool${n.pi}${n.cls}${n.kd}`, sx=WM_SSL.k===sk?wmSslItem(sk):null, rateOk=hostRunOk()&&wmEditable(x.k), tu=[...new Set([n.pi,...y.also].map(pi=>tune(x,pi)).filter(Boolean))];
    return `<li class="${sx?"wmsslon":""}"><span class="wmp">${[0,1,2].map(pi=>`<span class="${x.r[pi]!=null&&(pi===n.pi||y.also.includes(pi))?"on":""}"${x.r[pi]!=null?` title="${PATHS[pi]} ${x.r[pi]}: ${WM_CLS[wmCls(x.r[pi])]}"`:""}><b>${"LRB"[pi]}</b><i>${x.r[pi]!=null?x.r[pi]:""}</i></span>`).join("")}</span>
      <span class="wmbtns">${x.ln?igPill(x.ln):""}${wmSslPill(x.k)}${rateOk?`<button type="button" class="wmlock wmrate${sx?" on":""}" data-wmssl="${esc(sk)}" aria-expanded="${!!sx}" title="Edit entry: your ratings, a comment, the charter or the tunings for this song in the Song Selection List" aria-label="Edit the entry for ${esc(x.a)} - ${esc(x.t)}">✏️</button>`:""}${["main"].concat(o.bonus?["bonus"]:[]).map(kd=>`<button type="button" class="wmlock wmaddb" data-wmaddp="${esc(`${x.k}|${n.pi}|${n.cls}|${kd}`)}" title="Add as the ${esc(name({...n,kd}))}${kd==="main"?" song":""} this week${(()=>{const h=P.slots.find(z=>z.kind===kd&&z.cls===n.cls&&wmOn(z).includes(n.pi)); return h?`, in place of ${esc(h.a)} - ${esc(h.t)} there`:""})()}, plus any other empty ${kd} spot it fills" aria-label="Add ${esc(x.a)} - ${esc(x.t)} as the ${esc(name({...n,kd}))}">${kd==="main"?"➕":"🎁"}</button>`).join("")}</span>
      <span class="wms"><b>${esc(x.a)} - ${esc(x.t)}</b><small>${x.au?esc(x.au)+" · ":""}${tu.length?esc(tu.join(" / "))+" · ":""}${x.lp?`last played Wk ${x.lp}`:"never played"}${esc(wmSpareTxt(x))}${x.te?` · rated by ${wmConfTxt(x.te)}${x.te2?` and checked by ${wmConfTxt(x.te2)}`:""}`:""}</small>
      ${y.un.length?`<span class="wmun">⚠ Would leave unused: ${esc(y.un.map(pi=>`${PATHS[pi]} ${x.r[pi]} (${WM_CLS[wmCls(x.r[pi])]} already has a song)`).join(", "))}</span>`:`<span class="wmpok">✓ Leaves nothing unused${y.also.length?`, and also fills the empty ${esc(y.also.map(pi=>`${PATHS[pi]} ${WM_CLS[wmCls(x.r[pi])]}`).join(", "))} spot${y.also.length>1?"s":""}`:""}</span>`}</span>${sx?wmSslForm(sx):""}</li>`};
  const name=n=>n.cls==="G"?`God of ${PATHS[n.pi]}`:`${PATHS[n.pi]} ${WM_CLS[n.cls]}${n.kd==="bonus"?" bonus":""}`;
  return `<details class="wmfold wmpool" data-wmdet="pool"${WM_DET.pool?" open":""}><summary>🎯 Fill pool: the top ${max} for each spot</summary>
    <p class="dim wmnote">For each spot this week, empty or not, the ${max} songs Fill would pick first: never played, or played over a year ago, and not taken out, blocked or already in this week. Fill only takes songs that leave nothing unused, so the ones marked ⚠ stay out unless you change the week around them.</p>
    ${groups.map(g=>`<h5 style="color:${WM_CC[g.n.cls]}">${esc(name(g.n))} <span class="dim">· ${g.empty?`<b class="wmpemp">empty</b>`:g.now?`now: ${esc(g.now.a)} - ${esc(g.now.t)}`:"not proposed"} · ${g.L.length} in the pool</span></h5>${g.L.length?`<ul class="wml">${g.L.slice(0,max).map(y=>row(g,y)).join("")}</ul>`:`<p class="dim wmnote">No song in the pool is rated ${esc(g.n.cls==="G"?`God of… on ${PATHS[g.n.pi]}`:`${WM_CLS[g.n.cls]} on ${PATHS[g.n.pi]}`)}.</p>`}${g.L.length<max?wmPoolBands(g.n):""}`).join("")}</details>`}
// when a spot has fewer than 5 songs in the pool: the bands whose songs played in the championship average that spot's class
// on its path, most popular in the past year first (different players who posted a score on their songs), as places to look
// for more songs to add to the Song Selection List. For God of… it's the bands averaging 9.5 or more on that path (so at least one
// of their songs played was rated 9.5 or more there), as songs worth testing for a God of… spot
function wmPoolBands(n){const BA=wmBandAvg(), CY=wmCrowdYear(), pop=CY.pop||{}, low=a=>String(a).toLowerCase().replace(/\s+/g," ").trim(), name={};
  Object.values(SB.weeks).forEach(ch=>ch.forEach(c=>{const t=String(c[3]||""), i=t.indexOf(" - "); if(i>0)name[low(t.slice(0,i))]=t.slice(0,i).trim()}));
  const L=Object.entries(BA).map(([b,o])=>{const k=low(b), c=o.p[n.pi]; return {k,c,avg:c[1]?c[0]/c[1]:null,p:pop[k]||[0,0]}})
    .filter(x=>x.avg!=null&&(n.cls==="G"?x.avg>=9.5:wmCls(x.avg)===n.cls)&&x.p[0]>0).sort((a,b)=>b.p[0]-a.p[0]||b.p[1]-a.p[1]||a.k.localeCompare(b.k)).slice(0,5);
  const what=n.cls==="G"?`9.5 or more on ${PATHS[n.pi]}`:`${WM_CLS[n.cls]} on ${PATHS[n.pi]}`;
  return `<p class="dim wmnote wmpbh">🔎 Bands that average ${esc(what)}${n.cls==="G"?", worth testing for God of…":""}, most popular in the past year first:</p>${L.length?`<ul class="wmpb">${L.map(x=>`<li><b>${esc(name[x.k]||x.k)}</b> <span class="dim">· ${PATHS[n.pi]} ${x.avg.toFixed(1)} (avg from ${x.c[1]} song${x.c[1]===1?"":"s"}) · ${x.p[0]} player${x.p[0]===1?"":"s"} in the past year</span></li>`).join("")}</ul>`:`<p class="dim wmnote">None played in the past year.</p>`}`}
// ➕ / 🎁 on a Fill pool song: it takes that spot this week as a main or bonus song (the song there loses that spot), plus any
// other empty spot of the same kind its other arrangements fill
function wmAddPick(k,pi,cls,kind){const P=WM.prop; if(!P)return; const x=wmPool(()=>0,P.rej,P.rejSpot,"god").find(y=>y.k===k); if(!x||x.r[pi]==null)return;
  const E=new Set(wmEmpty(P,kind).map(m=>m.pi+"|"+m.cls)), f=[pi,...[0,1,2].filter(q=>q!==pi&&x.r[q]!=null&&!(x.no&&x.no.has(q))&&E.has(q+"|"+wmCls(x.r[q])))];
  f.forEach(q=>{const c=wmCls(x.r[q]); P.slots.forEach(z=>{if(z.kind===kind&&z.cls===c&&z.paths.includes(q)){z.paths=z.paths.filter(v=>v!==q); if(z.rx)z.rx=z.rx.filter(v=>v!==q)}})});
  P.slots=P.slots.filter(z=>z.paths.length);
  [...new Set(f.map(q=>wmCls(x.r[q])))].forEach(c=>P.slots.push({cls:c,kind,paths:f.filter(q=>wmCls(x.r[q])===c),a:x.a,t:x.t,au:x.au,r:x.r,te:x.te,te2:x.te2||"",ln:x.ln||"",lp:x.lp,sp:x.sp}));
  P.none=(P.none||[]).filter(m=>!(m.kind===kind&&f.some(q=>m.pi===q&&m.cls===wmCls(x.r[q]))))}
document.addEventListener("click",e=>{const b=e.target.closest("[data-wmaddp]"); if(!b||!WM||WM.busy)return; const [k,pi,cls,kind]=b.dataset.wmaddp.split("|"); wmAddPick(k,+pi,cls,kind); WM_RJ=null; wmSave(); acctDraw()});
function wmSection(){if(!WM_DATA&&WM_DATA_V){wmDataLoad(); return WM_DATA_ST==="failed"?`<div class="acctsec"><h3>Week Maker</h3><p class="dim">The Song Selection List couldn't be loaded.</p><div class="row"><button type="button" class="btn small" data-wmdataretry>Try again</button></div></div>`:`<div class="acctsec"><h3>Week Maker</h3><p class="dim">Loading the Song Selection List…</p></div>`}
  if(!WM_DATA||!(WM_DATA.songs||[]).length)return `<div class="acctsec"><h3>Week Maker</h3><p class="dim">The Song Selection List hasn't been read yet. It's read on the next site update.</p></div>`;
  wmLoad(); if(!WM||WM.busy)return `<div class="acctsec"><h3>Week Maker</h3><p class="dim">Loading…</p></div>`;
  if(!ACCT.rows)try{acctLoadWeek().then(()=>{if(ACCT.tab==="wm")acctDraw()})}catch(e){}
  const P=wmCurrent(), conf=wmConf(), fav=new Set((WM.favs||[]).map(x=>x.toLowerCase())), god=wmGodOn(), tune=(s,pi)=>{try{return tuneOf(`${s.a} - ${s.t}`,pi)}catch(e){return ""}};
  const authors=[...new Set(WM_DATA.songs.map(s=>s[2]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"}));
  /* a song's rated arrangements it isn't used for this week, and why */
  const unusedOf=s=>{const k=tuneKey(`${s.a} - ${s.t}`), used=new Set(P.slots.filter(x=>tuneKey(`${x.a} - ${x.t}`)===k).flatMap(x=>x.paths));
    const r=s.ra||s.r;   // (a God of… pick from SSL - Played: all its paths, not just the ones rated 10)
    return [0,1,2].filter(pi=>r[pi]!=null&&!used.has(pi)).map(pi=>{const c=wmCls(r[pi]); if((P.rejSpot||[]).includes(`${k}|${pi}|${c}`))return `${PATHS[pi]} ${r[pi]} (taken off with ✕)`;
      return `${PATHS[pi]} ${r[pi]} (${c==="G"?(P.opts.god?"God of… already has a song":"no God of… song this week"):P.skips.some(x=>x.cls===c&&x.pi===pi)&&P.slots.some(x=>x.cls===c&&x.kind==="main"&&x.paths.includes(pi))?`${WM_CLS[c]} already has a song and its bonus is left out`:`${WM_CLS[c]} already has a song`})`})};
  const lastP=wmLast(), L=new Set(P.locked||[]);
  const slot=s=>{const si=P.slots.indexOf(s), k0=tuneKey(`${s.a} - ${s.t}`), sk=`${k0}@${si}`, sx=WM_SSL.k===sk?wmSslItem(sk):null, rateOk=hostRunOk()&&wmEditable(k0), lk=L.has(k0), pl=(lastP[k0]||0)>=P.week?lastP[k0]:0, un=unusedOf(s), c=conf[(s.te||"").toLowerCase()]||{n:0,lv:0}, tu=[...new Set(s.paths.map(pi=>tune(s,pi)).filter(Boolean))];
    return `<li class="${pl?"wmplayed":""}${sx?" wmsslon":""}"><span class="wmp">${[0,1,2].map(pi=>{const u=s.paths.includes(pi), x=u&&(s.rx||[]).includes(pi);
      return u?`<span class="on${x?" rx":""}" role="button" tabindex="0" data-wmrx="${si}|${pi}" title="${x?`${PATHS[pi]} rejected. Tap to put it back`:`Tap to reject the ${PATHS[pi]} arrangement (the spot is left empty)`}"><b>${"LRB"[pi]}</b><i>${s.r[pi]!=null?s.r[pi]:""}</i></span>`:`<span><b>${"LRB"[pi]}</b><i></i></span>`}).join("")}</span><span class="wmbtns">${(()=>{const m=/\/cdlc\/(\d+)/.exec(wmLink(s)); return m?igPill(m[1]):""})()}${wmSslPill(k0)}${rateOk?`<button type="button" class="wmlock wmrate${sx?" on":""}" data-wmssl="${esc(sk)}" aria-expanded="${!!sx}" title="Edit entry: your ratings, a comment, the charter or the tunings for this song in the Song Selection List" aria-label="Edit the entry for ${esc(s.a)} - ${esc(s.t)}">✏️</button>`:""}<button type="button" class="wmlock${lk?" on":""}" data-wmlock="${si}" aria-pressed="${lk}" title="${lk?"Locked: it stays when you shuffle. Click to unlock":"Lock it so it stays when you shuffle"}" aria-label="${lk?"Unlock":"Lock"} ${esc(s.a)} - ${esc(s.t)}">${lk?"🔒":"🔓"}</button><button type="button" class="wmrej" data-wmrej="${si}" title="Reject this pick: from one spot, or everywhere it appears" aria-label="Reject ${esc(s.a)} - ${esc(s.t)}">✕</button></span><span class="wms"><b>${esc(s.a)} - ${esc(s.t)}</b>
      <small>${s.au?`<button type="button" class="wmfav${fav.has(s.au.toLowerCase())?" on":""}" data-wmfav="${esc(s.au)}" title="${fav.has(s.au.toLowerCase())?"Remove from":"Add to"} your favorite tab authors">${fav.has(s.au.toLowerCase())?"★":"☆"} ${esc(s.au)}</button> · `:""}${tu.length?esc(tu.join(" / "))+" · ":""}${s.lp?`last played Wk ${s.lp}`:"never played"}${esc(wmSpareTxt(s))}${(()=>{const d=(n,c)=>`${esc(n)} (${c.lv?`${["","low","medium","high"][c.lv]} confidence: ${c.n} rating${c.n===1?"":"s"} on this site`:"low confidence: no ratings on this site"})`;
        return s.te?` · rated by ${d(s.te,c)}${s.te2?` and checked by ${d(s.te2,conf[s.te2.toLowerCase()]||{n:0,lv:0})}`:""}`:""})()}</small>${(()=>{const cm=wmComment(s); return cm?`<span class="wmcm">${esc(cm).replace(/\n/g,"<br>")}</span>`:""})()}${(s.rx||[]).filter(pi=>s.paths.includes(pi)).map(pi=>`<span class="wmrxn">${PATHS[pi]} rejected: the ${PATHS[pi]} ${WM_CLS[s.cls]}${s.kind==="bonus"?" bonus":""} spot is left empty. Tap ${"LRB"[pi]} to put it back.</span>`).join("")}${pl?`<span class="wmplay">Played in Wk ${pl}, after this week was proposed</span>`:""}${un.length?s.lp?`<span class="wmun">⚠ Not used: ${esc(un.join(", "))}.</span><span class="wmunold">${un.length===1?"That arrangement still counts":"Those arrangements still count"} as played over a year ago, so ${un.length===1?"it":"they"} can still fill gaps another week.</span>`:`<span class="wmun">⚠ Not used: ${esc(un.join(", "))}${(()=>{const B=wmBackable(s); return B.length?` ${B.map(pi=>`<button type="button" class="btn ghost wmbackb" data-wmback="${si}|${pi}" title="Put the ${PATHS[pi]} arrangement back on this song (the song that took its spot loses it)">↩ Put ${PATHS[pi]} back</button>`).join(" ")}`:""})()}</span>`:""}${WM_RJ===si?(()=>{const k=tuneKey(`${s.a} - ${s.t}`), all=P.slots.filter(x=>tuneKey(`${x.a} - ${x.t}`)===k);
        return `<span class="wmrjm">Remove it from: ${all.flatMap(x=>x.paths.map(pi=>`<button type="button" class="btn ghost small" data-wmrjspot="${P.slots.indexOf(x)}|${pi}">${PATHS[pi]} ${WM_CLS[x.cls]}${x.kind==="bonus"?" bonus":""}</button>`)).join("")}${all.reduce((n,x)=>n+x.paths.length,0)>1?`<button type="button" class="btn ghost small" data-wmrjall="${si}">Everywhere it appears</button>`:""}<button type="button" class="btn ghost small" data-wmnever="${si}" title="Never suggest this song again (you can undo it under Never suggested)">Never suggest it</button>${s.au?`<button type="button" class="btn ghost small" data-wmblockau="${esc(s.au)}" title="Never suggest songs by this tab author (you can undo it under Blocked tab authors)">Block ${esc(s.au)}</button>`:""}<button type="button" class="btn ghost small" data-wmrjx>Cancel</button></span>`})():""}</span>${sx?wmSslForm(sx):""}</li>`};
  const EM={main:wmEmpty(P,"main"),bonus:wmEmpty(P,"bonus")};
  const blocks=Object.keys(WM_CLS).filter(cls=>P.slots.some(s=>s.cls===cls)||P.none.some(n=>n.cls===cls)||P.skips.some(n=>n.cls===cls)||EM.main.some(n=>n.cls===cls)).map(cls=>{
    const part=kind=>{const S=P.slots.filter(s=>s.cls===cls&&s.kind===kind), N=P.none.filter(n=>n.cls===cls&&n.kind===kind), K=kind==="bonus"?P.skips.filter(n=>n.cls===cls):[];
      // spots left empty since (✕, a rejected arrangement): named in their class, so it's clear which spot the Fill buttons mean
      const E=EM[kind].filter(n=>n.cls===cls&&!N.some(x=>x.pi===n.pi));
      if(!S.length&&!N.length&&!K.length&&!E.length)return ""; return `${kind==="bonus"?`<h5>Bonus</h5>`:""}${E.length?`<p class="wmempty">Empty: ${E.map(n=>PATHS[n.pi]).join(", ")}${kind==="bonus"?" bonus":""} (Needs testing below may have songs for ${E.length===1?"it":"them"})</p>`:""}<ul class="wml">${S.map(slot).join("")}</ul>${N.length?`<p class="dim wmnote">${kind==="bonus"?`No ${N.map(n=>PATHS[n.pi]).join(", ")} bonus: every song left would leave one of its arrangements unused.`:`No song left for ${N.map(n=>PATHS[n.pi]).join(", ")}.`}</p>`:""}${K.map(k=>`<p class="dim wmnote">${PATHS[k.pi]} bonus left out: ${esc(k.why)}.</p>`).join("")}${kind==="bonus"?(P.kept||[]).filter(k=>k.cls===cls).map(k=>`<p class="dim wmnote">${PATHS[k.pi]} bonus kept even though ${esc(k.why)}, so the ${PATHS[k.pi]} arrangement of ${esc(k.song)} isn't left unused.</p>`).join(""):""}`};
    return `<div class="wmcls"><h4 style="color:${WM_CC[cls]}">${WM_CLS[cls]}</h4>${part("main")}${part("bonus")}</div>`}).join("");
  return `<div class="acctsec wmsec"><h3>Week Maker <button type="button" class="btn ghost small" data-wmshuf title="Suggest a different week">🔀 Shuffle</button><button type="button" class="btn ghost small" data-wmlinkbtn aria-expanded="${!!WM_LN.open}" title="Paste a song's Ignition link to put it in the week">🔗 Add Ignition link</button>${hostRunOk()?`<button type="button" class="btn ghost small" data-wmrecheck${WM_RC.busy?" disabled":""} title="Runs a website update now, which re-reads the Song Selection List (about 3 minutes)">${WM_RC.busy?"Starting…":"🔄 Recheck the list"}</button>`:""}<a class="btn ghost small" href="https://docs.google.com/spreadsheets/d/1HzgY90kLwyGqzJ-R64v8lmpeQMMhhxwGwUlenepIgms/edit?gid=783523676#gid=783523676" target="_blank" rel="noopener" title="Open the Song Selection List spreadsheet">📄 Open SSL</a><button type="button" class="btn ghost small" data-wmcopy title="Copies the proposal's download links: click cell H5 on the Song Selection List's NewWeek tab and paste">📋 Copy links for the NewWeek tab</button></h3>
    ${WM_LN.open?`<div class="wmlink"><input id="wmlinkin" type="text" placeholder="Paste one or more Ignition links" value="${esc(WM_LN.v||"")}"><button type="button" class="btn ghost small" data-wmlinkgo="main">Add as main</button><button type="button" class="btn ghost small" data-wmlinkgo="bonus">Add as bonus</button>${WM_LN.msg?`<span class="dim">${esc(WM_LN.msg)}</span>`:""}</div>`:""}
    <p class="dim">A proposed week from the Song Selection List (${WM_DATA.songs.length} songs${(WM_DATA.spare||[]).length?` and ${WM_DATA.spare.length} with spare arrangements`:""}, read ${esc(String(WM_DATA.from||"").slice(0,10))}). Songs never played come first, then ones not played for over a year. It stays the same on all your devices until you shuffle. To use it, press 📋, click cell H5 on the NewWeek tab and paste: it puts each song's download link in its row for Lead, Rhythm and Bass.</p>
    ${WM_RC.res?WM_RC.res.ok?`<p class="fetchok">✓ Rechecking the Song Selection List (started ${esc(hostRunAt(WM_RC.at))}). The new list is in about 3 minutes: reload the page then.</p>`:`<p class="fetcherr">${esc(WM_RC.res.error||"The recheck didn't start.")}</p>`:""}
    ${WM.err?`<p class="err">Your Week Maker can't be saved yet: run build/supabase/week_maker.sql once in Supabase. (${esc(WM.err)})</p>`:WM.saveErr?`<p class="err">Couldn't save: ${esc(WM.saveErr)}</p>`:""}
    <details class="wmfold" data-wmdet="fav"${WM_DET.fav?" open":""}><summary>Favorite tab authors (${(WM.favs||[]).length})</summary><div class="wmfavs">${wmAz(WM.favs).map(a=>`<span class="wmchip">${esc(a)}<button type="button" data-wmunfav="${esc(a)}" aria-label="Remove ${esc(a)}">✕</button></span>`).join("")}
      <span class="wmadd"><input id="wmfavin" list="wmauthors" placeholder="Add a tab author"><datalist id="wmauthors">${authors.map(a=>`<option value="${esc(a)}">`).join("")}</datalist><button type="button" class="btn ghost small" data-wmaddfav>Add</button></span></div></details>
    <details class="wmfold" data-wmdet="block"${WM_DET.block?" open":""}><summary>Blocked tab authors (${(WM.opts.block||[]).length})</summary><div class="wmfavs">${wmAz(WM.opts.block).map(a=>`<span class="wmchip wmblk">${esc(a)}<button type="button" data-wmunblock="${esc(a)}" aria-label="Unblock ${esc(a)}" title="Suggest their songs again">✕</button></span>`).join("")}
      <span class="wmadd"><input id="wmblockin" list="wmauthors" placeholder="Block a tab author"><button type="button" class="btn ghost small" data-wmaddblock>Block</button></span></div></details>
    ${[["art","blockArt","Blocked artists","Block an artist","wmartists"]].map(([d,f,h,ph,dl])=>`<details class="wmfold" data-wmdet="${d}"${WM_DET[d]?" open":""}><summary>${h} (${(WM.opts[f]||[]).length})</summary><div class="wmfavs">${wmAz(WM.opts[f]).map(a=>`<span class="wmchip wmblk">${esc(a)}<button type="button" data-wmunblk="${f}" data-v="${esc(a)}" aria-label="Unblock ${esc(a)}" title="Suggest these songs again">✕</button></span>`).join("")}
      <span class="wmadd"><input id="wmin-${f}" list="${dl}" placeholder="${ph}"><button type="button" class="btn ghost small" data-wmaddblk="${f}">Block</button></span></div></details>`).join("")}
    <datalist id="wmartists">${[...new Set(WM_DATA.songs.map(s=>s[0]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"})).map(a=>`<option value="${esc(a)}">`).join("")}</datalist>
    ${(()=>{const T=wmTunes(), all=[...new Set(Object.values(TUNINGS||{}).flat().map(t=>tuneCap(t)).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
      return `<details class="wmfold" data-wmdet="tun"${WM_DET.tun?" open":""}><summary>Prioritize tunings (${T.length?esc(T.map(t=>tuneCap(t)).join(", ")):"none"})</summary><div class="wmtunes">${all.concat([""]).map(t=>`<label><input type="checkbox" data-wmtune="${esc(t)}"${T.includes(t.toLowerCase())?" checked":""}> ${t?esc(t):"No tuning listed"}</label>`).join("")}${T.length?`<button type="button" class="btn ghost small" data-wmtuneall>Clear</button>`:""}</div></details>`})()}
    ${(()=>{const o=WM.opts, S=wmBonusSpots(o), on=(c,pi)=>S.includes(c+"|"+pi), cls=c=>[0,1,2].filter(pi=>on(c,pi)),
        sum=!o.bonus?"off":WM_BCLS.map(c=>{const p=cls(c); return p.length===3?c:p.length?`${c} ${p.map(pi=>"LRB"[pi]).join("")}`:""}).filter(Boolean).join(" · ")||"none";
      return `<details class="wmfold" data-wmdet="bonus"${WM_DET.bonus?" open":""}><summary>Bonus songs (${sum})</summary><div class="wmbonus">
        <label><input type="checkbox" data-wmopt="bonus"${o.bonus?" checked":""}> Propose bonus songs</label>
        ${o.bonus?`${WM_BCLS.map(c=>{const p=cls(c); return `<div class="wmbrow"><label class="wmbc" style="color:${WM_CC[c]}" title="${WM_CLS[c]} bonus songs: tick or untick all three paths"><input type="checkbox" data-wmbcls="${c}"${p.length?" checked":""}${p.length&&p.length<3?" data-part":""}> ${WM_CLS[c]}</label><span class="wmbcls" role="group" aria-label="${WM_CLS[c]} bonus paths">${[0,1,2].map(pi=>{const A=wmBonusSrc(o,c,pi); return `<span class="wmbp${on(c,pi)?"":" off"}"><label style="color:${PATH_C[pi]}" title="${PATHS[pi]} ${WM_CLS[c]} bonus song"><input type="checkbox" data-wmbspot="${c}|${pi}"${on(c,pi)?" checked":""}> ${"LRB"[pi]}</label><span class="wmbsrc" role="group" aria-label="What the ${PATHS[pi]} ${WM_CLS[c]} bonus can be">${[["n","new","never played"],["s","spare","a spare arrangement"],["p","played","played over a year ago (then, if nothing else fits, a song from the Songs Played tab)"]].map(([k,t,tip])=>`<label title="${PATHS[pi]} ${WM_CLS[c]} bonus: ${tip}"><input type="checkbox" data-wmbsrc="${c}|${pi}|${k}"${A.includes(k)?" checked":""}${on(c,pi)?"":" disabled"}> ${t}</label>`).join("")}</span></span>`}).join("")}</span>${(()=>{const R=[0,1,2].map(pi=>({pi,...wmBonusRanked(pi,c)})); return `<span class="wmblow" title="Ranked players (in this class, FreeBird not counted) in each of the past 4 weeks' ${WM_CLS[c]} bonus challenges, Weeks ${R[0].W[0]}–${R[0].W[3]}; – when there was no such bonus; 1 or fewer highlighted">Ranked, past 4 weeks: ${R.map(x=>`<b style="color:${PATH_C[x.pi]}">${"LRB"[x.pi]}</b> ${x.n.map(v=>v==null?"–":v<=1?`<b class="wmblo">${v}</b>`:v).join(" · ")}`).join("&ensp;")}</span>`})()}</div>`}).join("")}
        <p class="dim wmbnote">Each path fills with what's ticked: <b>new</b> never played, <b>spare</b> a spare arrangement, <b>played</b> played over a year ago (and, if nothing else fits, a song from the Songs Played tab).</p>`:""}</div></details>`})()}
    <div class="wmopts">${god?`<span class="dim">A God of… challenge is in progress.</span>`:`<label><input type="checkbox" data-wmopt="god"${WM.opts.god?" checked":""}> Propose a God of… song</label>`}<label title="Prefer songs whose testers leave more difficulty ratings on this site, and songs checked by a second tester"><input type="checkbox" data-wmopt="conf"${WM.opts.conf!==false?" checked":""}> Use tester rating confidence</label><label title="Off: a song played before can leave arrangements unused (they still count as played over a year ago). On: it's only picked when every arrangement it has fills a spot this week"><input type="checkbox" data-wmopt="playedAll"${WM.opts.playedAll?" checked":""}> Played songs use all their arrangements</label></div>
    ${(()=>{const b=[["main","Fill empty main spots"],["bonus","Fill empty bonus spots"]].filter(([k])=>wmEmpty(P,k).length);
      return b.length?`<div class="wmfill">${b.map(([k,l])=>`<button type="button" class="btn ghost small" data-wmfill="${k}" title="Fills them with songs that leave none of their arrangements unused">${l} (${wmEmpty(P,k).length})</button><span class="dim">${esc(wmEmpty(P,k).map(n=>n.cls==="G"?`God of ${PATHS[n.pi]}`:`${PATHS[n.pi]} ${WM_CLS[n.cls]}`).join(", "))}</span>${WM_FILLMSG[k]==="none"?`<span class="dim">No song left fills them without leaving an arrangement unused.</span>`:""}`).join("")}</div>`:""})()}
    ${blocks}${(()=>{try{return wmPoolSection(P)}catch(e){console.error(e); return ""}})()}${(()=>{try{return wmTestSection(P)}catch(e){console.error(e); return ""}})()}${(()=>{try{return wmRemovedSection(P)}catch(e){console.error(e); return ""}})()}${(WM.opts.never||[]).length?`<details class="wmnever"><summary>Never suggested (${WM.opts.never.length})</summary>${WM.opts.never.map(x=>`<span class="wmchip">${esc(x.n)}<button type="button" data-wmunnever="${esc(x.k)}" aria-label="Suggest ${esc(x.n)} again" title="Suggest it again">✕</button></span>`).join("")}</details>`:""}</div>`}
// the proposal's download links for the Song Selection List's NewWeek tab, pasted at H5 (the tab fills in the rest from each link):
// one link per row for each path's Beginner … Masterclass Bonus and God of… rows (H5:H13 Lead, H16:H24 Rhythm, H27:H35 Bass), the
// rows between as the tab has them. A row without a song is pasted empty. The links are copied as written in the sheet.
function wmSheetTsv(P){const L=[];
  const row=(pi,cls,kind)=>{const s=P.slots.find(x=>x.cls===cls&&x.kind===kind&&wmOn(x).includes(pi)); return s?String(wmLink(s)||"").replace(/\s+/g,""):""};
  [0,1,2].forEach(pi=>{if(pi===1)L.push("","Ignition4 download link"); if(pi===2)L.push("","");
    ["B","I","A","M"].forEach(c=>{L.push(row(pi,c,"main"),row(pi,c,"bonus"))}); L.push(row(pi,"G","main"))});
  return L.join("\n")}
// 🔄 recheck: the same website update as the Host tab's button, which re-reads the Song Selection List (hosts and admins)
let WM_RC={busy:false,res:null,at:0};
document.addEventListener("click",async e=>{const b=e.target.closest("[data-wmrecheck]"); if(!b||WM_RC.busy||!hostRunOk())return;
  WM_RC={busy:true,res:null,at:0}; acctDraw(); const res=await hostRunCall("update"); WM_RC={busy:false,res,at:Date.now()}; acctDraw(); try{runLogSave("update",res)}catch(x){}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-wmcopy]"); if(!b||!WM||!WM.prop)return; const t=wmSheetTsv(WM.prop);
  try{await navigator.clipboard.writeText(t)}catch(x){const a=document.createElement("textarea"); a.value=t; document.body.appendChild(a); a.select(); try{document.execCommand("copy")}catch(y){} a.remove()}
  b.textContent="Copied ✓"; setTimeout(()=>{b.textContent="📋 Copy links for the NewWeek tab"},2500)});
document.addEventListener("click",e=>{if(!WM||WM.busy)return; const t=e.target;
  if(t.closest("[data-wmlinkbtn]")){WM_LN={open:!WM_LN.open}; acctDraw(); if(WM_LN.open){const i=$("wmlinkin"); if(i)i.focus()} return}
  const lg=t.closest("[data-wmlinkgo]"); if(lg){const v=(($("wmlinkin")||{}).value||"").trim(), ids=[...v.matchAll(/\/cdlc\/(\d+)/g)].map(m=>m[1]);
    if(!ids.length){WM_LN={open:true,v,msg:"That isn't an Ignition link."}; acctDraw(); return}
    const bad=[], ok=[]; ids.forEach(id=>{const r=wmAddLink(id,lg.dataset.wmlinkgo); if(r.err)bad.push(r.err); else ok.push(r.song)});
    WM_LN={open:true,v:"",msg:[ok.length?`Added ${ok.join(", ")}.`:"",...bad].filter(Boolean).join(" ")}; acctDraw(); const i=$("wmlinkin"); if(i)i.focus(); return}
  const fe=t.closest("[data-wmfill]"); if(fe&&WM.prop){wmFillEmpty(fe.dataset.wmfill); acctDraw(); return}
  if(t.closest("[data-wmshuf]")){WM_FILLMSG={};const P=WM.prop; WM_RJ=null; WM.prop=wmMake(Math.floor(Math.random()*2**31),P&&P.rej||[],P&&P.rejSpot||[],wmLocked(P)); /* removed songs stay out until restored */ wmSave(); acctDraw(); return}
  const lk=t.closest("[data-wmlock]"); if(lk&&WM.prop){const P=WM.prop, s=P.slots[+lk.dataset.wmlock]; if(!s)return; const k=tuneKey(`${s.a} - ${s.t}`), L=P.locked||[];
    P.locked=L.includes(k)?L.filter(x=>x!==k):L.concat([k]); wmSave(); acctDraw(); return}
  /* ✕ opens a choice: take the song out of one spot, or everywhere it appears */
  const rj=t.closest("[data-wmrej]"); if(rj&&WM.prop){WM_RJ=WM_RJ===+rj.dataset.wmrej?null:+rj.dataset.wmrej; acctDraw(); return}
  const rs=t.closest("[data-wmrjspot]"); if(rs&&WM.prop){const [i,pi]=rs.dataset.wmrjspot.split("|").map(Number); WM_RJ=null; wmRejectSpot(i,pi); wmSave(); acctDraw(); return}
  const nv=t.closest("[data-wmnever]"); if(nv&&WM.prop){const s=WM.prop.slots[+nv.dataset.wmnever]; if(!s)return; const k=tuneKey(`${s.a} - ${s.t}`);
    WM.opts={...WM.opts,never:(WM.opts.never||[]).filter(x=>x.k!==k).concat([{k,n:`${s.a} - ${s.t}`}])}; WM_RJ=null; wmReject(+nv.dataset.wmnever); WM.prop.opts={...WM.prop.opts}; wmSave(); acctDraw(); return}
  const un=t.closest("[data-wmunnever]"); if(un){const nm=((WM.opts.never||[]).find(x=>x.k===un.dataset.wmunnever)||{}).n||"this song"; if(!confirm(`Suggest ${nm} again?`))return; WM.opts={...WM.opts,never:(WM.opts.never||[]).filter(x=>x.k!==un.dataset.wmunnever)}; wmSave(); acctDraw(); return}
  const ra=t.closest("[data-wmrjall]"); if(ra&&WM.prop){WM_RJ=null; wmReject(+ra.dataset.wmrjall); wmSave(); acctDraw(); return}
  if(t.closest("[data-wmrjx]")){WM_RJ=null; acctDraw(); return}
  const f=t.closest("[data-wmfav]"), u=t.closest("[data-wmunfav]"), ad=t.closest("[data-wmaddfav]");
  if(f||u||ad){const a=(f?f.dataset.wmfav:u?u.dataset.wmunfav:($("wmfavin")||{}).value||"").trim(); if(!a)return; if(u&&!confirm(`Remove ${a} from your favorite tab authors?`))return; const L=(WM.favs||[]).filter(x=>x.toLowerCase()!==a.toLowerCase());
    WM.favs=(u||(f&&f.classList.contains("on")))?L:L.concat([a]); wmSave(); acctDraw()}});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id==="wmlinkin"){e.preventDefault(); const b=document.querySelector("[data-wmlinkgo]"); if(b)b.click()}});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id==="wmfavin"){e.preventDefault(); const b=document.querySelector("[data-wmaddfav]"); if(b)b.click()}
  if(e.key==="Enter"&&e.target.id==="wmblockin"){e.preventDefault(); const b=document.querySelector("[data-wmaddblock]"); if(b)b.click()}});
// blocking a tab author (also takes them off favorites); the week is remade without their songs
document.addEventListener("click",e=>{if(!WM||WM.busy)return; const ab=e.target.closest("[data-wmaddblock]"), ba=e.target.closest("[data-wmblockau]"), ub=e.target.closest("[data-wmunblock]"); if(!ab&&!ba&&!ub)return;
  const a=(ba?ba.dataset.wmblockau:ub?ub.dataset.wmunblock:($("wmblockin")||{}).value||"").trim(); if(!a)return; if(ub&&!confirm(`Unblock ${a}?`))return; const L=(WM.opts.block||[]).filter(x=>x.toLowerCase()!==a.toLowerCase());
  WM.opts={...WM.opts,block:ub?L:L.concat([a])}; if(!ub)WM.favs=(WM.favs||[]).filter(x=>x.toLowerCase()!==a.toLowerCase()); WM_RJ=null; wmSave(); acctDraw()});
var WM_DET={fav:false,block:false,art:false,tun:false,bonus:false,test:false,testAll:false,pool:false,removed:false};
// tap L, R or B on a pick: reject that arrangement (grayed out, its spot left empty) or put it back
const wmRxTap=el=>{const P=WM&&WM.prop, [si,pi]=el.dataset.wmrx.split("|").map(Number), s=P&&P.slots[si]; if(!s)return; const R=new Set(s.rx||[]); R.has(pi)?R.delete(pi):R.add(pi); s.rx=[...R].sort(); if(!s.rx.length)delete s.rx; WM_RJ=null; wmSave(); acctDraw()};
document.addEventListener("click",e=>{const el=e.target.closest("[data-wmrx]"); if(el&&WM&&!WM.busy)wmRxTap(el)});
document.addEventListener("keydown",e=>{const el=(e.key==="Enter"||e.key===" ")&&e.target.closest&&e.target.closest("[data-wmrx]"); if(el&&WM&&!WM.busy){e.preventDefault(); wmRxTap(el)}});
document.addEventListener("click",e=>{if(!WM||!e.target.closest("[data-wmtestall]"))return; WM_DET.testAll=!WM_DET.testAll; acctDraw()});
// blocked artists and tunings: add (from the box) or unblock (✕, after a confirm); the week is remade without them, locked songs stay
document.addEventListener("click",e=>{if(!WM||WM.busy)return; const ad=e.target.closest("[data-wmaddblk]"), un=e.target.closest("[data-wmunblk]"); if(!ad&&!un)return;
  const f=(ad||un).dataset[ad?"wmaddblk":"wmunblk"], v=(un?un.dataset.v:(($("wmin-"+f)||{}).value||"")).trim(); if(!v)return; if(un&&!confirm(`Unblock ${v}?`))return;
  const L=(WM.opts[f]||[]).filter(x=>x.toLowerCase()!==v.toLowerCase()); WM.opts={...WM.opts,[f]:un?L:L.concat([v])}; WM_RJ=null; wmSave(); acctDraw()});
document.addEventListener("change",e=>{const c=e.target.closest("[data-wmtune]"); if(!c||!WM)return; const v=c.dataset.wmtune, L=(WM.opts.tunes&&WM.opts.tunes.length?WM.opts.tunes:WM.opts.estd?["E Standard"]:[]).filter(x=>x.toLowerCase()!==v.toLowerCase());
  WM.opts={...WM.opts,tunes:c.checked?L.concat([v]):L,estd:false}; WM_RJ=null; wmSave(); acctDraw()});
document.addEventListener("click",e=>{if(!WM||!e.target.closest("[data-wmtuneall]"))return; WM.opts={...WM.opts,tunes:[],estd:false}; WM_RJ=null; wmSave(); acctDraw()});
document.addEventListener("keydown",e=>{const m=/^wmin-(blockArt)$/.exec(e.target.id||""); if(e.key==="Enter"&&m){e.preventDefault(); const b=document.querySelector(`[data-wmaddblk="${m[1]}"]`); if(b)b.click()}});   /* the favorite and blocked tab author lists start folded; open or closed stays while the page is open */
document.addEventListener("toggle",e=>{const d=e.target; if(d&&d.dataset&&d.dataset.wmdet)WM_DET[d.dataset.wmdet]=d.open},true);
// what a bonus spot can be filled with (new / spare / played)
document.addEventListener("change",e=>{const c=e.target.closest("[data-wmbsrc]"); if(!c||!WM)return; const [cls,pi,k]=c.dataset.wmbsrc.split("|"), all=wmBonusSrcAll(WM.opts);
  let A=all[cls+"|"+pi]; A=c.checked?A+k:A.replace(k,""); all[cls+"|"+pi]="nsp".split("").filter(x=>A.includes(x)).join("");
  WM.opts={...WM.opts,bonusSrc:Object.fromEntries(Object.entries(all).filter(([,v])=>v!=="nsp"))}; acctDraw()});
// a class box ticks or unticks all three of its paths; a path box just its own spot
document.addEventListener("change",e=>{const c=e.target.closest("[data-wmbcls],[data-wmbspot]"); if(!c||!WM)return; const S=new Set(wmBonusSpots(WM.opts));
  (c.dataset.wmbspot?[c.dataset.wmbspot]:[0,1,2].map(pi=>c.dataset.wmbcls+"|"+pi)).forEach(k=>c.checked?S.add(k):S.delete(k));
  const o={...WM.opts,bonusSpots:WM_BCLS.flatMap(x=>[0,1,2].map(pi=>x+"|"+pi)).filter(k=>S.has(k))}; delete o.bonusCls; WM.opts=o; acctDraw()});
document.addEventListener("change",e=>{const c=e.target.closest("[data-wmopt]"); if(!c||!WM)return; WM.opts={...WM.opts,[c.dataset.wmopt]:c.checked}; acctDraw()});
// Weekly highlights and Messages for players: only this week's host and admins
function hostTools(){return `${(()=>{try{return closeSection()}catch(e){return ""}})()}<div class="acctsec"><h3>Host manual</h3><a class="btn ghost small" href="https://docs.google.com/document/d/1V-iFro0JNLRNE46L-EpwPaPYXk-cfMkZ/edit?usp=sharing" target="_blank" rel="noopener">📖 Open the Host manual ↗</a></div>${(()=>{try{return postSection()}catch(e){console.error(e); return ""}})()}${isCurHost()||ACCT.admin?`${(()=>{try{return hlSection()}catch(e){return ""}})()}${(()=>{try{return hmSection()}catch(e){return ""}})()}`:""}${(()=>{try{return fwHostSection()}catch(e){return ""}})()}${(()=>{try{return lapsedSection()}catch(e){return ""}})()}${(()=>{try{return unclaimedSection()}catch(e){console.error(e); return ""}})()}${adminRateSection()}`}
// the Host tab: admins, and players who have hosted (or host this week)
function hostTab(){try{return !!ACCT.admin||hostVerified()||!!hostIssueWeek()||canTune(TW_MAX+1)}catch(e){return false}}   // admins always; also next week's host, who sets the week close countdown
function hostIssueWeek(){try{if(!acctOn()||!ACCT.claim||ACCT.claim.status!=="approved")return 0; const w=WEEKS[curIdx], h=w[2]||(ACCT.hostSign&&ACCT.hostSign[w[0]]&&ACCT.hostSign[w[0]].player)||"";
  return h&&String(h).toLowerCase()===ACCT.claim.player.toLowerCase()?w[0]-1:0}catch(e){return 0}}
// this week's host: last week's issues and this week's so far (an empty list when they aren't this week's host)
function hostIssueList(){const w=hostIssueWeek(); if(!w)return []; return [hostIssues(w),hostIssues(w+1,true)].filter(H=>H&&(!H.live||SB.weeks[H.w]))}
const hostIssueN=()=>hostIssueList().reduce((a,H)=>a+H.n,0);
function hostIssues(wk,live){const w=wk||hostIssueWeek(); if(!w)return null; const {out}=typoScan(), inW=x=>x.w===w||!!(x.forms&&x.forms.some(f=>f.last===w)), o={}; let n=0;
  tyDisOk(); for(const k in out){o[k]=out[k].filter(inW); n+=o[k].filter(x=>!tyDis(k,x)).length} return {w,out:o,n,live:!!live}}
// Scoreboard checks: dismissed issues (check_dismiss.sql). TY_DIS: undefined = not loaded, null = loading, false = table not set up, else {key: row}
var TY_DIS;
function tyKey(k,x){return (k+"|"+(x.forms?x.forms.map(f=>f.t).join(" / "):[x.w,x.p,x.lv,x.n,x.note,x.song,x.sb,x.ssl].map(v=>v==null?"":String(v)).join("|"))).slice(0,600)}
const tyDis=(k,x)=>!!(TY_DIS&&TY_DIS[tyKey(k,x)]);
function tyDisLoad(){if(!acctOn()||!ACCT.sb||TY_DIS===null)return; TY_DIS=null;
  ACCT.sb.from("check_dismiss").select("key,kind,week,label,at,by_player").then(({data,error})=>{TY_DIS=error?false:Object.fromEntries((data||[]).map(r=>[r.key,r])); TYPO_CACHE=null; try{acctBtn(); if($("acct").open)acctDraw()}catch(e){}})}
const tyDisOk=()=>{if(TY_DIS===undefined)tyDisLoad(); return !!TY_DIS};
// the 🔍 count: new likely typos not dismissed; 0 until the dismissals have loaded, so the badge doesn't show and then vanish
const tyNewN=()=>{if(TY_DIS===undefined||TY_DIS===null){tyDisOk(); return 0} if(TY_DIS===false)return 0;   /* (the dismissed list couldn't be read: no count rather than every check counted as new) */ try{return typoScan().nNew||0}catch(e){return 0}};
// the dismiss button's data: the issue's key, kind, week and a short label for the fix log
const TY_DATA={};
document.addEventListener("click",async e=>{const b=e.target.closest("[data-tydis]"); if(!b||!TY_DIS)return; e.preventDefault(); const d=TY_DATA[b.dataset.tydis]; if(!d)return; b.disabled=true;
  let error;
  if(TY_DIS[d.key])({error}=await ACCT.sb.from("check_dismiss").delete().eq("key",d.key));
  else ({error}=await ACCT.sb.from("check_dismiss").insert({key:d.key,kind:d.kind,week:d.week||null,label:d.label,user_id:ACCT.user.id,by_player:ACCT.claim&&ACCT.claim.status==="approved"?ACCT.claim.player:null}));
  if(error){alert("Couldn't save it: "+error.message); b.disabled=false; return}
  TY_DIS=undefined; tyDisLoad()});
