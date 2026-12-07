-- MyTurn: promemoria presi in carico una volta sola (claim_reminders, finish_reminders), indirizzi delle notifiche
-- (push_endpoint_ok, save_push) e set_shifts, su un Postgres locale.
-- Uso: tests/sql/run.sh tests/sql/promemoria.sql
\set ON_ERROR_STOP 1
set client_min_messages = notice;
create schema if not exists tt; grant usage on schema tt to anon, authenticated;
create extension if not exists dblink;
insert into auth.users values ('00000000-0000-0000-0000-0000000000a1','anna@bar.test'),('00000000-0000-0000-0000-0000000000b1','bruno@bar.test') on conflict do nothing;
create or replace function tt.ok(c boolean, m text) returns void language plpgsql as $$ begin raise notice '%', (case when c then 'ok   ' else 'FAIL ' end) || m; end $$;
create or replace function tt.as_user(u text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated'; end $$;
select set_config('t.a','00000000-0000-0000-0000-0000000000a1',false), set_config('t.b','00000000-0000-0000-0000-0000000000b1',false);
-- chiavi di lunghezza vera: 87 e 22 caratteri
select set_config('t.k', repeat('B', 87), false), set_config('t.s', repeat('s', 22), false);

-- ---------- 1. quali indirizzi sono accettati ----------
do $$ begin
  perform tt.ok(push_endpoint_ok('https://web.push.apple.com/QGk3abc-_123456789'), 'indirizzo di Apple accettato');
  perform tt.ok(push_endpoint_ok('https://fcm.googleapis.com/fcm/send/dXyz:APA91bExample'), 'indirizzo di Google accettato');
  perform tt.ok(push_endpoint_ok('https://jmt17.google.com/fcm/send/abc123456789'), 'altro nome di Google accettato');
  perform tt.ok(push_endpoint_ok('https://updates.push.services.mozilla.com/wpush/v2/gAAAAABexample'), 'indirizzo di Mozilla accettato');
  perform tt.ok(push_endpoint_ok('https://wns2-par02p.notify.windows.com/w/?token=BQYAAAD%2fexample'), 'indirizzo di Microsoft accettato');
  perform tt.ok(not push_endpoint_ok('http://fcm.googleapis.com/fcm/send/abcdefgh'), 'senza https: rifiutato');
  perform tt.ok(not push_endpoint_ok('https://sito-qualsiasi.example/fcm.googleapis.com/x'), 'un altro sito: rifiutato');
  perform tt.ok(not push_endpoint_ok('https://fcm.googleapis.com.sito.example/x1234'), 'nome che comincia come uno vero: rifiutato');
  perform tt.ok(not push_endpoint_ok('https://finto-google.com.example/fcm/send/abcdef') and not push_endpoint_ok('https://fintogoogle.com/fcm/send/abcdef'), 'nome che finisce quasi come uno vero: rifiutato');
  perform tt.ok(not push_endpoint_ok('https://fcm.googleapis.com@sito.example/abcdef'), 'trucco con la chiocciola: rifiutato');
  perform tt.ok(not push_endpoint_ok('https://fcm.googleapis.com:8443/fcm/send/abc'), 'con una porta: rifiutato');
  perform tt.ok(not push_endpoint_ok('https://169.254.169.254/latest/meta-data/') and not push_endpoint_ok('https://localhost/aaaaaaaaaaaaaaaa') and not push_endpoint_ok('https://10.0.0.5/aaaaaaaaaaaaaaaaa'), 'indirizzi interni: rifiutati');
  perform tt.ok(not push_endpoint_ok(null) and not push_endpoint_ok('') and not push_endpoint_ok('https://web.push.apple.com/' || repeat('a', 1000)), 'vuoto o troppo lungo: rifiutato');
  perform tt.ok(not push_endpoint_ok('https://web.push.apple.com/abc def ghi jkl'), 'con spazi: rifiutato');
end $$;

-- ---------- 2. save_push ----------
do $$ declare e text; n int; begin perform tt.as_user(current_setting('t.a'));
  begin perform save_push('https://sito-qualsiasi.example/ricevi', current_setting('t.k'), current_setting('t.s'), 'prova'); e := 'nessun errore'; exception when others then e := sqlerrm; end;
  perform tt.ok(e = 'bad endpoint', 'save_push rifiuta un indirizzo che non è di un servizio push: ' || e);
  begin perform save_push('https://web.push.apple.com/anna-telefono-1', 'corta', current_setting('t.s')); e := 'nessun errore'; exception when others then e := sqlerrm; end;
  perform tt.ok(e = 'bad keys', 'e chiavi di lunghezza impossibile: ' || e);
  perform save_push('https://web.push.apple.com/anna-telefono-1', current_setting('t.k'), current_setting('t.s'), repeat('u', 400));
  select count(*) into n from push_subs where user_id = current_setting('t.a')::uuid;
  perform tt.ok(n = 1, 'un indirizzo vero viene salvato');
  perform save_push('https://web.push.apple.com/anna-telefono-1', current_setting('t.k'), current_setting('t.s'));
  select count(*) into n from push_subs where user_id = current_setting('t.a')::uuid;
  perform tt.ok(n = 1, 'salvato due volte resta uno solo');
end $$;
do $$ declare n int; who uuid; begin perform tt.as_user(current_setting('t.b'));
  perform save_push('https://web.push.apple.com/anna-telefono-1', current_setting('t.k'), current_setting('t.s'));
  reset role;
  select count(*), min(user_id::text)::uuid into n, who from push_subs where endpoint = 'https://web.push.apple.com/anna-telefono-1';
  perform tt.ok(n = 1 and who = current_setting('t.b')::uuid, 'lo stesso telefono con un altro account passa a quello');
end $$;
do $$ declare n int; first int; begin perform tt.as_user(current_setting('t.a'));
  for i in 1..22 loop perform save_push('https://fcm.googleapis.com/fcm/send/anna-dispositivo-' || i, current_setting('t.k'), current_setting('t.s')); end loop;
  reset role;
  select count(*) into n from push_subs where user_id = current_setting('t.a')::uuid;
  select count(*) into first from push_subs where endpoint in ('https://fcm.googleapis.com/fcm/send/anna-dispositivo-1','https://fcm.googleapis.com/fcm/send/anna-dispositivo-2');
  perform tt.ok(n = 20 and first = 0, 'al massimo 20 dispositivi per account: i due più vecchi hanno lasciato il posto (' || n || ')');
  perform tt.ok((select count(*) from push_subs where user_id = current_setting('t.b')::uuid) = 1, 'quelli degli altri account non vengono toccati');
end $$;
do $$ declare e text; begin
  perform set_config('request.jwt.claims', '{}', true); execute 'set local role authenticated';
  begin perform save_push('https://web.push.apple.com/senza-account-1', current_setting('t.k'), current_setting('t.s')); e := 'nessun errore'; exception when others then e := sqlerrm; end;
  perform tt.ok(e = 'not authenticated', 'senza accesso: ' || e);
end $$;

-- ---------- 3. promemoria presi in carico una volta sola ----------
delete from shifts;
insert into shifts(user_id, start_at, kind, remind_at, title, body, notified_at) values
  (current_setting('t.a')::uuid, now() + interval '58 minutes', 'w',  now() - interval '2 minutes', 'Mattina alle 06:00', 'Inizia tra 1 ora.', null),
  (current_setting('t.a')::uuid, now() + interval '59 minutes', 'j2', now() - interval '1 minute',  'Bar alle 18:00',     'Inizia tra 1 ora.', null),
  (current_setting('t.a')::uuid, now() + interval '3 hours',    'w',  now() + interval '10 minutes','Notte alle 22:00',   'non ancora',        null),
  (current_setting('t.a')::uuid, now() - interval '20 minutes', 'w',  now() - interval '80 minutes','Troppo vecchio',     'turno già iniziato da più di 15 minuti', null),
  (current_setting('t.a')::uuid, now() + interval '30 minutes', 'oc', now() - interval '30 minutes','Già mandato',        'x', now() - interval '29 minutes'),
  (current_setting('t.b')::uuid, date_trunc('minute', now()),   'co', now(),                        'Bar Centrale',       'Hai turni nuovi o cambiati.', null);
select tt.ok(count(*) = 3 and bool_and(title in ('Mattina alle 06:00','Bar alle 18:00','Bar Centrale')), 'la prima chiamata prende i 3 promemoria da mandare adesso (' || count(*) || ')') from claim_reminders(10);
select tt.ok(count(*) = 0, 'la seconda chiamata, un attimo dopo, non ne trova nessuno: niente doppioni (' || count(*) || ')') from claim_reminders(10);
select tt.ok(count(*) = 3, 'i 3 sono segnati come presi in carico, non ancora come mandati') from shifts where claimed_at is not null and notified_at is null;
update shifts set claimed_at = now() - interval '4 minutes' where title = 'Mattina alle 06:00';
select tt.ok(count(*) = 1 and min(title) = 'Mattina alle 06:00', 'chi li aveva presi non ha più detto niente da 4 minuti: quel promemoria torna disponibile') from claim_reminders(10);
do $$ declare a jsonb; b jsonb; n int; begin
  select jsonb_build_array(jsonb_build_object('u', user_id, 's', start_at, 'k', kind)) into a from shifts where title = 'Mattina alle 06:00';
  select jsonb_build_array(jsonb_build_object('u', user_id, 's', start_at, 'k', kind)) into b from shifts where title = 'Bar alle 18:00';
  n := finish_reminders(a, b);
  perform tt.ok(n = 1 and (select notified_at is not null from shifts where title = 'Mattina alle 06:00'), 'finish_reminders segna come mandato quello riuscito');
  perform tt.ok((select claimed_at is null and notified_at is null from shifts where title = 'Bar alle 18:00'), 'e libera quello da riprovare');
  perform tt.ok(finish_reminders(a, '[]'::jsonb) = 0, 'segnarlo due volte non cambia niente');
  perform tt.ok(finish_reminders() = 0 and finish_reminders(null, null) = 0, 'senza elementi non fa niente');
end $$;
select tt.ok(count(*) = 1 and min(title) = 'Bar alle 18:00', 'al giro dopo riparte solo quello da riprovare') from claim_reminders(10);

-- tanti promemoria e due chiamate nello stesso momento
delete from shifts;
insert into shifts(user_id, start_at, kind, remind_at, title, body)
  select current_setting('t.b')::uuid, now() + interval '1 hour' + g * interval '1 second', 'w', now() - g * interval '1 second', 'Turno ' || g, '' from generate_series(1, 30) g;
select tt.ok(count(*) = 1 and min(title) = 'Turno 30', 'limite 0 vale 1, e parte dal più vecchio (' || min(title) || ')') from claim_reminders(0);
select tt.ok(count(*) = 7, 'limite 7: ne prende 7') from claim_reminders(7);
select dblink_connect('altra', 'dbname=' || current_database() || ' port=' || current_setting('port') || ' host=/var/run/postgresql user=postgres');
select dblink_exec('altra', 'begin');
select tt.ok(n = 5, 'un''altra chiamata, ancora in corso, ne ha presi 5') from dblink('altra', 'select count(*) from claim_reminders(5)') as t(n bigint);
set lock_timeout = '3s';
select tt.ok(count(*) = 17, 'questa chiamata non aspetta e prende gli altri 17, non quei 5 (' || count(*) || ')') from claim_reminders(500);
reset lock_timeout;
select dblink_exec('altra', 'rollback');
select dblink_disconnect('altra');
select tt.ok(count(*) = 5, 'l''altra chiamata si è interrotta: i suoi 5 tornano disponibili') from claim_reminders(500);
select tt.ok(count(*) = 0, 'e poi non resta niente') from claim_reminders(500);

-- ---------- 4. set_shifts ----------
delete from shifts;
do $$ declare s1 timestamptz := date_trunc('second', now() + interval '2 hours'); r1 timestamptz := date_trunc('second', now() + interval '1 hour'); it jsonb; begin
  perform tt.as_user(current_setting('t.a'));
  it := jsonb_build_array(jsonb_build_object('s', s1, 'k', 'w', 'r', r1, 't', 'Mattina alle 06:00', 'b', 'Inizia tra 1 ora.'));
  perform tt.ok(set_shifts(it) = 1, 'set_shifts salva il turno');
  reset role; update shifts set claimed_at = now(), notified_at = now(); perform tt.as_user(current_setting('t.a'));
  perform set_shifts(it);
  reset role; perform tt.ok((select notified_at is not null and claimed_at is not null from shifts), 'rimandare gli stessi turni non fa ripartire un promemoria già mandato');
  perform tt.as_user(current_setting('t.a'));
  perform set_shifts(jsonb_build_array(jsonb_build_object('s', s1, 'k', 'w', 'r', r1 - interval '30 minutes', 't', 'Mattina alle 06:00', 'b', 'Inizia tra 1 ora e 30.')));
  reset role; perform tt.ok((select notified_at is null and claimed_at is null from shifts), 'se cambia l''ora del promemoria, riparte da capo');
end $$;

-- ---------- 5. chi può chiamare cosa ----------
select tt.ok(not has_function_privilege('authenticated', 'public.claim_reminders(integer)', 'execute') and not has_function_privilege('anon', 'public.claim_reminders(integer)', 'execute'), 'claim_reminders: non la può chiamare chi usa l''app');
select tt.ok(not has_function_privilege('authenticated', 'public.finish_reminders(jsonb,jsonb)', 'execute') and not has_function_privilege('anon', 'public.finish_reminders(jsonb,jsonb)', 'execute'), 'finish_reminders: nemmeno');
select tt.ok(has_function_privilege('authenticated', 'public.save_push(text,text,text,text)', 'execute') and not has_function_privilege('anon', 'public.save_push(text,text,text,text)', 'execute'), 'save_push: solo chi ha fatto l''accesso');
select tt.ok(has_function_privilege('authenticated', 'public.set_shifts(jsonb)', 'execute') and not has_function_privilege('anon', 'public.set_shifts(jsonb)', 'execute'), 'set_shifts: solo chi ha fatto l''accesso');
