import { chromium } from "playwright-core";
import {createServer} from "node:http";import {readFile} from "node:fs/promises";import path from "node:path";
const web=path.resolve("web"),server=createServer(async(req,res)=>{try{let p=new URL(req.url,"http://127.0.0.1").pathname;if(p==="/")p="/index.html";const fp=path.resolve(web,"."+p);if(!fp.startsWith(web+"/"))throw 0;const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".glb":"model/gltf-binary",".bin":"application/octet-stream",".webp":"image/webp",".png":"image/png"};res.setHeader("Content-Type",mime[path.extname(fp)]||"application/octet-stream");res.end(await readFile(fp))}catch{res.writeHead(404).end()}});await new Promise(r=>server.listen(0,"127.0.0.1",r));
const url="http://127.0.0.1:"+server.address().port+"/?qa=1",browser=await chromium.launch({executablePath:process.env.CHROME_PATH||path.resolve(".pw/chromium_headless_shell-1194/chrome-linux/headless_shell"),headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const page=await browser.newPage({viewport:{width:430,height:932},deviceScaleFactor:3,hasTouch:true,isMobile:true});let errs=[];page.on("pageerror",e=>errs.push(e.message));page.on("console",e=>{if(e.type()==="error"&&!e.text().includes("favicon"))errs.push(e.text())});
try{
await page.goto(url);await page.waitForFunction(()=>window.__QA?.state==="home",{},{timeout:60000});
for(const [n,i] of [0,5,10,15,20,25,29].entries()){
 await page.evaluate(i=>{window.__QA.freeze(false);window.__QA.start(i)},i);
 // Play the actual first seconds; board the first connector, move or jump.
 await page.keyboard.down("ArrowRight");
 await page.waitForFunction(()=>window.__QA.run.time>0.35,{},{timeout:60000});
 await page.keyboard.up("ArrowRight");await page.keyboard.down("Space");await page.waitForFunction(()=>window.__QA.run.time>0.6,{},{timeout:60000});await page.keyboard.up("Space");
 // Let actual game toast fade; no overlays, menus or test ads in store captures.
 await page.waitForFunction(()=>!document.getElementById("toast").classList.contains("on"),{},{timeout:90000});
 await page.evaluate(()=>window.__QA.freeze(true));await page.screenshot({timeout:90000,path:"store/gameplay-"+String(n+1).padStart(2,"0")+".jpg",type:"jpeg",quality:91});
}
if(errs.length)throw Error(errs.join("\n"));console.log("7 gameplay captures verified.");
}finally{await browser.close();server.close()}
