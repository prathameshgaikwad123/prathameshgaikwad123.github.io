import { useEffect, useRef, useState } from 'react';
import { BOOKS } from '../data/books.js';
import Lightbox from '../components/Lightbox.jsx';
import { afterLoad } from '../hooks/dom.js';

/* The strip itself is a custom element (src/books/), fetched once the page has
   settled. Until then, and with JavaScript off, the list inside it is what is
   on the page. */
export default function Books() {
    const ref = useRef(null);
    const [review, setReview] = useState(null);

    useEffect(() => {
        const strip = ref.current;
        if (!strip) return undefined;

        const onReview = ({ detail: { book, opener } }) =>
            setReview({
                src: book.cover,
                alt: book.alt,
                title: book.title,
                author: book.author,
                review: book.review,
                opener,
            });

        strip.addEventListener('review', onReview);
        const cancel = afterLoad(() => { import('../books/reading-footnotes.js').catch(() => {}); });

        return () => {
            strip.removeEventListener('review', onReview);
            cancel();
        };
    }, []);

    return (
        <section data-reveal-rule="" className="band books" id="books" aria-label="Books I’ve read">
            <div className="shell">
                <div data-reveal="">
                    <reading-footnotes ref={ref}>
                        <h2 className="eyebrow">Books I’ve read</h2>
                        <ul className="books__list">
                            {BOOKS.map((book) => (
                                <li key={book.title}>{`${book.short}, ${book.author}`}</li>
                            ))}
                        </ul>
                    </reading-footnotes>
                </div>
            </div>

            <Lightbox item={review} onClose={() => setReview(null)} />
        </section>
    );
}
