"use client";

import { IconButton, Tooltip } from "@mui/material";
import { IosShare } from "@mui/icons-material";
import { useToast } from "./toast";

/** Shares the list as text, or copies it where the browser has no share sheet. */
export function ShoppingListExport({ text }: { text: string }) {
  const { addToast } = useToast();

  const share = async () => {
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ text });
        return;
      }
    } catch (error) {
      // Closing the share sheet also rejects, and needs no message. After any other problem, copy instead.
      if ((error as Error).name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      addToast({ type: "success", title: "Copied. Paste it into Notes or any other app." });
    } catch {
      addToast({ type: "error", title: "Couldn't share the list." });
    }
  };

  return (
    <Tooltip title="Share what's left to buy">
      <IconButton aria-label="Share the list" onClick={share} sx={{ width: 48, height: 48, border: 1, borderColor: "divider", borderRadius: "12px" }}><IosShare /></IconButton>
    </Tooltip>
  );
}
