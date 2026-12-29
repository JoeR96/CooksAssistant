import { Box } from "@mui/material";
import { Header } from "@/components/header";
import { RecipeDashboard } from "@/components/recipe-dashboard";
import { HomeHeaderSubtitle } from "@/components/home-header";
import { getUserId } from "@/lib/auth/utils";
import { recipeQueries } from "@/lib/db/queries";

// Reads the session and the database on every request, so never prerender at build time.
export const dynamic = 'force-dynamic';

export default async function Home() {
  const userId = await getUserId();

  let recipes;
  let headerTitle;
  let headerSubtitle;
  let showAddButton = false;

  if (userId) {
    recipes = await recipeQueries.getByUserId(userId);
    headerTitle = "My Recipes";
    headerSubtitle = <HomeHeaderSubtitle recipeCount={recipes.length} />;
    showAddButton = true;
  } else {
    recipes = await recipeQueries.getAllPublic();
    headerTitle = "CooksAssistant";
    headerSubtitle = `Browse ${recipes.length} recipe${recipes.length !== 1 ? 's' : ''} from our community`;
    showAddButton = false;
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Header
        title={headerTitle}
        subtitle={headerSubtitle}
        showAddButton={showAddButton}
      />

      <Box sx={{ maxWidth: '1400px', mx: 'auto', px: { xs: 2, sm: 3, lg: 4 }, py: 4 }}>
        <RecipeDashboard initialRecipes={recipes} />
      </Box>
    </Box>
  );
}
