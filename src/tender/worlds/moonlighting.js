/* Moonlighting. The coin has a second job. It is lit by tonight's real sun, worked out from the date, so it is as full as the
   moon outside. Drag the sky and time runs; pull the moon into the sea; look away and it takes a break behind a cloud. */

import './moonlighting.css';
import { NOISE, GRAIN } from '../glsl.js';

const FRAG = `in vec2 uv; out vec4 c; uniform vec2 size, at; uniform float r, t, phase, flip, cloud, dawn, sky, wet, horizon, ring; uniform vec3 stars[14]; uniform sampler2D struck; ${NOISE} ${GRAIN}
  vec3 sunAt(){ float a = phase * 6.2831853; return normalize(vec3(sin(a), .28 * abs(sin(a)) + .04, -cos(a))); }
  float lit(){ return .5 - .5 * cos(phase * 6.2831853); }
  float veil(vec2 p){ float s = 0., a = .55; vec2 q = p * vec2(1.3, 3.1) + vec2(t * .016 - cloud * 2.4, 0.); for (int i = 0; i < 4; i++) { s += a * noise(q); q = q * 2.1 + 3.; a *= .5; } return s; }
  void main(){ float H = size.y; vec2 px = vec2(uv.x, 1. - uv.y) * size, p = (px - size * vec2(.5, 0.)) / H, m = (px - at) / r; float hz = horizon, L = lit(), glow = L * (1. - dawn) + dawn * 1.3; vec3 warm = mix(vec3(.98, .88, .66), vec3(1., .72, .30), dawn);
    vec3 deep = mix(vec3(.008, .012, .034), vec3(.34, .20, .22), dawn), low = mix(vec3(.030, .046, .098), vec3(.98, .56, .30), dawn); vec3 col;
    float ly = p.y / hz; vec3 air = mix(deep, low, pow(clamp(ly, 0., 1.), 2.2));
    if (p.y < hz) {
      col = air; vec2 g = rot(sky) * (px - vec2(size.x * .4, H * 1.3)) / 46.; vec2 id = floor(g); float pick = hash(id); if (pick > .72) { vec2 o = hash2(id) * .7 + .15, d = fract(g) - o; float b = pow(hash(id + 7.), 5.); float tw = .75 + .25 * sin(t * (1. + pick * 3.) + pick * 40.); col += vec3(.86, .91, 1.) * (b * 1.5 + .10) * tw * smoothstep(.055 * (.5 + b), .0, length(d)) * (1. - dawn) * (1. - pow(clamp(ly, 0., 1.), 6.)); }
      for (int i = 0; i < 14; i++) { if (stars[i].z <= 0.) continue; vec2 d = abs(px - stars[i].xy); float l = length(d), s = stars[i].z; col += vec3(1., .93, .74) * s * (exp(-l * .55) * 1.6 + .55 * exp(-l * .09) * .35 + max(0., 1. - d.x / (22. * s)) * exp(-d.y * 1.6) + max(0., 1. - d.y / (22. * s)) * exp(-d.x * 1.6)); }
      float q = length(m); col += warm * glow * (.30 * exp(-max(0., q - 1.) * 2.6) + .10 * exp(-max(0., q - 1.) * .7));
      vec2 b = vec2(m.x / max(.02, abs(cos(flip))), m.y); float bq = length(b), f = fwidth(bq);
      if (bq < 1. + f) { vec2 s = vec2(b.x, -b.y); vec3 n = vec3(s, sqrt(max(0., 1. - dot(s, s)))); vec3 g2 = texture(struck, s * .5 + .5).rgb; vec2 k = (g2.rg - .5) * vec2(-2.8, 2.8); vec3 N = normalize(n + vec3(k * .62, 0.)); vec3 S = sunAt(); float d = max(0., dot(N, S)), broad = smoothstep(-.06, .30, dot(n, S)); float seas = smoothstep(.05, .55, noise(s * 1.35 + vec2(3.1, 1.7)) + .5 * noise(s * 2.9 + 9.)), pits = noise(s * 11.) * .5 + noise(s * 23.) * .25;
        vec3 stone = mix(vec3(1., .93, .78), vec3(.60, .54, .47), seas * .72) * (1. + pits * .16); vec3 face = stone * (pow(d, .78) * 1.16 * broad + .016) + vec3(.02, .03, .05) * (1. - broad); face = mix(face, vec3(1., .78, .34) * (.62 + .55 * pow(max(0., dot(N, normalize(vec3(-.4, .5, .8)))), 2.)), dawn); float al = smoothstep(1., 1. - f * 1.5, bq); col = mix(col, face, al); }
      float cl = smoothstep(.02, .75, veil(p) + cloud * .75 - .30 + .25 * (1. - ly) * 0.) * smoothstep(0., .25, cloud) * smoothstep(1.05, .5, ly); float back = exp(-max(0., length(m) - .3) * 1.1) * glow; col = mix(col, mix(vec3(.022, .028, .052), vec3(.92, .60, .42), dawn) + warm * back * .20, cl * .93);
    } else {
      /* the sea, going away from us: how far each row is, and how the swell leans there */
      float dy = p.y - hz, far = .10 / (dy + .006), x = p.x * far; vec2 w = vec2(x * 7., far * 9.); float a = noise(w * vec2(.5, 1.) + vec2(t * .10, t * .42)), b = noise(w * vec2(1.7, 2.6) - vec2(t * .16, -t * .60)), e = noise(vec2(x * 30., far * 26. + t * 1.3)); float swell = a * .55 + b * .32 + e * .22 * smoothstep(0., .10, dy);
      col = mix(low * .62, mix(vec3(.004, .008, .020), vec3(.42, .20, .12), dawn), smoothstep(0., .22, dy)) * (1. + swell * .35); float mx = (at.x - size.x * .5) / H, up = clamp((hz * H - at.y) / r, -1.2, 3.);
      float shy = smoothstep(-1., .4, up), wide = .030 + dy * .42 + r / H * .30, line = exp(-pow((p.x - mx + swell * dy * .30) / wide, 2.)); float glint = smoothstep(.12, .62, swell + line * .50 - .12); col += warm * glow * shy * line * (glint * mix(1.25, .85, smoothstep(0., .3, dy)) + .05);
      col += warm * .5 * glow * shy * exp(-dy * 60.) * exp(-pow((p.x - mx) / .34, 2.));
      if (wet > 0.) { vec2 u = (px - vec2(at.x, max(at.y, hz * H + r * .25))) / r; float q = length(u + swell * .22); col += mix(vec3(.10, .42, .46), warm, .45) * wet * (.34 * smoothstep(1.05, .5, q) * (.7 + .8 * swell) + .20 * exp(-max(0., q - .8) * 1.5)); }
      if (ring > 0. && ring < 1.) { vec2 u = vec2((p.x - mx) * 1., dy * 3.2 + .0); float q = length(u) - ring * .9; col += warm * .5 * (1. - ring) * exp(-pow(q / .014, 2.)); }
    }
    c = vec4(col + grain(gl_FragCoord.xy) * 1.5, 1.); }`;

/* how far through its month the moon is, 0 to 1, at a moment */
const age = (ms) => { const d = (ms - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588; return d - Math.floor(d); };
const called = (p) => ['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full moon', 'waning gibbous', 'last quarter', 'waning crescent'][p < .02 || p > .98 ? 0 : p < .23 ? 1 : p < .27 ? 2 : p < .48 ? 3 : p < .52 ? 4 : p < .73 ? 5 : p < .77 ? 6 : 7];

export default async function moonlighting(host) {
  const { sound, clamp, ease } = host, g = host.gl(), flat = g ? null : host.flat(), coins = g ? null : await host.coins(), struck = g && g.load(host.art.heads, { mip: true }), prog = g && g.program(FRAG); if (struck) await struck.ready;
  const tonight = age(Date.now()), truth = `Tonight: ${called(tonight)}, ${Math.round((.5 - .5 * Math.cos(tonight * Math.PI * 2)) * 100)}% lit.`, stars = new Float32Array(42), notes = []; let R = 100, home = [0, 0], x = 0, y = 0, vx = 0, vy = 0, days = 0, vd = 0, held = null, sky = false, cloud = 0, want = 0, idle = 0, flip = 0, turn = 0, dawn = 0, under = 0, wet = 0, ring = 0, rise = 0, lit = 0, order = 0, next = 6, lines = 0;
  const sea = sound.voice('noise', { q: .5, room: .3 }); const horizon = () => (host.narrow ? .66 : .70);
  const morning = () => { dawn = .001; rise = 0; host.say('Morning. Back to being money.'); [0, 2, 4, 7].forEach((n, i) => sound.bell(sound.note(n), { at: i * .3, gain: .05, decay: 2.4, bright: .1 })); };
  const button = host.button('Skip to new moon', () => { days = days < .5 ? 1 - tonight - .035 + (tonight > .96 ? 1 : 0) : 0; hold = 5; host.say(days ? 'Night off.' : truth); }, { quiet: true }); void button; let hold = 0;
  host.later(4.5, () => { if (!lines) host.say(truth); }); host.later(11, () => { if (!lines) host.say('This is its second job.'); }); host.later(18, () => { if (!lines) host.say('Don’t tell the bank.'); });
  return {
    size() { const { w, h, narrow } = host; R = narrow ? w * .40 : Math.min(h * .265, w * .2); home = narrow ? [w * .53, h * .36] : [w * .66, h * .37]; x = home[0]; y = host.t < .1 && !host.calm ? home[1] + h * .5 : home[1]; },
    step(dt, t) {
      idle += dt; hold = Math.max(0, hold - dt); const H = horizon() * host.h;
      if (held) { vx = vy = 0; x = ease(x, home[0] + (held.x - held.x0) * .35, 9, dt); y = ease(y, home[1] + Math.max(-40, held.y - held.y0), 9, dt); } else { vx += ((home[0] - x) * 26 - vx * 6.4) * dt; vy += ((home[1] - y) * 26 - vy * 6.4) * dt; x += vx * dt; y += vy * dt; }
      const deep = clamp((y - H) / R * .5 + .5), was = under; under = deep; if (deep > .35 && was <= .35 && t > 1.6) { ring = .001; sound.hiss({ band: 1600, to: 300, attack: .05, decay: .9, gain: .22, q: .5, room: .4 }); sound.thud(.3, { f: 90, to: 40 }); host.say('It’s fine. It floats.'); lines++; } if (deep < .3 && was >= .3 && t > 1.6) { ring = .001; sound.hiss({ band: 700, to: 2200, decay: .5, gain: .12, room: .4 }); }
      if (ring) { ring += dt * .45; if (ring > 1) ring = 0; } wet = ease(wet, deep > .5 ? 1 : 0, 4, dt);
      if (held && deep > .72) { rise += dt; if (rise > 2.6 && !dawn) morning(); } else if (!dawn) rise = 0; if (dawn) { rise += dt; dawn = rise < 9 ? ease(dawn, 1, .9, dt) : ease(dawn, 0, .7, dt); if (rise > 9 && dawn < .01) { dawn = 0; host.say(truth); } }
      if (sky) { days += host.hand.vx * dt / host.w * 1.5; vd = 0; } else if (!hold) { vd += (-days * 9 - vd * 4.6) * dt; days += vd * dt; }
      if (idle > 9 && !host.calm && !held) want = 1; if (idle > 21 || idle < .2) { want = 0; if (idle > 21) idle = -8; } cloud = ease(cloud, want, want ? .38 : .5, dt); if (cloud > .86 && !turn) { turn = .001; } if (turn) { turn += dt / 1.1; flip = (turn < 1 ? turn * turn * (3 - 2 * turn) : 1) * Math.PI * 2; if (turn > 1 && cloud < .3) { turn = 0; flip = 0; } }
      if (lit && !host.calm) { next -= dt; if (next < 0) { order = (order + 1) % Math.min(lit, 14); stars[order * 3 + 2] = 1.9; sound.bell(notes[order], { gain: .03, decay: 1.6, bright: .1, room: .6 }); next = order === Math.min(lit, 14) - 1 ? 4 : .42; } } for (let i = 0; i < 14; i++) if (stars[i * 3 + 2] > .8) stars[i * 3 + 2] = ease(stars[i * 3 + 2], .8, 2.4, dt);
      sea.set({ gain: .022 + .018 * Math.sin(t * .55), cut: 420 + 160 * Math.sin(t * .4) }, .4);
    },
    draw(t) {
      const p = tonight + days, phase = p - Math.floor(p), shift = clamp(days, -1.2, 1.2);
      if (g) g.draw(prog, { size: [host.w, host.h], at: [x + shift * host.w * .16, y + Math.abs(shift) * host.h * .05 + (dawn ? (1 - Math.min(1, rise / 6)) * 0 : 0)], r: R, t, phase, flip, cloud, dawn, sky: days * .5 + t * .002, wet, horizon: horizon(), ring, stars, struck });
      else { const { ctx } = flat; flat.clear(); ctx.fillStyle = '#03060f'; ctx.fillRect(0, host.h * horizon(), host.w, host.h); coins.draw(ctx, x, y, R); ctx.globalAlpha = .82; ctx.fillStyle = '#060914'; ctx.beginPath(); ctx.arc(x + R * .5 * (phase > .5 ? 1 : -1), y, R * 1.02, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    },
    down(p) { idle = 0; if (Math.hypot(p.x - x, p.y - y) < R * 1.05) held = p; else if (p.y < host.h * horizon()) { sky = true; hold = 0; } },
    move(p) { idle = 0; if (sky && p.far > 60) { const q = tonight + days, f = q - Math.floor(q); lines++; host.say(`${called(f)[0].toUpperCase()}${called(f).slice(1)}.`); } },
    up(p) { if (sky && p.far < 10) { const i = lit++ % 14; stars[i * 3] = p.x; stars[i * 3 + 1] = p.y; stars[i * 3 + 2] = 2.6; notes[i] = sound.note(Math.round((1 - p.y / (host.h * horizon())) * 9) + 3); sound.bell(notes[i], { gain: .08, decay: 1.8, bright: .15, room: .6 }); if (lit === 1) host.say('That one’s yours.'); lines++; } if (sky && p.far >= 10) host.later(1.6, () => { if (!sky) host.say(truth); }); held = null; sky = false; idle = 0; },
  };
}
