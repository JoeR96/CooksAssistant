"use client";

import { useState } from "react";
import { Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, Typography, useMediaQuery, useTheme } from "@mui/material";
import { Check, Close } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import type { ShoppingItemView } from "@/lib/services/shopping-list-generator";
import { BASES, EXTRAS, itemsFor, mealName, MealOption, PROTEINS, REGULARS } from "@/lib/shopping/meal-builder";
import { ServingsStepper } from "./meal-slot-fields";

interface MealBuilderDialogProps {
  open: boolean;
  onClose: () => void;
  onAdded: (meal: string, items: ShoppingItemView[]) => void;
}

function OptionChips({ label, hint, options, picked, onPick }: {
  label: string;
  hint?: string;
  options: MealOption[];
  picked: MealOption[];
  onPick: (option: MealOption) => void;
}) {
  return (
    <Box role="group" aria-label={label}>
      <Typography component="h3" sx={{ mb: 1, fontWeight: 600 }}>
        {label}
        {hint && <Typography component="span" color="text.secondary" sx={{ ml: 1, fontSize: "0.875rem" }}>{hint}</Typography>}
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {options.map((option) => {
          const on = picked.includes(option);
          return (
            <Chip
              key={option.id}
              label={option.label}
              icon={on ? <Check /> : undefined}
              color={on ? "primary" : "default"}
              variant={on ? "filled" : "outlined"}
              aria-pressed={on}
              onClick={() => onPick(option)}
              sx={{ height: 44, borderRadius: "22px", px: 0.5, fontSize: "0.9375rem" }}
            />
          );
        })}
      </Box>
    </Box>
  );
}

export function MealBuilderDialog({ open, onClose, onAdded }: MealBuilderDialogProps) {
  const isMobile = useMediaQuery(useTheme().breakpoints.down("sm"));
  const [regular, setRegular] = useState<MealOption | null>(null);
  const [protein, setProtein] = useState<MealOption | null>(null);
  const [base, setBase] = useState<MealOption | null>(null);
  const [extras, setExtras] = useState<MealOption[]>([]);
  const [servings, setServings] = useState(1);
  // Only the ticks the user changed. Everything else follows whether it is a cupboard staple.
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const main = [regular, protein, base].filter((option) => option !== null);
  const picked = [...main, ...extras];
  const items = itemsFor(picked, servings).map((item) => ({ ...item, ticked: ticks[item.name] ?? !item.staple }));
  const toBuy = items.filter((item) => item.ticked);

  const reset = () => {
    setRegular(null);
    setProtein(null);
    setBase(null);
    setExtras([]);
    setServings(1);
    setTicks({});
    setError("");
  };

  // A regular meal is already complete, so it replaces the protein and base, and they replace it.
  const pickRegular = (option: MealOption) => {
    setRegular(option === regular ? null : option);
    setProtein(null);
    setBase(null);
  };
  const pickProtein = (option: MealOption) => {
    setProtein(option === protein ? null : option);
    setRegular(null);
  };
  const pickBase = (option: MealOption) => {
    setBase(option === base ? null : option);
    setRegular(null);
  };
  const pickExtra = (option: MealOption) =>
    setExtras((all) => (all.includes(option) ? all.filter((other) => other !== option) : [...all, option]));

  const add = async () => {
    if (saving) return;
    setSaving(true);
    setError("");
    const meal = mealName(main, extras);
    try {
      const list = await sendJson<ShoppingItemView[]>("/api/shopping-list/meals", "POST", {
        meal,
        items: toBuy.map(({ name, quantity }) => ({ name, quantity })),
      });
      onAdded(meal, list);
      reset();
    } catch {
      setError("Couldn't add that meal. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" fullScreen={isMobile} aria-labelledby="meal-builder-title">
      <DialogTitle id="meal-builder-title" sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.5rem" }}>
        Build a meal
        <IconButton aria-label="Close" onClick={onClose}><Close /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={3}>
          <OptionChips label="Your regulars" options={REGULARS} picked={picked} onPick={pickRegular} />
          <OptionChips label="Protein" hint="Or build your own" options={PROTEINS} picked={picked} onPick={pickProtein} />
          <OptionChips label="Rice or carb" options={BASES} picked={picked} onPick={pickBase} />
          <OptionChips label="Veg and extras" hint="Optional" options={EXTRAS} picked={picked} onPick={pickExtra} />
          <ServingsStepper value={servings} onChange={setServings} />

          {items.length > 0 && (
            <Box component="section" aria-label="What you need">
              <Typography component="h3" sx={{ fontWeight: 600 }}>What you need</Typography>
              <Typography color="text.secondary" sx={{ mb: 0.5, fontSize: "0.875rem" }}>Untick anything you already have.</Typography>
              {items.map((item) => (
                <Box key={item.name} component="label" sx={{ display: "flex", alignItems: "center", minHeight: 48, borderBottom: 1, borderColor: "divider", cursor: "pointer" }}>
                  <Checkbox checked={item.ticked} onChange={() => setTicks((all) => ({ ...all, [item.name]: !item.ticked }))} sx={{ ml: -1.25 }} />
                  <Typography sx={{ flex: 1 }}>{item.name}</Typography>
                  <Typography color="text.secondary">{item.quantity ?? (item.staple && !item.ticked ? "Cupboard" : "")}</Typography>
                </Box>
              ))}
            </Box>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ flexDirection: "column", gap: 1, p: 2, borderTop: 1, borderColor: "divider" }}>
        {error && <Typography role="alert" color="error">{error}</Typography>}
        <Button fullWidth variant="contained" disabled={saving || toBuy.length === 0} onClick={add} sx={{ minHeight: 48 }}>
          {toBuy.length === 0 ? "Pick a meal to add" : `Add ${toBuy.length} ${toBuy.length === 1 ? "item" : "items"} to list`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
