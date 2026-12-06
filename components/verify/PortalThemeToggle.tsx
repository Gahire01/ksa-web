"use client";

import * as React from "react";
import { MoonIcon, SunIcon } from "lucide-react";

const STORAGE_KEY = "ksa-verify-theme";

function applyTheme(dark: boolean) {
  const portal = document.querySelector(".verify-portal");
  portal?.classList.toggle("dark", dark);
}

export function PortalThemeToggle() {
  const [dark, setDark] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = saved ? saved === "dark" : prefersDark;
    setDark(isDark);
    applyTheme(isDark);
    setMounted(true);
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    applyTheme(next);
    window.localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={mounted ? `Switch to ${dark ? "light" : "dark"} theme` : "Theme switcher"}
      className="inline-flex size-9 items-center justify-center rounded-lg text-ink transition-colors hover:bg-button-hover focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none"
    >
      {dark ? <SunIcon className="size-4" /> : <MoonIcon className="size-4" />}
    </button>
  );
}
