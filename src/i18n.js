import { createContext, useContext } from 'react';

/* The site is written in English. A page in another language is wrapped in
   <Translation.Provider value={{ lang, words }}>, where `words` maps each
   English string to its translation, so the English stays in one place. */
export const Translation = createContext(null);

export const useLang = () => (useContext(Translation) || { lang: 'en' }).lang;

/* t('Send {name}', { name: 'Shy' }) */
export function useT() {
    const translation = useContext(Translation);

    return (text, vars) => {
        let out = text;
        if (translation && typeof text === 'string') {
            if (text in translation.words) out = translation.words[text];
            else if (import.meta.env.SSR || import.meta.env.DEV) {
                console.warn(`No ${translation.lang} translation for: ${text}`);
            }
        }
        return vars ? out.replace(/\{(\w+)\}/g, (_, key) => vars[key]) : out;
    };
}
