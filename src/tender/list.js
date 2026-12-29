/* Every world: its address, its name, what it says first, and its two colours (the ground, and the ink on it), in the order they
   follow one another. Plain facts only, because the page is written to HTML from this at build time. Each one is worlds/<id>.js. */
export const WORLDS = [
  { id: 'inflation', name: 'Inflation', line: 'Hold to pump.', ground: '#ffc4bd', ink: '#2a0509' },
  { id: 'ends-meet', name: 'Making ends meet', line: 'Bring the two ends together.', ground: '#f4eee4', ink: '#1b0a0a' },
  { id: 'cheque', name: 'Blank cheque', line: 'Sign it. Go big.', ground: '#cb132f', ink: '#fff6f1' },
  { id: 'penny-drops', name: 'The penny drops', line: 'Drop one. Wait for it.', ground: '#0d3a3f', ink: '#e4f2ea' },
  { id: 'problem', name: 'Throwing money at the problem', line: 'Flick a coin at it.', ground: '#fbfaf6', ink: '#111010' },
  { id: 'interest', name: 'Compound interest', line: 'It grows as long as you look.', ground: '#5b0a16', ink: '#fff1d8' },
  { id: 'shadow', name: 'Shadow economy', line: 'Nothing going on here.', ground: '#e8c9ae', ink: '#3a1a10' },
  { id: 'drain', name: 'Money down the drain', line: 'Flick the coin in.', ground: '#1d0409', ink: '#ffd9d2' },
  { id: 'corners', name: 'Cutting corners', line: 'Cut one off. Nobody will notice.', ground: '#f0b429', ink: '#2a1402' },
  { id: 'moonlighting', name: 'Moonlighting', line: 'By day, a coin.', ground: '#060914', ink: '#f5e9cf' },
  { id: 'happiness', name: 'Money can’t buy happiness', line: 'Go on, try.', ground: '#b9c7d6', ink: '#1d2733' },
  { id: 'sound', name: 'A sound investment', line: 'Returns are low. Turn it up.', ground: '#0b0808', ink: '#f3d79a' },
  { id: 'pennies', name: 'Look after the pennies', line: 'This is Penny.', ground: '#efe5cf', ink: '#2b1a0c' },
  { id: 'black-market', name: 'Black market', line: 'Mind your eyes.', ground: '#050505', ink: '#b9b4ae' },
  { id: 'time', name: 'Time is money', line: 'Every grain is a second you spent here.', ground: '#f6f6f4', ink: '#120306' },
];
export const byId = (id) => WORLDS.find((w) => w.id === id);
