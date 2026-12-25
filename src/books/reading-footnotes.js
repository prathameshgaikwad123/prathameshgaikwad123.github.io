/* <reading-footnotes>: a sentence that is an index to four books.

   Point at a phrase to see its book, press it to open the book, and play with
   the line of type inside. The order the four are opened in becomes a printable
   bookmark, one of 24.

   It is a custom element with its own shadow root and no dependencies.
   src/sections/Books.jsx puts it on the page. Words: src/data/books.js.
   Drawings: art.js. Looks: reading-footnotes.css. */

import css from './reading-footnotes.css?inline';
import { bookmark, bookmarkFonts, books, cover, pad, page, repeat, serial } from './art.js';

/* What each piece of type says once it has been moved, for screen readers and,
   in the family's case, for the caption. */
const MEANINGS = [
    ['nowhere', 'now here'],
    ['05:00. Gregor Samsa', '05:00. Giant insect'],
    [
        'Someone else said it.',
        'I’m denying it outright.',
        'I might have hinted at it.',
        'Maybe someone else took it.',
        'Maybe she borrowed it.',
        'I meant a different sum.',
        'She took something else.',
    ],
    ['I’ll start when I’m ready.', 'I’ll start now.'],
];
const STRESSED = ['I', 'never', 'said', 'she', 'took', 'the', 'money.'];
const PASSENGERS = ['GREGOR SAMSA', 'GIANT INSECT'];

const ARROW = '<svg aria-hidden="true" viewBox="0 0 20 20" stroke="currentColor" fill="none" stroke-width="1.6"><path d="M2 10h15m-6-6 6 6-6 6"/></svg>';
const DOWN = '<svg aria-hidden="true" viewBox="0 0 20 20" stroke="currentColor" fill="none" stroke-width="1.6"><path d="M10 2v15m-6-6 6 6 6-6"/></svg>';

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x * x * (3 - 2 * x);

const term = (i) => {
    const { phrase, short } = books[i];
    return `<button type="button" class="term" aria-label="${phrase}, ${short}" aria-pressed="false" data-word="${phrase}"><span>${phrase}</span><sup aria-hidden="true">${i + 1}</sup></button>`;
};

const HTML = `
<style>${css}</style>
<div class="strip">
    <div class="words">
        <div class="front">
            <h2 class="eyebrow">Books I’ve read</h2>
            <p class="sentence"><span class="group">${term(0)}, ${term(1)},</span> <span class="group">${term(2)} &amp; ${term(3)}.</span><b class="line instant" aria-hidden="true"></b></p>
        </div>
        <div class="note" id="note" aria-hidden="true" inert>
            <div class="caption" id="caption">
                <span class="said" aria-live="polite" aria-atomic="true"></span>
                ${books.map((b) => `<span class="measure" aria-hidden="true">${b.note}</span>`).join('')}
            </div>
            <div class="plate">
                <button type="button" class="space" aria-describedby="caption hint"><span>now</span><span class="gap"><svg viewBox="0 0 40 8" preserveAspectRatio="none"><path d="M1 0v6h38V0" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></span><span class="here">here</span></button>
                <button type="button" class="station" aria-describedby="caption hint"><span class="clock">05:00</span><span class="flap">${repeat(12, () => '<span class="cell"><span></span></span>')}</span></button>
                <div class="speech" role="group" aria-label="${STRESSED.join(' ')} Choose the word to stress.">${STRESSED.map((w) => `<button type="button" data-label="${w}" aria-pressed="false"><b>${w}</b></button>`).join('')}</div>
                <button type="button" class="edit" aria-describedby="caption hint"><span>I’ll start&nbsp;</span><span class="cut"><span>when I’m ready.</span><svg viewBox="0 0 300 48" preserveAspectRatio="none"><path pathLength="1" d="M2 29 Q155 16 297 21 L38 26"/></svg></span><span class="end">now.</span></button>
            </div>
            <div class="foot">
                <span class="hint" id="hint"></span>
                <button type="button" class="review" aria-haspopup="dialog">What I thought</button>
            </div>
        </div>
    </div>
    <div class="detail">
        <button type="button" class="book" aria-controls="note" aria-expanded="false">
            <span class="block" aria-hidden="true">
                <span class="stock"></span><span class="right"></span>
                <span class="leaf"></span>
                <span class="board"><span class="face"></span><span class="verso"></span></span>
            </span>
        </button>
        <div class="details">
            <div class="credit" aria-live="polite" aria-atomic="true">
                ${books.map((b) => `<strong class="measure" aria-hidden="true">${b.short}</strong>`).join('')}
                <strong class="name"></strong><small></small>
            </div>
            <div class="actions">
                <button type="button" class="toggle" aria-expanded="false" aria-controls="note"><span>Open book</span>${ARROW}</button>
                <button type="button" class="advance" hidden><span>Next book</span>${ARROW}</button>
            </div>
        </div>
    </div>
    <button class="collect" type="button" hidden aria-haspopup="dialog">
        <span class="unlock"></span><span class="ribbons" aria-hidden="true"></span>
    </button>
    <dialog aria-labelledby="print-title">
        <div class="press">
            <div class="proof"></div>
            <div class="info">
                <p class="edition"></p>
                <h2 class="title" id="print-title" tabindex="-1" autofocus>Your <em>bookmark.</em></h2>
                <p class="about"></p>
                <div class="personal">
                    <label for="signature">Name on it <span>(optional)</span></label>
                    <input id="signature" maxlength="24" autocomplete="off" spellcheck="false" placeholder="Or sign it by hand">
                    <div class="save">
                        <button type="button" class="download">Save PNG ${DOWN}</button>
                        <button type="button" class="vector">Save SVG</button>
                    </div>
                    <p class="status" role="status"></p>
                </div>
                <button type="button" class="continue">Keep reading ${ARROW}</button>
            </div>
        </div>
        <button type="button" class="dismiss" aria-label="Close"><svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 2L16 16M16 2L2 16" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button>
    </dialog>
</div>`;

class ReadingFootnotes extends HTMLElement {
    constructor() {
        super();

        const root = this.attachShadow({ mode: 'open' });
        root.innerHTML = HTML;

        const $ = (q) => root.querySelector(q);
        const $$ = (q) => [...root.querySelectorAll(q)];

        const stage = $('.strip');
        const terms = $$('.term');
        const line = $('.line');
        const front = $('.front');
        const note = $('.note');
        const said = $('.said');
        const book = $('.book');
        const leaf = $('.leaf');
        const toggle = $('.toggle');
        const advance = $('.advance');
        const review = $('.review');
        const collect = $('.collect');
        const dialog = $('dialog');
        const proof = $('.proof');
        const signature = $('#signature');
        const panels = [...$('.plate').children];
        const cells = $$('.cell');
        const spoken = $$('.speech button');

        const motion = matchMedia('(prefers-reduced-motion: reduce)');

        let active = -1;
        let open = false;
        let drag = null;

        /* ---- The type inside each book ---- */

        /* Where each piece was left: 0 or 1, or the stressed word. */
        const memory = [0, 0, null, 0];
        let marks = [];
        let at = 0;
        let tween = 0;
        let gesture = null;

        function render(raw) {
            const x = clamp(raw);
            at = x;

            if (active === 0) {
                $('.gap').style.width = `${0.8 * x}em`;
                $('.gap svg').style.opacity = clamp(5 * x - 0.2);
                $('.here').style.color = `color-mix(in srgb, var(--book-ink) ${x * 100}%, var(--ink))`;
                marks.forEach((el, j) => el.setAttribute('transform', `translate(${(j % 9) * -1.8 * x} ${(j % 9) * x})`));
            } else if (active === 1) {
                cells.forEach((el, k) => {
                    const t = clamp(x * 4.4 - k * 0.305);
                    const glyph = el.firstElementChild;
                    const char = PASSENGERS[t < 0.5 ? 0 : 1][k];
                    if (glyph.textContent !== char) glyph.textContent = char;
                    glyph.style.transform = `rotateX(${(t < 0.5 ? -t : 1 - t) * 178}deg)`;
                    glyph.style.opacity = 0.32 + 0.68 * Math.abs(2 * t - 1);
                    el.style.backgroundColor = t > 0.5 ? 'var(--book-ink)' : '';
                    el.style.visibility = char === ' ' ? 'hidden' : '';
                });
                marks.forEach((el, j) => el.setAttribute('transform', `rotate(${180 * ease(clamp(1.6 * x - (j % 5) * 0.15))} 50 50)`));
            } else if (active === 3) {
                const cut = clamp((x - 0.49) / 0.34);
                const appear = clamp((x - 0.72) / 0.28);
                $('.cut path').style.strokeDashoffset = 1 - clamp(x / 0.49);
                /* A round cap still draws a dot at zero length. */
                $('.cut path').style.visibility = x > 0.002 ? '' : 'hidden';
                $('.cut').style.opacity = 1 - ease(cut);
                $('.end').style.opacity = appear;
                $('.end').style.transform = `translate(calc(${-ease(cut)} * var(--cut-width)), ${(1 - appear) * 0.23}em)`;
                marks.forEach((el, j) => {
                    const k = j % 25;
                    const t = ease(clamp(2 * x - k / 24));
                    const stray = k === 4 ? 1 - t : 0;
                    el.setAttribute('r', 7.7 * (1 - 0.7 * t));
                    el.setAttribute('transform', `translate(${-2 + 2 * t + 4 * stray} ${2 - 2 * t - 4 * stray})`);
                });
            }
        }

        function stress(j) {
            memory[2] = j;
            const k = j ?? 0;
            spoken.forEach((el, n) => {
                el.setAttribute('aria-pressed', String(n === j));
                el.classList.toggle('stress', n === j);
            });
            said.textContent = j === null ? books[2].note : MEANINGS[2][j];
            marks.forEach((el, n) => {
                el.setAttribute('transform', `rotate(${(n % 17) * 10.59 + k * 17} 50 50)`);
                el.setAttribute('ry', j === null ? 19 : 12 + 3 * k);
            });
        }

        function announce(end) {
            panels[active].setAttribute('aria-pressed', String(Boolean(end)));
            panels[active].setAttribute('aria-label', MEANINGS[active][end]);
        }

        /* Starts from wherever the type is now, so it can be turned back mid-way. */
        function moveTo(end, ms = 440) {
            cancelAnimationFrame(tween);
            const start = at;
            const diff = end - start;
            announce(end);
            if (motion.matches || Math.abs(diff) < 0.002) { render(end); return; }
            const origin = performance.now();
            const duration = ms * Math.max(0.4, Math.abs(diff));
            const tick = (now) => {
                const t = clamp((now - origin) / duration);
                render(start + diff * ease(t));
                if (t < 1) tween = requestAnimationFrame(tick);
            };
            tween = requestAnimationFrame(tick);
        }

        function resetType() {
            cancelAnimationFrame(tween);
            gesture = null;
            if (active < 0 || active === 2) return;
            render(memory[active]);
            announce(memory[active]);
        }

        function measureCut() {
            if (active === 3) $('.edit').style.setProperty('--cut-width', `${$('.cut').offsetWidth}px`);
        }

        function setType() {
            panels.forEach((el, i) => { el.hidden = i !== active; });
            marks = $$('.verso svg > *, .right svg > *');
            said.textContent = books[active].note;
            $('.hint').textContent = books[active].hint;
            measureCut();
            if (active === 2) stress(memory[2]);
            else resetType();
        }

        const live = (i) => open && active === i && !drag && !dialog.open;

        /* Pulled sideways or simply pressed: both end in one of two states. */
        function bindPull(i) {
            const el = panels[i];
            let suppress = false;

            el.addEventListener('pointerdown', (e) => {
                if (!live(i) || gesture || e.button !== 0 || !e.isPrimary) return;
                suppress = false;
                cancelAnimationFrame(tween);
                const distance = i === 0
                    ? Math.max(34, parseFloat(getComputedStyle(el).fontSize) * 0.8)
                    : Math.max(54, $('.cut').offsetWidth * 0.75);
                gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, distance, moved: false, base: memory[i] };
                el.setPointerCapture(e.pointerId);
            });

            el.addEventListener('pointermove', (e) => {
                const g = gesture;
                if (!g || g.id !== e.pointerId || !live(i)) return;
                const dx = e.clientX - g.x;
                if (!g.moved && (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(e.clientY - g.y))) return;
                g.moved = true;
                const travel = Math.abs(dx) / g.distance;
                if (i === 3 && !g.base) $('.cut svg').style.transform = dx < 0 ? 'scaleX(-1)' : '';
                if (!motion.matches) render(g.base ? 1 - travel : travel);
            });

            const finish = (e) => {
                const g = gesture;
                if (!g || g.id !== e.pointerId) return;
                gesture = null;
                suppress = g.moved || e.type !== 'pointerup';
                const far = Math.abs(e.clientX - g.x) > Math.min(42, 0.38 * g.distance);
                if (g.moved && e.type === 'pointerup' && far) memory[i] = 1 - g.base;
                moveTo(memory[i]);
            };
            ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => el.addEventListener(n, finish));

            el.addEventListener('click', (e) => {
                if (!live(i) || (e.detail && suppress)) return;
                memory[i] = 1 - memory[i];
                moveTo(memory[i], i === 0 ? 400 : 690);
            });
        }

        bindPull(0);
        bindPull(3);

        const station = panels[1];
        station.addEventListener('pointerenter', (e) => {
            if (live(1) && e.pointerType === 'mouse' && !e.buttons && !memory[1]) moveTo(1, 730);
        });
        station.addEventListener('pointerleave', (e) => {
            if (live(1) && e.pointerType === 'mouse' && !memory[1]) moveTo(0, 560);
        });
        station.addEventListener('click', () => {
            if (!live(1)) return;
            memory[1] = 1 - memory[1];
            moveTo(memory[1], 710);
        });

        spoken.forEach((el, j) => {
            /* Pressing the stressed word again takes the stress off. */
            el.addEventListener('click', () => { if (live(2)) stress(memory[2] === j ? null : j); });
            el.addEventListener('keydown', (e) => {
                const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
                if (!step) return;
                e.stopPropagation();
                e.preventDefault();
                const k = (j + step + spoken.length) % spoken.length;
                spoken[k].focus({ preventScroll: true });
                stress(k);
            });
        });

        review.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('review', { detail: { book: books[active], opener: review } }));
        });

        /* ---- The bookmark ---- */

        const order = [];

        function register() {
            if (order.includes(active)) return;
            order.push(active);
            const all = order.length === 4;
            collect.hidden = false;
            $('.unlock').textContent = all ? 'Your bookmark' : '';
            const label = all ? 'Your bookmark' : `${order.length} of 4 books opened. See the bookmark so far`;
            collect.setAttribute('aria-label', label);
            $('.ribbons').innerHTML = repeat(4, (j) => `<i${j < order.length ? ` style="background:${books[order[j]].ink}"` : ''}></i>`);
            if (!motion.matches) {
                $('.ribbons').children[order.length - 1].animate(
                    [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.25)' }, { transform: 'scaleY(1)' }],
                    { duration: 420, easing: 'ease-out' },
                );
            }
        }

        function refreshProof() {
            const rest = [0, 1, 2, 3].filter((i) => !order.includes(i));
            proof.innerHTML = bookmark(order.concat(rest), signature.value);
            if (rest.length) {
                proof.querySelectorAll('svg > g').forEach((el, i) => {
                    if (i >= order.length) el.setAttribute('opacity', '.12');
                });
            }
        }

        collect.addEventListener('click', () => {
            if (!order.length || drag) return;
            resetType();
            const all = order.length === 4;
            $('.personal').hidden = !all;
            $('.continue').hidden = all;
            $('.status').textContent = '';
            $('.edition').textContent = all ? `Edition ${pad(serial(order))} / 24` : `${order.length} of 4 opened`;
            $('.about').textContent = all
                ? 'Four books, in the order you opened them. Print it at 2 × 6 inches and tuck it into your next read.'
                : 'Each book you open leaves its print here. Open all four to take your bookmark home.';
            refreshProof();
            dialog.showModal();
            if (!motion.matches) {
                proof.animate(
                    [{ transform: 'translateY(12px) rotate(2deg)', opacity: 0 }, { transform: 'rotate(-3deg)', opacity: 1 }],
                    { duration: 435, easing: 'cubic-bezier(.22,1,.36,1)' },
                );
            }
        });

        signature.addEventListener('input', refreshProof);
        $('.dismiss').addEventListener('click', () => dialog.close());

        /* The backdrop closes it, but not a text selection dragged out of the box. */
        let pressedBackdrop = false;
        dialog.addEventListener('pointerdown', (e) => { pressedBackdrop = e.target === dialog; });
        dialog.addEventListener('click', (e) => { if (e.target === dialog && pressedBackdrop) dialog.close(); });

        $('.continue').addEventListener('click', () => {
            const next = [0, 1, 2, 3].find((i) => !order.includes(i));
            dialog.close();
            if (next === undefined) return;
            if (open) turn(next - active);
            else { pick(next); settle(true); }
            book.focus({ preventScroll: true });
        });

        function save(blob, ext) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Bookmark-${pad(serial(order))}.${ext}`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 30000);
        }

        let fonts = null;
        async function picture() {
            fonts = fonts || (await bookmarkFonts());
            return new Blob([bookmark(order, signature.value, fonts)], { type: 'image/svg+xml;charset=utf-8' });
        }

        $('.vector').addEventListener('click', async () => save(await picture(), 'svg'));

        $('.download').addEventListener('click', async (e) => {
            const button = e.currentTarget;
            if (button.getAttribute('aria-busy') === 'true') return;
            button.setAttribute('aria-busy', 'true');
            $('.status').textContent = '';
            const url = URL.createObjectURL(await picture());
            try {
                const img = new Image();
                img.src = url;
                await img.decode();
                const canvas = document.createElement('canvas');
                canvas.width = 1200;
                canvas.height = 3600;
                canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                const file = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/png'); });
                if (!file) throw new Error('No picture');
                save(file, 'png');
                $('.status').textContent = 'Saved.';
            } catch (err) {
                $('.status').textContent = 'This browser can’t make the PNG. Save the SVG instead.';
            } finally {
                URL.revokeObjectURL(url);
                button.removeAttribute('aria-busy');
            }
        });

        /* ---- The book ---- */

        let p = 0;
        let speed = 0;
        let frame = 0;
        let last = 0;
        let previewTimer = 0;
        let ignoreUntil = 0;

        /* Offsets, not client rects: the page may be scaled by the menu. */
        function underline(immediate = false) {
            if (active < 0) return;
            const word = terms[active].firstElementChild;
            const x = terms[active].offsetLeft + word.offsetLeft;
            const y = terms[active].offsetTop + word.offsetTop + word.offsetHeight;
            if (immediate) line.classList.add('instant');
            line.style.transform = `translate(${x}px, ${y - 1}px) scaleX(${word.offsetWidth})`;
            if (immediate) {
                line.getBoundingClientRect();
                line.classList.remove('instant');
            }
        }

        function paint(value) {
            p = clamp(value);
            const t = motion.matches ? Math.round(p) : p;
            const set = (key, n) => stage.style.setProperty(`--${key}`, n);
            set('p', t);
            /* A full half-turn: a degree short of flat leaves the page blurred. */
            set('degrees', t * 180);
            set('page', Math.pow(t, 1.75) * 178);
            set('front', clamp(1 - t * 2.3));
            set('back', clamp((t - 0.4) / 0.6));
            set('art', clamp((t - 0.59) / 0.39));
            leaf.style.opacity = clamp((0.9 - t) * 6);
        }

        /* A damped spring, with the step capped for a tab that has been asleep. */
        function step(now) {
            const dt = Math.min(0.032, (now - last) / 1000);
            last = now;
            const end = Number(open);
            speed += (end - p) * dt * 240;
            speed *= Math.exp(-dt * 20);
            const next = p + speed * dt;
            if ((Math.abs(end - next) < 0.002 && Math.abs(speed) < 0.1) || (end ? next >= 1 : next <= 0)) {
                paint(end);
                speed = 0;
                frame = 0;
                return;
            }
            paint(next);
            frame = requestAnimationFrame(step);
        }

        const label = () => book.setAttribute('aria-label', `${open ? 'Close' : 'Open'} ${books[active].short}`);

        function settle(to, velocity = 0) {
            cancelAnimationFrame(frame);
            const changed = open !== to;
            open = to;
            if (!open) resetType();
            else if (changed) register();
            note.inert = !open;
            note.setAttribute('aria-hidden', String(!open));
            front.inert = open;
            front.setAttribute('aria-hidden', String(open));
            advance.hidden = !open;
            book.setAttribute('aria-expanded', String(open));
            toggle.setAttribute('aria-expanded', String(open));
            toggle.firstElementChild.textContent = open ? 'Close' : 'Open book';
            label();
            if (motion.matches) { paint(+open); return; }
            last = performance.now();
            speed = velocity;
            frame = requestAnimationFrame(step);
        }

        function pick(i, inside = false) {
            clearTimeout(previewTimer);
            if (dialog.open || i === active || (open && !inside) || drag) return;
            const first = active === -1;
            active = i;
            const b = books[i];
            terms.forEach((el, j) => el.setAttribute('aria-pressed', String(i === j)));
            stage.style.setProperty('--book-ink', b.ink);
            stage.style.setProperty('--book-paper', b.paper);
            stage.style.setProperty('--angle', `${b.angle}deg`);
            $('.face').innerHTML = cover(i);
            $('.verso').innerHTML = page(i, 'left');
            $('.right').innerHTML = page(i, 'right');
            $('.name').textContent = b.short;
            $('small').textContent = b.author;
            setType();
            label();
            underline(first);
            if (motion.matches || first) return;

            const pop = (el, frames, duration) => {
                el.getAnimations().forEach((a) => a.cancel());
                el.animate(frames, { duration, easing: 'cubic-bezier(.22,1,.36,1)' });
            };
            pop($('.credit'), [{ opacity: 0.2, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], 245);
            if (!inside) {
                pop($('.block'), [
                    { transform: 'translateY(-5px) rotate(1deg) rotateY(-30deg)' },
                    { transform: `rotate(${b.angle}deg)` },
                ], 350);
            }
        }

        function turn(by) {
            if (!open || drag || gesture) return;
            resetType();
            pick((active + by + books.length) % books.length, true);
            register();
            if (motion.matches) return;
            leaf.getAnimations().forEach((a) => a.cancel());
            leaf.animate([
                { transform: 'rotateY(-6deg) translateZ(1px)', opacity: 0 },
                { transform: 'rotateY(-20deg) translateZ(1px)', opacity: 1, offset: 0.12 },
                { transform: 'rotateY(-135deg) translateZ(1px)', opacity: 1, offset: 0.7 },
                { transform: 'rotateY(-179deg) translateZ(1px)', opacity: 0 },
            ], { duration: 460, easing: 'ease-in-out', direction: by > 0 ? 'normal' : 'reverse' });
            note.animate(
                [{ opacity: 0, transform: 'translateX(7px)' }, { opacity: 1, transform: 'none' }],
                { duration: 360, easing: 'ease-out' },
            );
        }

        advance.addEventListener('click', () => turn(1));
        toggle.addEventListener('click', () => { if (!drag) settle(!open); });

        terms.forEach((el, i) => {
            /* On a move, not on entry: when a book closes, the sentence can come
               back under a mouse that is only resting there. */
            let hovering = false;
            el.addEventListener('pointermove', (e) => {
                if (hovering || e.pointerType !== 'mouse' || e.buttons || open) return;
                hovering = true;
                clearTimeout(previewTimer);
                previewTimer = setTimeout(() => pick(i), 90);
            });
            el.addEventListener('pointerleave', () => {
                hovering = false;
                clearTimeout(previewTimer);
            });

            /* A first tap shows the book, a second opens it. A mouse has
               already shown it by hovering. */
            let ready = false;
            el.addEventListener('pointerdown', (e) => { ready = e.pointerType === 'mouse' || i === active; });
            el.addEventListener('click', (e) => {
                pick(i);
                if (e.detail && !ready) return;
                book.focus({ preventScroll: true });
                settle(true);
            });
            el.addEventListener('focus', () => pick(i));
            el.addEventListener('keydown', (e) => {
                const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
                if (!by) return;
                e.preventDefault();
                terms[(i + by + terms.length) % terms.length].focus();
            });
        });

        root.addEventListener('keydown', (e) => {
            if (dialog.open || !open) return;
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                turn(e.key === 'ArrowRight' ? 1 : -1);
                /* The line that had the focus may have gone with the page. */
                if (!root.activeElement) book.focus({ preventScroll: true });
            }
            if (e.key === 'Escape' && !drag) {
                e.preventDefault();
                settle(false);
                terms[active].focus({ preventScroll: true });
            }
        });

        book.addEventListener('click', (e) => {
            if (e.detail && performance.now() < ignoreUntil) return;
            settle(!open);
        });
        book.addEventListener('pointerdown', (e) => {
            if (!e.isPrimary || e.button !== 0 || drag || gesture) return;
            cancelAnimationFrame(frame);
            resetType();
            $('.block').getAnimations().forEach((a) => a.cancel());
            ignoreUntil = 0;
            drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: p, progress: p, time: e.timeStamp, velocity: 0, moved: false, width: book.offsetWidth };
            book.setPointerCapture(e.pointerId);
        });
        book.addEventListener('pointermove', (e) => {
            if (!drag || e.pointerId !== drag.id) return;
            const dx = drag.x - e.clientX;
            if (!drag.moved && (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(drag.y - e.clientY))) return;
            drag.moved = true;
            const next = clamp(drag.start + dx / (1.5 * drag.width));
            drag.velocity = ((next - drag.progress) * 1000) / Math.max(8, e.timeStamp - drag.time);
            drag.time = e.timeStamp;
            drag.progress = next;
            paint(next);
        });

        const release = (e) => {
            if (!drag || drag.id !== e.pointerId) return;
            const d = drag;
            drag = null;
            if (e.type !== 'pointerup' || !d.moved) { settle(open); return; }
            ignoreUntil = performance.now() + 450;
            const v = e.timeStamp - d.time > 90 ? 0 : Math.max(-2.5, Math.min(2.5, d.velocity));
            settle(p + v * 0.075 >= 0.5, v);
        };
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => book.addEventListener(n, release));

        /* ---- Coming and going ---- */

        let inkFrame = 0;
        const measure = () => {
            cancelAnimationFrame(inkFrame);
            inkFrame = requestAnimationFrame(() => { underline(true); measureCut(); });
        };
        const resize = new ResizeObserver(measure);
        const onHide = () => { if (document.hidden) resetType(); };
        const onMotion = () => {
            if (!motion.matches) return;
            resetType();
            cancelAnimationFrame(frame);
            paint(+open);
        };

        this.start = () => {
            document.addEventListener('visibilitychange', onHide);
            motion.addEventListener('change', onMotion);
            resize.observe(this);
            document.fonts.ready.then(() => { if (this.isConnected) measure(); });
        };
        this.stop = () => {
            document.removeEventListener('visibilitychange', onHide);
            motion.removeEventListener('change', onMotion);
            resize.disconnect();
            clearTimeout(previewTimer);
            cancelAnimationFrame(inkFrame);
            cancelAnimationFrame(frame);
            drag = null;
            resetType();
            paint(+open);
        };

        pick(1);
        paint(0);
    }

    connectedCallback() { this.start(); }

    disconnectedCallback() { this.stop(); }
}

if (!customElements.get('reading-footnotes')) {
    customElements.define('reading-footnotes', ReadingFootnotes);
}
