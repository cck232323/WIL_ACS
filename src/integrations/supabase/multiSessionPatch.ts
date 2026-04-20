/**
 * Multi-session storage + BroadcastChannel patch for Supabase auth.
 *
 * Goals:
 * 1. Each tab/window has its own isolated Supabase session (no cross-tab override).
 * 2. Block Supabase's internal BroadcastChannel cross-tab auth sync.
 * 3. Detect duplicated sessionStorage (Ctrl+Click / duplicate tab) and rebuild tabId.
 * 4. Intercept ALL `sb-*` keys (not only `-auth-token`), covering PKCE verifiers etc.
 *
 * MUST run BEFORE the Supabase client module is imported.
 */
export function installMultiSessionStorage() {
  if (typeof window === "undefined") return;
  if ((window as any).__multiSessionStorageInstalled) return;
  (window as any).__multiSessionStorageInstalled = true;

  const genId = () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  let tabId = sessionStorage.getItem("__tab_id");
  if (!tabId) {
    tabId = genId();
    sessionStorage.setItem("__tab_id", tabId);
  }
  let prefix = `tab-${tabId}-`;

  const isSupabaseKey = (k: string) =>
    typeof k === "string" && k.startsWith("sb-");

  const original = window.localStorage;

  const wrapped: Storage = {
    getItem(key: string) {
      if (isSupabaseKey(key)) return sessionStorage.getItem(prefix + key);
      return original.getItem(key);
    },
    setItem(key: string, value: string) {
      if (isSupabaseKey(key)) {
        sessionStorage.setItem(prefix + key, value);
        return;
      }
      original.setItem(key, value);
    },
    removeItem(key: string) {
      if (isSupabaseKey(key)) {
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
    // eslint-disable-next-line no-console
    console.warn("[multiSessionPatch] Could not patch localStorage:", err);
  }

  // ---- Patch BroadcastChannel: isolate any Supabase channel per-tab ----
  try {
    if (typeof window.BroadcastChannel === "function") {
      const OriginalBC = window.BroadcastChannel;
      const PatchedBC = function (name: string) {
        const isSb =
          typeof name === "string" &&
          (name.startsWith("sb-") ||
            name.includes("supabase") ||
            name.includes("auth-token"));
        const finalName = isSb ? `${name}__tab_${tabId}` : name;
        return new OriginalBC(finalName);
      } as unknown as typeof BroadcastChannel;
      PatchedBC.prototype = OriginalBC.prototype;
      (window as any).BroadcastChannel = PatchedBC;
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("[multiSessionPatch] Could not patch BroadcastChannel:", err);
  }

  // ---- Detect duplicated tabId (Ctrl+Click / duplicate tab clones sessionStorage) ----
  try {
    const claimChannel = new OriginalBCRef("__tab_id_claim");
    let conflictDetected = false;

    const onMsg = (e: MessageEvent) => {
      const data = e.data;
      if (!data || typeof data !== "object") return;
      // Another tab asks: "is this tabId mine?" — respond if it matches ours
      if (data.type === "claim" && data.tabId === tabId && data.from !== tabId) {
        claimChannel.postMessage({ type: "claim_ack", tabId, from: tabId });
      }
      // We get an ack for our own tabId from a different sender → conflict
      if (
        data.type === "claim_ack" &&
        data.tabId === tabId &&
        data.from !== tabId
      ) {
        conflictDetected = true;
      }
    };
    claimChannel.addEventListener("message", onMsg);

    // Announce ourselves
    claimChannel.postMessage({ type: "claim", tabId, from: tabId });

    setTimeout(() => {
      if (!conflictDetected) return;
      // Clear sb-* entries written under the old (shared) prefix in sessionStorage
      const oldPrefix = prefix;
      const keysToRemove: string[] = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith(oldPrefix) && k.slice(oldPrefix.length).startsWith("sb-")) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => sessionStorage.removeItem(k));

      // Rebuild tabId for this tab
      const newId = genId();
      sessionStorage.setItem("__tab_id", newId);
      tabId = newId;
      prefix = `tab-${newId}-`;
      // eslint-disable-next-line no-console
      console.info(
        "[multiSessionPatch] Detected duplicated tab — rebuilt tabId, this tab is now signed out."
      );
      // Force the app to pick up the now-empty session
      try {
        window.dispatchEvent(new Event("storage"));
      } catch {
        /* noop */
      }
    }, 200);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("[multiSessionPatch] Tab conflict detection unavailable:", err);
  }

  // ---- Patch navigator.locks: isolate Supabase auth refresh locks per-tab ----
  try {
    const nav: any = typeof navigator !== "undefined" ? navigator : null;
    if (nav && nav.locks && typeof nav.locks.request === "function") {
      const origRequest = nav.locks.request.bind(nav.locks);
      nav.locks.request = (name: string, ...rest: any[]) => {
        const isSbLock =
          typeof name === "string" &&
          (name.startsWith("sb-") ||
            name.startsWith("lock:sb-") ||
            name.includes("auth-token") ||
            name.includes("supabase"));
        const finalName = isSbLock ? `${name}__tab_${tabId}` : name;
        return origRequest(finalName, ...rest);
      };
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("[multiSessionPatch] Could not patch navigator.locks:", err);
  }
}

// Hold a reference to the ORIGINAL BroadcastChannel for our internal claim channel,
// so our handshake doesn't get name-mangled by the patched version above.
const OriginalBCRef: typeof BroadcastChannel =
  typeof window !== "undefined" && typeof window.BroadcastChannel === "function"
    ? window.BroadcastChannel
    : (class {
        constructor() {}
        postMessage() {}
        close() {}
        addEventListener() {}
        removeEventListener() {}
        onmessage: any = null;
        onmessageerror: any = null;
        name = "";
        dispatchEvent() {
          return false;
        }
      } as any);
