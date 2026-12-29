"use client";

import "@miolos/ui/tokens.css";
import { locale } from "@miolos/play/i18n";
import "./globals.css";

import { ServerError } from "../src/errors/server-error";
import { fontVariables } from "../src/fonts";
import { ThemeSync } from "../src/theme/theme-sync";

export default function GlobalError({ retry }: { readonly retry: () => void }) {
  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <body>
        <ThemeSync />
        <ServerError retry={retry} />
      </body>
    </html>
  );
}
