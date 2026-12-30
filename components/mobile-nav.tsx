"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, Typography } from "@mui/material";
import { CalendarMonthOutlined, KitchenOutlined, MenuBookOutlined, ShoppingBagOutlined } from "@mui/icons-material";
import { useUserSession } from "@/lib/auth/hooks";

const TABS = [
  { href: "/", label: "Recipes", icon: MenuBookOutlined, match: /^\/($|recipes)/ },
  { href: "/meal-plans", label: "Plan", icon: CalendarMonthOutlined, match: /^\/meal-plans/ },
  { href: "/shopping-list", label: "Shopping", icon: ShoppingBagOutlined, match: /^\/shopping-list/ },
  { href: "/ingredients", label: "Ingredients", icon: KitchenOutlined, match: /^\/ingredients/ },
];

/** Links for the header on wider screens. Planning and shopping need an account, so guests see none. */
export function DesktopNav() {
  const pathname = usePathname();
  const { isSignedIn } = useUserSession();
  if (!isSignedIn) return null;

  return (
    <Box component="nav" aria-label="Main" sx={{ display: { xs: "none", md: "flex" }, gap: 0.5 }}>
      {TABS.map(({ href, label, match }) => {
        const active = match.test(pathname);
        return (
          <Box
            key={href}
            component={Link}
            href={href}
            aria-current={active ? "page" : undefined}
            sx={{
              display: "flex",
              alignItems: "center",
              height: 44,
              px: 2,
              borderRadius: "12px",
              fontWeight: 600,
              fontSize: "0.9375rem",
              textDecoration: "none",
              color: active ? "primary.contrastText" : "text.primary",
              bgcolor: active ? "primary.main" : "transparent",
              "&:hover": { bgcolor: active ? "primary.main" : "action.hover" },
            }}
          >
            {label}
          </Box>
        );
      })}
    </Box>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  const { isSignedIn } = useUserSession();
  if (!isSignedIn || /^\/sign-(in|up)|\/cook$/.test(pathname)) return null;

  return (
    <>
      {/* Keeps the end of the page clear of the fixed bar. */}
      <Box aria-hidden sx={{ display: { md: "none" }, height: "calc(76px + env(safe-area-inset-bottom))" }} />
      <Box
        component="nav"
        aria-label="Main"
        sx={{
          display: { xs: "grid", md: "none" },
          gridTemplateColumns: "repeat(4, 1fr)",
          position: "fixed",
          inset: "auto 0 0 0",
          zIndex: "appBar",
          pt: 0.75,
          pb: "calc(8px + env(safe-area-inset-bottom))",
          bgcolor: "background.paper",
          borderTop: 1,
          borderColor: "divider",
        }}
      >
        {TABS.map(({ href, label, icon: Icon, match }) => {
          const active = match.test(pathname);
          return (
            <Box
              key={href}
              component={Link}
              href={href}
              aria-current={active ? "page" : undefined}
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 0.25,
                height: 56,
                textDecoration: "none",
                color: active ? "primary.main" : "text.secondary",
              }}
            >
              <Icon />
              <Typography component="span" sx={{ fontSize: "0.8125rem", fontWeight: 600 }}>
                {label}
              </Typography>
            </Box>
          );
        })}
      </Box>
    </>
  );
}
