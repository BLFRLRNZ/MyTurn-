// Manda i promemoria dei turni. La chiama il cron del database ogni minuto.
// La logica è in core.ts (provata da tests/reminders-send.js); qui ci sono solo il database e l'invio vero.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { run, type Key, type Rem, type Sub } from "./core.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

async function config() {
  const { data, error } = await sb.from("app_config").select("k,v");
  if (error) throw error;
  return Object.fromEntries((data ?? []).map((r) => [r.k, r.v])) as Record<string, string>;
}
// le chiamate al database lanciano un errore invece di restituirlo, così core.ts può decidere cosa fare
const must = async <T>(q: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> => {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data;
};

Deno.serve(async (req) => {
  const C = await config();
  if (!C.cron_secret || req.headers.get("x-cron-secret") !== C.cron_secret) return new Response("no", { status: 401 });
  webpush.setVapidDetails(C.vapid_subject, C.vapid_public, C.vapid_private);
  try {
    const out = await run({
      claim: async (limit) => ((await must(sb.rpc("claim_reminders", { p_limit: limit }))) ?? []) as Rem[],
      subs: async (users) => ((await must(sb.from("push_subs").select("id,user_id,endpoint,p256dh,auth").in("user_id", users))) ?? []) as Sub[],
      send: (s, payload, timeoutMs) =>
        webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600, urgency: "high", timeout: timeoutMs }),
      finish: (done: Key[], retry: Key[]) => must(sb.rpc("finish_reminders", { p_done: done, p_retry: retry })),
      ok: (ids) => must(sb.from("push_subs").update({ last_ok: new Date().toISOString() }).in("id", ids)),
      drop: (ids) => must(sb.from("push_subs").delete().in("id", ids)),
      now: () => Date.now(),
    });
    return Response.json(out);
  } catch (e) {
    return new Response((e as Error).message ?? "errore", { status: 500 });
  }
});
