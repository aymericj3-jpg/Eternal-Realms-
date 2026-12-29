import Phaser from 'phaser';
import {initial,step} from './core/world';
import type {GameState} from './core/GameStateProvider';
class World extends Phaser.Scene {
 state:GameState=initial(); keys!:Phaser.Types.Input.Keyboard.CursorKeys; wasd!:Record<string,Phaser.Input.Keyboard.Key>; g!:Phaser.GameObjects.Graphics; joy: {id:number;x:number;y:number;dx:number;dy:number}|null=null; elapsed=0;
 create(){
  this.keys=this.input.keyboard!.createCursorKeys();
  this.wasd=this.input.keyboard!.addKeys('W,A,S,D,Z,Q') as Record<string,Phaser.Input.Keyboard.Key>;
  try{const raw=localStorage.getItem('eternal-v1');if(raw){const s=JSON.parse(raw) as GameState;if(s.version===1&&s.hero&&s.monster)this.state=s;}}catch{/* Sauvegarde indisponible. */}
  this.g=this.add.graphics();
  this.add.text(12,8,'ETERNAL REALMS · Prototype',{fontSize:'15px',color:'#fff'});
  this.add.text(12,330,'Flèches / ZQSD / joystick',{fontSize:'12px',color:'#fff'});
  this.input.on('pointerdown',(p:Phaser.Input.Pointer)=>{if(p.x<320)this.joy={id:p.id,x:p.x,y:p.y,dx:0,dy:0};});
  this.input.on('pointermove',(p:Phaser.Input.Pointer)=>{if(this.joy?.id===p.id){this.joy.dx=p.x-this.joy.x;this.joy.dy=p.y-this.joy.y;}});
  const release=(p:Phaser.Input.Pointer)=>{if(this.joy?.id===p.id)this.joy=null;};
  this.input.on('pointerup',release);this.input.on('pointerupoutside',release);
  this.add.text(490,8,'Export JSON',{fontSize:'13px',backgroundColor:'#284d38',padding:{x:8,y:5}}).setInteractive().on('pointerdown',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(this.state)],{type:'application/json'}));a.download='eternal-realms.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});
 }
 update(_time:number,delta:number){
  const dt=Math.min(delta/1000,.05),k=this.keys,w=this.wasd;
  let x=Number(k.right.isDown||w.D.isDown)-Number(k.left.isDown||w.A.isDown||w.Q.isDown),y=Number(k.down.isDown||w.S.isDown)-Number(k.up.isDown||w.W.isDown||w.Z.isDown);
  if(this.joy){x=this.joy.dx/35;y=this.joy.dy/35;}
  const prev=this.state;this.state=step(prev,x,y,dt);const {hero:h,monster:m}=this.state;
  for(const [a,b] of [[prev.hero,h],[prev.monster,m]])if(a.hp>b.hp){const t=this.add.text(b.x,b.y-25,String(a.hp-b.hp),{color:'#ffdf70',fontSize:'16px'});this.tweens.add({targets:t,y:b.y-55,alpha:0,duration:650,onComplete:()=>t.destroy()});}
  const g=this.g;g.clear();
  for(let i=0;i<20;i++)for(let j=0;j<12;j++)g.fillStyle((i+j)%2?0x345d36:0x3b673b).fillRect(i*32,j*32,32,32);
  g.fillStyle(0x69c9ff).fillCircle(h.x,h.y,12);if(m.hp>0)g.fillStyle(0xd06b66).fillCircle(m.x,m.y,13);
  for(const [a,max] of [[h,100],[m,45]] as const){if(a.hp<=0)continue;g.fillStyle(0x252525).fillRect(a.x-18,a.y-23,36,5);g.fillStyle(0x78e86c).fillRect(a.x-18,a.y-23,36*Math.max(0,a.hp/max),5);}
  const j=this.joy;const cx=j?.x??55,cy=j?.y??280;g.lineStyle(2,0xffffff,.5).strokeCircle(cx,cy,35);g.fillStyle(0xffffff,.4).fillCircle(cx+(j?Phaser.Math.Clamp(j.dx,-25,25):0),cy+(j?Phaser.Math.Clamp(j.dy,-25,25):0),13);
  this.elapsed+=delta;if(this.elapsed>=30000){this.elapsed=0;try{localStorage.setItem('eternal-v1',JSON.stringify(this.state));}catch{/* Stockage indisponible. */}}
 }
}
new Phaser.Game({type:Phaser.AUTO,parent:'game',width:640,height:360,scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:World,backgroundColor:'#345d36'});
