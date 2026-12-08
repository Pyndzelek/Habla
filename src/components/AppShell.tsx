"use client";

import { MotionConfig } from "motion/react";
import { createContext, useCallback, useContext, useState } from "react";
import { useApplyTheme } from "@/lib/theme";
import { SettingsPanel } from "./SettingsPanel";
import { Sheet } from "./ui/Sheet";

const SettingsCtx = createContext<{ open: (compact?: boolean) => void }>({ open: () => {} });

export function useOpenSettings() {
  return useContext(SettingsCtx).open;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ open: boolean; compact: boolean }>({ open: false, compact: false });
  const open = useCallback((compact = false) => setState({ open: true, compact }), []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  useApplyTheme();

  return (
    <MotionConfig reducedMotion="user">
      <SettingsCtx.Provider value={{ open }}>
        {children}
        <Sheet open={state.open} onClose={close} title={state.compact ? "Study options" : "Settings"}>
          <SettingsPanel compact={state.compact} />
        </Sheet>
      </SettingsCtx.Provider>
    </MotionConfig>
  );
}

export function AmbientBackground() {
  // One static, GPU-cheap layer (soft radial gradients) instead of animated blurred blobs:
  // big `filter: blur()` layers animating forever made every frame — and every glass header
  // sampling them — expensive to repaint.
  return <div aria-hidden className="ambient pointer-events-none fixed inset-0 -z-10" />;
}
