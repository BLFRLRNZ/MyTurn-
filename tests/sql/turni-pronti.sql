-- MyTurn Business: turni pronti dell'azienda (team_settings_set con presets, team_preset_clean) su un Postgres locale.
-- Uso: tests/sql/run.sh tests/sql/turni-pronti.sql
\set ON_ERROR_STOP 1
set client_min_messages = notice;
create schema if not exists tt; grant usage on schema tt to anon, authenticated;
insert into auth.users values ('00000000-0000-0000-0000-0000000000a1','anna@bar.test'),('00000000-0000-0000-0000-0000000000c1','marco@bar.test') on conflict do nothing;
create or replace function tt.ok(c boolean, m text) returns void language plpgsql as $$ begin raise notice '%', (case when c then 'ok   ' else 'FAIL ' end) || m; end $$;
create or replace function tt.as_user(u text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated'; end $$;
select set_config('t.a','00000000-0000-0000-0000-0000000000a1',false), set_config('t.c','00000000-0000-0000-0000-0000000000c1',false);

do $$ declare tid uuid; m uuid; begin perform tt.as_user(current_setting('t.a'));
  tid := team_create('Bar Centrale','IT',null,'Anna Rossi');
  m := team_member_save(tid,null,'Marco Neri','responsabile','Cucina',40,null,null);
  perform set_config('t.tid',tid::text,false);perform set_config('t.cm',team_invite(tid,m),false);
end $$;
do $$ begin perform tt.as_user(current_setting('t.c')); perform team_join(current_setting('t.cm')); end $$;

do $$ declare tid uuid := current_setting('t.tid'); ps jsonb; e text; begin perform tt.as_user(current_setting('t.a'));
  perform team_settings_set(tid, '{"min":2}'::jsonb);
  perform team_settings_set(tid, jsonb_build_object('presets', jsonb_build_array(
    jsonb_build_object('n','  Apertura  ','c','AP12','t','07:00','d',8,'x','?'),
    jsonb_build_object('n','Chiusura','t','15:00','d','99'),
    jsonb_build_object('n','Spezzato','t','10:00','d',4,'t2','18:00','d2',4),
    jsonb_build_object('n','Notte','t','22:00','t2','25:00','c',''))));
  select settings->'presets' into ps from teams where id = tid;
  perform tt.ok(jsonb_array_length(ps)=4,'4 turni pronti salvati');
  perform tt.ok(ps->0 = '{"n":"Apertura","c":"AP1","t":"07:00","d":8}'::jsonb,'nome ripulito, sigla di 3, niente campi in più: '||(ps->0)::text);
  perform tt.ok((ps->1->>'d')::numeric = 16,'ore al massimo 16');
  perform tt.ok(ps->2 = '{"n":"Spezzato","t":"10:00","d":4,"t2":"18:00","d2":4}'::jsonb,'spezzato: '||(ps->2)::text);
  perform tt.ok(ps->3 = '{"n":"Notte","t":"22:00","d":8}'::jsonb,'secondo orario sbagliato tolto, ore normali: '||(ps->3)::text);
  perform tt.ok((select settings->>'min' from teams where id = tid) = '2','il minimo resta');
  begin perform team_settings_set(tid, jsonb_build_object('presets', jsonb_build_array(jsonb_build_object('n','','t','07:00')))); e := 'nessun errore'; exception when others then e := sqlerrm; end;
  perform tt.ok(e = 'bad preset','senza nome: '||e);
  begin perform team_settings_set(tid, jsonb_build_object('presets', jsonb_build_array(jsonb_build_object('n','X','t','7:00')))); e := 'nessun errore'; exception when others then e := sqlerrm; end;
  perform tt.ok(e = 'bad preset','ora sbagliata: '||e);
  begin perform team_settings_set(tid, jsonb_build_object('presets', (select jsonb_agg(jsonb_build_object('n','T'||g,'t','08:00')) from generate_series(1,13) g))); e := 'nessun errore'; exception when others then e := sqlerrm; end;
  perform tt.ok(e = 'bad preset','più di 12: '||e);
  begin perform team_settings_set(tid, '{"presets":"x"}'::jsonb); e := 'nessun errore'; exception when others then e := sqlerrm; end;
  perform tt.ok(e = 'bad preset','non è una lista: '||e);
  perform tt.ok(jsonb_array_length((select settings->'presets' from teams where id = tid)) = 4,'dopo gli errori restano i 4 di prima');
  perform team_settings_set(tid, '{"presets":[]}'::jsonb);
  perform tt.ok((select settings->'presets' from teams where id = tid) = '[]'::jsonb,'lista vuota: si torna ai turni rapidi di ognuno');
end $$;
do $$ declare e text; begin perform tt.as_user(current_setting('t.c'));
  begin perform team_settings_set(current_setting('t.tid')::uuid, '{"presets":[]}'::jsonb); e := 'nessun errore'; exception when others then e := sqlerrm; end;
  perform tt.ok(e = 'forbidden','il responsabile non cambia i turni pronti: '||e);
  perform tt.ok((select count(*) from teams where id = current_setting('t.tid')::uuid) = 1,'il responsabile legge le impostazioni dell''azienda');
  begin perform team_preset_clean('{"n":"x","t":"08:00"}'); e := 'nessun errore'; exception when others then e := sqlerrm; end;
  perform tt.ok(e like 'permission denied%','team_preset_clean solo per il server: '||e);
end $$;
