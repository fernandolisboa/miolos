import type { Metadata } from "next";

import { TermoFreeScreen } from "../../../src/free-play/termo-free-screen";
import { freePlayMetadata } from "../../../src/free-play/metadata";

export const metadata: Metadata = freePlayMetadata("termo");

export default function FreePlayTermoPage() {
  return <TermoFreeScreen />;
}
