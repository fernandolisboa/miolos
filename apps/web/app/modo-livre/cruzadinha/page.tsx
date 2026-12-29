import type { Metadata } from "next";

import { CrosswordFreeScreen } from "../../../src/free-play/crossword-free-screen";
import { freePlayMetadata } from "../../../src/free-play/metadata";

export const metadata: Metadata = freePlayMetadata("crossword");

export default function FreePlayCrosswordPage() {
  return <CrosswordFreeScreen />;
}
