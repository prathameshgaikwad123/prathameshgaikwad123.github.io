const GAMES = [
    { id: 'arch', href: '/play/coin-arch.html', label: 'Arch' },
    { id: 'pour', href: '/play/coin-jar.html', label: 'Pour' },
    { id: 'gravity', href: '/play/gravity-jar.html', label: 'Gravity' },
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
