export const inkOnAccent = {
  termo: "paperDesk",
  sudoku: "paperDesk",
  nonogram: "paperCard",
  binairo: "paperDesk",
  crossword: "paperDesk",
  queens: "paperDesk",
  minesweeper: "paperDesk",
} as const satisfies Record<string, "paperDesk" | "paperCard">;
