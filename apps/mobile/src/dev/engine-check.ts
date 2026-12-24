import { goldenChecks, type GoldenCheck } from "@miolos/games/golden";

import { intlChecks } from "./intl-checks";

export const engineChecks: readonly GoldenCheck[] = [
  ...goldenChecks,
  ...intlChecks,
];

export function runCheck({ name, expected, run }: GoldenCheck) {
  const start = Date.now();
  let got: string;
  try {
    got = run();
  } catch (error) {
    got = String(error);
  }
  return { name, expected, got, ok: got === expected, ms: Date.now() - start };
}

export type CheckResult = ReturnType<typeof runCheck>;
