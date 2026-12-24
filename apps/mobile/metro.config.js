const path = require("node:path");

const { getDefaultConfig } = require("expo/metro-config");
const {
  getBundleModeMetroConfig,
} = require("react-native-worklets/bundleMode");

const config = getBundleModeMetroConfig(getDefaultConfig(__dirname));

// Babel also writes files into this folder, so a cached transform is only good
// while they exist. The cache lives with them, and a reinstall removes both.
const generated = path.join(
  path.dirname(require.resolve("react-native-worklets/package.json")),
  ".worklets",
);
config.cacheStores = ({ FileStore }) => [
  new FileStore({ root: path.join(generated, "metro-cache") }),
];

module.exports = config;
