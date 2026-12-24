// Two 32-bit FNV-style lanes over the UTF-16 code units.
export function digest(value: unknown): string {
  const text = JSON.stringify(value);
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let at = 0; at < text.length; at += 1) {
    const unit = text.charCodeAt(at);
    a = Math.imul(a ^ unit, 0x01000193);
    b = Math.imul(b ^ unit, 0x85ebca6b);
  }
  return [a, b]
    .map((lane) => (lane >>> 0).toString(16).padStart(8, "0"))
    .join("");
}
