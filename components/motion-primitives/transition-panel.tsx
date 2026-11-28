"use client";

/**
 * Adapted from Motion Primitives — TransitionPanel
 * https://motion-primitives.com/docs/transition-panel
 *
 * Yatra uses it for booking steps: content slides in the direction of travel
 * (forward → from the right, back → from the left).
 */

import { AnimatePresence, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

export type TransitionPanelProps = {
  children: React.ReactNode[];
  activeIndex: number;
  /** 1 when moving forward, -1 when moving back. */
  direction?: 1 | -1;
  className?: string;
  transition?: Transition;
};

const variants = {
  enter: (dir: number) => ({ x: dir * 28, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir * -28, opacity: 0 }),
};

export function TransitionPanel({
  children,
  activeIndex,
  direction = 1,
  className,
  transition = { duration: 0.24, ease: [0.32, 0.72, 0, 1] },
}: TransitionPanelProps) {
  return (
    <div className={cn("relative overflow-x-clip", className)}>
      <AnimatePresence initial={false} mode="popLayout" custom={direction}>
        <motion.div
          key={activeIndex}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={transition}
        >
          {children[activeIndex]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
