const { chromium } = require('playwright'); const path = require('path');
const S={jar1:[1400,1120],jar:[1400,1120],ring:[1400,1400],spiral:[900,1700]};
(async()=>{const list=(process.argv[2]||'jar,ring').split(',');const b=await chromium.launch();
for(const a of list){const [w,h]=S[a];const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});const p=await ctx.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+path.resolve('social/v6/assets.html')+'?a='+a);await p.evaluate(()=>window.ready);
await p.screenshot({path:`social/v6/assets/${a}.png`,omitBackground:!a.startsWith('jar')});await ctx.close();console.log('done',a);}
await b.close();})();
