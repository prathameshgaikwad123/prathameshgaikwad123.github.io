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
  /* ?ink: some of the cards lie still, engraved, and come alive in a coin that opens under the hand */
  const inky = /[?&]ink\b/.test(location.search); if (inky) page.classList.add('is-ink'); else page.querySelectorAll('.ink, .ink__edge').forEach((el) => { el.hidden = true; });
  /* ?gold: some of the cards in the new metal */
  const golden = /[?&]gold\b/.test(location.search); page.classList.toggle('is-gold', golden); if (!golden) page.querySelectorAll('.gold').forEach((el) => { el.hidden = true; });
  page.querySelectorAll('[data-only]').forEach((el) => { el.hidden = !golden; });
  const cards = [...page.querySelectorAll('.cell:not([hidden]) .card')].map((el) => ({
    el, slot: el.parentElement, cell: el.closest('.cell'), seen: false, near: false, over: false, from: 0, time: 3 + Math.random() * 4,
    heat: 0, px: 0, py: 0, tx: 0, ty: 0, back: 0, pull: 0, turned: 0, dial: .35, spin: 0, coin: Boolean(el.querySelector('[data-view=year],[data-view=roll],[data-view=slot],[data-view=over],[data-view=slide]')),
    ink: inky && Boolean(el.querySelector('.ink')) && !(golden && el.querySelector('.gold')), life: 0, cx: .5, cy: .5, laid: 0,
    art: [...el.querySelectorAll('.art')].filter((a) => (inky || !a.dataset.ink) && (el.querySelector('.gold') ? golden === Boolean(a.dataset.lux) : true)).map((a) => ({ el: a, ink: a.dataset.ink, view: a.dataset.view, crop: { zoom: +a.dataset.zoom, x: +a.dataset.x, y: +a.dataset.y, part: a.dataset.part, ink: a.dataset.ink, lux: golden && !a.dataset.ink } })),
  }));
  const of = new Map(cards.map((c) => [c.el, c])); cards.forEach((c) => { c.el.classList.toggle('has-ink', c.ink); c.el.classList.toggle('has-gold', golden && Boolean(c.el.querySelector('.gold'))); });
  let open = null, ribbon = null, raf = 0;

  /* The coin comes back the way it went, reeling its ribbon in, and then goes again */
  const again = (c) => { const now = performance.now(); if (c.coin && c.seen && !['coin-arch', 'slide'].includes(c.cell.id) && now - c.from > ROLL + 300) { c.back = now; c.from = now + BACK; } };

  /* ---------- What is on, and what is in sight ---------- */
  const set = (c, over) => {
    if (c.over === over) return; c.over = over; c.el.classList.toggle('is-on', over);
    if (over && !c.ink) again(c);
    if (!over) { c.tx = c.ty = 0; }
    if (c.ink && calm.matches) { c.life = over ? 1 : 0; if (ribbon) paint(c, 0); }
  };
  const sight = new IntersectionObserver((list) => list.forEach((e) => {
    const c = of.get(e.target); c.near = e.isIntersecting;
    if (!c.seen && e.intersectionRatio > .3) { c.seen = true; c.from = performance.now(); c.el.classList.add('is-in'); }
  }), { threshold: [0, .3] });
  /* with no mouse, the card in the middle of the screen is the one that is on */
  const middle = new IntersectionObserver((list) => { if (!matchMedia('(hover: hover)').matches) list.forEach((e) => { const c = of.get(e.target); if (c !== open) set(c, e.isIntersecting); }); }, { rootMargin: '-42% 0px -42% 0px' });
  cards.forEach((c) => {
    sight.observe(c.el); middle.observe(c.el);
    const here = (e) => { if (!c.ink) return; const b = c.el.getBoundingClientRect(); c.cx = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)); c.cy = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height)); };
    on(c.slot, 'pointerenter', (e) => { if (e.pointerType === 'mouse') { if (c.life < .02) here(e); set(c, true); } });
    on(c.slot, 'pointerleave', here);
    on(c.slot, 'pointerleave', (e) => { if (e.pointerType === 'mouse' && c !== open) set(c, false); });
    on(c.slot, 'focusin', () => set(c, true)); on(c.slot, 'focusout', () => { if (c !== open) set(c, false); });
    const lean = (e) => { const b = c.el.getBoundingClientRect(); c.tx = Math.max(-1, Math.min(1, (e.clientX - b.left) / b.width * 2 - 1)); c.ty = Math.max(-1, Math.min(1, (e.clientY - b.top) / b.height * 2 - 1)); };
    on(c.el, 'pointermove', lean); on(c.slot, 'pointermove', lean);
  });

  /* ---------- The ribbon ---------- */
  function pose(c, now) {
    if (calm.matches) return { time: 3, heat: 0, head: 1, px: 0, py: 0, roll: 0, rock: .05, glint: 1, dial: c.dial, pluck: c.pluck, shake: 0, code: c.code };
    let t = Math.min(1, Math.max(0, (now - c.from) / (c.coin ? ROLL : RUN))), head = c.seen ? (c.coin ? .12 + .88 * ease(t) : .04 + .96 * ease(t)) : .04;
    if (c.coin && now < c.from && c.back) { t = 1 - mild(Math.min(1, (now - c.back) / BACK)); head = .12 + .88 * t; }
    if (c.cell.id === 'slide') { t = 1; head = .31 + .69 * c.pull; }
    if (c.cell.id === 'coin-arch') { const way = (c.spin % 2 + 2) % 2, k = way < 1 ? way : 2 - way; t = 1; head = c.seen ? .10 + .90 * mild(Math.min(1, Math.max(0, k * 1.16 - .08))) : .1; }      // over the arch and back, for as long as it is looked at
    const swing = c.time * .8;                                                                              // it rocks where it stands, and flashes once each time over
    return { time: c.time, heat: c.heat, head, px: c.px, py: c.py, roll: head * 26, flat: c.cell.id === 'side-a', spin: c.turned, glide: c.turned * 1.4, rock: .13 * Math.sin(swing) * t * (c.ink ? c.life : 1), glint: Math.cos(swing) > 0 ? Math.exp(-(((Math.sin(swing) - .5) / .34) ** 2)) * (.35 + .65 * t) : 0, dial: c.dial, pluck: c.pluck, shake: now / 1000, code: c.code };
  }
  /* the coin-shaped opening: how far, and its ridged edge */
  function open_(c) {
    const w = c.el.clientWidth, h = c.el.clientHeight, x = c.cx * w, y = c.cy * h, far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + w * .02, size = far * c.life, st = c.el.style;
    st.setProperty('--r', `${size.toFixed(1)}px`); st.setProperty('--cx', `${x.toFixed(1)}px`); st.setProperty('--cy', `${y.toFixed(1)}px`);
    c.el.querySelectorAll('.ink__edge circle').forEach((o) => { o.setAttribute('cx', x); o.setAttribute('cy', y); o.setAttribute('r', size); o.style.opacity = size > 1 ? 1 : 0; });
  }
  function paint(c, now) {
    const s = pose(c, now), sharp = Math.min(devicePixelRatio || 1, 2);
    if (c.ink) open_(c);
    for (const a of c.art) {
      if (c.ink && (a.ink ? c.life > .999 : c.life < .001)) continue;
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
    for (const c of shown) { c.heat += ((c.over ? 1 : 0) - c.heat) * k; c.px += (c.tx - c.px) * k; c.py += (c.ty - c.py) * k; c.time += dt * (1 + 2.2 * c.heat); if (c.seen) c.spin += dt / 3.1;
      if (c.ink) { const to = c.over ? 1 : 0; c.life += Math.sign(to - c.life) * Math.min(Math.abs(to - c.life), Math.min(dt, .04) / (to ? .85 : .8) * (.25 + 1.5 * c.life)); if (!c.life) c.time -= dt * (1 + 2.2 * c.heat); } if (c.pluck) for (let i = 0; i < 26; i++) c.pluck[i] *= Math.exp(-dt * 1.8); }
    turning(shown, dt, now); spell(dt); slide(shown, dt, now); spinning(shown, dt); if (!open) roll(now, dt);
    listen(shown, now, dt);
    const asleep = (c, t) => { if (!c.ink || c.life || c.over || !c.live || t - c.from < ROLL + 200) { c.laid = 0; return false; } c.laid += 1; return c.laid > 3; };
    const first = shown.filter((c) => c.over || (c.ink && c.life) || !c.live || now - c.from < ROLL + 200), rest = shown.filter((c) => !first.includes(c) && !asleep(c, now)), n = Math.max(1, Math.floor(most) - first.length);
    first.forEach((c) => paint(c, now)); for (let i = 0; i < Math.min(n, rest.length); i++) paint(rest[next++ % rest.length], now);
    letters(now);
  }
  const all = () => { cards.forEach((c) => { if (ribbon) paint(c, 0); }); roll(0, 1); };
  const start = () => { cancelAnimationFrame(raf); if (calm.matches) { cards.forEach((c) => { c.seen = true; c.el.classList.add('is-in'); }); all(); } else { then = performance.now(); raf = requestAnimationFrame(frame); } };
  on(calm, 'change', start); on(window, 'resize', () => { if (calm.matches) all(); });
  import('./ribbon.js').then((m) => m.makeRibbon({ lux: golden, ink: inky })).then((r) => { if (signal.aborted) return r.destroy(); ribbon = r; if (golden) { cards.forEach((c) => c.art.forEach((a) => { if (!a.ink) a.view = r.turned(a.view); })); r.say(who.value.trim() || 'Made to be played with'); } cards.forEach((c) => { if (c.seen) c.from = performance.now(); }); return start(); })
    .catch(() => { page.classList.add('is-flat'); cards.forEach((c) => c.el.classList.add('is-in')); });       // the pictures behind it stay

  /* ---------- Play: the letters gain weight as the light goes under them ---------- */
  const play = cards.find((c) => c.el.dataset.card === 'play'), glyphs = [...play.el.querySelectorAll('[data-letter]')];
  function letters(now) {
    if (!play.near && play !== open) return;
    glyphs.forEach((g, i) => { const mine = (i + .5) / glyphs.length * 2 - 1, near = Math.exp(-(((play.px - mine) / .5) ** 2)), wave = .5 + .5 * Math.sin(now / 900 - i * 1.1); g.style.fontVariationSettings = `"wght" ${Math.round(700 - 300 * (play.heat * near + (1 - play.heat) * wave * .55))}`; });
  }

  /* ---------- Play: the ridges are strings ---------- */
  play.pluck = new Float32Array(26); let last = -1;
  const strike = (n, v) => { play.pluck[n] = 1; SFX.pluck(NOTES[n], v, n / 13 - 1); note(n); if (calm.matches && ribbon) { paint(play, 0); play.pluck[n] = 0; } };
  const strum = (e) => {
    if (!ribbon) return; const b = play.art[0].el.getBoundingClientRect(), n = ribbon.ridge(play.art[0].view, pose(play, performance.now()), play.art[0].crop, b.width, b.height, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
    if (n >= 0 && n !== last) { if (last < 0) strike(n, .6); else { const way = Math.sign(n - last), many = Math.min(6, Math.abs(n - last)); for (let i = many - 1; i >= 0; i--) strike(n - way * i, .35 + .1 * many); } }
    last = n;
  };
  on(play.el, 'pointermove', strum); on(play.slot, 'pointermove', (e) => { if (!play.el.contains(e.target)) strum(e); }); on(play.el, 'pointerdown', (e) => { last = -1; strum(e); }); on(play.el, 'pointerleave', () => { last = -1; });

  /* A tune, kept as two letters a note: which ridge, and how long since the last in steps of 60 ms. It is short enough to be an address */
  const [recBtn, hearBtn, sendBtn] = ['rec', 'hear', 'send'].map((k) => page.querySelector(`[data-${k}]`)), asked0 = new URLSearchParams(location.search);
  let tune = /^([a-z][0-9a-z]){1,64}$/.test(asked0.get('tune') || '') ? asked0.get('tune') : '', taping = false, lastNote = 0, playing = [];
  const share = async (btn, url, was) => { try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); btn.textContent = 'Copied'; } } catch (e) { if (e.name !== 'AbortError') btn.textContent = 'Not copied'; } setTimeout(() => { btn.textContent = was; }, 1600); };
  const link = (key, value, id) => `${location.origin}${location.pathname}?${key}=${encodeURIComponent(value)}#${id}`;
  const quiet = () => { playing.forEach(clearTimeout); playing = []; if (needle) spin(false); };
  const tuned = () => { recBtn.textContent = taping ? 'Stop' : tune ? 'Record again' : 'Record'; hearBtn.hidden = sendBtn.hidden = taping || !tune; };
  function note(n) { if (!taping) return; const now = performance.now(), gap = lastNote ? Math.min(35, Math.round((now - lastNote) / 60)) : 0; lastNote = now; tune += String.fromCharCode(97 + n) + gap.toString(36); if (tune.length >= 128) { taping = false; tuned(); } }
  on(recBtn, 'click', () => { quiet(); taping = !taping; if (taping) { tune = ''; lastNote = 0; } tuned(); });
  on(hearBtn, 'click', () => { quiet(); let at = 60; for (let i = 0; i < tune.length; i += 2) { const n = tune.charCodeAt(i) - 97; at += parseInt(tune[i + 1], 36) * 60; playing.push(setTimeout(() => strike(n, .6), at)); } });
  on(sendBtn, 'click', () => share(sendBtn, link('tune', tune, 'play'), 'Copy link'));
  tuned();

  /* ---------- Your name ----------
     Two ridges a letter, each one of six widths, between a plain ridge at either end; a short name is said again until they are used up. */
  const who = page.querySelector('[data-who]'), named = of.get(who.closest('.card')), WIDTHS = [.28, .55, 1, 1.8, 3, 4.6]; named.pluck = new Float32Array(26);
  const letterOf = (ch) => { const n = ch.toUpperCase().charCodeAt(0) - 65; return n >= 0 && n < 26 ? n : ch.codePointAt(0) % 30; };
  const lettersIn = () => { const l = [...who.value.normalize('NFC')].filter((ch) => ch.trim()); return l.length ? l.slice(0, 12) : [' ']; };
  function widths() { const l = lettersIn(), w = [1]; for (let i = 0; i < 12; i++) { const n = letterOf(l[i % l.length]); w.push(WIDTHS[Math.floor(n / 6)] , WIDTHS[n % 6]); } w.push(1); const all = w.reduce((a, b) => a + b, 0); let at = 0; return Float32Array.from([0, ...w.map((v) => (at += v / all))]); }
  let goal = widths(); named.code = Float32Array.from(goal);
  function spell(dt) { const k = 1 - Math.exp(-dt * 9); for (let i = 0; i < 27; i++) named.code[i] += (goal[i] - named.code[i]) * k; }
  const say1 = (i, ch) => { for (let j = i % 12; j < 12; j += lettersIn().length) { named.pluck[1 + j * 2] = 1; named.pluck[2 + j * 2] = 1; } SFX.pluck(NOTES[6 + letterOf(ch) % 15], .6, i / 8 - .6); };
  const inkName = page.querySelector('[data-inked-name]'), inkNo = page.querySelector('[data-inked-no]');
  const number = () => { inkName.textContent = who.value.trim(); inkNo.textContent = `PG ${String(lettersIn().reduce((a, ch) => (a * 31 + letterOf(ch) + 7) % 99999989, 17)).padStart(8, '0').replace(/(\d{4})/, '$1 ')}`; }; number();
  function rename(sound) { who.setAttribute('value', who.value); number(); named.laid = 0; if (ribbon) ribbon.say(who.value.trim() || 'Made to be played with'); goal = widths(); if (calm.matches) { named.code = Float32Array.from(goal); if (ribbon) paint(named, 0); } const l = lettersIn(); if (sound && who.value) say1(l.length - 1, l[l.length - 1]); }
  on(who, 'input', () => rename(true));
  on(page.querySelector('[data-hear-name]'), 'click', () => { quiet(); lettersIn().forEach((ch, i) => playing.push(setTimeout(() => say1(i, ch), 60 + i * 190))); });
  on(page.querySelector('[data-send-name]'), 'click', (e) => share(e.currentTarget, link('name', who.value.trim(), 'your-name'), 'Copy link'));
  if (asked0.get('name')) { who.value = [...asked0.get('name')].slice(0, 12).join(''); rename(false); named.code = Float32Array.from(goal); }

  /* ---------- One roll ----------
     The same ribbon runs the length of the page, behind the cards, and is seen between them. The coin keeps
     level with the reader: going down it pays the ribbon out, going back up it takes it in. */
  const long = page.querySelector('[data-long]'), pen = long.getContext('2d'); let way = [], reach = 0, coinAt = 0, drawnAt = -1;
  const SCREEN = 900;                                     // px of ribbon that count as one length of light
  function survey() {
    const top = scrollY, W = innerWidth, pts = [], rows = []; way = [];
    cards.forEach((c) => { const b = c.slot.getBoundingClientRect(), y = b.top + top, last = rows[rows.length - 1]; if (last && Math.abs(last[0] - y) < 40) last[1] = Math.max(last[1], b.bottom + top); else rows.push([y, b.bottom + top]); });
    const head = rows[0][0], foot = page.querySelector('.end').getBoundingClientRect(), one = W < 640;
    if (one) pts.push([W * 1.12, head * .34], [W * .90, head * .46], [W * .84, head * .70], [W * .78, head * .95]); else pts.push([W * 1.06, -head * .10], [W * .70, head * .16], [W * .60, head * .52], [W * .66, head * .86]);
    rows.forEach(([a, b], i) => { const x = W * (i % 2 ? (one ? .80 : .875) : (one ? .56 : .27)), next = rows[i + 1]; pts.push([W * (i % 2 ? .62 : .5), (a + b) / 2]); if (next) pts.push([x, (b + next[0]) / 2]); });
    const fy = foot.top + top; pts.push([W * (one ? .70 : .60), fy + foot.height * .10], [W * (one ? .52 : .47), fy + foot.height * .36], [W * (one ? .62 : .58), fy + foot.height * .60]);
    const curve = (t) => { const n = pts.length - 1, q = Math.min(n - 1e-6, t * n), i = Math.floor(q), f = q - i, g = (k) => pts[Math.max(0, Math.min(n, k))], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return [0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f)); };
    let was = null, len = 0, kept = -99; for (let i = 0; i <= 4000; i++) { const p = curve(i / 4000); if (was) len += Math.hypot(p[0] - was[0], p[1] - was[1]); was = p; if (len - kept >= 22) { kept = len; way.push([p[0], p[1], len]); } }
    reach = way.length - 1; coinAt = Math.min(coinAt, reach); drawnAt = -1;
  }
  const level = () => {                                   // how far along the coin should be, for where the page is
    const most0 = Math.max(1, document.documentElement.scrollHeight - innerHeight), t = Math.min(1, scrollY / most0), y = scrollY + innerHeight * .46 + t * (way[reach][1] - most0 - innerHeight * .46);
    if (t > .995) return reach; let a = 0, b = reach; while (a < b) { const m = (a + b) >> 1; if (way[m][1] < y) a = m + 1; else b = m; } return a;
  };
  function roll(now, dt) {
    if (!ribbon || !way.length) return; const to = level(); coinAt += (to - coinAt) * (calm.matches ? 1 : 1 - Math.exp(-dt * 4.2));
    const W = innerWidth, H = long.clientHeight, by = Math.min(devicePixelRatio || 1, 2, 2200 / W), w = Math.round(W * by), h = Math.round(H * by), end = Math.max(6, Math.floor(coinAt));
    if (long.width !== w || long.height !== h) { long.width = w; long.height = h; }
    let i0 = end; while (i0 > 0 && way[i0][1] > scrollY - 260) i0 -= 1; i0 = Math.min(i0, end - 6);
    let i1 = end; while (i1 > i0 + 6 && way[i1][1] > scrollY + H + 420) i1 -= 1;
    const unit = Math.max(12, Math.min(23, W * .0155)), far = ribbon.far(unit, H), step0 = Math.max(1, Math.floor((i1 - i0) / 70)), path = [];
    for (let i = i0; i < i1; i += step0) path.push([way[i][0] / W, (way[i][1] - scrollY) / H, far, .80]);
    const f = i1 === end ? coinAt - end : 0, a = way[i1], b = way[Math.min(reach, i1 + 1)], tip = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; path.push([tip[0] / W, (tip[1] - scrollY) / H, far, .80]);
    const from = way[i0][2] / SCREEN, upTo = tip[2] / SCREEN, swing = now / 1250;
    ribbon.draw(pen, 'page', { path, from, long: upTo - from, head: i1 === end ? upTo : way[end][2] / SCREEN, time: calm.matches ? 3 : now / 1000, heat: 0, px: 0, py: 0, dial: 0, roll: tip[2] / (unit * 2.6), rock: calm.matches ? 0 : .09 * Math.sin(swing), glint: calm.matches ? .8 : Math.cos(swing) > 0 ? Math.exp(-(((Math.sin(swing) - .5) / .34) ** 2))  : 0 }, { lux: golden });
  }
  const plot = new ResizeObserver(() => { survey(); if (calm.matches) roll(0, 1); }); plot.observe(page.querySelector('main'));
  on(window, 'scroll', () => { if (calm.matches && !open) roll(0, 1); }, { passive: true });
  on(page.querySelector('[data-rewind]'), 'click', () => window.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }));

  /* ---------- Small change: the coin is a dial ---------- */
  const dial = page.querySelector('[data-dial]'), change = of.get(dial.closest('.card')), amount = page.querySelector('[data-amount]'); let set0 = 35, held = 0;
  function show0(v) { const n = Math.round(v); change.el.style.setProperty('--turn', `${-135 + v * 2.7}deg`); if (n !== +amount.textContent) { amount.textContent = n; if (change.over && n % 4 === 0) SFX.rim(350 + (v - 50)); } }
  on(dial, 'input', () => { set0 = +dial.value; held = performance.now(); if (calm.matches) { change.dial = set0 / 100; show0(set0); if (ribbon) paint(change, 0); } });
  function turning(shown, dt, now) {
    if (!shown.includes(change)) return;
    if (change !== open) set0 = change.over && change.tx ? 50 + 50 * change.tx : 42 + 34 * Math.sin(now / 2600); else if (!held) set0 = 42 + 34 * Math.sin(now / 2600);
    change.dial += (set0 / 100 - change.dial) * (1 - Math.exp(-dt * 7)); show0(change.dial * 100); if (!held || change !== open) dial.value = Math.round(set0);
  }

  /* ---------- Slide: the coin is pulled along, and lays the ribbon as it goes ---------- */
  const grip = page.querySelector('[data-slide]'), slider = of.get(grip.closest('.card')), slid = page.querySelector('[data-slid]'), goBtn = page.querySelector('[data-go]'); let pulled = 0;
  const arrive = (yes) => { if (!slider || slider.there === yes) return; slider.there = yes; slider.el.classList.toggle('is-there', yes); slid.innerHTML = yes ? 'Hello,<br>you' : 'Slide to<br>say hello'; goBtn.tabIndex = yes ? 0 : -1; };
  on(grip, 'input', () => { pulled = grip.value / 100; if (calm.matches && slider) { slider.pull = pulled; arrive(pulled > .97); if (ribbon) paint(slider, 0); } });
  on(grip, 'change', () => { if (pulled < .97 && !calm.matches) { pulled = 0; grip.value = 0; } });                       // let go too soon, and it rolls back
  function slide(shown, dt, now) {
    if (!slider || !shown.includes(slider)) return; if (slider !== open) pulled = slider.over && slider.tx ? .5 + .5 * slider.tx : .5 - .5 * Math.cos(now / 2300);
    slider.pull += (pulled - slider.pull) * (1 - Math.exp(-dt * 7)); arrive(slider.pull > .95);
  }

  /* ---------- Side A: a record, and it plays ---------- */
  const spinBtn = page.querySelector('[data-spin]'), record = of.get(spinBtn.closest('.card')), TUNE = [10, 11, 12, 13, 14, 15, 14, 13, 12, 13, 12, 11, 10, 12, 11, 10, 9, 10, 8, 9, 10, 11, 12, 10]; let beat = 0, needle = 0, pace = .25;
  const spin = (go) => { clearInterval(needle); needle = 0; if (go) { const next = () => SFX.pluck(NOTES[TUNE[beat++ % TUNE.length]], .6, 0); next(); needle = setInterval(next, 330); } spinBtn.textContent = go ? 'Stop' : 'Play'; };
  on(spinBtn, 'click', () => spin(!needle));
  function spinning(shown, dt) { if (!record || !shown.includes(record)) return; pace += ((needle ? 3.4 : record.over ? 1.4 : .3) - pace) * (1 - Math.exp(-dt * 2.5)); record.turned += dt * pace; }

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
  const put = (c, still) => { stage.append(c.el); c.el.querySelector('.card__in').inert = false; open = c; name.textContent = c.cell.querySelector('.cell__name').textContent; c.seen = true; c.el.classList.add('is-in'); set(c, true); if (c === tossed && !still) setTimeout(toss, 500); if (!still) history.replaceState(null, '', `${location.pathname}#${c.cell.id}`); if (c === named && !still && matchMedia('(hover: hover)').matches) setTimeout(() => { if (open === named) who.select(); }, 650); if (calm.matches && ribbon) paint(c, 0); };
  const home = (c) => { c.slot.prepend(c.el); c.el.querySelector('.card__in').inert = true; set(c, false); if (calm.matches && ribbon) paint(c, 0); };
  function bring(c, still) { const a = c.el.getBoundingClientRect(); show.showModal(); document.documentElement.classList.add('is-open'); put(c, still); if (!still) fly(c.el, a, 620); }
  function shut() {
    if (!open) return; quiet(); taping = false; tuned(); const c = open, a = c.el.getBoundingClientRect(); open = null; show.close(); document.documentElement.classList.remove('is-open'); home(c);
    c.slot.scrollIntoView({ block: 'nearest' }); c.cell.classList.add('is-landing'); const f = fly(c.el, a, 480), down = () => c.cell.classList.remove('is-landing'); if (f) f.onfinish = f.oncancel = down; else down();
    c.slot.querySelector('.slot__open').focus({ preventScroll: true }); if (!c.slot.matches(':hover')) set(c, false); history.replaceState(null, '', location.pathname);
  }
  const saver = show.querySelector('[data-do=save]'); let saving = false;
  async function keep() {
    if (saving || !ribbon) return; saving = true; saver.textContent = 'Saving'; const c = open, s = pose(c, performance.now()); if (c.cell.id === 'coin-arch') s.head = 1;
    try { const m = await import('./save.js'); await m.default(c.el, c.cell.id + (c.el.classList.contains('has-gold') ? '-gold' : ''), (ctx, i) => { const a = c.art.filter((o) => !o.ink)[i]; ribbon.draw(ctx, a.view, s, a.crop); }); saver.textContent = 'Saved'; } catch (e) { saver.textContent = 'Not saved'; }
    saving = false; setTimeout(() => { if (!saving) saver.textContent = 'Save image'; }, 1800);
  }
  const hush = page.querySelector('[data-sound]'); on(hush, 'click', () => { const off = !SFX.muted; SFX.setMuted(off); hush.textContent = off ? 'Sound off' : 'Sound on'; hush.setAttribute('aria-pressed', String(!off)); });
  function step(by) {
    quiet(); taping = false; tuned(); const was = open, c = cards[(cards.indexOf(was) + by + cards.length) % cards.length]; home(was); put(c);
    if (!calm.matches && c.el.animate) c.el.animate([{ transform: `translateX(${by * 6}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  cards.forEach((c) => on(c.slot.querySelector('.slot__open'), 'click', () => bring(c)));
  on(show, 'cancel', (e) => { e.preventDefault(); shut(); });
  on(show, 'click', (e) => { const act = e.target.closest('[data-do]'); if (act) ({ save: keep, close: shut, back: () => step(-1), next: () => step(1) })[act.dataset.do](); else if (e.target === show || e.target === stage) shut(); });
  on(show, 'keydown', (e) => { if (open === play && /^[0-9]$/.test(e.key)) strike(5 + (+e.key + 9) % 10, .7); if (e.target === dial || e.target === who || e.target === grip) return; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  const asked = cards.find((c) => `#${c.cell.id}` === location.hash); if (asked) bring(asked, true);

  signal.addEventListener('abort', () => { cancelAnimationFrame(raf); SFX.roll(0); SFX.dispose(); clearInterval(clock); plot.disconnect(); quiet(); sight.disconnect(); middle.disconnect(); if (open) { const c = open; open = null; show.close(); home(c); } if (ribbon) ribbon.destroy(); });
}
