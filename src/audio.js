// Original procedural cues and dockside ambience. No recordings or borrowed melodies.
let ac=null, master=null, fx=null, music=null, timer=null, beat=0, mode=0, duck=false;
const seq=[0,3,7,10,5,8,12,10,2,5,9,12,7,10,14,9];
function tone(freq,dur,vol=0.05,type="triangle",bus=fx,delay=0,to=freq){if(!ac||!bus||blocked()||mode===2||(bus===music&&mode!==0)||ac.state!=="running")return;const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,to),t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(bus);track(o,bus);o.start(t);o.stop(t+dur+.02)}
function tick(){if(!ac||ac.state!=="running")return;const s=beat++%16,root=[43,46,41,45][Math.floor(s/4)%4];if(s%2===0)tone(440*2**((root-69)/12),.22,.055,"triangle",music);if(s%4===1||s%4===3)tone(220*2**((seq[s]+3)/12),.14,.019,"sine",music);if(s%4===0)tone(85,.12,.035,"sine",music,0,42);}

const voices=new Map();
let hidden=typeof document!=="undefined"&&document.hidden,blurred=false,nativeInactive=false,pageAway=false,interval=null;
const blocked=()=>hidden||blurred||nativeInactive||pageAway||duck;
function stopVoices(onlyMusic=false){for(const [o,bus] of voices)if(!onlyMusic||bus===music){try{o.stop()}catch{}try{o.disconnect()}catch{}voices.delete(o)}}
function track(o,bus){voices.set(o,bus);o.addEventListener("ended",()=>voices.delete(o),{once:true})}
function refresh(){if(!ac||!master||!music||!fx)return;const mute=blocked()||mode===2;
 master.gain.value=mute?0:1;music.gain.value=mode===0&&!mute?.34:0;fx.gain.value=!mute?.65:0;
 if(mute)stopVoices();else if(mode===1)stopVoices(true);
 if(!mute&&mode===0&&interval===null)interval=setInterval(tick,245);
 else if((mute||mode!==0)&&interval!==null){clearInterval(interval);interval=null}
 if(!mute&&ac.state==="suspended")ac.resume().catch(()=>{});
}
function lifecycle(){if(typeof window==="undefined")return;
 document.addEventListener("visibilitychange",()=>{hidden=document.hidden;refresh()});
 window.addEventListener("blur",()=>{blurred=true;refresh()});
 window.addEventListener("focus",()=>{blurred=false;refresh()});
 window.addEventListener("pagehide",()=>{pageAway=true;refresh()});
 window.addEventListener("pageshow",()=>{pageAway=false;hidden=document.hidden;refresh()});
 window.addEventListener("jawk-app-inactive",()=>{nativeInactive=true;refresh()});
 window.addEventListener("jawk-app-active",()=>{nativeInactive=false;blurred=false;hidden=document.hidden;refresh()});
 document.addEventListener("pause",()=>{nativeInactive=true;refresh()});
 document.addEventListener("resume",()=>{nativeInactive=false;blurred=false;hidden=document.hidden;refresh()});
}
lifecycle();
export function audioStart(){if(blocked())return;if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();music=ac.createGain();fx=ac.createGain();music.connect(master);fx.connect(master);master.connect(ac.destination)}catch{return}}refresh()}
export function audioMode(m){mode=[0,1,2].includes(m)?m:0;refresh()}
export function audioDuck(v){duck=!!v;refresh()}
export const audioStatus=()=>({mode,blocked:blocked(),music:music?.gain.value??0,fx:fx?.gain.value??0,master:master?.gain.value??0,voices:voices.size,timer:interval!==null});
export function cue(kind){if(!ac)return;switch(kind){case "jump":tone(160,.13,.13,"triangle",fx,0,420);break;case "land":tone(85,.08,.035,"sine",fx,0,40);break;case "coin":tone(850,.12,.065,"sine");tone(1320,.16,.055,"triangle",fx,.06);break;case "punch":tone(150,.1,.14,"sawtooth",fx,0,52);break;case "smash":case "bossHit":tone(230,.1,.12,"triangle",fx,0,55);tone(70,.19,.08,"sine");break;case "hurt":tone(260,.2,.08,"triangle",fx,0,95);break;case "spinach":case "bossDown":case "won":for(const [i,f] of [330,440,554,660].entries())tone(f,.25,.07,"triangle",fx,i*.09);break;case "lost":for(const [i,f] of [330,277,196].entries())tone(f,.25,.065,"triangle",fx,i*.11);break;case "manifest":tone(720,.13,.08,"triangle");tone(1000,.12,.07,"triangle",fx,.07);break;case "lift":tone(120,.22,.06,"sine",fx,0,180);break;case "locked":tone(110,.18,.07,"square");break;case "checkpoint":tone(560,.18,.048,"sine");break;case "spring":tone(220,.18,.08,"triangle",fx,0,650);break;}}
