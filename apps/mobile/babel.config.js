module.exports = (api) => {
  const jest = api.caller((caller) => caller?.name === "babel-jest");
  api.cache.using(() => jest);
  return jest
    ? { presets: ["babel-preset-expo"] }
    : {
        presets: [
          ["babel-preset-expo", { worklets: false, reanimated: false }],
        ],
        plugins: [
          [
            "react-native-worklets/plugin",
            {
              bundleMode: true,
              importForwarding: {
                moduleNames: [
                  "@miolos/games/binairo",
                  "@miolos/games/sudoku-variants",
                ],
              },
            },
          ],
        ],
      };
};
