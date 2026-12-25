import * as T from "three";
import {Hero} from "./hero.js";
import {uni} from "./clay.js";
import {STEP,EDGE,liftY} from "../sim/levels.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
const col=(v)=>new T.Color(v);
const make=(c,rough=.58,metal=.12,emissive=null)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal,...(emissive?{emissive,emissiveIntensity:.7}:{})});
const geom={box:new RoundedBoxGeometry(1,1,1,2,.065),sphere:new T.SphereGeometry(1,20,14),cyl:new T.CylinderGeometry(1,1,1,20),cone:new T.ConeGeometry(1,1,18),torus:new T.TorusGeometry(1,.085,8,32)};
function part(g,shape,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0){const m=new T.Mesh(geom[shape],mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m}
const box=(...a)=>part(a[0],"box",...a.slice(1)), ball=(...a)=>part(a[0],"sphere",...a.slice(1)), cyl=(...a)=>part(a[0],"cyl",...a.slice(1)), tor=(...a)=>part(a[0],"torus",...a.slice(1));
const dark=make("#1f2d37"),brass=make("#cba55a",.27,.7),light=make("#ffdc84",.24,.28,"#dd912f"),steel=make("#7f9aa5",.42,.55),white=make("#e9eff2"),red=make("#ab413d"),green=make("#278d58",.4,.2),coinMat=make("#f4bc48",.26,.78,"#7a4608"),ink=make("#17232b");
const r=(n)=>{const x=Math.sin(n*13.29+5.7)*14321.1;return x-Math.floor(x)};
const texCache=new Map();
function texture(kind){
 if(texCache.has(kind))return texCache.get(kind);const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d"),im=g.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){let n=r(x+128*y)*.21,grain=kind==="wood"?Math.sin(y*.82+5*Math.sin(x*.026)+.8*Math.sin(x*.23))* .11+Math.sin(y*2.9+Math.sin(x*.08)*3)*.04:kind==="water"?Math.sin(x*.13+Math.sin(y*.17)*3)*.14+Math.sin(y*.33+x*.09)*.10:Math.sin(y*.26+x*.03)*.04;let t=Math.max(0,Math.min(255,Math.round((.79+n+grain)*255)));const i=(y*128+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=t;im.data[i+3]=255;}
 g.putImageData(im,0,0);g.globalAlpha=.19;g.strokeStyle="#1c2531";
 if(kind==="wood"){for(let y=6;y<128;y+=8){g.beginPath();for(let x=0;x<128;x+=4)g.lineTo(x,y+Math.sin(x*.035+y)*1.5);g.stroke();}}
 else if(kind==="metal"){for(let i=0;i<40;i++){let x=r(i*13)*128,y=r(i*17)*128;g.beginPath();g.moveTo(x,y);g.lineTo(x+2+r(i)*12,y+.7);g.stroke();}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(kind==="water")t.repeat.set(14,14);texCache.set(kind,t);return t;
}
function skyDome(g,t){const shader=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{a:{value:col(t.sky)},b:{value:col(t.fog)},h:{value:col(t.ambient)}},vertexShader:"varying vec3 v; void main(){v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec3 v; uniform vec3 a,b,h; void main(){float y=normalize(v).y;float k=smoothstep(-.26,.65,y);vec3 c=mix(b,a,k);float sun=pow(max(dot(normalize(v),normalize(vec3(-.65,.72,-.35))),0.),16.);gl_FragColor=vec4(c+h*sun*.34,1.);}"});const dome=new T.Mesh(new T.SphereGeometry(70,32,20),shader);dome.renderOrder=-2;dome.userData.dispose=true;g.add(dome);return dome;}
function cloudTexture(){if(texCache.has("cloud"))return texCache.get("cloud");const c=document.createElement("canvas");c.width=256;c.height=112;const g=c.getContext("2d");for(let i=0;i<17;i++){let x=34+i*11,y=45+r(i*12)*35,rad=16+r(i*31)*23;let a=g.createRadialGradient(x,y,rad*.17,x,y,rad);a.addColorStop(0,"rgba(250,247,224,.7)");a.addColorStop(1,"rgba(240,246,255,0)");g.fillStyle=a;g.fillRect(x-rad,y-rad,rad*2,rad*2)}const t=new T.CanvasTexture(c);texCache.set("cloud",t);return t;}
function cloud(g,x,y,z,size,opacity){const m=new T.SpriteMaterial({map:cloudTexture(),transparent:true,opacity,depthWrite:false,fog:true});const s=new T.Sprite(m);s.position.set(x,y,z);s.scale.set(size,size*.42,1);g.add(s);}
function batchStatics(root,excluded=new Set()){
 root.updateMatrixWorld(true);const buckets=new Map();
 root.traverse(o=>{if(!o.isMesh||excluded.has(o)||Array.isArray(o.material)||o.material.isShaderMaterial)return;const key=o.material.uuid+"|"+o.geometry.uuid;const row=buckets.get(key)||{material:o.material,geometry:o.geometry,meshes:[],matrices:[]};row.meshes.push(o);row.matrices.push(o.matrixWorld.clone());buckets.set(key,row);});
 for(const {material,geometry,meshes,matrices} of buckets.values()){if(meshes.length<2)continue;const batch=new T.InstancedMesh(geometry,material,meshes.length);for(let i=0;i<meshes.length;i++){batch.setMatrixAt(i,matrices[i]);meshes[i].parent?.remove(meshes[i]);}batch.instanceMatrix.needsUpdate=true;batch.castShadow=true;batch.receiveShadow=true;batch.computeBoundingSphere();root.add(batch);}
}
function ship(g,x,z,theme){const boat=new T.Group();boat.position.set(x,-.22,z);g.add(boat);const hull=make("#5c3b30",.52,.15),deck=make(theme.deck,.72),stripe=make(theme.trim,.4,.25);ball(boat,hull,0,0,0,2.7,.57,.9);box(boat,deck,0,.12,0,4.35,.24,1.35);for(const sign of [-1,1]){box(boat,stripe,0,.35,sign*.7,4.0,.17,.095);for(let i=-2;i<=2;i++)box(boat,steel,i*.75,.48,sign*.7,.07,.5,.09);}box(boat,dark,-.8,.62,0,1.3,.75,1.1);box(boat,trimMat(theme),-.8,1.04,0,1.52,.13,1.25);for(const sign of [-1,1])box(boat,light,-.75,.68,sign*.56,.42,.35,.045);cyl(boat,steel,1.18,1.0,-.04,.06,2.0,.06);box(boat,stripe,1.48,1.83,-.04,.65,.3,.06);tor(boat,red,-.2,.53,.75,.22,.22,.22);tor(boat,white,-.2,.53,.8,.16,.16,.16);return boat;}
const trimMat=t=>make(t.trim,.5,.28);const accentFor=t=>make(t.trim,.25,.7);

function rope(g,x,y,z,h,c){const mat=make(c,.94,.03);cyl(g,mat,x,y,z,.035,h,.035);for(let v=-h/2;v<h/2;v+=.14)tor(g,mat,x,y+v,z,.046,.046,.046,Math.PI/2);}
function rivet(g,x,y,z,mat=brass){ball(g,mat,x,y,z,.053,.053,.035);}
function crate(g,x,y,z,size=1){const group=new T.Group();group.position.set(x,y,z);g.add(group);const wood=make("#a96d3d",.84,.04),darkwood=make("#634233",.86,.06);
box(group,wood,0,0,0,size,size,size);for(const a of [-.44,.44]){box(group,darkwood,0,a*size,.51*size,size,.1*size,.06*size);box(group,darkwood,a*size,0,.51*size,.1*size,size,.06*size);}
box(group,darkwood,0,0,.52*size,.095*size,1.25*size,.07*size,0,0,-.78);for(const a of [-.39,.39])for(const b of [-.39,.39])rivet(group,a*size,b*size,size*.56,steel);return group;}
function cargo(kind,theme){const g=new T.Group(),m=make(theme.hazard,.52,.24),steel2=make(theme.metal,.34,.55);
if(kind==="barrel"){cyl(g,m,0,0,0,.38,.61,.38,Math.PI/2);for(const z of [-.22,.22]){cyl(g,steel2,0,0,z,.405,.075,.405,Math.PI/2);tor(g,steel,0,0,z,.39,.39,.39)}for(let i=0;i<10;i++){let a=i/10*Math.PI*2;box(g,dark,Math.sin(a)*.38,Math.cos(a)*.38,0,.018,.018,.59)}}
else if(kind==="gear"){cyl(g,steel2,0,0,0,.39,.3,.39,Math.PI/2);for(let i=0;i<12;i++){let a=i/12*Math.PI*2;box(g,brass,Math.sin(a)*.39,Math.cos(a)*.39,0,.16,.17,.36,0,0,-a)}cyl(g,dark,0,0,.19,.14,.06,.14,Math.PI/2);cyl(g,brass,0,0,.24,.085,.09,.085,Math.PI/2)}
else if(kind==="crab"){ball(g,m,0,0,0,.42,.24,.29);for(const s of [-1,1]){ball(g,white,.17*s,.20,.19,.1,.13,.09);ball(g,ink,.17*s,.22,.26,.047,.06,.03);ball(g,m,s*.42,.09,.1,.22,.17,.17);for(let i=0;i<3;i++){box(g,steel2,s*(.35+i*.05),-.16,-.16+i*.16,.27,.05,.08,0,0,s*.5)}}}
else if(kind==="ice"){ball(g,m,0,0,0,.39,.39,.39);for(let i=0;i<8;i++){let a=i*Math.PI/4;box(g,white,Math.sin(a)*.28,Math.cos(a)*.28,0,.15,.18,.15,0,0,-a)}}
else if(kind==="spark"){ball(g,dark,0,0,0,.35,.35,.35);for(let i=0;i<9;i++){let a=i*Math.PI*2/9;part(g,"cone",light,Math.sin(a)*.39,Math.cos(a)*.39,0,.1,.25,.1,0,0,-a)}ball(g,light,0,0,.31,.13,.13,.07);}
else{ball(g,steel2,0,0,0,.37,.37,.37);for(let i=0;i<8;i++){let a=i*Math.PI/4;part(g,"cone",m,Math.sin(a)*.37,Math.cos(a)*.37,0,.1,.23,.1,0,0,-a);}ball(g,red,0,0,.32,.13,.13,.07)}
return g;}
function donkeyBoss(theme){const g=new T.Group(),body=make(theme.metal,.43,.35),coat=make(theme.trim,.44,.22),fur=make("#988271",.79,.02),muzzle=make("#e4ceb1",.73),nose=make("#4d3937",.53),boot=make("#25272b",.51,.27);
ball(g,body,0,1.07,0,.62,.75,.43);ball(g,coat,0,1.18,.04,.63,.56,.46);
for(const s of [-1,1]){ball(g,body,s*.67,1.22,0,.27,.34,.29);ball(g,fur,s*.75,.83,.05,.29,.43,.28);ball(g,fur,s*.88,.61,.12,.24,.24,.23);ball(g,boot,s*.28,.35,0,.23,.35,.25);ball(g,boot,s*.29,.15,.10,.26,.14,.39);}
const head=new T.Group();head.position.set(0,1.72,0);g.add(head);ball(head,fur,0,.2,0,.39,.46,.36);ball(head,muzzle,0,-.04,.29,.41,.27,.34);
for(const s of [-1,1]){ball(head,fur,s*.28,.60,-.03,.12,.42,.115,0,0,s*-.23);ball(head,muzzle,s*.28,.64,.05,.064,.29,.055,0,0,s*-.23);ball(head,white,s*.16,.28,.28,.12,.14,.07);ball(head,ink,s*.12,.27,.35,.052,.075,.028);ball(head,nose,s*.15,.02,.55,.079,.06,.032);}
for(const side of [-1,1]){box(head,body,side*.32,.10,.31,.13,.22,.16);rivet(head,side*.35,.10,.43,brass);tor(head,accentFor(theme),side*.17,.27,.34,.125,.125,.125);}
 box(head,body,0,.45,.13,.68,.14,.45);box(head,brass,0,.45,.377,.16,.11,.045);for(const s of [-1,1]){box(g,brass,s*.25,1.18,.44,.12,.22,.045);rivet(g,s*.25,1.18,.47);}
box(g,boot,0,.65,.06,1.00,.13,.57);box(g,brass,0,.65,.37,.29,.18,.09);g.userData.head=head;return g;}
function worldSet(g,l){
 const w=l.world,t=l.theme,h=l.top,iron=make(t.metal,.45,.58),accent=make(t.trim,.34,.42),rock=make(t.deck,.87,.02),glow=make("#ffcd70",.28,.2,"#f67c26");
 if(w===0){
   for(const side of [-1,1]){const x=side*6.2;for(let k=0;k<4;k++){cyl(g,dark,x+k*side*.49,-.17,-1.2,.19,.75,.19);tor(g,brass,x+k*side*.49,.12,-1.2,.19,.19,.19,Math.PI/2);}
   for(let y=1;y<h;y+=4.6){const flag=new T.Group();flag.position.set(side*5.05,y,-1.9);g.add(flag);cyl(flag,brass,0,.12,0,.038,1.3,.038);box(flag,red,side*.29,.63,.0,.57,.30,.05);}}
 }else if(w===1){
   for(const side of [-1,1]){const x=side*6.1;const furnace=new T.Group();furnace.position.set(x,0,-3);g.add(furnace);cyl(furnace,iron,0,1.3,0,.83,2.6,.83);cyl(furnace,accent,0,2.7,0,.41,.65,.41);cyl(furnace,iron,0,h*.48,0,.23,h*.76,.23);for(let y=3;y<h*.95;y+=1.6)tor(furnace,accent,0,y,0,.28,.28,.28,Math.PI/2);box(furnace,glow,0,.91,.79,.82,.55,.10);for(let k=0;k<4;k++)box(furnace,iron,-.32+k*.21,.91,.87,.045,.62,.07);}
   for(let k=0;k<l.count;k++){let y=k*STEP+.13;box(g,iron,0,y,-1.75,9.5,.13,.13);for(const x of [-3.4,3.4]){cyl(g,accent,x,y+.46,-1.79,.13,.94,.13);tor(g,steel,x,y+.88,-1.79,.16,.16,.16,Math.PI/2);}}
 }else if(w===2){
   for(let i=0;i<22;i++){let side=i%2?1:-1,x=side*(5.7+r(i*3)*4),y=r(i*11)*(h+4),z=-4-r(i*9)*4;ball(g,rock,x,y,z,.6+r(i)*1.2,1.1+r(i*2)*1.6,.55+r(i)*1.6,0,0,r(i*8));}
   for(let i=0;i<13;i++){let x=-8+i*1.3;part(g,"cone",rock,x,h+1-r(i*3)*.74,-4.8,.25+r(i)*.55,.9+r(i*17)*1.8,.45,0,0,Math.PI);}
   const coral=make("#efb0a3",.8);for(let k=0;k<13;k++){let x=(k%2?1:-1)*(5+r(k)*2);ball(g,coral,x,.1+r(k)*.7,-2.6,.15,.3+r(k)*.4,.18,0,0,r(k)*.6);}
 }else if(w===3){
   const frost=make("#d8f3fa",.36,.04),icicle=make("#8ac7df",.23,.16);
   for(const f of l.floors){for(let x=f.a+.35;x<f.b-.1;x+=.64){const k=Math.round((x+5)*12)+f.level*31;if(r(k)>.47){ball(g,frost,x,f.y+.08,-.50,.31,.09,.29);part(g,"cone",icicle,x,f.y-.27-r(k)*.15,.75,.067,.24+r(k)*.48,.071,0,0,Math.PI);}}}
   for(let i=0;i<10;i++)ball(g,frost,-8+i*1.8,-.2,-3,.82,.5+r(i)*.7,.7);
 }else if(w===4){
   for(const side of [-1,1]){const x=side*6.4;box(g,iron,x,h*.55,-3.8,.36,h*1.08,.39);for(let y=0;y<h;y+=2.3){box(g,accent,x,y,-3.8,1.35,.19,.35);box(g,iron,x,y+.7,-3.8,.15,1.6,.26,0,0,side*.52);}const lamp=new T.Group();lamp.position.set(x,h+1,-3.8);g.add(lamp);ball(lamp,glow,0,0,0,.28,.23,.29);}
   const lineMat=new T.LineBasicMaterial({color:"#c1d8e8",transparent:true,opacity:.31});let v=[];for(let i=0;i<90;i++){let x=-9+r(i)*18,y=-1+r(i*13)*(h+7),z=-2-r(i*7)*4;v.push(x,y,z,x-.11,y+.44,z);}
   const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(v,3));let rain=new T.LineSegments(geo,lineMat);rain.userData.dispose=true;g.add(rain);
 }else{
   for(const sign of [-1,1]){const x=sign*8.6,z=-8.8;const tower=new T.Group();tower.position.set(x,0,z);g.add(tower);for(let k=0;k<7;k++)cyl(tower,k%2?red:white,0,1.1+k*1.46,0,1.02-k*.07,1.52,1.02-k*.07);cyl(tower,iron,0,11.2,0,1.04,.3,1.04);cyl(tower,glow,0,11.65,0,.67,.75,.67);part(tower,"cone",iron,0,12.38,0,1.02,.65,1.02);}
   const moon=make("#f6e3bb",.6,0,"#dccfa9");ball(g,moon,-14,21,-27,2.4,2.4,2.4);
 }
}
function collectible(kind){const g=new T.Group();if(kind==="manifest"){box(g,red,0,0,0,.32,.42,.085);box(g,white,0,.04,.052,.22,.28,.015);for(let i=0;i<3;i++)box(g,dark,0,.11-i*.075,.065,.13,.016,.015);box(g,brass,0,.22,.04,.33,.055,.10);}else if(kind==="coin"){cyl(g,coinMat,0,0,0,.21,.095,.21,Math.PI/2);tor(g,brass,0,0,.052,.18,.18,.18);box(g,brass,0,0,.058,.036,.25,.022);box(g,brass,0,.055,.06,.15,.025,.02);tor(g,brass,0,.10,.065,.049,.049,.049);}
else{cyl(g,green,0,0,0,.20,.36,.20);for(const y of [-.18,.18])cyl(g,steel,0,y,0,.21,.045,.21);box(g,white,0,0,.188,.23,.16,.03);box(g,green,0,0,.21,.12,.065,.025);}
return g;}
export class StageView{
constructor(canvas){this.canvas=canvas;this.quality=2;this.fpsTime=0;this.fpsFrames=0;this.shot=new URLSearchParams(location.search).has("shot");this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance",preserveDrawingBuffer:true});this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.24;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-6,6,8,-8,.1,100);this.sun=new T.DirectionalLight("#ffe1bb",3.1);this.sun.position.set(-6,18,10);this.sun.castShadow=true;Object.assign(this.sun.shadow.camera,{left:-9,right:9,top:15,bottom:-12,near:.5,far:50});this.sun.shadow.mapSize.set(2048,2048);this.sun.shadow.bias=-.00028;this.sun.shadow.normalBias=.035;this.scene.add(this.sun,this.sun.target,new T.HemisphereLight("#d5effc","#72564c",1.9));this.fill=new T.DirectionalLight("#b9e7ff",1.7);this.fill.position.set(8,9,-5);this.scene.add(this.fill);this.group=new T.Group();this.scene.add(this.group);this.live=new Map();this.pickups=[];this.liftMeshes=[];this.resize();addEventListener("resize",()=>this.resize());}
resize(){const w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight;this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,this.shot?3:[1,1.25,1.65][this.quality]));this.renderer.setSize(w,h,false);const a=w/h,half=5.85;this.camera.left=-half;this.camera.right=half;this.camera.top=half/a;this.camera.bottom=-half/a;if(a>1){this.camera.top=7.3;this.camera.bottom=-7.3;this.camera.left=-7.3*a;this.camera.right=7.3*a;}this.camera.updateProjectionMatrix();}
autoQuality(dt){if(this.shot||!dt||dt>.25)return;this.fpsTime+=dt;this.fpsFrames++;if(this.fpsTime>=2.5){if(this.fpsFrames/this.fpsTime<28&&this.quality>0){this.quality--;this.sun.shadow.mapSize.set(this.quality===2?2048:1024,this.quality===2?2048:1024);this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.resize();}this.fpsTime=0;this.fpsFrames=0;}}
clear(){const mats=new Set(),shared=new Set([dark,brass,light,steel,white,red,green,coinMat,ink]);this.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.dispose)o.geometry?.dispose();if(o.material&&!Array.isArray(o.material)&&!shared.has(o.material))mats.add(o.material);});for(const m of mats)m.dispose();for(const ch of [...this.group.children])this.group.remove(ch);this.live.clear();this.pickups=[];this.liftMeshes=[];this.bossMesh=null;}
build(run,outfit){this.clear();const l=run.l,t=l.theme;this.scene.background=col(t.sky);this.scene.fog=new T.Fog(t.fog,24,60);uni.uFogA.value.set(t.fog);uni.uFogB.value.set(t.sky);uni.uFogD.value.set(34,80,.7);uni.uRim.value.set(t.ambient);uni.uRimPow.value=.6;
 const g=this.group,deck=make(t.deck,.77),trim=make(t.trim,.47,.2),metal=make(t.metal,.43,.5),back=make(t.fog,.88),wet=make(t.water,.27,.28);deck.map=texture(l.world===0?"wood":"metal");trim.map=texture("metal");metal.map=texture("metal");wet.map=texture("water");const water=new T.Mesh(new T.PlaneGeometry(120,120,16,16),wet);water.rotation.x=-Math.PI/2;water.position.y=-.62;water.receiveShadow=true;water.userData.dispose=true;g.add(water);this.water=water;this.sky=skyDome(g,t);for(let i=0;i<11;i++)cloud(g,-22+i*4.5,12+r(i*7)*11,-18-r(i)*17,4+r(i*12)*6,l.world===3?.6:.78);ship(g,-8,-5,t);ship(g,8,-8,t);
 // Industrial scaffolding in depth: beams, braces, bolts, illuminated dock fixtures.
 for(const x of [-EDGE-.37,EDGE+.37]){box(g,metal,x,l.top*.5,-.55,.32,l.top+1.6,.6);box(g,trim,x,l.top*.5,-.18,.15,l.top+1.5,.12);for(let y=0;y<=l.top+.4;y+=STEP){box(g,metal,x,y,-.55,.56,.19,.85);rivet(g,x,y,-.08);rivet(g,x,y-.15,-.08,steel)}}
 // Connected vertical columns and horizontal deck girders only: no floating X braces.
 for(let i=0;i<l.count;i++){const y=i*STEP;box(g,metal,0,y-.27,-1.06,EDGE*2+.74,.40,.35);
  if(i<l.count-1)for(const x of [-EDGE*.85,-EDGE*.28,EDGE*.28,EDGE*.85]){box(g,back,x,y+STEP/2,-2.2,.20,STEP+.06,.30);box(g,metal,x,y+.12,-2.08,.38,.18,.34);box(g,metal,x,y+STEP-.12,-2.08,.38,.18,.34);}}
 const planks=Array.from({length:5},(_,i)=>{const c=deck.clone();c.color.multiplyScalar(.88+i*.055);return c;});for(const f of l.floors){const w=f.b-f.a,mid=(f.a+f.b)/2,n=Math.ceil(w/.53),s=w/n;
 box(g,metal,mid,f.y-.30,.0,w,.34,1.82);for(let i=0;i<n;i++){const x=f.a+(i+.5)*s;const c=planks[(i+f.level)%planks.length];box(g,c,x,f.y-.065,.04,s*.965,.17,1.90);box(g,trim,x,f.y-.17,.98,s*.95,.19,.10);if(i%3===0){rivet(g,x,f.y-.18,1.045);box(g,steel,x,f.y-.023,.80,.07,.024,.07);}}}
 for(const v of l.ladders){let h=v.y1-v.y0;if(v.kind==="lift"){for(const sign of [-1,1]){box(g,metal,v.x+sign*.83,v.y0+h/2,-.46,.14,h+.33,.18);for(let y=v.y0;y<=v.y1+.01;y+=h/2)rivet(g,v.x+sign*.83,y,-.35,brass);}box(g,trim,v.x,v.y1+.35,-.38,1.92,.24,.60);cyl(g,steel,v.x,v.y1+.33,-.07,.17,.10,.17,Math.PI/2);rope(g,v.x,v.y0+h/2,-.44,h,t.trim);
 const lift=new T.Group();lift.position.set(v.x,v.y0,.1);g.add(lift);box(lift,metal,0,-.07,0,1.70,.23,1.72);box(lift,brass,0,-.045,.86,1.70,.12,.11);for(const sign of [-1,1]){box(lift,trim,sign*.79,.97,-.40,.14,1.95,.18);box(lift,steel,sign*.79,1.87,-.05,.16,.14,.90);}box(lift,trim,0,2.00,-.40,1.78,.19,.22);ball(lift,light,0,2.03,-.15,.15,.13,.08);this.liftMeshes.push({v,lift});}
 else{for(const s of [-1,1]){cyl(g,trim,v.x+s*.37,v.y0+h/2,-.15,.052,h+.23,.052);cyl(g,brass,v.x+s*.38,v.y0+h/2,.12,.043,h+.22,.043);}for(let y=v.y0+.24;y<v.y1;y+=.30){cyl(g,steel,v.x,y,.01,.055,.76,.055,0,0,Math.PI/2);}}}
 for(const sp of l.springs){const y=sp.row*STEP;box(g,metal,sp.x,y+.08,.0,.63,.15,.61);for(let a=0;a<4;a++)tor(g,steel,sp.x,y+.14+a*.052,0,.22,.22,.22,Math.PI/2);box(g,red,sp.x,y+.38,0,.59,.12,.55);}
 // The background is a real three dimensional harbor, not a flat sprite.
 for(let k=0;k<10;k++){let x=-17+k*3.85,z=-7-r(k+11)*12,h=2+r(k)*8;box(g,back,x,h/2-.5,z,2.6,h,2.5);box(g,metal,x,h-.44,z,2.84,.17,2.67);for(let yy=.2;yy<h;yy+=1.45)box(g,metal,x,yy,z+1.23,2.65,.06,.13);for(let xx of [-1.17,1.17])box(g,metal,x+xx,h*.5-.5,z+1.24,.12,h,.12);for(let y=1;y<h-.2;y+=1.5){for(let j of [-.75,.75])box(g,l.world>=4?light:metal,x+j,y,z+1.27,.52,.76,.025);}part(g,"cone",metal,x,h-.35,z,1.9,1.0,1.9,0,Math.PI/4);}
 for(const x of [-7.3,7.3]){let cap=l.top*.78;box(g,metal,x,cap*.5,-5.2,.31,cap,.35);box(g,trim,x,cap,-5.2,4.0,.19,.34,0,0,x>0?.26:-.26);rope(g,x+(x>0?-1.6:1.6),cap-1.15,-5.2,2.1,t.trim);crate(g,x+(x>0?-1.6:1.6),cap-2.25,-5.2,.8);}
 for(let i=0;i<l.count;i++){let x=(i%2?EDGE*.9:-EDGE*.9);crate(g,x,i*STEP+.29,-1.0,.52);const lx=x*.9;box(g,metal,lx,i*STEP+1.2,-1.82,.10,.36,.18);ball(g,light,lx,i*STEP+1.02,-1.70,.15,.19,.13);}
 worldSet(g,l);
 const door=new T.Group();door.position.set(l.exit.x,l.exit.y,-.62);g.add(door);box(door,dark,0,1.10,0,1.55,2.2,.25);box(door,trim,0,1.11,.12,1.22,1.96,.12);for(const a of [-.74,.74])box(door,brass,a,1.10,.13,.17,2.20,.30);box(door,brass,0,2.20,.13,1.66,.20,.32);ball(door,green,0,2.42,.12,.18,.18,.17);for(let i=0;i<3;i++)box(door,steel,0,.4+i*.51,.19,1.0,.03,.04);this.door=door;this.doorLamp=door.children.find(o=>o.material===green);
 const exclude=new Set([water,this.sky]);for(const a of this.liftMeshes)a.lift.traverse(o=>exclude.add(o));door.traverse(o=>exclude.add(o));batchStatics(g,exclude);
 for(const c of run.items){const object=collectible(c.kind);object.position.set(c.x,c.y,.35);g.add(object);this.pickups.push(object);}
 this.hero=new Hero(outfit);this.hero.root.scale.setScalar(1.16);g.add(this.hero.root);if(run.boss){this.bossMesh=donkeyBoss(t);this.bossMesh.scale.setScalar(1.1);g.add(this.bossMesh);}
 this.capY=l.top;this.camY=Math.min(l.top*.5,4.9);this.draw(run,0);
}
draw(run,dt){const l=run.l,p=run.p;uni.uTime.value=run.time;this.hero.root.position.set(p.x,p.y,.57);this.hero.update(dt||.016,p,p.state);for(const {v,lift} of this.liftMeshes)lift.position.y=liftY(v,run.time);if(this.doorLamp)this.doorLamp.material=(run.manifests>=l.requiredCargo&&(!run.boss||run.boss.defeated))?green:red;if(this.water?.material.map){this.water.material.map.offset.x=run.time*.026;this.water.material.map.offset.y=run.time*.014;}
 for(let i=0;i<this.pickups.length;i++){const o=this.pickups[i],c=run.items[i];o.visible=!c.used;o.rotation.y=run.time*2.1+i*.3;o.position.y=c.y+.07*Math.sin(run.time*3+i);}
 const ids=new Set();for(const f of run.foes){ids.add(f.id);let o=this.live.get(f.id);if(!o){o=cargo(f.kind,l.theme);this.group.add(o);this.live.set(f.id,o)}o.position.set(f.x,f.y+.38,.62);if(f.kind==="crab"){o.rotation.y=f.dir>0?0:Math.PI;o.position.y+=.06*Math.sin(f.age*13)}else o.rotation.z=-f.angle*f.dir;}
 for(const [id,o] of this.live)if(!ids.has(id)){this.group.remove(o);this.live.delete(id)}
 if(run.boss&&this.bossMesh){const b=run.boss;this.bossMesh.visible=!b.defeated;this.bossMesh.position.set(b.x,b.y,.23);this.bossMesh.rotation.y=.38*b.dir;this.bossMesh.position.y+=.055*Math.sin(run.time*8);this.bossMesh.userData.head.rotation.z=.06*Math.sin(run.time*4);this.bossMesh.scale.setScalar(b.stun?1.05:1.1);}
 const half=this.camera.top;const minY=Math.min(half*.65,l.top*.5),maxY=Math.max(minY,l.top-half*.55+1.9);const want=Math.max(minY,Math.min(maxY,p.y+half*.23));this.camY+= (want-this.camY)*Math.min(1,dt*4+.06);this.camera.position.set(1.7,this.camY+2.2,22);this.camera.lookAt(0,this.camY,0);this.sun.target.position.set(0,this.camY,0);this.sun.position.set(-6,this.camY+15,10);this.sun.target.updateMatrixWorld();this.renderer.render(this.scene,this.camera);}
}
