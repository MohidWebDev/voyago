import { Banknote, CheckCircle2, FileText, Info, TrendingUp } from 'lucide-react';
import { printReceipt, tripCode } from '../receipt';
import { useAuth } from '../context/AuthContext';

const short = (a) => a.split(',').slice(0, 2).join(',');
const rs = (n) => `PKR ${Number(n || 0).toLocaleString()}`;

export default function DriverRideCompleted({ ride, earnings, onFinish }) {
  const { user } = useAuth();
  const v = user.vehicle || {};
  const time = new Date(ride.completedAt || Date.now()).toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit' });

  return (
    <div data-reveal-group className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8">
      {/* Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-mint text-mint-dark"><CheckCircle2 size={28} /></span>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-mint/60 px-3 py-1 font-bold text-mint-dark">✓ Ride Completed Safely</span>
              <span className="text-gray-500">TRIP #{tripCode(ride)}</span>
            </p>
            <p className="mt-1 font-bold">{short(ride.pickup.address)} <span className="text-brand">→</span> {short(ride.dropoff.address)}</p>
            <p className="text-xs text-gray-600">
              {ride.distanceKm} km • Completed at {time}{v.number ? ` • ${[v.model, `(${v.number})`].filter(Boolean).join(' ')}` : ''}
            </p>
          </div>
        </div>
        <button onClick={() => printReceipt({ ...ride, driver: { name: user.name, vehicle: user.vehicle } })}
          className="flex items-center gap-2 rounded-full bg-lavender px-5 py-3 text-sm font-semibold text-brand hover:bg-brand-light">
          <FileText size={16} /> Download Receipt
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          {/* Fare summary */}
          <div className="rounded-[2rem] bg-white p-6 shadow-xl shadow-brand/5">
            <h2 className="flex items-center gap-2 text-xl font-extrabold"><Banknote size={22} className="text-brand" /> Fare Summary</h2>
            <div className="mt-4 rounded-2xl bg-lavender/70 p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-gray-600">
                <span>TOTAL EARNED FARE</span>
              </div>
              <p className="mt-2 text-brand"><span className="text-lg font-bold">PKR</span> <span className="text-6xl font-extrabold">{ride.finalFare}</span></p>
              <p className="mt-2 text-sm text-gray-700">
                You earned <b>PKR {ride.finalFare}</b> from <b className="text-brand">{ride.passenger?.name}</b>.
              </p>
            </div>

            <p className="mt-5 flex items-center gap-2 text-sm font-semibold"><Info size={16} /> Fare Breakdown</p>
            <div className="mt-3 space-y-2 border-t pt-3 text-sm text-gray-700">
              {(ride.shareCount || 1) > 1 ? (
                <>
                  <p className="flex justify-between"><span>Trip fare</span><span>PKR {ride.tripFare ?? ride.offeredFare}</span></p>
                  <p className="flex justify-between"><span>Shared between</span><span>{ride.shareCount} passengers</span></p>
                  <p className="flex justify-between"><span>Passenger share</span><span>PKR {ride.finalFare}</span></p>
                </>
              ) : (
                <p className="flex justify-between"><span>Fixed fare</span><span>PKR {ride.offeredFare}</span></p>
              )}
              <p className="flex justify-between"><span>Distance</span><span>{ride.distanceKm} km</span></p>
              <p className="flex justify-between border-t pt-2 text-base font-extrabold text-ink">
                <span>Total Earned</span><span className="text-brand">PKR {ride.finalFare}</span>
              </p>
            </div>
          </div>

          {/* Today */}
          <div className="flex items-center gap-4 rounded-[2rem] bg-white p-5 shadow-sm">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand"><TrendingUp size={24} /></span>
            <div>
              <p className="text-xl font-extrabold">
                Today&apos;s Total: {earnings ? rs(earnings.today.amount) : '–'}{' '}
                {earnings && <span className="rounded-full bg-lavender px-2 py-0.5 align-middle text-xs font-semibold">
                  {earnings.today.rides} Trip{earnings.today.rides === 1 ? '' : 's'}</span>}
              </p>
              <p className="text-sm text-gray-600">Great work today. Your next request is just a tap away.</p>
            </div>
          </div>
        </div>

        {/* Next */}
        <div className="min-w-0">
          <div className="rounded-[2rem] bg-white p-6 text-center shadow-xl shadow-brand/5">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-mint text-mint-dark"><CheckCircle2 size={30} /></span>
            <h2 className="mt-4 text-2xl font-extrabold">Well done!</h2>
            <p className="mt-1 text-sm text-gray-600">You are ready for your next ride.</p>
            <button onClick={() => onFinish('')}
              className="mt-6 w-full rounded-full bg-brand py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark">Return to Home</button>
          </div>
        </div>
      </div>
    </div>
  );
}
