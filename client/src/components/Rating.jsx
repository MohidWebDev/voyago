export default function Rating({ value, count }) {
  if (!value) return <span className="text-xs text-gray-500">New</span>;
  return (
    <span className="text-sm">
      ⭐ {value.toFixed(1)}{count ? <span className="text-gray-500"> ({count})</span> : null}
    </span>
  );
}
