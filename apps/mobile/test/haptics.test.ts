import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

import config from "../app.config";
import { feel } from "../src/play/haptics";

jest.mock("expo-haptics", () => ({
  ...jest.requireActual<object>("expo-haptics"),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
}));

const calls = () => ({
  android: jest.mocked(Haptics.performAndroidHapticsAsync).mock.calls.flat(),
  selection: jest.mocked(Haptics.selectionAsync).mock.calls.length,
  notification: jest.mocked(Haptics.notificationAsync).mock.calls.flat(),
});

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("haptics", () => {
  it("T-MOB-S268 uses Android's view haptics, which need no permission", () => {
    jest.replaceProperty(Platform, "OS", "android");

    feel("tick");
    feel("wrong");
    feel("won");

    expect(calls()).toEqual({
      android: ["clock-tick", "long-press", "long-press"],
      selection: 0,
      notification: [],
    });
    expect(config.android?.blockedPermissions).toContain(
      "android.permission.VIBRATE",
    );
  });

  it("T-MOB-S268b uses the selection and notification feedback on iOS", () => {
    jest.replaceProperty(Platform, "OS", "ios");

    feel("tick");
    feel("wrong");
    feel("won");

    expect(calls()).toEqual({
      android: [],
      selection: 1,
      notification: ["error", "success"],
    });
  });

  it("T-MOB-S268c stays quiet when the device refuses", async () => {
    jest.replaceProperty(Platform, "OS", "ios");
    const refused = jest
      .mocked(Haptics.selectionAsync)
      .mockRejectedValueOnce(new Error("unavailable"));

    feel("tick");
    await Promise.resolve();

    expect(refused).toHaveBeenCalledTimes(1);
  });
});
