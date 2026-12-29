import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "@miolos/ui/tokens.css";
import { locale, messages } from "@miolos/play/i18n";
import "./globals.css";

import { SessionBootstrap } from "../src/components/session-bootstrap";
import { fontVariables } from "../src/fonts";
import { OG_DEFAULTS } from "../src/og/defaults";
import { registerServiceWorkerScript } from "../src/offline/register-script";
import { siteOrigin } from "../src/site-origin";
import { themeScript } from "../src/theme/theme";
import { ThemeSync } from "../src/theme/theme-sync";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F2E9" },
    { media: "(prefers-color-scheme: dark)", color: "#16130F" },
  ],
};

export const metadata: Metadata = {
  metadataBase: siteOrigin(),
  title: messages.meta.title,
  description: messages.meta.description,

  appleWebApp: {
    capable: true,
    title: messages.brand.wordmark,
    statusBarStyle: "default",
  },

  openGraph: {
    ...OG_DEFAULTS,
    title: messages.meta.title,
    description: messages.meta.description,
  },

  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ThemeSync />
        <SessionBootstrap />
        {children}
        {process.env.NODE_ENV === "production" && (
          <script
            dangerouslySetInnerHTML={{ __html: registerServiceWorkerScript }}
          />
        )}
      </body>
    </html>
  );
}
