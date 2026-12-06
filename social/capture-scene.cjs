/* Captures the real preloader's jar scene (no HUD, no vignette) as a high-resolution PNG, plus the numbers needed to
   place things on it. The site's own code is not touched: for this one capture the engine's "light mode" limits are
   lifted in the response, so the canvas renders at full 4x.
   Run:  npm run build && npx vite preview --port 4173   then   node social/capture-scene.cjs */
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 4 });
  const p = await ctx.newPage();
  await p.route('**/engine-*.js', async (route) => {
    const res = await route.fetch(); let t = await res.text();
    t = t.replace('6e6', '9e9').replace('1.7e6', '4e7').replace(/\?1\.5:2\b/, '?4:4').replace('1.2e6', '4e7');
    await route.fulfill({ response: res, body: t });
  });
  await p.addInitScript(() => { const s = document.createElement('style'); s.textContent = '.pre__vig,.pre__hud,.pre__tap{display:none!important}'; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(s)); });
  await p.goto('http://localhost:4173/?preloader');
  await p.waitForFunction(() => document.querySelector('[data-pre=num]')?.textContent === '100', null, { timeout: 30000 });
  await p.waitForTimeout(+process.env.WAIT || 450);
  const m = await p.evaluate(() => { const j = document.querySelector('.pre__jar').getBoundingClientRect(); return { jarLeft: j.left, jarTop: j.top, S: j.width / 700 }; });
  const X0 = 20, Y0 = 120, SW = 660, SHH = 400;                         // stage-space window that is kept
  const clip = { x: m.jarLeft + X0 * m.S, y: m.jarTop + Y0 * m.S, width: SW * m.S, height: SHH * m.S };
  await p.screenshot({ path: 'social/assets/jar-scene.png', clip });
  fs.writeFileSync('social/assets/jar-scene.json', JSON.stringify({ X0, Y0, SW, SHH, pxPerStage: m.S * 4 }, null, 1));
  console.log(m, clip);
  await b.close();
})();
