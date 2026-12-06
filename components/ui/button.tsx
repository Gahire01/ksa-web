import * as React from "react";
import { cn } from "@/lib/cn";

type Variant = "default" | "navy" | "destructive" | "outline" | "secondary" | "ghost" | "link" | "success";
type Size = "default" | "sm" | "lg" | "icon" | "icon-sm" | "icon-lg";

const variants: Record<Variant, string> = {
  default: "bg-orange-strong text-white hover:bg-orange-stronger shadow-sm active:bg-orange-d",
  navy: "bg-navy text-white hover:bg-navy-2 shadow-sm",
  destructive: "bg-red text-white hover:bg-red shadow-sm focus-visible:ring-red",
  outline: "border border-line bg-card text-ink hover:bg-button-hover dark:hover:border-ink-2",
  secondary: "bg-muted text-ink hover:bg-secondary",
  ghost: "bg-transparent text-ink hover:bg-button-hover",
  link: "text-orange-d underline-offset-4 hover:underline",
  success: "bg-green text-white hover:bg-green shadow-sm",
};

const sizes: Record<Size, string> = {
  default: "h-9 px-4 py-2",
  sm: "h-8 rounded-md px-3 text-xs",
  lg: "h-11 rounded-xl px-6 text-[15px]",
  icon: "size-9",
  "icon-sm": "size-8 rounded-md",
  "icon-lg": "size-11 rounded-xl",
};

export function Button({
  className,
  variant = "default",
  size = "default",
  type = "button",
  ...props
}: React.ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return (
    <button
      type={type}
      data-slot="button"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out motion-safe:active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-orange focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
