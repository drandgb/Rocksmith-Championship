// Keeps a copy of the site in the browser between visits (a service worker), so it opens straight away:
//   the page itself: the saved copy at once, while the live one is fetched in the background for next time
//     (?fresh in the address: the live one first; the "New scores are in · tap to refresh" pill uses it)
//   files with a fingerprint (?v=…: the Week Maker data, medal leaders) and the fonts: kept until they change
//   anything else of the site's own (banner pictures, the icon): the saved copy at once, refreshed in the background
//   version.txt (how the page notices new scores), the database and the login library: never saved, always fetched
// To turn it off for everyone: replace this file with the one-line version at the bottom (it removes itself and its copies).
const CACHE = "rsc-v1";   // a new name drops every saved copy (old caches are deleted when this version starts)

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

const pageKey = () => new URL("./", self.registration.scope).href;   // every address of the page shares one saved copy

async function fromNetwork(req, key) {
  const res = await fetch(req, { cache: "no-store" });
  if (res.ok && res.type === "basic") {
    const c = await caches.open(CACHE);
    await c.put(key || req, res.clone());
  }
  return res;
}

// saved copy at once (refreshed in the background), or the network when there's none yet
async function savedThenUpdate(e, key) {
  const c = await caches.open(CACHE), hit = await c.match(key || e.request);
  const live = fromNetwork(e.request, key);
  if (hit) { e.waitUntil(live.catch(() => {})); return hit; }
  return live;
}

// live first, the saved copy when the network fails
async function liveThenSaved(e, key) {
  try { return await fromNetwork(e.request, key); }
  catch (err) { const hit = await (await caches.open(CACHE)).match(key || e.request); if (hit) return hit; throw err; }
}

// kept until it changes: a new fingerprint is a new address; older versions of the same file are deleted
async function keep(e) {
  const c = await caches.open(CACHE), hit = await c.match(e.request);
  if (hit) return hit;
  const res = await fromNetwork(e.request);
  if (res.ok) {
    const path = new URL(e.request.url).pathname;
    for (const r of await c.keys()) if (new URL(r.url).pathname === path && r.url !== e.request.url) await c.delete(r);
  }
  return res;
}

self.addEventListener("fetch", e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== "GET" || u.origin !== self.location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (/\/version\.txt$/.test(u.pathname) || /\/sw\.js$/.test(u.pathname)) return;
  if (req.mode === "navigate") {
    if (u.search && !/^\?(fresh(=[^&]*)?|v=[^&]*)?$/.test(u.search)) return;   // other options (?banner=…) aren't saved
    e.respondWith(u.searchParams.has("fresh") ? liveThenSaved(e, pageKey()) : savedThenUpdate(e, pageKey()));
    return;
  }
  if (u.searchParams.has("v") || u.pathname.includes("/fonts/")) { e.respondWith(keep(e)); return; }
  e.respondWith(savedThenUpdate(e));
});

// the turn-off version:
// self.addEventListener("install",()=>self.skipWaiting()); self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x)))).then(()=>self.registration.unregister()).then(()=>self.clients.matchAll()).then(c=>c.forEach(x=>x.navigate(x.url)))));
