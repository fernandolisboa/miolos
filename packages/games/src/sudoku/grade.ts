import {
  CLASSIC_GEOMETRY,
  CLASSIC_LAYOUT,
  COLUMN_UNITS,
  EXTRA_UNITS,
  POPCOUNT,
  REGION_UNITS,
  ROW_UNITS,
  assertSudokuGrid,
  colOf,
  geometryFor,
  rowOf,
} from "./board";
import type { SudokuGeometry } from "./board";
import type {
  SudokuGrade,
  SudokuGrid,
  SudokuLayout,
  SudokuTier,
} from "./types";

export type SudokuTechnique =
  | "nakedSingle"
  | "hiddenSingle"
  | "pointing"
  | "claiming"
  | "nakedPair"
  | "hiddenPair"
  | "nakedTriple"
  | "hiddenTriple"
  | "xWingRows"
  | "xWingCols";

type SudokuSingle = "nakedSingle" | "hiddenSingle";

type SudokuElimination = Exclude<SudokuTechnique, SudokuSingle>;

const TECHNIQUE_TIER: Readonly<Record<SudokuTechnique, SudokuTier>> = {
  nakedSingle: 1,
  hiddenSingle: 2,
  pointing: 3,
  claiming: 3,
  nakedPair: 4,
  hiddenPair: 4,
  nakedTriple: 5,
  hiddenTriple: 5,
  xWingRows: 5,
  xWingCols: 5,
};

export interface GradeResult {
  readonly grade: SudokuGrade;

  readonly solved: readonly number[] | null;

  readonly techniques: ReadonlySet<SudokuTechnique>;
}

export interface SudokuUnit {
  readonly kind: "row" | "column" | "box" | "diagonal";
  readonly index: number;
}

export interface SudokuStep {
  readonly index: number;
  readonly digit: number;
  readonly technique: SudokuSingle;
  readonly unit: SudokuUnit | null;
  readonly cells: readonly number[];
  readonly after: SudokuElimination | null;
}

type LadderStep =
  | {
      readonly technique: SudokuSingle;
      readonly placed: {
        readonly index: number;
        readonly digit: number;
        readonly unit: number | null;
      };
    }
  | { readonly technique: SudokuElimination; readonly placed: null };

interface Ladder {
  readonly grid: readonly number[];
  remaining(): number;
  step(): LadderStep | null;
}

function createLadder(
  givens: readonly number[],
  geometry: SudokuGeometry,
): Ladder {
  const { units, peers, unitsOf, regionOf, extraBits } = geometry;
  const val = [...givens];
  const used = new Array<number>(units.length).fill(0);
  for (let i = 0; i < 81; i += 1) {
    const v = val[i]!;
    if (v !== 0) {
      for (const u of unitsOf[i]!) {
        used[u] = used[u]! | (1 << (v - 1));
      }
    }
  }
  const cand = new Array<number>(81).fill(0);
  let empties = 0;
  for (let i = 0; i < 81; i += 1) {
    if (val[i]! === 0) {
      let taken = 0;
      for (const u of unitsOf[i]!) {
        taken |= used[u]!;
      }
      cand[i] = ~taken & 0x1ff;
      empties += 1;
    }
  }

  // homes[u][d] is a position mask (bit k = the unit's kth cell), rebuilt only when
  // stale, because the generator spends its time here (ADR-0184). It stays right only
  // while every candidate is removed through `strike`.
  const homes = units.map(() => new Array<number>(9).fill(0));
  const fresh = new Array<boolean>(units.length).fill(false);

  const strike = (i: number, mask: number): boolean => {
    if ((cand[i]! & mask) === 0) {
      return false;
    }
    cand[i] = cand[i]! & ~mask;
    for (const u of unitsOf[i]!) {
      fresh[u] = false;
    }
    return true;
  };

  const homesOf = (u: number): readonly number[] => {
    const own = homes[u]!;
    if (!fresh[u]!) {
      fresh[u] = true;
      own.fill(0);
      for (let k = 0; k < 9; k += 1) {
        for (let m = cand[units[u]![k]!]!; m !== 0; m &= m - 1) {
          const d = 31 - Math.clz32(m & -m);
          own[d] = own[d]! | (1 << k);
        }
      }
    }
    return own;
  };

  const place = (i: number, d: number): void => {
    const bit = 1 << (d - 1);
    val[i] = d;
    strike(i, 0x1ff);
    empties -= 1;
    for (const p of peers[i]!) {
      strike(p, bit);
    }
  };

  const nakedSingle = (): LadderStep | null => {
    for (let i = 0; i < 81; i += 1) {
      if (val[i]! === 0 && POPCOUNT[cand[i]!]! === 1) {
        const digit = 32 - Math.clz32(cand[i]!);
        place(i, digit);
        return {
          technique: "nakedSingle",
          placed: { index: i, digit, unit: null },
        };
      }
    }
    return null;
  };

  const hiddenSingle = (): LadderStep | null => {
    for (let u = 0; u < units.length; u += 1) {
      const at = homesOf(u);
      for (let d = 0; d < 9; d += 1) {
        if (POPCOUNT[at[d]!]! === 1) {
          const index = units[u]![31 - Math.clz32(at[d]!)]!;
          place(index, d + 1);
          return {
            technique: "hiddenSingle",
            placed: { index, digit: d + 1, unit: u },
          };
        }
      }
    }
    return null;
  };

  const clearOutside = (
    cells: readonly number[],
    bit: number,
    keep: readonly number[],
  ): boolean => {
    let removed = false;
    for (const i of cells) {
      if (!keep.includes(i) && strike(i, bit)) {
        removed = true;
      }
    }
    return removed;
  };

  // `mask` holds digits (bit d = digit d + 1), `keep` positions in the unit.
  const clearUnit = (
    unit: readonly number[],
    mask: number,
    keep: number,
  ): boolean => {
    let removed = false;
    for (let k = 0; k < 9; k += 1) {
      const i = unit[k]!;
      if ((keep & (1 << k)) === 0 && strike(i, mask)) {
        removed = true;
      }
    }
    return removed;
  };

  const lineOf = (
    cells: readonly number[],
    at: number,
    line: (i: number) => number,
  ): number => {
    if (at === 0) {
      return -1;
    }
    const first = line(cells[31 - Math.clz32(at)]!);
    for (let m = at; m !== 0; m &= m - 1) {
      if (line(cells[31 - Math.clz32(m & -m)]!) !== first) {
        return -1;
      }
    }
    return first;
  };

  const clearLine = (
    kind: number,
    line: number,
    d: number,
    keep: readonly number[],
  ): boolean => line !== -1 && clearOutside(units[kind + line]!, 1 << d, keep);

  const regionAt = (i: number): number => regionOf[i]!;

  // The step order leaves no single by the time locked candidates run, so a digit
  // has no home in a unit or at least two.
  const claimRegion = (u: number): boolean => {
    const unit = units[u]!;
    for (let d = 0; d < 9; d += 1) {
      const region = lineOf(unit, homesOf(u)[d]!, regionAt);
      if (clearLine(REGION_UNITS, region, d, unit)) {
        return true;
      }
    }
    return false;
  };

  const lockedCandidates = (): LadderStep | null => {
    for (let b = REGION_UNITS; b < EXTRA_UNITS; b += 1) {
      const region = units[b]!;
      for (let d = 0; d < 9; d += 1) {
        const at = homesOf(b)[d]!;
        if (
          clearLine(ROW_UNITS, lineOf(region, at, rowOf), d, region) ||
          clearLine(COLUMN_UNITS, lineOf(region, at, colOf), d, region)
        ) {
          return { technique: "pointing", placed: null };
        }
      }
    }
    for (let li = 0; li < REGION_UNITS; li += 1) {
      if (claimRegion(li)) {
        return { technique: "claiming", placed: null };
      }
    }
    if (units.length === EXTRA_UNITS) {
      return null;
    }
    for (let b = REGION_UNITS; b < EXTRA_UNITS; b += 1) {
      const region = units[b]!;
      for (let d = 0; d < 9; d += 1) {
        const at = homesOf(b)[d]!;
        let shared = at === 0 ? 0 : -1;
        for (let m = at; m !== 0; m &= m - 1) {
          shared &= extraBits[region[31 - Math.clz32(m & -m)]!]!;
        }
        for (let m = shared; m !== 0; m &= m - 1) {
          const extra = units[EXTRA_UNITS + 31 - Math.clz32(m & -m)]!;
          if (clearOutside(extra, 1 << d, region)) {
            return { technique: "pointing", placed: null };
          }
        }
      }
    }
    for (let e = EXTRA_UNITS; e < units.length; e += 1) {
      if (claimRegion(e)) {
        return { technique: "claiming", placed: null };
      }
    }
    return null;
  };

  const isPairCell = (i: number): boolean => POPCOUNT[cand[i]!]! === 2;

  const isTripleCell = (i: number): boolean =>
    isPairCell(i) || POPCOUNT[cand[i]!]! === 3;

  const pairs = (): LadderStep | null => {
    for (let u = 0; u < units.length; u += 1) {
      const unit = units[u]!;
      for (let a = 0; a < 9; a += 1) {
        const cellA = unit[a]!;
        if (!isPairCell(cellA)) {
          continue;
        }
        for (let b = a + 1; b < 9; b += 1) {
          const cellB = unit[b]!;
          if (
            isPairCell(cellB) &&
            cand[cellA]! === cand[cellB]! &&
            clearUnit(unit, cand[cellA], (1 << a) | (1 << b))
          ) {
            return { technique: "nakedPair", placed: null };
          }
        }
      }
      const at = homesOf(u);
      for (let d1 = 0; d1 < 8; d1 += 1) {
        const pair = at[d1]!;
        if (POPCOUNT[pair]! !== 2) {
          continue;
        }
        for (let d2 = d1 + 1; d2 < 9; d2 += 1) {
          if (at[d2]! !== pair) {
            continue;
          }
          const mask = (1 << d1) | (1 << d2);
          let changed = false;
          for (let k = 0; k < 9; k += 1) {
            if ((pair & (1 << k)) !== 0 && strike(unit[k]!, ~mask)) {
              changed = true;
            }
          }
          if (changed) {
            return { technique: "hiddenPair", placed: null };
          }
        }
      }
    }
    return null;
  };

  const triples = (): LadderStep | null => {
    for (let u = 0; u < units.length; u += 1) {
      const unit = units[u]!;
      for (let a = 0; a < 9; a += 1) {
        if (!isTripleCell(unit[a]!)) {
          continue;
        }
        for (let b = a + 1; b < 9; b += 1) {
          if (!isTripleCell(unit[b]!)) {
            continue;
          }
          const pair = cand[unit[a]!]! | cand[unit[b]!]!;
          for (let c = b + 1; c < 9; c += 1) {
            if (!isTripleCell(unit[c]!)) {
              continue;
            }
            const union = pair | cand[unit[c]!]!;
            if (
              POPCOUNT[union]! === 3 &&
              clearUnit(unit, union, (1 << a) | (1 << b) | (1 << c))
            ) {
              return { technique: "nakedTriple", placed: null };
            }
          }
        }
      }
      const at = homesOf(u);
      for (let d1 = 0; d1 < 7; d1 += 1) {
        if (at[d1]! === 0) {
          continue;
        }
        for (let d2 = d1 + 1; d2 < 8; d2 += 1) {
          const two = at[d1]! | at[d2]!;
          if (at[d2]! === 0 || POPCOUNT[two]! > 3) {
            continue;
          }
          for (let d3 = d2 + 1; d3 < 9; d3 += 1) {
            const three = two | at[d3]!;
            if (at[d3]! === 0 || POPCOUNT[three]! !== 3) {
              continue;
            }
            const mask = (1 << d1) | (1 << d2) | (1 << d3);
            let changed = false;
            for (let k = 0; k < 9; k += 1) {
              if ((three & (1 << k)) !== 0 && strike(unit[k]!, ~mask)) {
                changed = true;
              }
            }
            if (changed) {
              return { technique: "hiddenTriple", placed: null };
            }
          }
        }
      }
    }
    return null;
  };

  const xWing = (lines: number): LadderStep | null => {
    for (let d = 0; d < 9; d += 1) {
      for (let x = 0; x < 9; x += 1) {
        const at = homesOf(lines + x)[d]!;
        if (POPCOUNT[at]! !== 2) {
          continue;
        }
        for (let y = x + 1; y < 9; y += 1) {
          if (homesOf(lines + y)[d]! !== at) {
            continue;
          }
          let removed = false;
          for (let a = 0; a < 9; a += 1) {
            if (
              a !== x &&
              a !== y &&
              clearUnit(units[lines + a]!, 1 << d, ~at)
            ) {
              removed = true;
            }
          }
          if (removed) {
            return {
              technique: lines === ROW_UNITS ? "xWingRows" : "xWingCols",
              placed: null,
            };
          }
        }
      }
    }
    return null;
  };

  return {
    grid: val,
    remaining: () => empties,
    step: () =>
      nakedSingle() ??
      hiddenSingle() ??
      lockedCandidates() ??
      pairs() ??
      triples() ??
      xWing(ROW_UNITS) ??
      xWing(COLUMN_UNITS),
  };
}

export function gradeInternal(
  givens: readonly number[],
  geometry: SudokuGeometry = CLASSIC_GEOMETRY,
): GradeResult {
  const ladder = createLadder(givens, geometry);
  const techniques = new Set<SudokuTechnique>();
  let grade: SudokuTier = 1;
  while (ladder.remaining() > 0) {
    const step = ladder.step();
    if (step === null) {
      return { grade: "beyond", solved: null, techniques };
    }
    techniques.add(step.technique);
    const tier = TECHNIQUE_TIER[step.technique];
    grade = tier > grade ? tier : grade;
  }
  return { grade, solved: ladder.grid, techniques };
}

// Whether techniques up to `tier` write an emptied cell back. If they do, the grid is
// again the one it was emptied from, so the rest need not be played, see ADR-0184.
export function regains(
  grid: readonly number[],
  cell: number,
  tier: SudokuTier,
  geometry: SudokuGeometry,
): boolean {
  const ladder = createLadder(grid, geometry);
  for (;;) {
    const step = ladder.step();
    if (step === null || TECHNIQUE_TIER[step.technique] > tier) {
      return false;
    }
    if (step.placed?.index === cell) {
      return true;
    }
  }
}

export function nextSudokuStep(
  grid: SudokuGrid,
  layout: SudokuLayout = CLASSIC_LAYOUT,
): SudokuStep | null {
  assertSudokuGrid(grid);
  const geometry = geometryFor(layout);
  const ladder = createLadder(grid, geometry);
  let after: SudokuElimination | null = null;
  while (ladder.remaining() > 0) {
    const step = ladder.step();
    if (step === null) {
      return null;
    }
    if (step.placed !== null) {
      const { index, digit, unit } = step.placed;
      return {
        index,
        digit,
        technique: step.technique,
        unit: unit === null ? null : unitOf(unit),
        cells: unit === null ? geometry.peers[index]! : geometry.units[unit]!,
        after,
      };
    }
    if (
      after === null ||
      TECHNIQUE_TIER[step.technique] > TECHNIQUE_TIER[after]
    ) {
      after = step.technique;
    }
  }
  return null;
}

function unitOf(unit: number): SudokuUnit {
  if (unit < COLUMN_UNITS) {
    return { kind: "row", index: unit - ROW_UNITS };
  }
  if (unit < REGION_UNITS) {
    return { kind: "column", index: unit - COLUMN_UNITS };
  }
  return unit < EXTRA_UNITS
    ? { kind: "box", index: unit - REGION_UNITS }
    : { kind: "diagonal", index: unit - EXTRA_UNITS };
}

export function gradeSudoku(givens: SudokuGrid): SudokuGrade {
  assertSudokuGrid(givens);
  return gradeInternal(givens).grade;
}
