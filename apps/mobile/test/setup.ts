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

jest.mock("expo-router", () => ({
  router: { dismissTo: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useIsFocused: jest.fn(() => true),
}));

jest.mock("expo-constants", () => ({
  __esModule: true,
  default: {
    ...jest.requireActual<{ default: object }>("expo-constants").default,
    expoConfig: jest.requireActual<{ default: object }>("../app.config")
      .default,
  },
}));

const mockDisk = new Map<string, string>();
const mockKeychain = new Map<string, string>();

jest.mock("expo-sqlite/kv-store", () => ({
  __esModule: true,
  default: {
    getItemSync: (key: string) => mockDisk.get(key) ?? null,
    setItemSync: (key: string, value: string) => void mockDisk.set(key, value),
    removeItemSync: (key: string) => mockDisk.delete(key),
    clearSync: () => {
      mockDisk.clear();
    },
    getLengthSync: () => mockDisk.size,
    getKeyByIndexSync: (index: number) => [...mockDisk.keys()][index] ?? null,
  },
}));

jest.mock("expo-secure-store", () => ({
  __esModule: true,
  AFTER_FIRST_UNLOCK: 0,
  getItemAsync: (key: string) => Promise.resolve(mockKeychain.get(key) ?? null),
  setItemAsync: (key: string, value: string) => {
    mockKeychain.set(key, value);
    return Promise.resolve();
  },
  deleteItemAsync: (key: string) => {
    mockKeychain.delete(key);
    return Promise.resolve();
  },
}));
