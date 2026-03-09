"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

const INTRO_SEEN_KEY = "diff-intro-seen";
type IntroPhase = "checking" | "playing" | "done";

export function IntroSplashOnce() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<IntroPhase>("checking");

  useLayoutEffect(() => {
    const seen = sessionStorage.getItem(INTRO_SEEN_KEY) === "1";
    if (seen || prefersReducedMotion()) {
      setPhase("done");
      return;
    }

    setPhase("playing");
  }, []);

  useLayoutEffect(() => {
    if (phase !== "playing" || !ref.current) {
      return;
    }

    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    const overlay = ref.current;
    const topPanel = overlay.querySelector("[data-panel='top']");
    const bottomPanel = overlay.querySelector("[data-panel='bottom']");
    const mark = overlay.querySelector("[data-panel='mark']");
    const bar = overlay.querySelector("[data-panel='bar']");
    const caption = overlay.querySelector("[data-panel='caption']");

    const context = gsap.context(() => {
      const timeline = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => {
          sessionStorage.setItem(INTRO_SEEN_KEY, "1");
          setPhase("done");
          root.style.overflow = previousOverflow;
        },
      });

      timeline
        .set(overlay, { autoAlpha: 1, display: "block" })
        .fromTo(
          mark,
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, duration: 0.45 },
          0,
        )
        .fromTo(
          caption,
          { autoAlpha: 0, y: 8 },
          { autoAlpha: 0.9, y: 0, duration: 0.4 },
          0.12,
        )
        .fromTo(
          bar,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: "left center",
            duration: 1.2,
            ease: "power2.inOut",
          },
          0.2,
        )
        .to([mark, caption], { autoAlpha: 0, y: -10, duration: 0.25 }, 1.75)
        .to(
          topPanel,
          { yPercent: -102, duration: 0.75, ease: "power4.inOut" },
          1.75,
        )
        .to(
          bottomPanel,
          { yPercent: 102, duration: 0.75, ease: "power4.inOut" },
          1.75,
        )
        .set(overlay, { autoAlpha: 0, display: "none" });
    }, overlay);

    return () => {
      context.revert();
      root.style.overflow = previousOverflow;
    };
  }, [phase]);

  if (phase === "done") {
    return null;
  }

  return (
    <div
      ref={ref}
      className="pointer-events-none fixed inset-0 z-[80]"
      aria-hidden
    >
      <div
        data-panel="top"
        className="absolute inset-x-0 top-0 h-1/2 bg-[linear-gradient(140deg,#0f1727,#1d2a3c)]"
      />
      <div
        data-panel="bottom"
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(320deg,#0f1727,#1d2a3c)]"
      />
      <div className="absolute left-1/2 top-1/2 w-72 -translate-x-1/2 -translate-y-1/2 text-center text-white">
        <p
          data-panel="mark"
          className="font-display text-6xl tracking-[0.28em] opacity-0"
        >
          DIFF
        </p>
        <div className="mt-4 h-px w-full bg-white/30">
          <div
            data-panel="bar"
            className="h-full w-full origin-left scale-x-0 bg-white"
          />
        </div>
        <p
          data-panel="caption"
          className="mt-4 text-xs uppercase tracking-[0.22em] text-white/80 opacity-0"
        >
          Loading curated experience
        </p>
      </div>
    </div>
  );
}
