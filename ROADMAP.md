# Feuille de route

Une étape doit être testée et validée par l'utilisateur avant la suivante.

## Étape 1 — prototype (validée)

Déplacement tactile/clavier, combat automatique, carte, vie, mort, sauvegarde et Pages.

## Étape 2 — quinze personnages (validée)

Guerrier, Chevalier, Berserker, Paladin, Archer, Chasseur, Arbalétrier, Mage, Pyromancien, Cryomancien, Invocateur, Prêtre, Assassin, Moine, Nécromancien. Rôles, stats, ressources, 4 actives, passive, ultime, restrictions d'armes/armures, sélection, six ennemis et test de simulation solo.

## Étape 3 — progression et équipement spécifique (version 0.3.0)

Niveaux 1–60, XP, points de stats, arbre à trois branches par personnage. Cinq raretés, huit emplacements, affixes, sets, inventaire en grille, tri, comparaison, vente et améliorations/enchantement/fusion.

- Vérification allowedWeapons et allowedArmor, restrictions rouges avec motif, niveau et prérequis Force/Agilité/Intelligence.
- Affixes pondérés par personnage, 70 % de butin utilisable / 30 % autres personnages, générateur et tests statistiques.
- Au moins un set et une arme légendaire uniques par personnage, bonus de compétence et apparence d'équipement.
- Meilleur équipement automatique et comparaison.

## Étape 4 — zones libres, donjons, compagnons IA (0.4.0, à tester)

Prairie, Forêt, Désert, Montagne glacée, Donjon final ; ville et téléportation, minimap, jour/nuit.

- Zones libres : réapparitions, niveaux conseillés, tables de monstres/butin/XP, événements aléatoires (élite, coffre, invasion, boss mondial et compte à rebours), bonus/malus XP et auto-combat.
- Donjons d'histoire fixes, procéduraux, quotidiens et infinis : salles, pièges, mini-boss, boss à phases, coffres, difficultés Normal/Difficile/Cauchemar, chrono, note S/A/B/C, réserve d'entrées.
- Dungeon Finder : choix du rôle, groupe de 4 (3 IA identifiées, équipement et niveau ±2), aperçu, recherche simulée 2–5 s ; interface GroupProvider.
- Tank, dégâts et soutien avec décisions séparées du rendu, compétences, esquive et butin sans vol ; commandes suivre, cible, défendre, ultime ; difficulté IA, XP, affinité et recrutement en ville ; récompenses joueur et XP/or compagnons. Tests de composition, décisions et simulations de donjon avec/sans soins.
- Donjons, salles, boss, récompenses et profils en JSON.

## Étape 5 — quêtes, PNJ, économie (0.5.0, à tester)

Ville, marchand, forgeron, alchimiste, guérisseur, maître de classe, dialogues, campagne de 10 chapitres, secondaires et quotidiennes/hebdomadaires, journal, carte, or, gemmes et matériaux, craft/potions/boutique.

## Étape 6 — idle (0.6.0, à tester)

Auto-combat, gains hors ligne plafonnés à 8 h, résumé, connexion quotidienne, succès, familiers, sauvegardes toutes les 30 s, migrations.

## Étape 7 — interface, son, langues (0.7.0, anglais en bêta)

HUD, menus responsives paysage, français/anglais, volume, qualité, touches, audio original ou libre déclaré dans CREDITS, debug.

## Étape 8 — finition visuelle (validation A puis B puis C)

A. Version 0.8.0 en validation — pixel art 16 bits, palettes JSON, crédits/licences libres, atlas, animations personnages/monstres/boss/décor et ombres.
B. Version 0.8.1 en validation — Lumières dynamiques, obscurité, cycle, météo par zone, vignette/bloom, VFX par compétence, pools, secousse/ralenti critique 80 ms, flash, chiffres différenciés, zones boss. Roulade tactile, invincibilité 0,3 s, recharge 2 s, endurance, traînée, esquive IA.
C. Cadres rareté et halos, coffre animé, victoire donjon, transitions et haptique, icônes ; tutoriel JSON rejouable ; qualité Basse/Moyenne/Haute/Auto, daltonisme, taille texte, réduire secousses/flashs, batterie 30 FPS. Compteur, 50 monstres, profils d'écran 5–7 pouces, mémoire, chargement progressif, objectif 60 FPS ordinateur et 30 FPS Android milieu de gamme. Tests et documentation GDD/ROADMAP/CREDITS. Vérifier Pages.

## Étape 9 — spécialisations, prestige, arène (validation A puis B puis C)

A. Spécialisations proposées à la validation dans la version 0.9.8. Les 30 voies, les deux techniques supplémentaires, le changement de voie, les préférences de butin et les compagnons sont intégrés. Voir GDD.md pour les règles.
B. Intégré en 0.9.9. Niveau 60 et boss final : renaissance, confirmation des pertes/gains, conservation exacte des personnages débloqués, succès, bestiaire, objets verrouillés, familiers et monnaie de prestige. Niveau/or/équipement non verrouillé/zones remis à zéro ; Âmes et boutique de bonus permanents, titres/cadres, difficulté et butin croissants avec plafond ; tests de conservation.
C. Intégrée en 0.10.0. Arène IA : 100 profils fictifs locaux, duel temps réel, Elo, 5 ligues, saisons hebdomadaires, 5 entrées journalières et tickets, évolution quotidienne, boutique, ArenaProvider abstrait, simulation à niveau égal (objectif aucun personnage >60 % de victoires). Succès et tutoriel contextuel ; documentation et migrations.

## Futur multijoueur

GameStateProvider, GroupProvider et ArenaProvider abstraits ; serveur Colyseus à développer séparément pour chat, groupes, échanges et classement. Pas de serveur dans cette version.

## Version 0.11.0

Acte III intégré avec les chapitres 17 à 22, trois régions libres, trois gardiens, neuf objets mythiques et les dialogues de fin. Vérification sur appareil Android physique encore à faire.

## Version 0.12.0

Trois expéditions mythiques et leurs escortes, difficulté Cataclysme, capes animées, indicateurs de progression des compétences et filtre d’amélioration de l’équipement. Mesure des images par seconde sur téléphone Android physique à réaliser.

## Version 0.13.0

Guildes locales à compagnons IA, récolte, gravure, montures et événements de zone libre. Le partage de guilde entre appareils reste lié au futur serveur multijoueur.
