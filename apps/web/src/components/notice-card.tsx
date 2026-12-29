import type { ReactNode } from "react";

import styles from "./notice-card.module.css";

export const noticeActions = {
  cta: styles.cta,
  secondary: styles.secondary,
};

export function NoticeCard({
  accent,
  title,
  body,
  children,
}: {
  readonly accent: "app" | "binairo";
  readonly title: string;
  readonly body: string;
  readonly children: ReactNode;
}) {
  return (
    <main className={`${styles.page} ${styles[accent]}`}>
      <article className={styles.card}>
        <div aria-hidden className={styles.tape} />

        <h1 className={styles.title}>{title}</h1>
        <p className={styles.body}>{body}</p>
        {children}
      </article>
    </main>
  );
}
