"use client";

import { deleteAccountAnchor, messages } from "@miolos/play/i18n";
import { writeSyncState } from "@miolos/play/settings/sync-state";
import { useState } from "react";

import { deleteAccount } from "../../src/attach/attach-client";
import { ConfirmAction } from "../../src/components/confirm-action";
import { forgetServerDone } from "../../src/hub/server-done";
import styles from "./page.module.css";

export function DeleteAccount() {
  const [done, setDone] = useState(false);
  const copy = messages.deleteAccount;

  return (
    <section id={deleteAccountAnchor} className={styles.deleteSection}>
      <h2 className={styles.heading}>{copy.heading}</h2>
      <p className={styles.body}>{copy.explain}</p>

      {done ? (
        <div>
          <p className={styles.deleteDone}>{copy.done}</p>
          <p className={styles.body}>{copy.doneNote}</p>
        </div>
      ) : (
        <ConfirmAction
          labels={copy}
          run={deleteAccount}
          onDone={() => {
            writeSyncState({ on: false, pending: false });
            forgetServerDone();
            setDone(true);
          }}
        />
      )}
    </section>
  );
}
