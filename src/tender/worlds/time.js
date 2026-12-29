/* Time is money. Every second spent on this page is a grain, in the colour of the place it was spent. They can be stirred, sorted
   and asked for back. They cannot be had back. */

import './time.css';
import { byId } from '../list.js';

const HOME = { id: 'home', name: 'the pile', ground: '#cb132f' };

export default async function time(host) {
  const { sound, clamp, ease, rand } = host, sheet = host.flat(), big = document.createElement('p'), names = document.createElement('div'); big.className = 'time__sum'; names.className = 'time__names'; big.setAttribute('aria-hidden', 'true'); host.el.insertBefore(big, host.words); host.el.append(names);
  const log = [...host.session.get('spent')], first = log.length, each = Math.max(1, Math.ceil(first / 1000)), MOST = 1500, x = new Float32Array(MOST), y = new Float32Array(MOST), ox = new Float32Array(MOST), oy = new Float32Array(MOST), tx = new Float32Array(MOST), ty = new Float32Array(MOST), kind = new Uint8Array(MOST), when = new Uint16Array(MOST), places = [], art = []; let n = 0, r = 12, due = 0, clock = 0, state = 'heap', since = 0, picked = -1, spoke = -9, floor = 0, wall = [0, 0], shown = 0, next = 0, head = null, link = null, gw = 1, gh = 1;
  const who = (id) => (id === 'home' ? HOME : byId(id) || HOME), place = (id) => { let i = places.indexOf(id); if (i < 0) { i = places.length; places.push(id); } return i; };
  const say = (s) => { if (host.t - spoke < .25) return; spoke = host.t; host.say(s); };
  function stamp(i) {                                                // one enamel counter, drawn once
    const c = document.createElement('canvas'), z = host.px, s = Math.ceil(r * 2.7 * z); c.width = c.height = s; const k = c.getContext('2d'), m = s / 2, R = r * z, col = who(places[i]).ground; const sh = k.createRadialGradient(m + R * .12, m + R * .22, R * .6, m + R * .12, m + R * .22, R * 1.22); sh.addColorStop(0, 'rgba(40,10,10,.34)'); sh.addColorStop(1, 'rgba(40,10,10,0)'); k.fillStyle = sh; k.fillRect(0, 0, s, s); k.fillStyle = col; k.beginPath(); k.arc(m, m, R * .97, 0, 7); k.fill(); k.save(); k.clip(); const g = k.createLinearGradient(m - R, m - R, m + R, m + R); g.addColorStop(0, 'rgba(255,255,255,.38)'); g.addColorStop(.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(20,0,10,.26)'); k.fillStyle = g; k.fillRect(0, 0, s, s); k.restore(); k.lineWidth = Math.max(1, R * .13); k.strokeStyle = 'rgba(30,10,10,.16)'; k.beginPath(); k.arc(m, m, R * .90, 0, 7); k.stroke(); k.strokeStyle = 'rgba(255,255,255,.42)'; k.beginPath(); k.arc(m, m, R * .70, 3.4, 5.2); k.stroke(); art[i] = c;
  }
  function add(id, sec, X, Y) { if (n >= MOST) return; const i = n++; kind[i] = place(id); if (!art[kind[i]]) stamp(kind[i]); when[i] = sec; x[i] = ox[i] = X; y[i] = oy[i] = Y; oy[i] -= rand(2, 6); }
  const count = () => { const c = new Map(); log.forEach((id) => c.set(id, (c.get(id) || 0) + 1)); return [...c].sort((a, b) => b[1] - a[1]); };
  /* tall columns, one a place, longest first */
  function columns() {
    const c = count().slice(0, host.narrow ? 7 : 14), across = Math.max(2, Math.floor((wall[1] - wall[0]) / c.length / (r * 2.06) - .9)), step = (wall[1] - wall[0]) / c.length, seen = new Map(); names.replaceChildren(); for (let i = 0; i < n; i++) { const id = places[kind[i]], k = c.findIndex((q) => q[0] === id); const m = seen.get(id) || 0; seen.set(id, m + 1); tx[i] = k < 0 ? wall[1] + 200 : wall[0] + step * k + r * 1.4 + (m % across) * r * 2.04; ty[i] = floor - 34 - r - Math.floor(m / across) * r * 2.04; }
    c.forEach(([id, s], k) => { const e = document.createElement('p'); e.innerHTML = '<b></b><span></span>'; e.firstChild.textContent = `${s} s`; e.lastChild.textContent = who(id).name; e.style.left = `${wall[0] + step * k + r * .4}px`; e.style.top = `${floor - 28}px`; e.style.width = `${step - 4}px`; names.append(e); });
  }
  const sort = host.button('Where did it go?', () => { if (state === 'columns') { state = 'heap'; since = 0; sort.textContent = 'Where did it go?'; names.classList.remove('is-in'); host.el.classList.remove('is-chart'); for (let i = 0; i < n; i++) { ox[i] = x[i] - rand(-3, 3); oy[i] = y[i] + rand(0, 5); } return; } state = 'columns'; since = 0; host.el.classList.add('is-chart'); columns(); names.classList.add('is-in'); sort.textContent = 'Put it back'; const [id, s] = count()[0]; host.say(`Mostly ${id === 'home' ? 'looking at the pile' : who(id).name}. ${s} seconds.`); [0, 2, 4, 5, 7].forEach((k, i) => sound.pluck(sound.note(k), .4, i / 4 - .5, { at: i * .07 })); });
  host.button('Ask for a refund', () => { if (state === 'refund') return; if (state === 'columns') sort.click(); state = 'refund'; since = 0; host.say('One moment.'); sound.tone(80, { to: 320, attack: .4, decay: 2.2, gain: .06 }); }, { quiet: true });
  return {
    size() {
      const { w, h, narrow } = host; r = clamp(Math.sqrt((w * h * (narrow ? .22 : .17)) / Math.max(130, first / each + 60) / 3.6), 6, narrow ? 14 : 21); art.length = 0; places.forEach((_, i) => stamp(i)); wall = narrow ? [0, w] : [w * .40, w]; floor = narrow ? h * .70 : h; gw = Math.ceil(w / (r * 2)) + 2; gh = Math.ceil(h * 1.6 / (r * 2)) + 2; head = new Int32Array(gw * gh); link = new Int32Array(MOST); if (state === 'columns') columns(); shown = -1;
    },
    step(dt, t) {
      since += dt; clock += dt; due = Math.min(first, due + dt * first / 2.3); while (next < due) { if (next % each === 0) { add(log[next], next, rand(wall[0] + r, wall[1] - r), -rand(r, r * 14)); if (next % 7 === 0) sound.tone(sound.note(5 + kind[n - 1] % 9), { decay: .04, gain: .025 }); } next++; }
      if (clock >= 1) { clock -= 1; log.push('time'); if (log.length % each === 0) add('time', log.length - 1, wall[0] + (wall[1] - wall[0]) * rand(.35, .65), -r); sound.hiss({ band: 3600, q: 3, decay: .012, gain: .10 }); sound.tone(sound.note(7), { decay: .05, gain: .02 }); if (log.length === 300) host.say('Five minutes. You could have boiled an egg.'); if (state === 'columns') columns(); }
      const sum = first ? Math.max(Math.floor(due), log.length > first ? log.length : 0) : log.length; if (sum !== shown) { shown = sum; big.textContent = sum.toLocaleString('en-IN'); }
      if (state === 'columns') { for (let i = 0; i < n; i++) { const k = 1 - Math.exp(-dt * (3.2 + (i % 13) * .35)); x[i] += (tx[i] - x[i]) * k; y[i] += (ty[i] - y[i]) * k; ox[i] = x[i]; oy[i] = y[i]; } return; }
      let gy = 2300; if (state === 'refund') { if (since < 2.7) gy = -420 - since * 120; else { if (since - dt < 2.7) { host.say('No refunds.'); for (let i = 0; i < n; i++) oy[i] = y[i] - 5; } if (since > 3.25 && since - dt <= 3.25) { sound.thud(1, { f: 160 }); for (let q = 0; q < 14; q++) sound.clink(.8, rand(-.7, .7)); host.shake(1); } if (since > 4.4) state = 'heap'; } }
      const h = host.hand, push = h.down ? 78 : h.over && !host.coarse ? 44 : 0, D = r * 2, moved = r * 1.8;
      for (let i = 0; i < n; i++) { let vx = (x[i] - ox[i]) * .985, vy = (y[i] - oy[i]) * .985; const s = Math.abs(vx) + Math.abs(vy); if (s < .16 && gy > 0) { vx *= .4; vy *= .5; } vx = clamp(vx, -moved, moved); vy = clamp(vy, -moved, moved); ox[i] = x[i]; oy[i] = y[i]; x[i] += vx; y[i] += vy + gy * dt * dt; if (push) { const dx = x[i] - h.x, dy = y[i] - h.y, d = Math.hypot(dx, dy); if (d < push + r && Math.hypot(h.vx, h.vy) > 30) { const f = (push + r - d) / (d || 1) * .5; x[i] += dx * f; y[i] += dy * f; } } }
      for (let q = 0; q < 4; q++) {
        head.fill(-1); for (let i = 0; i < n; i++) { const cx = clamp(Math.floor(x[i] / D) + 1, 0, gw - 1), cy = clamp(Math.floor((y[i] + host.h * .5) / D), 0, gh - 1), c = cy * gw + cx; link[i] = head[c]; head[c] = i; }
        for (let i = 0; i < n; i++) { const cx = clamp(Math.floor(x[i] / D) + 1, 0, gw - 1), cy = clamp(Math.floor((y[i] + host.h * .5) / D), 0, gh - 1); for (let a = cy; a <= Math.min(gh - 1, cy + 1); a++) for (let b = Math.max(0, cx - 1); b <= Math.min(gw - 1, cx + 1); b++) for (let j = head[a * gw + b]; j >= 0; j = link[j]) { if (a === cy && b === cx && j <= i) continue; if (a === cy && b < cx) continue; const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy; if (d2 >= D * D || d2 < 1e-6) continue; const d = Math.sqrt(d2), f = (D - d) / d * .46; x[i] -= dx * f; y[i] -= dy * f; x[j] += dx * f; y[j] += dy * f; } }
        for (let i = 0; i < n; i++) { if (x[i] < wall[0] + r) x[i] = wall[0] + r; if (x[i] > wall[1] - r) x[i] = wall[1] - r; if (y[i] > floor - r) { y[i] = floor - r; ox[i] = ease(ox[i], x[i], 10, dt); } if (gy < 0 && y[i] < r) y[i] = r; }
      }
      if (h.over && state === 'heap') { let best = r * 1.2; const was = picked; picked = -1; for (let i = 0; i < n; i++) { const d = Math.hypot(x[i] - h.x, y[i] - h.y); if (d < best) { best = d; picked = i; } } if (picked >= 0 && picked !== was && Math.hypot(h.vx, h.vy) < 260) { const id = places[kind[picked]]; say(`Second ${when[picked] + 1}. ${id === 'home' ? 'You were looking at the pile.' : id === 'time' ? 'You were here, watching this.' : `You were in ${who(id).name}.`}`); } } else picked = -1;
    },
    draw() { sheet.clear(); const { ctx } = sheet, s = r * 2.7; for (let i = 0; i < n; i++) ctx.drawImage(art[kind[i]], x[i] - s / 2, y[i] - s / 2, s, s); if (picked >= 0) { ctx.strokeStyle = '#120306'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x[picked], y[picked], r + 3, 0, 7); ctx.stroke(); } },
  };
}
