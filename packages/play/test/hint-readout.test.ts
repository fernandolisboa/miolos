import { expect, it } from "vitest";

import { hintReadout } from "../src/play/hint-readout";

it("T-PLAY-S1331: gives the hint button its count, its words, its cell and its press", () => {
  const revealHint = () => undefined;
  const hint = { used: 2, lastIndex: 7, reason: "single", spotlight: [7] };
  expect(
    hintReadout(hint, "Só cabe um 9 aqui.", { hintReady: false, revealHint }),
  ).toEqual({
    used: 2,
    explain: "Só cabe um 9 aqui.",
    cell: 7,
    ready: false,
    onReveal: revealHint,
  });
});
