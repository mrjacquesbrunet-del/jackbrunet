# Outils de production du livre audio RHEMA

Outils seulement : les textes du livre (confidentiels) ne sont **pas** dans ce dépôt public.
Ils sont dans la page privée de validation (textes.json).

- `dl.py` : lit un statut de génération ElevenLabs et télécharge les segments terminés
  (noms tirés de `sessions.json`).
- `assemble.py` : assemble les segments d'un jour avec les silences du pilote
  (accueil+verset 1,6 s · méditation 0,8 s, dernier bloc 1,8 s · transition 0,7 s ·
  incarne 2,5 s · invitation 3 s · questions 8 s · clôture 5 s · intro prière 1,2 s),
  applique le traitement studio, puis normalise à -16 LUFS.

Réglages de voix : eleven_v4, langue fr, stabilité 0,65, similarité 0,85, 1 prise par segment.
