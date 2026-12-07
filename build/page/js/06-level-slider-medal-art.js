// Level tab slider (Last 6 months only): the week the three tables show; null = now
var LV_AT=null;
// the first week with a level to show (a rated score in at least 3 weeks): the slider starts there
function lvFirstWeek(){if(lvFirstWeek.w)return lvFirstWeek.w; const ws=Object.keys(SB.weeks).map(Number).filter(w=>w<=DATA_WEEK).sort((a,b)=>a-b);
  const r0=ws.find(w=>(SB.weeks[w]||[]).some(c=>!c[7]&&c[4]!=null&&c[3]&&!/^n\/a$/i.test(c[3])&&c[6].some(e=>e[1]!=null)))||ws[0];
  let w=r0; while(w<DATA_WEEK&&!lvCalcAtC(w).paths.some(L=>L.some(p=>p.m6)))w++; return lvFirstWeek.w=w}
const lvCalcAtC=w=>(lvCalcAtC.m=lvCalcAtC.m||{})[w]||(lvCalcAtC.m[w]=lvCalcAt(w));
function lvWeekSlider(){const box=$("lv-wk"); if(!box)return {}; const show=lvMode==="m6"; box.hidden=!show; if(!show)return {};
  const wMax=DATA_WEEK, wMin=lvFirstWeek(), at=LV_AT&&LV_AT>=wMin&&LV_AT<wMax?LV_AT:null;
  const dt=w=>{const x=WEEKS.find(y=>y[0]===w); return x?" · "+fmt(x[1]):""};
  if(!box.querySelector("input"))box.innerHTML=`<input type="range" id="lv-wkr" step="1" aria-label="Week shown"><div class="tswkl"><span id="lv-wkt"></span><button type="button" class="clear" id="lv-wknow" hidden>Show now</button></div>`;
  const inp=box.querySelector("input"); inp.min=wMin; inp.max=wMax; if(document.activeElement!==inp)inp.value=at||wMax;
  $("lv-wkt").innerHTML=at?`<b>After Week ${at}</b>${dt(at)}`:`Now · after Week ${wMax}${dt(wMax)}`; $("lv-wknow").hidden=!at;
  return {at}}
document.addEventListener("input",e=>{if(e.target.id!=="lv-wkr")return; const v=+e.target.value; LV_AT=v>=+e.target.max?null:v; renderLevel()});
document.addEventListener("click",e=>{if(!e.target.closest("#lv-wknow"))return; LV_AT=null; renderLevel()});
$("lvmode").addEventListener("click",e=>{const b=e.target.closest("[data-lvm]"); if(!b)return; lvMode=b.dataset.lvm; renderLevel()});
$("lvyear").addEventListener("change",e=>{lvYear=e.target.value; renderLevel()});
// hover text on the Level tab (player rows, the weeks pill, the * on estimated years)
$("view-level").addEventListener("mousemove",e=>{if(typeof plTipPin!=="undefined"&&plTipPin)return; const p=e.target.closest("[data-tip]"); if(!p){tip.hidden=true;return} tip.textContent=p.dataset.tip; tip.hidden=false; placeTip(e.clientX,e.clientY)});
$("view-level").addEventListener("mouseleave",()=>{if(!(typeof plTipPin!=="undefined"&&plTipPin))tip.hidden=true});
// the same on the Skill tab (the dots in Skill in each class and Each player over time, the table's column headings)
$("view-skill").addEventListener("mousemove",e=>{if(typeof plTipPin!=="undefined"&&plTipPin)return; const p=e.target.closest("[data-tip]"); if(!p){tip.hidden=true;return} tip.textContent=p.dataset.tip; tip.hidden=false; placeTip(e.clientX,e.clientY)});
$("view-skill").addEventListener("mouseleave",()=>{if(!(typeof plTipPin!=="undefined"&&plTipPin))tip.hidden=true});
// ---------- shared by Winner lookup and This Week: canonical names, God carry-overs and rivals ----------
const TW_ALIAS={AndreCardoso:"ALSRC",BetterCallJamie:"FlatCap Jay",jasmith85:"FlatCap Jay",aand14:"drand",mattimatti:"mattibassi",Tinman86:"TinMan86"};
const TW_CANON={}; PLAYERS.forEach(p=>TW_CANON[p[0].toLowerCase()]=p[0]);
const twCanon=raw=>{let b=raw.replace(/[*~]+$/,"").trim(); b=TW_ALIAS[b]||b; return TW_CANON[b.toLowerCase()]||b};
const twIsGod=l=>/^god/i.test(l||"")||/tribute/i.test(l||"");
// entries on week w's scoreboard, minus scores that only carried over on a multi-week God challenge
function twEntries(w){
  const key=(c,e)=>[c[0],c[3].trim().toLowerCase(),SB.names[e[0]].replace(/[*~]+$/,"").trim(),e[1],e[2]].join("|"); // score left out: carried-over scores sometimes get blanked
  const prev=new Set(); (SB.weeks[w-1]||[]).forEach(c=>{if(twIsGod(c[2]))c[6].forEach(e=>prev.add(key(c,e)))});
  const out=[]; (SB.weeks[w]||[]).forEach(c=>c[6].forEach(e=>{if(twIsGod(c[2])&&prev.has(key(c,e)))return; const n=twCanon(SB.names[e[0]]); if(n&&n!=="#REF!"&&n!=="Player Name")out.push({n,c,e})}));
  return out;
}
// rivals for week w: each player's closest match within their own rank (players at their own class, no * mark,
// on Beginner-Masterclass challenges): lowest average % gap on the challenges both played, then more shared
// challenges, then closer streaks. path>=0 limits it to one path. Returns {name: {me, them, avg, savg, k, best}}
const rivalCache={};
function rivalsOfWeek(w,path=-1){
  const ck=w+"|"+path; if(rivalCache[ck])return rivalCache[ck];
  const ents=twEntries(w).filter(x=>path<0||x.c[0]===path);
  const ranked=x=>x.e[4]===0&&!/[*]/.test(SB.names[x.e[0]])&&/^(beg|int|adv|master)/i.test(x.c[2]);
  const byCard=new Map(); ents.forEach(x=>{if(x.e[1]==null||!ranked(x))return; if(!byCard.has(x.c))byCard.set(x.c,[]); byCard.get(x.c).push(x)});
  const H={};
  byCard.forEach((xs,c)=>{for(const a of xs)for(const b of xs){if(a.n===b.n)continue;
    const gap=Math.abs(a.e[1]-b.e[1]), sg=Math.abs((a.e[2]||0)-(b.e[2]||0)), h=((H[a.n]=H[a.n]||{})[b.n]=H[a.n][b.n]||{k:0,sum:0,ssum:0,best:null,w:0,l:0,pa:0,pb:0,list:[]});
    h.k++; h.sum+=gap; h.ssum+=sg; h.pa+=a.e[1]; h.pb+=b.e[1];
    const beat=a.e[1]-b.e[1]||(a.e[2]||0)-(b.e[2]||0)||(a.e[3]||0)-(b.e[3]||0); h.list.push({c,a:a.e[1],b:b.e[1],beat,sa:a.e[2],sb:b.e[2],ca:a.e[3],cb:b.e[3]}); if(beat>0)h.w++; else if(beat<0)h.l++; if(!h.best||gap<h.best.gap||(gap===h.best.gap&&sg<h.best.sg))h.best={gap,sg,c,me:a,them:b}}});
  const riv={};
  Object.entries(H).forEach(([a,opp])=>{let r=null; Object.entries(opp).forEach(([b,h])=>{const avg=h.sum/h.k, savg=h.ssum/h.k;
    if(!r||avg<r.avg||(avg===r.avg&&(h.k>r.k||(h.k===r.k&&savg<r.savg))))r={me:a,them:b,avg,savg,k:h.k,best:h.best,w:h.w,l:h.l,pa:h.pa,pb:h.pb,list:h.list.slice().sort((x,y)=>x.c[1]-y.c[1])}}); riv[a]=r});
  return rivalCache[ck]=riv;
}
// how often each opponent was a player's rival, over a set of weeks: [[opponent, [weeks]], ...] most often first
function rivalCounts(name,weeks,path=-1){
  const m={}; weeks.forEach(w=>{const r=rivalsOfWeek(w,path)[name]; if(r)(m[r.them]=m[r.them]||[]).push(w)});
  return Object.entries(m).sort((a,b)=>b[1].length-a[1].length||Math.max(...b[1])-Math.max(...a[1]));
}
// a week's wins for a player: the highest difficulty rating among them, and the widest margin (% ahead of the next
// player who could win, then notes of streak ahead as a small extra when the % is level)
function bestWkEdge(name,w,p){let d=-1,m=-1;
  (SB.weeks[w]||[]).forEach(c=>{if(c[7]||(p>=0&&c[0]!==p))return; const el=c[6].filter(x=>canWin(x)), e=el[0];
    if(!e||SB.names[e[0]].replace(/[*~]+$/,"")!==name)return;
    let r=null; try{r=songRating(c[0],c[3]).avg}catch(x){} const dv=+(r!=null?r:c[4]); if(isFinite(dv)&&dv>d)d=dv;
    const n2=el[1], mg=n2?((+e[1]||0)-(+n2[1]||0))+((+e[2]||0)-(+n2[2]||0))/1e6:100; if(mg>m)m=mg});
  return {d,m}}
function playerWeekWins(name,p){
  const out={};
  SB_W.forEach(w=>{
    let wins=0, played=false, entries=0;
    (SB.weeks[w]||[]).forEach(card=>{
      if(p>=0&&card[0]!==p)return;
      const mine=card[6].filter(e=>SB.names[e[0]].replace(/[*~]+$/,"")===name);
      if(mine.length)played=true;
      if(card[7])return; // a God challenge still running next week: only its final week counts for wins and entries
      entries+=mine.filter(e=>canWin(e)).length; // eligible entries only, same as the all-time win rate
      const e=card[6].find(x=>canWin(x));
      if(e&&SB.names[e[0]].replace(/[*~]+$/,"")===name)wins++;
    });
    out[w]=[played,wins,entries];
  });
  return out;
}
let wName=null, wPicked=false, wYear=null;
const yearOfWeek=w=>WEEKS[w-1]?WEEKS[w-1][1].slice(0,4):"";

// winner medals: best single week, longest run of weeks with a win, and total wins
const WIN_STREAK_STEPS=[2,3,4,5,6,8,10,12,15,20,25,30,40,50];
const TOTAL_WIN_STEPS=[1,5,10,25,50,75,100,150,200,250,300,400,500,750,1000];
const COOL=["#6fe8d0","#4fd6ff","#4f9dff","#6f7cff","#9b6bff","#c77dff"];
const tierCol=(i,n)=>{const f=n<=1?1:i/(n-1);return COOL[Math.min(COOL.length-1,Math.round(f*(COOL.length-1)))]};
// best-week trophy: a row of k overlapping cups (one per win that week, up to 8)
function trophiesSvg(col,k){
  const n=Math.min(k,8), s=.95, cw=28*s, step=cw*.5, W=Math.round(cw+step*(n-1));
  const cup=`<path d="M7 3h14v6a7 7 0 0 1-14 0z" fill="${col}"/><path d="M7 5H3a4 4 0 0 0 5 6M21 5h4a4 4 0 0 1-5 6" fill="none" stroke="${col}" stroke-width="2"/><rect x="12" y="15" width="4" height="6" fill="${col}"/><rect x="8" y="21" width="12" height="4" rx="1" fill="${col}"/><path d="M9 4h4v6a4 4 0 0 1-4-3z" fill="rgba(255,255,255,.35)"/>`;
  const cups=[]; for(let i=n-1;i>=0;i--)cups.push(`<g transform="translate(${(i*step).toFixed(2)} ${((30-26*s)/2+2).toFixed(2)}) scale(${s})" opacity="${(1-0.06*i).toFixed(2)}">${cup}</g>`);
  return `<svg viewBox="0 0 ${W} 30" style="width:${W}px" aria-hidden="true">${cups.join("")}</svg>`;
}
// year play-streak medal: a lightning bolt badge in the year's element color, with that year's animal on top
function yearBoltSvg(col){return `<svg viewBox="0 0 28 32" aria-hidden="true"><path d="M18 1 4 19h9l-4 12 15-19h-9z" fill="${col}" stroke="#fff" stroke-opacity=".85" stroke-width="1.3" stroke-linejoin="round"/><path d="M16 4 8 15" stroke="rgba(255,255,255,.6)" stroke-width="1.4" stroke-linecap="round"/></svg>`}
function boltSvg(col){return `<svg viewBox="0 0 28 30" aria-hidden="true"><circle cx="14" cy="15" r="12" fill="${col}"/><path d="M16 4 8 17h6l-2 9 8-13h-6z" fill="#1a1406" opacity=".8"/></svg>`}
// triple crown: an ornate gold crown in the style of the season cups: arches beaded with pearls over a velvet cap set with
// three gems in the path colors (Lead, Rhythm, Bass), an orb on top, a studded band and a beaded base ring (own ids each)
var CRN_N=0;
function crownSvg(col){const u="crn"+SVG_SALT+(++CRN_N), G=`url(#${u}g)`, gem=(x,y,c)=>`<ellipse cx="${x}" cy="${y}" rx="1.75" ry="1.5" fill="${c}" stroke="#fff6d8" stroke-width=".45"/><ellipse cx="${x-.5}" cy="${y-.5}" rx=".6" ry=".4" fill="#fff" opacity=".7"/>`;
  const pearls=[[4.4,13.6],[5.6,10.9],[7.6,9],[10.2,8.3],[17.8,8.3],[20.4,9],[22.4,10.9],[23.6,13.6]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".75" fill="#fff8e0"/>`).join("");
  return `<svg viewBox="0 0 28 30" aria-hidden="true" style="overflow:visible"><defs><linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6b18"/><stop offset=".3" stop-color="#ffe9a3"/><stop offset=".55" stop-color="#f5c84a"/><stop offset="1" stop-color="#a7741c"/></linearGradient><linearGradient id="${u}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset="1" stop-color="#b8862a"/></linearGradient><radialGradient id="${u}c" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#7a2a4a"/><stop offset="1" stop-color="#2a0c1c"/></radialGradient></defs><g transform="translate(14 14) scale(1.14) translate(-14 -14.7)">
  <path d="M5 19.8C4.2 15.6 5 11.4 8 9.8c2.4-1.2 4.8-.4 6 1.8 1.2-2.2 3.6-3 6-1.8 3 1.6 3.8 5.8 3 10z" fill="url(#${u}c)"/>
  <path d="M4.6 19.6C3.6 15.4 4.4 11 7.6 9.2c2.6-1.4 5.2-.6 6.4 1.8 1.2-2.4 3.8-3.2 6.4-1.8 3.2 1.8 4 6.2 3 10.4" fill="none" stroke="${G}" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M9.4 19.6c-.6-3.4.2-6.6 2.2-8.2M18.6 19.6c.6-3.4-.2-6.6-2.2-8.2" fill="none" stroke="url(#${u}v)" stroke-width="1.6" stroke-linecap="round"/>
  ${pearls}
  <path d="M14 11.6V7.2" stroke="${G}" stroke-width="1.6"/><circle cx="14" cy="5.6" r="2.1" fill="url(#${u}v)" stroke="#7a5512" stroke-width=".35"/><path d="M14 1.4v2.6M12.7 2.6h2.6" stroke="${G}" stroke-width="1.1" stroke-linecap="round"/><circle cx="13.3" cy="5" r=".6" fill="#fff" opacity=".7"/>
  <path d="M6.8 19.8l1.4-3.2 1.4 3.2M12.6 19.8l1.4-3.6 1.4 3.6M18.4 19.8l1.4-3.2 1.4 3.2" fill="url(#${u}v)" stroke="#7a5512" stroke-width=".3" stroke-linejoin="round"/>
  <rect x="4" y="19.6" width="20" height="6" rx="1.2" fill="${G}" stroke="#7a5512" stroke-width=".35"/><path d="M4.6 23.8h18.8" stroke="#7a5512" stroke-opacity=".5" stroke-width=".35" stroke-dasharray=".7 .5"/>
  <path d="M3.4 25.4h21.2l-.5 2.8H3.9z" fill="${G}" stroke="#7a5512" stroke-width=".35" stroke-linejoin="round"/>${[6,10,14,18,22].map(x=>`<circle cx="${x}" cy="26.8" r=".55" fill="#fff8e0" opacity=".9"/>`).join("")}
  ${[7.8,11.4,14,16.6,20.2].map(x=>`<circle cx="${x}" cy="21.8" r=".7" fill="url(#${u}v)" stroke="#7a5512" stroke-width=".25"/>`).join("")}${gem(7.6,15.6,PATH_C[0])}${gem(14,14.4,PATH_C[1])}${gem(20.4,15.6,PATH_C[2])}
  <path d="M5 20.2c.4 1.6.4 3.6 0 5" stroke="#fff" stroke-opacity=".4" stroke-width=".6" fill="none"/></g></svg>`}
// weeks where the player won at least one challenge (any level, regular or bonus) on each of Lead, Rhythm and Bass
function tripleWeeks(name,done){
  const reg=[];
  done.slice().sort((a,b)=>a-b).forEach(w=>{
    const won=new Set();
    (SB.weeks[w]||[]).forEach(card=>{
      if(card[7])return;
      const e=card[6].find(x=>canWin(x));
      if(e&&SB.names[e[0]].replace(/[*~]+$/,"")===name)won.add(card[0]);
    });
    if(won.size===3)reg.push(w);
  });
  return {reg};
}
function tieSvg(col){return stripeMedalSvg(col,`<rect x="9.6" y="15.8" width="8.8" height="2.2" rx="1.1" fill="#000" fill-opacity=".22"/><rect x="9.6" y="20" width="8.8" height="2.2" rx="1.1" fill="#000" fill-opacity=".22"/>`)}
// podium medals: how often a player finished 1st, 2nd or 3rd among eligible players on a challenge (completed weeks,
// God challenges only in their final week). God challenges are counted separately and get diamonds.
function podiumCounts(name,done,path=-1){
  // reg/god[place] = weeks; regP/godP[place][path] = the same weeks split by the path (Lead, Rhythm, Bass) they were won on
  const out={reg:[[],[],[]],god:[[],[],[]],regP:[[[],[],[]],[[],[],[]],[[],[],[]]],godP:[[[],[],[]],[[],[],[]],[[],[],[]]]};
  done.forEach(w=>(SB.weeks[w]||[]).forEach(card=>{
    if(path>=0&&card[0]!==path)return; if(card[7])return;
    const el=card[6].filter(x=>canWin(x)).slice(0,3);
    el.forEach((e,i)=>{if(SB.names[e[0]].replace(/[*~]+$/,"")===name){const g=/^god|tribute/i.test(card[2]); out[g?"god":"reg"][i].push(w); out[g?"godP":"regP"][i][card[0]].push(w)}});
  }));
  return out;
}
// who can claim a win: only players in their own class for that path (e[4] 0), or with no class there yet (9).
// Players playing down (-1) never count; players playing up (1, 2) can't claim it either unless they rank up
// (the host then re-runs the winners script). A playing-up player who tops the board gets an Uncrowned medal instead.
// FreeBirds (name ending in "~") play for fun and can't claim a place either
function isFB(e){return /~$/.test(SB.names[e[0]]||"")}
function canWin(e){return (e[4]===0||e[4]===9)&&!isFB(e)}
// Uncrowned: finished challenges where the player, playing up, had the best score of everyone not playing down,
// but stayed in their lower class, so the win went to the best player in that class (or was lost)
// pos 0 = 1st (Uncrowned), 1 = 2nd, 2 = 3rd: the place the playing-up player reached among everyone not playing down
function uncrownedWins(name,done,path=-1,pos=0){const out=[], k=String(name).toLowerCase();
  done.forEach(w=>{if(w>DATA_WEEK)return; (SB.weeks[w]||[]).forEach(c=>{if(c[7]||(path>=0&&c[0]!==path))return;
    const e=c[6].filter(x=>x[4]>=0)[pos]; if(e&&(e[4]===1||e[4]===2||isFB(e))&&SB.names[e[0]].replace(/[*~]+$/,"").toLowerCase()===k)out.push(w)})});
  return out}
const UNC_NAME=["Uncrowned","Uncrowned silver","Uncrowned bronze"], UNC_COL=["#f5c84a","#c9d0dc","#d8925a"], UNC_GLOW=["#f5c84a","#c9d0dc","#d8925a"];
function uncrownSvg(col){return stripeMedalSvg(col,`<g transform="translate(14 19) scale(.64) translate(-14 -15.5)"><path d="M7.5 19.5l-1.2-8 4.3 3.4L14 8.6l3.4 6.3 4.3-3.4-1.2 8z" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1.35" stroke-linejoin="round" stroke-dasharray="2.2 1.6"/><path d="M8.2 22.4h11.6" stroke="#000" stroke-opacity=".22" stroke-width="1.35" stroke-dasharray="2.8 1.6"/><circle cx="14" cy="8.2" r="1.1" fill="#000" fill-opacity=".22"/></g>`)}
const POD_COL=["#f5c84a","#c9d0dc","#d8925a"], POD_NAME=["Gold","Silver","Bronze"], POD_PLACE=["1st","2nd","3rd"];
// a small cut gem for a path, set into a medal like a jewel: Lead a topaz (orange), Rhythm an emerald (green),
// Bass a sapphire (blue). r = its radius; drawn as an octagonal brilliant with a table, facets and a glint.
const GEM_PAL=[["#ffe0b0","#ff9a2e","#b8560a"],["#c8ffd9","#2fcf6e","#0d7a3a"],["#cfe0ff","#3f7bff","#173f9e"]];
function pathGem(cx,cy,r,p){const [lt,md,dk]=GEM_PAL[p], o=[], t=[];
  for(let k=0;k<8;k++){const a=(k*45+22.5)*Math.PI/180; o.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]); t.push([cx+r*.52*Math.cos(a),cy+r*.52*Math.sin(a)])}
  const P=a=>a.map(q=>q[0].toFixed(2)+","+q[1].toFixed(2)).join(" ");
  let f=""; for(let k=0;k<8;k++){const k2=(k+1)%8, sh=[.28,.12,0,.1,.3,.42,.5,.4][k];
    f+=`<polygon points="${P([o[k],o[k2],t[k2],t[k]])}" fill="${k<3?lt:dk}" fill-opacity="${sh}"/>`}
  return `<g><polygon points="${P(o)}" fill="${md}" stroke="${dk}" stroke-width="${(r*.14).toFixed(2)}" stroke-linejoin="round"/>${f}<polygon points="${P(t)}" fill="${md}"/><polygon points="${P(t)}" fill="${lt}" fill-opacity=".35"/><path d="M${(cx-r*.38).toFixed(2)} ${(cy-r*.12).toFixed(2)}l${(r*.22).toFixed(2)} ${(-r*.26).toFixed(2)}" stroke="#fff" stroke-width="${(r*.16).toFixed(2)}" stroke-linecap="round" opacity=".85"/><circle cx="${(cx+r*.3).toFixed(2)}" cy="${(cy+r*.3).toFixed(2)}" r="${(r*.09).toFixed(2)}" fill="#fff" opacity=".6"/></g>`}
// a gold/silver/bronze medal; with a path (0 Lead, 1 Rhythm, 2 Bass) the ribbon takes the path's color
var podGN=0;
function stripeMedalSvg(col,sym){const u=++podGN, gid="podg"+u, cid="podc"+u;
  return `<svg viewBox="0 0 28 30" aria-hidden="true" style="overflow:visible"><defs><filter id="${gid}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3.3"/></filter><clipPath id="${cid}"><path d="M8.8 0h10.4v6.4l-2.4 1.8h-5.6l-2.4-1.8z"/></clipPath></defs><g class="podhalo" filter="url(#${gid})"><circle cx="14" cy="19" r="10.5" fill="${col}" opacity=".9"/></g><g clip-path="url(#${cid})"><rect x="8.8" y="0" width="3.47" height="9" fill="${PATH_C[0]}"/><rect x="12.27" y="0" width="3.46" height="9" fill="${PATH_C[1]}"/><rect x="15.73" y="0" width="3.47" height="9" fill="${PATH_C[2]}"/><path d="M8.8 0h1.8v9h-1.8z" fill="rgba(0,0,0,.18)"/><path d="M17.4 0h1.8v9h-1.8z" fill="rgba(0,0,0,.18)"/></g><rect x="11.1" y="7.2" width="5.8" height="3.4" rx="1.7" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.8"/><rect x="11.1" y="7.2" width="5.8" height="3.4" rx="1.7" fill="none" stroke="${col}" stroke-width="1.1"/><circle cx="14" cy="19" r="10" fill="${col}"/><circle cx="14" cy="19" r="7.4" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="1.2"/>${sym}<path d="M5.9 16.1A8.6 8.6 0 0 1 11.8 10.7" stroke="rgba(255,255,255,.6)" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`}
function podSvg(col,p){const rib=p==null?`fill="#4f7dff"`:`style="fill:${PATH_C[p]}"`;
  const letter=""; // the ribbon color alone tells the path apart
  // the glow comes from the medal itself, not the ribbon (a blurred copy of the disc behind it, shown where medals glow)
  const gid="podg"+(++podGN);   // its own id each time (a gradient whose first copy sits in a hidden box doesn't paint)
  return `<svg viewBox="0 0 28 30" aria-hidden="true" style="overflow:visible"><defs><filter id="${gid}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3.3"/></filter></defs><g class="podhalo" filter="url(#${gid})"><circle cx="14" cy="19" r="10.5" fill="${col}" opacity=".9"/></g><path d="M8.8 0h10.4v6.4l-2.4 1.8h-5.6l-2.4-1.8z" ${rib}/><path d="M8.8 0h3.4v8.2h-1l-2.4-1.8z" fill="rgba(0,0,0,.2)"/><path d="M13.3 0h1.4v8.2h-1.4z" fill="rgba(255,255,255,.22)"/><rect x="11.1" y="7.2" width="5.8" height="3.4" rx="1.7" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.8"/><rect x="11.1" y="7.2" width="5.8" height="3.4" rx="1.7" fill="none" stroke="${col}" stroke-width="1.1"/><circle cx="14" cy="19" r="10" fill="${col}"/><circle cx="14" cy="19" r="7.4" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="1.2"/><path d="M5.9 16.1A8.6 8.6 0 0 1 11.8 10.7" stroke="rgba(255,255,255,.6)" stroke-width="1.6" fill="none" stroke-linecap="round"/>${letter}</svg>`}
// a Roman laurel wreath (two leafy branches meeting under the gem, open at the top) in gold, silver or bronze
const LAUREL_PAL=[["#fff2b0","#f5c84a","#b8862a","#9a6b18","#e0a83a"],["#ffffff","#d3d9e3","#8a94a4","#5f6878","#b9c1cd"],["#d99a6c","#a35f2c","#6b3814","#45230d","#8a4e22"]] // bronze darker, so it doesn't read as gold;
function laurelOf(i){const [a,b,c,ln,bow]=LAUREL_PAL[i]; return LAUREL.replace(/laurelg/g,"laurelg"+i).replace('stop-color="#fff2b0"','stop-color="'+a+'"').replace('stop-color="#f5c84a"','stop-color="'+b+'"').replace('stop-color="#b8862a"','stop-color="'+c+'"')
  .replace(/stroke="#b8862a"/g,`stroke="${c}"`).replace(/stroke="#9a6b18"/g,`stroke="${ln}"`).replace('fill="#e0a83a"',`fill="${bow}"`).replace('fill="#f5c84a" stroke','fill="'+b+'" stroke')}
const LAUREL=(()=>{const r=17.2, cx=15, cy=15.5; let s="";
  [-1,1].forEach(side=>{
    s+=`<path d="M${cx} ${cy+r+.8}V${cy+r}A${r} ${r} 0 0 ${side>0?0:1} ${(cx+side*r*Math.sin(2.55)).toFixed(2)} ${(cy+r*Math.cos(2.55)).toFixed(2)}" fill="none" stroke="#b8862a" stroke-width=".9"/>`;
    for(let k=0;k<7;k++){const th=(22+k*19)*Math.PI/180, x=cx+side*r*Math.sin(th), y=cy+r*Math.cos(th);
      const tang=Math.atan2(-Math.sin(th),side*Math.cos(th))*180/Math.PI, sz=1-k*.06;
      [-34,34].forEach((off,j)=>{const a=tang+off, ox=x+Math.cos(a*Math.PI/180)*2.2*sz, oy=y+Math.sin(a*Math.PI/180)*2.2*sz;
        s+=`<ellipse cx="${ox.toFixed(2)}" cy="${oy.toFixed(2)}" rx="${(2.6*sz).toFixed(2)}" ry="${(1.15*sz).toFixed(2)}" transform="rotate(${a.toFixed(1)} ${ox.toFixed(2)} ${oy.toFixed(2)})" fill="url(#laurelg)" stroke="#9a6b18" stroke-width=".3"/>`})}});
  return `<defs><linearGradient id="laurelg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b0"/><stop offset=".5" stop-color="#f5c84a"/><stop offset="1" stop-color="#b8862a"/></linearGradient></defs>${s}<path d="M12.6 33.4l2.4 1.3 2.4-1.3-1 2.6h-2.8z" fill="#e0a83a" stroke="#9a6b18" stroke-width=".3"/><circle cx="15" cy="33.2" r="1.3" fill="#f5c84a" stroke="#9a6b18" stroke-width=".3"/>`})();
// a little golden laurel sprig for the corners of a gold God winner's box: two leafy branches running out along the
// edges from the corner, with a berry where they meet (drawn for the top-left corner; the others are mirrored)
const CEL_SPRIG=(()=>{let s="";
  [[0,1],[1,0]].forEach(([dx,dy])=>{
    s+=`<path d="M4 4Q${4+dx*12+dy*1.5} ${4+dy*12+dx*1.5} ${4+dx*24} ${4+dy*24}" fill="none" stroke="#b8862a" stroke-width=".9" stroke-linecap="round"/>`;
    for(let k=0;k<4;k++){const t=4.5+k*5.2, x=4+dx*t+dy*.6, y=4+dy*t+dx*.6, sz=1-k*.16, dir=Math.atan2(dy,dx)*180/Math.PI;
      [-38,38].forEach(off=>{const a=dir+off, ox=x+Math.cos(a*Math.PI/180)*2.3*sz, oy=y+Math.sin(a*Math.PI/180)*2.3*sz;
        s+=`<ellipse cx="${ox.toFixed(2)}" cy="${oy.toFixed(2)}" rx="${(2.7*sz).toFixed(2)}" ry="${(1.15*sz).toFixed(2)}" transform="rotate(${a.toFixed(1)} ${ox.toFixed(2)} ${oy.toFixed(2)})" fill="url(#celg)" stroke="#9a6b18" stroke-width=".3"/>`})}});
  return `<svg viewBox="0 0 30 30" aria-hidden="true"><defs><linearGradient id="celg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b0"/><stop offset=".5" stop-color="#f5c84a"/><stop offset="1" stop-color="#b8862a"/></linearGradient></defs>${s}<circle cx="4" cy="4" r="1.9" fill="#f5c84a" stroke="#9a6b18" stroke-width=".35"/><circle cx="3.4" cy="3.4" r=".6" fill="#fff6d5"/></svg>`})();
// This Week: which week of the season it is, and who leads each class (after the weeks finished so far); click to open the Season tab
function twSeason(w,live){eloBuild(); const id=seasonOf(w); if(!id)return ""; const [a,b]=seasonRange(id), n=w-a+1, len=b-a+1, upto=Math.min(w,ELO_DONE);
  const head=`<div class="tsh"><span class="tsn">🏁 Season ${seasonNum(id)}</span><span>week ${n} of ${len}</span><span class="golink">Standings ›</span></div>`;
  if(upto<a)return `<div class="twseasin" data-goseason role="button" tabindex="0" title="Open the Season tab">${head}<p class="dim">The season starts this week: everyone's on zero points.</p></div>`;
  // where this week's points came from: their place on the week's main challenge in that class
  const wkWhy=(pi,c,nm)=>{const out=[]; (SB.weeks[after]||[]).forEach(cd=>{if(cd[0]!==pi||cd[7]||cardLv(cd[2])!==c||/bonus/i.test(cd[2]))return;
      const el=cd[6].filter(e=>e[1]!=null&&canWin(e)), i=el.findIndex(e=>pvName(e)===nm); if(i>=0&&i<10)out.push(`${["1st","2nd","3rd"][i]||(i+1)+"th"} on ${cd[3]} (${e2p(el[i][1])}) = ${F1_PTS[i]} points`)});
    return out};
  const e2p=x=>`${+(+x).toFixed(2)}%`;
  // every player's season points after this week, with what this week adds (for the week still running: if it ended now)
  const proj=live&&w>ELO_DONE, after=proj?w:upto, before=after-1;
  const cols=[0,1,2].map(pi=>{const T=seasonF1(pi,id,after,proj), B=before>=a?seasonF1(pi,id,before):{};
    const rows=["M","A","I","B"].filter(c=>T[c]&&T[c].length).map(c=>{const L=T[c], P={}, R={}; let rk=0, r0=0;
      (B[c]||[]).forEach((x,i,A)=>{P[x.n]=x.p; if(i===0||f1Cmp(A[i-1],x)!==0)r0=i+1; R[x.n]=r0});   // the places before this week, for the ↑ ↓ moves
      const ps=L.map((x,i)=>{if(i===0||f1Cmp(L[i-1],x)!==0)rk=i+1; const g=x.p-(P[x.n]||0), mv=R[x.n]?R[x.n]-rk:null;
        return `<li class="tsp${rk<=3?" tsp"+rk:""}${(()=>{try{return proj&&!twPlayed(x.n,w)?" tsidle":""}catch(e){return ""}})()}${twSeasFind&&x.n.toLowerCase()===twSeasFind?" me":""}" data-n="${esc(x.n)}"><span class="tsr">${rk}</span><span class="tsn2">${twName(x.n)}</span><small class="tsprev">${g>0?(P[x.n]||0):""}</small>${g>0?`<small class="up tsgain" role="button" tabindex="0" data-tip="${esc(`${proj?`Week ${n} so far`:`Week ${after-a+1} of the season`} · ${PATHS[pi]} ${TIER_NAME[c]}\n`+wkWhy(pi,c,x.n).join("\n")+(proj?"\n(if the week ended now)":""))}">+${g}</small>`:"<small></small>"}<b>${x.p}</b>${mv>0?`<small class="tsmv up" title="Up ${mv} place${mv===1?"":"s"} from #${R[x.n]}">↑${mv}</small>`:mv<0?`<small class="tsmv down" title="Down ${-mv} place${mv===-1?"":"s"} from #${R[x.n]}">↓${-mv}</small>`:before>=a&&!R[x.n]?`<small class="tsmv tsnew">new</small>`:"<small></small>"}</li>`}).join("");
      return `<li class="tscl"><span class="lvchip" style="--tc:${TIER_C[c]}">${TIER_NAME[c].slice(0,3)}</span></li>${ps}`}).join("");
    return rows?`<div class="tsc" style="--pc:${PATH_C[pi]}"><h4>${PATHS[pi]}</h4><ul>${rows}</ul></div>`:""}).join("");
  const note=proj?`Projected season points if week ${n} ended now (+ points from this week so far)`:`Season points after week ${after-a+1} (+ points that week)`;
  return `<div class="twseasin" data-goseason role="button" tabindex="0" title="Open the Season tab">${head}<div class="tsnote">${note}</div><div class="tsg">${cols}</div></div>`}
// like the Scoreboard: click a player's row (not the name, which opens their profile) to highlight them everywhere in the box; click again to clear
var twSeasFind="";
document.addEventListener("click",e=>{const li=e.target.closest(".twseasin li.tsp"); if(!li||e.target.closest("[data-goplayer],[data-profile],[data-player],.tsgain"))return;
  e.stopPropagation(); const n=(li.dataset.n||"").toLowerCase(); twSeasFind=twSeasFind===n?"":n;
  li.closest(".twseasin").querySelectorAll("li.tsp").forEach(x=>x.classList.toggle("me",!!twSeasFind&&(x.dataset.n||"").toLowerCase()===twSeasFind))},true);
document.addEventListener("click",e=>{if(!e.target.closest("[data-goseason]")||e.target.closest("[data-profile],[data-player],.tsgain"))return; showView("season"); scrollTo({top:0})});
// clicking (or tapping) a "+ points" in the Season box shows where they came from, until the next click
var twTipPin=null;
document.addEventListener("click",e=>{let g=e.target.closest(".tsgain,.twwelcome,#tw-new .tier[data-tip],#tw-stats [data-tip]"); if(g&&g.matches(".twwelcome[data-goplayer]"))g=null; if(!g){if(twTipPin){twTipPin=null; tip.hidden=true} return}
  e.stopPropagation(); twTipPin=g; if(g.dataset.tiph)tip.innerHTML=g.dataset.tiph; else tip.textContent=g.dataset.tip; tip.hidden=false; const r=g.getBoundingClientRect(); placeTip(Math.min(r.left,innerWidth-260),r.bottom-4)},true);
// New medals order: gold God winners first, then silver, then bronze god diamond winners, then everyone else
// then most new regular gold medals, then silver, then bronze (all paths), then most new medals overall
function podNew(m,i){return m.reduce((t,h)=>{if(!/medal-m wm pod/.test(h)||!new RegExp(`data-tip="${POD_NAME[i]} medal`).test(h))return t; const k=/data-k="(\d+)"/.exec(h); return t+(k?+k[1]:1)},0)}
// same number of medals: new players (Joined medal) first, then play streak medals, then Still got it, then the hardest perfectionist medal
function medTie(m){const h=m.join(""), lv={Beginner:1,Intermediate:2,Advanced:3,Masterclass:4,God:5}; let pf=0;
  for(const x of h.matchAll(/data-tip="(\w+) perfectionist/g))pf=Math.max(pf,lv[x[1]]||0);
  return (/data-tip="Joined medal/.test(h)?1000:0)+(/play streak medal/.test(h)?100:0)+(/data-tip="Still got it/.test(h)?10:0)+pf}
function godRank(m){const h=m.join(""); return /diamond d0/.test(h)?0:/diamond d1/.test(h)?1:/diamond d2/.test(h)?2:3}
// plus small diamonds that pop up along the edges between the sprigs in waves, drift along the trim (round the box,
// clockwise) and fade out at scattered points, so there's a steady flow of them traveling between the corners
function celCorners(){
  const sp=["c-tl","c-tr","c-bl","c-br"].map(c=>`<span class="celc ${c}">${uniqIds(CEL_SPRIG,["celg"])}</span>`).join("");
  const rnd=(a,b)=>a+Math.random()*(b-a), gems=[];
  // edge, how many, and travel direction along it (clockwise: top →, right ↓, bottom ←, left ↑)
  [["t",3,1],["r",1,1],["b",3,-1],["l",1,-1]].forEach(([e,n,dir])=>{for(let i=0;i<n;i++){
    const a=rnd(9,60), len=rnd(18,34), s0=dir>0?a:Math.min(91,a+len), s1=dir>0?Math.min(91,a+len):a, dur=rnd(2.6,4.2);
    // waves: each edge's gems start in staggered groups, so they come and go in pulses rather than all at once
    const delay=-(((i%3)*dur/3)+rnd(0,.5)).toFixed(2);
    gems.push(`<i class="celtrack g${e}" style="--s:${s0.toFixed(1)}%;--e:${s1.toFixed(1)}%;--dur:${dur.toFixed(2)}s;--dl:${delay}s;--sz:${rnd(4,6).toFixed(1)}px"><i class="celgem"></i></i>`)}});
  return sp+`<span class="celgems" aria-hidden="true">${gems.join("")}</span>`;
}
// the diamond's color contrasts its wreath: ice blue in gold, amethyst in silver, deep teal in bronze
// each copy gets its own gradient ids: a copy inside a hidden part of the page would otherwise lend its gradient
// to every other copy, and the laurel leaves would vanish there (leaving only the thin stem, like a plain ring)
var dgN=0;
// a fresh set of gradient ids for a copied medal (copies made from another medal's HTML)
// give every id inside a box its own name (and point its url(#…) and href="#…" references at the new names), so medal
// drawings copied into a list many times, or also drawn elsewhere on the page, never borrow a gradient from a hidden copy
let BOX_ID_N=0;
function uniqBoxIds(box){if(!box)return; const map={}; box.querySelectorAll("[id]").forEach(el=>{const n=el.id+"_b"+(++BOX_ID_N); map[el.id]=n; el.id=n});
  if(!Object.keys(map).length)return;
  box.querySelectorAll("*").forEach(el=>{for(const a of ["fill","stroke","filter","clip-path","mask","href","xlink:href","style"]){const v=el.getAttribute(a); if(!v||v.indexOf("#")<0)continue;
    const nv=v.replace(/url\(#([^)]+)\)/g,(m,id)=>map[id]?`url(#${map[id]})`:m).replace(/^#(.+)$/,(m,id)=>map[id]?"#"+map[id]:m); if(nv!==v)el.setAttribute(a,nv)}})}
// a copy of a medal gets its own ids: a gradient referenced by an id that's also on a hidden page (Medal leaders, another
// profile) doesn't draw in some browsers, so every id in the copy, and every reference to it, gets a new ending
function reIds(h){const u=++dgN, ids=new Set(); String(h).replace(/\sid="([^"]+)"/g,(m,x)=>{ids.add(x); return m}); if(!ids.size)return h;
  const ren=x=>x.replace(/_r\d+$/,"")+"_r"+u;
  return h.replace(/(\sid=")([^"]+)(")/g,(m,a,x,b)=>a+ren(x)+b).replace(/(url\(#|href="#)([^)"]+)(?=[)"])/g,(m,a,x)=>ids.has(x)?a+ren(x):m)}
function uniqIds(h,ids){const u=++dgN; return ids.reduce((t,id)=>t.replace(new RegExp(`(id="|url\\(#)${id}(?=["\\)])`,"g"),`$1${id}_${u}`),h)}
function diamondSvg(i,p){const u=++dgN; return diamondSvg0(i,p).replace(/laurelg(\d)/g,"laurelg$1_"+u).replace(/(["#(])dg(\d)/g,"$1dg$2_"+u)}
function diamondSvg0(i,p){const tint=["#bff6ff","#ecd9ff","#3c9483"][i], deep=["#4fd6ff","#9b5cff","#053b35"][i];
  // with a path: the diamond sits lower in the wreath, and the path's gem is set in a gold, silver or bronze bezel where the
  // two branches of the wreath meet at the bottom (in place of the little bow)
  const wr=laurelOf(i).replace(/<path d="M12\.6 33\.4[^>]*\/><circle cx="15" cy="33\.2"[^>]*\/>/,"");
  return `<svg class="laurel" viewBox="-7 -5 44 41" aria-hidden="true">${wr}<defs><linearGradient id="dg${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${i===2?"#7fbfb1":"#fff"}"/><stop offset=".35" stop-color="${tint}"/><stop offset=".7" stop-color="${deep}"/><stop offset="1" stop-color="#c77dff"/></linearGradient></defs><g transform="translate(0 2.6)"><polygon points="8,4 22,4 29,12 15,28 1,12" fill="url(#dg${i})"/><polygon points="8,4 22,4 18.5,12 11.5,12" fill="rgba(255,255,255,${i===2?".3":".65"})"/><polygon points="1,12 11.5,12 15,28" fill="rgba(255,255,255,.18)"/><polygon points="29,12 18.5,12 15,28" fill="rgba(60,0,120,.22)"/><polygon points="11.5,12 18.5,12 15,28" fill="rgba(255,255,255,.35)"/><polygon points="8,4 1,12 11.5,12" fill="rgba(255,255,255,.4)"/><polygon points="22,4 29,12 18.5,12" fill="rgba(80,40,160,.18)"/><polygon points="8,4 22,4 29,12 15,28 1,12" fill="none" stroke="rgba(255,255,255,.8)" stroke-width=".7"/></g><circle cx="15" cy="31.4" r="4.3" fill="${POD_COL[i]}" stroke="rgba(0,0,0,.4)" stroke-width=".6"/><circle cx="15" cy="31.4" r="4.3" fill="none" stroke="rgba(255,255,255,.45)" stroke-width=".5" stroke-dasharray="5 30" transform="rotate(200 15 31.4)"/>${pathGem(15,31.4,3.4,p)}<path class="spk" d="M24 1.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#fff"/><path class="spk s2" d="M4.5 18l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="#fff"/></svg>`}
function podiumMedals(pod){
  const rows=[], reg=[], god=[];
  // one medal per place per path (Lead, Rhythm, Bass): gold L R B, then silver, then bronze
    pod.regP.forEach((pp,i)=>pp.forEach((ws,p)=>{if(ws.length)reg.push(`<span class="medal-m wm pod" data-path="${p}" style="--ec:${POD_COL[i]};cursor:pointer" data-all="${ws.join(",")}" data-hl="${[...new Set(ws)].join(",")}" data-tip="${POD_NAME[i]} medal · ${PATHS[p]} · finished ${POD_PLACE[i]} on a ${PATHS[p]} challenge ${ws.length} time${ws.length===1?"":"s"} · click to highlight">${podSvg(POD_COL[i],p)}<b>${ws.length}</b></span>`)}));
    pod.godP.forEach((pp,i)=>pp.forEach((ws,p)=>{if(ws.length)god.push(`<span class="medal-m wm diamond d${i}" data-path="${p}" style="--ec:${PATH_C[p]};cursor:pointer" data-all="${ws.join(",")}" data-hl="${[...new Set(ws)].join(",")}" data-tip="${POD_NAME[i]} god diamond · ${PATHS[p]} · finished ${POD_PLACE[i]} on a ${["God of Guitar","God of Rhythm","God of Bass"][p]} challenge ${ws.length} time${ws.length===1?"":"s"} · click to highlight">${diamondSvg(i,p)}<b>${ws.length}</b></span>`)}));
    return {reg,god};
}

// rivalry wins: weeks (finished) where this player's closest rival on a path lost the rivalry to them
function rivalryWins(name,done,path=-1){
  const n=twCanon(name), out=[];
  done.forEach(w=>{if(w>DATA_WEEK)return; (path<0?[0,1,2]:[path]).forEach(pi=>{const r=rivalsOfWeek(w,pi)[n]; if(!r)return;
    if(r.w>r.l)out.push(w)})}); // a rivalry level on challenges is a tie, not a win
  return out;
}
// rivalry win: two crossed swords, each a two-tone blade (a lit side and a shaded side, meeting along the ridge) that runs
// into a gold crossguard, a leather grip and a gold pommel
function swordsSvg(col){const sw=`<g stroke="#1a1406" stroke-opacity=".5" stroke-width=".45" stroke-linejoin="round"><path d="M0-11.2 1.6-8.6V3.2H-1.6V-8.6z" fill="#f4f7fb"/><path d="M0-11.2 1.6-8.6V3.2H0z" fill="#a9b6c8" stroke="none"/><path d="M0-10V3.2" stroke="#ffffff" stroke-opacity=".7" stroke-width=".35"/><rect x="-4.2" y="3.1" width="8.4" height="1.9" rx=".95" fill="#e0b04a"/><rect x="-.95" y="5" width="1.9" height="4.4" rx=".5" fill="#7a4a24"/><path d="M-.95 6.2h1.9M-.95 7.6h1.9" stroke="#4a2a12" stroke-opacity=".7" stroke-width=".4"/><circle cy="10.2" r="1.35" fill="#e0b04a"/></g>`;
  return `<svg viewBox="0 0 28 30" aria-hidden="true"><circle cx="14" cy="15" r="12" fill="${col}"/><circle cx="14" cy="15" r="9.2" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="1.4"/><g transform="translate(14 15.2) scale(.92)"><g transform="rotate(-45)">${sw}</g><g transform="rotate(45)">${sw}</g></g><path d="M4.6 11.6A10 10 0 0 1 11.4 5.3" stroke="rgba(255,255,255,.55)" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`}
// Perfectionist (100% mastery): every time the player scored 100% on a challenge, whatever their place or class (God challenges count once, in their final week)
// Completionist: weeks where the player posted a score on every challenge (every song and path) of the week.
// A multi-week God challenge they already played in an earlier week of the run counts; one never attempted doesn't.
// path (0 Lead, 1 Rhythm, 2 Bass): only that path's challenges count (Lead / Rhythm / Bass completionist)
// (the names on each card and each week's answer are kept, as this runs for every player and every week since Week 2)
const CARD_NAMES=new WeakMap(), COMPL_W=new Map();
function cardNames(c){let s=CARD_NAMES.get(c); if(!s){s=new Set(c[6].map(e=>SB.names[e[0]].replace(/[*~]+$/,"").toLowerCase())); CARD_NAMES.set(c,s)} return s}
function completionistWeeks(name,done,path){
  const key=name.toLowerCase(), mine=c=>cardNames(c).has(key);
  const isGod=l=>/god/i.test(String(l||""));
  return done.filter(w=>{const ck=key+"|"+path+"|"+w; let v=COMPL_W.get(ck); if(v===undefined){v=complWeek(w); COMPL_W.set(ck,v)} return v}).sort((a,b)=>a-b);
  function complWeek(w){const cards=(SB.weeks[w]||[]).filter(c=>c[3]&&!/^n\/a$/i.test(c[3])&&(path==null||c[0]===path));
    if(!cards.length||!cards.some(mine))return false;
    return cards.every(c=>{if(mine(c))return true; if(!isGod(c[2]))return false;
      const k=acctSongKey(c[3]); // earlier weeks of the same God run
      for(let pw=w-1;;pw--){const pc=(SB.weeks[pw]||[]).find(x=>x[0]===c[0]&&isGod(x[2])&&acctSongKey(x[3])===k); if(!pc)return false; if(mine(pc))return true}});
  }
}
// Played guitar / played bass: finished weeks with at least one Lead or Rhythm score / at least one Bass score
function instrumentWeeks(name,done){
  const key=name.toLowerCase(), g=[], b=[];
  done.forEach(w=>{let hg=false,hb=false;(SB.weeks[w]||[]).forEach(c=>{if(!cardNames(c).has(key))return; if(c[0]===2)hb=true; else hg=true});
    if(hg)g.push(w); if(hb)b.push(w)});
  return {g,b};
}
function clefSvg(kind){
  const id="clf"+kind+(cgN++), c=kind==="g"?["#ffb347","#45d17a"]:["#7cc4ff","#2f7fef"];
  const fig=kind==="g"
    // a treble clef (the outline of the music-symbol glyph in GNU FreeSerif, scaled to the medal)
    ?`<path d="M16.9 20.6Q17.5 22.5 17.5 23.8Q17.5 24.7 16.8 25.4Q16.1 26 15.1 26Q14.2 26 13.5 25.5Q12.8 24.9 12.8 24.1Q12.8 23.6 13.2 23.1Q13.6 22.6 14.1 22.6Q14.7 22.6 15 23Q15.4 23.4 15.4 23.9Q15.4 25.1 14.1 25.1Q14.4 25.6 15.1 25.6Q15.4 25.6 15.7 25.5Q16 25.4 16.3 25.2Q16.6 25 16.8 24.6Q17 24.1 17 23.5Q17 23.1 16.5 20.7Q16.1 20.8 15.5 20.8Q13.7 20.8 12.4 19.5Q11.1 18.2 11.1 16.3Q11.1 15.7 11.3 15Q11.5 14.4 11.8 13.9Q12.1 13.3 12.6 12.7Q13.1 12.1 13.5 11.7Q13.8 11.3 14.5 10.7Q14.1 9.2 14.1 7.9Q14.1 6.2 14.7 5.1Q15.3 4 15.9 4Q16.1 4 16.3 4.2Q16.5 4.5 16.8 4.9Q17 5.3 17.1 6Q17.3 6.7 17.3 7.5Q17.3 10.4 15.2 12.4L15.7 14.5Q16 14.5 16.2 14.5Q17.3 14.5 18.1 15.4Q18.9 16.3 18.9 17.6Q18.9 19.8 16.9 20.6ZM16.8 6.8Q16.8 5.8 16.2 5.8Q15.5 5.8 15 6.8Q14.6 7.8 14.6 9Q14.6 9.8 14.8 10.3Q15.5 9.9 16.1 8.8Q16.8 7.7 16.8 6.8ZM18.1 18.3Q18.1 17.2 17.5 16.6Q16.9 16 16 16L16.8 20.2Q18.1 19.7 18.1 18.3ZM16.4 20.3 15.6 16.1Q15.1 16.2 14.6 16.7Q14.2 17.2 14.2 17.7Q14.2 18 14.3 18.3Q14.4 18.5 14.6 18.7Q14.8 18.9 14.9 19Q15.1 19.2 15.2 19.2Q15.3 19.3 15.3 19.3L15.2 19.4Q14.6 19.2 14 18.7Q13.5 18.1 13.5 17.2Q13.5 16.4 14 15.6Q14.6 14.9 15.2 14.7L14.9 12.7Q12 15.1 12 17.4Q12 18.7 13 19.6Q14 20.5 15.3 20.5Q15.6 20.5 16.4 20.3Z" fill="#fff" stroke="#fff" stroke-width=".55" stroke-linejoin="round"/>`
    // a bass clef, the same way (FreeSerif's glyph outline)
    :`<path d="M20.9 8.8Q21.4 8.8 21.7 9.1Q22 9.5 22 9.9Q22 10.3 21.6 10.7Q21.3 11 20.9 11Q19.8 11 19.8 9.8Q19.8 9.4 20.1 9.1Q20.5 8.8 20.9 8.8ZM22 14.8Q22 15.3 21.7 15.6Q21.3 16 20.9 16Q19.8 16 19.8 14.8Q19.8 14.4 20.1 14.1Q20.4 13.7 20.9 13.7Q21.4 13.7 21.7 14.1Q22 14.5 22 14.8ZM13.8 7.4Q15.8 7.4 17.2 8.9Q18.7 10.3 18.7 12.3Q18.7 13.2 18.4 14.1Q18.1 15.1 17.5 15.9Q16.9 16.7 16.4 17.4Q15.8 18.1 14.8 18.8Q13.9 19.5 13.2 20Q12.6 20.4 11.5 21Q10.4 21.6 9.9 21.9Q9.5 22.1 8.5 22.6L8.4 22.1Q8.4 22.1 9.1 21.7Q9.8 21.3 10.2 21Q10.6 20.7 11.4 20.1Q12.2 19.4 12.7 18.9Q13.3 18.3 13.9 17.5Q14.6 16.7 15 15.9Q15.4 15.1 15.7 14.1Q16 13 16 12Q16 8 13.2 8Q12.2 8 11.6 8.3Q10.9 8.5 10.6 8.9Q10.3 9.2 10.2 9.5Q10.1 9.7 10.1 10Q10.1 10.3 10.6 10.3Q10.8 10.3 11.1 10.2Q11.3 10.2 11.4 10.2Q12.1 10.2 12.6 10.6Q13.1 11 13.1 11.7Q13.1 12.4 12.5 12.9Q11.9 13.4 11.2 13.4Q10.2 13.4 9.5 12.8Q8.9 12.2 8.9 11.3Q8.9 9.6 10.3 8.5Q11.8 7.4 13.8 7.4Z" fill="#fff" stroke="#fff" stroke-width=".45" stroke-linejoin="round"/>`;
  return `<svg viewBox="0 0 30 30" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><circle cx="15" cy="15" r="13" fill="url(#${id})"/><circle cx="15" cy="15" r="11" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1"/><path d="M6.5 9.5a10 10 0 0 1 6-4.6" stroke="rgba(255,255,255,.6)" stroke-width="1.4" fill="none" stroke-linecap="round"/>${fig}</svg>`;
}
// the Completionist medal; with a path, all in that path's color (light, mid and dark shades in the swirl)
const COMP_PATH=[["#ffcf8a","#ff9a2e","#c86a0e"],["#9ff0bb","#45d17a","#1f9a52"],["#a8d4ff","#3fa0ff","#1f63c9"]];
// Harder, Better, Faster, Stronger: beat your own score from the last time you played the same challenge
// (same song and arrangement, any earlier week since the scoreboards start): a higher %, or the same % and a longer
// note streak, or the same % and streak and a higher score (100% again is the Still got it medal instead). Finished weeks only; a God run counts at its last week.
// what got better on a Harder, Better, Faster, Stronger beat: the %, or (same %) the note streak, or (same streak) the score
function hbfsGain(x){const e=x.e, o=x.o, f=v=>Number(v).toLocaleString("en-US");
  if(e[1]!==o[1]){const d=Math.round((e[1]-o[1])*100)/100; return `${o[1]}% → ${e[1]}% (+${d}%)`}
  if(e[2]!=null&&o[2]!=null&&e[2]!==o[2])return `same ${e[1]}%, streak ${f(o[2])} → ${f(e[2])} (+${f(e[2]-o[2])})`;
  return `same ${e[1]}% and streak, score ${f(o[3])} → ${f(e[3])} (+${f(e[3]-o[3])})`}
function hbfsLine(x){return `• ${x.c[3]} (${PATHS[x.c[0]]}, ${x.c[2]}) · Week ${x.ow} → ${x.w}: ${hbfsGain(x)}`}   // (no cardLv here: profiles draw before it is defined)
function hbfsWins(name,weeks){const k=String(name).toLowerCase(), out=[];
  const better=(e,o)=>{if(e[1]==null||o[1]==null)return false; if(+e[1]>=100&&+o[1]>=100)return false;   // 100% again is the Still got it medal instead (streak and score can change with a chart update)
    if(e[1]!==o[1])return e[1]>o[1];
    if(e[2]!=null&&o[2]!=null&&e[2]!==o[2])return e[2]>o[2]; return e[3]!=null&&o[3]!=null&&e[3]>o[3]};
  const ws=new Set(weeks); return ownPrev(k).filter(x=>ws.has(x.w)&&better(x.e,x.o))}
// each of a player's scores with their score from the last time they played the same challenge (worked out once per player;
// Harder, Better, Faster, Stronger and Still got it both pick from it)
var OWN_PREV;
function ownPrev(k){OWN_PREV=OWN_PREV||{}; if(OWN_PREV[k])return OWN_PREV[k]; const out=[];
  (sbIx().ent[k]||[]).forEach(({w,c,e})=>{if(c[7])return; for(const x of pastPlays(w,c[0],c[1],c[3])){const o=x.c[6].find(y=>pvName(y).toLowerCase()===k); if(o){out.push({w,c,e,ow:x.w,o}); break}}});
  return OWN_PREV[k]=out}
// Still got it: 100% again on the same challenge you scored 100% on the last time you played it (any earlier week since
// the scoreboards start), whatever the streak or score, since a chart update can change those. Finished weeks only.
function sgaWins(name,weeks){const k=String(name).toLowerCase(), ws=new Set(weeks);
  return ownPrev(k).filter(x=>ws.has(x.w)&&x.e[1]!=null&&+x.e[1]>=100&&x.o[1]!=null&&+x.o[1]>=100)}
function sgaLine(x){return `• ${x.c[3]} (${PATHS[x.c[0]]}, ${x.c[2]}) · 100% in Week ${x.ow} and again in Week ${x.w}`}
// theme medals: a 100% score on a finished week's challenge (any path, class or place) on a song that matches
// (over: a medal for any score above that %, instead of 100%)
function themeWins(name,weeks,re,over,best){const k=String(name).toLowerCase(), ws=new Set(weeks), ok=({w,c,e})=>!c[7]&&e[1]!=null&&(over!=null?+e[1]>over:+e[1]>=100)&&re.test(c[3]);
  const mine=(sbIx().ent[k]||[]).filter(x=>ws.has(x.w)&&ok(x)); if(!best||!mine.length)return mine;
  // best: a moving goalpost (best = its steps, e.g. [95,100]). Over the base % to start; once anyone reaches the next
  // step, it takes that step to hold it, and those below lose it. Counts everyone's scores up to the latest of these weeks.
  const bar=themeBar(re,over,best,Math.max(...weeks)); return mine.filter(x=>+x.e[1]>=bar)}
// a moving-goalpost medal that was held and then lost: the best score that held it, the step that took it away, and
// who first reached that step (their entry and week). null when they never held it or still hold it.
function themeLost(name,T,upto){if(!T.best)return null; const k=String(name).toLowerCase(), ent=sbIx().ent;
  const ok=x=>x.w<=upto&&SB_W.includes(x.w)&&!x.c[7]&&x.e[1]!=null&&+x.e[1]>T.over&&T.re.test(x.c[3]);
  const held=(ent[k]||[]).filter(x=>ok(x)&&+x.e[1]>=themeBar(T.re,T.over,T.best,x.w)); if(!held.length)return null;
  const bar=themeBar(T.re,T.over,T.best,upto), best=held.reduce((a,x)=>+x.e[1]>+a.e[1]?x:a); if(+best.e[1]>=bar)return null;
  const step=T.best.find(st=>st>+best.e[1]); let first=null;
  Object.values(ent).forEach(L=>L.forEach(x=>{if(ok(x)&&+x.e[1]>=step&&(!first||x.w<first.w||(x.w===first.w&&+x.e[1]>+first.e[1])))first=x}));
  return first?{best,step,first,by:SB.names[first.e[0]].replace(/[*~]+$/,"")}:null}
// the shadow left behind when it's lost: just the ground shadow under where the pile was
function nuggiesLostSvg(){return `<svg viewBox="0 0 30 30" aria-hidden="true" style="overflow:visible"><ellipse cx="15" cy="26.4" rx="13.6" ry="2.4" fill="#000" opacity=".6" stroke="rgba(245,200,74,.35)" stroke-width=".6"/></svg>`}
// the % it takes to hold a moving-goalpost medal as of week upto: the highest step anyone has reached (just over the base before)
function themeBar(re,over,best,upto){let top=-1; Object.values(sbIx().ent).forEach(L=>L.forEach(({w,c,e})=>{if(w<=upto&&SB_W.includes(w)&&!c[7]&&e[1]!=null&&re.test(c[3])&&+e[1]>top)top=+e[1]}));
  const st=best.filter(x=>top>=x); return st.length?st[st.length-1]:over+1e-9}
function themeLine(x){return `• ${x.c[3]} (${PATHS[x.c[0]]}, ${x.c[2]}) · ${x.e[1]}% · Week ${x.w}`}
var THEME_MEDALS=[
  {name:"Pick of Destiny",id:"podg",what:"100% on a Tenacious D song",re:/^Tenacious D\b/i,col:"#4fd16a",
   // a green guitar pick with a horned goat demon's head on it
   svg:()=>`<svg viewBox="0 0 30 30" aria-hidden="true"><defs><linearGradient id="podg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c6ff7a"/><stop offset="1" stop-color="#21a04a"/></linearGradient></defs><circle cx="15" cy="15" r="13" fill="#1d2433" stroke="url(#podg)" stroke-width="2"/><path d="M15 25.4C10.4 21 7.2 16.4 7.2 12 7.2 8.8 10.7 7 15 7s7.8 1.8 7.8 5c0 4.4-3.2 9-7.8 13.4z" fill="url(#podg)"/><path d="M13.2 10C10 10 7.4 8.4 7.6 4.4 9 6.8 10.9 7.6 13 7.7ZM16.8 10C20 10 22.6 8.4 22.4 4.4 21 6.8 19.1 7.6 17 7.7Z" fill="#eaffc8" stroke="#1d2433" stroke-width=".7" stroke-linejoin="round"/><path d="M9.6 7.2l.8-.9M10.9 8.2l.6-1M20.4 7.2l-.8-.9M19.1 8.2l-.6-1" stroke="#7a9a5a" stroke-width=".6" stroke-linecap="round"/><path d="M12 11.7Q9.8 12 8.7 13.6 10.7 13.8 12.3 12.9M18 11.7Q20.2 12 21.3 13.6 19.3 13.8 17.7 12.9" fill="#1d2433"/><path d="M12.1 9.9Q15 8.9 17.9 9.9 18.1 12.4 17.2 14.2 16.6 15.4 16.4 17.6 16.2 19.4 15 19.8 13.8 19.4 13.6 17.6 13.4 15.4 12.8 14.2 11.9 12.4 12.1 9.9Z" fill="#1d2433"/><path d="M12.9 11.9 14.4 12.8M17.1 11.9 15.6 12.8" stroke="#e8ff6a" stroke-width="1.1" stroke-linecap="round"/><circle cx="14.4" cy="18.2" r=".45" fill="#7dff8f"/><circle cx="15.6" cy="18.2" r=".45" fill="#7dff8f"/><path d="M14.1 19.5 15 23.6 15.9 19.5Z" fill="#1d2433"/></svg>`},
  {name:"Certified Blue",id:"cbg",what:"100% on Blue (Da Ba Dee) by Eiffel 65",re:/^Eiffel 65 - Blue\b/i,col:"#3fa0ff",
   // a little blue man (he lives in a blue world)
   svg:()=>`<svg viewBox="0 0 30 30" aria-hidden="true"><defs><linearGradient id="cbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd4ff"/><stop offset="1" stop-color="#2f5fef"/></linearGradient></defs><circle cx="15" cy="15" r="13" fill="#1d2433" stroke="url(#cbg)" stroke-width="2"/><circle cx="15" cy="10" r="4.2" fill="url(#cbg)"/><circle cx="13.5" cy="9.6" r=".7" fill="#1d2433"/><circle cx="16.5" cy="9.6" r=".7" fill="#1d2433"/><path d="M13.2 11.6q1.8 1.3 3.6 0" fill="none" stroke="#1d2433" stroke-width=".8" stroke-linecap="round"/><path d="M8.6 24.5c.3-4.6 2.9-8.6 6.4-8.6s6.1 4 6.4 8.6z" fill="url(#cbg)"/><path d="M10.4 17.6 6.9 13.6M19.6 17.6l3.5-4" stroke="#5aa8ff" stroke-width="2" stroke-linecap="round"/></svg>`},
  {name:"Elusive nuggies",id:"nugg",what:"over 90% on The Ol' Grizz by Primus",re:/^Primus - The Ol'? Grizz\b/i,over:90,best:[95,100],col:"#f5c84a",cls:"nugg",
   note:"A moving goalpost: once someone scores 95%, it takes 95% to keep it, then 100% once someone scores 100%",
   // a pile of rough gold nuggets (no medal disc), each faceted and lit from the top left, with the god diamond's sparkles
   svg:()=>nuggiesSvg()},
  {name:"Hee Hee",id:"hhg",what:"100% on a Michael Jackson song",re:/^Michael Jackson\b/i,col:"#d9dcff",
   // the moonwalk under a crescent moon: a trouser leg, white sock and black loafer up on its toes, sliding back
   svg:()=>`<svg viewBox="0 0 30 30" aria-hidden="true"><defs><linearGradient id="hhg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9aa3ff"/></linearGradient></defs><circle cx="15" cy="15" r="13" fill="#1d2433" stroke="url(#hhg)" stroke-width="2"/><path d="M23 6a3.2 3.2 0 1 0 2.7 4.6 2.6 2.6 0 1 1-2.7-4.6z" fill="url(#hhg)"/><path d="M8.6 7l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4z" fill="#fff"/><path d="M14.6 4.6h4.6l.6 11.2h-5.6z" fill="#0b0d12" stroke="#c9cdf5" stroke-width=".7" stroke-linejoin="round"/><path d="M14.2 15.8h5.6l.2 2.2h-5.9z" fill="#f4f6fb"/><path d="M14.1 18h6l.4 1.4q-2.6 2.5-8.2 4.2-1.5.3-1.3-.9 1.3-2 3.1-4.7z" fill="#0b0d12" stroke="#c9cdf5" stroke-width=".7" stroke-linejoin="round"/><path d="M7.6 24.4h15.6" stroke="#c9cdf5" stroke-width=".6" stroke-linecap="round" opacity=".7"/><path d="M4.6 19.6h4M4 21.6h4.4M5 23.2h3" stroke="#9aa3ff" stroke-width=".9" stroke-linecap="round"/></svg>`}];
// Elusive nuggies: six rough nuggets in a pile, back to front. Each is an irregular outline cut into facets from a ridge
// point, every facet shaded by which way it faces (light from the top left), so they look solid
function nuggiesSvg(){const P=[[15,10.2,4.4,[1,.86,1.05,.92,1.08,.9,1]],[10.2,16.6,4.9,[.95,1.08,.88,1,1.1,.9,1.02]],[19.8,16.4,4.8,[1.06,.9,1,1.08,.9,1,.94]],
    [6.4,23,5,[1,.9,1.08,.95,1,1.1,.88]],[15,24,5.4,[.92,1.05,1,.9,1.08,.96,1.04]],[23.6,22.8,4.9,[1.04,.92,1,1.06,.9,1.02,.96]]];
  const mix=(a,b,t)=>a.map((x,k)=>Math.round(x+(b[k]-x)*t)), hex=c=>"#"+c.map(x=>x.toString(16).padStart(2,"0")).join("");
  const dark=[168,110,20], mid=[250,204,72], lite=[255,250,214], shade=t=>hex(t<0?mix(mid,dark,-t*.85):mix(mid,lite,Math.min(1,t*1.15)));
  const lx=-.55, ly=-.83, f=v=>v.toFixed(2);
  // nuggets further back fill the gaps between the front ones, in shadow (darker), so the pile reads as solid
  const B=[[12.4,13.4,3.6,[1,.9,1.06,.94,1,.9]],[17.6,13.2,3.6,[.94,1.04,.9,1,1.06,.92]],[15,19.4,4,[1,.92,1.05,.96,.9,1.04]],
    [8.4,20.2,3.6,[.92,1,1.06,.9,1.02,.96]],[21.6,19.8,3.6,[1.04,.92,1,.96,1.06,.9]],[10.8,22.4,3.4,[1,1.06,.92,.98,.9,1.04]],[19.4,22.2,3.4,[.96,1,1.06,.9,1,.94]]];
  let out=`<ellipse cx="15" cy="26.4" rx="13.6" ry="2.4" fill="#000" opacity=".5"/>`;
  const draw=([cx,cy,r,j],dim)=>{const n=j.length, pts=j.map((m,k)=>{const a=-Math.PI/2+k*2*Math.PI/n+.25; return [cx+Math.cos(a)*r*m, cy+Math.sin(a)*r*m*.82]});
    const rx=cx-r*.22, ry=cy-r*.3;   // the ridge sits up and to the left, so the top faces are bigger
    pts.forEach((A,k)=>{const Bp=pts[(k+1)%n], mx=(A[0]+Bp[0])/2-rx, my=(A[1]+Bp[1])/2-ry, d=Math.hypot(mx,my)||1, t=(mx*lx+my*ly)/d;
      out+=`<polygon points="${f(rx)},${f(ry)} ${f(A[0])},${f(A[1])} ${f(Bp[0])},${f(Bp[1])}" fill="${shade(dim?t*.7-.55:t*.95)}"/>`});
    out+=`<polygon points="${pts.map(q=>f(q[0])+","+f(q[1])).join(" ")}" fill="none" stroke="#7a5512" stroke-width=".45" stroke-linejoin="round"/>`
      +(dim?"":`<path d="M${f(rx-r*.35)} ${f(ry-r*.05)}L${f(rx)} ${f(ry)}L${f(rx+r*.25)} ${f(ry-r*.3)}" fill="none" stroke="#fff8d8" stroke-width=".55" stroke-linecap="round" opacity=".8"/>`)
      // a contact shadow along the bottom edge, where it rests on the nuggets below
      +(dim||cy>20?"":`<path d="M${f(cx-r*.8)} ${f(cy+r*.62)}Q${f(cx)} ${f(cy+r*1.05)} ${f(cx+r*.8)} ${f(cy+r*.62)}" fill="none" stroke="#3a2406" stroke-width=".9" stroke-linecap="round" opacity=".35"/>`)};
  B.forEach(x=>draw(x,1)); P.forEach(x=>draw(x,0));
  return `<svg viewBox="0 0 30 30" aria-hidden="true" style="overflow:visible">${out}<path class="spk" d="M24 3.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#fff"/><path class="spk s2" d="M3.8 15l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="#fff"/></svg>`}
function sgaSvg(){return `<svg viewBox="0 0 30 30" aria-hidden="true"><defs><linearGradient id="sgag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fe9ff"/><stop offset="1" stop-color="#b48cff"/></linearGradient></defs><circle cx="15" cy="15" r="13" fill="#1d2433" stroke="url(#sgag)" stroke-width="2"/><path d="M22.6 10.2A9 9 0 0 0 7.6 11.4" fill="none" stroke="url(#sgag)" stroke-width="1.8" stroke-linecap="round"/><path d="M22.9 6.6 22.6 10.2 19.1 9.6" fill="none" stroke="url(#sgag)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><text x="15" y="20.6" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="9" fill="#fff">100</text></svg>`}
function hbfsSvg(){return `<svg viewBox="0 0 30 30" aria-hidden="true"><defs><linearGradient id="hbfg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff7a1a"/><stop offset="1" stop-color="#ffd95e"/></linearGradient></defs><circle cx="15" cy="15" r="13" fill="#1d2433" stroke="url(#hbfg)" stroke-width="2"/><path d="M9 20 15 12.5 21 20" fill="none" stroke="#8b93a7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/><path d="M9 15.5 15 8 21 15.5" fill="none" stroke="url(#hbfg)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
function completionistSvg(path){const P=path==null?null:COMP_PATH[path]; let t=`<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13" fill="#1d2433"/><path d="M15.86 2.63A12.4 12.4 0 0 1 26.15 20.44" stroke="#ff9a2e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M25.28 21.93A12.4 12.4 0 0 1 4.72 21.93" stroke="#45d17a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M3.85 20.44A12.4 12.4 0 0 1 14.14 2.63" stroke="#3fa0ff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M15 15Q10.66 13.42 15.00 6.60A8.4 8.4 0 0 1 22.27 19.20Q18.54 12.03 15 15Z" fill="#ff9a2e"/><path d="M15 15Q18.54 12.03 22.27 19.20A8.4 8.4 0 0 1 7.73 19.20Q15.80 19.55 15 15Z" fill="#45d17a"/><path d="M15 15Q15.80 19.55 7.73 19.20A8.4 8.4 0 0 1 15.00 6.60Q10.66 13.42 15 15Z" fill="#3fa0ff"/><circle cx="15" cy="15" r="8.4" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1"/><path d="M10.8 15.3l3 3 5.6-6.4" stroke="#10131a" stroke-width="4.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.8 15.3l3 3 5.6-6.4" stroke="#fff" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  if(P){t=t.replace(/stroke="#(ff9a2e|45d17a|3fa0ff)" stroke-width="3"/g,`stroke="${P[1]}" stroke-width="3"`); let k=0; t=t.replace(/fill="#(ff9a2e|45d17a|3fa0ff)"/g,()=>`fill="${P[k++]}"`)}
  return t}
// 100% scores by the class of the challenge (its level on the scoreboard card)
const MAST_CLASSES=[["B","Beginner","#e9a91c","#f5c84a"],["I","Intermediate","#18aeb9","#3fd6e0"],["A","Advanced","#8a4cf0","#b277ff"],["M","Masterclass","#d4202c","#ef4a55"],["G","God","#b9c0cc","#f4f6fb"]];
function masteryClassOf(l){l=String(l||"");return /^god/i.test(l)?"G":/master/i.test(l)?"M":/^adv/i.test(l)?"A":/^int/i.test(l)?"I":/begin/i.test(l)?"B":null}
function masteryByClass(name,done){
  const out={B:[],I:[],A:[],M:[],G:[]};
  done.forEach(w=>(SB.weeks[w]||[]).forEach(card=>{
    if(card[7])return; const k=masteryClassOf(card[2]); if(!k)return;
    card[6].forEach(e=>{if(e[1]!=null&&e[1]>=100&&SB.names[e[0]].replace(/[*~]+$/,"")===name)out[k].push(w)});
  }));
  Object.values(out).forEach(a=>a.sort((x,y)=>x-y)); return out;
}
// perfectionist (100%) medal: a glossy coin in the class color with a white star and a light glint
var mastN=0;
function masterySvg(col){const id="mst"+(++mastN); let d=""; for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5, r=i%2?3.4:7.6; d+=(i?"L":"M")+(15+r*Math.cos(a)).toFixed(2)+" "+(15.6+r*Math.sin(a)).toFixed(2)}
  return `<svg viewBox="0 0 30 30" aria-hidden="true"><defs><radialGradient id="${id}" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="${col==="#d4202c"?"#ffd2c8":"#fff"}"/><stop offset=".45" stop-color="${col}" stop-opacity="${col==="#d4202c"?".8":".55"}"/><stop offset="1" stop-color="${col}"/></radialGradient></defs><circle cx="15" cy="15" r="12.6" fill="url(#${id})"/><circle cx="15" cy="15" r="12.6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/><path d="${d}Z" fill="#fff"/><path d="M7.6 10.4a8.6 8.6 0 0 1 5-4.4" stroke="#fff" stroke-opacity=".8" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`}
// season champion trophies: one per class, the count is how many seasons they won it (on any path); the season's last week lights up
var SEASON_CHAMPS=null;
function seasonChamps(){if(SEASON_CHAMPS)return SEASON_CHAMPS; eloBuild(); const out=[];
  seasonList().forEach(id=>{const b=seasonRange(id)[1]; if(b>ELO_DONE)return; [0,1,2].forEach(pi=>{const T=seasonF1(pi,id); ["M","A","I","B"].forEach(c=>{(T[c]||[]).filter((x,i,A)=>f1Cmp(x,A[0])===0).forEach(x=>out.push({n:x.n,k:x.n.toLowerCase(),s:id,pi,c,end:b,p:x.p}))})})});   // (joint champions if still level after every tie-break)
  return SEASON_CHAMPS=out}
var SEASON_MI=null;
function seasonMIChamps(){if(SEASON_MI)return SEASON_MI; eloBuild(); const out=[];
  seasonList().forEach(id=>{const b=seasonRange(id)[1]; if(b>ELO_DONE)return; [0,1,2].forEach(pi=>{const M=seasonImproved(pi,id); Object.entries(M).forEach(([c,z])=>{const x=z[0]; out.push({n:x.n,k:x.n.toLowerCase(),s:id,pi,c,end:b,d:x.d,l0:x.l0,l1:x.l1})})})});
  return SEASON_MI=out}
// in the same colors as the "Rodman's Player Level" title (yellow, cyan, purple, red), each with its own gradient id
var MIG_N=0;
function seasonMISvg(){return grandCupSvg(null,true)}
// season trophies: a tall winged cup with a flame rising from its bowl, a knotted stem and a stepped gold base (each copy
// has its own gradient ids). Season champion: a gold cup with the flame and a gem in the class color. Season most
// improved: a gold cup with an up arrow and a flame in the four class colors (yellow, cyan, purple, red).
var CUP_N=0, SVG_SALT=Math.random().toString(36).slice(2,6);   // the salt keeps these ids apart from ids baked into the page at build time
function grandCupSvg(col,multi,lv){const u="cup"+SVG_SALT+(++CUP_N), halo=[[1.3,.7]], glo={B:[3.5,.22],I:[7,.42],A:[12,.72],M:[16.5,.78]}[lv]||[7,.55], body=`url(#${u}g)`;   // the bowl is gold on every trophy (most improved keeps its four-color flame)
  const wing=`<path d="M7.4 5.2C4.6 3.4 1.6 2.6-1.6 3.2c1 .6 1.6 1.2 1.9 1.9-1.1.1-2 .5-2.6 1.1 1.2.3 2 .8 2.4 1.5-.9.3-1.6.8-2 1.5 1.5.1 2.6.4 3.4 1 .8.6 2.6 1 5.3.6z" fill="url(#${u}g)" stroke="#7a5512" stroke-width=".35" stroke-linejoin="round"/><path d="M6.6 6.4C4.8 5.6 3 5.4 1 5.6M6.4 8C4.6 7.6 2.8 7.6.8 8.2M6.6 9.6C5 9.4 3.4 9.6 2 10.2" fill="none" stroke="#7a5512" stroke-opacity=".55" stroke-width=".35" stroke-linecap="round"/>`;
  const MC=["#f5c84a","#3fd6e0","#b277ff","#ef4a55"], flame=multi?`url(#${u}mf)`:col;
  return `<svg viewBox="0 0 28 30" aria-hidden="true" style="overflow:visible"><defs><linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6b18"/><stop offset=".3" stop-color="#ffe9a3"/><stop offset=".55" stop-color="#f5c84a"/><stop offset="1" stop-color="#a7741c"/></linearGradient>${multi?`<linearGradient id="${u}m" gradientUnits="userSpaceOnUse" x1="6.8" y1="0" x2="21.2" y2="0">${MC.map((c,k)=>`<stop offset="${k/3}" stop-color="${c}"/>`).join("")}</linearGradient><linearGradient id="${u}mf" gradientUnits="userSpaceOnUse" x1="9" y1="0" x2="19" y2="0">${MC.map((c,k)=>`<stop offset="${k/3}" stop-color="${c}"/>`).join("")}</linearGradient>`:`<radialGradient id="${u}j" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${col}"/><stop offset="1" stop-color="${col}" stop-opacity=".75"/></radialGradient>`}<linearGradient id="${u}fl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>${halo.map(([b],k)=>`<filter id="${u}f${k}" x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation="${b}"/></filter>`).join("")}</defs>
  ${(()=>{const hc=multi?"#e8f6ff":col; return `<radialGradient id="${u}h"><stop offset="0" stop-color="${hc}" stop-opacity="${glo[1]}"/><stop offset=".45" stop-color="${hc}" stop-opacity="${glo[1]*.45}"/><stop offset="1" stop-color="${hc}" stop-opacity="0"/></radialGradient><circle cx="14" cy="-1" r="${glo[0]}" fill="url(#${u}h)"/>`})()}<g class="cupfl" transform="translate(14 3) scale(1.45) translate(-14 -3)">${halo.map(([b,o],k)=>`<path d="M14-5.2c1.4 2.4 4.8 3.6 4.4 6.6-.2 1.2-.9 1.9-1.6 2.3.3-1.4-.4-2.4-1.3-3 .1 1.4-.6 2.3-1.5 2.9-.9-.6-1.6-1.5-1.5-2.9-.9.6-1.6 1.6-1.3 3-.7-.4-1.4-1.1-1.6-2.3-.4-3 3-4.2 4.4-6.6z" fill="${flame}" opacity="${o}" filter="url(#${u}f${k})"/>`).join("")}
  <path d="M14-4.4c1.2 2.2 4.1 3.2 3.7 5.8-.2 1-.7 1.6-1.3 2 .2-1.2-.3-2.1-1.1-2.6.1 1.2-.5 2-1.3 2.5-.8-.5-1.4-1.3-1.3-2.5-.8.5-1.3 1.4-1.1 2.6-.6-.4-1.1-1-1.3-2-.4-2.6 2.5-3.6 3.7-5.8z" fill="${flame}"/><path d="M14-4.4c1.2 2.2 4.1 3.2 3.7 5.8-.2 1-.7 1.6-1.3 2 .2-1.2-.3-2.1-1.1-2.6.1 1.2-.5 2-1.3 2.5-.8-.5-1.4-1.3-1.3-2.5-.8.5-1.3 1.4-1.1 2.6-.6-.4-1.1-1-1.3-2-.4-2.6 2.5-3.6 3.7-5.8z" fill="url(#${u}fl)"/></g>
  ${multi?(()=>{const h=`<path d="M7 4.7C3.4 4.3 2.7 9.9 8.4 10.8" fill="none" stroke="#7a5512" stroke-width="1.8" stroke-linecap="round"/><path d="M7 4.7C3.4 4.3 2.7 9.9 8.4 10.8" fill="none" stroke="url(#${u}g)" stroke-width="1.15" stroke-linecap="round"/>`;
    return `${h}<g transform="translate(28 0) scale(-1 1)">${h}</g>`})()   // most improved: plain handles
    :`<g transform="rotate(20 7.2 7)">${wing}</g><g transform="translate(28 0) scale(-1 1) rotate(20 7.2 7)">${wing}</g>`}
  <path d="M6.2 2.2h15.6l-.6 1.4H6.8z" fill="url(#${u}g)"/><path d="M6.8 3.6h14.4c0 5.6-2.6 9.4-7.2 9.9-4.6-.5-7.2-4.3-7.2-9.9z" fill="${body}"/>
  ${multi?`<g transform="translate(14 8.4) scale(.78) translate(-14 -8.4)"><path d="M14 4.6l3.6 3.9h-2.2v3.6h-2.8V8.5h-2.2z" fill="url(#${u}g)" stroke="#7a5512" stroke-width=".45" stroke-linejoin="round"/><path d="M14 4.6l3.6 3.9h-1.2L14 5.9z" fill="#fff" opacity=".55"/><path d="M13.4 8.5v3.6" stroke="#fff" stroke-opacity=".45" stroke-width=".5"/></g>`:`<path d="M14 5.4l2.6 2.8-2.6 3.1-2.6-3.1z" fill="url(#${u}j)" stroke="#fff6d8" stroke-width=".5" stroke-linejoin="round"/><path d="M14 5.4l1.1 2.8H12.9z" fill="#fff" opacity=".55"/>`}
  <path d="M8.4 4.4c.2 3 1.1 5.3 2.8 6.8" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".8" stroke-linecap="round"/>
  <path d="M12.6 13.4h2.8l-.4 1.8h-2z" fill="url(#${u}g)"/><ellipse cx="14" cy="16.2" rx="2.2" ry="1.1" fill="url(#${u}g)"/><path d="M13.1 17.1h1.8l.5 3.6h-2.8z" fill="url(#${u}g)"/>
  <path d="M9.6 20.7h8.8l1 1.8H8.6z" fill="url(#${u}g)"/><rect x="7.4" y="22.5" width="13.2" height="3.4" rx=".6" fill="url(#${u}g)"/><rect x="7.4" y="22.5" width="13.2" height="3.4" rx=".6" fill="#000" opacity=".22"/>
  <path d="M6.6 25.9h14.8l.6 1.6H6z" fill="url(#${u}g)"/></svg>`}
function seasonCupSvg(col,lv){return grandCupSvg(col,false,lv)}
// the site's link preview picture (1200x630; build/banners.py screenshots it into cards/og/site.png each week):
// a season trophy for each class, the site's name, the current season in gold with its players and scores so far, how many weeks, players and scores the site covers, and the string colors along the bottom
function ogCardHtml(){
  const cups=["B","I","A","M"].map((t,i)=>`<div style="width:${96+i*22}px">${seasonCupSvg(TIER_C[t],t)}</div>`).join("");
  let scores=0; Object.values(SB.weeks).forEach(ch=>ch.forEach(c=>{scores+=c[6].length}));
  // the current season so far (its weeks up to this one): players who posted a score, and scores
  const sid=seasonOf(TW_MAX), [sA,sB]=seasonRange(sid), sPl=new Set(); let sSc=0;
  Object.keys(SB.weeks).map(Number).filter(w=>w<=TW_MAX&&seasonOf(w)===sid).forEach(w=>SB.weeks[w].forEach(c=>c[6].forEach(e=>{sSc++; sPl.add(SB.names[e[0]].replace(/[*~]+$/,"").toLowerCase())})));
  const n=x=>x.toLocaleString("en-US");
  return `<div class="og"><div class="og-cups">${cups}</div><div class="og-t">Rocksmith 2014 Championship</div>
    <div class="og-s">Weekly guitar and bass challenges for every level</div>
    <div class="og-seas">Season ${seasonNum(sid)} <span class="og-swk">· week ${TW_MAX-sA+1} of ${sB-sA+1}</span></div>
    <div class="og-n">${n(sPl.size)} player${sPl.size===1?"":"s"} · ${n(sSc)} score${sSc===1?"":"s"} so far this season</div>
    <div class="og-n og-n2">${n(TW_MAX)} weeks · ${n(PLAYERS.length)} players · ${n(scores)} scores</div>${BN_STRIPE}</div>`}   // the string colors along the bottom, like the player banners
function seasonTrophies(name,done,path){const ds=new Set(done), k=String(name).toLowerCase();
  const T=seasonChamps().filter(x=>x.k===k&&ds.has(x.end)&&(path==null||path<0||x.pi===path));
  return ["M","A","I","B"].map(c=>{const t=T.filter(x=>x.c===c); if(!t.length)return ""; const ws=t.map(x=>x.end);
    return `<span class="medal-m wm cup cup${c}" style="--ec:${TIER_C[c]};cursor:pointer" data-all="${ws.join(",")}" data-hl="${[...new Set(ws)].join(",")}" data-tip="${TIER_NAME[c]} season champion · the most season points among ${TIER_NAME[c]} players on a path · ${t.length} time${t.length===1?"":"s"} · click to highlight${esc("\n\n"+t.slice().reverse().map(x=>`• ${x.s} · ${PATHS[x.pi]} (${x.p} pts)`).join("\n"))}">${seasonCupSvg(TIER_C[c],c)}<b>${t.length}</b></span>`}).filter(Boolean)
    .concat((()=>{const M=seasonMIChamps().filter(x=>x.k===k&&ds.has(x.end)&&(path==null||path<0||x.pi===path)); if(!M.length)return []; const ws=M.map(x=>x.end);
      return [`<span class="medal-m wm cup" style="--ec:#45d17a;cursor:pointer" data-all="${ws.join(",")}" data-hl="${[...new Set(ws)].join(",")}" data-tip="Season most improved · the biggest player level gain (at least 0.1 levels) in their class on a path over a whole season, with games in at least half its weeks · ${M.length} time${M.length===1?"":"s"} · click to highlight${esc("\n\n"+M.slice().reverse().map(x=>`• ${x.s} · ${PATHS[x.pi]} ${TIER_NAME[x.c]||""} (${miTxt(x)})`).join("\n"))}">${seasonMISvg()}<b>${M.length}</b></span>`]})())}
function winMedals(per,done,bestN,streak,total,trip,ties,pod,rivw,unc,sea){
  const rows=[], asc=done.slice().sort((a,b)=>a-b), rec=w=>w?` (collected Week ${w})`:"";
  const mk=(svg,num,tip)=>{const c=(svg.match(/fill="(#[0-9a-fA-F]{6})"/)||[])[1]||"#4fd6ff";return `<span class="medal-m wm" style="--ec:${c}" data-tip="${tip}">${svg}<b>${num}</b></span>`};
  const firstK=k=>asc.find(w=>per[w][1]>=k);
  const streakAt=x=>{let r=0;for(const w of asc){r=per[w][1]>0?r+1:0;if(r>=x)return w}};
  const winRun=(end,x)=>{if(end==null)return ""; const i=asc.indexOf(end); return asc.slice(i-x+1,i+1).join(",")};
  const totalAt=x=>{let t=0;for(const w of asc){t+=per[w][1];if(t>=x)return w}};
  const P=pod?podiumMedals(pod):{reg:[],god:[]};
  // triple crowns and close wins: one medal each, the count is how many times; the weeks light up on the chart when clicked
  const tc=[];
  if(trip&&trip.reg.length)tc.push(`<span class="medal-m wm crown" style="--ec:#ffc94f;cursor:pointer" data-hl="${trip.reg.join(",")}" data-tip="Triple crown · won a challenge on Lead, Rhythm and Bass in the same week · ${trip.reg.length} time${trip.reg.length===1?"":"s"} · click to highlight">${crownSvg("#ffc94f")}<b>${trip.reg.length}</b></span>`);
  const xr=[]; // close wins and rivalry wins share their own row
  if(ties&&ties.length)xr.push(`<span class="medal-m wm pod" style="--ec:#f5c84a;cursor:pointer" data-all="${ties.join(",")}" data-hl="${[...new Set(ties)].sort((a,b)=>a-b).join(",")}" data-tip="Close win medal · won on the tiebreak with the same % as the runner-up · ${ties.length} time${ties.length===1?"":"s"} · click to highlight">${tieSvg("#f5c84a")}<b>${ties.length}</b></span>`);
  if(rivw&&rivw.length)xr.push(`<span class="medal-m wm" style="--ec:#ff6b6b;cursor:pointer" data-all="${rivw.join(",")}" data-hl="${[...new Set(rivw)].sort((a,b)=>a-b).join(",")}" data-tip="Rivalry win · beat their closest rival of the week (same rank, ranked challenges) · ${rivw.length} time${rivw.length===1?"":"s"} · click to highlight">${swordsSvg("#ff6b6b")}<b>${rivw.length}</b></span>`);
  // Uncrowned (1st), then silver and bronze: places reached while playing up or as a FreeBird, which can't be claimed
  (unc||[]).forEach((ws,i)=>{if(!ws||!ws.length)return; const what=["had the best score","finished 2nd","finished 3rd"][i];
    xr.push(`<span class="medal-m wm pod" style="--ec:${UNC_GLOW[i]};cursor:pointer" data-all="${ws.join(",")}" data-hl="${[...new Set(ws)].sort((a,b)=>a-b).join(",")}" data-tip="${UNC_NAME[i]} · ${what} on a board, counting everyone not playing down, while playing up from a lower class or as a FreeBird (only players in that class can claim the place) · ${ws.length} time${ws.length===1?"":"s"} · click to highlight">${uncrownSvg(UNC_COL[i])}<b>${ws.length}</b></span>`)});
  // season champion trophies first, then god diamonds, then the gold, silver and bronze medals
  if(sea&&sea.length)rows.push(sea);
  if(P.god.length)rows.push(P.god);
  if(P.reg.length)rows.push(P.reg);
  if(tc.length||xr.length)rows.push([...tc,...xr]); // triple crown leads the row with close wins and rivalry wins
  // best-week trophies: one per number of wins in a week; the count is how many weeks had exactly that many wins
  if(bestN>0){const r=[];for(let k=1;k<=bestN;k++){const ws=asc.filter(w=>per[w][1]===k); if(!ws.length)continue;
    r.push(`<span class="medal-m wm tro" style="--ec:#f5c84a;cursor:pointer" data-hl="${ws.join(",")}" data-tip="${k}-win week trophy · won ${k} challenge${k===1?"":"s"} in a single week · ${ws.length} time${ws.length===1?"":"s"} · click to highlight">${trophiesSvg("#f5c84a",k)}<b>${ws.length}</b></span>`)}
    if(r.length)rows.push(r)}
  const ss=STREAK_STEPS.filter(x=>x<=streak);
  // win streaks are flames, heating up from yellow to blue-hot (play streaks are the lightning bolts)
  if(ss.length)rows.push(ss.map((x,i)=>{const col=FLAME_HEAT[Math.round(i*(FLAME_HEAT.length-1)/(STREAK_STEPS.length-1))];
    return `<span class="medal-m flm wflame" style="--ec:${col};cursor:pointer" data-hl="${winRun(streakAt(x),x)}" data-tip="${x}-week win streak medal · won a challenge ${x} weeks in a row${rec(streakAt(x))}">${medalSvg("streak",col,"")}<b>${x}</b></span>`}));
  return rows.map(r=>`<div class="medals">${r.join("")}</div>`).join("");
}
function showWinner(name){
  const v=wv(name,wPath);
  if(!WR.wins[name]){$("wcard").innerHTML=`<div class="empty">No scoreboard entries for “${esc(name)}”. Pick a name from the list as you type.</div>`;return}
  wName=name; $("wq").value=name;
  const per=playerWeekWins(name,wPath);
  const doneAll=SB_W.filter(w=>w<cur[0]);
  const years=[...new Set(SB_W.map(yearOfWeek))];
  if(wYear&&!years.includes(wYear))wYear=null;
  // all the lookup stats for a set of weeks (all time for the medals, or one year when a year is picked)
  const statsFor=done=>{
    const weeksWon=done.filter(w=>per[w][1]>0), weeksPlayed=done.filter(w=>per[w][0]);
    // weeks tied on wins: the one with the hardest win (difficulty rating), then the widest winning margin
    let best=null; weeksWon.forEach(w=>{if(!best||per[w][1]>per[best][1]){best=w;return} if(per[w][1]<per[best][1])return;
      const a=bestWkEdge(name,w,wPath), b=bestWkEdge(name,best,wPath); if(a.d>b.d+1e-9||(Math.abs(a.d-b.d)<1e-9&&a.m>b.m+1e-9))best=w});
    // longest run of consecutive weeks with a win
    let run=0,bestRun=0,runEnd=null; done.slice().sort((a,b)=>a-b).forEach(w=>{run=per[w][1]>0?run+1:0; if(run>bestRun){bestRun=run;runEnd=w}});
    const runStart=runEnd!=null?runEnd-bestRun+1:null;
    const trip=tripleWeeks(name,done);
    // close wins: wins where the runner-up (next eligible player) had the same %, so the tiebreak decided it
    const ties=[];
    done.forEach(w=>(SB.weeks[w]||[]).forEach(card=>{
      if(wPath>=0&&card[0]!==wPath)return;
      if(card[7])return;
      const el=card[6].filter(x=>canWin(x)); if(el.length<2)return;
      if(SB.names[el[0][0]].replace(/[*~]+$/,"")!==name)return;
      if(Math.round((el[0][1]-el[1][1])*100)===0)ties.push(w);
    }));
    const tieWeeks=[...new Set(ties)].sort((a,b)=>a-b);
    const wins=done.reduce((t,w)=>t+per[w][1],0), entries=done.reduce((t,w)=>t+per[w][2],0);
    return {weeksWon,weeksPlayed,best,bestRun,runEnd,runStart,trip,ties,tieWeeks,wins,entries};
  };
  const A=statsFor(doneAll);
  const S=wYear?statsFor(doneAll.filter(w=>yearOfWeek(w)===wYear)):A;
  const {weeksWon,weeksPlayed,best,bestRun,runEnd,runStart,trip,ties,tieWeeks}=S;
  const totWins=wYear?S.wins:(v?v[1]:0), totEntries=wYear?S.entries:(v?v[0]:0);
  const where=wPath<0?"":` (${PATHS[wPath]})`;
  const byYear={};
  SB_W.forEach(w=>{const d=WEEKS[w-1]; if(d)(byYear[d[1].slice(0,4)]=byYear[d[1].slice(0,4)]||[]).push(w)});
  let grid="";
  Object.keys(byYear).forEach(y=>{
    const ws=byYear[y], off=Math.floor((new Date(WEEKS[ws[0]-1][1]+"T12:00:00")-new Date(y+"-01-01T12:00:00"))/604800000);
    grid+=`<div class="yr wyr${wYear===y?" sel":""}" data-wyear="${y}" title="${wYear===y?"Show all years":`Show stats for ${y} only`}">${y}</div>`+"<i class='pre'></i>".repeat(off)+ws.map(w=>{const [pl,k]=per[w];const isCur=w===cur[0]; const cls=(isCur?"q":k>=3?"w3":k===2?"w2":k===1?"w1":pl?"pl":"np")+(wYear===y?" iny":"");return `<i class="${cls}" data-wk="${w}" data-k="${k}" data-pl="${pl?1:0}"${isCur?' data-cur="1"':""}></i>`}).join("")+"<i class='pre'></i>".repeat(Math.max(0,53-off-ws.length));
  });
  $("wcard").innerHTML=`<div class="pc">
    <div>
      <h3>${esc(name)} ${actPill(name)}</h3>
      ${wPath>=0?`<div class="yrtag"><span class="pth" style="--pc:${PATH_C[wPath]}">${PATHS[wPath]} only</span><button type="button" class="clear" data-wallpaths="1">Show all paths</button></div>`:""}
      ${wYear?`<div class="yrtag"><b>${wYear} only</b><button type="button" class="clear" data-wyear="${wYear}">Show all years</button></div>`:""}
      <div class="stats" style="margin-top:12px">
        <div${weeksWon.length?` data-hl="${weeksWon.join(",")}" title="Click to highlight these weeks"`:""}><small>Weeks with a win${where}</small><b>${weeksWon.length}</b><span class="sub"> of ${weeksPlayed.length} played</span></div>
        <div><small>Total wins${where}</small><b>${totWins}</b><span class="sub"> of ${totEntries} entries</span></div>
        <div${best?` data-hl="${best}" title="Click to highlight this week"`:""}><small>Best week</small><b>${best?per[best][1]+" win"+(per[best][1]===1?"":"s"):"–"}</b>${best?`<span class="sub"> · wk ${best}</span>`:""}</div>
        <div${bestRun?` data-tip="${bestRun===1?`(Week ${runEnd})`:`(Week ${runStart}–${runEnd})`}" data-hl="${Array.from({length:bestRun},(_,i)=>runStart+i).join(",")}"`:""}><small>Longest win streak</small><b>${bestRun} wk${bestRun===1?"":"s"}</b></div>
        <div data-tip="Triple crown · won a challenge on Lead, Rhythm and Bass in the same week${trip.reg.length?` · click to highlight ${trip.reg.length===1?"that week":"those weeks"}`:""}"${trip.reg.length?` data-hl="${trip.reg.join(",")}"`:""} style="cursor:${trip.reg.length?"pointer":"help"}"><small>Triple crowns</small><b>${trip.reg.length}</b>${trip.reg.length?`<span class="sub"> · last wk ${trip.reg[trip.reg.length-1]}</span>`:""}</div>
        <div${ties.length?` data-hl="${tieWeeks.join(",")}" data-tip="Won on the tiebreak, same % as the runner-up · click to highlight"`:""}><small>Close wins${where}</small><b>${ties.length}</b><span class="sub"> won on the tiebreak</span></div>
        ${[0,1,2].map(pi=>{const rc=rivalCounts(twCanon(name),wYear?doneAll.filter(w=>yearOfWeek(w)===wYear):doneAll,pi), lab=`${PATHS[pi]} rival`;
          if(!rc.length)return `<div class="rivbox" style="--pc:${PATH_C[pi]}" data-tip="Rival = the player's closest ${PATHS[pi]} match within their own rank in a week (smallest average % gap on the ranked ${PATHS[pi]} challenges both played)"><small>${lab}</small><b>–</b></div>`;
          const [rn,rw]=rc[0], me=twCanon(name);
          // each week they were rivals, newest first, with who won the rivalry that week (more of the challenges both played)
          const wk=rw.slice().sort((a,b)=>b-a).map(w=>{const r=(rivalsOfWeek(w,pi)||{})[me]; if(!r)return null; return {w,res:r.w>r.l?"won":r.w<r.l?"lost":"tied",sc:`${r.w}–${r.l}`}}).filter(Boolean);
          const tot=k=>wk.filter(x=>x.res===k).length, lines=wk.slice(0,20).map(x=>`Week ${x.w} ${x.res} ${x.sc}`).join("\n")+(wk.length>20?`\n… and ${wk.length-20} more`:"");
          const rtip=`Their closest ${PATHS[pi]} match within the same rank most often: ${rn}, ${rw.length} week${rw.length===1?"":"s"} · won ${tot("won")}, lost ${tot("lost")}, tied ${tot("tied")}\n\n${lines}\n\nClick to highlight these weeks`;
          return `<div class="rivbox" style="--pc:${PATH_C[pi]}" data-hl="${rw.join(",")}" data-tip="${esc(rtip)}"><small>${lab}</small><b class="rivnm" data-gowin="${esc(rn)}" data-name="${esc(rn)}" title="Open ${esc(rn)}'s winner profile">${esc(rn)}</b><span class="sub"> · ${rw.length} week${rw.length===1?"":"s"}</span></div>`}).join("")}
      </div>
      <div class="golinks"><button type="button" class="clear" data-profile="${esc(name)}">Open player profile ›</button>${hosts[name]?`<button type="button" class="clear" data-gohost="${esc(name)}">Open host profile ›</button>`:""}</div>
    </div>
    <div style="min-width:0">
      ${winMedals(per,doneAll,A.best?per[A.best][1]:0,A.bestRun,v?v[1]:0,A.trip,A.ties,podiumCounts(name,doneAll,wPath),rivalryWins(name,doneAll,wPath),[0,1,2].map(i=>uncrownedWins(name,doneAll,wPath,i)),(()=>{try{return seasonTrophies(name,doneAll,wPath)}catch(e){return []}})())}
      <div class="scroll"><div class="pres wpres${wYear?" yf":""}" id="wpres">${grid}</div></div>
      <div class="pres-legend wleg">${[["var(--wg1)","1 win",w=>per[w][1]===1],["var(--wg2)","2 wins",w=>per[w][1]===2],["var(--wg3)","3+ wins",w=>per[w][1]>=3],["#3a4254","Played, no win",w=>per[w][0]&&!per[w][1]],["repeating-linear-gradient(45deg,var(--lost) 0 2px,var(--panel2) 2px 4px)","Didn't play",w=>!per[w][0]]].map(([bg,lab,f])=>{const ws=doneAll.filter(f);return `<span${ws.length?` data-hl="${ws.join(",")}" title="Click to highlight these ${ws.length} week${ws.length===1?"":"s"}"`:""}><i class="sw" style="background:${bg}"></i>${lab}</span>`}).join("")}<span><i class="sw" style="background:repeating-linear-gradient(-45deg,color-mix(in srgb,var(--fg) 85%,transparent) 0 2px,var(--panel2) 2px 4px)"></i>This week</span></div>
      <div class="preshint">Tip: click a year on the left of the grid to filter the stats to that year; click it again to show all years.</div>
    </div></div>`;
  try{localStorage.setItem("rsc-wname",name)}catch(e){}
}
$("wqlist").innerHTML=Object.entries(WR.wins).sort((a,b)=>wv(b[0],-1)[1]-wv(a[0],-1)[1]).map(([n])=>`<option value="${esc(n)}"></option>`).join("");
$("wq").addEventListener("change",e=>{wPicked=true;showWinner(e.target.value.trim());markHot()});
$("wq").addEventListener("keydown",e=>{if(e.key==="Enter"){wPicked=true;showWinner(e.target.value.trim());markHot()}});
$("wcard").addEventListener("mousemove",e=>{
  const tp=e.target.closest("[data-tip]"); if(tp){tip.textContent=tp.dataset.tip;tip.hidden=false;placeTip(e.clientX,e.clientY);return}
  const c=e.target.closest("[data-wk]"); if(!c){tip.hidden=true;return}
  const w=+c.dataset.wk, d=WEEKS[w-1], k=+c.dataset.k;
  tip.innerHTML=`<b class="num">Week ${w}</b>${d?" · "+fmt(d[1]):""}<br>${c.dataset.cur?"This week · in progress, no winner yet":k?k+" win"+(k===1?"":"s"):c.dataset.pl==="1"?"Played, no win":"Didn't play"}<br><span class="sub">Click to open this week on the Scoreboard</span>`;
  tip.hidden=false; placeTip(e.clientX,e.clientY);
});
$("wcard").addEventListener("mouseleave",()=>tip.hidden=true);
$("wcard").addEventListener("click",e=>{
  if(e.target.closest("[data-wallpaths]")){document.querySelector('#wpath [data-rp="-1"]').click();return}
  const yb=e.target.closest("[data-wyear]");
  if(yb){wYear=wYear===yb.dataset.wyear?null:yb.dataset.wyear;tip.hidden=true;showWinner(wName);markHot();return}
  const h=e.target.closest("[data-hl]");
  if(h){
    const g=$("wpres"), was=h.classList.contains("act");
    $("wcard").querySelectorAll("[data-hl].act").forEach(x=>x.classList.remove("act"));
    g.querySelectorAll("i.hit").forEach(x=>x.classList.remove("hit"));
    g.classList.toggle("hl",!was);
    if(!was){
      h.classList.add("act");
      const set=new Set(h.dataset.hl.split(",").filter(Boolean));
      let first=null;
      g.querySelectorAll("i[data-wk]").forEach(x=>{if(set.has(x.dataset.wk)){x.classList.add("hit");first=first||x}});
      if(first){const sc=g.parentElement;sc.scrollTo({left:Math.max(0,first.offsetLeft-sc.clientWidth/3),behavior:"smooth"})}
    }
    return;
  }
  const c=e.target.closest("[data-wk]"); if(!c)return;
  const w=+c.dataset.wk; if(!SB.weeks[w])return;
  tip.hidden=true;
  sbWeek=w; if(wPath>=0)sbPath=wPath;
  sbFind=wName||""; $("sbfind").value=sbFind;
  showView("scores"); sbRender();
  scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
});
// hot streak: won at least one challenge in each of the most recent completed weeks
const HOT_MIN=2;
function hotStreaks(p){
  const lastDone=Math.max(...Object.keys(SB.weeks).map(Number).filter(w=>w<cur[0]));
  const winnersOf=w=>{const set=new Set();(SB.weeks[w]||[]).forEach(card=>{if(p>=0&&card[0]!==p)return;if(card[7])return;const e=card[6].find(x=>canWin(x));if(e)set.add(SB.names[e[0]].replace(/[*~]+$/,""))});return set};
  const run={}; let alive=null;
  for(let w=lastDone;w>=lastDone-60&&SB.weeks[w];w--){
    const set=winnersOf(w);
    if(alive===null){alive=new Set(set);set.forEach(n=>run[n]=1);continue}
    for(const n of [...alive]){if(set.has(n))run[n]++;else alive.delete(n)}
    if(!alive.size)break;
  }
  const out={};Object.entries(run).forEach(([n,k])=>{if(k>=HOT_MIN)out[n]=k});return out;
}
function markHot(){
  const hot=hotStreaks(wPath), where=wPath<0?"":` on ${PATH_WORD[wPath]}`;
  const list=Object.entries(hot).filter(([n])=>!activeOnly||isActivePlayer(n)).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  $("hot-sub").textContent=`Players who won a challenge${where} in each of the last ${HOT_MIN}+ weeks`;
  $("b-hot").innerHTML=list.length?barRows(list.map(([n,k])=>[n,k]),()=>"var(--s-orange)"," wks"):`<div class="empty">Nobody is on a ${HOT_MIN}-week win streak${where} right now.</div>`;
  document.querySelectorAll("#view-winners .hot").forEach(el=>el.remove());
  document.querySelectorAll("#view-winners [data-player]:not(#b-hot [data-player]), #wcard h3").forEach(el=>{
    const n=el.dataset.player||wName; if(!hot[n])return;
    const heat=Math.min(1,(hot[n]-HOT_MIN)/(15-HOT_MIN)); // 0 at a 2-week streak, 1 at 15+ weeks
    el.insertAdjacentHTML("beforeend",`<span class="hot" style="--heat:${heat.toFixed(2)}" data-tip="On a hot streak · won a challenge${where} in each of the last ${hot[n]} weeks">🔥</span>`);
  });
}
function renderWinners(){
  document.querySelectorAll("#wpath button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.rp===wPath));
  $("wseason").value=wSeason||""; $("wseason").closest("label").classList.toggle("on",!!wSeason);
  renderWinnersPodium(); renderWins(); renderRankups();
  showWinner(wPicked&&wName?wName:winEntries().sort((a,b)=>b[1][1]-a[1][1])[0][0]);
  markHot();
  try{localStorage.setItem("rsc-wpath",String(wPath))}catch(e){}
}
{const ys=[...new Set(Object.keys(SB.weeks).map(Number).filter(w=>w<=DATA_WEEK).map(yearOfWeek))].filter(Boolean).sort().reverse();
 $("wseason").innerHTML=`<option value="">All time</option>`+ys.map(y=>`<option value="${y}">${y}</option>`).join("");
 if(ys[0]){$("wseason").value=ys[0]; wSeason=wYear=ys[0]}}   // starts on the current year
{const ys=[...new Set(WEEKS.filter(w=>w[0]>=PRES_START&&w[0]<=DATA_WEEK).map(w=>w[1].slice(0,4)))].sort().reverse();
 $("plyear").innerHTML=`<option value="">All time</option>`+ys.map(y=>`<option value="${y}">${y}</option>`).join("");
 if(ys[0]){$("plyear").value=ys[0]; plYearF=pYear=ys[0]}}   // starts on the current year
$("plyear").addEventListener("change",e=>{plYearF=e.target.value||null; pYear=plYearF; renderRecords(); const q=$("pq").value.trim(); if(q&&typeof showPlayer==="function")showPlayer(q); updateBubble()});
$("wseason").addEventListener("change",e=>{wSeason=e.target.value||null; wYear=wSeason; renderWinners(); updateBubble()});
$("wpath").addEventListener("click",e=>{const b=e.target.closest("button[data-rp]");if(b){wPath=+b.dataset.rp;renderWinners()}});
$("rufilter").addEventListener("click",e=>{const b=e.target.closest("button[data-rp]");if(b){ruPath=+b.dataset.rp;renderRankups();if(typeof updateBubble==="function")updateBubble()}});
// rank-up markers on the scoreboard: first week a player appears in their new class
const LVI="BIAM";
const isUp=u=>LVI.indexOf(u[3])>LVI.indexOf(u[2]);
