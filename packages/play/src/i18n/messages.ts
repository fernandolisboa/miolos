import {
  FREE_HINTS_PER_PUZZLE,
  type AdminMemberRole,
  type Game,
  type RemoteConfigKey,
} from "@miolos/core";

import { DAY_GAMES } from "../play/day-games";
import { joinList } from "./format";

const wordmark = "Miolos";
const tagline = "puzzles de raciocínio, novos todo dia";
const taglineCapitalised = `${tagline.charAt(0).toUpperCase()}${tagline.slice(1)}`;
const signOff = "Um puzzle novo de cada jogo, todo dia, igual para todo mundo.";
const company = "FILX Tecnologia";
const companyCnpj = "42.352.077/0001-70";
const companyLegal = `FILX Tecnologia Ltda. (CNPJ ${companyCnpj})`;
const contactEmail = "miolos@filx.app";

const gameNames = {
  termo: "Termo",
  crossword: "Cruzadinha",
  sudoku: "Sudoku",
  nonogram: "Nonogram",
  binairo: "Binairo",
  queens: "Rainhas",
  minesweeper: "Campo Minado",
} as const satisfies Record<Game, string>;

const dayGameList = joinList(DAY_GAMES.map((game) => gameNames[game]));

const freePlayDescriptions: Partial<Record<Game, string>> = {
  termo: "Seis tentativas e uma palavra nova a cada partida.",
  minesweeper:
    "Abra as casas sem pisar em nenhuma mina. O clássico, em três níveis.",
};

const back = "← Hoje";
const backAria = "Voltar para Hoje";

const done = "Feito";
const played = "Jogado";

const cellAria = (row: number, column: number, value: 0 | 1 | null) =>
  `linha ${row}, coluna ${column}: ${value === null ? "vazia" : value}`;

interface SudokuCellCopy {
  readonly row: number;
  readonly column: number;
}

type SudokuUnitKind = "row" | "column" | "box" | "region" | "diagonal";

type SudokuArea = Exclude<SudokuUnitKind, "row" | "column">;

const sudokuCell = ({ row, column }: SudokuCellCopy) =>
  `linha ${row}, coluna ${column}`;

const sudokuPlace = (row: number, column: number, where?: string) =>
  where === undefined
    ? sudokuCell({ row, column })
    : `${sudokuCell({ row, column })}, ${where}`;

const cellAriaSudoku = (
  row: number,
  column: number,
  value: number | null,
  where?: string,
) => `${sudokuPlace(row, column, where)}: ${value === null ? "vazia" : value}`;

const sudokuLine = (kind: "row" | "column", cell: SudokuCellCopy) =>
  kind === "row" ? `linha ${cell.row}` : `coluna ${cell.column}`;

const isSudokuLine = (kind: SudokuUnitKind): kind is "row" | "column" =>
  kind === "row" || kind === "column";

const IN_SUDOKU_AREA: Record<SudokuArea, string> = {
  box: "Neste bloco",
  region: "Nesta região",
  diagonal: "Nesta diagonal",
};

const OF_SUDOKU_AREA: Record<SudokuArea, string> = {
  box: "deste bloco",
  region: "desta região",
  diagonal: "desta diagonal",
};

const inSudokuUnit = (kind: SudokuUnitKind, cell: SudokuCellCopy) =>
  isSudokuLine(kind) ? `Na ${sudokuLine(kind, cell)}` : IN_SUDOKU_AREA[kind];

const ofSudokuUnit = (kind: SudokuUnitKind, cell: SudokuCellCopy) =>
  isSudokuLine(kind) ? `da ${sudokuLine(kind, cell)}` : OF_SUDOKU_AREA[kind];

const sudokuSpot = (kind: SudokuUnitKind, cell: SudokuCellCopy) =>
  isSudokuLine(kind)
    ? sudokuLine(kind === "row" ? "column" : "row", cell)
    : sudokuCell(cell);

const SUDOKU_UNIT_NAME: Record<Exclude<SudokuUnitKind, "diagonal">, string> = {
  row: "a linha",
  column: "a coluna",
  box: "o bloco",
  region: "a região",
};

const sudokuUnitList = (units: readonly SudokuUnitKind[]) => {
  const names = units.flatMap((kind) =>
    kind === "diagonal" ? [] : [SUDOKU_UNIT_NAME[kind]],
  );
  const diagonals = units.length - names.length;
  const all =
    diagonals === 0
      ? names
      : [...names, diagonals === 1 ? "a diagonal" : "as duas diagonais"];
  return `${all.slice(0, -1).join(", ")} e ${all.at(-1) ?? ""}`;
};

const CLASSIC_SUDOKU_UNITS: readonly SudokuUnitKind[] = [
  "row",
  "column",
  "box",
];

const sudokuRules =
  "Preencha a grade de 1 a 9. Cada linha, cada coluna e cada bloco de 3×3 tem os nove dígitos, sem repetir nenhum.";

const hintsUsed = (used: number) =>
  used === 0 ? "sem dicas" : used === 1 ? "com 1 dica" : `com ${used} dicas`;

const boardSize = (size: number) => `${size} × ${size}`;

const cellAriaNonogram = (row: number, column: number, value: 0 | 1 | null) =>
  `linha ${row}, coluna ${column}: ${
    value === null ? "vazia" : value === 1 ? "preenchida" : "marcada"
  }`;

const runsText = (
  runs: readonly (number | string)[],
  placed: readonly boolean[],
) =>
  runs.length === 0
    ? "0"
    : runs
        .map((run, i) => (placed[i] === true ? `${run} feito` : run))
        .join(", ");

type LineKind = "row" | "column";

const LINE = {
  row: { name: "linha", across: "coluna" },
  column: { name: "coluna", across: "linha" },
} as const;

const nonogramStep = (
  line: LineKind,
  at: number,
  runs: readonly (number | string)[],
  across: number,
  mark: string,
) => {
  const { name, across: otherName } = LINE[line];
  const cell = `a célula da ${otherName} ${across}`;
  if (runs.length === 0) {
    return `A ${name} ${at} não tem números, então ${cell} fica marcada.`;
  }
  const numbers =
    runs.length === 1
      ? `o número ${runs[0]} só fecha`
      : `os números ${runs.join(", ")} só fecham`;
  return `Na ${name} ${at}, ${numbers} com ${cell} ${mark}.`;
};

const BINAIRO_COUNT_WORDS = ["zero", "um", "dois", "três", "quatro"] as const;

const binairoStep = {
  pair: (line: LineKind, at: number, along: number, value: 0 | 1) =>
    `Na ${LINE[line].name} ${at}, dois ${1 - value} seguidos obrigam um ${value} ao lado, na célula da ${LINE[line].across} ${along}.`,
  gap: (line: LineKind, at: number, along: number, value: 0 | 1) =>
    `Na ${LINE[line].name} ${at}, a célula da ${LINE[line].across} ${along} fica entre dois ${1 - value}, então leva ${value}.`,
  count: (
    line: LineKind,
    at: number,
    along: number,
    value: 0 | 1,
    half: number,
  ) =>
    `A ${LINE[line].name} ${at} já tem ${BINAIRO_COUNT_WORDS[half] ?? half} ${1 - value}, então a célula da ${LINE[line].across} ${along} leva ${value}.`,
  duplicate: (
    line: LineKind,
    at: number,
    along: number,
    value: 0 | 1,
    twin: number,
  ) =>
    `A ${LINE[line].name} ${at} não pode repetir a ${LINE[line].name} ${twin}, então a célula da ${LINE[line].across} ${along} leva ${value}.`,
  lookahead: (row: number, column: number, value: 0 | 1) =>
    `Um ${1 - value} na linha ${row}, coluna ${column} quebraria uma regra logo adiante, então ali vai ${value}.`,
} as const;

const TERMO_TILE = {
  correct: "certa",
  present: "na palavra",
  absent: "fora",
} as const;

const termoRowAria = (
  row: number,
  max: number,
  guess: string,
  tiles: readonly ("correct" | "present" | "absent")[],
) =>
  `tentativa ${row} de ${max}: ${tiles
    .map((tile, index) => `${guess.charAt(index)} ${TERMO_TILE[tile]}`)
    .join(", ")}`;

const termoLetters = (word: string) => word.split("").join(", ");

const letterAria = (letter: string) => `letra ${letter}`;

const QUEENS_CELL = { 1: "rainha", 0: "marcada" } as const;

const QUEENS_TECHNIQUE = {
  regionInRow: "região presa numa só linha ou coluna",
  regionInColumn: "região presa numa só linha ou coluna",
  rowInRegion: "linha ou coluna presa numa só região",
  columnInRegion: "linha ou coluna presa numa só região",
  blocking: "casa que deixaria uma região sem lugar",
  regionGroupRows: "grupo de regiões presas nas mesmas linhas ou colunas",
  regionGroupColumns: "grupo de regiões presas nas mesmas linhas ou colunas",
} as const;

const queensStep = (
  unit: LineKind | "region",
  at: number,
  row: number,
  column: number,
  after: keyof typeof QUEENS_TECHNIQUE | null,
) => {
  const only =
    unit === "region"
      ? `Na região ${at}, só a casa da linha ${row}, coluna ${column}`
      : `Na ${LINE[unit].name} ${at}, só a casa da ${LINE[unit].across} ${unit === "row" ? column : row}`;
  const sentence = `${only} ainda pode ter rainha.`;
  return after === null
    ? sentence
    : `Com uma técnica avançada (${QUEENS_TECHNIQUE[after]}), ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}`;
};

const cellAriaQueens = (
  row: number,
  column: number,
  region: number,
  value: 0 | 1 | null,
  conflict: boolean,
) =>
  `linha ${row}, coluna ${column}, região ${region}: ${
    value === null ? "vazia" : QUEENS_CELL[value]
  }${conflict ? ", em conflito" : ""}`;

export const messages = {
  meta: {
    title: `${wordmark} — ${tagline}`,
    description: `${dayGameList}. ${signOff} Grátis e sem cadastro.`,
  },
  brand: {
    wordmark,
    tagline,
    taglineSentence: `${taglineCapitalised}.`,
    signOff,
  },
  dayMark: { full: "Dia Cheio", perfect: "Dia Perfeito" },
  hoje: {
    completedOfTotal: (done: number, total: number) =>
      `${done} de ${total} concluídos`,
    streak: {
      label: "sequência",
      aria: (count: number) =>
        `sequência de ${count} ${count === 1 ? "dia" : "dias"}`,
    },
    playCta: "Jogar hoje",
    playCtaShort: "Jogar",
    done,
    doneAria: (game: string, elapsed: string) =>
      `${game} concluído em ${elapsed}`,
    doneGuessesAria: (game: string, n: number) =>
      `${game} concluído em ${n} de 6 tentativas`,
    played,
    playedAria: (game: string) => `${game} jogado`,

    completedAria: (game: string) => `${game} concluído`,
    doneToday: "Feitos hoje",
    links: {
      aria: "Mais puzzles",
      freePlay: "Modo livre",
      freePlayKicker: "Sem fim",
      freePlayLead: "Quantos quiser, de qualquer jogo. Não conta na sequência.",
      archive: "Arquivo",
      archiveKicker: "Passado",
      archiveLead:
        "Perdeu algum dia? Está tudo aqui, desde o primeiro. Só não vale para a sequência.",
    },
    menu: {
      label: "Menu",
      stats: "Estatísticas",
      settings: "Ajustes",
    },
    footer: {
      privacy: "Política de Privacidade",
      terms: "Termos de Uso",
      company: `O ${wordmark} é feito pela ${company} · CNPJ ${companyCnpj}`,
    },
  },
  play: {
    back,
    backAria,
    timerLabel: "Tempo",
    timerAria: (elapsed: string) => `tempo decorrido: ${elapsed}`,
    progressLabel: "Progresso",
    hint: {
      available: (left: number) =>
        `Usar dica — ${left} ${left === 1 ? "disponível" : "disponíveis"}`,
      used: "Dicas usadas",
      short: "Dica",
    },
    undo: "Desfazer",
    redo: "Refazer",
    mistakes: {
      label: "Erros",
      aria: (left: number) =>
        left === 0
          ? "Limite de erros: nenhum restante"
          : `Limite de erros: ${left} de 3 ${left === 1 ? "restante" : "restantes"}`,
      frozen: "Três erros. Recomece para jogar de novo.",
      frozenShort: "3 erros",
    },
    reset: {
      label: "Recomeçar",
      question: "Recomeçar o puzzle? Suas jogadas serão apagadas.",
      cancel: "Cancelar",
    },
    wrongCell: (label: string) => `${label}, não bate com a solução`,

    fullButWrong: "Tudo preenchido, mas tem algo fora do lugar.",

    tipAria: "Como usar os controles",
    rulesAria: "Regras do jogo",
  },
  conclusion: {
    back,
    backAria,
    stampLabel: "Concluído",
    hints: hintsUsed,
    stampAria: (game: string, elapsed: string, hints: number) =>
      `${game} concluído em ${elapsed}, ${hintsUsed(hints)}`,
    sync: {
      pending:
        "Resultado guardado neste aparelho — sincroniza quando a conexão voltar.",

      rejected: "Não foi possível registrar este resultado no dia de hoje.",
    },
    dayCard: {
      title: "O dia até agora",
      missing: "falta",

      played: "jogado",

      done: "feito",
      games: gameNames,
    },
    streak: {
      value: (count: number) => `${count === 1 ? "dia" : "dias"} de sequência`,
      maintained: "— mantida por hoje.",
      aria: (count: number) =>
        `sequência de ${count} ${count === 1 ? "dia" : "dias"}`,
    },
    closingFaster: "hoje você foi mais rápido que a sua média.",
    closingSlower: "hoje você foi mais devagar que a sua média.",
    ctaHome: "Fechar o dia — voltar para Hoje",
    ctaNext: (game: string) => `Fechar o dia — jogar ${game}`,
    stats: "Ver estatísticas",
    notYet: {
      body: "O resumo aparece assim que a grade fechar.",
    },
    remote: {
      completedNote: "Feito em outro aparelho.",
      playedNote: "Jogado em outro aparelho.",
      completedBody: "Você concluiu o jogo de hoje em outro aparelho.",
      playedBody:
        "Você jogou o jogo de hoje em outro aparelho. As tentativas ficaram lá.",
      stampTimeAria: (game: string, elapsed: string) =>
        `${game} concluído em ${elapsed}`,
      stampBareAria: (game: string) => `${game} concluído`,
    },
  },
  share: {
    label: "Compartilhar",
    copied: "Resultado copiado.",
    failed: "Não foi possível copiar o resultado.",
    tiles: { correct: "🟩", present: "🟨", absent: "⬜" },
    header: (game: string, shortDate: string) =>
      `${wordmark} · ${game} · ${shortDate}`,
    termoWon: (used: number, max: number) => `${used}/${max}`,
    termoLost: (max: number) => `X/${max}`,
    played: "💥 Jogado",
  },
  stats: {
    title: "Estatísticas",
    fullDays: {
      label: (n?: number) => (n === 1 ? "Dia Cheio" : "Dias Cheios"),
      aria: (n: number) => `${n} ${n === 1 ? "dia cheio" : "dias cheios"}`,
    },
    perfectDays: {
      label: (n?: number) => (n === 1 ? "Dia Perfeito" : "Dias Perfeitos"),
      aria: (n: number) =>
        `${n} ${n === 1 ? "dia perfeito" : "dias perfeitos"}`,
    },
    rows: {
      best: "Seu melhor tempo",
      average: "Sua média (30 dias)",
      solved: {
        termo: "Termos resolvidos",
        sudoku: "Sudokus resolvidos",
        nonogram: "Nonograms resolvidos",
        binairo: "Binairos resolvidos",
        crossword: "Cruzadinhas resolvidas",
        queens: "Rainhas resolvidas",
        minesweeper: "Campos Minados resolvidos",
      } satisfies Record<Game, string>,
    },
    emptyValue: "—",
    loading: "Buscando as suas estatísticas…",
    fault:
      "Não deu para buscar as suas estatísticas. Tente de novo daqui a pouco.",
    empty: {
      title: "Ainda está tudo em branco.",
      body: "Termine um puzzle do dia e os seus números começam a aparecer aqui.",
    },
    histogram: {
      label: {
        under: (minutes: number) => `<${minutes}`,
        between: (from: number, to: number) => `${from}–${to}`,
        over: (minutes: number) => `>${minutes}`,
      },
      name: {
        under: (minutes: number) =>
          minutes === 1 ? "menos de 1 minuto" : `menos de ${minutes} minutos`,
        between: (from: number, to: number) => `entre ${from} e ${to} minutos`,
        over: (minutes: number) => `mais de ${minutes} minutos`,
      },
      aria: (bucketName: string, n: number) =>
        `${n} ${n === 1 ? "jogo" : "jogos"} ${bucketName ? `— ${bucketName}` : ""}`.trim(),
    },
    termo: {
      fail: "X",
      rowAria: (guesses: number, n: number) =>
        `${n} ${n === 1 ? "vitória" : "vitórias"} em ${guesses} ${guesses === 1 ? "tentativa" : "tentativas"}`,
      failAria: (n: number) => `${n} ${n === 1 ? "derrota" : "derrotas"}`,
    },
    calendar: {
      title: "Calendário",
      weekdays: ["D", "S", "T", "Q", "Q", "S", "S"],

      legend: { onTime: "no dia", late: "mais tarde", missed: "sem conclusão" },
      dayAria: {
        onTime: (date: string) => `${date}: concluído no dia`,
        onTimeMarked: (date: string, mark: string) =>
          `${date}: concluído no dia — ${mark}`,
        late: (date: string) => `${date}: concluído mais tarde`,
        missed: (date: string) => `${date}: sem conclusão`,
      },
    },
  },
  medals: {
    title: "Medalhas",
  },
  archive: {
    title: "Arquivo",
    lead: "Todos os puzzles do dia desde o começo. Jogue quando quiser — o arquivo não move a sua sequência.",

    backToDay: (longDate: string) => `← ${longDate}`,
    backToDayAria: (longDate: string) =>
      `Voltar para os puzzles de ${longDate}`,
    backToMonth: (month: string) => `← ${month}`,
    backToMonthAria: (month: string) => `Voltar para ${month}`,
    backToIndex: "← Arquivo",
    backToIndexAria: "Voltar para o Arquivo",

    empty:
      "O arquivo começa quando o primeiro puzzle do dia sai. Volte amanhã.",

    calendar: {
      weekdays: ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"],
      weekdaysLong: [
        "domingo",
        "segunda-feira",
        "terça-feira",
        "quarta-feira",
        "quinta-feira",
        "sexta-feira",
        "sábado",
      ],
      dayAria: (longDate: string, weekday: string) =>
        `${longDate} — ${weekday}`,
    },

    month: {
      previousAria: (month: string) => `Mês anterior · ${month}`,
      nextAria: (month: string) => `Próximo mês · ${month}`,
    },

    picker: {
      monthsHint: "Escolher outro mês",
      yearsHint: "Escolher outro ano",
      previousYearAria: (year: string) => `Ano anterior · ${year}`,
      nextYearAria: (year: string) => `Próximo ano · ${year}`,
    },

    day: {
      cardAria: (game: string, longDate: string) =>
        `Jogar ${game} de ${longDate}`,
      cardAriaDone: (game: string, longDate: string) =>
        `Ver o resultado do ${game} de ${longDate}`,
      cardAriaPlayed: (game: string, longDate: string) =>
        `Ver o resultado do ${game} de ${longDate} — jogado`,
      done,
      played,
    },

    play: {
      note: "Puzzle do dia arquivado. Não conta para a sequência nem para os seus tempos.",
    },

    result: {
      wonTitle: "Concluído",
      lostTitle: "Não foi dessa vez",
      stampLabel: "Arquivo",
      already: "Você já tinha concluído este dia — nada foi registrado agora.",
      late: "Resultado registrado — o arquivo não conta para a sua sequência.",

      pending:
        "Resultado guardado neste aparelho — ainda não registrado. O envio se completa mais tarde.",
      rejected:
        "Não foi possível registrar este resultado — o servidor recusou o envio.",
      notStored:
        "Este aparelho não guardou o resultado — o arquivo não conta para a sua sequência.",
      wordLead: "A palavra desse dia era",
    },

    meta: {
      indexTitle: "Arquivo — Miolos",
      indexDescription:
        "Todos os puzzles do dia do Miolos, desde o começo, de graça.",
      monthTitle: (month: string) => `Arquivo de ${month} — Miolos`,
      monthDescription: (month: string) =>
        `Os puzzles de ${month}, dia a dia, de graça.`,
      dayTitle: (longDate: string) => `Puzzles de ${longDate} — Miolos`,
      dayDescription: (longDate: string) =>
        `Os puzzles de ${longDate} no Miolos. Jogue de graça, quando quiser.`,
      gameTitle: (game: string, longDate: string) =>
        `${game} de ${longDate} — Miolos`,
      gameDescription: (game: string, longDate: string) =>
        `Jogue o ${game} do dia ${longDate} no Miolos. De graça, sem cadastro.`,
    },
  },
  freePlay: {
    title: "Modo livre",
    lead: "Puzzles infinitos, gerados aqui no seu aparelho. Nada daqui conta para a sequência nem para as estatísticas.",
    descriptions: freePlayDescriptions,
    offline:
      "Sem conexão. O jogo do dia espera a internet voltar; o modo livre funciona assim mesmo.",

    back: "← Modo livre",
    backToIndexAria: "Voltar ao Modo livre",
    modeTag: "Modo livre",
    size: {
      label: "Tamanho",
      option: (size: number) => `${size}×${size}`,
      aria: (size: number) => `Tamanho: ${size} por ${size}`,
    },
    variant: {
      label: "Variante",
      classico: "Clássico",
      cores: "Cores",
      dueto: "Dueto",
      quarteto: "Quarteto",
      aria: (name: string) => `Variante: ${name}`,
      triggerAria: (name: string) => `Variante: ${name}. Trocar a variante`,
      rules: {
        classico: "Uma palavra em seis tentativas.",
        dueto:
          "Descubra duas palavras de cinco letras ao mesmo tempo, em até sete tentativas. Cada tentativa vale para as duas; digite sem acentos.",
        quarteto:
          "Descubra quatro palavras de cinco letras ao mesmo tempo, em até nove tentativas. Cada tentativa vale para todas; digite sem acentos.",
      },
      boardAria: (board: number, boards: number) =>
        `palavra ${board} de ${boards}`,
      foundAria: (board: number) => `palavra ${board} encontrada`,
      letterAria: (
        letter: string,
        marks: readonly (keyof typeof TERMO_TILE | undefined | null)[],
      ) => {
        const parts = marks.flatMap((mark, index) =>
          mark == null ? [] : [`${index + 1}ª palavra, ${TERMO_TILE[mark]}`],
        );
        return parts.length === 0
          ? letterAria(letter)
          : `letra ${letter}: ${parts.join("; ")}`;
      },
    },
    sudokuVariant: {
      classic: "Clássico",
      diagonal: "Diagonal",
      irregular: "Formas",
      rules: {
        classic: sudokuRules,
        diagonal:
          "Preencha a grade de 1 a 9. Cada linha, cada coluna, cada bloco de 3×3 e as duas diagonais têm os nove dígitos, sem repetir nenhum.",
        irregular:
          "Preencha a grade de 1 a 9. Cada linha, cada coluna e cada região tem os nove dígitos, sem repetir nenhum. As regiões têm formas diferentes, de nove células cada.",
      },
      region: (region: number) => `região ${region}`,
      diagonals: (count: number) =>
        count === 2 ? "nas duas diagonais" : "na diagonal",
    },
    level: {
      label: "Nível",
      leve: "Leve",
      medio: "Médio",
      dificil: "Difícil",
      aria: (level: string) => `Nível: ${level}`,
    },
    generating: "Preparando o puzzle…",
    error: {
      title: "Não deu para gerar este puzzle.",
      body: "Aconteceu um imprevisto por aqui. Tente de novo — é tudo gerado no seu aparelho.",
      retry: "Tentar de novo",
    },
    solved: {
      stamp: "Resolvido!",
      lostStamp: "Não deu!",
      wordLead: "A palavra era",
      wordsLead: "As palavras eram",
      modeLine: (...parts: readonly string[]) => parts.join(" · "),
      again: {
        binairo: "Mais um",
        sudoku: "Mais um",
        nonogram: "Mais um",
        termo: "Mais uma",
        crossword: "Mais uma",
        queens: "Mais uma",
        minesweeper: "Mais um",
      },
      backToIndex: "Voltar ao Modo livre",
      backHome: "Voltar para Hoje",

      pictureAria:
        "A figura revelada, formada pelas células preenchidas da sua grade.",
    },
  },
  attach: {
    invitation: "Sua sequência merece um plano B.",
    lead: "Vincule um e-mail e a sequência sobrevive a qualquer aparelho perdido ou limpo.",
    emailLabel: "Seu e-mail",
    recoveryLabel:
      "Quero vincular este e-mail para recuperar e mover a minha sequência.",
    reminderLabel:
      "Quero receber um lembrete por e-mail quando a minha sequência estiver em risco.",
    privacyLinkLead: "Como cuidamos dos seus dados:",
    privacyLinkLabel: "Política de Privacidade",
    termsLinkLabel: "Termos de Uso",
    submit: "Enviar link mágico",
    dismiss: "agora não",
    sending: "Enviando…",
    sent: (email: string) => `Enviamos um link para ${email}.`,
    sentNote:
      "Vale por 30 minutos e funciona uma única vez. A conta abre no navegador em que você confirmar.",
    errors: {
      generic: "Não foi possível enviar o link. Tente de novo.",
      invalidEmail: "Confira o e-mail digitado.",
      rateLimited: "Muitos pedidos por agora — tente de novo em uma hora.",
      alreadyAttached: "Esta conta já tem um e-mail vinculado.",
    },
  },
  onboarding: {
    invitation: "Puzzles do dia, iguais para todo mundo.",
    lead: `${dayGameList}. Resolva pelo menos um dos puzzles do dia e a sua sequência começa.`,
    rollover: "A virada é à meia-noite, no horário de Brasília.",
    noAccount: "Sem cadastro — é só jogar.",
    dismiss: "Entendi",
  },
  push: {
    title: "Quer proteger sua sequência?",
    body: "A gente te avisa antes da virada quando a sua sequência estiver em risco. No máximo um lembrete por dia — e nunca propaganda.",
    accept: "Quero o lembrete",
    decline: "Agora não",
  },
  confirm: {
    title: "Vincular e-mail",
    ready: {
      lead: "Um clique e este e-mail fica vinculado à sua conta do Miolos.",
      warn: "Só confirme se foi você quem pediu este link agora mesmo. Se você não pediu, feche esta página.",
      cta: "Confirmar vínculo",
    },
    switchAccount: {
      lead: "Este aparelho já tem uma sequência própria. Ao confirmar, ele passa a usar a conta deste e-mail — a conta atual deste aparelho deixa de aparecer aqui.",
      label: "Entendi: quero trocar de conta neste aparelho.",
    },
    posting: "Confirmando…",
    attached: {
      title: "E-mail vinculado!",
      body: "Sua sequência agora tem um plano B: este e-mail a recupera e a leva para qualquer aparelho.",
    },
    merged: {
      title: "Tudo certo — sua sequência voltou.",
      body: "Este aparelho agora carrega o seu histórico completo.",
    },
    missingToken: {
      title: "Este link está incompleto.",
      body: "Abra de novo o link que chegou no seu e-mail — ou peça um novo em Ajustes.",
    },
    invalid: {
      title: "Este link não vale mais.",
      body: "Cada link vale por 30 minutos e funciona uma única vez. Peça um novo em Ajustes.",
    },
    conflict: {
      title: "Não deu para confirmar com este link.",
      body: "Aconteceu um imprevisto por aqui. Peça um novo link em Ajustes.",
    },
    signInAttached: {
      title: "Este e-mail é de outra conta.",
      body: "A conta deste aparelho já entra com o Google, e duas contas assim não se juntam. Para usar aqui a conta do e-mail, desconecte o Google em Ajustes e peça um novo link.",
    },
    otherBrowser: {
      title: "Falta entrar com o Google aqui.",
      body: "A conta que pediu este link entra com o Google, e este navegador não está nela. Se foi você quem pediu, entre com o Google em Ajustes e peça um novo link por aqui. Se não foi, é só fechar esta página.",
    },
    failed: "Não foi possível confirmar agora. Tente de novo.",
    backHome: "Voltar para Hoje",
  },

  privacy: {
    title: "Política de Privacidade",
    intro:
      "O Miolos funciona sem cadastro: você joga com uma conta anônima criada neste aparelho. Esta página diz o que coletamos, para quê, e como apagar tudo.",
    controller: {
      heading: "Quem cuida dos seus dados",
      body: `O Miolos é feito e mantido pela ${companyLegal}. É ela a controladora dos seus dados: decide o que é coletado, para quê, e responde por isso.`,
      channelLead:
        "Para pedir uma cópia, corrigir ou apagar os seus dados, ou para qualquer dúvida de privacidade, o canal é o e-mail",
      vendors:
        "Alguns serviços recebem parte desses dados para o Miolos funcionar: a Vercel (hospedagem), o Neon (banco de dados), a Resend (envio de e-mails), o Proton (a caixa de e-mail do Miolos), o PostHog (medições de uso), o Google (só se você entrar com o Google) e, só se você ativar o lembrete, quem entrega a notificação: o serviço do seu navegador ou, no aplicativo, a Apple no iPhone e o Google no Android. Alguns deles ficam fora do Brasil.",
    },
    collected: {
      heading: "O que coletamos",
      account:
        "A conta anônima e o seu histórico de jogos — quais puzzles você concluiu, quando, em quanto tempo e com quantas dicas ou tentativas, e em que dias você abriu o Miolos. É disso que a sequência é calculada. Puzzles antigos concluídos pelo arquivo são registrados do mesmo jeito, e ficam de fora da sequência.",
      appKey:
        "No aplicativo, a chave que abre a sua conta fica guardada no cofre do próprio celular. No iPhone ela continua lá mesmo se você apagar o aplicativo, e a sua sequência volta quando você instalar de novo; ela também vai no backup criptografado do iPhone. Excluir a conta pelo aplicativo, ou sair dela em Ajustes, apaga a chave, e o aplicativo começa uma conta nova, vazia.",
      email:
        "O seu e-mail, somente se você escolher vinculá-lo. Ninguém precisa vincular e-mail para jogar.",
      google:
        "O código que identifica a sua conta Google, somente se você escolher entrar com o Google. Não recebemos do Google o seu nome, a sua foto nem o seu e-mail. Para desconectar, use Ajustes.",

      telemetry: `Medições técnicas mínimas de uso e desempenho: quando um puzzle começa e quando termina, quanto tempo levou, quando uma sequência se quebra, e quando você ativa o lembrete ou vincula um e-mail. Não gravamos a sua tela, as suas sessões, nem o conteúdo dos puzzles. Essas medições ficam ligadas à sua conta anônima, nunca ao seu e-mail, e são processadas pelo PostHog, um provedor fora do Brasil (Estados Unidos). Para parar de enviar, desligue as medições de uso em Ajustes: isso vale para as medições seguintes, nesta conta. Se você limpar o navegador ou os dados do aplicativo, ou sair da conta no aplicativo, nasce uma conta anônima nova, com as medições ligadas, até você entrar de novo na sua conta. Excluir a conta apaga tudo o que guardamos aqui; para apagar também o que já está com o provedor, escreva para ${contactEmail}.`,

      medals:
        "As medalhas: a maioria é calculada do seu histórico de jogos; algumas são concedidas manualmente pela equipe e ficam registradas na sua conta. Todas são apagadas junto com a conta.",

      gameSettings:
        "Os ajustes dos jogos, somente se você ligar Sincronizar com a conta em Ajustes: ficam guardados na sua conta para valer nos outros aparelhos em que a opção estiver ligada. Desligar para de enviar a partir dali; excluir a conta apaga essa cópia.",

      push: "O lembrete, somente se você ativar. No navegador, guardamos o endereço técnico da inscrição e as chaves que ele gera; no aplicativo, o código que a Apple ou o Google dá ao celular para receber avisos, e se ele é iPhone ou Android. Usamos isso só para avisar quando a sua sequência estiver em risco. Para parar, desligue o lembrete em Ajustes, em cada aparelho: o registro sai dos nossos dados na hora. Tirar a permissão de notificações também para os avisos: no navegador, o registro deixa de funcionar e é removido; no aplicativo, isso não apaga o registro: para apagar, desligue o lembrete. Excluir a conta apaga tudo.",
    },
    why: {
      heading: "Para que usamos",
      recovery:
        "O e-mail existe para recuperar e mover a sua sequência — se você limpar o navegador ou trocar de aparelho, ele é um caminho de volta. Para remover o e-mail, use Ajustes: sem ele, os lembretes por e-mail também param.",
      google:
        "O código do Google existe só para abrir a sua conta: entrando com o mesmo Google em outro aparelho, você vê a mesma sequência. Não usamos esse código para mais nada. Para desconectar, use Ajustes.",
      reminder:
        "Lembretes de sequência em risco só chegam por e-mail se você marcar o consentimento próprio para isso — e ele vem desmarcado. Se algum aparelho da sua conta recebe o lembrete no navegador ou no aplicativo, o e-mail não é enviado. Para parar, desmarque o lembrete por e-mail em Ajustes.",
    },
    consents: {
      heading: "Os dois consentimentos",
      body: "Vincular o e-mail (recuperação) e receber lembretes são consentimentos separados e independentes: um nunca implica o outro, e o lembrete vem sempre desmarcado. Guardamos quando cada consentimento foi dado e retirado, como registro do que você autorizou.",
    },
    deletion: {
      heading: "Excluir seus dados",
      selfService:
        "A exclusão é imediata e você mesmo faz, nesta página, na seção abaixo: apaga a conta, a sequência e todo o histórico, de uma vez.",
      recentRequest:
        "Se você pediu um link ou código pouco antes, uma marca embaralhada do endereço fica por até duas horas, para segurar pedidos em excesso, e some.",
      contactLead:
        "Também atendemos pedidos de exclusão e qualquer dúvida de privacidade pelo e-mail",
      contactEmail,
    },
    noPassword: {
      heading: "O que não existe aqui",
      body: "Não existe senha no Miolos: o acesso é pelo link mágico ou pelo código que mandamos por e-mail, ou pela sua conta Google. Não vendemos os seus dados a ninguém.",
    },
    revision:
      "Esta política cresce junto com o produto: uma versão completa acompanha as próximas funcionalidades.",
  },
  terms: {
    title: "Termos de Uso",
    intro: `O Miolos é um site e um aplicativo de puzzles diários, feitos pela ${companyLegal}. Esta página diz, em palavras simples, o que você pode esperar da gente — e o que esperamos de você.`,
    free: {
      heading: "Jogar é grátis",
      body: "Todos os puzzles são gratuitos: o desafio do dia, o arquivo e o modo livre. Não vendemos acesso a nenhum deles.",
    },
    account: {
      heading: "Sem cadastro",
      body: "Você joga com uma conta anônima criada neste aparelho — sem e-mail, sem senha, sem formulário. Vincular um e-mail é opcional e serve só para recuperar e mover a sua sequência. Entrar com o Google também é opcional, e você desconecta em Ajustes.",
      privacyLead: "O que coletamos, e como apagar tudo, está na",
      privacyLinkLabel: "Política de Privacidade",
    },
    acceptableUse: {
      heading: "Uso aceitável",
      body: "Use o Miolos para jogar. Não tente derrubar ou sobrecarregar o serviço, burlar a segurança, copiar o conteúdo com robôs nem atrapalhar os outros jogadores. Se isso acontecer, podemos limitar ou encerrar o acesso da conta envolvida.",
    },
    content: {
      heading: "O conteúdo é nosso",
      body: "Os puzzles, o design, o nome e a marca do Miolos nos pertencem. Compartilhar os seus resultados é sempre bem-vindo; copiar ou republicar o conteúdo do Miolos como se fosse seu, ou usá-lo comercialmente sem a nossa autorização, não é.",
      dictionaryLead:
        "A exceção são as palavras aceitas no Termo: vêm do VERO, o dicionário pt-BR do LibreOffice, sob a Mozilla Public License 2.0, e da lista de palavras do IME-USP, de Ricardo Ueda Karpischek, sob CC BY. A lista completa está no",
      dictionaryLinkLabel: "repositório público do Miolos",
      dictionaryHref:
        "https://github.com/fernandolisboa/miolos/tree/main/content/termo",
    },
    warranty: {
      heading: "O que não prometemos",
      asIs: "Trabalhamos para publicar um puzzle novo por dia e manter tudo no ar, mas o serviço é oferecido como está: podem acontecer falhas, interrupções e mudanças.",
      liability:
        "Se algo der errado — o Miolos sair do ar, um puzzle atrasar, uma sequência se perder — a nossa responsabilidade se limita ao que a lei exigir. Nada nestes termos reduz os direitos que o Código de Defesa do Consumidor garante a você.",
    },
    changes: {
      heading: "Quando estes termos mudam",
      body: "Estes termos podem mudar conforme o produto cresce. A versão que vale é sempre a publicada nesta página; se você continuar jogando depois de uma mudança, ela passa a valer para você.",
    },
    contact: {
      heading: "Fale com a gente",
      lead: "Dúvidas sobre estes termos? Escreva para",
      email: contactEmail,
    },
    revision:
      "Estes termos crescem junto com o produto: uma versão completa acompanha as próximas funcionalidades.",
  },
  deleteAccount: {
    heading: "Excluir minha conta e dados",
    explain:
      "Apaga a sua conta, a sua sequência e todo o histórico — imediatamente e em todos os aparelhos. Não dá para desfazer.",
    start: "Excluir minha conta",
    confirmTitle: "Tem certeza?",
    confirmBody:
      "A exclusão é definitiva: a sequência e o histórico não voltam.",
    confirm: "Excluir de vez",
    cancel: "Cancelar",
    busy: "Excluindo…",
    done: "Conta excluída.",
    doneNote: "Se voltar a jogar, você começa do zero — como no primeiro dia.",
    error: "Não foi possível excluir agora. Tente de novo.",
  },
  settings: {
    title: "Ajustes",
    lead: "Como o Miolos aparece e avisa você neste aparelho, e o que a sua conta guarda.",
    theme: {
      heading: "Aparência",
      legend: "Tema das cores neste aparelho",
      system: "Sistema",
      light: "Claro",
      dark: "Escuro",
    },
    games: {
      heading: "Jogos",
      lead: "Como os jogos aparecem neste aparelho.",
      sync: {
        label: "Sincronizar com a conta",
        hint: "Os ajustes dos jogos passam a valer em todos os aparelhos da sua conta com esta opção ligada. Ao ligar, este aparelho usa os ajustes já guardados na conta, se houver.",
      },
      general: "Em todos os jogos",
      tabs: { label: "Jogo", general: "Geral" },
      on: "Ligado",
      off: "Desligado",
      flags: {
        showClock: {
          label: "Mostrar cronômetro",
          hint: "Escondido, o tempo continua contando e aparece no fim do puzzle.",
        },
        endAnimation: {
          label: "Animação no fim do jogo",
          hint: "Ao vencer, o tabuleiro brilha a partir da última casa e o carimbo bate; ao perder, o carimbo cai pesado. Dura um instante.",
        },
        mistakeLimit: {
          label: "Limite de 3 erros",
          hint: "No terceiro erro, o tabuleiro trava até você recomeçar. Conta só o que não bate com a solução, nunca um ✕. Não vale no Termo nem no Campo Minado e não mexe na sequência.",
        },
        showErrors: {
          label: "Mostrar erros",
          hint: "Marca na hora o que não bate com a solução. Não gasta dica e não mexe na sequência.",
        },
        lockDigit: {
          label: "Número fixo com toque duplo",
          hint: "Toque duas vezes num número, no teclado ou no tabuleiro, para fixá-lo e depois toque nas células vazias para escrevê-lo, ou anotá-lo com o rascunho ligado. Um toque numa célula com outro número fixa esse número. Toque no número de novo para soltar.",
        },
        highlightSelection: {
          label: "Destacar linha, coluna e bloco",
          hint: "Pinta a linha, a coluna e o bloco da célula selecionada, e os números iguais a ela; no rascunho, o mesmo número ganha um destaque menor.",
        },
        cleanNotes: {
          label: "Limpar rascunho ao preencher",
          hint: "Ao escrever um número, tira esse número do rascunho da linha, da coluna e do bloco dele.",
        },
        strikePlacedRuns: {
          label: "Riscar números resolvidos",
          hint: "Risca o número de uma linha ou coluna quando suas marcas já mostram o bloco inteiro. Não consulta a solução.",
        },
        lineCross: {
          label: "Marcar ✕ ao completar a linha",
          hint: "Quando as células preenchidas de uma linha ou coluna formam os números dela, o resto ganha ✕; tirar uma preenchida apaga esses ✕. Numa linha errada, “mostrar o erro” aponta onde está o erro e “só se estiver certa” não marca nada.",
        },
        straightDrag: {
          label: "Arrastar só em linha reta",
          hint: "Ao arrastar, a marcação fica na linha ou na coluna do primeiro movimento, nunca na diagonal.",
        },
        highlightRegion: {
          label: "Destacar linha, coluna e região",
          hint: "Pinta a linha, a coluna e a região da célula selecionada.",
        },
        fadeQueenLines: {
          label: "Esmaecer o que já tem rainha",
          hint: "Apaga um pouco as células das linhas, colunas e regiões que já têm uma rainha.",
        },
        autoCross: {
          label: "Marcar ✕ automático",
          hint: "Ao pôr uma rainha, marca ✕ nas células vazias da linha, da coluna, da região e em volta dela. Tirar a rainha apaga só esses ✕.",
        },
        firstValue: {
          label: "Primeiro valor",
          hint: "O primeiro toque e o botão esquerdo do mouse põem este número; o segundo toque e o botão direito põem o outro.",
        },
        questionMarks: {
          label: "Marcas (?)",
          hint: "Entre a bandeira e a casa limpa, o botão direito (ou a tecla F) passa por uma marca de interrogação.",
        },
        skipFilled: {
          label: "Pular letras já preenchidas",
          hint: "Ao digitar, a seleção pula as células com letra e vai para a próxima vazia, seguindo para a próxima pista quando a palavra se completa.",
        },
      },
      lineCross: {
        always: "Sempre",
        flag: "Sempre e mostrar o erro",
        correct: "Só se estiver certa",
        off: "Desligado",
      },
      dialog: {
        trigger: "Ajustes",
        title: "Ajustes do jogo",
        note: "Valem para este aparelho, ou para a conta se a sincronização estiver ligada em Ajustes.",
        close: "Fechar",
      },
    },
    push: {
      heading: "Lembretes neste aparelho",
      lead: "Um aviso antes da virada quando a sua sequência estiver em risco. No máximo um por dia, e nunca propaganda.",
      toggle: "Lembrete de sequência em risco",
      on: "Ligado",
      off: "Desligado",
      busy: "Um instante…",
      unsupported: "Este navegador não recebe lembretes do Miolos agora.",
      installHint:
        "No iPhone ou no iPad, adicione o Miolos à Tela de Início pelo botão Compartilhar e abra por lá para ligar os lembretes.",
      blocked:
        "As notificações do Miolos estão bloqueadas neste navegador. Para liberar, abra as configurações do site no navegador e permita as notificações.",
      error: "Não deu certo agora. Tente de novo em instantes.",
    },
    telemetry: {
      heading: "Medições de uso",
      lead: "Contamos quando um puzzle começa e termina, e quanto tempo levou, para melhorar o Miolos. Nunca com o seu e-mail. Vale para a sua conta, em todos os aparelhos em que você entrar.",
      toggle: "Enviar medições de uso",
      on: "Ligado",
      off: "Desligado",
      busy: "Um instante…",
      unavailable: "Não conseguimos carregar esta opção agora.",
      error: "Não deu certo agora. Tente de novo em instantes.",
      privacyLink: "O que é medido",
    },
    account: {
      heading: "Seu e-mail",
      attached: "E-mail vinculado a esta conta:",
      none: "Sua conta não tem e-mail. Sem e-mail nem Google, não dá para recuperar a sua sequência em outro aparelho.",
      unavailable: "Não conseguimos carregar os dados da conta agora.",
      reminderError: "Não deu certo agora. Tente de novo em instantes.",
      lostDevice:
        "Perdeu um aparelho? Remova o e-mail e vincule de novo: a conta sai de todos os outros.",
      detach: {
        start: "Remover e-mail",
        confirmTitle: "Remover o e-mail desta conta?",
        confirmBody:
          "Sem e-mail nem Google, não dá para recuperar a sua sequência em outro aparelho, e os lembretes por e-mail param. A conta, a sequência e o histórico continuam aqui.",
        confirm: "Sim, remover",
        cancel: "Cancelar",
        busy: "Removendo…",
        done: "E-mail removido.",
        error: "Não foi possível remover agora. Tente de novo.",
      },
    },
    google: {
      heading: "Conta Google",
      lead: "Entre com o Google para levar a sua sequência para qualquer aparelho. Do Google, o Miolos recebe só um código que identifica a conta: nem nome, nem foto, nem e-mail.",
      mergeNote:
        "Se este aparelho tiver jogos de uma conta sem e-mail, eles passam para a conta Google. Nos outros aparelhos dessa conta, entre com o Google também.",
      start: "Entrar com o Google",
      linked:
        "Esta conta está conectada ao Google. Em outro aparelho, entre com o Google aqui em Ajustes para ver a mesma sequência.",
      outcome: {
        ok: "Pronto: a conta Google está conectada neste aparelho.",
        switched:
          "Este aparelho agora mostra a conta ligada a esse Google. A conta que estava aqui continua guardada, e você volta a ela pelo e-mail ou pelo Google dela.",
        failed: "Não deu para entrar com o Google agora. Tente de novo.",
        conflict:
          "Esta conta já está conectada a outra conta Google. Desconecte aquela antes de conectar esta.",
      },
      unlink: {
        start: "Desconectar o Google",
        confirmTitle: "Desconectar o Google desta conta?",
        confirmBody:
          "Depois disso, entrar com esse Google não abre mais esta conta. Se ela não tiver e-mail, só os aparelhos que já estão nela continuam chegando até ela. A conta, a sequência e o histórico continuam aqui.",
        confirm: "Sim, desconectar",
        cancel: "Cancelar",
        busy: "Desconectando…",
        done: "Google desconectado.",
        error: "Não foi possível desconectar agora. Tente de novo.",
      },
    },
    deletion: {
      heading: "Excluir conta",
      lead: "Apaga a sua conta, a sequência e todo o histórico, de uma vez.",
      link: "Ir para a exclusão da conta",
    },
  },
  admin: {
    title: "Administração",
    lead: "Valores que valem para todo mundo e entram em vigor sem deploy.",
    config: {
      heading: "Configuração remota",
      unavailable: "Não conseguimos carregar a configuração agora.",
      notAdmin: "Esta página é só para quem administra o Miolos.",
      emailLabel: "O e-mail vinculado à sua conta:",
      noEmail:
        "Esta conta não tem e-mail vinculado. Para administrar, vincule um e-mail em Ajustes.",
      range: (
        min: number | undefined,
        max: number | undefined,
        fallback: number,
      ) => `De ${min} a ${max} · padrão ${fallback}`,
      save: "Salvar",
      saveAria: (label: string) => `Salvar: ${label}`,
      on: "Ligado",
      off: "Desligado",
      switchDefault: (on: boolean) => `Padrão: ${on ? "ligado" : "desligado"}`,
      versionRange: (fallback: string) =>
        `Três números, como 1.4.0 · padrão ${fallback}`,
      saved: "Salvo.",
      failed: "Não deu certo agora. Tente de novo.",
    },
    keys: {
      bufferDepth: {
        label: "Dias de reserva",
        hint: "Quantos dias à frente cada jogo fica gerado e validado.",
      },
      attachStreakThreshold: {
        label: "Sequência para pedir o e-mail",
        hint: "A partir de quantos dias de sequência a página Hoje convida a vincular um e-mail.",
      },
      pushOptInStreakThreshold: {
        label: "Sequência para oferecer o lembrete",
        hint: "A partir de quantos dias de sequência a conclusão oferece o lembrete de sequência em risco.",
      },
      freeHintsPerPuzzle: {
        label: "Dicas por puzzle",
        hint: `Quantas dicas grátis cada puzzle do dia e do arquivo oferece. No modo livre são sempre ${FREE_HINTS_PER_PUZZLE}; o Termo não tem dicas.`,
      },
      termoAcceptsProfanity: {
        label: "Palavrões no Termo",
        hint: "Vale para o Termo do dia e do arquivo. O modo livre sempre recusa.",
      },
      minimumIosVersion: {
        label: "Versão mínima no iOS",
        hint: "Quem tem um app mais antigo precisa atualizar para jogar. Só aumente quando essa versão já estiver na App Store. 0.0.0 não bloqueia ninguém.",
      },
      minimumAndroidVersion: {
        label: "Versão mínima no Android",
        hint: "Quem tem um app mais antigo precisa atualizar para jogar. Só aumente quando essa versão já estiver no Google Play. 0.0.0 não bloqueia ninguém.",
      },
    } satisfies Record<RemoteConfigKey, { label: string; hint: string }>,
    members: {
      heading: "Quem administra",
      lead: "Administradores mudam a configuração; superusuários também decidem quem administra. Vale para a conta com esse e-mail vinculado.",
      roles: {
        superuser: "Superusuário",
        admin: "Administrador",
      } satisfies Record<AdminMemberRole, string>,
      roleLabel: "Papel",
      roleAria: (email: string) => `Papel de ${email}`,
      emailLabel: "E-mail",
      add: "Adicionar",
      remove: "Remover",
      removeAria: (email: string) => `Remover ${email}`,
      lastSuperuser:
        "É o único superusuário. Adicione outro antes de mudar ou remover este.",
    },
  },
  games: {
    termo: {
      kicker: "Palavras",
      name: gameNames.termo,
      description: "Cinco letras, seis chances, uma palavra.",
      play: {
        title: "Termo",

        rules:
          "Descubra a palavra de cinco letras em até seis tentativas. Digite sem acentos; cada tentativa precisa estar na lista de palavras aceitas.",
        progressLong: (used: number, max: number) =>
          `${used} de ${max} tentativas`,
        progressShort: (used: number, max: number) => `${used} de ${max}`,

        boardAria: "tabuleiro do Termo, seis tentativas de cinco letras",
        rowAria: termoRowAria,
        rowEmptyAria: (row: number, max: number) =>
          `tentativa ${row} de ${max}, vazia`,

        rowActiveAria: (row: number, max: number) =>
          `tentativa ${row} de ${max}, sua vez`,
        cellAria: (slot: number, length: number, letter: string) =>
          `letra ${slot} de ${length}: ${letter === "" ? "vazia" : letter}`,

        rowHeldAria: (row: number, max: number, guess: string) =>
          `tentativa ${row} de ${max}: ${termoLetters(guess)}, aguardando resposta`,

        letterTypedAria: (letter: string, slot: number, length: number) =>
          `${letter}, ${slot} de ${length}`,
        letterErasedAria: (letter: string, slot: number, length: number) =>
          `${letter} apagada, ${slot} de ${length}`,

        notInList: "não está na lista",
        offline: "Sem conexão — a tentativa vai assim que a conexão voltar.",
        failed: "Não foi possível enviar a tentativa.",
        retry: "Tentar de novo",

        keyboard: {
          label: "teclado",
          enterAria: "enviar a tentativa",
          eraseAria: "apagar a letra",

          letterAria,
          letterStateAria: (
            letter: string,
            state: "correct" | "present" | "absent",
          ) => `letra ${letter}: ${TERMO_TILE[state]}`,
          affordance:
            "No teclado: as letras escrevem, as setas mudam de casa, Enter (↵) envia e a tecla de apagar (⌫) apaga.",
        },

        unavailable: {
          title: "O Termo de hoje ainda não chegou.",
          body: "Alguma coisa saiu do lugar por aqui. Tente de novo daqui a pouco — o puzzle de hoje é o mesmo para todo mundo.",
          cta: "Voltar para Hoje",
        },
      },
      conclusion: {
        title: "Termo",
        kicker: "Palavras",
        notYet: {
          title: "Você ainda não concluiu o Termo de hoje.",
          cta: "Jogar o Termo de hoje",
        },
      },
      outcome: {
        wonLabel: "Concluído",
        wonDetail: (used: number, max: number) => `${used}/${max}`,
        wonAria: (used: number, max: number) =>
          `Termo concluído em ${used} de ${max} tentativas.`,
        lostLabel: "Jogado",
        lostDetail: (max: number) => `X/${max}`,

        lostAria: (max: number) =>
          `Termo jogado: as ${max} tentativas acabaram sem acerto.`,
      },

      dayWord: {
        won: (used: number, max: number) =>
          `Você acertou em ${used} de ${max} tentativas.`,
        lost: (max: number) => `As ${max} tentativas acabaram.`,
        lead: "A palavra de hoje era",
      },
    },
    sudoku: {
      kicker: "Números",
      name: gameNames.sudoku,
      description: "Nove números, nenhuma repetição.",
      play: {
        title: "Sudoku",

        rules: sudokuRules,
        progressLong: (filled: number, total: number) =>
          `${filled} de ${total} células`,
        progressShort: (level: string, filled: number, total: number) =>
          `${level} · ${filled} de ${total}`,
        levelLabel: "Nível",
        level: (tier: 1 | 2 | 3 | 4 | 5) =>
          ({ 1: "Fácil", 2: "Leve", 3: "Médio", 4: "Difícil", 5: "Puxado" })[
            tier
          ],
        boardAria: "grade do Sudoku, 9 por 9",
        cellAria: cellAriaSudoku,
        cellGivenAria: (
          row: number,
          column: number,
          value: number,
          where?: string,
        ) => `${sudokuPlace(row, column, where)}: ${value}, célula fixa`,
        cellInvalidAria: (
          row: number,
          column: number,
          value: number | null,
          where?: string,
        ) =>
          `${cellAriaSudoku(row, column, value, where)} — esta célula repete um número`,
        cellNotesAria: (label: string, digits: readonly number[]) =>
          `${label}, rascunho ${digits.join(", ")}`,
        keypad: {
          digitAria: (digit: number) => `escrever ${digit}`,
          noteDigitAria: (digit: number) => `anotar ${digit}`,
          notingAria: "Rascunho",
          digitCompleteAria: (digit: number) =>
            `escrever ${digit} — os 9 já estão no tabuleiro`,
          digitOverAria: (digit: number, count: number) =>
            `escrever ${digit} — colocado ${count} vezes, mais que 9`,
          eraseAria: "apagar a célula selecionada",
          affordance:
            "No teclado: 1 a 9 escrevem, Shift + número anota, N liga o rascunho e a tecla de apagar (⌫) apaga.",
        },
        hint: {
          correction: "Corrigimos um número que não fecha com as regras.",
          fill: "Não achamos um passo lógico simples aqui, então preenchemos uma célula para você.",
          nakedSingle: (
            digit: number,
            cell: SudokuCellCopy,
            units: readonly SudokuUnitKind[] = CLASSIC_SUDOKU_UNITS,
          ) =>
            `Na ${sudokuCell(cell)}, só o ${digit} cabe: ${sudokuUnitList(units)} já têm os outros números.`,
          hiddenSingle: (
            kind: SudokuUnitKind,
            digit: number,
            cell: SudokuCellCopy,
          ) =>
            `${inSudokuUnit(kind, cell)}, o ${digit} só cabe na ${sudokuSpot(kind, cell)}.`,
          afterNaked: (
            technique: string,
            digit: number,
            cell: SudokuCellCopy,
          ) =>
            `Com uma técnica avançada (${technique}), só o ${digit} sobra na ${sudokuCell(cell)}.`,
          afterHidden: (
            technique: string,
            kind: SudokuUnitKind,
            digit: number,
            cell: SudokuCellCopy,
          ) =>
            `Com uma técnica avançada (${technique}), o ${digit} só cabe na ${sudokuSpot(kind, cell)} ${ofSudokuUnit(kind, cell)}.`,
          technique: {
            pointing: "candidato travado",
            claiming: "candidato travado",
            nakedPair: "par fechado",
            hiddenPair: "par escondido",
            nakedTriple: "trio fechado",
            hiddenTriple: "trio escondido",
            xWingRows: "X-Wing",
            xWingCols: "X-Wing",
          },
        },
        unavailable: {
          title: "O Sudoku de hoje ainda não chegou.",
          body: "Alguma coisa saiu do lugar por aqui. Tente de novo daqui a pouco — o puzzle de hoje é o mesmo para todo mundo.",
          cta: "Voltar para Hoje",
        },
      },
      conclusion: {
        title: "Sudoku",
        kicker: "Números",
        notYet: {
          title: "Você ainda não concluiu o Sudoku de hoje.",
          cta: "Jogar o Sudoku de hoje",
        },
      },
    },
    nonogram: {
      kicker: "Imagem",
      name: gameNames.nonogram,
      description: "Os números escondem um desenho.",
      play: {
        title: "Nonogram",

        rules:
          "Os números de cada linha e de cada coluna são os blocos de células preenchidas, na ordem, com pelo menos um espaço entre eles. Preencha todos os blocos para revelar a figura.",

        progressLong: (filled: number, total: number) =>
          `${filled} de ${total} preenchidas`,
        progressShort: (size: number, filled: number, total: number) =>
          `${boardSize(size)} · ${filled} de ${total}`,
        sizeLabel: "Tamanho",
        size: boardSize,
        boardAria: (size: number) => `grade do Nonogram, ${size} por ${size}`,
        cellAria: cellAriaNonogram,

        rowCluesAria: (
          row: number,
          runs: readonly (number | string)[],
          placed: readonly boolean[],
        ) => `números da linha ${row}: ${runsText(runs, placed)}`,
        columnCluesAria: (
          column: number,
          runs: readonly (number | string)[],
          placed: readonly boolean[],
        ) => `números da coluna ${column}: ${runsText(runs, placed)}`,
        controls: {
          fillAria: "preencher células",
          crossAria: "marcar células fora da figura",
          affordance: "No teclado: 1 preenche, 2 marca, 0 apaga.",
        },
        hint: {
          explain: {
            correction: "Corrigimos uma célula que não fecha com os números.",
            fill: "Não achamos um passo lógico simples aqui, então preenchemos uma célula da figura para você.",
            cross:
              "Não achamos um passo lógico simples aqui, então marcamos uma célula fora da figura.",
            step: nonogramStep,
            filled: "preenchida",
            crossed: "marcada",
          },
        },
        unavailable: {
          title: "O Nonogram de hoje ainda não chegou.",
          body: "Alguma coisa saiu do lugar por aqui. Tente de novo daqui a pouco — o puzzle de hoje é o mesmo para todo mundo.",
          cta: "Voltar para Hoje",
        },
      },
      conclusion: {
        title: "Nonogram",
        kicker: "Imagem",
        notYet: {
          title: "Você ainda não concluiu o Nonogram de hoje.",
          cta: "Jogar o Nonogram de hoje",
        },
      },
      reveal: {
        aria: "A figura do Nonogram de hoje, formada pelas células preenchidas da sua grade.",
        lead: "A figura de hoje era",
        namedAria: (name: string) =>
          `Você revelou ${name} — a figura do Nonogram de hoje, formada pelas células preenchidas da sua grade.`,
      },
    },
    binairo: {
      kicker: "Lógica",
      name: gameNames.binairo,
      description: "Zeros e uns que odeiam andar em trio.",
      play: {
        title: "Binairo",

        rules:
          "Preencha a grade com zeros e uns. Cada linha e coluna tem quatro de cada, nunca três iguais seguidos, e nenhuma linha ou coluna se repete.",
        progressLong: (filled: number, total: number) =>
          `${filled} de ${total} células`,
        progressShort: (filled: number, total: number) =>
          `${filled} de ${total}`,
        boardAria: "grade do Binairo, 8 por 8",
        controls: {
          zero: "0",
          one: "1",
          zeroAria: "pintar zeros",
          oneAria: "pintar uns",
          affordance: (first: 0 | 1) =>
            `No mouse, o botão esquerdo põe ${first} e o direito põe ${1 - first}; clicar de novo apaga. No teclado: 0 e 1 escrevem, Backspace apaga.`,
        },
        cellAria,
        cellGivenAria: (row: number, column: number, value: 0 | 1) =>
          `linha ${row}, coluna ${column}: ${value}, célula fixa`,
        cellInvalidAria: (row: number, column: number, value: 0 | 1 | null) =>
          `${cellAria(row, column, value)} — esta célula quebra uma regra`,
        hint: {
          explain: {
            correction: "Corrigimos uma célula que não fecha com as regras.",
            fill: "Não achamos um passo lógico simples aqui, então preenchemos uma célula para você.",
            step: binairoStep,
          },
        },
        unavailable: {
          title: "O Binairo de hoje ainda não chegou.",
          body: "Alguma coisa saiu do lugar por aqui. Tente de novo daqui a pouco — o puzzle de hoje é o mesmo para todo mundo.",
          cta: "Voltar para Hoje",
        },
      },
      conclusion: {
        title: "Binairo",
        kicker: "Lógica",
        notYet: {
          title: "Você ainda não concluiu o Binairo de hoje.",
          cta: "Jogar o Binairo de hoje",
        },
      },
    },
    crossword: {
      kicker: "Pistas",
      name: gameNames.crossword,
      description: "Pistas curtas, respostas que se cruzam.",
      play: {
        title: "Cruzadinha",

        rules:
          "Preencha cada pista horizontal e vertical com as letras certas. Toque numa célula para escrever; toque de novo para trocar de direção.",

        progressLong: (filled: number, total: number) =>
          `${filled} de ${total} letras`,
        progressShort: (filled: number, total: number) =>
          `${filled} de ${total}`,
        boardAria: (size: number) => `grade da Cruzadinha, ${size} por ${size}`,

        direction: { across: "Horizontal", down: "Vertical" },
        cluesHeading: "Pistas",
        cluePrompt: "Toque numa célula para ver a pista.",
        clueLabel: (n: number, dir: "across" | "down") =>
          `${String(n)} ${dir === "across" ? "horizontal" : "vertical"}`,

        cellAria: (row: number, column: number, value: string | null) =>
          `linha ${row}, coluna ${column}: ${value === null ? "vazia" : letterAria(value)}`,
        blockAria: "célula bloqueada",

        keyboard: {
          label: "teclado",
          eraseAria: "apagar a letra selecionada",
          letterAria,
        },

        hint: {
          explain: {
            correction: "Corrigimos uma letra errada.",
            fill: "Não achamos uma pista aberta, então preenchemos uma letra para você.",
            step: (
              clue: string,
              crossing: string | null,
              row: number,
              column: number,
            ) =>
              `Uma letra da pista ${clue}${crossing === null ? "" : `, que também ajuda na ${crossing}`}: linha ${row}, coluna ${column}.`,
          },
        },

        unavailable: {
          title: "A Cruzadinha de hoje ainda não chegou.",
          body: "Alguma coisa saiu do lugar por aqui. Tente de novo daqui a pouco — o puzzle de hoje é o mesmo para todo mundo.",
          cta: "Voltar para Hoje",
        },
      },
      conclusion: {
        title: "Cruzadinha",
        kicker: "Pistas",
        notYet: {
          title: "Você ainda não concluiu a Cruzadinha de hoje.",
          cta: "Jogar a Cruzadinha de hoje",
        },
      },
    },
    queens: {
      kicker: "Regiões",
      name: gameNames.queens,
      description: "Uma coroa por linha, coluna e cor.",
      play: {
        title: "Rainhas",

        rules:
          "Ponha uma rainha em cada linha, em cada coluna e em cada região. Duas rainhas nunca se tocam, nem na diagonal. Toque uma vez para marcar, duas para pôr a rainha; arraste para marcar várias casas.",

        progressLong: (placed: number, total: number) =>
          `${placed} de ${total} rainhas`,
        progressShort: (size: number, placed: number, total: number) =>
          `${boardSize(size)} · ${placed} de ${total}`,
        sizeLabel: "Tamanho",
        size: boardSize,
        boardAria: (size: number) => `grade das Rainhas, ${size} por ${size}`,
        cellAria: cellAriaQueens,
        affordance: "No teclado: 1 põe a rainha, 2 marca, 0 apaga.",

        hint: {
          explain: {
            correction: "Corrigimos uma casa que não fecha com a solução.",
            fill: "Não achamos um passo lógico simples aqui, então pusemos uma rainha para você.",
            step: queensStep,
          },
        },

        unavailable: {
          title: "As Rainhas de hoje ainda não chegaram.",
          body: "Alguma coisa saiu do lugar por aqui. Tente de novo daqui a pouco — o puzzle de hoje é o mesmo para todo mundo.",
          cta: "Voltar para Hoje",
        },
      },
      conclusion: {
        title: "Rainhas",
        kicker: "Regiões",
        notYet: {
          title: "Você ainda não concluiu as Rainhas de hoje.",
          cta: "Jogar as Rainhas de hoje",
        },
      },
    },
    minesweeper: {
      kicker: "Minas",
      name: gameNames.minesweeper,
      description: "O campo inteiro se abre na lógica, sem chute.",
      play: {
        title: "Campo Minado",

        rules:
          "Abra todas as casas sem mina. Cada número conta as minas em volta. Toque para abrir e segure para pôr a bandeira. No mouse, o botão direito põe a bandeira e os dois botões juntos abrem em volta de um número. Teclado: setas, Espaço e F.",

        reset: {
          label: "Novo jogo",
          question: "Começar um novo jogo? Este será perdido.",
          cancel: "Cancelar",
        },

        unavailable: {
          title: "O Campo Minado de hoje ainda não chegou.",
          body: "Alguma coisa saiu do lugar por aqui. Tente de novo daqui a pouco — o puzzle de hoje é o mesmo para todo mundo.",
          cta: "Voltar para Hoje",
        },
      },
      conclusion: {
        title: "Campo Minado",
        kicker: "Minas",
        notYet: {
          title: "Você ainda não concluiu o Campo Minado de hoje.",
          cta: "Jogar o Campo Minado de hoje",
        },
        played: {
          state: "lost",
          label: "Jogado",
          detail: "Bum!",
          aria: "Campo Minado jogado: uma mina explodiu.",
        },
      },
    },
  },
} as const;

export type Messages = typeof messages;
