import * as React from "react";
import { cn } from "@/lib/utils";

export interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "blue" | "gold" | "success" | "danger";
  label?: string;
  children?: React.ReactNode;
}

const variantStyles: Record<NonNullable<ChipProps["variant"]>, string> = {
  default: "bg-uct-border/60 text-uct-base-text",
  blue: "bg-uct-primary-light text-uct-navy dark:text-uct-base-text",
  gold: "bg-uct-accent/20 text-uct-accent-text",
  success: "bg-uct-success-text/15 text-uct-success-text",
  danger: "bg-uct-danger-text/15 text-uct-danger-text",
};

export function Chip({
  variant = "default",
  label,
  children,
  className,
  ...props
}: ChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-tight transition-colors",
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {label ?? children}
    </span>
  );
}
