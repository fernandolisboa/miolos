import type { Choice } from "@miolos/play/free-play/choice";
import type { Accent } from "@miolos/ui/accents";

import { ChipGroup } from "../ui/chip-group";

export function ChoiceChips({
  accent,
  choice: { label, options, selected, onSelect },
}: {
  readonly accent: Accent;
  readonly choice: Choice;
}) {
  return (
    <ChipGroup
      label={label}
      accent={accent}
      selected={selected}
      options={options.map((option) => ({
        key: option.key,
        label: option.label,
        accessibilityLabel: option.aria,
      }))}
      onSelect={onSelect}
    />
  );
}
