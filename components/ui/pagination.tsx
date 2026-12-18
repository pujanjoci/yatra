"use client";

import * as React from "react";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      role="navigation"
      aria-label="Pagination"
      className={cn("flex w-full items-center justify-between gap-4", className)}
      {...props}
    />
  );
}

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex w-full items-center justify-between gap-3", className)}
      {...props}
    />
  );
}

function PaginationPrevious({
  disabled,
  onClick,
  className,
}: {
  disabled?: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={disabled}
      onClick={onClick}
      className={cn("gap-1.5", className)}
    >
      <CaretLeft size={14} />
      <span>Previous</span>
    </Button>
  );
}

function PaginationNext({
  disabled,
  onClick,
  className,
}: {
  disabled?: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={disabled}
      onClick={onClick}
      className={cn("gap-1.5", className)}
    >
      <span>Next</span>
      <CaretRight size={14} />
    </Button>
  );
}

function PaginationStatus({
  page,
  totalPages,
}: {
  page: number;
  totalPages: number;
}) {
  return (
    <span className="text-xs font-medium text-ink-secondary font-mono">
      Page {page} of {Math.max(1, totalPages)}
    </span>
  );
}

export {
  Pagination,
  PaginationContent,
  PaginationPrevious,
  PaginationNext,
  PaginationStatus,
};
