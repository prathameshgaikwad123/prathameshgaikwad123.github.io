/* The static shell of the jar preloader: just the counter. The server renders
   exactly this; the scene itself (jar, canvas, physics, sound) is built by
   preloader/engine.js after hydration, so there is no markup to mismatch. */
export default function Preloader({ innerRef }) {
    return (
        <section className="pre" id="preloader" ref={innerRef} aria-label="Loading">
            <div className="pre__stage" />
            <div className="pre__hud pre__hud--bot">
                <div className="pre__count"><span data-pre="num">0</span><small>%</small></div>
            </div>
        </section>
    );
}
