"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { ensureGsapPlugins, gsap, prefersReducedMotion } from "@/lib/gsap";

type GsapStaggerGridProps = {
  children: React.ReactNode;
  className?: string;
  selector?: string;
};

export function GsapStaggerGrid({
  children,
  className,
  selector = "[data-stagger-item]",
}: GsapStaggerGridProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!ref.current || prefersReducedMotion()) {
      return;
    }

    ensureGsapPlugins();
    const element = ref.current;

    const context = gsap.context(() => {
      const targets = element.querySelectorAll(selector);
      if (!targets.length) {
        return;
      }

      gsap.fromTo(
        targets,
        {
          autoAlpha: 0,
          y: 30,
          scale: 0.985,
        },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.82,
          ease: "expo.out",
          stagger: 0.1,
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
  }, [selector]);

  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}
