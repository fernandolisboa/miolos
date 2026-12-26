import type { LegalBlock, LegalPage } from "@miolos/play/legal/page";
import Link from "next/link";

type Styles = Readonly<Record<string, string>>;

export function LegalSections({
  page,
  styles,
}: {
  readonly page: LegalPage;
  readonly styles: Styles;
}) {
  return page.sections.map((section) => (
    <section key={section.heading} className={styles.section}>
      <h2 className={styles.heading}>{section.heading}</h2>
      {section.blocks.map((block, index) => (
        <Block key={index} block={block} styles={styles} />
      ))}
    </section>
  ));
}

function Block({
  block,
  styles,
}: {
  readonly block: LegalBlock;
  readonly styles: Styles;
}) {
  switch (block.kind) {
    case "paragraph":
      return <p className={styles.body}>{block.text}</p>;
    case "list":
      return (
        <ul className={styles.list}>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case "linked": {
      const Anchor = block.href.startsWith("/") ? Link : "a";
      return (
        <p className={styles.body}>
          {block.lead}{" "}
          <Anchor className={styles.contact} href={block.href}>
            {block.label}
          </Anchor>
          .
        </p>
      );
    }
    case "revision":
      return <p className={styles.revision}>{block.text}</p>;
  }
}
