"use client";

import { useEffect, useState } from "react";
import { Box, ButtonBase, Checkbox, FormControlLabel, Stack, Typography } from "@mui/material";
import type { Recipe } from "@/lib/db/types";
import { QUICK_SIDES } from "@/lib/quick-sides";
import { itemsFor } from "@/lib/shopping/meal-builder";

export const NO_SIDES = "You have no sides yet. Choose Side when you add or edit a recipe, and it will show here.";

export interface ChosenSides {
  /** Ids of side Recipes. */
  recipes: string[];
  /** Ids from `lib/quick-sides.ts`. */
  quick: string[];
}

export const NONE_CHOSEN: ChosenSides = { recipes: [], quick: [] };

const flip = (ids: string[], id: string) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]);

/** The user's sides, or null while loading. Loads each time `wanted` becomes true. */
export function useSides(wanted: boolean): Recipe[] | null | "failed" {
  const [sides, setSides] = useState<Recipe[] | null | "failed">(null);
  useEffect(() => {
    if (!wanted) return;
    let current = true;
    setSides(null);
    fetch("/api/recipes?course=side")
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((found) => current && setSides(found))
      .catch(() => current && setSides("failed"));
    return () => {
      current = false;
    };
  }, [wanted]);
  return sides;
}

interface SidePickerProps {
  sides: Recipe[] | null | "failed";
  value: ChosenSides;
  onChange: (value: ChosenSides) => void;
  /** For the amounts shown on quick sides. */
  servings: number;
}

export function SidePicker({ sides, value, onChange, servings }: SidePickerProps) {
  return (
    <Stack spacing={2.5}>
      <Box role="group" aria-label="Quick sides">
        <Typography sx={{ mb: 1, fontWeight: 600 }}>Quick sides</Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1 }}>
          {QUICK_SIDES.map((side) => {
            const chosen = value.quick.includes(side.id);
            const [first] = itemsFor([side], servings);
            return (
              <ButtonBase
                key={side.id}
                aria-pressed={chosen}
                onClick={() => onChange({ ...value, quick: flip(value.quick, side.id) })}
                sx={{ justifyContent: "flex-start", gap: 1.25, minHeight: 60, px: 1.5, py: 1, borderRadius: "12px", border: 2, borderColor: chosen ? "primary.main" : "divider", bgcolor: chosen ? "action.selected" : "transparent", textAlign: "left", "&:hover": { bgcolor: "action.hover" } }}
              >
                <Box component="span" aria-hidden sx={{ fontSize: "1.5rem" }}>{side.emoji}</Box>
                <Box component="span" sx={{ minWidth: 0 }}>
                  <Typography component="span" sx={{ display: "block", fontWeight: 600, lineHeight: 1.25 }}>{side.label}</Typography>
                  <Typography component="span" sx={{ display: "block", fontSize: "0.8125rem", color: "text.secondary" }}>
                    {side.ingredients.length > 1 ? `${side.ingredients.length} ingredients` : first.quantity}
                  </Typography>
                </Box>
              </ButtonBase>
            );
          })}
        </Box>
      </Box>

      <Box role="group" aria-label="Your side recipes">
        <Typography sx={{ mb: 1, fontWeight: 600 }}>Your side recipes</Typography>
        {sides === null && <Typography color="text.secondary">Loading sides…</Typography>}
        {sides === "failed" && <Typography color="text.secondary">Couldn&apos;t load your side recipes. You can add one from the plan later.</Typography>}
        {sides?.length === 0 && <Typography color="text.secondary">{NO_SIDES}</Typography>}
        {Array.isArray(sides) && (
          <Stack spacing={1}>
            {sides.map((side) => {
              const chosen = value.recipes.includes(side.id);
              return (
                <FormControlLabel
                  key={side.id}
                  label={side.title}
                  control={<Checkbox checked={chosen} onChange={() => onChange({ ...value, recipes: flip(value.recipes, side.id) })} />}
                  sx={{ m: 0, minHeight: 52, px: 1, borderRadius: "12px", border: 1, borderColor: chosen ? "primary.main" : "divider", "& .MuiFormControlLabel-label": { fontWeight: 600, overflowWrap: "anywhere" } }}
                />
              );
            })}
          </Stack>
        )}
      </Box>
    </Stack>
  );
}
