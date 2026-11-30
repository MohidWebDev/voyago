import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bike,
  Car,
  CarTaxiFront,
  CircleCheck,
  Handshake,
  Minus,
  Plus,
  ShieldCheck,
  Users,
  Armchair,
  Shield,
} from "lucide-react";
import { api } from "../api";
import MapPicker from "./MapPicker";
import MapControls from "./MapControls";

const VEHICLES = [
  {
    id: "car",
    name: "Comfort Car",
    detail: "4 Seats • AC",
    icon: Car,
    tone: "bg-brand-light text-brand",
  },
  {
    id: "rickshaw",
    name: "Covered Rickshaw",
    detail: "3 Seats • Covered Cabin",
    icon: CarTaxiFront,
    tone: "bg-lavender text-indigo-700",
  },
  {
    id: "bike",
    name: "Pink Scooty",
    detail: "1 Rider • Clean Helmet",
    icon: Bike,
    tone: "bg-brand-light text-brand",
  },
];

const short = (a) => a.split(",").slice(0, 2).join(",");
const rs = (n) => `Rs. ${Number(n).toLocaleString()}`;

export default function ChooseRide({ draft, onCreated }) {
  const { pickup, dropoff, estimate } = draft;
  const [vehicle, setVehicle] = useState(draft.vehicle);
  const [offer, setOffer] = useState(estimate.fares[draft.vehicle]);
  const [nearby, setNearby] = useState(null);
  const [map, setMap] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const suggested = estimate.fares[vehicle];
  const pick = (id) => {
    setVehicle(id);
    setOffer(estimate.fares[id]);
  };
  const setNum = (n) => setOffer(Math.max(50, Math.round(n)));

  useEffect(() => {
    const load = () =>
      api("/rides/nearby", {
        method: "POST",
        body: { lat: pickup.lat, lng: pickup.lng },
      })
        .then(setNearby)
        .catch(() => {});
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [pickup.lat, pickup.lng]);

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      const { ride } = await api("/rides", {
        method: "POST",
        body: {
          pickup,
          dropoff,
          vehicleType: vehicle,
          offeredFare: Number(offer),
        },
      });
      onCreated(ride);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  // Label the three closest captains on the map; the rest are plain dots
  const captains = (nearby?.drivers || []).map((c, i) => ({
    ...c,
    label: i < 3 ? `Capt. ${c.name.split(" ")[0]} (${c.etaMin}m away)` : null,
  }));
  const count = captains.length;
  const chips = [
    { label: `-20 (${rs(suggested - 20)})`, value: suggested - 20 },
    { label: `Suggested (${rs(suggested)})`, value: suggested },
    { label: `+30 (${rs(suggested + 30)})`, value: suggested + 30 },
    { label: `+50 (${rs(suggested + 50)})`, value: suggested + 50 },
  ];

  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          {/* Route summary */}
          <div className="flex items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm">
            <div className="min-w-0 text-sm">
              <p className="flex items-start gap-2">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-mint-dark" />
                <b className="w-14 shrink-0 text-xs uppercase leading-5 text-gray-500">
                  Pickup
                </b>
                <span className="min-w-0 break-words">{pickup.address}</span>
              </p>
              <div className="my-3 ml-[82px] border-t border-gray-200" />
              <p className="flex items-start gap-2">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-brand" />
                <b className="w-14 shrink-0 text-xs uppercase leading-5 text-gray-500">
                  Drop
                </b>
                <span className="min-w-0 break-words">{dropoff.address}</span>
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-lg font-extrabold">{estimate.distanceKm} km</p>
              <p className="text-xs text-gray-500">
                ~{estimate.durationMin} mins drive
              </p>
            </div>
          </div>

          {/* Vehicle categories */}
          <div className="flex items-end justify-between">
            <h2 className="text-lg font-extrabold">Select Vehicle Category</h2>
            <span className="text-xs text-gray-500">
              All Captains Biometrically Verified
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {VEHICLES.map(({ id, name, detail, icon: Icon, tone }) => {
              const n = nearby?.byType?.[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => pick(id)}
                  className={`rounded-2xl bg-white p-4 text-left shadow-sm transition ${vehicle === id ? "ring-2 ring-brand" : "hover:ring-1 hover:ring-brand/30"}`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone}`}
                    >
                      <Icon size={20} />
                    </span>
                    <p className="flex-1 font-bold">{name}</p>
                    <p className="text-xl font-extrabold text-brand">
                      {rs(estimate.fares[id])}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t pt-2 text-xs text-gray-600">
                    <span className="flex items-center gap-1.5">
                      {id === "rickshaw" ? (
                        <Shield size={13} />
                      ) : (
                        <Armchair size={13} />
                      )}{" "}
                      {detail}
                    </span>
                    <span className="font-semibold text-mint-dark">
                      {n?.etaMin ? `${n.etaMin} min away` : "No captains yet"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Offer */}
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold">Offer your fare</h2>
                <p className="text-xs text-gray-500">
                  Suggested fare: {rs(suggested)}
                </p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-mint/50 px-3 py-1 text-xs font-semibold text-mint-dark">
                <Handshake size={14} /> Fair Captain Negotiation
              </span>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-full bg-lavender/70 p-2">
              <button
                type="button"
                onClick={() => setNum(offer - 10)}
                aria-label="Decrease offer"
                className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm hover:bg-brand-light"
              >
                <Minus size={18} />
              </button>
              <div className="flex flex-1 items-baseline justify-center gap-2">
                <span className="text-xl font-semibold">Rs.</span>
                <input
                  type="number"
                  min="50"
                  step="10"
                  value={offer}
                  aria-label="Your offer"
                  onChange={(e) =>
                    setOffer(
                      e.target.value === "" ? "" : Number(e.target.value),
                    )
                  }
                  className="w-28 bg-transparent text-center text-4xl font-extrabold text-brand outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setNum(Number(offer) + 10)}
                aria-label="Increase offer"
                className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm hover:bg-brand-light"
              >
                <Plus size={18} />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap justify-center gap-2 text-sm">
              {chips.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => setNum(c.value)}
                  className={`rounded-full px-4 py-1.5 font-medium ${Number(offer) === Math.round(c.value) ? "bg-brand-light text-brand ring-1 ring-brand" : "bg-lavender/70 hover:bg-brand-light"}`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="font-semibold">Payment Method</span>
              <div className="flex rounded-full bg-lavender/70 p-1">
                <span className="rounded-full bg-white px-4 py-2 font-medium shadow-sm">
                  Cash on Dropoff
                </span>
                <span
                  title="Coming soon"
                  className="cursor-not-allowed rounded-full px-4 py-2 text-gray-400"
                >
                  JazzCash / Easypaisa
                </span>
              </div>
            </div>

            {error && (
              <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              onClick={submit}
              disabled={busy || Number(offer) < 50}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-50"
            >
              {busy ? (
                "Requesting…"
              ) : (
                <>
                  Find a Driver <ArrowRight size={18} />
                </>
              )}
            </button>
            <p className="mt-3 flex items-center justify-center gap-2 text-xs text-gray-600">
              <CircleCheck size={14} className="text-mint-dark" /> 100% Women
              Captains • Direct fare goes entirely to your captain
            </p>
          </div>
        </div>

        {/* Map + promise */}
        <div className="min-w-0 space-y-4">
          <div className="relative overflow-hidden rounded-[2rem] shadow-xl shadow-brand/10">
            <MapPicker
              height={440}
              className="!rounded-[2rem]"
              zoomControl={false}
              onMap={setMap}
              pickup={pickup}
              dropoff={dropoff}
              captains={captains}
              pickupLabel={short(pickup.address)}
              dropoffLabel={short(dropoff.address)}
            />
            <span className="absolute left-4 top-4 z-[500] inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold shadow">
              <ShieldCheck size={14} className="text-mint-dark" /> Safe Route
              Monitored • Police Connected
            </span>
            <span className="absolute bottom-4 left-4 z-[500] inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold shadow">
              <Users size={14} className="text-brand" /> {count} Captain
              {count === 1 ? "" : "s"} online nearby
            </span>
            <MapControls
              map={map}
              onLocate={() => map?.setView([pickup.lat, pickup.lng], 15)}
            />
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mint text-mint-dark">
                <Handshake size={20} />
              </span>
              <div>
                <p className="font-bold">Fare Transparency Promise</p>
                <p className="text-xs text-gray-500">
                  No cancellation penalties • Direct negotiation
                </p>
              </div>
            </div>
            <p className="mt-3 text-sm text-gray-600">
              In Voyago&apos;s negotiation model, your proposed fare is sent
              directly to active female drivers nearby. Drivers can accept your
              offer or submit a quick counter-offer without platform surge
              multipliers.
            </p>
            <div className="mt-3 flex justify-between border-t pt-3 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-mint-dark">
                <CircleCheck size={14} /> Verified ID &amp; CNIC
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
