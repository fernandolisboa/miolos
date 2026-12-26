import { platform } from "@miolos/play/platform";
import { useIsFocused } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import type { ArchiveAnswer } from "./archive-read";

// Reads while `wanted`, and again when the network returns or `again` is called.
export function useArchiveAnswer<T>(
  read: () => Promise<ArchiveAnswer<T>>,
  wanted: (last: ArchiveAnswer<T> | undefined) => boolean,
) {
  const [answer, setAnswer] = useState<ArchiveAnswer<T>>();
  const [turn, setTurn] = useState(0);
  const reading = wanted(answer);
  const again = useCallback(() => {
    setTurn((count) => count + 1);
  }, []);

  useEffect(() => platform().lifecycle.listen("online", again), [again]);

  useEffect(() => {
    if (!reading) {
      return;
    }
    let current = true;
    void read().then((next) => {
      if (current) {
        setAnswer((last) =>
          next.kind === "failed" && last !== undefined && last.kind !== "failed"
            ? last
            : next,
        );
      }
    });
    return () => {
      current = false;
    };
  }, [read, reading, turn]);

  return {
    answer,
    again,
    retry: () => {
      setAnswer(undefined);
      again();
    },
  };
}

export function useArchiveRead<T>(read: () => Promise<ArchiveAnswer<T>>) {
  const focused = useIsFocused();
  const latest = useArchiveAnswer(read, () => focused);
  const { again } = latest;
  useEffect(() => platform().lifecycle.listen("show", again), [again]);
  return latest;
}
