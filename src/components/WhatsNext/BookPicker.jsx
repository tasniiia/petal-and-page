export default function BookPicker({ books, value, onChange }) {
  return (
    <div>
      <label className="block font-display text-[14px] font-bold mb-2" htmlFor="finished-book">
        I just finished
      </label>
      <select
        id="finished-book"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className="field"
      >
        <option value="" disabled>
          Choose a book you've read
        </option>
        {books.map((b, i) => (
          <option key={`${b.title}-${i}`} value={i}>
            {b.title}, {b.author}
          </option>
        ))}
      </select>
    </div>
  );
}
