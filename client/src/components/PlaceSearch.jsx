import { useEffect, useState } from 'react';
import { searchPlaces } from '../geo';

// Rounded text field with Nominatim suggestions. `value` is the chosen address text.
export default function PlaceSearch({ id, placeholder, icon: Icon, value, active, onFocus, onSelect }) {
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
      <div className={`flex items-center gap-3 rounded-full bg-white px-4 py-3 shadow-sm ring-brand ${active ? 'ring-2' : 'ring-1 ring-brand/10'}`}>
        {Icon && <Icon size={18} className="shrink-0 text-brand" />}
        <input id={id} placeholder={placeholder} value={text} onFocus={onFocus}
          onChange={(e) => setText(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400" />
      </div>
      {results.length > 0 && (
        <ul className="absolute z-[1000] mt-1 max-h-56 w-full overflow-auto rounded-xl border bg-white shadow-lg">
          {results.map((r, i) => (
            <li key={i} className="cursor-pointer px-4 py-2 text-sm hover:bg-brand-light"
              onClick={() => { setResults([]); onSelect(r); }}>
              {r.address}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
