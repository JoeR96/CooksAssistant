"use client";

import { useState } from "react";
import { Box, Button, Container, IconButton, Link, Typography } from "@mui/material";
import { ContentCopy } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import { useToast } from "./toast";

interface ConnectClaudeProps {
  /** Where Claude's connector is served. */
  address: string;
  hasKey: boolean;
}

export function ConnectClaude({ address, hasKey }: ConnectClaudeProps) {
  const { addToast } = useToast();
  const [key, setKey] = useState("");
  const [creating, setCreating] = useState(false);

  const create = async () => {
    setCreating(true);
    try {
      setKey((await sendJson<{ key: string }>("/api/connector-key", "POST")).key);
    } catch {
      addToast({ type: "error", title: "Couldn't create a key. Try again." });
    } finally {
      setCreating(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 2 }}>
      <Box component="ol" sx={{ m: 0, pl: 2.5, "& > li": { pb: 3, pl: 0.5 }, "& > li::marker": { fontWeight: 700 } }}>
        <li>
          <Typography>Create a key. It lets Claude see, add and change your recipes.</Typography>
          {key ? (
            <>
              <CopyRow label="Key" value={`Bearer ${key}`} />
              <Typography sx={{ mt: 1, color: "text.secondary" }}>Copy it now. It won&apos;t be shown again.</Typography>
            </>
          ) : (
            <>
              {hasKey && <Typography sx={{ mt: 1, color: "text.secondary" }}>You already have a key. A new one stops the old one from working.</Typography>}
              <Button variant="contained" onClick={create} disabled={creating} sx={{ mt: 1.5, minHeight: 44 }}>
                {creating ? "Creating…" : hasKey ? "Replace key" : "Create key"}
              </Button>
            </>
          )}
        </li>
        <li>
          <Typography>
            In Claude, open <Link href="https://claude.ai/customize/connectors" target="_blank" rel="noopener">Connectors</Link>, choose Add custom connector, and enter this address.
          </Typography>
          <CopyRow label="Address" value={address} />
        </li>
        <li>
          <Typography>
            Choose No sign-in. Under Request headers, pick <strong>authorization</strong> and paste the key, including the word Bearer. Then choose Add.
          </Typography>
        </li>
        <li>
          <Typography>Send Claude a YouTube link and ask it to add the recipe.</Typography>
        </li>
      </Box>
    </Container>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const { addToast } = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      addToast({ type: "success", title: `${label} copied` });
    } catch {
      addToast({ type: "error", title: "Couldn't copy. Select the text instead." });
    }
  };

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 1.5, pl: 2, pr: 0.5, py: 0.5, border: 1, borderColor: "divider", borderRadius: "12px", bgcolor: "background.paper" }}>
      <Typography component="code" sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", fontFamily: "monospace", fontSize: "0.9375rem" }}>{value}</Typography>
      <IconButton onClick={copy} aria-label={`Copy ${label.toLowerCase()}`} sx={{ width: 44, height: 44 }}><ContentCopy /></IconButton>
    </Box>
  );
}
