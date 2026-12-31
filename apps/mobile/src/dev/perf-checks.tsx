import { useCallback, useEffect, useState } from "react";
import { Modal, View } from "react-native";

import { storageOpenMs } from "../platform/start-platform";
import { useTheme } from "../theme";
import { type } from "../ui/type";
import { devCopy } from "./copy";
import { dayReadCost } from "./day-read";
import {
  freezeCheck,
  timeSeeds,
  waitingRows,
  writeCost,
  type Freeze,
  type Summary,
} from "./perf";
import { StrokeBench } from "./stroke-bench";
import { Text } from "../ui/text";

// The order matters: nothing else may hold the thread while one of these runs.
export function PerfChecks() {
  const { palette } = useTheme();
  const [freezes, setFreezes] = useState<readonly Freeze[]>([]);
  const [lines, setLines] = useState<readonly string[]>([]);
  const [stage, setStage] = useState<"timing" | "stroke" | "done">("timing");

  useEffect(() => {
    let current = true;
    const say = (line: string) => {
      setLines((said) => [...said, line]);
    };
    const run = async () => {
      try {
        setFreezes(await freezeCheck());
      } catch (error) {
        say(devCopy.failedRun(String(error)));
      }
      for (const [name, generate, budgetMs] of waitingRows) {
        if (!current) {
          return;
        }
        say(
          devCopy.summary(name, await timeSeeds(generate, undefined, budgetMs)),
        );
      }
      say(devCopy.storageOpen(Math.round(storageOpenMs())));
      say(devCopy.summary(devCopy.writes, writeCost()));
      say(devCopy.summary(devCopy.dayRead, dayReadCost()));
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
      {freezes.length === 0 ? null : (
        <View>
          {freezes.map((freeze) => (
            <Text key={freeze.name} style={[type.note, ink]}>
              {devCopy.freeze(freeze)}
            </Text>
          ))}
          {freezes.every(({ passed }) => passed) ? (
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
