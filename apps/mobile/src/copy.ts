export const copy = {
  wordmark: "Miolos",
  erase: "apagar",
  queens: { place: "pôr rainha" },
  nonogram: { fill: "preencher", paint: "pintar com a cor escolhida" },
  minesweeper: {
    rules:
      "Abra todas as casas sem mina. Cada número conta as minas em volta. Toque para abrir e segure para pôr a bandeira. Num número com as bandeiras certas em volta, um toque abre o resto.",
    marks: {
      flag: "pôr bandeira",
      unflag: "tirar bandeira",
      question: "pôr interrogação",
      unquestion: "apagar interrogação",
    },
  },
  mark: "marcar",
  update: {
    title: "Saiu Miolos novo",
    body: "Esta versão ficou na edição de ontem. Baixe a nova para continuar jogando.",
    open: { ios: "Abrir a App Store", android: "Abrir o Google Play" },
  },
} as const;
