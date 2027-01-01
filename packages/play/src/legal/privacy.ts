import { messages } from "../i18n";
import type { LegalBlock, LegalPage } from "./page";

const { privacy } = messages;
const { controller, collected, why, consents, deletion, noPassword } = privacy;

const paragraph = (text: string): LegalBlock => ({ kind: "paragraph", text });

const writeTo = (lead: string): LegalBlock => ({
  kind: "linked",
  lead,
  href: `mailto:${deletion.contactEmail}`,
  label: deletion.contactEmail,
});

export const privacyPage: LegalPage = {
  title: privacy.title,
  intro: privacy.intro,
  sections: [
    {
      heading: controller.heading,
      blocks: [
        paragraph(controller.body),
        writeTo(controller.channelLead),
        paragraph(controller.vendors),
      ],
    },
    {
      heading: collected.heading,
      blocks: [
        {
          kind: "list",
          items: [
            collected.account,
            collected.appKey,
            collected.email,
            collected.google,
            collected.telemetry,
            collected.medals,
            collected.gameSettings,
            collected.push,
          ],
        },
      ],
    },
    {
      heading: why.heading,
      blocks: [
        { kind: "list", items: [why.recovery, why.google, why.reminder] },
      ],
    },
    { heading: consents.heading, blocks: [paragraph(consents.body)] },
    {
      heading: deletion.heading,
      blocks: [
        paragraph(deletion.selfService),
        paragraph(deletion.recentRequest),
        writeTo(deletion.contactLead),
      ],
    },
    {
      heading: noPassword.heading,
      blocks: [
        paragraph(noPassword.body),
        { kind: "revision", text: privacy.revision },
      ],
    },
  ],
};
