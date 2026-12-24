import type { KeyValueStore } from "@miolos/play/platform";
import Storage from "expo-sqlite/kv-store";

// `readSettings` reads on every React snapshot. One process writes, so a read
// stays true until this store changes it; a throw leaves the cache alone.
const cache = new Map<string, string | null>();

const store: KeyValueStore = {
  get length() {
    return Storage.getLengthSync();
  },
  key: (index) => Storage.getKeyByIndexSync(index),
  getItem: (key) => {
    let value = cache.get(key);
    if (value === undefined) {
      value = Storage.getItemSync(key);
      cache.set(key, value);
    }
    return value;
  },
  setItem: (key, value) => {
    Storage.setItemSync(key, value);
    cache.set(key, value);
  },
  removeItem: (key) => {
    Storage.removeItemSync(key);
    cache.set(key, null);
  },
};

export const openStorage = (): KeyValueStore => store;
