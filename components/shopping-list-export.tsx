"use client";

import { useSyncExternalStore } from "react";
import { Box, Button } from "@mui/material";
import { ContentCopy, IosShare } from "@mui/icons-material";
import { useToast } from "./toast";

const noChanges = () => () => {};

/** Shares or copies the list as text. Share only shows where the browser has a share sheet. */
export function ShoppingListExport({ text }: { text: string }) {
  const { addToast } = useToast();
  const canShare = useSyncExternalStore(noChanges, () => typeof navigator.share === "function", () => false);

  const share = async () => {
    try {
      await navigator.share({ text });
    } catch (error) {
      // Closing the share sheet also rejects, and needs no message.
      if ((error as Error).name !== "AbortError") addToast({ type: "error", title: "Couldn't share the list. Try Copy list." });
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      addToast({ type: "success", title: "Copied. Paste it into Notes or any other app." });
    } catch {
      addToast({ type: "error", title: "Couldn't copy the list." });
    }
  };

  return (
    <Box sx={{ display: "flex", gap: 1, mt: 1.5 }}>
      {canShare && <Button variant="outlined" startIcon={<IosShare />} onClick={share} sx={{ flex: 1, minHeight: 44 }}>Share list</Button>}
      <Button variant="outlined" startIcon={<ContentCopy />} onClick={copy} sx={{ flex: { xs: 1, md: "none" }, minHeight: 44 }}>Copy list</Button>
    </Box>
  );
}
