import { useEffect, useRef, useState } from 'react';
import useTypewriter from '../hooks/useTypewriter.js';
import { motionOK } from '../hooks/dom.js';
import HeroMosaic from '../components/HeroMosaic.jsx';

const STATEMENT = [
    { text: 'Just' },
    { text: ' ', space: true },
    { text: 'a' },
    { text: ' ', space: true },
    { text: 'designer', em: true },
    { text: '.', stop: true },
];

const WORDS = [];
let letters = 0;
for (const word of STATEMENT) {
    WORDS.push({
        ...word,
        chars: word.text.split('').map((ch) => ({ ch, i: letters++ })),
    });
}

const LINE = STATEMENT.map((word) => word.text).join('');

export default function Hero({ ready = false }) {
    const { typed, typing } = useTypewriter(LINE, ready);

    /* The scroll cue arrives while the last few letters are still landing. */
    const [cue, setCue] = useState(false);
    const seen = useRef(false);
    useEffect(() => {
        if (!ready) return;
        if (!motionOK()) {
            setCue(true);
            return;
        }
        if (typing) {
            seen.current = true;
            if (typed >= LINE.length - 4) setCue(true);
            return;
        }
        if (seen.current) setCue(true);
    }, [ready, typing, typed]);

    return (
        <section className="hero" aria-labelledby="hero-title">
            <HeroMosaic on={cue} />
            <div className="shell hero__inner">
                <div className="grid hero__grid">
                    <div className="hero__stage">

                        <h1
                            className="hero__title"
                            id="hero-title"
                            data-reveal=""

                            data-typing={typing ? '' : undefined}
                        >
                            {WORDS.map((word, w) => {
                                const chars = word.chars.map(({ ch, i }) => (
                                    <span
                                        className={
                                            'hero__char'
                                            + (i < typed ? ' is-on' : '')
                                            + (i === typed ? ' is-caret' : '')
                                        }
                                        key={i}
                                    >
                                        {ch}
                                    </span>
                                ));

                                if (word.em) {
                                    return (
                                        <em className="hero__word" key={w}>
                                            {chars}
                                        </em>
                                    );
                                }

                                return (
                                    <span
                                        className={
                                            (word.space ? 'hero__space' : 'hero__word')
                                            + (word.stop ? ' hero__stop' : '')
                                        }
                                        key={w}
                                    >
                                        {chars}
                                    </span>
                                );
                            })}
                        </h1>
                    </div>

                    <div className="hero__foot">
                        <a className={`hero__scroll${cue ? ' is-cue' : ''}`} href="#work" aria-label="Scroll to selected work">
                            <svg className="hero__tri" viewBox="0 0 14 10" aria-hidden="true" focusable="false">
                                <path d="M1.2 1h11.6a.4.4 0 0 1 .35.6L7.35 9.3a.4.4 0 0 1-.7 0L.85 1.6A.4.4 0 0 1 1.2 1z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
                            </svg>
                            <span className="hero__shadow" aria-hidden="true" />
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}
