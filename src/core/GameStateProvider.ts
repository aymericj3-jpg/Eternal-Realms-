export interface Actor {x:number;y:number;hp:number;cooldown:number;}
export interface GameState {version:1;hero:Actor;monster:Actor;}
// Contrat pour un futur fournisseur réseau.
export interface GameStateProvider {getState():GameState;save(state:GameState):void;}
