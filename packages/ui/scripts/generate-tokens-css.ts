import { writeFileSync } from "node:fs";

import { renderTokensCss } from "./render-tokens-css.ts";

writeFileSync(new URL("../tokens.css", import.meta.url), renderTokensCss());
