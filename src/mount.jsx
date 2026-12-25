import { StrictMode } from 'react';
import { startHere } from './hooks/here.js';
import { createRoot, hydrateRoot } from 'react-dom/client';

export default function mount(element) {
    startHere();
    const container = document.getElementById('root');
    const tree = <StrictMode>{element}</StrictMode>;

    if (import.meta.env.PROD) hydrateRoot(container, tree);
    else createRoot(container).render(tree);
}
