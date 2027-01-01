import { sql } from "drizzle-orm";

import { attachTokens } from "./schema";

export function emailMark(email: string | typeof attachTokens.email) {
  return sql`'sha256:' || encode(sha256(convert_to(${email}, 'UTF8')), 'hex')`;
}

export function forgetAttachAddresses(userId: string) {
  return sql`
    update attach_tokens
       set user_id = null, email = ${emailMark(attachTokens.email)}
     where user_id = ${userId}
        or email = (select email from users where id = ${userId})
  `;
}
