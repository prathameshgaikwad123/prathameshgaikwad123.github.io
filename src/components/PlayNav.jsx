/* The four coin games, in the order they stand side by side (src/Play.jsx). */
export const GAMES = [
    { id: 'arch', href: '/play/coin-arch', label: 'Arch', title: 'Coin Arch' },
    { id: 'pour', href: '/play/coin-jar', label: 'Pour', title: 'Coin Jar' },
    { id: 'gravity', href: '/play/gravity-jar', label: 'Gravity', title: 'Gravity Jar' },
    { id: 'clock', href: '/play/coin-clock', label: 'Clock', title: 'Coin Clock' },
];

export default function PlayNav({ now, onGo, onNear }) {
    return (
        <nav className="playnav" aria-label="Coin games">
            {GAMES.map((g) => (
                <a
                    key={g.id}
                    href={g.href}
                    aria-current={g.id === now ? 'page' : undefined}
                    onPointerEnter={() => onNear(g.id)}
                    onClick={(e) => {
                        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;      /* a new tab is still a new tab */
                        e.preventDefault();
                        onGo(g.id);
                    }}
                >
                    {g.label}
                </a>
            ))}
        </nav>
    );
}
