"use client";

import * as React from "react";
import { Check } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export interface CheckboxProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "onChange" | "type"
  > {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

const Checkbox = React.forwardRef<HTMLButtonElement, CheckboxProps>(
  ({ className, checked = false, onCheckedChange, onClick, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={(e) => {
          onCheckedChange?.(!checked);
          onClick?.(e);
        }}
        className={cn(
          "h-4 w-4 shrink-0 rounded-[4px] border flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
          checked
            ? "border-brand bg-brand text-brand-fg"
            : "border-line-strong bg-surface hover:border-brand",
          className
        )}
        {...props}
      >
        {checked && <Check size={11} weight="bold" />}
      </button>
    );
  }
);
Checkbox.displayName = "Checkbox";

export { Checkbox };
