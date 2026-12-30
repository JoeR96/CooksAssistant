"use client";

import { useEffect, useState } from "react";
import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogActions,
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
import { ArrowBack, Close, Search } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import { weekdayName } from "@/lib/dates";
import { COURSES, courseSuffix } from "@/lib/courses";
import type { Course, MealType, Recipe } from "@/lib/db/types";
import { mealTypeInfo } from "@/lib/meal-types";
import { MealTypeToggle, ServingsStepper, Toggle } from "./meal-slot-fields";
import { NO_SIDES, SidePicker } from "./side-picker";

interface AddMealDialogProps {
  /** The day and slot to fill, or null when closed. `course` lists only those recipes at first. */
  target: { day: string; mealType: MealType; course?: Course } | null;
  onClose: () => void;
  onAdded: (title: string, day: string) => void;
}

const SHOW: { value: Course | "all"; label: string }[] = [
  { value: "all", label: "All" },
  ...COURSES.map(({ value, plural }) => ({ value, label: plural })),
];

export function AddMealDialog({ target, onClose, onAdded }: AddMealDialogProps) {
  const isMobile = useMediaQuery(useTheme().breakpoints.down("sm"));
  // Keeps the last day on screen while the dialog fades out.
  const [day, setDay] = useState("");
  const [mealType, setMealType] = useState<MealType>("dinner");
  const [servings, setServings] = useState(2);
  const [term, setTerm] = useState("");
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [show, setShow] = useState<Course | "all">("all");
  // The main just picked, while its sides are being chosen.
  const [main, setMain] = useState<Recipe | null>(null);
  const [sideIds, setSideIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!target) return;
    setDay(target.day);
    setMealType(target.mealType);
    setTerm("");
    setShow(target.course ?? "all");
    setMain(null);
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
    .filter((recipe) => show === "all" || recipe.course === show)
    .filter((recipe) => !words || [recipe.title, ...(recipe.tags ?? []), ...recipe.ingredients].some((text) => text.toLowerCase().includes(words)))
    .sort((a, b) => Number(b.mealType === mealType) - Number(a.mealType === mealType));

  const pick = (recipe: Recipe) => {
    if (recipe.course !== "main") return add(recipe);
    setSideIds([]);
    setError("");
    setMain(recipe);
  };

  const add = async (recipe: Recipe, sideRecipeIds: string[] = []) => {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await sendJson("/api/meal-plans/meals", "POST", { recipeId: recipe.id, scheduledDate: day, mealType, servings, sideRecipeIds });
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
        <Box sx={{ display: "flex", alignItems: "center", minWidth: 0 }}>
          {main && <IconButton aria-label="Back to recipes" onClick={() => setMain(null)} sx={{ ml: -1.5, mr: 0.5 }}><ArrowBack /></IconButton>}
          {main ? "Choose a side" : `Add to ${day && weekdayName(day)}`}
        </Box>
        <IconButton aria-label="Close" onClick={onClose}><Close /></IconButton>
      </DialogTitle>
      {main ? (
        <>
          <DialogContent>
            <Stack spacing={2}>
              <Typography color="text.secondary">To go with {main.title}</Typography>
              <SidePicker sides={recipes && recipes.filter((recipe) => recipe.course === "side")} value={sideIds} onChange={setSideIds} />
              {error && <Typography role="alert" color="error">{error}</Typography>}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pt: 1.5, pb: "calc(16px + env(safe-area-inset-bottom))", borderTop: 1, borderColor: "divider" }}>
            <Button fullWidth variant="contained" disabled={saving} onClick={() => add(main, sideIds)} sx={{ minHeight: 48 }}>
              {sideIds.length === 0 ? "Add without a side" : `Add with ${sideIds.length} side${sideIds.length === 1 ? "" : "s"}`}
            </Button>
          </DialogActions>
        </>
      ) : (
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
            <Toggle label="Show" options={SHOW} value={show} onChange={setShow} />
            {error && <Typography role="alert" color="error">{error}</Typography>}
            <Stack spacing={1} aria-busy={saving} sx={{ opacity: saving ? 0.6 : 1 }}>
              {matches.map((recipe) => (
                <ButtonBase
                  key={recipe.id}
                  onClick={() => pick(recipe)}
                  sx={{ justifyContent: "flex-start", textAlign: "left", gap: 1.5, minHeight: 60, p: 1.25, borderRadius: "12px", border: 1, borderColor: "divider", "&:hover": { bgcolor: "action.hover" } }}
                >
                  <Box sx={{ width: 6, alignSelf: "stretch", borderRadius: 3, bgcolor: mealTypeInfo(recipe.mealType).tint }} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 600 }}>{recipe.title}</Typography>
                    <Typography variant="body2" color="text.secondary">{mealTypeInfo(recipe.mealType).label}{courseSuffix(recipe.course)}</Typography>
                  </Box>
                </ButtonBase>
              ))}
              {recipes && matches.length === 0 && (
                <Typography color="text.secondary" sx={{ py: 3, textAlign: "center" }}>
                  {words ? `No recipes match "${term.trim()}".` : show === "side" ? NO_SIDES : show !== "all" && recipes.length > 0 ? `You have no ${show}s yet.` : "Add a recipe first, then plan it here."}
                </Typography>
              )}
              {!recipes && !error && <Typography color="text.secondary" sx={{ py: 3, textAlign: "center" }}>Loading recipes…</Typography>}
            </Stack>
          </Stack>
        </DialogContent>
      )}
    </Dialog>
  );
}
