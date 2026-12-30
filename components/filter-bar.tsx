"use client";

import { useEffect, useRef, useState } from "react";
import { Box, Chip, IconButton, InputAdornment, Stack, TextField } from "@mui/material";
import { Clear, Search } from "@mui/icons-material";
import { COURSES } from "@/lib/courses";
import { MEAL_TYPES } from "@/lib/meal-types";

interface FilterBarProps {
  onFilterChange: (filter: string) => void;
  onSearchChange: (search: string) => void;
  selected: string;
}

const FILTERS = [{ value: "all", label: "All" }, ...MEAL_TYPES, ...COURSES.filter(({ value }) => value !== "meal").map(({ value, plural }) => ({ value, label: plural }))];

export function FilterBar({ onFilterChange, onSearchChange, selected }: FilterBarProps) {
  const [text, setText] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const search = (value: string, delay = 0) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSearchChange(value.trim()), delay);
  };

  return (
    <Stack sx={{ gap: 2 }}>
      <Box
        component="form"
        role="search"
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault();
          search(text);
        }}
        sx={{ maxWidth: { md: 480 } }}
      >
        <TextField
          fullWidth
          placeholder="Search by name, tag or ingredient"
          value={text}
          onChange={(e) => search(e.target.value, 300)}
          slotProps={{
            htmlInput: { "aria-label": "Search recipes" },
            input: {
              sx: { height: 48, borderRadius: "12px" },
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
              endAdornment: text && (
                <InputAdornment position="end">
                  <IconButton aria-label="Clear search" onClick={() => search("")}>
                    <Clear />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      <Box
        role="group"
        aria-label="Filter recipes"
        sx={{ display: "flex", gap: 1, overflowX: "auto", mx: -2, px: 2, scrollbarWidth: "none" }}
      >
        {FILTERS.map(({ value, label }) => {
          const isSelected = selected === value;
          return (
            <Chip
              key={value}
              label={label}
              onClick={() => onFilterChange(value)}
              aria-pressed={isSelected}
              variant={isSelected ? "filled" : "outlined"}
              color={isSelected ? "primary" : "default"}
              sx={{ flex: "none", height: 44, px: 0.5, borderRadius: "22px", fontSize: "0.9375rem", fontWeight: 500 }}
            />
          );
        })}
      </Box>
    </Stack>
  );
}
