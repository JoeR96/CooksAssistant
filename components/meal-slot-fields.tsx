"use client";

import { Box, IconButton, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { Add, Remove } from "@mui/icons-material";
import type { MealType } from "@/lib/db/types";
import { MEAL_TYPES } from "@/lib/meal-types";

export function MealTypeToggle({ value, onChange }: { value: MealType; onChange: (value: MealType) => void }) {
  return (
    <ToggleButtonGroup
      exclusive
      fullWidth
      aria-label="Meal"
      value={value}
      onChange={(_event, next: MealType | null) => next && onChange(next)}
    >
      {MEAL_TYPES.map((type) => (
        <ToggleButton
          key={type.value}
          value={type.value}
          sx={{
            height: 44,
            flex: "1 1 auto",
            width: "auto",
            px: 0.5,
            minWidth: 0,
            textTransform: "none",
            fontWeight: 600,
            fontSize: { xs: "0.8125rem", sm: "0.9375rem" },
            color: "text.primary",
            "&.Mui-selected, &.Mui-selected:hover": { bgcolor: "primary.main", color: "primary.contrastText" },
          }}
        >
          {type.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

export function ServingsStepper({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <Box role="group" aria-label="Servings" sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <Typography sx={{ fontWeight: 600 }}>Servings</Typography>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <IconButton aria-label="Fewer servings" disabled={value <= 1} onClick={() => onChange(value - 1)} sx={{ width: 44, height: 44 }}>
          <Remove />
        </IconButton>
        <Typography aria-live="polite" sx={{ minWidth: 24, textAlign: "center", fontWeight: 600 }}>{value}</Typography>
        <IconButton aria-label="More servings" disabled={value >= 50} onClick={() => onChange(value + 1)} sx={{ width: 44, height: 44 }}>
          <Add />
        </IconButton>
      </Box>
    </Box>
  );
}
