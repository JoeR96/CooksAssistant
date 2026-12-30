import { Box, Skeleton, Typography } from "@mui/material";
import { Recipe } from "@/lib/db/types";
import { RecipeCard } from "./recipe-card";

interface RecipeGridProps {
  recipes: Recipe[];
  isLoading?: boolean;
  isFiltered?: boolean;
}

const gridSx = {
  display: "grid",
  gridTemplateColumns: {
    xs: "repeat(2, minmax(0, 1fr))",
    sm: "repeat(3, minmax(0, 1fr))",
    md: "repeat(4, minmax(0, 1fr))",
    lg: "repeat(5, minmax(0, 1fr))",
  },
  gap: { xs: 1.5, sm: 2 },
};

export function RecipeGrid({ recipes, isLoading = false, isFiltered = false }: RecipeGridProps) {
  if (isLoading) {
    return (
      <Box sx={gridSx} aria-busy="true" aria-label="Loading recipes">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} variant="rounded" height={200} sx={{ borderRadius: "16px" }} />
        ))}
      </Box>
    );
  }

  if (recipes.length === 0) {
    return (
      <Box sx={{ py: 6 }}>
        <Typography variant="h5" component="h2" sx={{ mb: 1 }}>
          {isFiltered ? "No recipes match" : "No recipes yet"}
        </Typography>
        <Typography color="text.secondary">
          {isFiltered ? "Try another word, or choose All." : "Recipes you add will appear here."}
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={gridSx}>
      {recipes.map((recipe) => (
        <RecipeCard key={recipe.id} recipe={recipe} />
      ))}
    </Box>
  );
}
