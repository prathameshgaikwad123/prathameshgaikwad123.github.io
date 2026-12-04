/* The static shell of the jar preloader. The server renders exactly this and
   nothing else; the scene itself (jar, canvas, physics, sound) is built by
   preloader/engine.js after hydration, so there is no markup to mismatch. */
export default function Preloader({ innerRef }) {
    return (
        <section className="pre" id="preloader" ref={innerRef} aria-label="Loading">
            <div className="pre__stage" />
            <div className="pre__hud pre__hud--top">
                <span>Prathamesh Gaikwad</span>
                <span>Portfolio</span>
                <button type="button" className="pre__snd" data-pre="snd" aria-label="Toggle sound" aria-pressed="false">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 9v6h4l5 4V5L8 9H4z" />
                        <path className="pre__snd-on" d="M16.5 8.5a5 5 0 0 1 0 7" />
                        <path className="pre__snd-on" d="M19 6a8.5 8.5 0 0 1 0 12" />
                        <path className="pre__snd-off" d="M16 9l5 6M21 9l-5 6" />
                    </svg>
                    <span data-pre="sndl">Sound off</span>
                </button>
            </div>
            <div className="pre__hud pre__hud--bot">
                <div className="pre__status" role="status" aria-live="off"><i /><span data-pre="status">Warming up</span></div>
                <div className="pre__count"><span data-pre="num">0</span><small>%</small></div>
            </div>
            <div className="pre__bar" data-pre="bar" />
        </section>
    );
}
