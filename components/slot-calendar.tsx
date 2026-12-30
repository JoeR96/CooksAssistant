"use client";

import { useEffect, useState } from "react";
import { Box, Button, ButtonBase, IconButton, Typography } from "@mui/material";
import { Add, Check, ChevronLeft, ChevronRight } from "@mui/icons-material";
import { addDays, dayLabel, today, weekDays, weekLabel, weekStart, weekdayName } from "@/lib/dates";
import type { MealType, PlannedMealWithTitle } from "@/lib/db/types";
import { mealTypeInfo } from "@/lib/meal-types";

export interface Slot {
  day: string;
  mealType: MealType;
}

const ROWS: { mealType: MealType; holds: MealType[] }[] = [
  { mealType: "breakfast", holds: ["breakfast"] },
  { mealType: "lunch", holds: ["lunch"] },
  { mealType: "dinner", holds: ["dinner"] },
  { mealType: "snack", holds: ["snack", "other"] },
];

/** The slot a recipe of this Meal Type goes in. Snacks and anything else share one. */
const slotFor = (mealType: MealType) => (ROWS.find(({ holds }) => holds.includes(mealType)) ?? ROWS[2]).mealType;

interface SlotCalendarProps {
  /** The recipe's own Meal Type. Its first free slot this week starts chosen. */
  mealType: MealType;
  value: Slot | null;
  onChange: (slot: Slot) => void;
}

/** A week of meal slots showing what is planned in each. Days run down on a phone and across on wider screens. */
export function SlotCalendar({ mealType, value, onChange }: SlotCalendarProps) {
  const [now] = useState(today);
  const thisWeek = weekStart(now);
  const [monday, setMonday] = useState(thisWeek);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{ monday: string; meals: PlannedMealWithTitle[] | "failed" } | null>(null);

  const days = weekDays(monday);
  const current = loaded?.monday === monday ? loaded.meals : null;
  const failed = current === "failed";
  const meals = Array.isArray(current) ? current : [];
  const inSlot = (all: PlannedMealWithTitle[], day: string, row: (typeof ROWS)[number]) =>
    all.filter((meal) => meal.scheduledDate === day && row.holds.includes(meal.mealType));

  useEffect(() => {
    let wanted = true;
    fetch(`/api/meal-plans/meals?from=${monday}&to=${addDays(monday, 6)}`)
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((found: PlannedMealWithTitle[]) => wanted && setLoaded({ monday, meals: found }))
      .catch(() => wanted && setLoaded({ monday, meals: "failed" }));
    return () => {
      wanted = false;
    };
  }, [monday, attempt]);

  useEffect(() => {
    if (value || loaded?.monday !== thisWeek || !Array.isArray(loaded.meals)) return;
    const found = loaded.meals;
    const row = ROWS.find((one) => one.mealType === slotFor(mealType))!;
    const day = weekDays(thisWeek).find((one) => one >= now && inSlot(found, one, row).length === 0);
    if (day) onChange({ day, mealType: row.mealType });
    // Only when a week arrives, so it never moves a choice the user made.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const taken = value ? inSlot(meals, value.day, ROWS.find((row) => row.mealType === value.mealType)!) : [];
  const small = { fontSize: "0.8125rem", fontWeight: 600 };

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
        <Typography aria-live="polite" sx={{ flex: 1, fontWeight: 600 }}>{weekLabel(monday)}</Typography>
        <IconButton aria-label="Previous week" disabled={monday <= thisWeek} onClick={() => setMonday(addDays(monday, -7))} sx={{ width: 44, height: 44 }}><ChevronLeft /></IconButton>
        <IconButton aria-label="Next week" onClick={() => setMonday(addDays(monday, 7))} sx={{ width: 44, height: 44 }}><ChevronRight /></IconButton>
      </Box>

      <Box
        role="group"
        aria-label="Choose a day and meal"
        aria-busy={current === null}
        sx={{
          display: "grid", gap: 0.5, opacity: current === null ? 0.5 : 1,
          gridTemplateColumns: { xs: "36px repeat(4, minmax(0, 1fr))", md: "76px repeat(7, minmax(0, 1fr))" },
          gridAutoRows: { xs: "minmax(56px, auto)", md: "minmax(68px, auto)" },
          gridTemplateRows: "auto",
        }}
      >
        {ROWS.map((row, r) => (
          <Typography key={row.mealType} aria-hidden sx={{ ...small, gridColumn: { xs: r + 2, md: 1 }, gridRow: { xs: 1, md: r + 2 }, alignSelf: "center", textAlign: { xs: "center", md: "left" }, fontSize: { xs: "0.75rem", md: "0.8125rem" }, color: "text.secondary" }}>
            {mealTypeInfo(row.mealType).label}
          </Typography>
        ))}
        {days.map((day, d) => (
          <Box key={day} aria-hidden sx={{ gridColumn: { xs: 1, md: d + 2 }, gridRow: { xs: d + 2, md: 1 }, alignSelf: "center", textAlign: { md: "center" }, lineHeight: 1.2, opacity: day < now ? 0.5 : 1, color: day === now ? "primary.main" : "text.primary" }}>
            <Typography sx={small}>{weekdayName(day).slice(0, 3)}</Typography>
            <Typography sx={small}>{Number(day.slice(8))}</Typography>
          </Box>
        ))}
        {days.flatMap((day, d) => ROWS.map((row, r) => {
          const here = inSlot(meals, day, row);
          const chosen = value?.day === day && value.mealType === row.mealType;
          const label = mealTypeInfo(row.mealType).label.toLowerCase();
          return (
            <ButtonBase
              key={`${day} ${row.mealType}`}
              disabled={day < now}
              aria-pressed={chosen}
              aria-label={`${dayLabel(day)} ${label}, ${here.length ? here.map((meal) => meal.title).join(" and ") : failed || current === null ? "not loaded" : "free"}`}
              onClick={() => onChange({ day, mealType: row.mealType })}
              sx={{
                gridColumn: { xs: r + 2, md: d + 2 }, gridRow: { xs: d + 2, md: r + 2 },
                position: "relative", minWidth: 0, p: 0.75, borderRadius: "10px", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, lineHeight: 1.2,
                border: here.length ? "1px solid transparent" : "1px dashed", borderColor: here.length ? "transparent" : "divider",
                bgcolor: here.length ? mealTypeInfo(row.mealType).tint : "transparent", color: here.length ? "#fff" : "text.secondary",
                outline: chosen ? "3px solid" : "none", outlineColor: "primary.main", outlineOffset: "-1px",
                "&.Mui-disabled": { opacity: 0.4 },
                "&:hover, &.Mui-focusVisible": { filter: "brightness(1.2)", bgcolor: here.length ? mealTypeInfo(row.mealType).tint : "action.hover" },
              }}
            >
              {here.length > 0 ? (
                <Box component="span" sx={{ width: "100%", textAlign: "left" }}>
                  <Box component="span" sx={{ display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere" }}>{here[0].title}</Box>
                  {here.length > 1 && <Box component="span" sx={{ display: "block", mt: 0.25, fontWeight: 400 }}>+{here.length - 1} more</Box>}
                </Box>
              ) : chosen ? <Check fontSize="small" color="primary" /> : day >= now && <Add fontSize="small" sx={{ opacity: 0.6 }} />}
            </ButtonBase>
          );
        }))}
      </Box>

      {failed ? (
        <Box role="alert" sx={{ display: "flex", alignItems: "center", mt: 1 }}>
          <Typography sx={{ flex: 1 }}>Couldn&apos;t load what&apos;s already planned.</Typography>
          <Button onClick={() => { setLoaded(null); setAttempt((n) => n + 1); }} sx={{ minHeight: 44 }}>Try again</Button>
        </Box>
      ) : (
        <Typography aria-live="polite" variant="body2" color="text.secondary" sx={{ mt: 1, minHeight: "1.5em" }}>
          {taken.length > 0 && `Already there: ${taken.map((meal) => meal.title).join(", ")}. This will be added as well.`}
        </Typography>
      )}
    </Box>
  );
}
