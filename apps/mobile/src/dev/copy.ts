import type { Freeze } from "./perf";

export const devCopy = {
  gallery: "Galeria",
  engine: "Motor",
  update: "Atualizar",
  game: "Partida",
  sudokuGame: "Partida de Sudoku",
  crosswordGame: "Partida de Cruzadinha",
  engineRunning: "Rodando…",
  enginePassed: "Tudo certo",
  engineResult: (passed: number, total: number) =>
    `Motor: ${passed} de ${total} ok`,
  engineLine: (name: string, ok: boolean, ms: number) =>
    `${ok ? "ok" : "falhou (esperado / obtido)"} · ${name} · ${ms} ms`,
  freeze: ({ name, maxGap, blocked, ms }: Freeze) =>
    `Trava: linha JS presa ${blocked} ms no total, maior intervalo ${maxGap} ms · ${name} fora da linha em ${ms} ms`,
  freezePassed: "Sem travar",
  failedRun: (error: string) => `Medição falhou: ${error}`,
  summary: (
    name: string,
    { n, p50, p95, max }: Readonly<Record<"n" | "p50" | "p95" | "max", number>>,
  ) => `${name} · n ${n} · p50 ${p50} · p95 ${p95} · max ${max}`,
  storageOpen: (ms: number) => `Abrir o banco no início: ${ms} ms`,
  writes: "Gravar 2 KB",
  commit: "Traço: envio até a tela",
  frames: "Traço: intervalo entre quadros da linha JS",
  perfDone: "Medições prontas",
  theme: { label: "Tema", system: "Sistema", light: "Claro", dark: "Escuro" },
  sections: {
    brand: "Marca",
    raised: "Relevo",
    tapedCard: "Cartão com fita",
    button: "Botões",
    paperTag: "Etiquetas",
    chip: "Fichas",
    switch: "Chave",
    playTitle: "Título da partida",
  },
  raised: "Papel sobre papel",
  cardKicker: "Lógica",
  cardTitle: "Sudoku",
  button: {
    accent: "Destaque",
    ink: "Tinta",
    paper: "Papel",
    quiet: "Discreto",
    disabled: (label: string) => `${label} desligado`,
  },
  undo: "Desfazer",
  redo: "Refazer",
  undoOff: "Desfazer desligado",
  redoOff: "Refazer desligado",
  levels: { label: "Nível", easy: "Fácil", medium: "Médio", hard: "Difícil" },
  switch: {
    label: "Mostrar erros",
    on: "Ligado",
    off: "Desligado",
    disabled: "Opção travada",
  },
  rulesLabel: "Como jogar",
  rules:
    "Preencha a grade de modo que cada linha, coluna e bloco tenha os números de 1 a 9, sem repetir.",
} as const;
