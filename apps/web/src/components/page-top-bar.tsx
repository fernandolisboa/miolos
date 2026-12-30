import { messages, routes } from "@miolos/play/i18n";
import Link from "next/link";

import { Wordmark } from "./brand-mark";
import styles from "./page-top-bar.module.css";

const HOME_BACK = {
  href: routes.home,
  label: messages.play.back,
  ariaLabel: messages.play.backAria,
};

export function PageTopBar({
  back = HOME_BACK,
}: {
  back?: { href: string; label: string; ariaLabel: string };
}) {
  return (
    <header className={styles.topBar}>
      <Link
        className={styles.back}
        href={back.href}
        aria-label={back.ariaLabel}
      >
        {back.label}
      </Link>
      <Wordmark className={styles.wordmark} />
    </header>
  );
}
