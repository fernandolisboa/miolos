function devScreens(dev: boolean, env?: string): boolean {
  let value = false;
  jest.isolateModules(() => {
    jest.replaceProperty(
      globalThis as unknown as { __DEV__: boolean },
      "__DEV__",
      dev,
    );
    jest.replaceProperty(process, "env", {
      ...process.env,
      EXPO_PUBLIC_DEV_SCREENS: env,
    });
    value =
      jest.requireActual<typeof import("../src/dev/flags")>("../src/dev/flags")
        .flags.devScreens;
  });
  jest.restoreAllMocks();
  return value;
}

describe("development screens flag", () => {
  it.each([
    ["off in a store build", false, undefined, false],
    ["off for any other value", false, "0", false],
    ["on in a bundle built for the checks", false, "1", true],
    ["on in development", true, undefined, true],
  ])("T-MOB-S22 is %s", (_name, dev, env, expected) => {
    expect(devScreens(dev, env)).toBe(expected);
  });
});
