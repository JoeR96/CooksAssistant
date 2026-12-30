"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Box, Button, Card, Checkbox, Container, IconButton, LinearProgress, Stack, TextField, Typography } from "@mui/material";
import { Close, RestaurantMenu } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import { shoppingListText } from "@/lib/shopping/export";
import { ShoppingListExport } from "./shopping-list-export";
import type { ShoppingListItem } from "@/lib/db/types";
import type { ShoppingItemView } from "@/lib/services/shopping-list-generator";
import { AISLE_ORDER, aisleFor } from "@/lib/shopping/aisles";
import { readItem, shoppingLines, type ShoppingLine } from "@/lib/shopping/lines";
import { MealBuilderDialog } from "./meal-builder-dialog";
import { useToast } from "./toast";

const ADDED = "Added by you";

export function ShoppingList({ initialItems }: { initialItems: ShoppingItemView[] }) {
  const { addToast } = useToast();
  const [items, setItems] = useState(initialItems);
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [building, setBuilding] = useState(false);

  useEffect(() => setItems(initialItems), [initialItems]);

  const lines = shoppingLines(items);
  const left = lines.filter((line) => !line.checked).length;
  const groups = [...AISLE_ORDER, ADDED]
    .map((aisle) => ({ aisle, lines: lines.filter((line) => (line.typedIn ? ADDED : aisleFor(line.name)) === aisle) }))
    .filter((group) => group.lines.length > 0);

  const setChecked = (ids: string[], checked: boolean) =>
    setItems((all) => all.map((item) => (ids.includes(item.id) ? { ...item, checked } : item)));

  /** Sends one request per item and returns the ids that failed. */
  const sendAll = async (ids: string[], method: "PATCH" | "DELETE", body?: object) => {
    const results = await Promise.allSettled(ids.map((id) => sendJson(`/api/shopping-list/items/${id}`, method, body)));
    return ids.filter((_, index) => results[index].status === "rejected");
  };

  const toggle = async (line: ShoppingLine) => {
    setChecked(line.ids, !line.checked);
    const failed = await sendAll(line.ids, "PATCH", { checked: !line.checked });
    if (failed.length > 0) {
      setChecked(failed, line.checked);
      addToast({ type: "error", title: `Couldn't save ${line.name}. Check your connection.` });
    }
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || adding) return;
    setAdding(true);
    try {
      const item = await sendJson<ShoppingListItem>("/api/shopping-list/items", "POST", { name });
      const { key, name: added } = readItem(item);
      if (items.some((other) => !other.checked && readItem(other).key === key)) addToast({ type: "success", title: `${added} was already on the list, so it's one line` });
      setItems((all) => [...all, { ...item, recipes: [] }]);
      setName("");
    } catch {
      addToast({ type: "error", title: "Couldn't add that. Try again." });
    } finally {
      setAdding(false);
    }
  };

  const remove = async (line: ShoppingLine) => {
    const removed = items.filter((item) => line.ownIds.includes(item.id));
    setItems((all) => all.filter((item) => !line.ownIds.includes(item.id)));
    const failed = await sendAll(line.ownIds, "DELETE");
    if (failed.length > 0) {
      setItems((all) => [...all, ...removed.filter((item) => failed.includes(item.id))]);
      addToast({ type: "error", title: `Couldn't remove ${line.name}.` });
    }
  };

  return (
    <Container maxWidth="md" sx={{ pt: 1, pb: 4 }}>
      {items.length > 0 && (
        <Box sx={{ mb: 2 }}>
          <Typography aria-live="polite" sx={{ mb: 1, fontWeight: 600 }}>
            {left === 0 ? "All done" : `${left} of ${lines.length} left`}
          </Typography>
          <LinearProgress variant="determinate" aria-label="Shopping progress" value={((lines.length - left) / lines.length) * 100} sx={{ height: 8, borderRadius: 4 }} />
          {left > 0 && <ShoppingListExport text={shoppingListText(groups.flatMap((group) => group.lines))} />}
        </Box>
      )}

      <Box component="form" onSubmit={add} sx={{ display: "flex", gap: 1, mb: 1.5 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Add something else"
          value={name}
          onChange={(event) => setName(event.target.value)}
          slotProps={{ htmlInput: { "aria-label": "Add something else", maxLength: 255 } }}
          sx={{ "& .MuiInputBase-root": { height: 44 } }}
        />
        <Button type="submit" variant="contained" disabled={adding || !name.trim()} sx={{ height: 44 }}>Add</Button>
      </Box>
      <Button fullWidth variant="outlined" startIcon={<RestaurantMenu />} onClick={() => setBuilding(true)} sx={{ minHeight: 44, mb: 3 }}>Build a meal</Button>
      <MealBuilderDialog
        open={building}
        onClose={() => setBuilding(false)}
        onAdded={(meal, list) => {
          setItems(list);
          setBuilding(false);
          addToast({ type: "success", title: `Added ${meal}` });
        }}
      />

      {items.length === 0 && (
        <Card sx={{ p: 4, textAlign: "center" }}>
          <Typography component="h2" sx={{ fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.375rem" }}>Nothing to buy yet</Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 2.5 }}>Build a meal above, or plan your week and its ingredients show up here.</Typography>
          <Button component={Link} href="/meal-plans" variant="contained" sx={{ minHeight: 44 }}>Plan this week</Button>
        </Card>
      )}

      <Stack spacing={3}>
        {groups.map((group) => (
          <Box key={group.aisle} component="section" aria-label={group.aisle}>
            <Typography component="h2" sx={{ mb: 0.5, fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.125rem" }}>{group.aisle}</Typography>
            {group.lines.map((line) => (
              <Box key={line.key} sx={{ display: "flex", alignItems: "center", borderBottom: 1, borderColor: "divider" }}>
                <Box component="label" sx={{ display: "flex", flex: 1, minWidth: 0, minHeight: 52, alignItems: "center", gap: 0.5, cursor: "pointer" }}>
                  <Checkbox checked={line.checked} onChange={() => toggle(line)} sx={{ ml: -1.25 }} />
                  <Box sx={{ minWidth: 0, py: 0.75, opacity: line.checked ? 0.6 : 1 }}>
                    <Typography sx={{ textDecoration: line.checked ? "line-through" : "none", overflowWrap: "anywhere" }}>
                      {line.name}{line.quantity && ` (${line.quantity})`}
                    </Typography>
                    {line.usedFor.length > 0 && (
                      <Typography sx={{ fontSize: "0.8125rem", color: "text.secondary" }}>{line.usedFor.join(" · ")}</Typography>
                    )}
                  </Box>
                </Box>
                {line.ownIds.length > 0 && (
                  <IconButton aria-label={`Remove ${line.name}`} onClick={() => remove(line)} sx={{ width: 44, height: 44 }}><Close fontSize="small" /></IconButton>
                )}
              </Box>
            ))}
          </Box>
        ))}
      </Stack>
    </Container>
  );
}
