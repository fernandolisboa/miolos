"use client";

import type { DayMark, StatsCalendarResponse } from "@miolos/core";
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

import pageStyles from "./page.module.css";
import styles from "./stats-calendar.module.css";

export function StatsCalendar({
  calendar,
  fullDates,
}: {
  readonly calendar: StatsCalendarResponse | undefined;
  readonly fullDates: readonly string[] | undefined;
}) {
  const copy = messages.stats.calendar;
  if (calendar === undefined || fullDates === undefined) {
    return (
      <section className={styles.calendar} data-stats-state="skeleton">
        <h2 className={pageStyles.sectionHeading}>{copy.title}</h2>
        <div aria-hidden className={styles.calendarSkeleton} />
      </section>
    );
  }

  // The server's days end on its own today.
  const today = calendar.days.at(-1)?.date;
  const markOf = marksByDate(calendar.days, fullDates);
  return (
    <section className={styles.calendar} data-stats-state="value">
      <h2 className={pageStyles.sectionHeading}>{copy.title}</h2>

      <div className={styles.legend}>
        {LEGEND_STATES.map((state) => (
          <span key={state} className={styles.legendItem}>
            <span
              aria-hidden
              className={styles.legendSwatch}
              data-state={state}
            />
            {copy.legend[state]}
          </span>
        ))}
        {shownMarks(markOf).map((mark) => (
          <span key={mark} className={styles.legendItem}>
            <span
              aria-hidden
              className={styles.legendSwatch}
              data-state="onTime"
            >
              <span className={styles.mark} data-mark={mark} />
            </span>
            {messages.dayMark[mark]}
          </span>
        ))}
      </div>
      <div className={styles.months}>
        {calendarMonths(calendar.days).map((month) => (
          <MonthGrid
            key={month.month}
            month={month}
            today={today}
            markOf={markOf}
          />
        ))}
      </div>
    </section>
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
  return (
    <div className={styles.month}>
      <h3 className={styles.monthTitle}>{formatMonth(month.month)}</h3>
      <div aria-hidden className={styles.weekdays}>
        {messages.stats.calendar.weekdays.map((weekday, index) => (
          <span key={index} className={styles.weekday}>
            {weekday}
          </span>
        ))}
      </div>
      <div className={styles.monthGrid}>
        {month.cells.map((cell, index) =>
          cell === null ? (
            <span key={index} aria-hidden className={styles.dayPad} />
          ) : (
            <DayCell
              key={cell.date}
              cell={cell}
              today={cell.date === today}
              mark={markOf.get(cell.date)}
            />
          ),
        )}
      </div>
    </div>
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
  const numeral = (
    <span aria-hidden className={`${styles.dayNumeral} tabular-nums`}>
      {formatDayNumber(cell.date)}
    </span>
  );
  if (cell.day === undefined) {
    return (
      <span aria-hidden className={styles.day}>
        {numeral}
      </span>
    );
  }

  const { day } = cell;
  return (
    <span
      role="img"
      aria-label={dayAria(day, mark)}
      className={styles.day}
      data-state={day.state}
      data-mark={mark}
      data-today={today ? "" : undefined}
    >
      {numeral}
      {mark !== undefined && (
        <span aria-hidden className={styles.mark} data-mark={mark} />
      )}
    </span>
  );
}
