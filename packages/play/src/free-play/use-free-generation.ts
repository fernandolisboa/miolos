"use client";

import { useCallback, useEffect, useState } from "react";

import { pickSeed, type FreePlayLevel } from "./catalog";

export type FreePhase<TPuzzle> =
  | { readonly kind: "generating" }
  | { readonly kind: "failed" }
  | { readonly kind: "ready"; readonly run: number; readonly puzzle: TPuzzle };

export function boardKey({
  puzzle,
  run,
}: {
  readonly puzzle: { readonly seed: number };
  readonly run: number;
}): string {
  return `${String(puzzle.seed)}:${String(run)}`;
}

type Engine = (...args: never[]) => unknown;

export type OffThread<TEngine extends Engine> = (
  ...args: Parameters<TEngine>
) => ReturnType<TEngine> | Promise<ReturnType<TEngine>>;

export interface FreeGame<
  TEngine extends Engine,
  TPuzzle,
  TInput = FreePlayLevel,
> {
  readonly generate: OffThread<TEngine>;
  readonly build: (
    generate: OffThread<TEngine>,
    draw: () => number,
    input: TInput,
  ) => Promise<TPuzzle>;
}

export interface FreeGenerationDeps<TEngine extends Engine> {
  readonly pickSeed?: () => number;
  readonly generate?: OffThread<TEngine>;
}

export interface FreeGeneration<TPuzzle> {
  readonly phase: FreePhase<TPuzzle>;
  readonly regenerate: () => void;
}

export function useFreeGeneration<TInput, TEngine extends Engine, TPuzzle>(
  input: TInput,
  game: FreeGame<TEngine, TPuzzle, TInput>,
  deps?: FreeGenerationDeps<TEngine>,
): FreeGeneration<TPuzzle> {
  const [{ build, generate: defaultGenerate }] = useState(game);
  const [run, setRun] = useState(0);
  const [settled, setSettled] = useState<{
    readonly input: TInput;
    readonly run: number;
    readonly phase: FreePhase<TPuzzle>;
  } | null>(null);
  const draw = deps?.pickSeed ?? pickSeed;
  const generate = deps?.generate ?? defaultGenerate;

  useEffect(() => {
    let current = true;
    const settle = (phase: FreePhase<TPuzzle>) => {
      if (current) {
        setSettled({ input, run, phase });
      }
    };
    const generatePuzzle = async () => {
      try {
        const puzzle = await build(generate, draw, input);
        settle({ kind: "ready", run, puzzle });
      } catch {
        settle({ kind: "failed" });
      }
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    // see ADR-0111
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(() => void generatePuzzle(), 0);
    });
    return () => {
      current = false;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [input, run, build, generate, draw]);

  const regenerate = useCallback(() => {
    setRun((current) => current + 1);
  }, []);

  const phase: FreePhase<TPuzzle> =
    settled !== null && settled.input === input && settled.run === run
      ? settled.phase
      : { kind: "generating" };

  return { phase, regenerate };
}
