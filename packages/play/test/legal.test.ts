import { describe, expect, it } from "vitest";

import { messages, routes } from "../src/i18n";
import type { LegalPage } from "../src/legal/page";
import { privacyPage } from "../src/legal/privacy";
import { termsPage } from "../src/legal/terms";

const blocks = (page: LegalPage) =>
  page.sections.flatMap((section) => section.blocks);

const listed = (page: LegalPage) =>
  blocks(page).flatMap((block) => (block.kind === "list" ? block.items : []));

const links = (page: LegalPage) =>
  blocks(page).flatMap((block) =>
    block.kind === "linked" ? [block.href] : [],
  );

const texts = (value: object): readonly string[] =>
  Object.entries(value)
    .filter(([key]) => key !== "heading")
    .map(([, text]) => text as string);

describe("the legal pages as data", () => {
  it("T-PLAY-S1505: every collected item and every purpose is listed, the app's key right after the account", () => {
    const items = listed(privacyPage);
    const { collected, why } = messages.privacy;

    expect([...items].sort()).toEqual(
      [...texts(collected), ...texts(why)].sort(),
    );
    expect(items[items.indexOf(collected.account) + 1]).toBe(collected.appKey);
  });

  it("T-PLAY-S1506: the privacy page's channel is the e-mail, twice", () => {
    const mail = `mailto:${messages.privacy.deletion.contactEmail}`;
    expect(links(privacyPage)).toEqual([mail, mail]);
  });

  it("T-PLAY-S1507: the terms link the policy, the word list and the contact", () => {
    expect(links(termsPage)).toEqual([
      routes.privacy,
      messages.terms.content.dictionaryHref,
      `mailto:${messages.terms.contact.email}`,
    ]);
  });

  it("T-PLAY-S1508: each page ends on its revision note", () => {
    for (const [page, revision] of [
      [privacyPage, messages.privacy.revision],
      [termsPage, messages.terms.revision],
    ] as const) {
      expect(blocks(page).at(-1)).toEqual({ kind: "revision", text: revision });
    }
  });
});
