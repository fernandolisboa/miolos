import { APP_HEADER, parseAppHeader } from "@miolos/core";
import { Platform } from "react-native";

import config from "../app.config";
import { nativePlatform } from "../src/platform/native-platform";
import { changeAppState, controlAppState } from "./app-state";

jest.mock("expo-constants", () => ({
  __esModule: true,
  default: {
    ...jest.requireActual<{ default: object }>("expo-constants").default,
    expoConfig: jest.requireActual<{ default: object }>("../app.config")
      .default,
  },
}));

afterEach(() => {
  jest.restoreAllMocks();
});

describe("the native platform", () => {
  it.each(["ios", "android"] as const)(
    "T-MOB-S165 names a %s app on every request and sends no cookie",
    async (os) => {
      jest.replaceProperty(Platform, "OS", os);
      const fetchMock = jest
        .spyOn(global, "fetch")
        .mockResolvedValue({} as Response);

      await nativePlatform.http.send("https://api.example.test/a");
      await nativePlatform.http.send("https://api.example.test/b", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });

      const [get, post] = fetchMock.mock.calls.map((call) => call[1]);
      const header = `${os}/${config.version}`;
      expect(get).toEqual({
        headers: { [APP_HEADER]: header },
        credentials: "omit",
      });
      expect(post).toEqual({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          [APP_HEADER]: header,
        },
        body: "{}",
        credentials: "omit",
      });
      expect(parseAppHeader(header)).toEqual({
        platform: os,
        version: config.version,
      });
    },
  );

  it("T-MOB-S167 is visible only when active, and reports each change until unsubscribed", () => {
    const subscribe = controlAppState();
    const { lifecycle } = nativePlatform;
    const seen: boolean[] = [];
    const stop = lifecycle.listen("visibility", () => {
      seen.push(lifecycle.isVisible());
    });

    changeAppState("inactive");
    changeAppState("background");
    changeAppState("active");
    stop();
    changeAppState("background");

    expect(seen).toEqual([false, false, true]);
    expect(subscribe).toHaveBeenCalledTimes(1);
    lifecycle.listen("online", () => {})();
    expect(subscribe).toHaveBeenCalledTimes(1);
  });
});
