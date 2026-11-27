"use client";

import React, { useMemo, useState } from "react";
import { ArrowSquareOut } from "@phosphor-icons/react";
import type { Coordinates, ItineraryItem } from "@/lib/types";

export function ItineraryMap({
  cityName,
  anchorLabel,
  anchorCoords,
  items,
  dayNumber,
}: {
  cityName: string;
  anchorLabel: string;
  anchorCoords: Coordinates;
  items: ItineraryItem[];
  dayNumber: number;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const projected = useMemo(() => {
    const allPoints = [
      { id: "anchor", label: anchorLabel, coords: anchorCoords, isAnchor: true },
      ...items.map((it, idx) => ({
        id: it.id,
        label: `${idx + 1}. ${it.title}`,
        coords: it.coordinates,
        isAnchor: false,
      })),
    ];

    const lats = allPoints.map((p) => p.coords.lat);
    const lngs = allPoints.map((p) => p.coords.lng);
    const minLat = Math.min(...lats) - 0.012;
    const maxLat = Math.max(...lats) + 0.012;
    const minLng = Math.min(...lngs) - 0.015;
    const maxLng = Math.max(...lngs) + 0.015;

    const latSpan = Math.max(0.02, maxLat - minLat);
    const lngSpan = Math.max(0.02, maxLng - minLng);

    return allPoints.map((p, idx) => {
      const x = 45 + ((p.coords.lng - minLng) / lngSpan) * 310;
      const y = 215 - ((p.coords.lat - minLat) / latSpan) * 170;
      return { ...p, x, y, order: idx };
    });
  }, [anchorLabel, anchorCoords, items]);

  const polylinePoints = projected.map((p) => `${p.x},${p.y}`).join(" ");
  const activePoint =
    projected.find((p) => p.id === selectedId) ?? projected[1] ?? projected[0];

  return (
    <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">
          Day {dayNumber} map
        </h3>
        <span className="text-xs text-ink-muted">{cityName}</span>
      </div>

      <div className="rounded-lg border border-line bg-canvas overflow-hidden">
        <svg
          viewBox="0 0 400 240"
          role="img"
          aria-label={`Day ${dayNumber} route map`}
          className="w-full h-52 block"
        >
          {projected.length > 1 && (
            <polyline
              points={polylinePoints}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
          )}

          {projected.map((pt) => {
            const isSelected = activePoint?.id === pt.id;
            return (
              <g
                key={pt.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                onClick={() => setSelectedId(pt.id)}
                className="cursor-pointer"
              >
                <circle
                  r={isSelected ? 12 : 10}
                  fill={pt.isAnchor ? "var(--text-primary)" : "var(--accent)"}
                  stroke="var(--bg-surface)"
                  strokeWidth="2"
                />
                <text
                  textAnchor="middle"
                  dy="3.5"
                  fill="var(--bg-surface)"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="var(--font-geist-mono)"
                >
                  {pt.isAnchor ? "H" : pt.order}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {activePoint && (
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="font-medium text-ink truncate">
            {activePoint.label}
          </span>
          <a
            href={`https://www.openstreetmap.org/?mlat=${activePoint.coords.lat}&mlon=${activePoint.coords.lng}#map=15/${activePoint.coords.lat}/${activePoint.coords.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1 font-medium text-brand hover:underline"
          >
            <span>OpenStreetMap</span>
            <ArrowSquareOut size={12} />
          </a>
        </div>
      )}
    </div>
  );
}
