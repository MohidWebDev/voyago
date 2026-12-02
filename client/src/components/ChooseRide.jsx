import { useState } from "react";
import { ArrowRight, Handshake, Users } from "lucide-react";
import { api } from "../api";
import MapPicker from "./MapPicker";
import MapControls from "./MapControls";
import { VEHICLES, VEHICLE_IDS } from "../vehicles";

const rs = (n) => `Rs. ${Number(n).toLocaleString()}`;

export default function ChooseRide({ draft, onCreated }) {
  const { pickup, dropoff, estimate } = draft;
  // Fares come from the server (fixed by distance and vehicle type); nothing is calculated here
  const fareOf = (id) => estimate.fares[id];
  const [vehicle, setVehicle] = useState(VEHICLES[draft.vehicle] ? draft.vehicle : "car");
  const [map, setMap] = useState(null);
  const [share, setShare] = useState(true); // allow another passenger to join and split the fare
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const pick = (id) => setVehicle(id);
  const canShare = vehicle !== "bike"; // a bike carries one passenger, so it is never shared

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
          allowSharing: canShare && share,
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
            {VEHICLE_IDS.map((id) => {
              const { name, icon: Icon, tone } = VEHICLES[id];
              return (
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
              );
            })}
          </div>

          {/* Find a driver */}
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            {/* Share the ride and split the fare */}
            <div className={`mb-4 flex items-start gap-3 rounded-2xl p-4 ${canShare ? "bg-lavender/60" : "bg-gray-50"}`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand shadow-sm">
                <Users size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">Share this ride and split the fare</p>
                <p className="mt-0.5 text-xs text-gray-600">
                  {canShare
                    ? "If another woman is going the same way (pickup and drop-off within 1 km of yours), she can join. The fare is then divided equally between you and your price goes down."
                    : "Bikes and scooties carry one passenger, so sharing is not available."}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={canShare && share}
                aria-label="Allow others to share this ride"
                disabled={!canShare}
                onClick={() => setShare(!share)}
                className={`mt-1 flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition ${canShare && share ? "justify-end bg-brand" : "justify-start bg-gray-300"} ${canShare ? "" : "opacity-50"}`}
              >
                <span className="h-5 w-5 rounded-full bg-white shadow" />
              </button>
            </div>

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
