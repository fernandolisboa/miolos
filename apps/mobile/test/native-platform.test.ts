import { APP_HEADER, parseAppHeader } from "@miolos/core";
import { Platform } from "react-native";

import config from "../app.config";
import { nativePlatform } from "../src/platform/native-platform";
import { reply } from "./api";
import { changeAppState, controlAppState } from "./app-state";

afterEach(() => {
  jest.restoreAllMocks();
});

describe("the native platform", () => {
  it.each(["ios", "android"] as const)(
    "T-MOB-S165 names a %s app on every request, sends no cookie and follows no redirect",
    async (os) => {
      jest.replaceProperty(Platform, "OS", os);
      const fetchMock = jest
        .spyOn(global, "fetch")
        .mockImplementation(() => reply(200, {}));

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
        redirect: "error",
        signal: expect.any(AbortSignal) as AbortSignal,
      });
      expect(post).toEqual({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          [APP_HEADER]: header,
        },
        body: "{}",
        credentials: "omit",
        redirect: "error",
        signal: expect.any(AbortSignal) as AbortSignal,
      });
      expect(parseAppHeader(header)).toEqual({
        platform: os,
        version: config.version,
      });
    },
  );

  it("T-MOB-S167 is online until a request fails, is visible only when active, and reports each change until unsubscribed", () => {
    const subscribe = controlAppState();
    const { lifecycle } = nativePlatform;
    expect(lifecycle.isOnline()).toBe(true);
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

  it("T-MOB-S266 draws uint32 seeds that differ", () => {
    const seeds = Array.from({ length: 50 }, () =>
      nativePlatform.runtime.randomSeed(),
    );

    for (const seed of seeds) {
      expect(seed).toBe(seed >>> 0);
    }
    expect(new Set(seeds).size).toBe(seeds.length);

    jest.spyOn(Math, "random").mockReturnValue(1 - 2 ** -53);
    expect(nativePlatform.runtime.randomSeed()).toBe(0xffffffff);
  });

  it("T-MOB-S267 hides on background and shows on the return to active", () => {
    controlAppState();
    const { lifecycle } = nativePlatform;
    const seen: string[] = [];
    const stops = (["hide", "show"] as const).map((event) =>
      lifecycle.listen(event, () => seen.push(event)),
    );

    changeAppState("inactive");
    expect(seen).toEqual([]);
    changeAppState("background");
    changeAppState("active");
    expect(seen).toEqual(["hide", "show"]);

    stops.forEach((stop) => stop());
    changeAppState("background");
    changeAppState("active");
    expect(seen).toEqual(["hide", "show"]);
  });
});
