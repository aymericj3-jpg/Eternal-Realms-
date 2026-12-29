import {damage} from './combat';
import type {GameState} from './GameStateProvider';
import data from '../data/monsters.json';
export const initial=():GameState=>({version:1,hero:{x:320,y:180,hp:100,cooldown:0},monster:{x:520,y:180,hp:45,cooldown:0}});
// Simulation pure : déplacements, poursuite et combat.
export function step(old:GameState,x:number,y:number,dt:number):GameState {
 const s=structuredClone(old), h=s.hero,m=s.monster;
 const n=Math.max(1,Math.hypot(x,y));
 h.x=Math.max(16,Math.min(624,h.x+x/n*145*dt));h.y=Math.max(16,Math.min(344,h.y+y/n*145*dt));
 h.cooldown-=dt;m.cooldown-=dt;
 if(m.hp<=0){if(m.cooldown<=0)s.monster=initial().monster;return s;}
 const dx=h.x-m.x,dy=h.y-m.y,d=Math.hypot(dx,dy);
 if(d>25){m.x+=dx/d*data.slime.speed*dt;m.y+=dy/d*data.slime.speed*dt;}
 if(d<60&&h.cooldown<=0){m.hp-=damage(14,data.slime.defense);h.cooldown=.55;if(m.hp<=0)m.cooldown=3;}
 if(m.hp>0&&d<32&&m.cooldown<=0){h.hp-=damage(data.slime.attack,1);m.cooldown=.8;}
 if(h.hp<=0)return initial();
 return s;
}
