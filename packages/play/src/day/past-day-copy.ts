import { formatDayAndMonth } from "../i18n";

export const pastDayCopy = {
  pastDay: (date: string) =>
    `Virou o dia! Este puzzle é de ${formatDayAndMonth(date)}.`,
  openToday: "Abrir o de hoje",
};
