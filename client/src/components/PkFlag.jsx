// Small inline Pakistan flag (emoji flags don't render on Windows)
export default function PkFlag() {
  return (
    <svg width="22" height="15" viewBox="0 0 30 20" className="rounded-sm" aria-hidden="true">
      <rect width="30" height="20" fill="#01411C" />
      <rect width="7.5" height="20" fill="#fff" />
      <circle cx="19" cy="10" r="5" fill="#fff" />
      <circle cx="20.6" cy="9" r="4.2" fill="#01411C" />
      <polygon points="23,5.5 23.7,7.4 25.7,7.4 24.1,8.6 24.7,10.5 23,9.3 21.3,10.5 21.9,8.6 20.3,7.4 22.3,7.4" fill="#fff" />
    </svg>
  );
}
