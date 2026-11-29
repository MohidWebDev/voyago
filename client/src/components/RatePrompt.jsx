import { useState } from 'react';
import { api } from '../api';

// Modal to rate the other party of a completed ride
export default function RatePrompt({ ride, who, onClose }) {
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await api(`/rides/${ride._id}/rate`, { method: 'POST', body: { stars, comment } });
      onClose(true);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] flex animate-fade-in items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm animate-modal-in rounded-xl bg-white p-5 shadow-lg">
        <h2 className="text-lg font-semibold">How was your ride with {who}?</h2>
        <div className="my-3 flex justify-center gap-1 text-4xl">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setStars(n)}
              className={n <= stars ? 'text-yellow-400' : 'text-gray-300'}>★</button>
          ))}
        </div>
        <textarea className="input" rows={3} maxLength={300} placeholder="Add a comment (optional)"
          value={comment} onChange={(e) => setComment(e.target.value)} />
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button onClick={() => onClose(false)}
            className="rounded-lg border border-gray-300 py-2 text-sm">Skip</button>
          <button className="btn col-span-2 !w-auto" disabled={!stars || busy} onClick={submit}>
            Submit
          </button>
        </div>
      </div>
    </div>
  );
}
