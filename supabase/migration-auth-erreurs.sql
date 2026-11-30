-- ============================================================
--  Journal des erreurs de connexion / inscription / mot de passe
--  oublié, envoyé par l'app (code technique, domaine de l'adresse,
--  plateforme). Lisible seulement par l'admin.
--  Supabase → SQL Editor → Run. Relançable sans risque.
-- ============================================================
create table if not exists public.auth_erreurs (
  id         bigserial primary key,
  created_at timestamptz not null default now(),
  action     text not null,
  code       text,
  message    text,
  domaine    text,
  plateforme text
);
create index if not exists auth_erreurs_date_idx on public.auth_erreurs (created_at desc);
alter table public.auth_erreurs enable row level security;
drop policy if exists auth_erreurs_admin on public.auth_erreurs;
create policy auth_erreurs_admin on public.auth_erreurs for select using (public.is_admin());

create or replace function public.noter_erreur_auth(
  p_action text, p_code text, p_message text, p_domaine text, p_plateforme text
) returns void language plpgsql security definer set search_path = public as $$
begin
  -- Garde-fou : pas plus de 300 lignes par heure (pas d'abus possible).
  if (select count(*) from public.auth_erreurs where created_at > now() - interval '1 hour') >= 300 then
    return;
  end if;
  insert into public.auth_erreurs (action, code, message, domaine, plateforme)
  values (left(coalesce(p_action, ''), 20), left(p_code, 80), left(p_message, 300),
          left(lower(p_domaine), 80), left(p_plateforme, 20));
  -- On ne garde que 60 jours.
  delete from public.auth_erreurs where created_at < now() - interval '60 days';
end $$;
grant execute on function public.noter_erreur_auth(text, text, text, text, text) to anon, authenticated;
