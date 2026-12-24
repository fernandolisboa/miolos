import { createContext } from "react";

export interface HintNote {
  readonly text: string;
  readonly cell: number;
}

export const HintContext = createContext<HintNote | null>(null);
