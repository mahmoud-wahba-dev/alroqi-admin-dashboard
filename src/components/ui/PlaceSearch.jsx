import { useEffect, useId, useRef, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { searchPlaces } from "../../services/placeSearchService.js";
import { isLink, isShortMapLink, parseLocation, toPoint } from "../../utils/coordinates.js";

const MIN_LENGTH = 3;
const TYPING_PAUSE_MS = 400;

const MESSAGES = {
  none: "لا توجد نتائج. جرّب اسماً آخر، أو الصق رابط المكان من خرائط جوجل.",
  error: "البحث غير متاح الآن. حدد النقطة على الخريطة، أو الصق رابط المكان من خرائط جوجل.",
  shortLink: "لا يمكن قراءة الرابط المختصر هنا. افتحه في المتصفح، ثم انسخ الرابط الكامل من شريط العنوان.",
  badLink: "لا يوجد موقع في هذا الرابط. افتح المكان نفسه في خرائط جوجل، ثم انسخ الرابط من شريط العنوان.",
};

/** The point written in `text` (coordinates or a map link) as a place, or null. */
function readPoint(text) {
  const values = parseLocation(text);
  if (!values) return null;
  const { lat, lng } = toPoint(values);
  return { name: isLink(text) ? "موقع الرابط" : "الإحداثيات", detail: `\u2066${lat}, ${lng}\u2069`, lat, lng, bounds: null, exact: true };
}

/** Search box for the map: a place name, a Google Maps link, or coordinates. */
export default function PlaceSearch({ onPick }) {
  const id = useId();
  const timerRef = useRef(0);
  const requestRef = useRef(null); // AbortController of the running search
  const cacheRef = useRef(new Map());
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const expanded = open && places.length > 0;

  function cancel() {
    clearTimeout(timerRef.current);
    requestRef.current?.abort();
  }

  useEffect(() => cancel, []);

  function show(found, text = "") {
    setLoading(false);
    setPlaces(found);
    setActive(-1);
    setOpen(true);
    setMessage(text);
  }

  async function search(text) {
    const controller = new AbortController();
    requestRef.current = controller;
    try {
      const found = await searchPlaces(text, controller.signal);
      if (controller.signal.aborted) return;
      cacheRef.current.set(text, found);
      show(found, found.length ? "" : MESSAGES.none);
    } catch {
      if (!controller.signal.aborted) show([], MESSAGES.error);
    }
  }

  function handleChange(e) {
    setQuery(e.target.value);
    cancel();
    const text = e.target.value.trim();
    const point = readPoint(text);
    if (point) return show([point]);
    if (isLink(text)) return show([], isShortMapLink(text) ? MESSAGES.shortLink : MESSAGES.badLink);
    if (text.length < MIN_LENGTH) return show([]);
    const known = cacheRef.current.get(text);
    if (known) return show(known, known.length ? "" : MESSAGES.none);
    setLoading(true);
    setMessage("");
    timerRef.current = setTimeout(() => search(text), TYPING_PAUSE_MS);
  }

  function pick(place, text = place.name) {
    cancel();
    setQuery(text);
    setLoading(false);
    setMessage("");
    setOpen(false);
    setActive(-1);
    onPick(place);
  }

  function handlePaste(e) {
    const text = e.clipboardData.getData("text").trim();
    const point = readPoint(text);
    if (!point) return; // a name or an unreadable link: paste as usual
    e.preventDefault();
    setPlaces([]);
    pick(point, text);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") {
      e.preventDefault(); // never submits the form around it
      if (expanded && !loading) pick(places[Math.max(active, 0)]);
    } else if (e.key === "Escape" && expanded) {
      e.preventDefault(); // closes the list, not the dialog
      setOpen(false);
      setActive(-1);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && places.length > 0) {
      e.preventDefault();
      setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      const next = active < 0 && step < 0 ? places.length - 1 : (active + step + places.length) % places.length;
      setActive(next);
      document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: "nearest" });
    }
  }

  return (
    <div>
      <label className="label mb-1" htmlFor={`${id}-input`}>ابحث عن مكان في السعودية</label>
      <div className="relative">
        <div className="input input-bordered flex w-full items-center gap-2">
          <Search size={16} className="shrink-0 text-base-content/60" aria-hidden="true" />
          <input id={`${id}-input`} type="text" className="min-w-0 grow" dir="auto" autoComplete="off" enterKeyHint="search"
            placeholder="اسم المكان، أو رابط خرائط جوجل"
            role="combobox" aria-autocomplete="list" aria-expanded={expanded} aria-controls={`${id}-list`}
            aria-activedescendant={expanded && active >= 0 ? `${id}-${active}` : undefined}
            aria-describedby={`${id}-message`}
            value={query} onChange={handleChange} onPaste={handlePaste} onKeyDown={handleKeyDown}
            onClick={() => setOpen(true)} onBlur={() => setOpen(false)} />
          {loading && <span className="loading loading-spinner loading-xs shrink-0" aria-hidden="true" />}
        </div>
        <ul id={`${id}-list`} role="listbox" aria-label="نتائج البحث" hidden={!expanded}
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded-box border border-base-300 bg-base-100 shadow-lg">
          {places.map((place, index) => (
            // Keeping the focus in the box stops its blur from closing the list first.
            <li key={`${place.name}|${place.detail}`} id={`${id}-${index}`} role="option" aria-selected={index === active}
              className={`flex cursor-pointer items-start gap-2 border-b border-base-200 px-3 py-2.5 last:border-0 hover:bg-base-200 ${index === active ? "bg-base-200" : ""}`}
              onMouseDown={(e) => e.preventDefault()} onClick={() => pick(place)}>
              <MapPin size={16} className="mt-0.5 shrink-0 text-base-content/60" aria-hidden="true" />
              <span className="min-w-0">
                <bdi className="block text-sm font-medium">{place.name}</bdi>
                {place.detail && <span className="block text-xs text-base-content/70">{place.detail}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p id={`${id}-message`} role="status" className="mt-1 text-xs text-base-content/70 empty:hidden">
        {message || (expanded && <span className="sr-only">عدد النتائج: {places.length}</span>)}
      </p>
    </div>
  );
}
