import { messages } from "../i18n";
import { onConcludedWrite } from "../play/play-record";
import {
  subscribeToPlayRecords,
  type RecordSnapshot,
} from "../play/use-record-snapshot";

export function subscribeToLateRecord(onStoreChange: () => void): () => void {
  const leaveRecords = subscribeToPlayRecords(onStoreChange);
  const leaveWrites = onConcludedWrite(onStoreChange);
  return () => {
    leaveRecords();
    leaveWrites();
  };
}

export function lateNote(
  snapshot: RecordSnapshot,
  alreadyConcluded: boolean,
): string {
  const copy = messages.archive.result;
  if (!snapshot.hydrated || snapshot.record?.concluded !== true) {
    return copy.notStored;
  }
  if (snapshot.record.pendingSync) {
    return copy.pending;
  }
  if (snapshot.record.syncOutcome === "rejected") {
    return copy.rejected;
  }
  return alreadyConcluded ? copy.already : copy.late;
}
