import { routes } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { NonogramFreeScreen } from "../../../src/free-play/nonogram-free-screen";

export const metadata: Metadata = {
  alternates: { canonical: routes.freePlayNonogram },
};

export default function FreePlayNonogramPage() {
  return <NonogramFreeScreen />;
}
