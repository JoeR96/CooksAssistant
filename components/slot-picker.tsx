"use client";

import { Fragment } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import { Add, Check } from "@mui/icons-material";
import { dayLabel, weekdayName } from "@/lib/dates";
import type { PlannedMealWithTitle } from "@/lib/db/types";
import { mealsIn, SLOTS, type Slot } from "@/lib/meal-slots";
import { mealTypeInfo } from "@/lib/meal-types";

interface SlotPickerProps {
  days: string[];
  meals: PlannedMealWithTitle[];
  value: Slot[];
  onChange: (slots: Slot[]) => void;
}

/** Every slot in the plan, showing what is there. Tap any number of them. */
export function SlotPicker({ days, meals, value, onChange }: SlotPickerProps) {
  return (
    <Box role="group" aria-label="Choose slots" sx={{ display: "grid", gridTemplateColumns: "36px repeat(4, minmax(0, 1fr))", gridAutoRows: "minmax(56px, auto)", gridTemplateRows: "auto", gap: 0.5 }}>
      <span />
      {SLOTS.map(({ mealType }) => (
        <Typography key={mealType} aria-hidden sx={{ py: 0.5, textAlign: "center", fontSize: "0.75rem", fontWeight: 600, color: "text.secondary" }}>{mealTypeInfo(mealType).label}</Typography>
      ))}
      {days.map((day) => (
        <Fragment key={day}>
          <Box aria-hidden sx={{ alignSelf: "center" }}>
            <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600, lineHeight: 1.3 }}>{weekdayName(day).slice(0, 3)}<br />{Number(day.slice(8))}</Typography>
          </Box>
          {SLOTS.map(({ mealType }) => {
            const here = mealsIn(meals, { day, mealType });
            const { label, tint } = mealTypeInfo(mealType);
            const isThis = (slot: Slot) => slot.day === day && slot.mealType === mealType;
            const chosen = value.some(isThis);
            return (
              <ButtonBase
                key={mealType}
                aria-pressed={chosen}
                aria-label={`${dayLabel(day)} ${label.toLowerCase()}, ${here.length ? here.map((meal) => meal.title).join(" and ") : "free"}`}
                onClick={() => onChange(chosen ? value.filter((slot) => !isThis(slot)) : [...value, { day, mealType }])}
                sx={{
                  position: "relative", minWidth: 0, p: 0.75, borderRadius: "10px", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, lineHeight: 1.2,
                  border: here.length ? "1px solid transparent" : "1px dashed", borderColor: here.length ? "transparent" : "divider",
                  bgcolor: here.length ? tint : "transparent", color: here.length ? "#fff" : "text.secondary",
                  outline: chosen ? "3px solid" : "none", outlineColor: "primary.main", outlineOffset: "-1px",
                  "&:hover, &.Mui-focusVisible": { filter: "brightness(1.2)", bgcolor: here.length ? tint : "action.hover" },
                }}
              >
                {here.length > 0 ? (
                  <Box component="span" sx={{ width: "100%", textAlign: "left" }}>
                    <Box component="span" sx={{ display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere" }}>{here[0].title}</Box>
                    {here.length > 1 && <Box component="span" sx={{ display: "block", mt: 0.25, fontWeight: 400 }}>+{here.length - 1} more</Box>}
                  </Box>
                ) : chosen ? <Check fontSize="small" color="primary" /> : <Add fontSize="small" sx={{ opacity: 0.6 }} />}
              </ButtonBase>
            );
          })}
        </Fragment>
      ))}
    </Box>
  );
}
