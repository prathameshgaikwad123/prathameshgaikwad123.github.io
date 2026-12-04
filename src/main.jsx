import mount from './mount.jsx';
import App from './App.jsx';

/* the preloader's engine starts downloading now, not after the page has hydrated, so the first coin is
   on screen as early as it can be */
if (document.documentElement.classList.contains('is-pre')) import('./preloader/engine.js').catch(() => {});

mount(<App />);
