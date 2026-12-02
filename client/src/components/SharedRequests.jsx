import { Users } from 'lucide-react';
import RequestCard from './RequestCard';

// Shown to a captain who is already on a trip: passengers nearby who can join it and split the fare
export default function SharedRequests({ requests, onAccepted, onDismiss, onOpen }) {
  if (!requests.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-8" data-reveal-group>
      <div className="rounded-[2rem] bg-gradient-to-br from-brand-light to-lavender p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <Users size={20} className="text-brand" /> Passengers who can share this trip
          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-brand">{requests.length}</span>
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          They are going the same way. If you add them, the fare is split between everyone in the vehicle, and your total stays the same.
        </p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {requests.map((r) => (
            <RequestCard key={r._id} ride={r} onAccepted={onAccepted} onOpen={() => onOpen(r._id)} onDismiss={() => onDismiss(r._id)} />
          ))}
        </div>
      </div>
    </section>
  );
}
