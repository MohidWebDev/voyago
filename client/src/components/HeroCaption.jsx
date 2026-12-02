// Small label + quote shown at the bottom of a hero photo.
// `onPhoto` = white text over the photo's dark fade; otherwise normal text on the pink fallback panel.
export default function HeroCaption({ label, quote, onPhoto = true }) {
  return (
    <div className="relative mt-auto">
      <p className={`text-[11px] font-bold uppercase tracking-wide ${onPhoto ? 'text-pink-200 [text-shadow:0_1px_2px_rgba(0,0,0,0.4)]' : 'text-brand'}`}>
        {label}
      </p>
      <p className={`mt-2 text-xl font-bold leading-snug ${onPhoto ? 'text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.5)]' : ''}`}>
        &quot;{quote}&quot;
      </p>
    </div>
  );
}
