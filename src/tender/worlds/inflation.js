/* Inflation. A coin is pumped up like a party balloon and the price goes up with it. The balloon can burst, or get away;
   the price only goes one way. The figure is always as big as the room it has, so it is squeezed as it grows. */

import './inflation.css';
import { NOISE, ROOM, GRAIN } from '../glsl.js';

const FRAG = `in vec2 uv; out vec4 c; uniform vec2 size, at, lean; uniform float r, turn, full, strain, crease, t; uniform sampler2D struck; ${NOISE} ${ROOM} ${GRAIN}
  /* how far the skin stands up at a place: a dome, folds while it is slack, and tight puckers running in from the seam */
  float skin(vec2 p){ float q = length(p), a = atan(p.y, p.x), slack = 1. - full;
    float dome = pow(max(0., 1. - q * q), mix(1.1, .56, full)) * mix(.10, .80, full);
    float fold = (abs(noise(p * 1.1 + crease)) * .62 + abs(noise(p * 2.3 - crease * .7 + 4.)) * .20) * slack * slack * smoothstep(1.02, .55, q) * .50;
    float n = 46., w = noise(vec2(a * 3.1, 2.)) * 1.4, in_ = pow(smoothstep(mix(.40, .62, full), 1., q), 1.7) * smoothstep(1.03, .985, q), ray = abs(sin(a * n * .5 + w + sin(q * 9. + a * 7.) * .35));
    return dome + fold - (1. - ray) * in_ * mix(.055, .060, full) * (1. + .5 * strain); }
  void main(){ vec2 px = vec2(uv.x, 1. - uv.y) * size, d = (px - at) / r; float cs = cos(turn), sn = sin(turn); vec2 p = mat2(cs, -sn, sn, cs) * d; p.y = -p.y; p.x *= 1. + lean.x * .12;
    float a = atan(p.y, p.x), q = length(p), wob = .010 * sin(a * 46. + noise(vec2(a * 3.1, 2.)) * 2.8) * (.3 + full), R = 1.055 + wob + (1. - full) * .05 * noise(vec2(a * 1.6, crease * .5)), f = fwidth(q) * 1.2;
    vec2 k = p - vec2(0., -R - .035); float knot = min(length(k * vec2(1., 1.2)) - .045, max(abs(k.x) - (.03 - k.y * .55), abs(k.y + .055) - .045)); float body = q - R, all = min(body, knot);
    if (all > f * 2.) { c = vec4(0.); return; }
    float e = .006; vec3 N; if (body < 0. && q < 1.) { float h = skin(p); N = normalize(vec3(h - skin(p + vec2(e, 0.)), h - skin(p + vec2(0., e)), e * 1.05)); } else { float w = sin(a * 92.) * .5; N = normalize(vec3(p / max(q, .1) * .35 + vec2(-p.y, p.x) * w * .5, 1.)); if (knot < body) N = normalize(vec3(k * 14., .7)); }
    float g = 1.; if (q < .98) { vec3 m = textureLod(struck, p / .98 * .5 + .5, mix(2.2, 3.4, full)).rgb; vec2 b = (m.rg - .5) * vec2(-2.8, 2.8) * mix(.9, .95, full) * smoothstep(.95, .75, q); N = normalize(N + vec3(b * .55, 0.)); g = mix(1., clamp(m.b * 2., .5, 1.2), .5 * smoothstep(.97, .8, q)); }
    N.xy = mat2(cs, sn, -sn, cs) * vec2(N.x, -N.y); N.y = -N.y; N = normalize(N + vec3(lean * .22, 0.));
    float i = room(reflect(normalize(vec3(d.x * .2, -d.y * .2, -1.)), N)) * g; vec3 col = gold(i * 1.75 + .10);
    col += vec3(1., .42, .34) * .34 * smoothstep(.1, 1., -N.y) * (1. - smoothstep(.3, 1.2, i)); col *= mix(1., .62, smoothstep(.93, 1., q) * smoothstep(1.03, 1., q));
    float al = smoothstep(f, -f, all); c = vec4((col + grain(gl_FragCoord.xy)) * al, al); }`;

const next = (n) => { const steps = [1, 2, 3, 5, 8]; if (n < 8) return steps[steps.findIndex((s) => s > n)]; let k = 1; for (;;) { for (const s of [12, 20, 30, 50, 80]) if (s * k > n) return s * k; k *= 10; } };

export default async function inflation(host) {
  const { sound, session, clamp, ease, smooth } = host, price = document.createElement('p'); price.className = 'inflation__price'; price.setAttribute('aria-hidden', 'true'); host.el.insertBefore(price, host.words);
  const air = host.flat(), g = host.gl({ alpha: true }), coins = g ? null : await host.coins(), struck = g && g.load(host.art.heads, { mip: true }), prog = g && g.program(FRAG); if (struck) await struck.ready;
  let R = 100, home = [0, 0], full = .10, shown = .10, bulge = 0, x = 0, y = 0, vx = 0, vy = 0, turn = -.1, vt = 0, state = 'in', since = 0, beat = 0, holding = false, cost = Math.max(1, session.get('price')), bursts = 0, sigh = 6, size = 100, want = 100, base = 1, trail = [], scraps = [], digits = [], creak = sound.voice('sawtooth', { room: .1 }), rasp = sound.voice('square', { room: .1 }), wind = sound.voice('noise', { q: .8, room: .2 });

  /* ---------- the price ---------- */
  function write() {
    const text = cost < 1e13 ? host.rupees(cost) : '₹ a lot'; price.replaceChildren(...[...text].map((ch, i) => { const s = document.createElement('span'); s.textContent = ch; const old = digits[i]; digits[i] = { el: s, y: old && old.ch === ch ? old.y : -.22, vy: 0, x: 0, vx: 0, a: 0, va: 0, ch }; return s; })); digits.length = text.length;
    price.style.fontSize = '100px'; const w = price.scrollWidth || 100, room = host.narrow ? host.w * .92 : host.w * .90; want = Math.min(host.h * (host.narrow ? .26 : .62), room / w * 100); if (!base) size = want; base = 1; price.style.fontSize = `${size}px`;
  }
  function stroke() {
    if (state === 'gone' || state === 'burst') return; if (state === 'free') { state = 'home'; host.say('Nice catch.'); trail.forEach((q) => { q.life *= .5; }); }
    full += .083; bulge += 2.6; cost = next(cost); session.set('price', cost); write(); const n = clamp(full); sound.hiss({ band: 900 + n * 500, to: 2600 + n * 1600, decay: .13, gain: .10, q: .9 }); sound.tone(420 + n * 620, { type: 'triangle', to: 560 + n * 980, attack: .02, decay: .09, gain: .05, room: .1 }); host.buzz(7);
    if (cost >= 1e7 && cost < 2e7) host.say('This used to buy a house.'); else if (full > .84 && full < 1) host.say('Careful.'); else if (full < .3 && !bursts) host.say('Keep going.');
    if (full >= 1.02) burst();
  }
  function burst() {
    state = 'burst'; since = 0; bursts++; full = shown = .06; holding = false; creak.set({ gain: 0 }, .01); sound.thud(1, { f: 210, to: 38, decay: .5, room: .3 }); sound.hiss({ band: 2400, q: .3, decay: .22, gain: .5, room: .5 }); host.shake(1.2); host.buzz(60); host.later(.7, () => host.say('Prices don’t come back down.'));
    for (let i = 0; i < 46; i++) { const a = host.rand(0, 6.28), v = host.rand(300, 1700), s = host.rand(.05, .24) * R; scraps.push({ x: x + Math.cos(a) * R * host.rand(.2, .9), y: y + Math.sin(a) * R * host.rand(.2, .9), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, a, va: host.rand(-9, 9), f: host.rand(0, 6), s, pts: Array.from({ length: 6 }, (_, k) => [Math.cos(k * 1.05) * host.rand(.45, 1), Math.sin(k * 1.05) * host.rand(.3, .8)]) }); }
    digits.forEach((d, i) => { const box = d.el.getBoundingClientRect(), dx = box.left + box.width / 2 - x, dy = box.top + box.height / 2 - y, l = Math.hypot(dx, dy) || 1, k = clamp(1.6 - l / (R * 3), .3, 1.4); d.vx += dx / l * 9 * k; d.vy += dy / l * 7 * k; d.va += host.rand(-9, 9) * k; });
  }
  const go = () => { state = 'free'; since = 0; vt = host.rand(-4, 4); const a = -1.3 + host.rand(-.4, .4); vx = Math.cos(a) * 500; vy = Math.sin(a) * 700; host.say('There it goes.'); };
  host.button('Pump', stroke);

  return {
    size() { const { w, h, narrow } = host; R = narrow ? Math.min(w * .40, h * .22) : Math.min(h * .335, w * .23); home = narrow ? [w * .5, h * .50] : [w * .66, h * .47]; if (state !== 'free') { x = home[0]; y = state === 'in' ? -R * 1.5 : home[1]; } base = 0; write(); },
    step(dt, t) {
      since += dt; size = ease(size, want, 9, dt); price.style.fontSize = `${size.toFixed(2)}px`;
      if (holding && !['gone', 'burst'].includes(state)) { beat -= dt; if (beat <= 0) { stroke(); beat = .43; } }
      if (state === 'in') { vy += 2600 * dt; y += vy * dt; if (y > home[1]) { y = home[1]; vy *= -.32; bulge -= 1.2; if (Math.abs(vy) < 90) state = 'home'; else sound.hiss({ band: 1500, decay: .08, gain: .08 }); } }
      else if (state === 'burst') { if (since > 1.7) { state = 'in'; x = home[0]; y = -R * 1.4; vy = 0; turn = host.rand(-.5, .2); vt = 0; } }
      else if (state === 'free') {
        const p = clamp(full), a = turn - Math.PI / 2; vt += (Math.sin(since * 9 + bursts) * 26 + Math.sin(since * 23) * 18) * dt; vt *= 1 - 1.4 * dt; turn += vt * dt; const push = p > .1 ? 3600 * (.35 + p) : 0; vx += Math.cos(a) * push * dt; vy += (Math.sin(a) * push + 500) * dt; vx *= 1 - 1.7 * dt; vy *= 1 - 1.7 * dt; x += vx * dt; y += vy * dt; full = Math.max(.08, full - dt * .30);
        const e = R * shownR(); if (x < e || x > host.w - e) { x = clamp(x, e, host.w - e); vx *= -.8; vt += host.rand(-7, 7); sound.thud(.25, { f: 160, decay: .12 }); } if (y < e || y > host.h - e) { y = clamp(y, e, host.h - e); vy *= -.75; vt += host.rand(-7, 7); if (p > .12) sound.thud(.25, { f: 160, decay: .12 }); }
        if (p > .1) trail.push({ x, y, life: 1 }); digits.forEach((d) => { const b = d.cx !== undefined ? Math.hypot(d.cx - x, d.cy - y) : 1e9; if (b < e + size * .3) { d.vx += vx * dt * .02; d.vy += vy * dt * .02; d.va += vx * dt * .02; } });
        const sp = Math.hypot(vx, vy); rasp.set({ f: 74 + 60 * p + 16 * Math.sin(since * 70), gain: p > .1 ? .035 : 0, cut: 700 + sp * .5, pan: host.pan(x) }, .015); wind.set({ gain: p > .1 ? .12 * p + .03 : 0, cut: 900 + sp, pan: host.pan(x) }, .03);
        if (p <= .1 && y >= host.h - e - 4 && since > 1) { state = 'back'; since = 0; }
      } else if (state === 'back') { if (since > .5) { x = ease(x, home[0], 4, dt); y = ease(y, home[1], 4, dt); turn = ease(turn, -.1, 5, dt); if (Math.hypot(x - home[0], y - home[1]) < 3) { state = 'home'; host.say('Hold to pump.'); } } }
      else { x = ease(x, home[0], 6, dt); const sway = host.calm ? 0 : Math.sin(t * .9) * .05; y = ease(y, home[1] + Math.sin(t * 1.1) * 8 * clamp(full) * (host.calm ? 0 : 1), 6, dt); turn = Math.atan2(Math.sin(turn), Math.cos(turn)); turn = ease(turn, -.12 + sway + (1 - clamp(full)) * -.10, 4, dt); sigh -= dt; if (sigh < 0 && !holding) { sigh = host.rand(6, 11); bulge -= .8; } }
      if (state !== 'free') { rasp.set({ gain: 0 }, .02); wind.set({ gain: 0 }, .05); }
      const strain = smooth(.8, 1, full); creak.set({ f: 62 + 40 * strain + Math.sin(t * 31) * 9, gain: holding && strain > .05 && state === 'home' ? .022 * strain : 0, cut: 420 }, .05);
      bulge += ((clamp(full, 0, 1.05) - shown) * 190 - bulge * 13) * dt; shown += bulge * dt;
      for (const q of trail) q.life -= dt * .42; while (trail.length && trail[0].life <= 0) trail.shift();
      for (const s of scraps) { s.vy += 760 * dt; const k = 1 - 2.6 * dt; s.vx *= k; s.vy *= k; s.f += dt * 7; s.x += (s.vx + Math.sin(s.f) * 40) * dt; s.y += s.vy * dt; s.a += s.va * dt; s.va *= 1 - dt; } if (scraps.length && scraps.every((s) => s.y > host.h + 80)) scraps = [];
      for (const d of digits) { d.vx += (-d.x * 150 - d.vx * 10) * dt; d.vy += (-d.y * 170 - d.vy * 11) * dt; d.va += (-d.a * 120 - d.va * 8) * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.va * dt; d.el.style.transform = `translate(${d.x.toFixed(3)}em, ${d.y.toFixed(3)}em) rotate(${d.a.toFixed(3)}rad)`; }
      if (state === 'free') { const b = price.getBoundingClientRect(); digits.forEach((d, i) => { d.cx = b.left + b.width * (i + .5) / digits.length; d.cy = b.top + b.height / 2; }); }
    },
    draw(t) {
      const { ctx } = air; air.clear(); const strain = smooth(.8, 1, full) * (holding ? 1 : .4), r = R * shownR(), sx = x + (strain ? Math.sin(t * 91) * strain * 3 : 0), sy = y + (strain ? Math.cos(t * 83) * strain * 3 : 0);
      if (trail.length > 2) { ctx.lineCap = ctx.lineJoin = 'round'; for (let i = 2; i < trail.length; i++) { const a = trail[i - 1], b = trail[i], z = trail[i - 2]; ctx.strokeStyle = `rgba(203,19,47,${(b.life * .9).toFixed(3)})`; ctx.lineWidth = 1 + 7 * b.life; ctx.beginPath(); ctx.moveTo((z.x + a.x) / 2, (z.y + a.y) / 2); ctx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2); ctx.stroke(); } }
      if (state !== 'burst') { const far = state === 'free' ? .6 : 1, q = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(120,10,20,.34)'); q.addColorStop(.62, 'rgba(120,10,20,.20)'); q.addColorStop(1, 'rgba(120,10,20,0)'); ctx.save(); ctx.translate(sx + r * .16, sy + r * .30); ctx.scale(r * 1.22, r * 1.18); ctx.globalAlpha = far; ctx.fillStyle = q; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); }
      if (g) g.draw(prog, { size: [host.w, host.h], at: [sx, sy], lean: [Math.sin(t * .7) * .5 + (host.hand.over ? (host.hand.x / host.w - .5) * .8 : 0), Math.cos(t * .6) * .4], r: state === 'burst' ? .001 : r, turn, full: clamp(shown), strain, crease: bursts * 3.7 + t * .02 + shown * .5, t, struck }, { clear: [0, 0, 0, 0] }); else if (state !== 'burst') coins.draw(ctx, sx, sy, r, 0, turn);
      for (const s of scraps) { const k = Math.cos(s.f); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); ctx.scale(1, k); ctx.fillStyle = k > .5 ? '#fff0bd' : k > 0 ? '#eeb53f' : '#c07d17'; ctx.beginPath(); s.pts.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](a * s.s, b * s.s)); ctx.closePath(); ctx.fill(); ctx.restore(); }
    },
    down() { holding = true; beat = 0; }, up() { holding = false; if (state === 'home' && full > .2) go(); },
    key(e) { if (e.key !== ' ' && e.key !== 'Enter') return false; stroke(); return true; },
  };
  function shownR() { return .74 + .26 * clamp(shown, 0, 1.15); }
}
