import { installPlatform, platform, type KeyValueStore } from "../src/platform";

export function memoryStore(): {
  readonly entries: Map<string, string>;
  readonly store: KeyValueStore;
} {
  const entries = new Map<string, string>();
  return {
    entries,
    store: {
      get length() {
        return entries.size;
      },
      key: (index) => [...entries.keys()][index] ?? null,
      getItem: (key) => entries.get(key) ?? null,
      setItem: (key, value) => {
        entries.set(key, value);
      },
      removeItem: (key) => {
        entries.delete(key);
      },
    },
  };
}

export function installMemoryStorage({
  entries,
  store,
}: ReturnType<typeof memoryStore>): void {
  entries.clear();
  installPlatform({
    ...platform(),
    storage: { open: () => store, onExternalChange: () => () => {} },
  });
}
