import type { Game } from "@miolos/core";
import { useDayState, type DayEntry } from "@miolos/play/play/day-state";
import { spacing } from "@miolos/ui/tokens";
import { useIsFocused } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { NATIVE_DAILIES } from "../daily/native-dailies";
import { DoneToday } from "./done-today";
import { GameCard } from "./game-card";

type Entries = Readonly<Record<Game, DayEntry>>;

const COLUMNS = 2;

const doneIn = (entries: Entries) =>
  NATIVE_DAILIES.filter((game) => entries[game].status !== "pending");

// The split follows the day only while Hoje is covered or returning (ADR-0157).
export function HubBoard({ date }: { readonly date: string }) {
  // Read here: the render that brings Hoje back must see a fresh state.
  const entries = useDayState(date);
  const focused = useIsFocused();
  const [split, setSplit] = useState(() => ({
    focused,
    done: doneIn(entries),
  }));
  const now = doneIn(entries);
  if (
    focused !== split.focused ||
    (!focused && now.join() !== split.done.join())
  ) {
    setSplit({ focused, done: now });
  }
  const { done } = split;
  const left = NATIVE_DAILIES.filter((game) => !done.includes(game));

  return (
    <>
      {left.length === 0 ? null : <CardGrid games={left} entries={entries} />}
      {done.length === 0 ? null : <DoneToday games={done} entries={entries} />}
    </>
  );
}

export function CardGrid({
  games,
  entries,
}: {
  readonly games: readonly Game[];
  readonly entries?: Entries;
}) {
  const rows = Array.from(
    { length: Math.ceil(games.length / COLUMNS) },
    (_, row) => games.slice(row * COLUMNS, (row + 1) * COLUMNS),
  );

  return (
    <View testID="cards" style={{ marginTop: 26, gap: 22 }}>
      {rows.map((row, at) => (
        <View
          key={row.join()}
          testID="card-row"
          style={{ flexDirection: "row", gap: spacing[4] }}
        >
          {row.map((game, column) => (
            <GameCard
              key={game}
              game={game}
              place={at * COLUMNS + column}
              wide={row.length === 1}
              entry={entries?.[game]}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
