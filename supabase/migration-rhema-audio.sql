-- ============================================================
--  RHEMA AUDIO : codes d'accès, réglages des ventes, fichiers audio
--  À coller dans Supabase → SQL Editor → Run. Sûr à relancer.
--
--  - Chaque achat Stripe crée UN code personnel (RHEMA-XXXX-XXXX),
--    valable sur 3 appareils de l'acheteur au maximum.
--  - Les codes « invité » (donateurs, amis testeurs) n'ont pas de
--    limite d'appareils et se désactivent d'un clic dans /admin.
--  - L'écriture se fait par la fonction « rhema-audio » (clé service) ;
--    l'admin lit et modifie depuis /admin/rhema-audio.
--  - Les MP3 payants sont dans un espace de stockage PRIVÉ :
--    on ne les écoute qu'avec un lien temporaire donné par la fonction.
-- ============================================================

-- 1) Les codes
create table if not exists public.rhema_audio_codes (
  code text primary key,                          -- RHEMA-XXXX-XXXX
  type text not null default 'achat'
    check (type in ('achat', 'invite')),
  email text,                                     -- acheteur (null pour un invité)
  nom text,                                       -- libellé libre (ex. « Donateurs »)
  offre text not null default 'audio'
    check (offre in ('audio', 'pack')),
  montant_eur numeric(10, 2),
  stripe_session text unique,                     -- cs_… (un seul code par paiement)
  paiement text,                                  -- pi_… (sert aux remboursements)
  appareils text[] not null default '{}',
  max_appareils int default 3,                    -- null = illimité
  actif boolean not null default true,
  rembourse boolean not null default false,
  email_envoye boolean not null default false,
  cree_le timestamptz not null default now(),
  derniere_utilisation timestamptz
);
create index if not exists rhema_audio_codes_email on public.rhema_audio_codes (lower(email));
create index if not exists rhema_audio_codes_paiement on public.rhema_audio_codes (paiement);

alter table public.rhema_audio_codes enable row level security;
drop policy if exists "rhema_audio_codes_admin_select" on public.rhema_audio_codes;
create policy "rhema_audio_codes_admin_select" on public.rhema_audio_codes
  for select to authenticated using (public.is_admin());
drop policy if exists "rhema_audio_codes_admin_insert" on public.rhema_audio_codes;
create policy "rhema_audio_codes_admin_insert" on public.rhema_audio_codes
  for insert to authenticated with check (public.is_admin());
drop policy if exists "rhema_audio_codes_admin_update" on public.rhema_audio_codes;
create policy "rhema_audio_codes_admin_update" on public.rhema_audio_codes
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "rhema_audio_codes_admin_delete" on public.rhema_audio_codes;
create policy "rhema_audio_codes_admin_delete" on public.rhema_audio_codes
  for delete to authenticated using (public.is_admin());

-- 2) Les réglages (une seule ligne)
create table if not exists public.rhema_audio_reglages (
  id int primary key default 1 check (id = 1),
  ventes_ouvertes boolean not null default false,  -- ouvertes depuis /admin/rhema-audio
  jours_disponibles int not null default 1 check (jours_disponibles between 1 and 365),
  prix_audio_cents int not null default 1490 check (prix_audio_cents >= 100),
  prix_pack_cents int not null default 1790 check (prix_pack_cents >= 100),
  modifie_le timestamptz not null default now()
);
insert into public.rhema_audio_reglages (id) values (1) on conflict (id) do nothing;

alter table public.rhema_audio_reglages enable row level security;
drop policy if exists "rhema_audio_reglages_admin_select" on public.rhema_audio_reglages;
create policy "rhema_audio_reglages_admin_select" on public.rhema_audio_reglages
  for select to authenticated using (public.is_admin());
drop policy if exists "rhema_audio_reglages_admin_update" on public.rhema_audio_reglages;
create policy "rhema_audio_reglages_admin_update" on public.rhema_audio_reglages
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- 3) L'espace de stockage PRIVÉ des MP3 (jour-001.mp3 … jour-365.mp3, livre-rhema.pdf)
insert into storage.buckets (id, name, public)
values ('rhema-audio', 'rhema-audio', false)
on conflict (id) do update set public = false;

-- 4) Le code invité pour les donateurs et les amis testeurs (créé une seule fois)
insert into public.rhema_audio_codes (code, type, nom, max_appareils)
select 'RHEMA-AMIS-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4)),
       'invite', 'Donateurs et amis testeurs', null
where not exists (select 1 from public.rhema_audio_codes where type = 'invite');

-- 5) Affiche le code invité à donner à tes donateurs et amis
select code as "Code invité à partager", nom from public.rhema_audio_codes where type = 'invite';
