#!/usr/bin/env node
/* Look at one world. Its clock is moved by hand, so this is quick and gives the same answer every time.
   node shot.cjs <world> [--phone] [--size 1440x900] [--calm] [--nogl] [--seed 7] [--dpr 1] [--cols 3] [--out prefix] -- "<steps>"
   steps, separated by ; (x and y are 0 to 1 across the screen; seconds are simulated)
     run 2                 let 2 seconds pass            shot name             take a picture
     strip 2 6 name        6 pictures over 2 seconds     tap x y               press and let go
     down x y | to x y s | up     a hand, moved over s seconds (down2, to2, up2: a second finger, --phone only)
     drag x y x2 y2 s      the three of them together (let go still moving, so it flings)
     hold x y s            press and stay for s (then: up)
     hover x y s           mouse without pressing        circle cx cy r turns s   rub round and round (r is a share of the shorter side), then let go
     click Label           a button, by what it says     type words | key Space   keyboard
     js code               run it in the page and print the result (w is __w: w.host, w.world, w.said, w.shakes)
     said                  print the line                wait 400                 real milliseconds, for pictures to load
   Every picture goes to <out>-<name>.png and all of them together to <out>.png: open that one. */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const argv = process.argv.slice(2), cut = argv.indexOf('--'), opts = cut < 0 ? argv : argv.slice(0, cut), steps = (cut < 0 ? 'run 1; shot now' : argv.slice(cut + 1).join(' ')).split(';').map((s) => s.trim()).filter(Boolean);
const flag = (n) => opts.includes('--' + n), val = (n, d) => { const i = opts.indexOf('--' + n); return i < 0 ? d : opts[i + 1]; };
const world = opts[0], phone = flag('phone'), [W, H] = phone ? [390, 844] : val('size', '1440x900').split('x').map(Number), dpr = Number(val('dpr', 1)), out = path.resolve(val('out', path.join(__dirname, 'out', world + (phone ? '-phone' : '')))), cols = Number(val('cols', phone ? 5 : 3));
fs.mkdirSync(path.dirname(out), { recursive: true });
const slots = path.join(__dirname, 'slots'); fs.mkdirSync(slots, { recursive: true }); let mine = null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function take() { for (;;) { for (let i = 0; i < 3; i++) { const d = path.join(slots, String(i)); try { fs.mkdirSync(d); fs.writeFileSync(d + '/pid', String(process.pid)); mine = d; return; } catch (e) { try { const pid = Number(fs.readFileSync(d + '/pid', 'utf8')); if (pid) process.kill(pid, 0); } catch (x) { if (x.code === 'ESRCH') fs.rmSync(d, { recursive: true, force: true }); } } } await sleep(150 + Math.random() * 200); } }
const give = () => { if (mine) fs.rmSync(mine, { recursive: true, force: true }); mine = null; }; process.on('exit', give); process.on('SIGTERM', () => { give(); process.exit(1); }); process.on('SIGINT', () => { give(); process.exit(1); });
(async () => {
  await take(); const guard = setTimeout(() => { console.log('GAVE UP after 110 s: do less in one go, or make a frame cheaper'); give(); process.exit(1); }, 110000);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dpr, hasTouch: phone, isMobile: phone, reducedMotion: flag('calm') ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage(); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message.slice(0, 1500)); }); p.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) { bad++; console.log('CONSOLE', m.text().slice(0, 1200)); } });
  const q = `solo=${world}&test=1&seed=${val('seed', 7)}${flag('calm') ? '&calm=1' : ''}${flag('nogl') ? '&nogl=1' : ''}`;
  await p.goto(`http://127.0.0.1:4200/play/not-legal-tender.html?${q}`, { waitUntil: 'domcontentloaded' });
  let up0 = false; for (let i = 0; i < 300 && !up0; i++) { up0 = await p.evaluate(() => Boolean(document.documentElement.dataset.ready)).catch(() => false); if (!up0) { if (bad) { await sleep(300); break; } await sleep(100); } }
  if (!up0) { console.log('NEVER READY (an error above, or the first frame is far too slow)'); await b.close(); process.exit(1); }
  const cdp = phone ? await ctx.newCDPSession(p) : null, fingers = new Map(); let at = [W / 2, H / 2];
  const run = (s) => p.evaluate((x) => window.__w.run(x), s), touch = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers].map(([id, [x, y]]) => ({ x, y, id })) });
  const down = async (x, y, id = 1) => { if (phone) { fingers.set(id, [x, y]); await touch('touchStart'); } else { await p.mouse.move(x, y); await p.mouse.down(); at = [x, y]; } };
  const move = async (x, y, id = 1) => { if (phone) { if (fingers.has(id)) { fingers.set(id, [x, y]); await touch('touchMove'); } } else { await p.mouse.move(x, y); at = [x, y]; } };
  const up = async (id = 1) => { if (phone) { fingers.delete(id); await touch('touchEnd'); } else await p.mouse.up(); };
  const glide = async (x, y, s, id = 1) => { const [a, c] = phone ? fingers.get(id) || at : at, n = Math.max(1, Math.round((s || .3) * 60)); for (let i = 1; i <= n; i++) { await move(a + (x - a) * i / n, c + (y - c) * i / n, id); await run(1 / 60); } };
  const shots = []; let k = 0;
  const shot = async (name) => { const f = `${out}-${name}.png`; const ms = await p.evaluate(() => window.__w.draw()); await p.screenshot({ path: f }); shots.push([name, f]); if (ms > 900) console.log(`(${name}: drawing took ${Math.round(ms)} ms here; fine for software drawing, but keep an eye on it)`); };
  for (const line of steps) {
    const [word, ...a] = line.split(/\s+/), n = a.map(Number), X = (v) => v * W, Y = (v) => v * H;
    if (word === 'run') { const ms = await run(n[0]); if (ms > 6) console.log(`step() took ${ms.toFixed(1)} ms a frame here: aim for under 4`); }
    else if (word === 'shot') await shot(a[0] || String(++k));
    else if (word === 'strip') { for (let i = 0; i < n[1]; i++) { await run(n[0] / n[1]); await shot(`${a[2] || 'strip'}${i + 1}`); } }
    else if (word === 'tap') { await down(X(n[0]), Y(n[1])); await run(.05); await up(); await run(.02); }
    else if (word === 'down') { await down(X(n[0]), Y(n[1])); await run(1 / 60); } else if (word === 'down2') { await down(X(n[0]), Y(n[1]), 2); await run(1 / 60); }
    else if (word === 'to') await glide(X(n[0]), Y(n[1]), n[2]); else if (word === 'to2') await glide(X(n[0]), Y(n[1]), n[2], 2);
    else if (word === 'up') { await up(); await run(1 / 60); } else if (word === 'up2') { await up(2); await run(1 / 60); }
    else if (word === 'drag') { await down(X(n[0]), Y(n[1])); await run(1 / 60); await glide(X(n[2]), Y(n[3]), n[4]); await up(); await run(1 / 60); }
    else if (word === 'hold') { await down(X(n[0]), Y(n[1])); await run(n[2] || 1); }
    else if (word === 'hover') { await glide(X(n[0]), Y(n[1]), n[2] || .3); }
    else if (word === 'circle') { const r = n[2] * Math.min(W, H), m = Math.round(n[4] * 60); await down(X(n[0]) + r, Y(n[1])); for (let i = 1; i <= m; i++) { const t = i / m * n[3] * Math.PI * 2; await move(X(n[0]) + Math.cos(t) * r, Y(n[1]) + Math.sin(t) * r); await run(1 / 60); } await up(); await run(1 / 60); }
    else if (word === 'click') { const t = line.slice(6).trim(); await p.locator('button', { hasText: t }).first().click({ timeout: 4000 }); await run(1 / 60); }
    else if (word === 'type') { await p.keyboard.type(line.slice(5)); await run(1 / 60); } else if (word === 'key') { await p.keyboard.press(a[0]); await run(1 / 60); }
    else if (word === 'js') console.log('js', JSON.stringify(await p.evaluate((c) => { const w = window.__w; return (0, eval)(`(w) => { return ${c} }`)(w); }, line.slice(3))));
    else if (word === 'said') console.log('said:', await p.evaluate(() => window.__w.said)); else if (word === 'wait') await sleep(n[0]);
    else { console.log('I do not know the step:', line); bad++; }
  }
  clearTimeout(guard); await b.close(); give();
  if (shots.length) execFileSync('python3', [path.join(__dirname, 'sheet.py'), `${out}.png`, String(Math.min(cols, shots.length)), ...shots.flat()]);
  console.log(`${bad ? bad + ' PROBLEM(S). ' : 'no errors. '}${shots.length ? 'look at ' + out + '.png' : ''}`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAILED', e.message.slice(0, 800)); process.exit(1); });
