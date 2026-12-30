import { useSyncExternalStore } from "react";

// Ajustes' sections each read the account once; this tells the others to read again.
let version = 0;
const listeners = new Set<() => void>();

export function announceAccountChange(): void {
  version += 1;
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function useAccountVersion(): number {
  return useSyncExternalStore(
    subscribe,
    () => version,
    () => 0,
  );
}
