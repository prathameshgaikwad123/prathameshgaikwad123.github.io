/* Penny: a centipede, one coin to a segment. The head goes where it likes and the rest follows exactly in its path. Every foot
   stays where it was put until it is too far behind, and then steps: feet that do not slide are what make her stand on the page.
   Frightened, she rolls up into a flat spiral, which is a coin. No page and no sound in here: on(what) says what happened. */

const TAU = Math.PI * 2, PATH = 4;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function makePenny({ rand, coins, legs = 36, size = 40, on = () => {}, box = null }) {
  let path = [], x = 0, y = 0, a = 0, v = 0, mood = 'wander', since = 0, idle = 0, curl = 0, roll = 0, bow = 0, food = [], grow = 0, joy = -1, wob = 0, blink = 3, goal = null, W = 1000, H = 700, leaving = false, look = [1, 0];
  const feet = [], n = () => Math.max(2, Math.floor(legs / 2)), r = (i) => size * (i === 0 ? 1.06 : 1 - .42 * (i / Math.max(8, n())) ** 2.2) * (i === 1 ? .55 + .45 * grow : 1), gap = () => size * .82;
  const at = (i) => { const d = i * gap(), k = Math.min(path.length - 1, Math.floor(d / PATH)); return path[k] || [x, y, a]; };
  /* each foot has a place it would like to be; it steps when that is too far off, and not while the one in front is stepping */
  function walk(dt) {
    const N = n(); for (let i = 1; i < N; i++) for (const s of [-1, 1]) {
      const [X, Y, A] = at(i), k = i * 2 + (s > 0 ? 1 : 0), out = A + s * (Math.PI / 2 - .12), far = r(i) * .5 + size * (1.42 - .3 * i / N), ix = X + Math.cos(out) * far + Math.cos(A) * size * .42, iy = Y + Math.sin(out) * far + Math.sin(A) * size * .42; let ft = feet[k];
      if (!ft) { const b = ((i * 5 + (s > 0 ? 4 : 0)) % 9) / 9 * size * .9; ft = feet[k] = { x: ix - Math.cos(A) * b, y: iy - Math.sin(A) * b, u: 1, fx: 0, fy: 0 }; }
      const off = Math.hypot(ft.x - ix, ft.y - iy), front = feet[k - 2]; if (ft.u >= 1 && (off > size * .95 || (off > size * .6 && front && front.u < 1 && front.u > .3))) { ft.u = 0; ft.fx = ft.x; ft.fy = ft.y; }
      if (ft.u < 1) { ft.u = Math.min(1, ft.u + dt * (6 + v / size * 1.6)); const z = ft.u * ft.u * (3 - 2 * ft.u); ft.x = ft.fx + (ix + Math.cos(A) * size * .18 - ft.fx) * z; ft.y = ft.fy + (iy + Math.sin(A) * size * .18 - ft.fy) * z; }
    }
  }
  const p = {
    get legs() { return legs; }, set legs(l) { legs = l; }, get mood() { return mood; }, get head() { return { x, y }; }, get gone() { return leaving && x > W + n() * gap(); }, get speed() { return v; },
    place(X, Y, A) { x = X; y = Y; a = A; path = []; for (let i = 0; i < 1200; i++) path.push([X - Math.cos(A) * i * PATH, Y - Math.sin(A) * i * PATH, A]); feet.length = 0; },
    /* lie along a line, head at t = 1 */
    along(f) { path = []; const q = []; for (let i = 0; i <= 2400; i++) q.push(f(1 - i / 2400)); let [lx, ly] = q[0]; path.push([lx, ly, 0]); for (const [X, Y] of q) { const d = Math.hypot(X - lx, Y - ly); if (d >= PATH) { path.push([X, Y, Math.atan2(ly - Y, lx - X)]); lx = X; ly = Y; } } path[0][2] = path[1][2]; [x, y, a] = path[0]; const e = path[path.length - 1]; for (let i = 1; i < 700; i++) path.push([e[0] - Math.cos(e[2]) * PATH * i, e[1] - Math.sin(e[2]) * PATH * i, e[2]]); feet.length = 0; },
    feed(X, Y) { food.push({ x: X, y: Y, t: 0 }); if (mood === 'sleep') mood = 'wander'; idle = 0; }, get food() { return food; },
    leave() { leaving = true; mood = 'wander'; }, bow() { bow = 1; },
    hit(X, Y) { for (let i = 0; i < n(); i++) { const q = at(i); if (Math.hypot(q[0] - X, q[1] - Y) < r(i) * 1.1) return i; } return -1; },
    touch(hard) { idle = 0; if (hard && mood !== 'curled') { mood = 'curled'; since = 0; on('curl'); } else if (!hard) { if (mood === 'sleep') { mood = 'wander'; on('wake'); } if (joy < 0) { joy = 0; on('joy'); } } },
    step(dt, { w, h, hand = null, calm = false }) {
      W = w; H = h; since += dt; idle += dt; blink -= dt; if (blink < 0) blink = rand(2, 5); if (joy >= 0) { joy += dt * 1.5; if (joy > 1.4) joy = -1; } grow = Math.min(1, grow + dt * 3); bow = Math.max(0, bow - dt * .45); food.forEach((f) => { f.t += dt; });
      const over = hand && hand.over, fast = over ? Math.hypot(hand.vx, hand.vy) : 0, near = over ? Math.hypot(hand.x - x, hand.y - y) : 1e9; if (over && fast > 40) idle = 0;
      if (over && fast > 2600 && near < size * 7 && mood !== 'curled' && !leaving) p.touch(true);
      if (mood === 'curled') { v = ease(v, 0, 20, dt); curl = Math.min(1, curl + dt / .26); if (since > 2.6 && fast < 900) { mood = 'wander'; on('uncurl'); } roll = Math.sin(since * 9) * .16 * Math.exp(-since * 1.6); } else curl = Math.max(0, curl - dt / 1.1);
      if (curl > .02) { feet.length = curl > .5 ? 0 : feet.length; return; }
      if (mood === 'sleep') { v = ease(v, 0, 4, dt); return; } if (idle > 14 && !food.length && !leaving && !calm) { mood = 'sleep'; on('sleep'); return; }
      /* where to */
      let tx, ty, pace = 120; const f = food[0]; if (leaving) { tx = W + 9999; ty = y; pace = 260; } else if (f) { tx = f.x; ty = f.y; pace = 420; if (Math.hypot(f.x - x, f.y - y) < size * .8) { food.shift(); grow = 0; on('eat'); idle = 0; } }
      else if (over && fast < 500 && near < size * 13) { const o = Math.atan2(y - hand.y, x - hand.x) + .5; tx = hand.x + Math.cos(o) * size * 2.6; ty = hand.y + Math.sin(o) * size * 2.6; pace = near < size * 2.2 ? 60 : 170; }
      else { if (!goal || Math.hypot(goal[0] - x, goal[1] - y) < size * 2 || since > 9) { const b = box || [.08, .1, .92, .9]; goal = [rand(b[0], b[2]) * W, rand(b[1], b[3]) * H]; since = 0; } [tx, ty] = goal; if (calm) pace = 30; }
      wob += dt; const to = Math.atan2(ty - y, tx - x) + Math.sin(wob * 1.7) * .32, sharp = (f ? 3.4 : 1.7) * (pace / 170 + .4), most = v / (size * 1.55); a += clamp(turnTo(a, to) * sharp, -most, most) * dt; v = ease(v, bow > 0 ? 0 : pace * size / 40, 3, dt); look = over ? [Math.cos(Math.atan2(hand.y - y, hand.x - x) - a), Math.sin(Math.atan2(hand.y - y, hand.x - x) - a)] : [1, 0];
      x += Math.cos(a) * v * dt; y += Math.sin(a) * v * dt; if (!leaving && !box) { y = clamp(y, size, H - size); } let [lx, ly] = path[0], d = Math.hypot(x - lx, y - ly); while (d >= PATH) { lx += (x - lx) / d * PATH; ly += (y - ly) / d * PATH; path.unshift([lx, ly, a]); d = Math.hypot(x - lx, y - ly); } const most2 = Math.ceil(n() * gap() / PATH) + 40; if (path.length > most2 + 400) path.length = most2 + 200;
      walk(dt); p.steps = (p.steps || 0) + v * dt; if (p.steps > size * .55) { p.steps = 0; on('foot'); }
    },
    draw(ctx, t) {
      const N = n(), pose = []; const cx = x - Math.cos(a) * size * 2.2, cy = y - Math.sin(a) * size * 2.2, e = curl * curl * (3 - 2 * curl), breath = mood === 'sleep' ? Math.sin(t * 1.6) * .03 : 0;
      /* rolled up: a flat spiral, head in the middle, evenly spaced */
      let th = 1.4; const c0 = size * .30; for (let i = 0; i < N; i++) { const q = at(i), rr = c0 * th * .62 + size * .2, sx = cx + Math.cos(th + a + roll) * rr, sy = cy + Math.sin(th + a + roll) * rr; pose.push([q[0] + (sx - q[0]) * e, q[1] + (sy - q[1]) * e, q[2] + turnTo(q[2], th + a + Math.PI / 2 + roll) * e, r(i) * (1 - .16 * e) * (1 + breath)]); th += gap() * .82 / rr; }
      const reach = Math.max(...pose.map(([X, Y, , R]) => Math.hypot(X - cx, Y - cy) + R * .7)); ctx.lineCap = ctx.lineJoin = 'round';
      /* shadows first, then every leg, then the body from the tail up */
      ctx.fillStyle = 'rgba(70,35,5,.16)'; for (const [X, Y, , R] of pose) { ctx.beginPath(); ctx.arc(X + size * .14, Y + size * .30, R * 1.06, 0, TAU); ctx.fill(); }
      if (e < .75) for (let i = 1; i < N; i++) for (const s of [-1, 1]) {
        const [X, Y, A, R] = pose[i], k = (i * 2 + (s > 0 ? 1 : 0)), out = A + s * (Math.PI / 2 - .12), len = size * (1.42 - .3 * i / N) * (1 - e), hx = X + Math.cos(out) * R * .62, hy = Y + Math.sin(out) * R * .62;
        const ft = feet[k]; if (!ft) continue;
        const lift = ft.u < 1 ? Math.sin(ft.u * Math.PI) : joy >= 0 ? Math.max(0, 1 - Math.abs(joy * N - (N - i)) * .3) : 0, fx = ft.x, fy = ft.y - lift * size * .34, dx = fx - hx, dy = fy - hy, L = Math.hypot(dx, dy) || 1, half = Math.max(L / 2, len * .60), bend = Math.sqrt(Math.max(0, half * half - L * L / 4)) + size * .16, kx = hx + dx * .46 - dy / L * bend * s * -.55, ky = hy + dy * .46 + dx / L * bend * s * -.55 - size * .16;
        ctx.fillStyle = 'rgba(70,35,5,.18)'; ctx.beginPath(); ctx.ellipse(ft.x + 2, ft.y + 3, size * .12, size * .07, 0, 0, TAU); ctx.fill(); for (const [col, w] of [['#6d0a1c', .20], ['#cb132f', .15], ['#ff8f86', .035]]) { ctx.strokeStyle = col; ctx.lineWidth = size * w; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(kx, ky, fx, fy); ctx.stroke(); }
      }
      if (e > .6) { ctx.globalAlpha = (e - .6) * 2.5; ctx.strokeStyle = '#8a5410'; ctx.lineWidth = size * .22; ctx.beginPath(); ctx.arc(cx, cy, reach, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#f3c55c'; ctx.lineWidth = size * .12; ctx.stroke(); ctx.globalAlpha = 1; }
      for (let i = N - 1; i > 0; i--) { const [X, Y, A, R] = pose[i], j = joy >= 0 ? Math.max(0, 1 - Math.abs(joy * N - (N - i)) * .28) : 0; coins.draw(ctx, X, Y - j * size * .3, R, .22 + .16 * Math.sin(i * .9 + t * .4), A + Math.PI / 2); }
      const [X, Y, A, R] = pose[0], up = bow > 0 ? Math.sin(bow * Math.PI) : 0; ctx.save(); ctx.translate(X, Y - up * size * .8); ctx.rotate(A); ctx.scale(1, 1 - e * .1);
      for (const s of [-1, 1]) { const sw = Math.sin(t * (mood === 'sleep' ? 1 : 4.2) + s) * .16; for (const [col, w] of [['#6d0a1c', .13], ['#cb132f', .09]]) { ctx.strokeStyle = col; ctx.lineWidth = size * w; ctx.beginPath(); ctx.moveTo(R * .6, s * R * .42); ctx.quadraticCurveTo(R * 1.5, s * R * (.6 + sw), R * (2.15 - e * .9), s * R * (1.15 + sw * 2)); ctx.stroke(); } ctx.fillStyle = '#cb132f'; ctx.beginPath(); ctx.arc(R * (2.15 - e * .9), s * R * (1.15 + sw * 2), size * .10, 0, TAU); ctx.fill(); }
      coins.draw(ctx, 0, 0, R, 0, Math.PI / 2); const shut = mood === 'sleep' ? 1 : blink < .12 ? 1 : 0; for (const s of [-1, 1]) { ctx.save(); ctx.translate(R * .42, s * R * .46); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, R * .36, 0, TAU); ctx.fill(); if (shut) { ctx.fillStyle = '#c98a22'; ctx.beginPath(); ctx.arc(0, 0, R * .37, 0, TAU); ctx.fill(); ctx.strokeStyle = '#4a2a08'; ctx.lineWidth = R * .07; ctx.beginPath(); ctx.moveTo(-R * .02, -R * .28); ctx.quadraticCurveTo(R * .12, 0, -R * .02, R * .28); ctx.stroke(); } else { ctx.fillStyle = '#140a06'; ctx.beginPath(); ctx.arc(look[0] * R * .12, look[1] * R * .12, R * .22, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(look[0] * R * .12 + R * .05, look[1] * R * .12 - R * .08, R * .07, 0, TAU); ctx.fill(); } ctx.restore(); } ctx.restore();
    },
  };
  return p;
}
