import { renderToString } from 'react-dom/server';
import { StrictMode } from 'react';

import App from './App.jsx';
import CaseStudy from './CaseStudy.jsx';
import NotFound from './NotFound.jsx';
import CoinJar from './CoinJar.jsx';
import CoinArch from './CoinArch.jsx';
import GravityJar from './GravityJar.jsx';
import CoinClock from './CoinClock.jsx';
import AmanoyaJa from './AmanoyaJa.jsx';

export function render(page) {
    if (page.kind === 'home') return renderToString(<StrictMode><App /></StrictMode>);
    if (page.kind === 'notfound') return renderToString(<StrictMode><NotFound /></StrictMode>);
    if (page.kind === 'coinjar') return renderToString(<StrictMode><CoinJar /></StrictMode>);
    if (page.kind === 'coinarch') return renderToString(<StrictMode><CoinArch /></StrictMode>);
    if (page.kind === 'gravityjar') return renderToString(<StrictMode><GravityJar /></StrictMode>);
    if (page.kind === 'coinclock') return renderToString(<StrictMode><CoinClock /></StrictMode>);
    if (page.kind === 'amanoya-ja') return renderToString(<StrictMode><AmanoyaJa /></StrictMode>);
    return renderToString(
        <StrictMode>
            <CaseStudy slug={page.slug} />
        </StrictMode>,
    );
}

export { PAGES } from './data/pages.js';
