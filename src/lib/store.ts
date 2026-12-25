"use client";

import { useSyncExternalStore } from "react";
import { initialState, parseState, type AppState } from "./state";

const KEY = "kumusta:v2";
let cache: AppState | null = null;
const listeners = new Set<() => void>();

function read(): AppState {
  if (cache) return cache;
  try {
    cache = parseState(window.localStorage.getItem(KEY));
  } catch {
    cache = initialState(); // storage blocked: keep working in memory
  }
  return cache;
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return;
    cache = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function update(fn: (s: AppState) => AppState) {
  cache = fn(read());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // storage full or blocked: the change stays for this visit
  }
  emit();
}

/** null while the page is loading, before browser storage can be read. */
export function useAppState(): AppState | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
