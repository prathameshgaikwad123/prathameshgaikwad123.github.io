/* Compound interest. A coin whose middle is a coin whose middle is a coin.
   The plane is unrolled by a logarithm, so one ring of coin can be laid over it for ever, and turned a
   little, so that once round comes out two rings further in: a red rim and a gold one, winding in together. The longer it is looked at the faster it
   goes; look away and it stops. The sound does the same thing: a note that is always rising and never gets higher. */

import './interest.css';
import { ROOM, GRAIN } from '../glsl.js';

const FRAG = `in vec2 uv; out vec4 c;
  uniform vec2 size, eye; uniform float zoom, turn, heat; uniform sampler2D words;
  const float RING = .47, ARMS = 2.;                      // how much smaller each coin is than the one round it, as a logarithm (e to the -RING)
  ${ROOM} ${GRAIN}
  /* a half round moulding between a and b: how it leans */
  float bead(float x, float a, float b){ float t = clamp((x - a) / (b - a), 0., 1.) * 2. - 1.; return (x < a || x > b) ? 0. : t / sqrt(max(.06, 1.02 - t * t)); }
  void main(){
    vec2 p = (uv * size - eye) / min(size.x, size.y) * 2.; float r = max(length(p), 1e-5), a = atan(p.y, p.x);
    /* log z, then turned */
    vec2 w = vec2(log(r), a), k = vec2(1., -ARMS * RING / 6.2831853); w = vec2(w.x * k.x - w.y * k.y, w.x * k.y + w.y * k.x);
    w.x -= zoom; w.y += turn;
    float foot = length(k) / (r * min(size.x, size.y) * .5), at = w.x / RING, n = floor(at), x = 1. - (at - n), f = foot / RING;       // x: 0 at the rim of this coin, 1 where the next begins
    float odd = mod(n, 2.), ang = w.y + odd * 1.7;            // odd: which of the two it is
    /* how the metal leans here: s along the radius, q round it */
    float s = 0., q = 0., dark = 1.;
    s += bead(x, .0, .13) * 1.15;
    float N = 84., u = fract(ang / 6.2831853 * N) - .5, bw = .105, bx = (x - .215) / bw, by = u * 6.2831853 / N / RING / bw * 1.0, bd = bx * bx * 4. + by * by * 4.;
    if (bd < 1.) { float z = sqrt(max(.05, 1. - bd)); s += bx * 2. / z * .8; q -= by * 2. / z * .8; } else dark *= mix(1., .62, smoothstep(.12, .16, x) * smoothstep(.31, .27, x));
    /* the words, standing up out of a flat band */
    float tx = ang / 6.2831853, ty = (x - .335) / .33; vec2 e = vec2(1. / 4096., 1. / 200.); float lod = max(0., log2(foot / 6.2831853 * 4096.)); float inside = step(0., ty) * step(ty, 1.);
    vec2 tu = vec2(-tx, 1. - ty);
    s += inside * (textureLod(words, tu + vec2(0., e.y * 2.), lod).r - textureLod(words, tu - vec2(0., e.y * 2.), lod).r) * -1.25;
    q += inside * (textureLod(words, tu + vec2(e.x * 2., 0.), lod).r - textureLod(words, tu - vec2(e.x * 2., 0.), lod).r) * 1.25;
    float up = inside * textureLod(words, tu, lod).r;
    s += bead(x, .69, .79) * 1.0;
    /* the reeded wall that drops to the next coin */
    float wall = smoothstep(.79, .81, x), M = 120., v = fract(ang / 6.2831853 * M) - .5, reed = smoothstep(.9, .15, foot * M / 6.2831853); q += wall * sin(v * 6.2831853) * 1.1 * reed; s += wall * -.35; dark *= mix(1., mix(.95, .16, smoothstep(.80, 1., x)), wall);
    dark *= mix(1., .55, smoothstep(.03, .0, abs(x - .14)) * .8); dark *= mix(1., .6, smoothstep(.03, .0, abs(x - .685)) * .8);
    /* back from the ring to the screen: the map only turns and scales, so the lean only has to be turned */
    float around = a - atan(k.y, k.x); vec2 out1 = vec2(cos(around), sin(around)), out2 = vec2(-out1.y, out1.x); float clear = smoothstep(.55, .06, f);
    vec2 lean = (out1 * s + out2 * q) * .62 * clear;
    vec3 m = normalize(vec3(lean + p * .10, 1.)), d = reflect(normalize(vec3(p * .22, -1.)), m);
    float i = min(room(d) * 1.42, 1.5) * dark; i = mix(.52, i, clear);
    i += up * .10;
    vec3 g = gold(i * 1.05), h = red(i * .92); vec3 col = mix(h, g, odd);
    col = mix(col, gold(i), smoothstep(.13, .125, x) * (1. - odd) * clear);                       // the rim stays gold on the red ones
    float deep = smoothstep(.0, .55, r); col *= mix(.55, 1., deep); col += vec3(1., .72, .32) * (.10 + .55 * heat) * exp(-r * mix(9., 3.2, heat));
    col *= 1. - .30 * smoothstep(.8, 2.2, r);
    c = vec4(col + grain(gl_FragCoord.xy), 1.);
  }`;

export default async function interest(host) {
  const { sound, clamp, ease, mix } = host, g = host.gl(), sum = document.createElement('p'); sum.className = 'interest__sum'; sum.setAttribute('aria-hidden', 'true'); host.words.prepend(sum);
  let zoom = 0, speed = 0, owed = 1, heat = 0, turn = 0, away = 0, x = .5, y = .5, looked = false, said = 0;
  if (!g) { host.el.classList.add('is-flat'); host.name.after(sum); sum.textContent = '₹1.00'; return { step(dt) { owed *= Math.exp(.07 * dt); sum.textContent = `₹${owed.toFixed(2)}`; } }; }

  /* the words round the rim, three times round, soft enough at the edges to have sides */
  const band = document.createElement('canvas'); band.width = 4096; band.height = 200; const k = band.getContext('2d'); k.fillStyle = '#000'; k.fillRect(0, 0, 4096, 200); k.fillStyle = '#fff'; k.font = "700 150px 'Google Sans', sans-serif"; k.filter = 'blur(2px)'; k.textBaseline = 'middle';
  const say = 'interest on interest on ', wide = k.measureText(say).width, times = Math.round(4096 / wide); for (let i = 0; i < times; i++) { k.save(); k.translate((i * 4096) / times, 104); k.scale(4096 / times / wide, 1); k.fillText(say, 0, 0); k.restore(); }
  const words = g.texture(band, { mip: true, wrap: 'repeat' }), p = g.program(FRAG);
  if (g.gl.getExtension('EXT_texture_filter_anisotropic')) { const a = g.gl.getExtension('EXT_texture_filter_anisotropic'); g.gl.bindTexture(g.gl.TEXTURE_2D, words.tex); g.gl.texParameterf(g.gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 4); }

  /* eight octaves of one note, loud in the middle and silent at both ends, all sliding up together */
  const voices = Array.from({ length: 7 }, () => sound.voice('sine', { room: .4 }));
  function hum() { const loud = clamp(speed * .7) * .05; voices.forEach((v, i) => { const o = (((i + zoom / .47 / 6) % 7) + 7) % 7, f = 55 * 2 ** o, b = Math.exp(-(((o - 3.2) / 1.5) ** 2)); v.set({ f, gain: loud * b, pan: (x - .5) * .5 }, o < .1 || o > 6.9 ? .001 : .08); }); }

  const leave = (gone) => { if (gone && !away) { away = 1; host.say('You looked away. It noticed.'); } else if (!gone && away) { away = 0; host.say('That’s better.'); said = host.t; } };
  host.on(window, 'blur', () => leave(true)); host.on(window, 'focus', () => leave(false)); host.on(document.documentElement, 'mouseleave', () => leave(true)); host.on(document.documentElement, 'mouseenter', () => leave(false));

  return {
    step(dt, t) {
      const pressed = host.hand.down, want = away ? -.25 : pressed ? 2.6 : host.calm ? .12 : .32 + Math.min(.5, Math.log(owed) * .04);
      speed = ease(speed, want, pressed ? 1.4 : 2.2, dt); zoom += speed * dt; heat = ease(heat, pressed ? 1 : 0, 1.6, dt); if (!away) owed *= Math.exp(.07 * Math.max(0, speed) * 3 * dt);
      turn += dt * (host.calm ? 0 : .05) + (pressed ? host.hand.vx * dt * .0012 : 0);
      const hx = host.hand.over ? host.hand.x / host.w : .5, hy = host.hand.over ? host.hand.y / host.h : .5; x = ease(x, mix(host.narrow ? .5 : .62, hx, .16), 3, dt); y = ease(y, mix(host.narrow ? .40 : .47, hy, .16), 3, dt);
      if (pressed && !looked) { looked = true; host.say('That’s the spirit.'); said = t; } else if (!away && looked && !pressed && t - said > 4 && owed > 25) host.say('You’re very interested.');
      sum.textContent = owed < 1000 ? `₹${owed.toFixed(owed < 100 ? 4 : 2)}` : owed < 1e9 ? host.rupees(owed) : '₹ a lot'; hum();
    },
    draw() { g.draw(p, { size: [g.canvas.width, g.canvas.height], eye: [x * g.canvas.width, (1 - y) * g.canvas.height], zoom, turn, heat, words }); },
  };
}
