"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { ensureGsapPlugins, gsap, prefersReducedMotion } from "@/lib/gsap";

type GsapFadeUpProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
};

export function GsapFadeUp({
  children,
  className,
  delay = 0,
}: GsapFadeUpProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!ref.current || prefersReducedMotion()) {
      return;
    }

    ensureGsapPlugins();
    const element = ref.current;

    const context = gsap.context(() => {
      gsap.fromTo(
        element,
        {
          autoAlpha: 0,
          y: 36,
          scale: 0.985,
        },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 1,
          delay,
          ease: "expo.out",
          scrollTrigger: {
            trigger: element,
            start: "top 86%",
            once: true,
          },
        },
      );
    }, element);

    return () => {
      context.revert();
    };
  }, [delay]);

  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}
