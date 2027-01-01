"use client";

import { FormEvent, ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { Box, Button, ButtonBase, Card, Checkbox, Collapse, Container, IconButton, LinearProgress, TextField, Typography } from "@mui/material";
import { Close, ExpandMore, RestaurantMenu } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import { shoppingListText } from "@/lib/shopping/export";
import { ShoppingListExport } from "./shopping-list-export";
import type { ShoppingItemView } from "@/lib/services/shopping-list-generator";
import { AISLE_ORDER } from "@/lib/shopping/aisles";
import { isToBuy, itemKey, lineKey, shoppingLines, type ShoppingLine } from "@/lib/shopping/lines";
import { MealBuilderDialog } from "./meal-builder-dialog";
import { useToast } from "./toast";

const ADDED = "Added by you";
const countOf = (lines: ShoppingLine[]) => `${lines.length} thing${lines.length === 1 ? "" : "s"}`;

export function ShoppingList({ initialItems }: { initialItems: ShoppingItemView[] }) {
  const { addToast } = useToast();
  const [items, setItems] = useState(initialItems);
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [building, setBuilding] = useState(false);

  useEffect(() => setItems(initialItems), [initialItems]);

  const lines = shoppingLines(items);
  const toBuy = lines.filter(isToBuy);
  const basket = lines.filter((line) => line.checked);
  const pantry = lines.filter((line) => line.pantry);
  const freezer = lines.filter((line) => line.freezer);
  const groups = [...AISLE_ORDER, ADDED]
    .map((aisle) => ({ aisle, lines: toBuy.filter((line) => (line.aisle ?? ADDED) === aisle) }))
    .filter((group) => group.lines.length > 0);

  const change = (ids: string[], updates: Partial<Pick<ShoppingItemView, "checked" | "needed">>) =>
    setItems((all) => all.map((item) => (ids.includes(item.id) ? { ...item, ...updates } : item)));

  /** Sends one request per item and returns the ids that failed. */
  const sendAll = async (ids: string[], method: "PATCH" | "DELETE", body?: object) => {
    const results = await Promise.allSettled(ids.map((id) => sendJson(`/api/shopping-list/items/${id}`, method, body)));
    return ids.filter((_, index) => results[index].status === "rejected");
  };

  /** Shows the change at once, and puts back any part of it that couldn't be saved. */
  const flip = async (ids: string[], field: "checked" | "needed", value: boolean, what: string) => {
    change(ids, { [field]: value });
    const failed = await sendAll(ids, "PATCH", { [field]: value });
    if (failed.length > 0) {
      change(failed, { [field]: !value });
      addToast({ type: "error", title: `Couldn't save ${what}. Check your connection.` });
    }
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || adding) return;
    setAdding(true);
    try {
      const item = await sendJson<ShoppingItemView>("/api/shopping-list/items", "POST", { name });
      if (toBuy.some((line) => line.key === lineKey(itemKey(item), false))) addToast({ type: "success", title: `Already on the list: ${item.name}` });
      setItems((all) => [...all, item]);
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

  const row = (line: ShoppingLine) => (
    <Box key={line.key} sx={{ display: "flex", alignItems: "center", borderBottom: 1, borderColor: "divider" }}>
      <Box component="label" sx={{ display: "flex", flex: 1, minWidth: 0, minHeight: 52, alignItems: "center", gap: 0.5, cursor: "pointer" }}>
        <Checkbox checked={line.checked} onChange={() => flip(line.ids, "checked", !line.checked, line.name)} sx={{ ml: -1.25 }} />
        <Box sx={{ flex: 1, minWidth: 0, py: 0.75 }}>
          <Typography sx={{ textDecoration: line.checked ? "line-through" : "none", overflowWrap: "anywhere" }}>{line.name}</Typography>
          {line.usedFor.length > 0 && (
            <Typography sx={{ fontSize: "0.8125rem", color: "text.secondary" }}>{line.usedFor.join(" · ")}</Typography>
          )}
        </Box>
        {line.quantity && <Typography sx={{ flexShrink: 0, maxWidth: 120, textAlign: "right", fontSize: "0.9375rem", color: "text.secondary" }}>{line.quantity}</Typography>}
      </Box>
      {line.ownIds.length > 0 && (
        <IconButton aria-label={`Remove ${line.name}`} onClick={() => remove(line)} sx={{ width: 44, height: 44 }}><Close fontSize="small" /></IconButton>
      )}
    </Box>
  );
  const heading = { fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.125rem" };
  const total = toBuy.length + basket.length;
  const flipNeeded = (line: ShoppingLine) => flip(line.ids, "needed", !line.needed, line.name);

  return (
    <Container maxWidth="lg" sx={{ pt: 1, pb: 4 }}>
      {total > 0 && (
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
          <Box sx={{ flex: 1 }}>
            <Typography aria-live="polite" sx={{ mb: 1, fontWeight: 600 }}>{toBuy.length === 0 ? "All done" : `${toBuy.length} left to buy`}</Typography>
            <LinearProgress variant="determinate" aria-label="Shopping progress" value={(basket.length / total) * 100} sx={{ height: 8, borderRadius: 4 }} />
          </Box>
          {toBuy.length > 0 && <ShoppingListExport text={shoppingListText(groups.flatMap((group) => group.lines))} />}
        </Box>
      )}

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
        <Box component="form" onSubmit={add} sx={{ display: "flex", flex: "1 1 280px", gap: 1 }}>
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
        <Button variant="outlined" startIcon={<RestaurantMenu />} onClick={() => setBuilding(true)} sx={{ flex: { xs: "1 1 100%", sm: "none" }, minHeight: 44 }}>Build a meal</Button>
      </Box>
      <MealBuilderDialog
        open={building}
        onClose={() => setBuilding(false)}
        onAdded={(meal, list) => {
          setItems(list);
          setBuilding(false);
          addToast({ type: "success", title: `Added ${meal}` });
        }}
      />

      {pantry.length > 0 && (
        <KeptPanel title={`Check your pantry for ${countOf(pantry)}`} lines={pantry} onFlip={flipNeeded}>
          <Button component={Link} href="/ingredients?show=pantry" sx={{ minHeight: 44 }}>Change pantry items</Button>
        </KeptPanel>
      )}
      {freezer.length > 0 && (
        <KeptPanel title={`In your freezer: ${countOf(freezer)}`} lines={freezer} showAmounts onFlip={flipNeeded}>
          <Button component={Link} href="/ingredients?show=freezer" sx={{ minHeight: 44 }}>Change freezer items</Button>
        </KeptPanel>
      )}

      {items.length === 0 && (
        <Card sx={{ p: 4, textAlign: "center" }}>
          <Typography component="h2" sx={{ fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.375rem" }}>Nothing to buy yet</Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 2.5 }}>Build a meal above, or plan some days and its ingredients show up here.</Typography>
          <Button component={Link} href="/meal-plans" variant="contained" sx={{ minHeight: 44 }}>Plan meals</Button>
        </Card>
      )}

      <Box sx={{ columnCount: { xs: 1, md: 2, lg: 3 }, columnGap: 5 }}>
        {groups.map((group) => (
          <Box key={group.aisle} component="section" aria-label={group.aisle} sx={{ breakInside: "avoid", mb: 3 }}>
            <Typography component="h2" sx={{ ...heading, mb: 0.5 }}>{group.aisle}</Typography>
            {group.lines.map(row)}
          </Box>
        ))}
      </Box>

      {basket.length > 0 && (
        <Box component="section" aria-label="In the basket">
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Typography component="h2" sx={heading}>In the basket ({basket.length})</Typography>
            <Button onClick={() => flip(basket.flatMap((line) => line.ids), "checked", false, "that")} sx={{ minHeight: 44 }}>Untick all</Button>
          </Box>
          <Box sx={{ opacity: 0.7, columnCount: { xs: 1, md: 2, lg: 3 }, columnGap: 5, "& > *": { breakInside: "avoid" } }}>{basket.map(row)}</Box>
        </Box>
      )}
    </Container>
  );
}

/** Planned things the user already has, closed until opened. Tapping one puts it on the list. */
function KeptPanel({ title, lines, showAmounts = false, onFlip, children }: { title: string; lines: ShoppingLine[]; showAmounts?: boolean; onFlip: (line: ShoppingLine) => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const needed = lines.filter((line) => line.needed).length;
  return (
    <Card sx={{ mb: 2 }}>
      <ButtonBase
        aria-expanded={open}
        onClick={() => setOpen((was) => !was)}
        sx={{ width: "100%", minHeight: 64, px: 2, py: 1.25, gap: 1.5, textAlign: "left" }}
      >
        <Box sx={{ flex: 1 }}>
          <Typography sx={{ fontWeight: 600 }}>{title}</Typography>
          <Typography variant="body2" color="text.secondary">{needed > 0 ? `${needed} added to the list` : "Tap any you have run out of"}</Typography>
        </Box>
        <ExpandMore sx={{ transform: open ? "rotate(180deg)" : "none" }} />
      </ButtonBase>
      <Collapse in={open} unmountOnExit>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, px: 2, pt: 0.5, pb: 2 }}>
          {lines.map((line) => (
            <ButtonBase
              key={line.key}
              aria-pressed={line.needed}
              onClick={() => onFlip(line)}
              sx={{ minHeight: 44, px: 1.75, borderRadius: "22px", border: 1, borderColor: line.needed ? "primary.main" : "divider", bgcolor: line.needed ? "primary.main" : "transparent", color: line.needed ? "primary.contrastText" : "text.primary", fontFamily: "inherit", fontSize: "0.9375rem", fontWeight: 500 }}
            >
              {line.name}{showAmounts && line.quantity && ` · ${line.quantity}`}
            </ButtonBase>
          ))}
          {children}
        </Box>
      </Collapse>
    </Card>
  );
}
