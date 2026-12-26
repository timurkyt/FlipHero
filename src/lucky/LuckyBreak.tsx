import React, {useEffect, useRef, useState} from 'react';
import Phaser from 'phaser';
import {Pause, Play, Volume2, VolumeX, Maximize, RotateCcw} from 'lucide-react';
import {ArcadeAudio} from '../game/audio';
import {FLIPPER_KEYS,getNudgeDirection} from '../game/nudge';
import {Run, type Sound} from './run';
import {StageArt, W, H} from './art';
import './lucky.css';

type Control = 'main'|'sound'|'pause'|'full';
const BEST='fliphero-lucky-best-v1';
const resources=['table','actors','cabinet'];
async function loadPicture(name:string){
  const image=new Image();
  image.src=document.getElementById('atlas-'+name)?.textContent || '/lucky/'+name+'.png';
  await image.decode();
  return image;
}

export function LuckyBreak(){
  const view=useRef<HTMLDivElement>(null);
  const control=useRef<(action:Control)=>void>(()=>{});
  const [mode,change]=useState('loading');
  const [silent,mute]=useState(false);
  useEffect(()=>{
    const parent=view.current!;
    const audio=new ArcadeAudio();
    mute(audio.isMuted());
    let high=0;
    try{high=Number(localStorage.getItem(BEST))||0}catch{}
    function play(cue:Sound){
      switch(cue){
        case 'launch':audio.playLaunch(.94);break;
        case 'flip':audio.playFlipper(true);break;
        case 'drain':audio.playDrain();break;
        case 'save':audio.playBallSave();break;
        case 'heal':audio.playUpgradePick();break;
        case 'lose':audio.playGameOver();break;
        case 'win':audio.playStageClear();break;
        case 'chip':audio.playBumper('s',s.mult,false);break;
        case 'hit':audio.playBumper('m',s.mult,true);break;
        case 'warp':audio.playWarpEnter();break;
        case 'nudge':audio.playNudge();break;
        case 'pulse':audio.playBoost();break;
      }
    }
    let s=new Run(play), hover=-1, disposed=false, loaded=false, last='';
    let game: Phaser.Game|undefined;
    const pointers=new Map<number,number>();
    const keys=new Set<string>();
    function release(){
      pointers.clear();keys.clear();s.flip(0,false);s.flip(1,false);
    }
    function sync(){
      if(last===s.state)return;
      last=s.state;
      hover=-1;release();
      if((s.state==='won'||s.state==='lost')&&s.score>high){
        high=s.score;
        try{localStorage.setItem(BEST,String(high))}catch{}
      }
      change(s.state);
    }
    function main(){
      if(!loaded)return;
      audio.unlock();
      if(s.state==='won'||s.state==='lost')s=new Run(play);
      if(s.state==='ready')s.start();
      else s.pause();
      sync();
    }
    control.current=action=>{
      if(action==='full'){
        if(document.fullscreenElement)void document.exitFullscreen();
        else document.documentElement.requestFullscreen?.().catch(()=>{});
      }else if(action==='sound'){
        audio.unlock();mute(audio.toggleMute());
      }else if(action==='pause'){
        s.pause();sync();
      }else main();
    };
    function flips(){
      FLIPPER_KEYS.forEach((pair,i)=>s.flip(i,pair.some(k=>keys.has(k))||[...pointers.values()].includes(i)));
    }
    function keyboard(e:KeyboardEvent){
      if(!loaded||e.altKey||e.ctrlKey||e.metaKey)return;
      const k=e.code,dir=getNudgeDirection(k);
      const flipper=FLIPPER_KEYS.some(pair=>pair.some(a=>a===k));
      if(!dir&&!flipper&&!['Enter','Escape','KeyP','Space','KeyS','KeyF','ShiftLeft','ShiftRight','Digit1','Digit2','Digit3'].includes(k))return;
      if(e.target instanceof HTMLButtonElement&&k==='Enter')return;
      e.preventDefault();
      if(e.type==='keyup'){keys.delete(k);flips();return}
      if(e.repeat)return;
      keys.add(k);
      if(k==='Enter')main();
      else if(k==='KeyP'||k==='Escape')control.current('pause');
      else if(k==='KeyS')control.current('sound');
      else if(k==='KeyF')control.current('full');
      else if(s.state==='draft'&&k.startsWith('Digit'))s.choose(Number(k[5])-1);
      else if(k==='Space')s.ability(0);
      else if(k.startsWith('Shift'))s.ability(1);
      else if(dir)s.nudge(dir);
      else if(flipper)flips();
      sync();
    }
    function point(e:PointerEvent){
      const b=parent.getBoundingClientRect();
      return [(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height];
    }
    function cursor(e:PointerEvent){
      const [x,y]=point(e);
      hover=-1;
      if(s.state==='draft'){
        if(x>562&&x<1110&&y>=268&&y<698&&(y-268)%152<126)hover=Math.floor((y-268)/152);
      }else if(x>=31&&x<489&&y>463&&y<605)hover=Math.floor((x-31)/92);
      else if(x>1167&&x<1645&&y>705&&y<902)hover=x>1410?6:5;
      parent.style.cursor=hover!==-1||s.state!=='play'?'pointer':'default';
    }
    function down(e:PointerEvent){
      if(!loaded||e.button!==0)return;
      e.preventDefault();cursor(e);
      if(s.state==='draft'){s.choose(hover);sync();return}
      if(s.state!=='play'){main();return}
      if(hover>=5){s.ability(hover-5);return}
      if(hover>=0)return;
      parent.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,point(e)[0]<831?0:1);flips();
    }
    function up(e:PointerEvent){
      pointers.delete(e.pointerId);flips();
      if(e.pointerType==='touch')hover=-1;
    }
    function blur(){release();if(s.state==='play')s.pause();sync()}
    function hide(){if(document.hidden)blur()}
    function out(){hover=-1}
    const listeners=new AbortController(), options={signal:listeners.signal};
    window.addEventListener('keydown',keyboard,options);
    window.addEventListener('keyup',keyboard,options);
    window.addEventListener('blur',blur,options);
    document.addEventListener('visibilitychange',hide,options);
    parent.addEventListener('pointermove',cursor,options);
    parent.addEventListener('pointerleave',out,options);
    parent.addEventListener('pointerdown',down,options);
    parent.addEventListener('pointerup',up,options);
    parent.addEventListener('pointercancel',up,options);
    parent.addEventListener('lostpointercapture',up,options);
    Promise.all(resources.map(loadPicture)).then(images=>{
      if(disposed)return;
      const art=new StageArt(images[0],images[1],images[2]);
      class Stage extends Phaser.Scene{
        surface!:CanvasRenderingContext2D;
        create(){
          const screen=document.createElement('canvas');
          screen.width=W;screen.height=H;
          this.surface=screen.getContext('2d')!;
          this.textures.addCanvas('lucky',screen);
          this.add.image(0,0,'lucky').setOrigin(0);
          loaded=true;sync();
        }
        update(_now:number,ms:number){
          s.advance(ms/1000);sync();
          art.draw(this.surface,s,hover,high);
        }
      }
      game=new Phaser.Game({type:Phaser.CANVAS,parent,width:W,height:H,
        scene:Stage,input:{keyboard:false,mouse:false,touch:false},
        audio:{noAudio:true},banner:false,backgroundColor:'#001416'});
    }).catch(error=>{console.error(error);if(!disposed)change('error')});
    return ()=>{disposed=true;listeners.abort();game?.destroy(true)};
  },[]);
  const paused=mode==='pause', finished=mode==='won'||mode==='lost';
  function button(action:Control){return (e:React.MouseEvent<HTMLButtonElement>)=>{
    e.currentTarget.blur();control.current(action);
  }}
  return <main className="lucky-game">
    <section>
      <div className="lucky-screen" ref={view} aria-label="Lucky Break pinball playfield"></div>
      {(mode==='loading'||mode==='error')&&<div className="lucky-load">{mode==='error'?'Art could not load. Reload to retry.':'Dealing Lucky Break…'}</div>}
      <nav aria-label="Game controls">
        <span className="lucky-keys"><b>← →</b> Flip <b>A W D</b> Nudge <b>SPACE</b> Magnet <b>SHIFT</b> Clone</span>
        <span className="lucky-touch">Tap either side to flip</span>
        <button onClick={button('main')} disabled={mode==='draft'||mode==='loading'}>
          {finished?<RotateCcw/>:mode==='play'?<Pause/>:<Play/>}
          {finished?'Replay':paused?'Resume':mode==='draft'?'Choose 1–3':mode==='play'?'Pause · P':'Launch'}
        </button>
        <button onClick={button('sound')} aria-label={silent?'Enable sound':'Mute sound'} title="Sound (S)">{silent?<VolumeX/>:<Volume2/>}</button>
        <button onClick={button('full')} aria-label="Fullscreen" title="Fullscreen (F)"><Maximize/></button>
      </nav>
    </section>
  </main>
}
