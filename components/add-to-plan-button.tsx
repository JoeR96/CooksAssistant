"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { CalendarMonthOutlined } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import { addDays, dayLabel, today, weekdayName } from "@/lib/dates";
import type { MealType, Recipe } from "@/lib/db/types";
import { MealTypeToggle, ServingsStepper, servingsHint } from "./meal-slot-fields";
import { NONE_CHOSEN, SidePicker, useSides, type ChosenSides } from "./side-picker";
import { useToast } from "./toast";

export function AddToPlanButton({ recipe }: { recipe: Pick<Recipe, "id" | "title" | "mealType" | "course" | "servings"> }) {
  const router = useRouter();
  const { addToast } = useToast();
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState<string[]>([]);
  const [day, setDay] = useState("");
  const [mealType, setMealType] = useState<MealType>(recipe.mealType);
  const [servings, setServings] = useState(2);
  const [chosen, setChosen] = useState<ChosenSides>(NONE_CHOSEN);
  const sides = useSides(open && recipe.course === "main");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const start = () => {
    const from = today();
    setDays(Array.from({ length: 14 }, (_, i) => addDays(from, i)));
    setDay(from);
    setMealType(recipe.mealType);
    setChosen(NONE_CHOSEN);
    setError("");
    setOpen(true);
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await sendJson("/api/meal-plans/meals", "POST", { recipeId: recipe.id, scheduledDate: day, mealType, servings, sideRecipeIds: chosen.recipes, quickSides: chosen.quick });
      setOpen(false);
      addToast({
        type: "success",
        title: `Added to ${weekdayName(day)}`,
        action: { label: "View plan", onClick: () => router.push(`/meal-plans?week=${day}`) },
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
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs" aria-labelledby="add-to-plan-title">
        <DialogTitle id="add-to-plan-title">Add to plan</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField select fullWidth label="Day" value={day} onChange={(event) => setDay(event.target.value)}>
              {days.map((option, i) => (
                <MenuItem key={option} value={option}>{i === 0 ? `Today, ${dayLabel(option)}` : dayLabel(option)}</MenuItem>
              ))}
            </TextField>
            <MealTypeToggle value={mealType} onChange={setMealType} />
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
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setOpen(false)} sx={{ minHeight: 44 }}>Cancel</Button>
          <Button onClick={save} disabled={saving} variant="contained" sx={{ minHeight: 44 }}>Add to plan</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
