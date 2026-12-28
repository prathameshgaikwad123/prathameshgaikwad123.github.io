/* A Coin Card as a PNG, 2400 by 1350: its ground, its words and its coin just as they
   stand on the screen. The type is measured on the page and set again at full size, so
   it is as sharp as the coin, which is drawn afresh rather than enlarged. */

const W = 2400, H = 1350;

/* the grounds of style.css, "Coin Cards" */
function ground(g, kind) {
  g.fillStyle = kind === 'black' ? '#000' : '#f6f6f4'; g.fillRect(0, 0, W, H);
  if (kind !== 'red') return;
  g.save(); g.translate(W * .5, H * .24); g.scale(W * .85, H * .95);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, '#d41832'); r.addColorStop(.48, '#cb132f'); r.addColorStop(.82, '#b30f2b'); r.addColorStop(1, '#a00c27');
  g.fillStyle = r; g.fillRect(-2, -2, 4, 4); g.restore();
}

/* every piece of type on the card: what it says, how it is set, and where */
function typeOn(stage) {
  const s = stage.getBoundingClientRect(), k = W / s.width, pen = document.createElement('canvas').getContext('2d');
  return [...stage.querySelectorAll('.card__line > span, .card__small, .card__letter')].map((el) => {
    const css = getComputedStyle(el), moved = el.style.transform;
    let m = null, about = null;
    if (moved) { m = new DOMMatrix(css.transform); about = css.transformOrigin.split(' ').map(parseFloat); el.style.transform = 'none'; }
    const b = el.getBoundingClientRect(), words = document.createRange(); words.selectNodeContents(el);
    const left = words.getBoundingClientRect().left, edge = el.parentElement.matches('.card__line') ? el.parentElement.getBoundingClientRect() : null;
    if (moved) el.style.transform = moved;
    const px = parseFloat(css.fontSize), font = (n) => `${css.fontStyle} ${css.fontWeight} ${n}px ${css.fontFamily}`;
    pen.font = font(px); const t = pen.measureText(el.textContent), up = t.fontBoundingBoxAscent, down = t.fontBoundingBoxDescent;
    return {
      text: el.textContent, font: font(px * k), color: css.color, space: css.letterSpacing === 'normal' ? 0 : parseFloat(css.letterSpacing) * k,
      x: (left - s.left) * k, box: (b.left - s.left) * k, top: (b.top - s.top) * k, y: (b.top - s.top + (b.height - up - down) / 2 + up) * k,
      m: m && [m.a, m.b, m.c, m.d, m.e * k, m.f * k], about: about && about.map((v) => v * k),
      over: el.closest('.card__small') ? true : Number(getComputedStyle(el.closest('.card__big, .card__letters')).zIndex) > 0,
      edge: edge && [(edge.left - s.left) * k, (edge.top - s.top) * k, edge.width * k, edge.height * k],
    };
  });
}

function set(g, t) {
  g.save();
  if (t.edge) { g.beginPath(); g.rect(...t.edge); g.clip(); }
  if (t.m) { const ox = t.box + t.about[0], oy = t.top + t.about[1]; g.translate(ox, oy); g.transform(...t.m); g.translate(-ox, -oy); }
  g.font = t.font; g.fillStyle = t.color; if ('letterSpacing' in g) g.letterSpacing = `${t.space}px`;
  g.fillText(t.text, t.x, t.y); g.restore();
}

/* card: the .card element; coin: what mountCoin gave; kind: the card's ground */
export async function saveCard(card, coin, kind, name) {
  await document.fonts.ready;
  const page = document.createElement('canvas'); page.width = W; page.height = H; const g = page.getContext('2d');
  card.classList.add('is-saving');             // small type at its own share of the card, not at the size a phone needs
  const type = typeOn(card.querySelector('.card__stage'));
  card.classList.remove('is-saving');
  ground(g, card.matches('.is-dawn') ? 'red' : kind);
  type.filter((t) => !t.over).forEach((t) => set(g, t));
  coin.picture(W, H, (canvas) => g.drawImage(canvas, 0, 0, W, H));
  type.filter((t) => t.over).forEach((t) => set(g, t));
  const file = await new Promise((done, fail) => { page.toBlob((b) => (b ? done(b) : fail(new Error('No picture'))), 'image/png'); });
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = `${name}.png`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
