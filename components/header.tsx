"use client";

import { AppBar, Box, Toolbar, Typography } from "@mui/material";
import { AddRecipeButton } from "./add-recipe-button";
import { DesktopNav } from "./mobile-nav";
import { ThemeDropdown } from "./theme-dropdown";
import { UserProfile } from "./user-profile";

interface HeaderProps {
  title: string;
  subtitle?: React.ReactNode;
  showAddButton?: boolean;
}

export function Header({ title, subtitle, showAddButton = false }: HeaderProps) {
  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{ bgcolor: "background.default", backgroundImage: "none", color: "text.primary" }}
    >
      <Box sx={{ width: "100%", maxWidth: 1400, mx: "auto", px: { xs: 2, sm: 3, lg: 4 } }}>
        <Toolbar disableGutters sx={{ minHeight: { xs: 72, sm: 88 }, gap: { xs: 1, md: 3 } }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography component="h1" sx={{ fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: { xs: "1.75rem", sm: "2rem" }, lineHeight: 1.15 }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography component="div" sx={{ color: "text.secondary", fontSize: "0.9375rem" }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          <DesktopNav />
          <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 1, sm: 1.5 } }}>
            {showAddButton && <AddRecipeButton />}
            <ThemeDropdown />
            <UserProfile />
          </Box>
        </Toolbar>
      </Box>
    </AppBar>
  );
}
