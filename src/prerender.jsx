import { renderToString } from 'react-dom/server';
import { StrictMode } from 'react';

import App from './App.jsx';
import CaseStudy from './CaseStudy.jsx';
import NotFound from './NotFound.jsx';
import CaseStudyJa from './CaseStudyJa.jsx';
import { AMANOYA } from './data/amanoya.ja.js';
import { JAPAN } from './data/japan.ja.js';
import Play from './Play.jsx';
import CoinCards from './CoinCards.jsx';
import Tender from './Tender.jsx';

const JA = { 'amanoya-mascot': AMANOYA, 'wordpress-japan': JAPAN };
const PLAY = { coinarch: 'arch', coinjar: 'pour', gravityjar: 'gravity', coinclock: 'clock' };

export function render(page) {
    if (page.kind === 'home') return renderToString(<StrictMode><App /></StrictMode>);
    if (page.kind === 'notfound') return renderToString(<StrictMode><NotFound /></StrictMode>);
    if (PLAY[page.kind]) return renderToString(<StrictMode><Play start={PLAY[page.kind]} /></StrictMode>);
    if (page.kind === 'coincards') return renderToString(<StrictMode><CoinCards /></StrictMode>);
    if (page.kind === 'tender') return renderToString(<StrictMode><Tender /></StrictMode>);
    if (page.kind === 'case-ja') return renderToString(<StrictMode><CaseStudyJa slug={page.slug} words={JA[page.slug]} /></StrictMode>);
    return renderToString(
        <StrictMode>
            <CaseStudy slug={page.slug} />
        </StrictMode>,
    );
}

export { PAGES } from './data/pages.js';
