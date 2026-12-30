import type { Game } from "@miolos/core";
import {
  CELL,
  CELL_LINES,
  thumbnailLayout,
  THUMBNAILS,
  type CellKind,
  type ThumbnailCell,
} from "@miolos/play/hub/thumbnails";
import { accentKey, inkOnAccent } from "@miolos/ui/accents";
import { shadows, type Palette } from "@miolos/ui/tokens";
import { memo } from "react";
import { View } from "react-native";
import Svg, { G, Path, Rect, Text } from "react-native-svg";

import { Flag } from "../minesweeper/glyphs";
import { Crown } from "../queens/queens-cell";
import { accentTint, alpha, mix, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";

export const THUMBNAIL_SIZE = 72;
const PADDING = THUMBNAIL_SIZE * 0.06;
const DRAWING = THUMBNAIL_SIZE - 2 * (PADDING + 1);
const GLYPH_SIZE = 7.5;
// react-native-svg has no central baseline on Android: this centres a capital by hand.
const BASELINE = CELL / 2 + GLYPH_SIZE * 0.355;

interface CellLook {
  readonly fill: string;
  readonly edge?: string;
  readonly edgeWidth?: number;
  readonly glyph?: string;
  readonly dash?: string;
}

function looksOf(
  palette: Palette,
  game: Game,
): Readonly<Record<CellKind, CellLook>> {
  const { ink, paperDesk, paperTint } = palette;
  const accent = palette[accentKey[game]];
  const onAccent = palette[inkOnAccent[game]];
  const outlined = { fill: paperDesk, edge: ink, edgeWidth: 1.2 };
  const accented = { fill: accent, edge: accent, glyph: onAccent };
  const region = (fill: string) => ({ fill, edge: alpha(ink, 0.3) });
  const open = { fill: palette.cellOpen, edge: "none" };
  return {
    paper: { fill: paperDesk },
    correct: { fill: accent, edge: ink, edgeWidth: 1.2, glyph: onAccent },
    present: outlined,
    absent: {
      fill: paperTint,
      edge: palette.lineSoft,
      edgeWidth: 1.2,
      glyph: palette.ink2,
    },
    block: { fill: palette.cellBlock, edge: palette.cellBlock },
    across: { fill: mix(accent, paperDesk, 0.2) },
    given: { fill: paperTint },
    selected: accented,
    one: accented,
    filled: { fill: accent, edge: alpha(ink, 0.5) },
    zero: outlined,
    empty: { fill: paperDesk, dash: "1.5 1" },
    region1: region(palette.queensRegion1),
    region2: region(palette.queensRegion2),
    region3: region(palette.queensRegion3),
    region4: region(palette.queensRegion4),
    region5: region(palette.queensRegion5),
    cover: { fill: palette.cellCover, edge: "none" },
    open,
    count1: { ...open, glyph: palette.mine1 },
    count2: { ...open, glyph: palette.mine2 },
    count3: { ...open, glyph: palette.mine3 },
  };
}

function Details({ kind, mark }: ThumbnailCell) {
  const { palette } = useTheme();
  const line = (d: string, stroke: string, strokeWidth: number) => (
    <Path d={d} fill="none" stroke={stroke} strokeWidth={strokeWidth} />
  );

  return (
    <>
      {kind === "absent" ? line(CELL_LINES.strike, palette.ink, 0.8) : null}
      {kind === "present" ? line(CELL_LINES.underline, palette.ink, 1) : null}
      {kind === "cover" ? (
        <>
          {line(CELL_LINES.light, mix("white", palette.cellCover, 0.4), 0.8)}
          {line(CELL_LINES.dark, mix("black", palette.cellCover, 0.28), 1.2)}
        </>
      ) : null}
      {mark === "crown" ? (
        <G x={2} y={2} scale={6 / 24}>
          <Crown ink={palette.ink} />
        </G>
      ) : null}
      {mark === "flag" ? (
        <G x={1.4} y={1.4} scale={7.2 / 24}>
          <Flag pole={palette.ink} />
        </G>
      ) : null}
    </>
  );
}

export const GameThumbnail = memo(function GameThumbnail({
  game,
}: {
  readonly game: Game;
}) {
  const { palette } = useTheme();
  const { tilt, outlined, ruled, cells } = THUMBNAILS[game];
  const { viewBox, edge, radius, boundaries, at } = thumbnailLayout(game);
  const [, , width, height] = viewBox.split(" ").map(Number);
  const looks = looksOf(palette, game);

  return (
    <View
      testID="thumbnail"
      aria-hidden
      style={{
        width: THUMBNAIL_SIZE,
        height: THUMBNAIL_SIZE,
        justifyContent: "center",
      }}
    >
      <View style={{ transform: [{ rotate: `${tilt}deg` }] }}>
        <Raised
          offset={shadows.sm}
          shadowColor={accentTint(palette, game, 0.22)}
          faceStyle={{
            padding: PADDING,
            backgroundColor: palette.paperCard,
            borderWidth: 1,
            borderColor: palette.line,
          }}
        >
          <Svg
            width={DRAWING}
            height={(DRAWING * height!) / width!}
            viewBox={viewBox}
          >
            {ruled ? <Rect {...edge} fill={palette.line} /> : null}
            {cells.map((cell, index) => {
              const look = looks[cell.kind];
              return (
                <G key={index} testID="thumbnail-cell" {...at(index)}>
                  <Rect
                    width={CELL}
                    height={CELL}
                    rx={radius}
                    fill={look.fill}
                    stroke={look.edge ?? palette.line}
                    strokeWidth={look.edgeWidth ?? 1}
                    strokeDasharray={look.dash}
                  />
                  {cell.glyph === undefined ? null : (
                    <Text
                      x={CELL / 2}
                      y={BASELINE}
                      fontFamily={
                        /\d/.test(cell.glyph)
                          ? type.button.fontFamily
                          : type.cellGiven.fontFamily
                      }
                      fontSize={GLYPH_SIZE}
                      textAnchor="middle"
                      fill={look.glyph ?? palette.ink}
                    >
                      {cell.glyph}
                    </Text>
                  )}
                  <Details {...cell} />
                </G>
              );
            })}
            {boundaries === "" ? null : (
              <Path
                d={boundaries}
                fill="none"
                stroke={palette.ink}
                strokeWidth={1.2}
                strokeLinecap="square"
              />
            )}
            {outlined ? (
              <Rect
                {...edge}
                rx={2}
                fill="none"
                stroke={palette.ink}
                strokeWidth={1.5}
              />
            ) : null}
          </Svg>
        </Raised>
      </View>
    </View>
  );
});
