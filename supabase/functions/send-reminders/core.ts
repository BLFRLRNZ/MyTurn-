// La logica di send-reminders, senza rete né database: quelli glieli passa index.ts (e, nelle prove, tests/reminders-send.js).
//
// Un giro: prende in carico i promemoria da mandare (claim), trova i dispositivi, manda le notifiche in parallelo a gruppi,
// ognuna con un tempo massimo, e alla fine dice com'è andata (finish):
//  - mandato ad almeno un dispositivo, oppure nessun dispositivo a cui mandarlo → fatto;
//  - nessun dispositivo raggiunto per un problema passeggero (rete, servizio occupato, tempo scaduto) → da riprovare al giro dopo.
// I dispositivi che non esistono più (risposta 404 o 410) o con un indirizzo non valido vengono tolti.

export type Sub = { id: number; user_id: string; endpoint: string; p256dh: string; auth: string };
export type Rem = { user_id: string; start_at: string; kind: string; title: string; body: string };
export type Key = { u: string; s: string; k: string };
export type Deps = {
  claim(limit: number): Promise<Rem[]>;
  subs(users: string[]): Promise<Sub[]>;
  send(sub: Sub, payload: string, timeoutMs: number): Promise<unknown>; // se non riesce lancia un errore, con statusCode se ha risposto il servizio
  finish(done: Key[], retry: Key[]): Promise<unknown>;
  ok(ids: number[]): Promise<unknown>;   // dispositivi a cui la notifica è arrivata
  drop(ids: number[]): Promise<unknown>; // dispositivi da togliere
  now(): number;
};
export type Opts = { batch: number; parallel: number; budgetMs: number; pushMs: number };
// Il cron aspetta la risposta 20 secondi: 10 per cominciare a mandare + 7 al massimo per l'ultima notifica partita.
export const DEFAULTS: Opts = { batch: 200, parallel: 25, budgetMs: 10_000, pushMs: 7_000 };

// Solo i servizi push dei browser (Apple, Google, Mozilla, Microsoft). La stessa regola è in push_endpoint_ok (database).
const PUSH_HOST = /(^|\.)(push\.apple\.com|googleapis\.com|google\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
export function endpointOk(e: string): boolean {
  try {
    const u = new URL(e);
    return u.protocol === "https:" && !u.port && !u.username && !u.password && e.length <= 1000 && PUSH_HOST.test(u.hostname);
  } catch (_) { return false; }
}

// esegue fn su tutti gli elementi, n alla volta
export async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>): Promise<void> {
  let i = 0;
  const worker = async () => { while (i < items.length) await fn(items[i++]); };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(n, items.length)) }, worker));
}

// una promessa con un tempo massimo
export function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((res, rej) => {
    const t = setTimeout(() => rej(Object.assign(new Error("timeout"), { timeout: true })), ms);
    p.then((v) => { clearTimeout(t); res(v); }, (e) => { clearTimeout(t); rej(e); });
  });
}

// il servizio ha risposto "questo dispositivo non esiste più"
const isGone = (code?: number) => code === 404 || code === 410;
// errore che non passa riprovando (richiesta rifiutata); 408 e 429 invece sono passeggeri
const isHard = (code?: number) => code !== undefined && code >= 400 && code < 500 && code !== 408 && code !== 429;

export async function run(d: Deps, opts: Partial<Opts> = {}) {
  const o = { ...DEFAULTS, ...opts };
  const t0 = d.now();
  const key = (r: Rem): Key => ({ u: r.user_id, s: r.start_at, k: r.kind });
  let due = 0, sent = 0, gone = 0, retry = 0;
  for (;;) {
    const rems = await d.claim(o.batch);
    if (!rems.length) break;
    due += rems.length;
    let subs: Sub[];
    try { subs = await d.subs([...new Set(rems.map((r) => r.user_id))]); }
    catch (e) { await d.finish([], rems.map(key)).catch(() => {}); throw e; } // non si sa a chi mandarli: tornano liberi
    const byUser = new Map<string, Sub[]>();
    for (const s of subs) { if (!byUser.has(s.user_id)) byUser.set(s.user_id, []); byUser.get(s.user_id)!.push(s); }

    const okSubs = new Set<number>(), deadSubs = new Set<number>();
    const state = rems.map(() => ({ ok: 0, soft: 0 }));
    const jobs: { i: number; s: Sub }[] = [];
    rems.forEach((r, i) => {
      for (const s of byUser.get(r.user_id) ?? []) { if (endpointOk(s.endpoint)) jobs.push({ i, s }); else deadSubs.add(s.id); }
    });
    await pool(jobs, o.parallel, async ({ i, s }) => {
      if (d.now() - t0 > o.budgetMs) { state[i].soft++; return; } // tempo finito: resta per il giro dopo
      const r = rems[i];
      const payload = JSON.stringify({ title: r.title, body: r.body, tag: `${r.kind}-${r.start_at}`, url: "./" });
      try {
        await withTimeout(d.send(s, payload, o.pushMs), o.pushMs + 500);
        state[i].ok++; okSubs.add(s.id); sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (isGone(code)) deadSubs.add(s.id); else if (!isHard(code)) state[i].soft++;
      }
    });

    const done: Key[] = [], again: Key[] = [];
    rems.forEach((r, i) => (state[i].ok === 0 && state[i].soft > 0 ? again : done).push(key(r)));
    retry += again.length;
    await d.finish(done, again);
    if (okSubs.size) await d.ok([...okSubs]).catch(() => {});
    const dead = [...deadSubs].filter((id) => !okSubs.has(id));
    if (dead.length) { await d.drop(dead).catch(() => {}); gone += dead.length; }
    if (rems.length < o.batch || d.now() - t0 > o.budgetMs) break;
  }
  return { due, sent, gone, retry };
}
