// the site's own PG coin, turned in 32 steps, as one sheet for the 2D worlds
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:4200/play/coin-cards.html', { waitUntil: 'domcontentloaded' });
  const out = await p.evaluate(async () => {
    const { makeRibbon } = await import('/src/cards/ribbon.js');
    const r = await makeRibbon({ lux: true });
    const s = (rock) => ({ time: 0, heat: 0, head: 1, px: 0, py: 0, roll: 0, rock, glint: 0, flat: true, spin: 0 });
    const N = 32, cell = 192, sheet = document.createElement('canvas'); sheet.width = cell * 8; sheet.height = cell * 4; const x = sheet.getContext('2d');
    const c = document.createElement('canvas'); c.width = c.height = 768; const cx = c.getContext('2d', { willReadFrequently: true });
    // where is it in the picture, face on
    r.draw(cx, 'dial', s(0), { lux: true }); const d = cx.getImageData(0, 0, 768, 768).data; let x0 = 768, x1 = 0, y0 = 768, y1 = 0; for (let i = 0; i < 768 * 768; i++) if (d[i * 4 + 3] > 128) { const X = i % 768, Y = (i / 768) | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    const R = Math.max(x1 - x0, y1 - y0) / 2, X = (x0 + x1) / 2, Y = (y0 + y1) / 2, k = R * 1.04;
    x.imageSmoothingQuality = 'high';
    for (let i = 0; i < N; i++) { r.draw(cx, 'dial', s(i / N * Math.PI), { lux: true }); x.drawImage(c, X - k, Y - k, k * 2, k * 2, (i % 8) * cell, Math.floor(i / 8) * cell, cell, cell); }
    const big = document.createElement('canvas'); big.width = big.height = 512; const bx = big.getContext('2d'); bx.imageSmoothingQuality = 'high'; r.draw(cx, 'dial', s(0.0), { lux: true }); bx.drawImage(c, X - k, Y - k, k * 2, k * 2, 0, 0, 512, 512);
    return { box: [x0, x1, y0, y1], sheet: sheet.toDataURL('image/png'), big: big.toDataURL('image/png') };
  });
  console.log(out.box);
  fs.writeFileSync(__dirname + '/tumble.png', Buffer.from(out.sheet.split(',')[1], 'base64')); fs.writeFileSync(__dirname + '/coin.png', Buffer.from(out.big.split(',')[1], 'base64'));
  await b.close();
})();
