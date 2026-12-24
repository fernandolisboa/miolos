import { messages } from "@miolos/play/i18n";

export const ogCopy = {
  altGame: (name: string) => `Cartão do ${messages.brand.wordmark} — ${name}`,
  altSite: `Cartão do ${messages.brand.wordmark}`,

  siteTagline: messages.brand.taglineSentence,

  archiveTagline: "Todos os puzzles do dia desde o começo.",

  archiveDayCaption: (year: string) => `de ${year} · ${messages.archive.title}`,

  altArchiveIndex: `Cartão do ${messages.brand.wordmark} — ${messages.archive.title}`,
  altArchiveDay: (longDate: string) =>
    `Cartão do ${messages.brand.wordmark} — puzzles de ${longDate}`,
  altArchiveMonth: (month: string) =>
    `Cartão do ${messages.brand.wordmark} — ${messages.archive.title} de ${month}`,
  dailyTitle: (name: string) => `${name} de hoje — ${messages.brand.wordmark}`,
  dailyDescription: (name: string) =>
    `${name} de hoje no ${messages.brand.wordmark}: o mesmo puzzle para todo mundo. Será que você resolve? Grátis e sem cadastro.`,
};
