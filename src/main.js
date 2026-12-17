import "./style.css";
import { buildOverpassQuery, sortByDistance } from "./pharmacy.js";

const form = document.querySelector("#search-form");
const input = document.querySelector("#location-input");
const locationButton = document.querySelector("#use-location");
const status = document.querySelector("#status");
const results = document.querySelector("#results");

function setStatus(message) {
  status.textContent = message;
}

async function geocode(query) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  const response = await fetch(url, {
    headers: { "Accept-Language": document.documentElement.lang || "en" },
  });
  if (!response.ok) throw new Error("Location search failed");
  const places = await response.json();
  if (!places.length) throw new Error("No matching location found");
  return { lat: Number(places[0].lat), lon: Number(places[0].lon) };
}

async function findPharmacies(origin) {
  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: buildOverpassQuery(origin.lat, origin.lon) }),
  });
  if (!response.ok) throw new Error("Pharmacy search failed");
  const data = await response.json();
  return data.elements
    .map((element) => ({
      lat: element.lat ?? element.center?.lat,
      lon: element.lon ?? element.center?.lon,
      name: element.tags?.name || "Unnamed pharmacy",
      address: [
        element.tags?.["addr:street"],
        element.tags?.["addr:housenumber"],
      ].filter(Boolean).join(" "),
      phone: element.tags?.phone || element.tags?.["contact:phone"],
      website: element.tags?.website || element.tags?.["contact:website"],
    }))
    .filter((pharmacy) => Number.isFinite(pharmacy.lat) && Number.isFinite(pharmacy.lon));
}

function render(items) {
  results.replaceChildren();
  if (!items.length) {
    const li = document.createElement("li");
    li.textContent = "No pharmacies found within 5 km.";
    results.append(li);
    return;
  }

  for (const pharmacy of items.slice(0, 12)) {
    const li = document.createElement("li");
    const title = document.createElement("h2");
    title.textContent = pharmacy.name;
    const meta = document.createElement("p");
    meta.textContent = `${pharmacy.distanceKm < 1
      ? `${Math.round(pharmacy.distanceKm * 1000)} m`
      : `${pharmacy.distanceKm.toFixed(1)} km`}${pharmacy.address ? ` · ${pharmacy.address}` : ""}`;
    li.append(title, meta);

    if (pharmacy.phone) {
      const phone = document.createElement("a");
      phone.href = `tel:${pharmacy.phone}`;
      phone.textContent = pharmacy.phone;
      li.append(phone);
    }
    results.append(li);
  }
}

async function showNearest(origin) {
  setStatus("Finding nearby pharmacies...");
  try {
    const pharmacies = await findPharmacies(origin);
    render(sortByDistance(origin, pharmacies));
    setStatus(`${pharmacies.length} pharmacies found.`);
  } catch (error) {
    setStatus(error.message);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!input.value.trim()) return;
  setStatus("Searching...");
  try {
    await showNearest(await geocode(input.value.trim()));
  } catch (error) {
    setStatus(error.message);
  }
});

locationButton.addEventListener("click", () => {
  if (!navigator.geolocation) {
    setStatus("Geolocation is not supported by this browser.");
    return;
  }
  setStatus("Getting your location...");
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => showNearest({ lat: coords.latitude, lon: coords.longitude }),
    () => setStatus("Location access was denied. Search by address instead."),
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 },
  );
});
