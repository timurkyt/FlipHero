import type { Body } from 'planck';
import { STEP, DAMAGE, FOES, BOSS_TUNNEL, BOSS_KILL, HOUSE_HP, SAVE_TIME, DRAIN_COST,
  WAVES, DEALS, MAX_HP, HEAL, COOLDOWN, decode, path } from './rules';
import { LuckyTable, pos, speed, move, place, HOLES, CHIPS, type Point } from './table';
import { MANUAL_NUDGE, NUDGE_COOLDOWN_SECONDS, type NudgeDirection } from '../game/nudge';

type State = 'ready'|'play'|'pause'|'draft'|'won'|'lost';
export type Enemy = Point & {kind:number,elite:boolean,hp:number,max:number,age:number,lane:number,flash:number,immune:number};
type Ball = {body:Body, tunnel:number, charged:number, stuck:number, trail:Point[], home:Point};
export type Sound = 'launch'|'flip'|'chip'|'hit'|'warp'|'drain'|'heal'|'save'|'lose'|'win'|'nudge'|'pulse';
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const mint='#58ffe0',yellow='#ffdd67',red='#ff8188';
export class Run {
  table=new LuckyTable();
  state:State='ready';
  held=[false,false];
  balls:Ball[]=[];
  enemies:Enemy[]=[];
  texts:(Point&{message:string,color:string,time:number})[]=[];
  rings:(Point&{time:number,color:string,size:number})[]=[];
  levels=[1,1,1,1];
  charges=[0,0];
  lamps=[0,0,0,0];
  luck=0;
  tally=0;
  hero=MAX_HP;
  boss=HOUSE_HP;
  wave=0;
  waveClock=0;
  elapsed=0;
  spawned=0;
  kills=0;
  score=0;
  chain=0;
  chainTime=0;
  blink=0;
  bossFlash=0;
  lastBossHit=0;
  saves=0;
  saver=SAVE_TIME;
  launches=0;

  nudgeDelay=0;
  hitCount=0;

  offers:number[]=[];
  reward=0;
  toast='';
  toastTime=0;
  private offset=0;
  constructor(public playSound:(cue:Sound)=>void=()=>{}){}
  get final(){return this.wave===WAVES.length}
  get list(){return this.final?DEALS[this.boss>330?0:this.boss>165?1:2]:WAVES[this.wave]}
  get remaining(){return this.list.length-this.spawned+this.enemies.length}
  get mult(){return 1+Math.min(25,this.chain)*.1+.2*(this.levels[3]-1+this.tally)}
  get damage(){return DAMAGE+2*(this.levels[3]-1)}
  get waveName(){return this.final?'BOSS':'WAVE '+(this.wave+1)+' / 8'}
  private cue(text:string){this.toast=text;this.toastTime=1.6}
  private text(p:Point,message:string,color=yellow){
    this.texts.push({x:p.x,y:p.y,message,color,time:.77});
  }
  private ring(p:Point,size=68,color=mint){this.rings.push({...p,size,color,time:.27})}
  private addBall(b:Body){
    this.balls.push({body:b,trail:[],tunnel:0,charged:0,stuck:0,home:pos(b)});
  }
  private launch(){
    this.addBall(this.table.spawn(955,1300,0,-[2790,3030,2610,2550][this.launches++%4]));
    this.saver=SAVE_TIME;
    this.playSound('launch');
  }
  start(){
    if(this.state!=='ready')return;
    this.state='play';
    this.launch();
  }
  pause(){
    if(this.state==='pause')this.state='play';
    else if(this.state==='play')this.state='pause';
    this.held=[false,false];
    this.offset=0;
  }
  flip(i:number,active:boolean){
    if(active && this.state==='play'&&!this.held[i])this.playSound('flip');
    this.held[i]=active&&this.state==='play';
  }
  nudge(dir:NudgeDirection){
    if(this.state!=='play'||this.nudgeDelay>0)return;
    const kick=MANUAL_NUDGE[dir];
    for(const {body} of this.balls){
      if(pos(body).x>920)continue;
      const u=speed(body);
      move(body,u.x+kick.vx*2,u.y+kick.vy*1.6);
    }
    this.playSound('nudge');
    this.nudgeDelay=NUDGE_COOLDOWN_SECONDS;
  }
  private clone(b:Ball){
    if(this.balls.length>=3)return false;
    const p=pos(b.body);
    if(p.x>906||p.y<250||p.y>1410)return false;
    const u=speed(b.body);
    this.addBall(this.table.spawn(p.x,p.y,u.x>0?-580:580,Math.min(-600,u.y)));
    this.ring(p,124);
    this.playSound('pulse');
    return true;
  }
  ability(id:number){
    if(this.state!=='play'||this.charges[id]>0)return;
    const available=this.balls.filter(b=>pos(b.body).x<905&&pos(b.body).y>250&&pos(b.body).y<1410);
    if(!available.length){this.cue('WAIT FOR THE BALL');return}
    if(id===1){
      if(!this.clone(available[0])){this.cue('MULTIBALL FULL');return}
    }else{
      for(const b of available){
        const p=pos(b.body);
        const aim=p.x<490?333:672;
        move(b.body,(aim-p.x)*2.1,460);
        this.ring(p,125);
      }
      this.playSound('nudge');
    }
    this.charges[id]=COOLDOWN[id];
  }
  private scoreHit(p:Point,n:number,show=true){
    this.chainTime=2.65;
    this.chain++;
    const value=Math.round(n*this.mult);
    this.score+=value;
    if(show)this.text(p,'+'+value);
  }
  private hurt(n:number,p:Point){
    if(this.state!=='play')return;
    this.hero=Math.max(0,this.hero-n);
    this.blink=.32;
    this.text(p,'−'+n+' HP',red);
    this.playSound('drain');
    if(!this.hero){this.state='lost';this.playSound('lose')}
  }
  private attackHouse(n:number){
    if(!this.final||this.state!=='play')return;
    this.boss=Math.max(0,this.boss-n);
    this.lastBossHit=n;
    this.bossFlash=.42;
    if(!this.boss){this.state='won';this.playSound('win')}
  }
  private hit(e:Enemy,n:number){
    if(e.hp<=0||this.state!=='play')return;
    e.hp=Math.max(0,e.hp-n);
    e.flash=.135;
    e.immune=.22;
    this.playSound('hit');
    this.text({...e,y:e.y-35},'−'+n,'#fff');
    this.ring(e,53,'#fff');
    if(!e.hp){
      this.kills++;
      this.hero=Math.min(MAX_HP,this.hero+2);
      this.scoreHit(e,e.elite?600:300,false);
      this.attackHouse(e.elite?BOSS_KILL*2:BOSS_KILL);
    }
  }
  private zap(p:Point,n:number){
    const target=this.enemies.filter(e=>e.hp>0).sort((a,b)=>dist(p,a)-dist(p,b))[0];
    if(target&&dist(p,target)<560)this.hit(target,n);
  }
  private spawn(code:string) {
    const {kind,hp,elite}=decode(code);
    const lane=[487,281,716,398,599,221,749,510][(this.spawned+this.wave)%8];
    this.enemies.push({...path(kind,lane,0),kind,elite,hp,max:hp,age:0,lane,flash:0,immune:0});
    this.spawned++;
  }
  private updateEnemies(){
    this.waveClock+=STEP;
    const interval=this.final?1.95:2.6-.11*this.wave;
    if(this.final||this.spawned<this.list.length){
      if(this.waveClock>.45+this.spawned*interval)this.spawn(this.list[this.spawned%this.list.length]);
    }
    for(const e of this.enemies){
      if(this.state!=='play')break;
      e.flash-=STEP;
      e.immune-=STEP;
      if(e.hp<=0)continue;
      e.age+=STEP;
      Object.assign(e,path(e.kind,e.lane,e.age));
      if(e.immune<=0)for(const b of this.balls){
        if(dist(e,pos(b.body))>59)continue;
        this.hit(e,this.damage+(b.charged>0?this.levels[2]*3:0));
        break;
      }
      if(e.hp>0&&e.y>=1449){
        e.hp=0;e.flash=0;
        this.hurt(FOES[e.kind].damage,e);
      }
    }
    this.enemies=this.enemies.filter(e=>e.hp>0||e.flash>0);
    if(this.state==='play'&&!this.final&&this.remaining===0){
      this.state='draft';
      this.held=[false,false];
      this.reward=this.wave+1;
      this.offers=[this.wave%4,(this.wave+1)%4,this.hero<MAX_HP&&this.wave%2===1?4:(this.wave+2)%4];
      this.playSound('win');
    }
  }
  choose(index:number){
    const id=this.offers[index];
    if(this.state!=='draft'||id===undefined)return;
    if(id===4)this.hero=Math.min(MAX_HP,this.hero+HEAL);
    else this.levels[id]++;
    this.wave++;this.spawned=this.waveClock=0;
    this.offers=[];this.state='play';
    this.texts=[];this.rings=[];
    this.playSound('heal');
    this.cue(this.final?'BREAK THE HOUSE':this.waveName);
  }
  private updateBall(b:Ball){
    const p=pos(b.body);
    if(p.y>1530||p.y<0||p.x<0||p.x>1024)return false;
    const u=speed(b.body);
    b.tunnel-=STEP;
    b.charged-=STEP;
    if(dist(p,b.home)>68){b.stuck=0;b.home=p}
    else b.stuck+=STEP;
    const cradle=p.y>1190&&this.held[p.x<498?0:1];
    if(b.stuck>1.3&&!cradle){
      if(p.y<310||p.y>1190) {place(b.body,510,118);move(b.body,300,330)}
      else move(b.body,p.x<495?780:-780,-1210);
      b.trail=[];b.stuck=0;
      this.text(p,'RESCUE',mint);
    }
    if(p.x>330&&p.x<696&&p.y>182&&p.y<282){
      const lane=Math.max(0,Math.min(3,Math.floor((p.x-330)/92)));
      if(!(this.luck&(1<<lane))){
        this.luck|=1<<lane;this.tally++;
        this.scoreHit(p,250);
        this.playSound('chip');
        if(this.luck===15){
          this.luck=0;this.cue('LUCK  +12 HP');
          this.hero=Math.min(MAX_HP,this.hero+12);
        }
      }
    }
    if(b.tunnel<=0&&Math.abs(p.y-820)<40){
      const id=HOLES.findIndex(x=>Math.hypot(x-p.x,820-p.y)<39);
      if(id>=0){
        this.lamps[id]=(this.lamps[id]%3)+1;
        this.scoreHit(p,450*this.lamps[id]);
        this.zap(p,12+(this.levels[1]-1)*6);
        this.attackHouse(BOSS_TUNNEL);
        this.ring(p,94,yellow);
        this.playSound('warp');
        const x=HOLES[3-id];
        b.tunnel=.68;b.trail=[];
        place(b.body,x,817);
        move(b.body,x>500?-440:440,-1560);
        this.ring({x,y:817},91,mint);
      }
    }
    if(Math.floor(this.elapsed/STEP)%2===0){
      b.trail.push(pos(b.body));
      if(b.trail.length>9)b.trail.shift();
    }
    return true;
  }
  private tick(){
    this.elapsed+=STEP;
    this.blink-=STEP;this.bossFlash-=STEP;
    this.toastTime-=STEP;
    this.chainTime-=STEP;
    if(this.chainTime<=0)this.chain=0;
    this.nudgeDelay-=STEP;
    this.saver=Math.max(0,this.saver-STEP);
    this.charges=this.charges.map(c=>Math.max(0,c-STEP));
    this.texts=this.texts.filter(t=>(t.time-=STEP)>0);
    this.rings=this.rings.filter(t=>(t.time-=STEP)>0);
    const events=this.table.step(this.held,this.saver>0,this.balls.map(b=>b.body));
    for(const e of events){
      const p=pos(e.body);
      if(e.kind==='chip'){
        this.playSound('chip');
        this.hitCount++;
        this.scoreHit(p,250);
        this.ring({x:CHIPS[e.id][0],y:CHIPS[e.id][1]},103,yellow);
        if(this.hitCount%3===0)this.zap(p,6+(this.levels[0]-1)*4);
        if(this.hitCount%10===0)this.clone(this.balls.find(b=>b.body===e.body)!);
      }else if(e.kind==='sling'){
        this.scoreHit(p,75,false);
        this.playSound('pulse');
        this.balls.find(b=>b.body===e.body)!.charged=3;
        this.ring(p,52,yellow);
      }else if(e.kind==='gate'){
        this.saves++;
        this.playSound('save');this.text(p,'SAVED',mint);
      }
    }
    this.balls=this.balls.filter(b=>{
      if(this.updateBall(b))return true;
      this.table.world.destroyBody(b.body);
      return false;
    });
    if(!this.balls.length&&this.state==='play'){
      this.hurt(DRAIN_COST,{x:495,y:1350});
      if(this.hero)this.launch();
    }
    if(this.state==='play')this.updateEnemies();
  }
  advance(seconds:number){
    if(this.state!=='play')return;
    this.offset+=Math.min(.1,Math.max(0,seconds));
    while(this.offset>=STEP&&this.state==='play'){
      this.offset-=STEP;this.tick();
    }
    if(this.state!=='play')this.offset=0;
  }
}
