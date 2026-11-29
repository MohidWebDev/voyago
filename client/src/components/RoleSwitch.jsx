import { Car, PersonStanding } from 'lucide-react';

// Passenger / Captain switch with a white pill that slides to the selected side
export default function RoleSwitch({ value, onChange, className = '' }) {
  const tab = (id, Icon, label) => (
    <button type="button" key={id} onClick={() => onChange(id)} aria-pressed={value === id}
      className={`relative z-10 flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold transition-colors duration-300 ${value === id ? 'text-brand' : 'text-gray-600 hover:text-brand'}`}>
      <Icon size={16} /> {label}
    </button>
  );
  return (
    <div className={`relative flex max-w-md gap-1 rounded-full bg-lavender p-1 ${className}`}>
      <span aria-hidden="true"
        className={`absolute bottom-1 left-1 top-1 w-[calc((100%-0.75rem)/2)] rounded-full bg-white shadow-md shadow-brand/10 transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${value === 'driver' ? 'translate-x-[calc(100%+0.25rem)]' : 'translate-x-0'}`} />
      {tab('passenger', PersonStanding, 'Passenger')}
      {tab('driver', Car, 'Captain')}
    </div>
  );
}
