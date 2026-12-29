import { useEffect, useState } from "react";

const EMPTY = { data: null, error: null };

/**
 * Loads one record with `load(arg)`; nothing is loaded while `arg` is empty.
 * Only the answer for the current `arg` is ever returned. `load` must be the
 * same function on every render, so define it outside the component.
 */
export function useRecord(load, arg) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(EMPTY);

  useEffect(() => {
    if (!arg) return;
    let cancelled = false;
    const finish = (outcome) => {
      if (!cancelled) setResult({ ...EMPTY, ...outcome, arg, attempt });
    };
    load(arg).then((data) => finish({ data }), (error) => finish({ error }));
    return () => { cancelled = true; };
  }, [load, arg, attempt]);

  const done = result.arg === arg && result.attempt === attempt;
  const { data, error } = done ? result : EMPTY;
  return { data, error, loading: Boolean(arg) && !done, retry: () => setAttempt((n) => n + 1) };
}

/** Related records arrive as an id, or as an object that has one. */
export const idOf = (value) => (value && typeof value === "object" ? value.id : value) ?? null;
