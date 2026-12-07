// MyTurn – service worker.
//
// L'app si apre dalla copia tenuta sul dispositivo: subito, anche con poco segnale o senza rete.
// Una versione nuova viene scaricata per intero in una copia a parte ("install") e ogni file viene confrontato con la
// sua impronta (FILES, qui sotto): se anche uno solo non arriva o è diverso, resta in uso la copia di prima.
// La copia nuova prende il posto di quella vecchia solo quando la pagina lo chiede (messaggio "skip": vedi
// "aggiornamenti" in app.js) o quando l'app viene chiusa del tutto. Così pagina, codice e traduzioni sono sempre
// della stessa versione.
//
// Il blocco qui sotto lo scrive tools/release.js: dopo aver cambiato un file dell'app va rilanciato, altrimenti
// l'aggiornamento non arriva a nessuno (lo controlla anche `node tools/release.js --check`).

/* --- scritto da tools/release.js (node tools/release.js): non modificare a mano --- */
const VERSION = "2.17.3";
const TAG = "a3b01953"; // cambia se cambia uno qualunque dei file qui sotto
const LIB = "bc8d26f7"; // cambia se cambia qualcosa in vendor/
const CORE = ["index.html","app.js","countries.js","guide.js","payslip.js","schedule.js","monthpdf.js","team.js","manifest.webmanifest","icon.svg","icon-192.png","fonts/geist.woff2","fonts/geist-mono.woff2","fonts/pdf-Regular.ttf","fonts/pdf-Bold.ttf"];
const FILES = {
  "index.html": "4adde1d8eb631a74",
  "app.js": "1668bdc1e013d3da",
  "countries.js": "464bc9c1174ed625",
  "guide.js": "17ac6e3ef5c1c012",
  "payslip.js": "7540d4e5f7faf7e8",
  "schedule.js": "89c2a28c84cb5af3",
  "monthpdf.js": "43d5ba54c81ee494",
  "team.js": "99521acea29f5284",
  "manifest.webmanifest": "780a858f3da2ff43",
  "icon.svg": "64595e44efe952b3",
  "icon-192.png": "411aea40533809ba",
  "fonts/geist.woff2": "2ffebe993e969069",
  "fonts/geist-mono.woff2": "afaacc4c5fbba89d",
  "fonts/pdf-Regular.ttf": "fb34676990e86c2e",
  "fonts/pdf-Bold.ttf": "977df7d5884ad412",
  "lang/bg.js": "7c039c1410ab0f57",
  "lang/cs.js": "2c72251d80e64c4e",
  "lang/da.js": "13169ebc1b120664",
  "lang/de.js": "6a33bd25c09b4809",
  "lang/el.js": "a1925215452d74ed",
  "lang/en.js": "1220816f66d3c88b",
  "lang/es.js": "d131ca370603672d",
  "lang/et.js": "28b74a9718742e00",
  "lang/fi.js": "9fdcd40bf8ff1646",
  "lang/fr.js": "8fca37f4512ce342",
  "lang/hr.js": "53e0b7023c4dc1f6",
  "lang/hu.js": "d2d6eedb581f1a67",
  "lang/lt.js": "b5fa9ac822e33e12",
  "lang/lv.js": "8727e06a8c7e7634",
  "lang/nl.js": "69542354d934e281",
  "lang/pl.js": "d3d22b22a303d13a",
  "lang/pt-BR.js": "95be9dfa5720731a",
  "lang/pt.js": "f16c8652354b892c",
  "lang/ro.js": "a9d276ea032021e5",
  "lang/sk.js": "098904c0218eed04",
  "lang/sl.js": "99b0f9941fde5590",
  "lang/sv.js": "fb2dafafa39f4574"
};
/* --- fine --- */

const SCOPE = self.registration.scope;                 // https://…/MyTurn-/   (la versione di prova: …/MyTurn-/beta/)
const ROOT = new URL(SCOPE).pathname;
const BETA = /\/beta\/$/.test(ROOT);
// Sullo stesso indirizzo (blfrlrnz.github.io) vivono altri siti: si toccano solo le copie con il proprio prefisso.
const PREFIX = BETA ? "myturnbeta-" : "myturn-";
const CACHE = PREFIX + VERSION + "-" + TAG;            // pagina, codice, lingue, caratteri di questa versione
const LIBC = PREFIX + "lib-" + LIB;                    // vendor/ (pdf.js, Tesseract): si riempie al primo uso e resta tra una versione e l'altra
const mine = k => k.startsWith(PREFIX) || (!BETA && k.startsWith("iwork"));
const ANY = { ignoreSearch: true, ignoreVary: true };

const sha = async buf => [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
// il file è quello atteso? (stessa impronta di FILES)
const good = async (r, p) => !!r && r.ok && !r.redirected && (await sha(await r.clone().arrayBuffer())) === FILES[p];
// "lang/de.js" da un indirizzo completo; null se non è un file di questo sito
const rel = url => { const u = new URL(url); return u.origin === location.origin && u.pathname.startsWith(ROOT) ? (u.pathname.slice(ROOT.length) || "index.html") : null; };

// Mette nella copia un file: se è già lì ed è giusto non fa niente; se la copia di prima ha lo stesso identico file
// lo prende da lì (niente rete); altrimenti, con net, lo scarica e lo controlla.
async function take(cache, olds, p, net) {
  const key = SCOPE + p;
  if (await good(await cache.match(key, ANY), p)) return;
  for (const k of olds) {
    const hit = await (await caches.open(k)).match(key, ANY);
    if (await good(hit, p)) return cache.put(key, hit);
  }
  if (!net) throw new Error("MyTurn: manca " + p);
  const r = await fetch(key, { cache: "no-cache", credentials: "same-origin" });
  if (!(await good(r, p))) throw new Error("MyTurn: file mancante o diverso da quello atteso: " + p);
  await cache.put(key, r);
}
// Riempie la copia: i file di base e, in più, i file facoltativi (le lingue) che la copia di prima aveva,
// così chi usa l'app in un'altra lingua la ritrova in quella lingua anche senza rete.
// Con net=false usa solo quello che c'è già sul dispositivo (non deve mai aspettare la rete).
async function fill(net) {
  const cache = await caches.open(CACHE);
  const olds = (await caches.keys()).filter(k => mine(k) && k !== CACHE && k !== LIBC);
  const want = new Set(CORE);
  for (const k of olds) for (const r of await (await caches.open(k)).keys()) { const p = rel(r.url); if (p && FILES[p]) want.add(p); }
  const res = await Promise.allSettled([...want].map(p => take(cache, olds, p, net)));
  const bad = res.find(r => r.status === "rejected");
  if (bad) throw bad.reason;
}
// La copia ha tutti i file di base? (controllo veloce, sui nomi)
async function complete() {
  const have = new Set((await (await caches.open(CACHE)).keys()).map(r => rel(r.url)));
  return CORE.every(p => have.has(p));
}

self.addEventListener("install", e => e.waitUntil(fill(true)));
// niente skipWaiting all'installazione: la copia nuova aspetta che la pagina dica "skip" o che l'app venga chiusa.
// "check": la pagina, a ogni apertura, chiede di ricompletare la copia se manca qualcosa (per esempio se è stata svuotata).
self.addEventListener("message", e => {
  const type = e.data && e.data.type;
  if (type === "skip") self.skipWaiting();
  else if (type === "check") e.waitUntil(complete().then(ok => ok || fill(true)).catch(() => {}));
});
self.addEventListener("activate", e => e.waitUntil((async () => {
  await fill(false).catch(() => {});   // prima di togliere le copie vecchie, prende da lì quello che dovesse mancare
  for (const k of await caches.keys()) if (mine(k) && k !== CACHE && k !== LIBC) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const p = rel(req.url);
  if (p == null || p === "version.json" || p === "sw.js") return;        // altri siti, e i due file che devono sempre venire dalla rete
  if (!BETA && p.startsWith("beta/")) return;                             // la versione di prova ha il suo service worker
  const lib = p.startsWith("vendor/");
  if (!lib && !FILES[p]) return;                                          // tutto il resto passa dalla rete, come senza service worker
  e.respondWith((async () => {
    const cache = await caches.open(lib ? LIBC : CACHE), key = SCOPE + p;
    const hit = await cache.match(key, ANY);
    if (hit) return hit;
    // non è nella copia (una lingua mai usata, un file di vendor/ al primo uso): rete, e poi si tiene
    const r = await fetch(key, lib ? {} : { cache: "no-cache", credentials: "same-origin" });
    if (r.ok && !r.redirected) {
      const copy = r.clone();
      e.waitUntil((async () => { if (lib || await good(copy, p)) await cache.put(key, copy); })().catch(() => {}));
    }
    return r;
  })());
});

// Promemoria: notifiche push mandate dal server (vedi supabase/functions/send-reminders)
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "MyTurn", {
    body: d.body || "", tag: d.tag || undefined, renotify: !!d.tag,
    icon: "icon-192.png", badge: "icon-192.png", data: { url: d.url || "./" }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    for (const w of ws) if (w.url.startsWith(self.registration.scope) && "focus" in w) return w.focus();
    return clients.openWindow(url);
  }));
});
