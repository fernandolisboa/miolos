import type { LifecycleEvent, Platform } from "@miolos/play/platform";

const EVENT_TYPES: Readonly<Record<LifecycleEvent, string>> = {
  visibility: "visibilitychange",
  focus: "focus",
  online: "online",
  hide: "pagehide",
  show: "pageshow",
};

function listenOn(
  target: EventTarget,
  type: string,
  listener: () => void,
): () => void {
  target.addEventListener(type, listener);
  return () => {
    target.removeEventListener(type, listener);
  };
}

export const webPlatform: Platform = {
  storage: {
    open: () => window.localStorage,
    onExternalChange: (listener) => listenOn(window, "storage", listener),
  },
  http: {
    baseUrl: () => process.env.NEXT_PUBLIC_API_URL,
    send: (url, request) => fetch(url, { ...request, credentials: "include" }),
  },
  lifecycle: {
    isVisible: () =>
      typeof document === "undefined" || document.visibilityState === "visible",
    isOnline: () => typeof navigator === "undefined" || navigator.onLine,
    listen: (event, listener) =>
      listenOn(
        event === "visibility" ? document : window,
        EVENT_TYPES[event],
        listener,
      ),
  },
  runtime: {
    randomSeed: () => {
      const buffer = new Uint32Array(1);
      crypto.getRandomValues(buffer);
      return buffer[0] ?? 0;
    },
  },
};
