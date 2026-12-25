export const WIDTH=11.2, EDGE=WIDTH/2, STEP=3.60, X_SCALE=WIDTH/9.4;
export const WORLDS=[
{name:"Harbor Cargo",subtitle:"Save the stolen spinach cargo",sky:"#83c9ec",fog:"#b3dcdf",ambient:"#e5ceaa",deck:"#a56838",trim:"#bf763c",metal:"#406071",hazard:"#8a492a",water:"#1a728e",kind:"barrel",boss:"Dock Wrecker"},
{name:"Copper Foundry",subtitle:"Stop the runaway machinery",sky:"#492e33",fog:"#87574d",ambient:"#ffc993",deck:"#745247",trim:"#a84931",metal:"#383c43",hazard:"#ef9730",water:"#a34e26",kind:"gear",boss:"Copper Goliath"},
{name:"Canal Caverns",subtitle:"Navigate the rising tide",sky:"#1b4c60",fog:"#427987",ambient:"#a8ede0",deck:"#75847a",trim:"#99644c",metal:"#345764",hazard:"#57c9ad",water:"#11536e",kind:"crab",boss:"Shell Bruiser"},
{name:"Frost Freight",subtitle:"Cross the frozen shipping decks",sky:"#b2d4e3",fog:"#d4e9ec",ambient:"#c3edff",deck:"#7392a0",trim:"#a7cbcf",metal:"#3d647b",hazard:"#b4e7ff",water:"#3790ab",kind:"ice",boss:"Glacial Giant"},
{name:"Stormyard",subtitle:"Outrun the wind and cranes",sky:"#495f7e",fog:"#8795a2",ambient:"#c0c7d9",deck:"#736c61",trim:"#c8924f",metal:"#344555",hazard:"#e0b84e",water:"#244967",kind:"spark",boss:"Thunder Loader"},
{name:"Midnight Lighthouse",subtitle:"Recover the last cargo",sky:"#182e52",fog:"#3c5770",ambient:"#e1b475",deck:"#493e49",trim:"#b8844a",metal:"#2f3f56",hazard:"#d46567",water:"#16395b",kind:"mine",boss:"The Harbor King"}];
// Authored ladder coordinates and gaps. A space separated list denotes alternating reachable ladder routes.
const SCHEMES=[
  {l:[-3.1,2.9,-1.7,3.3],g:[0,0,-.6,0],haz:[1,2,2,3]},
  {l:[2.8,-2.8,1.6,-3.3],g:[-.2,.2,0,0],haz:[1,1,2,3]},
  {l:[-3.7,1.5,-1.9,3.4,0],g:[0,-1.2,1.5,0,0],haz:[1,2,2,2,3]},
  {l:[0,3.5,-3.2,1.6,-2.6],g:[-2.4,-.4,0,-.8,0],haz:[1,2,3,3,3]},
  {l:[-2.8,2.7,-2.9,2.3,-.6],g:[0,0,0,0,0],haz:[1,1,2,2,0]}
];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function levelFor(index) {
 const world=Math.floor(index/5),stage=index%5,theme=WORLDS[world],scheme=SCHEMES[stage],count=scheme.l.length+3,boss=stage===4;
 const flip=world%2?-1:1;
 // Six independently authored routes, with alternating freight lifts and maintenance ladders.
 const route=[...scheme.l, stage%2? -2.1:2.1, stage%2?2.9:-2.9];
 const ladders=route.map((x,i)=>({x:x*flip*X_SCALE,y0:i*STEP,y1:(i+1)*STEP,kind:(i+stage)%3===1?"ladder":"lift",period:4.8+i%2*.7,offset:i*.63}));
 const floors=[];
 for(let i=0;i<count;i++){
   const gap=scheme.g[i]||0, y=i*STEP;
   // Gaps never intersect a ladder endpoint; floor zero and boss decks remain solid.
   let segments=[[-EDGE,EDGE]];
   if(i>0&&i<count-1&&gap!==0&&!boss){
     const x=gap*flip*X_SCALE,w=(0.78+world*.08)*X_SCALE;
     if(!ladders.filter(l=>l.y0===y||l.y1===y).some(l=>Math.abs(l.x-x)<w+.45)) segments=[[-EDGE,x-w/2],[x+w/2,EDGE]];
   }
   for(const [a,b] of segments) floors.push({a,b,y,level:i});
 }
 const coins=[];
 for(let i=1;i<count;i++){
   for(const x of [-3.8*X_SCALE,0,3.8*X_SCALE]){
     if(floors.some(f=>f.level===i&&x>f.a+.25&&x<f.b-.25)) coins.push({x:x+Math.sin(i*1.4+index)*.18,y:i*STEP+.55,kind:"coin",row:i});
   }
 }
 const spinachRow=Math.max(1,Math.floor(count/2));
 const spinachX=ladders[spinachRow-1].x*.6;
 coins.push({x:spinachX,y:spinachRow*STEP+.65,kind:"spinach",row:spinachRow});
 const manifests=ladders.filter((r,i)=>i===1||i===3||i===ladders.length-2).map(r=>({x:r.x,y:r.y1+.6,kind:"manifest",row:Math.round(r.y1/STEP)}));coins.push(...manifests);
 const springs=stage===2?[{x:-2.9*flip*X_SCALE,row:1}]:stage===3?[{x:2.8*flip*X_SCALE,row:2}]:[];
 const exit={x:boss?3.6*flip*X_SCALE:-ladders.at(-1).x,y:(count-1)*STEP};
 if(Math.abs(exit.x)<.5)exit.x=3.5*flip*X_SCALE;
 return {index,world,stage,theme,boss,count,ladders,floors,coins,springs,exit,hazards:[...scheme.haz,2,stage===4?0:2],requiredCargo:manifests.length,top:(count-1)*STEP,limit:Math.round(190-world*5+stage*8),wind:world===4?0.55:0,slip:world===3,flip};
}
export const TOTAL=WORLDS.length*5;
export function validateLevel(l){
 const errors=[];
 for(const r of l.ladders){if(![r.y0,r.y1].every(y=>l.floors.some(f=>f.y===y&&r.x>f.a+.25&&r.x<f.b-.25)))errors.push("ladder endpoint not supported");}
 if(!l.floors.some(f=>f.y===l.exit.y&&l.exit.x>=f.a&&l.exit.x<=f.b))errors.push("exit unsupported");
 if(l.coins.filter(c=>c.kind==="coin").length<8)errors.push("not enough cargo");
 return errors;
}

// Lift pauses at both floors for boarding, then moves at constant speed.
export function liftY(link,time){
 const t=((time+link.offset)%link.period+link.period)%link.period,d=.7,m=(link.period-2*d)/2;
 if(t<d)return link.y0;if(t<d+m)return link.y0+(link.y1-link.y0)*(t-d)/m;if(t<2*d+m)return link.y1;return link.y1-(link.y1-link.y0)*(t-2*d-m)/m;
}
