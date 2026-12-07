# Checks a built page in headless Chrome beyond what check_page.py covers (which only sees the page logged out):
#   1. the account panels, signed in as an admin against a stand-in database: fails if the code hits an error
#   2. the same with every text from the database replaced by HTML that runs code: fails if any of it runs
#   3. every tab, a profile and the panels at phone widths: fails if the page is wider than the screen or text is cut off
#   python3 check_panels.py page.html
# The stand-in database answers from this script, so nothing is read from or written to the real one.
import functools, http.server, os, re, shutil, sys, tempfile, threading
from playwright.sync_api import sync_playwright

page = os.path.abspath(sys.argv[1])
TABS = "thisweek scores season skill rankings level winners players songs hosting faq".split()
PANELS = ["me", "week", "learn", "host", "wm", "admin", "manage", "banner"]

# the stand-in for the database library: an admin with a claimed player; with planted=True every text it returns is HTML
# that would run code if the page put it in without escaping it
STUB = r"""(()=>{const PLANT=%s, iso=new Date().toISOString();
const P=k=>"Z<img src=x onerror=__x('"+k+"')>";
const NUM=new Set(["week","path","slot","rating","id","capo","root"]), DATE=new Set(["at","created_at","updated_at","ends_at","starts","ends","posted_on","done_at","removed_at"]);
const KEYS="player by_player admin_player set_by tag tuning tab scale chord shape item animal theme label kind key action song note reason url what detail msg message result status user_id email capo week path slot rating id at created_at updated_at ends_at starts ends posted_on done_at removed_at".split(" ");
function row(t){const o={}; KEYS.forEach(k=>{o[k]=NUM.has(k)?(k==="week"?(typeof TW_MAX!=="undefined"?TW_MAX:1):0):DATE.has(k)?iso:P(t+"."+k)});
  o.hidden=false; o.mine=false; o.own=true; o.url="https://example.com/\"><img src=x onerror=__x('"+t+".url')>"; o.status="pending"; return o}
function rows(t){if(t==="admins")return [{user_id:"me"}];
  const me={user_id:"me",player:"%s",status:"approved",created_at:iso,mine:true};
  if(t==="claims"||t==="claims_public")return PLANT?[me,row(t)]:[me];
  if(t==="week_maker")return [];
  return PLANT?[row(t)]:[]}
function Q(t){let one=false; const q={}; ["select","eq","in","order","limit","match","gte","lte","neq","is","range","filter","or"].forEach(m=>q[m]=()=>q);
  q.maybeSingle=()=>{one=true; return q}; q.single=q.maybeSingle; ["insert","upsert","update","delete"].forEach(m=>q[m]=()=>{q._w=1; return q});
  q.then=(res,rej)=>{let d=q._w?null:rows(t); if(one)d=d&&d[0]||null; return Promise.resolve({data:d,error:null,count:d?d.length:0}).then(res,rej)}; return q}
const user={id:"me",email:"me@example.com"};
window.supabase={createClient:()=>({from:Q,rpc:n=>Q("rpc_"+n),auth:{getSession:async()=>({data:{session:{user,access_token:"t"}},error:null}),
  getUser:async()=>({data:{user},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({})}})}})();"""

# phone layout: the page wider than the screen, and text cut off (not ending in "…" on purpose)
SCAN = r"""(label)=>{const out=[], W=innerWidth, root=document.querySelector("dialog[open]")||document.querySelector("main")||document.body;
  const vis=e=>{const r=e.getBoundingClientRect(); if(!r.width||!r.height)return false; const cs=getComputedStyle(e); return cs.visibility!=="hidden"&&cs.display!=="none"};
  const name=e=>e.tagName.toLowerCase()+(e.className&&typeof e.className==="string"?"."+e.className.trim().split(/\s+/).slice(0,2).join("."):"")+" '"+(e.innerText||"").trim().replace(/\s+/g," ").slice(0,40)+"'";
  if(document.documentElement.scrollWidth>W+1)out.push("the page is wider than the screen ("+document.documentElement.scrollWidth+"px)");
  [...root.querySelectorAll("*")].filter(e=>vis(e)&&!e.closest("svg")).forEach(e=>{const cs=getComputedStyle(e);
    const clips=cs.overflowX==="hidden"||cs.overflow==="hidden", text=(e.innerText||"").trim();
    if(clips&&text&&cs.textOverflow!=="ellipsis"&&e.scrollWidth>e.clientWidth+4&&e.clientWidth>20&&!e.querySelector("[style*='ellipsis']"))out.push("text cut off: "+name(e)+" ("+e.scrollWidth+"px in "+e.clientWidth+"px)")});
  return [...new Set(out)].map(x=>label+": "+x)}"""


def serve(folder):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Quiet, directory=folder)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def main():
    html = open(page, encoding="utf-8").read()
    # the stand-in library can't match the real library's fingerprint: check a copy without it
    html = re.sub(r's\.integrity="sha384-[^"]*";\s*', "", html)
    names = re.findall(r'"names":\["([^"]+)"', html)
    player = names[0] if names else "x"
    tmp = tempfile.mkdtemp()
    here = os.path.dirname(page)   # the page's side files (fonts, medal leaders, Week Maker data, card pictures)
    for f in ("fonts", "cards", "medal_leaders.json", "weekmaker.json", "weekposts.json", "ratings.json", "version.txt"):
        src = os.path.join(here, f)
        if os.path.isdir(src): shutil.copytree(src, os.path.join(tmp, f))
        elif os.path.exists(src): shutil.copy(src, tmp)
    open(os.path.join(tmp, "_panels.html"), "w", encoding="utf-8").write(html)
    srv = serve(tmp)
    url = f"http://127.0.0.1:{srv.server_address[1]}/_panels.html"
    chrome = os.environ.get("CHROME") or next((shutil.which(c) for c in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser") if shutil.which(c)), None)   # as check_page.py
    problems, notes = [], []
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"]) if chrome else pw.chromium.launch()

        def open_page(planted, width=1280, mobile=False):
            ctx = br.new_context(viewport={"width": width, "height": 800}, is_mobile=mobile, has_touch=mobile)
            body = STUB % ("true" if planted else "false", player.replace('"', ""))
            # (the last route added is tried first)
            ctx.route(re.compile(r"^https?://(?!127\.0\.0\.1)"), lambda r: r.abort())   # nothing else leaves the computer
            ctx.route(re.compile(r"supabase\.co"), lambda r: r.fulfill(status=200, content_type="application/json", body="[]"))
            ctx.route(re.compile(r"cdn\.jsdelivr\.net/npm/@supabase"), lambda r: r.fulfill(content_type="application/javascript", body=body))
            pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e).splitlines()[0][:200]))
            pg.on("dialog", lambda d: d.dismiss())
            pg.add_init_script("window.__X=[]; window.__x=k=>window.__X.push(k);")
            pg.goto(url); pg.wait_for_timeout(4000)
            return ctx, pg, errs

        def panels(pg, each=None):
            for t in PANELS:
                pg.evaluate("""t=>{try{$("acct").open||$("acct").showModal()}catch(e){} ACCT.tab=t; acctDraw();
                    document.querySelectorAll('#acct details').forEach(d=>d.open=true)}""", t)
                pg.wait_for_timeout(1200)
                if each: each("account panel " + t)
            pg.evaluate('$("acct").close()')

        # 1 and 2: signed in as an admin; then with HTML in every text
        for planted in (False, True):
            ctx, pg, errs = open_page(planted)
            who = "with HTML in every database text" if planted else "signed in as an admin"
            state = pg.evaluate("({on:ACCT.on, admin:ACCT.admin, claim:!!ACCT.claim})")
            if not (state["on"] and state["admin"] and state["claim"]):
                problems.append(f"{who}: the stand-in login didn't take ({state})")
            panels(pg)
            for v in TABS:
                pg.evaluate("v=>{const t=document.getElementById('tab-'+v); t&&t.click()}", v); pg.wait_for_timeout(700)
            for e in sorted(set(errs)):
                problems.append(f"{who}: code error: {e}")
            if planted:
                ran = pg.evaluate("[...new Set(window.__X)]")
                if ran:
                    problems.append("database text ran as code (not escaped) from: " + ", ".join(ran[:20]))
            ctx.close()

        # 3: phone widths
        for w in (320, 360, 390):
            ctx, pg, errs = open_page(False, w, True)
            found = []
            scan = lambda label: found.extend(pg.evaluate(SCAN, f"{w}px {label}"))
            for v in TABS:
                pg.evaluate("v=>{const t=document.getElementById('tab-'+v); t&&t.click()}", v); pg.wait_for_timeout(900)
                pg.evaluate("document.querySelectorAll('main details').forEach(d=>d.open=true)"); pg.wait_for_timeout(300)
                scan("tab " + v)
            panels(pg, scan)
            problems.extend(sorted(set(found)))
            ctx.close()
        br.close()
    srv.shutdown(); shutil.rmtree(tmp, ignore_errors=True)
    if problems:
        print("check panels: problems found")
        for p in problems: print("  -", p)
        sys.exit(1)
    print(f"check panels: {os.path.basename(page)} is fine (account panels as an admin, database text escaped, phone layouts at 320/360/390px)")


if __name__ == "__main__":
    main()
