"use client";

import { Box, Button, Chip, IconButton, InputAdornment, Stack, TextField } from "@mui/material";
import { Clear, Search, Sort } from "@mui/icons-material";
import type { Recipe } from "@/lib/db/types";
import { COURSE_GROUPS, RECIPE_GROUPS, type RecipeGroup } from "@/lib/recipe-groups";

export interface RecipeView {
  search: string;
  group: string;
  /** "main" or "side", on top of the group. */
  course: string | null;
  sort: "newest" | "name";
}

interface FilterBarProps {
  recipes: Recipe[];
  view: RecipeView;
  onChange: (view: RecipeView) => void;
}

export function FilterBar({ recipes, view, onChange }: FilterBarProps) {
  const chips = (groups: RecipeGroup[], selected: string | null, pick: (value: string) => void) =>
    groups.map(({ value, label, has }) => {
      const count = recipes.filter(has).length;
      const on = selected === value;
      if (count === 0 && !on && value !== "all") return null;
      return (
        <Chip
          key={value}
          label={`${label} ${count}`}
          onClick={() => pick(value)}
          aria-pressed={on}
          variant={on ? "filled" : "outlined"}
          color={on ? "primary" : "default"}
          sx={{ height: 44, borderRadius: "22px", fontSize: "0.9375rem", fontWeight: 500 }}
        />
      );
    });

  return (
    <Stack sx={{ gap: 1.5 }}>
      <TextField
        fullWidth
        type="search"
        placeholder="Search by name, tag or ingredient"
        value={view.search}
        onChange={(event) => onChange({ ...view, search: event.target.value })}
        sx={{ maxWidth: { md: 480 }, "& input::-webkit-search-cancel-button": { display: "none" } }}
        slotProps={{
          htmlInput: { "aria-label": "Search recipes" },
          input: {
            sx: { height: 48, borderRadius: "12px" },
            startAdornment: <InputAdornment position="start"><Search /></InputAdornment>,
            endAdornment: view.search && (
              <InputAdornment position="end">
                <IconButton aria-label="Clear search" onClick={() => onChange({ ...view, search: "" })}><Clear /></IconButton>
              </InputAdornment>
            ),
          },
        }}
      />
      <Box role="group" aria-label="Filter recipes" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
        {chips(RECIPE_GROUPS, view.group, (group) => onChange({ ...view, group }))}
        <Box aria-hidden sx={{ display: { xs: "none", sm: "block" }, width: "1px", height: 24, mx: 0.5, bgcolor: "divider" }} />
        {chips(COURSE_GROUPS, view.course, (course) => onChange({ ...view, course: view.course === course ? null : course }))}
        <Button
          startIcon={<Sort />}
          onClick={() => onChange({ ...view, sort: view.sort === "newest" ? "name" : "newest" })}
          aria-label={`Sorted by ${view.sort === "newest" ? "newest" : "name"}. Change the order`}
          sx={{ ml: "auto", minHeight: 44 }}
        >
          {view.sort === "newest" ? "Newest" : "A to Z"}
        </Button>
      </Box>
    </Stack>
  );
}
