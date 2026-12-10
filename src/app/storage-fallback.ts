/**
 * Some browsers block localStorage and sessionStorage (private windows, sandboxed
 * previews), and then reading `window.localStorage` throws. The app reads them in
 * many places, so where they are blocked this swaps in an in-memory stand-in:
 * nothing breaks, and the data lasts until the page reloads. Import first.
 */
type StorageName = 'localStorage' | 'sessionStorage';

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    key: (index) => [...data.keys()][index] ?? null,
    getItem: (key) => (data.has(key) ? (data.get(key) as string) : null),
    setItem: (key, value) => void data.set(key, String(value)),
    removeItem: (key) => void data.delete(key),
    clear: () => data.clear(),
  };
}

function ensure(name: StorageName) {
  try {
    const storage = window[name];
    storage.setItem('__storage_test__', '1');
    storage.removeItem('__storage_test__');
  } catch {
    try {
      Object.defineProperty(window, name, { value: memoryStorage(), configurable: true });
    } catch {
      // Nothing more we can do; the app's own try/catch blocks take over.
    }
  }
}

ensure('localStorage');
ensure('sessionStorage');
