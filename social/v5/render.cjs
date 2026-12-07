/* node social/v5/render.cjs [keep,ring,...] → social/v5/out/<design>.png at 2x, plus 1x jpg previews */
const { chromium } = require('playwright'); const path = require('path');
const SIZES = { keep:[1080,1350], ring:[1920,1080], arrow:[1080,1350], neon:[1080,1080], wide:[2400,800], story:[1080,1920], glass:[1920,1080], mini:[1080,1350] };
(async () => {
  const list = (process.argv[2] || Object.keys(SIZES).join(',')).split(','); const b = await chromium.launch();
  for (const d of list) {
    const [w, h] = SIZES[d]; const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.goto('file://' + path.resolve('social/v5/poster.html') + '?d=' + d); await p.evaluate(() => window.ready);
    await p.screenshot({ path: `social/v5/out/${d}.png` }); await ctx.close(); console.log('done', d);
  }
  await b.close();
})();
