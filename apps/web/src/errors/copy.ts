import { wordmarkTitle } from "../metadata/wordmark-title";

const home = "Voltar para Hoje";

export const errorCopy = {
  home,
  notFound: {
    pageTitle: wordmarkTitle("Página não encontrada"),
    title: "Essa página não saiu na edição.",
    body: "O endereço pode ter mudado, ou nunca existiu. Os puzzles do dia continuam no lugar.",
  },
  server: {
    pageTitle: wordmarkTitle("Deu ruim"),
    title: "Deu ruim do nosso lado.",
    body: "O que você já jogou neste aparelho continua guardado.",
    retry: "Tentar de novo",
  },
};
