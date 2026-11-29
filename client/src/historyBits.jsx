import { Star } from 'lucide-react';

export const split = (a) => {
  const parts = a.split(',');
  return [parts[0], parts.slice(1, 3).join(',').trim()];
};

export function when(d) {
  const date = new Date(d);
  const time = date.toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit' });
  const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(new Date()) - start(date)) / 86400000);
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  return `${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${time}`;
}

export const clock = (d) => new Date(d).toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit' });

// Real duration when the trip was timed, otherwise an estimate from the distance
export const minutes = (r) =>
  r.startedAt && r.completedAt
    ? Math.max(1, Math.round((new Date(r.completedAt) - new Date(r.startedAt)) / 60000))
    : Math.max(2, Math.round((r.distanceKm / 30) * 60));

export function Stars({ value }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-400">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} className={n <= value ? 'fill-amber-400' : ''} />)}
    </span>
  );
}

export const TAG_LABELS = {
  punctual: 'Punctual', respectful: 'Polite & respectful', clean: 'Clean vehicle',
  navigation: 'Great navigation', location: 'Accurate location', payment: 'Prompt payment',
};

export const RANGES = [
  { id: 'all', label: 'All Time (Recent)', days: null },
  { id: '7', label: 'This Week', days: 7 },
  { id: '30', label: 'This Month', days: 30 },
  { id: '365', label: 'Last 12 months', days: 365 },
];
