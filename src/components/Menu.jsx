import { SECTIONS, SITE } from '../data/site.js';
import MenuWall from './MenuWall.jsx';
import { IconDownload, IconGitHub, IconLinkedIn, IconReplay } from './Icons.jsx';
import { useEnhanced, usePathname } from '../hooks/dom.js';

export default function Menu({ base, work, current = null, open, panelRef, onClick }) {
    const path = usePathname();
    const enhanced = useEnhanced();

    return (
        <nav
            className="menu zone-invert"
            id="menu"
            lang="en"
            aria-label="Primary"
            ref={panelRef}
            onClick={onClick}

            inert={enhanced && !open}
            data-menu=""
        >
            <div className="menu__inner">
                <ul className="menu__list">
                    {SECTIONS.map((section) => (
                        <li data-menu-reveal="l" key={section.id}>
                            <a
                                className="menu__link"
                                href={`${base}#${section.id}`}
                                aria-current={current === section.id ? 'true' : undefined}
                            >
                                {section.said}
                            </a>
                        </li>
                    ))}
                </ul>

                <div className="menu__scene" data-menu-reveal="s">
                    <MenuWall open={open} />
                    <a className="menu__replay" href="/?preloader">
                        <IconReplay />
                        Replay intro
                    </a>
                </div>

                <div className="menu__bottom">
                    <div className="menu__foot">

                        <span className="menu__rule" aria-hidden="true" />

                        <div className="menu__col">
                            <p className="eyebrow" id="menu-elsewhere" data-menu-reveal="s">
                                Elsewhere
                            </p>
                            <ul className="menu__links" aria-labelledby="menu-elsewhere">
                                <li data-menu-reveal="s">
                                    <a
                                        className="menu__small"
                                        href={SITE.linkedin}
                                        data-tag="linkedin"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <span className="menu__ico" aria-hidden="true"><IconLinkedIn /></span>
                                        <span className="menu__word">LinkedIn ↗</span>
                                    </a>
                                </li>
                                <li data-menu-reveal="s">
                                    <a
                                        className="menu__small"
                                        href={SITE.github}
                                        data-tag="github"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <span className="menu__ico" aria-hidden="true"><IconGitHub /></span>
                                        <span className="menu__word">GitHub ↗</span>
                                    </a>
                                </li>
                                <li data-menu-reveal="s" className="menu__li--mail">
                                    <a className="menu__small" href={`mailto:${SITE.email}`}>
                                        Email
                                    </a>
                                </li>
                                <li data-menu-reveal="s">
                                    <a
                                        className="menu__small"
                                        href={SITE.behance}
                                        data-tag="behance"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <span className="menu__ico menu__ico--bee" aria-hidden="true">Bē</span>
                                        <span className="menu__word">Behance ↗</span>
                                    </a>
                                </li>
                                <li data-menu-reveal="s">
                                    <a className="menu__small" href={SITE.resume} download data-tag="résumé">
                                        <span className="menu__ico" aria-hidden="true"><IconDownload /></span>
                                        <span className="menu__word">Résumé ↓</span>
                                    </a>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </nav>
    );
}
