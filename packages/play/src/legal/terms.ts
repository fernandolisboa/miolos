import { messages, routes } from "../i18n";
import type { LegalBlock, LegalPage } from "./page";

const { terms } = messages;
const { free, account, acceptableUse, content, warranty, changes, contact } =
  terms;

const paragraph = (text: string): LegalBlock => ({ kind: "paragraph", text });

export const termsPage: LegalPage = {
  title: terms.title,
  intro: terms.intro,
  sections: [
    { heading: free.heading, blocks: [paragraph(free.body)] },
    {
      heading: account.heading,
      blocks: [
        paragraph(account.body),
        {
          kind: "linked",
          lead: account.privacyLead,
          href: routes.privacy,
          label: account.privacyLinkLabel,
        },
      ],
    },
    { heading: acceptableUse.heading, blocks: [paragraph(acceptableUse.body)] },
    {
      heading: content.heading,
      blocks: [
        paragraph(content.body),
        {
          kind: "linked",
          lead: content.dictionaryLead,
          href: content.dictionaryHref,
          label: content.dictionaryLinkLabel,
        },
      ],
    },
    {
      heading: warranty.heading,
      blocks: [paragraph(warranty.asIs), paragraph(warranty.liability)],
    },
    { heading: changes.heading, blocks: [paragraph(changes.body)] },
    {
      heading: contact.heading,
      blocks: [
        {
          kind: "linked",
          lead: contact.lead,
          href: `mailto:${contact.email}`,
          label: contact.email,
        },
        { kind: "revision", text: terms.revision },
      ],
    },
  ],
};
