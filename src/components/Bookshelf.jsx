// Bookshelf: one card per book from data/books.js.
// Each card shows the idea that stuck, plus your own note if `take` is filled in.
import { books } from "../data/books.js";
import SectionHeading from "./SectionHeading.jsx";

export default function Bookshelf() {
  return (
    <section id="books" className="section">
      <SectionHeading eyebrow="Bookshelf" title="Books that changed how I think">
        Dharma, hell, caste, a Chicago gang and the limits of knowledge. What I took from each one.
      </SectionHeading>
      <div className="card-grid book-grid">
        {books.map((book) => (
          <article key={book.title} className={`card book-card${book.featured ? " is-featured" : ""}`}>
            <div className="book-top">
              <p className="card-meta">{book.author} · {book.year}</p>
              <span className="tag">{book.theme}</span>
            </div>
            <h3>{book.title}</h3>
            <p className="book-idea">{book.idea}</p>
            {book.take && <p className="book-take">{book.take}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
