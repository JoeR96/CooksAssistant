import Link from "next/link";
import { Box, Typography } from "@mui/material";
import { Recipe } from "@/lib/db/types";
import { courseSuffix } from "@/lib/courses";
import { mealTypeInfo } from "@/lib/meal-types";

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const meal = mealTypeInfo(recipe.mealType);
  const count = recipe.ingredients.length;

  return (
    <Box
      component={Link}
      href={`/recipes/${recipe.id}`}
      sx={{
        display: "flex",
        flexDirection: "column",
        minHeight: 184,
        overflow: "hidden",
        borderRadius: "16px",
        bgcolor: meal.tint,
        color: "#fff",
        textDecoration: "none",
        transition: "filter 0.15s ease",
        "&:hover": { filter: "brightness(1.15)" },
        "&:focus-visible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 2 },
      }}
    >
      {recipe.imageUrl && (
        <Box
          component="img"
          src={recipe.imageUrl}
          alt=""
          loading="lazy"
          sx={{ display: "block", width: "100%", aspectRatio: "3 / 2", objectFit: "cover" }}
        />
      )}
      <Box sx={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 1.5, p: 2 }}>
        <Typography
          component="h2"
          sx={{ fontFamily: "var(--font-heading)", fontWeight: 600, fontSize: "1.1875rem", lineHeight: 1.2, overflowWrap: "anywhere" }}
        >
          {recipe.title}
        </Typography>
        <Typography component="p" sx={{ fontSize: "0.8125rem", lineHeight: 1.4, color: "#e6e4da" }}>
          {meal.label}{courseSuffix(recipe.course)}
          <br />
          {count} ingredient{count !== 1 ? "s" : ""}
        </Typography>
      </Box>
    </Box>
  );
}
