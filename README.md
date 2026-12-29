# Eternal Realms — 0.2.0

Action RPG 2D original, jouable sans serveur en français. Déployé sur GitHub Pages :
[Ouvrir le jeu](https://aymericj3-jpg.github.io/Eternal-Realms-/).

## Étape 2 — quinze personnages et combat

- Sélection des 15 personnages : rôles, statistiques de base, croissance, armes et armures autorisées, difficulté, style, faiblesse et compétences.
- Chaque personnage dispose de quatre compétences, d'une passive et d'un ultime à jauge de rage. Quatre ressources principales existent.
- Six types d'ennemis (mêlée, distance et élite) ; errance, poursuite, attaque, fuite, réapparition.
- Critiques, esquive, poison, gel, brûlure, étourdissement, soins, boucliers, drain, piège et invocation.
- Écran tactile et clavier, sauvegarde automatique locale pendant la partie et export JSON.

### Tester

1. Ouvrir le jeu sur Chrome ou un navigateur compatible. Sur téléphone, privilégier le paysage.
2. Choisir un personnage et lire les compétences. Cliquer sur **Jouer**.
3. Déplacement : joystick tactile à gauche, ZQSD/WASD/flèches sur ordinateur.
4. Approcher un ennemi pour attaquer automatiquement.
5. Appuyer sur les compétences en bas de l'écran (ou touches 1–5). L'ultime se débloque à 100 % de rage.
6. Revenir au menu Personnage et choisir un autre héros pour comparer les styles. Le changement de héros demande confirmation et réinitialise la partie actuelle.
7. Recharger la page et cliquer sur Reprendre pour vérifier la sauvegarde. Export JSON télécharge l'état courant.

## Développement

```sh
npm install
npm run dev
npm run lint
npm test
npm run build
```

Données dans `src/data`, simulation indépendante de Phaser dans `src/core`, sauvegarde dans `src/storage`. Phaser et contrôles dans `src/main.ts`.
Les tests de combat couvrent les effets, les ressources et 1 080 simulations (15 personnages × 6 ennemis × 12 graines) au niveau 1. Ce contrôle solo n'est pas une garantie d'équilibrage en groupe, en arène ou aux niveaux supérieurs.

**Limites actuelles :** entraînement niveau 1, graphismes vectoriels provisoires, pas encore de progression en niveau, équipement, quêtes, donjons ou alliés de groupe. Les soins, la protection et la provocation servent actuellement au combat solo ; les interactions d'équipe seront développées à l'étape 4. La sauvegarde du prototype 0.1.0 n'est pas écrasée ; la 0.2.0 commence avec le choix d'un personnage, car la version précédente ne contenait ni classe ni progression.
