"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/primitives";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
      <h1 className="font-display text-2xl font-semibold text-ink">
        Something went wrong
      </h1>
      <p className="text-sm text-ink-secondary">
        Reload this section or return to the homepage.
      </p>
      <div className="pt-2 flex flex-wrap justify-center gap-2.5">
        <Button type="button" onClick={() => reset()}>
          Try again
        </Button>
        <Link
          href="/"
          className="min-h-[44px] px-4 rounded-lg border border-line-strong bg-surface text-sm font-medium text-ink inline-flex items-center"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
