import { Crosshair, Minus, Plus } from 'lucide-react';

// Locate and zoom buttons floating over a Leaflet map (`map` is the Leaflet instance)
export default function MapControls({ map, onLocate, bottom = 'bottom-4' }) {
  return (
    <div className={`absolute ${bottom} right-4 z-[500] flex flex-col gap-2`}>
      <button onClick={onLocate} aria-label="Locate"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand shadow hover:bg-brand-light">
        <Crosshair size={18} />
      </button>
      <div className="overflow-hidden rounded-full bg-white shadow">
        <button onClick={() => map?.zoomIn()} aria-label="Zoom in" className="flex h-10 w-10 items-center justify-center hover:bg-brand-light"><Plus size={18} /></button>
        <button onClick={() => map?.zoomOut()} aria-label="Zoom out" className="flex h-10 w-10 items-center justify-center hover:bg-brand-light"><Minus size={18} /></button>
      </div>
    </div>
  );
}
