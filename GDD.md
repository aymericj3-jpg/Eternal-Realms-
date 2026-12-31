# Eternal Realms — Spécialisations

## Objectif

Au niveau 30, le joueur peut renforcer une manière de jouer sans perdre ses attaques habituelles. Le Mage, par exemple, peut devenir Archimage pour frapper plusieurs ennemis ou Sorcier noir pour empoisonner une cible et lui voler de la vie.

## Choisir une voie

Le panneau Talents compare les bonus, les compétences, leur coût, leur recharge et le butin favorisé. Le joueur confirme son choix hors expédition. La première sélection est gratuite. Chaque sélection entraîne une heure de recharge, calculée depuis l’horloge locale. Les changements suivants coûtent 2 000 pièces d’or ou 15 gemmes.

## Combat et butin

Chaque voie ajoute 15 points à une caractéristique et un bonus passif. Les quatre techniques de classe restent sur 1 à 4. La nouvelle forme de l’ultime utilise la touche 5 et la jauge de rage. Les deux autres techniques utilisent les touches 6 et 7. Le mode Auto peut les sélectionner. Un insigne coloré accompagne le héros.

Sur un tirage utilisable sans emplacement imposé, la voie favorise son emplacement dans 35 % des cas avant le tirage ordinaire. Le poids de son affixe est triplé. Les restrictions de classe, les armes légendaires et les pièces de gardiens restent prioritaires.

Les compagnons recrutés à partir du niveau 30 reçoivent une voie selon leur position dans le groupe. Ils conservent leur rôle. Les tanks ajustent la durée de protection ou le bouclier, les soutiens leur seuil de soin et les combattants leurs techniques offensives.

## Sauvegarde

La version 5 mémorise la voie et la date du prochain changement par personnage. Les cinq anciennes recharges sont conservées et les deux nouvelles démarrent à zéro. La copie locale précédente est conservée. Les paramètres se trouvent dans src/data/progression.json et le catalogue des voies dans src/data/specializations.json.

## Renaissance — 0.9.9

Hors expédition, un héros vivant de niveau 60 ou plus peut relancer le monde après la victoire contre L’Ancien en zone 4. Le seuil de chasse évite une attente aléatoire. La victoire est partagée entre les héros du cycle.

Le fichier `src/data/prestige.json` fixe le gain de 12 Âmes, augmenté de 1 par tranche de quatre niveaux au-delà de 60, de 1 par paire de chapitres réclamés et de 2 par gardien distinct vaincu. Chaque cycle ajoute 5 % aux PV et à l’attaque des adversaires et transfère 2 points de probabilité du commun au rare sur les tirages libres, jusqu’au dixième cycle.

Tous les héros repartent au niveau 1, sans or, équipement porté, talents ni spécialisation. Les objets verrouillés reviennent au sac. Les chapitres et trophées sont effacés. Les succès, records, bestiaire, familiers, liens, monnaies hors or, matériaux, potions, autres missions et limites quotidiennes persistent. Les bonus achetés concernent tous les héros actuels et futurs. Le gain hors ligne et sa durée s’améliorent séparément.

## Arène locale — 0.10.0

ArenaProvider fournit 100 profils IA. Chaque jour UTC, le niveau et le score des profils évoluent. Les cinq voisins de chaque côté du joueur peuvent être défiés. Le classement et les médailles persistent après renaissance. Aucun échange avec un serveur.

Le duel horizontal emploie la règle de placement des compagnons. La portée et la cadence dépendent du héros. Les dégâts sont calibrés séparément des expéditions. La technique et l’ultime utilisent les noms du héros et des effets de dégâts normalisés pour l’Arène. La garde réduit les dégâts de 75 % pendant 1,2 seconde. La résolution simultanée se fait par pas de 100 ms. Après 45 secondes, les PV restants départagent les combattants. Un abandon vaut une défaite. Une partie sauvegardée en cours reprend par le menu Arène.

Le coefficient Elo vaut 36. Une victoire donne 12 médailles, un nul 6, une défaite 3. La fin de saison hebdomadaire crédite une seule prime pour une semaine jouée, puis rapproche la cote du joueur à mi-chemin de 1 000. Les seuils de ligue, prix et coefficients sont dans `src/data/arena.json`. La simulation automatique oppose chaque héros aux quatorze autres sur vingt graines par paire.

## Acte III · Le phare à rebours — 0.11.0

Six chapitres prolongent le repas de Lise. Le joueur retrouve les fragments d’une lentille qui répète le signal d’Élio. Le chapitre 22 ouvre cinq dialogues à Port-Aube. La condition de renaissance reste inchangée.

Les trois régions libres reprennent les créatures des actes précédents. Les gardiens ont trois phases avec des seuils à 65 % et 30 % des PV. Chaque phase ajoute une paire de racines, allonge les diagonales ou augmente le nombre de directions balayées par le phare. Les centres des attaques sont fixés au lancement. Le mode Auto examine seize directions de fuite contre ces trois gardiens. Les neuf récompenses mythiques suivent une rotation persistante par gardien et leurs bonus sont définis dans src/data/adventure.json.

## Expéditions mythiques — 0.12.0

Les trois donjons de l’acte III ont chacun trois salles. Deux vagues de trois ennemis précèdent le duel contre le gardien et son escorte. Les notes S exigent respectivement 20, 22 et 24 secondes au maximum. Chaque coffre contient une relique propre au donjon. Les prérequis, salles, pièges, récompenses et paramètres de Cataclysme sont dans src/data/adventure.json.

Cataclysme est disponible dans les donjons et les raids. Les multiplicateurs de puissance et de récompense sont de 2,1 et 3,25. La marque inflige 18 % des PV maximaux si le joueur reste dans le cercle, avant absorption par le bouclier. Le bonus de quatre gemmes est versé une seule fois par coffre.

## Guildes et exploration — 0.13.0

Les guildes utilisent les favoris de l’auberge. La renommée augmente de 25 par victoire avec au moins une recrue et de 20 par contribution de deux unités de chaque ressource. Tous les 50 points, le rang progresse jusqu’à six. Chaque rang donne aux recrues 2 % supplémentaires de PV et d’attaque lors de la formation du groupe.

Chaque métier débute au niveau 1 et gagne un niveau par cinq récoltes jusqu’à 5. Les recharges sont partagées entre les régions. Les étoiles donnent cinq unités de la ressource associée. La Floraison lunaire donne aussi deux potions, la Pluie de météores deux gemmes et l’Éveil des bosquets 120 pièces d’or. Les cycles utilisent l’horloge de jeu. Les trois montures augmentent la vitesse de 20 %, 32 % et 45 %. Les paramètres se trouvent dans src/data/guild.json.

La sauvegarde v8 conserve les anciens profils et favoris. La renaissance garde la guilde, les métiers, les stocks, les montures et les gravures des objets verrouillés. Elle recale les délais de récolte sur le début du nouveau cycle.
