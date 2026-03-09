"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => {
    finished: Promise<void>;
  };
};

export function ThemeToggle() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  function toggleTheme() {
    if (!mounted || typeof window === "undefined") {
      return;
    }

    const nextTheme = isDark ? "light" : "dark";
    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) {
      setTheme(nextTheme);
      return;
    }

    const viewTransitionDocument = document as ViewTransitionDocument;
    if (viewTransitionDocument.startViewTransition) {
      root.classList.add("theme-transition-water");
      const transition = viewTransitionDocument.startViewTransition(() => {
        setTheme(nextTheme);
      });
      transition.finished.finally(() => {
        root.classList.remove("theme-transition-water");
      });
      return;
    }

    root.classList.add("theme-fade");
    setTheme(nextTheme);
    window.setTimeout(() => {
      root.classList.remove("theme-fade");
    }, 1250);
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label="Toggle theme"
      disabled={!mounted}
      onClick={toggleTheme}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
