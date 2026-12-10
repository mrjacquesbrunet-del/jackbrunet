-- ============================================================
--  INSCRIPTION ROBUSTE
--  La création du profil ne doit JAMAIS empêcher de créer un compte.
--  Avant : la moindre erreur sur le profil (pseudo déjà pris, règle
--  non respectée…) annulait toute l'inscription, e-mail ou Google
--  (« Database error saving new user »).
--  Maintenant : pseudo déjà pris → on ajoute un nombre ; autre
--  erreur → profil minimal, et l'erreur est notée dans auth_erreurs.
--  Contient aussi le journal des erreurs (si pas encore créé).
--  Supabase → SQL Editor → Run. Relançable sans risque.
-- ============================================================

-- Journal des erreurs de connexion (lisible seulement par l'admin)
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
  if (select count(*) from public.auth_erreurs where created_at > now() - interval '1 hour') >= 300 then
    return;
  end if;
  insert into public.auth_erreurs (action, code, message, domaine, plateforme)
  values (left(coalesce(p_action, ''), 20), left(p_code, 80), left(p_message, 300),
          left(lower(p_domaine), 80), left(p_plateforme, 20));
  delete from public.auth_erreurs where created_at < now() - interval '60 days';
end $$;
grant execute on function public.noter_erreur_auth(text, text, text, text, text) to anon, authenticated;

-- Création du profil à l'inscription : ne bloque plus jamais
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  prenom text := nullif(trim(coalesce(
    new.raw_user_meta_data->>'first_name',
    new.raw_user_meta_data->>'given_name',
    split_part(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), ' ', 1)
  )), '');
  photo text := nullif(coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture'), '');
  base  text := coalesce(prenom, nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'Ami(e)');
  essai text;
  i     int := 0;
begin
  essai := base;
  -- 1) Le profil normal ; si le pseudo est déjà pris, on ajoute un nombre.
  loop
    begin
      insert into public.profiles (id, pseudo, avatar_url)
      values (new.id, essai, photo)
      on conflict (id) do nothing;
      return new;
    exception
      when unique_violation then
        i := i + 1;
        exit when i > 6;
        essai := left(base, 20) || (floor(random() * 9000) + 1000)::int;
      when others then
        begin
          insert into public.auth_erreurs (action, code, message, domaine)
          values ('profil', sqlstate, left(sqlerrm, 300), lower(split_part(coalesce(new.email, ''), '@', 2)));
        exception when others then null;
        end;
        exit;
    end;
  end loop;
  -- 2) Dernier recours : un profil minimal (la personne le complétera).
  begin
    insert into public.profiles (id, pseudo)
    values (new.id, 'Ami' || (floor(random() * 900000) + 100000)::int)
    on conflict (id) do nothing;
  exception when others then
    begin
      insert into public.auth_erreurs (action, code, message, domaine)
      values ('profil_min', sqlstate, left(sqlerrm, 300), lower(split_part(coalesce(new.email, ''), '@', 2)));
    exception when others then null;
    end;
  end;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Membres déjà inscrits mais restés sans profil : on le leur crée.
insert into public.profiles (id, pseudo)
select u.id, 'Ami' || (floor(random() * 900000) + 100000)::int
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;
