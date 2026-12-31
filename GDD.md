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
