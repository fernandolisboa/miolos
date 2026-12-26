import type { DayGameState, Game } from "@miolos/core";
import {
  formatElapsed,
  formatLongDate,
  messages,
  routes,
} from "@miolos/play/i18n";
import type {
  ConclusionAnswer,
  ConclusionOutcome,
  ConclusionResult,
} from "@miolos/play/play/types";
import { useRecordSnapshot } from "@miolos/play/play/use-record-snapshot";
import { spacing } from "@miolos/ui/tokens";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { copy } from "../copy";
import { ResultCard, ResultLine } from "../play/result-card";
import { RevealedWords } from "../play/revealed-words";
import { useAnnouncement } from "../play/use-announcement";
import { useStreak } from "../streak/streak";
import { useTheme } from "../theme";
import { AccentLink } from "../ui/accent-link";
import { type } from "../ui/type";

const { conclusion, games, freePlay, hoje } = messages;

export function DailyEnding({
  game,
  date,
  result,
  outcome,
  answer,
  fresh,
}: {
  readonly game: Game;
  readonly date: string;
  readonly result: ConclusionResult;
  readonly outcome: ConclusionOutcome | undefined;
  readonly answer: ConclusionAnswer | undefined;
  readonly fresh: boolean;
}) {
  const { palette } = useTheme();
  const snapshot = useRecordSnapshot(game, date);
  const sync = snapshot.hydrated ? snapshot.record?.syncOutcome : undefined;
  const { name } = games[game];
  const elapsed = formatElapsed(result.elapsedMs);
  const said =
    outcome?.aria ?? conclusion.stampAria(name, elapsed, result.hintsUsed);
  useAnnouncement(fresh ? said : null);

  return (
    <ResultCard
      game={game}
      stamp={outcome?.label ?? conclusion.stampLabel}
      lost={outcome?.state === "lost"}
      still={!fresh}
    >
      <ResultDetail said={said}>
        {outcome?.detail ??
          `${elapsed} · ${conclusion.hints(result.hintsUsed)}`}
      </ResultDetail>
      <ResultLine>
        {freePlay.solved.modeLine(name, formatLongDate(date))}
      </ResultLine>
      {answer === undefined ? null : (
        <RevealedWords
          lead={`${answer.result} ${answer.lead}`}
          words={[answer.canonical]}
        />
      )}
      <StreakSlot>
        {sync === "recorded" ? (
          <StreakLine />
        ) : sync === undefined ? null : (
          <Text
            style={[type.note, { textAlign: "center", color: palette.ink2 }]}
          >
            {conclusion.sync[sync]}
          </Text>
        )}
      </StreakSlot>
      <HomeLink game={game} />
    </ResultCard>
  );
}

export function ElsewhereEnding({
  game,
  claim,
  outcome,
}: {
  readonly game: Game;
  readonly claim: DayGameState;
  readonly outcome?: ConclusionOutcome | undefined;
}) {
  const { palette } = useTheme();
  const { body, ...titles } = copy.daily.elsewhere;
  const lost = claim.status === "played";
  const title = lost ? titles.played : titles.completed;
  const { elapsedMs, hintsUsed } = claim;
  const elapsed =
    elapsedMs === undefined ? undefined : formatElapsed(elapsedMs);
  const detail =
    outcome?.detail ??
    [elapsed, hintsUsed === undefined ? undefined : conclusion.hints(hintsUsed)]
      .filter((part) => part !== undefined)
      .join(" · ");
  useAnnouncement(title);

  return (
    <ResultCard
      game={game}
      stamp={lost ? hoje.played : conclusion.stampLabel}
      lost={lost}
      still
    >
      <Text
        accessibilityRole="header"
        style={[type.errorTitle, { textAlign: "center", color: palette.ink }]}
      >
        {title}
      </Text>
      {detail === "" ? null : (
        <ResultDetail
          said={
            outcome?.aria ??
            (elapsed === undefined || hintsUsed === undefined
              ? undefined
              : conclusion.stampAria(games[game].name, elapsed, hintsUsed))
          }
        >
          {detail}
        </ResultDetail>
      )}
      <Text
        style={[
          type.body,
          { marginTop: spacing[3], textAlign: "center", color: palette.ink2 },
        ]}
      >
        {body}
      </Text>
      <StreakSlot>
        <StreakLine />
      </StreakSlot>
      <HomeLink game={game} />
    </ResultCard>
  );
}

function ResultDetail({
  said,
  children,
}: {
  readonly said: string | undefined;
  readonly children: string;
}) {
  const { palette } = useTheme();

  return (
    <Text
      accessibilityLabel={said}
      style={[
        type.dialogTitle,
        { fontVariant: ["tabular-nums"], color: palette.ink },
      ]}
    >
      {children}
    </Text>
  );
}

function StreakSlot({ children }: { readonly children: ReactNode }) {
  return (
    <View
      testID="ending-sync"
      style={{
        minHeight: 60,
        justifyContent: "center",
        marginTop: spacing[4],
      }}
    >
      {children}
    </View>
  );
}

function HomeLink({ game }: { readonly game: Game }) {
  return (
    <View style={{ width: "100%", maxWidth: 300, marginTop: spacing[5] }}>
      <AccentLink
        accent={game}
        label={freePlay.solved.backHome}
        onPress={() => {
          router.dismissTo(routes.home);
        }}
      />
    </View>
  );
}

function StreakLine() {
  const { palette } = useTheme();
  const streak = useStreak();
  if (streak === undefined) {
    return null;
  }

  return (
    <View
      testID="ending-streak"
      accessible
      accessibilityLabel={conclusion.streak.aria(streak.streak)}
      style={{ flexDirection: "row", alignItems: "center", gap: spacing[3] }}
    >
      <Text
        style={[
          type.streakNumeral,
          { fontVariant: ["tabular-nums"], color: palette.accentApp },
        ]}
      >
        {streak.streak}
      </Text>
      <Text style={[type.note, { flexShrink: 1, color: palette.ink }]}>
        {conclusion.streak.value(streak.streak)}
        {streak.todayCounts ? ` ${conclusion.streak.maintained}` : null}
      </Text>
    </View>
  );
}
