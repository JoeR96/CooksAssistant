interface ExportItem {
  name: string;
  checked: boolean;
  quantity?: string | null;
}

/**
 * What is still to buy, as plain text with one item per line. There are no headings or bullets,
 * because Notes on iPhone turns every selected line into its own checklist item.
 */
export function shoppingListText(items: ExportItem[]): string {
  return items
    .filter((item) => !item.checked)
    .map((item) => `${item.name}${item.quantity ? ` (${item.quantity})` : ""}`.replace(/\s+/g, " ").trim())
    .join("\n");
}
