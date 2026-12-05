/**
 * A Goodreads link for a book: a direct ISBN redirect when we have one (lands on the exact
 * edition), otherwise a Goodreads search for title and author.
 */
export function goodreadsUrl(book) {
  if (book.isbn) {
    return `https://www.goodreads.com/book/isbn/${encodeURIComponent(book.isbn)}`;
  }
  const q = encodeURIComponent(`${book.title} ${book.author}`.trim());
  return `https://www.goodreads.com/search?q=${q}`;
}
