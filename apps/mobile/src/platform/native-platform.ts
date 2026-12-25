import type { LifecycleEvent, Platform } from "@miolos/play/platform";
import type { AppStateStatus } from "react-native";

import { isVisible, onAppState } from "./app-state";
import { isOnline, onOnline } from "./network";
import { apiUrl } from "./request";
import { sendWithSession } from "./session";
import { openStorage } from "./storage";

const reports: Partial<
  Record<LifecycleEvent, (state: AppStateStatus) => boolean>
> = {
  visibility: () => true,
  hide: (state) => state === "background",
  show: (state) => state === "active",
};

export const nativePlatform: Platform = {
  storage: { open: openStorage, onExternalChange: () => () => {} },
  http: { baseUrl: apiUrl, send: sendWithSession },
  lifecycle: {
    isVisible,
    isOnline,
    listen: (event, listener) => {
      if (event === "online") {
        return onOnline(listener);
      }
      const wanted = reports[event];
      return wanted === undefined ? () => {} : onAppState(wanted, listener);
    },
  },
  runtime: {
    randomSeed: () => (Math.random() * 2 ** 32) >>> 0,
  },
};
