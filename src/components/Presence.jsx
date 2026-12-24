import usePresence from '../hooks/usePresence.js';
import { useT } from '../i18n.js';

const GROUPED = new Intl.NumberFormat('en-US');

const pad = (n) => String(n).padStart(2, '0');

export default function Presence() {
    const t = useT();
    const { status, active, total } = usePresence();

    if (status === 'idle') return null;

    return (
        <div className="presence" data-state={status}>
            <p className="presence__line">
                <span className="presence__dot" aria-hidden="true" />
                {active === 1 ? (
                    t('Just you, for now')
                ) : (
                    <>
                        <span className="presence__no num">{pad(active)}</span> {t('Humans hanging around')}
                    </>
                )}
            </p>

            {total > 0 && (
                <p className="presence__line">
                    <span className="presence__no num">{GROUPED.format(total)}</span> {t('Digital footsteps')}
                </p>
            )}
        </div>
    );
}
