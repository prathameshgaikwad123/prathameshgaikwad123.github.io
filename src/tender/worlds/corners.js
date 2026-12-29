/* Cutting corners. The name is printed on a square card. Cut a corner off, and another: each cut is a straight one that
   just touches the circle inside the square, so however it is done, and in whatever order, what is left is
   on its way to being round. At the end it is round, and it is money. */

import './corners.css';

const TAU = Math.PI * 2, KIND = [.21, -.02];          // how far the card is tipped at rest, and its lean

export default async function corners(host) {
  const { sound, clamp, ease } = host, layer = host.flat(), { ctx } = layer, coins = await host.coins();
  host.name.classList.add('visually-hidden');                       // it is on the card
  let R = 100, card, points, scraps = [], cuts = 0, near = -1, lean = -.05, spin = 0, up = 0, lift = 0, auto = 0, coin = null, wait = 0, off = 0, cx = 0, cy = 0, floor = 0, drop = -1;

  /* the card, printed once; pieces are cut out of this picture */
  function print() {
    const s = Math.round(R * 2 * host.px), c = document.createElement('canvas'); c.width = c.height = s; const k = c.getContext('2d');
    const g = k.createLinearGradient(0, 0, s, s); g.addColorStop(0, '#dd1f3b'); g.addColorStop(.5, '#cb132f'); g.addColorStop(1, '#b40f28'); k.fillStyle = g; k.fillRect(0, 0, s, s);
    k.fillStyle = '#ffe9dc'; const z = s * .262; k.font = `700 ${z}px 'Google Sans', sans-serif`; if ('letterSpacing' in k) k.letterSpacing = `${-.06 * z}px`; k.textBaseline = 'alphabetic';
    k.fillText('Cutting', s * .055, s * .055 + z * .74); k.fillText('corners', s * .055, s * .055 + z * 1.66);
    k.font = `500 ${s * .034}px 'Google Sans', sans-serif`; if ('letterSpacing' in k) k.letterSpacing = '0px'; k.fillText('It was a square', s * .062, s * .905); k.fillText('when it left here.', s * .062, s * .945);
    /* paper is never quite flat: the faintest cloud in it */
    for (let i = 0; i < 260; i++) { k.fillStyle = i % 2 ? 'rgba(255,255,255,.012)' : 'rgba(60,0,10,.014)'; k.beginPath(); k.ellipse(host.rand(0, s), host.rand(0, s), host.rand(.02, .12) * s, host.rand(.01, .05) * s, host.rand(0, 3), 0, TAU); k.fill(); }
    return c;
  }
  const fresh = () => { points = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; cuts = 0; coin = null; auto = 0; wait = 0; drop = 0; near = -1; off = 0; };

  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(a) / 2; };
  function cut(i, quiet = false) {
    const v = points[i], a = Math.atan2(v[1], v[0]), nx = Math.cos(a), ny = Math.sin(a), n = points.length, before = points[(i + n - 1) % n], next = points[(i + 1) % n];
    const meet = (q) => { const d0 = v[0] * nx + v[1] * ny - 1, d1 = q[0] * nx + q[1] * ny - 1, t = clamp(d0 / (d0 - d1)); return [v[0] + (q[0] - v[0]) * t, v[1] + (q[1] - v[1]) * t]; };        // the straight line that just touches the circle, facing this corner
    if (Math.hypot(v[0], v[1]) - 1 < .0025) return false;
    const p = meet(before), q = meet(next), tri = [p, v, q]; points.splice(i, 1, p, q); cuts++; off = 1 - area(points) / 4;
    const mx = (p[0] + v[0] + q[0]) / 3, my = (p[1] + v[1] + q[1]) / 3, c = Math.cos(lean), s = Math.sin(lean), big = Math.hypot(v[0] - p[0], v[1] - p[1]);
    scraps.push({ tri: tri.map(([X, Y]) => [X - mx, Y - my]), mx, my, x: cx + (mx * c - my * s) * R, y: cy + (mx * s + my * c) * R, vx: nx * host.rand(60, 160) + host.rand(-40, 40), vy: ny * 90 - host.rand(60, 190), a: lean, va: host.rand(-5, 5), flat: host.rand(0, 6), down: false, big });
    if (scraps.length > 90) scraps.shift();
    spin += (mx * -.5 + my * .25) * big * 1.6; up = Math.min(1, up + .5 * big);
    sound.hiss({ band: 5200 + cuts * 60, q: .8, decay: .05, gain: .16, pan: nx * .4 }); sound.hiss({ band: 3000, q: 2, at: .055, decay: .03, gain: .2, pan: nx * .4 }); sound.bell(2200 + cuts * 40, { at: .055, gain: .025, decay: .08, pan: nx * .4, room: .1 }); host.buzz(8);
    if (!quiet) speak(); return true;
  }
  function speak() {
    const gone = Math.round(off * 100);
    if (cuts === 1) host.say('One. Saved a bit there.'); else if (cuts === 2) host.say('Nobody noticed.'); else if (cuts === 3) host.say('It’s getting easier.');
    else if (cuts === 4) host.say('Still looks fine from a distance.'); else if (cuts < 9) host.say(`${gone}% of it is on the floor.`); else host.say('It has the idea now.');
    if (cuts === 11) auto = .5;
  }
  /* the corner under the hand, if one is */
  function which(p) { const c = Math.cos(-lean), s = Math.sin(-lean), x = (p.x - cx) / R, y = (p.y - cy) / R, X = x * c - y * s, Y = x * s + y * c; let best = -1, d = p.touch ? .62 : .5; points.forEach((v, i) => { const e = Math.hypot(v[0] - X, v[1] - Y); if (e < d && Math.hypot(v[0], v[1]) > 1.004) { d = e; best = i; } }); return best; }

  const trace = (p, k = 1) => { ctx.beginPath(); p.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * R * k, y * R * k)); ctx.closePath(); };
  function piece(p, shade) { ctx.save(); trace(p); ctx.clip(); return () => { if (shade) { ctx.fillStyle = shade; ctx.fillRect(-R * 2, -R * 2, R * 4, R * 4); } ctx.restore(); }; }

  const act = host.button('Cut a corner', () => { if (coin) { fresh(); host.say(host.first); act.textContent = 'Cut a corner'; return; } let far = 0; points.forEach((v, i) => { if (Math.hypot(...v) > Math.hypot(...points[far]) + 1e-6) far = i; }); cut(far); }, { quiet: true });
  host.first = 'Cut one off. Nobody will notice.';
  const finish = () => { coin = { t: 0, r: 1, landed: false }; act.textContent = 'New card'; };

  fresh(); drop = host.calm ? 1 : -1;
  return {
    size() { const { w, h, narrow } = host; R = narrow ? Math.min(w * .43, h * .26) : Math.min(w * .235, h * .35); cx = narrow ? w * .5 : w * .57; cy = narrow ? h * .40 : h * .455; floor = h - 6; card = print(); },
    step(dt, t) {
      if (drop < 1) { drop = Math.min(1, drop + dt * 1.5); if (drop === 1) sound.hiss({ band: 700, q: .6, decay: .12, gain: .12 }); }
      const h = host.hand; if (h.over && !coin && !h.down) near = which(h); else if (!h.over) near = -1; host.el.style.cursor = near >= 0 ? 'pointer' : '';
      lean = ease(lean, KIND[1] - .05 + spin * .06 + (h.over ? (h.x / host.w - .5) * .05 : Math.sin(t * .6) * .012), 5, dt); spin = ease(spin, 0, 4, dt); up = ease(up, 0, 6, dt); lift = ease(lift, near >= 0 ? 1 : 0, 14, dt);
      if (auto > 0 && !coin) {                                      // it carries on without you, and faster
        wait -= dt; if (wait <= 0) { let far = 0; points.forEach((v, i) => { if (Math.hypot(...v) > Math.hypot(...points[far]) + 1e-6) far = i; }); if (!cut(far, true) || points.length > 60) { finish(); } auto = Math.max(.045, auto * .80); wait = auto; }
      }
      if (coin) {
        coin.t += dt; if (coin.t > .55 && !coin.landed) { coin.landed = true; sound.bell(784, { gain: .14, decay: 1.4, bright: .3 }); sound.bell(1175, { at: .07, gain: .1, decay: 1.6, bright: .3 }); sound.clink(1, 0, 1.6); sound.thud(.4); host.shake(.35); host.say('Cut enough corners and it turns into money.'); }
      }
      for (const s of scraps) {
        if (s.down) continue; s.vy += 1500 * dt; s.vx *= 1 - .9 * dt; s.vy *= 1 - 1.1 * dt; s.flat += dt * 5; s.x += (s.vx + Math.sin(s.flat) * 60) * dt; s.y += s.vy * dt; s.a += s.va * dt;
        const under = floor - s.big * R * .22 - (scraps.indexOf(s) % 5) * 2; if (s.y > under) { s.y = under; if (Math.abs(s.vy) > 160) { s.vy *= -.22; s.va *= .5; sound.hiss({ band: 1600, q: .7, decay: .05, gain: .05, pan: host.pan(s.x) }); } else { s.down = true; } }
      }
    },
    draw(t) {
      layer.clear(); const px = 1 / host.px;
      for (const s of scraps) {
        const tip = s.down ? 1 : .35 + .65 * Math.abs(Math.cos(s.flat * .7)); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); ctx.scale(1, tip);
        ctx.save(); ctx.translate(3, s.down ? 5 : 26); trace(s.tri); ctx.fillStyle = `rgba(110,60,0,${s.down ? .28 : .12})`; ctx.fill(); ctx.restore();
        ctx.save(); ctx.translate(0, 2.2); trace(s.tri); ctx.fillStyle = '#7d0a1c'; ctx.fill(); ctx.restore();
        const end = piece(s.tri, s.down ? 'rgba(60,0,10,.10)' : null); ctx.drawImage(card, (-s.mx - 1) * R, (-s.my - 1) * R, R * 2, R * 2); end(); ctx.restore();
      }
      const e = 1 - (1 - clamp(drop)) ** 4, y = cy - (1 - e) * host.h * .9 - up * 10 + Math.sin(t * .9) * 3, high = 26 + up * 26;
      let sx = 1, k = 1, turn = 0, gold = false; if (coin) { const q = clamp(coin.t / .95), z = 1 - (1 - q) ** 3; turn = z * Math.PI * 3; k = 1 - .30 * z; gold = turn > Math.PI / 2; sx = Math.cos(turn); }
      if (gold) {
        const r = R * k, by = cy - Math.sin(clamp(coin.t / .95) * Math.PI) * R * .5 + Math.sin(t * .9) * 3, at = turn + (host.calm ? 0 : Math.max(0, coin.t - 1.2) * .7); ctx.save(); ctx.filter = 'blur(14px)'; ctx.fillStyle = 'rgba(110,60,0,.34)'; ctx.beginPath(); ctx.ellipse(cx + 8, by + r * .16, r * Math.max(.12, Math.abs(Math.cos(at))), r, 0, 0, TAU); ctx.fill(); ctx.restore(); coins.draw(ctx, cx, by, r, at); return;
      }
      ctx.save(); ctx.translate(cx, y); ctx.rotate(lean); ctx.scale(sx * k || .01, k);
      ctx.save(); ctx.shadowColor = 'rgba(110,55,0,.38)'; ctx.shadowBlur = (30 + high) * host.px; ctx.shadowOffsetX = 10 * host.px; ctx.shadowOffsetY = high * host.px; trace(points); ctx.fillStyle = '#8e0c21'; ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(1.5, 5); trace(points); ctx.fillStyle = '#8e0c21'; ctx.fill(); ctx.restore();
      const end = piece(points); ctx.drawImage(card, -R, -R, R * 2, R * 2); const g = ctx.createLinearGradient(-R, -R, R, R), at = .5 + (host.hand.over ? (host.hand.x / host.w - .5) * .5 : Math.sin(t * .4) * .12); g.addColorStop(clamp(at - .28), 'rgba(255,255,255,0)'); g.addColorStop(clamp(at), 'rgba(255,255,255,.13)'); g.addColorStop(clamp(at + .28), 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-R, -R, R * 2, R * 2); end();
      trace(points); ctx.lineWidth = px * 1.5; ctx.strokeStyle = 'rgba(255,190,180,.35)'; ctx.stroke();
      if (near >= 0 && points[near]) {                               // where it would be cut
        const v = points[near], a = Math.atan2(v[1], v[0]), L = Math.sqrt(Math.max(0, Math.hypot(...v) ** 2 - 1)); ctx.save(); ctx.rotate(a); ctx.setLineDash([9, 7]); ctx.lineDashOffset = -t * 22; ctx.lineWidth = 2.5; ctx.strokeStyle = `rgba(255,240,225,${lift})`; const m = Math.min(1.2, L + .16) * R; ctx.beginPath(); ctx.moveTo(R, -m); ctx.lineTo(R, m); ctx.stroke(); ctx.restore();
      }
      ctx.restore();
    },
    down(p) { if (coin) { if (coin.t > 1) { fresh(); drop = host.calm ? 1 : -1; host.say(host.first); act.textContent = 'Cut a corner'; } return; } near = which(p); if (near >= 0 && !auto) cut(near); },
    move(p) { if (coin || auto || p.far < 8) return; const i = which(p); if (i >= 0 && Math.hypot(...points[i]) > 1.02) cut(i); },
  };
}
