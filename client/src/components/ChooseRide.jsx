import { useState } from "react";
import { ArrowRight, Bike, Car, CarTaxiFront, Handshake } from "lucide-react";
import { api } from "../api";
import MapPicker from "./MapPicker";
import MapControls from "./MapControls";

const VEHICLES = [
  {
    id: "car",
    name: "Economy",
    serverType: "car",
    icon: Car,
    tone: "bg-brand-light text-brand",
  },
  // Same server type and fare as Mini for now; change fareMultiplier to price it higher
  {
    id: "comfort",
    name: "Comfort",
    serverType: "car",
    fareMultiplier: 1.2,
    icon: Car,
    tone: "bg-lavender text-indigo-700",
  },
  {
    id: "rickshaw",
    name: "Rickshaw",
    serverType: "rickshaw",
    icon: CarTaxiFront,
    tone: "bg-lavender text-indigo-700",
  },
  {
    id: "bike",
    name: "Bike/Scooty",
    serverType: "bike",
    icon: Bike,
    tone: "bg-brand-light text-brand",
  },
];
const byId = Object.fromEntries(VEHICLES.map((v) => [v.id, v]));

const rs = (n) => `Rs. ${Number(n).toLocaleString()}`;

export default function ChooseRide({ draft, onCreated }) {
  const { pickup, dropoff, estimate } = draft;
  const fareOf = (id) => {
    const v = byId[id] || byId.car;
    return Math.round(estimate.fares[v.serverType] * (v.fareMultiplier || 1));
  };
  const [vehicle, setVehicle] = useState(draft.vehicle);
  const [map, setMap] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const suggested = fareOf(vehicle);
  const pick = (id) => setVehicle(id);

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      const { ride } = await api("/rides", {
        method: "POST",
        body: {
          pickup,
          dropoff,
          vehicleType: (byId[vehicle] || byId.car).serverType,
          offeredFare: suggested,
        },
      });
      onCreated(ride);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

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
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {VEHICLES.map(({ id, name, icon: Icon, tone }) => (
              <button
                key={id}
                type="button"
                onClick={() => pick(id)}
                className={`rounded-2xl bg-white p-4 text-left shadow-sm transition ${vehicle === id ? "ring-2 ring-brand" : "hover:ring-1 hover:ring-brand/30"}`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone}`}
                  >
                    <Icon size={20} />
                  </span>
                  <p className="flex-1 font-bold">{name}</p>
                  <p className="text-xl font-extrabold text-brand">
                    {rs(fareOf(id))}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {/* Find a driver */}
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            {error && (
              <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              onClick={submit}
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-50"
            >
              {busy ? (
                "Requesting…"
              ) : (
                <>
                  Find a Driver <ArrowRight size={18} />
                </>
              )}
            </button>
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
              pickupLabel="Pickup"
              dropoffLabel={`Drop-off · ${estimate.durationMin} min`}
            />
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
                <p className="font-bold">Transparent Fares</p>
                <p className="text-xs text-gray-500">
                  Based on distance • No surge pricing
                </p>
              </div>
            </div>
            <p className="mt-3 text-sm text-gray-600">
              Your fare is calculated from the distance between your pickup and
              drop-off, using a fixed rate for each vehicle category. It never
              goes up because of demand or time of day.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
