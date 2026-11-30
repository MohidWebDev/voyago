import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Crosshair,
  Lock,
  MapPin,
  Navigation,
  Route as RouteIcon,
  User,
} from "lucide-react";
import { api } from "../api";
import { reverseGeocode } from "../geo";
import MapPicker from "./MapPicker";
import PlaceSearch from "./PlaceSearch";
import Rating from "./Rating";
import MapControls from "./MapControls";

export default function BookRide({ initial, onContinue }) {
  const [pickup, setPickup] = useState(initial?.pickup || null);
  const [dropoff, setDropoff] = useState(initial?.dropoff || null);
  const [mode, setMode] = useState(initial?.pickup ? "dropoff" : "pickup"); // which field a map tap fills
  const [estimate, setEstimate] = useState(null);
  const [nearby, setNearby] = useState(null);
  const [error, setError] = useState("");
  const [map, setMap] = useState(null);

  const vehicle = initial?.vehicle || "car";

  const setPoint = useCallback((which, point) => {
    setError("");
    if (which === "pickup") {
      setPickup(point);
      setDropoff((d) => {
        if (!d) setMode("dropoff");
        return d;
      });
    } else setDropoff(point);
  }, []);

  const locate = useCallback(
    (quiet) => {
      if (!navigator.geolocation)
        return quiet || setError("Geolocation is not supported");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude: lat, longitude: lng } = pos.coords;
          setPoint("pickup", { lat, lng, address: "Finding address…" });
          reverseGeocode(lat, lng).then((address) =>
            setPoint("pickup", { lat, lng, address }),
          );
        },
        () =>
          quiet ||
          setError("Could not get your location. Tap the map instead."),
      );
    },
    [setPoint],
  );

  // Pre-fill pickup from GPS only if location access was already granted (no surprise prompt)
  useEffect(() => {
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((r) => {
        if (r.state === "granted") locate(true);
      })
      .catch(() => {});
  }, [locate]);

  // Fare estimate once both points are set
  useEffect(() => {
    if (!pickup || !dropoff) {
      setEstimate(null);
      return;
    }
    api("/rides/estimate", { method: "POST", body: { pickup, dropoff } })
      .then(setEstimate)
      .catch((e) => setError(e.message));
  }, [pickup, dropoff]);

  // Captains around the pickup (markers, ETAs), refreshed every 15 s
  useEffect(() => {
    if (!pickup) {
      setNearby(null);
      return;
    }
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
  }, [pickup?.lat, pickup?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const onMapPick = async (lat, lng) => {
    const which = mode;
    setPoint(which, { lat, lng, address: "Finding address…" });
    const address = await reverseGeocode(lat, lng);
    setPoint(which, { lat, lng, address });
  };

  const ready = pickup && dropoff && estimate;

  const near = nearby?.nearest;
  const captains = nearby?.drivers || [];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
      {/* Map (first on phones so it can be tapped) */}
      <div className="order-first min-w-0 space-y-4 lg:order-last">
        <div className="relative overflow-hidden rounded-[2rem] shadow-xl shadow-brand/10">
          <MapPicker
            height={520}
            className="!rounded-[2rem] max-lg:!h-[320px]"
            zoomControl={false}
            onMap={setMap}
            pickup={pickup}
            dropoff={dropoff}
            captains={captains}
            onPick={onMapPick}
            pickupLabel="Pickup"
            dropoffLabel={
              estimate ? `Drop-off · ${estimate.durationMin} min` : "Drop-off"
            }
          />

          <div className="pointer-events-none absolute right-4 top-4 z-[500] flex flex-col items-end gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-bold shadow">
              <span className="h-2 w-2 rounded-full bg-mint-dark" /> 100% Female
              Verified Corridor
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-medium shadow">
              <Crosshair size={13} className="text-brand" />
              {pickup
                ? `${captains.length} Captain${captains.length === 1 ? "" : "s"} nearby`
                : "Set a pickup to see captains"}
            </span>
          </div>

          <MapControls map={map} onLocate={() => locate()} />
        </div>

        {estimate && (
          <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-mint text-mint-dark">
              <RouteIcon size={20} />
            </span>
            <div>
              <p className="text-xs text-gray-500">Estimated Distance</p>
              <p className="font-bold">
                {estimate.distanceKm} km ({estimate.durationMin} min)
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Booking panel */}
      <div className="min-w-0 space-y-4">
        <div className="rounded-[2rem] bg-white p-6 shadow-xl shadow-brand/5">
          <h2 className="text-2xl font-extrabold">
            Where would you like to go?
          </h2>

          <div className="mt-4 space-y-3 rounded-2xl bg-lavender/60 p-4">
            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-2 text-brand">
                  <span className="h-2.5 w-2.5 rounded-full bg-mint-dark" />{" "}
                  Pickup Point
                </span>
                <button
                  type="button"
                  onClick={() => locate()}
                  className="flex items-center gap-1 text-brand hover:underline"
                >
                  <Crosshair size={13} /> Your Location
                </button>
              </div>
              <PlaceSearch
                id="pickup"
                placeholder="Search or tap the map"
                icon={Navigation}
                value={pickup?.address}
                active={mode === "pickup"}
                onFocus={() => setMode("pickup")}
                onSelect={(p) => setPoint("pickup", p)}
              />
            </div>
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-brand">
                <span className="h-2.5 w-2.5 rounded-full bg-brand" />{" "}
                Destination
              </div>
              <PlaceSearch
                id="dropoff"
                placeholder="Where to?"
                icon={MapPin}
                value={dropoff?.address}
                active={mode === "dropoff"}
                onFocus={() => setMode("dropoff")}
                onSelect={(p) => setPoint("dropoff", p)}
              />
            </div>
            <p className="text-xs text-gray-500">
              Tap the map to set your{" "}
              <b>{mode === "pickup" ? "pickup" : "destination"}</b>, or search
              above.
            </p>
          </div>

          {error && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            onClick={() => onContinue({ pickup, dropoff, vehicle, estimate })}
            disabled={!ready}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-50 disabled:shadow-none"
          >
            Confirm Pickup &amp; View Female Captains <ArrowRight size={18} />
          </button>
          <p className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-gray-600">
            <Lock size={13} className="shrink-0 text-mint-dark" /> Live WhatsApp
            Route Share with Kin • 24/7 Command Center
          </p>
        </div>

        {near && (
          <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm">
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand">
              <User size={22} />
              <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-mint-dark" />
            </span>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-bold">
                Captain {near.name} <Rating value={near.rating} />
              </p>
              <p className="truncate text-xs text-gray-600 capitalize">
                {[
                  near.vehicle?.model,
                  near.vehicle?.number && `(${near.vehicle.number})`,
                ]
                  .filter(Boolean)
                  .join(" ") || near.vehicle?.type}
                {" • "}
                {near.trips} trip{near.trips === 1 ? "" : "s"}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand">
              {near.etaMin} min away
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
