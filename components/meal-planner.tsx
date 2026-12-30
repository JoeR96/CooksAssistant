"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Box, Button, ButtonBase, Container, IconButton, Stack, Typography } from "@mui/material";
import { Add, ChevronLeft, ChevronRight, Close } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import { addDays, dayLabel, weekDays, weekdayName } from "@/lib/dates";
import { courseInfo } from "@/lib/courses";
import type { Course, MealType, PlannedMealWithTitle } from "@/lib/db/types";
import { MEAL_TYPES, mealTypeInfo } from "@/lib/meal-types";
import { quickSideNames } from "@/lib/quick-sides";
import { AddMealDialog } from "./add-meal-dialog";
import { useToast } from "./toast";

interface MealPlannerProps {
  monday: string;
  today: string;
  meals: PlannedMealWithTitle[];
  /** The plan the current shopping list was made from. */
  shoppingPlanId: string | null;
}

const MAIN_SLOTS: MealType[] = ["breakfast", "lunch", "dinner"];

export function MealPlanner({ monday, today, meals, shoppingPlanId }: MealPlannerProps) {
  const router = useRouter();
  const { addToast } = useToast();
  const [, startTransition] = useTransition();
  const [target, setTarget] = useState<{ day: string; mealType: MealType; sidesFor?: PlannedMealWithTitle } | null>(null);
  const [removed, setRemoved] = useState<string[]>([]);

  const shown = meals.filter((meal) => !removed.includes(meal.id));
  const days = weekDays(monday);
  const planId = shown[0]?.mealPlanId;
  const isShoppingFor = shown.some((meal) => meal.mealPlanId === shoppingPlanId);
  const refresh = () => startTransition(() => router.refresh());

  const remove = async (meal: PlannedMealWithTitle) => {
    setRemoved((ids) => [...ids, meal.id]);
    const { recipeId, scheduledDate, mealType, servings, quickSides, notes, status } = meal;
    try {
      await sendJson(`/api/meal-plans/${meal.mealPlanId}/meals/${meal.id}`, "DELETE");
      addToast({
        type: "success",
        title: `${meal.title} removed`,
        action: {
          label: "Undo",
          onClick: async () => {
            try {
              await sendJson(`/api/meal-plans/${meal.mealPlanId}/meals`, "POST", { recipeId, scheduledDate, mealType, servings, quickSides, notes, status });
              refresh();
            } catch {
              addToast({ type: "error", title: `Couldn't put ${meal.title} back.` });
            }
          },
        },
      });
      refresh();
    } catch {
      setRemoved((ids) => ids.filter((id) => id !== meal.id));
      addToast({ type: "error", title: `Couldn't remove ${meal.title}.` });
    }
  };

  const shopForWeek = async () => {
    try {
      await sendJson("/api/shopping-list/generate", "POST", { mealPlanId: planId });
      router.push("/shopping-list");
    } catch {
      addToast({ type: "error", title: "Couldn't make the shopping list." });
    }
  };

  const inSlot = (meal: PlannedMealWithTitle, course: Course) =>
    shown.some((other) => other.course === course && other.scheduledDate === meal.scheduledDate && other.mealType === meal.mealType);

  const mealCard = (meal: PlannedMealWithTitle, showSlot: boolean) => (
    <Box key={meal.id} sx={{ pl: meal.course === "side" && inSlot(meal, "main") ? 2 : 0 }}>
      <Box
        sx={{ display: "flex", alignItems: "center", minWidth: 0, borderRadius: "12px", bgcolor: mealTypeInfo(meal.mealType).tint, color: "#fff", opacity: meal.status === "planned" ? 1 : 0.65 }}
      >
        <Box component={Link} href={`/recipes/${meal.recipeId}`} sx={{ flex: 1, minWidth: 0, py: 1.25, pl: 1.5, color: "inherit", textDecoration: "none" }}>
          <Typography sx={{ fontWeight: 600, lineHeight: 1.3, overflowWrap: "anywhere", fontSize: { md: "0.875rem" } }}>{meal.title}</Typography>
          {meal.quickSides.length > 0 && <Typography sx={{ fontSize: "0.875rem", overflowWrap: "anywhere" }}>with {quickSideNames(meal.quickSides)}</Typography>}
          <Typography sx={{ fontSize: "0.8125rem", color: "#e6e4da" }}>
            {showSlot && `${mealTypeInfo(meal.mealType).label} · `}
            {meal.course !== "meal" && `${courseInfo(meal.course).label} · `}
            {meal.status === "planned" ? `Serves ${meal.servings}` : meal.status === "cooked" ? "Cooked" : "Skipped"}
          </Typography>
        </Box>
        <IconButton aria-label={`Remove ${meal.title}`} onClick={() => remove(meal)} sx={{ color: "inherit", width: { xs: 44, md: 32 }, height: 44, borderRadius: "10px" }}>
          <Close fontSize="small" />
        </IconButton>
      </Box>
      {meal.course === "main" && meal.status === "planned" && (meal.quickSides.length > 0 || !inSlot(meal, "side")) && (
        <Button
          startIcon={meal.quickSides.length > 0 ? undefined : <Add />}
          aria-label={`${meal.quickSides.length > 0 ? "Change the sides for" : "Add a side to"} ${meal.title}`}
          onClick={() => setTarget({ day: meal.scheduledDate, mealType: meal.mealType, sidesFor: meal })}
          sx={{ minHeight: 44 }}
        >
          {meal.quickSides.length > 0 ? "Change sides" : "Add a side"}
        </Button>
      )}
    </Box>
  );

  const dayHeading = (day: string) => (
    <Typography component="h2" sx={{ fontWeight: 700, color: day === today ? "primary.main" : "text.primary" }}>
      {dayLabel(day)}
      {day === today && <Box component="span" sx={{ ml: 1, fontSize: "0.8125rem", fontWeight: 600 }}>Today</Box>}
    </Typography>
  );

  const rows: { label: string; types: MealType[]; add: MealType }[] = [
    ...MAIN_SLOTS.map((type) => ({ label: mealTypeInfo(type).label, types: [type], add: type })),
    { label: "Snacks and other", types: MEAL_TYPES.map((type) => type.value).filter((type) => !MAIN_SLOTS.includes(type)), add: "snack" },
  ];

  return (
    <Container maxWidth={false} sx={{ maxWidth: 1400, pt: 1, pb: 4, px: { xs: 2, sm: 3, lg: 4 } }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, mb: 2 }}>
        <IconButton component={Link} href={`/meal-plans?week=${addDays(monday, -7)}`} aria-label="Previous week" sx={{ width: 44, height: 44 }}><ChevronLeft /></IconButton>
        <IconButton component={Link} href={`/meal-plans?week=${addDays(monday, 7)}`} aria-label="Next week" sx={{ width: 44, height: 44 }}><ChevronRight /></IconButton>
        {!days.includes(today) && <Button component={Link} href="/meal-plans" sx={{ minHeight: 44 }}>This week</Button>}
        <Box sx={{ flex: 1 }} />
        {planId && (isShoppingFor ? (
          <Button component={Link} href="/shopping-list" variant="contained" sx={{ minHeight: 44 }}>Open shopping list</Button>
        ) : (
          <Button variant="contained" onClick={shopForWeek} sx={{ minHeight: 44 }}>Shop for this week</Button>
        ))}
      </Box>

      {/* Phone and tablet: one day under another. */}
      <Stack spacing={1} sx={{ display: { md: "none" } }}>
        {days.map((day) => (
          <Box key={day} component="section" aria-label={dayLabel(day)} sx={{ p: 1.5, borderRadius: "16px", bgcolor: "background.paper", border: 1, borderColor: day === today ? "primary.main" : "divider" }}>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              {dayHeading(day)}
              <IconButton aria-label={`Add a meal to ${weekdayName(day)}`} onClick={() => setTarget({ day, mealType: "dinner" })} sx={{ width: 44, height: 44, color: "primary.main" }}><Add /></IconButton>
            </Box>
            <Stack spacing={1} sx={{ mt: shown.some((meal) => meal.scheduledDate === day) ? 1 : 0 }}>
              {shown.filter((meal) => meal.scheduledDate === day).map((meal) => mealCard(meal, true))}
            </Stack>
          </Box>
        ))}
      </Stack>

      {/* Desktop: the whole week at once. */}
      <Box sx={{ display: { xs: "none", md: "grid" }, gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 1 }}>
        {days.map((day) => <Box key={day} sx={{ px: 0.5, py: 1 }}>{dayHeading(day)}</Box>)}
        {rows.flatMap((row) => days.map((day) => {
          const here = shown.filter((meal) => meal.scheduledDate === day && row.types.includes(meal.mealType));
          return (
            <Stack key={`${row.label} ${day}`} spacing={0.75} sx={{ minHeight: 84 }}>
              {here.map((meal) => mealCard(meal, row.types.length > 1))}
              <ButtonBase
                aria-label={`Add ${row.label.toLowerCase()} to ${weekdayName(day)}`}
                onClick={() => setTarget({ day, mealType: row.add })}
                sx={{ flex: here.length ? "0 0 32px" : 1, borderRadius: "12px", border: "1px dashed", borderColor: "divider", color: "text.secondary", fontFamily: "inherit", fontSize: "0.8125rem", px: 0.5, "&:hover, &:focus-visible": { bgcolor: "action.hover", color: "text.primary" } }}
              >
                {here.length ? <Add fontSize="small" /> : row.types.length > 1 ? "Add snack" : `Add ${row.label.toLowerCase()}`}
              </ButtonBase>
            </Stack>
          );
        }))}
      </Box>

      <AddMealDialog
        target={target}
        onClose={() => setTarget(null)}
        onAdded={(message) => {
          setTarget(null);
          addToast({ type: "success", title: message });
          refresh();
        }}
      />
    </Container>
  );
}
