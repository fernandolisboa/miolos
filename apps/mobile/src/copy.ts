import { pastDayCopy } from "@miolos/play/day/past-day-copy";
import { formatDayAndMonth } from "@miolos/play/i18n";

const storedDay = (because: string, date: string) =>
  `${because} Este é o dia ${formatDayAndMonth(date)}; os jogos que você já abriu continuam aqui.`;

export const copy = {
  wordmark: "Miolos",
  fromSite: {
    invite: "Já joga no site? Traga a sua sequência para cá.",
    ended:
      "Este celular saiu da sua conta. Se ela ainda existe, é só entrar de novo.",
  },
  signIn: {
    lead: "Já joga no site com e-mail? Use o mesmo aqui e a sequência vem junto. Ainda não tem? Vincule um, e ela ganha um plano B.",
    goesAlong: "O que você já jogou neste celular vai junto.",
    send: "Me manda o código",
    notSent: "O código não saiu. Tente de novo.",
    sent: (email: string) =>
      `Mandamos um código para ${email}. Não chegou? Olhe no spam.`,
    codeLabel: "Código de 8 números",
    enter: "Entrar",
    entering: "Entrando…",
    again: "Mandar outro código",
    otherEmail: "Usar outro e-mail",
    missing: "Faltou número: são 8.",
    wrong: "Esse código não bateu. Confira e tente de novo.",
    expired: "Esse código já não vale. Peça outro que a gente manda.",
    failed:
      "Não deu para entrar agora. Tente de novo; se não for, peça outro código.",
    twoAccounts:
      "Este e-mail é de outra conta, e a deste celular já entra com o Google. Para juntar, desconecte o Google no site, em Ajustes, e peça outro código.",
    siteToo:
      "Joga no site também? Vincule este mesmo e-mail lá, em Ajustes, e vira tudo uma conta só.",
  },
  signOut: {
    start: "Sair neste celular",
    confirmTitle: "Sair da conta neste celular?",
    confirmBody:
      "A sua sequência fica guardada: entre com o mesmo e-mail e ela volta. Aqui o Miolos começa do zero, e partida pela metade fica para trás.",
    confirm: "Sair",
    busy: "Saindo…",
    cancel: "Cancelar",
    done: "Você saiu. Até a próxima!",
    error:
      "Não deu para sair agora, e nada mudou. Confira a internet e tente de novo.",
  },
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
    ...pastDayCopy,
  },
  share: {
    failed: "Não deu para abrir o compartilhamento. Tente de novo.",
  },
  settings: {
    haptics: {
      heading: "Vibração",
      label: "Vibrar ao jogar",
      hint: "Um toque leve a cada jogada, e outro mais forte quando você erra ou vence.",
    },
    hints: {
      firstValue: "O primeiro toque põe este número; o segundo põe o outro.",
      questionMarks:
        "Segurar uma casa com bandeira troca por uma interrogação; segurar de novo limpa.",
    },
  },
  deleteAccount: {
    gone: "A sua conta já não estava aberta neste celular. Se você ainda entra nela em outro lugar, exclua por lá.",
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
