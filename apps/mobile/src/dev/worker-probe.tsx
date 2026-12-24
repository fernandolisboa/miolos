import { generateBinairo } from "@miolos/games/binairo";
import { generateCrossword } from "@miolos/games/crossword";
import { generateQueens } from "@miolos/games/queens";
import { generateSudokuVariant } from "@miolos/games/sudoku-variants";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { createWorkletRuntime, runOnRuntimeAsync } from "react-native-worklets";

import { useTheme } from "../theme";
import { type } from "../ui/type";

const pause = () => new Promise((resolve) => setTimeout(resolve, 30));
const seedOf = (at: number) => Math.imul(at + 1, 2654435761) >>> 0;

function summary(name: string, times: number[]) {
  const sorted = [...times].sort((a, b) => a - b);
  const at = (share: number) =>
    Math.round(sorted[Math.ceil(share * sorted.length) - 1] ?? -1);
  return `${name}: ${at(0.5)} / ${at(0.95)} / ${at(1)} n=${sorted.length}`;
}

async function timed(
  name: string,
  cap: number,
  run: (seed: number) => unknown,
) {
  const times: number[] = [];
  const start = performance.now();
  for (let at = 0; at < 200 && performance.now() - start < cap; at += 1) {
    const before = performance.now();
    await run(seedOf(at));
    times.push(performance.now() - before);
    if (at % 5 === 0) await pause();
  }
  return summary(name, times);
}

async function probe(say: (line: string) => void) {
  const runtime = createWorkletRuntime({
    name: "miolos-generate",
    enableEventLoop: false,
  });
  const binairo = (seed: number) =>
    runOnRuntimeAsync(
      runtime,
      (value: number) => {
        "worklet";
        return generateBinairo({ seed: value, weekday: 7 });
      },
      seed,
    );
  const sudoku = (seed: number) =>
    runOnRuntimeAsync(
      runtime,
      (value: number) => {
        "worklet";
        return generateSudokuVariant({
          seed: value,
          weekday: 7,
          variant: "classic",
        });
      },
      seed,
    );

  let same = 0;
  for (let at = 0; at < 10; at += 1) {
    const here = JSON.stringify(
      generateBinairo({ seed: seedOf(at), weekday: 7 }),
    );
    same += JSON.stringify(await binairo(seedOf(at))) === here ? 1 : 0;
  }
  say(`worker igual ao JS: ${same} de 10`);

  const gaps: number[] = [];
  let last = performance.now();
  let watching = true;
  const watch = () => {
    const now = performance.now();
    gaps.push(now - last);
    last = now;
    if (watching) requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);
  say(await timed("worker sudoku dificil", 20000, sudoku));
  say(summary("gap rAF durante sudoku", gaps));
  gaps.length = 0;
  last = performance.now();
  say(await timed("worker binairo dificil", 10000, binairo));
  say(summary("gap rAF durante binairo", gaps));
  watching = false;

  for (const weekday of [1, 4, 7] as const) {
    say(
      await timed(`JS binairo ${weekday}`, 8000, (seed) =>
        generateBinairo({ seed, weekday }),
      ),
    );
  }
  say(
    await timed("JS sudoku 4", 10000, (seed) =>
      generateSudokuVariant({ seed, weekday: 4, variant: "classic" }),
    ),
  );
  say(
    await timed("JS sudoku 7", 20000, (seed) =>
      generateSudokuVariant({ seed, weekday: 7, variant: "classic" }),
    ),
  );
  say(
    await timed("JS rainhas 7", 10000, (seed) =>
      generateQueens({ seed, weekday: 7 }),
    ),
  );
  for (const size of [5, 7] as const) {
    say(
      await timed(`JS cruzadinha ${size}`, 15000, (seed) =>
        generateCrossword(seed, size),
      ),
    );
  }
}

export function WorkerProbe() {
  const { palette } = useTheme();
  const [lines, setLines] = useState<readonly string[]>([]);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const say = (line: string) => {
      console.log(`PROBE ${line}`);
      setLines((before) => [...before, line]);
    };
    void probe(say)
      .catch((error: unknown) => {
        say(`FALHOU: ${String(error)}`);
      })
      .then(() => {
        setDone(true);
      });
  }, []);
  const ink = { color: palette.ink };
  return (
    <View>
      <Text style={[type.cardTitle, ink]}>ms: p50 / p95 / max</Text>
      {lines.map((line) => (
        <Text key={line} style={[type.note, ink]}>
          {line}
        </Text>
      ))}
      {done ? (
        <Text testID="probe-done" style={[type.note, ink]}>
          fim
        </Text>
      ) : null}
    </View>
  );
}
