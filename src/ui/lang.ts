import catalog from '../data/en.json';
import { en } from './settings';
const words: Record<string, string> = {
  ...catalog,
  'Choisis ton personnage': 'Choose your hero',
  Reprendre: 'Resume',
  Jouer: 'Play',
  Personnages: 'Heroes',
  Personnage: 'Hero',
  Guerrier: 'Warrior',
  Chevalier: 'Knight',
  Paladin: 'Paladin',
  Chasseur: 'Hunter',
  Arbalétrier: 'Crossbowman',
  Pyromancien: 'Pyromancer',
  Cryomancien: 'Cryomancer',
  Invocateur: 'Summoner',
  Prêtre: 'Priest',
  Moine: 'Monk',
  Nécromancien: 'Necromancer',
  'dégâts mêlée': 'melee damage',
  'dégâts distance': 'ranged damage',
  magie: 'magic',
  soutien: 'support',
  Facile: 'Easy',
  Moyen: 'Medium',
  Difficile: 'Hard',
  Faiblesse: 'Weakness',
  Attaque: 'Attack',
  Portée: 'Range',
  armure: 'armor',
  épée: 'sword',
  arc: 'bow',
  hache: 'axe',
  lourde: 'heavy',
  légère: 'light',
  intermédiaire: 'medium',
  tissu: 'cloth',
  'Niv.': 'Lv.',
  PV: 'HP',
  Victoires: 'Wins',
  Morts: 'Deaths',
  Ultime: 'Ultimate',
  Monde: 'World',
  Équipement: 'Equipment',
  Ville: 'Town',
  Journal: 'Log',
  Groupe: 'Party',
  Étage: 'Floor',
  'Dernier butin': 'Last loot',
  objets: 'items',
  or: 'gold',
  gemmes: 'gems',
  matériaux: 'materials',
  Soin: 'Heal',
  Bouclier: 'Shield',
  Dégâts: 'Damage',
  Prairie: 'Meadow',
  Forêt: 'Forest',
  Désert: 'Desert',
  'Montagne glacée': 'Frozen Mountain',
  'Donjon final': 'Final Dungeon',
  Campement: 'Camp',
  'Cadeau quotidien': 'Daily gift',
  minuit: 'midnight',
  'Gains hors ligne limités à 8 h': 'Offline earnings capped at 8 h',
  Jour: 'Day',
  Recevoir: 'Claim',
  et: 'and',
  Familiers: 'Pets',
  Renard: 'Fox',
  Chouette: 'Owl',
  Lynx: 'Lynx',
  'victoires requises': 'wins required',
  'Actif · Renvoyer': 'Active · Dismiss',
  Accompagner: 'Equip',
  Fermer: 'Close',
  Succès: 'Achievements',
  Réclamer: 'Claim',
  Réclamé: 'Claimed',
  'Récompense reçue': 'Reward collected',
  'Cadeau reçu aujourd’hui': 'Gift already claimed today',
  'Retour au jeu': 'Back to game',
  'Carte du monde': 'World map',
  Téléportation: 'Teleport',
  'Recherche de donjon': 'Dungeon finder',
  Donjon: 'Dungeon',
  Difficulté: 'Difficulty',
  'Mon rôle': 'My role',
  Soutien: 'Support',
  'Niveau de l’IA': 'AI level',
  'Rechercher 3 compagnons IA': 'Find 3 AI companions',
  'Recherche en cours…': 'Searching…',
  Entrer: 'Enter',
  'Retour en ville': 'Return to town',
  Suivre: 'Follow',
  'Abandonner le donjon': 'Leave dungeon',
  Victoire: 'Victory',
  Histoire: 'Story',
  Commerces: 'Shops',
  'Parler à': 'Talk to',
  'En cours': 'In progress',
  Terminées: 'Completed',
  'Aller sur place': 'Travel there',
  Inventaire: 'Inventory',
  Équiper: 'Equip',
  Retirer: 'Remove',
  Vendre: 'Sell',
  'Meilleur équipement': 'Best gear',
  Améliorer: 'Upgrade',
  Enchanter: 'Enchant',
  Fusionner: 'Fuse',
  Apprendre: 'Learn',
  Rang: 'Rank',
  Niveau: 'Level',
  Tous: 'All',
  Trier: 'Sort',
  Retour: 'Back',
  'Mode Auto · boire une potion sous 30 % de PV':
    'Auto · drink a potion below 30% HP',
  '1 matériau tous les': '1 material every',
  ennemis: 'enemies',
};
const pattern = new RegExp(
  '(?<![\\p{L}])(' +
    Object.keys(words)
      .sort((a, b) => b.length - a.length)
      .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('|') +
    ')(?![\\p{L}])',
  'gu',
);
export function tr(s: string) {
  if (!en) return s;
  return words[s] ?? s.replace(pattern, (m) => words[m]);
}
export function localize(root: HTMLElement) {
  if (!en) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode as Text;
    if (
      n.parentElement instanceof HTMLOptionElement &&
      !n.parentElement.hasAttribute('value')
    )
      n.parentElement.value = n.data;
    n.data = tr(n.data);
  }
}
