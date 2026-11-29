import { Phone } from 'lucide-react';

export default function HelplineChip({ className = '' }) {
  return (
    <a href="tel:1099" title="Women's Safety Helpline"
      className={`group items-center gap-2 rounded-full bg-mint/60 py-1.5 pl-2.5 pr-3.5 text-xs font-bold tracking-wide text-mint-dark ring-1 ring-mint-dark/10 transition hover:bg-mint ${className}`}>
      <span className="relative flex h-2.5 w-2.5">
        <span className="absolute inset-0 animate-ping rounded-full bg-mint-dark/50" />
        <span className="relative h-2.5 w-2.5 rounded-full bg-mint-dark" />
      </span>
      <Phone size={13} className="transition group-hover:rotate-12" /> HELPLINE 1099
    </a>
  );
}
