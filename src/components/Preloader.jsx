/* The static shell of the jar preloader: the jar standing empty, the counter and
   the way past it. It is in the page's own HTML, so it is there at the first
   paint; the scene itself (canvas, physics, sound) is built by
   preloader/engine.js after hydration, in the same place, so there is no markup
   to mismatch. */
export default function Preloader({ innerRef }) {
    return (
        <section className="pre" id="preloader" ref={innerRef} aria-label="Loading">
            <div className="pre__still" aria-hidden="true"><div className="pre__jar" /></div>
            <div className="pre__stage" />
            <div className="pre__hud pre__hud--bot">
                <button className="pre__skip" type="button" data-pre-skip="">Skip</button>
                <div className="pre__count"><span data-pre="num">0</span><small>%</small></div>
            </div>
        </section>
    );
}
