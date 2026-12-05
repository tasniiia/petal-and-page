// A ready-made library so someone can see the garden before they have their Goodreads file.
// Genres come from the bookshelves column, exactly as in a real export, so no lookups are needed.

const BOOKS = [
  ['Fourth Wing', 'Rebecca Yarros', 'fantasy', 4, 528, 2023],
  ['The Name of the Wind', 'Patrick Rothfuss', 'fantasy', 5, 662, 2007],
  ['Piranesi', 'Susanna Clarke', 'fantasy', 5, 245, 2020],
  ['A Court of Thorns and Roses', 'Sarah J. Maas', 'fantasy', 4, 419, 2015],
  ['Beach Read', 'Emily Henry', 'romance', 4, 361, 2020],
  ['Book Lovers', 'Emily Henry', 'romance', 4, 377, 2022],
  ['The Love Hypothesis', 'Ali Hazelwood', 'romance', 4, 384, 2021],
  ['Red, White & Royal Blue', 'Casey McQuiston', 'romance', 5, 421, 2019],
  ['Gone Girl', 'Gillian Flynn', 'thriller', 4, 415, 2012],
  ['The Silent Patient', 'Alex Michaelides', 'thriller', 4, 336, 2019],
  ['The Thursday Murder Club', 'Richard Osman', 'mystery', 4, 382, 2020],
  ['And Then There Were None', 'Agatha Christie', 'mystery', 5, 272, 1939],
  ['Educated', 'Tara Westover', 'memoir', 5, 334, 2018],
  ['Becoming', 'Michelle Obama', 'memoir', 5, 448, 2018],
  ['Born a Crime', 'Trevor Noah', 'memoir', 5, 304, 2016],
  ["I'm Glad My Mom Died", 'Jennette McCurdy', 'memoir', 4, 320, 2022],
  ['Pride and Prejudice', 'Jane Austen', 'classics', 5, 279, 1813],
  ['Jane Eyre', 'Charlotte Bronte', 'classics', 4, 532, 1847],
  ['Project Hail Mary', 'Andy Weir', 'sci-fi', 5, 476, 2021],
  ['Dune', 'Frank Herbert', 'sci-fi', 4, 612, 1965],
  ['Station Eleven', 'Emily St. John Mandel', 'dystopian', 4, 333, 2014],
  ['The Nightingale', 'Kristin Hannah', 'historical-fiction', 5, 440, 2015],
  ['All the Light We Cannot See', 'Anthony Doerr', 'historical-fiction', 4, 531, 2014],
  ['Normal People', 'Sally Rooney', 'fiction', 4, 266, 2018],
  ['Tomorrow, and Tomorrow, and Tomorrow', 'Gabrielle Zevin', 'fiction', 5, 416, 2022],
  ['Where the Crawdads Sing', 'Delia Owens', 'fiction', 3, 384, 2018],
  ['Atomic Habits', 'James Clear', 'self-help', 4, 320, 2018],
  ['Milk and Honey', 'Rupi Kaur', 'poetry', 3, 208, 2014],
  ['Interpreter of Maladies', 'Jhumpa Lahiri', 'short-stories', 5, 198, 1999],
  ['Like Water for Chocolate', 'Laura Esquivel', 'magical-realism', 4, 256, 1989],
  ['The Seven Husbands of Evelyn Hugo', 'Taylor Jenkins Reid', 'fiction', 5, 389, 2017, 'currently-reading'],
];

const HEADER = ['Title', 'Author', 'My Rating', 'Number of Pages', 'Original Publication Year', 'Year Published', 'Date Read', 'Date Added', 'Bookshelves', 'Exclusive Shelf', 'Read Count'];

const fmt = (d) => `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
const quote = (v) => `"${String(v).replace(/"/g, '""')}"`;

/** CSV text in Goodreads' own format, with finish dates spread over roughly the last 16 months. */
export function sampleCsv(now = new Date()) {
  const finished = BOOKS.filter((b) => !b[6]);
  const rows = BOOKS.map((b) => {
    const [title, author, shelf, rating, pages, year, status] = b;
    const i = finished.indexOf(b);
    // two books a month on average, with a little irregularity so the garden is not a perfect row
    const daysAgo = status ? 0 : 6 + Math.round(i * 15.2 + ((i * 7) % 5) * 2);
    const read = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo);
    const added = new Date(read.getFullYear(), read.getMonth(), read.getDate() - 30);
    return [title, author, status ? 0 : rating, pages, year, year, status ? '' : fmt(read), fmt(added), shelf, status || 'read', status ? 0 : 1].map(quote).join(',');
  });
  return [HEADER.map(quote).join(','), ...rows].join('\n');
}
