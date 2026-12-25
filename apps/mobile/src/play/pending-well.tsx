import type { ComponentProps, ReactNode } from "react";
import { View } from "react-native";

import { BoardWell } from "./board-well";

export function PendingWell({
  rows,
  ...well
}: ComponentProps<typeof BoardWell> & { readonly rows?: ReactNode }) {
  return (
    <>
      <BoardWell {...well} />
      {rows === undefined ? null : <View aria-hidden>{rows}</View>}
    </>
  );
}
