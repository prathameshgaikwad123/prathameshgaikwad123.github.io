import { useRef, useState } from 'react';
import { Zoomable } from '../components/Lightbox.jsx';
import useScene from '../hooks/useScene.js';
import { LAST, MENU, WORK, stopAt } from '../data/voepl.js';

const BODY = '(min-width: 92rem) 1072px, (min-width: 62rem) 74vw, 92vw';
const HALF = '(min-width: 92rem) 520px, (min-width: 62rem) 36vw, (min-width: 48rem) 45vw, 92vw';

const file = (name) => `/assets/images/projects/voepl-website/pages/${name}`;
const live = (page) => `https://www.voepl.com/${page}`;

/* ---------- One product, seven pages ---------- */

const NOTES = [
    {
        name: 'One air conditioner, seven kinds of work.',
        text: 'This is an outdoor unit, one of the products VOEPL makes.',
        cue: 'Scroll to take it apart.',
    },
    ...WORK,
    {
        name: 'Seven parts, seven pages.',
        text: 'I designed, built and wrote every one of them. Press a page to open it on voepl.com.',
    },
];

/* The section is taller than the screen and its stage is held still, so the
   page's own scroll takes the unit apart. With reduced motion, or without
   scripts, it is a picture of the unit and the list of pages. */
export function Opening() {
    const root = useRef(null);
    const [at, setAt] = useState(0);
    const now = useRef(0);

    const goTo = (i) => {
        const el = root.current;
        const room = el.offsetHeight - window.innerHeight;
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + room * stopAt(i), behavior: 'smooth' });
    };

    const [ready, , flat] = useScene(root, () => (
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? Promise.reject(new Error('still'))
            : import('../voepl/unit.js').then((m) => m.mountUnit)
    ), {
        onAt: (i) => { now.current = i; setAt(i); },
        /* A part leads to its stop; at the end, a page leads to the site. */
        onPick: (n) => {
            if (now.current === LAST) window.open(live(WORK[n].page), '_blank', 'noopener');
            else goTo(n + 1);
        },
    });

    return (
        <section
            className="volt"
            aria-label="An air conditioner’s outdoor unit, taken apart into the pages of the website"
            ref={root}
            data-ready={ready ? '' : undefined}
            data-flat={flat ? '' : undefined}
        >
            <div className="volt__stage">
                <canvas aria-hidden="true" />
                <img
                    className="volt__still"
                    src="/assets/images/projects/voepl-website/unit.webp"
                    alt="An air conditioner’s outdoor unit taken apart: the painted cover, the fan, the finned coil, copper pipes, the control board, cables and the steel frame."
                    width="1400"
                    height="895"
                    decoding="async"
                />

                <div className="volt__side">
                    <ol className="volt__says">
                        {NOTES.map((n, i) => (
                            <li key={n.name} data-at={i === at ? '' : undefined}>
                                {n.key ? <p className="volt__count num">{i} of {WORK.length}</p> : null}
                                <h2>{n.name}</h2>
                                <p>{n.text}{n.cue ? <span className="volt__cue"> {n.cue}</span> : null}</p>
                                {n.key ? (
                                    <a className="volt__page" href={live(n.page)} target="_blank" rel="noopener noreferrer" tabIndex={i === at || !ready ? undefined : -1}>
                                        <img src={file(`${n.file}-720.webp`)} alt="" width="720" height="540" loading="lazy" decoding="async" />
                                        <span>See the page</span>
                                    </a>
                                ) : null}
                            </li>
                        ))}
                    </ol>
                    <div className="volt__stops" role="group" aria-label="Parts of the unit">
                        {NOTES.map((n, i) => (
                            <button type="button" key={n.name} aria-pressed={i === at} aria-label={i === 0 ? 'The whole unit' : i === LAST ? 'All seven pages' : n.name} onClick={() => goTo(i)}>
                                <i />
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

/* ---------- Pictures ---------- */

function Page({ name, alt, sizes, onZoom }) {
    return (
        <figure className="frame">
            <span className="frame__media">
                <Zoomable
                    src={file(`${name}-720.webp`)}
                    srcSet={`${file(`${name}-720.webp`)} 720w, ${file(`${name}.webp`)} 1440w`}
                    sizes={sizes}
                    zoom={file(`${name}.webp`)}
                    alt={alt}
                    width="1440"
                    height="1080"
                    loading="lazy"
                    onZoom={onZoom}
                />
            </span>
        </figure>
    );
}

const PHONES = [
    ['home', 'Home', 'The VOEPL home page on a phone: the words Design, Manufacture, Delight on a blue ground, with the company introduction below.'],
    ['products', 'Products', 'The products page on a phone: air conditioner and LED lighting, each a line drawing on its own tile, one under another.'],
    ['services', 'Services', 'The services page on a phone: plastic moulding as a card, its factory photograph above the text and a Read more button.'],
    ['heat-exchangers', 'A capability page', 'The heat exchangers page on a phone: links to the other capabilities, the title, a photograph and the explanation.'],
];

export default function blocks(project, onZoom) {
    return [
        {
            key: 'job',
            label: 'The Job',
            body: (
                <>
                    <p>
                        Virtuoso Optoelectronics Limited (VOEPL) makes air conditioners, LED lighting,
                        water dispensers and freezers for other brands, and many of the parts inside
                        them. Its website is where customers, partners and candidates find out what
                        it can do.
                    </p>
                    <p>
                        Those readers know very different amounts. A procurement manager, an engineer
                        and a first-time visitor all land on the same pages. So the hard part was
                        the <strong>structure</strong>: what belongs on which page, in what order, and how
                        much to say before someone has to ask.
                    </p>
                    <p>
                        I joined in April 2024 as the company’s only in-house designer. I designed the
                        site, built it on Odoo, wrote its pages and still look after it, so the layouts
                        and the words were decided together.
                    </p>
                </>
            ),
        },
        {
            key: 'menu',
            label: 'The Structure',
            wide: true,
            body: (
                <>
                    <p className="case-block__note">
                        This is the site’s menu as it stands today. Every page a visitor needs is one
                        or two steps from the top.
                    </p>
                    <ul className="volt-menu">
                        {MENU.map(([name, pages]) => (
                            <li key={name}>
                                <h3>{name}</h3>
                                <ul>
                                    {pages.map((p) => (
                                        <li key={p}>
                                            {p}
                                            {p === 'Services' ? <small>leads to the seven pages above, and six more kinds of work</small> : null}
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ul>
                </>
            ),
        },
        {
            key: 'pages',
            label: 'The Pages',
            wide: true,
            body: (
                <div className="volt-pages">
                    <Page name="home" sizes={BODY} onZoom={onZoom} alt="The VOEPL home page at desktop width: the navigation, the words Design, Manufacture, Delight on a blue ground, and the company introduction." />
                    <Page name="services" sizes={HALF} onZoom={onZoom} alt="The services page: plastic moulding, sheet metal and powder coating as dark blue cards, each with a photograph of the shop floor and a Read more button." />
                    <Page name="air-conditioners" sizes={HALF} onZoom={onZoom} alt="The air conditioners page: links to the other products, a picture of an indoor unit on blue, and what the company makes." />
                </div>
            ),
        },
        {
            key: 'phone',
            label: 'On a Phone',
            wide: true,
            body: (
                <ul className="volt-phones">
                    {PHONES.map(([name, title, alt]) => (
                        <li key={name}>
                            <div className="volt-phones__case">
                                <Zoomable src={file(`${name}-phone.webp`)} alt={alt} width="780" height="1688" loading="lazy" onZoom={onZoom} />
                            </div>
                            <p>{title}</p>
                        </li>
                    ))}
                </ul>
            ),
        },
        {
            key: 'how',
            label: 'How I Worked',
            wide: true,
            body: (
                <div className="volt-how">
                    <div>
                        <h3>Structure first</h3>
                        <p>I worked out how capabilities, products and company information relate before drawing any page.</p>
                    </div>
                    <div>
                        <h3>Inside a real platform</h3>
                        <p>The site runs on Odoo. Where its own blocks fell short, I wrote the HTML, CSS and JavaScript myself.</p>
                    </div>
                    <div>
                        <h3>Made for each size</h3>
                        <p>Dense product and capability pages were laid out for a phone, not just shrunk to fit one.</p>
                    </div>
                    <div>
                        <h3>Easy to keep up</h3>
                        <p>I also publish and maintain it, so every pattern had to be quick to update correctly.</p>
                    </div>
                </div>
            ),
        },
    ];
}
