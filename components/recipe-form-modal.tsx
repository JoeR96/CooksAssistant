"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Button,
  Checkbox,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { Close, ExpandMore } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import { parseIngredients, parseSteps } from "@/lib/cooking";
import { courseInfo } from "@/lib/courses";
import type { Course, MealType, Recipe } from "@/lib/db/types";
import { MAX_CALORIES, MAX_PROTEIN } from "@/lib/nutrition";
import { MAX_SERVINGS } from "@/lib/servings";
import { ImageUpload } from "./image-upload";
import { CourseToggle, MealTypeToggle } from "./meal-slot-fields";

interface RecipeFormModalProps {
  open: boolean;
  onClose: () => void;
  recipe?: Recipe;
  isEditing?: boolean;
}

const toFormData = (recipe?: Recipe) => ({
  title: recipe?.title ?? "",
  mealType: recipe?.mealType ?? ("dinner" as MealType),
  course: recipe?.course ?? ("meal" as Course),
  sweet: recipe?.sweet ?? false,
  servings: recipe?.servings?.toString() ?? "",
  calories: recipe?.calories?.toString() ?? "",
  protein: recipe?.protein?.toString() ?? "",
  ingredients: recipe?.ingredients?.join("\n") ?? "",
  steps: recipe?.steps ?? "",
  description: recipe?.description ?? "",
  tags: recipe?.tags?.join(", ") ?? "",
  imageUrl: recipe?.imageUrl ?? "",
});

const hasExtras = (recipe?: Recipe) => !!(recipe?.description || recipe?.tags?.length || recipe?.imageUrl);

const counted = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export function RecipeFormModal({ open, onClose, recipe, isEditing = false }: RecipeFormModalProps) {
  const router = useRouter();
  const isMobile = useMediaQuery(useTheme().breakpoints.down("md"));
  const [form, setForm] = useState(() => toFormData(recipe));
  const [showExtras, setShowExtras] = useState(() => hasExtras(recipe));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Start each edit from the saved recipe. A new recipe keeps its draft if the form is closed by accident.
  useEffect(() => {
    if (open && isEditing) {
      setForm(toFormData(recipe));
      setShowExtras(hasExtras(recipe));
      setError("");
    }
  }, [open, isEditing, recipe]);

  const set = (field: Exclude<keyof typeof form, "sweet">) => (value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const setNumber = (field: "servings" | "calories" | "protein", max: number) => (value: string) => {
    const typed = value.replace(/\D/g, "");
    if (Number(typed) <= max) set(field)(typed);
  };

  const ingredients = parseIngredients(form.ingredients);
  const steps = parseSteps(form.steps);

  const close = () => {
    setError("");
    onClose();
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const title = form.title.trim();
    if (!title || steps.length === 0) {
      setError(title ? "Add a step to save." : steps.length ? "Add a name to save." : "Add a name and a step to save.");
      return;
    }

    setSaving(true);
    try {
      await sendJson(isEditing ? `/api/recipes/${recipe?.id}` : "/api/recipes", isEditing ? "PUT" : "POST", {
        title,
        description: form.description.trim(),
        mealType: form.mealType,
        course: form.course,
        sweet: form.sweet,
        servings: Number(form.servings) || null,
        calories: form.calories ? Number(form.calories) : null,
        protein: form.protein ? Number(form.protein) : null,
        ingredients,
        steps: steps.join("\n"),
        tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
        imageUrl: form.imageUrl,
      });
      onClose();
      if (!isEditing) {
        setForm(toFormData());
        setShowExtras(false);
      }
      router.refresh();
    } catch {
      setError("Couldn't save the recipe. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      maxWidth="sm"
      fullWidth
      fullScreen={isMobile}
      aria-labelledby="recipe-form-title"
      slotProps={{ paper: { component: "form", onSubmit: save, noValidate: true } as object }}
    >
      <DialogTitle id="recipe-form-title" sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.5rem" }}>
        {isEditing ? "Edit recipe" : "Add a recipe"}
        <IconButton onClick={close} aria-label="Close"><Close /></IconButton>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <TextField
            fullWidth
            label="Name"
            value={form.title}
            onChange={(event) => set("title")(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 255 } }}
          />
          <MealTypeToggle value={form.mealType} onChange={set("mealType")} />
          <Box>
            <CourseToggle value={form.course} onChange={set("course")} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>{courseInfo(form.course).hint}</Typography>
          </Box>
          <FormControlLabel
            label="Sweet, like a dessert or yoghurt bowl"
            control={<Checkbox checked={form.sweet} onChange={(event) => setForm((current) => ({ ...current, sweet: event.target.checked }))} />}
            sx={{ minHeight: 44 }}
          />
          <TextField
            label="Serves"
            helperText="How many people the ingredients feed. Your shopping list uses it to work out amounts."
            value={form.servings}
            onChange={(event) => setNumber("servings", MAX_SERVINGS)(event.target.value)}
            slotProps={{ htmlInput: { inputMode: "numeric" } }}
          />
          <Box>
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.5 }}>
              <TextField
                label="Calories (kcal)"
                value={form.calories}
                onChange={(event) => setNumber("calories", MAX_CALORIES)(event.target.value)}
                slotProps={{ htmlInput: { inputMode: "numeric" } }}
              />
              <TextField
                label="Protein (g)"
                value={form.protein}
                onChange={(event) => setNumber("protein", MAX_PROTEIN)(event.target.value)}
                slotProps={{ htmlInput: { inputMode: "numeric" } }}
              />
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>For one portion. Your plan adds them up for each day. Leave both empty to have them worked out from the ingredients.</Typography>
          </Box>
          <TextField
            fullWidth
            multiline
            minRows={5}
            maxRows={14}
            label="Ingredients"
            placeholder={"200g orzo\n1 lemon"}
            helperText={ingredients.length ? counted(ingredients.length, "ingredient") : "Type or paste, one per line"}
            value={form.ingredients}
            onChange={(event) => set("ingredients")(event.target.value)}
          />
          <TextField
            fullWidth
            multiline
            minRows={5}
            maxRows={14}
            label="Method"
            placeholder={"Fry the chicken for 5 minutes\nAdd the orzo and stock"}
            helperText={steps.length ? counted(steps.length, "step") : "Type or paste, one step per line"}
            value={form.steps}
            onChange={(event) => set("steps")(event.target.value)}
          />
          <Box>
            <Button
              onClick={() => setShowExtras((shown) => !shown)}
              aria-expanded={showExtras}
              endIcon={<ExpandMore sx={{ transform: showExtras ? "rotate(180deg)" : "none" }} />}
              sx={{ minHeight: 44 }}
            >
              Add a photo, description or tags
            </Button>
            <Collapse in={showExtras} unmountOnExit>
              <Stack spacing={2.5} sx={{ pt: 1.5 }}>
                <ImageUpload value={form.imageUrl} onChange={set("imageUrl")} label="Photo" />
                <TextField fullWidth multiline minRows={2} label="Description" value={form.description} onChange={(event) => set("description")(event.target.value)} />
                <TextField fullWidth label="Tags" helperText="Separate them with commas" value={form.tags} onChange={(event) => set("tags")(event.target.value)} />
              </Stack>
            </Collapse>
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ display: "block", px: 3, pt: 1.5, pb: "calc(16px + env(safe-area-inset-bottom))", borderTop: 1, borderColor: "divider" }}>
        {error && <Typography role="alert" color="error" sx={{ mb: 1 }}>{error}</Typography>}
        <Button type="submit" fullWidth variant="contained" disabled={saving} sx={{ minHeight: 48 }}>
          {saving ? "Saving…" : isEditing ? "Save changes" : "Save recipe"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
