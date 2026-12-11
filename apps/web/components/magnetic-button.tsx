"use client";

import type { ComponentProps, PointerEvent } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "~/components/ui/button";
import { cn } from "~/lib/utils";

function pull(event: PointerEvent<HTMLElement>) {
  if (
    event.pointerType !== "mouse" ||
    !matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches
  )
    return;
  const button = event.currentTarget;
  const rect = button.getBoundingClientRect();
  button.style.setProperty("--pull-x", ((event.clientX - rect.left) / rect.width) * 8 - 4 + "px");
  button.style.setProperty("--pull-y", ((event.clientY - rect.top) / rect.height) * 5 - 2.5 + "px");
}

function release(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--pull-x");
  event.currentTarget.style.removeProperty("--pull-y");
}

export function MagneticButton({
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, "asChild">) {
  return (
    <Button
      {...props}
      className={cn("city-magnetic", className)}
      onPointerMove={pull}
      onPointerLeave={release}
    >
      <span className="city-pull">{children}</span>
    </Button>
  );
}

export function MagneticLink({ className, children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className={cn(buttonVariants(), "city-magnetic", className)}
      data-variant="default"
      onPointerMove={pull}
      onPointerLeave={release}
    >
      <span className="city-pull">{children}</span>
    </Link>
  );
}
