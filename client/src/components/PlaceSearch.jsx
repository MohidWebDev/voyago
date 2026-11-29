import { useEffect, useState } from 'react';
import { searchPlaces } from '../geo';

// Text box with Nominatim suggestions. `value` is the chosen address text.
export default function PlaceSearch({ label, value, active, onFocus, onSelect, extra }) {
  const [text, setText] = useState(value || '');
  const [results, setResults] = useState([]);

  useEffect(() => setText(value || ''), [value]);

  useEffect(() => {
    if (!active || text.trim().length < 3 || text === value) { setResults([]); return; }
    const t = setTimeout(() => searchPlaces(text).then(setResults).catch(() => setResults([])), 500);
    return () => clearTimeout(t);
  }, [text, active, value]);

  return (
    <div className="relative">
      <div className="flex gap-2">
        <input
          className={`input ${active ? 'ring-2 ring-brand' : ''}`}
          placeholder={label}
          value={text}
          onFocus={onFocus}
          onChange={(e) => setText(e.target.value)}
        />
        {extra}
      </div>
      {results.length > 0 && (
        <ul className="absolute z-[1000] mt-1 max-h-56 w-full overflow-auto rounded-lg border bg-white shadow">
          {results.map((r, i) => (
            <li key={i} className="cursor-pointer px-3 py-2 text-sm hover:bg-gray-100"
              onClick={() => { setResults([]); onSelect(r); }}>
              {r.address}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
