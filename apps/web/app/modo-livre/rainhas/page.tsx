import { routes } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { QueensFreeScreen } from "../../../src/free-play/queens-free-screen";

export const metadata: Metadata = {
  alternates: { canonical: routes.freePlayQueens },
};

export default function FreePlayQueensPage() {
  return <QueensFreeScreen />;
}
