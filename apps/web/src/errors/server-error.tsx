import { routes } from "@miolos/play/i18n";

import { noticeActions, NoticeCard } from "../components/notice-card";
import { errorCopy } from "./copy";

export function ServerError({ retry }: { readonly retry: () => void }) {
  return (
    <NoticeCard
      accent="app"
      title={errorCopy.server.title}
      body={errorCopy.server.body}
    >
      <title>{errorCopy.server.pageTitle}</title>
      <button type="button" className={noticeActions.cta} onClick={retry}>
        {errorCopy.server.retry}
      </button>
      {/* not next/link: it would ship a second copy of Link on every route */}
      <a className={noticeActions.secondary} href={routes.home}>
        {errorCopy.home}
      </a>
    </NoticeCard>
  );
}
