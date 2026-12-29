/* A card as a PNG, 2400 by 1350, just as it stands. The browser is asked to set the card's
   own markup and type again as a picture (an SVG with the page in it), with the ribbon drawn
   afresh at that size rather than enlarged. */

const W = 1200, H = 675, SHARP = 2;
let kit = null;

const asData = (blob) => new Promise((done, fail) => { const f = new FileReader(); f.onload = () => done(f.result); f.onerror = fail; f.readAsDataURL(blob); });

/* the page's own rules, with the typeface written into them: a picture may not fetch anything */
async function rules() {
  if (kit) return kit;
  let css = '', faces = '';
  for (const sheet of document.styleSheets) for (const rule of sheet.cssRules) {
    if (rule instanceof CSSFontFaceRule) {  const at = /url\(["']?([^"')]+)/.exec(rule.cssText); const url = new URL(at[1], sheet.href || location.href); const data = await asData(await (await fetch(url)).blob()); faces += `@font-face{font-family:${rule.style.getPropertyValue('font-family')};src:url(${data}) format('woff2');font-weight:${rule.style.getPropertyValue('font-weight')};font-style:${rule.style.getPropertyValue('font-style') || 'normal'}}\n`; }
    else css += `${rule.cssText}\n`;
  }
  kit = `${faces}${css}`;
  return kit;
}

export default async function save(card, name, draw) {
  const css = await rules();
  const room = document.createElement('div'); room.style.cssText = `position:fixed;left:-9999px;top:0;width:${W}px;height:${H}px`;
  const copy = card.cloneNode(true); copy.classList.add('is-saving', 'is-live'); copy.classList.remove('is-on'); copy.style.borderRadius = 0;
  copy.querySelectorAll('.art canvas, .ink, .ink__edge').forEach((c) => c.remove()); copy.classList.remove('has-ink');
  const gold = copy.classList.contains('has-gold'); copy.querySelectorAll(gold ? '.card__in' : '.gold').forEach((el) => el.remove()); if (!gold) copy.querySelector('.card__in').removeAttribute('inert'); /* a tossed card: a picture has no back to hide, so only the side that is up is kept, lying flat */
  const toss = copy.querySelector('.toss'); if (toss) { const heads = copy.querySelector('[data-side]').textContent !== 'Tails.'; toss.querySelector(heads ? '.toss__face--tails' : '.toss__face--heads').remove(); toss.style.transform = toss.firstElementChild.style.transform = 'none'; }
  const metal = document.querySelector('.is-gold'); if (metal) room.className = 'is-gold'; room.append(copy); document.body.append(room);
  try {
    const waits = [...copy.querySelectorAll('.art')].map((el, i) => {
      const c = document.createElement('canvas'); c.width = Math.round(el.clientWidth * SHARP); c.height = Math.round(el.clientHeight * SHARP); draw(c.getContext('2d'), i);
      const img = new Image(); img.src = c.toDataURL('image/png'); img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; el.append(img); el.removeAttribute('style'); return img.decode();
    });
    await Promise.all(waits);
    const page = document.createElement('div'); if (metal) page.className = 'is-gold'; page.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml'); page.style.cssText = `width:${W}px;height:${H}px;font:500 16px/1.35 'Google Sans',sans-serif;-webkit-font-smoothing:antialiased`;
    const style = document.createElement('style'); style.textContent = css; page.append(style, copy);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * SHARP}" height="${H * SHARP}" viewBox="0 0 ${W} ${H}"><foreignObject width="${W}" height="${H}">${new XMLSerializer().serializeToString(page)}</foreignObject></svg>`;
    const picture = new Image(); picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; await picture.decode();
    const out = document.createElement('canvas'); out.width = W * SHARP; out.height = H * SHARP; const g = out.getContext('2d');
    g.drawImage(picture, 0, 0); await new Promise((r) => { setTimeout(r, 120); }); g.clearRect(0, 0, out.width, out.height); g.drawImage(picture, 0, 0);       // Safari has the type ready only the second time
    const file = await new Promise((done, fail) => { out.toBlob((b) => (b ? done(b) : fail(new Error('No picture'))), 'image/png'); });
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = `coin-cards-${name}.png`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  } finally { room.remove(); }
}
