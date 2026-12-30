import { useEffect, useState } from "react";

const FULL_SETTLE_MS = 1000;

export function useFullButWrong(
  waiting: boolean,
  entries: readonly unknown[],
): boolean {
  const [settled, setSettled] = useState<readonly unknown[] | null>(null);

  useEffect(() => {
    if (!waiting) {
      return;
    }
    const timeout = setTimeout(() => {
      setSettled(entries);
    }, FULL_SETTLE_MS);
    return () => {
      clearTimeout(timeout);
      // Undo puts this same array back, and it must wait its second again.
      setSettled(null);
    };
  }, [waiting, entries]);

  return waiting && settled === entries;
}
