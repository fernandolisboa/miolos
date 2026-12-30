"use client";

import {
  boardKey,
  type FreePhase,
} from "@miolos/play/free-play/use-free-generation";
import { memo, useLayoutEffect, useState, type ReactNode } from "react";

// A board hook needs a puzzle and cannot be called conditionally, so it runs in
// a component that renders nothing and hands the board up; see ADR-0199.
export function boardHost<P, B>(useBoard: (puzzle: P) => B) {
  type Seeded = P & { readonly seed: number };
  interface Hosted {
    readonly puzzle: Seeded;
    readonly board: B;
  }

  const Host = memo(function Host({
    puzzle,
    publish,
  }: {
    readonly puzzle: Seeded;
    readonly publish: (hosted: Hosted) => void;
  }) {
    const board = useBoard(puzzle);
    useLayoutEffect(() => {
      publish({ puzzle, board });
    });
    return null;
  });

  return function useHostedBoard(phase: FreePhase<Seeded>): {
    readonly current: Hosted | null;
    readonly host: ReactNode;
  } {
    const [published, setPublished] = useState<Hosted | null>(null);
    if (phase.kind !== "ready") {
      if (published !== null) setPublished(null);
      return { current: null, host: null };
    }
    return {
      current: published?.puzzle === phase.puzzle ? published : null,
      host: (
        <Host
          key={boardKey(phase)}
          puzzle={phase.puzzle}
          publish={setPublished}
        />
      ),
    };
  };
}
