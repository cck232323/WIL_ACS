const AUTH_WINDOW_ID_KEY = "__waggle_meet_auth_window_id";
const AUTH_OWNER_PREFIX = "__waggle_meet_auth_window_owner:";
const AUTH_STORAGE_PREFIX = "waggle-meet-auth";
const OWNER_TTL_MS = 10_000;
const OWNER_REFRESH_MS = 3_000;

type OwnerClaim = {
  instanceId: string;
  expiresAt: number;
};

declare global {
  interface Window {
    __waggleMeetAuthPageInstanceId?: string;
  }
}

const pageInstanceId = getPageInstanceId();

function createRandomId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function getPageInstanceId() {
  if (typeof window === "undefined") return createRandomId();

  window.__waggleMeetAuthPageInstanceId ??= createRandomId();
  return window.__waggleMeetAuthPageInstanceId;
}

function storageKeyForWindowId(windowId: string) {
  return `${AUTH_STORAGE_PREFIX}:${windowId}`;
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();

  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

function getSessionStorage(): Storage {
  if (typeof window === "undefined") return createMemoryStorage();

  try {
    const testKey = `${AUTH_STORAGE_PREFIX}:test`;
    window.sessionStorage.setItem(testKey, testKey);
    window.sessionStorage.removeItem(testKey);
    return window.sessionStorage;
  } catch {
    return createMemoryStorage();
  }
}

function isReloadNavigation() {
  if (typeof performance === "undefined") return false;

  const navigation = performance.getEntriesByType("navigation")[0] as
    | PerformanceNavigationTiming
    | undefined;

  return navigation?.type === "reload";
}

function ownerKeyForWindowId(windowId: string) {
  return `${AUTH_OWNER_PREFIX}${windowId}`;
}

function readOwnerClaim(windowId: string): OwnerClaim | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(ownerKeyForWindowId(windowId));
    if (!raw) return null;

    const claim = JSON.parse(raw) as Partial<OwnerClaim>;
    if (
      typeof claim.instanceId !== "string" ||
      typeof claim.expiresAt !== "number"
    ) {
      return null;
    }

    return {
      instanceId: claim.instanceId,
      expiresAt: claim.expiresAt,
    };
  } catch {
    return null;
  }
}

function hasActiveDifferentOwner(windowId: string) {
  const claim = readOwnerClaim(windowId);
  return Boolean(
    claim &&
      claim.instanceId !== pageInstanceId &&
      claim.expiresAt > Date.now()
  );
}

function removeSessionForWindowId(windowId: string) {
  if (typeof window === "undefined") return;

  try {
    const storageKey = storageKeyForWindowId(windowId);
    window.sessionStorage.removeItem(storageKey);
    window.sessionStorage.removeItem(`${storageKey}-code-verifier`);
    window.sessionStorage.removeItem(`${storageKey}-user`);
  } catch {
    // Ignore storage failures; the new storage key still isolates the session.
  }
}

function claimWindowId(windowId: string) {
  if (typeof window === "undefined") return;

  const writeClaim = () => {
    try {
      const claim: OwnerClaim = {
        instanceId: pageInstanceId,
        expiresAt: Date.now() + OWNER_TTL_MS,
      };

      window.localStorage.setItem(
        ownerKeyForWindowId(windowId),
        JSON.stringify(claim)
      );
    } catch {
      // localStorage is only used for duplicate-window detection.
    }
  };

  const releaseClaim = () => {
    try {
      const claim = readOwnerClaim(windowId);
      if (claim?.instanceId === pageInstanceId) {
        window.localStorage.removeItem(ownerKeyForWindowId(windowId));
      }
    } catch {
      // No-op.
    }
  };

  writeClaim();
  window.setInterval(writeClaim, OWNER_REFRESH_MS);
  window.addEventListener("pagehide", releaseClaim);
}

function getAuthWindowId() {
  if (typeof window === "undefined") return "server";

  try {
    const existingWindowId = window.sessionStorage.getItem(AUTH_WINDOW_ID_KEY);
    const shouldRotateWindowId = Boolean(
      existingWindowId &&
        !isReloadNavigation() &&
        hasActiveDifferentOwner(existingWindowId)
    );

    if (shouldRotateWindowId && existingWindowId) {
      removeSessionForWindowId(existingWindowId);
    }

    const windowId = shouldRotateWindowId
      ? createRandomId()
      : existingWindowId ?? createRandomId();

    window.sessionStorage.setItem(AUTH_WINDOW_ID_KEY, windowId);
    claimWindowId(windowId);

    return windowId;
  } catch {
    return createRandomId();
  }
}

export const supabaseAuthStorage: Storage = getSessionStorage();

export const supabaseAuthStorageKey = storageKeyForWindowId(getAuthWindowId());
