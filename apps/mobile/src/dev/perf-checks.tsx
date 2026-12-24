import { useCallback, useEffect, useState } from "react";
import { Modal, Text, View } from "react-native";

import { storageOpenMs } from "../platform/start-platform";
import { useTheme } from "../theme";
import { type } from "../ui/type";
import { devCopy } from "./copy";
import {
  FREEZE_LIMIT_MS,
  freezeCheck,
  timeSeeds,
  waitingRows,
  writeCost,
  type Summary,
} from "./perf";
import { StrokeBench } from "./stroke-bench";

// The order matters: nothing else may hold the thread while one of these runs.
export function PerfChecks() {
  const { palette } = useTheme();
  const [freeze, setFreeze] = useState<{ maxGap: number; ms: number } | null>(
    null,
  );
  const [lines, setLines] = useState<readonly string[]>([]);
  const [stage, setStage] = useState<"timing" | "stroke" | "done">("timing");

  useEffect(() => {
    let current = true;
    const say = (line: string) => {
      setLines((said) => [...said, line]);
    };
    const run = async () => {
      try {
        setFreeze(await freezeCheck());
      } catch (error) {
        say(devCopy.failedRun(String(error)));
      }
      for (const [name, generate] of waitingRows) {
        if (!current) {
          return;
        }
        say(devCopy.summary(name, await timeSeeds(generate)));
      }
      say(devCopy.storageOpen(Math.round(storageOpenMs())));
      say(devCopy.summary(devCopy.writes, writeCost()));
      setStage("stroke");
    };
    void run();
    return () => {
      current = false;
    };
  }, []);

  const stroked = useCallback(
    ({ commit, frames }: { commit: Summary; frames: Summary }) => {
      setLines((said) => [
        ...said,
        devCopy.summary(devCopy.commit, commit),
        devCopy.summary(devCopy.frames, frames),
      ]);
      setStage("done");
    },
    [],
  );

  const ink = { color: palette.ink };

  return (
    <View>
      {freeze === null ? null : (
        <View>
          <Text testID="freeze-result" style={[type.note, ink]}>
            {devCopy.freeze(freeze.maxGap, freeze.ms)}
          </Text>
          {freeze.maxGap <= FREEZE_LIMIT_MS ? (
            <Text testID="freeze-passed" style={[type.body, ink]}>
              {devCopy.freezePassed}
            </Text>
          ) : null}
        </View>
      )}
      {stage === "done" ? (
        <Text testID="perf-done" style={[type.body, ink]}>
          {devCopy.perfDone}
        </Text>
      ) : null}
      {lines.map((line) => (
        <Text key={line} style={[type.note, ink]}>
          {line}
        </Text>
      ))}
      {stage === "stroke" ? (
        <Modal visible>
          <StrokeBench onDone={stroked} />
        </Modal>
      ) : null}
    </View>
  );
}
