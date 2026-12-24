import "react-native-gesture-handler/jestSetup";

// Reanimated's own mock boots the native module, which Jest does not have, and
// expo-router's testing library re-mocks the package through that same file.
function mockReanimated() {
  const { Text, View } = jest.requireActual<{
    Text: unknown;
    View: unknown;
  }>("react-native");
  return {
    __esModule: true,
    default: {
      View,
      Text,
      createAnimatedComponent: <T>(component: T) => component,
    },
    isSharedValue: () => false,
    cubicBezier: () => "settle",
    useReducedMotion: jest.fn(() => false),
  };
}

jest.mock("react-native-reanimated", () => mockReanimated());
jest.mock("react-native-reanimated/mock", () => mockReanimated());

jest.mock("react-native-worklets", () => ({
  createWorkletRuntime: jest.fn(() => ({})),
  runOnRuntimeAsync: jest.fn(
    <A extends unknown[], T>(
      _runtime: unknown,
      worklet: (...args: A) => T,
      ...args: A
    ) =>
      new Promise<T>((resolve) => {
        resolve(worklet(...args));
      }),
  ),
}));

jest.mock(
  "react-native-safe-area-context",
  () =>
    jest.requireActual<{ default: object }>(
      "react-native-safe-area-context/jest/mock",
    ).default,
);

jest.mock("expo-router", () => ({ router: { dismissTo: jest.fn() } }));

jest.mock("expo-constants", () => ({
  __esModule: true,
  default: {
    ...jest.requireActual<{ default: object }>("expo-constants").default,
    expoConfig: jest.requireActual<{ default: object }>("../app.config")
      .default,
  },
}));

jest.mock("expo-sqlite/kv-store", () => {
  const items = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItemSync: (key: string) => items.get(key) ?? null,
      setItemSync: (key: string, value: string) => void items.set(key, value),
      removeItemSync: (key: string) => items.delete(key),
      getLengthSync: () => items.size,
      getKeyByIndexSync: (index: number) => [...items.keys()][index] ?? null,
    },
  };
});
