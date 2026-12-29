// one dev server for everybody: no reloading of open pages when files change
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../..', import.meta.url)).replace(/\/$/, '');
const s = await createServer({ root, configFile: root + '/vite.config.js', server: { port: 4200, strictPort: true, hmr: false, host: '127.0.0.1' }, logLevel: 'warn', clearScreen: false });
await s.listen(); console.log('dev on 4200');
