import { messages, ogLocale } from "@miolos/play/i18n";

export const OG_DEFAULTS = {
  type: "website",
  locale: ogLocale,
  siteName: messages.brand.wordmark,
} as const;
