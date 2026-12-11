"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** The frame stays still for hit testing. Only its decorative layers move. */
export function DepthScene({
  children,
  className,
  as: Frame,
}: {
  children: ReactNode;
  className: string;
  as: "main" | "header" | "section";
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;
    const media = matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)",
    );
    let request = 0;
    let x = 0;
    let y = 0;
    const render = () => {
      request = 0;
      const bounds = frame.getBoundingClientRect();
      frame.style.setProperty("--depth-x", String(((x - bounds.left) / bounds.width) * 2 - 1));
      frame.style.setProperty("--depth-y", String(((y - bounds.top) / bounds.height) * 2 - 1));
    };
    const track = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      x = event.clientX;
      y = event.clientY;
      if (!request) request = requestAnimationFrame(render);
    };
    const settle = () => {
      cancelAnimationFrame(request);
      request = 0;
      frame.style.removeProperty("--depth-x");
      frame.style.removeProperty("--depth-y");
    };
    const sync = () => {
      settle();
      if (media.matches) frame.addEventListener("pointermove", track, { passive: true });
      else frame.removeEventListener("pointermove", track);
    };
    sync();
    media.addEventListener("change", sync);
    frame.addEventListener("pointerleave", settle);
    frame.addEventListener("pointercancel", settle);
    return () => {
      settle();
      media.removeEventListener("change", sync);
      frame.removeEventListener("pointermove", track);
      frame.removeEventListener("pointerleave", settle);
      frame.removeEventListener("pointercancel", settle);
    };
  }, []);
  return (
    <Frame ref={ref} className={className}>
      {children}
    </Frame>
  );
}
