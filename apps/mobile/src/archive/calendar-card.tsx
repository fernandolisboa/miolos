import {
  adjacentPeriods,
  archiveCalendarMonth,
  archiveYears,
  monthOf,
  publishedYears,
  yearMonths,
  yearRange,
  type ArchiveCalendarCell,
  type ArchivePeriodCell,
} from "@miolos/play/archive/calendar";
import { WEEK_LENGTH } from "@miolos/play/calendar/month-grid";
import {
  archiveDayRoute,
  formatDayNumber,
  formatLongDate,
  formatMonth,
  formatMonthShort,
  messages,
} from "@miolos/play/i18n";
import { radii, shadows, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { copy } from "../copy";
import { WaitingNote } from "../play/waiting-note";
import { useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { BoardText, Text } from "../ui/text";

type Level = "days" | "months" | "years";

const PERIOD_COLUMNS = 3;
const PERIOD_ROWS = 4;
const DAY_GAP = 2;

export function CalendarCard({ dates }: { readonly dates: readonly string[] }) {
  const months = [...new Set(dates.map(monthOf))];
  const [picked, setPicked] = useState<string>();
  const month =
    picked !== undefined && months.includes(picked) ? picked : months[0]!;
  const [view, setView] = useState<Level>("days");
  const [year, setYear] = useState("");

  const toMonths = (next: string) => {
    setYear(next);
    setView("months");
  };
  const pick = (next: string) => {
    setPicked(next);
    setView("days");
  };

  const monthSteps = adjacentPeriods(months, month);
  const yearSteps =
    view === "months"
      ? adjacentPeriods(publishedYears(months), year)
      : { previous: undefined, next: undefined };
  const years = archiveYears(months);
  const words = messages.archive;

  return (
    <Frame
      head={
        <>
          {view === "days" ? (
            <Step
              direction="previous"
              to={monthSteps.previous}
              label={(to) => words.month.previousAria(formatMonth(`${to}-01`))}
              onStep={setPicked}
            />
          ) : (
            <Step
              direction="previous"
              to={yearSteps.previous}
              label={words.picker.previousYearAria}
              onStep={setYear}
            />
          )}
          {view === "years" ? (
            <Title>{yearRange(years)}</Title>
          ) : (
            <TitleButton
              hint={
                view === "days"
                  ? words.picker.monthsHint
                  : words.picker.yearsHint
              }
              onPress={() => {
                if (view === "days") {
                  toMonths(month.slice(0, 4));
                } else {
                  setView("years");
                }
              }}
            >
              {view === "days" ? formatMonth(`${month}-01`) : year}
            </TitleButton>
          )}
          {view === "days" ? (
            <Step
              direction="next"
              to={monthSteps.next}
              label={(to) => words.month.nextAria(formatMonth(`${to}-01`))}
              onStep={setPicked}
            />
          ) : (
            <Step
              direction="next"
              to={yearSteps.next}
              label={words.picker.nextYearAria}
              onStep={setYear}
            />
          )}
        </>
      }
    >
      {/* The day grid stays laid out under the pickers, so the card keeps its height. */}
      <View
        style={{ minHeight: PERIOD_ROWS * touchTargetMin + 3 * spacing[2] }}
      >
        <View
          aria-hidden={view !== "days"}
          style={view === "days" ? null : { opacity: 0, pointerEvents: "none" }}
        >
          <DayGrid month={month} dates={dates} />
        </View>
        {view === "months" ? (
          <PeriodGrid
            cells={yearMonths(year, months)}
            current={month}
            text={(period) => formatMonthShort(`${period}-01`)}
            label={(period) => formatMonth(`${period}-01`)}
            onPick={pick}
          />
        ) : null}
        {view === "years" ? (
          <PeriodGrid
            cells={years}
            current={year}
            text={(period) => period}
            label={(period) => period}
            onPick={toMonths}
          />
        ) : null}
      </View>
    </Frame>
  );
}

export function PendingCalendar() {
  return (
    <View>
      <View testID="calendar-pending" aria-hidden>
        <Frame head={<View style={{ height: touchTargetMin }} />}>
          <Weekdays />
          <Weeks cells={Array.from({ length: 5 * WEEK_LENGTH }, () => null)} />
        </Frame>
      </View>
      <WaitingNote>{copy.archive.loading}</WaitingNote>
    </View>
  );
}

function Frame({
  head,
  children,
}: {
  readonly head: ReactNode;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();

  return (
    <View style={{ width: "100%", maxWidth: 520, alignSelf: "center" }}>
      <Raised
        offset={shadows.md}
        shadowColor={palette.line}
        faceStyle={{
          padding: spacing[3],
          backgroundColor: palette.paperCard,
          borderWidth: 1,
          borderColor: palette.line,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: spacing[4],
          }}
        >
          {head}
        </View>
        {children}
      </Raised>
    </View>
  );
}

function Title({ children }: { readonly children: string }) {
  const { palette } = useTheme();

  return (
    <Text
      style={[
        type.archiveMonth,
        { flexShrink: 1, textAlign: "center", color: palette.ink },
      ]}
    >
      {children}
    </Text>
  );
}

function TitleButton({
  hint,
  onPress,
  children,
}: {
  readonly hint: string;
  readonly onPress: () => void;
  readonly children: string;
}) {
  const { palette } = useTheme();

  return (
    <Pressable
      testID="calendar-title"
      accessibilityRole="button"
      accessibilityHint={hint}
      onPress={onPress}
      style={{
        flexShrink: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: spacing[1],
        minHeight: touchTargetMin,
        paddingHorizontal: spacing[1],
      }}
    >
      <Title>{children}</Title>
      <Chevron path="M4 6l4 4 4-4" size={14} color={palette.ink2} />
    </Pressable>
  );
}

function Chevron({
  path,
  size,
  color,
}: {
  readonly path: string;
  readonly size: number;
  readonly color: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path
        d={path}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function Step({
  direction,
  to,
  label,
  onStep,
}: {
  readonly direction: "previous" | "next";
  readonly to: string | undefined;
  readonly label: (to: string) => string;
  readonly onStep: (to: string) => void;
}) {
  const { palette } = useTheme();
  const box = {
    width: touchTargetMin,
    height: touchTargetMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.base,
  } as const;
  const path = direction === "previous" ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5";

  if (to === undefined) {
    return (
      <View aria-hidden style={box}>
        <Chevron path={path} size={16} color={palette.line} />
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label(to)}
      onPress={() => {
        onStep(to);
      }}
      style={[box, { borderWidth: 1, borderColor: palette.line }]}
    >
      <Chevron path={path} size={16} color={palette.ink} />
    </Pressable>
  );
}

function Weekdays() {
  const { palette } = useTheme();

  return (
    <View aria-hidden style={{ flexDirection: "row", gap: DAY_GAP }}>
      {messages.archive.calendar.weekdays.map((weekday) => (
        <BoardText
          key={weekday}
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[
            type.kicker,
            { flex: 1, textAlign: "center", color: palette.ink2 },
          ]}
        >
          {weekday}
        </BoardText>
      ))}
    </View>
  );
}

function DayGrid({
  month,
  dates,
}: {
  readonly month: string;
  readonly dates: readonly string[];
}) {
  const { cells } = archiveCalendarMonth(month, new Set(dates));

  return (
    <>
      <Weekdays />
      <Weeks cells={cells} />
    </>
  );
}

function Weeks({
  cells,
}: {
  readonly cells: readonly (ArchiveCalendarCell | null)[];
}) {
  return (
    <View style={{ marginTop: spacing[2], gap: DAY_GAP }}>
      {chunked(cells, WEEK_LENGTH).map((week, row) => (
        <View key={row} style={{ flexDirection: "row", gap: DAY_GAP }}>
          {week.map((cell, column) => (
            <Day key={column} cell={cell} column={column} />
          ))}
        </View>
      ))}
    </View>
  );
}

function Day({
  cell,
  column,
}: {
  readonly cell: ArchiveCalendarCell | null;
  readonly column: number;
}) {
  const { palette } = useTheme();
  const box = {
    flex: 1,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
  } as const;

  if (cell === null) {
    return <View style={box} />;
  }
  const numeral = (
    <Text
      style={[
        cell.linked ? type.button : type.note,
        {
          fontSize: 14,
          fontVariant: ["tabular-nums"],
          color: cell.linked ? palette.ink : palette.ink2,
        },
      ]}
    >
      {formatDayNumber(cell.date)}
    </Text>
  );
  if (!cell.linked) {
    return (
      <View aria-hidden style={box}>
        {numeral}
      </View>
    );
  }
  const { calendar } = messages.archive;
  return (
    <Pressable
      testID={`day-${cell.date}`}
      accessibilityRole="link"
      accessibilityLabel={calendar.dayAria(
        formatLongDate(cell.date),
        calendar.weekdaysLong[column]!,
      )}
      hitSlop={DAY_GAP / 2}
      onPress={() => {
        router.push(archiveDayRoute(cell.date));
      }}
      style={[
        box,
        {
          borderWidth: 1,
          borderColor: palette.line,
          borderRadius: radii.cell,
        },
      ]}
    >
      {numeral}
    </Pressable>
  );
}

function PeriodGrid({
  cells,
  current,
  text,
  label,
  onPick,
}: {
  readonly cells: readonly ArchivePeriodCell[];
  readonly current: string;
  readonly text: (period: string) => string;
  readonly label: (period: string) => string;
  readonly onPick: (period: string) => void;
}) {
  const { palette } = useTheme();
  const rows = chunked(cells, PERIOD_COLUMNS);

  return (
    <View style={[StyleSheet.absoluteFill, { gap: spacing[2] }]}>
      {Array.from({ length: Math.max(PERIOD_ROWS, rows.length) }, (_, row) => (
        <View
          key={row}
          style={{ flex: 1, flexDirection: "row", gap: spacing[2] }}
        >
          {Array.from({ length: PERIOD_COLUMNS }, (_, column) => {
            const cell = rows[row]?.[column];
            const box = {
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: radii.cell,
            } as const;
            if (cell === undefined) {
              return <View key={column} style={box} />;
            }
            const selected = cell.period === current;
            const word = (
              <Text
                style={[
                  cell.linked ? type.button : type.body,
                  {
                    fontVariant: ["tabular-nums"],
                    color: !cell.linked
                      ? palette.ink2
                      : selected
                        ? palette.paperCard
                        : palette.ink,
                  },
                ]}
              >
                {text(cell.period)}
              </Text>
            );
            return cell.linked ? (
              <Pressable
                key={column}
                testID={`period-${cell.period}`}
                accessibilityRole="button"
                accessibilityLabel={label(cell.period)}
                accessibilityState={{ selected }}
                onPress={() => {
                  onPick(cell.period);
                }}
                style={[
                  box,
                  {
                    borderWidth: 1,
                    borderColor: selected ? palette.ink : palette.line,
                    backgroundColor: selected ? palette.ink : "transparent",
                  },
                ]}
              >
                {word}
              </Pressable>
            ) : (
              <View key={column} aria-hidden style={box}>
                {word}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function chunked<T>(items: readonly T[], size: number): readonly T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size),
  );
}
