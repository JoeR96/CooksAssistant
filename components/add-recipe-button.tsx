"use client";

import { useState } from "react";
import { Button, useMediaQuery, useTheme } from "@mui/material";
import { Add } from "@mui/icons-material";
import { RecipeFormModal } from "./recipe-form-modal";

export function AddRecipeButton() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Button
        variant="contained"
        startIcon={<Add />}
        onClick={() => setIsModalOpen(true)}
        sx={{ 
          borderRadius: '12px',
          height: 44,
          whiteSpace: 'nowrap',
          textTransform: 'none',
          fontWeight: 600,
        }}
      >
        {isMobile ? 'Add' : 'Add Recipe'}
      </Button>
      
      <RecipeFormModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}