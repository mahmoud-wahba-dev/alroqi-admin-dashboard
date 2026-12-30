import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed } from "lucide-react";
import { parseLocation, toPoint } from "../../utils/coordinates.js";
import PlaceSearch from "./PlaceSearch.jsx";

const RIYADH = [24.7136, 46.6753];
const CITY_ZOOM = 11;
const STREET_ZOOM = 16;
const AREA_ZOOM = 14;

// Leaflet's own marker is an image file whose path breaks in a Vite build.
const PIN = L.divIcon({
  className: "",
  iconSize: [32, 40],
  iconAnchor: [16, 39],
  html: `<svg viewBox="0 0 32 40" width="32" height="40" class="fill-primary stroke-secondary drop-shadow-md" stroke-width="2" aria-hidden="true">
    <path d="M16 38.5C16 38.5 30 24.5 30 15.5a14 14 0 1 0-28 0C2 24.5 16 38.5 16 38.5Z"/><circle cx="16" cy="15.5" r="5" class="fill-white"/></svg>`,
});

const FIELDS = [
  { key: "latitude", label: "خط العرض (Latitude)", example: "24.713552" },
  { key: "longitude", label: "خط الطول (Longitude)", example: "46.675296" },
];

/** A Leaflet point as form values, with the 6 decimals the API keeps. */
function toValues(latlng) {
  const { lat, lng } = latlng.wrap();
  return { latitude: lat.toFixed(6), longitude: lng.toFixed(6) };
}

const keyOf = ({ latitude, longitude }) => `${latitude},${longitude}`;

/**
 * Picks a point on a map: search for a place, click, drag the pin, type or paste
 * the coordinates, or use the device's location. The form owns the values, as text. Load it with
 * lazy(): the map library is heavy.
 */
export default function LocationPicker({ latitude, longitude, onChange, errors = {} }) {
  const id = useId();
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  // The last point that is already in view: the starting one, or one set on the map.
  const placedRef = useRef(keyOf({ latitude, longitude }));
  const locateRef = useRef(0); // a newer choice cancels a pending "my location"
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState("");
  const [notice, setNotice] = useState(""); // what the last search did

  const point = toPoint({ latitude, longitude });
  const lat = point?.lat;
  const lng = point?.lng;
  const [start] = useState(point); // a saved building opens on its own point

  function reset() {
    locateRef.current += 1;
    setLocating(false);
    setLocateError("");
    setNotice("");
  }

  function change(values) {
    reset();
    onChange(values);
  }

  const placeOnMap = useEffectEvent((latlng) => {
    const values = toValues(latlng);
    placedRef.current = keyOf(values);
    change(values);
  });

  useEffect(() => {
    const container = containerRef.current;
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const map = L.map(container, {
      center: start ?? RIYADH,
      zoom: start ? STREET_ZOOM : CITY_ZOOM,
      zoomControl: false,
      zoomAnimation: animate,
      fadeAnimation: animate,
      inertia: animate,
    });
    L.control.zoom({ zoomInTitle: "تكبير", zoomOutTitle: "تصغير" }).addTo(map);
    map.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    }).addTo(map);
    map.on("click", (e) => placeOnMap(e.latlng));
    mapRef.current = map;

    // The dialog may still be opening, or the screen may turn.
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container);
    return () => {
      locateRef.current += 1;
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [start]);

  // Keeps the pin on the form's values.
  useEffect(() => {
    const map = mapRef.current;
    if (lat === undefined) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    } else {
      const marker = L.marker([lat, lng], { icon: PIN, draggable: true, autoPan: true, keyboard: false });
      marker.on("dragend", () => placeOnMap(marker.getLatLng()));
      markerRef.current = marker.addTo(map);
    }
    // A point set on the map is already in view. For one that was typed, pasted
    // or located, go there once the typing pauses.
    if (placedRef.current === keyOf({ latitude, longitude })) return;
    const timer = setTimeout(() => map.setView([lat, lng], Math.max(map.getZoom(), STREET_ZOOM)), 300);
    return () => clearTimeout(timer);
  }, [lat, lng, latitude, longitude]);

  function handlePaste(e) {
    const values = parseLocation(e.clipboardData.getData("text"));
    if (!values) return; // a single number: paste as usual
    e.preventDefault();
    change(values);
  }

  function handlePick(place) {
    const map = mapRef.current;
    const center = [place.lat, place.lng];
    if (place.exact) {
      const values = toValues(L.latLng(center));
      placedRef.current = keyOf(values);
      change(values);
      map.setView(center, Math.max(map.getZoom(), STREET_ZOOM));
      setNotice(`وُضع الدبوس على «${place.name}». اسحبه إذا احتاج إلى ضبط.`);
      return;
    }
    // An area is only shown: its middle is not the building.
    reset();
    if (place.bounds) map.fitBounds(place.bounds, { maxZoom: STREET_ZOOM });
    else map.setView(center, AREA_ZOOM);
    setNotice(`تعرض الخريطة الآن «${place.name}». انقر على مكان العمارة بالضبط.`);
  }

  function locate() {
    if (!navigator.geolocation) {
      setLocateError("المتصفح لا يدعم تحديد الموقع.");
      return;
    }
    const request = ++locateRef.current;
    setLocating(true);
    setLocateError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request === locateRef.current) change(toValues(L.latLng(coords.latitude, coords.longitude)));
      },
      (err) => {
        if (request !== locateRef.current) return;
        setLocating(false);
        setLocateError(err.code === err.PERMISSION_DENIED
          ? "لم يُسمح بالوصول إلى موقعك. اسمح به من إعدادات المتصفح، أو حدد النقطة على الخريطة."
          : "تعذر تحديد موقعك. حدد النقطة على الخريطة.");
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <div className="space-y-2">
      <PlaceSearch onPick={handlePick} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${id}-hint`} className="text-xs text-base-content/70">
          انقر على الخريطة لتحديد النقطة، ثم اسحب الدبوس لضبطها.
        </p>
        <button type="button" className="btn btn-sm btn-outline whitespace-nowrap" onClick={locate} disabled={locating}>
          {locating ? <span className="loading loading-spinner loading-xs" /> : <LocateFixed size={15} aria-hidden="true" />}
          موقعي الحالي
        </button>
      </div>
      <p role="status" className="text-xs text-(--ink-danger) empty:hidden">{locateError}</p>
      <p role="status" className="text-sm font-medium empty:hidden">{notice}</p>

      {/* Leaflet positions its layers from the left, so the map itself is LTR.
          `isolate` keeps its z-indexes inside. */}
      <div ref={containerRef} dir="ltr" role="group" aria-label="خريطة اختيار موقع العمارة" aria-describedby={`${id}-hint`}
        className="isolate h-64 w-full rounded-box border border-base-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-72" />

      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(({ key, label, example }) => (
          <div key={key}>
            <label className="label mb-1" htmlFor={`${id}-${key}`}>{label}</label>
            <input id={`${id}-${key}`} name={key} className="input input-bordered w-full tabular-nums" dir="ltr"
              inputMode="decimal" autoComplete="off" placeholder={example} aria-required="true"
              value={key === "latitude" ? latitude : longitude}
              onChange={(e) => change({ latitude, longitude, [key]: e.target.value })}
              onPaste={handlePaste}
              aria-invalid={Boolean(errors[key])}
              aria-describedby={errors[key] ? `${id}-${key}-error` : `${id}-paste`} />
            {errors[key] && <p id={`${id}-${key}-error`} className="mt-1 text-xs text-(--ink-danger)">{errors[key]}</p>}
          </div>
        ))}
      </div>
      <p id={`${id}-paste`} className="text-xs text-base-content/70">
        يمكنك لصق رابط خرائط جوجل أو الإحداثيات معاً في أي من الحقلين، مثل <bdi dir="ltr">24.7136, 46.6753</bdi>
      </p>
    </div>
  );
}
