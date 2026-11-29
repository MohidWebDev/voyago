import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    name: '', phone: '', password: '',
    role: params.get('role') === 'driver' ? 'driver' : 'passenger', // preselected from the welcome page
    vehicleType: 'car', vehicleNumber: '', vehicleModel: '', femaleConfirmed: false,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={`/${user.role}`} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const { vehicleType, vehicleNumber, vehicleModel, ...rest } = form;
    const payload = { ...rest };
    if (form.role === 'driver')
      payload.vehicle = { type: vehicleType, number: vehicleNumber, model: vehicleModel };
    try {
      const u = await register(payload);
      navigate(`/${u.role}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto my-10 max-w-sm rounded-xl bg-white p-6 shadow">
      <h1 className="mb-1 text-center text-3xl font-bold text-brand">Voyago</h1>
      <p className="mb-4 text-center text-gray-500">Create your account</p>

      <div className="mb-4 grid grid-cols-2 gap-2">
        {['passenger', 'driver'].map((r) => (
          <button type="button" key={r} onClick={() => setForm({ ...form, role: r })}
            className={`rounded-lg border py-2 capitalize ${form.role === r ? 'border-brand bg-brand text-white' : 'border-gray-300'}`}>
            {r}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-3">
        <input className="input" placeholder="Full name" value={form.name} onChange={set('name')} required />
        <input className="input" placeholder="Phone (03XXXXXXXXX)" value={form.phone} onChange={set('phone')} required />
        <input className="input" type="password" placeholder="Password (min 8 chars)" value={form.password} onChange={set('password')} required />
        {form.role === 'driver' && (
          <>
            <select className="input" value={form.vehicleType} onChange={set('vehicleType')}>
              <option value="bike">Bike</option>
              <option value="rickshaw">Rickshaw</option>
              <option value="car">Car</option>
            </select>
            <input className="input" placeholder="Vehicle number (e.g. LEA-1234)" value={form.vehicleNumber} onChange={set('vehicleNumber')} required />
            <input className="input" placeholder="Vehicle model (optional)" value={form.vehicleModel} onChange={set('vehicleModel')} />
          </>
        )}
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1 accent-brand" checked={form.femaleConfirmed}
            onChange={(e) => setForm({ ...form, femaleConfirmed: e.target.checked })} />
          I confirm I am a woman registering for Voyago
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
      </form>
      <p className="mt-4 text-center text-sm">
        Already have an account? <Link to="/login" className="text-brand underline">Log in</Link>
      </p>
    </div>
  );
}
