import { SITE } from '../data/site.js';
import { BackToTop } from '../components/Chrome.jsx';
import Presence from '../components/Presence.jsx';
import { IconDownload, IconExternal, IconGitHub, IconLinkedIn, IconPin } from '../components/Icons.jsx';
import useScrollEffect from '../hooks/useScrollEffect.js';
import closePanel from '../animations/closePanel.js';

const INTERESTS = [
    'UI/UX Design',
    'Digital Product Design',
    'Web Design',
    'Digital Experience Design',
    'Visual & Brand Systems',
];

export default function Contact() {
    const ref = useScrollEffect(closePanel);

    return (
        <section data-reveal-rule="" className="band zone-invert close" id="contact" aria-label="Contact" ref={ref}>

            <div className="close__ground" aria-hidden="true" />

            <div className="shell close__type">
                <div className="grid">
                    <h2 className="visually-hidden">Contact</h2>

                    <div className="contact__cols">
                        <div className="contact__interest" data-reveal="">
                            <h3 className="contact__label">Areas of interest</h3>
                            <ul className="contact__interests">
                                {INTERESTS.map((item) => (
                                    <li key={item}>{item}</li>
                                ))}
                            </ul>
                        </div>

                        <div className="contact__social" data-reveal="">
                            <h3 className="contact__label">Elsewhere</h3>
                            <div className="contact__links">
                                <a href={SITE.linkedin} target="_blank" rel="noopener noreferrer">
                                    <IconLinkedIn />
                                    <span className="contact__txt">LinkedIn</span>
                                </a>
                                <a href={SITE.github} target="_blank" rel="noopener noreferrer">
                                    <IconGitHub />
                                    <span className="contact__txt">GitHub</span>
                                </a>
                                <a href={SITE.behance} target="_blank" rel="noopener noreferrer">
                                    <IconExternal />
                                    <span className="contact__bee" aria-hidden="true">Bē</span>
                                    <span className="contact__txt">Behance</span>
                                </a>
                                <a href={SITE.resume} download>
                                    <IconDownload />
                                    <span className="contact__txt">Résumé (PDF)</span>
                                </a>
                                <span className="contact__place">
                                    <IconPin />
                                    {SITE.place}
                                </span>
                            </div>
                        </div>

                        <div className="contact__feet">
                            <Presence />
                        </div>
                    </div>

                    <footer className="site-foot contact__foot">
                        <p className="contact__copy">
                            {`© ${new Date().getFullYear()} ${SITE.name}`}
                        </p>
                        <nav className="contact__nav" aria-label="Sections">
                            <a href="#about">Me</a>
                            <a href="#work">The work</a>
                            <a href="#side-quests">Just because</a>
                        </nav>
                        <p className="contact__where">
                            <span className="contact__where-place">
                                <IconPin />
                                {SITE.place}
                            </span>
                            <span className="contact__where-live">
                                <span className="contact__dot" aria-hidden="true" />
                                Available worldwide
                            </span>
                        </p>
                        <div className="contact__foot-end">
                            <BackToTop />
                        </div>
                    </footer>
                </div>
            </div>
        </section>
    );
}
