"use client";

import { useCallback, useSyncExternalStore } from "react";

const FAV_KEY = "fospa_favorites_v1";
const FAV_EVENT = "fospa-favorites-change";
const EMPTY: string[] = [];

let cachedRaw: string | null = null;
let cachedIds: string[] = EMPTY;

function readSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(FAV_KEY);
    if (raw === cachedRaw) return cachedIds;
    cachedRaw = raw;
    if (!raw) {
      cachedIds = EMPTY;
      return cachedIds;
    }
    const parsed = JSON.parse(raw);
    cachedIds = Array.isArray(parsed) ? parsed : EMPTY;
    return cachedIds;
  } catch {
    return EMPTY;
  }
}

function writeSnapshot(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(ids);
    cachedRaw = raw;
    cachedIds = ids;
    window.localStorage.setItem(FAV_KEY, raw);
    window.dispatchEvent(new Event(FAV_EVENT));
  } catch {
    // ignore storage errors
  }
}

function subscribe(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(FAV_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(FAV_EVENT, cb);
  };
}

export function useFavorites() {
  const favoriteIds = useSyncExternalStore(subscribe, readSnapshot, () => EMPTY);

  const isFavorite = useCallback(
    (productId: string) => favoriteIds.includes(productId),
    [favoriteIds]
  );

  const toggleFavorite = useCallback((productId: string) => {
    const current = readSnapshot();
    const next = current.includes(productId)
      ? current.filter((id) => id !== productId)
      : [...current, productId];
    writeSnapshot(next);
  }, []);

  return {
    favoriteIds,
    count: favoriteIds.length,
    isFavorite,
    toggleFavorite,
  };
}
