

/* 'ai-video' is left out, so its page is not built, until its videos are in: see CONTENT-TODO.md. */
const slugs = ['voepl-website', 'gem-opalus-identity', 'amanoya-mascot', 'flowid-collateral', 'wordpress-japan', 'nft-projects'];

export const PAGES = [
    { id: 'home', file: 'index.html', kind: 'home' },
    { id: 'notfound', file: '404.html', kind: 'notfound' },
    { id: 'play/coin-jar', file: 'play/coin-jar.html', kind: 'coinjar' },
    { id: 'play/coin-arch', file: 'play/coin-arch.html', kind: 'coinarch' },
    { id: 'play/gravity-jar', file: 'play/gravity-jar.html', kind: 'gravityjar' },
    { id: 'play/coin-clock', file: 'play/coin-clock.html', kind: 'coinclock' },
    ...slugs.map((slug) => ({ id: `work/${slug}`, file: `work/${slug}.html`, kind: 'case', slug })),
    { id: 'work/amanoya-mascot-ja', file: 'work/amanoya-mascot-ja.html', kind: 'amanoya-ja' },
];
