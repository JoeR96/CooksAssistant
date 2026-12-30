interface ExportItem {
  name: string;
  quantity?: string | null;
}

/**
 * The things to buy, as plain text with one item per line. There are no headings or bullets,
 * because Notes on iPhone turns every selected line into its own checklist item.
 */
export function shoppingListText(items: ExportItem[]): string {
  return items
    .map((item) => `${item.name}${item.quantity ? ` (${item.quantity})` : ""}`.replace(/\s+/g, " ").trim())
    .join("\n");
}
