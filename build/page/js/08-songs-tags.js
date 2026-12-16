// Ignition pill: the song's Ignition4 (CustomsForge) page, from the song title's link on the scoreboard sheet
function igPill(id){return `<a class="dl" href="https://ignition4.customsforge.com/cdlc/${id}" target="_blank" rel="noopener" title="Download, comment on or like this song on Ignition4 (CustomsForge)"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1v7M3 5.5 6 8.5l3-3M2 11h8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2.5h8a1 1 0 0 1 1 1v4.5a1 1 0 0 1-1 1H6l-2.6 2v-2H2a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10.6 1.9 6.6A2.4 2.4 0 0 1 6 3.2a2.4 2.4 0 0 1 4.1 3.4z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>Ignition</a>`}
// the most recent Ignition link for each song ("Artist - Title"), from the scoreboard weeks
const IG_LATEST=(()=>{const m={}, norm=s=>String(s).toLowerCase().replace(/\s+/g," ").trim();
  Object.keys(SB.links||{}).map(Number).sort((a,b)=>a-b).forEach(w=>{const L=SB.links[w];(SB.weeks[w]||[]).forEach(c=>{const id=L[c[0]*9+c[1]]; if(id&&c[3]&&c[3]!=="n/a")m[norm(c[3])]=id})});
  return s=>m[norm(s)]})();
const splitSong=t=>{const i=t.indexOf(" - ");return i>0?[t.slice(0,i).trim(),t.slice(i+3).trim()]:["Unknown",t.trim()]};
let sHost=null; // Songs: only the weeks this host hosted (their song picks)
// Songs: only the weeks of this calendar year; it opens on the year of the newest week ("All years" shows everything)
let sYear=((WEEKS.find(w=>w[0]===DATA_WEEK)||WEEKS[WEEKS.length-1]||[])[1]||"").slice(0,4)||null;
let bandAvg=false; // Most popular bands: false = total scores, true = average scores per challenge
document.addEventListener("click",e=>{const b=e.target.closest("#bpmode button"); if(!b)return; bandAvg=b.dataset.bp==="1"; renderSongs()});
let songAvg=false; // Most popular songs: false = different players in total, true = average players per challenge
document.addEventListener("click",e=>{const b=e.target.closest("#spmode button"); if(!b)return; songAvg=b.dataset.sp==="1"; renderSongs()});
let bandTierAvg=false; // band lookup level filter by the songs' average rating (opened from Bands by difficulty)
let bandSort={k:"weeks",d:-1}, tiers5Lv="";   // tiers5Lv: Bands by difficulty, one level only ("" = all)
// (bandSort: the band lookup column the songs are sorted by, latest week first to start)
let sPath=-1, songCards=[], bandName=null, bandTier=null, bandPathF=null, bandSong=null, lvlPlayed=null, lvlReplay=null;
// one level filter for the whole Songs page: Most popular, Most replayed and Band lookup always share it
function setSongLv(t){lvlPlayed=lvlReplay=bandTier=t||null; bandTierAvg=false}
function songLvToggle(t){setSongLv(t&&lvlPlayed!==t?t:null); renderSongs(); if(typeof updateBubble==="function")updateBubble()}
// Most featured vs Most popular bands: bands in only one of the two top 20s get a tag (Host favorite: picked often,
// played less; Crowd favorite: played a lot for how often it's picked); hovering a band lights it up in the other list
// Crowd favorites: bands in the top 20 most popular (different players) but not in the top 20 most featured, worked out once
// from every challenge (whatever filters the Songs page has on). Their songs and band names show in pink across the site.
let CROWD_FAV=null;
function crowdFav(){if(CROWD_FAV)return CROWD_FAV; const feat={}, play={}, low=a=>String(a).toLowerCase().replace(/\s+/g," ").trim();
  Object.entries(SB.weeks).forEach(([w,ch])=>ch.forEach(c=>{if(+w>cur[0]||!c[3]||/^n\/a$/i.test(c[3])||!tierOf(c[2]))return; const a=low(splitSong(c[3])[0]); feat[a]=(feat[a]||0)+1; const s=play[a]=play[a]||new Set(); s.sc=(s.sc||0)+c[6].length; c[6].forEach(e=>s.add(SB.names[e[0]].replace(/[*~]+$/,"").toLowerCase()))}));
  SONGS_OLD.forEach(r=>{const a=low(splitSong(r[4])[0]); feat[a]=(feat[a]||0)+1});
  const top=(o,sc={})=>new Set(Object.entries(o).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||(sc[b[0]]||0)-(sc[a[0]]||0)||a[0].localeCompare(b[0])).slice(0,20).map(x=>x[0]));
  // ties broken the same way as the Most popular bands list: different players, then scores posted, then name
  const F=top(feat), P=top(Object.fromEntries(Object.entries(play).map(([a,s])=>[a,s.size])),Object.fromEntries(Object.entries(play).map(([a,s])=>[a,s.sc]))); return CROWD_FAV=new Set([...P].filter(a=>!F.has(a)))}
const isCrowdFav=a=>{try{return crowdFav().has(String(a||"").toLowerCase().replace(/\s+/g," ").trim())}catch(e){return false}};
// mark band names and songs by crowd favorites inside a box (any [data-band] / [data-goband] name, and song rows)
function markCrowdFav(box){if(!box)return; box.querySelectorAll("[data-band],[data-goband]").forEach(el0=>{const a=el0.dataset.band||el0.dataset.goband; if(!isCrowdFav(a))return;
  const el=el0.matches("li,.brow")?(el0.querySelector(".nm,span")||el0):el0; el.classList.add("cfav");
  const why=`Crowd favorite (shown in pink): ${a} is one of the 20 most popular bands, but not one of the 20 most featured as challenges (see Most popular and Most featured bands on the Songs tab).`;
  if(el.closest("#sbcards")){const t0=el.getAttribute("title"); el.removeAttribute("title"); el.dataset.tip=why+(t0?`\n\nClick to ${t0.charAt(0).toLowerCase()+t0.slice(1)}`:"")} else if(!el.title&&!el.dataset.tip)el.title=why});
  box.querySelectorAll(".songlist li").forEach(li=>{const b=li.querySelector("[data-band]"); li.classList.toggle("cfavrow",!!b&&isCrowdFav(b.dataset.band))})}
function bandDiff(avg){
  const F=$("b-featured"), P=$("b-playedbands"); if(!F||!P)return;
  const names=el=>new Set([...el.querySelectorAll(".brow .nm")].map(e=>e.textContent.toLowerCase()));
  const fs=names(F), ps=names(P);
  // totals: tag the bands that are only in one list; per challenge: tag the bands that are in both
  const mark=(el,other,cls,label,tip)=>el.querySelectorAll(".brow").forEach(r=>{const nm=r.querySelector(".nm"); const k=nm.textContent.toLowerCase(); r.dataset.band=k;
    const on=avg?other.has(k):!other.has(k); r.classList.remove("uniq","hostfav","crowdfav","bothfav"); r.classList.toggle("uniq",on); r.classList.toggle(cls,on); r.querySelectorAll(".btag").forEach(x=>x.remove());   // (a list left as it was keeps its rows, so the old tag goes first)
   
    nm.insertAdjacentHTML("afterend",on?`<span class="btag" data-tip="${tip}">${label}</span>`:`<span class="btag"></span>`)});
  F.classList.add("bdiff"); P.classList.add("bdiff");
  if(avg){
    mark(F,ps,"bothfav","Fans' pick","Featured often, and also in the top 20 for scores per challenge");
    mark(P,fs,"bothfav","Featured often","High scores per challenge, and also in the top 20 most featured bands");
  } else {
    mark(F,ps,"hostfav","Host favorite","Featured often, but not in the top 20 most popular bands");
    mark(P,fs,"crowdfav","Crowd favorite","Played a lot, but not in the top 20 most featured bands");
  }
}
{const hl=(e,on)=>{const r=e.target.closest(".bdiff .brow"); if(!r)return; const other=r.closest("#b-featured")?$("b-playedbands"):$("b-featured");
  other.querySelectorAll(".brow").forEach(x=>x.classList.toggle("xhl",on&&x.dataset.band===r.dataset.band)); r.classList.toggle("xhl",on&&!!other.querySelector(`.brow[data-band="${CSS.escape(r.dataset.band)}"]`))};
 document.addEventListener("mouseover",e=>hl(e,true)); document.addEventListener("mouseout",e=>hl(e,false));}
// player ratings arriving while the Songs page is open redraw it quietly: the bars take their new lengths without growing
// in again, so they don't flicker while the ratings load. Opening the page or changing a filter still grows them in
let SONGS_QUIET=false;
// a list is only redrawn when its content changed (so its bars and Host / Crowd favorite tags stay put); true when redrawn
function songsSet(el,h){if(el.__h===h)return false; el.innerHTML=h; el.__h=h; return true}
function renderSongs(){$("view-songs").classList.toggle("noanim",SONGS_QUIET); SONGS_QUIET=false;
  TIER_LABEL.G=sPath<0?"God tier":["God of Guitar","God of Rhythm","God of Bass"][sPath];
  document.querySelectorAll("#spath button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.sp===sPath));
  const cards=[];
  Object.entries(SB.weeks).forEach(([w,ch])=>ch.forEach(c=>{ if(+w>cur[0])return; /* next week's songs aren't played yet */ if(sPath>=0&&c[0]!==sPath)return; if(!c[3]||/^n\/a$/i.test(c[3]))return; const t=tierOf(c[2]); if(!t)return; const [artist,title]=splitSong(c[3]); cards.push({w:+w,p:c[0],t:tierByRating(t,c[4]),card:t,artist,title,song:c[3],diff:c[4],n:c[6].length,slot:c[1],who:c[6].map(e=>SB.names[e[0]].replace(/[*~]+$/,""))}); }));
  SONGS_OLD.forEach(([w,p,t,b,song,diff])=>{ if(sPath>=0&&p!==sPath)return; const [artist,title]=splitSong(song); cards.push({w,p,t:tierByRating(t,diff),card:t,artist,title,song,diff,n:null}); });
  // host filter: only songs from weeks this host hosted
  // a God challenge that runs for several weeks was picked by the host of its first week, so the whole run counts for them
  if(sHost){const hw=new Set(WEEKS.filter(w=>w[2]===sHost).map(w=>w[0]));
    const gk=c=>c.p+"|"+c.song.toLowerCase().replace(/\s+/g," ").trim(), godW={};
    cards.forEach(c=>{if(c.card==="G")(godW[gk(c)]=godW[gk(c)]||new Set()).add(c.w)});
    const pickWeek=c=>{if(c.card!=="G")return c.w; const s=godW[gk(c)]; let w=c.w; while(s.has(w-1))w--; return w};
    for(let i=cards.length-1;i>=0;i--)if(!hw.has(pickWeek(cards[i])))cards.splice(i,1)}
  $("shost").value=sHost||""; $("shost").closest("label").classList.toggle("on",!!sHost);
  // year filter: only the challenges of weeks that started in that year
  if(sYear)for(let i=cards.length-1;i>=0;i--)if(yearOfWeek(cards[i].w)!==sYear)cards.splice(i,1);
  $("syear").value=sYear||""; $("syear").closest("label").classList.toggle("on",!!sYear);
  // known band-name typos in the source sheets
  const ARTIST_FIX={};
  cards.forEach(c=>{if(ARTIST_FIX[c.artist])c.artist=ARTIST_FIX[c.artist]});
  // merge spelling/case variants of the same band or song under the most common spelling
  const canon=(key)=>{const cnt={};cards.forEach(c=>{const k=c[key].toLowerCase().replace(/^the /,'').replace(/\s+/g,' ').trim();(cnt[k]=cnt[k]||{})[c[key]]=(cnt[k][c[key]]||0)+1});const best={};Object.entries(cnt).forEach(([k,v])=>best[k]=Object.entries(v).sort((a,b)=>b[1]-a[1])[0][0]);cards.forEach(c=>c[key]=best[c[key].toLowerCase().replace(/^the /,'').replace(/\s+/g,' ').trim()])};
  canon('artist'); cards.forEach(c=>c.song=c.artist+' - '+c.title); canon('song');
  // a God challenge that runs several weeks in a row has one initial rating: the run's first week (the later weeks
  // only carry it over). The later weeks of the run are marked cont and left out of rating counts and averages.
  // (the run's first week that has a rating: some old runs only got theirs in a later week)
  {const runs={}; cards.filter(c=>c.card==="G").sort((a,b)=>a.w-b.w).forEach(c=>{const k=c.p+"|"+acctSongKey(c.song), R=runs[k]=runs[k]||[], r=R[R.length-1];
     if(r&&r[r.length-1].w===c.w-1)r.push(c); else R.push([c])});
   cards.forEach(c=>{if(c.card==="G")c.cont=true});
   Object.values(runs).forEach(R=>R.forEach(r=>{(r.find(c=>c.diff!=null&&c.diff>0)||r[0]).cont=false}));}
  const scored=cards.filter(c=>c.n!=null);
  songCards=cards;
  setTimeout(()=>{try{renderSongLookup()}catch(e){console.error(e)}},0);
  // each card's arrangement played, and the level its song's current average rating on that arrangement puts it at
  {const memo={}; cards.forEach(c=>{c.code=c.slot!=null?arrP(c.w,c.p,c.slot):"LRB"[c.p]; const k=c.code+"|"+acctSongKey(c.song);
    if(!(k in memo)){const R=songRating(c.code,c.song); memo[k]=R.avg!=null?tierByRating(c.card,+R.avg):null}
    c.ta=memo[k]||c.t});}
  const by=(key)=>{const m={};cards.forEach(c=>{const k=key(c);(m[k]=m[k]||[]).push(c)});return m};
  const bands=by(c=>c.artist), songs=by(c=>c.song);
  const entries=scored.reduce((a,c)=>a+c.n,0);
  const where=sPath<0?"":" · "+PATHS[sPath];
  $("songstats").innerHTML=`<div data-tip="A challenge is one song set for one level on one path in one week (one card on the Scoreboard). Each week has up to 9 per path: Beginner, Intermediate, Advanced, Masterclass, a bonus song for each, and God of Guitar/Rhythm/Bass. A song used on Lead and Rhythm in the same week counts as 2." style="cursor:help"><div class="k"><span style="text-decoration:underline dotted">Challenges</span>${where} ⓘ</div><div class="v num">${cards.length.toLocaleString()}</div><div class="n">Weeks ${Math.min(...cards.map(c=>c.w))}–${Math.max(...cards.map(c=>c.w))}</div></div>
    <div><div class="k">Different songs</div><div class="v num">${Object.keys(songs).length.toLocaleString()}</div></div>
    <div><div class="k">Different bands</div><div class="v num">${Object.keys(bands).length.toLocaleString()}</div><div class="n">${Object.values(bands).filter(v=>v.length===1).length} featured only once</div></div>
    <div><div class="k">Scores posted</div><div class="v num">${entries.toLocaleString()}</div><div class="n">Since week ${Math.min(...scored.map(c=>c.w))} · ${(entries/scored.length).toFixed(1)} per challenge</div></div>`;
  const featured=Object.entries(bands).map(([a,v])=>[a,v.length]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,20);
  songsSet($("b-featured"),barRows(featured,(n,i)=>STR[i%6],"",false));
  // Most popular bands: total scores, or (toggle) the average scores per challenge for bands with at least BP_MIN challenges
  const BP_MIN=sHost?1:4;
  const played=bandAvg
    ? Object.entries(bands).map(([a,v])=>{const sc=v.filter(c=>c.n!=null); return [a,sc.length>=BP_MIN?sc.reduce((s,c)=>s+c.n,0)/sc.length:0]}).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,20).map(([a,x])=>[a,x.toFixed(1)])
    : Object.entries(bands).map(([a,v])=>[a,new Set(v.flatMap(c=>c.who||[])).size,v.reduce((s,c)=>s+(c.n||0),0)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||b[2]-a[2]||a[0].localeCompare(b[0])).slice(0,20);   // total: different players, as for songs
  const bpCh=songsSet($("b-playedbands"),barRows(played.map(x=>[x[0],x[1]]),(n,i)=>STR[(i+2)%6],"",false));
  if(bpCh&&!bandAvg)[...$("b-playedbands").querySelectorAll(".brow")].forEach((r,i)=>{const x=played[i]; if(x)r.dataset.tip=`${x[0]} · ${x[1]} different player${x[1]===1?"":"s"} · ${x[2].toLocaleString()} score${x[2]===1?"":"s"} posted on their songs`});
  $("bpsub").textContent=bandAvg?`Top 20 · average players per challenge ${sYear?"in "+sYear:"since week __SBMIN__"} · bands with ${BP_MIN}+ challenge${BP_MIN===1?"":"s"} · overall average ${(entries/scored.length).toFixed(1)}`:`Top 20 · different players who posted a score on their songs ${sYear?"in "+sYear:"since week __SBMIN__"}`;
  document.querySelectorAll("#bpmode button").forEach(b=>b.setAttribute("aria-pressed",(+b.dataset.bp===1)===bandAvg));
  bandDiff(bandAvg);
  setTimeout(()=>{try{markCrowdFav($("view-songs"))}catch(e){}},0);
  // Bands by difficulty: each song is placed once per arrangement (Lead, Rhythm, Bass, or a bonus/alternate one), by its
  // current average rating (host initial ratings and player ratings, as in its rating box); unrated songs keep their level
  {const seen=new Set(); cards.forEach(c=>{const k=c.code+"|"+acctSongKey(c.song); if(seen.has(k))return; seen.add(k); c.first=true});}
  $("tiers5bar").innerHTML=[["","All levels"],...TIER_ORDER.map(t=>[t,TIER_LABEL[t]])].map(([t,lab])=>`<button type="button" class="lvchip lvbtn${tiers5Lv===t?" sel":""}" data-t5="${t}" aria-pressed="${tiers5Lv===t}" style="--tc:${t?TIER_COL[t]:"var(--fg)"}">${lab}</button>`).join("");
  $("tiers5").classList.toggle("one",!!tiers5Lv);
  $("tiers5").innerHTML=TIER_ORDER.filter(t=>!tiers5Lv||t===tiers5Lv).map(t=>{const sub=cards.filter(c=>c.first&&c.ta===t); const m={}; sub.forEach(c=>m[c.artist]=(m[c.artist]||0)+1);
    const top=Object.entries(m).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,tiers5Lv?30:8);
    return `<div class="tcol" style="--tc:${TIER_COL[t]}"><h3>${TIER_LABEL[t]}<small>${sub.length} song${sub.length===1?"":"s"}</small></h3><ol>${top.map(([a,k])=>`<li data-band="${esc(a)}" data-ltier="${t}" title="Show ${esc(a)}'s ${TIER_LABEL[t]} songs"><span>${esc(a)}</span><span>${k}</span></li>`).join("")||`<li><span class="sub">None</span></li>`}</ol></div>`}).join("");
  // with one host's picks there are too few challenges per band for a minimum, so any rated band counts
  const MINC=sHost?1:5;
  document.querySelectorAll(".minc").forEach(el=>el.textContent=sHost?"any number of challenges":"min 5 challenges");
  const tough=Object.entries(bands).map(([a,v])=>{const d=v.filter(c=>c.diff!=null&&!c.cont);return [a,d.length?d.reduce((s,c)=>s+c.diff,0)/d.length:0,d.length]}).filter(x=>x[2]>=MINC).sort((a,b)=>b[1]-a[1]).slice(0,20).map(([a,d])=>[a,Math.round(d*10)/10]);
  $("b-tough").innerHTML=barRows(tough,(n,i)=>"var(--s-red)","",false);
  const easy=Object.entries(bands).map(([a,v])=>{const d=v.filter(c=>c.diff!=null&&!c.cont);return [a,d.length?d.reduce((s,c)=>s+c.diff,0)/d.length:0,d.length]}).filter(x=>x[2]>=MINC).sort((a,b)=>a[1]-b[1]).slice(0,20).map(([a,d])=>[a,Math.round(d*10)/10]);
  {const max=Math.max(...easy.map(x=>x[1]));
   $("b-easy").innerHTML=easy.map(([n,x],i)=>`<div class="brow${i<3?" top":""} notag" style="--c:var(--s-green)"><span class="rk">${i+1}</span><span class="nm" data-band="${esc(n)}" title="${esc(n)}">${esc(n)}</span><span class="track"><span class="fill" style="width:${Math.max(2,x/10*100)}%;animation-delay:${i*30}ms"></span></span><span class="val">${x}</span></div>`).join("");}
  // a level pill in either list narrows that list to challenges at that level
  const byLvl=lv=>Object.entries(songs).map(([sg,v])=>[sg,lv?v.filter(c=>c.t===lv):v]).filter(([,v])=>v.length);
  const lvPill=(t,attr,sel)=>`<span class="lvchip lvbtn${sel===t?" sel":""}" data-${attr}="${t}" style="--tc:${TIER_COL[t]}" title="${sel===t?"Show all levels":`Show only ${TIER_LABEL[t]} challenges`}">${TIER_SHORT[t]||TIER_LABEL[t]}</span>`;
  const lvNote=(id,lv,attr)=>{$(id).innerHTML=lv?`<span class="lvchip" style="--tc:${TIER_COL[lv]}">${TIER_LABEL[lv]} only</span><button type="button" class="clear" data-${attr}="" style="padding:1px 8px;font-size:.72rem">Show all levels</button>`:""};
  lvNote("sl-f",lvlPlayed,"lvp"); lvNote("rl-f",lvlReplay,"lvr");
  // total: different players who posted a score on the song; per challenge: the average number of players on each challenge it was used in
  const topSongs=byLvl(lvlPlayed).map(([sg,v])=>{const tot=new Set(v.flatMap(c=>c.who||[])).size, avg=v.length?v.reduce((t,c)=>t+(c.who||[]).length,0)/v.length:0; return [sg,songAvg?avg:tot,v,tot]}).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||b[3]-a[3]||b[2].length-a[2].length).slice(0,20);
  $("spsub").textContent=songAvg?`Top 20 · average players per challenge the song was used in, ${sYear?"in "+sYear:"since week __SBMIN__"}`:`Top 20 · different players who posted a score on the song ${sYear?"in "+sYear:"since week __SBMIN__"}`;
  document.querySelectorAll("#spmode button").forEach(b=>b.setAttribute("aria-pressed",(+b.dataset.sp===1)===songAvg));
  $("songlist").innerHTML=topSongs.map(([sg,n,v,tot])=>{const [a,ti]=splitSong(sg); const tiers=[...new Set(v.map(c=>c.t))].sort((x,y)=>TIER_ORDER.indexOf(x)-TIER_ORDER.indexOf(y));
    const who={}; v.forEach(c=>(c.who||[]).forEach(n=>{(who[n]=who[n]||new Set()).add(c.p)}));
    // players grouped by the week they played it, latest week first
    const byWk={}; v.forEach(c=>(c.who||[]).forEach(n=>{const m=(byWk[c.w]=byWk[c.w]||{});(m[n]=m[n]||new Set()).add(c.p)}));
    const tipTxt=`${ti} — ${Object.keys(who).length} players\n`+Object.keys(byWk).map(Number).sort((a,b)=>b-a).map(w=>`\nWeek ${w}\n`+Object.entries(byWk[w]).sort((a,b)=>b[1].size-a[1].size||a[0].localeCompare(b[0])).map(([n,ps])=>`• ${n} · ${[...ps].sort().map(p=>PATHS[p]).join(", ")}`).join("\n")).join("\n");
    return `<li data-tip="${esc(tipTxt)}"><div><b class="songlink" data-band="${esc(a)}" data-song="${esc(ti)}">${esc(ti)}${tagIco(sg,tagAs(v))}</b><small><span data-band="${esc(a)}" class="bandlink">${esc(a)}</span> · ${v.length} challenge${v.length===1?"":"s"}</small><div class="chips">${tiers.map(t=>lvPill(t,"lvp",lvlPlayed)).join("")}${songRateBox(v)}</div></div><span class="cnt">${songPill(sg,IG_LATEST(sg))}<b>${songAvg?n.toFixed(1):n}</b>${songAvg?"players per challenge":"players attempted"}</span></li>`}).join("");
  // recently played: each song's latest week, newest first, in pages of 20 back to the earliest records
  REC_SRC=songs;
  renderRecent();
  // a multi-week God challenge (same song in back-to-back weeks as a God challenge) counts as one play
  const plays=(ws,v)=>{let n=0,prev=null;const god=w=>v.some(c=>c.w===w&&c.card==="G");ws.forEach(w=>{if(!(prev!=null&&w===prev+1&&god(w)&&god(prev)))n++;prev=w});return n};
  const replay=byLvl(lvlReplay).map(([sg,v])=>{const ws=[...new Set(v.map(c=>c.w))].sort((a,b)=>a-b);return [sg,ws,v,plays(ws,v)]}).filter(x=>x[3]>1).sort((a,b)=>b[3]-a[3]||b[1][b[1].length-1]-a[1][a[1].length-1]).slice(0,20);
  $("replaylist").innerHTML=replay.map(([sg,ws,v,np])=>{const [a,ti]=splitSong(sg);
    const lines=ws.slice().reverse().map(w=>{const cs=v.filter(c=>c.w===w);return `Week ${w} · `+cs.map(c=>`${PATHS[c.p]} ${TIER_LABEL[c.t]}${c.diff!=null?" ("+c.diff+")":""}`).join(", ")});
    const tipTxt=`${ti} — played ${np} times over ${ws.length} weeks\n`+lines.join("\n");
    return `<li data-tip="${esc(tipTxt)}"><div><b class="songlink" data-band="${esc(a)}" data-song="${esc(ti)}">${esc(ti)}${tagIco(sg,tagAs(v))}</b><small><span data-band="${esc(a)}" class="bandlink">${esc(a)}</span> · first wk ${ws[0]} · latest wk ${ws[ws.length-1]}</small><div class="chips">${[...new Set(v.map(c=>c.t))].sort((x,y)=>TIER_ORDER.indexOf(x)-TIER_ORDER.indexOf(y)).map(t=>lvPill(t,"lvr",lvlReplay)).join("")}${songRateBox(v)}</div></div><span class="cnt">${songPill(sg,IG_LATEST(sg))}<b>${np}</b>times played</span></li>`}).join("")||`<li class="empty">No songs have been used in more than one week.</li>`;
  $("bqlist").innerHTML=Object.entries(bands).sort((a,b)=>b[1].length-a[1].length).map(([a])=>`<option value="${esc(a)}"></option>`).join("");
  if(featured.length)showBand(bandName&&bands[bandName]?bandName:featured[0][0]); else $("bcard").innerHTML=`<div class="empty">No songs on record for ${esc(sHost||"this filter")}.</div>`;
  try{localStorage.setItem("rsc-spath",String(sPath))}catch(e){}
}
let REC_SRC={}, REC_LIST=[], recPage=0, recLv="", recTun="", recPath=-1, recTag=""; const REC_N=20;   // recTag: only challenges whose arrangement has that tag   // recTun: only challenges played in that tuning
// recLv: only challenges whose rating is in that class's range (Beginner 1-3.5 ... God 10), so a song's "last played" is
// the last time it was played at that difficulty
const REC_RNG={B:"1–3.5",I:"4–5.5",A:"6–7.5",M:"8–9.5",G:"10"};
function renderRecent(){
  // the tags in use, with the arrangements of the songs that carry each: "song key|arrangement"
  const tagHas={}; let tagList=[]; try{(SONG_TAGS||[]).forEach(r=>{(tagHas[r.tag]=tagHas[r.tag]||new Set()).add(r.song+"|"+r.path)});
    tagList=Object.keys(tagHas).map(g=>[g,new Set([...tagHas[g]].map(x=>x.split("|")[0])).size]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))}catch(e){}
  if(recTag&&!tagHas[recTag])recTag="";
  const hasTag=(sg,c)=>tagHas[recTag].has(acctSongKey(sg)+"|"+tagAs([c])[0]);
  REC_LIST=Object.entries(REC_SRC).map(([sg,v])=>{if(recPath>=0)v=v.filter(c=>c.p===recPath); if(recTag)v=v.filter(c=>hasTag(sg,c)); if(recLv)v=v.filter(c=>c.t===recLv); if(recTun)v=v.filter(c=>tuneOf(sg,c.p)===recTun); if(!v.length)return null; const lw=Math.max(...v.map(c=>c.w)), lc=v.filter(c=>c.w===lw); return [sg,lw,lc]}).filter(Boolean)
    .sort((a,b)=>b[1]-a[1]||Math.min(...a[2].map(c=>c.p*9+(c.slot||0)))-Math.min(...b[2].map(c=>c.p*9+(c.slot||0))));
  // its own path toggle (hidden while the tab's path picker is already on one path)
  if(sPath>=0)recPath=-1; $("recpath").hidden=sPath>=0;
  $("recpath").innerHTML=[-1,0,1,2].map(q=>`<button type="button" data-recp="${q}" class="${["s-all","s-lead","s-rhy","s-bass"][q+1]}" aria-pressed="${recPath===q}">${q<0?"All":PATHS[q]}</button>`).join("");
  $("reclv").innerHTML=[""].concat(TIER_ORDER).map(t=>`<button type="button" data-recl="${t}" aria-pressed="${recLv===t}"${t?` style="--tc:${TIER_COL[t]}" title="Songs rated ${REC_RNG[t]}"`:` class="s-all"`}>${t?TIER_SHORT[t]:"All"}</button>`).join("");
  $("recsub").textContent=recLv||recTun||recTag||recPath>=0?`${[recPath>=0?PATHS[recPath]+" songs":"Songs",recLv?`rated ${REC_RNG[recLv]}`:"",recTun?`in ${recTun}`:"",recTag?`tagged ${tagShow(recTag)}`:""].filter(Boolean).join(" ")} by the last week they were played that way · latest week first`:"Every song by the last week it was played · latest week first";
  // (the tag list sits in the row with the path and difficulty buttons)
  {const tw=$("rectagw"), sel=document.activeElement&&document.activeElement.matches&&document.activeElement.matches("[data-rectag]");
   if(tw&&!sel)tw.innerHTML=tagList.length?`<select data-rectag aria-label="Tag"><option value="">All tags</option>${tagList.map(([g,n])=>`<option value="${esc(g)}"${g===recTag?" selected":""}>🏷 ${esc(tagShow(g))} (${n})</option>`).join("")}</select>`:""}
  {const st=$("stun"); if(st&&st.value!==recTun){if(recTun&&![...st.options].some(o=>o.value===recTun))st.insertAdjacentHTML("beforeend",`<option>${esc(recTun)}</option>`); st.value=recTun}}
  $("rectun").innerHTML=(recTun?`<span class="tunpill">${esc(recTun)} only</span><button type="button" class="clear" data-rect="" style="padding:1px 8px;font-size:.72rem">Show all tunings</button>`:"");
  const n=Math.max(1,Math.ceil(REC_LIST.length/REC_N)); recPage=Math.max(0,Math.min(recPage,n-1));
  const page=REC_LIST.slice(recPage*REC_N,recPage*REC_N+REC_N);
  $("recentlist").style.counterReset=`r ${recPage*REC_N}`;
  $("recentlist").innerHTML=page.map(([sg,lw,lc])=>{const [a,ti]=splitSong(sg), who=new Set(lc.flatMap(c=>c.who||[])), known=lc.some(c=>c.who);
    const tiers=[...new Set(lc.map(c=>c.t))].sort((x,y)=>TIER_ORDER.indexOf(x)-TIER_ORDER.indexOf(y));
    // the song's tuning on the paths it was played on: one pill if they're all the same, else per path (like the download list)
    const tp=[...new Set(lc.map(c=>c.p))].sort().map(q=>[q,tuneShow(sg,q)]).filter(x=>x[1]), tpill=(q,lab)=>{const t=tuneOf(sg,q); return `<span class="tunpill recbtn${recTun&&recTun===t?" sel":""}" data-rect="${esc(t)}" data-tip="Tuning (Song Selection List) · ${recTun===t?"click to show all tunings":`click to show only songs in ${esc(t)}`}">${lab}</span>`},
      tun=!tp.length?"":tp.every(x=>x[1]===tp[0][1])?tpill(tp[0][0],esc(tp[0][1])):tp.map(([q,v])=>tpill(q,`<b style="color:${PATH_C[q]}">${"LRB"[q]}</b>: ${esc(v)}`)).join("");
    // hovering the player count: who played it that week and on which paths (like Most popular songs)
    const wp={}; lc.forEach(c=>(c.who||[]).forEach(n=>{(wp[n]=wp[n]||new Set()).add(c.p)}));
    const whoTip=`${ti} — ${who.size} player${who.size===1?"":"s"}\n\nWeek ${lw}\n`+Object.entries(wp).sort((a,b)=>b[1].size-a[1].size||a[0].localeCompare(b[0])).map(([n,ps])=>`• ${n} · ${[...ps].sort().map(q=>PATHS[q]).join(", ")}`).join("\n");
    const tipTxt=`${ti} — Week ${lw}\n`+lc.map(c=>`${PATHS[c.p]} ${TIER_LABEL[c.t]}${c.diff!=null?" ("+c.diff+")":""}`).join("\n");
    return `<li data-tip="${esc(tipTxt)}"><div><b class="songlink" data-band="${esc(a)}" data-song="${esc(ti)}">${esc(ti)}${tagIco(sg,tagAs(lc))}</b><small><span data-band="${esc(a)}" class="bandlink">${esc(a)}</span> · week ${lw}</small><div class="chips">${tiers.map(t=>`<span class="lvchip lvbtn${recLv===t?" sel":""}" data-recl="${t}" style="--tc:${TIER_COL[t]}" title="${recLv===t?"Show all difficulties":`Show only songs rated ${REC_RNG[t]}`}">${TIER_SHORT[t]||TIER_LABEL[t]}</span>`).join("")}${songRateBox(lc)}${tun}</div></div><span class="cnt"${known?` data-tip="${esc(whoTip)}"`:""}>${songPill(sg,IG_LATEST(sg))}<b>${known?who.size:"–"}</b>players attempted</span></li>`}).join("")||`<li class="empty">No songs on record for ${esc(sHost||"this filter")}.</li>`;
  const wk=page.length?(page[0][1]===page[page.length-1][1]?`week ${page[0][1]}`:`weeks ${page[0][1]}–${page[page.length-1][1]}`):"";
  const bt=(to,lab,ti)=>`<button type="button" data-recpg="${to}"${to===recPage||to<0||to>=n?" disabled":""} title="${ti}">${lab}</button>`;
  $("recpg").innerHTML=n>1?`${bt(0,"«","Newest")}${bt(recPage-1,"‹ Newer","Newer songs")}<span>Page ${recPage+1} of ${n}${wk?` · ${wk}`:""}</span>${bt(recPage+1,"Older ›","Older songs")}${bt(n-1,"»","Earliest records")}`:""}
// the difficulty toggle, or a difficulty chip on a song (the one that's on goes back to all)
document.addEventListener("click",e=>{const b=e.target.closest("[data-recl]"); if(!b)return; e.stopPropagation(); tip.hidden=true; const t=b.dataset.recl; recLv=recLv===t?"":t; recPage=0; renderRecent()});
document.addEventListener("click",e=>{const b=e.target.closest("[data-recp]"); if(!b)return; recPath=+b.dataset.recp; recPage=0; renderRecent()});
// the tag list shows only songs whose arrangement has that tag
document.addEventListener("change",e=>{const s=e.target.closest("[data-rectag]"); if(!s)return; recTag=s.value; recPage=0; renderRecent()});
// a tuning pill on a song shows only songs in that tuning (the one that's on, or Show all tunings, goes back to all)
document.addEventListener("click",e=>{const b=e.target.closest("[data-rect]"); if(!b)return; e.stopPropagation(); tip.hidden=true; const t=b.dataset.rect; recTun=!t||recTun===t?"":t; recPage=0; renderRecent()});
document.addEventListener("click",e=>{const b=e.target.closest("[data-recpg]"); if(!b||b.disabled)return; recPage=+b.dataset.recpg; renderRecent();
  const h=$("recentlist").closest("section"), r=h.getBoundingClientRect(); if(r.top<0)scrollTo({top:scrollY+r.top-70,behavior:"smooth"})});
// Song lookup: search the titles of every song played (this path, this host), and/or filter by tuning (Song Selection List)
let sqQ="", sqTun="";   // (sqTun stays empty: the tuning picker filters Recently played)
function renderSongLookup(){const el=$("sqres"); if(!el)return;
  const groups={}; songCards.forEach(c=>{const k=c.song.toLowerCase(); (groups[k]=groups[k]||{song:c.song,artist:c.artist,title:c.title,cs:[]}).cs.push(c)});
  const G=Object.values(groups), tunes=new Set();
  G.forEach(g=>[0,1,2].forEach(p=>{const t=tuneOf(g.song,p); if(t)tunes.add(t)}));
  const sel=$("stun"); sel.innerHTML=`<option value="">Any tuning</option>`+[...tunes].sort((a,b)=>a.localeCompare(b)).map(t=>`<option${t===recTun?" selected":""}>${esc(t)}</option>`).join(""); sel.hidden=!tunes.size;
  tagsLoad();
  if(!sqQ&&!sqTun){el.innerHTML=`<p class="dim sqhint">Type part of a song title or a tag to find it. ${G.length} different songs played${sPath>=0?` on ${PATHS[sPath]}`:""}.</p>`;return}
  const q=sqQ.toLowerCase(), paths=g=>[...new Set(g.cs.map(c=>c.p))].sort();
  const hits=G.filter(g=>(!q||g.title.toLowerCase().includes(q)||tagsOf(g.song).some(t=>t.tag.includes(q)))&&(!sqTun||paths(g).some(p=>tuneOf(g.song,p)===sqTun)))
    .sort((a,b)=>Math.max(...b.cs.map(c=>c.w))-Math.max(...a.cs.map(c=>c.w)));
  if(!hits.length){el.innerHTML=`<div class="empty">No songs found${q?` with “${esc(sqQ)}” in the title`:""}${sqTun?` in ${esc(sqTun)}`:""}.</div>`;return}
  const rows=hits.slice(0,40).map(g=>{const ps=paths(g), last=Math.max(...g.cs.map(c=>c.w)), lv=[...new Set(g.cs.map(c=>c.t))].sort((a,b)=>TIER_ORDER.indexOf(a)-TIER_ORDER.indexOf(b));
    const tn=ps.map(p=>[p,tuneShow(g.song,p)]).filter(x=>x[1]), same=tn.length&&tn.every(x=>x[1]===tn[0][1]);
    return `<tr><td><b class="golink" data-goband="${esc(g.artist)}" data-gosong="${esc(g.title)}" title="Show this song in Band lookup">${esc(g.title)}${tagIco(g.song,tagAs(g.cs))}</b>${songRateBox(g.cs)}${songPill(g.song,IG_LATEST(g.song))}<small class="golink" data-goband="${esc(g.artist)}" title="Show this band in Band lookup">${esc(g.artist)}</small>${tagChips(g.song,tagAs(g.cs))}</td>
      <td><div class="chips">${lv.map(t=>`<span class="lvchip" style="--tc:${TIER_COL[t]}" title="${TIER_LABEL[t]||t}">${TIER_SHORT[t]||t}</span>`).join("")}</div></td>
      <td class="sqp">${ps.map(p=>`<span style="color:${PATH_C[p]}">${"LRB"[p]}</span>`).join(" ")}</td>
      <td class="sqt">${same?esc(tn[0][1]):tn.map(([p,t])=>`<b style="color:${PATH_C[p]}">${"LRB"[p]}</b>: ${esc(t)}`).join("<br>")||`<span class="dim" title="Not in the Song Selection List's tuning columns">?</span>`}</td>
      <td class="r"><span${SB.weeks[last]?` class="golink" data-sbw="${last}" title="Open Week ${last} on the Scoreboard"`:""}>Wk ${last}</span><small>${g.cs.length}×</small></td></tr>`}).join("");
  el.innerHTML=`<div class="bandscroll"><table class="bandtbl sqtbl"><thead><tr><th>Song</th><th>Levels</th><th>Paths</th><th>Tuning</th><th class="r">Last played</th></tr></thead><tbody>${rows}</tbody></table></div>${hits.length>40?`<p class="dim">Showing the 40 most recent of ${hits.length} songs. Type more to narrow it down.</p>`:""}`}
// ---------- Song tags: players tag each path of a song with short words (song_tags) ----------
let SONG_TAGS=null, tagsLoading=false;
const tagNorm=t=>String(t||"").replace(/\s+/g," ").trim().toLowerCase().slice(0,24), tagShow=t=>t.charAt(0).toUpperCase()+t.slice(1);
async function tagsLoad(force){if(tagsLoading||(SONG_TAGS&&!force)||!ACCT.sb)return; tagsLoading=true;
  try{const {data,error}=await ACCT.sb.from("song_tags_public").select("id,song,path,tag,player,created_at,mine").limit(20000); if(!error){SONG_TAGS=tagsLegacy(data||[]); if(!$("view-songs").hidden){renderSongLookup(); try{if(!document.activeElement||!document.activeElement.matches("[data-rectag]"))renderRecent()}catch(e){}} tagRedraw(); tagIcoRefresh()}}finally{tagsLoading=false}}
// Tags made before they were kept for each arrangement (Nov 15, 2026) were saved under the path of the card they were made
// on. Where every card of the song on that path plays one other arrangement (a Rhythm card on the Lead arrangement, an
// Alternate Lead), they belong to that arrangement and are shown there. (Only how they're read: the saved rows stay as they are.)
function tagsLegacy(rows){try{const C=tagCodes(), ix={};
    Object.entries(SB.weeks).forEach(([w,ch])=>ch.forEach(c=>{if(!c[3])return; const k=acctSongKey(c[3])+"|"+c[0]; (ix[k]=ix[k]||new Set()).add(arrP(w,c[0],c[1]))}));
    rows.forEach(r=>{if(!(r.created_at&&r.created_at<"2026-11-15T18:00:00")||!(r.path>=0&&r.path<=2))return; const s=ix[r.song+"|"+r.path];
      if(s&&s.size===1){const a=C.indexOf([...s][0]); if(a>=0)r.path=a}})}catch(e){}
  return rows}
// the tags on a song (one path, or all of them): [{tag, n, mine}] most used first
// path: one arrangement, or a list of them (an empty list or nothing: every arrangement)
function tagsOf(song,path){const k=acctSongKey(song), me=ACCT.user&&ACCT.user.id, m={};
  if(Array.isArray(path)){const ps=path.map(String); if(!ps.length)path=null; else{const all=[]; ps.forEach(p=>(SONG_TAGS||[]).forEach(r=>{if(r.song===k&&String(r.path)===p)all.push(r)}));
    all.forEach(r=>{const x=m[r.tag]=m[r.tag]||{tag:r.tag,n:0,mine:false,who:new Set()}; if(!x.who.has(r.player+"|"+r.path)){x.who.add(r.player+"|"+r.path); x.n++} if(me&&r.mine)x.mine=true});
    return Object.values(m).sort((a,b)=>b.n-a.n||a.tag.localeCompare(b.tag))}}
  (SONG_TAGS||[]).forEach(r=>{if(r.song!==k||(path!=null&&r.path!==path))return; const x=m[r.tag]=m[r.tag]||{tag:r.tag,n:0,mine:false,who:new Set()}; if(!x.who.has(r.player+"|"+r.path)){x.who.add(r.player+"|"+r.path); x.n++} if(me&&r.mine&&(path==null||r.path===path))x.mine=true});
  return Object.values(m).sort((a,b)=>b.n-a.n||a.tag.localeCompare(b.tag))}
function tagChips(song,ps){const T=tagsOf(song,ps||[]).slice(0,4);
  return T.length?`<span class="tagrow">${T.map(t=>`<span class="tagchip" data-tagsong="${esc(song)}" data-tagps="${ps.join(",")}">${esc(tagShow(t.tag))}</span>`).join("")}</span>`:""}
// The tag button: a small tag next to a song's name, wherever the song is shown. It opens the tag window; it's lit when
// the song has tags, and its hover text lists them. ps: the arrangements of the song shown there.
// (functions, not constants: a list can draw before a constant declared here is ready)
// Tags belong to a song's arrangement, not just its path: Lead, Rhythm, Bass, and the bonus and alternate ones
// (Alternate Lead and so on). An arrangement is its place in this list (0-8; the first three are the paths, as before).
function tagCodes(){return ["L","R","B","BL","BR","BB","AL","AR","AB"]}
function tagAName(a){const c=tagCodes()[a]; return c?arrName(c):""}
function tagAPath(a){const c=tagCodes()[a]; return c?"LRB".indexOf(c.slice(-1)):0}
// the arrangements of a list of cards ({w, p, slot}), in order
function tagAs(cs){try{const C=tagCodes(); return [...new Set(cs.map(c=>C.indexOf(c.slot!=null&&c.w!=null?arrP(c.w,c.p,c.slot):"LRB"[c.p])))].filter(a=>a>=0).sort((a,b)=>a-b)}catch(e){return []}}
function tagSvg(){return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 13.3 12.7 4.2a2 2 0 0 1 1.4-.6h4.3a2 2 0 0 1 2 2v4.3a2 2 0 0 1-.6 1.4l-9.1 9.1a2 2 0 0 1-2.8 0l-4.3-4.3a2 2 0 0 1 0-2.8Z"/><circle cx="16.4" cy="7.6" r="1.3"/></svg>`}
function tagIcoTip(T){try{return tagIcoTip0(T)}catch(e){return "Tags"}}
function tagIcoTip0(T){return T.length?`Tags: ${T.slice(0,8).map(t=>tagShow(t.tag)).join(", ")}${T.length>8?` and ${T.length-8} more`:""}\nClick to see ${tagCanEdit()?"and add ":""}tags`:tagCanEdit()?"No tags yet · click to add tags":"No tags yet"}
function tagIco(song,ps){if(!song||/^n\/a$/i.test(song))return "";
  // (a list can draw before the account and the tags are ready: the button is drawn plain and brought up to date later)
  let T=[]; try{if(ACCT){if(SONG_TAGS===null)tagsLoad(); T=tagsOf(song,ps||[])}}catch(e){}   // only the tags of the arrangements the song is shown for here
  // (the no-break space keeps the button on the same line as the last word of the name)
  return `<span class="tagnb">&nbsp;<button type="button" class="tagico${T.length?" has":""}" data-tagsong="${esc(song)}" data-tagps="${(ps||[]).join(",")}" data-tip="${esc(tagIcoTip(T))}" aria-label="Tags">${tagSvg()}</button></span>`}
// once the tags have loaded (or changed), every tag button on the page is brought up to date
function tagIcoRefresh(){document.querySelectorAll(".tagico").forEach(b=>{const T=tagsOf(b.dataset.tagsong,(b.dataset.tagps||"").split(",").filter(Boolean)); b.classList.toggle("has",!!T.length); b.dataset.tip=tagIcoTip(T)})}
{const t=setInterval(()=>{try{if(SONG_TAGS){clearInterval(t);return} if(ACCT.sb&&document.querySelector(".tagico"))tagsLoad()}catch(e){}},1500)}
// (first in line, so a tag button inside a song's name doesn't also open the song)
document.addEventListener("click",e=>{const o=e.target.closest(".tagico"); if(!o)return; e.preventDefault(); e.stopPropagation(); tip.hidden=true;
  tagOpen(o.dataset.tagsong,(o.dataset.tagps||"").split(",").filter(Boolean).map(Number),typeof sPath!=="undefined"?sPath:-1)},true);
let TAGDLG=null;   // {song, ps, path}
// techniques to pick from (any other tag can still be typed in): guitar for Lead and Rhythm, and bass
const TAG_TECH={g:["Bends","Pre-bends","Slides","Hammer-ons","Pull-offs","Legato","Tapping","Harmonics","Pinch harmonics","Palm mutes","Fret-hand mutes","Vibrato","Tremolo picking","Whammy bar","Power chords","Open chords","Barre chords","Double stops","Arpeggios","Fingerpicking","Strumming","Alternate picking","Hybrid picking","Sweep picking","String skipping","Fast runs","Syncopation","Odd time","Sustains"],
  b:["Fingerstyle","Picking","Slap","Pop","Octaves","Walking bass","Slides","Hammer-ons","Pull-offs","Harmonics","Palm mutes","Ghost notes","Vibrato","Bends","Tapping","Double stops","Chords","Fast runs","String skipping","Syncopation","Odd time","Sustains"]};
function tagCanEdit(){return !!(ACCT.user&&ACCT.claim&&ACCT.claim.status==="approved")}
function tagRedraw(){const d=$("tagdlg"); if(!TAGDLG||!d||!d.open)return; const {song,ps,path}=TAGDLG, k=acctSongKey(song), me=ACCT.user&&ACCT.user.id;
  const pop=tagsOf(song,path), mine=pop.filter(t=>t.mine), edit=tagCanEdit();
  const used={}; (SONG_TAGS||[]).forEach(r=>{if(me&&r.mine&&!(r.song===k&&r.path===path))used[r.tag]=(used[r.tag]||0)+1});
  const other=Object.entries(used).filter(([t])=>!mine.some(m=>m.tag===t)).sort((a,b)=>b[1]-a[1]).slice(0,16).map(x=>x[0]);
  const row=(t,act)=>`<li class="${t.mine?"mine":""}"><span class="tagchip">${esc(tagShow(t.tag))}</span>${t.n>1||act==="pop"?`<small class="tagn" title="${t.n} player${t.n===1?"":"s"}">${t.n}</small>`:""}${edit?`<button type="button" class="tagtog${t.mine?" on":""}" data-tagtoggle="${esc(t.tag)}" title="${t.mine?"Remove your tag":"Add this tag too"}">${t.mine?"✔":"+"}</button>`:t.mine?"<span class=\"tagtog on\">✔</span>":""}</li>`;
  $("tagbody").style.setProperty("--pc",PATH_C[tagAPath(path)]);
  $("tagbody").innerHTML=`<h3 class="taghead">🏷 Song tags</h3><p class="tagsong">${esc(song)}</p>
    <div class="seg tagpaths" role="radiogroup" aria-label="Arrangement">${ps.map(p=>`<button type="button" data-tagpath="${p}" aria-pressed="${p===path}" style="--pc:${PATH_C[tagAPath(p)]}">${tagAName(p)}</button>`).join("")}</div>
    <div class="taggrid"><div><h4>Everyone's ${tagAName(path)} tags</h4>${pop.length?`<ul class="tagl">${pop.map(t=>row(t,"pop")).join("")}</ul>`:`<p class="dim">No tags yet${edit?": be the first.":"."}</p>`}</div>
    <div><h4>Your ${tagAName(path)} tags</h4>${!edit?`<p class="dim">${ACCT.user?"Once your player claim is approved you can tag songs.":"Log in and claim your player to tag songs."}</p>`
      :`${mine.length?`<ul class="tagl">${mine.map(t=>row(t,"mine")).join("")}</ul>`:`<p class="dim">You haven't tagged it yet.</p>`}
      <p class="taglab">Enter a new tag:</p><div class="tagadd"><input type="text" maxlength="24" placeholder="Enter a tag" data-tagnew><button type="button" class="btn" data-tagaddbtn>Add</button></div>
      <p class="taglab">Techniques:</p><div class="tagused">${TAG_TECH[tagAPath(path)===2?"b":"g"].filter(t=>!mine.some(m=>m.tag===tagNorm(t))).map(t=>`<button type="button" class="tagchip tagplus" data-tagtoggle="${esc(t)}">+ ${esc(t)}</button>`).join("")}</div>
      ${other.length?`<p class="taglab">Apply a tag you've used on other songs:</p><div class="tagused">${other.map(t=>`<button type="button" class="tagchip tagplus" data-tagtoggle="${esc(t)}">+ ${esc(tagShow(t))}</button>`).join("")}</div>`:""}`}</div></div>
    <p class="dim tagnote">Tags are for each arrangement: a song can have slap on Bass and pinch harmonics on Lead, and an Alternate Lead has its own. ${SONG_TAGS===null?"Loading…":""}</p>`}
// path: the path to open on, when the song has an arrangement of it there
function tagOpen(song,ps,path){const d=$("tagdlg"); if(!d)return; const P=ps.length?ps:[0,1,2], on=q=>P.find(a=>tagAPath(a)===q); TAGDLG={song,ps:P,path:on(path)!=null?on(path):(on(sPath)!=null?on(sPath):P[0])}; if(!d.open)d.showModal(); tagRedraw(); tagsLoad(true)}
async function tagToggle(tag){if(!tagCanEdit()||!TAGDLG)return; tag=tagNorm(tag); if(!tag)return; const {song,path}=TAGDLG, k=acctSongKey(song), me=ACCT.user.id;
  const have=(SONG_TAGS||[]).find(r=>r.song===k&&r.path===path&&r.tag===tag&&r.mine);
  const {error}=have?await ACCT.sb.from("song_tags").delete().eq("id",have.id)
    :await ACCT.sb.from("song_tags").insert({song:k,path,tag,player:ACCT.claim.player,user_id:me});
  if(error){alert(/relation|does not exist|schema cache/i.test(error.message)?"Song tags aren't set up yet: run build/supabase/song_tags.sql once in Supabase.":/check constraint/i.test(error.message)?"Tags for bonus and alternate arrangements need the newer build/supabase/song_tags.sql run once in Supabase.":"Couldn't save the tag: "+error.message);return}
  // the tag log (Admin tab): who added or removed which tag
  try{await ACCT.sb.from("tag_log").insert({player:ACCT.claim.player,song,path,tag,removed:!!have})}catch(x){}
  await tagsLoad(true); if(ACCT.admin)tagLogLoad()}
document.addEventListener("click",e=>{const o=e.target.closest("[data-tagsong]"); if(o){e.preventDefault(); tagOpen(o.dataset.tagsong,(o.dataset.tagps||"").split(",").filter(Boolean).map(Number),sPath); return}
  if(e.target.closest("[data-tagclose]")){$("tagdlg").close(); return}
  const tp=e.target.closest("[data-tagpath]"); if(tp&&TAGDLG){TAGDLG.path=+tp.dataset.tagpath; tagRedraw(); return}
  const tg=e.target.closest("[data-tagtoggle]"); if(tg){tagToggle(tg.dataset.tagtoggle); return}
  const ab=e.target.closest("[data-tagaddbtn]"); if(ab){const i=$("tagbody").querySelector("[data-tagnew]"); if(i&&i.value.trim())tagToggleNew(i.value)}});
async function tagToggleNew(v){const t=tagNorm(v), k=TAGDLG&&acctSongKey(TAGDLG.song), me=ACCT.user&&ACCT.user.id;
  if((SONG_TAGS||[]).some(r=>r.song===k&&r.path===TAGDLG.path&&r.tag===t&&r.mine))return; await tagToggle(t)}
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches&&e.target.matches("[data-tagnew]")&&e.target.value.trim()){e.preventDefault(); tagToggleNew(e.target.value)}});
document.addEventListener("input",e=>{if(e.target.id!=="sq")return; sqQ=e.target.value.trim(); renderSongLookup(); try{markCrowdFav($("sqres"))}catch(err){}});
document.addEventListener("change",e=>{if(e.target.id!=="stun")return; recTun=e.target.value; recPage=0; renderRecent()});
function showBand(name){songsReady();
  const list=songCards.filter(c=>c.artist.toLowerCase()===String(name).toLowerCase());
  if(!list.length){$("bcard").innerHTML=`<div class="empty">No challenges for “${esc(name)}”${sPath<0?"":" on "+PATHS[sPath]}. Pick a band from the list as you type.</div>`;return}
  if(list[0].artist!==bandName){bandPathF=null;bandSong=null;}
  name=list[0].artist; bandName=name; $("bq").value=name;
  const rated=list.filter(c=>c.diff!=null&&c.diff>0&&!c.cont), avg=rated.length?rated.reduce((a,c)=>a+c.diff,0)/rated.length:null;
  const scores=list.reduce((a,c)=>a+(c.n||0),0);
  if(bandPathF!=null&&!list.some(c=>c.p===bandPathF))bandPathF=null;
  if(bandSong&&!list.some(c=>c.title.toLowerCase()===bandSong.toLowerCase()))bandSong=null;
  const shown=list.filter(c=>(!bandTier||(bandTierAvg?c.ta:c.t)===bandTier)&&(bandPathF==null||c.p===bandPathF)&&(!bandSong||c.title.toLowerCase()===bandSong.toLowerCase()));
  const bySong={}; shown.forEach(c=>(bySong[c.title]=bySong[c.title]||[]).push(c));
  const lastW=v=>Math.max(...v.map(c=>c.w));
  const avgR=v=>{const r=v.filter(c=>!c.cont&&c.diff!=null&&c.diff>0); return r.length?r.reduce((a,c)=>a+c.diff,0)/r.length:null}, minT=v=>Math.min(...v.map(c=>TIER_ORDER.indexOf(c.t))), minP=v=>Math.min(...v.map(c=>c.p));
  const SORTK={song:(a,b)=>a[0].localeCompare(b[0]),levels:(a,b)=>minT(a[1])-minT(b[1]),paths:(a,b)=>minP(a[1])-minP(b[1])||new Set(b[1].map(c=>c.p)).size-new Set(a[1].map(c=>c.p)).size,
    ratings:(a,b)=>{const x=avgR(a[1]), y=avgR(b[1]); return x==null?(y==null?0:1):y==null?-1:x-y},challenges:(a,b)=>a[1].length-b[1].length,weeks:(a,b)=>lastW(a[1])-lastW(b[1])};
  const songsArr=Object.entries(bySong).sort((a,b)=>{const r=SORTK[bandSort.k](a,b); return (bandSort.k==="ratings"&&(avgR(a[1])==null||avgR(b[1])==null)?r:r*bandSort.d)||lastW(b[1])-lastW(a[1])||a[0].localeCompare(b[0])});
  const th=(k,lab,cls,tipT)=>`<th class="bsort${cls?" "+cls:""}${bandSort.k===k?" on":""}" data-bsort="${k}" data-tip="${esc((tipT?tipT+"\n\n":"")+"Click to sort by "+lab.toLowerCase()+(bandSort.k===k?" (click again to reverse)":""))}">${lab}${bandSort.k===k?`<i>${bandSort.d>0?"▲":"▼"}</i>`:""}</th>`;
  const tierCount=TIER_ORDER.map(t=>[t,new Set(list.filter(c=>c.t===t).map(c=>c.title.toLowerCase())).size]).filter(x=>x[1]);
  const tierTotal=tierCount.reduce((a,x)=>a+x[1],0);
  const weeks=list.map(c=>c.w);
  $("bcard").innerHTML=`<div class="pc">
    <div>
      <h3>${esc(name)}</h3>
      <div class="tierbar">${tierCount.map(([t,k])=>`<span style="--tc:${TIER_COL[t]};width:${k/tierTotal*100}%" title="${TIER_LABEL[t]}: ${k} song${k===1?"":"s"}"></span>`).join("")}</div>
      <div class="chips bchips">${(()=>{const pill=([t,k])=>`<button type="button" class="lvchip lvbtn${bandTier===t?" sel":""}" data-btier="${t}" aria-pressed="${bandTier===t}" style="--tc:${TIER_COL[t]}" title="${k} different song${k===1?"":"s"} at ${TIER_LABEL[t]} · click to show only these">${TIER_SHORT[t]||TIER_LABEL[t]}</button>`;
        const r1=tierCount.filter(([t])=>"BIA".includes(t)).map(pill).join(""), r2=tierCount.filter(([t])=>"MG".includes(t)).map(pill).join("");
        return `${r1?`<div class="brow1">${r1}</div>`:""}${r2||bandTier?`<div class="brow1">${r2}${bandTier?`<button type="button" class="clear" data-btier="" style="padding:1px 8px;font-size:.72rem">Show all levels</button>`:""}</div>`:""}${(()=>{const fp=bandPathF!=null?bandPathF:sPath;return fp>=0?`<div class="brow1"><span class="pth" style="--pc:${PATH_C[fp]}">${PATHS[fp]} only</span><button type="button" class="clear" data-bpath="" style="padding:1px 8px;font-size:.72rem">Show all paths</button></div>`:""})()}${bandSong?`<div class="brow1"><span class="songf">♪ ${esc(bandSong)}</span><button type="button" class="clear" data-bsong="" style="padding:1px 8px;font-size:.72rem">Show all songs</button></div>`:""}`})()}</div>
      <div class="stats">
        <div><small>Challenges</small><b>${list.length}</b></div>
        <div><small>Different songs</small><b>${songsArr.length}</b></div>
        <div><small>Average rating</small><b>${avg!=null?avg.toFixed(1):"–"}</b></div>
        <div><small>Scores posted</small><b>${scores}</b><span class="sub"> ${sYear?"in "+sYear:"since wk __SBMIN__"}</span></div>
        <div><small>First featured</small><b${SB.weeks[Math.min(...weeks)]?` data-sbw="${Math.min(...weeks)}" title="Open Week ${Math.min(...weeks)} on the Scoreboard"`:""}>Wk ${Math.min(...weeks)}</b></div>
        <div><small>Latest</small><b${SB.weeks[Math.max(...weeks)]?` data-sbw="${Math.max(...weeks)}" title="Open Week ${Math.max(...weeks)} on the Scoreboard"`:""}>Wk ${Math.max(...weeks)}</b></div>
      </div>
    </div>
    <div style="min-width:0"><div class="bandscroll"><table class="bandtbl"><thead><tr>${th("song","Song")}${th("levels","Levels")}${th("paths","Paths")}${th("ratings","Ratings","r")}${th("challenges","Challenges","r","How many challenges used this song. Each path counts separately, so one week on Lead, Rhythm and Bass is 3.")}${th("weeks","Weeks","r")}</tr></thead><tbody>${
      songsArr.map(([ti,v])=>{const lv=[...new Set(v.map(c=>c.t))].sort((a,b)=>TIER_ORDER.indexOf(a)-TIER_ORDER.indexOf(b));const ps=[...new Set(v.map(c=>c.p))].sort();const r=[...new Set(v.filter(c=>!c.cont).map(c=>c.diff).filter(d=>d!=null&&d>0))].sort((a,b)=>a-b);const ws=[...new Set(v.map(c=>c.w))].sort((a,b)=>b-a);
        return `<tr><td><b>${esc(ti)}${tagIco(name+" - "+ti,tagAs(v))}</b>${songRateBox(v)}${songPill(name+" - "+ti,IG_LATEST(name+" - "+ti))}</td><td><div class="chips">${lv.map(t=>`<span class="lvchip lvclick" data-btier="${t}" style="--tc:${TIER_COL[t]}" title="Show only ${TIER_LABEL[t]} songs">${TIER_SHORT[t]||TIER_LABEL[t]}</span>`).join("")}</div></td>${(()=>{ // paths and ratings follow the arrangement actually played (like the rating boxes): a Lead challenge played on the
          // Rhythm arrangement counts as Rhythm, and a bonus or alternate arrangement gets its own line
          const codeOf=c=>c.slot!=null?arrP(c.w,c.p,c.slot):"LRB"[c.p], codes=ARR_CODES.filter(k=>v.some(c=>codeOf(c)===k));
          const chip=k=>{if(k.length===1){const p="LRB".indexOf(k); return `<span class="pth lvclick${bandPathF===p?" sel":""}" data-bpath="${p}" style="--pc:${PATH_C[p]}" title="Show only ${PATHS[p]} songs">${PATHS[p]}</span>`}
            return `<span class="pth" style="--pc:${arrC(k)}" title="The song's ${arrName(k)} arrangement">${arrName(k).replace(/^Alternate /,"Alt. ")}</span>`};
          return `<td><div class="pstack">${codes.map(chip).join("")}</div></td><td class="r"><div class="pstack rt">${codes.map(k=>{const rr=[...new Set(v.filter(c=>codeOf(c)===k).map(c=>c.diff).filter(d=>d!=null&&d>0))].sort((a,b)=>a-b);return `<span>${rr.join(" / ")||"–"}</span>`}).join("")}</div></td>`})()}<td class="r num">${v.length}</td><td class="r wks">${ws.map(w=>SB.weeks[w]?`<span data-sbw="${w}" title="Open Week ${w} on the Scoreboard">${w}</span>`:w).join(", ")}</td></tr>`}).join("")
    }${songsArr.length?"":`<tr><td colspan="6" class="dimtxt" style="padding:14px 0">No ${TIER_LABEL[bandTier]||""} challenges for ${esc(name)}. <button type="button" class="clear" data-btier="">Show all levels</button></td></tr>`}</tbody></table></div></div></div>`;
}
$("bq").addEventListener("change",e=>showBand(e.target.value.trim()));
$("tiers5bar").addEventListener("click",e=>{const b=e.target.closest("[data-t5]"); if(!b)return; tiers5Lv=b.dataset.t5; renderSongs()});
$("bcard").addEventListener("click",e=>{const so=e.target.closest("th[data-bsort]"); if(so){const k=so.dataset.bsort; bandSort=bandSort.k===k?{k,d:-bandSort.d}:{k,d:k==="song"||k==="levels"||k==="paths"?1:-1}; tip.hidden=true; showBand(bandName); return}const bs=e.target.closest("[data-bsong]");if(bs){e.stopPropagation();bandSong=null;showBand(bandName);return}const bp=e.target.closest("[data-bpath]");if(bp){e.stopPropagation();const p=bp.dataset.bpath===""?null:+bp.dataset.bpath;bandPathF=(p!=null&&bandPathF!==p)?p:null;if(bp.dataset.bpath===""&&sPath>=0){sPath=-1;renderSongs()}else showBand(bandName);return}const b=e.target.closest("[data-btier]");if(!b)return;e.stopPropagation();songLvToggle(b.dataset.btier||null)});
$("bq").addEventListener("keydown",e=>{if(e.key==="Enter")showBand(e.target.value.trim())});
$("view-songs").addEventListener("click",e=>{const el=e.target.closest("[data-band],[data-player]");if(!el)return;showBand(el.dataset.band||el.dataset.player);if(el.dataset.song){bandSong=el.dataset.song;bandPathF=null;showBand(bandName)}if(el.dataset.ltier){bandPathF=null;setSongLv(el.dataset.ltier);bandTierAvg=true;renderSongs();showBand(bandName)}$("bcard").closest("section").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"})});
$("spath").addEventListener("click",e=>{const b=e.target.closest("button[data-sp]");if(b){sPath=+b.dataset.sp;renderSongs()}});
try{const r=localStorage.getItem("rsc-spath");if(r!==null&&["0","1","2"].includes(r))sPath=+r}catch(e){}
// the Songs page draws when it's first opened (it's slow and most visits start elsewhere); songsReady() draws it on demand
function songsReady(){if(window.__songsStale){window.__songsStale=false; renderSongs()}}
if(!$("view-songs").hidden)renderSongs(); else window.__songsStale=true;
$("view-songs").addEventListener("mousemove",e=>{const p=e.target.closest("[data-tip]");if(!p){tip.hidden=true;return}tip.textContent=p.dataset.tip;tip.hidden=false;placeTip(e.clientX,e.clientY)});
$("view-songs").addEventListener("mouseleave",()=>tip.hidden=true);

// ---------- floating bubble showing which filters are on in the current tab ----------
const fbub=document.createElement("div"); fbub.id="fbub"; fbub.setAttribute("role","status"); fbub.setAttribute("aria-live","polite"); fbub.hidden=true; document.body.appendChild(fbub);
function curView(){return ["thisweek","level","skill","rankings","season","hosting","players","winners","songs","scores","faq"].find(k=>$("view-"+k)&&!$("view-"+k).hidden)}
function activeFilters(){
  const v=curView(), f=[];
  if((v==="hosting"||v==="players"||v==="winners")&&activeOnly)f.push(["Active players only",()=>setActiveOnly(false)]);
  if(v==="players"&&plYearF)f.push([`Year: ${plYearF}`,()=>{plYearF=null;pYear=null;renderRecords();showPlayer($("pq").value.trim())}]);
  if(v==="players"&&pYear&&pYear!==plYearF)f.push([`Player lookup: ${pYear}`,()=>{pYear=null;showPlayer($("pq").value.trim())}]);
  if(v==="players"&&ruPath>=0)f.push([`Rank changes: ${PATHS[ruPath]}`,()=>document.querySelector('#rufilter [data-rp="-1"]').click()]);
  if(v==="hosting"&&holF)f.push([`Holiday: ${holF}`,()=>{holF=null;renderLog()}]);
  if(v==="hosting"&&hostYearF)f.push([`Year: ${hostYearF}`,()=>setHostYear(null)]);
  if(v==="hosting"&&hYear&&hYear!==hostYearF)f.push([`Host lookup: ${hYear}`,()=>{hYear=null;showHost(hName)}]);
  if(v==="hosting"&&selHost)f.push([`Host: ${CATS[selHost]||selHost}`,()=>setHost(selHost)]);
  if(v==="winners"){
    if(wPath>=0)f.push([`Path: ${PATHS[wPath]}`,()=>document.querySelector('#wpath [data-rp="-1"]').click()]);
    if(wSeason)f.push([`Year: ${wSeason}`,()=>{wSeason=null;wYear=null;renderWinners()}]);
    if(wYear&&wYear!==wSeason)f.push([`Winner lookup: ${wYear}`,()=>{wYear=null;showWinner(wName);markHot()}]);
  }
  if(v==="songs"){
    if(sPath>=0)f.push([`Path: ${PATHS[sPath]}`,()=>document.querySelector('#spath [data-sp="-1"]').click()]);
    if(lvlPlayed)f.push([`Level: ${TIER_LABEL[lvlPlayed]||lvlPlayed}`,()=>songLvToggle(null)]);
    if(bandName&&bandSong)f.push([`Band lookup: ${bandSong}`,()=>{bandSong=null;showBand(bandName)}]);
    if(bandName&&bandPathF!=null)f.push([`Band lookup: ${PATHS[bandPathF]}`,()=>{bandPathF=null;showBand(bandName)}]);
  }
  if(v==="songs"&&sYear)f.push([`Year: ${sYear}`,()=>{sYear=null;renderSongs()}]);
  if(v==="songs"&&sHost)f.push([`Selected by: ${sHost}`,()=>{sHost=null;renderSongs()}]);
  if(v==="scores"&&sbFind)f.push([`Player: ${sbFind}`,()=>{sbFind="";$("sbfind").value="";sbRender()}]);
  if((v==="season"||v==="level"||v==="rankings")&&sbFind)f.push([`Player: ${sbFind}`,()=>{sbFind="";$("sbfind").value=""; plHl()}]);
  return f;
}
let fbubList=[];
function updateBubble(){
  fbubList=activeFilters();
  if(!fbubList.length){fbub.hidden=true;fbub.innerHTML="";return}
  fbub.innerHTML=`<span class="fl"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 2h13l-5 6.2V14l-3-1.6V8.2z" fill="currentColor"/></svg>Filter${fbubList.length===1?"":"s"} on</span>`+
    fbubList.map(([t],i)=>`<span class="fc">${esc(t)}<button type="button" data-fx="${i}" aria-label="Remove filter: ${esc(t)}" title="Remove this filter">✕</button></span>`).join("")+
    (fbubList.length>1?`<button type="button" class="fall" data-fx="all">Clear all</button>`:"");
  fbub.hidden=false;
}
fbub.addEventListener("click",e=>{
  const b=e.target.closest("[data-fx]"); if(!b)return; e.stopPropagation();
  if(b.dataset.fx==="all")fbubList.slice().reverse().forEach(([,fn])=>fn()); else fbubList[+b.dataset.fx][1]();
  updateBubble();
});
document.addEventListener("click",()=>setTimeout(updateBubble,0));
document.addEventListener("input",()=>setTimeout(updateBubble,0));
document.addEventListener("change",()=>setTimeout(updateBubble,0));
updateBubble();

// ---------- hover a player's name on Players or Winners to see all their medals ----------
const mcard=document.createElement("div"); mcard.id="mcard"; mcard.hidden=true; mcard.setAttribute("aria-hidden","true"); document.body.appendChild(mcard);
const medalCache={};
function allMedalsHtml(name){
  if(medalCache[name]!=null)return medalCache[name];
  let html="";
  const p=byName[name];
  if(p){const m=medalsFor(p); if(m)html+=`<div class="ms">Player medals</div>${m}`}
  if(WR.wins[name]){
    const per=playerWeekWins(name,-1), done=SB_W.filter(w=>w<cur[0]);
    let best=null; done.forEach(w=>{if(per[w][1]>0&&(!best||per[w][1]>per[best][1]))best=w});
    let run=0,bestRun=0; done.slice().sort((a,b)=>a-b).forEach(w=>{run=per[w][1]>0?run+1:0; if(run>bestRun)bestRun=run});
    const ties=[]; done.forEach(w=>(SB.weeks[w]||[]).forEach(card=>{if(card[7])return;const el=card[6].filter(x=>canWin(x)); if(el.length<2)return; if(SB.names[el[0][0]].replace(/[*~]+$/,"")!==name)return; if(Math.round((el[0][1]-el[1][1])*100)===0)ties.push(w)}));
    const v=wv(name,-1), m=winMedals(per,done,best?per[best][1]:0,bestRun,v?v[1]:0,tripleWeeks(name,done),ties,podiumCounts(name,done),rivalryWins(name,done),[0,1,2].map(i=>uncrownedWins(name,done,-1,i)),(()=>{try{return seasonTrophies(name,done,-1)}catch(e){return []}})());
    if(m)html+=`<div class="ms">Win medals</div>${m}`;
  }
  return medalCache[name]=html;
}
function placeCard(x,y){const w=mcard.offsetWidth,h=mcard.offsetHeight;mcard.style.left=Math.max(8,Math.min(x+14,innerWidth-w-8))+"px";mcard.style.top=Math.max(8,(y+16+h>innerHeight-8?y-h-12:y+16))+"px"}

// ---------- hosting medals: total weeks hosted, weeks hosted in a row, Host of the year, and each calendar year hosted ----------
const HOST_TOTAL_STEPS=[1,5,10,25,50,75,100,150,200,250,300];
const HOST_STREAK_STEPS=[2,3,4,5,10,15,20,25,30,40,50,75,100];
const HOST_COL=["#ffd36e","#ffb347","#ff8c42","#ff6b6b","#f05ca8","#c86bfa","#8f7bff","#5b9dff","#3fd0e0","#4fe3a8"];
const hostCol=(i,n)=>HOST_COL[Math.min(HOST_COL.length-1,Math.round((n<=1?1:i/(n-1))*(HOST_COL.length-1)))];
function micSvg(col){return `<svg viewBox="0 0 28 30" aria-hidden="true"><circle cx="14" cy="15" r="12" fill="${col}"/><rect x="11" y="6" width="6" height="11" rx="3" fill="#1a1406" opacity=".78"/><path d="M8.5 13.5a5.5 5.5 0 0 0 11 0M14 19v4M10.5 23h7" fill="none" stroke="#1a1406" stroke-width="1.8" stroke-linecap="round" opacity=".78"/><path d="M6 11a9 9 0 0 1 5-5.5" stroke="rgba(255,255,255,.5)" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`}
function chainSvg(col){return `<svg viewBox="0 0 28 30" aria-hidden="true"><circle cx="14" cy="15" r="12" fill="${col}"/><rect x="5.5" y="11.5" width="10" height="7" rx="3.5" fill="none" stroke="#1a1406" stroke-width="2.2" opacity=".78"/><rect x="12.5" y="11.5" width="10" height="7" rx="3.5" fill="none" stroke="#1a1406" stroke-width="2.2" opacity=".78"/><path d="M6 11a9 9 0 0 1 5-5.5" stroke="rgba(255,255,255,.5)" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`}
// Host of the year: whoever hosted the most weeks in a calendar year (shared on a tie), awarded once the year is over.
// Silver and Bronze host of the year: second and third place that year, counted like a podium (two hosts sharing
// first are followed by third place, so there's no silver that year)
const HOST_YEAR=(()=>{const by={}, last={}; WEEKS.forEach(([w,d,h],i)=>{if(i>curIdx)return; const y=d.slice(0,4); last[y]=w; if(!h||h===LOST)return; const c=by[y]=by[y]||{}; c[h]=(c[h]||0)+1});
  const out={}; Object.keys(last).sort().slice(0,-1).forEach(y=>{const c=by[y]; if(!c)return; const mx=Math.max(...Object.values(c)); out[y]={n:mx,who:Object.keys(c).filter(h=>c[h]===mx),w:last[y],pod:{}};
    const L=Object.keys(c).sort((a,b)=>c[b]-c[a]); L.forEach(h=>{const place=1+L.filter(x=>c[x]>c[h]).length; if(place===2||place===3)(out[y].pod[place]=out[y].pod[place]||{n:c[h],who:[]}).who.push(h)})}); return out})();
// a golden old-school microphone (grille head on a yoke, stem and base), glowing like the gold medals
var hoyN=0;
const HOY_METAL={1:["#b8862a","#fff2b0","#f5c84a","#9a6b18","#7a5512","#3a2608"],2:["#8a93a3","#ffffff","#cfd6e0","#737d8d","#4a5361","#252b36"],3:["#8f4f24","#ffd6ad","#d98a4e","#6e3a18","#5a2e12","#2e1708"]};   // gold, silver, bronze: gradient (4), outline, grille slots
function hostYearSvg(place){const u=++hoyN, g="hoyg"+u, h="hoyh"+u, [c0,c1,c2,c3,d,slot]=HOY_METAL[place||1];
  const slots=[4.3,6.6,8.9,11.2].map(y=>`<rect x="9.9" y="${y}" width="8.2" height="1.15" rx=".57" fill="${slot}" opacity=".85"/>`).join("");
  return `<svg viewBox="0 0 28 30" aria-hidden="true" style="overflow:visible"><defs><linearGradient id="${g}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${c0}"/><stop offset=".35" stop-color="${c1}"/><stop offset=".6" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient><filter id="${h}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3.3"/></filter></defs>
<g class="podhalo" filter="url(#${h})"><rect x="7.5" y="1" width="13" height="15" rx="6" fill="${c2}" opacity=".9"/><rect x="7" y="22" width="14" height="6.5" rx="3" fill="${c2}" opacity=".8"/></g>
<path d="M7.3 9.6c0 6 3 9.1 6.7 9.1s6.7-3.1 6.7-9.1" fill="none" stroke="${d}" stroke-width="2.4" stroke-linecap="round"/><path d="M7.3 9.6c0 6 3 9.1 6.7 9.1s6.7-3.1 6.7-9.1" fill="none" stroke="url(#${g})" stroke-width="1.4" stroke-linecap="round"/>
<rect x="12.7" y="18.4" width="2.6" height="5.4" fill="url(#${g})" stroke="${d}" stroke-width=".7"/>
<rect x="9.2" y="22.9" width="9.6" height="2.4" rx="1.1" fill="url(#${g})" stroke="${d}" stroke-width=".7"/><rect x="6.6" y="24.8" width="14.8" height="3.6" rx="1.8" fill="url(#${g})" stroke="${d}" stroke-width=".8"/>
<rect x="8.6" y="1.2" width="10.8" height="14.6" rx="5.4" fill="url(#${g})" stroke="${d}" stroke-width=".9"/>${slots}<rect x="13.25" y="1.6" width="1.5" height="13.8" fill="${c1}" opacity=".55"/>
<circle cx="7.3" cy="9.6" r="1.2" fill="url(#${g})" stroke="${d}" stroke-width=".6"/><circle cx="20.7" cy="9.6" r="1.2" fill="url(#${g})" stroke="${d}" stroke-width=".6"/>
<path d="M10.2 3.2a4.6 4.6 0 0 1 2.6-1.4" stroke="#fff" stroke-width="1" fill="none" stroke-linecap="round" opacity=".75"/></svg>`.replace(/\n/g,"")}
const hostMedalCache={};
function hostMedals(name){
  if(hostMedalCache[name]!=null)return hostMedalCache[name];
  const ws=[]; WEEKS.forEach(([w,d,h],i)=>{if(i<=curIdx&&h===name)ws.push([w,d])});
  if(!ws.length)return hostMedalCache[name]="";
  const rec=w=>` (collected Week ${w})`, rows=[];
  const mk=(svg,col,num,tip)=>`<span class="medal-m wm" style="--ec:${col}" data-tip="${tip}">${svg}<b>${num}</b></span>`;
  const tot=HOST_TOTAL_STEPS.filter(x=>ws.length>=x);
  if(tot.length)rows.push(tot.map((x,i)=>{const c=hostCol(i,HOST_TOTAL_STEPS.length);return mk(micSvg(c),c,x,`${x}-week host medal · hosted ${x}+ week${x===1?"":"s"}${rec(ws[x-1][0])}`)}));
  // weeks hosted in a row
  let run=0,best=0,prev=null; const reachAt={};
  ws.forEach(([w])=>{run=prev===w-1?run+1:1;prev=w;if(run>best)best=run;HOST_STREAK_STEPS.forEach(x=>{if(run>=x&&reachAt[x]==null)reachAt[x]=w})});
  const st=HOST_STREAK_STEPS.filter(x=>best>=x);
  if(st.length)rows.push(st.map((x,i)=>{const c=hostCol(i,HOST_STREAK_STEPS.length);return mk(chainSvg(c),c,x,`${x}-week hosting streak medal · hosted ${x} weeks in a row${rec(reachAt[x])}`).replace('<span class="medal-m wm"',`<span class="medal-m wm" data-hl="${weekRange(reachAt[x],x)}" style="cursor:pointer"`)}));
  // Host of the year (most weeks hosted that calendar year)
  // ...and Silver and Bronze host of the year (second and third most): the same microphone in that metal; gold first, then by year
  const hoy=[]; [1,2,3].forEach(pl=>Object.keys(HOST_YEAR).forEach(y=>{const H=pl===1?HOST_YEAR[y]:HOST_YEAR[y].pod[pl]; if(!H||!H.who.includes(name))return; const others=H.who.filter(x=>x!==name);
    hoy.push(mk(hostYearSvg(pl),HOY_METAL[pl][2],"’"+y.slice(2),`${["Host","Silver host","Bronze host"][pl-1]} of the year ${y} · hosted the ${["most","second-most","third-most"][pl-1]} weeks in ${y} (${H.n})${others.length?` · shared with ${others.join(", ")}`:""}${rec(HOST_YEAR[y].w)}`).replace('class="medal-m wm"','class="medal-m wm hoy"'))}));
  if(hoy.length)rows.push(hoy);
  // one medal for every calendar year hosted
  const yrs={}; ws.forEach(([w,d])=>{const y=d.slice(0,4);(yrs[y]=yrs[y]||[]).push(w)});
  const ys=Object.keys(yrs).sort();
  // styled like the lunar year medallions: animal of the lunar year that starts in that calendar year, colored by its element
  rows.push(ys.map(y=>{const l=LNY.find(x=>x[0].startsWith(y)), ly=l?{animal:l[1],element:l[2]}:null, col=ly?ELEMENT_COL[ly.element]:"#ffb347";
    return `<span class="medal-m zod" style="--ec:${col}" data-tip="${y} host medal · Hosted at least once in ${ly?`the Year of the ${ly.element} ${ly.animal}`:y}${rec(yrs[y][0])}"><span class="ani">${ly?ANIMAL_EMOJI[ly.animal]:"🎙️"}</span><b>’${y.slice(2)}</b></span>`}));
  return hostMedalCache[name]=rows.map((r,i)=>`<div class="medals${i===rows.length-1?" yrm":""}">${r.join("")}</div>`).join("");
}
$("filterbar").addEventListener("mousemove",e=>{const p=e.target.closest("[data-tip]");if(!p){tip.hidden=true;return}tip.textContent=p.dataset.tip;tip.hidden=false;placeTip(e.clientX,e.clientY)});
$("filterbar").addEventListener("mouseleave",()=>tip.hidden=true);
if(selHost&&hosts[selHost])$("hmedals").innerHTML=hostMedals(selHost);
// hover a host's name to see their hosting medals

// ---------- host lookup ----------
$("hlist").innerHTML=hostList.map(h=>`<option value="${esc(h.name)}"></option>`).join("");
function showHost(name){
  const h=hosts[name];
  if(!h){$("hcard").innerHTML=`<div class="empty">No host named “${esc(name)}”. Pick a name from the list as you type.</div>`;return}
  hName=name; $("hq").value=name;
  const all=[]; WEEKS.forEach(([w,d,ho],i)=>{if(i<=curIdx&&ho===name)all.push(w)});
  // a sign-up (week with no host in the sheet yet) shows like a scheduled week
  const signedBy=w=>typeof ACCT!=="undefined"&&ACCT&&acctOn()&&ACCT.hostSign[w]?ACCT.hostSign[w].player:null;
  const same=x=>!!x&&x.toLowerCase()===name.toLowerCase();
  const future=WEEKS.filter(([w,d,ho],i)=>i>=curIdx&&(ho===name||!ho&&same(signedBy(w)))).map(x=>x[0]);
  if(typeof ACCT!=="undefined"&&ACCT&&acctOn())Object.values(ACCT.hostSign).forEach(s=>{if(same(s.player)&&s.week>WEEKS[WEEKS.length-1][0])future.push(s.week)});
  const yearOf=w=>WEEKS[w-1][1].slice(0,4);
  const years=[...new Set(all.map(yearOf))];
  if(hYear&&!WEEKS.some(([w,d],i)=>i<=curIdx&&d.slice(0,4)===hYear))hYear=null;
  const ws=hYear?all.filter(w=>yearOf(w)===hYear):all;
  // longest run of weeks hosted in a row
  let r=null,b=null; ws.forEach(w=>{r=r&&r[1]===w-1?[r[0],w]:[w,w]; if(!b||r[1]-r[0]>b[1]-b[0])b=r.slice()});
  const bestLen=b?b[1]-b[0]+1:0, spanStr=b?Array.from({length:bestLen},(_,i)=>b[0]+i).join(","):"";
  const fw=ws.length?WEEKS[ws[0]-1]:null, lw=ws.length?WEEKS[ws[ws.length-1]-1]:null;
  const active=cur[0]-h.last<=ACTIVE_WINDOW;
  const yearsTxt=years.length?(years.length===1?years[0]:`${years[0]}–${years[years.length-1]}`):"–";
  const col=color[name]||"var(--accent)";
  // grid: one square per week, by calendar year
  const byYear={}; WEEKS.forEach(([w,d,ho],i)=>{if(SHOW_YEARS.has(d.slice(0,4)))(byYear[d.slice(0,4)]=byYear[d.slice(0,4)]||[]).push([w,d,ho,i])});
  let grid="";
  Object.keys(byYear).forEach(y=>{
    const arr=byYear[y], off=Math.floor((new Date(arr[0][1]+"T12:00:00")-new Date(y+"-01-01T12:00:00"))/604800000);
    grid+=`<div class="yr hyr${hYear===y?" sel":""}" data-hyear="${y}" title="${hYear===y?"Show all years":`Show stats for ${y} only`}">${y}</div>`+"<i class='pre'></i>".repeat(off)+arr.map(([w,d,ho,i])=>{
      const sg=!ho&&i>=curIdx?signedBy(w):null; if(sg)ho=same(sg)?name:sg;
      const now=i===curIdx&&!sg&&ho&&ho!==LOST, fut=i>curIdx||!!sg, mine=ho===name;
      const cls=now?(mine?"hh":"ho"):mine?(fut?"hf":"hh"):fut?"hn":ho===LOST?"hl":ho?"ho":"hn";
      const who=now?(mine?"hosting this week (counted)":`${ho} hosting this week`):fut?(mine?(sg?"signed up to host":"scheduled to host"):ho?`${ho} ${sg?"signed up":"scheduled"}`:"open"):mine?"hosted":ho===LOST?"no record":ho?`hosted by ${ho}`:"open";
      return `<i class="${cls}${hYear===y?" iny":""}" data-hw="${w}" title="Week ${w} · ${fmt(d)} · ${esc(who)}${SB.weeks[w]?" · click to open the Scoreboard":""}"></i>`}).join("")+"<i class='pre'></i>".repeat(Math.max(0,53-off-arr.length));
  });
  $("hcard").innerHTML=`<div class="pc">
    <div>
      <h3>${esc(name)} ${active?`<span class="pill on">ACTIVE</span>`:`<span class="pill off">INACTIVE</span>`}</h3>
      ${hYear?`<div class="yrtag"><b>${hYear} only</b><button type="button" class="clear" data-hyear="${hYear}">Show all years</button></div>`:""}
      <div class="stats" style="margin-top:12px">
        <div><small>Weeks hosted</small><b>${ws.length}</b>${hYear?"":`<span class="sub"> · #${ordinalRank(name)} all time</span>`}</div>
        <div><small>Share</small><b>${(ws.length/(hYear?Math.max(1,WEEKS.filter(([w,d,ho],i)=>i<=curIdx&&d.slice(0,4)===hYear&&ho&&ho!==LOST).length):totalHosted)*100).toFixed(1)}%</b><span class="sub"> of ${hYear?hYear+"'s":"all"} hosted weeks</span></div>
        <div><small>First week</small><b${ws.length&&SB.weeks[ws[0]]?` data-sbw="${ws[0]}" title="Open Week ${ws[0]} on the Scoreboard"`:""}>${ws.length?ws[0]:"–"}</b>${fw?`<span class="sub"> · ${fmt(fw[1])}</span>`:""}</div>
        <div><small>Latest week</small><b${ws.length&&SB.weeks[ws[ws.length-1]]?` data-sbw="${ws[ws.length-1]}" title="Open Week ${ws[ws.length-1]} on the Scoreboard"`:""}>${ws.length?ws[ws.length-1]:"–"}</b>${lw?`<span class="sub"> · ${fmt(lw[1])}</span>`:""}</div>
        <div${bestLen?` data-hl="${spanStr}" data-tip="(Week ${b[0]}${bestLen>1?`–${b[1]}`:""})"`:""}><small>Most in a row</small><b>${bestLen} wk${bestLen===1?"":"s"}</b></div>
        ${hYear?(()=>{const cnt={};WEEKS.forEach(([w,d,ho],i)=>{if(i<=curIdx&&d.slice(0,4)===hYear&&ho&&ho!==LOST)cnt[ho]=(cnt[ho]||0)+1});const rk=ws.length?1+Object.values(cnt).filter(n=>n>ws.length).length:null;return `<div><small>Rank in ${hYear}</small><b>${rk?"#"+rk:"–"}</b><span class="sub"> of ${Object.keys(cnt).length} host${Object.keys(cnt).length===1?"":"s"}</span></div>`})():`<div><small>Years hosting</small><b>${years.length}</b><span class="sub"> · ${yearsTxt}</span></div>`}
      </div>
      ${byName[name]||WR.wins[name]?`<div class="golinks">${byName[name]?`<button type="button" class="clear" data-goplayer="${esc(name)}">Open player profile ›</button>`:""}${WR.wins[name]?`<button type="button" class="clear" data-gowin="${esc(name)}">Open win profile ›</button>`:""}<button type="button" class="clear" data-gosongs="${esc(name)}">Song picks ›</button></div>`:`<div class="golinks"><button type="button" class="clear" data-gosongs="${esc(name)}">Song picks ›</button></div>`}
    </div>
    <div style="min-width:0">
      ${hostMedals(name)}
      <div class="scroll"><div class="pres${hYear?" yf":""}" id="hpres" style="--hcol:${col}">${grid}</div></div>
      <div class="pres-legend"><span><i class="sw" style="background:${col}"></i>Hosted</span><span><i class="sw" style="box-shadow:inset 0 0 0 1.5px ${col}"></i>Scheduled</span><span><i class="sw" style="background:#3a4254"></i>Someone else</span><span><i class="sw" style="background:var(--panel2)"></i>Open</span><span><i class="sw" style="background:repeating-linear-gradient(45deg,var(--lost) 0 2px,var(--panel2) 2px 4px)"></i>No record</span></div>
      <div class="preshint">Tip: click a year on the left of the grid to filter the stats to that year; click it again to show all years.</div>
    </div>
      ${!hYear&&future.length?`<div class="ups pcwide">Coming up: ${future.map(w=>{const wk=weekAt(curIdx+(w-WEEKS[curIdx][0]));return `<span class="pill hol hup"${w<=WEEKS[WEEKS.length-1][0]?` data-hl="${w}" data-tip="Click to highlight Week ${w}"`:""}>wk ${w} · ${fmt(wk[1])}${w===cur[0]?" · now":wk[2]?"":" · signed up"}</span>`}).join("")}</div>`:""}
    </div>`;
}
$("hq").addEventListener("change",e=>showHost(e.target.value.trim()));
$("hq").addEventListener("keydown",e=>{if(e.key==="Enter")showHost(e.target.value.trim())});
$("hcard").addEventListener("click",e=>{
  const yb=e.target.closest("[data-hyear]");
  if(yb){hYear=hYear===yb.dataset.hyear?null:yb.dataset.hyear;showHost(hName);return}
  const hb=e.target.closest("[data-hl]");
  if(hb){
    const g=$("hpres"), was=hb.classList.contains("act");
    $("hcard").querySelectorAll("[data-hl].act").forEach(x=>x.classList.remove("act"));
    g.querySelectorAll("i.hit").forEach(x=>x.classList.remove("hit"));
    g.classList.toggle("hl",!was);
    if(!was){hb.classList.add("act");const set=new Set(hb.dataset.hl.split(","));let first=null;g.querySelectorAll("i[data-hw]").forEach(x=>{if(set.has(x.dataset.hw)){x.classList.add("hit");first=first||x}});if(first){const sc=g.parentElement;sc.scrollTo({left:Math.max(0,first.offsetLeft-sc.clientWidth/3),behavior:"smooth"})}}
    return;
  }
  const c=e.target.closest("[data-hw]"); if(!c)return;
  const w=+c.dataset.hw; if(!SB.weeks[w])return;
  sbWeek=w; showView("scores"); sbRender(); scrollTo({top:0});
});
// hover text on Coming up and the status strip (HOST NEEDED, SIGNED UP, sign-up buttons)
["upcoming","now"].forEach(id=>$(id).addEventListener("mousemove",e=>{const p=e.target.closest("[data-tip]");if(!p){tip.hidden=true;return}tip.textContent=p.dataset.tip;tip.hidden=false;placeTip(e.clientX,e.clientY)}));
["upcoming","now"].forEach(id=>$(id).addEventListener("mouseleave",()=>{tip.hidden=true}));
$("hcard").addEventListener("mousemove",e=>{const p=e.target.closest("[data-tip]");if(!p){tip.hidden=true;return}tip.textContent=p.dataset.tip;tip.hidden=false;placeTip(e.clientX,e.clientY)});
$("hcard").addEventListener("mouseleave",()=>tip.hidden=true);
window.__hostReady=true;
later("hosting",()=>{showHost(selHost&&hosts[selHost]?selHost:(cur[2]&&hosts[cur[2]]?cur[2]:hostList[0].name)); LOOKUP_DEF.h=hName});

// ---------- hover any name, on any tab, to see all their medals: playing, winning and hosting ----------
const NAME_SEL="[data-player],[data-name],[data-hpick],tr[data-host] .hostcell,#wcard h3,#pcard h3,#hcard h3";
function nameOf(el){
  if(el.matches("#wcard h3"))return wName; if(el.matches("#pcard h3"))return $("pq").value.trim(); if(el.matches("#hcard h3"))return hName;
  return el.dataset.player||el.dataset.name||el.dataset.hpick||el.closest("[data-host]")?.dataset.host;
}
function everyMedalHtml(n){
  const pw=allMedalsHtml(n), hm=hosts[n]?hostMedals(n):"";
  return pw+(hm?`<div class="ms">Host medals</div>${hm}`:"");
}
if(matchMedia("(hover: hover)").matches){
  document.addEventListener("mouseover",e=>{
    const el=e.target.closest(NAME_SEL); if(!el||el.closest("#mcard,#fbub")||(el.closest("#view-songs")&&el.dataset.player))return; // Songs uses data-player for band names
    const n=nameOf(el); if(!n||!(byName[n]||WR.wins[n]||hosts[n]))return;
    if(el.title){el.dataset.t=el.title;el.removeAttribute("title")}
    const m=everyMedalHtml(n);
    mcard.innerHTML=`<div class="mh">${esc(n)} ${byName[n]?actPill(n):""}</div>${m||`<div class="none">No medals yet</div>`}`;
    mcard.hidden=false; tip.hidden=true; placeCard(e.clientX,e.clientY);
  });
  document.addEventListener("mousemove",e=>{if(!mcard.hidden&&e.target.closest(NAME_SEL)){tip.hidden=true;placeCard(e.clientX,e.clientY)}});
  document.addEventListener("mouseout",e=>{const el=e.target.closest(NAME_SEL);if(el&&!el.contains(e.relatedTarget))mcard.hidden=true});
  addEventListener("scroll",()=>{mcard.hidden=true},{passive:true});
  document.addEventListener("click",()=>{mcard.hidden=true},true);
}

// ---------- week numbers in Rank changes and the Week log open that week on the Scoreboard ----------
document.addEventListener("click",e=>{
  const c=e.target.closest("[data-sbw]"); if(!c)return;
  const w=+c.dataset.sbw; if(!SB.weeks[w])return;
  {const d=document.getElementById("acct"); if(d&&d.open&&d.contains(c))d.close();}
  e.stopPropagation(); tip.hidden=true;
  sbWeek=w; if(c.dataset.sbp!=null)sbPath=+c.dataset.sbp;
  if(c.dataset.sbn){sbFind=c.dataset.sbn;$("sbfind").value=sbFind}
  showView("scores"); sbRender(); scrollTo({top:0});
  // a link to one challenge (e.g. from "You've been passed"): scroll to its card and flash it
  if(c.dataset.sbs!=null){const card=document.querySelector(`#sbcards .card[data-slot="${c.dataset.sbs}"]`); if(card){card.scrollIntoView({block:"start",behavior:"smooth"}); card.classList.remove("sbflash"); void card.offsetWidth; card.classList.add("sbflash")}}
},true);

$("sblatest").addEventListener("click",()=>{sbWeek=SB_HOME;sbRender()});
// open the week being browsed on the This Week page
$("sbtw").addEventListener("click",()=>{twWeek=sbWeek; showView("thisweek"); renderThisWeek(); scrollTo({top:0})});

// ---------- scoreboard song and band names open Band lookup on the Songs tab ----------
document.addEventListener("click",e=>{   // (the Scoreboard and Song lookup)
  const g=e.target.closest("#view-scores [data-goband],#sqres [data-goband]"); if(!g)return;
  // names on the scoreboard can differ slightly from the song list ("The Ramones" vs "Ramones"), so match loosely
  const norm=x=>String(x||"").toLowerCase().replace(/^the\s+/,"").replace(/&/g,"and").replace(/[^a-z0-9]/g,"");
  const find=()=>{songsReady(); const bs=songCards.filter(c=>norm(c.artist)===norm(g.dataset.goband)); if(!bs.length)return null;
    const sg=g.dataset.gosong?bs.find(c=>norm(c.title)===norm(g.dataset.gosong)):null; return {band:bs[0].artist,song:sg?sg.title:null}};
  let m=find(); if(!m&&sPath>=0){sPath=-1;renderSongs();m=find()}
  tip.hidden=true; showView("songs");
  if(!m){$("bq").value=g.dataset.goband;$("bcard").innerHTML=`<div class="empty">“${esc(g.dataset.goband)}” isn't in the song list yet.</div>`;$("bcard").closest("section").scrollIntoView({block:"start"});return}
  showBand(m.band);
  if(lvlPlayed){setSongLv(null);renderSongs()} bandPathF=null; bandSong=m.song; showBand(bandName);
  $("bcard").closest("section").scrollIntoView({block:"start"});
});

// ---------- medal leaders (Winners, Players and Hosts pages): the top three for each kind of medal ----------
