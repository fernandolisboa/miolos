import { messages, routes } from "@miolos/play/i18n";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import TermsPage from "../app/termos/page";

describe("the terms-of-use page (T-WEB-S293)", () => {
  it("renders statically with its marker, every section's copy from the messages module, the mailto contact, and the link into the policy", () => {
    const markup = renderToStaticMarkup(<TermsPage />);

    expect(markup).toContain('data-page="termos"');
    expect(markup).toContain(messages.terms.title);
    expect(markup).toContain(messages.terms.intro);
    expect(messages.terms.intro).toContain(
      "FILX Tecnologia Ltda. (CNPJ 42.352.077/0001-70)",
    );

    expect(markup).toContain(messages.terms.free.body);
    expect(markup).toContain(messages.terms.account.body);
    expect(markup).toContain(messages.terms.acceptableUse.body);
    expect(markup).toContain(messages.terms.content.body);
    expect(markup).toContain(messages.terms.warranty.asIs);
    expect(markup).toContain(messages.terms.warranty.liability);
    expect(markup).toContain(messages.terms.changes.body);

    expect(markup).toContain(messages.terms.contact.email);
    expect(markup).toContain(`mailto:${messages.terms.contact.email}`);

    expect(markup).toContain(`href="${routes.privacy}"`);
    expect(markup).toContain(messages.terms.account.privacyLinkLabel);
  });
});

describe("the Termo dictionary credit on /termos (T-WEB-S1070)", () => {
  it("names VERO and the MPL 2.0, IME-USP and CC BY, and links the public repository that holds the list", () => {
    const markup = renderToStaticMarkup(<TermsPage />);

    expect(markup).toContain("VERO");
    expect(markup).toContain("Mozilla Public License 2.0");
    expect(markup).toContain("IME-USP");
    expect(markup).toContain("CC BY");
    expect(markup).toContain(
      'href="https://github.com/fernandolisboa/miolos/tree/main/content/termo"',
    );
  });
});
