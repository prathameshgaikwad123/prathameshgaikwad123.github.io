/* For working on one world by itself, in development only: /play/not-legal-tender.html?solo=inflation
     &test=1   the clock is moved by hand: __w.run(seconds), then __w.draw()
     &seed=7   the same chance every time      &calm=1   as if less motion were asked for      &nogl=1   as if there were no WebGL */
import { byId } from './list.js';
import { makeHost } from './host.js';
import { session } from './session.js';
import { sound } from './sound.js';

export async function solo(root, q) {
  if (window.__solo) return () => {}; window.__solo = true;            // React runs effects twice in development
  const id = q.get('solo'), facts = byId(id) || { name: '', line: '', ground: '#cb132f', ink: '#fff6f1' }, test = q.has('test');
  if (!session.get('spent').length) { const been = ['home', 'inflation', 'home', 'cheque', 'drain', 'corners', 'interest', 'pocket', 'plant', 'liquid', 'world', 'pretty']; for (let i = 0; i < 240; i++) session.get('spent').push(been[Math.floor((i / 240) ** .8 * been.length)]); }
  const stage = document.createElement('div'); stage.className = 'stage'; stage.style.cssText = 'position:fixed;inset:0;overflow:hidden';
  const el = document.createElement('section'); el.className = `world w-${id}`; el.style.setProperty('--ground', facts.ground); el.style.setProperty('--ink', facts.ink); el.tabIndex = -1;
  /* where the page's own things will be, so that nothing of yours goes under them */
  const bar = document.createElement('div'); bar.style.cssText = `position:absolute;z-index:9;inset:0;pointer-events:none;color:${facts.ink};font:500 1rem/1.35 'Google Sans'`;
  bar.innerHTML = '<span style="position:absolute;left:var(--edge);top:1.25rem">Not legal tender</span><span style="position:absolute;right:var(--edge);top:1.25rem">Sound on</span><span style="position:absolute;right:var(--edge);bottom:var(--edge);width:var(--dock);height:var(--dock);border-radius:50%;border:2px dashed;opacity:.5;display:grid;place-items:center">next</span>';
  stage.append(el, bar); document.body.append(stage); root.remove();
  await Promise.all([document.fonts.load("600 90px 'Google Sans'"), document.fonts.load("700 90px 'Google Sans'"), document.fonts.load("500 90px 'Google Sans'", '₹')]);
  let shake = 0;
  const host = makeHost(el, { id, sound, session, calm: q.has('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches, seed: Number(q.get('seed')) || 0, still: test, flatOnly: q.has('nogl'), onShake: (v) => { shake = v; } });
  host.name.textContent = facts.name; host.say(facts.line);
  const fit = () => host.run.size(innerWidth, innerHeight); fit(); addEventListener('resize', fit);
  const file = id === 'coins' ? '/src/tender/coins/proof.js' : `/src/tender/worlds/${id}.js`, world = await host.run.start((await import(/* @vite-ignore */ file)).default);
  const w = { host, world, id, shakes: 0, get said() { return host.said; },
    run(seconds, fps = 60) { const n = Math.max(1, Math.round(seconds * fps)); const t0 = performance.now(); for (let i = 0; i < n; i++) { host.run.step(1 / fps); if (shake) { w.shakes++; shake = 0; } } return (performance.now() - t0) / n; },
    draw() { const t0 = performance.now(); host.run.draw(); return performance.now() - t0; } };
  window.__w = w; w.run(1 / 60); w.draw();
  if (!test) { let last = performance.now(); const tick = (t) => { const dt = Math.min(.04, Math.max(.001, (t - last) / 1000)); last = t; host.run.step(dt); host.run.draw(); const s = host.run.shook(dt); el.style.transform = s ? `translate(${(Math.random() - .5) * 22 * s * s}px, ${(Math.random() - .5) * 22 * s * s}px)` : ''; requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
  document.documentElement.dataset.ready = '1';
}
