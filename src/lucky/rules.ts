// Stage 1 Alpha tuning. Time is in seconds, geometry in table-art pixels.
export const STEP = 1 / 180;
export const MAX_HP = 100;
export const HOUSE_HP = 500;
export const SAVE_TIME = 20;
export const DRAIN_COST = 10;
export const DAMAGE = 10;
export const HEAL = 20;
export const BOSS_KILL = 42;
export const BOSS_TUNNEL = 35;
export const COOLDOWN = [16, 22];
export const FOES = [
  { name:'Jack', hp:10, damage:5, seconds:13 },
  { name:'Dice Imp', hp:15, damage:8, seconds:11 },
  { name:'Chip Thief', hp:25, damage:12, seconds:16 },
];
// Capitals are elites. Waves only end when every spawn is resolved.
export const WAVES = ['jjj','jdjj','jjtj','jdjtd','Jjdjtj','dDjjtjd','tTjdJtj','JdtDjTjd'];
export const DEALS = ['jjdjtd','dJtdDt','JtDjTj'];
export const LEVELS = ['Bumpers','Tunnels','Slingshots','Luck'];
export const PRIZES = [
  ['Hot chips','+4 damage on every bumper burst'],
  ['Back door','+6 damage on every tunnel strike'],
  ['Lucky seven','+3 damage per ball hit after a sling'],
  ['High roller','+2 base damage and +0.2× score'],
  ['Second wind','Recover '+HEAL+' HP'],
];
export const MODULES = [
  ['Gravity Well', 'Each new LUCK letter adds 0.2× score.'],
  ['Tesla Coil', 'Every 3rd bumper zaps a nearby foe.'],
  ['Split Core', 'Every tenth bumper hit clones your ball.'],
  ['Scrap Converter', 'Recover 2 HP on an enemy knockout.'],
  ['Overcharge', 'Bumper hits add 150 points before bonuses.'],
];
export const ABILITIES = [
  ['Magnet Pulse', 'Recall balls toward the flippers.'],
  ['Clone Ball', 'Split one ball. Up to three in play.'],
];
export function decode(code:string){
  const kind = 'jdt'.indexOf(code.toLowerCase());
  if(kind<0) throw Error('Unknown enemy '+code);
  const elite = code!==code.toLowerCase();
  return {kind, elite, hp:FOES[kind].hp*(elite?2:1)};
}
export function path(kind:number, lane:number, age:number) {
  const phase = age / 1.6;
  const zig = 1-4*Math.abs(phase-Math.floor(phase)-.5);
  const x = kind===0 ? lane : kind===1 ? 485+(lane-485)*.55+zig*126
    : 486+286*Math.sin(1.48*age+lane/100);
  return {x, y:109+age*1340/FOES[kind].seconds};
}
