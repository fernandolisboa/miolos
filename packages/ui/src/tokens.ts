const lightColors = {
  paperDesk: "#F7F2E9",
  paperCard: "#FBF7EF",
  paperTint: "#F1EADD",
  ink: "#211D19",
  ink2: "#6E6659",
  line: "#D8D0C2",
  lineSoft: "#E4DCCB",
  accentApp: "#9E3B2F",
  accentTermo: "#8D6212",
  accentSudoku: "#2E4E7E",
  accentNonogram: "#B5563C",
  accentBinairo: "#4E6B52",
  accentCrossword: "#6B4560",
  accentQueens: "#7A569C",
  accentMinesweeper: "#1E6E7C",
  queensRegion1: "#EECFAE",
  queensRegion2: "#F8C8D0",
  queensRegion3: "#C1DCBF",
  queensRegion4: "#B8DAE7",
  queensRegion5: "#E7CDE4",
  queensRegion6: "#FACABB",
  queensRegion7: "#B3DDD4",
  queensRegion8: "#D8D6B0",
  queensRegion9: "#CDD4EC",
  mine1: "#2B4FA3",
  mine2: "#2F6B2F",
  mine3: "#B3261E",
  mine4: "#1F2D6B",
  mine5: "#7A2A1E",
  mine6: "#1F6B6B",
  mine7: "#211D19",
  mine8: "#5B5448",
  cellCover: "#FBF7EF",
  cellOpen: "#E4DBC8",
  cellBlock: "#211D19",
  toneK: "#2B2622",
  toneE: "#8C857C",
  toneL: "#D2CCC2",
  toneN: "#7A4B2C",
  toneT: "#D9AE7E",
  toneR: "#C8402F",
  toneO: "#E07A2C",
  toneY: "#E7B622",
  toneG: "#62A23D",
  toneD: "#2F6B3C",
  toneS: "#7DB5DA",
  toneB: "#2F5C9C",
  toneP: "#7B4BA0",
  toneM: "#E48BA6",
  inkOnToneK: "#FBF7EF",
  inkOnToneE: "#211D19",
  inkOnToneL: "#211D19",
  inkOnToneN: "#FBF7EF",
  inkOnToneT: "#211D19",
  inkOnToneR: "#FBF7EF",
  inkOnToneO: "#211D19",
  inkOnToneY: "#211D19",
  inkOnToneG: "#211D19",
  inkOnToneD: "#FBF7EF",
  inkOnToneS: "#211D19",
  inkOnToneB: "#FBF7EF",
  inkOnToneP: "#FBF7EF",
  inkOnToneM: "#211D19",
  accentSudokuText: "#2E4E7E",
  accentBinairoText: "#4E6B52",
};

export type Palette = Readonly<Record<keyof typeof lightColors, string>>;

export const light: Palette = lightColors;

export const dark: Palette = {
  paperDesk: "#16130F",
  paperCard: "#1D1914",
  paperTint: "#231F19",
  ink: "#EAE3D5",
  ink2: "#A29A8A",
  line: "#3A352E",
  lineSoft: "#2C2822",
  accentApp: "#CC6255",
  accentTermo: "#AC7816",
  accentSudoku: "#5883C2",
  accentNonogram: "#C4684E",
  accentBinairo: "#658B6A",
  accentCrossword: "#BD7F9D",
  accentQueens: "#B48AD8",
  accentMinesweeper: "#3FA0B0",
  queensRegion1: "#3F301D",
  queensRegion2: "#462B32",
  queensRegion3: "#253727",
  queensRegion4: "#1C363F",
  queensRegion5: "#3C2E3D",
  queensRegion6: "#462C25",
  queensRegion7: "#1A3734",
  queensRegion8: "#33341E",
  queensRegion9: "#2C3242",
  mine1: "#7FA0F0",
  mine2: "#6FBF6F",
  mine3: "#F07A70",
  mine4: "#9FA8E8",
  mine5: "#D9917F",
  mine6: "#5FC0C0",
  mine7: "#EAE3D5",
  mine8: "#A29A8A",
  cellCover: "#3A332A",
  cellOpen: "#0F0D0A",
  cellBlock: "#4A443B",
  toneK: "#5C544B",
  toneE: "#9A938A",
  toneL: "#CFC8BC",
  toneN: "#9A6440",
  toneT: "#D9AE7E",
  toneR: "#D9594A",
  toneO: "#E8893F",
  toneY: "#E9BC38",
  toneG: "#74B04F",
  toneD: "#3F8A4E",
  toneS: "#86BDE0",
  toneB: "#4F7FC4",
  toneP: "#9A6CC2",
  toneM: "#E99AB2",
  inkOnToneK: "#EAE3D5",
  inkOnToneE: "#1D1914",
  inkOnToneL: "#1D1914",
  inkOnToneN: "#FBF7EF",
  inkOnToneT: "#1D1914",
  inkOnToneR: "#1D1914",
  inkOnToneO: "#1D1914",
  inkOnToneY: "#1D1914",
  inkOnToneG: "#1D1914",
  inkOnToneD: "#0B0907",
  inkOnToneS: "#1D1914",
  inkOnToneB: "#16130F",
  inkOnToneP: "#16130F",
  inkOnToneM: "#1D1914",
  accentSudokuText: "#5E87C4",
  accentBinairoText: "#68906E",
};

export const dotTexture = {
  color: { light: "rgba(33,29,25,0.06)", dark: "rgba(234,227,213,0.06)" },
  size: 26,
} as const;

export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  11: 44,
  12: 48,
} as const;

export const radii = { base: 6, cell: 5, tape: 2 } as const;

export const shadows = { sm: 3, md: 4, lg: 6 } as const;

export const durations = { fast: 150, base: 200, slow: 250 } as const;

export const easeSettle = [0.2, 0.8, 0.3, 1.05] as const;

export const touchTargetMin = 44;

export const rotateCardMax = 2.4;

export interface TextStyle {
  readonly family: "ui" | "display";
  readonly weight: number;
  readonly size: number;
  readonly lineHeight: number;
}

export const typography = {
  kicker: { family: "ui", weight: 600, size: 11, lineHeight: 1 },
  body: { family: "ui", weight: 400, size: 14, lineHeight: 1.5 },
  button: { family: "ui", weight: 600, size: 14, lineHeight: 1 },
  cardTitle: { family: "display", weight: 550, size: 30, lineHeight: 1.1 },
  screenTitle: { family: "display", weight: 550, size: 54, lineHeight: 1 },
  numeralLg: { family: "display", weight: 600, size: 44, lineHeight: 1 },
} as const satisfies Record<string, TextStyle>;
