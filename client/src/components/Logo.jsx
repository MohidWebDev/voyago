import { useId } from 'react';

// Voyago mark: a "V" drawn as a route, ending in a destination node, with a passenger dot inside.
// Same artwork as public/favicon.svg. `light` is the white-tile version for the crimson navbar.
export function LogoMark({ size = 36, className = '', light = false }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F6618A" />
          <stop offset=".55" stopColor="#D01A4D" />
          <stop offset="1" stopColor="#9E0F38" />
        </linearGradient>
        <linearGradient id={`v${id}`} x1="0" y1="0" x2="1" y2="1">
          {light ? (
            <>
              <stop offset="0" stopColor="#E0305F" />
              <stop offset="1" stopColor="#A8123C" />
            </>
          ) : (
            <>
              <stop offset="0" stopColor="#fff" />
              <stop offset="1" stopColor="#FFD9E4" />
            </>
          )}
        </linearGradient>
        <radialGradient id={`s${id}`} cx=".2" cy=".1" r=".9">
          <stop offset="0" stopColor="#fff" stopOpacity=".3" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {light ? (
        <rect width="64" height="64" rx="18" fill="#fff" />
      ) : (
        <>
          <rect width="64" height="64" rx="18" fill={`url(#g${id})`} />
          <rect width="64" height="64" rx="18" fill={`url(#s${id})`} />
          <rect x="1" y="1" width="62" height="62" rx="17" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="1.2" />
        </>
      )}
      <polyline points="14.5,18.5 31,47.5 47,16" fill="none" stroke={`url(#v${id})`} strokeWidth="8.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="47.5" cy="16" r="7.8" fill={light ? '#D01A4D' : '#fff'} />
      <circle cx="47.5" cy="16" r="3.2" fill={light ? '#fff' : '#D01A4D'} />
      <circle cx="31" cy="30.5" r="3.9" fill={light ? '#19B77F' : '#7FEFC4'} />
    </svg>
  );
}

// Mark + two-tone wordmark + small "PK" tag. `light` is for the crimson navbar.
export default function Logo({ className = '', size = 40, light = false }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} light={light}
        className={light ? 'drop-shadow-[0_4px_10px_rgba(0,0,0,0.25)]' : 'drop-shadow-[0_4px_10px_rgba(208,26,77,0.35)]'} />
      <span className="text-[1.65rem] font-extrabold leading-none tracking-tight">
        <span className={light ? 'text-white' : 'text-ink'}>Voy</span>
        <span className={light ? 'text-pink-200' : 'text-brand'}>ago</span>
      </span>
      <span className={`hidden self-start rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tracking-widest sm:inline-block ${light ? 'bg-white/20 text-white' : 'bg-brand-light text-brand'}`}>
        PK
      </span>
    </span>
  );
}
