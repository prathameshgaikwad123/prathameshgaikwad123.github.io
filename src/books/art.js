/* The drawings for Books I've read: one print per title, used on the cover,
   across the open pages and on the bookmark. The words live in
   src/data/books.js; the order here is the order there. */

import { BOOKS } from '../data/books.js';
import sansFont from '../fonts/google-sans-normal-latin.woff2?url';
import italicFont from '../fonts/google-sans-italic-latin.woff2?url';

const LOOKS = [
    { ink: '#164876', paper: '#163D62', print: '#FFF1CA', angle: -6, size: 11.4 },
    { ink: '#CC021F', paper: '#E3142F', print: '#FFFFFF', angle: -5, size: 10.9 },
    { ink: '#8B5600', paper: '#F5BC40', print: '#2C2113', angle: 4, size: 17.5 },
    { ink: '#992747', paper: '#EFAFC1', print: '#6A1733', angle: -7, size: 12.4 },
];

export const books = LOOKS.map((look, i) => ({ ...look, ...BOOKS[i] }));

const FONT = "'Google Sans', system-ui, Arial, sans-serif";
const SITE = 'prathameshg.vercel.app';

export const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
export const pad = (n) => String(n).padStart(2, '0');

function print(i) {
    switch (i) {
        case 0: return repeat(9, (n) => `<path d="M-6 ${76 + 5 * n} L39 ${6 + 6 * n} L58 ${36 + 5 * n} L74 ${13 + 6 * n} L110 ${76 + 5 * n}" stroke="currentColor" stroke-width="3.8" fill="none"/>`);
        case 1: return repeat(5, (n) => `<path d="M${6 + 10 * n} 104 V${4 + 10 * n} H${94 - 10 * n} V104" fill="none" stroke="currentColor" stroke-width="5.8"/>`);
        case 2: return repeat(17, (n) => `<ellipse cx="50" cy="50" rx="46" ry="19" transform="rotate(${n * 10.59} 50 50)" fill="none" stroke="currentColor" stroke-width="1.65"/>`);
        /* Twenty-five dots, one of them out of line. */
        default: return repeat(5, (n) => repeat(5, (m) => `<circle cx="${10 + m * 20}" cy="${10 + n * 20}" r="7.7" fill="currentColor" transform="${n === 0 && m === 4 ? 'translate(2 -2)' : 'translate(-2 2)'}"/>`));
    }
}

/* Half of a print, for one page of the open book. */
export function page(i, half) {
    return `<svg viewBox="${half === 'left' ? 0 : 50} 0 50 100" preserveAspectRatio="none">${print(i)}</svg>`;
}

export function cover(i) {
    const b = books[i];
    const top = 9 + b.size * 2.4;
    return `<svg viewBox="0 0 100 150" style="background:${b.paper};color:${b.print}">
        <g fill="currentColor" font-family="${FONT}" font-weight="700" letter-spacing="-.35">
            ${b.lines.map((line, k) => `<text x="10" y="${8 + b.size * (k * 1.04 + 1)}" font-size="${b.size}">${line}</text>`).join('')}
            <text x="10" y="141" font-size="8.4" font-weight="500" letter-spacing="0">${b.author}</text>
        </g>
        <svg x="11" y="${top + 5}" width="78" height="${121 - top}" viewBox="0 0 100 100" preserveAspectRatio="none">${print(i)}</svg>
    </svg>`;
}

/* The order the books were opened in, as a number from 1 to 24. */
export function serial(order) {
    const left = [0, 1, 2, 3];
    return 1 + order.reduce((rank, n, j) => {
        const digit = left.indexOf(n);
        left.splice(digit, 1);
        return rank + digit * [6, 2, 1, 1][j];
    }, 0);
}

const xml = (text) =>
    String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

export function bookmark(order, owner = '', fonts = '') {
    const name = owner.trim();
    const parts = order.map((id, k) => {
        const b = books[id];
        const word = k === 0 ? b.phrase[0].toUpperCase() + b.phrase.slice(1) : b.phrase.toLowerCase();
        const phrase = `${k === 3 ? '& ' : ''}${word}${k < 2 ? ',' : k === 3 ? '.' : ''}`;
        const title = b.short.length < 16 ? [b.short] : b.lines;
        return `<g transform="translate(0 ${230 + 350 * k})">
            <path d="M36 0H564" stroke="#D5D5D5" stroke-width="1.5"/>
            <rect x="36" y="38" width="206" height="274" fill="${b.paper}"/>
            <svg x="49" y="78" width="180" height="194" viewBox="0 0 100 100" color="${b.print}">${print(id)}</svg>
            <text x="270" y="60" font-size="20" font-weight="500" fill="${b.ink}">${pad(id + 1)}</text>
            <text x="268" y="142" font-size="${Math.min(62, Math.round(560 / phrase.length))}" font-weight="500" font-style="italic" letter-spacing="-2">${xml(phrase)}</text>
            ${title.map((t, j) => `<text x="270" y="${254 - (title.length - 1 - j) * 33}" font-size="28" letter-spacing="-.7">${xml(t)}</text>`).join('')}
            <text x="270" y="294" font-size="22" fill="#6B6B6B">${xml(b.author)}</text>
        </g>`;
    }).join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="3600" viewBox="0 0 600 1800" role="img" aria-label="Bookmark. ${order.map((i) => xml(books[i].short)).join(', ')}." font-family="${FONT}" fill="#000">
        ${fonts ? `<style>${fonts}</style>` : ''}
        <rect width="600" height="1800" fill="#fff"/>
        <text x="33" y="112" font-weight="500" font-style="italic" font-size="96" letter-spacing="-4.5">Ex libris</text>
        <text x="564" y="60" text-anchor="end" font-size="20" font-weight="500" fill="#6B6B6B">${pad(serial(order))} / 24</text>
        ${name
            ? `<text x="38" y="186" font-size="${Math.min(38, 520 / (Array.from(name).length * 0.6))}" letter-spacing="-.8">${xml(name)}</text>`
            : '<path stroke="#B9B9B9" stroke-width="1.8" stroke-dasharray="3 6" d="M39 192H404"/>'}
        ${parts}
        <path d="M36 1630H564" stroke="#D5D5D5" stroke-width="1.5"/>
        <text x="36" y="1724" font-size="26" letter-spacing="-.5">${SITE}</text>
        ${order.map((id, k) => `<path d="M${419 + k * 39} 1689h28v51l-14-10-14 10Z" fill="${books[id].ink}"/>`).join('')}
    </svg>`;
}

async function dataUrl(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Font ${response.status}`);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).replace(/^data:[^;,]*/, 'data:font/woff2'));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });
}

/* A saved picture cannot see the page's fonts, so it carries its own. Without
   them it still saves, in whatever sans-serif the reader has. */
export async function bookmarkFonts() {
    try {
        const [sans, italic] = await Promise.all([dataUrl(sansFont), dataUrl(italicFont)]);
        const face = (style, src) =>
            `@font-face{font-family:'Google Sans';font-style:${style};font-weight:400 700;src:url(${src}) format('woff2')}`;
        return face('normal', sans) + face('italic', italic);
    } catch (e) {
        return '';
    }
}
