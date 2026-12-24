import { routes } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { CrosswordFreeScreen } from "../../../src/free-play/crossword-free-screen";

export const metadata: Metadata = {
  alternates: { canonical: routes.freePlayCrossword },
};

export default function FreePlayCrosswordPage() {
  return <CrosswordFreeScreen />;
}
