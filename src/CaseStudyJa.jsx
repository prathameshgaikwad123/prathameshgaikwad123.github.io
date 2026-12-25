import CaseStudy from './CaseStudy.jsx';
import { AROUND } from './data/around.ja.js';
import { Translation } from './i18n.js';

/* A case study in Japanese: the same page, other words. `words` are the page's own;
   what is round it (the way back, the menu, the footer) is the same on each. */
export default function CaseStudyJa({ slug, words }) {
    return (
        <Translation.Provider value={{ lang: 'ja', words: { ...AROUND, ...words } }}>
            <CaseStudy slug={slug} />
        </Translation.Provider>
    );
}
