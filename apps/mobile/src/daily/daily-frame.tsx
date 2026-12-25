import type { Game } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import {
  createContext,
  use,
  useMemo,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";

import { PlayFrame } from "../play/play-frame";
import { TO_HOJE } from "../ui/back-link";
import type { OwnedRules } from "../ui/play-title";
import { RulesSheet } from "../ui/rules-sheet";

const DailyRules = createContext<OwnedRules | undefined>(undefined);

export function HeldRules({
  game,
  text = messages.games[game].play.rules,
  children,
}: {
  readonly game: Game;
  readonly text?: string | undefined;
  readonly children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const rules = useMemo(
    () => ({
      open,
      onOpen: () => {
        setOpen(true);
      },
    }),
    [open],
  );

  return (
    <>
      <DailyRules value={rules}>{children}</DailyRules>
      <RulesSheet
        visible={open}
        text={text}
        accent={game}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}

export const useDailyRules = () => use(DailyRules);

export function DailyFrame(
  frame: Pick<
    ComponentProps<typeof PlayFrame>,
    "game" | "clock" | "state" | "children"
  >,
) {
  return <PlayFrame {...frame} back={TO_HOJE} rules={useDailyRules()} />;
}
