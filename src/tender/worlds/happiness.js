/* Money can’t buy happiness. A big plain face that is not happy. You can pay it, and it does not help, however much you pay.
   What helps is to stop, and stay. */

import './happiness.css';
import { NOISE, GRAIN } from '../glsl.js';

const FRAG = `in vec2 uv; out vec4 c; uniform vec2 size, at, look; uniform float r, tilt, smile, lid, wink, open_, warm, sag, breath, pat; ${NOISE} ${GRAIN}
  float eye(vec2 p, float s){ return length((p - vec2(s * .315, .02 + warm * .015))); }
  float mouth(vec2 p){ float w = mix(.135, .30, smile), x = clamp(p.x, -w, w), y = -.265 - smile * .055 + (x * x / (w * w)) * (smile * .155 - sag * .028); return length(p - vec2(x, y)); }
  float high(vec2 p){ float q = length(p); float h = pow(max(0., 1. - pow(q, 3.2)), .5) * .62; h += smile * .115 * (exp(-dot(p - vec2(-.43, -.11), p - vec2(-.43, -.11)) * 26.) + exp(-dot(p - vec2(.43, -.11), p - vec2(.43, -.11)) * 26.)); float m = mouth(p); h -= .075 * exp(-m * m * 900.) - .022 * exp(-pow((m - .062) * 22., 2.)); for (float s = -1.; s < 2.; s += 2.) { float e = eye(p, s); h -= .050 * exp(-e * e * 130.); } h += pat * .03 * sin(q * 16. - 4.); return h; }
  void main(){ vec2 px = vec2(uv.x, 1. - uv.y) * size, d = (px - at) / r; d.y = -d.y; float a = tilt; vec2 p = mat2(cos(a), -sin(a), sin(a), cos(a)) * d; p.y /= 1. + breath * .012 - pat * .05; p.x /= 1. + pat * .04; float q = length(p), f = fwidth(q);
    vec3 cold = mix(vec3(.79, .84, .89), vec3(.56, .635, .72), smoothstep(-.1, 1.15, length((uv - vec2(.52, .80)) * vec2(.8, 1.1)))), hot = mix(vec3(1., .88, .66), vec3(.98, .56, .40), smoothstep(-.1, 1.15, length((uv - vec2(.52, .85)) * vec2(.8, 1.1)))); vec3 bg = mix(cold, hot, warm);
    vec2 sh = (px - at - vec2(r * .06, r * .98)) / vec2(r * 1.05, r * .20); bg *= 1. - .42 * exp(-dot(sh, sh) * 1.7); sh = (px - at - vec2(r * .10, r * .16)) / (r * 1.13); bg *= 1. - .20 * smoothstep(1., .72, length(sh));
    vec3 col = bg; if (q < 1. + f) { float e = .008, h = high(p); vec3 N = normalize(vec3(h - high(p + vec2(e, 0.)), h - high(p + vec2(0., e)), e)); vec3 S = normalize(vec3(-.42, .78, .72)); float l = dot(N, S), wrap = clamp(l * .62 + .38, 0., 1.);
      vec3 clay = mix(vec3(.80, .755, .765), vec3(1., .66, .52), warm); float rough = noise(p * 26.) * .012 + noise(p * 7.) * .014; col = clay * (mix(vec3(.30, .33, .42), vec3(.62, .26, .22), warm) * (.62 + .38 * N.y) + vec3(1.02, 1., .97) * pow(wrap, 1.35) * .98 + rough); col += clay * mix(vec3(.05, .07, .11), vec3(.38, .14, .06), warm) * pow(1. - N.z, 2.5);
      float m = mouth(p); col *= 1. - .50 * smoothstep(.034, .004, m); col = mix(col, vec3(.26, .07, .08), smoothstep(.0, -.01, m - .012 - open_ * .075) * smoothstep(0., .25, open_));
      col += vec3(.95, .22, .16) * smile * .20 * (exp(-dot(p - vec2(-.47, -.13), p - vec2(-.47, -.13)) * 40.) + exp(-dot(p - vec2(.47, -.13), p - vec2(.47, -.13)) * 40.));
      for (float s = -1.; s < 2.; s += 2.) { vec2 z = p - vec2(s * .315, .02 + warm * .015) - look * .035; float shut = clamp(max(lid, s > 0. ? wink : 0.), 0., 1.), t = .098 * (1. - shut); float joy = shut * smoothstep(.2, .7, smile); vec2 b = z; b.y -= joy * (.05 - z.x * z.x * 9.); float el = length(vec2(b.x, b.y / max(.13, 1. - shut * .88))); float in_ = smoothstep(.098 + f, .098 - f, el); vec3 black = vec3(.022, .018, .024) + vec3(.10, .12, .16) * smoothstep(-.02, .09, -z.y) * (1. - shut); vec2 g = z - vec2(-.030, .036); black += vec3(1.) * smoothstep(.026, .020, length(g)) * smoothstep(.55, .2, shut); black += vec3(.55) * smoothstep(.012, .008, length(z - vec2(.030, -.036))) * smoothstep(.55, .2, shut); col = mix(col, black, in_); void_(t); }
      col = mix(bg, col, smoothstep(1., 1. - f * 1.5, q)); }
    c = vec4(col + grain(gl_FragCoord.xy), 1.); }`.replace(', t = .098 * (1. - shut);', ';').replace(' void_(t);', '');

export default async function happiness(host) {
  const { sound, clamp, ease, rand } = host, g = host.gl(), top = host.flat(), coins = await host.coins(), prog = g && g.program(FRAG);
  const F = { x: 0, y: 0, tilt: 0, smile: 0, lid: 0, wink: 0, open: 0, warm: 0, sag: 0, pat: 0, vp: 0, lx: 0, ly: 0 }; let R = 100, home = [0, 0], floor = 0, rc = 24, list = [], paid = 0, times = 0, stay = 0, happy = false, watch = null, blink = 3, shut = 0, dismay = 0, beat = 0, hint = 0, held = null, gone = 0, nx = 0, ny = 0;
  const hum = [0, 2, 4, 5].map(() => sound.voice('sine', { room: .5 })), lines = ['No.', 'Still no.', 'That’s very kind. No.', 'He’s seen the coin. No.', 'Same face.', 'He’s started to feel worse.', 'Have you tried stopping?'];
  const stack = () => { const n = host.narrow ? 5 : 7, x0 = host.narrow ? host.w * .5 : host.w * .80; return Array.from({ length: n }, (_, i) => [x0 + Math.sin(i * 2.1) * 3, floor - rc * .35 - i * rc * .30]); };
  function pay(vx, vy, x, y) {
    if (gone) return; times++; const add = [500, 1500, 3000, 15000, 30000, 450000, 500000][Math.min(6, times - 1)]; paid += add; host.session.add('coins', 1); const [sx, sy] = x === undefined ? stack().at(-1) : [x, y], c = { x: sx, y: sy, r: rc, vx, vy, a: 0, va: rand(-9, 9), turn: 0, vt: rand(6, 12), hit: 0, puff: false };
    if (vx === undefined) { const tx = F.x + rand(-.35, .35) * R - sx, ty = F.y - R * 1.12 - sy, G = 1900, up = Math.sqrt(2 * G * Math.max(60, -ty + 70)); c.vy = -up; c.vx = tx / (up / G + Math.sqrt(140 / G)); } list.push(c); if (list.length > 46) list.shift(); watch = c; stay = 0; sound.clink(.4, host.pan(sx)); hint = 0;
    if (happy) { c.puff = true; return; } dismay = Math.min(1, dismay + .10); const text = lines[Math.min(times - 1, lines.length - 1)]; host.later(1.5, () => { if (!happy) host.say(`${host.rupees(paid)}. ${text}`); });
  }
  function glad() { happy = true; gone = 0; host.later(1.4, () => host.say('Oh. You stayed.')); if (list.length) { host.later(3.4, () => { gone = 1; list.forEach((c) => { c.vx = (c.x > F.x ? 1 : -1) * rand(260, 520); c.vy = -rand(40, 160); }); host.say('Keep your money.'); }); host.later(7, () => { gone = 0; list = []; paid = 0; times = 0; }); } }
  host.button('Pay him', () => pay()); host.button('Stay', () => { stay = Math.max(stay, 3.4); host.say('…'); }, { quiet: true });
  return {
    size() { const { w, h, narrow } = host; R = narrow ? w * .43 : Math.min(h * .385, w * .30); home = narrow ? [w * .5, h * .37] : [w * .56, h * .445]; F.x = home[0]; F.y = home[1]; floor = narrow ? h * .70 : h * .955; rc = narrow ? 24 : 32; },
    step(dt, t) {
      const h = host.hand, on = h.over && Math.hypot(h.x - F.x, h.y - F.y) < R * 1.02, soft = Math.hypot(h.vx, h.vy) < 700; stay += dt * (on && soft ? 1.7 : 1) * (list.some((c) => !c.rest) ? 0 : 1);
      if (!happy && t > 2 && stay > (times ? 7.5 : 14)) glad(); if (happy && stay > 38) { happy = false; stay = 0; host.say('Go on, try.'); }
      if (!happy && times > 6 && stay > 3 && !hint) hint = 1; const W = happy ? 1 : 0; F.warm = ease(F.warm, W, happy ? .62 : .35, dt); F.smile = ease(F.smile, happy ? clamp((F.warm - .10) * 1.5) : 0, 1.6, dt); F.sag = ease(F.sag, happy ? 0 : .35 + dismay, .8, dt); if (happy) dismay = 0;
      if (watch && (watch.rest || host.t - watch.born > 3)) watch = null; if (watch && !watch.born) watch.born = t; const see = watch || (h.over ? h : null); let lx = see ? clamp((see.x - F.x) / R, -1, 1) : Math.sin(t * .35) * .25, ly = see ? clamp((F.y - see.y) / R, -1, 1) : 0; F.lx = ease(F.lx, lx, 5, dt); F.ly = ease(F.ly, ly, 5, dt);
      blink -= dt; if (blink < 0) { blink = rand(2.4, 5.5); shut = .16; } shut = Math.max(0, shut - dt); const stroked = happy && on && Math.hypot(h.vx, h.vy) > 60; F.lid = ease(F.lid, shut > 0 ? 1 : stroked ? .92 : happy ? .10 : .06 + dismay * .16, shut > 0 ? 40 : 9, dt); F.open = ease(F.open, happy && beat > 0 ? 1 : 0, 9, dt); beat = Math.max(0, beat - dt);
      const lean = happy && h.over ? clamp((h.x - home[0]) / host.w, -.5, .5) : 0; F.tilt = ease(F.tilt, lean * .34 + (happy ? 0 : F.lx * .02) + (stay > 5.6 && !happy ? .07 : 0), 2.4, dt); F.vp += (-F.pat * 210 - F.vp * 9) * dt; F.pat += F.vp * dt; F.x = ease(F.x, home[0] + lean * R * .30, 3, dt); F.y = ease(F.y, home[1] + (happy && !host.calm ? -Math.abs(Math.sin(t * 1.7)) * R * .022 : 0) + dismay * R * .02, 4, dt);
      hum.forEach((v, i) => v.set({ f: sound.note([0, 2, 4, 5][i]) / 2, gain: happy ? clamp(F.warm * 4 - i * .8) * .020 : 0 }, .5));
      for (const c of list) {
        if (c.rest && !gone) continue; c.vy += 1900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt; c.turn += c.vt * dt; const dx = c.x - F.x, dy = c.y - F.y, l = Math.hypot(dx, dy) || 1, m = R + c.r * .75;
        if (l < m && !gone && (c.vy > 0 || c.hit)) { nx = dx / l; ny = dy / l; if (c.puff && !c.hit) { c.vx = (dx > 0 ? 1 : -1) * 620; c.vy = -760; c.hit = 1; beat = .5; F.vp += 2; sound.hiss({ band: 700, to: 1800, attack: .03, decay: .16, gain: .16 }); host.later(.6, () => host.say('He doesn’t want it.')); continue; } c.x = F.x + nx * m; c.y = F.y + ny * m; const v = c.vx * nx + c.vy * ny; if (v < 0) { c.vx -= v * 1.28 * nx; c.vy -= v * 1.28 * ny; if (v < -140) { sound.tone(170, { to: 120, decay: .07, gain: .10 }); if (!c.hit) { c.hit = 1; shut = .12; F.vp += .5; } } } c.vt *= .96; c.va = c.vx / c.r * .5; }
        if (c.y > floor - c.r * .5) { c.y = floor - c.r * .5; if (Math.abs(c.vy) > 130) { sound.clink(clamp(Math.abs(c.vy) / 1500), host.pan(c.x)); c.vy *= -.34; c.vx *= .72; } else { c.vy = 0; c.vx *= 1 - (gone ? .1 : 3) * dt; c.vt = ease(c.vt, 0, 6, dt); c.turn = ease(c.turn, Math.round(c.turn / Math.PI) * Math.PI, 6, dt); if (!gone && Math.abs(c.vx) < 6) c.rest = true; } } c.a += c.vx * dt / c.r;
      }
      if (gone) list = list.filter((c) => c.x > -80 && c.x < host.w + 80);
    },
    draw() {
      const { ctx } = top; top.clear(); if (g) g.draw(prog, { size: [host.w, host.h], at: [F.x, F.y], look: [F.lx, F.ly], r: R, tilt: F.tilt, smile: F.smile, lid: F.lid, wink: 0, open_: F.open, warm: F.warm, sag: F.sag, breath: Math.sin(host.t * 1.5), pat: F.pat });
      else { ctx.fillStyle = F.warm > .5 ? '#ffb489' : '#c9bfc3'; ctx.beginPath(); ctx.arc(F.x, F.y, R, 0, 7); ctx.fill(); ctx.fillStyle = '#17131a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(F.x + s * R * .315, F.y - R * .02, R * .095, 0, 7); ctx.fill(); } ctx.strokeStyle = '#4b3b42'; ctx.lineWidth = R * .035; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(F.x - R * .2, F.y + R * .27); ctx.quadraticCurveTo(F.x, F.y + R * (.27 + F.smile * .3), F.x + R * .2, F.y + R * .27); ctx.stroke(); }
      const st = stack(); ctx.fillStyle = 'rgba(30,40,60,.20)'; ctx.beginPath(); ctx.ellipse(st[0][0] + 6, floor + 2, rc * 1.25, rc * .30, 0, 0, 7); ctx.fill(); for (const [x, y] of st) { ctx.save(); ctx.translate(x, y); ctx.scale(1, .36); coins.draw(ctx, 0, rc * .30, rc, 0); ctx.globalAlpha = .35; ctx.fillStyle = '#5a3206'; ctx.beginPath(); ctx.arc(0, rc * .30, rc, 0, 7); ctx.fill(); ctx.globalAlpha = 1; coins.draw(ctx, 0, 0, rc, 0); ctx.restore(); }
      for (const c of list) coins.draw(ctx, c.x, c.y, c.r, c.turn, c.a); if (held) coins.draw(ctx, held.x, held.y, rc * 1.1, 0);
    },
    down(p) { const [x, y] = stack().at(-1); if (Math.hypot(p.x - x, p.y - y) < rc * 2.6) { held = p; return; } if (Math.hypot(p.x - F.x, p.y - F.y) < R) { F.vp += happy ? 1.6 : .4; sound.tone(150, { to: 95, decay: .12, gain: .12 }); if (happy) { beat = .5; [0, 2, 4].forEach((n, i) => sound.tone(sound.note(n), { at: i * .07, decay: .08, gain: .03, type: 'triangle' })); stay = 0; } } },
    up(p) { if (held !== p) return; held = null; if (p.far < 14) pay(); else pay(clamp(p.vx, -1500, 1500), clamp(p.vy, -1900, 600), p.x, p.y); },
  };
}
