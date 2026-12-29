/* Throwing money at the problem. The problem is a furious ball of scribble. It eats the money and gets bigger. What works is
   finding the loose thread and pulling: it was one line all along. The ball really is one line, and its length is a number:
   coins add to it, and what is pulled out of it goes on to the thread. */

import './problem.css';

const MOST = 1500, T = 30;

export default async function problem(host) {
  const { sound, clamp, ease, rand, smooth } = host, sheet = host.flat(), { ctx } = sheet, coins = await host.coins();
  let R0 = 100, home = [0, 0], floor = 0, rc = 26, B, spent = 0, eaten = [], flying = [], loose = [], state = 'ball', since = 0, held = null, aim = null, look = [0, 0], blink = 3, shut = 0, hurt = 0, hint = 0, taut = 0, told = 0, spin = 0, anger = 0, pulled = 0, eyes = null, supply = 5, round = 0;
  const tx = new Float32Array(T), ty = new Float32Array(T), ox = new Float32Array(T), oy = new Float32Array(T), px = new Float32Array(MOST), py = new Float32Array(MOST), growl = sound.voice('sawtooth', { room: .1 }), zip = sound.voice('noise', { q: 3, room: .1 });
  const fresh = () => { B = { len: 1, x: home[0], y: home[1], sq: 0, vs: 0, a: 0, b: 0, seed: rand(0, 50), grow: 0 }; eyes = null; taut = 0; pulled = 0; state = 'ball'; since = 0; eaten = []; hint = 0; for (let i = 0; i < T; i++) { tx[i] = ox[i] = home[0] + R0 * .3; ty[i] = oy[i] = home[1] + R0 + i * 5; } };
  const size = () => R0 * Math.sqrt(Math.max(0, B.len)) * smooth(0, .7, B.grow);
  /* the ball at one place along its line: a slow great circle, tumbling, with quicker ones on top, so that it lies like wool with some hairs out */
  function lay(t) {
    const n = Math.floor(clamp(B.len, .02, 2.2) / 2.2 * (MOST - 260)) + 200, r = size(), churn = t * (.30 + anger * .5) + spin, s = B.seed;
    for (let i = 0; i < n; i++) {
      const u = i * .205 + s, a = u * 1.0 + churn * .5, tilt = u * .137 + Math.sin(u * .021) * 3 + churn * .16, hair = Math.sin(u * .77 + s) * Math.sin(u * .193), k = .80 + .20 * Math.sin(u * .313 + t * .8) + .34 * Math.max(0, hair - .72) * (1 + anger); let X = Math.cos(a) * k, Y = Math.sin(a) * k, Z = Math.sin(u * .41) * .35;
      const ct = Math.cos(tilt), st = Math.sin(tilt), cy = Math.cos(u * .083 + churn * .3), sy = Math.sin(u * .083 + churn * .3); const Y2 = Y * cy - Z * sy, Z2 = Y * sy + Z * cy; Y = Y2; const X2 = X * ct - Y * st; Y = X * st + Y * ct; X = X2 + Z2 * .12; const j = Math.sin(t * 31 + i * 2.3) * .006 * anger;
      px[i] = B.x + (X + j) * r * (1 + B.sq); py[i] = B.y + (Y + j) * r * (1 - B.sq);
    } return n;
  }
  const stock = () => { const x0 = host.narrow ? host.w * .13 : host.w * .50, y = host.narrow ? host.h * .605 : floor - rc * 1.2; return Array.from({ length: 5 }, (_, i) => [x0 + i * rc * 2.2, y]); };
  function toss(x, y, vx, vy) { flying.push({ x, y, vx, vy, turn: 0, vt: rand(9, 16), a: rand(0, 6), born: host.t }); supply = 0; sound.hiss({ band: 1400, to: 2600, attack: .03, decay: .12, gain: .05 }); host.session.add('coins', 1); }
  function throwAt(X, Y) { if (state !== 'ball') return; const [x, y] = stock()[0], G = 1500, t = .62; toss(x, y, (X - x) / t, (Y - y) / t - G * t / 2); }
  function gulp() {
    spent++; B.len = Math.min(2.2, B.len + .13); B.vs += 3.4; anger = Math.min(1, anger + .16); eaten.push({ u: rand(0, 6.28), k: rand(.2, .7), born: host.t }); sound.tone(190 - spent * 8, { to: 70, decay: .16, gain: .22 }); sound.tone(330 - spent * 10, { at: .10, to: 120, decay: .1, gain: .08 }); host.buzz(15);
    const say = ['It ate it.', 'It’s bigger.', 'Same problem, more expensive.', 'It likes it.', 'There’s a loose thread.'][Math.min(4, spent - 1)]; host.say(`${host.rupees(spent * 5000)} so far. ${say}`); if (spent >= 4) hint = 1;
  }
  const grabbed = () => held && host.hand.down;
  host.button('Throw a coin', () => throwAt(B.x + rand(-.4, .4) * R0, B.y + rand(-.4, .4) * R0)); host.button('Pull the thread', () => { if (state === 'ball') auto = 2.6; }, { quiet: true }); let auto = 0;

  function unravel(d) {                                              // d: px of line pulled out of the ball
    B.len -= d / (R0 * 15); pulled += d; spin += d * .010; anger = Math.max(0, anger - d * .0006); B.vs += d * .0009 * Math.sin(host.t * 40); if (told < 1 && pulled > 200) { told = 1; host.say('Keep pulling.'); }
    while (eaten.length && B.len < 1 + eaten.length * .13 - .3) { eaten.pop(); loose.push({ x: B.x, y: B.y + size() * .4, vx: rand(-160, 160), vy: rand(-200, 60), turn: 0, vt: rand(6, 12), a: 0 }); sound.clink(.5); }
    if (B.len < .035) { state = 'pop'; since = 0; held = null; auto = 0; const r = Math.max(26, R0 * .2); eyes = [-1, 1].map((s) => ({ x: B.x + s * r * .8, y: B.y, vx: s * rand(.05, .10) * host.w, vy: -rand(180, 330), a: 0 })); sound.tone(700, { to: 180, decay: .12, gain: .16 }); host.buzz(30); }
  }
  const eyeR = () => Math.max(19, R0 * .20);
  return {
    size() { const { w, h, narrow } = host; R0 = narrow ? w * .31 : Math.min(h * .27, w * .20); home = narrow ? [w * .52, h * .30] : [w * .655, h * .41]; floor = narrow ? h * .62 : h - 34; rc = narrow ? 19 : 26; fresh(); B.grow = host.calm ? .7 : 0; },
    step(dt, t) {
      since += dt; supply = Math.min(1, supply + dt * 3); hurt = Math.max(0, hurt - dt); blink -= dt; if (blink < 0) { blink = rand(1.6, 5); shut = .13; } shut = Math.max(0, shut - dt); const h = host.hand;
      B.vs += (-B.sq * 260 - B.vs * 9) * dt; B.sq = clamp(B.sq + B.vs * dt, -.3, .3); anger = ease(anger, .12 + Math.min(.5, spent * .06), .5, dt);
      if (state === 'ball') {
        B.grow = Math.min(.7, B.grow + dt * .55); const r = size(), shy = host.calm ? 0 : Math.sin(t * 1.3) * 4; B.x = ease(B.x, home[0] + shy + (held ? (h.x - home[0]) * .05 : 0), 5, dt); B.y = ease(B.y, home[1] + Math.sin(t * 1.9) * 4, 5, dt);
        /* the loose end */
        const X = B.x + r * .30, Y = B.y + r * .80, seg = R0 * .045; let draw = 0; if (auto) { auto = Math.max(0, auto - dt); draw = 1700 * dt; unravel(draw); if (state !== 'ball') return; }
        for (let i = 1; i < T; i++) { const vx = (tx[i] - ox[i]) * .97, vy = (ty[i] - oy[i]) * .97; ox[i] = tx[i]; oy[i] = ty[i]; tx[i] += vx + (hint && !held ? Math.sin(t * 7 - i * .3) * i * .022 : Math.sin(t * 2.3 - i * .25) * i * .004); ty[i] += vy + 900 * dt * dt; }
        tx[0] = X; ty[0] = Y; if (grabbed()) { const d = Math.hypot(h.x - X, h.y - Y), slack = T * seg; if (d > slack) unravel((d - slack) * .55 + 120 * dt); tx[T - 1] = h.x; ty[T - 1] = h.y; }
        for (let q = 0; q < 14; q++) for (let i = 0; i < T - 1; i++) { const dx = tx[i + 1] - tx[i], dy = ty[i + 1] - ty[i], l = Math.hypot(dx, dy) || 1, f = (l - seg) / l, a = i === 0 ? 0 : i + 1 === T - 1 && grabbed() ? 1 : .5, b = i + 1 === T - 1 && grabbed() ? 0 : i === 0 ? 1 : .5; tx[i] += dx * f * a; ty[i] += dy * f * a; tx[i + 1] -= dx * f * b; ty[i + 1] -= dy * f * b; }
      } else if (state === 'pop') {
        for (const e of eyes) { e.vy += 1700 * dt; e.x += e.vx * dt; e.y += e.vy * dt; const f = lineY() - eyeR() - 2; if (e.y > f) { e.y = f; if (Math.abs(e.vy) > 90) { sound.tone(320, { to: 180, decay: .06, gain: .08 }); } e.vy *= -.45; if (Math.abs(e.vy) < 60) e.vy = 0; e.vx *= 1 - 2.4 * dt; } e.x = clamp(e.x, eyeR() + 8, host.w - eyeR() - 8); }
        const a = eyes[0], b = eyes[1], d = b.x - a.x, m = eyeR() * 2.1; if (Math.abs(d) < m) { a.x -= (m - d) / 2; b.x += (m - d) / 2; }
        if (since > .55) { if (!taut) { sound.pluck(sound.note(5), .9, 0, { room: .6 }); host.shake(.12); } taut = Math.min(1, taut + dt / .22); } if (since > 1.6 && told < 2) { told = 2; host.say('It was one line all along.'); }
        if (since > 6.6) { round++; told = 0; spent = 0; loose = []; B.seed = rand(0, 90); fresh(); B.grow = 0; anger = .5; host.say('New problem.'); }
      }
      for (const c of flying) { c.vy += 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.turn += c.vt * dt; if (state === 'ball' && t - c.born > .15 && Math.hypot(c.x - B.x, c.y - B.y) < size() * .75) { c.done = true; gulp(); } if (c.y > host.h + 60 || c.x < -90 || c.x > host.w + 90) { c.done = true; if (c.y > host.h) sound.clink(.3, host.pan(c.x)); } } flying = flying.filter((c) => !c.done);
      for (const c of loose) { c.vy += 1700 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.turn += c.vt * dt; if (c.y > floor - rc * .6) { c.y = floor - rc * .6; if (Math.abs(c.vy) > 120) sound.clink(.4, host.pan(c.x)); c.vy *= -.35; if (Math.abs(c.vy) < 50) c.vy = 0; c.vx *= 1 - 2.5 * dt; c.vt = ease(c.vt, 0, 5, dt); c.turn = ease(c.turn, 0, 4, dt); } }
      const see = flying[0] || (held ? { x: tx[8], y: ty[8] } : h.over ? h : null), fx = eyes ? (eyes[0].x + eyes[1].x) / 2 : B.x, fy = eyes ? eyes[0].y : B.y, ang = see ? Math.atan2(see.y - fy, see.x - fx) : t * .6, far = see ? 1 : .55 + .4 * Math.sin(t * .9); look[0] = ease(look[0], Math.cos(ang) * far, 14, dt); look[1] = ease(look[1], Math.sin(ang) * far, 14, dt);
      growl.set({ f: 46 + Math.sin(t * 23) * 6, gain: state === 'ball' ? .006 + anger * .018 : 0, cut: 260 }, .1); const run = (grabbed() || auto) && state === 'ball' ? clamp(Math.hypot(h.vx, h.vy) / 1800 + (auto ? .7 : 0)) : 0; zip.set({ gain: run * .14, cut: 700 + run * 1700 }, .03);
    },
    draw(t) {
      sheet.clear(); const heavy = host.narrow ? 2.1 : 3; ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = '#111010';
      if (state === 'ball') {
        const n = lay(t), r = size();
        /* the same line again inside itself, twice, turned: wool goes a long way down */
        const run = (a, b, w) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(px[a], py[a]); for (let i = a + 1; i < b - 1; i++) ctx.quadraticCurveTo(px[i], py[i], (px[i] + px[i + 1]) / 2, (py[i] + py[i + 1]) / 2); ctx.stroke(); };
        for (const [a, k] of [[1.1, .90], [2.4, .80], [3.9, .68]]) { ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(a); ctx.scale(k, k); ctx.translate(-B.x, -B.y); run(0, n, heavy); ctx.restore(); }
        run(0, Math.floor(n * .6), heavy); run(Math.floor(n * .6), n, heavy * 1.6);
        for (const c of eaten) coins.draw(ctx, B.x + Math.cos(c.u + spin * .3 + t * .2) * r * c.k, B.y + Math.sin(c.u + spin * .3 + t * .2) * r * c.k, rc * .9, t + c.u, c.u); if (eaten.length) { ctx.lineWidth = heavy; ctx.beginPath(); const a = Math.floor(n * .3); ctx.moveTo(px[a], py[a]); for (let i = a + 1; i < Math.min(n, a + 260); i++) ctx.lineTo(px[i], py[i]); ctx.stroke(); }
        ctx.lineWidth = heavy * 1.5; ctx.beginPath(); ctx.moveTo(tx[0], ty[0] - r * .1); for (let i = 1; i < T - 1; i++) ctx.quadraticCurveTo(tx[i], ty[i], (tx[i] + tx[i + 1]) / 2, (ty[i] + ty[i + 1]) / 2); ctx.stroke(); const ex = tx[T - 1], ey = ty[T - 1]; if (!grabbed()) { ctx.beginPath(); ctx.arc(ex + 9, ey, 9, Math.PI, Math.PI * 2.7); ctx.stroke(); }
        heap(heavy, t); const e = eyeR() * clamp(.45 + size() / R0 * .55, .5, 1.25), wide = held || auto ? 1.18 : 1; eye(B.x - e * 1.18, B.y - e * .2, e * wide, hurt > 0, t); eye(B.x + e * 1.12, B.y - e * .45, e * .88 * wide, false, t);
      } else { line(heavy); for (const [i, q] of eyes.entries()) eye(q.x, q.y, eyeR() * (i ? .88 : 1), false, t); }
      for (const c of loose) coins.draw(ctx, c.x, c.y, rc, c.turn, c.a); for (const c of flying) coins.draw(ctx, c.x, c.y, rc, c.turn, c.a);
      if (state === 'ball') stock().forEach(([x, y], i) => coins.draw(ctx, x + (1 - supply) * rc * 2.2, y, rc * (i === 4 ? supply : 1), 0)); if (aim) coins.draw(ctx, aim.x, aim.y, rc * 1.1, 0);
    },
    down(p) {
      if (state !== 'ball') return; let best = 1e9; for (let i = 6; i < T; i++) best = Math.min(best, Math.hypot(p.x - tx[i], p.y - ty[i])); if (best < 46) { held = p; hint = 0; sound.tone(300, { decay: .05, gain: .05 }); return; }
      if (stock().some(([x, y]) => Math.hypot(p.x - x, p.y - y) < rc * 1.7)) { aim = p; return; } const e = eyeR(); if (Math.hypot(p.x - (B.x - e * 1.18), p.y - (B.y - e * .2)) < e) { hurt = 2.6; B.vs += 2; anger = 1; host.say('Not the eye.'); sound.tone(620, { to: 300, decay: .12, gain: .1, type: 'triangle' }); return; } p.shot = true;
    },
    up(p) { if (held === p) { held = null; ox[T - 1] = tx[T - 1]; oy[T - 1] = ty[T - 1]; return; } if (aim === p) { aim = null; if (p.far < 14) throwAt(B.x, B.y); else toss(p.x, p.y, clamp(p.vx, -2200, 2200), clamp(p.vy, -2200, 1500)); return; } if (p.shot && p.far < 20) throwAt(p.x, p.y); },
  };
  function lineY() { return host.narrow ? host.h * .46 : host.h * .56; }
  /* what has been pulled out lies in loops along the bottom until it is pulled straight */
  function heap(w, t) { const n = Math.min(46, pulled / 90); if (n < 1) return; ctx.lineWidth = w * 1.5; ctx.beginPath(); const x0 = host.narrow ? host.w * .55 : host.w * .72, W = host.w * (host.narrow ? .36 : .17); for (let i = 0; i < n * 12; i++) { const a = i / 12 * 6.28, X = x0 + Math.sin(i * .031) * W * Math.min(1, n / 20) + Math.cos(a) * (30 + 12 * Math.sin(i * .07)), Y = floor - 14 - (i % 47) * .5 + Math.sin(a) * 11 + Math.sin(t + i * .02); ctx[i ? 'lineTo' : 'moveTo'](X, Y); } ctx.stroke(); }
  function line(w) { const k = taut < 1 ? 1 - taut : 0, y = lineY(); ctx.lineWidth = w * 1.5; ctx.beginPath(); for (let i = 0; i <= 160; i++) { const u = i / 160, hum = taut >= 1 ? Math.sin(u * Math.PI) * Math.sin(since * 60) * 10 * Math.exp(-(since - .75) * 5) : 0; ctx[i ? 'lineTo' : 'moveTo'](-10 + u * (host.w + 20) + Math.cos(u * 60) * 46 * k, y + (Math.sin(u * 60) * 60 + (floor - y) * .7 * Math.sin(u * Math.PI)) * k + hum); } ctx.stroke(); }
  function eye(x, y, r, hit, t) { const w = host.narrow ? 2.4 : 3.4; ctx.fillStyle = '#fff'; ctx.lineWidth = w; const s = hit || shut > 0 ? .12 : 1; ctx.beginPath(); ctx.ellipse(x, y, r, r * s, 0, 0, 7); ctx.fill(); ctx.stroke(); if (s < 1) return; ctx.fillStyle = '#111010'; ctx.beginPath(); ctx.arc(x + look[0] * r * .5, y + look[1] * r * .5, r * .42, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + look[0] * r * .5 - r * .14, y + look[1] * r * .5 - r * .16, r * .11, 0, 7); ctx.fill(); if (state === 'ball' && !held && !auto) { ctx.lineWidth = w * 1.7; ctx.beginPath(); const side = x < B.x ? 1 : -1; ctx.moveTo(x - side * r * 1.05, y - r * (1.02 + .1 * Math.sin(t * 3))); ctx.lineTo(x + side * r * .85, y - r * (1.02 - .55 * clamp(.4 + anger))); ctx.stroke(); } }
}
