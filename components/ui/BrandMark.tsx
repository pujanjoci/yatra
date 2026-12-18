import React from "react";
import { cn } from "@/lib/utils";

export function BrandMark({
  size = 28,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn(
        "rounded-sm bg-brand text-brand-fg inline-flex items-center justify-center shrink-0",
        className
      )}
    >
      <svg
        width={Math.round(size * 0.68)}
        height={Math.round(size * 0.68)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M3 18.5L9.5 8.5L14 14.5L16.8 11L21 18.5H3Z"
          fill="currentColor"
        />
        <circle cx="17.5" cy="6.5" r="2.2" fill="currentColor" opacity="0.88" />
      </svg>
    </span>
  );
}
