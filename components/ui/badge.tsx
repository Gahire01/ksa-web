import * as React from "react";
import { cn } from "@/lib/cn";

type Variant = "default" | "neutral" | "green" | "amber" | "red" | "orange" | "outline";

const variants: Record<Variant, string> = {
  default: "border-transparent bg-navy text-white",
  neutral: "border-line bg-muted text-ink-2",
  green: "border-transparent bg-green-bg text-green",
  amber: "border-transparent bg-amber-bg text-amber",
  red: "border-transparent bg-red-bg text-red",
  orange: "border-transparent bg-accent text-orange-d",
  outline: "border-line bg-transparent text-ink-2",
};

export function Badge({
  className,
  variant = "neutral",
  ...props
}: React.ComponentProps<"span"> & { variant?: Variant }) {
  return (
    <span
      data-slot="badge"
      className={cn(
        "inline-flex w-fit shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium transition-colors [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-3",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
