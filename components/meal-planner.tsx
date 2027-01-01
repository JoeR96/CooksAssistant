"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Box, Button, ButtonBase, Card, Container, IconButton, Stack, Typography } from "@mui/material";
import { Add, Close } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import { addDays, dayLabel, daysBetween } from "@/lib/dates";
import { courseInfo } from "@/lib/courses";
import type { Course, MealType, PlannedMealWithTitle } from "@/lib/db/types";
import { mealsIn, SLOTS } from "@/lib/meal-slots";
import { mealTypeInfo } from "@/lib/meal-types";
import { nutritionLabel, totalNutrition } from "@/lib/nutrition";
import { quickSideNames } from "@/lib/quick-sides";
import { AddMealDialog } from "./add-meal-dialog";
import { DayCountPicker } from "./day-count-picker";
import { useToast } from "./toast";

interface MealPlannerProps {
  today: string;
  /** The plan that includes today. */
  plan: { startDate: string; endDate: string } | null;
  /** From the plan's start, going on past its end. */
  meals: PlannedMealWithTitle[];
}

export function MealPlanner({ today, plan, meals }: MealPlannerProps) {
  const router = useRouter();
  const { addToast } = useToast();
  const [, startTransition] = useTransition();
  const [target, setTarget] = useState<{ day: string; mealType: MealType; sidesFor?: PlannedMealWithTitle } | null>(null);
  const [changingDays, setChangingDays] = useState(false);
  const [showEarlier, setShowEarlier] = useState(false);
  const [removed, setRemoved] = useState<string[]>([]);

  const shown = meals.filter((meal) => !removed.includes(meal.id));
  const daysLeft = plan ? daysBetween(today, plan.endDate) : [];
  const earlier = plan && plan.startDate < today ? daysBetween(plan.startDate, addDays(today, -1)).filter((day) => shown.some((meal) => meal.scheduledDate === day)) : [];
  const later = shown.filter((meal) => meal.scheduledDate > (plan?.endDate ?? addDays(today, -1)));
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

  const inSlot = (meal: PlannedMealWithTitle, course: Course) =>
    shown.some((other) => other.course === course && other.scheduledDate === meal.scheduledDate && other.mealType === meal.mealType);

  const mealCard = (meal: PlannedMealWithTitle, day?: string) => (
    <Box key={meal.id} sx={{ pl: meal.course === "side" && inSlot(meal, "main") ? 2 : 0 }}>
      <Box
        sx={{ display: "flex", alignItems: "center", minWidth: 0, borderRadius: "12px", bgcolor: mealTypeInfo(meal.mealType).tint, color: "#fff", opacity: meal.status === "planned" ? 1 : 0.65 }}
      >
        <Box component={Link} href={`/recipes/${meal.recipeId}`} sx={{ flex: 1, minWidth: 0, py: 1.25, pl: 1.5, color: "inherit", textDecoration: "none" }}>
          <Typography sx={{ fontWeight: 600, lineHeight: 1.3, overflowWrap: "anywhere", fontSize: { md: "0.875rem" } }}>{meal.title}</Typography>
          {meal.quickSides.length > 0 && <Typography sx={{ fontSize: "0.875rem", overflowWrap: "anywhere" }}>with {quickSideNames(meal.quickSides)}</Typography>}
          <Typography sx={{ fontSize: "0.8125rem", color: "#e6e4da" }}>
            {day && `${day} · `}{mealTypeInfo(meal.mealType).label}{" · "}
            {meal.course !== "meal" && `${courseInfo(meal.course).label} · `}
            {meal.status === "planned" ? `Serves ${meal.servings}` : meal.status === "cooked" ? "Cooked" : "Skipped"}
            {meal.calories !== null && ` · ${meal.calories.toLocaleString("en-GB")} kcal`}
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

  const daySection = (day: string) => {
    const isPast = day < today;
    const { incomplete, ...total } = totalNutrition(shown.filter((meal) => meal.scheduledDate === day));
    const hasTotal = total.calories > 0 || total.protein > 0;
    return (
      <Box
        key={day}
        component="section"
        aria-label={dayLabel(day)}
        sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "110px repeat(4, minmax(0, 1fr))" }, gap: 1, py: 1.5, borderBottom: 1, borderColor: "divider" }}
      >
        <Typography component="h2" sx={{ gridColumn: { xs: "1 / -1", md: "1" }, pt: { md: 1 }, fontWeight: 700, color: day === today ? "primary.main" : "text.primary" }}>
          {dayLabel(day)}
          {day === today && <Box component="span" sx={{ display: { md: "block" }, ml: { xs: 1, md: 0 }, fontSize: "0.8125rem", fontWeight: 600 }}>Today</Box>}
          {hasTotal && (
            <Box component="span" sx={{ display: "block", mt: 0.25, fontSize: "0.8125rem", fontWeight: 400, color: "text.secondary" }}>
              {nutritionLabel(total)}
              {incomplete > 0 && ` (${incomplete} meal${incomplete === 1 ? "" : "s"} not fully counted)`}
            </Box>
          )}
        </Typography>
        {SLOTS.map(({ mealType }) => {
          const label = mealTypeInfo(mealType).label;
          const here = mealsIn(shown, { day, mealType });
          return (
            <Stack key={mealType} spacing={0.5} sx={{ minWidth: 0 }}>
              {here.map((meal) => mealCard(meal))}
              {!isPast && (
                <ButtonBase
                  aria-label={here.length ? `Add another ${label.toLowerCase()} to ${dayLabel(day)}` : `Add ${label.toLowerCase()} to ${dayLabel(day)}`}
                  onClick={() => setTarget({ day, mealType })}
                  sx={{ gap: 0.5, minHeight: here.length ? 32 : 56, borderRadius: "12px", border: "1px dashed", borderColor: "divider", color: "text.secondary", fontFamily: "inherit", fontSize: "0.9375rem", "&:hover, &.Mui-focusVisible": { bgcolor: "action.hover", color: "text.primary" } }}
                >
                  <Add fontSize="small" />{here.length === 0 && label}
                </ButtonBase>
              )}
            </Stack>
          );
        })}
      </Box>
    );
  };

  return (
    <Container maxWidth="lg" sx={{ pt: 1, pb: 4 }}>
      {!plan || changingDays ? (
        <Card sx={{ mb: 2, p: 2.5 }}>
          <DayCountPicker
            current={daysLeft.length || undefined}
            onPicked={() => {
              setChangingDays(false);
              refresh();
            }}
          />
          {plan && <Button onClick={() => setChangingDays(false)} sx={{ mt: 1, minHeight: 44 }}>Cancel</Button>}
        </Card>
      ) : (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 1 }}>
          <Button variant="outlined" onClick={() => setChangingDays(true)} sx={{ minHeight: 44 }}>{daysLeft.length} day{daysLeft.length === 1 ? "" : "s"}: change</Button>
          <Box sx={{ flex: 1 }} />
          <Button component={Link} href="/shopping-list" variant="contained" sx={{ minHeight: 44 }}>Shopping list</Button>
        </Box>
      )}

      {earlier.length > 0 && (
        <Button aria-expanded={showEarlier} onClick={() => setShowEarlier((open) => !open)} sx={{ minHeight: 44 }}>{showEarlier ? "Hide earlier days" : "Show earlier days"}</Button>
      )}
      {showEarlier && earlier.map(daySection)}
      {daysLeft.map(daySection)}

      {later.length > 0 && (
        <Box component="section" aria-label="Later" sx={{ mt: 3 }}>
          <Typography component="h2" sx={{ fontWeight: 700 }}>Later</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Already planned for after these days, so not on your shopping list yet.</Typography>
          <Stack spacing={1}>{later.map((meal) => mealCard(meal, dayLabel(meal.scheduledDate)))}</Stack>
        </Box>
      )}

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
