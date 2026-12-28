/* Takes the pictures of the Coin Cards that the grid shows, from the cards themselves:

       npm run build && npx vite preview --port 4199 &
       node scripts/coin-card-stills.mjs [card ids]

   and then build again. Run it whenever a card changes. It needs Playwright, which is
   not one of the site's own dependencies. The random numbers and the clock are fixed,
   so the same card always gives the same picture. */
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { CARDS } from '../src/data/coinCards.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = new URL('../src/arch/assets/cards/', import.meta.url);
const SITE = process.env.SITE || 'http://localhost:4199';
const only = process.argv.slice(2);

/* seconds after a card opens: the moment its picture is of */
const MOMENT = { 'find-me': 1.3, 'call-it': 3, 'excuse-me': 3.4, 'arch-title': 4, 'off-the-edge': 3, 'reeded-edge': 3, 'two-posters': 4, 'coin-window': 5, 'turn-chart': 1.5, struck: 5.2, quiet: 1.9, 'through-the-panel': 3.4, 'a-minute-lands': 1 };

const fixed = () => {
    let s = 12345;
    Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const asked = new Map();
    let id = 0, now = 1000;
    window.requestAnimationFrame = (f) => { asked.set(++id, f); return id; };
    window.cancelAnimationFrame = (n) => asked.delete(n);
    window.run = (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; const all = [...asked.values()]; asked.clear(); all.forEach((f) => f(now)); } };
};

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const card of CARDS.filter((c) => !only.length || only.includes(c.id))) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: card === CARDS[0] ? 2 : 1 });      // the first is shown twice as wide
    if (card.jar) {
        const left = 60 - (Date.now() / 1000) % 60;       /* its first coin falls at once unless the minute is nearly over */
        if (left < 12) await page.waitForTimeout(left * 1000 + 300);
    } else await page.addInitScript(fixed);
    await page.goto(`${SITE}/play/coin-cards#${card.id}`);
    await page.addStyleTag({ content: '.card__time { display: none !important; } .card__small, .card__jar { animation: none !important; }' });
    await page.waitForSelector('.opened .card.is-in');
    if (card.jar) await page.waitForTimeout(MOMENT[card.id] * 1000);
    else await page.evaluate((s) => { document.getAnimations().forEach((a) => a.finish()); window.run(Math.round(s * 60)); }, MOMENT[card.id]);
    const png = await page.locator('.opened .card').screenshot();
    const wide = card === CARDS[0] ? 2400 : 1200;
    const webp = await page.evaluate(async ([src, wide]) => {
        const img = new Image(); img.src = src; await img.decode();
        const c = document.createElement('canvas'); c.width = wide; c.height = wide * 9 / 16;
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
        return c.toDataURL('image/webp', wide > 1200 ? 0.78 : 0.86).split(',')[1];
    }, [`data:image/png;base64,${png.toString('base64')}`, wide]);
    await writeFile(new URL(`${card.id}.webp`, OUT), Buffer.from(webp, 'base64'));
    process.stdout.write(`${card.id}.webp  ${Math.round(webp.length * 0.75 / 1024)} kB\n`);
    await page.close();
}
await browser.close();
