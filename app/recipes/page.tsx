import { Box } from "@mui/material";
import { Header } from "@/components/header";
import { RecipeDashboard } from "@/components/recipe-dashboard";
import { getUserId } from "@/lib/auth/utils";
import { recipeQueries } from "@/lib/db/queries";

// Reads the session and the database on every request, so never prerender at build time.
export const dynamic = 'force-dynamic';

export default async function RecipesPage() {
  const userId = await getUserId();

  const recipes = userId
    ? await recipeQueries.getByUserId(userId)
    : await recipeQueries.getAllPublic();

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Header
        title="Recipes"
        subtitle={userId
          ? `${recipes.length} recipe${recipes.length !== 1 ? 's' : ''}`
          : `Browse ${recipes.length} recipe${recipes.length !== 1 ? 's' : ''} from our community`}
        showAddButton={!!userId}
      />
      <Box sx={{ maxWidth: '1400px', mx: 'auto', px: { xs: 2, sm: 3, lg: 4 }, pt: 1, pb: 4 }}>
        <RecipeDashboard initialRecipes={recipes} />
      </Box>
    </Box>
  );
}
