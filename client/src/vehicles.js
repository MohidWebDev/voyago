import { Bike, Car, CarTaxiFront } from 'lucide-react';

// The four ride categories. `id` is the value stored on the server ('car' is shown as Economy).
export const VEHICLES = {
  car: { name: 'Economy', short: 'Economy', icon: Car, tone: 'bg-brand-light text-brand' },
  comfort: { name: 'Comfort', short: 'Comfort', icon: Car, tone: 'bg-lavender text-indigo-700' },
  rickshaw: { name: 'Rickshaw', short: 'Rickshaw', icon: CarTaxiFront, tone: 'bg-lavender text-indigo-700' },
  bike: { name: 'Bike/Scooty', short: 'Bike / Scooty', icon: Bike, tone: 'bg-brand-light text-brand' },
};
export const VEHICLE_IDS = ['car', 'comfort', 'rickshaw', 'bike'];
export const vehicleName = (id) => VEHICLES[id]?.name || 'Ride';
export const vehicleIcon = (id) => VEHICLES[id]?.icon || Car;
