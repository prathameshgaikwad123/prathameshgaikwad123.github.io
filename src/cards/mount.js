/* What moves on the Coin Cards. The ribbon runs in when its card is first seen, and leans
   to the hand after that; each card has one small thing of its own, in cards.css under
   .is-on (a hand on it, or, by touch, the card in the middle of the screen). */

import { SFX } from '../preloader/sfx.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ease = (t) => 1 - (1 - t) ** 3;
const RUN = 1900, ROLL = 3200;             // ms for a ribbon to run in, and for the coin to
const NEW_YEAR = new Date(2027, 0, 1);

export default function mount(page, signal) {
  const on = (el, type, fn, opt) => el.addEventListener(type, fn, { signal, ...opt });
  const cards = [...page.querySelectorAll('.card')].map((el) => ({
    el, slot: el.parentElement, cell: el.closest('.cell'), seen: false, near: false, over: false, from: 0, time: 3 + Math.random() * 4,
    heat: 0, px: 0, py: 0, tx: 0, ty: 0, still: false, coin: Boolean(el.querySelector('[data-view=year],[data-view=roll],[data-view=slot]')),
    art: [...el.querySelectorAll('.art')].map((a) => ({ el: a, view: a.dataset.view, crop: { zoom: +a.dataset.zoom, x: +a.dataset.x, y: +a.dataset.y, part: a.dataset.part } })),
  }));
  const of = new Map(cards.map((c) => [c.el, c]));
  let open = null, ribbon = null, raf = 0;

  /* ---------- What is on, and what is in sight ---------- */
  const set = (c, over) => {
    if (c.over === over) return; c.over = over; c.el.classList.toggle('is-on', over);
    if (over && c.coin && c.seen && performance.now() - c.from > ROLL + 900) c.from = performance.now();        // roll it again
    if (!over) { c.tx = c.ty = 0; }
  };
  const sight = new IntersectionObserver((list) => list.forEach((e) => {
    const c = of.get(e.target); c.near = e.isIntersecting;
    if (!c.seen && e.intersectionRatio > .3) { c.seen = true; c.from = performance.now(); c.el.classList.add('is-in'); }
  }), { threshold: [0, .3] });
  /* with no mouse, the card in the middle of the screen is the one that is on */
  const middle = new IntersectionObserver((list) => { if (!matchMedia('(hover: hover)').matches) list.forEach((e) => { const c = of.get(e.target); if (c !== open) set(c, e.isIntersecting); }); }, { rootMargin: '-42% 0px -42% 0px' });
  cards.forEach((c) => {
    sight.observe(c.el); middle.observe(c.el);
    on(c.slot, 'pointerenter', (e) => { if (e.pointerType === 'mouse') set(c, true); });
    on(c.slot, 'pointerleave', (e) => { if (e.pointerType === 'mouse' && c !== open) set(c, false); });
    on(c.slot, 'focusin', () => set(c, true)); on(c.slot, 'focusout', () => { if (c !== open) set(c, false); });
    const lean = (e) => { const b = c.el.getBoundingClientRect(); c.tx = Math.max(-1, Math.min(1, (e.clientX - b.left) / b.width * 2 - 1)); c.ty = Math.max(-1, Math.min(1, (e.clientY - b.top) / b.height * 2 - 1)); };
    on(c.el, 'pointermove', lean); on(c.slot, 'pointermove', lean);
  });

  /* ---------- The ribbon ---------- */
  function pose(c, now) {
    if (calm.matches) return { time: 3, heat: 0, head: 1, px: 0, py: 0, roll: 0, rock: .05, glint: 1 };
    const t = Math.min(1, Math.max(0, (now - c.from) / (c.coin ? ROLL : RUN))), head = c.seen ? (c.coin ? .12 + .88 * ease(t) : .04 + .96 * ease(t)) : .04;
    const swing = c.time * .8;                                                                              // it rocks where it stands, and flashes once each time over
    return { time: c.time, heat: c.heat, head, px: c.px, py: c.py, roll: head * 26, rock: .13 * Math.sin(swing) * t, glint: Math.cos(swing) > 0 ? Math.exp(-(((Math.sin(swing) - .5) / .34) ** 2)) * (.35 + .65 * t) : 0 };
  }
  function paint(c, now) {
    const s = pose(c, now), sharp = Math.min(devicePixelRatio || 1, 2);
    for (const a of c.art) {
      const w = a.el.clientWidth, h = a.el.clientHeight; if (!w || !h) continue;
      if (!a.ctx) { const cv = document.createElement('canvas'); a.ctx = cv.getContext('2d'); a.el.append(cv); }
      const by = Math.min(sharp, 2000 / w), W = Math.round(w * by), H = Math.round(h * by), cv = a.ctx.canvas;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      ribbon.draw(a.ctx, a.view, s, a.crop);
    }
    if (!c.live) { c.live = true; c.el.classList.add('is-live'); }
  }
  /* What the coin sounds like as it goes: its ridges, faster or slower, and a clink where it stops */
  const credits = page.querySelector('[data-credits]'); let paid = 0, heard = null;
  function listen(shown, now, dt) {
    let loud = null;
    for (const c of shown) if (c.coin && c.seen) {
      const t = (now - c.from) / ROLL, head = pose(c, now).head, slot = c.cell.id === 'insert-coin', b = c.el.getBoundingClientRect(), pan = ((b.left + b.width * (.3 + .5 * head)) / innerWidth - .5) * 1.2;
      const speed = Math.max(0, head - (c.head ?? head)) / Math.max(dt, .001); c.head = head;
      if (t > 0 && t < 1 && (!slot || head < .9) && speed > .012) loud = [Math.min(1, speed / .85), pan];
      if (t > 0 && t < .2) c.done = false;
      if (!c.done && head > (slot ? .9 : .985)) { c.done = true; SFX.tink(slot ? 1 : .6, 350 + pan * 120, slot); if (slot) { paid += 1; credits.textContent = String(paid).padStart(2, '0'); SFX.rattle(.7, 350 + pan * 120); } }
    }
    if (loud) SFX.roll(...loud); else if (heard) SFX.roll(0); heard = loud;
  }
  for (const t of ['pointerup', 'click', 'keydown']) window.addEventListener(t, () => { try { SFX.init(); SFX.resume(); } catch (e) { /* silent is fine */ } }, { signal, capture: true });      // sound may only start from one of these

  /* As many as there is time for. The one being used, and any still running in, come first */
  let then = 0, slow = 16, most = 12, next = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame); const gap = now - then; then = now; if (gap > 250) return;
    slow += (gap - slow) * .06; if (slow > 23 && most > 2) { most -= 1; slow = 17; } else if (slow < 17.5 && most < 12) most += .02;
    const dt = gap / 1000, k = 1 - Math.exp(-dt * 5), shown = open ? [open] : cards.filter((c) => c.near);
    for (const c of shown) { c.heat += ((c.over ? 1 : 0) - c.heat) * k; c.px += (c.tx - c.px) * k; c.py += (c.ty - c.py) * k; c.time += dt * (1 + 2.2 * c.heat); }
    listen(shown, now, dt);
    const first = shown.filter((c) => c.over || !c.live || now - c.from < ROLL + 200), rest = shown.filter((c) => !first.includes(c)), n = Math.max(1, Math.floor(most) - first.length);
    first.forEach((c) => paint(c, now)); for (let i = 0; i < Math.min(n, rest.length); i++) paint(rest[next++ % rest.length], now);
    letters(now);
  }
  const all = () => cards.forEach((c) => { if (ribbon) paint(c, 0); });
  const start = () => { cancelAnimationFrame(raf); if (calm.matches) { cards.forEach((c) => { c.seen = true; c.el.classList.add('is-in'); }); all(); } else { then = performance.now(); raf = requestAnimationFrame(frame); } };
  on(calm, 'change', start); on(window, 'resize', () => { if (calm.matches) all(); });
  import('./ribbon.js').then((m) => m.makeRibbon()).then((r) => { if (signal.aborted) return r.destroy(); ribbon = r; cards.forEach((c) => { if (c.seen) c.from = performance.now(); }); return start(); })
    .catch(() => { page.classList.add('is-flat'); cards.forEach((c) => c.el.classList.add('is-in')); });       // the pictures behind it stay

  /* ---------- Play: the letters gain weight as the light goes under them ---------- */
  const play = cards.find((c) => c.el.dataset.card === 'play'), glyphs = [...play.el.querySelectorAll('[data-letter]')];
  function letters(now) {
    if (!play.near && play !== open) return;
    glyphs.forEach((g, i) => { const mine = (i + .5) / glyphs.length * 2 - 1, near = Math.exp(-(((play.px - mine) / .5) ** 2)), wave = .5 + .5 * Math.sin(now / 900 - i * 1.1); g.style.fontVariationSettings = `"wght" ${Math.round(700 - 300 * (play.heat * near + (1 - play.heat) * wave * .55))}`; });
  }

  /* ---------- The time, the day, and how long there is of the year ---------- */
  const say = (key, words) => { const el = page.querySelector(`[data-${key}]`); if (el.textContent !== words) el.textContent = words; };
  function tick() {
    const d = new Date(), left = Math.ceil((NEW_YEAR - d) / 36e5), days = Math.floor(left / 24);
    say('time', `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    say('day', `${d.toLocaleDateString('en-GB', { weekday: 'long' })} ${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'long' })}`);
    say('until', left > 48 ? `2027 in ${days} days` : left > 0 ? `2027 in ${left} hour${left === 1 ? '' : 's'}` : d.getFullYear() === 2027 && d.getMonth() === 0 ? 'Happy new year' : 'Good to see you');
    say('nashik', d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }));
  }
  tick(); const clock = setInterval(tick, 1000);

  /* ---------- One card, opened ----------
     The card itself is moved into the dialog, so it is never two things at once, and grows from where it was. */
  const show = page.querySelector('.show'), stage = show.querySelector('.show__stage'), name = show.querySelector('[data-name]');
  const fly = (el, a, ms) => { if (calm.matches || !el.animate) return null; const b = el.getBoundingClientRect(); return el.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
  const put = (c) => { stage.append(c.el); c.el.firstElementChild.inert = false; open = c; name.textContent = c.cell.querySelector('.cell__name').textContent; c.seen = true; c.el.classList.add('is-in'); set(c, true); if (c.coin) c.from = performance.now(); history.replaceState(null, '', `#${c.cell.id}`); if (calm.matches && ribbon) paint(c, 0); };
  const home = (c) => { c.slot.prepend(c.el); c.el.firstElementChild.inert = true; set(c, false); if (calm.matches && ribbon) paint(c, 0); };
  function bring(c, still) { const a = c.el.getBoundingClientRect(); show.showModal(); document.documentElement.classList.add('is-open'); put(c); if (!still) fly(c.el, a, 620); }
  function shut() {
    if (!open) return; const c = open, a = c.el.getBoundingClientRect(); open = null; show.close(); document.documentElement.classList.remove('is-open'); home(c);
    c.slot.scrollIntoView({ block: 'nearest' }); c.cell.classList.add('is-landing'); const f = fly(c.el, a, 480), down = () => c.cell.classList.remove('is-landing'); if (f) f.onfinish = f.oncancel = down; else down();
    c.slot.querySelector('.slot__open').focus({ preventScroll: true }); if (!c.slot.matches(':hover')) set(c, false); history.replaceState(null, '', location.pathname + location.search);
  }
  const saver = show.querySelector('[data-do=save]'); let saving = false;
  async function keep() {
    if (saving || !ribbon) return; saving = true; saver.textContent = 'Saving'; const c = open, s = pose(c, performance.now());
    try { const m = await import('./save.js'); await m.default(c.el, c.cell.id, (ctx, i) => ribbon.draw(ctx, c.art[i].view, s, c.art[i].crop)); saver.textContent = 'Saved'; } catch (e) { saver.textContent = 'Not saved'; }
    saving = false; setTimeout(() => { if (!saving) saver.textContent = 'Save image'; }, 1800);
  }
  const hush = page.querySelector('[data-sound]'); on(hush, 'click', () => { const off = !SFX.muted; SFX.setMuted(off); hush.textContent = off ? 'Sound off' : 'Sound on'; hush.setAttribute('aria-pressed', String(!off)); });
  function step(by) {
    const was = open, c = cards[(cards.indexOf(was) + by + cards.length) % cards.length]; home(was); put(c);
    if (!calm.matches && c.el.animate) c.el.animate([{ transform: `translateX(${by * 6}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  cards.forEach((c) => on(c.slot.querySelector('.slot__open'), 'click', () => bring(c)));
  on(show, 'cancel', (e) => { e.preventDefault(); shut(); });
  on(show, 'click', (e) => { const act = e.target.closest('[data-do]'); if (act) ({ save: keep, close: shut, back: () => step(-1), next: () => step(1) })[act.dataset.do](); else if (e.target === show || e.target === stage) shut(); });
  on(show, 'keydown', (e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  const asked = cards.find((c) => `#${c.cell.id}` === location.hash); if (asked) bring(asked, true);

  signal.addEventListener('abort', () => { cancelAnimationFrame(raf); SFX.roll(0); SFX.dispose(); clearInterval(clock); sight.disconnect(); middle.disconnect(); if (open) { const c = open; open = null; show.close(); home(c); } if (ribbon) ribbon.destroy(); });
}
