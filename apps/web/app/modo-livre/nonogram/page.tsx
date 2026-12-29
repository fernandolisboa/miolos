import type { Metadata } from "next";

import { NonogramFreeScreen } from "../../../src/free-play/nonogram-free-screen";
import { freePlayMetadata } from "../../../src/free-play/metadata";

export const metadata: Metadata = freePlayMetadata("nonogram");

export default function FreePlayNonogramPage() {
  return <NonogramFreeScreen />;
}
