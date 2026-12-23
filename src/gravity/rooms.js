/* The five rooms. Every room has the same jar; what changes is which wall it
   stands on and what is in the way.

   turn   the jar's rotation in quarter turns: 0 on the floor, 1 on the left
          wall with its mouth to the right, 2 on the ceiling, 3 on the right wall
   coins  how many the player has to bring in; the finish pours in the rest
   bars   glass in the way, in the jar's own frame: x across the mouth, y out
          from it (up = away from the jar), w wide, a tilt in radians. `sway` is
          how far a bar slides from side to side, `every` how long that takes. */
export const ROOMS = [
    { name: 'Down', hint: 'Swing a coin up, over and in.', turn: 0, coins: 10, bars: [] },
    { name: 'Around', hint: 'The way in is from the side.', turn: 0, coins: 12, bars: [{ x: 0, y: 150, w: 210, a: 0 }] },
    { name: 'Sideways', hint: 'Down is wherever the jar is.', turn: 3, coins: 14, bars: [] },
    { name: 'Up', hint: 'Now fall upwards.', turn: 2, coins: 15, bars: [] },
    { name: 'Adrift', hint: 'Wait for the gap.', turn: 2, coins: 16, bars: [{ x: 0, y: 150, w: 150, a: 0, sway: 110, every: 5.5 }] },
];
