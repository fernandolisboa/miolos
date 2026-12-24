import { dailyBinairoResponseSchema } from "@miolos/core";
import { generateBinairo } from "@miolos/games/binairo";
import { FREE_PLAY_DATE } from "@miolos/play/free-play/catalog";
import { levelChoice } from "@miolos/play/free-play/choice";
import { useFreeBinairoBoard } from "@miolos/play/free-play/use-free-binairo-board";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { BinairoBoard, cellBox } from "../binairo/binairo-board";
import { DIGITS_HEIGHT, DigitButtons } from "../binairo/digit-buttons";
import { useBoardHaptics } from "../play/board-haptics";
import { BoardWell } from "../play/board-well";
import { PlayFrame } from "../play/play-frame";
import { summarise, watchFrames, type Summary } from "./perf";

function emptyPuzzle() {
  const { seed, size, givens, solution } = generateBinairo({
    seed: 1,
    weekday: 7,
  });
  const daily = dailyBinairoResponseSchema.parse({
    game: "binairo",
    date: FREE_PLAY_DATE,
    size,
    givens,
  });
  return { seed, daily, solution };
}

const CHOICES = [levelChoice("dificil", () => undefined)];

// The real frame and board, painting one cell each frame as a stroke does.
export function StrokeBench({
  onDone,
}: {
  readonly onDone: (result: {
    readonly commit: Summary;
    readonly frames: Summary;
  }) => void;
}) {
  const [puzzle] = useState(emptyPuzzle);
  const { state, controls, hint } = useFreeBinairoBoard(puzzle);
  useBoardHaptics(state);
  const { toggleMode, strokeStart, paintOver } = controls;
  const sent = useRef<number | null>(null);
  const [commits] = useState<number[]>(() => []);

  useLayoutEffect(() => {
    if (sent.current !== null) {
      commits.push(performance.now() - sent.current);
      sent.current = null;
    }
  }, [state.entries, commits]);

  useEffect(() => {
    const empty = puzzle.daily.givens.flatMap((given, i) =>
      given === null ? [i] : [],
    );
    const moves = ([1, 0] as const).flatMap((value) =>
      empty.map((index, at) => () => {
        if (at > 0) {
          paintOver(index);
          return;
        }
        toggleMode(value);
        strokeStart(index, "tap");
      }),
    );
    const stop = watchFrames();
    let next = 0;
    let frame = requestAnimationFrame(function step() {
      const move = moves[next++];
      if (move === undefined) {
        onDone({ commit: summarise(commits), frames: summarise(stop()) });
        return;
      }
      sent.current = performance.now();
      move();
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [puzzle, toggleMode, strokeStart, paintOver, commits, onDone]);

  return (
    <PlayFrame
      game="binairo"
      choices={CHOICES}
      state={{
        kind: "playing",
        readouts: {
          progress: "",
          hint,
          ...controls.edits,
        },
      }}
    >
      <BoardWell
        game="binairo"
        below={<DigitButtons paint={state.paint} onToggle={toggleMode} />}
        belowHeight={DIGITS_HEIGHT}
        cellBox={cellBox}
      >
        {(side) => (
          <BinairoBoard
            state={state}
            controls={controls}
            side={side}
            glowing={false}
          />
        )}
      </BoardWell>
    </PlayFrame>
  );
}
