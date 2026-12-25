import type { ExpoConfig } from "expo/config";

type Config = ExpoConfig & { mods?: { android?: { manifest?: unknown } } };

async function cleartextOf(url: string | undefined): Promise<unknown> {
  process.env.EXPO_PUBLIC_API_URL = url;
  let config!: Config;
  jest.isolateModules(() => {
    config = jest.requireActual<{ default: Config }>("../app.config").default;
  });
  const application = {
    $: { "android:name": ".MainApplication" } as Record<string, string>,
  };
  const mod = config.mods?.android?.manifest as
    ((input: unknown) => Promise<unknown>) | undefined;
  await mod?.({
    ...config,
    modResults: { manifest: { application: [application] } },
    modRequest: { nextMod: (result: unknown) => Promise.resolve(result) },
  });
  return application.$["android:usesCleartextTraffic"];
}

const before = process.env.EXPO_PUBLIC_API_URL as string | undefined;

afterAll(() => {
  process.env.EXPO_PUBLIC_API_URL = before;
});

it("T-MOB-S1140 allows Android cleartext only for an http API URL", async () => {
  expect(await cleartextOf("http://10.0.2.2:3001")).toBe("true");
  expect(await cleartextOf("https://api.miolos.app")).toBeUndefined();
  expect(await cleartextOf(undefined)).toBeUndefined();
});
