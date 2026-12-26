import { messages } from "../i18n";
import type { RecordSnapshot } from "../play/use-record-snapshot";

export function lateNote(
  snapshot: RecordSnapshot,
  alreadyConcluded: boolean,
): string {
  const copy = messages.archive.result;
  if (!snapshot.hydrated || snapshot.record === undefined) {
    return copy.notStored;
  }
  if (!snapshot.record.concluded) {
    return snapshot.refused ? copy.notStored : copy.pending;
  }
  if (snapshot.record.pendingSync) {
    return copy.pending;
  }
  if (snapshot.record.syncOutcome === "rejected") {
    return copy.rejected;
  }
  return alreadyConcluded ? copy.already : copy.late;
}
