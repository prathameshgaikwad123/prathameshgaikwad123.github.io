/* The penny drops. Something is written on the floor of a pool, but the water is moving and it cannot be read. Drop a penny in:
   the rings go out, the water goes still behind them, and you get it. Then the wind gets up, and underneath it says something else. */

import './penny-drops.css';
import { NOISE, GRAIN } from '../glsl.js';

const SAID = [['It was', 'the caps', 'lock.'], ['The logo', 'was big', 'enough.'], ['They wanted', 'the first', 'version.'], ['You could', 'have', 'asked.'], ['Nobody is', 'looking at', 'your kerning.'], ['It was', 'never about', 'the blue.'], ['The meeting', 'was about', 'the meeting.'], ['You were', 'right on', 'Tuesday.'], ['It’s only', 'a website.']];
/* the water: how high it is, and how high it was */
const SIM = `in vec2 uv; out vec4 c; uniform sampler2D was; uniform vec2 one, at; uniform float push, wide, asp; void main(){ vec4 s = texture(was, uv); float n = texture(was, uv + vec2(0., one.y)).r + texture(was, uv - vec2(0., one.y)).r + texture(was, uv + vec2(one.x, 0.)).r + texture(was, uv - vec2(one.x, 0.)).r; float h = (n * .5 - s.g) * .986; vec2 d = (uv - at) * vec2(asp, 1.); h += push * exp(-dot(d, d) / wide); c = vec4(h, s.r, 0., 1.); }`;
const FRAG = `in vec2 uv; out vec4 c; uniform sampler2D water, floor_, next; uniform vec2 size, one, from; uniform float t, calm, wind, swap, asp; ${NOISE} ${GRAIN}
  float swell(vec2 p){ return noise(p * 2.1 + vec2(t * .22, t * .13)) * .62 + noise(p * 4.7 + vec2(-t * .31, t * .24)) * .30; }
  float net(vec2 p){ float a = 1. - abs(noise(p * 2.6 + vec2(t * .16, -t * .11))), b = 1. - abs(noise(p * 3.7 - vec2(t * .13, t * .19) + 5.)); return pow(a * b, 7.); }
  void main(){ vec2 p = uv * vec2(asp, 1.); float d = distance(p, from * vec2(asp, 1.)), rough = max(wind, 0.) * mix(1., smoothstep(calm - .22, calm + .02, d), step(.0001, calm)); const float e = .012;
    vec2 g = vec2(0.); if (rough > .002) { float h = swell(p); g = vec2(h - swell(p + vec2(e, 0.)), h - swell(p + vec2(0., e))) / e * rough; }
    vec2 r = vec2(texture(water, uv - vec2(one.x, 0.)).r - texture(water, uv + vec2(one.x, 0.)).r, texture(water, uv - vec2(0., one.y)).r - texture(water, uv + vec2(0., one.y)).r); vec2 lean = g * .034 + r * .11;
    vec2 at = uv + lean / vec2(asp, 1.); float split = min(.0045, length(lean) * .10); vec2 way = normalize(lean + 1e-5) * split; vec3 f = mix(vec3(texture(floor_, at + way).r, texture(floor_, at).g, texture(floor_, at - way).b), texture(next, at).rgb, swap);
    float light = net(p + lean * 2.) * (.22 + .62 * rough), curve = clamp((texture(water, uv).r * 4. - texture(water, uv + one).r - texture(water, uv - one).r - texture(water, uv + one * vec2(1., -1.)).r - texture(water, uv + one * vec2(-1., 1.)).r) * 1.1, -.5, 1.4); vec3 col = f * (.90 + light * 1.25 + curve * .55); col = mix(col, vec3(.03, .27, .30), .12); col *= mix(1.10, .62, smoothstep(.2, 1.15, length((uv - vec2(.42, .72)) * vec2(1.1, .95))));
    vec3 N = normalize(vec3(-(g * .16 + r * 1.5), 1.)); vec3 S = normalize(vec3(-.35, .55, 1.)); float shine = pow(max(0., dot(reflect(vec3(0., 0., -1.), N), S)), 1.); float hot = smoothstep(.985, 1., dot(N, normalize(S + vec3(0., 0., 1.6)))) * smoothstep(.02, .3, length(N.xy)); col += vec3(.95, 1., .94) * (hot * .55 + .05 * pow(shine, 6.)); col += vec3(.05, .10, .10) * clamp(N.y * 1.5, 0., 1.);
    c = vec4(col + grain(gl_FragCoord.xy), 1.); }`;

export default async function pennyDrops(host) {
  const { sound, clamp, ease } = host, g = host.gl(), top = host.flat(), coins = await host.coins(), P = g && { sim: g.program(SIM), see: g.program(FRAG) }; host.el.append(top.canvas); host.el.append(host.words);
  let said = 0, lying = [], falling = [], pushes = [], calm = 0, wind = 1, swap = 0, from = [.5, .5], state = 'moving', since = 9, W = null, last = -9, todo = 0, stir = 4, cw = 1, ch = 1;

  /* the floor: tiles, big letters, and whatever has been dropped so far */
  function paint(words) {
    const { w, h, narrow } = host, z = host.px, c = document.createElement('canvas'); c.width = Math.round(w * z); c.height = Math.round(h * z); const k = c.getContext('2d'); k.scale(z, z); cw = w; ch = h; k.fillStyle = '#1d6f73'; k.fillRect(0, 0, w, h); const s = narrow ? w / 4 : h / 5.2, gap = Math.max(1.5, s * .014);
    for (let j = 0; j < h / s; j++) for (let i = 0; i < w / s; i++) { const v = ((i * 37 + j * 61) % 11) / 11; k.fillStyle = `hsl(${178 + v * 9} ${34 + v * 6}% ${46 + v * 5}%)`; k.beginPath(); k.roundRect(i * s + gap, j * s + gap, s - gap * 2, s - gap * 2, s * .03); k.fill(); }
    k.font = "700 100px 'Google Sans', sans-serif"; if ('letterSpacing' in k) k.letterSpacing = '-5px'; const wide = Math.max(...words.map((l) => k.measureText(l).width)), size = Math.min((w * (narrow ? .90 : .92)) / wide * 100, h * (narrow ? .20 : words.length > 2 ? .222 : .30)), x = narrow ? w * .045 : w * .04, y = narrow ? h * .13 : h * .055; k.font = `700 ${size}px 'Google Sans', sans-serif`; if ('letterSpacing' in k) k.letterSpacing = `${-.05 * size}px`;
    words.forEach((l, i) => { const Y = y + size * (.76 + i * .86); k.fillStyle = 'rgba(4,40,44,.35)'; k.fillText(l, x + 2, Y + size * .018 + 1); k.fillStyle = '#fff8e2'; k.fillText(l, x, Y); });
    for (const q of lying) { k.save(); k.globalAlpha = .4; k.fillStyle = '#032a2e'; k.beginPath(); k.ellipse(q.x * w + 5, q.y * h + 8, q.r, q.r, 0, 0, 7); k.fill(); k.restore(); coins.draw(k, q.x * w, q.y * h, q.r, 0, q.a); } return c;
  }
  const put = (which, words) => { const c = paint(words); if (!g) { which.c = c; return; } if (which.t) which.t.set(c); else which.t = g.texture(c); };
  const A = {}, B = {};
  function drop(x, y) {
    const r = host.narrow ? 23 : 34, quick = host.t - last < 1; last = host.t; falling.push({ x, y, t: 0, r, a: host.rand(0, 6), d: host.rand(-1, 1) }); pushes.push([x / host.w, 1 - y / host.h, -1.0, .0005]); host.session.add('coins', 1); sound.tone(420, { to: 1250, decay: .09, gain: .13, room: .6 }); sound.hiss({ band: 2600, to: 900, decay: .18, gain: .06, room: .4 }); for (let i = 0; i < 4; i++) sound.tone(host.rand(500, 900), { to: 1300, at: .14 + i * .09, decay: .05, gain: .018 }); host.buzz(8);
    if (quick) host.say('Slow learner.'); if (state === 'moving') { state = 'settling'; since = 0; from = [x / host.w, 1 - y / host.h]; }
  }
  host.button('Drop a penny', () => drop(host.w * host.rand(.35, .8), host.h * host.rand(.25, .6)), { quiet: true });

  return {
    size() { if (g) { if (W) W.free(); const s = Math.min(1, 460 / Math.max(host.w, host.h)); W = g.pair(host.w * s, host.h * s, { channels: 'rgba' }); } lying = lying.length ? lying : [[.71, .72, 1], [.80, .20, 4], [.52, .83, 2.2]].map(([x, y, a]) => ({ x, y, a, r: host.narrow ? 19 : 28 })); put(A, SAID[said % SAID.length]); put(B, SAID[said % SAID.length]); },
    step(dt) {
      since += dt; todo = Math.min(4, todo + dt * 110); stir -= dt; if (stir < 0 && !host.calm) { stir = host.rand(2.5, 6); if (state === 'moving') pushes.push([host.rand(.1, .9), host.rand(.2, .9), .25, .0002]); }
      if (state === 'settling') { calm = Math.max(0, (since - .35) * 1.15); if (since > 1.95) { state = 'still'; wind = 0; since = 0; host.say('Oh.'); [0, 2, 4].forEach((n, i) => sound.bell(sound.note(n) / 2, { at: i * .05, gain: .07, decay: 2.8, bright: .08, room: .6 })); } }
      else if (state === 'still') { calm = 0; wind = 0; if (since > 5.5) { state = 'rising'; since = 0; said++; put(B, SAID[said % SAID.length]); host.say(said % SAID.length ? 'Drop another.' : 'That’s all of them. Back to work.'); } }
      else if (state === 'rising') { wind = clamp(since / 2.6); swap = clamp((since - 2.4) / 1.4); if (swap >= 1) { put(A, SAID[said % SAID.length]); swap = 0; wind = 1; state = 'moving'; } }
      for (const q of falling) { q.t += dt; q.x += Math.sin(q.t * 5 + q.d * 3) * 46 * dt; q.y += 20 * dt; if (q.t > 1.35) { q.done = true; lying.push({ x: q.x / host.w, y: q.y / host.h, r: q.r * .82, a: q.a }); if (lying.length > 26) lying.shift(); sound.tone(190, { to: 130, decay: .09, gain: .10, room: .3 }); const words = SAID[said % SAID.length]; if (state !== 'rising') put(A, words); put(B, words); } } falling = falling.filter((q) => !q.done);
    },
    draw(t) {
      const { ctx } = top; top.clear();
      if (g) { const asp = host.w / host.h, one = [1 / W.now.w, 1 / W.now.h]; let n = Math.floor(todo); todo -= n; do { const q = pushes.shift(); if (!q && n <= 0) break; g.draw(P.sim, { was: W.now, one, asp, at: q ? q.slice(0, 2) : [0, 0], push: q ? q[2] : 0, wide: q ? q[3] : 1 }, { to: W.next }); W.swap(); n--; } while (n > 0 || pushes.length); g.draw(P.see, { water: W.now, floor_: A.t, next: B.t, size: [host.w, host.h], one, from, t: host.calm ? 0 : t, calm: state === 'settling' ? Math.max(calm, .0002) : 0, wind: host.calm && state === 'moving' ? .8 : wind, swap, asp }); }
      else { ctx.save(); ctx.globalAlpha = 1; ctx.drawImage(A.c, 0, 0, host.w, host.h); if (state === 'moving' || state === 'rising') { for (let i = 0; i < 26; i++) { const y = i / 26 * host.h, s = Math.sin(i * 1.7 + t * 2) * 26; ctx.drawImage(A.c, 0, y * host.px, A.c.width, host.h / 26 * host.px, s, y, host.w, host.h / 26 + 1); } } ctx.restore(); }
      for (const q of falling) { const k = clamp(q.t / 1.35), r = q.r * (1.12 - .30 * k), tip = .55 * Math.sin(q.t * 7) * (1 - k * .6); ctx.save(); ctx.globalAlpha = .12 + .26 * k; ctx.fillStyle = '#032a2e'; ctx.beginPath(); ctx.ellipse(q.x + 44 * (1 - k) + 5, q.y + 70 * (1 - k) + 8, r * (1.25 - .25 * k), r * (1.25 - .25 * k), 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1 - .12 * k; coins.draw(ctx, q.x, q.y, r, tip, q.a); ctx.restore(); }
    },
    move(p) { if (p.far > 12) { pushes.push([p.x / host.w, 1 - p.y / host.h, -.16, .0004]); if (pushes.length > 5) pushes.shift(); p.swam = true; } },
    hover(p) { if (Math.abs(p.vx) + Math.abs(p.vy) > 240 && pushes.length < 2) pushes.push([p.x / host.w, 1 - p.y / host.h, -.05, .0003]); },
    up(p) { if (!p.swam) drop(p.x, p.y); },
  };
}
