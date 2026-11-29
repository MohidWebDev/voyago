import { ShieldCheck } from 'lucide-react';

export default function SiteFooter() {
  return (
    <footer className="bg-lavender/60">
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 text-xs text-gray-600 sm:px-8">
        <div className="flex items-start gap-3">
          <ShieldCheck className="shrink-0 text-mint-dark" size={22} />
          <div>
            <p className="font-bold text-ink">100% Women-Driven &amp; Biometrically Verified</p>
            <p>Monitored trips with continuous 24/7 National Emergency Command Link</p>
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <p>© {new Date().getFullYear()} Voyago Technologies Pakistan. Dedicated to dignity, freedom, and women empowerment.</p>
          <p>Lahore • Karachi • Islamabad • Rawalpindi</p>
        </div>
      </div>
    </footer>
  );
}
