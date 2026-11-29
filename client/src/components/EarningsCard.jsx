import { useEffect, useState } from 'react';
import { api } from '../api';

export default function EarningsCard({ refreshKey }) {
  const [e, setE] = useState(null);
  useEffect(() => {
    api('/drivers/earnings').then(setE).catch(() => {});
  }, [refreshKey]);
  if (!e) return null;

  const Item = ({ label, d }) => (
    <div className="text-center">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-lg font-bold text-brand">Rs {d.amount}</p>
      <p className="text-xs text-gray-500">{d.rides} ride{d.rides === 1 ? '' : 's'}</p>
    </div>
  );

  return (
    <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl bg-white p-4 shadow">
      <Item label="Today" d={e.today} />
      <Item label="Last 7 days" d={e.week} />
      <Item label="All time" d={e.total} />
    </div>
  );
}
