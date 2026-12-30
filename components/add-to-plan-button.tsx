"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography, useMediaQuery, useTheme } from "@mui/material";
import { CalendarMonthOutlined } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import { dayLabel } from "@/lib/dates";
import type { PlannedMealWithTitle, Recipe } from "@/lib/db/types";
import { mealsIn, type Slot } from "@/lib/meal-slots";
import { mealTypeInfo } from "@/lib/meal-types";
import { DayCountPicker } from "./day-count-picker";
import { ServingsStepper, servingsHint } from "./meal-slot-fields";
import { NONE_CHOSEN, SidePicker, useSides, type ChosenSides } from "./side-picker";
import { SlotPicker } from "./slot-picker";
import { useToast } from "./toast";

interface CurrentPlan {
  /** From today on. Empty when there is no plan. */
  days: string[];
  meals: PlannedMealWithTitle[];
}

/** "Thursday 31 dinner" or "3 slots" */
const slotsName = (slots: Slot[]) =>
  slots.length === 1 ? `${dayLabel(slots[0].day)} ${mealTypeInfo(slots[0].mealType).label.toLowerCase()}` : `${slots.length} slots`;

export function AddToPlanButton({ recipe }: { recipe: Pick<Recipe, "id" | "title" | "mealType" | "course" | "servings"> }) {
  const router = useRouter();
  const { addToast } = useToast();
  const isMobile = useMediaQuery(useTheme().breakpoints.down("sm"));
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState<CurrentPlan | "failed" | null>(null);
  const [changingDays, setChangingDays] = useState(false);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [servings, setServings] = useState(2);
  const [chosen, setChosen] = useState<ChosenSides>(NONE_CHOSEN);
  const sides = useSides(open && recipe.course === "main");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const response = await fetch("/api/meal-plans/current");
      if (!response.ok) throw new Error();
      const found: CurrentPlan = await response.json();
      setPlan(found);
      setSlots((picked) => picked.filter(({ day }) => found.days.includes(day)));
    } catch {
      setPlan("failed");
    }
    setChangingDays(false);
  };

  const start = () => {
    setPlan(null);
    setSlots([]);
    setChosen(NONE_CHOSEN);
    setError("");
    setOpen(true);
    load();
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await sendJson("/api/meal-plans/meals", "POST", { recipeId: recipe.id, slots, servings, sideRecipeIds: chosen.recipes, quickSides: chosen.quick });
      setOpen(false);
      addToast({
        type: "success",
        title: `Added to ${slotsName(slots)}`,
        action: { label: "View plan", onClick: () => router.push("/meal-plans") },
      });
    } catch {
      setError("Couldn't add it to your plan. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const ready = plan !== null && plan !== "failed" ? plan : null;
  const taken = ready ? slots.flatMap((slot) => mealsIn(ready.meals, slot)) : [];
  const askDays = ready !== null && (ready.days.length === 0 || changingDays);

  return (
    <>
      <Button
        onClick={start}
        startIcon={<CalendarMonthOutlined />}
        variant="outlined"
        sx={{ minHeight: 48, px: 2.5, color: "#fff", borderColor: "rgba(255,255,255,0.6)", "&:hover": { borderColor: "#fff", bgcolor: "rgba(255,255,255,0.1)" } }}
      >
        Add to plan
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm" fullScreen={isMobile} aria-labelledby="add-to-plan-title">
        <DialogTitle id="add-to-plan-title">Add to plan</DialogTitle>
        <DialogContent sx={{ px: { xs: 2, sm: 3 } }}>
          {plan === null && <Typography color="text.secondary">Loading your plan…</Typography>}
          {plan === "failed" && (
            <Box role="alert" sx={{ display: "flex", alignItems: "center" }}>
              <Typography sx={{ flex: 1 }}>Couldn&apos;t load your plan.</Typography>
              <Button onClick={load} sx={{ minHeight: 44 }}>Try again</Button>
            </Box>
          )}
          {askDays && <DayCountPicker current={ready.days.length || undefined} onPicked={load} />}
          {ready && !askDays && (
            <Stack spacing={2}>
              <Box>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <Typography color="text.secondary">Tap every slot you want it in.</Typography>
                  <Button onClick={() => setChangingDays(true)} sx={{ flexShrink: 0, minHeight: 44 }}>Change days</Button>
                </Box>
                <SlotPicker days={ready.days} meals={ready.meals} value={slots} onChange={setSlots} />
                {taken.length > 0 && (
                  <Typography aria-live="polite" variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Already there: {taken.map((meal) => meal.title).join(", ")}. This will be added as well.
                  </Typography>
                )}
              </Box>
              <ServingsStepper value={servings} onChange={setServings} hint={servingsHint(recipe.servings)} />
              {recipe.course === "main" && (
                <Stack spacing={1}>
                  <Typography sx={{ fontWeight: 600 }}>Choose a side</Typography>
                  <SidePicker sides={sides} value={chosen} onChange={setChosen} servings={servings} />
                </Stack>
              )}
              {error && <Typography role="alert" color="error">{error}</Typography>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, pt: 1.5, pb: "calc(16px + env(safe-area-inset-bottom))", borderTop: 1, borderColor: "divider" }}>
          <Button onClick={() => setOpen(false)} sx={{ minHeight: 44 }}>Cancel</Button>
          {ready && !askDays && (
            <Button onClick={save} disabled={saving || slots.length === 0} variant="contained" sx={{ minHeight: 44 }}>
              {slots.length === 0 ? "Tap a slot" : `Add to ${slotsName(slots)}`}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
}
