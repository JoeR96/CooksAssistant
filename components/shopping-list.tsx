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

  const left = items.filter((item) => !item.checked).length;
  const groups = [...AISLE_ORDER, ADDED]
    .map((aisle) => ({ aisle, items: items.filter((item) => (item.fromPlan || item.builtFor.length > 0 ? aisleFor(item.name) : ADDED) === aisle) }))
    .filter((group) => group.items.length > 0);

  const setChecked = (id: string, checked: boolean) =>
    setItems((all) => all.map((item) => (item.id === id ? { ...item, checked } : item)));

  const toggle = async (item: ShoppingItemView) => {
    setChecked(item.id, !item.checked);
    try {
      await sendJson(`/api/shopping-list/items/${item.id}`, "PATCH", { checked: !item.checked });
    } catch {
      setChecked(item.id, item.checked);
      addToast({ type: "error", title: `Couldn't save ${item.name}. Check your connection.` });
    }
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || adding) return;
    setAdding(true);
    try {
      const item = await sendJson<ShoppingListItem>("/api/shopping-list/items", "POST", { name });
      setItems((all) => [...all, { ...item, recipes: [] }]);
      setName("");
    } catch {
      addToast({ type: "error", title: "Couldn't add that. Try again." });
    } finally {
      setAdding(false);
    }
  };

  const remove = async (item: ShoppingItemView) => {
    setItems((all) => all.filter((other) => other.id !== item.id));
    try {
      await sendJson(`/api/shopping-list/items/${item.id}`, "DELETE");
    } catch {
      setItems((all) => [...all, item]);
      addToast({ type: "error", title: `Couldn't remove ${item.name}.` });
    }
  };

  return (
    <Container maxWidth="md" sx={{ pt: 1, pb: 4 }}>
      {items.length > 0 && (
        <Box sx={{ mb: 2 }}>
          <Typography aria-live="polite" sx={{ mb: 1, fontWeight: 600 }}>
            {left === 0 ? "All done" : `${left} of ${items.length} left`}
          </Typography>
          <LinearProgress variant="determinate" aria-label="Shopping progress" value={((items.length - left) / items.length) * 100} sx={{ height: 8, borderRadius: 4 }} />
          {left > 0 && <ShoppingListExport text={shoppingListText(groups.flatMap((group) => group.items))} />}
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
            {group.items.map((item) => (
              <Box key={item.id} sx={{ display: "flex", alignItems: "center", borderBottom: 1, borderColor: "divider" }}>
                <Box component="label" sx={{ display: "flex", flex: 1, minWidth: 0, minHeight: 52, alignItems: "center", gap: 0.5, cursor: "pointer" }}>
                  <Checkbox checked={item.checked} onChange={() => toggle(item)} sx={{ ml: -1.25 }} />
                  <Box sx={{ minWidth: 0, py: 0.75, opacity: item.checked ? 0.6 : 1 }}>
                    <Typography sx={{ textDecoration: item.checked ? "line-through" : "none", overflowWrap: "anywhere" }}>
                      {item.name}{item.quantity && ` (${item.quantity})`}
                    </Typography>
                    {[...item.recipes, ...item.builtFor].length > 0 && (
                      <Typography sx={{ fontSize: "0.8125rem", color: "text.secondary" }}>{[...item.recipes, ...item.builtFor].join(" · ")}</Typography>
                    )}
                  </Box>
                </Box>
                {!item.fromPlan && (
                  <IconButton aria-label={`Remove ${item.name}`} onClick={() => remove(item)} sx={{ width: 44, height: 44 }}><Close fontSize="small" /></IconButton>
                )}
              </Box>
            ))}
          </Box>
        ))}
      </Stack>
    </Container>
  );
}
