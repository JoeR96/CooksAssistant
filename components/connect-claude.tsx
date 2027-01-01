"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Box, Button, Container, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Link, Typography } from "@mui/material";
import { ArrowBack, CheckCircle, ContentCopy } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import { useToast } from "./toast";

interface ConnectClaudeProps {
  /** Where Claude's connector is served. */
  address: string;
  hasKey: boolean;
  /** "today at 15:21". Null if Claude hasn't used the key, or not since the app began noting it. */
  lastUsed: string | null;
}

const ASKS = ["Add this to my recipes: [paste a YouTube link]", "Find my recipes that use orzo", "Plan my meals for the weekend", "Mark my hasselback potatoes as a side"];

export function ConnectClaude({ address, hasKey, lastUsed }: ConnectClaudeProps) {
  const { addToast } = useToast();
  const router = useRouter();
  const [settingUp, setSettingUp] = useState(!hasKey);
  const [disconnecting, setDisconnecting] = useState(false);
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

  const disconnect = async () => {
    setDisconnecting(false);
    try {
      await sendJson("/api/connector-key", "DELETE");
      setKey("");
      setSettingUp(true);
      router.refresh();
    } catch {
      addToast({ type: "error", title: "Couldn't disconnect BigClaude. Try again." });
    }
  };

  if (!settingUp) {
    return (
      <Container maxWidth="sm" sx={{ py: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.75, mb: 3, p: 2, borderRadius: "16px", border: 1, borderColor: "success.main" }}>
          <CheckCircle color="success" sx={{ fontSize: 36 }} />
          <Box>
            <Typography component="h2" sx={{ fontWeight: 600, fontSize: "1.125rem" }}>{lastUsed ? "BigClaude is connected" : "BigClaude is set up"}</Typography>
            <Typography color="text.secondary">{lastUsed ? `Last used ${lastUsed}` : "The last time BigClaude used it will show here."}</Typography>
          </Box>
        </Box>
        <Typography component="h2" sx={{ fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.125rem" }}>Things to ask BigClaude</Typography>
        {ASKS.map((ask) => <CopyRow key={ask} label="Request" value={ask} plain />)}
        <Box sx={{ display: "flex", gap: 1.5, mt: 4 }}>
          <Button variant="outlined" onClick={() => setSettingUp(true)} sx={{ flex: 1, minHeight: 48 }}>Set up again</Button>
          <Button variant="outlined" color="error" onClick={() => setDisconnecting(true)} sx={{ flex: 1, minHeight: 48 }}>Disconnect</Button>
        </Box>
        <Dialog open={disconnecting} onClose={() => setDisconnecting(false)} aria-labelledby="disconnect-title">
          <DialogTitle id="disconnect-title">Disconnect BigClaude?</DialogTitle>
          <DialogContent>BigClaude won&apos;t be able to see or change your recipes and plan until you set it up again with a new key. Your recipes stay as they are.</DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setDisconnecting(false)} sx={{ minHeight: 44 }}>Cancel</Button>
            <Button color="error" variant="contained" onClick={disconnect} sx={{ minHeight: 44 }}>Disconnect</Button>
          </DialogActions>
        </Dialog>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 2 }}>
      {hasKey && !key && <Button startIcon={<ArrowBack />} onClick={() => setSettingUp(false)} sx={{ mb: 1.5, minHeight: 44 }}>Back</Button>}
      <Box component="ol" sx={{ m: 0, pl: 2.5, "& > li": { pb: 3, pl: 0.5 }, "& > li::marker": { fontWeight: 700 } }}>
        <li>
          <Typography>Create a key. It lets BigClaude see, add and change your recipes.</Typography>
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
          <Typography>Send BigClaude a YouTube link and ask it to add the recipe.</Typography>
        </li>
      </Box>
    </Container>
  );
}

function CopyRow({ label, value, plain = false }: { label: string; value: string; plain?: boolean }) {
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
      <Typography component={plain ? "span" : "code"} sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", fontFamily: plain ? undefined : "monospace", fontSize: "0.9375rem" }}>{value}</Typography>
      <IconButton onClick={copy} aria-label={`Copy ${label.toLowerCase()}`} sx={{ width: 44, height: 44 }}><ContentCopy /></IconButton>
    </Box>
  );
}
