import type {
  CalendarDayState,
  DayMark,
  StatsCalendarResponse,
} from "@miolos/core";
import { WEEK_LENGTH } from "@miolos/play/calendar/month-grid";
import { formatDayNumber, formatMonth, messages } from "@miolos/play/i18n";
import {
  calendarMonths,
  type CalendarCell,
  type CalendarMonth,
} from "@miolos/play/stats/calendar-month";
import {
  dayAria,
  LEGEND_STATES,
  marksByDate,
  shownMarks,
} from "@miolos/play/stats/day-marks";
import { radii, shadows, spacing, type Palette } from "@miolos/ui/tokens";
import { View, type ViewStyle } from "react-native";

import { useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { SectionHeading } from "../ui/section-heading";
import { type } from "../ui/type";
import { Text } from "../ui/text";

const GAP = 3;

export function StatsCalendar({
  calendar,
  fullDates,
}: {
  readonly calendar: StatsCalendarResponse | undefined;
  readonly fullDates: readonly string[] | undefined;
}) {
  const words = messages.stats.calendar;
  const ready = calendar !== undefined && fullDates !== undefined;

  return (
    <View style={{ marginTop: spacing[8] }}>
      <SectionHeading>{words.title}</SectionHeading>
      {ready ? (
        <Months calendar={calendar} fullDates={fullDates} />
      ) : (
        <View aria-hidden style={{ minHeight: 300 }} />
      )}
    </View>
  );
}

function Months({
  calendar,
  fullDates,
}: {
  readonly calendar: StatsCalendarResponse;
  readonly fullDates: readonly string[];
}) {
  const { palette } = useTheme();
  const words = messages.stats.calendar;
  // The server's days end on its own today.
  const today = calendar.days.at(-1)?.date;
  const markOf = marksByDate(calendar.days, fullDates);

  return (
    <>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: spacing[5],
          marginTop: spacing[4],
        }}
      >
        {LEGEND_STATES.map((state) => (
          <LegendItem key={state} state={state} label={words.legend[state]} />
        ))}
        {shownMarks(markOf).map((mark) => (
          <LegendItem
            key={mark}
            state="onTime"
            mark={mark}
            label={messages.dayMark[mark]}
          />
        ))}
      </View>
      <View style={{ marginTop: spacing[6], gap: spacing[5] }}>
        {calendarMonths(calendar.days).map((month) => (
          <Raised
            key={month.month}
            offset={shadows.md}
            shadowColor={palette.line}
            faceStyle={{
              padding: spacing[4],
              backgroundColor: palette.paperCard,
              borderWidth: 1,
              borderColor: palette.line,
            }}
          >
            <MonthGrid month={month} today={today} markOf={markOf} />
          </Raised>
        ))}
      </View>
    </>
  );
}

function stateLook(palette: Palette, state: CalendarDayState): ViewStyle {
  switch (state) {
    case "onTime":
      return { backgroundColor: palette.accentApp };
    case "late":
      return { boxShadow: `inset 0 0 0 2px ${palette.accentApp}` };
    case "missed":
      return { boxShadow: `inset 0 0 0 1px ${palette.line}` };
  }
}

function Mark({
  mark,
  inset,
}: {
  readonly mark: DayMark;
  readonly inset: number;
}) {
  const { palette } = useTheme();

  return (
    <View
      style={[
        { position: "absolute", top: inset, right: inset },
        { width: 6, height: 6 },
        mark === "perfect"
          ? {
              backgroundColor: palette.paperCard,
              transform: [{ rotate: "45deg" }],
            }
          : {
              borderWidth: 1.5,
              borderColor: palette.paperCard,
              borderRadius: 3,
            },
      ]}
    />
  );
}

function LegendItem({
  state,
  mark,
  label,
}: {
  readonly state: CalendarDayState;
  readonly mark?: DayMark;
  readonly label: string;
}) {
  const { palette } = useTheme();

  return (
    <View
      style={{ flexDirection: "row", alignItems: "center", gap: spacing[2] }}
    >
      <View
        aria-hidden
        style={[
          { width: 14, height: 14, borderRadius: 4 },
          stateLook(palette, state),
        ]}
      >
        {mark === undefined ? null : <Mark mark={mark} inset={2} />}
      </View>
      <Text style={[type.note, { color: palette.ink }]}>{label}</Text>
    </View>
  );
}

function MonthGrid({
  month,
  today,
  markOf,
}: {
  readonly month: CalendarMonth;
  readonly today: string | undefined;
  readonly markOf: ReadonlyMap<string, DayMark>;
}) {
  const { palette } = useTheme();
  const weeks = Array.from(
    { length: month.cells.length / WEEK_LENGTH },
    (_, week) =>
      month.cells.slice(week * WEEK_LENGTH, (week + 1) * WEEK_LENGTH),
  );

  return (
    <>
      <Text
        testID="month-title"
        accessibilityRole="header"
        style={[type.cardTitle, { fontSize: 19, color: palette.ink }]}
      >
        {formatMonth(month.month)}
      </Text>
      <View
        aria-hidden
        style={{ flexDirection: "row", gap: GAP, marginTop: spacing[3] }}
      >
        {messages.stats.calendar.weekdays.map((weekday, index) => (
          <Text
            key={index}
            style={[
              type.kicker,
              {
                flex: 1,
                letterSpacing: 0,
                textTransform: "none",
                textAlign: "center",
                color: palette.ink2,
              },
            ]}
          >
            {weekday}
          </Text>
        ))}
      </View>
      <View style={{ marginTop: spacing[2], gap: GAP }}>
        {weeks.map((cells, week) => (
          <View key={week} style={{ flexDirection: "row", gap: GAP }}>
            {cells.map((cell, index) =>
              cell === null ? (
                <View key={index} style={{ flex: 1 }} />
              ) : (
                <DayCell
                  key={cell.date}
                  cell={cell}
                  today={cell.date === today}
                  mark={markOf.get(cell.date)}
                />
              ),
            )}
          </View>
        ))}
      </View>
    </>
  );
}

function DayCell({
  cell,
  today,
  mark,
}: {
  readonly cell: CalendarCell;
  readonly today: boolean;
  readonly mark: DayMark | undefined;
}) {
  const { palette } = useTheme();
  const { day } = cell;
  const state = day?.state;

  return (
    <View
      accessible={day !== undefined}
      accessibilityRole={day === undefined ? undefined : "image"}
      accessibilityLabel={day === undefined ? undefined : dayAria(day, mark)}
      aria-hidden={day === undefined}
      style={[
        {
          flex: 1,
          aspectRatio: 1,
          borderRadius: radii.cell,
          alignItems: "center",
          justifyContent: "center",
        },
        state === undefined || (state === "missed" && today)
          ? null
          : stateLook(palette, state),
      ]}
    >
      <Text
        style={[
          type.note,
          {
            fontVariant: ["tabular-nums"],
            color:
              state === "onTime"
                ? palette.paperCard
                : state === "late"
                  ? palette.ink
                  : palette.ink2,
          },
        ]}
      >
        {formatDayNumber(cell.date)}
      </Text>
      {mark === undefined ? null : <Mark mark={mark} inset={3} />}
    </View>
  );
}
