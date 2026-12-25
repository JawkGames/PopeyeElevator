import test from "node:test";import assert from "node:assert/strict";import {Run} from "../src/sim/game.js";import {STEP,TOTAL} from "../src/sim/levels.js";
test("complete campaign with normal damage, hazards, timers and no simulation cheats",()=>{let passes=0,revives=0;for(let i=0;i<TOTAL;i++){const r=new Run(i),dt=1/60,route=r.l.ladders;let idx=0,cool=0,steps=0;
while(r.status!=="won"&&steps++<18000){if(r.status==="lost"){if(!r.continueRun())break;idx=Math.min(route.length,Math.round(r.p.y/STEP));}
 let p=r.p,link=route[idx],target=link?.x??r.l.exit.x;
 if(link&&p.y>=link.y1-.04&&p.ground){idx++;continue}
 if(!link&&r.boss&&!r.boss.defeated)target=r.boss.x-.8;
 let dx=target-p.x,move=Math.abs(dx)>.27,dir=Math.sign(dx||p.dir),up=!!link&&!move;
 let foe=r.foes.some(f=>Math.abs(f.y-p.y)<.8&&Math.abs(f.x-p.x)<1.35&&Math.sign(f.x-p.x)===p.dir),boss=r.boss&&!r.boss.defeated&&Math.abs(r.boss.y-p.y)<.8&&Math.abs(r.boss.x-p.x)<1.3&&Math.sign(r.boss.x-p.x)===p.dir;
 if(!move&&boss===false&&!link&&r.boss&&!r.boss.defeated){move=true;dir=Math.sign(r.boss.x-p.x)||1;}
 const jump=move&&p.ground&&!r.floorAt(p.x+dir*.5,p.y)&&cool<=0;
 r.step(dt,{right:move&&dir>0,left:move&&dir<0,up,jump,punch:(foe||boss)&&p.punch<=0&&steps%2===0});cool=jump?30:Math.max(0,cool-1);}
 assert.equal(r.status,"won","stage "+(i+1));assert.equal(r.manifests,r.l.requiredCargo);assert.ok(r.continues<=1);passes++;revives+=r.continues;}
 console.log("Natural campaign cleared:",passes,"stages,",revives,"reward-continuations");
});
