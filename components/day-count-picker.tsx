"use client";

import { useState } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import { sendJson } from "@/lib/api-client";

const CHOICES = [1, 2, 3, 4, 5, 6, 7, 10, 14];

interface DayCountPickerProps {
  /** Days in the plan now, counting today. */
  current?: number;
  onPicked: () => void;
}

/** Asks how many days to plan. One tap starts the plan, or changes where it ends. */
export function DayCountPicker({ current, onPicked }: DayCountPickerProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const pick = async (days: number) => {
    setSaving(true);
    setError("");
    try {
      await sendJson("/api/meal-plans/current", "PUT", { days });
      onPicked();
    } catch {
      setError("Couldn't save that. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box role="group" aria-labelledby="day-count">
      <Typography id="day-count" component="h2" sx={{ fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.375rem" }}>How many days?</Typography>
      <Typography color="text.secondary" sx={{ mb: 1.5 }}>Starting today. Fill in only the meals you want.</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(5, minmax(0, 1fr))", sm: "repeat(9, minmax(0, 1fr))" }, gap: 1 }}>
        {CHOICES.map((days) => (
          <ButtonBase
            key={days}
            disabled={saving}
            aria-label={`${days} day${days === 1 ? "" : "s"}`}
            aria-pressed={days === current}
            onClick={() => pick(days)}
            sx={{
              height: 56, borderRadius: "12px", border: 1, fontFamily: "inherit", fontSize: "1.25rem", fontWeight: 600,
              borderColor: days === current ? "primary.main" : "divider", bgcolor: days === current ? "primary.main" : "transparent", color: days === current ? "primary.contrastText" : "text.primary",
              "&:hover, &.Mui-focusVisible": { borderColor: "primary.main" }, "&.Mui-disabled": { opacity: 0.5 },
            }}
          >
            {days}
          </ButtonBase>
        ))}
      </Box>
      {error && <Typography role="alert" color="error" sx={{ mt: 1 }}>{error}</Typography>}
    </Box>
  );
}
