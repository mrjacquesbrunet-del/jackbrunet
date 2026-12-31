-- RHEMA Immersion : connexion par e-mail (code à 6 chiffres).
-- Une ligne par adresse : l'empreinte du dernier code envoyé, sa validité et les compteurs
-- anti-abus. Seule la fonction rhema-audio (clé de service) lit et écrit cette table.
create table if not exists public.rhema_audio_connexions (
  email text primary key,
  code_hash text not null default '',
  expire_le timestamptz not null default now(),
  essais int not null default 0,
  envois int not null default 0,
  fenetre_le timestamptz not null default now(),
  envoye_le timestamptz not null default now()
);
alter table public.rhema_audio_connexions enable row level security;
revoke all on public.rhema_audio_connexions from anon, authenticated;

-- Vérification : doit afficher « table prête ».
select 'table prête' as resultat
from information_schema.tables
where table_schema = 'public' and table_name = 'rhema_audio_connexions';
