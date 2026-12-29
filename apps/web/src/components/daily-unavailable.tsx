import { routes } from "@miolos/play/i18n";
import Link from "next/link";

import { noticeActions, NoticeCard } from "./notice-card";

export interface DailyUnavailableCopy {
  readonly title: string;
  readonly body: string;
  readonly cta: string;
}

export function DailyUnavailable({
  copy,
}: {
  readonly copy: DailyUnavailableCopy;
}) {
  return (
    <NoticeCard accent="binairo" title={copy.title} body={copy.body}>
      <Link className={noticeActions.cta} href={routes.home}>
        {copy.cta}
      </Link>
    </NoticeCard>
  );
}
