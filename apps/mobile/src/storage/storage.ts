/** Synchronous key-value storage. React Native has no `localStorage`, so it is injected. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function createMemoryStorage(): KeyValueStorage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

/** Browser storage on web, otherwise memory (lost when the app closes). */
let current: KeyValueStorage =
  (globalThis as { localStorage?: KeyValueStorage }).localStorage ?? createMemoryStorage();

export const getStorage = (): KeyValueStorage => current;
export const setStorage = (storage: KeyValueStorage): void => {
  current = storage;
};
