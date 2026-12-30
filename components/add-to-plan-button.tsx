"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography, useMediaQuery, useTheme } from "@mui/material";
import { CalendarMonthOutlined } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import { dayLabel } from "@/lib/dates";
import type { Recipe } from "@/lib/db/types";
import { mealTypeInfo } from "@/lib/meal-types";
import { ServingsStepper, servingsHint } from "./meal-slot-fields";
import { NONE_CHOSEN, SidePicker, useSides, type ChosenSides } from "./side-picker";
import { SlotCalendar, type Slot } from "./slot-calendar";
import { useToast } from "./toast";

/** "Thursday 31 dinner" */
const slotName = ({ day, mealType }: Slot) => `${dayLabel(day)} ${mealTypeInfo(mealType).label.toLowerCase()}`;

export function AddToPlanButton({ recipe }: { recipe: Pick<Recipe, "id" | "title" | "mealType" | "course" | "servings"> }) {
  const router = useRouter();
  const { addToast } = useToast();
  const [open, setOpen] = useState(false);
  const isMobile = useMediaQuery(useTheme().breakpoints.down("sm"));
  const [slot, setSlot] = useState<Slot | null>(null);
  const [servings, setServings] = useState(2);
  const [chosen, setChosen] = useState<ChosenSides>(NONE_CHOSEN);
  const sides = useSides(open && recipe.course === "main");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const start = () => {
    setSlot(null);
    setChosen(NONE_CHOSEN);
    setError("");
    setOpen(true);
  };

  const save = async () => {
    if (!slot) return;
    setSaving(true);
    setError("");
    try {
      await sendJson("/api/meal-plans/meals", "POST", { recipeId: recipe.id, scheduledDate: slot.day, mealType: slot.mealType, servings, sideRecipeIds: chosen.recipes, quickSides: chosen.quick });
      setOpen(false);
      addToast({
        type: "success",
        title: `Added to ${slotName(slot)}`,
        action: { label: "View plan", onClick: () => router.push(`/meal-plans?week=${slot.day}`) },
      });
    } catch {
      setError("Couldn't add it to your plan. Try again.");
    } finally {
      setSaving(false);
    }
  };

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
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md" fullScreen={isMobile} aria-labelledby="add-to-plan-title">
        <DialogTitle id="add-to-plan-title">Add to plan</DialogTitle>
        <DialogContent sx={{ px: { xs: 2, sm: 3 } }}>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <SlotCalendar mealType={recipe.mealType} value={slot} onChange={setSlot} />
            <ServingsStepper value={servings} onChange={setServings} hint={servingsHint(recipe.servings)} />
            {recipe.course === "main" && (
              <Stack spacing={1}>
                <Typography sx={{ fontWeight: 600 }}>Choose a side</Typography>
                <SidePicker sides={sides} value={chosen} onChange={setChosen} servings={servings} />
              </Stack>
            )}
            {error && <Typography role="alert" color="error">{error}</Typography>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, pt: 1.5, pb: "calc(16px + env(safe-area-inset-bottom))", borderTop: 1, borderColor: "divider" }}>
          <Button onClick={() => setOpen(false)} sx={{ minHeight: 44 }}>Cancel</Button>
          <Button onClick={save} disabled={saving || !slot} variant="contained" sx={{ minHeight: 44 }}>{slot ? `Add to ${slotName(slot)}` : "Choose a slot"}</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
