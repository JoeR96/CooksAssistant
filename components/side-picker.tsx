"use client";

import { useEffect, useState } from "react";
import { Box, Checkbox, FormControlLabel, Stack, Typography } from "@mui/material";
import type { Recipe } from "@/lib/db/types";

export const NO_SIDES = "You have no sides yet. Choose Side when you add or edit a recipe, and it will show here.";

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
  /** Ids of the chosen sides. */
  value: string[];
  onChange: (value: string[]) => void;
}

export function SidePicker({ sides, value, onChange }: SidePickerProps) {
  if (sides === null) return <Typography color="text.secondary">Loading sides…</Typography>;
  if (sides === "failed") return <Typography color="text.secondary">Couldn&apos;t load your sides. You can add one from the plan later.</Typography>;
  if (sides.length === 0) return <Typography color="text.secondary">{NO_SIDES}</Typography>;

  return (
    <Box role="group" aria-label="Sides">
      <Stack spacing={1}>
        {sides.map((side) => {
          const chosen = value.includes(side.id);
          return (
            <FormControlLabel
              key={side.id}
              label={side.title}
              control={<Checkbox checked={chosen} onChange={() => onChange(chosen ? value.filter((id) => id !== side.id) : [...value, side.id])} />}
              sx={{ m: 0, minHeight: 52, px: 1, borderRadius: "12px", border: 1, borderColor: chosen ? "primary.main" : "divider", "& .MuiFormControlLabel-label": { fontWeight: 600, overflowWrap: "anywhere" } }}
            />
          );
        })}
      </Stack>
    </Box>
  );
}
