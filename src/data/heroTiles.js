/* Thumbnails for the home-page mosaic (480x300 webp, ~140 KB in all). */
const t = (name, title, slug) => ({
    src: `/assets/images/hero/${name}.webp`,
    title,
    href: slug ? `work/${slug}.html` : null,
});

export const heroTiles = [
    t('flowid', 'FLOWID', 'flowid-collateral'),
    t('gem-tile', 'Gem Opalus', 'gem-opalus-identity'),
    t('voepl-tile', 'VOEPL', 'voepl-website'),
    t('wp-tile', 'WordPress Japan', 'wordpress-japan'),
    t('nft-tile', 'NFT Projects', 'nft-projects'),
    t('amanoya', 'Amanoya', null),
    t('gem-ring', 'Gem Opalus', 'gem-opalus-identity'),
    t('nft-insp', 'NFT Projects', 'nft-projects'),
    t('gem-pack', 'Gem Opalus', 'gem-opalus-identity'),
    t('wp-fotolib', 'WordPress Japan', 'wordpress-japan'),
    t('wp-hero', 'WordPress Japan', 'wordpress-japan'),
    t('voepl-03', 'VOEPL', 'voepl-website'),
    t('voepl-02', 'VOEPL', 'voepl-website'),
    t('wp-kuwahara', 'WordPress Japan', 'wordpress-japan'),
    /* The rest only ever swap in. */
    t('gem-12', 'Gem Opalus', 'gem-opalus-identity'),
    t('gem-07', 'Gem Opalus', 'gem-opalus-identity'),
    t('voepl-01', 'VOEPL', 'voepl-website'),
    t('gem-03', 'Gem Opalus', 'gem-opalus-identity'),
    t('gem-08', 'Gem Opalus', 'gem-opalus-identity'),
    t('gem-10', 'Gem Opalus', 'gem-opalus-identity'),
    t('gem-05', 'Gem Opalus', 'gem-opalus-identity'),
];

/* Where each slot sits: [column, row] on an 8 x 5 desktop grid, and
   optionally [column, row] on a 3 x 6 phone grid. The middle band is left
   clear for the headline. */
export const heroSlots = [
    { c: 2, r: 1, m: [1, 1] },
    { c: 4, r: 1 },
    { c: 7, r: 1, m: [3, 1] },
    { c: 1, r: 2, m: [2, 2] },
    { c: 6, r: 2 },
    { c: 8, r: 2 },
    { c: 1, r: 3 },
    { c: 8, r: 3 },
    { c: 2, r: 4 },
    { c: 4, r: 4, m: [2, 5] },
    { c: 7, r: 4 },
    { c: 1, r: 5, m: [1, 6] },
    { c: 5, r: 5 },
    { c: 8, r: 5, m: [3, 6] },
];
