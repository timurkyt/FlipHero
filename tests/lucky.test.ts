import {describe, it, expect} from 'vitest';
import {LuckyTable, move, pos, place, speed} from '../src/lucky/table';
import {Run} from '../src/lucky/run';
import {STEP, decode, path, FOES, WAVES} from '../src/lucky/rules';

function start(){
  const game=new Run();
  game.start();
  return game;
}
function frames(game:Run,count:number){
  for(let i=0;i<count;i++)game.advance(1/60);
}

describe('Lucky Break machine',()=>{
  it.each([2550,2610,2790,3030])('clears the shooter and reaches the lower field at %i',force=>{
    const table=new LuckyTable();
    const ball=table.spawn(955,1300,0,-force);
    let arch=false,lower=false;
    for(let i=0;i<6/STEP;i++){
      table.step([false,false],true,[ball]);
      const {x,y}=pos(ball);
      if(y<180&&x<700)arch=true;
      if(arch&&y>920&&x<920){lower=true;break}
    }
    expect(lower).toBe(true);
  });
  it('flips a fast downward shot back up with either bat',()=>{
    for(const left of [true,false]){
      const table=new LuckyTable();
      const ball=table.spawn(left?338:657,1260,0,1100);
      for(let n=0;n<12;n++)table.step([left,!left],false,[ball]);
      expect(speed(ball).y).toBeLessThan(-500);
    }
  });
  it('saves before the timer, charges HP afterward and relaunches',()=>{
    const s=start(), b=s.balls[0].body;
    place(b,498,1395);move(b,0,900);
    frames(s,7);
    expect(s.saves).toBe(1);
    expect(s.hero).toBe(100);
    s.saver=.01;
    place(b,498,1395);move(b,0,900);
    frames(s,10);
    expect(s.hero).toBe(90);
    expect(s.launches).toBe(2);
    expect(s.saver).toBeGreaterThan(19);
  });
  it('sends a ball to the opposite suit and respects the tunnel lockout',()=>{
    const s=start(), b=s.balls[0].body;
    place(b,228,820);move(b,0,0);s.advance(STEP);
    expect(pos(b).x).toBeCloseTo(793);
    frames(s,5);
    expect(s.lamps).toEqual([1,0,0,0]);
  });
  it('distinguishes multiball drains, respects cooldowns and freezes while paused',()=>{
    const s=start(), b=s.balls[0].body;
    place(b,500,680);move(b,300,330);
    s.ability(1);s.ability(1);
    expect(s.balls.length).toBe(2);
    s.ability(0);
    expect(speed(b).y).toBeCloseTo(460);
    s.pause();const before=pos(b);frames(s,120);
    expect(pos(b)).toEqual(before);expect(s.elapsed).toBe(0);
    s.pause();place(b,499,1540);move(b,0,0);frames(s,1);
    expect(s.hero).toBe(100);expect(s.balls.length).toBe(1);
  });
});

describe('Lucky Break invaders',()=>{
  it('retains the three movement patterns and doubles only elite health',()=>{
    for(const code of 'jdt'){
      const base=decode(code),elite=decode(code.toUpperCase());
      expect(elite.kind).toBe(base.kind);
      expect(elite.hp).toBe(2*base.hp);
      expect(path(base.kind,410,FOES[base.kind].seconds).y).toBeCloseTo(1449);
    }
    expect(path(0,413,3).x).toBe(413);
    expect(path(1,490,0).x).toBeCloseTo(path(1,490,1.6).x);
    expect(path(1,490,.8).x-path(1,490,0).x).toBeGreaterThan(220);
    expect(Math.abs(path(2,628,1).x-path(2,628,3).x)).toBeGreaterThan(540);
  });
  it('shows a damage number and hit pose without immediately hitting twice',()=>{
    const s=start();frames(s,30);
    const e=s.enemies[0], b=s.balls[0].body;
    e.hp=20;e.max=20;e.age=6;
    const {x,y}=path(0,e.lane,e.age);
    place(b,x,y);move(b,0,0);frames(s,5);
    expect(e.hp).toBe(10);expect(e.flash).toBeGreaterThan(0);
    expect(s.texts.some(t=>t.message==='−10')).toBe(true);
  });
  it('charges player HP exactly once at the bottom, even with drain protection',()=>{
    const s=start();frames(s,31);s.enemies[0].age=12.999;
    frames(s,8);expect(s.hero).toBe(95);expect(s.enemies).toHaveLength(0);
  });
  it('drafts once, then damages the off-table boss through a suit shot',()=>{
    const s=start();s.wave=WAVES.length-1;s.spawned=s.list.length;
    frames(s,1);expect(s.state).toBe('draft');
    const before=s.elapsed;frames(s,20);expect(s.elapsed).toBe(before);
    s.choose(0);s.choose(0);
    expect(s.levels).toEqual([1,1,1,2]);expect(s.final).toBe(true);
    const b=s.balls[0].body;
    place(b,793,820);move(b,0,0);frames(s,1);
    expect(s.boss).toBe(465);
  });
  it.each([false,true])('runs the physics to an ending with flippers = %s',flip=>{
    const s=start();
    let drafts=0;
    for(let i=0;i<60*230;i++){
      if(s.state==='draft'){
        drafts++;s.choose(s.hero<69?2:0);
      }
      if(s.state!=='play')break;
      if(flip){s.flip(0,i%37<9);s.flip(1,i%37<9)}
      s.advance(1/60);
    }
    expect(s.state).toBe(flip?'won':'lost');
    if(flip){expect(drafts).toBe(8);expect(s.boss).toBe(0)}
    else expect(s.hero).toBe(0);
  },20000);
});
