import Link from "next/link";
import { Box, Typography } from "@mui/material";
import { courseSuffix } from "@/lib/courses";
import type { Recipe } from "@/lib/db/types";
import { mealTypeInfo } from "@/lib/meal-types";

interface RecipeRow {
  recipe: Recipe;
  /** Shown instead of the meal and servings, such as why a search found it. */
  note?: string;
}

const photo = { width: 72, height: 72, flex: "none", borderRadius: "12px" } as const;

/** Recipes as rows, side by side where there is room. */
export function RecipeRows({ rows }: { rows: RecipeRow[] }) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" }, columnGap: 4 }}>
      {rows.map(({ recipe, note }) => {
        const meal = mealTypeInfo(recipe.mealType);
        return (
          <Box
            key={recipe.id}
            component={Link}
            href={`/recipes/${recipe.id}`}
            sx={{
              display: "flex", alignItems: "center", gap: 1.75, py: 1, borderBottom: 1, borderColor: "divider", color: "text.primary", textDecoration: "none",
              "&:hover": { bgcolor: "action.hover" },
              "&:focus-visible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 2 },
            }}
          >
            {recipe.imageUrl ? (
              <Box sx={{ ...photo, overflow: "hidden" }}>
                {/* Thumbnails of upright videos have blurred bars at both sides, so those are zoomed in past them. */}
                <Box component="img" src={recipe.imageUrl} alt="" loading="lazy" sx={{ display: "block", width: "100%", height: "100%", objectFit: "cover", transform: recipe.sourceUrl ? "scale(1.75)" : "none" }} />
              </Box>
            ) : (
              <Box aria-hidden sx={{ ...photo, display: "flex", alignItems: "center", justifyContent: "center", bgcolor: meal.tint, color: "#fff", fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.625rem" }}>
                {recipe.title.trim().charAt(0).toUpperCase()}
              </Box>
            )}
            <Box sx={{ minWidth: 0 }}>
              <Typography component="h3" sx={{ fontWeight: 600, lineHeight: 1.25, overflowWrap: "anywhere" }}>{recipe.title}</Typography>
              <Typography sx={{ mt: 0.25, fontSize: "0.875rem", color: "text.secondary", overflowWrap: "anywhere" }}>
                {note ?? `${meal.label}${courseSuffix(recipe.course)}${recipe.servings ? ` · Serves ${recipe.servings}` : ""}`}
              </Typography>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
