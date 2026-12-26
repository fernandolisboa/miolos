import { typography } from "@miolos/ui/tokens";
import { StyleSheet } from "react-native";

// Each family is one embedded file that already carries its weight and slant.
function face(family: string, size: number, lineHeight: number) {
  return {
    fontFamily: family,
    fontSize: size,
    lineHeight: Math.round(size * lineHeight),
    includeFontPadding: false,
  };
}

// CSS line-height 1 clips descenders in a native text box, hence 1.2.
const TIGHT = 1.2;

export const type = StyleSheet.create({
  kicker: {
    ...face("InstrumentSans-600", typography.kicker.size, TIGHT),
    letterSpacing: typography.kicker.size * 0.16,
    textTransform: "uppercase",
  },
  body: face(
    "InstrumentSans-400",
    typography.body.size,
    typography.body.lineHeight,
  ),
  note: face("InstrumentSans-400", 13, 1.5),
  button: face("InstrumentSans-600", typography.button.size, TIGHT),
  screenTitle: face("Fraunces-550-34", 34, TIGHT),
  playTitle: face("Fraunces-550-28", 28, TIGHT),
  cardTitle: face("Fraunces-550-20", 20, TIGHT),
  dialogTitle: face("Fraunces-550-22", 22, TIGHT),
  errorTitle: face("Fraunces-550-30", 30, TIGHT),
  archiveMonth: face("Fraunces-550-20", 19, TIGHT),
  archiveGame: face("Fraunces-550-26", 26, TIGHT),
  lateDay: face("Fraunces-600-40", 40, 1.15),
  stamp: face("Fraunces-600i-30", 30, TIGHT),
  bestTime: face("Fraunces-550i-20", 20, TIGHT),
  invitation: face("Fraunces-550i-20", 20, TIGHT),
  tagline: face("Fraunces-400i-13", 13, 1.35),
  date: face("Fraunces-450-20", 19, 1.25),
  streakNumeral: face("Fraunces-600-30", 30, TIGHT),
  doneGame: face("Fraunces-550-20", 17, TIGHT),
  cell: face("Fraunces-400-20", 20, TIGHT),
  cellEntry: face("Fraunces-500-20", 20, TIGHT),
  cellGiven: face("Fraunces-600-20", 20, TIGHT),
  digitKey: face("Fraunces-600-26", 26, TIGHT),
  sudokuEntry: face("Fraunces-450-20", 20, TIGHT),
  sudokuKey: face("Fraunces-600-22", 22, TIGHT),
  pencilNote: face("InstrumentSans-500", 13, TIGHT),
  pencilNoteMatch: face("InstrumentSans-700", 13, TIGHT),
  clue: face("InstrumentSans-600", 11, TIGHT),
  tip: face("Fraunces-600i-14", 14, TIGHT),
  wordmark: face("Fraunces-600i-24", 24, TIGHT),
  hubWordmark: face("Fraunces-600i-28", 28, TIGHT),
});
