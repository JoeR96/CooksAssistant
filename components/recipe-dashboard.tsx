"use client";

import { useState } from "react";
import { Box, Stack, Typography } from "@mui/material";
import type { Recipe } from "@/lib/db/types";
import { COURSE_GROUPS, RECIPE_GROUPS } from "@/lib/recipe-groups";
import { FilterBar, type RecipeView } from "./filter-bar";
import { RecipeRows } from "./recipe-rows";

/** Name matches come first, then recipes that use it, then ones that only mention it. */
function search(recipes: Recipe[], term: string) {
  const has = (text?: string | null) => !!text?.toLowerCase().includes(term);
  const named: Recipe[] = [];
  const using: { recipe: Recipe; note: string }[] = [];
  const mentioning: Recipe[] = [];
  for (const recipe of recipes) {
    const ingredient = recipe.ingredients.find(has);
    if (has(recipe.title)) named.push(recipe);
    else if (ingredient) using.push({ recipe, note: `Has ${ingredient}` });
    else if (has(recipe.description) || recipe.tags?.some(has)) mentioning.push(recipe);
  }
  return { named, using, mentioning };
}

export function RecipeDashboard({ initialRecipes }: { initialRecipes: Recipe[] }) {
  const [view, setView] = useState<RecipeView>({ search: "", group: "all", course: null, sort: "newest" });

  const group = RECIPE_GROUPS.find(({ value }) => value === view.group);
  const course = COURSE_GROUPS.find(({ value }) => value === view.course);
  const shown = initialRecipes.filter((recipe) => (group?.has(recipe) ?? true) && (course?.has(recipe) ?? true));
  if (view.sort === "name") shown.sort((a, b) => a.title.localeCompare(b.title));

  const term = view.search.trim().toLowerCase();
  const { named, using, mentioning } = search(shown, term);
  const sections = term
    ? [
        { title: "", rows: named.map((recipe) => ({ recipe })) },
        { title: "Has it as an ingredient", rows: using },
        { title: "Also mentions it", rows: mentioning.map((recipe) => ({ recipe })) },
      ].filter(({ rows }) => rows.length > 0)
    : [{ title: "", rows: shown.map((recipe) => ({ recipe })) }];
  const count = sections.reduce((sum, { rows }) => sum + rows.length, 0);

  return (
    <Stack spacing={2.5}>
      <FilterBar recipes={initialRecipes} view={view} onChange={setView} />
      {/* Says how many are left after filtering. The heading already gives the total. */}
      {(term || group?.value !== "all" || course) && count > 0 && (
        <Typography aria-live="polite" color="text.secondary">{count} recipe{count === 1 ? "" : "s"}</Typography>
      )}
      {count === 0 ? (
        <Box sx={{ py: 4 }}>
          <Typography variant="h5" component="h2" sx={{ mb: 1 }}>{initialRecipes.length ? "No recipes match" : "No recipes yet"}</Typography>
          <Typography color="text.secondary">{initialRecipes.length ? "Try another word, or choose All." : "Recipes you add will appear here."}</Typography>
        </Box>
      ) : (
        sections.map(({ title, rows }) => (
          <Box key={title} component="section" aria-label={title || "Recipes"}>
            {title && <Typography component="h2" sx={{ mb: 0.5, fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.125rem" }}>{title}</Typography>}
            <RecipeRows rows={rows} />
          </Box>
        ))
      )}
    </Stack>
  );
}
