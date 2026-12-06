/* node social/v2/render.cjs [macro,one,...]  → social/v2/out/<design>.png at 2x (4K for the 16:9 ones) */
const { chromium } = require('playwright'); const path = require('path');
const SIZES = { macroA: [1920, 1080], macroB: [1920, 1080], macroC: [1920, 1080], fall: [1920, 1080], fallP: [1080, 1350], ui: [1920, 1080], pct: [1080, 1080], edge: [1080, 1350] };
(async () => {
  const list = (process.argv[2] || Object.keys(SIZES).join(',')).split(','); const b = await chromium.launch();
  for (const d of list) {
    const [w, h] = SIZES[d]; const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.goto('file://' + path.resolve('social/v2/poster.html') + '?d=' + d); await p.evaluate(() => window.ready);
    await p.screenshot({ path: `social/v2/out/${d}.png` }); await ctx.close(); console.log('done', d);
  }
  await b.close();
})();
