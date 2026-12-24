import { generateBinairo } from "@miolos/games/binairo";
import {
  createWorkletRuntime,
  runOnRuntimeAsync,
  type WorkletRuntime,
} from "react-native-worklets";

let runtime: WorkletRuntime | undefined;

function worker(): WorkletRuntime {
  runtime ??= createWorkletRuntime({
    name: "miolos-generate",
    enableEventLoop: false,
  });
  return runtime;
}

export function generateBinairoOffThread(
  options: Parameters<typeof generateBinairo>[0],
) {
  return runOnRuntimeAsync(
    worker(),
    (input: typeof options) => {
      "worklet";
      return generateBinairo(input);
    },
    options,
  );
}
