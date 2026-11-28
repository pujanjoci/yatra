"use client";

/**
 * Adapted from Motion Primitives — Disclosure
 * https://motion-primitives.com/docs/disclosure
 *
 * Smooth height reveal for expandable route details and trip days.
 */

import { AnimatePresence, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

const DEFAULT_TRANSITION: Transition = {
  duration: 0.24,
  ease: [0.32, 0.72, 0, 1],
};

export function DisclosureContent({
  open,
  children,
  className,
  transition = DEFAULT_TRANSITION,
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
  transition?: Transition;
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={transition}
          className={cn("overflow-hidden", className)}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
