import { useId } from 'react';

// Same artwork as public/favicon.svg
export function LogoMark({ size = 36, className = '' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F2527A" />
          <stop offset="1" stopColor="#A8123C" />
        </linearGradient>
        <radialGradient id={`r${id}`} cx=".25" cy=".15" r=".8">
          <stop offset="0" stopColor="#fff" stopOpacity=".35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#g${id})`} />
      <rect width="64" height="64" rx="18" fill={`url(#r${id})`} />
      <path d="M11 52c10-1 13-12 21-12s11 8 21 3" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.5 6.5" />
      <path d="M32 9c-8.4 0-15.2 6.6-15.2 14.8C16.8 35.6 32 50 32 50s15.2-14.4 15.2-26.2C47.2 15.6 40.4 9 32 9z" fill="#fff" />
      <circle cx="32" cy="23.6" r="6.4" fill="#C2185B" />
      <circle cx="30.2" cy="21.8" r="1.8" fill="#fff" fillOpacity=".7" />
    </svg>
  );
}

export default function Logo({ className = '', size = 38 }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} className="drop-shadow-[0_4px_10px_rgba(208,26,77,0.35)]" />
      <span className="bg-gradient-to-r from-brand to-[#A8123C] bg-clip-text text-2xl font-extrabold tracking-tight text-transparent">
        Voyago
      </span>
    </span>
  );
}
