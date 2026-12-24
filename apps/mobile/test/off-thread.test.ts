import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

import { generateBinairo } from "@miolos/games/binairo";
import { generateCrossword } from "@miolos/games/crossword";
import { createWorkletRuntime } from "react-native-worklets";

import {
  generateBinairoOffThread,
  generateCrosswordOffThread,
} from "../src/free-play/off-thread";

const { transformSync } = createRequire(require.resolve("babel-preset-expo"))(
  "@babel/core",
) as {
  transformSync: (source: string, options: object) => { readonly code: string };
};

const enginesIn = (code: string) =>
  [...code.matchAll(/^import (?!type\b)[^;]*"(@miolos\/[^"]+)";/gm)].map(
    ([, engine]) => engine,
  );

test("T-MOB-S286: the worker imports every engine off-thread.ts names, instead of being sent it", () => {
  const filename = join(__dirname, "../src/free-play/off-thread.ts");
  const source = readFileSync(filename, "utf8");

  const { code } = transformSync(source, {
    filename,
    configFile: join(__dirname, "../babel.config.js"),
    caller: { name: "metro", platform: "android" },
  });
  const worklets = [
    ...code.matchAll(/"react-native-worklets\/(\.worklets\/\d+\.js)"/g),
  ].map(([, file]) =>
    readFileSync(
      join(require.resolve("react-native-worklets/package.json"), "..", file!),
      "utf8",
    ),
  );

  expect(enginesIn(source)).not.toEqual([]);
  expect(worklets.flatMap(enginesIn).sort()).toEqual(enginesIn(source).sort());
});

test("T-MOB-S286a: the worker answers with the engine's puzzle, and starts once", async () => {
  const options = { seed: 479, weekday: 7 } as const;

  expect(await generateBinairoOffThread(options)).toEqual(
    generateBinairo(options),
  );
  await generateBinairoOffThread(options);

  expect(createWorkletRuntime).toHaveBeenCalledTimes(1);
});

test("T-MOB-S814: a Cruzadinha comes from the worker with the same seed and size", async () => {
  expect(await generateCrosswordOffThread(486, 7)).toEqual(
    generateCrossword(486, 7),
  );
});
