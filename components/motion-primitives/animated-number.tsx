"use client";

/**
 * Adapted from Motion Primitives — AnimatedNumber
 * https://motion-primitives.com/docs/animated-number
 *
 * Changes for Yatra:
 * - Renders a stable motion.span (the original re-created the motion
 *   component on every render).
 * - Accepts a `format` function so prices keep the NPR formatting.
 * - Writes the value straight to the DOM; no React re-render per frame.
 */

import { useEffect } from "react";
import {
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
  type SpringOptions,
} from "motion/react";
import { cn } from "@/lib/utils";

export type AnimatedNumberProps = {
  value: number;
  format?: (n: number) => string;
  className?: string;
  springOptions?: SpringOptions;
};

const defaultFormat = (n: number) => Math.round(n).toLocaleString();

export function AnimatedNumber({
  value,
  format = defaultFormat,
  className,
  springOptions = { bounce: 0, duration: 450 },
}: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion();
  const spring = useSpring(value, springOptions);
  const display = useTransform(spring, (current) =>
    format(Math.round(current))
  );

  useEffect(() => {
    if (reduceMotion) spring.jump(value);
    else spring.set(value);
  }, [spring, value, reduceMotion]);

  return (
    <motion.span className={cn("tabular-nums", className)}>
      {display}
    </motion.span>
  );
}
