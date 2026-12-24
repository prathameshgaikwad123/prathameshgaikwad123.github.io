import CaseStudy from './CaseStudy.jsx';
import { JA } from './data/amanoya.ja.js';
import { Translation } from './i18n.js';

/* The Amanoya case study in Japanese: the same page, other words. */
export default function AmanoyaJa() {
    return (
        <Translation.Provider value={JA}>
            <CaseStudy slug="amanoya-mascot" />
        </Translation.Provider>
    );
}
