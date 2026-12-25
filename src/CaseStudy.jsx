import { useEffect, useState } from 'react';

import Loader from './components/Loader.jsx';
import Navigation from './components/Navigation.jsx';
import Menu from './components/Menu.jsx';
import Underlay from './components/Underlay.jsx';
import Lightbox, { Zoomable } from './components/Lightbox.jsx';
import { PageFoot, Progress, SkipLink } from './components/Chrome.jsx';
import { ArrowLeft, ArrowRight } from './components/Icons.jsx';

import { projectBySlug } from './data/projects.js';
import { cld, responsive } from './data/cloudinary.js';
import { caseBlocks, caseOpenings } from './case-studies/index.js';
import { useLang, useT } from './i18n.js';

import useIntro from './hooks/useIntro.js';
import useMenu from './hooks/useMenu.js';
import useChrome from './hooks/useChrome.js';
import useUnderlayNav from './hooks/useUnderlayNav.js';
import useScrollEffect from './hooks/useScrollEffect.js';
import closePanel from './animations/closePanel.js';

const FIGURE_SIZES = '(min-width: 92rem) 1344px, 92vw';

const HOME = '/';

function useHandover() {
    useEffect(() => {
        const root = document.documentElement;
        const link = document.querySelector('.case-next a[data-cover]');
        if (!link) return undefined;

        const go = (event) => {
            if (
                event.defaultPrevented
                || event.button !== 0
                || event.metaKey
                || event.ctrlKey
                || event.shiftKey
                || event.altKey
            ) {
                return;
            }
            root.setAttribute('data-going', '');
        };

        const back = () => root.removeAttribute('data-going');

        link.addEventListener('click', go);
        window.addEventListener('pageshow', back);

        return () => {
            link.removeEventListener('click', go);
            window.removeEventListener('pageshow', back);
            root.removeAttribute('data-going');
        };
    }, []);
}

function Fact({ label, value }) {
    const t = useT();

    return (
        <div className="case-facts__item">
            <dt className="case-facts__key">{t(label)}</dt>
            <dd className="case-facts__val">
                {typeof value === 'string' ? (
                    t(value)
                ) : value.links ? (
                    value.links.map((link) => (
                        <a
                            className="case-facts__link"
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            key={link.href}
                        >
                            {link.text}
                        </a>
                    ))
                ) : (
                    <>
                        {value.text}
                        <span className="tbd" data-todo={value.todo}>
                            {value.tbd}
                        </span>
                    </>
                )}
            </dd>
        </div>
    );
}

/* The one quiet link to the same page in the other language. */
function LanguageLink({ slug }) {
    const ja = useLang() === 'ja';

    return (
        <a
            className="case-lang"
            href={ja ? `/work/${slug}` : `/work/${slug}-ja`}
            lang={ja ? 'en' : 'ja'}
            hrefLang={ja ? 'en' : 'ja'}
        >
            {ja ? 'English' : '日本語'}
        </a>
    );
}

export default function CaseStudy({ slug }) {
    const t = useT();
    const project = projectBySlug(slug);
    const intro = useIntro();
    const menu = useMenu();
    const [zoomed, setZoomed] = useState(null);

    useChrome();
    useUnderlayNav(menu.open);
    useHandover();

    const closeRef = useScrollEffect(closePanel);

    const blocks = caseBlocks[slug](project, setZoomed);
    const Opening = caseOpenings[slug];

    const breadcrumb = (
        <a className="breadcrumb" href={`${HOME}#work`}>
            <ArrowLeft />
            {t('Selected Work')}
        </a>
    );

    const facts = (
        <dl className="case-facts">
            {project.facts.map(([label, value]) => (
                <Fact label={label} value={value} key={label} />
            ))}
        </dl>
    );

    return (
        <>
            <Loader innerRef={intro.ref} hidden={intro.hidden} />
            <SkipLink />

            <Navigation
                home={HOME}
                menuOpen={menu.open}
                onMenuToggle={menu.toggle}
                menuButtonRef={menu.buttonRef}
            />
            <Menu
                base={HOME}
                work=""
                current="work"
                open={menu.open}
                panelRef={menu.panelRef}
                onClick={menu.onPanelClick}
            />
            <Underlay onClick={menu.onOverlayClick} />
            <Progress />

            <div data-main="" inert={menu.open || undefined}>
                <main id="main" className="page">
                    <article>
                        {/* ---------- HERO ---------- */}
                        {project.titleInOpening ? null : (
                        <section className="case-hero shell" id="top" aria-labelledby="case-title">
                            {project.inJapanese ? (
                                <div className="case-hero__bar">
                                    {breadcrumb}
                                    <LanguageLink slug={slug} />
                                </div>
                            ) : breadcrumb}

                            <div className="case-hero__category">
                                <span className="case-hero__no num">{project.no}</span>
                                <span className="case-hero__cat">{t(project.caseCategory || project.category)}</span>
                            </div>

                            <h1 className="case-hero__title" id="case-title">
                                {t(project.caseTitle || project.title)}
                            </h1>

                            <p className="lead case-hero__lead">{t(project.lead)}</p>

                            {Opening ? null : facts}
                        </section>
                        )}

                        {/* ---------- OPENING ---------- */}

                        {Opening ? (
                            <>
                                <Opening project={project} breadcrumb={breadcrumb} onZoom={setZoomed} />
                                <div className="shell case-facts-after">{facts}</div>
                            </>
                        ) : null}

                        {/* ---------- COVER ---------- */}

                        {project.caseCover === false || Opening ? null : (
                            <div className="shell">
                                <figure className="case-figure case-figure--cover frame">

                                    <span className="frame__media">
                                        <Zoomable
                                            {...responsive(project.cover, FIGURE_SIZES)}
                                            zoom={cld(project.cover, { w: 2560 })}
                                            alt={project.caseCoverAlt || project.coverAlt}
                                            width="1600"
                                            height="1000"
                                            loading="eager"
                                            fetchPriority="high"
                                            onZoom={setZoomed}
                                        />
                                    </span>
                                    <figcaption>{project.coverCaption}</figcaption>
                                </figure>
                            </div>
                        )}

                        {/* ---------- BODY ---------- */}
                        <div className="shell case-body">
                            {blocks.map((block) => {
                                const id = `${block.key}-${project.no}`;
                                return (
                                    <section className="case-block" aria-labelledby={id} key={block.key}>
                                        <h2 className="case-block__label" id={id}>
                                            {t(block.label)}
                                        </h2>
                                        <div
                                            className={
                                                block.wide
                                                    ? 'case-block__body case-block__body--wide'
                                                    : 'case-block__body'
                                            }
                                        >
                                            {block.body}
                                        </div>
                                    </section>
                                );
                            })}
                        </div>

                        {/* ---------- NEXT ---------- */}
                        <div className="case-close zone-invert close" data-close-end="max" ref={closeRef}>

                            <div className="close__ground" aria-hidden="true" />

                            <div className="shell close__type">
                                <nav className="case-next" aria-label={t(project.next.aria || 'Next project')}>

                                    <a
                                        href={project.next.href}
                                        data-cover={project.next.cover ? '' : undefined}
                                        data-back={project.next.back ? '' : undefined}
                                    >
                                        {project.next.label ? (
                                            <p className="case-next__label">{project.next.label}</p>
                                        ) : null}
                                        <p className="case-next__title">{t(project.next.title)}</p>

                                        {project.next.cover ? (
                                            <span className="case-next__cover frame">
                                                <span className="frame__media">
                                                    <img
                                                        {...responsive(project.next.cover, FIGURE_SIZES)}
                                                        alt={project.next.coverAlt || ''}
                                                        width="1600"
                                                        height="1000"
                                                        loading="lazy"
                                                        decoding="async"
                                                    />
                                                </span>
                                            </span>
                                        ) : null}

                                        <span className="case-next__go" aria-hidden="true">
                                            {project.next.back ? <ArrowLeft /> : <ArrowRight />}
                                        </span>
                                    </a>
                                </nav>
                            </div>
                        </div>
                    </article>
                </main>

                <PageFoot />
            </div>

            <Lightbox item={zoomed} onClose={() => setZoomed(null)} />
        </>
    );
}
