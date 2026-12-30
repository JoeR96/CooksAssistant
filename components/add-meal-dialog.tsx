"use client";

import { useEffect, useState } from "react";
import {
  Box,
  ButtonBase,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { Close, Search } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import { weekdayName } from "@/lib/dates";
import type { MealType, Recipe } from "@/lib/db/types";
import { mealTypeInfo } from "@/lib/meal-types";
import { MealTypeToggle, ServingsStepper } from "./meal-slot-fields";

interface AddMealDialogProps {
  /** The day and slot to fill, or null when closed. */
  target: { day: string; mealType: MealType } | null;
  onClose: () => void;
  onAdded: (title: string, day: string) => void;
}

export function AddMealDialog({ target, onClose, onAdded }: AddMealDialogProps) {
  const isMobile = useMediaQuery(useTheme().breakpoints.down("sm"));
  // Keeps the last day on screen while the dialog fades out.
  const [day, setDay] = useState("");
  const [mealType, setMealType] = useState<MealType>("dinner");
  const [servings, setServings] = useState(2);
  const [term, setTerm] = useState("");
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!target) return;
    setDay(target.day);
    setMealType(target.mealType);
    setTerm("");
    setError("");
    let current = true;
    fetch("/api/recipes")
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((found) => current && setRecipes(found))
      .catch(() => current && setError("Couldn't load your recipes. Close this and try again."));
    return () => {
      current = false;
    };
  }, [target]);

  const words = term.trim().toLowerCase();
  const matches = (recipes ?? [])
    .filter((recipe) => !words || [recipe.title, ...(recipe.tags ?? []), ...recipe.ingredients].some((text) => text.toLowerCase().includes(words)))
    .sort((a, b) => Number(b.mealType === mealType) - Number(a.mealType === mealType));

  const add = async (recipe: Recipe) => {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await sendJson("/api/meal-plans/meals", "POST", { recipeId: recipe.id, scheduledDate: day, mealType, servings });
      onAdded(recipe.title, day);
    } catch {
      setError("Couldn't add that meal. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!target} onClose={onClose} fullWidth maxWidth="sm" fullScreen={isMobile} aria-labelledby="add-meal-title">
      <DialogTitle id="add-meal-title" sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.5rem" }}>
        Add to {day && weekdayName(day)}
        <IconButton aria-label="Close" onClick={onClose}><Close /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <MealTypeToggle value={mealType} onChange={setMealType} />
          <ServingsStepper value={servings} onChange={setServings} />
          <TextField
            fullWidth
            placeholder="Search your recipes"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            slotProps={{
              htmlInput: { "aria-label": "Search your recipes" },
              input: { startAdornment: <InputAdornment position="start"><Search /></InputAdornment> },
            }}
          />
          {error && <Typography role="alert" color="error">{error}</Typography>}
          <Stack spacing={1} aria-busy={saving} sx={{ opacity: saving ? 0.6 : 1 }}>
            {matches.map((recipe) => (
              <ButtonBase
                key={recipe.id}
                onClick={() => add(recipe)}
                sx={{ justifyContent: "flex-start", textAlign: "left", gap: 1.5, minHeight: 60, p: 1.25, borderRadius: "12px", border: 1, borderColor: "divider", "&:hover": { bgcolor: "action.hover" } }}
              >
                <Box sx={{ width: 6, alignSelf: "stretch", borderRadius: 3, bgcolor: mealTypeInfo(recipe.mealType).tint }} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600 }}>{recipe.title}</Typography>
                  <Typography variant="body2" color="text.secondary">{mealTypeInfo(recipe.mealType).label}</Typography>
                </Box>
              </ButtonBase>
            ))}
            {recipes && matches.length === 0 && (
              <Typography color="text.secondary" sx={{ py: 3, textAlign: "center" }}>
                {words ? `No recipes match "${term.trim()}".` : "Add a recipe first, then plan it here."}
              </Typography>
            )}
            {!recipes && !error && <Typography color="text.secondary" sx={{ py: 3, textAlign: "center" }}>Loading recipes…</Typography>}
          </Stack>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
