# Jeopardy Pro

Jeu de questions bilingue (français et anglais) pour jouer entre amis sur un seul écran, ou en solo.

- 4 820 questions bilingues. Les 40 sujets principaux comportent chacun 100 questions de plateau et 3 finales. La collection originale passe à 100 questions.
- 600 questions avec média réparties entre six collections de 100 questions chacune, avec plusieurs indices par support : drapeaux, cartes, photos, sons, chansons, clips et extraits, qui jouent dans la question
- 6 modes : Classique, Rapide, Personnalisé, Contre la montre, Survie, Entraînement
- Les questions déjà vues ne reviennent pas tant qu'il en reste de nouvelles au même niveau du sujet
- Tes propres sujets avec images, export et import
- La réponse s'affiche d'un seul toucher et reste à l'écran
- Fonctionne hors ligne après une première visite (les questions avec photo, son ou vidéo demandent Internet; drapeaux et cartes sont inclus)

Sélectionner tous les sujets, décocher ceux à exclure puis utiliser « Au hasard » pour prévisualiser un tirage. Répéter le tirage conserve les exclusions. Le lancement direct tire aussi dans la sélection. Si elle est réduite, le plateau utilise moins de colonnes et réutilise les catégories en deuxième manche si nécessaire. Sans sujet admissible à la finale, la partie se termine après le plateau.

Après chaque case ayant reçu au moins une réponse, la main passe à l’équipe suivante dans l’ordre du tableau, une seule fois même après une réplique. Si personne ne répond, la main reste à la même équipe. Toucher le nom au-dessus du plateau pour modifier le tour. Il n’y a aucune case de mise double. La finale conserve ses mises. Les compteurs indiquent le nombre de questions vues sur le total du sujet, médias associés inclus. Un média partagé par deux catégories ne compte qu’une fois dans la banque.

Pour produire un fichier HTML indépendant qui inclut les drapeaux et les silhouettes, lancer `node outils/construire.mjs Jeopardy-Pro.html`. Les autres médias nécessitent Internet. Les lecteurs externes peuvent refuser une page ouverte depuis le disque.

## Fichiers
- `index.html` : le jeu complet, assemblé automatiquement. Ne pas le modifier à la main.
- `banque/` : une question par ligne, `niveau|type|indice français|indice anglais|réponse française|réponse anglaise`. **Le numéro de ligne sert d'identifiant : corriger une ligne sur place, ajouter seulement à la fin.**
- `medias.json` : les six collections de médias et les crédits. Leurs questions sont dans `banque/dra, iar, ina, son, cha, bso.txt` : `niveau|type|sujet|indice FR|indice EN|réponse FR|réponse EN|média|leurres`. Média : `drap:fr`, `carte:it`, `img:Fichier Commons`, `son:Fichier Commons@début`, `yt:ID@début`.
- `medias/` : drapeaux et silhouettes de pays, produits par `outils/cartes.mjs`.
- `tests/medias.html` : page de contrôle, par exemple `tests/medias.html?banque=cha`, qui signale tout média qui ne charge plus.
- `src/` : moteur, écrans, textes, styles. `outils/construire.mjs` assemble, `outils/valider.mjs` vérifie la banque, `tests/moteur.test.mjs` simule des parties.
- `ancienne-version/` : le jeu AI Studio de novembre 2025.

Après un changement : `node outils/valider.mjs && node tests/moteur.test.mjs && node outils/construire.mjs`

## Exactitude
La révision historique ci-dessous concerne la banque initiale. Les 1 298 nouveaux indices ont été contrôlés par programme, sans vérification documentaire exhaustive. Environ 160 faits ont été confirmés sur le Web (liens dans `revue/`); les autres n'ont pas de source vérifiée. Une erreur se corrige dans le jeu avec le crayon.

## Médias
Les chansons, clips et extraits passent par le lecteur YouTube officiel; aucun n'est copié ici. Photos et sons viennent de Wikimedia Commons (domaine public ou licence libre), avec auteur et licence affichés après la réponse. Drapeaux : flag-icons (MIT). Cartes : Natural Earth (domaine public).

Jeu maison sans lien avec l'émission Jeopardy!. Polices Oswald et Source Serif 4, licence SIL OFL 1.1.
