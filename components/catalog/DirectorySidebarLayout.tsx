"use client";

import React, { useState } from "react";
import { Faders } from "@phosphor-icons/react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Pagination,
  PaginationContent,
  PaginationNext,
  PaginationPrevious,
  PaginationStatus,
} from "@/components/ui/pagination";
import { BottomSheetModal } from "@/components/ui/primitives";

export type DirectoryVertical =
  | "all"
  | "buses"
  | "helicopters"
  | "hotels"
  | "rentals";

export function DirectorySidebarLayout({
  title,
  subtitle,
  sidebar,
  mobileFilterCount = 0,
  onResetFilters,
  resultCount,
  pagination,
  children,
}: {
  title?: string;
  subtitle?: string;
  sidebar: React.ReactNode;
  mobileFilterCount?: number;
  onResetFilters: () => void;
  resultCount: number;
  pagination?: {
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
  };
  children: React.ReactNode;
}) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5 pb-24 lg:pb-10">
      {title && <h1 className="sr-only">{title}</h1>}
      {subtitle && <p className="sr-only">{subtitle}</p>}

      {/* Sidebar + Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
        <aside className="hidden lg:block lg:sticky lg:top-20">
          <Card className="p-4 space-y-4">
            {sidebar}
            <Button
              type="button"
              variant="outline"
              size="default"
              fullWidth
              onClick={onResetFilters}
            >
              Reset Filters
            </Button>
          </Card>
        </aside>

        <div className="min-w-0 space-y-5">
          {children}

          {pagination && (
            <>
              <Separator />
              <Pagination>
                <PaginationContent>
                  <PaginationPrevious
                    disabled={pagination.page <= 1}
                    onClick={() =>
                      pagination.onPageChange(Math.max(1, pagination.page - 1))
                    }
                  />
                  <PaginationStatus
                    page={pagination.page}
                    totalPages={pagination.totalPages}
                  />
                  <PaginationNext
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() =>
                      pagination.onPageChange(
                        Math.min(pagination.totalPages, pagination.page + 1)
                      )
                    }
                  />
                </PaginationContent>
              </Pagination>
            </>
          )}
        </div>
      </div>

      {/* Mobile Floating Filter Button */}
      <button
        type="button"
        onClick={() => setMobileFiltersOpen(true)}
        aria-label="Open filters"
        className="lg:hidden fixed right-4 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] md:bottom-6 z-40 h-12 px-4 rounded-full bg-brand hover:bg-brand-hover text-brand-fg shadow-float inline-flex items-center gap-2 text-sm font-medium active:scale-[0.97] transition-transform cursor-pointer"
      >
        <Faders size={18} weight="bold" />
        <span>Filters</span>
        {mobileFilterCount > 0 && (
          <span className="min-w-5 h-5 px-1.5 rounded-full bg-brand-fg text-brand font-mono text-[11px] font-semibold inline-flex items-center justify-center">
            {mobileFilterCount}
          </span>
        )}
      </button>

      <BottomSheetModal
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filters"
        footer={
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onResetFilters}
            >
              Reset Filters
            </Button>
            <Button type="button" onClick={() => setMobileFiltersOpen(false)}>
              Show {resultCount} {resultCount === 1 ? "result" : "results"}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">{sidebar}</div>
      </BottomSheetModal>
    </div>
  );
}
