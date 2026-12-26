import {Body, Box, Chain, Circle, Edge, Polygon, Vec2, World} from 'planck';
import { STEP } from './rules';
export type Point = {x:number, y:number};
export const PIVOTS = [168,827];
export const REST = 0.368;
export const LENGTH = 246;
export const RADIUS = 21;
export const CHIPS = [[321,400],[662,400],[382,572],[613,572]];
export const HOLES = [228,341,682,793];
export const FLIP_Y = 1340;
const SCALE = 60;
const v = (x:number,y:number) => new Vec2(x/SCALE,y/SCALE);
const xy = ({x,y}:Point) => ({x:x*SCALE,y:y*SCALE});
export const speed = (b:Body)=>xy(b.getLinearVelocity());
export const pos = (b:Body)=>xy(b.getPosition());
export const move = (b:Body,x:number,y:number)=>b.setLinearVelocity(v(x,y));
export const place = (b:Body,x:number,y:number)=>b.setPosition(v(x,y));
export type ContactEvent={kind:string,id:number,body:Body,nx:number,ny:number};
export class LuckyTable {
  world = new World({gravity:v(0,1860),allowSleep:false});
  private walls = this.world.createBody();
  private gate = this.world.createBody();
  private lane = this.world.createBody();
  private events:ContactEvent[]=[];
  private cooldown = new Map<string,number>();
  private clock = 0;
  bats:Body[]=[];
  constructor(){
    const rail=(points:number[][],restitution=.52)=>{
      this.walls.createFixture(Chain(points.map(([x,y])=>v(x,y)),false),{friction:.015,restitution});
    };
    // Elliptical crest joins both vertical rails tangentially.
    const arch = Array.from({length:65},(_,i)=>{
      const a=i*Math.PI/64;
      return [510+478*Math.cos(a),326-266*Math.sin(a)];
    });
    rail([[988,1350],...arch,[32,1185],[46,1231],[77,1266],[180,1312]],.12);
    rail([[903,293],[920,345],[920,1195],[908,1236],[884,1268],[816,1312]]);
    // Shooter return flap only closes once the launch has passed it.
    this.lane.createFixture(Edge(v(900,321),v(988,265)),{restitution:.47});
    this.gate.createFixture(Box(80/SCALE,13/SCALE,v(498,1464),0),
      {restitution:.85,userData:{kind:'gate',id:0}});
    for(const x of [329,417,512,606,696]){
      this.walls.createFixture(Box(9/SCALE,46/SCALE,v(x,235),0),{restitution:.45});
      for(const y of [189,281]) this.walls.createFixture(Circle(v(x,y),10/SCALE),{restitution:.6});
    }
    const poly=(ps:number[][],kind:string,id:number)=>{
      this.walls.createFixture(Polygon(ps.map(([x,y])=>v(x,y))),{
        friction:.04,restitution:.74,userData:{kind,id}});
    };
    poly([[65,265],[218,161],[267,218],[263,318],[124,365]],'guard',0);
    poly([[761,215],[793,171],[880,250],[891,339],[763,316]],'guard',1);
    poly([[128,525],[214,579],[132,632]],'sling',0);
    poly([[831,524],[746,579],[832,632]],'sling',1);
    poly([[129,1018],[276,1205],[125,1205]],'sling',2);
    poly([[847,1018],[720,1205],[854,1205]],'sling',3);
    CHIPS.forEach(([x,y],id)=>this.walls.createFixture(Circle(v(x,y),56/SCALE),
      {restitution:.96,friction:.03,userData:{kind:'chip',id}}));
    // Keep the entire length of each powered bat solid during its swing.
    PIVOTS.forEach((x,id)=>{
      const d=id?-1:1;
      const b=this.world.createKinematicBody({position:v(x,FLIP_Y), angle:d*REST});
      const opts = {friction:.42,restitution:.19,userData:{kind:'bat',id}};
      b.createFixture(Polygon([v(0,-29),v(LENGTH*d,-19),v(LENGTH*d,19),v(0,29)]),opts);
      b.createFixture(Circle(v(0,0),30/SCALE),opts);
      b.createFixture(Circle(v(LENGTH*d,0),19/SCALE),opts);
      this.bats.push(b);
    });
    this.world.on('begin-contact', c=>{
      const a=c.getFixtureA(), b=c.getFixtureB();
      const reverse = a.getBody().isDynamic();
      const body = (reverse?a:b).getBody();
      const tag=(reverse?b:a).getUserData() as {kind:string,id:number}|undefined;
      if(!body.isDynamic() || !tag)return;
      const n=c.getWorldManifold(null)?.normal;
      if(n)this.events.push({...tag,body,nx:n.x*(reverse?-1:1),ny:n.y*(reverse?-1:1)});
    });
  }
  spawn(x=955,y=1300,vx=0,vy=-2940) {
    const body=this.world.createDynamicBody({position:v(x,y),bullet:true,linearDamping:.065});
    body.createFixture(Circle(RADIUS/SCALE),{density:1,friction:.025,restitution:.25,
      filterGroupIndex:-1});
    move(body,vx,vy);
    if(x>920)this.lane.setActive(false);
    return body;
  }
  step(held:boolean[],saved:boolean,balls:Body[]){
    this.clock+=STEP;
    this.gate.setActive(saved);
    if(!this.lane.isActive()&&!balls.some(b=>pos(b).x>920&&pos(b).y>278))this.lane.setActive(true);
    this.bats.forEach((bat,i)=>{
      const target=(i?-1:1)*(held[i]?-.405:REST);
      const rate=held[i]?10.2:5.8;
      bat.setAngularVelocity(Math.min(rate,Math.max(-rate,(target-bat.getAngle())/STEP)));
    });
    this.world.step(STEP,10,5);
    const hits=this.events.filter(e=>{
      const key=e.kind+e.id;
      if((this.cooldown.get(key)??0)>this.clock)return false;
      this.cooldown.set(key,this.clock+.095);
      const u=speed(e.body);
      if(e.kind==='gate')move(e.body,pos(e.body).x>498?-690:690,-815);
      else if(e.kind==='sling'||e.kind==='chip'){
        const kick=e.kind==='chip'?640:830;
        move(e.body,u.x+e.nx*kick,u.y+e.ny*kick);
      }
      return true;
    });
    this.events=[];
    for(const b of balls){
      const u=speed(b), length=Math.hypot(u.x,u.y);
      if(length>3120)move(b,3120*u.x/length,3120*u.y/length);
    }
    return hits;
  }
}
