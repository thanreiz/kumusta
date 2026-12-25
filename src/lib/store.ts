"use client";

import { useSyncExternalStore } from "react";
import { initialState, parseState, type AppState } from "./state";

const KEY = "kumusta:v2";
let cache: AppState | null = null;
const listeners = new Set<() => void>();

export function getState(): AppState {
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

export function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) cache = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function update(fn: (s: AppState) => AppState) {
  cache = fn(getState());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // storage full or blocked: the change stays for this visit
  }
  emit();
}

/** null while the page is loading, before browser storage can be read. */
export function useAppState(): AppState | null {
  return useSyncExternalStore(subscribe, getState, () => null);
}

/** Values that could not be written, so blocked storage still works for this visit. */
const memory = new Map<string, string | null>();

export function getStored(key: string): string | null {
  if (memory.has(key)) return memory.get(key) ?? null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** `quiet` skips listeners, for a first write that only makes sense together with the next. */
export function setStored(key: string, value: string | null, quiet = false) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
  if (!quiet) emit();
}

/** undefined while the page is loading, null when nothing is saved. */
export function useStored(key: string): string | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => getStored(key),
    () => undefined,
  );
}
