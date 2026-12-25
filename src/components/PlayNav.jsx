const GAMES = [
    { id: 'arch', href: '/play/coin-arch', label: 'Arch' },
    { id: 'pour', href: '/play/coin-jar', label: 'Pour' },
    { id: 'gravity', href: '/play/gravity-jar', label: 'Gravity' },
    { id: 'clock', href: '/play/coin-clock', label: 'Clock' },
];

export default function PlayNav({ now }) {
    return (
        <nav className="playnav" aria-label="Coin Jar games">
            {GAMES.map((g) => (
                <a key={g.id} href={g.href} aria-current={g.id === now ? 'page' : undefined}>{g.label}</a>
            ))}
        </nav>
    );
}
