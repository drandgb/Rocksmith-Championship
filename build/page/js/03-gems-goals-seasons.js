// Reaching Advanced also gives the Beginner and Intermediate gems. Each is dated by the first rank-up into that class.
// class gems are celestial emerald-cut stones (like the god diamonds): a rectangular step cut, starlit and twinkling
const CG_TINT={B:"#fff2b8",I:"#c8fbff",A:"#ead9ff",M:"#ffd2d6"}, CG_DEEP={B:"#f2b92c",I:"#1fb6c2",A:"#9a5cff",M:"#d4202c"};   // the class colors: yellow, cyan, purple, red
let cgN=0; // unique gradient ids, so a gem never borrows a gradient from a hidden copy
function classGemSvg(tc){const g="cg"+tc+(cgN++), tint=CG_TINT[tc], deep=CG_DEEP[tc];
  return `<svg viewBox="0 0 30 30" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="${tint}"/><stop offset=".72" stop-color="${deep}"/><stop offset="1" stop-color="#7a4dff"/></linearGradient></defs>`
   +`<polygon points="9,2 21,2 25,6 25,24 21,28 9,28 5,24 5,6" fill="url(#${g})"/>`
   +`<polygon points="9,2 21,2 18.5,7.5 11.5,7.5" fill="rgba(255,255,255,.55)"/>`
   +`<polygon points="5,6 9,2 11.5,7.5 10,9" fill="rgba(255,255,255,.4)"/><polygon points="25,6 21,2 18.5,7.5 20,9" fill="rgba(255,255,255,.22)"/>`
   +`<polygon points="5,6 10,9 10,21 5,24" fill="rgba(255,255,255,.22)"/><polygon points="25,6 20,9 20,21 25,24" fill="rgba(60,0,120,.22)"/>`
   +`<polygon points="5,24 10,21 11.5,22.5 9,28" fill="rgba(60,0,120,.15)"/><polygon points="25,24 20,21 18.5,22.5 21,28" fill="rgba(60,0,120,.3)"/>`
   +`<polygon points="9,28 11.5,22.5 18.5,22.5 21,28" fill="rgba(60,0,120,.25)"/>`
   +`<polygon points="11.5,7.5 18.5,7.5 20,9 20,21 18.5,22.5 11.5,22.5 10,21 10,9" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.55)" stroke-width=".5"/>`
   +`<path d="M12 10.5h6M12 19.5h6" stroke="rgba(255,255,255,.35)" stroke-width=".5"/>`
   +`<polygon points="9,2 21,2 25,6 25,24 21,28 9,28 5,24 5,6" fill="none" stroke="rgba(255,255,255,.85)" stroke-width=".7"/>`
   +`<path class="spk" d="M25 .5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#fff"/><path class="spk s2" d="M4 17l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="#fff"/></svg>`}
function classGem(p){
  const n=p[0], ord="BIAM", seen={};
  (p[8]||"").toUpperCase().split("").forEach((t,i)=>{if(ord.includes(t)){(seen[t]=seen[t]||new Set()).add(PATHS[i])}});
  (WR.ups||[]).filter(u=>u[0]===n).forEach(u=>[u[2],u[3]].forEach(t=>{if(ord.includes(t))(seen[t]=seen[t]||new Set()).add(PATHS[u[1]])}));
  const top=[...ord].reverse().find(t=>seen[t]); if(!top)return "";
  // first rank-up into each class; gems must be collected in order (Beginner first), so a date later than a higher
  // class's date means the earlier rank-up wasn't recorded, and that gem goes undated
  const cls=[...ord.slice(0,ord.indexOf(top)+1)], dated={}; let cap=Infinity;
  cls.slice().reverse().forEach(tc=>{const ups=(WR.ups||[]).filter(u=>u[0]===n&&u[3]===tc&&ord.indexOf(u[3])>ord.indexOf(u[2])).map(u=>u[4]);
    const w=ups.length?Math.min(...ups):null; if(w!=null&&w<=cap){dated[tc]=w;cap=w}});
  return cls.map(tc=>{
    const col=TIER_C[tc], name=TIER_NAME[tc], recW=dated[tc]??null;
    const top=tc;
    return `<span class="medal-m wm classgem diamond" style="--gc:${col};--ec:${CG_DEEP[tc]}" data-tip="${name} gem · reached ${name}${tc==="M"?"":" class"} in any path${recW?` (collected Week ${recW})`:""}">${classGemSvg(tc)}<b>${top}</b></span>`;
  }).join("");
}
// the perfect gem, broken and mended with gold (kintsugi): a celadon stone with glowing gold seams
let kgN=0;
// the Perfect gem, crumbled: its facets split apart into shards, faded, with a few chips falling off
function crumbledGemSvg(){const sh=[ // [points, fill, dx, dy, rotate]
  ["7,4 14,4 12.5,11 1.5,11","#cfe6ee",-1.6,-1.2,-12],["16,3.2 22.5,3.2 29,10.5 18,10.5","#b9a8d8",1.8,-1.6,10],
  ["1,12.3 10.5,12.3 13.3,25","#8fb3c4",-2.2,1.4,-16],["12,12 18,12 15,23","#e8f4f8",0,2.6,6],["19.5,12.6 28.6,12.6 16.8,26.8","#7d6f9e",2.4,1.8,18]];
  return `<span class="crumbled" aria-hidden="true"><svg viewBox="-3 -3 36 36">${sh.map(([pt,f,dx,dy,r])=>{const c=pt.split(" ").map(q=>q.split(",").map(Number)), cx=c.reduce((a,q)=>a+q[0],0)/c.length, cy=c.reduce((a,q)=>a+q[1],0)/c.length;
    return `<polygon points="${pt}" fill="${f}" fill-opacity=".85" stroke="rgba(0,0,0,.5)" stroke-width=".6" transform="translate(${dx} ${dy}) rotate(${r} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`}).join("")}<path d="M4 31l1.6-.9.7 1.4zM24 31.6l1.8-.5-.2 1.5zM14.5 32.2l1.1-1 .9 1.1zM9 29.5l.9-.5.4.8z" fill="#9fb8b0"/></svg></span>`}
function kintsugiSvg(){const g="kg"+(kgN++);return `<svg viewBox="0 0 30 30" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6efe9"/><stop offset=".55" stop-color="#9fb8b0"/><stop offset="1" stop-color="#5e7a76"/></linearGradient><linearGradient id="${g}o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b0"/><stop offset=".5" stop-color="#f5c84a"/><stop offset="1" stop-color="#c8902a"/></linearGradient></defs>`
  +`<polygon points="8,3 22,3 29,11 15,28 1,11" fill="url(#${g})"/><polygon points="8,3 22,3 19,11 11,11" fill="rgba(255,255,255,.45)"/><polygon points="1,11 11,11 15,28" fill="rgba(0,0,0,.1)"/><polygon points="29,11 19,11 15,28" fill="rgba(0,0,0,.2)"/>`
  +`<path d="M12 3.2l1.6 4.2-2.4 3.4 2.2 4.4-1.2 4.6 2.6 8M13.6 7.4l4.6 1.8 3.4-1.4M11.2 10.8l-6.4 1.2M13.4 15.2l5.8 1.2 4-3.6M12.2 19.8l-3.6-2.4" fill="none" stroke="url(#${g}o)" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/>`
  +`<polygon points="8,3 22,3 29,11 15,28 1,11" fill="none" stroke="rgba(0,0,0,.35)" stroke-width=".8"/></svg>`}
let PG_ID=0;   // each Perfect gem gets its own gradient id: a shared one breaks when the first copy is on a hidden part of the page
function medalsFor(p,bitsOv){
  const [n,first,latest,played,rate,streak,longest]=p;
  const years=(latest-first+1)/52, gems=[], flames=[];
  const fw=WEEKS[first-1], yb=bitsOv||presOf(p);
  for(let y=1;y<=Math.floor(years);y++){
    const d=fw?new Date(new Date(fw[1]+"T12:00:00").getTime()+y*52*7*864e5):null, ly=d?lunarYear(d):null;
    const col=ly?ELEMENT_COL[ly.element]:"#c9d0dc";
    // faded: didn't play a single week in that year of their time in the championship
    const a=first+(y-1)*52, z=first+y*52-1; let any=false; for(let w=a;w<=z&&!any;w++)if(yb[w-PRES_START]==="1")any=true;
    const tip=`${y}-year medal · in the championship for at least ${y*52} weeks${ly?` · reached in the Year of the ${ly.element} ${ly.animal}`:""} (collected Week ${z})${any?"":`\nFaded: no weeks played in year ${y} (Weeks ${a}–${z})`}`;
    gems.push(`<span class="medal-m zod${any?"":" yrfade"}" data-tip="${tip}" style="--ec:${col}"><span class="ani">${ly?ANIMAL_EMOJI[ly.animal]:"🏅"}</span><b>${y}</b></span>`);
  }
  // find where the best streak started, to date each streak year
  const bits=bitsOv||presOf(p); let run=0,bestLen=0,bestStart=null;
  for(let i=0;i<bits.length;i++){ if(bits[i]==="1"){run++; if(run>bestLen){bestLen=run;bestStart=i-run+1+PRES_START}} else run=0; }
  for(let y=1;y<=Math.floor(longest/52);y++){
    const sw=bestStart!=null?WEEKS[bestStart+y*52-2]:null, ly=sw?lunarYear(new Date(sw[1]+"T12:00:00")):null;
    const col=ly?ELEMENT_COL[ly.element]:FLAME_HEAT[Math.min(y,FLAME_HEAT.length)-1];
    flames.push(`<span${bestStart!=null?` data-hl="${weekRange(bestStart+y*52-1,y*52)}"`:""} data-tip="${y}-year streak medal · played at least ${y*52} weeks in a row${ly?` · reached in the Year of the ${ly.element} ${ly.animal}`:""}${bestStart!=null?` (collected Week ${bestStart+y*52-1})`:""}" class="medal-m flm ybolt" style="--ec:${col}">${yearBoltSvg(col)}<span class="ani">${ly?ANIMAL_EMOJI[ly.animal]:""}</span><b>${y}</b></span>`);
  }
  // lower tier: ember medals for streaks under a year (5, 10, 15 ... 50 weeks), dated by when a run first got that long
  const embers=[];
  {const reach={}; let r=0;
   for(let i=0;i<bits.length;i++){ r=bits[i]==="1"?r+1:0; for(const k of EMBER_STEPS){if(k>r)break; if(reach[k]==null) reach[k]=i+PRES_START} }
   const got=EMBER_STEPS.filter(k=>reach[k]!=null);
   got.forEach((k,ki)=>{ // play streaks are lightning bolts (win streaks are the flames)
     const col=tierCol(ki,Math.max(got.length,3));
     embers.push(`<span data-hl="${weekRange(reach[k],k)}" data-tip="${k}-week play streak medal · played ${k} weeks in a row (collected Week ${reach[k]})" class="medal-m wm" style="--ec:${col};cursor:pointer">${boltSvg(col)}<b>${k}</b></span>`);
   });}
  const cgRow=classGem(p); // Beginner to Masterclass gems get their own row, under the joined and year medals
  // leaf: the week the player joined (a new sprout)
  {const col="#3f9a5c";
   gems.unshift(uniqIds(`<span class="medal-m wm sword" style="--ec:${col}" data-tip="Joined medal · first joined the championship (collected Week ${first})"><svg viewBox="0 0 28 30" aria-hidden="true"><defs><radialGradient id="lfg" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#2f6b44"/></radialGradient><linearGradient id="lfl" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#4fbf6a"/><stop offset="1" stop-color="#b8f07a"/></linearGradient></defs><circle cx="14" cy="15" r="12" fill="${col}"/><circle cx="14" cy="15" r="12" fill="url(#lfg)" opacity=".3"/><path d="M8 22C8 13 13 7.5 21.5 7c.6 8.5-4.8 14.6-13.5 15z" fill="url(#lfl)" stroke="#1a3d22" stroke-width=".8" stroke-opacity=".6"/><path d="M8 22c3-4 6.5-8 11-12.5" stroke="#1f5a30" stroke-width="1.1" fill="none" stroke-linecap="round"/><path d="M12.2 17.2l-.6-3.3M15 14.2l-.3-2.7M14 15.5l2.9.3M11.1 18.5l2.8.4" stroke="#1f5a30" stroke-width=".7" stroke-linecap="round"/><path d="M6 11a9 9 0 0 1 5-5.5" stroke="rgba(255,255,255,.55)" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg><b>${first}</b></span>`,["lfg","lfl"]));}
  const top=[]; // (unused row)
  if(rate>=1) gems.unshift(`<span class="medal-m perfect" data-tip="Perfect gem · played every week since joining the championship · ${played} week${played===1?"":"s"} and counting (collected Week ${first})"><svg viewBox="0 0 30 30" aria-hidden="true"><defs><linearGradient id="pg-${++PG_ID}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c2"/><stop offset=".5" stop-color="#9ff0ff"/><stop offset="1" stop-color="#d8a6ff"/></linearGradient></defs><polygon points="8,3 22,3 29,11 15,28 1,11" fill="url(#pg-${PG_ID})"/><polygon points="8,3 22,3 19,11 11,11" fill="rgba(255,255,255,.6)"/><polygon points="1,11 11,11 15,28" fill="rgba(0,0,0,.12)"/><polygon points="29,11 19,11 15,28" fill="rgba(0,0,0,.22)"/><polygon points="8,3 22,3 29,11 15,28 1,11" fill="none" stroke="rgba(0,0,0,.35)" stroke-width=".8"/><path d="M15 6.5l1.5 3 3.3.4-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.4z" fill="#f5c84a" stroke="rgba(0,0,0,.35)" stroke-width=".5"/></svg><b>${played}</b></span>`);
  // kintsugi gem: once the perfect run is broken, the perfect gem is mended with gold and shows how many weeks the
  // player went without missing, from joining until their first missed week
  else {const b0=first-PRES_START; let k=0; while(b0+k<bits.length&&bits[b0+k]==="1")k++;
    const miss=first+k;
    // it's mended (collected) the week they come back after that first gap
    let j=b0+k; while(j<bits.length&&bits[j]!=="1")j++; const back=j<bits.length?PRES_START+j:null;
    if(k>=1&&b0+k<bits.length&&back) gems.unshift(`<span class="medal-m wm kintsugi" style="--ec:#f5c84a;cursor:pointer" data-hl="${weekRange(first+k-1,k)}" data-tip="Kintsugi gem · played every week for ${k} week${k===1?"":"s"} after joining, until first missing Week ${miss}, then mended with gold on coming back (collected Week ${back})">${kintsugiSvg()}<b>${k}</b></span>`);}
  // Completionist: scored on every challenge of a finished week (leads the class gems row)
  // played guitar (Lead or Rhythm) and played bass: they lead the completionist / mastery / class gems row
  let iRow="";
  // provisional medals (this week's, before it ends: bitsOv is passed) also count the week in progress
  const doneM=SB_W.filter(w=>bitsOv?w<=cur[0]:w<cur[0]);
  {const iw=instrumentWeeks(n,doneM);
   [["g","Played guitar","#ffb347","a score on Lead or Rhythm",iw.g],["b","Played bass","#3fa0ff","a score on Bass",iw.b]].forEach(([k,lab,col,what,ws])=>{if(!ws.length)return;
     iRow+=(`<span class="medal-m wm" style="--ec:${col};cursor:pointer" data-all="${ws.join(",")}" data-hl="${ws.join(",")}" data-tip="${lab} · weeks with at least ${what}, any level · ${ws.length} week${ws.length===1?"":"s"} (scoreboards since Week ${SB_W[0]}) · click to highlight">${clefSvg(k)}<b>${ws.length}</b></span>`)});}
  let cRow="";
  {const cw=completionistWeeks(n,doneM);
   if(cw.length)cRow=(`<span class="medal-m wm" style="--ec:#f5c84a;cursor:pointer" data-all="${cw.join(",")}" data-hl="${cw.join(",")}" data-tip="Catch ‘em all · posted a score on every challenge of the week, every song on every path (a multi-week god challenge already played earlier in its run counts) · ${cw.length} week${cw.length===1?"":"s"} · click to highlight">${completionistSvg()}<b>${cw.length}</b></span>`);
   // Lead, Rhythm and Bass completionist: every challenge on that one path (a full Catch ‘em all week counts for all three)
   [0,1,2].forEach(pp=>{const pw=completionistWeeks(n,doneM,pp); if(!pw.length)return; const col=COMP_PATH[pp][1];
     cRow+=`<span class="medal-m wm" style="--ec:${col};cursor:pointer" data-all="${pw.join(",")}" data-hl="${pw.join(",")}" data-tip="${PATHS[pp]} completionist · posted a score on every ${PATHS[pp]} challenge of the week, every class (a multi-week god challenge already played earlier in its run counts) · ${pw.length} week${pw.length===1?"":"s"} · click to highlight">${completionistSvg(pp)}<b>${pw.length}</b></span>`});}
  {const hw=hbfsWins(n,doneM); if(hw.length){const ws=hw.map(x=>x.w);
    cRow+=uniqIds(`<span class="medal-m wm" style="--ec:#ffa13a;cursor:pointer" data-all="${ws.join(",")}" data-hl="${[...new Set(ws)].join(",")}" data-tip="Harder, Better, Faster, Stronger · beat your own score from the last time you played the same challenge (a higher %, then a longer note streak, then a higher score) · ${hw.length} time${hw.length===1?"":"s"} · click to highlight${esc("\n\n"+hw.slice().sort((a,b)=>b.w-a.w).slice(0,12).map(hbfsLine).join("\n")+(hw.length>12?`\n… and ${hw.length-12} more`:""))}">${hbfsSvg()}<b>${hw.length}</b></span>`,["hbfg"])}}
  {const sw=sgaWins(n,doneM); if(sw.length){const ws=sw.map(x=>x.w);
    cRow+=uniqIds(`<span class="medal-m wm" style="--ec:#9ab8ff;cursor:pointer" data-all="${ws.join(",")}" data-hl="${[...new Set(ws)].join(",")}" data-tip="Still got it · 100% again on a challenge you scored 100% on the last time you played it (whatever the streak or score) · ${sw.length} time${sw.length===1?"":"s"} · click to highlight${esc("\n\n"+sw.slice().sort((a,b)=>b.w-a.w).slice(0,12).map(sgaLine).join("\n")+(sw.length>12?`\n… and ${sw.length-12} more`:""))}">${sgaSvg()}<b>${sw.length}</b></span>`,["sgag"])}}
  // theme medals: 100% on a Tenacious D song, on Eiffel 65's Blue (Da Ba Dee) and on a Michael Jackson song; over 90% on Primus' The Ol' Grizz
  THEME_MEDALS.forEach(T=>{const tw=themeWins(n,doneM,T.re,T.over,T.best);
    // lost to a moving goalpost: "Who took my nuggies?", just the shadow, with when it changed and who claimed the new goalpost
    if(!tw.length&&T.best&&doneM.length){const L=themeLost(n,T,Math.max(...doneM)); if(L)cRow+=`<span class="medal-m wm nugg lost" style="--ec:#555;cursor:pointer" data-hl="${L.first.w}" data-tip="${esc(`Who took my nuggies? · held ${T.name} with ${L.best.e[1]}% in Week ${L.best.w} · lost it in Week ${L.first.w}, when the goalpost moved to ${L.step}%: ${L.by} first claimed it with ${L.first.e[1]}% on ${L.first.c[3]} (${PATHS[L.first.c[0]]}, ${L.first.c[2]})`)}">${nuggiesLostSvg()}</span>`}
    if(!tw.length)return; const ws=tw.map(x=>x.w);
    cRow+=uniqIds(`<span class="medal-m wm${T.cls?" "+T.cls:""}" style="--ec:${T.col};cursor:pointer" data-all="${ws.join(",")}" data-hl="${[...new Set(ws)].join(",")}" data-tip="${T.name} · ${T.what}${T.note?` · ${T.note.toLowerCase()}`:""} · ${tw.length} time${tw.length===1?"":"s"} · click to highlight${esc("\n\n"+tw.slice().sort((a,b)=>b.w-a.w).slice(0,12).map(themeLine).join("\n")+(tw.length>12?`\n… and ${tw.length-12} more`:""))}">${T.svg()}<b>${tw.length}</b></span>`,[T.id])});
  // Perfectionist (100% scores): every 100% score on a finished week's challenge, whatever the place or class
  // one medal per class, in that class's gem color (God stays red)
  const mastBy=masteryByClass(n,doneM);
  // the songs behind each perfectionist medal, newest first, for its hover text
  const mastSongs={B:[],I:[],A:[],M:[],G:[]};
  doneM.forEach(w=>(SB.weeks[w]||[]).forEach(c=>{if(c[7])return; const k=masteryClassOf(c[2]); if(k&&c[6].some(e=>e[1]!=null&&e[1]>=100&&SB.names[e[0]].replace(/[*~]+$/,"")===n))mastSongs[k].push({w,c})}));
  Object.values(mastSongs).forEach(a=>a.sort((x,y)=>y.w-x.w||x.c[0]-y.c[0]));
  const mRow=MAST_CLASSES.map(([k,label,col,glow])=>{const ws=mastBy[k]; if(!ws.length)return "";
    return `<span class="medal-m wm" style="--ec:${glow};cursor:pointer" data-all="${ws.join(",")}" data-hl="${[...new Set(ws)].join(",")}" data-tip="${k==="G"?"Perfect God medal":label+" perfectionist"} · scored 100% on ${/^[AEIOU]/.test(label)?"an":"a"} ${label} challenge, whatever the place · ${ws.length} time${ws.length===1?"":"s"} · click to highlight${(()=>{const L=mastSongs[k]; return L.length?esc("\n\n"+L.slice(0,12).map(x=>`• ${x.c[3]} (${PATHS[x.c[0]]}${k==="G"?"":`, ${x.c[2]}`}) · Week ${x.w}`).join("\n")+(L.length>12?`\n… and ${L.length-12} more`:"")):""})()}">${masterySvg(col,k==="B"?"#fff":null)}<b>${ws.length}</b></span>`}).join("");
  const cls=iRow+cRow; // played guitar / bass and the completionist medals
  const gemRow=(cgRow||"")+mRow; // their own row below: the class gems, then the perfectionist medals (100% scores)
  return (top.length?`<div class="medals">${top.join("")}</div>`:"")+(gems.length?`<div class="medals">${gems.join("")}</div>`:"")+(cls?`<div class="medals">${cls}</div>`:"")+(gemRow?`<div class="medals">${gemRow}</div>`:"")+(embers.length?`<div class="medals">${embers.join("")}</div>`:"")+(flames.length?`<div class="medals">${flames.join("")}</div>`:"");
}
let pYear=null;
// ---------- first weeks: a newcomer's progress and next steps (players with 8 or fewer weeks on the scoreboards) ----------
// newcomers who come back for week 2, play several challenges and try a second path are the ones who stay, so the panel points at those
const FW_MAX=8, fwPlayed=(n,D)=>Math.max(+((byName[n]||[])[3])||0,D.wk.length);   // weeks played, from the player list (it goes back before the scoreboards)
function fwData(n){const k=String(n).toLowerCase(), wk=new Set(), pw=[new Set(),new Set(),new Set()], ent=sbIx().ent[k]||[];
  ent.forEach(x=>{wk.add(x.w); pw[x.c[0]].add(x.w)});   // (from the scoreboards only, not the player list)
  return {wk:[...wk].sort((a,b)=>a-b),pw,ent}}
// a challenge this week on a path they haven't played yet, at their class on that path (Beginner if they have none)
function fwTry(n,D){const tw=TW_MAX, cards=SB.weeks[tw]||[], tiers=((byName[n]||[])[8]||[]);
  for(const pi of [0,1,2]){if(D.pw[pi].size)continue; let L=String(tiers[pi]||"").toUpperCase(); if(!"BIAM".includes(L)||!L)L="B";
    const c=cards.find(c=>c[0]===pi&&cardLv(c[2])===L&&c[3]&&!/^n\/a$/i.test(c[3])); if(c)return {pi,L,c,w:tw}}
  return null}
function fwN95(D,pi,w){return D.ent.filter(x=>x.c[0]===pi&&x.pc>=95&&x.w>w-26&&x.c[4]!=null&&x.c[4]!==""&&!isNaN(+x.c[4])).length}
const FW_BASS="No bass? You can play the bass arrangement on your guitar with Rocksmith's bass emulation and it still counts. Bass charts also tend to be more approachable at lower difficulty ratings, so if Lead and Rhythm feel too hard, the bass arrangement is a good place to start.";
function fwTryHtml(n,D){const t=fwTry(n,D); if(!t)return "";
  return `<span style="--pc:${PATH_C[t.pi]}">Try <b>${PATHS[t.pi]}</b> this week: <span class="fwgo" data-sbw="${t.w}" data-sbp="${t.pi}" data-sbs="${t.c[1]}" title="Open this challenge on the Scoreboard">${TIER_NAME[t.L]} · ${esc(t.c[3])}</span></span>${t.pi===2?`<span class="fwbass">${FW_BASS}</span>`:""}`}
const FW_GAMES="Relative skill counts every challenge you play as one game, against everyone else on it. 10 games on a path puts you in the Relative skill ranking.";
const FW_TIP="Shown for a player's first 8 weeks.\n\nNewcomers who play a second week (One more time), play three weeks in a row (Hat trick) and try a second path are the ones who keep playing.\n\nUnlocks: the Relative skill ranking lists a player once they have 10 games on a path (a game is one challenge they played); the Performance graph shows from their 4th week on a path, once they have two scores of 95% or better within 6 months.";
function fwPanel(n){const D=fwData(n), W=D.wk; if(!W.length||fwPlayed(n,D)>FW_MAX)return "";
  const tw=TW_MAX, last=W[W.length-1], ms=[];
  let maxRun=1, run=1; for(let i=1;i<W.length;i++){run=W[i]===W[i-1]+1?run+1:1; if(run>maxRun)maxRun=run}
  let cur=0; if(last>=tw-1){cur=1; for(let i=W.length-1;i>0&&W[i-1]===W[i]-1;i--)cur++}
  const next=last===tw?`Week ${tw+1}`:`Week ${tw}`, paths=[0,1,2].filter(pi=>D.pw[pi].size);
  ms.push(W.length>=2?[1,"One more time",`Week ${W[1]}`]:[0,"One more time",`play ${next}`]);
  ms.push(maxRun>=3?[1,"Hat trick",`${maxRun} weeks in a row`]:[0,"Hat trick: 3 weeks in a row",cur?`${cur} of 3 · next ${next}`:`play ${next}`]);
  const unp=[0,1,2].filter(pi=>!D.pw[pi].size);
  ms.push(paths.length>=2?[1,"A second path",paths.map(pi=>PATHS[pi]).join(" · ")]:[0,"A second path","play "+unp.map(pi=>PATHS[pi]).join(" or ")]);
  const n95=D.ent.filter(x=>x.pc>=95).length;
  ms.push(n95?[1,"A 95% score",`${n95} so far`]:[0,"A 95% score",`best ${Math.max(...D.ent.map(x=>x.pc))}%`]);
  const left=`<div class="pcwide nwelo pelo fwl"><div class="nwelo-h">First weeks <span class="elohelp" data-tip="${esc(FW_TIP)}">ⓘ</span> <span class="pelo-sub">week ${fwPlayed(n,D)} of ${FW_MAX}</span></div><ul>${ms.map(([d,t,r])=>`<li class="${d?"done":""}"><span class="fwk">${d?"✓":"○"}</span><span class="fwt">${t}</span><span class="nwr">${r}</span></li>`).join("")}</ul></div>`;
  const cell=(v,need,lab)=>v>=need?`<td data-tip="${esc(lab)}: done"><b class="fwok">✓</b></td>`:`<td data-tip="${esc(lab)}: ${v} of ${need}"><b>${v}<small class="fwof">/${need}</small></b></td>`;
  const rows=paths.map(pi=>{let g=0; try{const r=tsBuildX()[pi][skKey(n)]; g=r?r.g:0}catch(e){}
    const hrOk=hrSeries(n,pi).some(e=>e[1]!=null), wks=hrOk?4:D.pw[pi].size, h95=hrOk?2:fwN95(D,pi,TW_MAX);
    return `<tr style="--pc:${PATH_C[pi]}"><td>${PATHS[pi]}</td>${cell(g,SKG_MIN,"Skill games")}${cell(wks,4,"Weeks on this path")}${cell(h95,2,"Scores at 95%+ on rated songs in the last 6 months")}</tr>`}).join("");
  const tr=fwTryHtml(n,D);   // any path they haven't played yet (so a Lead and Rhythm player is pointed at Bass)
  const right=`<div class="pcwide"><div class="elochart"><div class="echhead"><h4>Unlocks</h4></div><div class="hryears fwtab"><table><tr><th></th><th data-tip="${esc(FW_GAMES)}" style="cursor:help">Skill games ⓘ</th><th>Weeks</th><th>95%+ scores</th></tr>${rows}</table></div>
    ${tr?`<p class="fwtry">${tr}</p>`:""}<p class="echnote">A game is one challenge you played · 10 games on a path put you in the Relative skill ranking · 4 weeks and two 95%+ scores on rated songs within 6 months unlock your Performance graph</p></div></div>`;
  return left+right}
// Host tab: the newcomers seeing the First weeks panel (played in the last 8 weeks), and the next steps it's showing them,
// so hosts can welcome them, encourage them or answer questions
function fwHostSection(){const tw=TW_MAX, rows=[];
  PLAYERS.forEach(p=>{const n=p[0], D=fwData(n), W=D.wk; if(!W.length||fwPlayed(n,D)>FW_MAX||W[W.length-1]<tw-8)return;
    const paths=[0,1,2].filter(pi=>D.pw[pi].size), last=W[W.length-1], todo=[];
    if(W.length<2)todo.push("One more time");
    else{let run=1,mx=1; for(let i=1;i<W.length;i++){run=W[i]===W[i-1]+1?run+1:1; mx=Math.max(mx,run)} if(mx<3)todo.push("Hat trick")}
    if(paths.length<3){const t=fwTry(n,D); if(t)todo.push(`try ${PATHS[t.pi]} (${TIER_NAME[t.L]} · ${esc(t.c[3])})`); else if(paths.length<2)todo.push("A second path")}
    if(!D.ent.some(x=>x.pc>=95))todo.push("a first 95% score");
    rows.push({n,W,last,paths,todo})});
  rows.sort((a,b)=>b.last-a.last||a.W[0]-b.W[0]);
  return `<div class="acctsec fwhost"><h3>Newcomers <small>${rows.length} in their first ${FW_MAX} weeks, played in the last 8</small></h3>
    ${(()=>{const d=WEEKS[TW_MAX-1]; return d&&d[1].slice(5,7)==="01"?`<p class="fwjan">January is when most new players arrive (about 40% more than an average month), and January's newcomers are the least likely to stick around: a quick welcome matters most right now.</p>`:""})()}
    <p class="dim">Each of these players sees a First weeks panel on their profile with the next steps below (and, in Your week, a "try" link to this week's challenge on a path they haven't played yet). A welcome, a word of encouragement or an answer to a question from a host goes a long way: new players who play a second week and try a second path are the ones who stay.</p>
    ${rows.length?`<ul class="alist">${rows.map(r=>`<li><span class="fwhn" data-fwp="${esc(r.n)}" title="Open ${esc(r.n)}'s profile">${esc(r.n)}</span><span class="fwlv">${r.paths.map(pi=>{const c=lvChip(r.n,pi,1); return c?`<span class="fwlvp" style="--pc:${PATH_C[pi]}">${"LRB"[pi]}${c}</span>`:""}).join("")}</span><span class="dim">week ${r.W.length} · since Week ${r.W[0]} · last played Week ${r.last} · ${r.paths.map(pi=>`<b style="color:${PATH_C[pi]}">${PATHS[pi]}</b>`).join(" ")}</span><span class="fwhs">${r.todo.length?"Shown next: "+r.todo.join(" · "):"All first steps done"}</span></li>`).join("")}</ul>`:`<p class="dim">No newcomers right now.</p>`}</div>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-fwp]"); if(!b)return; const n=b.dataset.fwp; if(!byName[n])return; const d=$("acct"); if(d&&d.open)d.close(); showView("players"); showPlayer(n); $("pcard").closest("section").scrollIntoView({block:"start"})});
// Your week: the same "try a second path" nudge for a newcomer on one path
function fwNudge(n){const D=fwData(n); if(!D.wk.length||fwPlayed(n,D)>FW_MAX)return ""; const t=fwTry(n,D); if(!t)return "";
  return `<div class="fwnudge" style="--pc:${PATH_C[t.pi]}">${fwTryHtml(n,D)} ${t.pi===2?"":`<span class="dim">· new players who play more than one path are much more likely to keep playing</span>`}</div>`}
// ---------- motivation: next rung, nearest rival, welcome back, seasons, lapsed players, host highlights ----------
// one pass over the scoreboards: each player's weeks played and scores (keyed by lower-case name)
var SBIX=null;
function sbIx(){if(SBIX)return SBIX; const wk={}, ent={}, disp={};
  PLAYERS.forEach(p=>disp[p[0].toLowerCase()]=p[0]);
  Object.keys(SB.weeks).map(Number).sort((a,b)=>a-b).forEach(w=>(SB.weeks[w]||[]).forEach(c=>{if(c[7])return; c[6].forEach(e=>{if(e[1]==null||isNaN(+e[1]))return; const n=pvName(e), k=n.toLowerCase(); if(!disp[k])disp[k]=n; (wk[k]=wk[k]||new Set()).add(w); (ent[k]=ent[k]||[]).push({w,c,pc:+e[1],e})})}));
  // weeks played: the scoreboards plus the player list (the scoreboards don't cover every week, and the list can lag behind them)
  Object.keys(wk).forEach(k=>{const p=byName[disp[k]]; if(p){const b=presOf(p); for(let i=0;i<b.length;i++)if(b[i]==="1")wk[k].add(i+PRES_START)}});
  PLAYERS.forEach(p=>{const k=p[0].toLowerCase(); if(wk[k])return; const b=presOf(p), st=new Set(); for(let i=0;i<b.length;i++)if(b[i]==="1")st.add(i+PRES_START); if(st.size)wk[k]=st});
  Object.keys(wk).forEach(k=>wk[k]=[...wk[k]].sort((a,b)=>a-b)); return SBIX={wk,ent,disp}}
const ratedOf=c=>c[4]!=null&&c[4]!==""&&!isNaN(+c[4])?+c[4]:null;

// Next rung: this week's challenges that would raise a player's skill rating if they score 95% on them
function hrNext(n,pi){const k=String(n).toLowerCase(), tw=TW_MAX, E=(sbIx().ent[k]||[]);
  const s=hrSeries(n,pi); if(!s.length||s[s.length-1][1]==null)return null; if(!E.some(x=>x.c[0]===pi&&x.w>tw-8))return null;   // only for players active on this path
  const rE=E.filter(x=>x.c[0]===pi&&x.w>tw-26&&x.pc>=95&&ratedOf(x.c)!=null).sort((a,b)=>ratedOf(b.c)-ratedOf(a.c)||b.w-a.w), rs=rE.map(x=>ratedOf(x.c));
  const r1=rs[0], r2=rs[1], s1=rE[0], s2=rE[1], base=r2!=null?r2:s[s.length-1][1], done=new Set(E.filter(x=>x.w===tw&&x.pc>=95).map(x=>x.c[0]+"|"+x.c[1]));
  const opts=(SB.weeks[tw]||[]).filter(c=>c[0]===pi&&!c[7]&&c[3]&&!/^n\/a$/i.test(c[3])&&ratedOf(c)!=null&&!done.has(c[0]+"|"+c[1])).map(c=>{const x=ratedOf(c);
    const nv=r1==null?x:x>r1?r1:r2==null?Math.min(x,r1):x>r2?x:r2; return {c,x,nv,g:nv-base}}).filter(o=>o.g>.04).sort((a,b)=>a.x-b.x);
  return opts.length?{base,r1,r2,s1,s2,opts}:null}
// hover text for a Next rung row: why a 95% here moves the skill rating as far as it does
function hrNextWhy(pi,N,o){const f=v=>(+v).toFixed(1), x=o.x, P=PATHS[pi], sg=z=>z?` (${z.c[3]})`:"";   // the song behind each rating
  const now=`Your ${P} Performance is ${f(N.base)}`+(N.r1!=null&&N.r2!=null?`: your best 95%+ songs in the last 6 months are rated ${f(N.r1)}${sg(N.s1)} and ${f(N.r2)}${sg(N.s2)}, and it's the second-best that counts.`:".");
  if(N.r1!=null&&x>N.r1)return `${now}\n\nA 95% on this ${f(x)} would become your best, and your old best (${f(N.r1)}) would become your second-best, so your Performance would go ${f(N.base)} → ${f(o.nv)}.\n\nIt takes two: a second 95% on a song rated above ${f(N.r1)} would lift it again (to ${f(x)} with another ${f(x)}).`;
  return N.r1!=null&&x===N.r1?`${now}\n\nA 95% on this ${f(x)} would give you two 95%s at ${f(x)}, so your second-best would be ${f(x)} and your Performance would go ${f(N.base)} → ${f(o.nv)}.`:`${now}\n\nA 95% on this ${f(x)} would become your second-best, so your Performance would go ${f(N.base)} → ${f(o.nv)}.`}
function hrNextHtml(n,asSec){const rows=[0,1,2].map(pi=>{const N=hrNext(n,pi); if(!N)return "";
    return N.opts.slice(0,2).map(o=>`<li style="--pc:${PATH_C[pi]}"><span class="nwp">${PATHS[pi]}</span><span class="hnsong"><span class="fwgo" data-sbw="${TW_MAX}" data-sbp="${pi}" data-sbs="${o.c[1]}" title="Open this challenge on the Scoreboard">${esc(o.c[2])} · ${esc(o.c[3])}</span></span><span class="nwr" data-tip="${esc(hrNextWhy(pi,N,o))}">${o.x} · ${N.base.toFixed(1)} → <b>${o.nv.toFixed(1)}</b></span></li>`).join("")}).join("");
  const why="This week's challenges that would raise your Performance if you score 95% or better on them, the easiest first.\n\nYour Performance is the second-best song rating you've scored 95% on in the last 6 months: the second-best, so one lucky score can't jump it. That's why a 95% on a song rated above your best only lifts it to your old best: it takes two 95%s at a level to reach that level. Hover a row to see the numbers.";
  // Your week: its own section with an orange title
  if(asSec)return rows?(()=>{const k=(rows.match(/<li /g)||[]).length; return `<div class="acctsec hrnextsec"><h3>This week's performance challenge</h3><p class="dim">Score 95% on ${k===1?"this arrangement":"one of these arrangements"} to beat your previous record. <span class="elohelp" data-tip="${esc(why)}">ⓘ</span></p><div class="nwelo hrnext"><ul>${rows}</ul></div></div>`})():"";
  return rows?`<div class="nwelo hrnext"><div class="nwelo-h">Next rung this week <span class="elohelp" data-tip="${esc("This week's challenges that would raise your Performance if you score 95% or better on them, the easiest first.\n\nYour Performance is the second-best song rating you've scored 95% on in the last 6 months: the second-best, so one lucky score can't jump it. That's why a 95% on a song rated above your best only lifts it to your old best: it takes two 95%s at a level to reach that level. Hover a row to see the numbers.")}">ⓘ</span> <span class="pelo-sub">score 95% on</span></div><ul>${rows}</ul></div>`:""}

// Nearest rival: the players just above and below in the head-to-head rating ranking on a path
function eloRivals(pi,k,w,kp){const T=eloTable(pi,w,kp), i=T.findIndex(x=>x[0]===k); if(i<0)return "";
  const up=T[i-1], dn=T[i+1], me=T[i][1], nm=n=>`<span class="nm" data-player="${esc(n)}">${esc(n)}</span>`;
  const a=up?`<b>${Math.max(1,Math.round(up[1]-me))}</b> behind ${nm(up[0])}`:"top of the list", b=dn?`<b>${Math.max(1,Math.round(me-dn[1]))}</b> ahead of ${nm(dn[0])}`:"";
  return `<span class="nwriv">${up?"▲ ":"★ "}${a}${b?` · ▼ ${b}`:""}</span>`}

// Within reach (top of This Week, for the signed-in player): the next play streak, beating their longest streak, a weeks-played milestone, and
// the season place just above them. Only for players who are playing now (this week or last).
const GOAL_PLAYED=[10,25,50,75,100,150,200,250,300,350,400,450,500,600,700,800];
// in three sections, Play, Win and Host (the season place counts under Win: season points come from placing)
function goalsPanel(n){const wk=d=>`${d} more week${d===1?"":"s"}`, pl=r=>`#${r}${r<=3?" "+["gold","silver","bronze"][r-1]:""}`;   // places 1-3 with their medal
  const P=[], W=[], H=[];
  try{goalsPlay(n,P,wk,pl)}catch(e){console.error(e)}
  try{goalsWin(n,W)}catch(e){console.error(e)}
  try{goalsHost(n,H,wk,pl)}catch(e){console.error(e)}
  const Lr=[]; try{goalsLearn(n,Lr)}catch(e){console.error(e)}
  const Sk=[]; try{goalsSkill(n,Sk)}catch(e){console.error(e)}
  const S=P.filter(g=>/^🏁 Season /.test(g[0]));   // the season card moves from Play to Win
  return [["Play",P.filter(g=>!S.includes(g))],["Win",[...S,...W]],["Host",H],["Learn",Lr],["Sight-reading skill check",Sk]].filter(x=>x[1].length)}
// playing: the next play streak, beating their longest, a weeks-played milestone, the season place above them
function goalsPlay(n,G,wk,pl){const p=byName[n]; if(!p)return; const tw=TW_MAX, now=twPlayed(n,tw), s=twStreakTo(n,now?tw:tw-1), longest=Math.max(p[6]||0,s);
  if(!now&&!twPlayed(n,tw-1))return;
  const thisWk=now?"":" (this week counts)";
  const k=STREAK_STEPS.filter(x=>x<52).find(x=>x>s)||52*(Math.floor(s/52)+1);   // then the year streaks: 52, 104, 156 ...
  // (each goal starts with an emoji; a streak that would be a new medal for them says "medal")
  if(k)G.push([`⏳ ${k%52?`${k}-week play streak`:`${k/52}-year play streak`}${longest<k?" medal":""}`,`${wk(k-s)} in a row${thisWk}`,now]);
  if(longest>s&&longest>=5&&longest+1-s<=12&&(!k||longest+1!==k))G.push([`📈 Beat your longest play streak (${longest} wks)`,`${wk(longest+1-s)} in a row`,now]);
  const played=(p[3]||0)+(now?1:0), m=GOAL_PLAYED.find(x=>x>played); if(m&&m-played<=10)G.push([`🗓️ ${m} weeks played`,`${wk(m-played)}${thisWk}`,now]);
  // the season place above them on each path (Lead, Rhythm, Bass): in the class where they're closest to the player ahead, or keeping
  // first place when they're top of a class after last week. Done this week only with a score in that class (not just on that path),
  // with their place and points from this week so far and where that would put them
  try{eloBuild(); const id=seasonOf(ELO_DONE), [a,b]=seasonRange(id), left=b-Math.min(b,ELO_DONE), kk=String(n).toLowerCase(), th=k=>k+(["st","nd","rd"][((k+90)%100-10)%10-1]||"th");
    if(left>0)[0,1,2].forEach(pi=>{let best=null;
      Object.entries(seasonF1(pi,id)).forEach(([c,L])=>{const i=L.findIndex(x=>x.n.toLowerCase()===kk); if(i<0||(i===0&&L.length<2))return; const gap=i?L[i-1].p-L[i].p:L[0].p-L[1].p;
        const o={gap,c,i,other:L[i?i-1:1].n,dn:i&&L[i+1]?{gap:L[i].p-L[i+1].p,n:L[i+1].n}:null}; /* dn: the player just behind, when they aren't leading */ if(!best||((i===0)!==(best.i===0)?i===0:gap<best.gap))best=o});
      if(!best)return;
      const mine=(SB.weeks[tw]||[]).filter(cd=>cd[0]===pi&&!cd[7]&&cardLv(cd[2])===best.c&&!/bonus/i.test(cd[2])).map(cd=>{const el=cd[6].filter(e=>e[1]!=null&&canWin(e)), k=el.findIndex(e=>pvName(e).toLowerCase()===kk); return k<0?null:{k,song:cd[3]}}).filter(Boolean);
      const songs=(SB.weeks[tw]||[]).filter(cd=>cd[0]===pi&&!cd[7]&&cardLv(cd[2])===best.c&&!/bonus/i.test(cd[2])).map(cd=>cd[3]).filter(Boolean);   /* this week's arrangement(s) in that class */
      let wk=songs.length?` · this week's song${songs.length===1?"":"s"}: ${songs.join(", ")}`:"";
      if(mine.length){const gain=mine.reduce((t,x)=>t+(x.k<10?F1_PTS[x.k]:0),0), LL=(seasonF1(pi,id,undefined,true)[best.c]||[]), r=LL.findIndex(x=>x.n.toLowerCase()===kk)+1;
        wk+=` · this week so far: ${mine.map(x=>songs.length>1?`${th(x.k+1)} on ${x.song}`:`${th(x.k+1)}`).join(", ")} (+${gain} point${gain===1?"":"s"})${r?` · would ${r===best.i+1?"keep":"put"} you ${pl(r)}`:""}`}
      else{const L0=seasonF1(pi,id)[best.c]||[], LL=(seasonF1(pi,id,undefined,true)[best.c]||[]), r=LL.findIndex(x=>x.n.toLowerCase()===kk)+1;   /* not played it yet, and others have moved past */
        const past=LL.slice(0,Math.max(0,r-1)).filter(x=>{const j=L0.findIndex(y=>y.n===x.n); return j<0||j>best.i}).map(x=>x.n);
        if(r>best.i+1&&past.length)wk+=` · this week so far: you haven't played ${PATHS[pi]} ${TIER_NAME[best.c]} yet · ${(q=>q.length>1?q.slice(0,-1).join(", ")+" and "+q[q.length-1]:q[0])(past.length>3?[...past.slice(0,3),`${past.length-3} more`]:past)} ${past.length===1?"has":"have"} moved past you · you'd drop to ${pl(r)}`}
      const t=best.i===0?`🏁 Season ${seasonNum(id)}: maintain first place in ${PATHS[pi]} ${TIER_NAME[best.c]}`:`🏁 Season ${seasonNum(id)}: ${pl(best.i)} in ${PATHS[pi]} ${TIER_NAME[best.c]}`;
      const r0=best.i===0?`${best.gap===0?"level on points with":`${best.gap} point${best.gap===1?"":"s"} ahead of`} ${best.other}`:`${best.gap===0?"level on points with":`${best.gap} point${best.gap===1?"":"s"} behind`} ${best.other}${best.dn?` · ${best.dn.gap===0?"level on points with":`${best.dn.gap} point${best.dn.gap===1?"":"s"} ahead of`} ${best.dn.n}`:""} · you're ${pl(best.i+1)}`;
      G.push([t,`${r0} · ${left} week${left===1?"":"s"} left${wk}`,mine.length>0])})}catch(e){}}   // (done this week: a score in that class)
// learning (from Learning goals, for the signed-in player): the next chord, scale position and technique to check off (done this week:
// checking a new one off), or a chord or scale to review once they're all checked off, and this week's song to practice on guitar and bass.
// Reviewing and practicing are checked off here by the player (saved like the other goals, as wk/<week>/...)
function goalsLearn(n,G){const L=typeof ACCT!=="undefined"&&ACCT.learn; if(!L){try{learnLoad()}catch(e){} return} if(L.err)return;
  const E=(()=>{try{return sbIx().ent[String(n).toLowerCase()]||[]}catch(e){return []}})(), gtr=E.some(x=>x.c[0]!==2), bass=E.some(x=>x.c[0]===2); if(!gtr&&!bass)return;
  const S=L.s, T=L.t||new Map(), since=nyAt(WEEKS[curIdx][1]), wk=TW_MAX, both=gtr&&bass;
  const keys=(sets,ids)=>ids.flatMap(id=>{const st=sets.find(x=>x.id===id); return st?st.g.flatMap(g=>g.i.map(i=>({k:`${id}/${g.id}/${i}`,g,i}))):[]});
  const newThisWeek=K=>K.some(x=>S.has(x.k)&&(T.get(x.k)||0)>=since);
  const nm=x=>/scales$/.test(x.k.split("/")[0])?`${x.g.t.replace(/^The /,"")}, ${lgName(x.i)}`:lgName(x.i);   /* a scale position with its scale's name */
  const card=(x,tick)=>{const prev=LG_BASS; LG_BASS=LEARN_BASS.some(st=>st.id===x.k.split("/")[0]); try{return chordPics([x.i],()=>S.has(x.k),()=>tick?x.k:null)}finally{LG_BASS=prev}};
  /* the one checked off this week stays the goal until next week (the latest, if more than one) */
  const wkDone=K=>K.filter(x=>S.has(x.k)&&(T.get(x.k)||0)>=since).sort((a,b)=>T.get(b.k)-T.get(a.k))[0];
  const one=(K,learn,review,rk,tag)=>{const nx=wkDone(K)||K.find(x=>!S.has(x.k)); if(nx){G.push([`${learn}${tag}: ${nm(nx)}`,S.has(nx.k)?`checked off this week · the next one shows up next week`:`${/scales$/.test(nx.k.split("/")[0])?"":`next up in "${nx.g.t.replace(/:$/,"")}" · `}click the card to check it off`,newThisWeek(K),null,card(nx,1)]); return}
    if(!review||!K.length)return; const r=K[wk%K.length], key=`wk/${wk}/${rk}`; G.push([`${review}${tag}: ${nm(r)}`,`play it from memory, then check this off`,S.has(key),key,card(r,0)])};
  if(gtr)one(keys(LEARN,["cowboy","rock","triads"]),"🎸 Learn a new chord","🔁 Review a chord","chord","");
  {const GS=keys(LEARN,["fret"]), BS=keys(LEARN_BASS,["bfret"]), nmS=["E","A","D","G","B"];
    const wd=wkDone([...(gtr?GS:[]),...(bass?BS:[])]), wi=wd?(GS.includes(wd)?GS:BS).indexOf(wd):-1;   /* a string checked off this week stays until next week */
    const i=wi>=0?wi:nmS.findIndex((x,j)=>(gtr&&GS[j]&&!S.has(GS[j].k))||(bass&&BS[j]&&!S.has(BS[j].k)));
    if(i>=0){const keep=x=>x&&(!S.has(x.k)||(T.get(x.k)||0)>=since), g=gtr&&keep(GS[i])?GS[i]:null, b=bass&&keep(BS[i])?BS[i]:null;
      G.push([`🗺️ Learn the notes on the ${nmS[i]} string${g&&i===0?"s":""}${both?` (${g&&b?"guitar and bass":g?"guitar":"bass"})`:""}`,(g?[g]:[]).concat(b?[b]:[]).every(x=>S.has(x.k))?`checked off this week · the next string shows up next week`:`natural notes only · click ${g&&b?"each card":"the card"} to check it off`,newThisWeek([...(gtr?GS:[]),...(bass?BS:[])]),null,(g?card(g,1):"")+(b?card(b,1):"")])}}
  if(gtr)one(keys(LEARN,["scales"]),"🎼 Learn a new scale position","🔁 Review a scale","scale",both?" (guitar)":"");
  if(bass)one(keys(LEARN_BASS,["bscales"]),"🎼 Learn a new scale position","🔁 Review a scale","bscale",both?" (bass)":"");
  if(gtr)one(keys(LEARN,["tech"]),"🎯 Learn a new technique",null,"",both?" (guitar)":"");
  if(bass)one(keys(LEARN_BASS,["btech"]),"🎯 Learn a new technique",null,"",both?" (bass)":"");
  // this week's songs: the same ones the Learning goals tab shows
  if(gtr){try{lgSongHtml(L)}catch(e){} const x=LG_SONG!=null&&LG_SONGS[LG_SONG], key=`wk/${wk}/song`; if(x)G.push([`🎵 Practice a song${both?" (guitar)":""}: ${x[0]}`,`chords: ${x[1].join(" ")}`,S.has(key),key])}
  if(bass){try{lgBassSongHtml(L)}catch(e){} /* only a song with a saved tab: the one the Learning goals tab shows, or (admins, who also see songs without one there) one that has a tab */
    const tabbed=i=>!!(BASS_TABS[LG_BSONGS[i][0]]||{}).tab, P=(lgBPool(L)||[]).filter(tabbed), bi=LG_BSONG!=null&&P.includes(LG_BSONG)?LG_BSONG:P.length?P[wk%P.length]:null;
    const x=bi!=null&&lgBS(bi), key=`wk/${wk}/bsong`; if(x){const tb=(BASS_TABS[x[0]]||{}).tab; G.push([`🎵 Practice a song${both?" (bass)":""}: ${x[0]}`,`key of ${x[1]} ${/minor/.test(x[2])?"minor":"major"} · ${BT_SCN[x[2]]}`,S.has(key),key,tb?`<button type="button" class="btn ghost small gtabbtn" data-gtab="${esc(x[0])}">🎼 Open tab</button>`:""])}}}
// skill check (for the signed-in player): on each path, the arrangement they did weakest on (lowest place that week) out of the ones
// played at least 3 months ago, to replay; with their most recent scores on it to compare. They tick it themselves when they've
// replayed it (saved like the Learning goals, as skill/<path>/<song>); the one ticked this week stays until next week, then the next weakest
function goalsSkill(n,G){const L=typeof ACCT!=="undefined"&&ACCT.learn; if(!L){try{learnLoad()}catch(e){} return} if(L.err)return;
  const kk=String(n).toLowerCase(), E=(()=>{try{return sbIx().ent[kk]||[]}catch(e){return []}})(), S=L.s, T=L.t||new Map(), since=nyAt(WEEKS[curIdx][1]), old=TW_MAX-13;
  const th=k=>k+(["st","nd","rd"][((k+90)%100-10)%10-1]||"th");
  [0,1,2].forEach(pi=>{const mine=E.filter(x=>x.c[0]===pi&&!/bonus/i.test(x.c[2])&&x.c[3]); if(!mine.length)return;
    const place=x=>{const el=x.c[6].filter(e=>e[1]!=null&&!isNaN(+e[1])), i=el.indexOf(x.e); return {i,n:el.length}};
    const key=x=>`skill/${pi}/${x.c[3]}`;
    /* not above their current class on that path (the class of their latest score in their own class there) */
    const O="BIAMG", lv=x=>O.indexOf(cardLv(x.c[2])), own=mine.filter(x=>x.e[4]===0), cur=own.length?lv(own.reduce((a,b)=>b.w>a.w?b:a)):4;
    const cand=mine.filter(x=>x.w<=old&&lv(x)>=0&&lv(x)<=cur).map(x=>({x,p:place(x)})).filter(o=>o.p.i>=0);
    const done=cand.filter(o=>S.has(key(o.x))&&(T.get(key(o.x))||0)>=since).sort((a,b)=>T.get(key(b.x))-T.get(key(a.x)))[0];
    /* the second weakest (the weakest is often an outlier), or the weakest when it's the only one left */
    const rk=cand.filter(o=>!S.has(key(o.x))).sort((a,b)=>(b.p.n>1?b.p.i/(b.p.n-1):0)-(a.p.n>1?a.p.i/(a.p.n-1):0)||a.x.pc-b.x.pc||a.x.w-b.x.w);
    const pick=done||rk[1]||rk[0];
    if(!pick)return; const x=pick.x, song=x.c[3], k=key(x);
    const sc=e=>`${+e[1]}%${e[2]!=null&&e[2]!==""?` · streak ${e[2]}`:""}${+e[3]>0?` · ${fmtNum(e[3])}`:""}`;
    const recent=mine.filter(y=>y.c[3]===song).sort((a,b)=>b.w-a.w).slice(0,3).map(y=>{const P=place(y); return `Week ${y.w}: ${sc(y.e)} (${th(P.i+1)} of ${P.n})`});
    G.push([`🧪 Replay ${song} (${PATHS[pi]})`,`one of your weakest from 3+ months ago · ${recent.length>1?"your latest scores":"your score"}: ${recent.join("; ")} · replay it and see if you've improved`,S.has(k),k])})}
// winning: on a win streak (won a challenge last week or more weeks in a row), the next win streak medal
function goalsWin(n,G){const done=SB_W.filter(w=>w<cur[0]).sort((a,b)=>a-b), per=playerWeekWins(n,-1); let s=0, best=0, run=0;
  done.forEach(w=>{run=per[w]&&per[w][1]>0?run+1:0; if(run>best)best=run}); s=run; if(!s)return;
  const k=STREAK_STEPS.find(x=>x>s); if(!k)return; const d=k-s;
  const lead=(SB.weeks[TW_LIVE]||[]).some(c=>{const e=c[6].find(x=>canWin(x)); return e&&SB.names[e[0]].replace(/[*~]+$/,"")===n});
  G.push([`🔥 ${k}-week win streak${best<k?" medal":""}`,`win a challenge ${d===1?"this week":`${d} more weeks in a row`}${lead?" · you're leading one now":""}`])}
// hosting: the next hosting medal (total and in a row), and the race for this year's Host of the year
function goalsHost(n,G0,wk,pl){const hw=WEEKS.filter((x,i)=>i<=curIdx&&x[2]===n).map(x=>x[0]); if(!hw.length)return;
  const G={push:g=>G0.push([...g,WEEKS[curIdx][2]===n])};   // (done this week: hosting it)
  // signed up to host an upcoming week (the schedule sheet or a sign-up on the site), with when they last hosted
  {const now=WEEKS[curIdx][0], last=hw[hw.length-1], ago=now-last;
    const up=WEEKS.some((x,i)=>i>curIdx&&x[2]===n)||(()=>{try{return acctOn()&&Object.values(ACCT.hostSign||{}).some(r=>r&&r.player===n&&r.week>now)}catch(e){return false}})();
    G0.push([`📅 Signed up to host at least 1 upcoming week`,`last hosted Week ${last}${ago>0?` · ${ago} week${ago===1?"":"s"} ago`:" · this week"}`,up])}
  const tot=hw.length, k=HOST_TOTAL_STEPS.find(x=>x>tot); if(k&&k-tot<=10)G.push([`🎙️ ${k}-week host medal`,`host ${wk(k-tot)}`]);
  let run=0, best=0, prev=null; hw.forEach(w=>{run=prev===w-1?run+1:1; prev=w; if(run>best)best=run});
  if(prev===cur[0]){const ks=HOST_STREAK_STEPS.find(x=>x>run); if(ks)G.push([`🎤 ${ks}-week hosting streak${best<ks?" medal":""}`,`host ${wk(ks-run)} in a row`])}
  const y=WEEKS[curIdx][1].slice(0,4), c={}; WEEKS.forEach(([w,d,h],i)=>{if(i<=curIdx&&h&&h!==LOST&&d.startsWith(y))c[h]=(c[h]||0)+1});
  if(!c[n])return; const L=Object.keys(c).sort((a,b)=>c[b]-c[a]||a.localeCompare(b)), top=L[0];
  // placed like a podium (hosts level on weeks share a place): gold, silver or bronze, or the gap to third place
  const place=h=>1+L.filter(x=>c[x]>c[h]).length, r=place(n), level=L.filter(x=>x!==n&&c[x]===c[n]), wks=k=>`${k} week${k===1?"":"s"}`;
  if(r===1){G.push([`👑 Host of the year ${y}`,L[1]&&c[L[1]]===c[n]?`level with ${L[1]} on ${c[n]} weeks`:`you're leading: ${c[n]} weeks hosted · ${L[1]?`${c[n]-c[L[1]]} ahead of ${L[1]}`:"nobody else yet"}`]); return}
  const dn=L.find(x=>c[x]<c[n]), ahead=dn?` · ${wks(c[n]-c[dn])} ahead of ${dn}`:"";   // the host just behind
  if(r<=3){const up=L.filter(x=>c[x]>c[n]).pop();   // the host just ahead
    G.push([`👑 ${r===2?"Silver":"Bronze"} host of the year ${y}`,`you're ${pl(r)}${level.length?`, level with ${level[0]}`:""}: ${c[n]} weeks hosted · ${wks(c[up]-c[n])} behind ${up}${ahead}`]); return}
  const third=L.filter(x=>place(x)<=3).pop(), gap=c[third]-c[n]; if(gap>4)return;   // (only when third place is within reach: 4 weeks or less behind)
  G.push([`👑 Bronze host of the year ${y}`,`${wks(gap)} behind ${third} for ${pl(place(third))} place${ahead} · you're ${pl(r)}`])}
// Within reach sits at the top of This Week for the signed-in player (their own goals, the first thing they see)
// the last full list is kept (for this week) and shown straight away on the next visit, while the sign-in and Learning goals load,
// so the list doesn't pop in after the rest of the page
const GOALS_CACHE="rsc-goals-html";
const goalsCached=()=>{try{const o=JSON.parse(localStorage.getItem(GOALS_CACHE)||"null"); return o&&o.w===TW_MAX&&Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k))?o:null}catch(e){return null}};
function twGoals(){const el=$("tw-goals"); if(!el)return; let G=[], n="";
  const A=typeof ACCT!=="undefined"?ACCT:null, claimed=A&&A.claim&&A.claim.status==="approved", C=twWeek===TW_LIVE?goalsCached():null;
  if(C&&performance.now()<10000&&(!A||!A.ready||(claimed&&!A.learn))){   /* (only while the page is loading) */
    if(!twGoals.t)twGoals.t=setTimeout(()=>{try{twGoals()}catch(e){}},10200);if(claimed&&!A.learn)try{learnLoad()}catch(e){} if(el.dataset.cached!=="1"){el.innerHTML=C.h; el.hidden=false; el.dataset.cached="1"} return}
  el.dataset.cached="";
  try{if(claimed&&twWeek===TW_LIVE){n=A.claim.player; G=goalsPanel(n)||[]}}catch(e){console.error(e)}
  el.hidden=!G.length; if(!G.length){el.innerHTML=""; if(A&&A.ready&&!claimed)try{localStorage.removeItem(GOALS_CACHE)}catch(e){} return}
  const fold=lsGet(GOALS_FOLD)===String(TW_MAX);
  el.innerHTML=`<div class="panel-head dlhead" data-goals="fold" title="${fold?"Show":"Hide"} the list"><h2>🎯 Within reach - Keep going!<span class="dlarw">${fold?"▸":"▾"}</span></h2></div>${fold?"":G.map(([sec,gs])=>{const sf=goalsSubFold().includes(sec); return `<h4 class="twgoalh dlhead" data-goalsub="${esc(sec)}" title="${sf?"Show":"Hide"} these">${sec}<span class="dlarw">${sf?"▸":"▾"}</span></h4>${sf?"":`<ul class="twgoals">${gs.map(([t,r,d,sk,cd])=>`<li${d?` class="gdone"`:""}><span class="fwt">${sk?`<button type="button" class="gck gself${d?"":" goff"}" data-gself="${esc(sk)}" aria-pressed="${!!d}" title="${d?"Done this week (click to undo)":"Check this off when you've done it"}">${d?"✓":""}</button>`:d?`<span class="gck" title="Done this week">✓</span>`:""}${esc(t)}</span><span class="nwr">${esc(r)}</span>${cd?`<div class="lgsec greach">${cd}</div>`:""}${d?`<span class="gnext">Come back next week to keep working on this goal</span>`:""}</li>`).join("")}</ul>`}`}).join("")}`;
  if(A&&A.learn&&!A.learn.err)try{localStorage.setItem(GOALS_CACHE,JSON.stringify({w:TW_MAX,h:el.innerHTML}))}catch(e){}}
// clicking the Within reach heading hides or shows its list (remembered for the current week, like the download list)
const GOALS_FOLD="rsc-goals-fold";
// the bass practice song's tab opens in a popup (it's too wide for the goal card on a phone)
document.addEventListener("click",e=>{const b=e.target.closest("[data-gtab]"); if(b){const song=b.dataset.gtab, tb=(BASS_TABS[song]||{}).tab; if(!tb)return; let d=document.getElementById("gtabdlg");
    if(!d){d=document.createElement("dialog"); d.id="gtabdlg"; d.className="gtabdlg"; document.body.appendChild(d); d.addEventListener("click",ev=>{if(ev.target===d||ev.target.closest("[data-gtabx]"))d.close()})}
    d.innerHTML=`<div class="gtabhd"><b>${esc(song)}</b><button type="button" class="btn ghost small" data-gtabx aria-label="Close">✕</button></div><pre class="lgbtab">${esc(innerWidth<760?gtabStack(tb):tb)}</pre>`; d.showModal(); return}});
/* on a narrow screen the measures are stacked one under the other, so the whole tab fits without scrolling sideways */
function gtabStack(t){const L=String(t).split("\n").map(x=>/^([A-Za-z]#?)\|(.*)\|\s*$/.exec(x.trim())); if(!L.every(Boolean))return t; const M=L.map(m=>m[2].split("|"));
  const n=Math.max(...M.map(x=>x.length)); return Array.from({length:n},(_,k)=>L.map((m,i)=>`${m[1]}|${M[i][k]||""}|`).join("\n")).join("\n\n")}
document.addEventListener("click",async e=>{const b=e.target.closest("#tw-goals [data-gself]"); if(!b||b.disabled||!ACCT.learn)return; b.disabled=true; await learnSet(b.dataset.gself,!ACCT.learn.s.has(b.dataset.gself)); b.disabled=false});
// each part (Play, Win, Host, Learn, …) can be hidden or shown the same way by clicking its heading (remembered until shown again)
const GOALS_SUB="rsc-goals-sub", goalsSubFold=()=>{try{return JSON.parse(lsGet(GOALS_SUB)||"[]")}catch(e){return []}};
document.addEventListener("click",e=>{const h=e.target.closest("#tw-goals [data-goalsub]"); if(!h)return; const k=h.dataset.goalsub, L=goalsSubFold().filter(x=>x!==k);
  if(L.length===goalsSubFold().length)L.push(k); lsSet(GOALS_SUB,L.length?JSON.stringify(L):null); twGoals()});
document.addEventListener("click",e=>{if(e.target.closest("#tw-goals [data-goals=fold]")){lsSet(GOALS_FOLD,lsGet(GOALS_FOLD)===String(TW_MAX)?null:String(TW_MAX)); twGoals()}});

// Welcome back: a player back after 4+ weeks away, for their first 4 weeks back
function wbInfo(n){const W=sbIx().wk[String(n).toLowerCase()]||[], tw=TW_MAX; if(W.length<2||W[W.length-1]<tw-8)return null;
  for(let i=W.length-1;i>0;i--)if(W[i]-W[i-1]>=5){const back=W.length-i; if(back>4)return null; return {left:W[i-1],ret:W[i],away:W[i]-W[i-1]-1,back,before:i}} return null}
function wbPanel(n){const B=wbInfo(n); if(!B)return ""; const k=skKey(n);
  const left=`<div class="pcwide nwelo pelo fwl wbl"><div class="nwelo-h">Welcome back <span class="pelo-sub">week ${B.back} back</span></div><ul>
    <li class="done"><span class="fwt">Away</span><span class="nwr">${B.away} weeks</span></li><li class="done"><span class="fwt">Last played before</span><span class="nwr">Week ${B.left}${WEEKS[B.left-1]?" · "+fmt(WEEKS[B.left-1][1]):""}</span></li><li class="done"><span class="fwt">Back since</span><span class="nwr">Week ${B.ret}</span></li></ul></div>`;
  const paths=[0,1,2].filter(pi=>(sbIx().ent[String(n).toLowerCase()]||[]).some(x=>x.c[0]===pi));
  const cell=(a,b,f)=>`<td><b>${a==null?"–":f(a)}</b><small>${b==null?"":"now "+f(b)}</small></td>`;
  const rows=paths.map(pi=>{let e0=null,e1=null; try{const x=skAtE(pi,k,B.left), y=skAtE(pi,k,skW()); e0=x&&x[2]>=SKG_MIN?x[1]:null; e1=y&&y[0]>=B.ret&&y[2]>=SKG_MIN?y[1]:null}catch(e){}
    const s=hrSeries(n,pi), h0=hrAt(s,B.left), h1=s.length&&s[s.length-1][0]>=B.ret?s[s.length-1][1]:null;
    return `<tr style="--pc:${PATH_C[pi]}"><td>${PATHS[pi]}</td>${cell(e0,e1,v=>Math.round(v))}${cell(h0,h1,v=>v.toFixed(1))}</tr>`}).join("");
  const right=`<div class="pcwide"><div class="elochart"><div class="echhead"><h4>When you left</h4></div><div class="hryears fwtab wbtab"><table><tr><th></th><th>Skill</th><th>Performance</th></tr>${rows}</table></div><p class="echnote">Your ratings in Week ${B.left}, and now (once you've played that path again)</p></div></div>`;
  return left+right}

// Seasons: calendar quarters; the season's biggest head-to-head rating gains in each class (10+ games that season)
const SEASON_MIN=10;
// seasons are the calendar quarters, so a season starts in January, when most new players arrive
var SEAS_OF=[], SEAS_RNG={}, SEAS_TAB={};   // (worked out once: they're asked for a lot)
function seasonOf(w){if(SEAS_OF[w]!==undefined)return SEAS_OF[w]; return SEAS_OF[w]=seasonOf0(w)}
function seasonOf0(w){const d=WEEKS[w-1]&&WEEKS[w-1][1]; if(!d)return null; const y=+d.slice(0,4), q=Math.floor((+d.slice(5,7)-1)/3);
  return ["Jan–Mar ","Apr–Jun ","Jul–Sep ","Oct–Dec "][q]+y}
function seasonRange(id){if(SEAS_RNG[id])return SEAS_RNG[id]; let a=null,b=null; for(let w=1;w<=WEEKS.length;w++)if(seasonOf(w)===id){if(a==null)a=w; b=w} return SEAS_RNG[id]=[a,b]}
function qSeasonTable(pi,id,upto){eloBuild(); const ck=pi+"|"+id+"|"+(upto||""); if(SEAS_TAB[ck])return SEAS_TAB[ck]; const [a,b]=seasonRange(id), end=Math.min(b,ELO_DONE,upto||1e9), out=SEAS_TAB[ck]={};
  Object.keys(ELO[pi].hist).forEach(n=>{const h=ELO[pi].hist[n]; let x1=null,x0=null; for(const e of h){if(e[0]<a)x0=e; else if(e[0]<=end)x1=e; else break}
    if(!x1)return; const g=x1[2]-(x0?x0[2]:0); if(g<SEASON_MIN||!x1[3])return; const r1=eloAt(pi,n,end), r0=x0?eloAt(pi,n,a-1):null;
    const d=r1[1]-(r0?r0[1]:eloStart(pi,n)); (out[x1[3]]=out[x1[3]]||[]).push({n,d,g,v:r1[1]})});
  Object.values(out).forEach(v=>v.sort((x,y)=>y.d-x.d)); return out}
// season points: on each main challenge (not bonus or God) the top 10 who can win it (in that class) score
// 25-18-15-12-10-8-6-4-2-1. Each class is its own championship (the challenge's level). Ties go to more wins, then more 2nds, and so on, then the higher average score across the season; players still level share the place.
const F1_PTS=[25,18,15,12,10,8,6,4,2,1];
const MI_PREVIEW=4;   // Most improved preview from week 4 of a running season
const impWeeks=id=>{const [a,b]=seasonRange(id); return Math.ceil((b-a+1)/2)};   // Most improved: games in at least half the season's weeks (7 of 13)
const f1Avg=x=>x.r?x.s/x.r:0;   // average score % over the season's counted results
const f1Cmp=(x,y)=>{if(y.p!==x.p)return y.p-x.p; for(let i=0;i<10;i++)if(y.pl[i]!==x.pl[i])return y.pl[i]-x.pl[i]; const d=f1Avg(y)-f1Avg(x); return Math.abs(d)>1e-9?d:0};   // points, then countback, then higher average score; 0 = a shared place
// live: also count the week still running (for a projection of where things would stand if it ended now)
function seasonF1(pi,id,upto,live){const ck="f1|"+pi+"|"+id+"|"+(upto||"")+(live?"|live":""); if(SEAS_TAB[ck])return SEAS_TAB[ck]; const [a,b]=seasonRange(id), end=Math.min(b,live?1e9:ELO_DONE,upto||1e9), T={};
  for(let w=a;w<=end;w++)(SB.weeks[w]||[]).forEach(c=>{if(c[0]!==pi||c[7])return; const L=cardLv(c[2]); if(!L||L==="G"||/bonus/i.test(c[2]))return;
    c[6].filter(e=>e[1]!=null&&canWin(e)).forEach((e,i)=>{const n=pvName(e), t=T[L]=T[L]||{}, x=t[n]=t[n]||{n,p:0,r:0,s:0,ws:new Set(),pl:Array(10).fill(0),g:[]}; x.r++; x.s+=+e[1]||0; x.ws.add(w); if(i<10){x.p+=F1_PTS[i]; x.pl[i]++; x.g.push({w,i,c})}})});
  const out={}; Object.entries(T).forEach(([L,t])=>out[L]=Object.values(t).filter(x=>x.p>0).sort(f1Cmp));
  return SEAS_TAB[ck]=out}
// Player level at a week, worked out the same way as the Level tab's estimates: each week's best card on the path (song rating ×
// accuracy, not playing down), averaged over the 12 weeks up to that week without the lowest and highest week; 3+ weeks needed
let LV_ROLL=null;
function lvAt(pi,k,W){if(!LV_ROLL){LV_ROLL=[{},{},{}]; Object.keys(SB.weeks).map(Number).filter(w=>w<=DATA_WEEK).forEach(w=>SB.weeks[w].forEach(c=>{if(c[7]||c[4]==null||!c[3]||/^n\/a$/i.test(c[3]))return;
    c[6].forEach(e=>{if(e[1]==null||e[4]<0)return; const kk=lvKey(SB.names[e[0]]), o=LV_ROLL[c[0]][kk]=LV_ROLL[c[0]][kk]||{}, v=c[4]*e[1]/10; o[w]=Math.max(o[w]||0,v)})}))}
  const o=LV_ROLL[pi][k], L=W>DATA_WEEK?lvLiveWeek(W)[pi][k]:null; if(!o&&L==null)return null; const v=[]; for(let w=W-11;w<=W;w++){const x=w>DATA_WEEK?(w===W?L:null):o&&o[w]; if(x!=null)v.push(x)} if(v.length<3)return null;
  v.sort((a,b)=>a-b); const t=v.slice(1,-1); return t.reduce((a,b)=>a+b,0)/t.length}
// best level points per player in a week after DATA_WEEK (the week still being played), from its scores so far
const LV_LIVEWK={};
function lvLiveWeek(w){if(LV_LIVEWK[w])return LV_LIVEWK[w]; const r=LV_LIVEWK[w]=[{},{},{}];
  (SB.weeks[w]||[]).forEach(c=>{if(c[7]||c[4]==null||!c[3]||/^n\/a$/i.test(c[3]))return;
    c[6].forEach(e=>{if(e[1]==null||e[4]<0)return; const kk=lvKey(SB.names[e[0]]), v=c[4]*e[1]/10; r[c[0]][kk]=Math.max(r[c[0]][kk]||0,v)})}); return r}
// a player's last level before week W (the most recent week they had enough scores for one): {v, w} or null
function lvLast(pi,k,W){lvAt(pi,k,W); const o=LV_ROLL[pi][k]; if(!o)return null;
  const ws=Object.keys(o).map(Number).filter(w=>w<=W).sort((a,b)=>b-a);
  for(const w of ws){const v=lvAt(pi,k,w); if(v!=null)return {v,w}} return null}
const lvGain=d=>`${d>=0?"+":"−"}${Math.abs(d).toFixed(1)}`;
const miTxt=x=>`${lvGain(x.d)} lvl (${x.l0.toFixed(1)} → ${x.l1.toFixed(1)})`;
// Most improved: the biggest player level gain in each class on a path over the season (the level from the 12 weeks before
// the season against the level from its last 12 weeks), among players with games in at least half its weeks
const MI_MIN=0.1;   // the smallest level gain that counts for Most improved
function seasonImproved(pi,id,upto){const ck="mi|"+pi+"|"+id+"|"+(upto||""); if(SEAS_TAB[ck])return SEAS_TAB[ck]; const [a,b]=seasonRange(id), end=Math.min(b,ELO_DONE,upto||1e9), T=qSeasonTable(pi,id,upto);
  const wk=n=>(ELO[pi].hist[n]||[]).filter(e=>e[0]>=a&&e[0]<=end).length, need=impWeeks(id);
  // a season still running shows a preview from week 4: players who have played at least half the weeks so far and can still reach half the season
  const lv=n=>{const k=lvKey(n), l0=lvAt(pi,k,a-1), l1=lvAt(pi,k,end); return l0!=null&&l1!=null?{l0,l1,d:l1-l0}:{d:0,l0:null}};
  const out={}; Object.entries(T).forEach(([c,v])=>{const z=v.map(x=>({...x,w:wk(x.n),...lv(x.n)})).filter(x=>x.l0!=null).filter(x=>(end>=b?x.w>=need:end-a+1>=MI_PREVIEW&&x.w>=Math.ceil((end-a+1)/2)&&x.w+(b-end)>=need)&&x.d>=MI_MIN).sort((x,y)=>y.d-x.d); if(z.length)out[c]=z});   // (a gain of at least 0.1 levels: no Most improved for losing the least, or for a gain too small to show)
  return SEAS_TAB[ck]=out}   // by class (each player's class on that path)
// how a season points total adds up: "1 win (1×25 points), 2 second places (2×18 points), …"
const PLACE_W=["win","second place","third place","fourth place","fifth place","sixth place","seventh place","eighth place","ninth place","tenth place"];
// the hover on season points: how many of each finish, then each week's points with the song and its arrangement
const ptsBreak=x=>x.pl.map((k,i)=>k?`${k} ${PLACE_W[i]}${k===1?"":"s"} (${k}×${F1_PTS[i]} points)`:"").filter(Boolean).join("\n")+`\n= ${x.p} points`
  +((x.g||[]).length?"\n\n"+x.g.map(({w,i,c})=>{let a=""; try{a=arrName(arrP(w,c[0],c[1]))}catch(e){} const s=String(c[3]||""), ti=s.includes(" - ")?s.split(" - ").slice(1).join(" - "):s;
      return `Week ${w} · ${PLACE_W[i]} · ${F1_PTS[i]} pts · ${ti}${a?` (${a})`:""}`}).join("\n"):"");
const gainTxt=d=>`${d>=0?"+":"−"}${Math.abs(Math.round(d))}`;
// every season with head-to-head rating games, oldest first (the first one may be partial: the scoreboards start in Week 440)
function seasonList(){eloBuild(); const out=[]; for(let w=ELO[0].ws[0]||1;w<=ELO_DONE;w++){const id=seasonOf(w); if(id&&out[out.length-1]!==id)out.push(id)} return out}
var SEASON_SEL=null;
// seasons are numbered from the first one with scoreboards (Season 1); a season that hasn't started yet gets the next number
function seasonNum(id){const L=seasonList(), i=L.indexOf(id); return roman(i>=0?i+1:L.length+1)}
// season numbers in Roman numerals, like a Super Bowl (Season XX)
function roman(n){let o=""; [[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]].forEach(([v,r])=>{while(n>=v){o+=r; n-=v}}); return o}
const SEASON_TIP="Seasons run Jan–Mar, Apr–Jun, Jul–Sep and Oct–Dec, so a new season starts in January, when most new players join.\n\nPoints: on each week's main challenge (not bonus or God challenges), the top 10 who can win it score 25, 18, 15, 12, 10, 8, 6, 4, 2 and 1. Each class is its own championship, and the same rules as winning a challenge decide who counts (playing up or down doesn't). Points add up over the season, so showing up every week matters; ties go to more wins, then more 2nd places, and so on. The leader when the season ends is that class's season champion.\n\nMost improved: the biggest player level gain in each class on a path over the season (the level from the 12 weeks before it against the level over its last 12 weeks), for players with games in at least half of its weeks (7 of a 13-week season).";
var SEAS_AT=null;   // Season tab: show the standings after this week (null: now)
const SEAS_FINAL={};
function seasF1Final(id,pi){const k=id+"|"+pi; if(!SEAS_FINAL[k])SEAS_FINAL[k]=seasonF1(pi,id,seasonRange(id)[1]); return SEAS_FINAL[k]}
function renderSeason(){setTimeout(()=>{try{seasHl()}catch(e){console.error(e)}},0); const el=$("season-box"); if(!el)return; eloBuild(); const L=seasonList(); if(!L.length)return;
  const cur=seasonOf(ELO_DONE), id=SEASON_SEL&&L.includes(SEASON_SEL)?SEASON_SEL:cur, live=id===cur&&seasonOf(ELO_DONE+1)===cur;
  const [a,b]=seasonRange(id), len=b-a+1;
  // a finished week picked in the bar: the standings as they were after that week
  const at=SEAS_AT&&SEAS_AT>=a&&SEAS_AT<=Math.min(b,ELO_DONE)?SEAS_AT:null;
  // the week being played (nothing picked in the bar): the standings if it ended now, like the season box on This Week
  const proj=live&&!at&&ELO_DONE+1<=b&&TW_MAX===ELO_DONE+1, sw=proj?ELO_DONE+1:(at||Math.min(b,ELO_DONE)), done=sw-a+1;
  $("season-pick").innerHTML=L.slice().reverse().map(x=>`<option value="${x}"${x===id?" selected":""}>${x}</option>`).join("");
  $("season-num").textContent=`Season ${seasonNum(id)}`;
  $("season-sub").innerHTML=`Weeks ${a}–${b} · ${fmt(weekAt(a-1)[1])} to ${fmt(weekAt(b)[1])} · ${at?`<b>after week ${done} of ${len}</b> (Week ${at}) · <button type="button" class="clear swnow" data-sat="">Show ${live?"now":"final"}</button>`:live?`week ${proj?done:Math.min(len,done+1)} of ${len}${proj?" · if the week ended now":""}`:"final standings"} · season points in each class, plus the most improved in each class <span class="elohelp" data-tip="${esc(SEASON_TIP)}">ⓘ</span>`;
  $("season-bar").innerHTML=`<div class="swk">${Array.from({length:len},(_,i)=>{const w=a+i, fin=w<=ELO_DONE, now=!fin&&w===TW_MAX, go=w<=TW_MAX||w===TW_NEXT, dt=WEEKS[w-1]?" · "+fmt(WEEKS[w-1][1]):"";
    // finished weeks: the standings after that week; the week being played: the standings now
    const btn=fin||now;
    return `<${btn?"button":"span"} class="swb${fin?" fin":now?" cur":""}${w===at?" sel":""}"${btn?` data-sat="${fin&&w!==at?w:""}"`:""} data-tip="${esc(`Week ${w}${dt} · ${fin?"finished":now?"this week":w===TW_NEXT?"next week":"to go"}${now?"\nClick to show the standings now":fin?(w===at?"\nClick to show the standings now":"\nClick to see the season points as they were at the end of this week"):""}`)}"><small>${i+1}</small></${btn?"button":"span"}>`}).join("")}</div>`;
  const up=at||undefined, sF1=pi=>proj?seasonF1(pi,id,sw,true):seasonF1(pi,id,up);
  const SCLS=["M","A","I","B"].filter(c=>[0,1,2].some(pi=>{const T=sF1(pi), M=seasonImproved(pi,id,up); return (T[c]&&T[c].length)||M[c]}));
  // the level shown for each path (the same boxes as on the Rankings tab): all, or one class
  $("seaspath").innerHTML=["Lead","Rhythm","Bass"].map((k,i)=>{const t=seLv[i], nx=SE_CYC[(SE_CYC.indexOf(t)+1)%SE_CYC.length];
    return `<button type="button" class="tier" data-se="${i}" style="--pc:${PATH_C[i]};--tc:${t?TIER_C[t]:"var(--fg)"}" title="${k}: showing ${t?TIER_NAME[t]:"all levels"} · click for ${nx?TIER_NAME[nx]:"all levels"}"><small>${k}</small><b>${t||"All"}</b><i>${t?TIER_NAME[t]:"all levels"}</i></button>`}).join("");
  // logged in: a 👤 Your classes box first (like Your cards on the Scoreboard) that shows only your own class on each path
  {const me=seMine(); if(me){const on=seLv.join()===me.t.join();
    $("seaspath").insertAdjacentHTML("afterbegin",`<button type="button" class="tier mine" data-se="mine" aria-pressed="${on}" style="--pc:var(--s-yellow);--tc:var(--fg)" title="${on?"Showing":"Show"} only ${esc(me.n)}'s own class on Lead, Rhythm and Bass${on?" · click to show all levels":""}"><small>Your classes</small><b aria-hidden="true">👤</b><i>L · R · B</i></button>`)}}
  $("seasall").hidden=!seLv.some(Boolean);
  el.style.setProperty("--srows",SCLS.length+1);
  el.innerHTML=[0,1,2].map(pi=>{const T=sF1(pi), MI=seasonImproved(pi,id,up);
    const miLine=c=>{const z=MI[c]; const need=impWeeks(id); if(!z&&live&&done<MI_PREVIEW)return `<div class="smi dim" data-tip="${esc(`Most improved goes to the biggest player level gain (at least 0.1 levels) among players with games in at least half the season's weeks (${need} of ${len}). A preview of the leader shows from week ${MI_PREVIEW}.`)}">📈 Most improved: preview from week ${MI_PREVIEW} (${done} of ${len} done)</div>`; return z?`<div class="smi" data-tip="${esc(`Most improved ${TIER_NAME[c]} ${PATHS[pi]} player: the biggest player level gain over the season (level going in against the last 12 weeks), with games in at least half its weeks (${impWeeks(id)} of ${len})`+(live?`\n\nSo far, after ${done} of ${len} weeks: among players who have played at least half the weeks so far and can still reach ${impWeeks(id)}`:"")+`\n\n`+z.slice(0,5).map((x,i)=>`${i+1}. ${x.n} · ${miTxt(x)} · ${x.w} weeks`).join("\n"))}">📈 Most improved${live?" so far":""}: <span class="nm" data-profile="${esc(z[0].n)}" style="cursor:pointer">${esc(z[0].n)}</span> <b>${lvGain(z[0].d)}</b> lvl</div>`:""};
    // places after the week before, for the up and down arrows (none in the season's first week)
    const pw=sw-1, PV=pw>=a?seasonF1(pi,id,pw):null, PP=c=>{const m={}; ((PV&&PV[c])||[]).forEach(x=>m[x.n]=x.p); return m}, prv=c=>{const A=(PV&&PV[c])||[], m={}; A.forEach((x,i)=>m[x.n]=i&&f1Cmp(A[i-1],x)===0?m[A[i-1].n]:i+1); return m};
    const chg=(c,n,rk)=>{if(!PV)return `<span class="chg"></span>`; const m=prv(c), o=m[n]; if(o==null)return `<span class="chg new" data-tip="New in the standings this week">new</span>`; const d=o-rk; return d>0?`<span class="chg up" data-tip="Up ${d} since last week">↑${d}</span>`:d<0?`<span class="chg down" data-tip="Down ${-d} since last week">↓${-d}</span>`:`<span class="chg" data-tip="No change">–</span>`};
    const cls=(seLv[pi]?[seLv[pi]]:SCLS).map(c=>!((T[c]&&T[c].length)||MI[c])?`<div class="scls none" style="--tc:${TIER_C[c]}"><h4>${TIER_NAME[c]}</h4><p class="dim">No points yet</p></div>`:`<div class="scls" style="--tc:${TIER_C[c]}"><h4>${TIER_NAME[c]}</h4><ol>${(()=>{const A0=T[c]||[], RK=[]; A0.forEach((x,i)=>RK[i]=i&&f1Cmp(A0[i-1],x)===0?RK[i-1]:i+1); return A0.slice(0,10).map((x,i,A)=>{const tie=(A[i-1]&&A[i-1].p===x.p)||(A[i+1]&&A[i+1].p===x.p), rk=RK[i], jt=RK.filter(r=>r===rk).length>1;
      const nb=[A0[i-1],A0[i+1]].filter(y=>y&&y.p===x.p), how=!tie?"":nb.some(y=>y.pl.some((k,j)=>k!==x.pl[j]))?"\n\nLevel on points: more wins (then second places, and so on) go ahead":nb.some(y=>f1Cmp(x,y)!==0)?`\n\nLevel on points and finishes: the higher average score goes ahead\n${[x,...nb].map(y=>`${y.n}: ${f1Avg(y).toFixed(2)}%`).join("\n")}`:"\n\nLevel on points, finishes and average score: a shared place";
      return `<li class="${rk===1?"top elo-t1":rk===2?"elo-t2":rk===3?"elo-t3":""}${x.ws&&!x.ws.has(a+done-1)?" tsidle":""}"${x.ws&&!x.ws.has(a+done-1)?` title="${esc(`Didn't play Week ${a+done-1}`)}"`:""}><span class="er">${!live&&rk===1?"🏆":(jt?"=":"")+rk}</span><span class="nm" data-profile="${esc(x.n)}" style="cursor:pointer">${esc(x.n)}</span>${(()=>{const o=PP(c)[x.n]||0, g=PV?x.p-o:0; return g>0?`<small class="sprev">${o}</small><small class="up sgn" data-tip="${esc(`+${g} in Week ${sw}${proj?" so far (if the week ended now)":""}`)}">+${g}</small>`:"<small></small><small></small>"})()}<span class="sgain" data-tip="${esc(ptsBreak(x)+how)}">${x.p}</span><span class="sg" data-tip="Played ${x.ws.size} of the ${done} week${done===1?"":"s"} so far this season (${len} in all)">${x.ws.size} wk${x.ws.size===1?"":"s"}</span>${chg(c,x.n,rk)}</li>`}).join("")})()}${(T[c]||[]).length>10?`<li class="dim smore" data-tip="${esc(T[c].slice(10).map((x,i)=>`${i+11}. ${x.n} · ${x.p} pts · ${x.ws.size} wk${x.ws.size===1?"":"s"}`).join("\n"))}" style="cursor:help"><span></span><span>… and ${T[c].length-10} more</span></li>`:""}</ol>${miLine(c)}</div>`).join("");
    return `<div class="elocol" style="--pc:${PATH_C[pi]}"><h3>${PATHS[pi]}</h3>${cls}</div>`}).join("");
  // every finished season's champions, counted per player
  // (each finished season's final standings, kept once worked out: the 2nd and 3rd places under each champion)
  const fin=L.filter(x=>seasonRange(x)[1]<=ELO_DONE), by={};
  seasonChamps().forEach(x=>(by[x.n]=by[x.n]||[]).push(x));
  const cnt={}; seasonChamps().forEach(x=>cnt[x.k]=(cnt[x.k]||0)+1);
  const sg=d=>`${d>=0?"+":"−"}${Math.abs(Math.round(d))}`;
  $("season-tsub").textContent=`${fin.length} finished season${fin.length===1?"":"s"} · newest first${fin.length>2?" · scroll for more":""}`;
  $("season-titles").innerHTML=fin.length?`<div class="seasch-wrap"><table class="seasch"><thead><tr><th>Season</th>${PATHS.map((p,pi)=>`<th style="color:${PATH_C[pi]}">${p}</th>`).join("")}</tr></thead><tbody>${fin.slice().reverse().map(id=>`<tr><td class="ss"><span class="sn">Season ${seasonNum(id)}</span>${id}<small>Weeks ${seasonRange(id).join("–")}</small></td>${[0,1,2].map(pi=>`<td data-p="${PATHS[pi]}" style="--pc:${PATH_C[pi]}">${["M","A","I","B"].map(c=>{const x=seasonChamps().find(y=>y.s===id&&y.pi===pi&&y.c===c); return x?`<div class="sc"><span class="sct" style="--tc:${TIER_C[c]}">${c}</span><span class="nm" data-profile="${esc(x.n)}" style="cursor:pointer" data-tip="${esc(`${x.n} · ${TIER_NAME[c]} season champion ${cnt[x.k]>1?cnt[x.k]+" times in all":"(first title)"}`)}">${esc(x.n)}</span><small>${x.p} pts</small></div>${(()=>{try{const A=seasF1Final(id,pi)[c]||[], RK=[]; A.forEach((y,i)=>RK[i]=i&&f1Cmp(A[i-1],y)===0?RK[i-1]:i+1);
        // the rest of the podium under the champion: 2nd in silver, 3rd in bronze (a shared place says so)
        return A.slice(1,3).map((y,j)=>{const rk=RK[j+1]; if(rk>3)return ""; return `<div class="sc scpod p${rk}"><span class="sct">${rk===2?"🥈":rk===3?"🥉":"🥇"}</span><span class="nm" data-profile="${esc(y.n)}" style="cursor:pointer" data-tip="${esc(`${y.n} · ${rk===2?"2nd":rk===3?"3rd":"1st"}${RK.filter(r=>r===rk).length>1?" (shared)":""} in ${TIER_NAME[c]} ${PATHS[pi]}, Season ${seasonNum(id)}`)}">${esc(y.n)}</span><small>${y.p} pts</small></div>`}).join("")}catch(e){return ""}})()}${(()=>{const m=seasonMIChamps().find(y=>y.s===id&&y.pi===pi&&y.c===c); return m?`<div class="sc smic"><span class="sct">📈</span><span class="nm" data-profile="${esc(m.n)}" style="cursor:pointer" data-tip="Most improved ${TIER_NAME[c]} ${PATHS[pi]} player: ${m.l0!=null?miTxt(m):""}">${esc(m.n)}</span><small>${lvGain(m.d)} lvl</small></div>`:""})()}`:""}).join("")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`:`<p class="dim">No finished seasons yet.</p>`;
  {const w=document.querySelector("#season-titles .seasch-wrap"), tr=w&&w.querySelectorAll("tbody tr"); const k=2; if(tr&&tr.length>k){w.style.maxHeight=(tr[k].offsetTop)+"px"; w.classList.add("lpscroll")}}}   // 2 seasons at a time, then scroll
document.addEventListener("click",e=>{const x=e.target.closest("[data-sat]"); if(!x||!x.closest("#view-season"))return; SEAS_AT=+x.dataset.sat||null; tip.hidden=true; renderSeason()});
document.addEventListener("change",e=>{if(e.target.id!=="season-pick")return; SEASON_SEL=e.target.value; renderSeason()});
var SE_CYC=["","B","I","A","M"], seLv=["","",""];   // Season tab: the level shown per path (Lead, Rhythm, Bass); "" = all
// your class on each path, from the player list (new players: the PlayersList classes)
function seMine(){try{const n=myPlayer(); if(!n)return null; const k=n.toLowerCase(), P=PLAYERS.find(x=>x[0].toLowerCase()===k), tr=String((P&&P[8])||PL_NEW[Object.keys(PL_NEW).find(x=>x.toLowerCase()===k)]||"").toUpperCase();
  const t=[0,1,2].map(i=>"BIAM".includes(tr.charAt(i))&&tr.charAt(i)?tr.charAt(i):""); return t.some(Boolean)?{n,t}:null}catch(e){return null}}
$("seaspath").addEventListener("click",e=>{const b=e.target.closest("button[data-se]"); if(!b)return;
  if(b.dataset.se==="mine"){const me=seMine(); if(me)seLv=seLv.join()===me.t.join()?["","",""]:me.t.slice(); tip.hidden=true; renderSeason(); const f=$("seaspath").querySelector('[data-se="mine"]'); if(f)f.focus(); return}
  const i=+b.dataset.se; seLv[i]=SE_CYC[(SE_CYC.indexOf(seLv[i])+1)%SE_CYC.length]; tip.hidden=true; renderSeason(); $("seaspath").querySelector(`[data-se="${i}"]`).focus()});
$("seasall").addEventListener("click",()=>{seLv=["","",""]; renderSeason()});
$("view-season").addEventListener("mousemove",e=>{if(typeof plTipPin!=="undefined"&&plTipPin)return; const p=e.target.closest("[data-tip]");if(!p){tip.hidden=true;return}tip.textContent=p.dataset.tip;tip.hidden=false;placeTip(e.clientX,e.clientY)});
$("view-season").addEventListener("mouseleave",()=>{if(!(typeof plTipPin!=="undefined"&&plTipPin))tip.hidden=true});
// Season tab: clicking a row (around a name, not the name itself) highlights that player everywhere on the tab, like the
// Scoreboard; click the same row again to clear it. Clicking the name opens their profile as before.
// (the Season tab's row highlight is the shared player highlight below, PL_HL)
function seasHl(){try{plHl()}catch(e){console.error(e)}}
$("view-season").addEventListener("click",e=>{const pb=e.target.closest("[data-profile]"); if(!pb)return; const n=pb.dataset.profile; if(byName[n]){showView("players");showPlayer(n);$("pcard").closest("section").scrollIntoView({block:"start"})}});

