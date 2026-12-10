-- ============================================================
--  DIAGNOSTIC CONNEXION (lecture seule : ne modifie rien).
--  Supabase → SQL Editor → Run, puis envoie le résultat à Claude.
--  Le test d'inscription crée un compte fictif puis l'annule aussitôt.
-- ============================================================
create or replace function pg_temp.test_inscription(p_prenom text) returns text language plpgsql as $$
begin
  begin
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            'diagnostic-' || floor(random() * 1e9)::bigint || '@exemple.invalid', '',
            '{"provider":"email","providers":["email"]}', jsonb_build_object('first_name', p_prenom), now(), now());
    raise exception 'TEST_OK';
  exception when others then
    if sqlerrm = 'TEST_OK' then return 'OK : la création de compte passe dans la base'; end if;
    return 'ERREUR : ' || sqlerrm;
  end;
end $$;

select '1. Test inscription (prénom nouveau)' as point, pg_temp.test_inscription('Zztest' || floor(random() * 1e6)::int) as resultat
union all
select '1b. Test inscription (prénom déjà utilisé : ' || coalesce((select pseudo from public.profiles group by pseudo order by count(*) desc, pseudo limit 1), '?') || ')',
       pg_temp.test_inscription((select pseudo from public.profiles group by pseudo order by count(*) desc, pseudo limit 1))
union all
select '2. Comptes créés (14 j)', count(*)::text from auth.users where created_at > now() - interval '14 days'
union all
select '3. Dont jamais confirmés', count(*)::text from auth.users
  where created_at > now() - interval '14 days' and email_confirmed_at is null
union all
select '4. Comptes jamais confirmés (total)', count(*)::text from auth.users where email_confirmed_at is null
union all
select '5. Mot de passe oublié demandé (14 j)', count(*)::text from auth.users
  where recovery_sent_at > now() - interval '14 days'
union all
select '6. Dont réussi ensuite (connexion après la demande)', count(*)::text from auth.users
  where recovery_sent_at > now() - interval '14 days' and last_sign_in_at > recovery_sent_at
union all
select '7. Dernière connexion réussie (tous)', coalesce(max(last_sign_in_at)::text, '—') from auth.users
union all
select '8. Comptes Apple à adresse masquée', count(*)::text from auth.users where email ilike '%privaterelay.appleid.com'
union all
select '9. Comptes par méthode', coalesce(string_agg(p || ' : ' || n, ' · ' order by n desc), '—')
  from (select coalesce(raw_app_meta_data->>'provider', '?') p, count(*)::text n from auth.users group by 1) t
union all
select '10. Déclencheurs sur auth.users', coalesce(string_agg(tgname, ', '), 'aucun')
  from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal
union all
select '11. Déclencheurs sur profiles', coalesce(string_agg(tgname, ', '), 'aucun')
  from pg_trigger where tgrelid = 'public.profiles'::regclass and not tgisinternal
union all
select '12. Dernières demandes non abouties', coalesce(string_agg(
    to_char(coalesce(confirmation_sent_at, recovery_sent_at), 'DD/MM HH24:MI') || ' ' ||
    case when email_confirmed_at is null then 'inscription non confirmée' else 'mdp oublié' end, ' · '), '—')
  from (select * from auth.users
        where (email_confirmed_at is null and confirmation_sent_at > now() - interval '14 days')
           or (recovery_sent_at > now() - interval '14 days' and (last_sign_in_at is null or last_sign_in_at < recovery_sent_at))
        order by coalesce(recovery_sent_at, confirmation_sent_at) desc limit 8) t
union all
select '13. Règles d''unicité sur profiles', coalesce(string_agg(indexname, ', '), 'aucune')
  from pg_indexes where schemaname = 'public' and tablename = 'profiles' and indexdef ilike '%unique%'
union all
select '14. Contraintes de valeur sur profiles', coalesce(string_agg(conname, ', '), 'aucune')
  from pg_constraint where conrelid = 'public.profiles'::regclass and contype = 'c'
union all
select '15. Comptes sans profil', count(*)::text from auth.users u
  where not exists (select 1 from public.profiles p where p.id = u.id);
