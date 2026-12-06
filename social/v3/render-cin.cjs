const {chromium}=require('playwright');const path=require('path');
const SZ={rain:[1920,1080],tunnel:[1080,1350]};
(async()=>{const b=await chromium.launch();for(const d of (process.argv[2]||'rain,tunnel').split(',')){const [w,h]=SZ[d];
const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2});const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('C',m.text())});
await p.goto('file://'+path.resolve(__dirname,'cinema.html')+'?d='+d,{waitUntil:'commit',timeout:60000});await p.waitForFunction(()=>window.ready===true,null,{timeout:540000});await p.waitForTimeout(500);
await p.screenshot({path:path.resolve(__dirname,'out/cin-'+d+'.png')});await ctx.close();console.log('done',d);}await b.close()})();
