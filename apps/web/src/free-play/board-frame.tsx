import type { FreeGeneration } from "@miolos/play/free-play/use-free-generation";
import type { ComponentProps, ReactNode } from "react";

import { EndingStage } from "../play/ending-stage";
import type { PlayChromeReadouts } from "../play/screen-chrome";
import { FreePlayChrome } from "./chrome";
import { FreePlayErrorCard } from "./error-card";

// `readouts` is null while there is no board: generating, or failed.
export function FreeBoardFrame({
  generation: { phase, regenerate },
  readouts,
  over,
  ending,
  skeleton,
  children,
  ...chrome
}: Omit<ComponentProps<typeof FreePlayChrome>, "state" | "clock"> & {
  readonly generation: FreeGeneration<unknown>;
  readonly readouts: PlayChromeReadouts | null;
  readonly over: boolean;
  readonly ending: () => ReactNode;
  readonly skeleton: ReactNode;
}) {
  return (
    <EndingStage over={over} won ending={ending}>
      <FreePlayChrome
        {...chrome}
        state={
          readouts === null
            ? { kind: phase.kind === "failed" ? "error" : "generating" }
            : { kind: "playing", readouts }
        }
      >
        {readouts !== null ? (
          children
        ) : phase.kind === "failed" ? (
          <FreePlayErrorCard onRetry={regenerate} />
        ) : (
          skeleton
        )}
      </FreePlayChrome>
    </EndingStage>
  );
}
