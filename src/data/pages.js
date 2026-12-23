

const slugs = ['voepl-website', 'gem-opalus-identity', 'amanoya-mascot', 'flowid-collateral', 'wordpress-japan', 'nft-projects', 'ai-video'];

export const PAGES = [
    { id: 'home', file: 'index.html', kind: 'home' },
    { id: 'notfound', file: '404.html', kind: 'notfound' },
    { id: 'play/coin-jar', file: 'play/coin-jar.html', kind: 'coinjar' },
    { id: 'play/coin-arch', file: 'play/coin-arch.html', kind: 'coinarch' },
    { id: 'play/gravity-jar', file: 'play/gravity-jar.html', kind: 'gravityjar' },
    ...slugs.map((slug) => ({ id: `work/${slug}`, file: `work/${slug}.html`, kind: 'case', slug })),
];
