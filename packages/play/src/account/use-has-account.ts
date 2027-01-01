import { useMountFetch } from "../api/use-mount-fetch";
import { fetchAccountState, fetchGoogleState } from "./account-client";

async function readHasAccount(): Promise<boolean> {
  const [account, google] = await Promise.all([
    fetchAccountState(),
    fetchGoogleState(),
  ]);
  return Boolean(account?.email) || google === "linked";
}

export const useHasAccount = (): boolean =>
  useMountFetch(readHasAccount) === true;
