import { routes } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { BinairoFreeScreen } from "../../../src/free-play/binairo-free-screen";

export const metadata: Metadata = {
  alternates: { canonical: routes.freePlayBinairo },
};

export default function FreePlayBinairoPage() {
  return <BinairoFreeScreen />;
}
