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

- `mixer.py` : produit fini (voix + musique + sound design). Recette du pilote : musique qui
  démarre 0,6 s avant la méditation, lumière à la fin du verset / fin de méditation / fin de
  « Incarne », note grave 4 s avant l'intro de la prière, 3 s de musique après l'Amen puis fondu
  de 3,5 s. Niveau final linéaire (gain fixe vers -16 LUFS + limiteur, pas de loudnorm dynamique).
- `compare.py` : mesure l'écart voix / musique seule. Référence pilote : **17,4 dB**.
