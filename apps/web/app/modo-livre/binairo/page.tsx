import type { Metadata } from "next";

import { BinairoFreeScreen } from "../../../src/free-play/binairo-free-screen";
import { freePlayMetadata } from "../../../src/free-play/metadata";

export const metadata: Metadata = freePlayMetadata("binairo");

export default function FreePlayBinairoPage() {
  return <BinairoFreeScreen />;
}
