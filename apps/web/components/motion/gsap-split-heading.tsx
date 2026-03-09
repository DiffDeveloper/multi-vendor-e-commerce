"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { ensureGsapPlugins, gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type GsapSplitHeadingProps = {
  text: string;
  className?: string;
  delay?: number;
};

export function GsapSplitHeading({
  text,
  className,
  delay = 0,
}: GsapSplitHeadingProps) {
  const ref = useRef<HTMLHeadingElement | null>(null);
  const words = useMemo(() => text.split(" "), [text]);

  useLayoutEffect(() => {
    if (!ref.current || prefersReducedMotion()) {
      return;
    }

    ensureGsapPlugins();
    const element = ref.current;

    const context = gsap.context(() => {
      gsap.fromTo(
        "[data-split-word]",
        {
          yPercent: 128,
          rotateX: -22,
          autoAlpha: 0,
          transformOrigin: "top center",
        },
        {
          yPercent: 0,
          rotateX: 0,
          autoAlpha: 1,
          duration: 1,
          delay,
          stagger: 0.065,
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
    <h1 ref={ref} className={cn(className)}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className="mr-[0.18em] inline-block overflow-hidden align-bottom"
        >
          <span data-split-word className="inline-block">
            {word}
          </span>
        </span>
      ))}
    </h1>
  );
}
