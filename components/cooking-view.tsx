"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Box, Button, Container, IconButton, Typography } from "@mui/material";
import { Close, TimerOutlined } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import { clock, durationLabel, ingredientsForStep, timerSeconds, type Step } from "@/lib/cooking";
import { weekdayName } from "@/lib/dates";
import type { MealType } from "@/lib/db/types";
import { mealTypeInfo } from "@/lib/meal-types";
import { useToast } from "./toast";

interface CookingViewProps {
  recipe: { id: string; title: string; ingredients: string[] };
  steps: Step[];
  /** The planned meal this completes, if there is one. */
  meal: { id: string; mealPlanId: string; scheduledDate: string; mealType: MealType } | null;
}

/** Keeps the screen on while cooking, on browsers that allow it. */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let gone = false;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock?.request("screen");
        if (gone) await lock?.release();
      } catch {
        // Not allowed, for example on low battery. Cooking still works.
      }
    };
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", request);
      lock?.release().catch(() => {});
    };
  }, []);
}

function beep(audio: AudioContext | null) {
  navigator.vibrate?.([300, 150, 300]);
  if (!audio) return;
  for (let i = 0; i < 3; i++) {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    volume.gain.value = 0.2;
    tone.frequency.value = 880;
    tone.connect(volume).connect(audio.destination);
    tone.start(audio.currentTime + i * 0.4);
    tone.stop(audio.currentTime + i * 0.4 + 0.2);
  }
}

export function CookingView({ recipe, steps, meal }: CookingViewProps) {
  const router = useRouter();
  const { addToast } = useToast();
  const [index, setIndex] = useState(0);
  const [timer, setTimer] = useState<{ step: number; end: number } | null>(null);
  const [now, setNow] = useState(0);
  const [saving, setSaving] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useWakeLock();

  const remaining = timer ? Math.max(0, Math.ceil((timer.end - now) / 1000)) : 0;
  const finished = timer !== null && remaining === 0;

  useEffect(() => {
    if (!timer) return;
    const tick = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= timer.end) {
        clearInterval(tick);
        beep(audio.current);
      }
    }, 250);
    return () => clearInterval(tick);
  }, [timer]);

  useEffect(() => () => void audio.current?.close(), []);

  const startTimer = (seconds: number) => {
    // Phones only allow sound that a tap set up.
    audio.current ??= typeof AudioContext === "undefined" ? null : new AudioContext();
    audio.current?.resume();
    setNow(Date.now());
    setTimer({ step: index, end: Date.now() + seconds * 1000 });
  };

  const go = (next: number) => {
    setIndex(next);
    window.scrollTo(0, 0);
    heading.current?.focus();
  };

  const finish = async () => {
    if (!meal) return router.push(`/recipes/${recipe.id}`);
    setSaving(true);
    try {
      await sendJson(`/api/meal-plans/${meal.mealPlanId}/meals/${meal.id}`, "PATCH", { status: "cooked" });
      addToast({ type: "success", title: `${recipe.title} marked as cooked` });
      router.push("/meal-plans");
    } catch {
      addToast({ type: "error", title: "Couldn't mark it as cooked. Try again." });
      setSaving(false);
    }
  };

  const { text: step, section } = steps[index];
  const last = index === steps.length - 1;
  const seconds = timerSeconds(step);
  const needed = ingredientsForStep(step, recipe.ingredients);

  return (
    <Box component="main" sx={{ minHeight: "100dvh", display: "flex", flexDirection: "column", bgcolor: "background.default" }}>
      <Container maxWidth="md" sx={{ pt: 1.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography noWrap sx={{ flex: 1, minWidth: 0, color: "text.secondary", fontWeight: 600 }}>{recipe.title}</Typography>
          <IconButton component={Link} href={`/recipes/${recipe.id}`} aria-label="Stop cooking" sx={{ width: 44, height: 44 }}><Close /></IconButton>
        </Box>
        <Box aria-hidden sx={{ display: "flex", gap: 0.5, mt: 1 }}>
          {steps.map((_, i) => (
            <Box key={i} sx={{ flex: 1, height: 6, borderRadius: 3, bgcolor: i <= index ? "primary.main" : "action.selected" }} />
          ))}
        </Box>
      </Container>

      <Container maxWidth="md" sx={{ flex: 1, py: 3 }}>
        <Typography component="h1" ref={heading} tabIndex={-1} sx={{ mb: 1.5, fontWeight: 600, color: "primary.main", outline: "none" }}>
          Step {index + 1} of {steps.length}{section && `: ${section}`}
        </Typography>
        <Typography sx={{ fontSize: { xs: "1.625rem", sm: "2.25rem" }, fontWeight: 500, lineHeight: 1.35, overflowWrap: "anywhere" }}>{step}</Typography>

        {timer ? (
          <Box sx={{ mt: 3, p: 2, display: "flex", alignItems: "center", gap: 2, borderRadius: "16px", border: 2, borderColor: "primary.main" }}>
            <Box sx={{ flex: 1 }}>
              <Typography role={finished ? "alert" : "timer"} sx={{ fontSize: "2rem", fontWeight: 700, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>
                {finished ? "Time's up" : clock(remaining)}
              </Typography>
              {timer.step !== index && <Typography variant="body2" color="text.secondary">For step {timer.step + 1}</Typography>}
            </Box>
            <Button onClick={() => setTimer(null)} sx={{ minHeight: 44 }}>{finished ? "Done" : "Cancel"}</Button>
          </Box>
        ) : seconds > 0 && (
          <Button variant="outlined" startIcon={<TimerOutlined />} onClick={() => startTimer(seconds)} sx={{ mt: 3, minHeight: 52, px: 2.5 }}>
            Start {durationLabel(seconds)} timer
          </Button>
        )}

        {needed.length > 0 && (
          <Box sx={{ mt: 4 }}>
            <Typography component="h2" sx={{ mb: 1, fontWeight: 700 }}>You need</Typography>
            {needed.map((ingredient, i) => (
              <Typography key={i} sx={{ py: 1, borderTop: 1, borderColor: "divider", fontSize: "1.0625rem" }}>{ingredient}</Typography>
            ))}
          </Box>
        )}
      </Container>

      <Box sx={{ position: "sticky", bottom: 0, bgcolor: "background.default", borderTop: 1, borderColor: "divider", pb: "env(safe-area-inset-bottom)" }}>
        <Container maxWidth="md" sx={{ py: 1.5 }}>
          {last && meal && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1, textAlign: "center" }}>
              This is {weekdayName(meal.scheduledDate)}&apos;s {mealTypeInfo(meal.mealType).label.toLowerCase()} in your plan
            </Typography>
          )}
          <Box sx={{ display: "flex", gap: 1.5 }}>
            <Button variant="outlined" disabled={index === 0} onClick={() => go(index - 1)} sx={{ flex: 1, minHeight: 56 }}>Back</Button>
            <Button variant="contained" disabled={saving} onClick={() => (last ? finish() : go(index + 1))} sx={{ flex: 2, minHeight: 56 }}>
              {!last ? "Next step" : meal ? "Mark as cooked" : "Finish"}
            </Button>
          </Box>
        </Container>
      </Box>
    </Box>
  );
}
