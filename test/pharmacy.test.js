import test from "node:test";
import assert from "node:assert/strict";
import { buildOverpassQuery, distanceKm, sortByDistance } from "../src/pharmacy.js";

test("distanceKm calculates nearby coordinates", () => {
  const distance = distanceKm(
    { lat: 60.1699, lon: 24.9384 },
    { lat: 60.1709, lon: 24.9394 },
  );
  assert.ok(distance > 0 && distance < 0.2);
});

test("sortByDistance puts closest pharmacy first", () => {
  const origin = { lat: 60.1699, lon: 24.9384 };
  const pharmacies = [
    { lat: "60.1800", lon: "24.9500" },
    { lat: "60.1700", lon: "24.9385" },
  ];
  const sorted = sortByDistance(origin, pharmacies);
  assert.equal(sorted[0].lat, "60.1700");
});

test("buildOverpassQuery searches all pharmacy geometry types", () => {
  const query = buildOverpassQuery(60.1699, 24.9384, 5000);
  assert.match(query, /node\["amenity"="pharmacy"\]/);
  assert.match(query, /way\["amenity"="pharmacy"\]/);
  assert.match(query, /relation\["amenity"="pharmacy"\]/);
});
