"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { 
  Card, 
  CardContent, 
  Typography, 
  Chip, 
  Button,
  Box,
  Container,
  Stack,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  IconButton,
} from "@mui/material";
import { ArrowBack, Edit, FiberManualRecord, PlayArrow, YouTube } from "@mui/icons-material";
import { Recipe } from "@/lib/db/types";
import { readMethod } from "@/lib/cooking";
import { courseSuffix } from "@/lib/courses";
import type { RecipeIngredientLine } from "@/lib/recipe-ingredients";
import { mealTypeInfo } from "@/lib/meal-types";
import { nutritionLabel } from "@/lib/nutrition";
import type { PortionNutrition } from "@/lib/recipe-nutrition";
import { AddToPlanButton } from "./add-to-plan-button";
import { DeleteRecipeButton } from "./delete-recipe-button";
import { DesktopNav } from "./mobile-nav";
import { RecipeNotes } from "./recipe-notes";
import { RecipeFormModal } from "./recipe-form-modal";

interface RecipeDetailClientProps {
  recipe: Recipe;
  ingredients: RecipeIngredientLine[];
  nutrition: PortionNutrition;
  userId: string | null;
}

export function RecipeDetailClient({ recipe, ingredients, nutrition, userId }: RecipeDetailClientProps) {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  const steps = readMethod(recipe.steps ?? '');

  const meal = mealTypeInfo(recipe.mealType);
  const canEdit = userId && recipe.createdBy === userId;

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Container maxWidth="lg" sx={{ pt: 2, pb: 4 }}>
        {/* Back Button */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Button component={Link} href="/" startIcon={<ArrowBack />} sx={{ minHeight: 44, color: 'text.secondary' }}>
            Back to Recipes
          </Button>
          <DesktopNav />
        </Box>

        <Box sx={{ mb: 4, overflow: 'hidden', borderRadius: '16px', bgcolor: meal.tint, color: '#fff' }}>
          {recipe.imageUrl && (
            <Box
              component="img"
              src={recipe.imageUrl}
              alt=""
              sx={{ display: 'block', width: '100%', height: { xs: 220, sm: 320 }, objectFit: 'cover' }}
            />
          )}
          <Box sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Typography
                component="h1"
                sx={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: { xs: '1.875rem', sm: '2.75rem' }, lineHeight: 1.1, minWidth: 0, overflowWrap: 'anywhere' }}
              >
                {recipe.title}
              </Typography>
              {canEdit && (
                <Stack direction="row" spacing={1}>
                  <IconButton
                    aria-label="Edit recipe"
                    onClick={() => setIsEditModalOpen(true)}
                    sx={{ bgcolor: 'rgba(255,255,255,0.9)', color: 'black', '&:hover': { bgcolor: 'white' } }}
                  >
                    <Edit />
                  </IconButton>
                  <DeleteRecipeButton recipeId={recipe.id} recipeName={recipe.title} />
                </Stack>
              )}
            </Stack>
            <Typography sx={{ mt: 2, color: '#e6e4da' }}>
              {meal.label}{courseSuffix(recipe.course)}{recipe.servings && ` · Serves ${recipe.servings}`} · {ingredients.length} ingredient{ingredients.length !== 1 ? 's' : ''} · {steps.length} step{steps.length !== 1 ? 's' : ''}
            </Typography>
            {nutritionLabel(nutrition) && <Typography sx={{ mt: 0.5, color: '#e6e4da' }}>{nutritionLabel(nutrition)} a portion{nutrition.workedOut && ', worked out from the ingredients'}</Typography>}
            {recipe.description && (
              <Typography sx={{ mt: 1.5, maxWidth: 640 }}>{recipe.description}</Typography>
            )}
            <Stack direction="row" sx={{ mt: 3, flexWrap: 'wrap', gap: 1.5 }}>
              {steps.length > 0 && (
                <Button
                  component={Link}
                  href={`/recipes/${recipe.id}/cook`}
                  variant="contained"
                  startIcon={<PlayArrow />}
                  sx={{ minHeight: 48, px: 2.5 }}
                >
                  Start cooking
                </Button>
              )}
              {userId && <AddToPlanButton recipe={recipe} />}
              {recipe.sourceUrl && (
                <Button href={recipe.sourceUrl} target="_blank" rel="noopener" startIcon={<YouTube />} sx={{ minHeight: 48, px: 2, color: '#fff' }}>
                  Watch the video
                </Button>
              )}
            </Stack>
          </Box>
        </Box>

        <Stack spacing={4}>
          {/* Tags */}
          {recipe.tags && recipe.tags.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2, textTransform: 'uppercase', fontSize: '0.875rem', fontWeight: 600 }}>
                  Tags
                </Typography>
                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                  {recipe.tags.map((tag) => (
                    <Chip
                      key={tag}
                      label={tag}
                      variant="outlined"
                      sx={{ borderRadius: 2 }}
                    />
                  ))}
                </Stack>
              </CardContent>
            </Card>
          )}

          {/* Ingredients */}
          <Card>
            <CardContent>
              <Typography variant="h5" component="h2" sx={{ mb: 3, fontWeight: 600 }}>
                Ingredients
              </Typography>
              <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', columnCount: { xs: 1, md: 2 }, columnGap: 6 }}>
                {ingredients.map(({ name, total, uses }) => (
                  <Box component="li" key={name} sx={{ display: 'flex', gap: 2, py: 1.25, borderBottom: 1, borderColor: 'divider', breakInside: 'avoid' }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ overflowWrap: 'anywhere' }}>{name}</Typography>
                      {uses.length > 0 && <Typography sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>{uses.join(' · ')}</Typography>}
                    </Box>
                    {total && <Typography sx={{ flexShrink: 0, maxWidth: '45%', textAlign: 'right', fontWeight: 600 }}>{total}</Typography>}
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>

          {/* Instructions */}
          <Card>
            <CardContent>
              <Typography variant="h5" component="h2" sx={{ mb: 3, fontWeight: 600 }}>
                Instructions
              </Typography>
              {steps.length > 0 ? (
                <List>
                  {steps.map((step, index) => (
                    <Fragment key={index}>
                    {step.section && step.section !== steps[index - 1]?.section && (
                      <Typography component="li" sx={{ pt: 2, fontWeight: 700, fontSize: '1.0625rem' }}>{step.section}</Typography>
                    )}
                    <ListItem sx={{ py: 2, alignItems: 'flex-start' }}>
                      <ListItemIcon sx={{ minWidth: 24, mt: 1 }}>
                        <FiberManualRecord sx={{ fontSize: 8, color: 'primary.main' }} />
                      </ListItemIcon>
                      <ListItemText 
                        primary={step.text}
                        sx={{ '& .MuiListItemText-primary': { lineHeight: 1.6 } }}
                      />
                    </ListItem>
                    </Fragment>
                  ))}
                </List>
              ) : (
                <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
                  <Typography>No instructions available for this recipe.</Typography>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Notes Section - Only show for authenticated users */}
          {userId && (
            <Card>
              <CardContent>
                <RecipeNotes recipeId={recipe.id} />
              </CardContent>
            </Card>
          )}
        </Stack>
      </Container>

      {/* Edit Modal */}
      {canEdit && (
        <RecipeFormModal
          open={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          recipe={recipe}
          isEditing={true}
        />
      )}
    </Box>
  );
}