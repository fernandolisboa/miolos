import { useLocalSearchParams } from "expo-router";
import type { ComponentType } from "react";

import type { Archivable } from "../daily/daily-route";

export function archivedRoute(Daily: ComponentType<Archivable>) {
  return function ArchivedRoute() {
    const { data } = useLocalSearchParams<{ data: string }>();
    return <Daily key={data} date={data} />;
  };
}
