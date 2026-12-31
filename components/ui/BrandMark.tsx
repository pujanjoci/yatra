import React, { useId } from "react";
import { cn } from "@/lib/utils";

export function BrandMark({
  size = 24,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const topId = `${uid}-top`;
  const botId = `${uid}-bot`;

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0 text-ink", className)}
    >
      <defs>
        <clipPath id={topId}>
          <path d="M0 0H48V28.2H40.5L32.4 19L25.6 25.1L17.8 16.5L5.2 29H0V0Z" />
        </clipPath>
        <clipPath id={botId}>
          <path d="M0 33.4H6.6L17.8 21.4L25.6 29.8L32.4 23.8L40 32.4H48V48H0V33.4Z" />
        </clipPath>
      </defs>
      <circle
        className="fill-brand"
        clipPath={`url(#${topId})`}
        cx="24"
        cy="24"
        r="20"
      />
      <circle
        clipPath={`url(#${botId})`}
        cx="24"
        cy="24"
        fill="currentColor"
        r="20"
      />
    </svg>
  );
}
