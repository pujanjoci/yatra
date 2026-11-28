"use client";

/**
 * Adapted from Watermelon UI — View on Map
 * https://ui.watermelon.sh/components/view-on-map
 *
 * Changes for Yatra:
 * - OpenStreetMap embed (no API key, matches the existing OSM links).
 * - The button morphs into an inline map panel inside the place sheet
 *   instead of a floating square, sized to the content column.
 * - Phosphor icons, Yatra tokens, keyboard-accessible close.
 */

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowSquareOut, MapTrifold, X } from "@phosphor-icons/react";
import type { Coordinates } from "@/lib/types";

const SPRING = { type: "spring", stiffness: 420, damping: 34, mass: 0.8 } as const;

export function ViewOnMap({
  coords,
  label,
}: {
  coords: Coordinates;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const d = 0.006;
  const bbox = [coords.lng - d, coords.lat - d * 0.7, coords.lng + d, coords.lat + d * 0.7]
    .map((n) => n.toFixed(5))
    .join(",");
  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${coords.lat},${coords.lng}`;
  const fullUrl = `https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lng}#map=16/${coords.lat}/${coords.lng}`;

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {!open ? (
        <motion.button
          key="button"
          type="button"
          layoutId={`map-${label}`}
          onClick={() => setOpen(true)}
          transition={SPRING}
          style={{ borderRadius: 8 }}
          className="w-full min-h-[44px] px-3 border border-line-strong bg-surface hover:border-brand text-sm font-medium text-ink inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <MapTrifold size={16} className="text-brand" />
          <span>Show on map</span>
        </motion.button>
      ) : (
        <motion.div
          key="map"
          layoutId={`map-${label}`}
          transition={SPRING}
          style={{ borderRadius: 12 }}
          className="relative w-full aspect-[16/10] overflow-hidden border border-line bg-elevated"
        >
          <motion.iframe
            title={`Map of ${label}`}
            src={embedUrl}
            loading="lazy"
            onLoad={() => setLoaded(true)}
            initial={{ opacity: 0 }}
            animate={{ opacity: loaded ? 1 : 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 h-full w-full border-0"
          />
          {!loaded && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="h-6 w-6 rounded-full border-2 border-line-strong border-t-brand animate-spin" />
            </div>
          )}
          <div className="absolute top-2 right-2 flex items-center gap-1.5">
            <a
              href={fullUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-2.5 rounded-lg bg-surface/95 border border-line text-xs font-medium text-ink inline-flex items-center gap-1 shadow-overlay"
            >
              <span>Open</span>
              <ArrowSquareOut size={12} />
            </a>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setLoaded(false);
              }}
              aria-label="Hide map"
              className="h-9 w-9 rounded-lg bg-surface/95 border border-line text-ink flex items-center justify-center shadow-overlay cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
