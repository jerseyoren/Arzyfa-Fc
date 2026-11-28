"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "./use-media-query";

const HEADER_HEIGHT = 72;

/**
 * Pinned section whose contents slide sideways as the user scrolls down.
 * - Desktop/tablet: the section stays pinned, and the cards move left.
 * - Phone or "reduce motion" on: a normal horizontal swipe row (snap).
 */
export function HorizontalScroll({
  header,
  children,
  className,
  label,
}: {
  header: ReactNode;
  children: ReactNode;
  className?: string;
  label: string;
}) {
  const enabled = useMediaQuery("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    if (!enabled) {
      section.style.height = "";
      track.style.transform = "";
      return;
    }

    let distance = 0;
    let frame = 0;

    const update = () => {
      const top = section.getBoundingClientRect().top - HEADER_HEIGHT;
      const progress = distance > 0 ? Math.min(1, Math.max(0, -top / distance)) : 0;
      track.style.transform = `translate3d(${(-progress * distance).toFixed(1)}px, 0, 0)`;
    };
    const measure = () => {
      distance = Math.max(0, track.scrollWidth - track.clientWidth);
      section.style.height = `${distance + window.innerHeight - HEADER_HEIGHT}px`;
      update();
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };

    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(track);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      section.style.height = "";
      track.style.transform = "";
    };
  }, [enabled]);

  return (
    <section ref={sectionRef} aria-label={label} className={cn("relative", className)}>
      <div
        className={cn(
          "flex flex-col justify-center gap-12 py-20 sm:py-24",
          enabled && "sticky top-[72px] h-[calc(100svh-72px)] overflow-hidden py-0 sm:py-0",
        )}
      >
        {header}
        <div
          ref={trackRef}
          className={cn(
            "flex gap-4 pl-4 sm:pl-6 lg:pl-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))]",
            enabled ? "will-change-transform" : "snap-x snap-mandatory scroll-pl-4 overflow-x-auto pb-4 [scrollbar-width:thin] sm:scroll-pl-6",
          )}
        >
          {children}
          {/* Space at the end so the last card isn't flush against the edge */}
          <div className="w-4 shrink-0 sm:w-6 lg:w-10" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
