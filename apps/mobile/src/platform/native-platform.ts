import { APP_HEADER, formatAppHeader, type AppPlatform } from "@miolos/core";
import { platform, type Platform } from "@miolos/play/platform";
import Constants from "expo-constants";
import { AppState, Platform as Device } from "react-native";

export const appPlatform = (): AppPlatform =>
  Device.OS === "ios" ? "ios" : "android";

export const nativePlatform: Platform = {
  ...platform(),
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
      if (event !== "visibility") {
        return () => {};
      }
      const subscription = AppState.addEventListener("change", listener);
      return () => {
        subscription.remove();
      };
    },
  },
};
