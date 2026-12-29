/* Look after the pennies, and the pounds will look after themselves. So here is one to look after. She is in ../penny.js.
   Every coin she eats is four more legs; at a hundred she can look after herself, and goes, and may be met elsewhere. */

import './pennies.css';
import { makePenny } from '../penny.js';

export default async function pennies(host) {
  const { sound, clamp, rand } = host, sheet = host.flat({ above: true }), coins = await host.coins(), kept = host.session.get('penny'); let away = kept.loose, child = away, pet, grown = 0, spoke = -9, noted = 0;
  const say = (s) => { if (host.t - spoke < 1.4) return; spoke = host.t; host.say(s); };
  const heard = (what) => {
    const pan = pet ? host.pan(pet.head.x) : 0; if (what === 'foot') sound.hiss({ band: 3400, q: 2, decay: .012, gain: .018, pan, room: .04 }); else if (what === 'curl') { sound.clink(1, pan, 1.5); sound.bell(520, { gain: .06, decay: .5, pan }); say(['She’s shy.', 'That’s her being a coin.', 'Slower.'][noted++ % 3]); } else if (what === 'uncurl') say('She’s fine.');
    else if (what === 'joy') { for (let i = 0; i < 7; i++) sound.pluck(sound.note(3 + i), .3, pan, { at: i * .06 }); say('She likes you.'); } else if (what === 'sleep') say('Asleep.'); else if (what === 'wake') say('Morning.');
    else if (what === 'eat') { pet.legs += 4; grown = 1; [0, 2, 4].forEach((n, i) => sound.bell(sound.note(5 + n), { at: i * .06, gain: .05, decay: .5, pan })); if (!child) host.session.set('penny', { legs: pet.legs, loose: false }); if (pet.legs >= 100 && !child) { spoke = -9; say('One hundred. She can look after herself now.'); pet.bow(); host.later(2.6, () => { pet.leave(); away = true; host.session.set('penny', { legs: 100, loose: true }); }); } else say(`${pet.legs} legs.${pet.legs > 60 ? ' She’s saving up.' : ''}`); }
  };
  const drop = (x, y) => { if (!pet) return; pet.feed(x, y); sound.clink(.6, host.pan(x)); host.session.add('coins', 1); };
  host.button('Drop a coin', () => drop(rand(.3, .85) * host.w, rand(.2, .6) * host.h), { quiet: true });
  function arrive() {
    const { w, h, narrow } = host, size = narrow ? 33 : clamp(h * .070, 42, 74); pet = makePenny({ rand, coins, on: heard, size: child ? size * .55 : size, legs: child ? 8 : Math.max(36, kept.legs), box: narrow ? [.16, .12, .84, .58] : [.12, .14, .90, .62] });
    if (child) { pet.place(-60, h * .4, 0); host.say('This is Penny’s.'); return; } pet.along((u) => (narrow ? [w * (.5 + .27 * Math.sin(u * 8 + 1.2)), h * (.62 - .46 * u)] : [w * (.17 + .66 * u), h * (.36 - .20 * Math.sin(u * 6.9 + .2))]));
  }
  return {
    size() { arrive(); },
    step(dt, t) { grown = Math.max(0, grown - dt); pet.step(dt, { w: host.w, h: host.h, hand: host.hand, calm: host.calm }); if (pet.gone && !child) { child = true; host.later(1.5, arrive); pet = { ...pet, step() {}, draw() {}, feed() {}, hit: () => -1, head: { x: 0, y: 0 }, gone: false, food: [] }; } if (t > 5 && t - dt <= 5 && spoke < 0) host.say(`${pet.legs} legs. She’s saving up for a hundred.`); },
    draw(t) { sheet.clear(); for (const f of pet.food || []) { const k = Math.min(1, f.t * 5), y = f.y - (1 - k) * 60; sheet.ctx.fillStyle = 'rgba(70,35,5,.16)'; sheet.ctx.beginPath(); sheet.ctx.arc(f.x + 3, f.y + 5, 17, 0, 7); sheet.ctx.fill(); coins.draw(sheet.ctx, f.x, y, 17, (1 - k) * 4); } pet.draw(sheet.ctx, t); },
    down(p) { p.on = pet.hit(p.x, p.y); if (p.on >= 0 && !p.touch) pet.touch(false); },
    move(p) { if (p.on >= 0 && p.far > 20) pet.touch(false); },
    up(p) { if (p.far > 12) return; if (p.on >= 0) pet.touch(p.since < .16); else drop(p.x, p.y); },
  };
}
