# Jeopardy Pro

Jeu de questions bilingue (français et anglais) pour jouer entre amis sur un seul écran, ou en solo.

- 40 sujets, 3120 questions, plus les 25 questions de la version d'origine
- 6 modes : Classique, Rapide, Personnalisé, Contre la montre, Survie, Entraînement
- Les questions déjà vues ne reviennent pas tant qu'il en reste de nouvelles au même niveau du sujet
- Tes propres sujets avec images, export et import
- Fonctionne hors ligne après une première visite

## Fichiers
- `index.html` : le jeu complet, assemblé automatiquement. Ne pas le modifier à la main.
- `banque/` : une question par ligne, `niveau|type|indice français|indice anglais|réponse française|réponse anglaise`. **Le numéro de ligne sert d'identifiant : corriger une ligne sur place, ajouter seulement à la fin.**
- `src/` : moteur, écrans, textes, styles. `outils/construire.mjs` assemble, `outils/valider.mjs` vérifie la banque, `tests/moteur.test.mjs` simule des parties.
- `ancienne-version/` : le jeu AI Studio de novembre 2025.

Après un changement : `node outils/valider.mjs && node tests/moteur.test.mjs && node outils/construire.mjs`

## Exactitude
Questions rédigées puis relues une par une par un second relecteur IA. Environ 160 faits ont été confirmés sur le Web (liens dans `revue/`); les autres n'ont pas de source vérifiée. Une erreur se corrige dans le jeu avec le crayon.

Jeu maison sans lien avec l'émission Jeopardy!. Polices Oswald et Source Serif 4, licence SIL OFL 1.1.
