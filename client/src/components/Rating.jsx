export default function Rating({ value, count, light = false }) {
  if (!value) return <span className={`text-xs ${light ? 'text-white/80' : 'text-gray-500'}`}>New</span>;
  return (
    <span className="text-sm font-semibold">
      ★ {value.toFixed(1)}{count ? <span className={light ? 'text-white/70' : 'text-gray-500'}> ({count})</span> : null}
    </span>
  );
}
