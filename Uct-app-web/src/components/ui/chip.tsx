import * as React from "react";
import { cn } from "@/lib/utils";

export interface ChipProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "blue" | "gold" | "success" | "danger";
  label?: string;
  children?: React.ReactNode;
}

const variantStyles: Record<NonNullable<ChipProps["variant"]>, string> = {
  default: "bg-uct-border/60 text-uct-base-text",
  blue: "bg-uct-primary-light text-uct-primary",
  gold: "bg-uct-accent/20 text-uct-accent-text",
  success: "bg-green-500/15 text-uct-success-text",
  danger: "bg-red-500/15 text-uct-danger-text",
};

export function Chip({
  variant = "default",
  label,
  children,
  className,
  ...props
}: ChipProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-tight transition-colors",
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {label ?? children}
    </div>
  );
}
