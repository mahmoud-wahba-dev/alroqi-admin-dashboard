import { PLACE_SEARCH_URL } from '../config/api.js';

const MAX_RESULTS = 6;
const TIMEOUT_MS = 8000;
const STREET_WORD = /(^|\s)(شارع|طريق|street|road|st|rd)(\s|$)/i;

function toPlace({ properties: p, geometry }) {
  const [lng, lat] = geometry.coordinates;
  const [west, north, east, south] = p.extent ?? [];
  const parts = [p.street, p.district, p.city ?? p.county, p.state];
  return {
    name: p.name,
    detail: [...new Set(parts)].filter((part) => part && part !== p.name).join('، '),
    lat,
    lng,
    bounds: p.extent ? [[south, west], [north, east]] : null,
    // Only a building or shop is a spot of its own. The middle of a city,
    // district, street or park is not where a building stands.
    exact: p.type === 'house',
    street: p.type === 'street',
  };
}

/**
 * Finds places in Saudi Arabia by name, in Arabic or English.
 *
 * Photon is a free public service over OpenStreetMap data. It does not go
 * through `utils/api.js`: the staff token must never reach another server.
 *
 * @returns {Promise<{ name: string, detail: string, lat: number, lng: number, bounds: number[][] | null, exact: boolean }[]>}
 */
export async function searchPlaces(query, signal) {
  const params = new URLSearchParams({
    q: query.replace(/^(حي|حى)\s+/, ''), // the map data names districts without it
    countrycode: 'SA',
    lang: 'default', // names as written locally, whatever the browser's language
    limit: 20,
  });
  const res = await fetch(`${PLACE_SEARCH_URL}?${params}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });
  if (!res.ok) throw new Error(`Place search failed (${res.status})`);
  const { features = [] } = await res.json();

  const places = features.filter((f) => f.properties.name).map(toPlace);
  // Many streets are named after cities and districts, and would hide them.
  if (!STREET_WORD.test(query)) places.sort((a, b) => a.street - b.street);

  // One long street comes back as many pieces with the same name and city.
  const unique = new Map();
  for (const place of places) {
    const key = `${place.name}|${place.detail}`;
    if (!unique.has(key)) unique.set(key, place);
  }
  return [...unique.values()].slice(0, MAX_RESULTS);
}
