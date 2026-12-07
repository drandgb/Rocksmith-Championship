// accounts database (Supabase; both values are public by design). Leave them empty to hide accounts.
var SUPA_URL="https://yeyzdxjqwdkswulrnver.supabase.co", SUPA_KEY="sb_publishable_pxGhrlKyONzLc1fomC2vsw_EoNlhCeG";
// the page came from the site's saved copy (sw.js): it checks for newer scores straight away
var SW_ON=!!(navigator.serviceWorker&&navigator.serviceWorker.controller);
// host sign-ups made on the site, fetched straight away (and remembered from the last visit) so the
// "Host still needed" banner on This Week appears with the rest of the page instead of after the login loads
var HS_PRE=null, HS_EARLY=null, THEMES_DB=null, THEMES_EARLY=null, TUNE_FIX={}, TUNE_EARLY=null;
// admins' tuning fixes (song_tunings), remembered from the last visit, then refreshed
try{TUNE_FIX=JSON.parse(localStorage.getItem("rsc-tunefix")||"{}")||{}}catch(e){}
// the admins' theme schedule (site_themes): remembered from the last visit so the title's theme shows straight away, then refreshed
try{THEMES_DB=JSON.parse(localStorage.getItem("rsc-themes")||"null")}catch(e){}
// logged in last time (a saved login on this device): keep the page hidden until the login has loaded, so things that depend on
// who you are (Your cards, your own profile in the lookups...) are right from the start instead of changing a moment later.
// Never longer than 4 seconds; logged-out visitors don't wait at all.
var ACCT_WAIT=null;
function acctShow(){clearTimeout(ACCT_WAIT); document.documentElement.classList.remove("acctwait")}
try{if(SUPA_URL&&SUPA_KEY&&/(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)&&Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k))){
  document.documentElement.classList.add("acctwait"); ACCT_WAIT=setTimeout(acctShow,4000)}}catch(e){}
try{HS_PRE=JSON.parse(localStorage.getItem("rsc-hostsign")||"null")}catch(e){}
if(SUPA_URL&&SUPA_KEY&&/(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname))
  {HS_EARLY=fetch(SUPA_URL+"/rest/v1/host_signups_public?select=week,player&order=week.desc&limit=60",{headers:{apikey:SUPA_KEY,Authorization:"Bearer "+SUPA_KEY}}).then(r=>r.ok?r.json():null).catch(()=>null);
   TUNE_EARLY=fetch(SUPA_URL+"/rest/v1/song_tunings?select=*",{headers:{apikey:SUPA_KEY,Authorization:"Bearer "+SUPA_KEY}}).then(r=>r.ok?r.json():null).catch(()=>null);
   THEMES_EARLY=fetch(SUPA_URL+"/rest/v1/site_themes?select=id,theme,starts,ends,set_by,created_at&order=id",{headers:{apikey:SUPA_KEY,Authorization:"Bearer "+SUPA_KEY}}).then(r=>r.ok?r.json():null).catch(()=>null);}
