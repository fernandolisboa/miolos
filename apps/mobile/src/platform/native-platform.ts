import { APP_HEADER, formatAppHeader, type AppPlatform } from "@miolos/core";
import type { LifecycleEvent, Platform } from "@miolos/play/platform";
import Constants from "expo-constants";
import {
  AppState,
  Platform as Device,
  type AppStateStatus,
} from "react-native";

import { openStorage } from "./storage";

export const appPlatform = (): AppPlatform =>
  Device.OS === "ios" ? "ios" : "android";

const reports: Partial<
  Record<LifecycleEvent, (state: AppStateStatus) => boolean>
> = {
  visibility: () => true,
  hide: (state) => state === "background",
  show: (state) => state === "active",
};

export const nativePlatform: Platform = {
  storage: { open: openStorage, onExternalChange: () => () => {} },
  http: {
    // Expo inlines only this literal expression.
    baseUrl: () => process.env.EXPO_PUBLIC_API_URL as string | undefined,
    send: (url, request) =>
      fetch(url, {
        ...request,
        headers: {
          ...request?.headers,
          [APP_HEADER]: formatAppHeader({
            platform: appPlatform(),
            version: Constants.expoConfig?.version ?? "",
          }),
        },
        // Expo's fetch sends cookies unless told not to.
        credentials: "omit",
      }),
  },
  lifecycle: {
    isVisible: () => AppState.currentState === "active",
    isOnline: () => true,
    listen: (event, listener) => {
      const wanted = reports[event];
      if (wanted === undefined) {
        return () => {};
      }
      const subscription = AppState.addEventListener("change", (state) => {
        if (wanted(state)) {
          listener();
        }
      });
      return () => {
        subscription.remove();
      };
    },
  },
  runtime: {
    randomSeed: () => (Math.random() * 2 ** 32) >>> 0,
  },
};
