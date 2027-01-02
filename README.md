# Eternal Realms — 0.15.0

## Combat et inventaire

Les six créatures de base ont de nouveaux ornements. Les mouvements supplémentaires disparaissent en qualité basse ou lorsque les effets sont désactivés. Les sorts de soutien, pièges, étourdissements et attaques de zone ont des signes distincts.

Dans Inventaire, combine le type de pièce et les onglets du bas. Le compteur indique le nombre de résultats sur le total. Un losange turquoise signale une gravure. Sous la grille, les actions de vente et de meilleur équipement portent sur toute la réserve, y compris les objets filtrés.

## Confort de jeu sur téléphone

Dans **Menu**, active **Mode compact** pour masquer les monnaies et quatre raccourcis. Le bouton **Afficher** rétablit la disposition complète. Le choix reste sur cet appareil, indépendamment de la sauvegarde. La mini-carte ouvre toujours le monde.

Le cadre doré marque les PV du héros, en rouge sous 30 %. Le joystick ignore les mouvements de moins de 5 pixels autour du centre. Les arbres de la prairie et de la forêt et les dalles des quatre premiers chemins sont uniquement décoratifs.

## La maison des guildes

Ouvre **Menu → Guilde** hors expédition. Le choix de la bannière est permanent et les trois bannières donnent les mêmes bonus. Recrute des compagnons IA pour leur donner la priorité dans leur rôle. Les favoris de l’auberge sont déjà inscrits. Gagne de la renommée en terminant une expédition avec une recrue, en contribuant aux réserves ou en ramassant les étoiles dorées.

- **Récolte** — Marche sur les points verts, bleus et orangés de la mini-carte en zone libre. Ils réapparaissent après 32 secondes de jeu. Pour automatiser la tournée, active « Récolter en mode Auto » puis le bouton Auto de l’écran de jeu.
- **Forge** — Choisis un objet non verrouillé et une rune. Une nouvelle gravure remplace la précédente après confirmation. Chaque pièce accepte une rune.
- **Montures** — Au rang 1, réunis 2 sauges et 2 bois de frêne pour le coursier. Le cerf et le drake se débloquent aux rangs 2 et 4. La vitesse augmente en ville et en zone libre uniquement.

Une étoile dorée apparaît pendant les 30 dernières secondes de chaque cycle de 90 secondes de jeu. Approche-la pour gagner cinq ressources, une prime et, si tu as une guilde, 15 points de renommée. Le jeu reste local et les compagnons sont simulés.

## Donjons mythiques

Dans **Monde → Recherche de donjon**, sélectionne le donjon après avoir vaincu son gardien en zone libre et atteint le niveau requis. Prévois neuf places libres pour les huit ennemis et le coffre. Le jeu vend automatiquement les objets en trop.

| Donjon | Niveau | Gardien | Escorte | Coffre mythique |
| --- | ---: | --- | --- | --- |
| La ruche noyée | 75 | Sylvar | Sphinx des brumes | Broche du dernier feu |
| Le sablier fendu | 88 | Khepra | Scorpion de verre | Gantelets du zénith |
| La douzième veille | 100 | Vigile aux mille yeux | Sentinelle du phare | Couronne des marées |

Chaque donjon propose quatre difficultés. En Cataclysme, une marque cible ta position toutes les quatre secondes. Sors du cercle en moins de 1,6 seconde. La victoire rapporte quatre gemmes supplémentaires. Le niveau d’objet reste plafonné à 100.

**Inventaire → Mieux ↑** montre les pièces disponibles qui augmentent le score après remplacement, en tenant compte des bonus de set. Une flèche verte les distingue aussi dans la grille. Les pièces portées par un autre héros sont exclues de ce filtre.

## Acte III · Le phare à rebours

Réclame le chapitre 16 pour commencer le chapitre 17 dans le journal. Termine le chapitre 22 puis retourne voir Lise et les autres habitants de Port-Aube. Leurs dialogues changent après la dernière récompense.

Depuis Monde, les trois régions sont aussi accessibles directement. Les niveaux de base augmentent avec ton héros au-delà du niveau 60. Reste sur place pendant la chasse et prévois de la place dans ton sac. Si le sac est plein, le jeu vend automatiquement le butin.

| Région | Niveau de base | Victoires | Gardien | Conseil |
| --- | ---: | ---: | --- | --- |
| Marais des lanternes | 70 | 12 | Sylvar | Quitte la ligne des racines par le haut ou le bas. |
| Dunes de verre | 82 | 14 | Khepra | Traverse la première diagonale après son explosion. |
| Phare des absents | 95 | 16 | Vigile aux mille yeux | Éloigne-toi du centre et suis le rayon après son passage. |

Chaque gardien remet une pièce mythique adaptée au héros actif. Trois victoires contre le même gardien permettent de récupérer ses trois pièces. Monde indique la prochaine récompense. Les ennemis ordinaires et les événements aléatoires continuent pendant le combat.

## Arène locale

Dans Menu → Arène, sélectionne l’un des 15 héros et défie un rival proche de ton rang. Les 100 adversaires sont fictifs. Le niveau et l’équipement sont égalisés pendant le duel. Ton personnage d’aventure reste inchangé.

Les héros se placent et attaquent automatiquement. Touche la technique de gauche dès qu’elle est disponible. La jauge jaune indique la rage. Déclenche la garde juste avant l’ultime adverse. À 100 %, lance ton ultime. Auto prend aussi ces décisions pour toi.

Les cinq entrées gratuites se renouvellent à minuit UTC. Un ticket supplémentaire coûte 3 gemmes. Les tickets achetés restent disponibles. Les médailles servent à acheter de l’or, des potions, des matériaux et des gemmes. Après au moins un duel dans la semaine, retourne dans l’Arène à partir du lundi à 00 h UTC pour recevoir la prime de ligue. Retrouve les deux nouveaux succès au Camp.

## Renaissance et boutique d’Âmes

Au niveau 60 ou plus, bats L’Ancien dans le Donjon final en zone libre. Après 12 victoires sur place, son compte à rebours débute s’il est absent. Une victoire déjà enregistrée reste valable.

Dans Inventaire, verrouille les objets à garder. Ouvre Menu → Camp → Préparer la renaissance. Consulte les pertes, exporte le JSON si besoin et confirme seulement si tu veux recommencer avec tous tes héros au niveau 1. Le jeu conserve une copie locale de la dernière partie avant renaissance sous la clé `eternal-realms-before-rebirth`. Les sauvegardes v2 à v7 sont migrées vers la v8. Le bestiaire compte les victoires depuis la version 0.9.9.

La boutique du Camp propose six bonus permanents. La difficulté et la qualité du butin progressent pendant dix cycles. Les titres restent visibles dans le Menu.

## Spécialisations

Au niveau 30, ouvre Talents hors donjon et compare les deux voies du héros. La première sélection est gratuite. Après une heure, tu peux changer de voie contre 2 000 pièces d’or ou 15 gemmes. Confirme pour appliquer ton choix. Chaque personnage a sa propre voie et son propre délai.

Utilise les deux boutons à gauche des compétences ou les touches 6 et 7. La touche 5 lance le nouvel ultime. Le bonus passif de voie complète la passive de classe. Un losange coloré distingue la voie en combat. Le menu Camp permet de réclamer le succès de première spécialisation.

## Donjons légendaires

Dans Monde, ouvre la recherche de donjon. Le héros doit avoir atteint le niveau demandé et le compte local doit avoir vaincu le gardien de la région. Les victoires de la version 0.9.6 comptent.

|Niveau|Gardien requis|Donjon|Boss secret|Objet mythique|
|---|---|---|---|---|
|60|Néris|La nef des noyés|Vésale|Anneau du capitaine|
|75|Brokan|La gueule du four|Mordrac|Cuirasse du magma|
|90|Oryss|L’étoile absente|Nyxar|Serment boréal|

Chaque victoire donne une pièce mythique adaptée au héros, avec six affixes. Prévois six places libres pour les cinq ennemis et le coffre. Le rang détermine la prime en or. À partir du niveau 61, les monstres des régions de l’acte II apparaissent au minimum quatre niveaux sous celui du héros.

## Acte II · Les noms engloutis

Les chapitres 11 à 16 commencent après avoir réclamé le chapitre 10. Après le chapitre 16, parle aux cinq habitants de Port-Aube pour découvrir leur épilogue. Les trois régions sont aussi accessibles librement depuis Monde. Remporte 6 victoires aux Récifs de nacre (niveau 50), 8 à la Forge engloutie (55) ou 10 au Ciel brisé (60) sans quitter la région. La jauge de chasse repart à zéro au changement de zone. Si ton héros meurt, le gardien récupère toute sa vie.

La carte indique la prochaine pièce épique de chaque gardien. Le cycle de trois pièces est sauvegardé. Garde une place libre dans ton inventaire pour éviter la vente automatique. Les points sous les icônes indiquent le numéro de compétence et la couronne désigne l’ultime.

Dans Inventaire, le mannequin et le héros en jeu portent les mêmes pièces. Les garnitures indiquent la rareté. Les mouvements supplémentaires des attaques se désactivent avec les effets visuels.

Les paysages et les sept sceaux de donjon sont dessinés à l’entrée dans la zone ou la salle. Les couleurs et les motifs sont configurables dans `src/data/scenery.json`. Les effets des compétences se désactivent dans les options.

Dans Menu → Options, la qualité Haute active un rendu interne de 1280 × 720, Moyenne de 960 × 540 et Basse de 640 × 360. Auto alterne entre Moyenne et Basse selon la fluidité. Les portraits restent identiques.

Dans Menu, utilisez − et + pour régler la vue. Touchez le pourcentage pour revenir à 100 %. Le réglage est conservé sur cet appareil. Le bouton ⛶ apparaît si le navigateur accepte le plein écran.

Pour voir la fluidité en jeu, cochez **Afficher les FPS** dans Menu → Options ou ajoutez `?fps=1` à l’adresse. Le compteur reste fixe pendant le zoom.

La commande `npm run bench:combat` mesure la durée médiane de 20 pas de simulation avec 50 monstres et 3 compagnons, sans rendu graphique.
Action RPG 2D original jouable sans serveur en français.
[Ouvrir le jeu sur GitHub Pages](https://aymericj3-jpg.github.io/Eternal-Realms-/).

## Étape 3 — progression, butin et équipement

- 15 personnages avec progression individuelle du niveau 1 au niveau 100, réserve commune, or et matériaux.
- XP, 2 points de statistiques et 1 point de talent à chaque niveau, 3 branches propres à chacun des 15 héros (4 talents par branche, 5 rangs).
- 6 raretés, 8 emplacements, prérequis de niveau et de Force/Agilité/Intelligence permanentes. Armes et armures autorisées selon le personnage. Les restrictions sont affichées en rouge avec leur motif.
- 70 % du butin généré est équipable par le héros actif à niveau égal ; les 30 % restants peuvent être vendus ou utilisés avec un autre personnage depuis la réserve commune.
- Affixes pondérés par personnage, 15 sets de trois pièces, 15 armes légendaires uniques ; leurs bonus améliorent la première compétence. La performance du personnage intègre les statistiques d'équipement, les talents et les bonus.
- Inventaire de 160 objets : tri, filtre, comparaison, verrouillage, vente individuelle/vente rapide des communs, meilleur équipement.
- Amélioration jusqu'à +10, enchantement d'un affixe avec coût en or/matériaux, fusion de 3 objets de la même rareté vers la rareté supérieure. Les objets équipés/verrouillés ne peuvent être vendus ou fusionnés.
- Les éléments équipés modifient les formes et couleurs du sprite provisoire (arme, armure, casque, gants, jambes, bottes, bijoux).

### Tester

1. Ouvrir le jeu dans un navigateur. Sur téléphone, privilégier le paysage.
2. Choisir un héros ou reprendre la partie, puis ouvrir **Équipement**. Un kit de départ (arme et torse communs) est ajouté une fois par nouveau héros.
3. **Meilleur équipement** équipe l'ensemble optimal selon le score pondéré du rôle et les bonus de set. Comparer manuellement les objets et voir les raisons d'interdiction.
4. Retour au jeu : joystick tactile ou ZQSD/WASD/flèches. Approcher un ennemi pour l'attaque automatique ; touches 1–5 ou boutons pour les compétences. Le butin est ramassé automatiquement, l'XP et l'or augmentent.
5. Ouvrir de nouveau l'inventaire, vendre, améliorer, enchanter ou sélectionner trois objets de même rareté pour fusionner.
6. Dans **Stats et talents**, dépenser les points obtenus en montant de niveau.
7. Changer de personnage : la progression et les équipements précédents sont conservés. Déséquiper un objet de son ancien personnage avant de le transférer à un autre.
8. Recharger la page et cliquer sur Reprendre. Les sauvegardes v2 à v7 sont migrées vers v8 et les anciennes copies restent dans le navigateur. Export JSON télécharge l'état courant.

L'inventaire et l'écran de progression mettent le combat en pause. Si la réserve atteint 160 objets, le butin excédentaire est automatiquement vendu et signalé dans le dernier butin.

## Développement

```sh
npm ci
npm run dev
npm run lint
npm test
npm run build
```

Données d'équilibrage dans `src/data/` (characters, monsters, balance, progression, equipment, talents). Logique pure dans `src/core/`, sauvegarde dans `src/storage/`, interface d'inventaire séparée dans `src/ui/`.
Les tests vérifient les restrictions de chaque héros, les prérequis, les sets, les ultimes, les migrations, les niveaux, les actions d'inventaire, 30 000 tirages d'objets, 30 000 affixes, et les 1 080 simulations de combat du prototype.

**Limites actuelles :** les salles sont des arènes ouvertes et les compétences des compagnons sont simplifiées. L’échange local se fait via la réserve commune, aucun échange entre joueurs. Les modèles et effets restent provisoires ; l'équilibrage des hauts niveaux et la performance Android devront être évalués avec davantage de contenu. Le jeu reste uniquement solo.

## Expéditions en version 0.4.0

Dans **Monde**, choisis une zone ou rejoins Port-Aube pour recruter tes compagnons préférés. **Auto** pilote les déplacements et compétences, le joystick reprend la priorité. Les cercles rouges annoncent les pièges et frappes de boss. La mini-carte indique héros blanc, alliés verts et ennemis rouges.

Pour un premier essai, active Auto avec un Guerrier, sélectionne Histoire, Normal et Dégâts. Recherche les trois IA puis confirme le groupe. **Groupe** permet de donner des ordres et de régler l’IA. Les sceaux infligent 20 % de PV toutes les quatre secondes de combat. Se déclarer soutien remplace le soigneur IA, privilégier un Prêtre ou un Paladin. La mort du joueur termine la tentative. Le coffre est attribué automatiquement. Dans la tour, choisir entre continuer et sortir à chaque étage.

La réserve commune contient cinq entrées, récupère une entrée toutes les quatre heures et autorise huit départs par journée UTC dont un quotidien. Horloge locale, aucun serveur. Les paramètres du monde, salles, profils, récompenses et phases sont dans src/data/adventure.json. Le format v3 est étendu à la lecture par un champ travel. Les parties antérieures conservent leur rencontre jusqu’au premier voyage.

## Port-Aube et les missions

Dans **Journal**, suis une mission puis touche **Aller sur place**. Le losange indique la destination sur la carte du monde et les cercles dorés signalent les cibles sur la mini-carte. Les objectifs commencent automatiquement. Réclame la récompense pour ouvrir le chapitre suivant. Les vingt-deux chapitres, trois quêtes secondaires, deux quotidiennes et deux hebdomadaires sont communs aux héros. Le héros actif reçoit l’XP. Les missions périodiques et leurs récompenses non réclamées expirent à minuit UTC, le lundi pour les hebdomadaires.

**Journal → Aller à Port-Aube** donne accès aux cinq habitants. Sur la place, touche aussi un personnage pour ouvrir son dialogue. La marchande vend des potions et armes. Le forgeron et l’alchimiste utilisent les matériaux des combats. Le guérisseur restaure les PV en ville et le maître de classe restitue les points de talents. Les gemmes proviennent des missions. Chaque sauvegarde reçoit deux potions au premier chargement de cette version. Une potion rend 40 % des PV maximum, avec huit secondes de recharge en jeu.

Les données sont dans src/data/quests.json. Le stockage v3 est enrichi du journal à la lecture. Les anciennes victoires ne comptent pas rétroactivement.

## Campement — 0.6.0

Dans **Camp**, réclame le cadeau quotidien (minuit UTC, cycle de sept cadeaux sans pénalité en cas d’absence) et les huit succès. Ces récompenses et les familiers sont communs aux héros. Roux est actif au départ. Lune et Givre se débloquent à 12 et 50 victoires. Le butin ordinaire reste automatique. Le familier récupère en plus un matériau tous les trois ou cinq ennemis et augmente les gains d’or ou d’XP des combats et des absences.

En mode Auto, la consommation d’une potion sous 30 % de PV nécessite de cocher l’option dans **Camp**. Elle utilise le stock et le délai habituels.

Après une minute complète d’absence, les gains du dernier héros sont crédités automatiquement au retour, jusqu’à huit heures. Le bilan indique XP, niveaux, or et matériaux. Aucun combat, chapitre ou donjon n’est validé hors ligne. Les paramètres sont dans src/data/camp.json.

La sauvegarde v8 est écrite toutes les 30 secondes, lors des actions importantes et à la mise en arrière-plan. Les copies v2 à v7 restent disponibles. La première migration initialise l’horodatage sans attribuer de gains antérieurs. Utiliser un seul onglet de jeu pour éviter les conflits de sauvegarde. Les données et l’horloge sont locales.

## Étape 7 — options

Sur la sélection ou en jeu, ouvre Options. Le choix de langue recharge la page. Reprends ensuite la partie. Le français reste la langue initiale. La version anglaise couvre les héros, les dialogues, les quêtes et les commandes principales. Certains libellés, notamment les objets et messages de combat, restent en français.

La musique est initialement coupée. Monte le volume puis enregistre. Les effets ont leur propre volume. Les neuf raccourcis correspondent à haut, gauche, bas, droite, puis aux cinq compétences. Les flèches restent disponibles.

En paysage, teste le joystick et les compétences avec deux doigts. Compare Auto et Basse avec `?fps=1`. Auto simplifie les effets sous 42 FPS et rétablit les détails après une remontée durable au-dessus de 55 FPS. Les avertissements des boss restent visibles.

Sur une partie de test uniquement, ajoute `?debug=1&fps=1` et ouvre Options pendant le jeu. Les trois boutons de test changent définitivement la sauvegarde locale.

## Étape 8A — pixel art

Les portraits et le combat partagent public/atlas.png. Pour le reconstruire après un changement de palette ou de personnage, exécuter `node scripts/atlas.mjs` avec Node 22. Les couleurs des zones sont dans src/data/adventure.json. Chaque ligne de 16 cases de 32 pixels correspond à une famille de dessins. Les 15 héros précèdent les 6 ennemis, les 3 boss, les armes, les 6 décors puis les familiers et glyphes.

Pour tester, choisir un héros, rejoindre la Prairie par Monde et alterner marche, attaque et compétence. La troisième attaque des monstres ordinaires prend une pose spéciale sans bonus de dégâts. Tester le cri des boss avec les effets sonores activés. La qualité basse fige le décor.

## Étape 8B — esquive, ambiance et commandes

Au joystick, maintiens la direction et touche Roulade avec le second doigt. Au clavier, utilise Maj. Sans direction, le héros roule horizontalement vers le centre. La roulade parcourt 84 pixels en 0,3 s d’invincibilité, coûte 35 points et se recharge en 2 s. Les compagnons peuvent aussi rouler pour éviter les pièges. Le nombre sur le bouton indique l’endurance restante.

Les touches physiques 1 à 5 fonctionnent sans Maj sur AZERTY avec les raccourcis par défaut. Entrée ou Espace active la compétence qui a le focus. En Auto, seuils de soins, bouclier et repli de 65 %, 80 % et 50 %. Le soutien tient compte des alliés blessés. Une menace à 180 pixels ou moins déclenche les décisions défensives hors soins.

Dans Options, choisis Haute pour observer la météo, le cycle lumineux, les lueurs et le brouillard. Basse désactive météo et éclairage. Les avertissements rouges restent visibles si les effets sont coupés. WebGL utilise les lumières ponctuelles de Phaser, Canvas une simulation par dégradés. Les attaques spéciales partagent des familles d’effets avec des variations de trajectoire et de couleur.

## Interface paysage — 0.8.2

Le bouton Attaque désigne la cible la plus proche et en approche pendant trois secondes au maximum. Le joystick ou la roulade interrompt cette approche. Les frappes automatiques conservent leur cadence habituelle. La mini-carte ouvre Monde. Boutique propose un trajet à Port-Aube hors donjon. Le menu regroupe le camp, le changement de personnage, les options et l’export JSON.

Dans Inventaire, touche une pièce équipée ou un objet de la réserve pour ouvrir sa fiche. Les filtres sont en bas. Les panneaux de gauche et de droite défilent indépendamment en paysage pour accéder aux bonus d’ensemble et à la fusion.

## Raids à 10, 20, 40 et 60

Depuis la mini-carte ou Menu → Monde, touchez Raids. Choisissez un boss ou Les trois souverains pour les affronter simultanément, puis l’effectif, la difficulté et votre rôle. Recherchez les compagnons IA et lancez le raid. Le joueur est compris dans l’effectif. Chaque départ consomme une entrée de donjon. Les raids fonctionnent hors ligne sans matchmaking réseau.

- Le Guetteur cible une ligne, Varkel déclenche une onde autour de lui et l’Ancien vise plusieurs positions.
- Les soins des compagnons sont répartis par escouade de dix. Ouvrez la mini-carte pour consulter l’équipe ou donner un ordre.
- Chaque boss passe en phase 2 à 65 % de PV et en phase 3 à 30 %. Il faut vaincre tous les boss avant de recevoir le coffre final.
- Les tailles, les rôles, la vie et les récompenses se règlent dans src/data/adventure.json.

En raid, le losange doré identifie le Guetteur, le triangle rouge Varkel et le disque turquoise l’Ancien. Le cercle rouge marque la zone dangereuse. Le cercle intérieur se contracte jusqu’à l’impact lorsque les effets sont activés.
