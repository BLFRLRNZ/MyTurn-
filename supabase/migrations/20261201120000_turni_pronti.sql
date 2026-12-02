-- MyTurn Business: turni pronti dell'azienda, in teams.settings.presets.
-- Ogni turno pronto: {n: nome (fino a 24 caratteri), c?: sigla per la vista del mese (fino a 3), t: inizio HH:MM,
-- d: ore (0,5–16), t2?/d2?: secondo orario se spezzato}. Al massimo 12. Li cambia solo il titolare, con team_settings_set;
-- li leggono tutti quelli dell'azienda (la tabella teams è già leggibile da chi ne fa parte).

-- controlla e ripulisce un turno pronto; errore se non è valido
create or replace function public.team_preset_clean(x jsonb) returns jsonb
language plpgsql immutable set search_path = public as $$
declare hm text := '^([01][0-9]|2[0-3]):[0-5][0-9]$'; n text; o jsonb;
begin
  if jsonb_typeof(x) is distinct from 'object' then raise exception 'bad preset'; end if;
  n := left(btrim(coalesce(x->>'n', '')), 24);
  if n = '' or coalesce(x->>'t', '') !~ hm then raise exception 'bad preset'; end if;
  o := jsonb_build_object('n', n, 't', x->>'t', 'd', least(16, greatest(0.5, coalesce(nullif(x->>'d', '')::numeric, 8))));
  if coalesce(btrim(x->>'c'), '') <> '' then o := o || jsonb_build_object('c', left(btrim(x->>'c'), 3)); end if;
  if coalesce(x->>'t2', '') ~ hm then
    o := o || jsonb_build_object('t2', x->>'t2', 'd2', least(16, greatest(0.5, coalesce(nullif(x->>'d2', '')::numeric, 4))));
  end if;
  return o;
end $$;

-- impostazioni dell'azienda: persone minime al giorno e turni pronti, solo il titolare
create or replace function public.team_settings_set(p_team uuid, p_settings jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare s jsonb := '{}'::jsonb; ps jsonb;
begin
  if public.team_role(p_team) is distinct from 'titolare' then raise exception 'forbidden'; end if;
  if p_settings ? 'min' then s := s || jsonb_build_object('min', least(50, greatest(0, coalesce((p_settings->>'min')::int, 0)))); end if;
  if p_settings ? 'presets' then
    if jsonb_typeof(p_settings->'presets') is distinct from 'array' or jsonb_array_length(p_settings->'presets') > 12 then raise exception 'bad preset'; end if;
    select coalesce(jsonb_agg(public.team_preset_clean(x.v) order by x.i), '[]'::jsonb) into ps
      from jsonb_array_elements(p_settings->'presets') with ordinality as x(v, i);
    s := s || jsonb_build_object('presets', ps);
  end if;
  update teams set settings = settings || s where id = p_team;
end $$;

revoke all on function public.team_preset_clean(jsonb) from public, anon, authenticated;
