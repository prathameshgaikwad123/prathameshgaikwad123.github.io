/* Writes each page's markup into its built HTML file.
   Runs after `vite build` (the client bundle) and `vite build --ssr` (the
   same components, compiled for Node). */

import { readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const MOUNT = '<div id="root"';

const { render, PAGES } = await import(resolve(root, 'dist-ssr/prerender.js'));

/* The files the intro needs, for the list in index.html: its scripts, and the
   pictures the show cannot start without. */
const INTRO = 'src/preloader/engine.js';
const PICTURES = /\/(jar|front|face|tilt|angle|edge)-[^/]+\.webp$/;
const manifest = JSON.parse(await readFile(resolve(root, 'dist/.vite/manifest.json'), 'utf8'));
const introFiles = new Set();
const seen = new Set();
(function gather(key) {
    if (seen.has(key)) return;
    seen.add(key);
    const chunk = manifest[key];
    if (!chunk) throw new Error(`Not in the manifest: ${key}`);
    introFiles.add(`/${chunk.file}`);
    (chunk.assets || []).filter((file) => PICTURES.test(file)).forEach((file) => introFiles.add(`/${file}`));
    (chunk.imports || []).forEach(gather);
}(INTRO));
await rm(resolve(root, 'dist/.vite'), { recursive: true });

for (const page of PAGES) {
    const file = resolve(root, 'dist', page.file);
    const html = await readFile(file, 'utf8');

    const open = html.indexOf(MOUNT);
    const close = open === -1 ? -1 : html.indexOf('>', open);
    if (close === -1) throw new Error(`No mount point found in ${page.file}`);

    const endTag = '</div>';
    const end = html.indexOf(endTag, close);
    if (end === -1) throw new Error(`Unclosed mount point in ${page.file}`);

    let filled = `${html.slice(0, close + 1)}${render(page)}${html.slice(end)}`;
    if (page.kind === 'home') {
        const list = '/*intro-files*/[]';
        if (!filled.includes(list)) throw new Error('No place for the intro files in index.html');
        filled = filled.replace(list, () => JSON.stringify([...introFiles]));
    }
    await writeFile(file, filled);
    process.stdout.write(`prerendered  ${page.file}\n`);
}
