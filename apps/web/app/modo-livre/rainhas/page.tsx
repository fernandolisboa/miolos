import type { Metadata } from "next";

import { QueensFreeScreen } from "../../../src/free-play/queens-free-screen";
import { freePlayMetadata } from "../../../src/free-play/metadata";

export const metadata: Metadata = freePlayMetadata("queens");

export default function FreePlayQueensPage() {
  return <QueensFreeScreen />;
}
