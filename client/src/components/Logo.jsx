import { MapPin } from 'lucide-react';

export default function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 font-extrabold text-brand ${className}`}>
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white">
        <MapPin size={18} />
      </span>
      <span className="text-xl">Voyago</span>
    </span>
  );
}
