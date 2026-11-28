"use client";

/**
 * Adapted from Motion Primitives — AnimatedBackground
 * https://motion-primitives.com/docs/animated-background
 *
 * Changes for Yatra:
 * - Fully controlled by `value` so route / state changes move the indicator.
 * - Preserves each child's own onClick instead of replacing it.
 */

import {
  Children,
  cloneElement,
  isValidElement,
  useId,
  type ReactElement,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

type ChildProps = {
  "data-id": string;
  className?: string;
  children?: ReactNode;
  onClick?: (e: React.MouseEvent) => void;
};

export type AnimatedBackgroundProps = {
  children: ReactElement<ChildProps> | ReactElement<ChildProps>[];
  /** Id of the active child, or null for none. */
  value: string | null;
  onValueChange?: (id: string) => void;
  /** Classes for the moving indicator (positioned absolute inset-0). */
  className?: string;
  transition?: Transition;
};

const DEFAULT_TRANSITION: Transition = {
  type: "spring",
  bounce: 0.15,
  duration: 0.35,
};

export function AnimatedBackground({
  children,
  value,
  onValueChange,
  className,
  transition = DEFAULT_TRANSITION,
}: AnimatedBackgroundProps) {
  const uniqueId = useId();

  return Children.map(children, (child) => {
    if (!isValidElement<ChildProps>(child)) return child;
    const id = child.props["data-id"];
    const active = value === id;

    return cloneElement(
      child,
      {
        className: cn("relative", child.props.className),
        "data-checked": active ? "true" : "false",
        onClick: (e: React.MouseEvent) => {
          child.props.onClick?.(e);
          onValueChange?.(id);
        },
      } as Partial<ChildProps>,
      <>
        <AnimatePresence initial={false}>
          {active && (
            <motion.span
              aria-hidden="true"
              layoutId={`background-${uniqueId}`}
              className={cn("absolute inset-0", className)}
              transition={transition}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
          )}
        </AnimatePresence>
        <span className="relative z-10 inline-flex items-center gap-[inherit]">
          {child.props.children}
        </span>
      </>
    );
  });
}
