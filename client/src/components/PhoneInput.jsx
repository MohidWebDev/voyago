import { Smartphone } from 'lucide-react';
import PkFlag from './PkFlag';

// +92 mobile field. `value` holds the 10 digits after +92 (3XXXXXXXXX).
export default function PhoneInput({ value, onChange, id = 'phone', placeholder = '3XX XXXXXXX' }) {
  const handle = (e) => {
    let d = e.target.value.replace(/\D/g, '');
    if (d.startsWith('0')) d = d.slice(1); // allow typing 03XX...
    onChange(d.slice(0, 10));
  };
  const shown = value.length > 3 ? `${value.slice(0, 3)} ${value.slice(3)}` : value;

  return (
    <div className="flex items-center gap-3 rounded-full bg-lavender/70 px-5 py-3.5 ring-brand focus-within:ring-2">
      <PkFlag />
      <span className="font-semibold">+92</span>
      <input id={id} inputMode="numeric" autoComplete="tel-national" placeholder={placeholder}
        value={shown} onChange={handle} required
        className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-gray-400" />
      <Smartphone size={18} className="text-gray-400" />
    </div>
  );
}
