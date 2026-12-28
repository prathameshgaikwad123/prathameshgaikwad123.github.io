/* What moves on the Coin Cards. The ribbon runs in when its card is first seen, and leans
   to the hand after that; each card has one small thing of its own, in cards.css under
   .is-on (a hand on it, or, by touch, the card in the middle of the screen). */

import { SFX } from '../preloader/sfx.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ease = (t) => 1 - (1 - t) ** 3;
const RUN = 1900, ROLL = 3200, BACK = 1700;             // ms for a ribbon to run in, for the coin to, and for it to reel it back in
const mild = (t) => (t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);
/* the ridges, tuned to raag Bhupali: Sa Re Ga Pa Dha, up through the octaves from a low G */
const NOTES = Array.from({ length: 26 }, (_, i) => Math.round(98 * 2 ** (Math.floor(i / 5) + [0, 2, 4, 7, 9][i % 5] / 12) * 10) / 10);
const NEW_YEAR = new Date(2027, 0, 1);

export default function mount(page, signal) {
  const on = (el, type, fn, opt) => el.addEventListener(type, fn, { signal, ...opt });
  const cards = [...page.querySelectorAll('.card')].map((el) => ({
    el, slot: el.parentElement, cell: el.closest('.cell'), seen: false, near: false, over: false, from: 0, time: 3 + Math.random() * 4,
    heat: 0, px: 0, py: 0, tx: 0, ty: 0, back: 0, dial: .35, spin: 0, coin: Boolean(el.querySelector('[data-view=year],[data-view=roll],[data-view=slot],[data-view=over]')),
    art: [...el.querySelectorAll('.art')].map((a) => ({ el: a, view: a.dataset.view, crop: { zoom: +a.dataset.zoom, x: +a.dataset.x, y: +a.dataset.y, part: a.dataset.part } })),
  }));
  const of = new Map(cards.map((c) => [c.el, c]));
  let open = null, ribbon = null, raf = 0;

  /* The coin comes back the way it went, reeling its ribbon in, and then goes again */
  const again = (c) => { const now = performance.now(); if (c.coin && c.seen && c.cell.id !== 'coin-arch' && now - c.from > ROLL + 300) { c.back = now; c.from = now + BACK; } };

  /* ---------- What is on, and what is in sight ---------- */
  const set = (c, over) => {
    if (c.over === over) return; c.over = over; c.el.classList.toggle('is-on', over);
    if (over) again(c);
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
    if (calm.matches) return { time: 3, heat: 0, head: 1, px: 0, py: 0, roll: 0, rock: .05, glint: 1, dial: c.dial, pluck: c.pluck, shake: 0 };
    let t = Math.min(1, Math.max(0, (now - c.from) / (c.coin ? ROLL : RUN))), head = c.seen ? (c.coin ? .12 + .88 * ease(t) : .04 + .96 * ease(t)) : .04;
    if (c.coin && now < c.from && c.back) { t = 1 - mild(Math.min(1, (now - c.back) / BACK)); head = .12 + .88 * t; }
    if (c.cell.id === 'coin-arch') { const way = (c.spin % 2 + 2) % 2, k = way < 1 ? way : 2 - way; t = 1; head = c.seen ? .10 + .90 * mild(Math.min(1, Math.max(0, k * 1.16 - .08))) : .1; }      // over the arch and back, for as long as it is looked at
    const swing = c.time * .8;                                                                              // it rocks where it stands, and flashes once each time over
    return { time: c.time, heat: c.heat, head, px: c.px, py: c.py, roll: head * 26, rock: .13 * Math.sin(swing) * t, glint: Math.cos(swing) > 0 ? Math.exp(-(((Math.sin(swing) - .5) / .34) ** 2)) * (.35 + .65 * t) : 0, dial: c.dial, pluck: c.pluck, shake: now / 1000 };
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
      const head = pose(c, now).head, slot = c.cell.id === 'insert-coin', b = c.el.getBoundingClientRect(), pan = ((b.left + b.width * (.3 + .5 * head)) / innerWidth - .5) * 1.2;
      const speed = Math.abs(head - (c.head ?? head)) / Math.max(dt, .001); c.head = head;
      if ((!slot || head < .9) && speed > .012) loud = [Math.min(1, speed / .85), pan];
      if (head < .5) c.done = false;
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
    for (const c of shown) { c.heat += ((c.over ? 1 : 0) - c.heat) * k; c.px += (c.tx - c.px) * k; c.py += (c.ty - c.py) * k; c.time += dt * (1 + 2.2 * c.heat); if (c.seen) c.spin += dt / 3.1; if (c.pluck) for (let i = 0; i < 26; i++) c.pluck[i] *= Math.exp(-dt * 1.8); }
    turning(shown, dt, now);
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

  /* ---------- Play: the ridges are strings ---------- */
  play.pluck = new Float32Array(26); let last = -1;
  const strike = (n, v) => { play.pluck[n] = 1; SFX.pluck(NOTES[n], v, n / 13 - 1); if (calm.matches && ribbon) { paint(play, 0); play.pluck[n] = 0; } };
  const strum = (e) => {
    if (!ribbon) return; const b = play.art[0].el.getBoundingClientRect(), n = ribbon.ridge('sweep', pose(play, performance.now()), play.art[0].crop, b.width, b.height, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
    if (n >= 0 && n !== last) { if (last < 0) strike(n, .6); else { const way = Math.sign(n - last), many = Math.min(6, Math.abs(n - last)); for (let i = many - 1; i >= 0; i--) strike(n - way * i, .35 + .1 * many); } }
    last = n;
  };
  on(play.el, 'pointermove', strum); on(play.slot, 'pointermove', (e) => { if (!play.el.contains(e.target)) strum(e); }); on(play.el, 'pointerdown', (e) => { last = -1; strum(e); }); on(play.el, 'pointerleave', () => { last = -1; });

  /* ---------- Small change: the coin is a dial ---------- */
  const dial = page.querySelector('[data-dial]'), change = of.get(dial.closest('.card')), amount = page.querySelector('[data-amount]'); let set0 = 35, held = 0;
  function show0(v) { const n = Math.round(v); change.el.style.setProperty('--turn', `${-135 + v * 2.7}deg`); if (n !== +amount.textContent) { amount.textContent = n; if (change.over && n % 4 === 0) SFX.rim(350 + (v - 50)); } }
  on(dial, 'input', () => { set0 = +dial.value; held = performance.now(); if (calm.matches) { change.dial = set0 / 100; show0(set0); if (ribbon) paint(change, 0); } });
  function turning(shown, dt, now) {
    if (!shown.includes(change)) return;
    if (change !== open) set0 = change.over && change.tx ? 50 + 50 * change.tx : 42 + 34 * Math.sin(now / 2600); else if (!held) set0 = 42 + 34 * Math.sin(now / 2600);
    change.dial += (set0 / 100 - change.dial) * (1 - Math.exp(-dt * 7)); show0(change.dial * 100); if (!held || change !== open) dial.value = Math.round(set0);
  }

  /* ---------- Calling card: toss it ---------- */
  const card = page.querySelector('[data-toss]'), tossed = of.get(card.closest('.card')), side = page.querySelector('[data-side]'), role = page.querySelector('[data-role]'), ROLES = ['Brand designer', 'Digital designer', 'Side quester']; let halves = 0, up = false, turnNo = 0;
  function toss() {
    if (up) return; const from = halves, by = 3 + Math.floor(Math.random() * 2); halves += by; const heads = halves % 2 === 0, rest = `rotateX(${heads ? 0 : 180}deg)`;
    const land = () => { up = false; card.style.transform = rest; side.textContent = heads ? 'Heads.' : 'Tails.'; SFX.tink(.8, 350); if (tossed.seen) SFX.rattle(.4, 350); };
    if (calm.matches || !card.animate) { if (heads) role.textContent = ROLES[turnNo = (turnNo + 1) % 3]; land(); return; }
    up = true; side.textContent = '...'; SFX.tink(.5, 350); setTimeout(() => { if (heads) role.textContent = ROLES[turnNo = (turnNo + 1) % 3]; }, 350);
    const a = (from % 2) * 180, z = a + by * 180;
    card.animate([{ transform: `translateY(0) rotateX(${a}deg)`, easing: 'cubic-bezier(.2,.6,.4,1)' }, { transform: `translateY(-34%) scale(1.12) rotateX(${a + (z - a) * .55}deg)`, easing: 'cubic-bezier(.6,0,.8,.5)', offset: .5 }, { transform: `translateY(0) rotateX(${z}deg)` }], { duration: 950 }).onfinish = land;
  }
  on(page.querySelector('[data-flip]'), 'click', toss); on(tossed.slot, 'pointerenter', (e) => { if (e.pointerType === 'mouse' && !open) toss(); });

  /* ---------- The time, the day, and how long there is of the year ---------- */
  const say = (key, words) => { const el = page.querySelector(`[data-${key}]`); if (el.textContent !== words) el.textContent = words; };
  function tick() {
    const d = new Date(), left = Math.ceil((NEW_YEAR - d) / 36e5), days = Math.floor(left / 24);
    say('time', `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    say('day', `${d.toLocaleDateString('en-GB', { weekday: 'long' })} ${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'long' })}`);
    say('until', left > 48 ? `2027 in ${days} days` : left > 0 ? `2027 in ${left} hour${left === 1 ? '' : 's'}` : d.getFullYear() === 2027 && d.getMonth() === 0 ? 'Happy new year' : 'Good to see you');
  }
  tick(); const clock = setInterval(tick, 1000);

  /* ---------- One card, opened ----------
     The card itself is moved into the dialog, so it is never two things at once, and grows from where it was. */
  const show = page.querySelector('.show'), stage = show.querySelector('.show__stage'), name = show.querySelector('[data-name]');
  const fly = (el, a, ms) => { if (calm.matches || !el.animate) return null; const b = el.getBoundingClientRect(); return el.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
  const put = (c, still) => { stage.append(c.el); c.el.firstElementChild.inert = false; open = c; name.textContent = c.cell.querySelector('.cell__name').textContent; c.seen = true; c.el.classList.add('is-in'); set(c, true); if (c === tossed && !still) setTimeout(toss, 500); history.replaceState(null, '', `#${c.cell.id}`); if (calm.matches && ribbon) paint(c, 0); };
  const home = (c) => { c.slot.prepend(c.el); c.el.firstElementChild.inert = true; set(c, false); if (calm.matches && ribbon) paint(c, 0); };
  function bring(c, still) { const a = c.el.getBoundingClientRect(); show.showModal(); document.documentElement.classList.add('is-open'); put(c); if (!still) fly(c.el, a, 620); }
  function shut() {
    if (!open) return; const c = open, a = c.el.getBoundingClientRect(); open = null; show.close(); document.documentElement.classList.remove('is-open'); home(c);
    c.slot.scrollIntoView({ block: 'nearest' }); c.cell.classList.add('is-landing'); const f = fly(c.el, a, 480), down = () => c.cell.classList.remove('is-landing'); if (f) f.onfinish = f.oncancel = down; else down();
    c.slot.querySelector('.slot__open').focus({ preventScroll: true }); if (!c.slot.matches(':hover')) set(c, false); history.replaceState(null, '', location.pathname + location.search);
  }
  const saver = show.querySelector('[data-do=save]'); let saving = false;
  async function keep() {
    if (saving || !ribbon) return; saving = true; saver.textContent = 'Saving'; const c = open, s = pose(c, performance.now()); if (c.cell.id === 'coin-arch') s.head = 1;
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
  on(show, 'keydown', (e) => { if (open === play && /^[0-9]$/.test(e.key)) strike(5 + (+e.key + 9) % 10, .7); if (e.target === dial) return; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  const asked = cards.find((c) => `#${c.cell.id}` === location.hash); if (asked) bring(asked, true);

  signal.addEventListener('abort', () => { cancelAnimationFrame(raf); SFX.roll(0); SFX.dispose(); clearInterval(clock); sight.disconnect(); middle.disconnect(); if (open) { const c = open; open = null; show.close(); home(c); } if (ribbon) ribbon.destroy(); });
}
