import { useRef } from 'react';

// Four boxes for the passenger's start PIN
export default function PinInput({ value, onChange, disabled }) {
  const refs = useRef([]);
  const digits = value.padEnd(4, ' ').split('');
  const setAt = (i, ch) => {
    const arr = digits.map((d) => (d === ' ' ? '' : d));
    arr[i] = ch;
    onChange(arr.join('').slice(0, 4));
  };
  return (
    <div className="flex items-center gap-2 sm:gap-4">
      {[0, 1, 2, 3].map((i) => (
        <input key={i} ref={(el) => (refs.current[i] = el)} inputMode="numeric" maxLength={1} disabled={disabled}
          aria-label={`PIN digit ${i + 1}`} autoComplete="off" value={digits[i].trim()}
          onChange={(e) => {
            const ch = e.target.value.replace(/\D/g, '').slice(-1);
            if (!ch) return setAt(i, '');
            setAt(i, ch);
            refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => { if (e.key === 'Backspace' && !digits[i].trim()) refs.current[i - 1]?.focus(); }}
          onPaste={(e) => {
            const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
            if (t) { e.preventDefault(); onChange(t); refs.current[Math.min(t.length, 3)]?.focus(); }
          }}
          className="h-14 w-full max-w-[4.5rem] rounded-lg bg-lavender/80 text-center text-3xl font-extrabold outline-none ring-brand focus:ring-2 disabled:opacity-50 sm:h-16" />
      ))}
    </div>
  );
}
