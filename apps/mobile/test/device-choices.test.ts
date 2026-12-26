import Storage from "expo-sqlite/kv-store";

import { fakeApi, reply } from "./api";
import { changeAppState } from "./app-state";
import { install, launch } from "./launch";

jest.mock("expo-haptics", () => ({
  ...jest.requireActual<object>("expo-haptics"),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
}));

const choices = () =>
  jest.requireActual<typeof import("../src/settings/device-choices")>(
    "../src/settings/device-choices",
  );
const buzzes = () => {
  const { selectionAsync, performAndroidHapticsAsync } =
    jest.requireMock<typeof import("expo-haptics")>("expo-haptics");
  return (
    jest.mocked(selectionAsync).mock.calls.length +
    jest.mocked(performAndroidHapticsAsync).mock.calls.length
  );
};
const inForce = () =>
  jest
    .requireActual<typeof import("../src/theme")>("../src/theme")
    .getThemeChoice();
const tick = () => {
  jest
    .requireActual<typeof import("../src/play/haptics")>("../src/play/haptics")
    .feel("tick");
};

beforeEach(() => {
  Storage.clearSync();
  jest.clearAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("device choices", () => {
  it("T-MOB-S1480 applies the stored theme and vibration when the app starts", () => {
    Storage.setItemSync("miolos-theme", "dark");
    Storage.setItemSync("miolos-haptics", "off");
    launch();

    expect(inForce()).toBe("dark");
    tick();
    expect(buzzes()).toBe(0);
  });

  it("T-MOB-S1481 follows the system and vibrates when nothing readable is stored", () => {
    Storage.setItemSync("miolos-theme", "sepia");
    Storage.setItemSync("miolos-haptics", "maybe");
    launch();

    expect(inForce()).toBe("system");
    expect(choices().readThemeChoice()).toBe("system");
    expect(choices().readHaptics()).toBe(true);
    tick();
    expect(buzzes()).toBe(1);
  });

  it("T-MOB-S1482 keeps a chosen theme under the site's key, and drops the key for the system's", () => {
    launch();

    choices().chooseTheme("light");
    expect(inForce()).toBe("light");
    expect(Storage.getItemSync("miolos-theme")).toBe("light");
    choices().chooseTheme("system");
    expect(Storage.getItemSync("miolos-theme")).toBeNull();
    expect(inForce()).toBe("system");
  });

  it("T-MOB-S1483 stays quiet once vibration is off, through a relaunch, until it is on again", () => {
    launch();
    choices().chooseHaptics(false);
    tick();
    expect(buzzes()).toBe(0);

    launch();
    expect(choices().readHaptics()).toBe(false);
    choices().chooseHaptics(true);
    tick();
    expect(buzzes()).toBe(1);
  });
});

describe("settings sync at the start", () => {
  const STATE = "/account/game-settings/state";
  const settle = () => jest.advanceTimersByTimeAsync(0);
  const api = () => fakeApi({ [STATE]: () => reply(200, { settings: null }) });

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("T-MOB-S1484 asks nothing about settings while sync is off", async () => {
    const calls = api();
    await install();
    changeAppState("background");
    changeAppState("active");
    await settle();

    expect(calls.to(STATE)).toEqual([]);
  });

  it("T-MOB-S1485 reads the account's copy at the start and again on each return", async () => {
    const calls = api();
    await install();
    Storage.setItemSync("miolos-settings-sync", '{"on":true,"pending":false}');
    launch();
    await settle();
    expect(calls.to(STATE)).toHaveLength(1);

    changeAppState("background");
    changeAppState("active");
    await settle();
    expect(calls.to(STATE)).toHaveLength(2);
  });
});
