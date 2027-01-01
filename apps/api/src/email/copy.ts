const signature = ["", "-- ", "O Miolos é feito pela FILX Tecnologia."];

export const magicLinkSubject = "Seu link mágico do Miolos";

export function magicLinkBody(url: string): string {
  return [
    "Olá!",
    "",
    "Use o link abaixo para vincular este e-mail à sua conta do Miolos —",
    "é ele que recupera a sua sequência e a leva para outro aparelho:",
    "",
    url,
    "",
    "O link vale por 30 minutos e funciona uma única vez.",
    "Importante: só confirme se foi você quem pediu este link agora mesmo.",
    "Se você não pediu, ignore este e-mail — nada acontece sem o clique.",
    ...signature,
  ].join("\n");
}

export function signInCodeSubject(code: string): string {
  return `${code} é o seu código do Miolos`;
}

export function signInCodeBody(code: string): string {
  return [
    "Olá!",
    "",
    "Digite este código no aplicativo do Miolos para entrar com este e-mail:",
    "",
    code,
    "",
    "Ele vale por 30 minutos e funciona uma única vez.",
    "Não passe este código para ninguém, nem para quem disser que é do Miolos: quem tem o código entra na sua conta.",
    "Não pediu? É só ignorar. Sem o código, nada acontece.",
    ...signature,
  ].join("\n");
}

export const streakReminderSubject = "Sua sequência no Miolos está em risco";

export function streakReminderBody(streak: number, webOrigin: string): string {
  const dias = streak === 1 ? "1 dia" : `${streak} dias`;
  return [
    `Sua sequência de ${dias} termina à meia-noite, no horário de Brasília.`,
    "Jogue hoje para mantê-la:",
    "",
    webOrigin,
    "",
    "Você recebe este lembrete porque pediu lembretes por e-mail no Miolos.",
    "No máximo um por dia, e nunca propaganda.",
    `Para não receber mais, desmarque o lembrete por e-mail em Ajustes: ${webOrigin}/ajustes`,
    ...signature,
  ].join("\n");
}
