-- RHEMA Audio : ventes par la boutique Shopify (boutique.jackbrunet.com).
-- Chaque exemplaire acheté sur Shopify reçoit son code ; cette colonne
-- (« shopify:<commande>:<ligne>:<n° d'exemplaire> ») empêche les doublons
-- quand Shopify renvoie la même notification.
-- À exécuter une fois : Supabase → SQL Editor → Run.
alter table public.rhema_audio_codes
  add column if not exists shopify_ref text unique;
