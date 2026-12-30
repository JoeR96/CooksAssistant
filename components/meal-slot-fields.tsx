"use client";

import { Box, IconButton, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { Add, Remove } from "@mui/icons-material";
import { COURSES } from "@/lib/courses";
import type { Course, MealType } from "@/lib/db/types";
import { MEAL_TYPES } from "@/lib/meal-types";

interface ToggleProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function Toggle<T extends string>({ label, options, value, onChange }: ToggleProps<T>) {
  return (
    <ToggleButtonGroup
      exclusive
      fullWidth
      aria-label={label}
      value={value}
      onChange={(_event, next: T | null) => next && onChange(next)}
    >
      {options.map((type) => (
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

type FieldProps<T extends string> = Pick<ToggleProps<T>, "value" | "onChange">;

export const MealTypeToggle = (props: FieldProps<MealType>) => <Toggle label="Meal" options={MEAL_TYPES} {...props} />;

export const CourseToggle = (props: FieldProps<Course>) => <Toggle label="Meal, main or side" options={COURSES} {...props} />;

/** Why the shopping list will or won't match the servings chosen. */
export const servingsHint = (serves: number | null) =>
  serves ? `The recipe serves ${serves}. Your shopping list follows the number you pick here.` : "The recipe doesn't say how many it serves, so your shopping list will have all of it.";

export function ServingsStepper({ value, onChange, hint }: { value: number; onChange: (value: number) => void; hint?: string }) {
  return (
    <Box role="group" aria-label="Servings" sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <Box>
        <Typography sx={{ fontWeight: 600 }}>Servings</Typography>
        {hint && <Typography variant="body2" color="text.secondary">{hint}</Typography>}
      </Box>
      <Box sx={{ display: "flex", flexShrink: 0, alignItems: "center", gap: 1 }}>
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
