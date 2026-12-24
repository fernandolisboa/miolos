import { routes } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { TermoFreeScreen } from "../../../src/free-play/termo-free-screen";

export const metadata: Metadata = {
  alternates: { canonical: routes.freePlayTermo },
};

export default function FreePlayTermoPage() {
  return <TermoFreeScreen />;
}
