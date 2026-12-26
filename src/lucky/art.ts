import { FLIP_Y,LENGTH,PIVOTS,REST,HOLES,pos } from './table';
import {HOUSE_HP,MAX_HP,WAVES,ABILITIES,MODULES,PRIZES,LEVELS} from './rules';
import {Run} from './run';

type G=CanvasRenderingContext2D;
type Picture=HTMLImageElement|HTMLCanvasElement;
export const W=1672,H=940;
const cream='#ffefc9', gold='#ffcf54', mint='#68ffce', dark='#031625', red='#ff7775';
const max=(v:number)=>Math.max(0,Math.min(v,1));
function surface(w:number,h:number){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d')!;
}
function rect(g:G,x:number,y:number,w:number,h:number,color:string){
  g.fillStyle=color;g.fillRect(x,y,w,h);
}
function frame(g:G,x:number,y:number,w:number,h:number,bg:string,line:string,r=11){
  g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.lineTo(x+w,y+r);g.lineTo(x+w,y+h-r);
  g.lineTo(x+w-r,y+h);g.lineTo(x+r,y+h);g.lineTo(x,y+h-r);g.lineTo(x,y+r);g.closePath();
  g.fillStyle=bg;g.fill();g.strokeStyle=line;g.lineWidth=3;g.stroke();
}
function type(g:G,t:string,x:number,y:number,size:number,color=cream,align:CanvasTextAlign='center',width=1600,serif=false){
  g.font=serif?'bold '+size+'px Georgia,serif':'800 '+size+'px Lucky, Impact, sans-serif';
  g.textAlign=align;g.textBaseline='middle';
  g.fillStyle='#010914';g.fillText(t,x+1,y+3,width);
  g.fillStyle=color;g.fillText(t,x,y,width);
}
function circle(g:G,x:number,y:number,r:number,color:string){
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}
function health(g:G,x:number,y:number,w:number,hp:number,total:number,color:string,label:string){
  frame(g,x,y,w,53,'#061722',gold);
  type(g,label,x+16,y+27,28,cream,'left',84);
  const a=x+100,b=w-234;
  rect(g,a,y+15,b,24,'#402334');
  rect(g,a,y+15,b*hp/total,24,color);
  rect(g,a,y+16,b*hp/total,4,'#ffffff5a');
  type(g,hp+' / '+total,x+w-14,y+27,28,cream,'right',112);
}

// The three approved artwork files are texture atlases. Only sample static
// HUD regions. Player stats, contacts, moving bodies and enemies are live.
export class StageArt {
  readonly board=surface(1024,1536);
  readonly shell=surface(W,H);
  readonly actors:HTMLCanvasElement[][]=[];
  readonly bats:HTMLCanvasElement[]=[];
  readonly ball=surface(48,48);
  constructor(private table:Picture,sheet:Picture,private cabinet:Picture){
    const g=this.board;
    g.drawImage(table,0,0);
    // Restore bare felt where the moving chrome ball is painted in the draft.
    g.drawImage(table,402,657,145,116,467,831,145,116);
    this.ball.beginPath();this.ball.arc(24,24,22,0,2*Math.PI);this.ball.clip();
    this.ball.drawImage(table,484,879,49,49,0,0,48,48);
    for(const [i,x] of PIVOTS.entries()){
      const d=i?-1:1;
      const bat=surface(314,80);
      bat.translate(38,40);
      bat.scale(d,1);
      bat.rotate(-d*REST);
      bat.drawImage(table,-x,-FLIP_Y);
      bat.resetTransform();
      bat.globalCompositeOperation='destination-in';
      bat.beginPath();
      bat.arc(38,40,34,Math.PI/2,1.5*Math.PI);
      bat.arc(38+LENGTH,40,24,-Math.PI/2,Math.PI/2);
      bat.closePath();bat.fill();
      this.bats.push(bat.canvas);
    }
    // Move the slingshot bases above the flippers' full swept area.
    for(const x of [93,677])g.drawImage(table,330,650,204,120,x,986,204,303);
    g.drawImage(table,98,982,204,303,98,982,204,250);
    g.drawImage(table,678,982,203,303,678,982,203,250);
    g.save();
    g.beginPath();
    g.moveTo(98,1300);g.lineTo(884,1300);g.lineTo(884,1390);
    g.lineTo(577,1495);g.lineTo(420,1495);g.lineTo(98,1386);g.closePath();g.clip();
    g.drawImage(table,230,648,530,122,0,1290,1024,245);
    g.restore();
    // Two guides leading onto the flipper pivots.
    for(const points of [[[37,1185],[50,1231],[77,1266],[172,1309]],[[920,1195],[908,1236],[884,1268],[816,1312]]]){
      g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
      g.strokeStyle='#301735';g.lineWidth=17;g.stroke();
      g.strokeStyle='#ffd369';g.lineWidth=9;g.stroke();
    }
    for(let row=0;row<3;row++){
      const frames:HTMLCanvasElement[]=[];
      for(let k=0;k<5;k++){
        const w=[300,276,280,290,305][k],a=surface(w,294);
        a.drawImage(sheet,[55,386,685,985,1285][k],[10,311,610][row],w,294,0,0,w,294);
        const pixels=a.getImageData(0,0,w,294),d=pixels.data;
        for(let j=0;j<d.length;j+=4){
          if(d[j]<23&&d[j+1]>22&&d[j+1]<65&&d[j+2]>29&&d[j+2]<76)d[j+3]=0;
        }
        a.putImageData(pixels,0,0);
        frames.push(a.canvas);
      }
      this.actors.push(frames);
    }
    const a=this.shell;
    rect(a,0,0,W,H,'#031e1e');
    // Keep literal graphic slices (logo, tickets and portrait) from the mockup.
    const copy=(x:number,y:number,w:number,h:number)=>a.drawImage(cabinet,x,y,w,h,x,y,w,h);
    copy(0,0,514,216);
    copy(0,414,514,256);
    copy(1154,70,517,81);
    copy(1154,215,517,725);
    for(let i=0;i<4;i++){
      const y=678+i*58;
      frame(a,38,y,443,47,'#031b1d','#edc67c');
      type(a,LEVELS[i].toUpperCase(),60,y+24,29,cream,'left',274,true);
    }
    frame(a,29,295,301,96,'#095ca1','#72caff',17);
    frame(a,341,295,145,96,'#af1533','#ff8980',17);
  }
  private drawTable(g:G,s:Run){
    g.save();g.translate(522,0);g.scale(627/1024,H/1536);
    g.drawImage(this.board.canvas,0,0);
    g.imageSmoothingEnabled=false;
    for(let k=0;k<4;k++){
      if(s.luck&(1<<k)){
        g.shadowBlur=15;g.shadowColor=mint;rect(g,358+96*k,195,19,74,mint);g.shadowBlur=0;
      }
      for(let j=0;j<s.lamps[k];j++)circle(g,HOLES[k],889+34*j,10,gold);
    }
    s.table.bats.forEach((b,i)=>{
      g.save();g.translate(PIVOTS[i],FLIP_Y);g.rotate(b.getAngle());
      g.scale(i?-1:1,1);g.drawImage(this.bats[i],-38,-40);g.restore();
    });
    if(s.saver>0){
      g.drawImage(this.table,414,1444,177,49,414,1444,177,49);
      const low=s.saver<5;
      if(low&&s.saver%.5<.2)rect(g,442,1451,111,32,'#ffb316bb');
      type(g,Math.ceil(s.saver)+'s',498,1412,33,low?gold:mint);
    }else{
      frame(g,432,1447,132,49,'#030612','#9f4f3e');
      type(g,'OPEN',498,1471,29,red);
    }
    for(const e of s.enemies){
      const a=this.actors[e.kind][e.flash>0?4:Math.floor(e.age*6)%4];
      const x=Math.round(e.x),y=Math.round(e.y);
      if(e.elite){
        for(const dy of [58,72]){g.beginPath();g.moveTo(x-13,y-dy);g.lineTo(x,y-dy-9);g.lineTo(x+13,y-dy);g.strokeStyle=gold;g.lineWidth=7;g.stroke()}
        g.shadowColor='#d12cff';g.shadowBlur=13;
        g.drawImage(a,x-49,y-48,98,96);
      }
      g.drawImage(a,x-49,y-48,98,96);
      g.shadowBlur=0;
      if(e.hp<e.max&&e.hp>0){
        rect(g,x-33,y+46,66,8,'#050417');rect(g,x-32,y+47,64*e.hp/e.max,6,e.elite?'#d57cff':red);
      }
    }
    for(const r of s.rings){
      const k=max(r.time/.27);
      g.globalAlpha=k;g.strokeStyle=r.color;g.lineWidth=4;
      g.beginPath();g.arc(r.x,r.y,r.size*(1-.65*k),0,Math.PI*2);g.stroke();
    }
    g.globalAlpha=1;
    if(s.state==='ready')g.drawImage(this.ball.canvas,931,1280);
    for(const b of s.balls){
      const p=pos(b.body);
      const color=b.charged>0?gold:mint;
      g.strokeStyle=color;g.lineCap='round';
      for(let i=1;i<b.trail.length;i++){
        const a=b.trail[i-1],z=b.trail[i];
        g.globalAlpha=i*.105;
        g.lineWidth=i*3.1;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(z.x,z.y);g.stroke();
      }
      g.globalAlpha=1;
      g.shadowBlur=12;g.shadowColor=color;
      g.drawImage(this.ball.canvas,p.x-24,p.y-24);
      g.shadowBlur=0;
    }
    for(const t of s.texts){
      g.globalAlpha=max(t.time*4);
      type(g,t.message,Math.min(861,Math.max(131,t.x)),Math.max(82,t.y-50-110*(.77-t.time)),43,t.color);
    }
    g.globalAlpha=1;
    if(s.toastTime>0&&s.state==='play'){
      g.globalAlpha=max(s.toastTime*2);
      type(g,s.toast,499,1055,40,gold);
    }
    g.restore();
  }
  draw(g:G,s:Run,hover=-1,high=0){
    g.save();g.imageSmoothingEnabled=true;
    g.drawImage(this.shell.canvas,0,0);
    this.drawTable(g,s);
    health(g,31,224,452,s.hero,MAX_HP,s.blink>0?red:mint,'HP');
    type(g,s.score.toLocaleString('en-US'),179,344,66,cream,'center',266,true);
    type(g,'×'+s.mult.toFixed(1),413,343,50,cream,'center',125,true);
    for(let i=0;i<4;i++)
      type(g,'LVL.'+s.levels[i],460,703+58*i,29,gold,'right',120,true);
    frame(g,1190,13,444,47,dark,gold);
    type(g,'STAGE 1   ◆   '+s.waveName,1412,37,29,cream,'center',399,true);
    if(s.final)health(g,1170,155,471,s.boss,HOUSE_HP,s.bossFlash>0?cream:'#ff4254','HP');
    else{
      frame(g,1170,155,471,53,dark,gold);
      type(g,'INVADERS',1187,182,28,cream,'left');
      const count=WAVES[s.wave].length;
      for(let i=0;i<count;i++)circle(g,1362+25*i,182,9,i<s.remaining?mint:'#284350');
      type(g,s.remaining+' / '+count,1626,182,28,cream,'right');
    }
    if(s.bossFlash>0)type(g,'−'+s.lastBossHit,1410,520+s.bossFlash*190,67,gold);
    for(let i=0;i<2;i++){
      if(s.charges[i]>0){
        const x=1172+244*i;
        frame(g,x,711,224,184,'#021624da','#456065');
        type(g,Math.ceil(s.charges[i])+'s',x+112,785,49,cream);
        type(g,i?'CLONE BALL':'MAGNET PULSE',x+112,854,24,mint);
      }
    }
    if(s.blink>0){
      g.strokeStyle='rgba(255,60,74,'+s.blink*2+')';g.lineWidth=20;g.strokeRect(0,0,W,H);
    }
    if(s.state==='ready'){
      frame(g,578,397,509,104,'#03131afb',gold);
      type(g,'ENTER   ◆   LAUNCH',833,429,35,cream,'center',463,true);
      type(g,'Hit invaders before they reach the drain',833,474,24,mint);
    }else if(s.state==='draft'){
      rect(g,521,0,630,H,'#001119cc');
      type(g,'WAVE '+s.reward+' CLEAR',836,140,51,gold,'center',560,true);
      type(g,'CHOOSE ONE   /   '+(s.wave===7?'NEXT UP  ·  THE HOUSE':'NEXT UP  ·  WAVE '+(s.wave+2)),836,209,27,cream);
      s.offers.forEach((id,i)=>{
        const y=268+i*152;
        frame(g,562,y,548,126,i===hover?'#164542':'#062932',i===hover?mint:gold);
        type(g,String(i+1),606,y+61,48,gold);
        type(g,PRIZES[id][0].toUpperCase(),653,y+35,32,cream,'left',426);
        type(g,PRIZES[id][1],653,y+84,23,mint,'left',424);
      });
      type(g,s.wave===7?'KOs and tunnel shots damage The House.':'Select a ticket or press 1, 2 or 3.',836,783,25,cream);
    }else if(s.state!=='play'){
      const pause=s.state==='pause';
      frame(g,544,230,584,473,'#021922fc',gold,21);
      const title=pause?'PAUSED':s.state==='lost'?'BUST':'HOUSE BROKEN';
      type(g,title,836,294,50,gold,'center',543,true);
      const lines=pause?['Left and right arrows or Z and M    •    Flip','A  W  D    •    Nudge     /     Mute with S',
        'Space   •   Magnet       Shift   •   Clone','Clear eight waves. KOs and tunnels hurt','The House in the final encounter.']:
        [s.waveName+'    /    '+s.kills+' KOs',s.score.toLocaleString('en-US')+' POINTS','BEST  '+high.toLocaleString('en-US'),s.state==='won'?'Stage 1 complete':'Intercept enemies before the drain.'];
      lines.forEach((t,i)=>type(g,t,836,376+i*44,26,cream,'center',530));
      type(g,pause?'ENTER   ·   RESUME':'ENTER   ·   PLAY AGAIN',836,632,32,mint);
    }
    if((s.state==='play'||s.state==='ready')&&hover>=0&&hover<=6){
      const [name,desc]=hover<5?MODULES[hover]:ABILITIES[hover-5];
      const x=hover<5?14:1160,y=hover<5?606:567;
      frame(g,x,y,496,121,'#031622fa',mint);
      type(g,name.toUpperCase(),x+248,y+34,28,gold);
      type(g,desc,x+248,y+82,23,cream,'center',465);
    }
    g.restore();
  }
}
