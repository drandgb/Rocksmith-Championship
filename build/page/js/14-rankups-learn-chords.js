// From the scoreboards: a player is "Ready" for the next class on a path when, in the last 12 weeks, they
// played up to that class at least twice and beat at least 30% of its regulars on average. The track record compares
// every past rank-up with 12 weeks behind it: did the player hold their own over their first 12 weeks in the new class
// (no move back down, kept playing at least half as often, not in the bottom quarter of the new class)?
var RU_CACHE=null;
function ruData(){
  if(RU_CACHE)return RU_CACHE;
  const canon=i=>SB.names[i].replace(/[*~]+$/,"").toLowerCase();
  const lvOf=s=>{const m=/^(beg|int|adv|master)/i.exec(s||""); return m?{beg:0,int:1,adv:2,master:3}[m[1].toLowerCase()]:null};
  const rec={}, weeks=Object.keys(SB.weeks).map(Number).filter(w=>w<=DATA_WEEK).sort((a,b)=>a-b);
  weeks.forEach(w=>SB.weeks[w].forEach(c=>{
    const lv=lvOf(c[2]); if(lv==null)return; const es=c[6];
    const own=[]; es.forEach((e,i)=>{if(e[4]===0)own.push(i)});
    let el=0; const pl={}; es.forEach((e,i)=>{if(e[4]===0||e[4]===9)pl[i]=el++});
    es.forEach((e,i)=>{const others=own.filter(j=>j!==i).length, k=canon(e[0])+"|"+c[0];
      ((rec[k]=rec[k]||{})[w]=rec[k][w]||[]).push({lv,f:e[4],beat:others?own.filter(j=>j>i).length/others:null,pl:pl[i]})});
  }));
  const feats=(n,p,w,tgt,a,b)=>{const r=rec[n+"|"+p]||{}, ws=weeks.filter(x=>x>=w+a&&x<=w+b), es=ws.flatMap(x=>r[x]||[]);
    const own=es.filter(e=>e.f===0), up=es.filter(e=>(e.f===1||e.f===2)&&e.lv===tgt), ub=up.map(e=>e.beat).filter(x=>x!=null), ob=own.map(e=>e.beat).filter(x=>x!=null);
    return {weeks:ws.filter(x=>r[x]).length, own:own.length, wins:own.filter(e=>e.pl===0).length, nup:up.length,
      upbeat:ub.length?ub.reduce((s,x)=>s+x,0)/ub.length:null, good:ub.filter(x=>x>=.3).length, ownbeat:ob.length?ob.reduce((s,x)=>s+x,0)/ob.length:null}};
  const O="BIAM", ready=f=>f.nup>=2&&(f.upbeat||0)>=.3, T={ready:[0,0],notyet:[0,0]}, all=WR.ups.map(u=>[u[0].toLowerCase(),u[1],O.indexOf(u[2]),O.indexOf(u[3]),u[4]]);
  all.filter(u=>u[3]>u[2]&&u[4]+11<=DATA_WEEK).forEach(([n,p,a,b,w])=>{
    const pre=feats(n,p,w,b,-12,-1), post=feats(n,p,w,b,0,11);
    const held=!all.some(d=>d[0]===n&&d[1]===p&&d[3]<d[2]&&d[4]>w&&d[4]<=w+26)&&!(pre.weeks>0&&post.weeks<.5*pre.weeks)&&!(post.ownbeat!=null&&post.ownbeat<.25);
    const t=T[ready(pre)?"ready":"notyet"]; t[1]++; if(held)t[0]++});
  return RU_CACHE={feats,ready,T,total:T.ready[1]+T.notyet[1]};
}
function rankupSection(n){
  const p=byName[n]; if(!p||typeof WR==="undefined"||!WR.ups)return "";
  const T=String(p[8]||"").split(""), O="BIAM", D=ruData(), key=n.toLowerCase();
  const rows=[0,1,2].map(i=>{const c=T[i], ci=O.indexOf(c); if(ci<0||ci>=3)return "";
    const nx=O[ci+1], f=D.feats(key,i,DATA_WEEK,ci+1,-11,0), ok=D.ready(f), pc=Math.round((f.upbeat||0)*100);
    const up=f.nup?`Played up to ${TIER_NAME[nx]} ${f.nup} time${f.nup===1?"":"s"}, beating ${pc}% of its regulars on average${f.good&&!ok?` (30% or more ${f.good===1?"once":f.good===2?"twice":f.good+" times"})`:""}`:`Didn't play up to ${TIER_NAME[nx]}`;
    const mk=ok?`<b style="color:var(--s-green)">✓</b>`:f.nup&&pc>=15?`<b style="color:var(--s-yellow)">~</b>`:`<b style="color:var(--s-red)">✗</b>`;
    const tip=ok?"":f.nup>=2&&pc>=15?"Close: a few more strong tries playing up would get you to Ready.":`To reach Ready: beat at least 30% of the ${TIER_NAME[nx]} regulars when you play up, over 2 or more tries.`;
    return `<div class="rurow" style="--pc:${PATH_C[i]}"><div class="ruhd"><span class="rupath">${PATHS[i]}</span><span class="rucls" style="--c1:${TIER_C[c]}">${TIER_NAME[c]}</span><span class="ruarr">→</span><span class="rucls" style="--c1:${TIER_C[nx]}">${TIER_NAME[nx]}</span><span class="ruvd" style="--vc:${ok?"var(--s-green)":"var(--s-yellow)"}">${ok?"Ready":"Not yet"}</span></div>
      <ul class="ruwhy"><li>${mk}${up}</li><li><b style="color:var(--muted)">·</b>${f.wins} win${f.wins===1?"":"s"} in ${f.own} ${TIER_NAME[c]} challenge${f.own===1?"":"s"}</li></ul>${tip?`<div class="rutip">${tip}</div>`:""}</div>`}).join("");
  if(!rows)return "";
  const bar=(lab,col,t)=>`<div class="ruhd" style="gap:14px"><span class="ruvd" style="--vc:${col};margin:0">${lab}</span><span class="rustat">held their own after ranking up<span class="rubar" style="--vc:${col}"><i style="width:${t[1]?Math.round(100*t[0]/t[1]):0}%"></i></span><b>${t[0]} of ${t[1]}</b></span></div>`;
  return `<div class="acctsec rusec"><h3>Rank-up readiness</h3><p class="dim">Only you can see this. If you're offered a rank-up, here's what your last 12 weeks say, based on how the ${D.total} rank-ups since week 440 turned out.</p>${rows}
    <div class="rurow" style="--pc:var(--muted)">${bar("Ready","var(--s-green)",D.T.ready)}<div style="height:6px"></div>${bar("Not yet","var(--s-yellow)",D.T.notyet)}
    <p class="runote">Ready means you played up to the next class at least twice in the last 12 weeks and beat at least 30% of its regulars on average. Held their own means they didn't move back down, kept playing that path at least half as often, and weren't in the bottom quarter of the new class over their first 12 weeks.</p></div></div>`;
}
// Learning goals (its own tab in your profile): things to check off as you learn them, saved to your login (learn_goals.sql); only you see them
const LEARN=[{id:"tech",t:"Techniques",g:[
  {id:"more",t:"I can play these basic techniques",i:["Tremolo","Vibrato","Sustain","Accent","Tapping"]},
  {id:"bend",t:"I can bend strings",i:["Half step bend","Full step bend","1½ step bend","Pre-bend"]},
  {id:"legato",t:"I can play hammer-ons and pull-offs",i:["Hammer-on","Pull-off"]},
  {id:"slide",t:"I can slide between notes",i:["Slide up","Slide down"]},
  {id:"strum",t:"I can strum with downstrokes and upstrokes",i:["Strumming"]},
  {id:"mute",t:"I can mute strings",i:["Palm mute","Frethand mute"]},
  {id:"harm",t:"I can play harmonics",i:["Natural harmonic","Pinch harmonic"]}]},
  {id:"cowboy",t:"Cowboy guitarist",g:[
  {id:"maj",t:"I can play open major chords from memory",i:["C","A","G","E","D"],d:"Open chords use one or more open strings (played without pressing any fret). A major chord uses scale degrees 1, 3 and 5."},
  {id:"barre",t:"I can play major barre chords from memory",i:["B","F"],d:"Barre chords can be difficult to get right, but they are worth it because (unlike open chords) you can move them up and down the fretboard to get the same type of chord for a different root note!"},
  {id:"min",t:"I can play open minor chords from memory",i:["Am","Dm","Em"],d:"Open chords use one or more open strings. A minor chord uses scale degrees 1, b3 and 5."},
  {id:"minb",t:"I can play minor barre chords from memory",i:["Bm","Fm","Gm"],d:"A minor barre chord uses scale degrees 1, b3 and 5, with no open strings, so like the major barre chords you can move it up and down the fretboard."},
  {id:"dom7",t:"I can play open dominant 7th chords from memory",i:["A7","B7","C7","D7","E7","G7"],d:"A dominant 7th chord uses scale degrees 1, 3, 5 and b7."},
  {id:"min7",t:"I can play open minor 7th chords from memory",i:["Am7","Dm7","Em7"],d:"A minor 7th chord uses scale degrees 1, b3, 5 and b7."},
  {id:"min7b",t:"I can play minor 7th barre chords from memory",i:["Bm7"],d:"The minor 7th (1, b3, 5, b7) as a barre chord, with no open strings, so you can move it up and down the fretboard."},
  {id:"maj7",t:"I can play open major 7th chords from memory",i:["Amaj7","Cmaj7","Dmaj7","Fmaj7","Gmaj7"],d:"A major 7th chord uses scale degrees 1, 3, 5 and 7."},
  {id:"six",t:"I can play open 6th chords from memory",i:["A6","D6","E6","G6"],d:"A 6th chord uses scale degrees 1, 3, 5 and 6."},
  {id:"add9",t:"I can play open add9 chords from memory",i:["Aadd9","Cadd9","Eadd9","Gadd9"],d:"An add9 chord is a major chord (1, 3, 5) with the 9th (the 2nd, an octave up) added."},
  {id:"sus4",t:"I can play open sus4 chords from memory",i:["Asus4","Dsus4","Esus4"],d:"A sus4 chord swaps the 3rd for the 4th: scale degrees 1, 4 and 5."}]},
  {id:"rock",t:"Rockstar",g:[
  {id:"power",t:"I can play power chords from memory",i:["A5","B5","D5","E5","F5","G5"],d:"A power chord uses only the root and the 5th (1 and 5), often with the root doubled an octave up. It's neither major nor minor."}]},
  {id:"fret",t:"Learning the fretboard",g:[
  {id:"notes",t:"I know the notes on each string from memory",i:["E strings","A string","D string","G string","B string"]}]},
  {id:"scales",t:"Scales",g:[
  {id:"pmajor",t:"The Major Pentatonic Scale",i:["PMajor 1","PMajor 2","PMajor 3","PMajor 4","PMajor 5"],d:"Shown in G major pentatonic: the major scale without its 4 and 7, so five notes (R, 2, 3, 5, 6). R (ringed) is the root, G."},
  {id:"major",t:"The Major Scale",i:["Major 1","Major 2","Major 3","Major 4","Major 5"],d:"Shown in G major: the numbers are the scale degrees, and R (ringed) is the root, G."},
  {id:"pminor",t:"The Minor Pentatonic Scale",i:["PMinor 1","PMinor 2","PMinor 3","PMinor 4","PMinor 5"],d:"Shown in G minor pentatonic: the minor scale without its 2 and b6, so five notes (R, b3, 4, 5, b7). R (ringed) is the root, G."},
  {id:"minor",t:"The Minor Scale",i:["Minor 1","Minor 2","Minor 3","Minor 4","Minor 5"],d:"Shown in G minor: the numbers are the scale degrees, and R (ringed) is the root, G."}]},
  {id:"triads",t:"Fretboard wizard",g:[
  {id:"majtri",t:"I can play major triads from memory",i:["G triad","G triad 1st","G triad 2nd"],d:"A triad is just the three notes of a chord (here a major chord: 1, 3 and 5), played on the G, B and high E strings. Shown in G: in root position the root is the lowest note, in 1st inversion the 3rd is, and in 2nd inversion the 5th is. With no open strings, each shape moves anywhere on the fretboard."},
  {id:"mintri",t:"I can play minor triads from memory",i:["Gm triad","Gm triad 1st","Gm triad 2nd"],d:"The same three positions for a minor triad (1, b3 and 5), shown in G minor."},
  {id:"dimtri",t:"I can play diminished triads from memory",i:["Gdim triad","Gdim triad 1st","Gdim triad 2nd"],d:"A diminished triad uses scale degrees 1, b3 and b5, shown in G diminished."},
  {id:"augtri",t:"I can play augmented triads from memory",i:["Gaug triad","Gaug triad 1st","Gaug triad 2nd"],d:"An augmented triad uses scale degrees 1, 3 and #5, shown in G augmented. Its notes are evenly spaced, so all three positions are the same shape, 4 frets apart."}]}];
// chord pictures for Learning goals: frets low E→high e (x = don't play, 0 = open; comma-separated when a fret has two digits) and the finger on each string ("-" = none)
const CHORD_SHAPES={A:["x02220","--123-"],C:["x32010","-32-1-"],D:["xx0232","---132"],E:["022100","-231--"],F:["133211","134211"],G:["320003","21---3"],B:["x24442","-12341"],
  Am:["x02210","--231-"],Bm:["x24432","-13421"],Fm:["133111","134111"],Gm:["xx5786","--1342"],E5:["022xxx","-12---"],A5:["x022xx","--12--"],D5:["xx023x","---13-"],F5:["133xxx","134---"],G5:["xx578x","--134-"],B5:["x244xx","-134--"],Dm:["xx0231","---231"],Em:["022000","-23---"],
  A7:["x02020","--2-3-"],B7:["x21202","-213-4"],C7:["x32310","-3241-"],D7:["xx0212","---213"],E7:["020100","-2-1--"],G7:["320001","32---1"],
  Am7:["x02010","--2-1-"],Bm7:["x24232","-13121"],Dm7:["xx0211","---211"],Em7:["020000","-2----"],
  Amaj7:["x02120","--213-"],Cmaj7:["x32000","-32---"],Dmaj7:["xx0222","---123"],Fmaj7:["xx3210","--321-"],Gmaj7:["320002","32---1"],
  A6:["x02222","--1111"],D6:["xx0202","---2-3"],E6:["022120","-2314-"],G6:["320000","21----"],
  Aadd9:["x02420","--142-"],Cadd9:["x32030","-21-3-"],Eadd9:["024100","-241--"],Gadd9:["320203","21-3-4"],
  Asus4:["x02230","--123-"],
  "G triad":["x,x,x,12,12,10","---341"],"G triad 1st":["xxx433","---211"],"G triad 2nd":["xxx787","---132"],
  "Gm triad":["x,x,x,12,11,10","---321"],"Gm triad 1st":["xxx333","---111"],"Gm triad 2nd":["xxx786","---231"],
  "Gdim triad":["x,x,x,12,11,9","---431"],"Gdim triad 1st":["xxx323","---213"],"Gdim triad 2nd":["xxx686","---132"],
  "Gaug triad":["x,x,x,12,12,11","---231"],"Gaug triad 1st":["xxx443","---231"],"Gaug triad 2nd":["xxx887","---231"],Dsus4:["xx0233","---134"],Esus4:["022200","-234--"]};
const CH_COL=["#ef4e59","#f5c84a","#3fa0ff","#ff9a2e","#45d17a","#b277ff"];
// admins' chord fixes (chord_shapes.sql): remembered from the last visit, then refreshed
let CHORD_FIX={}; try{CHORD_FIX=JSON.parse(localStorage.getItem("rsc-chordfix")||"{}")||{}}catch(e){}
function chordFixLoad(){if(chordFixLoad.done||!ACCT.sb)return; chordFixLoad.done=1;
  ACCT.sb.from("chord_shapes").select("*").then(({data,error})=>{if(error||!data)return; const m={}; for(const r of data)m[r.chord]=r; CHORD_FIX=m;
    try{localStorage.setItem("rsc-chordfix",JSON.stringify(m))}catch(e){} if(ACCT.tab==="learn")acctDraw()})}
function chordShape(c){const x=CHORD_FIX[c]; if(x&&x.frets){const f=String(x.frets).split(",").map(v=>v==="x"?-1:+v); if(f.length===6&&f.every(v=>v>=-1&&v<=24))return {f,n:[...String(x.fingers||"------").padEnd(6,"-")].slice(0,6),start:Math.max(1,+x.start||1)}}
  const s=CHORD_SHAPES[c]; if(!s)return null; const f=(s[0].includes(",")?s[0].split(","):[...s[0]]).map(v=>v==="x"?-1:+v), fr=f.filter(v=>v>0), hi=Math.max(0,...fr);
  return {f,n:[...s[1]],start:hi>4?Math.min(...fr):1}}
// each note's interval from the chord's root (named by the chord: "G triad 1st" → G), as in the scale pictures: R, b3, 3, 5, b7…
// (2 is 9 in an add9 chord, 8 semitones is #5 in an augmented chord and b6 otherwise, 6 is b5)
function chordIntervals(c,S){const m=/^([A-G])([#b♯♭]?)/.exec(c||""); if(!m)return null; const root=({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1]]+(/[#♯]/.test(m[2])?1:/[b♭]/.test(m[2])?-1:0)+12)%12, aug=/aug|\+/.test(c), add9=/add9|9$/.test(c);
  const L={0:"R",1:"b2",2:add9?"9":"2",3:"b3",4:"3",5:"4",6:"b5",7:"5",8:aug?"#5":"b6",9:"6",10:"b7",11:"7"}, OPEN=[4,9,2,7,11,4];
  return S.f.map((v,i)=>v<0?"":L[(OPEN[i]+v-root+24)%12])}
// the chart: strings run up and down, like a songbook chord box; each dot shows its interval (R = the root), with the fingers under the chart
function chordBoxSvg(c,S){S=S||chordShape(c); if(!S)return ""; const gx=12,gy=22,x0=22,y0=26,F=4, I=chordIntervals(c,S)||[]; let h="";
  h+=S.start===1?`<rect x="${x0-2}" y="${y0-4}" width="${gx*5+4}" height="5" rx="1.5" fill="#e7eaf2"/>`:`<text x="${x0-6}" y="${y0+gy/2+3}" text-anchor="end" font-size="9" font-weight="700" fill="#8c94a8">${S.start}fr</text>`;
  for(let j=0;j<=F;j++)h+=`<rect x="${x0}" y="${y0+j*gy-.6}" width="${gx*5}" height="1.2" fill="#3a4256"/>`;
  for(let i=0;i<6;i++){const x=x0+i*gx,v=S.f[i]; h+=`<rect x="${x-(1.5-i*.18)/2}" y="${y0}" width="${1.5-i*.18}" height="${gy*F}" fill="#c9cfdb"/>`;
    if(v===0)h+=`<circle cx="${x}" cy="${y0-12}" r="5" fill="none" stroke="${CH_COL[i]}" stroke-width="1.6"/>${I[i]?`<text x="${x}" y="${y0-9.6}" text-anchor="middle" font-size="${I[i].length>1?5.4:6.6}" font-weight="800" fill="${CH_COL[i]}">${I[i]}</text>`:""}`;
    if(v<0)h+=`<path d="M${x-3.5} ${y0-15.5}l7 7m0-7l-7 7" stroke="#ef4e59" stroke-width="1.7" stroke-linecap="round"/>`;
    if(v>0){const y=y0+(v-S.start+.5)*gy; h+=`<circle cx="${x}" cy="${y}" r="5.8" fill="${CH_COL[i]}"/>${I[i]?`<text x="${x}" y="${y+(I[i].length>1?2.6:3.1)}" text-anchor="middle" font-size="${I[i].length>1?6.6:8.5}" font-weight="800" fill="#0d0f14">${I[i]}</text>`:""}`;
      if(S.n[i]&&S.n[i]!=="-")h+=`<text x="${x}" y="${y0+gy*F+12}" text-anchor="middle" font-size="8" font-weight="700" fill="#8c94a8">${S.n[i]}</text>`}}
  return `<svg class="lgbox" viewBox="0 0 100 ${y0+gy*F+16}" role="img" aria-label="${esc(c)} chord chart: each dot shows its interval from the root, with the fingers below">${h}</svg>`}
// the Rocksmith view: the chart turned 90° right, low E (red) on top, high e (purple) at the bottom, fret numbers in yellow
function chordRsSvg(c,S,inv){S=S||chordShape(c); if(!S)return ""; const fw=30,rh=11,pl=22,y0=6,F=4,ex=pl+F*fw, I=chordIntervals(c,S)||[]; let h=`<rect x="${pl}" y="${y0}" width="${F*fw}" height="${rh*6}" fill="rgba(0,0,0,.35)"/>`;
  for(let j=0;j<=F;j++){const nut=j===0&&S.start===1; h+=`<rect x="${pl+j*fw-(nut?2:.7)}" y="${y0-2}" width="${nut?4:1.4}" height="${rh*6+4}" fill="${nut?"#e7eaf2":"#7d8aa0"}"/>`}
  for(let j=0;j<F;j++)h+=`<text x="${pl+(j+.5)*fw}" y="${y0+rh*6+12}" text-anchor="middle" font-size="9" font-weight="700" fill="#f5c84a">${S.start+j}</text>`;
  // each string that's played (inverted: high e, purple, on top); a string that isn't played isn't drawn, and open strings glow
  for(let i=0;i<6;i++){const y=y0+((inv?5-i:i)+.5)*rh,v=S.f[i],col=CH_COL[i]; if(v<0)continue;
    if(v===0)h+=`<rect x="${pl}" y="${y-.8}" width="${F*fw}" height="1.6" fill="${col}"/><rect x="${pl+3}" y="${y-3}" width="${F*fw-6}" height="6" rx="3" fill="${col}" opacity=".4"/>${I[i]?`<text x="${pl-5}" y="${y+2.6}" text-anchor="end" font-size="7.5" font-weight="800" fill="${col}">${I[i]}</text>`:""}`;   // an open string's interval, left of the nut   // only open strings get a line, so a fretted string isn't mistaken for one
    if(v>0){const cx=pl+(v-S.start+.5)*fw; h+=`<rect x="${cx-10}" y="${y-5}" width="20" height="10" rx="2.5" fill="${col}" stroke="rgba(255,255,255,.85)" stroke-width="1"/>${I[i]?`<text x="${S.n[i]!=="-"?cx-3:cx}" y="${y+2.9}" text-anchor="middle" font-size="${I[i].length>1?6.6:8}" font-weight="800" fill="#0d0f14">${I[i]}</text>`:""}${S.n[i]!=="-"?`<text x="${cx+6.5}" y="${y+2.4}" text-anchor="middle" font-size="5.6" font-weight="700" fill="#0d0f14" opacity=".6">${S.n[i]}</text>`:""}`}}   // the interval, with the finger small after it
  return `<svg class="lgrs" viewBox="0 0 ${ex+6} ${y0+rh*6+16}" role="img" aria-label="${esc(c)} chord, Rocksmith view${inv?", inverted":""}">${h}</svg>`}
// technique pictures for Learning goals, in the same three views as the chords: tab, the Rocksmith 2014 view and it inverted.
// Each is drawn on the G string (orange): o.s = string (0 low E … 5 high e), o.fr = first fret shown, o.n = the notes (fret, mark)
const TECH={
  "Half step bend":{fr:5,n:[[6,"bend",1]],tab:["6b7"],tip:"Bend the string up a half step (one fret's worth)"},
  "Full step bend":{fr:5,n:[[6,"bend",2]],tab:["6b8"],tip:"Bend the string up a whole step (two frets' worth)"},
  "1½ step bend":{fr:5,n:[[6,"bend",3]],tab:["6b9"],tip:"Bend the string up a step and a half (three frets' worth)"},
  "Pre-bend":{fr:5,n:[[6,"pre",2]],tip:"Bend the string up before you pick it, then pick the bent note"},
  "Slide up":{fr:5,n:[[5,"slu",8]],tip:"Pick the note, then slide your finger up the string to the higher fret without lifting it"},
  "Slide down":{fr:5,n:[[8,"sld",5]],tip:"Pick the note, then slide your finger down the string to the lower fret without lifting it"},
  "Strumming":{none:1,tip:"Strum the chord with downstrokes (⊓) and upstrokes (V)"},
  "Hammer-on":{fr:5,n:[[7,"ho"]],tab:["5h7"],tip:"Fret and pick the first note, then hit the next fret hard enough with another finger to make it sound without picking"},
  "Pull-off":{fr:5,n:[[5,"po"]],tab:["7p5"],tip:"Hold both frets and pick, then pull the top finger off so the lower note rings without picking"},
  "Tremolo":{fr:5,n:[[6,"trem"]],tab:["6"],above:"T.P.",tip:"Pick the note again and again, as fast as you can"},
  "Vibrato":{fr:5,n:[[6,"vib"]],tab:["6~~~"],tip:"Wiggle the fretting finger to make the note waver"},
  "Sustain":{fr:5,n:[[6,"sus"]],tab:["6———"],above:"let ring",tip:"Let the note or chord ring for its full length"},
  "Palm mute":{fr:5,n:[[6,"pm"]],tab:["6 6 6"],above:"P.M.",tip:"Rest the side of your picking hand on the strings near the bridge for a muffled sound"},
  "Frethand mute":{fr:5,n:[[6,"fm"]],tab:["x x x"],tip:"Touch the strings with your fretting hand without pressing them down, for a percussive sound"},
  "Natural harmonic":{fr:10,n:[[12,"harm"]],tab:["<12>"],tip:"Touch the string very lightly right over the fret wire when you pick it (no fretting)"},
  "Pinch harmonic":{fr:10,n:[[12,"ph"]],tab:["12"],above:"P.H.",tip:"Graze the string with the thumb of your picking hand right after picking it"},
  "Accent":{fr:5,n:[[6,"acc"]],tab:["6"],above:">",tip:"Play the note louder than the ones around it"},
  "Tapping":{fr:10,n:[[12,"tap"]],tab:["12"],above:"T",tip:"Tap the fret with a finger of your picking hand"}};
// the Rocksmith 2014 view: the same lane as the chord pictures (red low E on top; inverted: purple high e on top)
function techRsSvg(t,inv,bass){const T=TECH[t]; if(!T)return ""; if(!T.n)return `<svg class="lgrs" viewBox="0 0 148 88" role="img" aria-label="${esc(t)}: no Rocksmith picture">${T.none?`<text x="74" y="47" text-anchor="middle" font-size="9.5" font-weight="700" fill="#8c94a8">No in-game notation</text>`:""}</svg>`;   /* (left blank, or a note when the game has no notation for it) */ const fw=30,rh=11,pl=22,y0=6,F=4,ex=pl+F*fw, si=T.s!=null?T.s:3, ns=bass?4:6, row=i=>y0+((inv?ns-1-i:i)+.5)*rh,   /* (bass: the four bass strings) */ cx=f=>pl+(f-T.fr+.5)*fw, col=CH_COL[si];
  let h=`<rect x="${pl}" y="${y0}" width="${F*fw}" height="${rh*ns}" fill="rgba(0,0,0,.35)"/>`;
  for(let j=0;j<=F;j++)h+=`<rect x="${pl+j*fw-.7}" y="${y0-2}" width="1.4" height="${rh*ns+4}" fill="#7d8aa0"/>`;
  for(let j=0;j<F;j++)h+=`<text x="${pl+(j+.5)*fw}" y="${y0+rh*ns+12}" text-anchor="middle" font-size="9" font-weight="700" fill="#f5c84a">${T.fr+j}</text>`;
  for(let i=0;i<ns;i++)h+=`<rect x="${pl}" y="${row(i)-.8}" width="${F*fw}" height="1.6" fill="${CH_COL[i]}" opacity="${i===si?1:.3}"/>`;
  const y=row(si), up=inv?1:-1;   // (a bend pushes toward the low E side of the lane)
  const gem=(x,o)=>`<rect x="${x-10}" y="${y-5}" width="20" height="10" rx="2.5" fill="${o&&o.fill||col}" stroke="${o&&o.st||"rgba(255,255,255,.85)"}" stroke-width="${o&&o.sw||1}"${o&&o.glow?` filter="url(#tg${o.glow})"`:""}/>${o&&o.st===col?`<rect x="${x-10.9}" y="${y-5.9}" width="21.8" height="11.8" rx="3.2" fill="none" stroke="rgba(255,255,255,.85)" stroke-width=".7"/>`:""}`;   /* gems with a thick colored edge (harmonics, mutes) also get the thin white border the other gems have */
  const tail=(x,d)=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>`;
  let defs="";
  T.n.forEach(([f,m,k],ni)=>{const x=cx(f);
    if(m==="sus"){h+=`<rect x="${x}" y="${y-3}" width="${ex-x-3}" height="6" rx="3" fill="${col}" opacity=".9"/>`}   // (as solid as the vibrato and tremolo tails)
    if(m==="trem"){let d=`M${x+8} ${y}`; for(let z=x+12,u=1;z<ex-2;z+=5,u=-u)d+=`L${z} ${y+u*4}`; h+=tail(x,d)}
    if(m==="vib"){let d=`M${x+8} ${y}`; for(let z=x+8;z<=ex-13;z+=10)d+=`q2.5 -6 5 0t5 0`; h+=tail(x,d)}
    if(m==="acc"){defs+=`<filter id="tga" x="-60%" y="-120%" width="220%" height="340%"><feGaussianBlur stdDeviation="2.2"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`}
    // pre-bend: the G string's gem already pushed up to where the A string (yellow) sits, with a full bend's two chevrons above it
    if(m==="pre"){const yp=row(1); h+=`<rect x="${x-10}" y="${yp-5}" width="20" height="10" rx="2.5" fill="${col}" stroke="rgba(255,255,255,.85)" stroke-width="1"/>`;
      for(let c=0;c<k;c++){const yy=yp+up*(10+c*5); h+=`<path d="M${x-5} ${yy-up*2.5}L${x} ${yy+up*2.5}L${x+5} ${yy-up*2.5}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`}}
    if(m==="slu"||m==="sld"){const tx=cx(k), dir=tx>x?1:-1, lift=-4.6;   /* (stays between this string and the next; curves up in both views, like the game) */ h+=`<path d="M${x+dir*9} ${y-1.5}C${x+dir*22} ${y+lift} ${tx-dir*8} ${y+lift*1.1} ${tx+dir*6} ${y+lift*1.15}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" opacity=".85"/><path d="M${x+dir*9} ${y-1.5}C${x+dir*22} ${y+lift} ${tx-dir*8} ${y+lift*1.1} ${tx+dir*6} ${y+lift*1.15}" fill="none" stroke="#fff" stroke-width=".8" stroke-linecap="round" opacity=".7"/><path d="M${x+dir*11.5} ${y-5}h${dir*3}l${dir*5} 5l${-dir*5} 5h${-dir*3}l${dir*5} -5z" fill="${col}" stroke="rgba(255,255,255,.85)" stroke-width=".7" stroke-linejoin="round"/>`}   /* and a sideways arrow beside the gem pointing the way to slide */   // slide: a tail curving off toward the fret it ends on
    h+=m==="pre"?"":m==="harm"||m==="ph"?gem(x,{fill:"#1a0f10",st:col,sw:1.6}):m==="pm"?gem(x,{fill:"rgba(0,0,0,.55)",st:col,sw:1.6}):m==="fm"?gem(x,{fill:"rgba(0,0,0,.4)",st:col,sw:1.6}):m==="acc"?gem(x,{st:"#fff",sw:1.8,glow:"a"}):gem(x);
    if(m==="pm"||m==="fm")h+=`<path d="M${x-5} ${y-4}l10 8m0-8l-10 8" stroke="${m==="pm"?col:"#fff"}" stroke-width="1.8" stroke-linecap="round"/>`;
    // harmonics sit on a gem like the game's: natural is a ring with a dot in the middle, pinch is a flat disc
    if(m==="harm")h+=`<circle cx="${x}" cy="${y}" r="4.2" fill="${col}" stroke="#fff" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="1.4" fill="#fff"/>`;
    if(m==="ph")h+=`<ellipse cx="${x}" cy="${y}" rx="8.5" ry="3.6" fill="${col}"/><ellipse cx="${x}" cy="${y}" rx="3.6" ry="1.5" fill="#0d0f14"/>`;   // pinch: no white, only the string's color
    if(m==="ho"||m==="po")h+=m==="ho"?`<path d="M${x-3.6} ${y-3}h7.2l-3.6 6z" fill="#fff"/>`:`<path d="M${x-3.6} ${y+3}h7.2l-3.6 -6z" fill="#fff"/>`;   // one gem with the triangle inside: ▼ hammer-on, ▲ pull-off
    if(m==="bend")for(let c=0;c<k;c++){const yy=y+up*(10+c*5); h+=`<path d="M${x-5} ${yy-up*2.5}L${x} ${yy+up*2.5}L${x+5} ${yy-up*2.5}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`}   // one chevron per half step
    if(m==="tap")h+=`<path d="M${x-9} ${y-7.5}L${x} ${y+6.5}L${x+9} ${y-7.5}" fill="none" stroke="#0d0f14" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x-9} ${y-7.5}L${x} ${y+6.5}L${x+9} ${y-7.5}" fill="none" stroke="${col}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`   /* tapping: a big downward V in the string's color, centered on the gem and reaching past its edges (dark outline so it shows over the gem's border) */});
  return `<svg class="lgrs" viewBox="0 0 ${ex+6} ${y0+rh*ns+16}" role="img" aria-label="${esc(t)}, Rocksmith view${inv?", inverted":""}">${defs?`<defs>${defs}</defs>`:""}${h}</svg>`}
// tab for each technique (the "Chord diagram" view): six lines, high e on top, with the usual tab markings.
// n: notes [x, string (0 low E … 5 high e), text]; d: markings — ["bend",x,s,label] curved arrow, ["pre",x,s,label] straight
// arrow, ["arc",x1,x2,s,label] H/P/T arc, ["slide",x1,x2,s,up], ["line",x1,x2,label] P.M./let ring dashes, ["vib",x1,x2]
// zigzag, ["above",x,text], ["trem",x,s] slashes, ["down",x]/["up",x] strokes
const TECH_TAB={
  "Half step bend":{n:[[44,3,"5"]],d:[["bend",44,3,"½"]]},
  "Full step bend":{n:[[44,3,"5"]],d:[["bend",44,3,"full"]]},
  "1½ step bend":{n:[[44,3,"5"]],d:[["bend",44,3,"1½"]]},
  "Pre-bend":{n:[[60,3,"7"]],d:[["pre",60,3,"full"]]},
  "Hammer-on":{n:[[50,3,"5"],[96,3,"7"]],d:[["arc",50,96,3,"H"]]},
  "Pull-off":{n:[[50,3,"7"],[96,3,"5"]],d:[["arc",50,96,3,"P"]]},
  "Slide up":{n:[[46,3,"5"],[100,3,"9"]],d:[["slide",46,100,3,1]]},
  "Slide down":{n:[[46,3,"9"],[100,3,"5"]],d:[["slide",46,100,3,0]]},
  "Palm mute":{n:[[38,0,"0"],[66,0,"0"],[94,0,"0"],[122,0,"0"]],d:[["line",34,128,"P.M."]]},
  "Bass Frethand mute":{n:[[46,3,"x"],[74,3,"x"],[102,3,"x"],[130,3,"x"]]},
  "Frethand mute":{n:[[52,5,"x"],[52,4,"3"],[52,3,"4"],[52,2,"4"],[52,1,"2"],[52,0,"x"],[96,4,"x"],[96,3,"x"],[96,2,"x"],[96,1,"x"]]},
  "Natural harmonic":{n:[[60,3,"<12>"]]},
  "Pinch harmonic":{n:[[60,3,"12"]],d:[["above",60,"P.H."]]},
  "Tremolo":{n:[[60,3,"5"]],d:[["trem",60,3]]},
  "Vibrato":{n:[[44,3,"5"]],d:[["vib",44,128]]},
  "Sustain":{n:[[44,3,"5"]],d:[["line",40,128,"let ring"]]},
  "Accent":{n:[[60,3,"5"]],d:[["above",60,">"]]},
  "Tapping":{n:[[42,4,"12"],[78,4,"5"],[110,4,"8"]],d:[["arc",42,110,4,"T"]]},
  "Strumming":{n:[34,62,90,104,118,132].flatMap(x=>[[x,5,"x"],[x,4,"x"],[x,3,"x"],[x,2,"5"],[x,1,"5"],[x,0,"3"]]),d:[["down",34],["down",62],["down",90],["up",104],["down",118],["up",132]]}};
function techTabSvg(t,bass){const T=(bass&&TECH_TAB["Bass "+t])||TECH_TAB[t];   /* (bass: its own version when there is one) */ if(!T)return ""; const ns=bass?4:6, W=148,x0=18,x1=142,y0=30,gy=10.5, ys=s=>y0+(ns-1-Math.min(s,ns-1))*gy, RED="#ef4e59", FG="#e7eaf2"; let h="";
  ["E","A","D","G","B","e"].slice(0,ns).forEach((s,i)=>{h+=`<text x="${x0-5}" y="${ys(i)+3}" text-anchor="end" font-size="8" font-weight="800" fill="${CH_COL[i]}">${s}</text><rect x="${x0}" y="${ys(i)-.55}" width="${x1-x0}" height="1.1" fill="#6b768c"/>`});
  h+=`<rect x="${x0-1.6}" y="${ys(ns-1)-.6}" width="3.2" height="${gy*(ns-1)+1.2}" fill="#c9cfdb"/><rect x="${x1-.6}" y="${ys(ns-1)-.6}" width="1.2" height="${gy*(ns-1)+1.2}" fill="#c9cfdb"/>`;
  const top=ys(ns-1)-6, arrow=(x,y)=>`<path d="M${x-3} ${y+5}L${x} ${y}L${x+3} ${y+5}z" fill="${FG}"/>`;
  (T.d||[]).forEach(m=>{const k=m[0];
    if(k==="bend"){const y=ys(m[2]), tx=m[1]+20; h+=`<path d="M${m[1]+5} ${y}Q${tx} ${y} ${tx} ${top+3}" fill="none" stroke="${FG}" stroke-width="1.3"/>${arrow(tx,top-2)}<text x="${tx}" y="${top-5}" text-anchor="middle" font-size="7.5" font-weight="800" fill="${RED}">${m[3]}</text>`}
    if(k==="pre"){const y=ys(m[2]); h+=`<rect x="${m[1]-.65}" y="${top+2}" width="1.3" height="${y-6-top-2}" fill="${FG}"/>${arrow(m[1],top-2)}<text x="${m[1]}" y="${top-5}" text-anchor="middle" font-size="7.5" font-weight="800" fill="${RED}">${m[3]}</text>`}
    if(k==="arc"){const y=ys(m[3])-7, mid=(m[1]+m[2])/2; h+=`<path d="M${m[1]} ${y}Q${mid} ${y-16} ${m[2]} ${y}" fill="none" stroke="${FG}" stroke-width="1.2"/><text x="${mid}" y="${y-10}" text-anchor="middle" font-size="7.5" font-weight="800" fill="${RED}">${m[4]}</text>`}
    if(k==="slide"){const y=ys(m[3]); h+=m[4]?`<path d="M${m[1]+5} ${y+3}L${m[2]-5} ${y-3}" stroke="${FG}" stroke-width="1.2"/>`:`<path d="M${m[1]+5} ${y-3}L${m[2]-5} ${y+3}" stroke="${FG}" stroke-width="1.2"/>`}
    if(k==="line"){const y=top-4; h+=`<text x="${m[1]}" y="${y+2.5}" font-size="7.5" font-weight="800" fill="${RED}">${m[3]}</text><path d="M${m[1]+m[3].length*4.1+3} ${y}H${m[2]}" stroke="${FG}" stroke-width="1" stroke-dasharray="2.5 2"/><rect x="${m[2]-.8}" y="${y-3.5}" width="1.6" height="7" fill="${FG}"/>`}
    if(k==="vib"){let d=`M${m[1]} ${top-2}`; for(let x=m[1];x<m[2]-5;x+=6)d+=`l3 -4l3 4`; h+=`<path d="${d}" fill="none" stroke="${FG}" stroke-width="1.6" stroke-linejoin="round"/>`}
    if(k==="above")h+=`<text x="${m[1]}" y="${top-3}" text-anchor="middle" font-size="8" font-weight="800" fill="${RED}">${esc(m[2])}</text>`;
    if(k==="trem"){const y=ys(m[2])-10; for(let i=0;i<3;i++)h+=`<path d="M${m[1]-4} ${y-i*3.2}l8 -2.4" stroke="${FG}" stroke-width="1.5"/>`}
    if(k==="down")h+=`<path d="M${m[1]-4} ${top}V${top-6}H${m[1]+4}V${top}" fill="none" stroke="${RED}" stroke-width="1.4"/><rect x="${m[1]-4.7}" y="${top-7}" width="9.4" height="2.2" fill="${RED}"/>`;
    if(k==="up")h+=`<path d="M${m[1]-3.5} ${top-7}L${m[1]} ${top}L${m[1]+3.5} ${top-7}" fill="none" stroke="${RED}" stroke-width="1.4"/>`});
  const NB=bass&&T.n.some(z=>z[1]<ns)&&T.n.some(z=>z[1]>=ns)?T.n.filter(z=>z[1]<ns):T.n;   // (bass: a chord's notes on the strings a bass doesn't have are left out)
  NB.forEach(([x,s,t])=>{const y=ys(s), w=t.length*5.4+3; h+=`<rect x="${x-w/2}" y="${y-5}" width="${w}" height="10" fill="#10141c"/><text x="${x}" y="${y+3.3}" text-anchor="middle" font-size="9.5" font-weight="800" fill="${FG}">${esc(t)}</text>`});
  return `<svg class="lgtab" viewBox="0 0 ${W} ${bass?67:88}" role="img" aria-label="${esc(t)}, tab">${h}</svg>`}
// Learning the fretboard: the natural notes (no sharps or flats) on each string from the open string to fret 11,
// drawn on a lane in the string's color (the two E strings share a card: red low E and purple high e)
const FRET_STR={"E strings":[0,5],"A string":[1],"D string":[2],"G string":[3],"B string":[4],"Bass E":[0],"Bass A":[1],"Bass D":[2],"Bass G":[3]};
function fretSvg(t,one){const S=one!=null?[one]:FRET_STR[t]; if(!S)return "";   /* (one string per picture: the two E strings aren't next to each other) */ const NN=["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"], OPEN=[4,9,2,7,11,4], fw=21, pl=22, rh=26, y0=8, W=pl+11*fw+6, H=y0+rh*S.length+14;
  let h=`<rect x="${pl}" y="${y0-4}" width="${11*fw}" height="${rh*S.length}" rx="3" fill="rgba(0,0,0,.35)"/>`;
  for(let j=0;j<=11;j++)h+=`<rect x="${pl+j*fw-(j?.6:1.8)}" y="${y0-4}" width="${j?1.2:3.6}" height="${rh*S.length}" fill="${j?"#5c6880":"#e7eaf2"}"/>`;
  for(let f=1;f<=11;f++)h+=`<text x="${pl+(f-.5)*fw}" y="${H-3}" text-anchor="middle" font-size="7.5" font-weight="700" fill="#f5c84a">${f}</text>`;
  S.forEach((si,r)=>{const y=y0-4+rh*(r+.5), col=CH_COL[si];
    h+=`<rect x="${pl}" y="${y-.8}" width="${11*fw}" height="1.6" fill="${col}"/>`;
    for(let f=0;f<=11;f++){const n=NN[(OPEN[si]+f)%12]; if(n.length>1)continue; const x=f?pl+(f-.5)*fw:pl-11;
      h+=`<circle cx="${x}" cy="${y}" r="8" fill="${f?col:"#0d0f14"}" stroke="${f?"rgba(255,255,255,.85)":col}" stroke-width="${f?1:1.6}"/><text x="${x}" y="${y+3.4}" text-anchor="middle" font-size="9.5" font-weight="800" fill="${f?"#0d0f14":col}">${si===5&&!f?"e":n}</text>`}});
  return `<svg class="lgfret" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t)}: the notes from the open string to fret 11">${h}</svg>`}
// Scales: the five positions of the major and minor scales, both in G so the positions run up the neck in order, as [string 0 low E … 5 high e,
// fret] pairs; the dots show the scale degrees and the root (G) gets a ring. n: the card's name, minor: the minor scale
const SCALES={
  "Major 1":{n:"Position 1",p:[[0,2],[0,3],[0,5],[1,2],[1,3],[1,5],[2,2],[2,4],[2,5],[3,2],[3,4],[3,5],[4,3],[4,5],[5,2],[5,3],[5,5]]},
  "Major 2":{n:"Position 2",p:[[0,5],[0,7],[0,8],[1,5],[1,7],[2,4],[2,5],[2,7],[3,4],[3,5],[3,7],[4,5],[4,7],[4,8],[5,5],[5,7],[5,8]]},
  "Major 3":{n:"Position 3",p:[[0,7],[0,8],[0,10],[1,7],[1,9],[1,10],[2,7],[2,9],[2,10],[3,7],[3,9],[4,7],[4,8],[4,10],[5,7],[5,8],[5,10]]},
  "Major 4":{n:"Position 4",p:[[0,10],[0,12],[1,9],[1,10],[1,12],[2,9],[2,10],[2,12],[3,9],[3,11],[3,12],[4,10],[4,12],[4,13],[5,10],[5,12]]},
  "Major 5":{n:"Position 5",p:[[0,12],[0,14],[0,15],[1,12],[1,14],[1,15],[2,12],[2,14],[3,11],[3,12],[3,14],[4,12],[4,13],[4,15],[5,12],[5,14],[5,15]]},
  "Minor 1":{n:"Position 1",minor:1,p:[[0,3],[0,5],[0,6],[1,3],[1,5],[1,6],[2,3],[2,5],[3,2],[3,3],[3,5],[4,3],[4,4],[4,6],[5,3],[5,5],[5,6]]},
  "Minor 2":{n:"Position 2",minor:1,p:[[0,5],[0,6],[0,8],[1,5],[1,6],[1,8],[2,5],[2,7],[2,8],[3,5],[3,7],[3,8],[4,6],[4,8],[5,5],[5,6],[5,8]]},
  "Minor 3":{n:"Position 3",minor:1,p:[[0,8],[0,10],[0,11],[1,8],[1,10],[2,7],[2,8],[2,10],[3,7],[3,8],[3,10],[4,8],[4,10],[4,11],[5,8],[5,10],[5,11]]},
  "Minor 4":{n:"Position 4",minor:1,p:[[0,10],[0,11],[0,13],[1,10],[1,12],[1,13],[2,10],[2,12],[2,13],[3,10],[3,12],[4,10],[4,11],[4,13],[5,10],[5,11],[5,13]]},
  "Minor 5":{n:"Position 5",minor:1,p:[[0,13],[0,15],[1,12],[1,13],[1,15],[2,12],[2,13],[2,15],[3,12],[3,14],[3,15],[4,13],[4,15],[4,16],[5,13],[5,15]]}};
// the pentatonic scales (in G): two notes on each string, each position starting on the next scale note up the low E string
(()=>{const OP=[40,45,50,55,59,64];
  [["PMajor",[0,2,4,7,9],[3,5,7,10,12]],["PMinor",[0,3,5,7,10],[3,6,8,10,13]]].forEach(([k,iv,starts])=>starts.forEach((f0,i)=>{
    let p=OP[0]+f0; const nx=q=>{do q++; while(!iv.includes((q-43+1200)%12)); return q}, pts=[];
    for(let st=0;st<6;st++){pts.push([st,p-OP[st]]); p=nx(p); pts.push([st,p-OP[st]]); p=nx(p)}
    SCALES[k+" "+(i+1)]={n:"Position "+(i+1),minor:k==="PMinor"?1:undefined,pent:iv,p:pts}}))})();
// bass: the same positions on the four bass strings (tuned like the guitar's lowest four)
Object.keys(SCALES).slice().forEach(k=>{const S=SCALES[k]; SCALES["Bass "+k]={...S,b:1,p:S.p.filter(x=>x[0]<=3)}});
function scaleSvg(t,view){const S=SCALES[t]; if(!S)return ""; const P=S.p, ns=S.b?4:6, NN=S.fl?["C","D♭","D","E♭","E","F","G♭","G","A♭","A","B♭","B"]:["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"], OPEN=[4,9,2,7,11,4], ROOT=7, DEG=Object.fromEntries(Object.entries(S.minor?{0:"R",2:"2",3:"b3",5:"4",7:"5",8:"b6",10:"b7"}:{0:"R",2:"2",4:"3",5:"4",7:"5",9:"6",11:"7"}).filter(([k])=>!S.pent||S.pent.includes(+k)));   /* (pentatonic: only its five notes) */   // each dot shows its scale degree (R = the root)
  const lo=Math.min(...P.map(x=>x[1])), hi=Math.max(...P.map(x=>x[1])), f0=Math.max(1,lo), nf=hi-f0+1+(hi-f0+1<5&&[...Array(ns).keys()].every(st=>DEG[(OPEN[st]+hi+1-ROOT+120)%12]==null)?1:0),   /* (an extra empty fret only when no scale note would sit on it, so there's never a gap where you'd expect one) */ fw=Math.min(30,150/Math.max(5,nf)), pl=14+Math.max(0,5-nf)*fw/2,   /* (a 4-fret position keeps the same size, centered) */ rh=12, y0=6, W=pl*2-14+nf*fw+8, H=y0+rh*ns+14, top=view==="rs";
  const row=s=>y0+((top?s:ns-1-s)+.5)*rh, cx=f=>pl+(f-f0+.5)*fw;
  let h=`<rect x="${pl}" y="${y0}" width="${nf*fw}" height="${rh*ns}" fill="rgba(0,0,0,.35)"/>`;
  for(let j=0;j<=nf;j++){const nut=j===0&&f0===1; h+=`<rect x="${pl+j*fw-(nut?2:.6)}" y="${y0-2}" width="${nut?4:1.2}" height="${rh*ns+4}" fill="${nut?"#e7eaf2":"#5c6880"}"/>`}
  for(let j=0;j<nf;j++)h+=`<text x="${pl+(j+.5)*fw}" y="${H-3}" text-anchor="middle" font-size="7.5" font-weight="700" fill="#f5c84a">${f0+j}</text>`;
  for(let s=0;s<ns;s++)h+=`<rect x="${pl}" y="${row(s)-.6}" width="${nf*fw}" height="1.2" fill="${CH_COL[s]}" opacity=".55"/>`;
  P.forEach(([s,f])=>{const n=(OPEN[s]+f)%12, x=cx(f), y=row(s), r=n===ROOT;
    h+=`<circle cx="${x}" cy="${y}" r="5.4" fill="${CH_COL[s]}" stroke="${r?"#fff":"rgba(0,0,0,.35)"}" stroke-width="${r?1.8:.6}"/><text x="${x}" y="${y+2.6}" text-anchor="middle" font-size="6.4" font-weight="800" fill="#0d0f14">${DEG[(n-ROOT+12)%12]}</text>`});
  return `<svg class="lgrs lgscale" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(S.n)} of the ${S.minor?"minor":"major"}${S.pent?" pentatonic":""} scale">${h}</svg>`}
// which picture the chord cards show (remembered on this device): the chord chart, the Rocksmith 2014 view, or it inverted
var LG_VIEW=(()=>{try{const v=localStorage.getItem("rsc-lgview"); return ["chart","rs","rsinv"].includes(v)?v:"chart"}catch(e){return "chart"}})();
document.addEventListener("click",e=>{const j=e.target.closest("[data-lgjump]"); if(!j)return; const t=$("lgset-"+j.dataset.lgjump); if(t)t.scrollIntoView({behavior:"smooth",block:"start"})});   // the Jump to links at the top
document.addEventListener("click",e=>{const b=e.target.closest("[data-lgview]"); if(!b)return; LG_VIEW=b.dataset.lgview; try{localStorage.setItem("rsc-lgview",LG_VIEW)}catch(e){} acctDraw()});
const LG_TRI={"G triad":"G (root position)","G triad 1st":"G/B (1st inversion)","G triad 2nd":"G/D (2nd inversion)","Gm triad":"Gm (root position)","Gm triad 1st":"Gm/Bb (1st inversion)","Gm triad 2nd":"Gm/D (2nd inversion)","Gdim triad":"Gdim (root position)","Gdim triad 1st":"Gdim/Bb (1st inversion)","Gdim triad 2nd":"Gdim/Db (2nd inversion)","Gaug triad":"G+ (root position)","Gaug triad 1st":"G+/B (1st inversion)","Gaug triad 2nd":"G+/D# (2nd inversion)"};
const lgName=c=>LG_TRI[c]||(SCALES[c]?SCALES[c].n:/^Bass [EADG]$/.test(c)?c.slice(5)+" string":c);
function chordPics(list,isOn,keyOf){const cards=list.filter(c=>CHORD_SHAPES[c]||TECH[c]||FRET_STR[c]||SCALES[c]).map(c=>{const tq=!!TECH[c]||!!FRET_STR[c]||!!SCALES[c];const k=keyOf&&keyOf(c); return `<figure class="lgfig${isOn(c)?" on":""}"${k?` data-learnfig="${esc(k)}" role="checkbox" aria-checked="${isOn(c)}" tabindex="0" title="${TECH[c]?esc(TECH[c].tip)+"\n\n":""}${isOn(c)?`Click to uncheck ${esc(lgName(c))}`:`Click when you can play ${esc(lgName(c))}`}"`:""}><figcaption><span class="lgfsp"></span><span class="lgfn">${esc(lgName(c))}${isOn(c)?" ✓":""}</span>${ACCT.admin&&!tq?`<button type="button" class="lgedit" data-chedit="${esc(c)}" title="Edit the ${esc(c)} chord (admins)" aria-label="Edit ${esc(c)} chord">✎</button>`:`<span class="lgfsp"></span>`}</figcaption><div class="lgpair${FRET_STR[c]&&FRET_STR[c].length>1?" lgstack":""}">${SCALES[c]?scaleSvg(c,LG_VIEW):FRET_STR[c]?FRET_STR[c].map(si=>fretSvg(c,si)).join(""):tq?(LG_VIEW==="chart"?techTabSvg(c,LG_BASS):techRsSvg(c,LG_VIEW==="rsinv",LG_BASS)):LG_VIEW==="chart"?chordBoxSvg(c):chordRsSvg(c,null,LG_VIEW==="rsinv")}</div>${TECH[c]&&TECH[c].tip?`<p class="lgexp">${esc(TECH[c].tip)}</p>`:""}</figure>`}).join("");
  return cards?`<div class="lgpics">${cards}</div>`:""}
// admins: edit a chord in the chord diagram maker (a dialog over the profile). One fretted note per string; strings with no note are muted (X) or open (O).
const CHED={};
function chEdOpen(c){const S=chordShape(c); if(!S)return; Object.assign(CHED,{c,f:[...S.f],n:[...S.n],start:S.start,err:"",busy:0,fresh:null});
  let d=$("chdlg"); if(!d){document.body.insertAdjacentHTML("beforeend",`<dialog id="chdlg" class="acctdlg chdlg" aria-label="Edit chord"><button type="button" class="dlgx" data-chclose aria-label="Close" title="Close">✕</button><div id="chbody"></div></dialog>`); d=$("chdlg")}
  chEdDraw(); d.showModal?d.showModal():d.setAttribute("open","")}
function chEdClose(){const d=$("chdlg"); if(d){d.close?d.close():d.removeAttribute("open")}}
function chEdShape(){const W=CHED; return {f:W.f.map(v=>v>0&&(v<W.start||v>W.start+3)?-1:v),n:W.n,start:W.start}}
function chEdDraw(){const W=CHED,F=4; let h=W.start===1?'<div class="chnut"></div>':`<div class="chpos">${W.start}fr</div>`;
  for(let j=0;j<=F;j++)h+=`<div class="chfret" style="--j:${j}"></div>`;
  for(let i=0;i<6;i++){const v=W.f[i]; h+=`<div class="chstr" style="--i:${i};--w:${(2.6-i*.3).toFixed(1)}px"></div>`;
    h+=`<button type="button" class="chmk${v===0?" o":v<0?" x":""}" style="--i:${i};--c:${CH_COL[i]}" data-chmk="${i}" aria-label="String ${6-i}: ${v===0?"open":v<0?"muted":"fretted"}">${v===0?"O":v<0?"✕":""}</button>`;
    for(let j=0;j<F;j++){const fr=W.start+j;
      h+=v===fr?`<div class="chcell" style="--i:${i};--j:${j};--c:${CH_COL[i]}" data-chk="${i}-${fr}"><div class="chdot"><input id="chi${i}" value="${W.n[i]==="-"?"":esc(W.n[i])}" maxlength="1" autocomplete="off" aria-label="Finger on string ${6-i}, fret ${fr}"></div></div>`
        :`<button type="button" class="chcell" style="--i:${i};--j:${j};--c:${CH_COL[i]}" data-chk="${i}-${fr}" aria-label="Put a note on string ${6-i}, fret ${fr}"></button>`}}
  const fixed=!!CHORD_FIX[W.c];
  $("chbody").innerHTML=`<h3>Edit ${esc(W.c)}</h3><p class="dim">Click a fret to put a finger there (one per string), then type the finger: 1–4, or T for thumb. Click above a string to switch it between open (O) and muted (✕). Right-click a dot, or press Backspace in an empty dot, to take it off.</p>
    <div class="chwrap"><div class="chboard">${h}</div>
      <div class="chside"><div class="chstep"><span class="dim">Starting fret</span><button type="button" data-chstart="-1" aria-label="Lower starting fret">−</button><b>${W.start}</b><button type="button" data-chstart="1" aria-label="Raise starting fret">+</button></div>
        <div class="chprev"><span class="dim">Rocksmith view</span><div id="chrs">${chordRsSvg(W.c,chEdShape())}</div></div></div></div>
    ${W.err?`<p class="cherr">${esc(W.err)}</p>`:""}
    <div class="chacts"><button type="button" class="chsave" data-chsave${W.busy?" disabled":""}>${W.busy?"Saving…":"Save for everyone"}</button>${fixed?`<button type="button" data-chreset${W.busy?" disabled":""} title="Go back to the site's built-in shape for ${esc(W.c)}">Use the built-in shape</button>`:""}<button type="button" data-chclose>Cancel</button></div>
    ${fixed&&CHORD_FIX[W.c].set_by?`<p class="dim" style="margin-top:8px">Last changed by ${esc(CHORD_FIX[W.c].set_by)}.</p>`:""}`;
  if(W.fresh!=null){const x=$("chi"+W.fresh); if(x)x.focus(); W.fresh=null}}
function chEdPrev(){const x=$("chrs"); if(x)x.innerHTML=chordRsSvg(CHED.c,chEdShape())}
async function chEdSave(reset){const W=CHED; if(!ACCT.admin||!ACCT.sb)return; W.busy=1; W.err=""; chEdDraw(); const S=chEdShape();
  const row={chord:W.c,frets:S.f.map(v=>v<0?"x":v).join(","),fingers:S.f.map((v,i)=>v>0&&W.n[i]&&W.n[i]!==" "?W.n[i]:"-").join(""),start:W.start,set_by:ACCT.claim&&ACCT.claim.player||null,updated_at:new Date().toISOString()};
  const {error}=reset?await ACCT.sb.from("chord_shapes").delete().eq("chord",W.c):await ACCT.sb.from("chord_shapes").upsert(row,{onConflict:"chord"});
  W.busy=0; if(error){W.err=/relation|does not exist|schema cache/i.test(error.message)?"Chord editing isn't set up yet: run build/supabase/chord_shapes.sql once in Supabase.":"Couldn't save: "+error.message; chEdDraw(); return}
  if(reset)delete CHORD_FIX[W.c]; else CHORD_FIX[W.c]=row; try{localStorage.setItem("rsc-chordfix",JSON.stringify(CHORD_FIX))}catch(e){}
  chEdClose(); acctDraw()}
document.addEventListener("click",e=>{const t=e.target;
  const ed=t.closest("[data-chedit]"); if(ed){e.preventDefault(); if(ACCT.admin)chEdOpen(ed.dataset.chedit); return}
  if(!t.closest("#chdlg"))return; const W=CHED;
  if(t.closest("[data-chclose]")){chEdClose(); return}
  if(t.closest("[data-chsave]")){chEdSave(false); return}
  if(t.closest("[data-chreset]")){chEdSave(true); return}
  const st=t.closest("[data-chstart]"); if(st){W.start=Math.min(20,Math.max(1,W.start+ +st.dataset.chstart)); chEdDraw(); return}
  const mk=t.closest("[data-chmk]"); if(mk){const i=+mk.dataset.chmk; W.f[i]=W.f[i]===0?-1:0; W.n[i]="-"; chEdDraw(); return}
  const cell=t.closest("button[data-chk]"); if(cell){const [i,fr]=cell.dataset.chk.split("-").map(Number); W.f[i]=fr; W.n[i]="-"; W.fresh=i; chEdDraw()}});
document.addEventListener("contextmenu",e=>{const cell=e.target.closest("#chdlg div[data-chk]"); if(!cell)return; e.preventDefault(); const i=+cell.dataset.chk.split("-")[0]; CHED.f[i]=-1; CHED.n[i]="-"; chEdDraw()});
document.addEventListener("input",e=>{const x=e.target.closest("#chdlg .chdot input"); if(!x)return; x.value=x.value.toUpperCase().replace(/[^1-4T]/g,""); CHED.n[+x.id.slice(3)]=x.value||"-"; chEdPrev()});
document.addEventListener("keydown",e=>{const x=e.target.closest("#chdlg .chdot input"); if(!x)return; const i=+x.id.slice(3);
  if((e.key==="Backspace"||e.key==="Delete")&&!x.value){e.preventDefault(); CHED.f[i]=-1; CHED.n[i]="-"; chEdDraw()} else if(e.key==="Enter"){e.preventDefault(); x.blur()}});
function learnLoad(){if(ACCT.learn&&ACCT.user&&ACCT.learn.uid!==ACCT.user.id)ACCT.learn=null; if(ACCT.learn||ACCT.learnBusy||!ACCT.user)return; const uid=ACCT.user.id; ACCT.learnBusy=1;
  ACCT.sb.from("learn_goals").select("item,done_at").then(({data,error})=>{ACCT.learnBusy=0; ACCT.learn=error?{uid,err:1,s:new Set(),t:new Map()}:{uid,s:new Set((data||[]).map(r=>r.item)),t:new Map((data||[]).map(r=>[r.item,Date.parse(r.done_at)||0]))};
    // F and B moved from the major chords to barre chords, Bm and Cm to the minor barre chords, Bm7 to the minor 7th barre chords, pinch harmonic to Techniques, and barre chords and pinch harmonic were single checkboxes: carry old ticks over
    try{const S=ACCT.learn.s;
      [[["cowboy/maj/F","cowboy/barre"],"cowboy/barre/F"],[["cowboy/maj/B"],"cowboy/barre/B"],[["cowboy/min/Bm"],"cowboy/minb/Bm"],[["cowboy/min/Cm"],"cowboy/minb/Cm"],[["cowboy/min7/Bm7"],"cowboy/min7b/Bm7"],[["cowboy/pinch","cowboy/pinch/Pinch harmonic"],"tech/harm/Pinch harmonic"],[["tech/harm/Harmonic"],"tech/harm/Natural harmonic"]].forEach(([from,to])=>{const old=from.filter(k=>S.has(k)); if(!old.length)return; S.add(to); old.forEach(k=>S.delete(k));
        ACCT.sb.from("learn_goals").upsert({item:to},{onConflict:"user_id,item",ignoreDuplicates:true}).then(()=>ACCT.sb.from("learn_goals").delete().eq("user_id",uid).in("item",old)).then(()=>{},()=>{})})}catch(e){}
    if(ACCT.tab==="learn")acctDraw(); try{twGoals()}catch(e){}})}
// Try playing this song: a random song that uses only chords you've checked off, or those plus one more
const LG_SONGS=[["Mazzy Star - Fade Into You",["A","Em","Bm"]],["The Cranberries - Zombie",["Em","C","G","D/F#"]],["Nickelback - Photograph",["E5","Badd11","D6add9","Aadd9"]],
  ["Nirvana - Smells Like Teen Spirit",["F5","A#5","G#5","C#5"]],["Radiohead - Creep",["G","B","C","Cm"]],["John Denver - Take Me Home, Country Roads",["G","Em","D","C"]],
  ["Ben E. King - Stand By Me",["G","Em","C","D"]],
  ["Bob Dylan - Knockin' on Heaven's Door",["G","D","Am","C"]],
  ["The Beatles - Let It Be",["C","G","Am","F"]],
  ["The Beatles - Love Me Do",["G","C","D"]],
  ["Bob Marley - Three Little Birds",["A","D","E"]],
  ["Lynyrd Skynyrd - Sweet Home Alabama",["D","C","G"]],
  ["Johnny Cash - Ring of Fire",["G","C","D"]],
  ["Creedence Clearwater Revival - Bad Moon Rising",["D","A","G"]],
  ["Green Day - Good Riddance (Time of Your Life)",["G","Cadd9","D","Em"]],
  ["Neil Young - Heart of Gold",["Em","C","D","G"]],
  ["Tracy Chapman - Fast Car",["Cmaj7","G","Em","D"]],
  ["Tom Petty - Free Fallin'",["D","Dsus4","A","Asus4"]],
  ["The Troggs - Wild Thing",["A","D","E","G"]],
  ["Ritchie Valens - La Bamba",["C","F","G"]],
  ["Bill Withers - Ain't No Sunshine",["Am","Em","G","Dm"]],
  ["John Legend - All of Me",["Em","C","G","D"]],
  ["The Office theme",["G","Bm","Em","C"]],
  ["Luis Fonsi - Despacito",["Bm","G","D","A"]],
  ["Coldplay - Viva la Vida",["C","D","G","Em"]],
  ["OutKast - Hey Ya!",["G","C","D","E"]],
  ["Bob Marley - No Woman, No Cry",["C","G","Am","F"]],
  ["Men at Work - Down Under",["Bm","A","G","D"]],
  ["a-ha - Take On Me",["A","E","F#m","D"]]];
// this week's songs are the same on every device: the first pick comes from the player and the week, and a pick made with 🔀 or 🆕
// is saved with their Learning goals (wk/<week>/gpick/<song>/<🆕 0|1> and wk/<week>/bpick/<song>)
var LG_SONG=null, LG_SONG_MORE=false, LG_SONG_SKIP=null, LG_SONG_RANK=null;
const lgRand=t=>{let h=2166136261; for(const ch of String(t)){h^=ch.charCodeAt(0); h=Math.imul(h,16777619)} return (h>>>0)/4294967296};
function lgPickSaved(L,kind){const p=`wk/${TW_MAX}/${kind}/`, k=L&&L.s?[...L.s].find(x=>x.startsWith(p)):null; if(!k)return null; const q=k.slice(p.length).split("/"); return {k,i:+q[0],m:q[1]==="1"}}
function lgPickSave(kind,i,m){const L=typeof ACCT!=="undefined"&&ACCT.learn; if(!L||L.err||i==null)return; const old=lgPickSaved(L,kind), nk=`wk/${TW_MAX}/${kind}/${i}${kind==="gpick"?"/"+(m?1:0):""}`;
  if(old&&old.k===nk)return; if(old)L.s.delete(old.k); L.s.add(nk);   /* (straight away here, then saved) */
  try{if(old)ACCT.sb.from("learn_goals").delete().match({user_id:ACCT.user.id,item:old.k}).then(()=>{}); ACCT.sb.from("learn_goals").insert({item:nk}).then(()=>{})}catch(e){}}
// chords that count as one you know (D/F# is D with F# on the low E string), and a note shown under a song that uses them
const LG_SAME={"D/F#":"D"}, LG_SAME_NOTE={"D/F#":"Note: D/F# is just D with F# played with the thumb on the low E string."};
// songs recorded in a higher key: the same chord shapes with a capo play along with the recording
const LG_CAPO={"John Legend - All of Me":1,"Coldplay - Viva la Vida":1,"Tom Petty - Free Fallin'":1,"Ben E. King - Stand By Me":2,"Tracy Chapman - Fast Car":2,"John Denver - Take Me Home, Country Roads":2};
const lgCapoNote=t=>LG_CAPO[t]?`Note: to play along with the recording, put a capo on the ${LG_CAPO[t]===1?"1st":"2nd"} fret and play these same chord shapes. A capo clamps all the strings at that fret, which raises every chord by ${LG_CAPO[t]===1?"one fret":"two frets"} without changing how you finger them.`:"";
// a chord with no card of its own counts as known when you know a card of the same type with no open strings: slide that shape so its root
// (on the shape's lowest played string) lands on the chord's root. Shapes with their roots on different strings are different shapes.
const LG_OPEN=[4,9,2,7,11,4], LG_STR=["low E","A","D","G","B","high E"], lgPc=r=>({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[r[0]]+(r[1]==="#"?1:r[1]==="b"?-1:0)+12)%12;
const lgMove=c=>{const m=/^([A-G][#b]?)([^/]*)$/.exec(c); if(!m)return []; const out=[];
  for(const n in CHORD_SHAPES){const k=/^([A-G][#b]?)([^/]*)$/.exec(n), S=CHORD_SHAPES[n][0]; if(n===c||!k||k[2]!==m[2]||/0/.test(S))continue;
    const st=[...S].findIndex(x=>x!=="x"), f=(lgPc(m[1])-LG_OPEN[st]+12)%12||12; out.push({n,st,f,d:f-(+S[st])})}
  return out.sort((x,y)=>x.f-y.f||x.st-y.st)};
const lgKnows=(know,c)=>know.has(c)||(LG_SAME[c]&&know.has(LG_SAME[c]))||(!CHORD_SHAPES[c]&&lgMove(c).some(x=>know.has(x.n)));
const lgMoveNote=(know,c)=>{const M=lgMove(c), x=M.find(y=>know.has(y.n))||M[0]; if(!x)return ""; const ord=v=>v+(v%10===1&&v!==11?"st":v%10===2&&v!==12?"nd":v%10===3&&v!==13?"rd":"th");
  const r=c.match(/^[A-G][#b]?/)[0], L="CDEFGAB", i=L.indexOf(r[0]), alt=r[1]==="#"&&!"EB".includes(r[0])?L[(i+1)%7]+"b":r[1]==="b"&&!"CF".includes(r[0])?L[(i+6)%7]+"#":"";
  return `Note: ${c}${alt?` (the same chord as ${alt}${c.slice(r.length)})`:""} is the ${x.n} shape (root on the ${LG_STR[x.st]} string) moved ${x.d>0?"up":"down"} ${Math.abs(x.d)} fret${Math.abs(x.d)===1?"":"s"}, so its root is at the ${ord(x.f)} fret. Shapes with no open strings move anywhere on the neck.`};
function lgSongHtml(L){if(!L||L.err)return ""; const sv=lgPickSaved(L,"gpick"), seed=`${L.uid}|${TW_MAX}`; if(sv&&LG_SONG==null&&LG_SONG_SKIP==null){LG_SONG=sv.i; LG_SONG_MORE=sv.m}
  if(!LG_SONG_RANK)LG_SONG_RANK=LG_SONGS.map((x,i)=>lgRand(`${seed}|r${i}`)); const know=new Set([...L.s].map(k=>k.split("/").pop()).filter(c=>CHORD_SHAPES[c]));
  const all=LG_SONGS.map((x,i)=>({i,new:x[1].filter(c=>!lgKnows(know,c))})), ok=all.filter(x=>!x.new.length), more=all.filter(x=>x.new.length>=1);
  /* 🔀 picks songs using only chords you know; 🆕 steps through songs with new chords to learn, fewest new chords first (ties in a random order for this visit) */
  more.sort((a,b)=>a.new.length-b.new.length||LG_SONG_RANK[a.i]-LG_SONG_RANK[b.i]);
  const pressed=LG_SONG_SKIP!=null, pick=a=>{const b=a.length>1?a.filter(x=>x.i!==LG_SONG_SKIP):a; return b[Math.floor((pressed?Math.random():lgRand(`${seed}|g`))*b.length)].i};
  if(LG_SONG_MORE&&!more.length)LG_SONG_MORE=false; if(!LG_SONG_MORE&&!ok.length){if(!more.length)return ""; LG_SONG_MORE=true}
  const pool=LG_SONG_MORE?more:ok; if(LG_SONG==null||!pool.some(x=>x.i===LG_SONG))LG_SONG=LG_SONG_MORE?more[(more.findIndex(x=>x.i===LG_SONG_SKIP)+1)%more.length].i:pick(pool); LG_SONG_SKIP=null; if(pressed)lgPickSave("gpick",LG_SONG,LG_SONG_MORE);
  const [t,cs]=LG_SONGS[LG_SONG], nw=cs.filter(c=>!lgKnows(know,c)), notes=cs.filter(c=>LG_SAME_NOTE[c]).map(c=>LG_SAME_NOTE[c]).concat(cs.filter(c=>!CHORD_SHAPES[c]&&lgMove(c).length).map(c=>lgMoveNote(know,c))).concat(lgCapoNote(t)||[]);
  return `<div class="lgsong"><div class="lgsongtop"><span class="lgsongh">🎸 Try playing this song</span><span class="lgsongbtns">${ok.length>(LG_SONG_MORE?0:1)?`<button type="button" class="clear" data-lgsong title="Another song using only chords you know" aria-label="Another song">🔀</button>`:""}${more.length>(LG_SONG_MORE?1:0)?`<button type="button" class="clear" data-lgsongnew title="Next song with new chords to learn (fewest new chords first)" aria-label="A song with new chords to learn">🆕</button>`:""}</span></div><b>${esc(t)}</b><span class="lgsongc">${cs.map(c=>`<span class="${lgKnows(know,c)?"k":"n"}"${lgKnows(know,c)?"":` title="A chord you haven't checked off yet"`}>${esc(c)}</span>`).join("")}</span>${nw.length?`<small>${nw.length===1?"One new chord":`${nw.length} new chords`} to learn: ${nw.map(c=>{const j=CHORD_SHAPES[c]?c:(lgMove(c)[0]||{}).n; return j?`<button type="button" class="lgnewc" data-lgnewc="${esc(j)}" title="Show ${esc(j)} in the chords below">${j===c?`Jump to ${esc(j)}`:`${esc(c)} · Jump to ${esc(j)}`}</button>`:`<span class="lgnewx">${esc(c)}</span>`}).join(" ")}</small>`:`<small>You know all of its chords!</small>`}${notes.map(x=>`<p class="lgsongn">${esc(x)}</p>`).join("")}</div>`}
// the new chord's name jumps down to its card
document.addEventListener("click",e=>{const b=e.target.closest("[data-lgnewc]"); if(!b)return; const c=b.dataset.lgnewc, f=[...document.querySelectorAll(".lgsec .lgfig[data-learnfig]")].find(x=>x.dataset.learnfig.split("/").pop()===c); if(f)f.scrollIntoView({behavior:"smooth",block:"center"})});
document.addEventListener("click",e=>{const a=e.target.closest("[data-lgsong]"), n=e.target.closest("[data-lgsongnew]"); if(!a&&!n)return; LG_SONG_MORE=!!n; LG_SONG_SKIP=LG_SONG; LG_SONG=null; acctDraw()});
// the bass version of Try playing this song: a song, its key and the scale it uses (jumps to that scale's cards). Admins add a short tab
// for each song themselves (bass_tabs.sql); the tabs live in the database, not here
const LG_BSONGS=[["The White Stripes - Seven Nation Army","E","minor"],["Queen - Another One Bites the Dust","E","pminor"],["Ben E. King - Stand By Me","A","major"],
  ["Cream - Sunshine of Your Love","D","pminor"],["The Police - Walking on the Moon","D","minor"],["Billie Eilish - Bad Guy","G","minor"],
  ["Gotye - Somebody That I Used to Know","D","minor"],["Michael Jackson - Billie Jean","F#","pminor"],["Deep Purple - Smoke on the Water","G","pminor"]];
var LG_BSONG=null, BTAB_ED=null, BKEY_ED=null; let BASS_TABS={}; try{BASS_TABS=JSON.parse(localStorage.getItem("rsc-basstabs")||"{}")||{}}catch(e){}
function bassTabLoad(force){if((bassTabLoad.done&&!force)||!ACCT.sb)return; bassTabLoad.done=1;
  ACCT.sb.from("bass_tabs").select("*").then(({data,error})=>{if(error||!data)return; const m={}; for(const r of data)m[r.song]=r; BASS_TABS=m;
    try{localStorage.setItem("rsc-basstabs",JSON.stringify(m))}catch(e){} if(ACCT.tab==="learn")acctDraw()})}
const lgBKnows=(L,id)=>[...L.s].some(k=>k.startsWith("bscales/"+id+"/"));
// the tab editor: 4 strings (G on top) × 2 measures of 16 steps; saved as plain text tab, 3 characters a step ("-7-", "12-", "---")
const BT_S=["G","D","A","E"], BT_N=32, BT_M=16; let BTG=null;
function btParse(t){const g=BT_S.map(()=>Array(BT_N).fill("")); const L=String(t||"").split("\n");
  BT_S.forEach((n,r)=>{const m=L.map(x=>/^([GDAE])\|(.*)\|\s*$/.exec(x.trim())).find(m=>m&&m[1]===n); if(!m)return; const b=m[2].replace(/\|/g,"");
    for(let c=0;c<BT_N&&c*3<b.length;c++){const v=b.slice(c*3,c*3+3).replace(/-/g,""); if(/^(\d{1,2}|x)$/.test(v))g[r][c]=v}});
  return g}
const btText=g=>BT_S.map((n,r)=>n+"|"+[0,1].map(k=>g[r].slice(k*BT_M,(k+1)*BT_M).map(v=>!v?"---":v.length===1?`-${v}-`:`${v}-`).join("")).join("|")+"|").join("\n");
function btGridHtml(){const G=BTG; if(!G)return ""; return BT_S.map((n,r)=>`<div class="lgbtrow"><b>${n}</b>${G.g[r].map((v,c)=>`${c===BT_M?`<i></i>`:""}<span data-bc="${r},${c}" class="${r===G.r&&c===G.c?"cur":""}">${v?esc(v):"–"}</span>`).join("")}</div>`).join("")}
function btDraw(){const x=$("btgrid"); if(x)x.innerHTML=btGridHtml()}
function btKey(k){const G=BTG; if(!G)return false; const now=Date.now(), cell=G.g[G.r];
  if(k==="ArrowLeft"||k==="←")G.c=Math.max(0,G.c-1); else if(k==="ArrowRight"||k==="→")G.c=Math.min(BT_N-1,G.c+1);
  else if(k==="ArrowUp"||k==="↑")G.r=Math.max(0,G.r-1); else if(k==="ArrowDown"||k==="↓")G.r=Math.min(3,G.r+1);
  else if(/^\d$/.test(k)){const v=cell[G.c]; cell[G.c]=G.last&&G.last.r===G.r&&G.last.c===G.c&&now-G.last.t<900&&/^[12]$/.test(v)&&+(v+k)<=24?v+k:k; G.last={r:G.r,c:G.c,t:now}; btDraw(); return true}
  else if(k==="x"||k==="X")cell[G.c]="x"; else if(k==="Backspace"||k==="⌫"){if(!cell[G.c])G.c=Math.max(0,G.c-1); cell[G.c]=""} else if(k==="Delete")cell[G.c]="";
  else return false;
  G.last=null; btDraw(); return true}
document.addEventListener("keydown",e=>{if(!e.target.closest||!e.target.closest("#btgrid")||e.ctrlKey||e.metaKey||e.altKey)return; if(btKey(e.key))e.preventDefault()});
document.addEventListener("click",e=>{const c=e.target.closest("#btgrid [data-bc]"); if(c&&BTG){const [r,k]=c.dataset.bc.split(",").map(Number); BTG.r=r; BTG.c=k; BTG.last=null; btDraw(); $("btgrid").focus(); return}
  const b=e.target.closest("[data-btk]"); if(b&&BTG){btKey(b.dataset.btk); const g=$("btgrid"); if(g)g.focus({preventScroll:true})}});
// admins: does each saved tab stay inside the scale its song is linked to? (notes from the tab's frets: G D A E strings)
const BT_OPEN={G:7,D:2,A:9,E:4}, BT_SC={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],pmajor:[0,2,4,7,9],pminor:[0,3,5,7,10]}, BT_NAME=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const BT_SCN={major:"Major Scale",minor:"Minor Scale",pmajor:"Major Pentatonic Scale",pminor:"Minor Pentatonic Scale"};
// a song's key and scale: the built-in ones, unless an admin changed them (saved with the song's row in bass_tabs)
const lgBS=i=>{const x=LG_BSONGS[i], o=BASS_TABS[x[0]]||{}; return [x[0],o.root&&BT_NAME.includes(o.root)?o.root:x[1],o.scale&&BT_SC[o.scale]?o.scale:x[2]]};
function btCheck(song){const S=lgBS(LG_BSONGS.findIndex(x=>x[0]===song)), T=BASS_TABS[song]; if(!S||!T||!T.tab)return null; const g=btParse(T.tab), r=lgPc(S[1]), out={};
  g.forEach((row,i)=>row.forEach(v=>{if(!/^\d+$/.test(v))return; const pc=(BT_OPEN[BT_S[i]]+ +v)%12; if(!BT_SC[S[2]].includes((pc-r+12)%12)){const k=BT_NAME[pc]; (out[k]=out[k]||[]).push(`${BT_S[i]} string fret ${v}`)}}));
  const fits=Object.keys(BT_SC).filter(id=>id!==S[2]&&g.every((row,i)=>row.every(v=>!/^\d+$/.test(v)||BT_SC[id].includes(((BT_OPEN[BT_S[i]]+ +v)%12-r+24)%12))));
  return {bad:out,fits,root:S[1],scale:S[1]+" "+BT_SCN[S[2]]}}
const btCheckLine=song=>{const C=btCheck(song); if(!C)return ""; const b=Object.keys(C.bad);
  return b.length?`⚠ Not all in ${C.scale}: ${b.map(n=>`${n} (${[...new Set(C.bad[n])].join(", ")})`).join("; ")}.${C.fits.length?` It does fit the ${C.fits.map(x=>BT_SCN[x]).join(" or the ")} in ${C.root}.`:""}`:`✓ Every note is in ${C.scale}.`};
// the songs to pick from: players only get songs that have a tab (admins see them all, to fill them in); ones in a scale you've checked come first
function lgBPool(L){const all=LG_BSONGS.map((x,i)=>i).filter(i=>ACCT.admin||(BASS_TABS[LG_BSONGS[i][0]]||{}).tab), known=all.filter(i=>lgBKnows(L,lgBS(i)[2])); return known.length?known:all}
function lgBassSongHtml(L){if(!L||L.err)return ""; const pool=lgBPool(L); if(!pool.length)return "";
  const bsv=lgPickSaved(L,"bpick"); if(LG_BSONG==null&&bsv&&pool.includes(bsv.i))LG_BSONG=bsv.i;
  if(LG_BSONG==null||!pool.includes(LG_BSONG))LG_BSONG=pool[Math.floor(lgRand(`${L.uid}|${TW_MAX}|b`)*pool.length)];
  const [t,r,id]=lgBS(LG_BSONG), G=LEARN_BASS.find(x=>x.id==="bscales").g.find(x=>x.id===id), kn=lgBKnows(L,id), key=r+(/minor/.test(id)?" minor":" major");
  const f=(lgPc(r)-4+12)%12, ord=v=>v+(v===1?"st":v===2?"nd":v===3?"rd":"th"), where=f===0?"the E string's 12th fret (or open)":`the E string's ${ord(f)} fret`;
  const tab=BASS_TABS[t]&&BASS_TABS[t].tab, ed=BTAB_ED===t;
  return `<div class="lgsong"><div class="lgsongtop"><span class="lgsongh">🎸 Try playing this song</span>${pool.length>1?`<button type="button" class="clear" data-lgbsong title="Another song" aria-label="Another song">🔀</button>`:""}</div><b>${esc(t)}</b><span class="lgsongc"><span class="${kn?"k":"n"}">${esc(key)}</span></span><small>Uses ${kn?`${esc(G.t.replace(/^The /,"the "))} ✓`:`<button type="button" class="lgnewc" data-lgnewc="${esc(G.i[0])}" title="Show ${esc(G.t)} below">Jump to ${esc(G.t.replace(/^The /,""))}</button>`}</small>`+
    `<p class="lgsongn">Note: the scale pictures are in G. ${r==="G"?"This song is in G too, so play them where they are.":`Slide them so the ringed R is on ${esc(r)}: ${where}.`}</p>`+
    (ed?`<div class="lgbtabed"><div id="btgrid" class="lgbtgrid" tabindex="0" role="grid" aria-label="Tab editor: arrow keys move, numbers type a fret">${btGridHtml()}</div><small>Arrow keys move along and between strings. Type a fret number (two digits quickly for 10 and up), x for a dead note, Backspace or Delete to clear. On a phone, tap a spot and use the buttons.</small><div class="lgbtpad">${["0","1","2","3","4","5","6","7","8","9","x","←","→","↑","↓","⌫"].map(k=>`<button type="button" class="btn ghost small" data-btk="${k}">${k}</button>`).join("")}</div><div><button type="button" class="btn small" data-btabsave>Save tab</button>${tab?`<button type="button" class="btn ghost small" data-btabdel>Remove tab</button>`:""}<button type="button" class="btn ghost small" data-btabx>Cancel</button></div></div>`
      :(tab?`<pre class="lgbtab">${esc(tab)}</pre>`:"")+(ACCT.admin&&tab?`<p class="lgsongn lgbtchk">${esc(btCheckLine(t))}</p>`:"")+(ACCT.admin&&Object.keys(BASS_TABS).length?`<details class="lgbtall"><summary>Check all saved tabs (admins)</summary><ul>${LG_BSONGS.filter(x=>BASS_TABS[x[0]]).map(x=>`<li><b>${esc(x[0])}</b> ${esc(btCheckLine(x[0]))}</li>`).join("")}</ul></details>`:"")+(ACCT.admin?(BKEY_ED===t?`<div class="lgbkey"><label>Key <select id="bkroot">${BT_NAME.map(n=>`<option${n===r?" selected":""}>${n}</option>`).join("")}</select></label><label>Scale <select id="bkscale">${Object.keys(BT_SCN).map(k=>`<option value="${k}"${k===id?" selected":""}>${BT_SCN[k]}</option>`).join("")}</select></label><button type="button" class="btn small" data-bksave>Save</button>${BASS_TABS[t]&&(BASS_TABS[t].root||BASS_TABS[t].scale)?`<button type="button" class="btn ghost small" data-bkreset title="Go back to ${esc(LG_BSONGS[LG_BSONG][1])} ${esc(BT_SCN[LG_BSONGS[LG_BSONG][2]])}">Reset</button>`:""}<button type="button" class="btn ghost small" data-bkx>Cancel</button></div>`:`<span class="lgbtabbtns"><button type="button" class="clear lgbtabbtn" data-bked title="Admins: change this song's key and scale">✎ Key &amp; scale</button><button type="button" class="clear lgbtabbtn" data-btabed title="Admins: ${tab?"edit":"add"} a short tab for this song">✎ ${tab?"Edit tab":"Add tab"}</button></span>`):""))+`</div>`}
document.addEventListener("click",async e=>{const L=ACCT.learn;
  if(e.target.closest("[data-lgbsong]")){if(!L)return; const pool=lgBPool(L).filter(i=>i!==LG_BSONG); if(pool.length){LG_BSONG=pool[Math.floor(Math.random()*pool.length)]; lgPickSave("bpick",LG_BSONG)} BTAB_ED=null; acctDraw(); return}
  if(e.target.closest("[data-bked]")){BKEY_ED=LG_BSONGS[LG_BSONG][0]; BTAB_ED=null; acctDraw(); return}
  if(e.target.closest("[data-bkx]")){BKEY_ED=null; acctDraw(); return}
  const ks=e.target.closest("[data-bksave]"), kr=e.target.closest("[data-bkreset]"); if(ks||kr){const song=BKEY_ED; if(!song||!ACCT.sb)return; const row=BASS_TABS[song]||{}, by=ACCT.claim&&ACCT.claim.player||null, at=new Date().toISOString();
    const nv=ks?{root:$("bkroot").value,scale:$("bkscale").value}:{root:null,scale:null};
    const {error}=kr&&!row.tab?await ACCT.sb.from("bass_tabs").delete().eq("song",song):await ACCT.sb.from("bass_tabs").upsert({song,...nv,set_by:by,updated_at:at},{onConflict:"song"});
    if(error){alert(/relation|does not exist|schema cache|column/i.test(error.message)?"Changing the key isn't set up yet: run build/supabase/bass_tabs.sql again in Supabase.":"Couldn't save: "+error.message);return}
    if(kr&&!row.tab)delete BASS_TABS[song]; else BASS_TABS[song]={...row,song,...nv}; try{localStorage.setItem("rsc-basstabs",JSON.stringify(BASS_TABS))}catch(x){} BKEY_ED=null; acctDraw(); return}
  if(e.target.closest("[data-btabed]")){BKEY_ED=null; const t=LG_BSONGS[LG_BSONG][0]; BTAB_ED=t; BTG={g:btParse(BASS_TABS[t]&&BASS_TABS[t].tab),r:0,c:0,last:null}; acctDraw(); const g=$("btgrid"); if(g)g.focus({preventScroll:true}); return}
  if(e.target.closest("[data-btabx]")){BTAB_ED=null; acctDraw(); return}
  const sv=e.target.closest("[data-btabsave]"), dl=e.target.closest("[data-btabdel]"); if(!sv&&!dl)return; const song=BTAB_ED; if(!song||!ACCT.sb||!BTG)return;
  const v=dl||!BTG.g.some(r=>r.some(Boolean))?"":btText(BTG.g); if(sv&&!v){alert("Type a tab first, or press Cancel.");return}
  const row=BASS_TABS[song]||{}, keep=dl&&(row.root||row.scale); /* removing a tab keeps a changed key and scale */
  const {error}=dl&&!keep?await ACCT.sb.from("bass_tabs").delete().eq("song",song):dl?await ACCT.sb.from("bass_tabs").update({tab:null}).eq("song",song):await ACCT.sb.from("bass_tabs").upsert({song,tab:v,set_by:ACCT.claim&&ACCT.claim.player||null,updated_at:new Date().toISOString()},{onConflict:"song"});
  if(error){alert(/relation|does not exist|schema cache/i.test(error.message)?"Bass tabs aren't set up yet: run build/supabase/bass_tabs.sql once in Supabase.":"Couldn't save: "+error.message);return}
  if(dl&&!keep)delete BASS_TABS[song]; else BASS_TABS[song]={...row,song,tab:dl?null:v}; try{localStorage.setItem("rsc-basstabs",JSON.stringify(BASS_TABS))}catch(x){} BTAB_ED=null; acctDraw()});
// the bass goals, and the Guitar/Bass toggle (starts on whichever the player has played more challenges on; remembered on this device)
const LEARN_BASS=[
{id:"btech",t:"Techniques",g:[
    {id:"more",t:"I can play these basic techniques",i:["Tremolo","Vibrato","Sustain","Accent","Tapping"]},
    {id:"bend",t:"I can bend strings",i:["Half step bend","Full step bend"]},
    {id:"legato",t:"I can play hammer-ons and pull-offs",i:["Hammer-on","Pull-off"]},
    {id:"slide",t:"I can slide between notes",i:["Slide up","Slide down"]},
    {id:"mute",t:"I can mute strings",i:["Palm mute","Frethand mute"]},
    {id:"harm",t:"I can play harmonics",i:["Natural harmonic"]}]},
  {id:"bfret",t:"Learning the fretboard",g:[{id:"notes",t:"I know the notes on each string from memory",i:["Bass E","Bass A","Bass D","Bass G"]}]},
  {id:"bscales",t:"Scales",g:[
    {id:"pmajor",t:"The Major Pentatonic Scale",i:["Bass PMajor 1","Bass PMajor 2","Bass PMajor 3","Bass PMajor 4","Bass PMajor 5"],d:"Shown in G major pentatonic: the major scale without its 4 and 7, so five notes (R, 2, 3, 5, 6). R (ringed) is the root, G."},
    {id:"major",t:"The Major Scale",i:["Bass Major 1","Bass Major 2","Bass Major 3","Bass Major 4","Bass Major 5"],d:"Shown in G major: the numbers are the scale degrees, and R (ringed) is the root, G."},
    {id:"pminor",t:"The Minor Pentatonic Scale",i:["Bass PMinor 1","Bass PMinor 2","Bass PMinor 3","Bass PMinor 4","Bass PMinor 5"],d:"Shown in G minor pentatonic: the minor scale without its 2 and b6, so five notes (R, b3, 4, 5, b7). R (ringed) is the root, G."},
    {id:"minor",t:"The Minor Scale",i:["Bass Minor 1","Bass Minor 2","Bass Minor 3","Bass Minor 4","Bass Minor 5"],d:"Shown in G minor: the numbers are the scale degrees, and R (ringed) is the root, G."}]}];
var LG_BASS=false;   // the Learning goals tab is showing the bass goals (the technique pictures draw four strings)
var LG_INST=(()=>{try{return localStorage.getItem("rsc-lginst")}catch(e){return null}})();
function lgInst(n){if(LG_INST==="guitar"||LG_INST==="bass")return LG_INST;
  try{const E=sbIx().ent[String(n).toLowerCase()]||[]; let b=0,g=0; E.forEach(x=>x.c[0]===2?b++:g++); return b>g?"bass":"guitar"}catch(e){return "guitar"}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-lginst]"); if(!b)return; LG_INST=b.dataset.lginst; try{localStorage.setItem("rsc-lginst",LG_INST)}catch(e){} acctDraw()});
// how to read the chord pictures in each view (the top of the Chords section; the one shown now is marked)
const lgViewsHelp=()=>{const V=[["chart","Chord diagram","Like a songbook: the strings run up and down, low E on the left and high e on the right. The thick bar at the top is the nut; “5fr” means the chart starts at the 5th fret. ✕ means don't play that string, and a ring above it means play it open. The numbers under the chart are the fingers: 1 index, 2 middle, 3 ring, 4 pinky."],
    ["rs","RS2014","The chord the way Rocksmith 2014 shows it: frets run left to right (numbered in yellow underneath), with the low E string (red) at the top and the high e (purple) at the bottom, in the game's string colors. A string that's played open glows all the way across; a string that isn't drawn isn't played. The small number after each note's interval is the finger."],
    ["rsinv","RS2014 inverted","The same, flipped: high e (purple) at the top and low E (red) at the bottom, like the game with inverted strings turned on."]];
  return `<details class="sbabout lgviews"${LG_HELP?" open":""}><summary>How to read the diagrams?</summary><p>In every view, each note shows its interval from the chord's root: R is the root, 3 the third (b3 a minor third), 5 the fifth (b5 flat, #5 sharp), 4 the fourth, 6 the sixth, 7 the major seventh (b7 the minor seventh) and 9 the ninth. Change the view with the buttons above.</p>
    <ul>${V.map(([k,t,d])=>`<li${LG_VIEW===k?` class="on"`:""}><b>${t}${LG_VIEW===k?" (showing)":""}:</b> ${d}</li>`).join("")}</ul></details>`};
var LG_HELP=false;   // stays open across redraws
document.addEventListener("toggle",e=>{if(e.target.classList&&e.target.classList.contains("lgviews"))LG_HELP=e.target.open},true);
function learnSection(){if(!ACCT.claim||ACCT.claim.status!=="approved")return ""; learnLoad(); chordFixLoad(); bassTabLoad(); const L=ACCT.learn&&ACCT.user&&ACCT.learn.uid===ACCT.user.id?ACCT.learn:null;
  const box=(k,lab,cls)=>`<label class="lgck${cls||""}"><input type="checkbox" data-learn="${esc(k)}"${L&&L.s.has(k)?" checked":""}${L&&!L.err?"":" disabled"}><span>${esc(lab)}</span></label>`;
  const inst=lgInst(ACCT.claim.player), bass=inst==="bass"; LG_BASS=bass;
  const body=(bass?LEARN_BASS:LEARN).map(S=>{const keys=S.g.flatMap(g=>g.i?g.i.map(c=>`${S.id}/${g.id}/${c}`):[`${S.id}/${g.id}`]), n=L?keys.filter(k=>L.s.has(k)).length:0;
    return `<div class="lgset" id="lgset-${S.id}"><h4>${esc(S.t)}<small>${n} of ${keys.length}${n===keys.length?" · done 🤘":""}</small></h4>${S.id==="cowboy"?`<p class="lgtip">Remember to mute the strings that you're not playing! There are many different ways to play the same chords, these are just one.</p>${lgViewsHelp()}`:""}<ul>${S.g.map(g=>{
      if(!g.i)return `<li>${box(`${S.id}/${g.id}`,g.t)}</li>`;
      const all=L&&g.i.every(c=>L.s.has(`${S.id}/${g.id}/${c}`));
      return `<li><div class="lgg${all?" done":""}">${all?"✓ ":""}${esc(g.t)}:</div>${g.d?`<p class="lgdesc">${esc(g.d)}</p>`:""}${(()=>{const np=g.i.filter(c=>!CHORD_SHAPES[c]&&!TECH[c]&&!FRET_STR[c]&&!SCALES[c]); return np.length?`<div class="lgchips">${np.map(c=>box(`${S.id}/${g.id}/${c}`,c," chip")).join("")}</div>`:""})()}${chordPics(g.i,c=>!!(L&&L.s.has(`${S.id}/${g.id}/${c}`)),c=>L&&!L.err?`${S.id}/${g.id}/${c}`:null)}</li>`}).join("")}</ul></div>`}).join("");
  return `<div class="acctsec lgsec"><p class="dim">Only you can see this. Check things off as you learn them.${L?(L.err?" Couldn't load your targets right now.":""):" Loading…"}</p><div class="seg lgview lginst" role="radiogroup" aria-label="Instrument">${[["guitar","Guitar"],["bass","Bass"]].map(([k,t])=>`<button type="button" class="s-all" data-lginst="${k}" aria-pressed="${inst===k}">${t}</button>`).join("")}</div>${bass?lgBassSongHtml(L):lgSongHtml(L)}<div class="lgjump">Jump to: ${(bass?[["btech","Techniques"],["bfret","Strings"],["bscales","Scales"]]:[["tech","Techniques"],["cowboy","Chords"],["fret","Strings"],["scales","Scales"],["triads","Triads"]]).map(([k,t])=>`<button type="button" class="clear" data-lgjump="${k}">${t}</button>`).join("")}</div><div class="seg lgview" role="radiogroup" aria-label="Chord pictures">${[["chart","Chord diagram"],["rs","RS2014"],["rsinv","RS2014 inverted"]].map(([k,t])=>`<button type="button" class="s-all" data-lgview="${k}" aria-pressed="${LG_VIEW===k}">${t}</button>`).join("")}</div>${body}</div>`}
async function learnSet(k,on){if(!ACCT.learn||!ACCT.user)return false;
  const {error}=on?await ACCT.sb.from("learn_goals").insert({item:k}):await ACCT.sb.from("learn_goals").delete().match({user_id:ACCT.user.id,item:k});
  if(error&&!(on&&/duplicate/i.test(error.message))){alert("Couldn't save that: "+error.message); return false}
  on?ACCT.learn.s.add(k):ACCT.learn.s.delete(k); if(ACCT.learn.t)on?ACCT.learn.t.set(k,Date.now()):ACCT.learn.t.delete(k); acctDraw(); try{twGoals()}catch(e){} return true}
document.addEventListener("change",async e=>{const c=e.target.closest("input[data-learn]"); if(!c||!ACCT.learn||!ACCT.user)return; const on=c.checked; c.disabled=true;
  if(!await learnSet(c.dataset.learn,on)){c.checked=!on; c.disabled=false}});
// a chord card is its own checkbox: click it (or Space/Enter) to check the chord off (the ✎ edit button doesn't)
const lgFigGo=f=>{if(f.dataset.busy)return; f.dataset.busy=1; learnSet(f.dataset.learnfig,f.getAttribute("aria-checked")!=="true").then(()=>{delete f.dataset.busy})};
document.addEventListener("click",e=>{const f=e.target.closest(".lgfig[data-learnfig]"); if(!f||e.target.closest("[data-chedit]"))return; lgFigGo(f)});
document.addEventListener("keydown",e=>{const f=e.target.closest&&e.target.closest(".lgfig[data-learnfig]"); if(!f||e.target!==f||(e.key!==" "&&e.key!=="Enter"))return; e.preventDefault(); lgFigGo(f)});
function acctProfile(n){
  // the #1 medal-leader chips get their own section, just above Player profile (hidden inside the card here)
  const leads=plLeads(n);
  return `<div class="acctsec acctlead"${leads?"":" hidden"}><div id="acct-lead" class="plead" data-n="${esc(n)}">${leads}</div></div><div class="acctsec"><h3>Player profile</h3><div id="acct-p"></div></div>${WR.wins[n]?`<div class="acctsec"><h3>Win profile</h3><div id="acct-w"></div></div>`:""}${hosts[n]?`<div class="acctsec"><h3>Host profile</h3><div id="acct-h"></div></div>`:""}`;
}
// header button and dialog
let BTN_RETRY=0;   // a redraw once the time for keeping old badges is up
function acctBtn(){const b=$("acctbtn"); b.hidden=!ACCT.on; try{twWrapTop()}catch(e){} try{renderSbEmpty()}catch(e){} try{twGoals()}catch(e){console.error(e)}
  // while the login is still loading, leave the button as it is (the copy from the last visit), so its badges don't flash off and on
  if(!ACCT.ready||ACCT.loading)return;
  // a badge whose data hasn't loaded yet keeps the one already on the button until it has
  const was={}; b.querySelectorAll(".nbadge[data-bk]").forEach(x=>was[x.dataset.bk]=x.outerHTML);
  // (a badge that can't be due without that data isn't kept: 📣 the Friday post on any day but Friday, 📢 the recruitment post from Monday
  // to Friday; nor is one kept 20 s after the page opened)
  // (badges that can't be due at this time aren't shown, not even one kept from the last visit while the data loads)
  const could={fri:()=>new Date().getDay()===5, rp:()=>[6,0].includes(new Date().getDay()), cd:()=>{try{return new Date().getDay()===6&&nyAt(weekAt(TW_MAX)[1])-Date.now()<=36*36e5}catch(e){return true}},
    hl:()=>{try{return hlRemind()&&!!SB.weeks[ELO_DONE]&&!!WPOSTS[ELO_DONE+1]}catch(e){return true}}};
  const held=(k,f)=>{try{if(could[k]&&!could[k]())return ""; const wait=performance.now()<20000&&(k==="lk"?!WL_LOADED:k==="rp"?ACCT.rposts===undefined||!!ACCT.rpLoading||!WL_LOADED||!WCLOSE_ON:k==="hl"||k==="hm"||k==="fri"?HM_IMP.st===undefined||HM_IMP.st===null:k==="iss"||k==="ty"?TY_DIS===undefined||TY_DIS===null:k==="cd"?!WCLOSE_ON:false); if(wait){try{f()}catch(e){} if(k==="ty")return "";   /* 🔍 isn't kept from the last visit: it only shows once this visit's checks are in, so it can't flash */
    if(!BTN_RETRY)BTN_RETRY=setTimeout(()=>{BTN_RETRY=0; try{acctBtn()}catch(e){}},Math.max(1000,20500-performance.now())); return was[k]||""} return f()}catch(e){return was[k]||""}};   /* while waiting, f() still runs once so the data it needs starts loading (the button is redrawn when it arrives); otherwise a badge kept from the last visit stayed until the profile was opened */
  b.title=ACCT.claim&&ACCT.claim.status==="approved"?"Opens your profile: your own stats page, last week's medals, your song ratings and your forum signature banner"
    :ACCT.claim?"Opens your profile. Your player claim is waiting for an admin to approve it"
    :ACCT.user?"Opens your profile, where you can claim your player name so you can rate songs and sign up to host"
    :"Log in with your email to claim your player profile, see your own stats page, rate songs and sign up to host"; b.textContent=ACCT.claim&&ACCT.claim.status==="approved"?"👤 "+ACCT.claim.player:ACCT.user?"👤 Profile":"👤 Log in";
  const n=ACCT.admin?ACCT.claims.filter(c=>c.status==="pending").length:0; // admins: how many claims are waiting
  if(n)b.insertAdjacentHTML("beforeend",`<span class="nbadge nbemo" data-bk="cl" title="${n} claim${n===1?"":"s"} waiting for approval">👤</span>`);   // (the button's badges are emoji only; the count is in the hover text)
  // players: how many times they've been passed on this week's scoreboard since their last visit (Your week tab)
  const yn=ACCT.claim&&ACCT.claim.status==="approved"?ywUnseen(ACCT.claim.player).length:0;
  if(yn)b.insertAdjacentHTML("beforeend",`<span class="nbadge nbyel" data-bk="yw" title="Passed ${yn} time${yn===1?"":"s"} on this week's scoreboard · dismiss it in Your week">⬇️</span>`);
  const sd=ACCT.claim&&ACCT.claim.status==="approved"?seasUnseen(ACCT.claim.player).length:0;
  if(sd)b.insertAdjacentHTML("beforeend",`<span class="nbadge nbyel" data-bk="se" title="Your season ranking is in danger on ${sd} path${sd===1?"":"s"} · dismiss it in Your week">🏁</span>`);
  // this week's host: likely issues in last week's scoreboard (Host tab)
  b.insertAdjacentHTML("beforeend",held("iss",()=>{const L=hostIssueList(), n=hostIssueN(); return n?`<span class="nbadge nbemo" data-bk="iss" title="${n} likely scoreboard issue${n===1?"":"s"} in ${L.map(H=>"Week "+H.w).join(" and ")} · see the Host tab">🔧</span>`:""}));
  // admins: new likely typos in this week's scoreboard (Scoreboard checks, Admin tab)
  if(ACCT.admin)b.insertAdjacentHTML("beforeend",held("ty",()=>{const t=tyNewN(); return t?`<span class="nbadge nbemo" data-bk="ty" title="${t} likely typo${t===1?"":"s"} in this week's scoreboard · see Scoreboard checks in the Admin tab">🔍</span>`:""}));
  b.insertAdjacentHTML("beforeend",held("lk",lkBadge));
  b.insertAdjacentHTML("beforeend",held("fri",friBadge)+held("rp",rpBadge)+held("hm",hmBadge)+held("cd",cdBadge)+held("hl",hlBadge));   // Friday post (this week's host and admins), recruitment post (admins)
  try{const hb=$("twhostbar"); if(hb)hb.hidden=!isCurHost()}catch(e){}   // This Week: Open host settings, for this week's host
  try{const yb=$("twywbar"); if(yb)yb.hidden=!(ACCT.claim&&ACCT.claim.status==="approved")}catch(e){} sbYwShow();   // This Week: Your week, for a player with an approved claim
  try{localStorage.setItem("rsc-acctbtn",b.innerHTML); localStorage.setItem("rsc-acctbtn-t",String(Date.now()))}catch(e){} // shown straight away on the next visit while the login loads
  try{if(!$("view-season").hidden)renderSeason()}catch(e){}   // the Season tab's Your classes box
  try{if(!$("view-rankings").hidden)renderRankings()}catch(e){}   // and the Rankings tab's
  if(typeof renderDownloads==="function"){try{renderNewWeekNote();renderTwPast();renderDownloads()}catch(e){}}
}
// logged in with an approved claim: the Player, Win and Host lookups open on your own profile (once per visit, and only
// where you haven't already picked someone or opened a link to one)
function lookupsToMe(){try{if(LOOKUP_DEF.me||!ACCT.claim||ACCT.claim.status!=="approved")return; const n=ACCT.claim.player; LOOKUP_DEF.me=true;
  if(LATER.length){runLater("players"); runLater("winners"); runLater("hosting")}
  const go=()=>{if(byName[n]&&$("pq").value.trim()===LOOKUP_DEF.p)showPlayer(n);
    if(WR.wins[n]&&!wPicked){wPicked=true; showWinner(n); markHot()}
    if(typeof hosts!=="undefined"&&hosts[n]&&LOOKUP_DEF.h&&hName===LOOKUP_DEF.h)showHost(n)};
  window.navQuiet?navQuiet(go):go()}catch(e){}}
async function acctRefresh(){ACCT.loading=(ACCT.loading||0)+1; try{
  const {data:{session}}=await ACCT.sb.auth.getSession(); ACCT.user=session?session.user:null; if(ACCT.user)prefPull();
  // claims_public: approved claims plus your own (admins: all, with login ids); login ids are hidden from everyone else
  const {data:cl}=await ACCT.sb.from("claims_public").select("player,status,created_at,mine,user_id"); ACCT.claims=cl||[]; ACCT.claimsLoaded=!!cl;
  ACCT.claim=ACCT.user?ACCT.claims.find(c=>c.mine)||null:null;
  lookupsToMe();
  if(document.documentElement.classList.contains("acctwait")){try{sbRender()}catch(e){console.error(e)} acctShow()}   // who you are is known: show the page
  ACCT.admin=false; if(ACCT.user){const {data:ad}=await ACCT.sb.from("admins").select("user_id").eq("user_id",ACCT.user.id); ACCT.admin=!!(ad&&ad.length)}
  ACCT.animal=null; ACCT.animals={};
  if(ACCT.user){const {data:an}=await ACCT.sb.from("player_animals").select("user_id,animal"); (an||[]).forEach(r=>{ACCT.animals[r.user_id]=r.animal; if(r.user_id===ACCT.user.id)ACCT.animal=r.animal})}
  ACCT.ratingLog=undefined; await ratingLogLoad();
  if(ACCT.admin)hostsSync();
  ACCT.claimLog=undefined; if(ACCT.admin)await claimLogLoad();
  ACCT.tuneLog=undefined; ACCT.voteLog=undefined; ACCT.tagLog=undefined; ACCT.runLog=undefined; if(ACCT.admin)await Promise.all([tuneLogLoad(),voteLogLoad(),tagLogLoad(),runLogLoad()]);
  ACCT.admins=undefined; if(ACCT.admin)await adminsLoad();
  ACCT.removed=null; if(ACCT.admin)await removedLoad();
  await hostLoad(); ACCT.ready=true;}finally{ACCT.loading--} acctBtn(); if($("acct").open)acctDraw(); ACCT.songs=null; sbRender();
  acctLoadWeek(); // everyone's ratings are public: load them for logged-out visitors too
}

// ---------- forum signature banners ----------
// Approved players get a 700x150 banner image at cards/<slug>.png.
// build/banners.py makes them with headless Chrome from this page (?banner=): weekly when a new week's results
// arrive, and within minutes of a claim being approved. The Forum banner tab shows the same banner drawn live.
var BN_SITE="https://drandgb.github.io/Rocksmith-Championship/";
function bnSlug(n){return String(n).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")||"player"}
const BN_STRIPE=`<div class="bn-stripe">${["#e5484d","#f5c84a","#3f8cff","#ff9a2e","#3fcf7a","#a46bff"].map(c=>`<i style="background:${c}"></i>`).join("")}</div>`;
// banner: Rodman's player level (XP now) on each path, and its place among everyone with a level now
function bnLevel(n,pi){if(typeof LEVEL==="undefined"||!LEVEL||!LEVEL.paths)return null; let D=LEVEL; try{D=lvCur()}catch(e){} const k=lvKey(n), L=(D.paths[pi]||[]).filter(p=>p.xp);
  const me=L.find(p=>lvKey(p.n)===k); if(me)return {v:me.xp,r:1+L.filter(p=>p.xp>me.xp).length};
  // back after a break (played this path in the last 12 weeks) without a level now: the site's own level, or else the last one they had
  lvAt(pi,k,DATA_WEEK); const ws=Object.keys((LV_ROLL[pi]||{})[k]||{}).map(Number); if(!ws.some(w=>w>DATA_WEEK-12)&&lvLiveWeek(TW_MAX)[pi][k]==null)return null;
  const v=lvAt(pi,k,DATA_WEEK); if(v!=null)return {v,r:null}; const o=lvLast(pi,k,DATA_WEEK); return o?{v:o.v,r:null}:null}
// level gained this season on a path (since the week before the season started), for the banner: null unless it went up
function bnSeasonGain(n,pi){try{eloBuild(); const id=seasonOf(Math.min(TW_MAX,ELO_DONE)); if(!id)return null; const [a]=seasonRange(id), k=lvKey(n), l0=lvAt(pi,k,a-1), l1=lvAt(pi,k,ELO_DONE);
  return l0!=null&&l1!=null&&l1-l0>=.05?l1-l0:null}catch(e){return null}}
const BN_MED_MAX=8;   // every banner holds up to 8 medals, spaced the same way, so they never get squeezed
// how many years ago the player first played, when it's their anniversary week (the current week, as on the Anniversaries panel); else 0
function bnAnniv(n){try{const w=TW_MAX, W=WEEKS[w-1], p=byName[n]; if(!W||!p||!(p[1]<w))return 0; const fw=WEEKS[p[1]-1]; if(!fw)return 0;
  const s0=new Date(W[1]+"T00:00:00"), s1=new Date(s0.getTime()+7*864e5), fd=new Date(fw[1]+"T00:00:00");
  for(const y of [s0.getFullYear(),s1.getFullYear()]){const a=new Date(y,fd.getMonth(),fd.getDate()), yrs=y-fd.getFullYear(); if(yrs>0&&a>=s0&&a<s1)return yrs} return 0}catch(e){return 0}}
function bannerHtml(n){
  const p=byName[n]; if(!p)return ""; const T=String(p[8]||"").split(""), v=(WR.wins[n]||[]).reduce((a,x)=>[a[0]+x[0],a[1]+x[1],a[2]+x[2]],[0,0,0]);   // all-time wins (not the year picked on the Winners tab)
  const tier=t=>t&&t!=="?"?t:"–", tc=t=>TIER_C[t]||"#8b93a7";
  // best Rodman's Rankings place on each path
  const key=n.toLowerCase(), rk={};
  ((typeof RK_SHEET!=="undefined"&&rkCurrent().paths)||[]).forEach(pp=>pp.levels.forEach(l=>l.rows.forEach(([r,nm])=>{if(String(nm).toLowerCase()===key){const k=+r,pk=String(pp.path); if(k&&(!rk[pk]||k<rk[pk].r))rk[pk]={r:k,lv:l.level}}})));
  // win medals; "1st" on the ones this player leads
  // the player's place among active players (1st, 2nd or 3rd; ties share a place) on each win medal kind;
  // players who aren't active get no place tags
  if(typeof ML_LEAD_V!=="undefined"&&mlLeadWait())mlLeadLoad();   // the places come with the medal leader lists (redrawn when they arrive)
  const places=!isActivePlayer(n)?[]:((typeof ML_PRE!=="undefined"&&ML_PRE&&ML_PRE.win)||[]).map(k=>{const act=k.rows.filter(r=>isActivePlayer(r[0])), me=act.find(r=>String(r[0]).toLowerCase()===key); if(!me)return null;
    const pl=1+act.filter(r=>r[1]>me[1]||(r[1]===me[1]&&(r[2]||0)>(me[2]||0))).length; return pl<=3?{label:k.label,pl}:null}).filter(Boolean);
  const box=document.createElement("div"); box.innerHTML=allMedalsHtml(n);
  // one order of priority for every player, every gold-tier medal before the silver ones and those before bronze:
  // gold god diamonds, season champion trophies, season most improved, gold medals, triple crown, Uncrowned, close win; then silver god diamonds, silver medals, Uncrowned silver; then bronze god diamonds,
  // bronze medals, Uncrowned bronze; then the longest win streak medal and rivalry wins. They fill the row's 8 spots in
  // that order; a kind that doesn't fit whole takes the spots left (most-won first for the god diamonds and the medals).
  let gold=[];
  {const tipOf=m=>m.getAttribute("data-tip")||"", all=[...box.querySelectorAll(".medal-m")], of=re=>all.filter(m=>re.test(tipOf(m)));
   const cnt=m=>{const b=m.querySelector(":scope > b"); return b?+b.textContent.replace(/\D/g,"")||0:0};
   const most=L=>L.map((m,i)=>({m,i})).sort((a,b)=>cnt(b.m)-cnt(a.m)||a.i-b.i).map(x=>x.m);
   const top=re=>{const L=of(re); if(!L.length)return []; const v=m=>+(tipOf(m).match(/^(\d+)/)||[0,0])[1]; return [L.reduce((a,b)=>v(b)>v(a)?b:a)]};   // only the highest tier
   const kinds=[()=>most(of(/^Gold god diamond/)),()=>of(/^Masterclass season champion/),()=>of(/^Advanced season champion/),()=>of(/^Intermediate season champion/),()=>of(/^Beginner season champion/),
     ()=>of(/^Season most improved/),()=>most(of(/^Gold medal/)),()=>of(/^Triple crown/),()=>of(/^Uncrowned ·/),()=>of(/^Close win/),
     ()=>most(of(/^Silver god diamond/)),()=>most(of(/^Silver medal/)),()=>of(/^Uncrowned silver/),
     ()=>most(of(/^Bronze god diamond/)),()=>most(of(/^Bronze medal/)),()=>of(/^Uncrowned bronze/),
     ()=>top(/^\d+-week win streak medal/),()=>of(/^Rivalry win/)];
   kinds.forEach(f=>{const k=f(), room=BN_MED_MAX-gold.length; if(k.length&&room>0)gold=gold.concat(k.slice(0,room))})}
  const meds=gold.map(m=>{
    const tip=m.getAttribute("data-tip")||"", L=places.find(k=>tip===k.label||tip.startsWith(k.label+" ·")||tip.startsWith(k.label+" medal"));
    ["data-tip","data-hl","data-all","data-path"].forEach(a=>m.removeAttribute(a)); m.style.cursor="";
    if(L)m.insertAdjacentHTML("beforeend",`<span class="bn-first bn-pl${L.pl}">#${L.pl}</span>`); return svgFreshIds(m.outerHTML)});   // own ids: a copy elsewhere on the page can't blank it
  // one medal size for everyone, set so a player with every type (3 gold god diamonds, 3 gold medals, close win, rivalry
  // win, Uncrowned) fills the row exactly: 3 x 44px + 6 x 32px at 1.4x plus 8 gaps of 27px, ending in line with the stat boxes. Left-aligned.
  const st=(l,b,cls)=>`<div class="bn-st${cls?" "+cls:""}">${/bn-num/.test(cls||"")?`<div class="bn-in"><small>${l}</small><b>${b}</b></div>`:`<small>${l}</small><b>${b}</b>`}</div>`;   // weeks/wins: label and number in one block, centered in the box
  // win streak: won at least one challenge in each of the last 2+ completed weeks (as in Hot streaks)
  const hot=Object.entries(hotStreaks(-1)).find(([k])=>k.toLowerCase()===key), hk=hot?hot[1]:0;
  const flame=`<svg viewBox="0 0 16 20" aria-hidden="true"><path d="M8 1c1 3.5 5.5 5.6 5.5 10.5A5.5 5.5 0 0 1 2.5 11.5C2.5 8.6 4.3 7 5.2 5.4c.5 1.6 1.2 2.4 2.1 2.8C7.7 6 7.3 3.4 8 1z" fill="url(#bnfl)"/><defs><linearGradient id="bnfl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff5a1f"/><stop offset=".6" stop-color="#ff9f1c"/><stop offset="1" stop-color="#ffe066"/></linearGradient></defs></svg>`;
  // a milestone count of weeks or wins (10, 25, 50, 75, 100, then every 50) in festive gold
  const mile=k=>k===10||k===25||k===75||(k>=50&&k%50===0), bnGold=k=>mile(+k)?`<span class="bn-gold" title="A milestone: ${k}">${k}</span>`:k;
  const winsB=bnGold(v[1])+(hk>=2?`<span class="bn-hot" title="Won a challenge in each of the last ${hk} weeks">${flame}${hk}</span>`:"");  // a badge beside the number
  const pk=+p[5]||0, weeksB=bnGold(p[3])+(pk>=2?`<span class="bn-hot bn-ply" title="Played in each of the last ${pk} weeks">${flame}${pk}</span>`:"");   // play streak, same badge
  // best rank highlight: #1 gold, #2 silver, #3 bronze
  const yrs=bnAnniv(n);
  return `<div class="bn${yrs?" bn-bday":""}">${yrs?`<span class="bn-cake" title="${yrs} year${yrs===1?"":"s"} since their first week"><b class="bn-cakeyr bn-cakeyw">Celebrating</b><b class="bn-cakeyr">${yrs}</b><b class="bn-cakeyr bn-cakeyw">year${yrs===1?"":"s"}</b> 🍰</span>`:""}<div class="bn-top"><div class="bn-who"><div class="bn-nm">${esc(n)}</div><div class="bn-tags">${["L","R","B"].map((l,i)=>`<span class="bn-tg" style="--pc:${["#ff9a2e","#45d17a","#3fa0ff"][i]}">${l}<b style="color:${tc(T[i])}">${tier(T[i])}</b></span>`).join("")}</div></div>
    <div class="bn-stats">${st("Weeks",weeksB,"bn-num")}${st("Wins",winsB,"bn-num"+(hk>=2?" bn-hotbox":""))}${["Lead","Rhythm","Bass"].map((pn,pi)=>{const L=bnLevel(n,pi), g=L?bnSeasonGain(n,pi):null; return st(`${pn==="Rhythm"?"Rhy":pn} <em>LVL</em>`,L?(g?`<span class="bn-gain" title="Player level gained this season">+${g.toFixed(1)}</span>`:"")+String(Math.floor(L.v)):"–","bn-lv bn-lv"+pi)}).join("")}</div></div>
    <div class="bn-meds"><div class="bn-medrow" style="--n:${meds.length}">${meds.join("")}</div>${(()=>{try{eloBuild(); const id=seasonOf(ELO_DONE); if(!id)return ""; const ps=[0,1,2].map(pi=>{   // this season's standing on each path (their best class)
      let best=null; Object.entries(seasonF1(pi,id)).forEach(([c,L])=>{const i=L.findIndex(x=>x.n.toLowerCase()===key); if(i>=0&&(!best||i<best.i))best={i,c,p:L[i].p}}); if(!best)return "";
      const rk=best.i+1; return `<span class="bn-elo${rk<=3?" bn-e"+rk:""}" style="--pc:${["#ff9a2e","#45d17a","#3fa0ff"][pi]}"><i>${"LRB"[pi]}</i> #${rk} <b class="bn-cl" style="color:${TIER_C[best.c]}">${TIER_NAME[best.c].slice(0,3)}</b><small> ${best.p} pts</small></span>`}).join("");
      const [sa,sb]=seasonRange(id), swk=Math.max(1,Math.min(sb-sa+1,ELO_DONE-sa+1));   // the season week the banner's standings are after
      return ps?`<div class="bn-elos"><span class="bn-seas">Season ${seasonNum(id)}<span class="bn-swk"> · Week ${swk}</span></span>${ps}</div>`:""}catch(e){return ""}})()}</div>${BN_STRIPE}</div>`;
}
// long names: shrink the name until it fits its column (down to 12px) instead of cutting it off
function bnFit(root){(root||document).querySelectorAll(".bn .bn-nm").forEach(el=>{let f=22; el.style.fontSize=""; while(el.scrollWidth>el.clientWidth&&f>12){f-=.5; el.style.fontSize=f+"px"}});
}
function bnTab(n){
  return `<div class="acctsec" style="border-top:0;margin-top:0;padding-top:2px"><h3>Your forum banner</h3>
    <p>Put this banner in your CustomsForge forum signature. It updates by itself every week with your latest stats, so you only set it up once. Clicking it opens this website.</p>
    <div class="bnprev" id="bnprev"><div>${bannerHtml(n)}</div></div>
    <p class="bnstat" id="bnstat">Checking your banner image…</p>
    <details class="bnwhat"><summary>What's on your banner</summary><ul>
      <li><b>L · R · B under your name:</b> your class on Lead, Rhythm and Bass (Beginner, Intermediate, Advanced, Masterclass), from the player list.</li>
      <li><b>Weeks:</b> how many weeks you've played. The blue flame badge is your play streak: weeks in a row you've played (it appears once the streak reaches 2 weeks).</li>
      <li><b>Wins:</b> how many challenges you've won. The orange flame badge is your win streak: weeks in a row with at least one win (it appears once the streak reaches 2 weeks).</li>
      <li><b>Lead, Rhy and Bass LVL:</b> your player level on each path. The <b>+N.N</b> before it is how much it has gone up this season.</li>
      <li><b>Medals:</b> up to 8 of your win medals, in this order: gold god diamonds, season champion trophies (the flame's color is the class), season most improved, gold medals, triple crown, Uncrowned and close win; then silver god diamonds, silver medals and Uncrowned silver; then the bronze ones, your longest win streak medal and rivalry wins. Within each kind, the ones you've won most come first. A medal's ribbon color is the path: orange Lead, green Rhythm, blue Bass. Uncrowned is the top score on a board while playing up or as a FreeBird (so it couldn't win), and a close win is a win on the tiebreak. The number is how many you have; a <b>#1</b>, <b>#2</b> or <b>#3</b> tag means you're in the top 3 for that medal among active players.</li>
      <li><b>Season box:</b> the season and week, then your place, class and season points on each path you've scored on this season.</li>
    </ul></details>
    <h3 style="margin-top:14px">Add it to your signature</h3>
    <ol class="bnsteps">
      <li>On the forum, open your <b>Account Settings</b> and select <b>Signature</b>.</li>
      <li><b>Copy the image link</b> and paste it into the signature editor box. It turns into your banner.
        <div class="bnurl"><code>${esc(BN_SITE)}cards/${bnSlug(n)}.png</code><button type="button" class="btn" data-bncopy="img">Copy image link</button></div></li>
      <li><b>Copy the site link</b>, then click the banner in the editor to select it, use the link button and paste it, so clicking your banner opens this website.
        <div class="bnurl"><code>${esc(BN_SITE)}</code><button type="button" class="btn" data-bncopy="site">Copy site link</button></div></li>
      <li>Save your signature. You only do this once: the picture behind the link is updated every week.</li>
    </ol>
    <h3 style="margin-top:14px">Share your profile</h3>
    <p>Post this link in Discord, Reddit or a message: it shows your banner as the preview and opens your stats on this website.</p>
    <div class="bnurl"><code>${esc(BN_SITE)}cards/${bnSlug(n)}.html</code><button type="button" class="btn" data-bncopy="share">Copy share link</button></div></div>`;
}
