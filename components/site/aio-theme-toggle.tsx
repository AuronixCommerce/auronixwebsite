"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const KEY = "aio-chat-theme";

export function AioThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "light" || saved === "dark") return setTheme(saved);
    } catch {}
    setTheme(window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  }, []);
  useEffect(() => { document.documentElement.dataset.aioTheme = theme; }, [theme]);
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button type="button" className="aio-theme" aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`} onClick={() => {
      setTheme(next);
      try { localStorage.setItem(KEY, next); } catch {}
    }}>
      {theme === "dark" ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
    </button>
  );
}
