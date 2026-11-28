"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import { WarningCircle, X } from "@phosphor-icons/react";
import { SITE_CONFIG } from "@/lib/config/site";

/* ---------------- BUTTON ---------------- */

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "md" | "lg" | "sm";
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  children,
  ...props
}: ButtonProps) {
  const sizeCls =
    size === "lg"
      ? "min-h-[48px] px-5 text-sm"
      : size === "sm"
        ? "min-h-[40px] px-3 text-xs"
        : "min-h-[44px] px-4 text-sm";

  const variantCls =
    variant === "primary"
      ? "bg-brand hover:bg-brand-hover text-brand-fg"
      : variant === "secondary"
        ? "bg-brand-soft hover:bg-brand hover:text-brand-fg text-brand"
        : variant === "outline"
          ? "border border-line-strong bg-surface hover:border-brand text-ink"
          : "bg-transparent hover:bg-elevated text-ink-secondary hover:text-ink";

  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap cursor-pointer ${sizeCls} ${variantCls} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/* ---------------- LABELED FORM CONTROLS ---------------- */

export function FormField({
  id,
  label,
  hint,
  error,
  children,
  className = "",
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label
        htmlFor={id}
        className="text-xs font-medium text-ink-secondary leading-snug"
      >
        {label}
      </label>
      {children}
      {hint && !error && (
        <span className="text-xs text-ink-muted">{hint}</span>
      )}
      {error && (
        <span
          role="alert"
          className="text-xs font-medium text-red-600 dark:text-red-400 inline-flex items-center gap-1"
        >
          <WarningCircle size={13} weight="fill" />
          {error}
        </span>
      )}
    </div>
  );
}

export const fieldInputClass =
  "w-full min-h-[44px] px-3 rounded-lg border border-line-strong bg-surface text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-brand/60 focus:border-brand focus:outline-none";

/* ---------------- FILTER CHIP ---------------- */

export function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium shrink-0 border transition-colors cursor-pointer ${
        active
          ? "border-brand bg-brand text-brand-fg"
          : "border-line-strong bg-surface text-ink-secondary hover:text-ink hover:border-ink-muted"
      }`}
    >
      {children}
    </button>
  );
}

/* ---------------- STEP PROGRESS INDICATOR ---------------- */

export function StepProgress({
  steps,
  currentStep,
}: {
  steps: string[];
  currentStep: number;
}) {
  return (
    <ol
      aria-label="Booking progress"
      className="grid grid-cols-3 gap-2 pb-3 border-b border-line"
    >
      {steps.map((label, idx) => {
        const done = idx < currentStep;
        const active = idx === currentStep;
        return (
          <li key={label} className="flex flex-col gap-1">
            <div className="h-1 rounded-xs bg-elevated overflow-hidden">
              <div
                className={`h-full bg-brand origin-left transition-transform duration-300 ease-out ${
                  done || active ? "scale-x-100" : "scale-x-0"
                }`}
              />
            </div>
            <span
              className={`text-xs font-medium truncate ${
                active
                  ? "text-brand font-semibold"
                  : done
                    ? "text-ink"
                    : "text-ink-muted"
              }`}
            >
              {idx + 1}. {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------- SUBTLE DEMO NOTE ---------------- */

export function DemoNote({ text }: { text?: string }) {
  return (
    <p className="text-xs text-ink-muted leading-relaxed">
      {text ?? SITE_CONFIG.demoNote}
    </p>
  );
}

/* ---------------- PLAIN EMPTY STATE ---------------- */

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-8 text-center space-y-2.5">
      <p className="text-sm font-semibold text-ink">{title}</p>
      {description && (
        <p className="text-sm text-ink-secondary max-w-md mx-auto">
          {description}
        </p>
      )}
      {action && <div className="pt-2 flex justify-center">{action}</div>}
    </div>
  );
}

/* ---------------- MOBILE BOTTOM SHEET / DESKTOP MODAL ---------------- */

export function BottomSheetModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = "max-w-2xl",
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const isDesktop = useIsDesktop();
  const dragControls = useDragControls();

  // Mobile: a sheet that rises from the bottom edge and can be dragged down.
  // Desktop: a centred dialog with a short fade and lift.
  const panelMotion = isDesktop
    ? {
        initial: { opacity: 0, y: 12, scale: 0.985 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 8, scale: 0.985 },
        transition: { duration: 0.2, ease: [0.32, 0.72, 0, 1] as const },
      }
    : {
        initial: { y: "100%" },
        animate: { y: 0 },
        exit: { y: "100%" },
        transition: { type: "spring" as const, bounce: 0, duration: 0.38 },
      };

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            aria-hidden="true"
            onClick={onClose}
            className="fixed inset-0 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <motion.div
            {...panelMotion}
            drag={isDesktop ? false : "y"}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) onClose();
            }}
            className={`relative z-10 w-full ${maxWidthClass} max-h-[92dvh] flex flex-col rounded-t-xl sm:rounded-xl border border-line bg-surface shadow-overlay overflow-hidden`}
          >
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="sm:hidden pt-2 pb-1 flex justify-center bg-surface touch-none cursor-grab"
            >
              <span className="w-9 h-1 rounded-full bg-line-strong" />
            </div>

            <div
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest("button")) return;
                dragControls.start(e);
              }}
              className="px-4 sm:px-6 py-3.5 border-b border-line bg-surface flex items-center justify-between gap-3 shrink-0 touch-none sm:touch-auto"
            >
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-ink truncate">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-xs text-ink-secondary truncate mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-11 h-11 rounded-lg border border-line bg-surface hover:bg-elevated flex items-center justify-center text-ink shrink-0 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
              {children}
            </div>

            {footer && (
              <div className="px-4 sm:px-6 py-3.5 border-t border-line bg-surface pb-[max(0.875rem,env(safe-area-inset-bottom))] shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- VIEWPORT HELPER ---------------- */

const DESKTOP_QUERY = "(min-width: 640px)";

function subscribeDesktop(cb: () => void) {
  const mql = window.matchMedia(DESKTOP_QUERY);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

export function useIsDesktop() {
  return useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true
  );
}
