import { Box, Typography } from "@mui/material";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
        p: 2,
        bgcolor: "background.default",
        color: "text.primary",
      }}
    >
      <Box sx={{ textAlign: "center" }}>
        <Typography variant="h4" component="h1" fontWeight={700}>
          CooksAssistant
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Your personal recipe and meal planning assistant
        </Typography>
      </Box>
      {children}
    </Box>
  );
}
