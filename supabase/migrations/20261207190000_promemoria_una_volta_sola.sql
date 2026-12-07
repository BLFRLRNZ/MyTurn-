-- MyTurn: promemoria mandati una volta sola anche quando sono tanti, e indirizzi delle notifiche solo dei servizi veri.
--
-- Prima: send-reminders leggeva i promemoria da mandare (due_reminders), li mandava uno dopo l'altro e solo dopo li
-- segnava come mandati. Con molti promemoria nello stesso minuto la chiamata successiva del cron ritrovava quelli non
-- ancora segnati e li mandava di nuovo. E save_push accettava qualunque indirizzo: il server avrebbe potuto essere usato
-- per mandare richieste a indirizzi qualsiasi.
--
-- Adesso: claim_reminders "prende in carico" i promemoria (uno stesso promemoria va a una sola chiamata alla volta),
-- send-reminders li manda in parallelo e poi dice com'è andata con finish_reminders. Se la funzione si interrompe a metà,
-- dopo 3 minuti i promemoria presi in carico tornano disponibili.
-- Niente "drop": due_reminders resta (non la usa più nessuno) e tutto è scritto in modo da poter essere rieseguito.

-- 1. Quando un promemoria è stato preso in carico da chi lo sta mandando
alter table public.shifts add column if not exists claimed_at timestamptz;

-- 2. Indirizzi accettati per le notifiche: https, senza porta né nome utente, e solo i servizi push dei browser
--    (Apple, Google, Mozilla, Microsoft). La stessa regola è in supabase/functions/send-reminders/core.ts.
create or replace function public.push_endpoint_ok(p text)
returns boolean language sql immutable set search_path = public as $$
  select p is not null and length(p) between 20 and 1000
     and p ~ '^https://[a-z0-9]([a-z0-9.-]*[a-z0-9])?/[^[:space:]]*$'
     and split_part(substr(p, 9), '/', 1) ~ '(^|\.)(push\.apple\.com|googleapis\.com|google\.com|push\.services\.mozilla\.com|notify\.windows\.com)$';
$$;

-- 3. Salva l'iscrizione di questo dispositivo (se era di un altro account sullo stesso telefono, passa a questo).
--    In più rispetto a prima: l'indirizzo deve essere di un servizio push vero, le chiavi devono avere una lunghezza
--    plausibile, e ogni account tiene al massimo 20 dispositivi (i più vecchi lasciano il posto).
create or replace function public.save_push(p_endpoint text, p_p256dh text, p_auth text, p_ua text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not push_endpoint_ok(p_endpoint) then raise exception 'bad endpoint'; end if;
  if p_p256dh is null or length(p_p256dh) not between 40 and 200
     or p_auth is null or length(p_auth) not between 10 and 100 then raise exception 'bad keys'; end if;
  delete from push_subs where endpoint = p_endpoint;
  insert into push_subs(user_id, endpoint, p256dh, auth, ua) values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_ua, 200));
  delete from push_subs where user_id = auth.uid()
    and id not in (select id from push_subs where user_id = auth.uid() order by created_at desc, id desc limit 20);
end $$;

-- 4. Sostituisce i turni futuri dell'utente con quelli mandati dall'app (come prima).
--    In più: se l'ora del promemoria cambia, oltre a "mandato" si azzera anche "preso in carico".
create or replace function public.set_shifts(items jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare n int; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > 400 then raise exception 'bad items'; end if;
  delete from shifts s where s.user_id = uid and s.start_at > now()
    and not exists (select 1 from jsonb_array_elements(items) x
                    where (x->>'s')::timestamptz = s.start_at and coalesce(x->>'k','w') = s.kind);
  insert into shifts(user_id, start_at, kind, remind_at, title, body)
    select uid, (x->>'s')::timestamptz, coalesce(x->>'k','w'), (x->>'r')::timestamptz,
           left(coalesce(x->>'t',''), 120), left(coalesce(x->>'b',''), 240)
    from jsonb_array_elements(items) x
    where (x->>'s')::timestamptz > now()
  on conflict (user_id, start_at, kind) do update
    set remind_at = excluded.remind_at, title = excluded.title, body = excluded.body,
        notified_at = case when shifts.remind_at = excluded.remind_at then shifts.notified_at else null end,
        claimed_at  = case when shifts.remind_at = excluded.remind_at then shifts.claimed_at  else null end;
  get diagnostics n = row_count;
  -- i turni passati da più di un giorno non servono più
  delete from shifts where user_id = uid and start_at < now() - interval '1 day';
  return n;
end $$;

-- 5. Prende in carico i promemoria da mandare adesso (solo per il server).
--    "for update skip locked": due chiamate nello stesso momento non prendono lo stesso promemoria.
--    Chi li prende ha 3 minuti per dire com'è andata; se non lo fa, tornano disponibili.
create or replace function public.claim_reminders(p_limit int default 200)
returns table(user_id uuid, start_at timestamptz, kind text, title text, body text)
language sql security definer set search_path = public as $$
  with due as (
    select s.user_id, s.start_at, s.kind
    from shifts s
    where s.notified_at is null and s.remind_at <= now() and s.start_at > now() - interval '15 minutes'
      and (s.claimed_at is null or s.claimed_at < now() - interval '3 minutes')
    order by s.remind_at
    limit greatest(1, least(coalesce(p_limit, 200), 500))
    for update skip locked
  )
  update shifts s set claimed_at = now()
  from due
  where s.user_id = due.user_id and s.start_at = due.start_at and s.kind = due.kind
  returning s.user_id, s.start_at, s.kind, s.title, s.body;
$$;

-- 6. Chi ha mandato i promemoria dice com'è andata (solo per il server).
--    p_done: mandati, o senza dispositivi a cui mandarli. p_retry: nessun dispositivo raggiunto per un problema
--    passeggero, da riprovare al prossimo giro. Elementi: [{"u":"<utente>","s":"<start_at>","k":"<kind>"}, ...]
--    Restituisce quanti sono stati segnati come mandati.
create or replace function public.finish_reminders(p_done jsonb default '[]'::jsonb, p_retry jsonb default '[]'::jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update shifts s set notified_at = now()
    from jsonb_array_elements(coalesce(p_done, '[]'::jsonb)) x
    where s.user_id = (x->>'u')::uuid and s.start_at = (x->>'s')::timestamptz and s.kind = x->>'k' and s.notified_at is null;
  get diagnostics n = row_count;
  update shifts s set claimed_at = null
    from jsonb_array_elements(coalesce(p_retry, '[]'::jsonb)) x
    where s.user_id = (x->>'u')::uuid and s.start_at = (x->>'s')::timestamptz and s.kind = x->>'k' and s.notified_at is null;
  return n;
end $$;

revoke all on function public.push_endpoint_ok(text) from public, anon, authenticated;
revoke all on function public.claim_reminders(int) from public, anon, authenticated;
revoke all on function public.finish_reminders(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.save_push(text,text,text,text) from public, anon;
revoke all on function public.set_shifts(jsonb) from public, anon;
grant execute on function public.save_push(text,text,text,text) to authenticated;
grant execute on function public.set_shifts(jsonb) to authenticated;
