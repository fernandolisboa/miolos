import { routes } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { noticeActions, NoticeCard } from "../src/components/notice-card";
import { errorCopy } from "../src/errors/copy";

export const metadata: Metadata = { title: errorCopy.notFound.pageTitle };

export default function NotFound() {
  return (
    <NoticeCard
      accent="app"
      title={errorCopy.notFound.title}
      body={errorCopy.notFound.body}
    >
      {/* the exported title does not survive hydration under a page that has its own */}
      <title>{errorCopy.notFound.pageTitle}</title>
      {/* not next/link: it would ship a second copy of Link on every route */}
      <a className={noticeActions.cta} href={routes.home}>
        {errorCopy.home}
      </a>
    </NoticeCard>
  );
}
