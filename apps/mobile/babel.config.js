module.exports = (api) =>
  api.caller((caller) => caller?.name === "babel-jest")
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
                  "@miolos/games/colored-nonogram",
                  "@miolos/games/crossword",
                  "@miolos/games/nonogram",
                  "@miolos/games/queens",
                  "@miolos/games/sudoku",
                  "@miolos/games/sudoku-variants",
                ],
              },
            },
          ],
        ],
      };
