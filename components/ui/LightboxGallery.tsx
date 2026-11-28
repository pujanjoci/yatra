"use client";

/**
 * Adapted from Kokonut UI — Lightbox Grid (MIT, @dorianbaffier)
 * https://kokonutui.com/docs/components/lightbox-grid
 *
 * Changes for Yatra:
 * - Hero + thumbnail layout that matches the hotel detail page.
 * - Natural image ratio is read from the loaded thumbnail (local photos have
 *   no width/height metadata), falling back to 3:2.
 * - Phosphor icons and Yatra tokens; uses next/image optimisation.
 *
 * Behaviour kept from the original: the thumbnail grows into the full view,
 * swipe left/right to step, drag down (or Esc) to fly back to its slot,
 * arrow keys, focus trap, and reduced-motion fallbacks.
 */

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { CaretLeft, CaretRight, X } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export interface GalleryImage {
  src: string;
  alt: string;
}

interface SizedImage extends GalleryImage {
  width: number;
  height: number;
}

const EASE: [number, number, number, number] = [0.23, 1, 0.32, 1];
const OPEN = { type: "spring", duration: 0.5, bounce: 0.12 } as const;
const CLOSE = { type: "spring", duration: 0.42, bounce: 0.08 } as const;
const SETTLE = { type: "spring", duration: 0.35, bounce: 0.2 } as const;
const MARGIN = 48;
const MARGIN_SMALL = 12;
const CAPTION_ROOM = 56;
const OPEN_RADIUS = 10;
const DISMISS_DISTANCE = 110;
const DISMISS_SPEED = 0.55;
const SWIPE_SPEED = 0.45;
const AXIS_LOCK = 6;

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Frame {
  x: number;
  y: number;
  scale: number;
  clip: string;
}

function fitRect(image: SizedImage): Rect {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = vw < 640 ? MARGIN_SMALL : MARGIN;
  const maxW = vw - margin * 2;
  const maxH = vh - margin * 2 - CAPTION_ROOM;
  const scale = Math.min(maxW / image.width, maxH / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  return {
    left: (vw - width) / 2,
    top: (vh - CAPTION_ROOM - height) / 2,
    width,
    height,
  };
}

const openClip = () => `inset(0px 0px 0px 0px round ${OPEN_RADIUS}px)`;

function thumbFrame(
  open: Rect,
  thumb: DOMRect,
  image: SizedImage,
  radius: number
): Frame {
  const imageRatio = image.width / image.height;
  const thumbRatio = thumb.width / thumb.height;
  const coverWidth =
    imageRatio > thumbRatio ? thumb.height * imageRatio : thumb.width;
  const scale = coverWidth / open.width;
  const insetX = (open.width - thumb.width / scale) / 2;
  const insetY = (open.height - thumb.height / scale) / 2;
  return {
    x: thumb.left + thumb.width / 2 - (open.left + open.width / 2),
    y: thumb.top + thumb.height / 2 - (open.top + open.height / 2),
    scale,
    clip: `inset(${insetY}px ${insetX}px ${insetY}px ${insetX}px round ${
      radius / scale
    }px)`,
  };
}

function isVisible(rect: DOMRect) {
  return (
    rect.bottom > 0 &&
    rect.top < window.innerHeight &&
    rect.right > 0 &&
    rect.left < window.innerWidth
  );
}

function IconButton({
  label,
  onClick,
  className,
  children,
  buttonRef,
  unavailable,
}: {
  label: string;
  onClick: () => void;
  className?: string;
  children: ReactNode;
  buttonRef?: Ref<HTMLButtonElement>;
  unavailable?: boolean;
}) {
  return (
    <button
      aria-disabled={unavailable || undefined}
      aria-label={label}
      className={cn(
        "flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition-[background-color,opacity] duration-150 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white/70 aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:bg-white/10 cursor-pointer",
        className
      )}
      onClick={onClick}
      ref={buttonRef}
      type="button"
    >
      {children}
    </button>
  );
}

interface ViewerProps {
  images: SizedImage[];
  index: number;
  rect: Rect;
  x: MotionValue<number>;
  y: MotionValue<number>;
  scale: MotionValue<number>;
  clip: MotionValue<string>;
  alpha: MotionValue<number>;
  fade: MotionValue<number>;
  settled: boolean;
  onClose: (velocity?: { x: number; y: number }) => void;
  onStep: (direction: 1 | -1) => void;
}

function Viewer({
  images,
  index,
  rect,
  x,
  y,
  scale,
  clip,
  alpha,
  fade,
  settled,
  onClose,
  onStep,
}: ViewerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: number;
    startX: number;
    startY: number;
    axis: "x" | "y" | null;
    samples: { x: number; y: number; t: number }[];
  } | null>(null);
  const backdrop = useTransform(fade, (v) => v * 0.92);
  const image = images[index];
  const hasPrev = index > 0;
  const hasNext = index < images.length - 1;

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!settled || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      axis: null,
      samples: [{ x: event.clientX, y: event.clientY, t: event.timeStamp }],
    };
  };

  const followVertical = (dx: number, dy: number) => {
    const pull = Math.min(Math.abs(dy) / window.innerHeight, 1);
    x.set(dx);
    y.set(dy);
    scale.set(1 - pull * 0.45);
    fade.set(1 - Math.min(Math.abs(dy) / 360, 1) * 0.85);
  };

  const followHorizontal = (dx: number) => {
    const blocked = (dx > 0 && !hasPrev) || (dx < 0 && !hasNext);
    x.set(blocked ? dx * 0.25 : dx);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dx = event.clientX - d.startX;
    const dy = event.clientY - d.startY;
    if (!d.axis) {
      if (Math.hypot(dx, dy) < AXIS_LOCK) return;
      d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    d.samples.push({ x: event.clientX, y: event.clientY, t: event.timeStamp });
    if (d.samples.length > 5) d.samples.shift();
    if (d.axis === "y") followVertical(dx, dy);
    else followHorizontal(dx);
  };

  const releaseVertical = (dy: number, velocity: { x: number; y: number }) => {
    if (
      Math.abs(dy) > DISMISS_DISTANCE ||
      Math.abs(velocity.y) > DISMISS_SPEED
    ) {
      onClose(velocity);
      return;
    }
    animate(x, 0, SETTLE);
    animate(y, 0, SETTLE);
    animate(scale, 1, SETTLE);
    animate(fade, 1, { duration: 0.2, ease: EASE });
  };

  const releaseHorizontal = (dx: number, vx: number) => {
    const far = Math.abs(dx) > rect.width * 0.22 || Math.abs(vx) > SWIPE_SPEED;
    if (far && dx < 0 && hasNext) onStep(1);
    else if (far && dx > 0 && hasPrev) onStep(-1);
    else animate(x, 0, SETTLE);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    const first = d.samples[0];
    const last = d.samples.at(-1) ?? first;
    const dt = Math.max(1, last.t - first.t);
    const velocity = {
      x: (last.x - first.x) / dt,
      y: (last.y - first.y) / dt,
    };
    if (d.axis === "y") releaseVertical(event.clientY - d.startY, velocity);
    else if (d.axis === "x")
      releaseHorizontal(event.clientX - d.startX, velocity.x);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "ArrowRight" && hasNext) {
      onStep(1);
    } else if (event.key === "ArrowLeft" && hasPrev) {
      onStep(-1);
    } else if (event.key === "Tab") {
      const focusable = Array.from(
        dialogRef.current?.querySelectorAll<HTMLButtonElement>(
          "button:not(:disabled)"
        ) ?? []
      );
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  };

  return (
    <div
      aria-label={image.alt}
      aria-modal="true"
      className="fixed inset-0 z-[100]"
      onKeyDown={handleKeyDown}
      ref={dialogRef}
      role="dialog"
    >
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-black"
        onClick={() => onClose()}
        style={{ opacity: backdrop }}
      />

      <motion.div
        className="absolute cursor-grab touch-none select-none overflow-hidden active:cursor-grabbing"
        onLostPointerCapture={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        style={{
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          x,
          y,
          scale,
          clipPath: clip,
          opacity: alpha,
          willChange: "transform, clip-path",
        }}
      >
        <Image
          alt={image.alt}
          className="pointer-events-none object-cover"
          draggable={false}
          fill
          sizes="100vw"
          src={image.src}
        />
      </motion.div>

      <motion.div
        className="pointer-events-none absolute inset-0"
        style={{ opacity: fade }}
      >
        <div className="pointer-events-auto absolute top-3 right-3 flex items-center gap-3 sm:top-4 sm:right-4">
          <span className="font-mono text-xs text-white/70">
            {index + 1} / {images.length}
          </span>
          <IconButton
            buttonRef={closeRef}
            label="Close photo"
            onClick={() => onClose()}
          >
            <X size={18} />
          </IconButton>
        </div>
        <IconButton
          className="pointer-events-auto absolute top-1/2 left-4 hidden -translate-y-1/2 sm:flex"
          label="Previous photo"
          onClick={() => hasPrev && onStep(-1)}
          unavailable={!hasPrev}
        >
          <CaretLeft size={18} />
        </IconButton>
        <IconButton
          className="pointer-events-auto absolute top-1/2 right-4 hidden -translate-y-1/2 sm:flex"
          label="Next photo"
          onClick={() => hasNext && onStep(1)}
          unavailable={!hasNext}
        >
          <CaretRight size={18} />
        </IconButton>
        <p
          className="absolute inset-x-4 text-center text-sm text-white/80"
          style={{ top: rect.top + rect.height + 18 }}
        >
          {image.alt}
        </p>
      </motion.div>
    </div>
  );
}

const FALLBACK_W = 1500;
const FALLBACK_H = 1000;
const DESKTOP_TILES = 4;

export function LightboxGallery({
  images,
  priority = false,
}: {
  images: GalleryImage[];
  priority?: boolean;
}) {
  const [sizes, setSizes] = useState<Record<string, [number, number]>>({});
  const [active, setActive] = useState<number | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [settled, setSettled] = useState(false);
  const [closing, setClosing] = useState(false);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const closeTimer = useRef(0);
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const clip = useMotionValue(openClip());
  const alpha = useMotionValue(1);
  const fade = useMotionValue(0);

  const sized: SizedImage[] = images.map((img) => {
    const s = sizes[img.src];
    return { ...img, width: s?.[0] ?? FALLBACK_W, height: s?.[1] ?? FALLBACK_H };
  });

  const rememberSize = (src: string, el: HTMLImageElement) => {
    if (!el.naturalWidth || sizes[src]) return;
    setSizes((prev) => ({ ...prev, [src]: [el.naturalWidth, el.naturalHeight] }));
  };

  const frameFor = useCallback(
    (index: number, open: Rect): Frame | null => {
      const thumb = thumbs.current[index];
      if (!thumb) return null;
      const box = thumb.getBoundingClientRect();
      if (!isVisible(box) || box.width === 0) return null;
      const radius =
        Number.parseFloat(getComputedStyle(thumb).borderTopLeftRadius) || 0;
      return thumbFrame(open, box, sized[index], radius);
    },
    [sized]
  );

  const open = (index: number) => {
    const target = fitRect(sized[index]);
    const from = frameFor(index, target);
    setActive(index);
    setRect(target);
    setClosing(false);
    setSettled(false);
    alpha.set(1);
    if (!from || reduceMotion) {
      x.set(0);
      y.set(0);
      scale.set(1);
      clip.set(openClip());
      fade.set(0);
      alpha.set(0);
      animate(alpha, 1, { duration: 0.18 });
      animate(fade, 1, { duration: 0.18 }).then(() => setSettled(true));
      return;
    }
    x.set(from.x);
    y.set(from.y);
    scale.set(from.scale);
    clip.set(from.clip);
    fade.set(0);
    animate(x, 0, OPEN);
    animate(y, 0, OPEN);
    animate(scale, 1, OPEN);
    animate(clip, openClip(), OPEN);
    animate(fade, 1, { duration: 0.3, ease: EASE }).then(() =>
      setSettled(true)
    );
  };

  const close = (velocity?: { x: number; y: number }) => {
    if (active === null || !rect || closing) return;
    setClosing(true);
    const index = active;
    const to = frameFor(index, rect);
    const finish = () => {
      setActive(null);
      setRect(null);
      setClosing(false);
      thumbs.current[index]?.focus({ preventScroll: true });
    };
    if (!to || reduceMotion) {
      animate(alpha, 0, { duration: 0.16 });
      animate(fade, 0, { duration: 0.16 }).then(finish);
      return;
    }
    const vx = (velocity?.x ?? 0) * 1000;
    const vy = (velocity?.y ?? 0) * 1000;
    animate(x, to.x, { ...CLOSE, velocity: vx });
    animate(y, to.y, { ...CLOSE, velocity: vy });
    animate(scale, to.scale, CLOSE);
    animate(clip, to.clip, CLOSE);
    animate(fade, 0, { duration: 0.28, ease: EASE });
    closeTimer.current = window.setTimeout(finish, 420);
  };

  const step = (direction: 1 | -1) => {
    if (active === null || closing) return;
    const next = active + direction;
    if (next < 0 || next >= sized.length) return;
    setActive(next);
    setRect(fitRect(sized[next]));
    y.set(0);
    scale.set(1);
    clip.set(openClip());
    fade.set(1);
    if (reduceMotion) {
      x.set(0);
      alpha.set(1);
      return;
    }
    x.set(direction * 72);
    alpha.set(0);
    animate(x, 0, { duration: 0.32, ease: EASE });
    animate(alpha, 1, { duration: 0.22, ease: EASE });
  };

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const activeImage = active === null ? null : sized[active];
  useEffect(() => {
    if (!activeImage) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const onResize = () => setRect(fitRect(activeImage));
    window.addEventListener("resize", onResize);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("resize", onResize);
    };
  }, [activeImage]);

  const hiddenCount = Math.max(0, images.length - 1 - DESKTOP_TILES);

  return (
    <>
      <ul className="grid grid-cols-4 sm:grid-rows-2 gap-2 sm:h-96">
        {images.map((image, index) => {
          const isHero = index === 0;
          const isLastTile = index === DESKTOP_TILES;
          const desktopHidden = index > DESKTOP_TILES;
          return (
            <li
              key={image.src}
              className={cn(
                isHero
                  ? "col-span-4 sm:col-span-2 sm:row-span-2 h-60 sm:h-auto"
                  : "h-16 sm:h-auto",
                !isHero && index > 4 && "hidden",
                desktopHidden && "sm:hidden"
              )}
            >
              <button
                type="button"
                aria-label={`Open photo ${index + 1} of ${images.length}: ${image.alt}`}
                className={cn(
                  "group relative block h-full w-full overflow-hidden bg-elevated cursor-zoom-in",
                  isHero ? "rounded-xl" : "rounded-lg"
                )}
                onClick={() => open(index)}
                ref={(node) => {
                  thumbs.current[index] = node;
                }}
                style={{ opacity: active === index ? 0 : 1 }}
              >
                <Image
                  alt=""
                  className="object-cover transition-[filter] duration-200 group-hover:brightness-95"
                  draggable={false}
                  fill
                  priority={priority && isHero}
                  sizes={
                    isHero
                      ? "(max-width: 640px) 100vw, 576px"
                      : "(max-width: 640px) 25vw, 288px"
                  }
                  src={image.src}
                  onLoad={(e) => rememberSize(image.src, e.currentTarget)}
                />
                {isLastTile && hiddenCount > 0 && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-xs sm:text-sm font-medium text-white">
                    +{hiddenCount}
                    <span className="hidden sm:inline">&nbsp;photos</span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {active !== null && rect
        ? createPortal(
            <Viewer
              alpha={alpha}
              clip={clip}
              fade={fade}
              images={sized}
              index={active}
              onClose={close}
              onStep={step}
              rect={rect}
              scale={scale}
              settled={settled && !closing}
              x={x}
              y={y}
            />,
            document.body
          )
        : null}
    </>
  );
}
