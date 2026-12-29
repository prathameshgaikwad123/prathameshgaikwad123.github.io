/* A world's code is fetched when it is about to be opened, and not before. */
const files = import.meta.glob('./worlds/*.js');
export const has = (id) => Boolean(files[`./worlds/${id}.js`]);
export const load = (id) => files[`./worlds/${id}.js`]().then((m) => m.default);
