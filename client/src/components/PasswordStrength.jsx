// 0-4 score: length, mixed case, digit, symbol
export function strength(pw) {
  let n = 0;
  if (pw.length >= 8) n++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) n++;
  if (/\d/.test(pw)) n++;
  if (/[^A-Za-z0-9]/.test(pw)) n++;
  return n;
}

const LEVELS = [
  { label: '', color: 'bg-gray-300', text: 'text-gray-500' },
  { label: 'Weak', color: 'bg-red-500', text: 'text-red-600' },
  { label: 'Fair', color: 'bg-amber-400', text: 'text-amber-600' },
  { label: 'Good', color: 'bg-lime-500', text: 'text-lime-700' },
  { label: 'Strong & Encrypted', color: 'bg-mint-dark', text: 'text-mint-dark' },
];

export default function PasswordStrength({ password }) {
  const short = password.length < 8;
  const bars = !password ? 0 : short ? 1 : Math.max(strength(password), 1);
  const level = LEVELS[bars];
  return (
    <div className="mt-3 flex items-center gap-3">
      <div className="grid flex-1 grid-cols-4 gap-2">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-1.5 rounded-full ${i <= bars ? level.color : 'bg-gray-200'}`} />
        ))}
      </div>
      {password && <span className={`text-xs font-semibold ${level.text}`}>{short ? 'Too short' : level.label}</span>}
    </div>
  );
}
