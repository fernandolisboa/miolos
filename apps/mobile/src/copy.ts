import { formatDayAndMonth } from "@miolos/play/i18n";

const storedDay = (because: string, date: string) =>
  `${because} Este é o dia ${formatDayAndMonth(date)}; os jogos que você já abriu continuam aqui.`;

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
  offline: {
    title: "Cadê a internet?",
    storedDay: (date: string) => storedDay("Sem conexão.", date),
  },
  serverFault: {
    title: "Deu ruim do nosso lado.",
    body: "Não deu para buscar os jogos de hoje. Tente de novo daqui a pouco.",
    storedDay: (date: string) =>
      storedDay("Não deu para atualizar agora.", date),
  },
  daily: {
    loading: "Buscando o puzzle…",
    loadingDay: "Buscando os jogos de hoje…",
    pastDay: (date: string) =>
      `Virou o dia! Este puzzle é de ${formatDayAndMonth(date)}.`,
    openToday: "Abrir o de hoje",
    elsewhere: {
      completed: "Este você já fez.",
      played: "Este você já jogou.",
      body: "O resultado está na sua conta; as jogadas não estão neste aparelho.",
    },
  },
  archive: {
    loading: "Abrindo o arquivo…",
    offline:
      "Sem conexão. O arquivo espera a internet voltar; o modo livre funciona assim mesmo.",
    serverFault: "Não deu para abrir o arquivo. Tente de novo daqui a pouco.",
    missing: {
      title: "Este não está mais aqui.",
      body: "O arquivo não tem esse puzzle. Os outros dias continuam no calendário.",
    },
  },
  update: {
    title: "Saiu Miolos novo",
    body: "Esta versão ficou na edição de ontem. Baixe a nova para continuar jogando.",
    open: { ios: "Abrir a App Store", android: "Abrir o Google Play" },
  },
} as const;
