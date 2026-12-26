import { privacyPage } from "@miolos/play/legal/privacy";

import { DeleteAccount } from "../account/delete-account";
import { LegalScreen } from "../legal/legal-page";

export default function Privacy() {
  return (
    <LegalScreen page={privacyPage}>
      <DeleteAccount />
    </LegalScreen>
  );
}
