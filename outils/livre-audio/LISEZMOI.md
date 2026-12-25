# Outils de production du livre audio RHEMA

Outils seulement : les textes du livre (confidentiels) ne sont **pas** dans ce dépôt public.
Ils sont dans la page privée de validation (textes.json).

- `dl.py` : lit un statut de génération ElevenLabs et télécharge les segments terminés
  (noms tirés de `sessions.json`).
- `assemble.py` : assemble les segments d'un jour avec les silences du pilote
  (accueil+verset 1,6 s · méditation 0,8 s, dernier bloc 1,8 s · transition 0,7 s ·
  incarne 2,5 s · invitation 3 s · questions 8 s · clôture 5 s · intro prière 1,2 s),
  applique le traitement studio, puis normalise à -16 LUFS.

Réglages de voix (version 2, validée sur le modèle du pilote) : eleven_v4, langue fr, stabilité 0,85 à 0,9,
similarité 0,85, balise `[gently] [softly]` au début de chaque bloc puis `[gently]` toutes les 2 ou 3 phrases.
Les longs passages sont découpés en blocs de 300 à 500 caractères (sinon la voix monte au fil de la prise).
Repère de calme : hauteur médiane entre 100 et 130 Hz par segment.

- `voix.py` : assemble les segments choisis avec les silences du pilote, chaîne studio, égalisation
  calée sur le timbre du pilote (`eq-pilote.txt`, calculée par `spectre()`), puis -16 LUFS.
  Écrit `marques2.json` (début et fin de chaque segment).
- `mixer.py` : produit fini, recette du pilote.
  - Musique **calquée sur le texte** : le jour 1 réutilise la musique du pilote, recalée section par
    section sur les phrases repères (tempo ajusté de -13 % à +15 %, fondus enchaînés de 1,5 s).
    Les autres jours : musique composée avec le gabarit de prompt du pilote, minutage tiré de `marques2.json`.
  - Niveau de musique **constant**, sans baisse quand la voix parle : -31,6 LUFS intégrés (mesuré sur le pilote).
  - Effets du pilote (lumière, note grave), 3 s de musique après l'Amen puis fondu de 3,5 s.
  - Niveau final linéaire (gain fixe vers -16 LUFS + limiteur).
- `niveleur.py` : remonte lentement les passages musicaux très clairsemés (piano seul) pour que la
  musique reste audible sous la voix, sans toucher à la fin naturelle du morceau.
- `compare.py` : mesure l'écart voix / musique seule (indicatif seulement).
