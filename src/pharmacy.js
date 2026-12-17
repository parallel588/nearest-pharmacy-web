export function distanceKm(a, b) {
  const radius = 6371;
  const lat1 = a.lat * Math.PI / 180;
  const lat2 = b.lat * Math.PI / 180;
  const deltaLat = (b.lat - a.lat) * Math.PI / 180;
  const deltaLon = (b.lon - a.lon) * Math.PI / 180;
  const h = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return 2 * radius * Math.asin(Math.sqrt(h));
}

export function sortByDistance(origin, pharmacies) {
  return pharmacies
    .map((pharmacy) => ({
      ...pharmacy,
      distanceKm: distanceKm(origin, {
        lat: Number(pharmacy.lat),
        lon: Number(pharmacy.lon),
      }),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function buildOverpassQuery(lat, lon, radius = 5000) {
  return `[out:json][timeout:25];
(
  node["amenity"="pharmacy"](around:${radius},${lat},${lon});
  way["amenity"="pharmacy"](around:${radius},${lat},${lon});
  relation["amenity"="pharmacy"](around:${radius},${lat},${lon});
);
out center;`;
}
