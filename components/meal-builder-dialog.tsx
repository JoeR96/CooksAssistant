"use client";

import { useState } from "react";
import {
  Box, Button, ButtonBase, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Step, StepButton, Stepper, Typography, useMediaQuery, useTheme,
} from "@mui/material";
import { Check, Close } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import type { ShoppingItemView } from "@/lib/services/shopping-list-generator";
import { BASES, EXTRAS, itemsFor, mealName, MealOption, PROTEINS } from "@/lib/shopping/meal-builder";
import { ServingsStepper } from "./meal-slot-fields";

interface MealBuilderDialogProps {
  open: boolean;
  onClose: () => void;
  onAdded: (meal: string, items: ShoppingItemView[]) => void;
}

const STEPS = ["Protein", "Carb", "Extras", "Review"];
const TITLES = ["Pick a protein", "Pick a rice or carb", "Add veg and extras", "Check what you need"];
const EXTRAS_STEP = 2;
const REVIEW_STEP = 3;

/** Moves focus to each step's heading as it appears, so keyboards and screen readers follow the flow. */
const focusOnShow = (heading: HTMLElement | null) => heading?.focus();

function OptionTiles({ options, picked, onPick }: { options: MealOption[]; picked: MealOption[]; onPick: (option: MealOption) => void }) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))", gap: 1.25 }}>
      {options.map((option) => {
        const on = picked.includes(option);
        return (
          <ButtonBase
            key={option.id}
            aria-pressed={on}
            onClick={() => onPick(option)}
            sx={{
              position: "relative", flexDirection: "column", gap: 0.75, minHeight: 104, p: 1, borderRadius: "14px",
              border: 2, borderColor: on ? "primary.main" : "divider", bgcolor: on ? "action.selected" : "transparent",
              "&:hover": { bgcolor: "action.hover" },
            }}
          >
            <Box component="span" aria-hidden sx={{ fontSize: "2rem", lineHeight: 1.2 }}>{option.emoji}</Box>
            <Typography component="span" sx={{ fontWeight: 600, fontSize: "0.9375rem", lineHeight: 1.2 }}>{option.label}</Typography>
            {on && (
              <Box component="span" sx={{ position: "absolute", top: 6, right: 6, display: "flex", p: "2px", borderRadius: "50%", bgcolor: "primary.main", color: "primary.contrastText" }}>
                <Check sx={{ fontSize: 16 }} />
              </Box>
            )}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

export function MealBuilderDialog({ open, onClose, onAdded }: MealBuilderDialogProps) {
  const { breakpoints } = useTheme();
  const isMobile = useMediaQuery(breakpoints.down("sm"));
  // Wide screens show every choice at once beside the meal. Narrow ones take it a step at a time.
  const isWide = useMediaQuery(breakpoints.up("md"));
  const [step, setStep] = useState(0);
  const [protein, setProtein] = useState<MealOption | null>(null);
  const [base, setBase] = useState<MealOption | null>(null);
  const [extras, setExtras] = useState<MealOption[]>([]);
  const [servings, setServings] = useState(1);
  // Only the ticks the user changed. Everything else follows whether it is a cupboard staple.
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const main = [protein, base].filter((option) => option !== null);
  const picked = [...main, ...extras];
  const items = itemsFor(picked, servings).map((item) => ({ ...item, ticked: ticks[item.name] ?? !item.staple }));
  const toBuy = items.filter((item) => item.ticked);
  const done = [protein !== null, base !== null, extras.length > 0, false];

  const reset = () => {
    setStep(0);
    setProtein(null);
    setBase(null);
    setExtras([]);
    setServings(1);
    setTicks({});
    setError("");
  };

  // Only one protein and one carb, so picking one moves on. Tapping it again takes it off and stays.
  const pickProtein = (option: MealOption) => {
    setProtein(option === protein ? null : option);
    if (option !== protein) setStep(1);
  };
  const pickBase = (option: MealOption) => {
    setBase(option === base ? null : option);
    if (option !== base) setStep(EXTRAS_STEP);
  };
  const pickExtra = (option: MealOption) =>
    setExtras((all) => (all.includes(option) ? all.filter((other) => other !== option) : [...all, option]));

  const add = async () => {
    if (saving) return;
    setSaving(true);
    setError("");
    const meal = mealName(main, extras);
    try {
      const list = await sendJson<ShoppingItemView[]>("/api/shopping-list/meals", "POST", {
        meal,
        items: toBuy.map(({ name, quantity }) => ({ name, quantity })),
      });
      onAdded(meal, list);
      reset();
    } catch {
      setError("Couldn't add that meal. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const title = (
    <DialogTitle id="meal-builder-title" sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pb: 1, fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.5rem" }}>
      Build a meal
      <IconButton aria-label="Close" onClick={onClose}><Close /></IconButton>
    </DialogTitle>
  );
  const checklist = (
    <>
      <ServingsStepper value={servings} onChange={setServings} />
      {items.map((item) => (
        <Box key={item.name} component="label" sx={{ display: "flex", alignItems: "center", minHeight: 48, borderBottom: 1, borderColor: "divider", cursor: "pointer" }}>
          <Checkbox checked={item.ticked} onChange={() => setTicks((all) => ({ ...all, [item.name]: !item.ticked }))} sx={{ ml: -1.25 }} />
          <Typography sx={{ flex: 1 }}>{item.name}</Typography>
          <Typography color="text.secondary">{item.quantity ?? (item.staple && !item.ticked ? "Cupboard" : "")}</Typography>
        </Box>
      ))}
    </>
  );
  const summary = (
    <Box aria-live="polite">
      <Typography sx={{ fontWeight: 600 }}>{picked.length === 0 ? "Nothing picked yet" : mealName(main, extras)}</Typography>
      {main.length > 0 && extras.length > 0 && (
        <Typography color="text.secondary" sx={{ fontSize: "0.875rem" }}>With {extras.map(({ label }) => label.toLowerCase()).join(", ")}</Typography>
      )}
    </Box>
  );
  const addButton = (
    <Button fullWidth variant="contained" disabled={saving || toBuy.length === 0} onClick={add} sx={{ minHeight: 48 }}>
      {toBuy.length === 0 ? "Nothing to add" : `Add ${toBuy.length} ${toBuy.length === 1 ? "item" : "items"} to list`}
    </Button>
  );
  const problem = error && <Typography role="alert" color="error">{error}</Typography>;

  if (isWide) {
    const sections = [
      { heading: "Protein", options: PROTEINS, onPick: pickProtein },
      { heading: "Rice or carb", options: BASES, onPick: pickBase },
      { heading: "Veg and extras", options: EXTRAS, onPick: pickExtra },
    ];
    return (
      <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg" aria-labelledby="meal-builder-title" slotProps={{ paper: { sx: { height: "min(760px, calc(100% - 64px))" } } }}>
        {title}
        <Box sx={{ display: "flex", flex: 1, minHeight: 0, borderTop: 1, borderColor: "divider" }}>
          <Box sx={{ flex: 1, minWidth: 0, overflowY: "auto", px: 3, py: 2.5 }}>
            {sections.map(({ heading, options, onPick }) => (
              <Box key={heading} component="section" aria-label={heading} sx={{ mb: 3 }}>
                <Typography component="h3" sx={{ mb: 1.25, fontWeight: 700, fontSize: "1.125rem" }}>
                  {heading}
                  <Typography component="span" color="text.secondary" sx={{ ml: 1, fontSize: "0.875rem" }}>{options === EXTRAS ? "As many as you like" : "Pick one, or none"}</Typography>
                </Typography>
                <OptionTiles options={options} picked={picked} onPick={onPick} />
              </Box>
            ))}
          </Box>
          <Box component="section" aria-label="Your meal" sx={{ display: "flex", flexDirection: "column", width: 360, borderLeft: 1, borderColor: "divider" }}>
            <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 3, py: 2.5 }}>
              {summary}
              {picked.length === 0
                ? <Typography color="text.secondary" sx={{ mt: 0.5, fontSize: "0.9375rem" }}>What you need to buy shows up here as you pick.</Typography>
                : (
                  <Box sx={{ mt: 1 }}>
                    {checklist}
                    <Typography color="text.secondary" sx={{ mt: 1.5, fontSize: "0.875rem" }}>Untick anything you already have.</Typography>
                  </Box>
                )}
            </Box>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1, p: 2, borderTop: 1, borderColor: "divider" }}>{problem}{addButton}</Box>
          </Box>
        </Box>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={isMobile}
      aria-labelledby="meal-builder-title"
      slotProps={{ paper: { sx: { height: { sm: "min(720px, calc(100% - 64px))" } } } }}
    >
      {title}
      <Stepper nonLinear alternativeLabel activeStep={step} sx={{ px: 1, pb: 1.5 }}>
        {STEPS.map((label, index) => (
          <Step key={label} completed={done[index]} disabled={index === REVIEW_STEP && picked.length === 0}>
            <StepButton onClick={() => setStep(index)}>{label}</StepButton>
          </Step>
        ))}
      </Stepper>

      <DialogContent key={step} dividers>
        <Typography ref={focusOnShow} tabIndex={-1} component="h3" sx={{ fontWeight: 700, fontSize: "1.125rem", outline: "none" }}>{TITLES[step]}</Typography>
        <Typography color="text.secondary" sx={{ mb: 2, fontSize: "0.9375rem" }}>
          {step === REVIEW_STEP ? "Untick anything you already have." : step === EXTRAS_STEP ? "Optional. Pick as many as you like." : "Pick one, or skip it."}
        </Typography>

        {step === 0 && <OptionTiles options={PROTEINS} picked={picked} onPick={pickProtein} />}
        {step === 1 && <OptionTiles options={BASES} picked={picked} onPick={pickBase} />}
        {step === EXTRAS_STEP && <OptionTiles options={EXTRAS} picked={picked} onPick={pickExtra} />}
        {step === REVIEW_STEP && checklist}
      </DialogContent>

      <DialogActions disableSpacing sx={{ flexDirection: "column", alignItems: "stretch", gap: 1.25, p: 2 }}>
        {problem}
        {summary}
        <Box sx={{ display: "flex", gap: 1 }}>
          {step > 0 && <Button variant="outlined" onClick={() => setStep(step - 1)} sx={{ minHeight: 48, px: 3 }}>Back</Button>}
          {step === REVIEW_STEP ? addButton : (
            <Button fullWidth variant={step === EXTRAS_STEP || done[step] ? "contained" : "outlined"} disabled={step === EXTRAS_STEP && picked.length === 0} onClick={() => setStep(step + 1)} sx={{ minHeight: 48 }}>
              {step === EXTRAS_STEP ? "Review" : done[step] ? "Next" : "Skip"}
            </Button>
          )}
        </Box>
      </DialogActions>
    </Dialog>
  );
}
