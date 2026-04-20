/**
 * Multi-session storage patch for Supabase auth.
 *
 * Replaces window.localStorage's behavior for Supabase auth-token keys
 * (anything matching `sb-*-auth-token`) so that each browser tab has its
 * own isolated session stored in sessionStorage under a per-tab prefix.
 *
 * This allows logging into multiple accounts in parallel across tabs
 * without them overwriting each other.
 *
 * MUST be called BEFORE the Supabase client module is imported.
 */
export function installMultiSessionStorage() {
  if (typeof window === "undefined") return;
  // Guard against double-install
  if ((window as any).__multiSessionStorageInstalled) return;
  (window as any).__multiSessionStorageInstalled = true;

  let tabId = sessionStorage.getItem("__tab_id");
  if (!tabId) {
    tabId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    sessionStorage.setItem("__tab_id", tabId);
  }
  const prefix = `tab-${tabId}-`;

  const isAuthKey = (k: string) =>
    typeof k === "string" && k.startsWith("sb-") && k.includes("-auth-token");

  const original = window.localStorage;

  const wrapped: Storage = {
    getItem(key: string) {
      if (isAuthKey(key)) {
        return sessionStorage.getItem(prefix + key);
      }
      return original.getItem(key);
    },
    setItem(key: string, value: string) {
      if (isAuthKey(key)) {
        sessionStorage.setItem(prefix + key, value);
        return;
      }
      original.setItem(key, value);
    },
    removeItem(key: string) {
      if (isAuthKey(key)) {
        sessionStorage.removeItem(prefix + key);
        return;
      }
      original.removeItem(key);
    },
    clear() {
      original.clear();
    },
    key(index: number) {
      return original.key(index);
    },
    get length() {
      return original.length;
    },
  };

  try {
    Object.defineProperty(window, "localStorage", {
      value: wrapped,
      configurable: true,
    });
  } catch (err) {
    // If we can't redefine localStorage, fail silently — users will fall back
    // to default single-session behavior.
    // eslint-disable-next-line no-console
    console.warn("[multiSessionPatch] Could not patch localStorage:", err);
  }
}
