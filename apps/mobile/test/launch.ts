import * as Haptics from "expo-haptics";
import Storage from "expo-sqlite/kv-store";
import * as SecureStore from "expo-secure-store";

import { controlAppState } from "./app-state";
import { API_URL } from "./api";

const mockReact = jest.requireActual<object>("react");
const mockNative = jest.requireActual<object>("react-native");

const load = <T extends object>(path: string) => jest.requireActual<T>(path);

export function launch() {
  jest.resetModules();
  jest.doMock("react", () => mockReact);
  jest.doMock("react-native", () => mockNative);
  jest.doMock("expo-secure-store", () => SecureStore);
  // Loaded afresh, an Expo module puts its own fetch back over the fake API.
  jest.doMock("expo-haptics", () => Haptics);
  controlAppState();
  process.env.EXPO_PUBLIC_API_URL = API_URL;
  load<typeof import("../src/platform/start-platform")>(
    "../src/platform/start-platform",
  ).startPlatform();
  return {
    ...load<typeof import("@miolos/play/platform")>(
      "@miolos/play/platform",
    ).platform(),
    ...load<typeof import("../src/day/known-day")>("../src/day/known-day"),
    ...load<typeof import("../src/daily/daily-puzzle")>(
      "../src/daily/daily-puzzle",
    ),
    ...load<typeof import("../src/streak/streak")>("../src/streak/streak"),
    ...load<typeof import("@miolos/play/play/sync")>("@miolos/play/play/sync"),
    ...load<typeof import("@miolos/play/play/day-state")>(
      "@miolos/play/play/day-state",
    ),
    ...load<typeof import("@miolos/play/play/play-record")>(
      "@miolos/play/play/play-record",
    ),
  };
}

export async function install() {
  Storage.clearSync();
  await SecureStore.deleteItemAsync("miolos.session.api.example.test");
  return launch();
}
