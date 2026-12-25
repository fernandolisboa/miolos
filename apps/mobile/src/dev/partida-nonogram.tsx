import {
  NonogramFreeScreen,
  type NonogramScreenDeps,
} from "../free-play/nonogram-free-screen";
import {
  generateColoredNonogramOffThread,
  generateNonogramOffThread,
} from "../free-play/off-thread";

const pickSeed = () => 483;

// The site's boards for this seed. .maestro names their cells by number.
export const PARTIDA_NONOGRAM = {
  classico: { pickSeed, generate: generateNonogramOffThread },
  cores: { pickSeed, generate: generateColoredNonogramOffThread },
} satisfies NonogramScreenDeps;

export function PartidaNonogram() {
  return <NonogramFreeScreen deps={PARTIDA_NONOGRAM} />;
}
