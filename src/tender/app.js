/* Not legal tender: the heap of coins, going into one, coming out again, and going on to the next. One world runs at a time.
   The address says where you are (#inflation), so any of them can be sent to somebody. */

import { WORLDS, byId } from './list.js';
import { load } from './load.js';
import { makeGl } from './gl.js';
import { makeHost, picture } from './host.js';
import { makePile } from './pile.js';
import { makeCoins } from './coins.js';
import { makePenny } from './penny.js';
import { session } from './session.js';
import { sound } from './sound.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rand = (a = 0, b = 1) => a + Math.random() * (b - a), node = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

export async function open(root) {
  const undo = [], on = (t, type, fn, o) => { t.addEventListener(type, fn, o); undo.push(() => t.removeEventListener(type, fn, o)); }, calmly = matchMedia('(prefers-reduced-motion: reduce)');
  let gone = false, W = innerWidth, H = innerHeight, here = null, soon = null, moving = null, last = 0, clock = 0, slow = 0, wheel = 0, wheeled = 0, raf = 0, bad = null, walker = null;
  const stage = node('div', 'stage'), heap = node('div', 'heap'), veil = node('canvas', 'heap__coins'), title = root.querySelector('h1'), label = node('p', 'heap__label'),  dock = node('button', 'dock'), dockArt = node('canvas'), dockName = node('span', 'dock__name'), out = node('button', 'bar__out', 'Not legal tender'), loud = node('button', 'bar__sound', 'Sound on'), cards = node('a', 'bar__cards', 'Coin Cards'), home = root.querySelector('.tender__bar a'), guests = node('canvas', 'guests');
  /* the reeded gold edge that goes round whatever is opening: two circles, one of them dashed, so it is sharp at any size */
  const NS = 'http://www.w3.org/2000/svg', rim = document.createElementNS(NS, 'svg'), turns = ['#8a5410', '#ffe08a', '#d9992c'].map((c, i) => { const e = document.createElementNS(NS, 'circle'); e.setAttribute('fill', 'none'); e.setAttribute('stroke', c); if (i === 1) { e.setAttribute('pathLength', 240); e.setAttribute('stroke-dasharray', '1 1'); } rim.append(e); return e; }); rim.setAttribute('class', 'rim');
  const g = makeGl(veil, { alpha: true }); if (!g) document.documentElement.classList.add('is-plain');
  await Promise.all([document.fonts.load("700 90px 'Google Sans'"), document.fonts.load("600 90px 'Google Sans'"), document.fonts.load("500 20px 'Google Sans'", '₹')]).catch(() => {}); if (gone) return () => {};
  [dock, out, loud].forEach((b) => { b.type = 'button'; }); dock.append(dockArt, dockName); label.setAttribute('aria-hidden', 'true'); [veil, guests, rim].forEach((e) => e.setAttribute('aria-hidden', 'true')); out.hidden = dock.hidden = true; heap.append(veil, label); stage.append(heap, guests, rim); root.append(stage); root.querySelector('.tender__bar').append(out, cards, loud); cards.href = '/play/coin-cards?gold'; root.append(dock); document.documentElement.classList.add('is-running');
  undo.push(() => { document.documentElement.classList.remove('is-running'); [stage, dock, out, loud, cards].forEach((e) => e.remove()); if (g) g.destroy(); });

  /* ---------- the heap ---------- */
  const words = (k) => { const css = getComputedStyle(title), size = parseFloat(css.fontSize); k.font = `700 ${size}px 'Google Sans', sans-serif`; if ('letterSpacing' in k) k.letterSpacing = css.letterSpacing; k.textBaseline = 'alphabetic'; k.fillStyle = '#000'; [...title.children].forEach((s) => { const r = s.getBoundingClientRect(); k.fillText(s.textContent, r.left, r.top + r.height / 2 + size * .355); }); const i = root.querySelector('.tender__intro').getBoundingClientRect(); k.fillRect(0, 0, i.right + 14, i.bottom + 8);          // nor do they land on what is written at the top
    };
  const pile = g && makePile(g, { sound, calm: calmly.matches, rand, onOpen: (c) => go(c.id), onName: (c) => { heap.style.cursor = c ? 'pointer' : ''; if (!c) { label.classList.remove('is-on'); return; } if (label.textContent !== byId(c.id).name) label.textContent = byId(c.id).name; label.classList.add('is-on'); label.c = c; } });
  /* one coin by itself, for the corner: drawn by the same hand on a small canvas of its own */
  const small = makeGl(dockArt, { alpha: true }), one = small && makeCoins(small); if (small) undo.push(() => small.destroy());
  function fit() {
    W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, 2); if (g) { veil.width = Math.round(W * d); veil.height = Math.round(H * d); pile.size(W, H, words); } guests.width = Math.round(W * d); guests.height = Math.round(H * d); guests.getContext('2d').setTransform(d, 0, 0, d, 0, 0); const s = dock.getBoundingClientRect().width || 90; dockArt.width = dockArt.height = Math.round(s * 1.5 * d); if (here) here.host.run.size(W, H);
  }
  const after = (id) => WORLDS[(WORLDS.findIndex((w) => w.id === id) + 1) % WORLDS.length].id, before = (id) => WORLDS[(WORLDS.findIndex((w) => w.id === id) + WORLDS.length - 1) % WORLDS.length].id;

  /* ---------- going in ----------
     The coin comes up to meet you, turning; its face opens, and the world is already there behind it. */
  async function make(id) {
    const facts = byId(id), el = node('section', `world w-${id}`); el.style.setProperty('--ground', facts.ground); el.style.setProperty('--ink', facts.ink); el.setAttribute('aria-label', facts.name); el.tabIndex = -1; el.style.visibility = 'hidden'; stage.insertBefore(el, guests);
    const at = { id, facts, el, host: makeHost(el, { id, sound, session, calm: calmly.matches, onShake() {} }) }; at.host.name.textContent = facts.name; at.host.say(facts.line); at.host.run.size(W, H); try { await at.host.run.start(await load(id)); } catch (e) { drop(at); throw e; } return at;
  }
  const drop = (w) => { try { w.host.run.close(); } finally { w.el.remove(); } };
  function dress(w) { const root2 = document.documentElement; root2.style.setProperty('--bar', w ? w.facts.ink : '#fff6f1'); out.hidden = dock.hidden = !w; home.hidden = cards.hidden = Boolean(w); root.classList.toggle('is-in', Boolean(w)); const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = w ? w.facts.ground : '#cb132f'; document.title = `${w ? `${w.facts.name}. ` : ''}Not legal tender — Prathamesh Gaikwad`; if (w) { dockName.textContent = byId(after(w.id)).name; dock.setAttribute('aria-label', `Next: ${byId(after(w.id)).name}`); dock.classList.remove('is-shown'); void dock.offsetWidth; dock.classList.add('is-shown'); } }
  const glide = (seconds, each) => new Promise((done) => { moving = { t: 0, seconds, each, done }; }), cover = (x, y) => Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 4;
  const hole = (el, x, y, r) => { el.style.clipPath = `circle(${Math.max(0, r).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`; rim.style.opacity = r > 6 ? 1 : 0; const w = Math.min(26, 5 + r * .05); turns.forEach((e, i) => { e.setAttribute('cx', x); e.setAttribute('cy', y); e.setAttribute('r', Math.max(0, r + (i === 2 ? -w * .1 : w * .42))); e.setAttribute('stroke-width', i === 2 ? w * .28 : w); }); };
  async function go(id, { from = null, push = true } = {}) {
    if (soon || (here && here.id === id)) return; soon = id; sound.wake(); const was = here, calm = calmly.matches, c = pile && pile.of(id), start = from || (was || !c || c.out ? centre(dock) : { x: c.x, y: c.y, r: c.r }); root.classList.add('is-moving'); if (label) label.classList.remove('is-on');
    if (c && !was) { c.out = true; } let w; try { w = await make(id); } catch (e) { soon = null; root.classList.remove('is-moving'); if (c) pile.back(id); throw e; } if (gone) { drop(w); return; }
    if (push) history.pushState({ w: id }, '', `#${id}`); const seen = session.get('seen'); seen[id] = (seen[id] || 0) + 1; session.keep(); w.host.run.step(1 / 60); w.host.run.draw(); sound.hiss({ band: 300, to: 2600, attack: .35, decay: .5, gain: .10, q: .6, room: .3 });
    here = w; w.el.style.visibility = ''; if (calm) { w.el.animate([{ opacity: 0 }, { opacity: 1 }], 240); await glide(.24, () => {}); }
    else { const X = W / 2, Y = H / 2, R = Math.min(W, H) * .20; await glide(.95, (u) => { const a = clamp(u / .42, 0, 1), e = a * a * (3 - 2 * a), b = clamp((u - .34) / .66, 0, 1), z = b * b * b * (b * (b * 6 - 15) + 10), hop = Math.sin(a * Math.PI) * H * .06, x = start.x + (X - start.x) * e, y = start.y + (Y - start.y) * e - hop; hole(w.el, x, y, (start.r + (R - start.r) * e) + (cover(X, Y) * 1.02 - R) * z); if (was) was.el.style.transform = `scale(${1 + .35 * z})`; }); }
    w.el.style.clipPath = ''; rim.style.opacity = 0; if (was) { was.el.style.transform = ''; drop(was); if (pile) pile.back(was.id); if (c) c.out = true; } heap.hidden = true; dress(w); soon = null; root.classList.remove('is-moving'); wheel = 0; w.el.focus({ preventScroll: true }); visitors(); if (small) dockCoin(0);
  }
  /* and out again: the world shrinks back to a coin, and the coin falls on the heap */
  async function leave({ push = true } = {}) {
    if (soon || !here) return; soon = 'home'; const w = here; heap.hidden = false; root.classList.add('is-moving'); if (push) history.pushState({}, '', location.pathname + location.search); bad = null; walker = null; sound.hiss({ band: 2400, to: 260, attack: .1, decay: .5, gain: .08, q: .6 }); const x = W * .5, y = H * .34, c = pile && pile.of(w.id), r = c ? c.r : 50; if (!calmly.matches) await glide(.62, (u) => { const e = 1 - (1 - u) ** 3; hole(w.el, W / 2 + (x - W / 2) * e, H / 2 + (y - H / 2) * e, cover(W / 2, H / 2) + (r - cover(W / 2, H / 2)) * e); }); rim.style.opacity = 0; here = null; drop(w); if (pile) pile.back(w.id, x, y, rand(-200, 200), -500); dress(null); soon = null; root.classList.remove('is-moving'); const a = root.querySelector(`a[href="#${w.id}"]`); if (a) a.focus({ preventScroll: true });
  }
  const centre = (e) => { const b = e.getBoundingClientRect(); return b.width ? { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 } : { x: W / 2, y: H * .4, r: 50 }; };
  const next = () => here && go(after(here.id), { from: centre(dock) });
  function dockCoin(pull) { if (!one || !here) return; one.draw([{ id: after(here.id), x: .5, y: .5, r: .34, a: Math.sin(clock * .8) * .12, turn: pull * 3.14, hot: dock.matches(':hover, :focus-visible') ? 1 : 0, lift: .2 }], { w: 1, h: 1, t: clock, look: [.5, -200] }); }

  /* ---------- who else is about ----------
     The bad penny always turns up. And Penny, once she can look after herself, may walk through. */
  let coins2 = null; const got = Promise.all([picture(new URL('./art/coin.webp', import.meta.url).href), picture(new URL('./art/tumble.webp', import.meta.url).href)]).then(([a, b]) => { coins2 = { draw(k, x, y, r, turn = 0, lean = 0) { const z = r * 1.04, f = ((Math.round(turn / Math.PI * 32) % 32) + 32) % 32; k.save(); k.translate(x, y); if (lean) k.rotate(lean); if (!f) k.drawImage(a, -z, -z, z * 2, z * 2); else k.drawImage(b, (f % 8) * 192, Math.floor(f / 8) * 192, 192, 192, -z, -z, z * 2, z * 2); k.restore(); } }; }).catch(() => {});
  function visitors() {
    bad = null; walker = null; const n = Object.keys(session.get('seen')).length, b = session.get('bad'); if (!here || here.id === 'black-market') return; if (n >= 3 && b.last !== here.id && Math.random() < (b.seen ? .7 : 1)) { b.last = here.id; session.keep(); const s = W < 700 ? 20 : 25; bad = { x: W * rand(.45, .92), y: -60, r: s, vy: 0, vx: rand(-40, 40), a: rand(0, 6), t: 0, turn: 0, land: H * rand(.42, .62), gone: false }; }
    const p = session.get('penny'); if (p.loose && here.id !== 'pennies' && Math.random() < .6) got.then(() => { if (!here || !coins2) return; walker = makePenny({ rand, coins: coins2, legs: 100, size: W < 700 ? 11 : 15 }); walker.place(-30, H * rand(.16, .30), 0); walker.leave(); });
  }
  function guestsStep(dt) {
    const k = guests.getContext('2d'); if (!bad && !walker) { if (guests.used) { k.clearRect(0, 0, W, H); guests.used = false; } return; } guests.used = true; k.clearRect(0, 0, W, H);
    if (bad && coins2) { bad.t += dt; if (bad.t > 6) { if (!bad.gone && bad.y < bad.land) { bad.vy += 1800 * dt; bad.y += bad.vy * dt; if (bad.y >= bad.land) { bad.y = bad.land; bad.vy *= -.3; if (Math.abs(bad.vy) < 60) bad.vy = 0; sound.tone(240, { to: 150, decay: .08, gain: .1 }); } bad.turn += Math.abs(bad.vy) * dt * .02; } if (bad.gone) { bad.vy += 1800 * dt; bad.x += bad.vx * dt; bad.y += bad.vy * dt; bad.turn += 14 * dt; } k.save(); k.filter = 'none'; k.globalAlpha = .28; k.fillStyle = '#120306'; k.beginPath(); k.ellipse(bad.x + 4, bad.y + 7, bad.r, bad.r * .96, 0, 0, 7); k.fill(); k.globalAlpha = 1; coins2.draw(k, bad.x, bad.y, bad.r, bad.gone ? bad.turn : 0, bad.a); k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(52,44,30,.55)'; k.beginPath(); k.arc(bad.x, bad.y, bad.r, 0, 7); k.fill(); k.restore(); if (bad.gone && bad.y > H + 60) bad = null; } }
    if (walker) { walker.step(dt, { w: W, h: H, hand: null }); walker.draw(k, clock); if (walker.gone) walker = null; }
  }

  /* ---------- hands, keys and the address ---------- */
  if (g) { on(heap, 'pointerdown', (e) => { sound.wake(); if (soon) return; if (pile.down(e.clientX, e.clientY)) { try { heap.setPointerCapture(e.pointerId); } catch (x) { /* gone */ } e.preventDefault(); } }); on(heap, 'pointermove', (e) => pile.move(e.clientX, e.clientY)); on(heap, 'pointerup', () => pile.up()); on(heap, 'pointercancel', () => pile.up()); on(heap, 'pointerleave', () => pile.leave()); }
  on(root, 'pointerdown', (e) => { sound.wake(); if (bad && !bad.gone && bad.t > 6 && Math.hypot(e.clientX - bad.x, e.clientY - bad.y) < bad.r * 1.7) { e.stopPropagation(); e.preventDefault(); bad.gone = true; bad.vy = -780; bad.vx = rand(-420, 420); const b = session.get('bad'); b.seen++; session.keep(); sound.clink(.8, 0, 1.4); here.host.say(['That’s a bad penny.', 'It always turns up.', 'Again.', 'You two know each other now.'][Math.min(3, b.seen - 1)]); } }, true);
  root.querySelectorAll('.tender__plain a').forEach((a) => { const id = a.getAttribute('href').slice(1); on(a, 'click', (e) => { e.preventDefault(); go(id); }); on(a, 'focus', () => pile && a.matches(':focus-visible') && pile.focus(id)); on(a, 'blur', () => pile && pile.focus(null)); });
  on(out, 'click', () => leave()); on(dock, 'click', next); on(loud, 'click', () => { sound.wake(); sound.mute(!sound.muted); loud.textContent = sound.muted ? 'Sound off' : 'Sound on'; });
  on(window, 'wheel', (e) => { if (soon) return; if (here) { wheel = clamp(wheel + e.deltaY * (e.deltaMode ? 30 : 1), -900, 900); wheeled = clock; if (wheel > 620) next(); else if (wheel < -620) { wheel = 0; go(before(here.id)); } } }, { passive: true });
  on(window, 'keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (!here || soon) return; if (e.key === 'Escape') { leave(); return; } if (e.target.closest && e.target.closest('input, textarea, button, a') && !e.key.startsWith('Arrow')) return; const w = here.host.run.world; if (w && w.key && w.key(e)) { e.preventDefault(); return; } if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') next(); else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') go(before(here.id)); });
  const read = () => { const id = location.hash.slice(1); if (byId(id)) { if (!here || here.id !== id) go(id, { push: false }); } else if (here) leave({ push: false }); }; on(window, 'popstate', read); on(document, 'visibilitychange', () => { sound.hush(document.hidden); last = 0; });
  let wait = 0; on(window, 'resize', () => { clearTimeout(wait); wait = setTimeout(() => !gone && fit(), 120); });

  /* ---------- the clock ---------- */
  let ticked = 0; const slowest = () => { slow = 0; if (here) here.host.run.coarser(); };
  function frame(now) {
    if (gone) return; raf = requestAnimationFrame(frame); if (document.hidden) return; const real = last ? (now - last) / 1000 : 1 / 60, dt = Math.min(.04, Math.max(.001, real)); last = now; clock += dt; ticked += Math.min(1, real); if (ticked >= 1) { ticked -= 1; session.second(here ? here.id : 'home'); }
    if (moving) { const m = moving; m.t += dt; m.each(Math.min(1, m.t / m.seconds)); if (m.t >= m.seconds) { moving = null; m.done(); } }
    if (!heap.hidden && pile) { pile.step(dt); pile.draw([0, 0]); if (label.classList.contains('is-on') && label.c) { const c = label.c, half = label.offsetWidth / 2 + 10; label.style.transform = `translate(${clamp(c.x, half, W - half)}px, ${Math.max(70, c.y - c.r * 1.12)}px) translate(-50%, -100%)`; } }
    if (here) { const h = here.host, s = h.run.shook(dt); h.run.step(dt); h.run.draw(); here.el.style.translate = s ? `${(Math.random() - .5) * 24 * s * s}px ${(Math.random() - .5) * 24 * s * s}px` : ''; if (real > .024 && !moving) { slow++; if (slow > 50) slowest(); } else slow = Math.max(0, slow - .5); if (clock - wheeled > .25) wheel *= 1 - 6 * dt; const pull = Math.abs(wheel) > 4 ? clamp(wheel / 620, 0, 1) : 0; dock.style.scale = pull ? 1 + pull * .5 : ''; if (!soon) { dockCoin(pull); guestsStep(dt); } }
  }
  fit(); if (g && calmly.matches) pile.settle(6); dress(null); last = 0; raf = requestAnimationFrame(frame); if (byId(location.hash.slice(1))) read();
  if (import.meta.env.DEV) window.__app = { pile, go, leave, next, get here() { return here; }, session, visitors, get bad() { return bad; }, set bad(b) { bad = b; } };
  return () => { gone = true; cancelAnimationFrame(raf); clearTimeout(wait); if (here) drop(here); undo.reverse().forEach((f) => f()); sound.quiet(); };
}
