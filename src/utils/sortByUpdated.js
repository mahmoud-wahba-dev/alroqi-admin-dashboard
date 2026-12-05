/** Sort by `updated_at` (falls back to `created_at`). `direction`: "desc" | "asc". */
export function sortByUpdatedAt(rows, direction = "desc") {
  if (!Array.isArray(rows) || rows.length < 2) return rows ?? [];
  const factor = direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const ta = Date.parse(a?.updated_at || a?.created_at || 0) || 0;
    const tb = Date.parse(b?.updated_at || b?.created_at || 0) || 0;
    return (ta - tb) * factor;
  });
}

/** Query value for APIs that support DRF-style ordering. */
export function orderingParam(direction = "desc") {
  return direction === "asc" ? "updated_at" : "-updated_at";
}
