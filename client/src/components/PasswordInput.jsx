import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

export default function PasswordInput({ id = 'pw', value, onChange, placeholder, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-full bg-lavender/70 px-5 py-3.5 ring-brand focus-within:ring-2">
      <Lock size={18} className="text-gray-400" />
      <input id={id} type={show ? 'text' : 'password'} autoComplete={autoComplete} placeholder={placeholder}
        value={value} onChange={(e) => onChange(e.target.value)} required
        className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-gray-400" />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}
        className="text-gray-500 hover:text-brand">
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
