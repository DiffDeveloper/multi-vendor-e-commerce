"use client";

/* eslint-disable @next/next/no-img-element */

import { useLayoutEffect, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { ensureGsapPlugins, gsap, prefersReducedMotion } from "@/lib/gsap";
import { createPlaceholderImage } from "@/lib/storefront-media";

const frames = [
  {
    id: "scene-01",
    title: "Look 01: Quiet Tailoring",
    caption:
      "Soft structure, long lines, and clean movement designed for everyday rituals.",
    image: createPlaceholderImage("Quiet Tailoring", 5101),
  },
  {
    id: "scene-02",
    title: "Look 02: Utility Rhythm",
    caption:
      "Functional layers that carry from weekday meetings to late-night streets.",
    image: createPlaceholderImage("Utility Rhythm", 5102),
  },
  {
    id: "scene-03",
    title: "Look 03: Transit Capsule",
    caption:
      "Compact pieces with premium texture and resilient, travel-ready construction.",
    image: createPlaceholderImage("Transit Capsule", 5103),
  },
];

export function HomeEditorialScrollScene() {
  const ref = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!ref.current || prefersReducedMotion()) {
      return;
    }

    ensureGsapPlugins();
    const element = ref.current;
    const panels = Array.from(
      element.querySelectorAll<HTMLElement>("[data-scene-panel]"),
    );

    if (panels.length === 0) {
      return;
    }

    const context = gsap.context(() => {
      for (const panel of panels) {
        const image = panel.querySelector<HTMLElement>("[data-scene-image]");
        const shade = panel.querySelector<HTMLElement>("[data-scene-shade]");

        gsap.fromTo(
          panel,
          {
            y: 80,
            scale: 0.95,
            clipPath: "inset(16% 0 0 0 round 2rem)",
          },
          {
            y: 0,
            scale: 1,
            clipPath: "inset(0% 0 0 0 round 2rem)",
            ease: "expo.out",
            scrollTrigger: {
              trigger: panel,
              start: "top 90%",
              end: "top 36%",
              scrub: 1,
            },
          },
        );

        if (image) {
          gsap.fromTo(
            image,
            { scale: 1.1, yPercent: -6 },
            {
              scale: 1,
              yPercent: 4,
              ease: "none",
              scrollTrigger: {
                trigger: panel,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.9,
              },
            },
          );
        }

        if (shade) {
          gsap.fromTo(
            shade,
            { opacity: 0.68 },
            {
              opacity: 0.38,
              ease: "none",
              scrollTrigger: {
                trigger: panel,
                start: "top 80%",
                end: "bottom 35%",
                scrub: 0.9,
              },
            },
          );
        }
      }
    }, element);

    return () => {
      context.revert();
    };
  }, []);

  return (
    <section ref={ref} className="space-y-8 md:space-y-10">
      {frames.map((frame, index) => (
        <div key={frame.id} className="relative md:min-h-[82vh]">
          <article
            data-scene-panel
            className="glass-panel relative h-[58vh] min-h-[380px] overflow-hidden rounded-[1.9rem] will-change-transform md:sticky md:top-24 md:h-[66vh]"
            style={{ zIndex: frames.length - index }}
          >
            <img
              data-scene-image
              src={frame.image}
              alt={frame.title}
              className="h-full w-full object-cover"
            />
            <div
              data-scene-shade
              className="absolute inset-0 bg-gradient-to-r from-black/74 via-black/32 to-transparent"
            />
            <div className="absolute left-0 top-0 max-w-xl space-y-4 p-6 text-white md:p-10">
              <Badge
                variant="outline"
                className="border-white/45 bg-white/14 text-white"
              >
                Scroll Scene {String(index + 1).padStart(2, "0")}
              </Badge>
              <h2 className="font-display text-5xl leading-[0.92] tracking-tight md:text-6xl">
                {frame.title}
              </h2>
              <p className="text-sm text-white/82 md:text-base">
                {frame.caption}
              </p>
            </div>
          </article>
        </div>
      ))}
    </section>
  );
}
