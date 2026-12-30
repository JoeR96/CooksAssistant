const AMOUNT = /^(\d+(?:\.\d+)?)\s*([a-z]*)$/i;
const singular = (unit: string) => (unit.length > 2 ? unit.replace(/s$/i, "") : unit).toLowerCase();

/** "300g", "2 tins", or plain "2". You can't buy part of an egg, so amounts round up. */
export function formatQuantity(amount: number, unit = ""): string {
  const whole = Math.ceil(amount);
  if (unit.length <= 2) return `${whole}${unit}`;
  return `${whole} ${unit}${whole === 1 ? "" : "s"}`;
}

/** Adds two quantities. Ones that don't share a unit are kept side by side, such as "200g + 1 tin". */
export function addQuantities(a: string | null, b: string | null): string | null {
  if (!a || !b) return a || b;
  const parts = a.split(" + ");
  const extra = AMOUNT.exec(b);
  const match = extra ? parts.findIndex((part) => {
    const found = AMOUNT.exec(part);
    return found && singular(found[2]) === singular(extra[2]);
  }) : -1;
  if (match === -1 || !extra) return [...parts, b].join(" + ");
  const current = AMOUNT.exec(parts[match])!;
  parts[match] = formatQuantity(Number(current[1]) + Number(extra[1]), singular(extra[2]));
  return parts.join(" + ");
}
