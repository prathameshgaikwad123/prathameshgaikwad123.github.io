import { renderToString } from 'react-dom/server';
import { StrictMode } from 'react';

import App from './App.jsx';
import CaseStudy from './CaseStudy.jsx';
import NotFound from './NotFound.jsx';
import AmanoyaJa from './AmanoyaJa.jsx';
import Play from './Play.jsx';

const PLAY = { coinarch: 'arch', coinjar: 'pour', gravityjar: 'gravity', coinclock: 'clock' };

export function render(page) {
    if (page.kind === 'home') return renderToString(<StrictMode><App /></StrictMode>);
    if (page.kind === 'notfound') return renderToString(<StrictMode><NotFound /></StrictMode>);
    if (PLAY[page.kind]) return renderToString(<StrictMode><Play start={PLAY[page.kind]} /></StrictMode>);
    if (page.kind === 'amanoya-ja') return renderToString(<StrictMode><AmanoyaJa /></StrictMode>);
    return renderToString(
        <StrictMode>
            <CaseStudy slug={page.slug} />
        </StrictMode>,
    );
}

export { PAGES } from './data/pages.js';
