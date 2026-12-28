function createSafeStorage(getStore: () => Storage) {
  return {
    get(key: string) {
      try {
        return getStore().getItem(key)
      } catch {
        // Storage can be blocked (private mode, sandboxed or cross-site iframe).
        return null
      }
    },
    set(key: string, value: string) {
      try {
        getStore().setItem(key, value)
      } catch {
        // Best-effort only: the preference just won't persist.
      }
    },
  }
}

export const safeLocalStorage = createSafeStorage(() => window.localStorage)
export const safeSessionStorage = createSafeStorage(() => window.sessionStorage)
