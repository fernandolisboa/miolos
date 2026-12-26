import type { DayGameState, Game } from "@miolos/core";
import { termoGuessesOn } from "@miolos/play/hub/done-summary";
import {
  formatElapsed,
  formatLongDate,
  formatShortDate,
  messages,
  routes,
} from "@miolos/play/i18n";
import { endedEntry, playedOutcome } from "@miolos/play/play/conclusion-day";
import { useDayState } from "@miolos/play/play/day-state";
import { termoOutcome } from "@miolos/play/play/termo-outcome";
import type {
  ConclusionAnswer,
  ConclusionOutcome,
  ConclusionResult,
} from "@miolos/play/play/types";
import { useRecordSnapshot } from "@miolos/play/play/use-record-snapshot";
import { shadows, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { useServerStats } from "../day/server-stats";
import { useAnnouncement } from "../play/use-announcement";
import { accentTint, useTheme } from "../theme";
import { BackLink } from "../ui/back-link";
import { Desk } from "../ui/desk";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { ConclusionAside } from "./conclusion-aside";
import { ConclusionStats } from "./conclusion-stats";
import { RoundStamp, type StampFace } from "./round-stamp";
import { ShareButton } from "./share-button";
import { Tape } from "./tape";

const { conclusion, games } = messages;

export function LocalConclusion({
  game,
  date,
  result,
  outcome,
  answer,
  fresh,
  figure,
}: {
  readonly game: Game;
  readonly date: string;
  readonly result: ConclusionResult;
  readonly outcome: ConclusionOutcome | undefined;
  readonly answer: ConclusionAnswer | undefined;
  readonly fresh: boolean;
  readonly figure?: ReactNode;
}) {
  const snapshot = useRecordSnapshot(game, date);
  const record = snapshot.hydrated ? snapshot.record : undefined;
  const stored = record?.concluded ? record : undefined;
  const { elapsedMs, hintsUsed } = stored ?? result;
  const sync = stored?.syncOutcome;
  const stats = useServerStats(sync === "recorded");
  const dayState = useDayState(date);
  const lost = outcome?.state === "lost";
  const face =
    outcome === undefined
      ? timedFace(game, elapsedMs, hintsUsed)
      : outcomeFace(outcome);
  useAnnouncement(fresh ? face.spoken : null);

  return (
    <ConclusionPage
      game={game}
      date={date}
      face={face}
      fresh={fresh}
      aside={
        <ConclusionAside
          date={date}
          streak={sync === "recorded"}
          entryOf={(other) =>
            other === game ? endedEntry(outcome, elapsedMs) : dayState[other]
          }
          share={
            <ShareButton
              game={game}
              date={date}
              stored={stored}
              stamp={lost ? undefined : { elapsedMs }}
            />
          }
        />
      }
    >
      {answer === undefined ? null : <Answer answer={answer} />}
      {figure === undefined ? null : (
        <View style={{ alignItems: "center", marginTop: spacing[4] }}>
          {figure}
        </View>
      )}
      {sync === "recorded" && stats !== null ? (
        <ConclusionStats
          game={game}
          date={date}
          stats={stats}
          elapsedMs={elapsedMs}
          lost={lost}
        />
      ) : null}
      {sync === "pending" || sync === "rejected" ? (
        <Note top={spacing[4]}>{conclusion.sync[sync]}</Note>
      ) : null}
    </ConclusionPage>
  );
}

export function RemoteConclusion({
  game,
  date,
  claim,
}: {
  readonly game: Game;
  readonly date: string;
  readonly claim: DayGameState;
}) {
  const stats = useServerStats(true);
  const dayState = useDayState(date);
  const played = claim.status === "played";
  const { remote } = conclusion;
  const body = played ? remote.playedBody : remote.completedBody;
  useAnnouncement(body);
  const face =
    game === "termo"
      ? remoteTermoFace(played, termoGuessesOn(stats, date))
      : remoteFace(game, claim);

  return (
    <ConclusionPage
      game={game}
      date={date}
      face={face}
      fresh={false}
      aside={
        <ConclusionAside
          date={date}
          streak
          entryOf={(other) =>
            other === game
              ? { status: claim.status, elapsedMs: claim.elapsedMs }
              : dayState[other]
          }
        />
      }
    >
      <Note top={spacing[3]} italic>
        {played ? remote.playedNote : remote.completedNote}
      </Note>
      <Note top={spacing[4]}>{body}</Note>
      {stats === null ? null : (
        <ConclusionStats
          game={game}
          date={date}
          stats={stats}
          elapsedMs={claim.elapsedMs}
          lost={played}
        />
      )}
    </ConclusionPage>
  );
}

function outcomeFace({
  state,
  label,
  detail,
  aria,
}: ConclusionOutcome): StampFace {
  return { label, value: detail, spoken: aria, lost: state === "lost" };
}

function timedFace(game: Game, elapsedMs: number, hintsUsed: number) {
  const value = formatElapsed(elapsedMs);
  return {
    label: conclusion.stampLabel,
    value,
    hints: conclusion.hints(hintsUsed),
    spoken: conclusion.stampAria(
      games[game].conclusion.title,
      value,
      hintsUsed,
    ),
  };
}

function bareFace(game: Game, label: string): StampFace {
  return {
    label,
    spoken: conclusion.remote.stampBareAria(games[game].conclusion.title),
  };
}

function remoteTermoFace(played: boolean, guesses: number | null): StampFace {
  if (played) {
    return outcomeFace(termoOutcome(null));
  }
  return guesses === null
    ? bareFace("termo", games.termo.outcome.wonLabel)
    : outcomeFace(termoOutcome(guesses));
}

function remoteFace(
  game: Game,
  { status, elapsedMs, hintsUsed }: DayGameState,
): StampFace {
  const copy = games[game].conclusion;
  const outcome = playedOutcome(copy, status === "played");
  if (outcome !== undefined) {
    return outcomeFace(outcome);
  }
  if (elapsedMs === undefined) {
    return bareFace(game, conclusion.stampLabel);
  }
  if (hintsUsed !== undefined) {
    return timedFace(game, elapsedMs, hintsUsed);
  }
  const value = formatElapsed(elapsedMs);
  return {
    label: conclusion.stampLabel,
    value,
    spoken: conclusion.remote.stampTimeAria(copy.title, value),
  };
}

function ConclusionPage({
  game,
  date,
  face,
  fresh,
  aside,
  children,
}: {
  readonly game: Game;
  readonly date: string;
  readonly face: StampFace;
  readonly fresh: boolean;
  readonly aside: ReactNode;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();
  const { title, kicker } = games[game].conclusion;

  return (
    <Desk>
      <View
        style={{
          paddingTop: spacing[5],
          paddingHorizontal: spacing[5],
          paddingBottom: spacing[6],
          gap: spacing[4],
        }}
      >
        <TopBar date={date} kicker={kicker} />
        <View style={{ transform: [{ rotate: "-0.5deg" }] }}>
          <Raised
            offset={shadows.lg}
            shadowColor={accentTint(palette, game, 0.22)}
            faceStyle={{
              padding: 22,
              backgroundColor: palette.paperCard,
              borderWidth: 1,
              borderColor: palette.line,
            }}
          >
            <Text
              accessibilityRole="header"
              style={[
                type.playTitle,
                { fontSize: 27, lineHeight: 32, color: palette.ink },
              ]}
            >
              {title}
            </Text>
            <View style={{ alignItems: "center", marginTop: 18 }}>
              <RoundStamp accent={game} face={face} fresh={fresh} />
            </View>
            {children}
          </Raised>
          <Tape
            color={accentTint(palette, game, 0.32)}
            rotate="-4deg"
            side={{ left: 30 }}
          />
        </View>
        {aside}
      </View>
    </Desk>
  );
}

function TopBar({
  date,
  kicker,
}: {
  readonly date: string;
  readonly kicker: string;
}) {
  const { palette } = useTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing[3],
      }}
    >
      <BackLink
        href={routes.home}
        label={conclusion.back}
        accessibilityLabel={conclusion.backAria}
      />
      <Text style={[type.kicker, { color: palette.ink2 }]}>{kicker}</Text>
      <Text
        accessibilityLabel={formatLongDate(date)}
        style={[type.note, { color: palette.ink2 }]}
      >
        {formatShortDate(date)}
      </Text>
    </View>
  );
}

function Answer({
  answer: { result, lead, canonical },
}: {
  readonly answer: ConclusionAnswer;
}) {
  const { palette } = useTheme();
  const centered = { textAlign: "center", color: palette.ink2 } as const;

  return (
    <View
      style={{
        alignItems: "center",
        gap: spacing[2],
        marginTop: spacing[4],
      }}
    >
      <Text style={[type.body, centered, { fontSize: 15, lineHeight: 24 }]}>
        {result}
      </Text>
      <Text
        style={[
          type.note,
          centered,
          {
            fontSize: 11,
            lineHeight: 17,
            letterSpacing: 11 * 0.14,
            textTransform: "uppercase",
          },
        ]}
      >
        {lead}
      </Text>
      <Text
        style={[
          type.streakNumeral,
          {
            fontSize: 24,
            lineHeight: 36,
            letterSpacing: 24 * 0.08,
            textTransform: "uppercase",
            color: palette.ink,
          },
        ]}
      >
        {canonical}
      </Text>
    </View>
  );
}

function Note({
  top,
  italic = false,
  children,
}: {
  readonly top: number;
  readonly italic?: boolean;
  readonly children: string;
}) {
  const { palette } = useTheme();

  return (
    <Text
      style={[
        italic ? type.tagline : type.note,
        { marginTop: top, lineHeight: 20, color: palette.ink2 },
      ]}
    >
      {children}
    </Text>
  );
}
