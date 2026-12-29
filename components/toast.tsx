"use client";

import { createContext, useCallback, useContext, useState, ReactNode } from "react";
import { Alert, Button, Snackbar } from "@mui/material";

interface Toast {
  type: "success" | "error" | "warning" | "info";
  title: string;
  action?: { label: string; onClick: () => void };
}

const ToastContext = createContext<{ addToast: (toast: Toast) => void } | undefined>(undefined);

/** Shows one message at a time above the bottom bar. A new one replaces the last. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(Toast & { key: number }) | null>(null);
  const [open, setOpen] = useState(false);

  const addToast = useCallback((next: Toast) => {
    setToast((last) => ({ ...next, key: (last?.key ?? 0) + 1 }));
    setOpen(true);
  }, []);
  const close = () => setOpen(false);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <Snackbar
        key={toast?.key}
        open={open}
        autoHideDuration={toast?.action ? 8000 : 5000}
        onClose={(_event, reason) => reason !== "clickaway" && close()}
        sx={{ bottom: { xs: "calc(88px + env(safe-area-inset-bottom))", md: 24 } }}
      >
        <Alert
          severity={toast?.type ?? "info"}
          variant="filled"
          onClose={toast?.action ? undefined : close}
          action={toast?.action && (
            <Button
              color="inherit"
              size="small"
              sx={{ fontWeight: 700 }}
              onClick={() => {
                close();
                toast.action?.onClick();
              }}
            >
              {toast.action.label}
            </Button>
          )}
          sx={{ width: "100%", alignItems: "center" }}
        >
          {toast?.title}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within a ToastProvider");
  return context;
}
