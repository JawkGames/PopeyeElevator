import {STEP,EDGE,X_SCALE,TOTAL,levelFor,liftY} from "./levels.js";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), near=(x,y,r)=>Math.abs(x-y)<r;
export const SPEED=5.15,GRAVITY=19.8,JUMP=7.7,SPRING_JUMP=13.2,HERO_HEIGHT=1.92;
export class Run{
 constructor(index,{hearts=3,checkpoint=null}={}) {
 this.l=levelFor(index);this.index=index;this.time=0;this.left=this.l.limit;this.p={x:-3.9*X_SCALE*this.l.flip,y:0,vx:0,vy:0,dir:this.l.flip,ground:true,ladder:null,hearts,maxHearts:hearts,inv:1.2,punch:0,golden:0,combo:0,hurt:0,state:"idle",vs:0};this.status="play";this.score=0;this.collected=0;this.manifests=0;this.lastLocked=-100;this.damage=0;this.reviews=0;this.checkpoint={x:this.p.x,y:0};this.continues=0;this.items=this.l.coins.map(c=>({...c,used:false}));this.foes=[];this.events=[];this.deadReason="";this.spawns=this.l.hazards.map((h,i)=>1.8+i*.65);this.boss=this.l.boss?{x:0,y:this.l.top,hp:4+this.l.world,dir:1,stun:0,attack:1.4,phase:0,defeated:false}:null;this.inputWas={};this.nextId=0;this.springCD=0;if(checkpoint)this.checkpoint={...checkpoint};
 }
 emit(name,data={}){this.events.push({name,...data})}
 floorAt(x,y){return this.l.floors.find(f=>Math.abs(f.y-y)<.03&&x>=f.a-.05&&x<=f.b+.05)}
 hurt(reason){let p=this.p;if(p.inv>0||p.golden>0||this.status!=="play")return;p.hearts--;this.damage++;p.inv=1.55;p.hurt=.24;p.ladder=null;p.vy=4;p.springFlight=false;p.ground=false;this.emit("hurt");if(p.hearts<=0){this.deadReason=reason;this.status="lost";p.state="dead";this.emit("lost")}}
 spawn(row){if(this.foes.length>20)return;let dir=(row+this.index+(this.nextId%2))%2?1:-1;const kind=this.l.theme.kind;this.foes.push({id:this.nextId++,x:dir>0?-EDGE+.25:EDGE-.25,y:row*STEP,row,dir,speed:(1.3+this.l.stage*.23+this.l.world*.14)*(kind==="ice"?1.23:1),kind,age:0,angle:0,hp:1});}
 continueRun(){if(this.status!=="lost"||this.continues>=3)return false;this.continues++;const p=this.p;Object.assign(p,{x:this.checkpoint.x,y:this.checkpoint.y,vx:0,vy:0,hearts:p.maxHearts,inv:2.5,hurt:0,ground:true,ladder:null,state:"idle"});this.left=Math.max(this.left,38);this.foes=this.foes.filter(f=>!near(f.y,p.y,1.1)||!near(f.x,p.x,2.2));this.status="play";return true}
 step(dt,raw={}){
 if(this.status!=="play")return;dt=Math.min(.05,Math.max(0,dt));const p=this.p,l=this.l,edge=(key)=>raw[key]&&!this.inputWas[key];this.events.length=0;this.time+=dt;this.left-=dt;if(this.left<=0){this.left=0;p.hearts=0;this.status="lost";this.deadReason="Time ran out";this.emit("lost");return}
 p.inv=Math.max(0,p.inv-dt);p.golden=Math.max(0,p.golden-dt);p.hurt=Math.max(0,p.hurt-dt);p.punch=Math.max(0,p.punch-dt);this.springCD=Math.max(0,this.springCD-dt);
 const mx=(raw.right?1:0)-(raw.left?1:0),my=(raw.up?1:0)-(raw.down?1:0);if(mx)p.dir=mx;
 let waitLift=false;
 if(!p.ladder&&my&&!mx&&p.ground){const waiting=l.ladders.find(q=>q.kind==="lift"&&near(q.x,p.x,.65)&&near(p.y,my>0?q.y0:q.y1,.08));if(waiting){p.x=waiting.x;p.vx=0;waitLift=true;}}
 if(!p.ladder&&my){const r=l.ladders.find(q=>near(q.x,p.x,.60)&&p.y>=q.y0-.14&&p.y<=q.y1+.14&&(my>0?p.y<q.y1-.09:p.y>q.y0+.09)&&(q.kind==="ladder"||p.ground&&near(liftY(q,this.time),p.y,.16)));if(r){p.ladder=r;p.rideTarget=my>0?r.y1:r.y0;p.x=r.x;p.vx=p.vy=0;p.ground=false;if(r.kind==="lift")this.emit("lift");}}
 if(p.ladder){const r=p.ladder;p.x=r.x;p.vx=p.vy=0;if(r.kind==="lift"){p.y=liftY(r,this.time);p.state="idle";if(near(p.y,p.rideTarget,.025)){p.y=p.rideTarget;p.ladder=null;p.ground=true;}}
 else {p.y=clamp(p.y+my*3.85*dt,r.y0,r.y1);p.state="climb";if((my>0&&near(p.y,r.y1,.01))||(my<0&&near(p.y,r.y0,.01))){p.ladder=null;p.ground=true;}}
 if(edge("jump")){p.ladder=null;p.ground=false;p.vy=JUMP*.8;p.springFlight=false;this.emit("jump");}}
 else {
 const acc=p.ground?(l.slip?9:38):24,want=waitLift?0:mx*SPEED+(p.ground?l.wind:0);
 p.vx+=clamp(want-p.vx,-acc*dt,acc*dt);if(edge("jump")&&p.ground){p.vy=JUMP;p.ground=false;p.springFlight=false;this.emit("jump");}
 if(p.ground&&!this.floorAt(p.x,p.y)){p.ground=false;p.vy=0;}
 const old=p.y;p.x=clamp(p.x+p.vx*dt,-EDGE+.2,EDGE-.2);if(!p.ground){p.vy-=GRAVITY*dt;p.y+=p.vy*dt;
 if(p.vy>0&&!p.springFlight){const ceiling=l.floors.filter(f=>old+HERO_HEIGHT<=f.y-.32&&p.y+HERO_HEIGHT>=f.y-.32&&p.x>=f.a-.05&&p.x<=f.b+.05).sort((a,b)=>a.y-b.y)[0];if(ceiling){p.y=ceiling.y-.32-HERO_HEIGHT;p.vy=0;}}
 if(p.vy<=0){const hit=l.floors.filter(f=>old>=f.y-.03&&p.y<=f.y&&p.x>=f.a-.05&&p.x<=f.b+.05).sort((a,b)=>b.y-a.y)[0];if(hit){p.y=hit.y;p.vy=0;p.ground=true;p.springFlight=false;this.emit("land");}}}else p.vy=0;
 if(p.y<-.7){p.inv=0;this.hurt("Fell into the harbor");if(this.status==="play"){Object.assign(p,{x:this.checkpoint.x,y:this.checkpoint.y,vx:0,vy:0,ground:true,ladder:null});}}
 p.state=p.ground?(Math.abs(p.vx)>.35?"run":"idle"):(p.vy>0?"jump":"fall");
 }
 if(edge("punch")&&p.punch<=0){p.punch=.27;p.combo=p.combo%3+1;this.emit("punch")}
 if(p.punch>0)p.state="punch";if(p.hurt>0)p.state="hurt";p.vs=Math.abs(p.vx);p.dir=p.dir||1;
 for(const sp of l.springs){if(p.ground&&near(p.x,sp.x,.35)&&near(p.y,sp.row*STEP,.08)&&this.springCD<=0){p.ground=false;p.vy=SPRING_JUMP;p.springFlight=true;this.springCD=1;this.emit("spring");}}
 for(const c of this.items){if(c.used||!near(c.x,p.x,.56)||!near(c.y,p.y+.58,.73))continue;c.used=true;if(c.kind==="manifest"){this.manifests++;this.score+=220;this.emit("manifest");}else if(c.kind==="spinach"){p.golden=9;this.emit("spinach")}else{this.collected++;this.score+=100;this.emit("coin");}}
 const row=Math.round(p.y/STEP);if(p.ground&&row>Math.round(this.checkpoint.y/STEP)){this.checkpoint={x:p.x,y:p.y};this.emit("checkpoint")}
 for(let i=0;i<this.spawns.length;i++){const h=l.hazards[i];if(!h)continue;this.spawns[i]-=dt;if(this.spawns[i]<0){this.spawn(i+1);this.spawns[i]=Math.max(1.65,6.4-h*.8-l.world*.23-l.stage*.22)+Math.sin(this.nextId*2)*.3}}
 for(const f of this.foes){f.age+=dt;f.x+=f.dir*f.speed*dt;f.angle+=f.speed*dt*2; if(Math.abs(f.x)>EDGE+.5)f.gone=true; if(f.gone)continue;let dy=p.y-f.y,dx=f.x-p.x;
 const punching=p.punch>0&&Math.sign(dx||p.dir)===p.dir&&Math.abs(dx)<1.38&&Math.abs(dy)<.85;if(punching||(p.golden>0&&Math.abs(dx)<.85&&Math.abs(dy)<1)){f.gone=true;this.score+=160;this.emit("smash");continue}
 if(Math.abs(dx)<.56&&dy>-.25&&dy<.7){this.hurt("Cargo collision");}
 }
 this.foes=this.foes.filter(f=>!f.gone);
 if(this.boss&&!this.boss.defeated){const b=this.boss;b.stun=Math.max(0,b.stun-dt);b.attack-=dt;b.phase+=dt;if(!b.stun){b.x+=b.dir*(1.05+l.world*.1)*dt;if(Math.abs(b.x)>2.9)b.dir=-b.dir;
 if(b.attack<0){this.foes.push({id:this.nextId++,x:b.x,y:b.y,row:l.count-1,dir:Math.sign(p.x-b.x)||1,speed:2.2+l.world*.15,kind:l.theme.kind,age:0,angle:0,hp:1});b.attack=2.5-l.world*.15;}
 }
 const dx=b.x-p.x;if(near(p.y,b.y,.75)&&Math.abs(dx)<1.55){if(p.punch>0&&Math.sign(dx||p.dir)===p.dir&&b.stun<=0){b.hp-=p.golden>0?2:1;b.stun=.55;b.x=clamp(b.x+p.dir*.28,-3.0,3.0);this.score+=320;this.emit("bossHit");if(b.hp<=0){b.defeated=true;this.score+=1000;this.emit("bossDown")}}else if(Math.abs(dx)<.75&&!b.stun)this.hurt("Boss collision");}}
 if((!this.boss||this.boss.defeated)&&near(p.x,l.exit.x,.68)&&near(p.y,l.exit.y,.35)&&p.ground){if(this.manifests>=l.requiredCargo){this.status="won";this.score+=Math.round(this.left)*8;p.state="win";this.emit("won")}else if(this.time-this.lastLocked>2){this.lastLocked=this.time;this.emit("locked");}}
 this.inputWas={...raw};
 }
 stars(){return 1+(this.collected>=Math.ceil(this.items.filter(c=>c.kind==="coin").length*.7)?1:0)+(this.damage<=1&&this.continues===0?1:0)}
}
