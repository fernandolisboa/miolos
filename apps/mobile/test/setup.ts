// Reanimated's own mock boots the native module, which Jest does not have, and
// expo-router's testing library re-mocks the package through that same file.
function mockReanimated() {
  return {
    __esModule: true,
    default: {
      View: jest.requireActual<{ View: unknown }>("react-native").View,
    },
    cubicBezier: () => "settle",
    useReducedMotion: jest.fn(() => false),
  };
}

jest.mock("react-native-reanimated", () => mockReanimated());
jest.mock("react-native-reanimated/mock", () => mockReanimated());

jest.mock("expo-constants", () => ({
  __esModule: true,
  default: {
    ...jest.requireActual<{ default: object }>("expo-constants").default,
    expoConfig: jest.requireActual<{ default: object }>("../app.config")
      .default,
  },
}));
