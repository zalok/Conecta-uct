"use client";

import { MdCheck } from "react-icons/md";
import { cn } from "@/lib/utils";

interface SettingsSwitchProps {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
}

export function SettingsSwitch({
  checked,
  disabled = false,
  onChange,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
}: SettingsSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex min-h-11 min-w-14 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-8 w-14 items-center rounded-full border-2 p-0.5 transition-colors motion-reduce:transition-none",
          checked
            ? "border-uct-primary bg-uct-primary"
            : "border-uct-text-secondary bg-uct-bg",
        )}
      >
        <span
          className={cn(
            "flex size-6 items-center justify-center rounded-full transition-transform motion-reduce:transition-none",
            checked
              ? "translate-x-6 bg-uct-card text-uct-primary-text"
              : "translate-x-0 bg-uct-text-secondary text-uct-card",
          )}
        >
          {checked && <MdCheck className="size-4" />}
        </span>
      </span>
    </button>
  );
}
