"use client";

import React, { useMemo, useState } from "react";
import { ArrowSquareOut, Bed, Compass, MapPin } from "@phosphor-icons/react";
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
      {
        id: "anchor",
        shortTitle: "Hotel / Start",
        label: anchorLabel,
        coords: anchorCoords,
        isAnchor: true,
      },
      ...items.map((it, idx) => ({
        id: it.id,
        shortTitle:
          it.title.length > 16 ? `${it.title.slice(0, 15)}...` : it.title,
        label: `${idx + 1}. ${it.title}`,
        coords: it.coordinates,
        isAnchor: false,
      })),
    ];

    const lats = allPoints.map((p) => p.coords.lat);
    const lngs = allPoints.map((p) => p.coords.lng);
    const minLat = Math.min(...lats) - 0.014;
    const maxLat = Math.max(...lats) + 0.014;
    const minLng = Math.min(...lngs) - 0.018;
    const maxLng = Math.max(...lngs) + 0.018;

    const latSpan = Math.max(0.02, maxLat - minLat);
    const lngSpan = Math.max(0.02, maxLng - minLng);

    return allPoints.map((p, idx) => {
      const x = 48 + ((p.coords.lng - minLng) / lngSpan) * 304;
      const y = 212 - ((p.coords.lat - minLat) / latSpan) * 164;
      return { ...p, x, y, order: idx };
    });
  }, [anchorLabel, anchorCoords, items]);

  const polylinePoints = projected.map((p) => `${p.x},${p.y}`).join(" ");
  const activePoint =
    projected.find((p) => p.id === selectedId) ?? projected[1] ?? projected[0];

  return (
    <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass size={16} weight="duotone" className="text-brand" />
          <h3 className="font-display text-sm font-semibold text-ink">
            Day {dayNumber} route map
          </h3>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-ink inline-block" />
            Start
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-brand inline-block" />
            Stop
          </span>
        </div>
      </div>

      {/* Cartographic Vector Route Canvas */}
      <div className="rounded-lg border border-line bg-canvas overflow-hidden">
        <svg
          viewBox="0 0 400 250"
          role="img"
          aria-label={`Day ${dayNumber} route map in ${cityName}`}
          className="w-full h-56 block"
        >
          <defs>
            <pattern
              id="map-grid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth="0.75"
              />
            </pattern>
          </defs>

          {/* Subtle Coordinate Grid & Topographic Contours */}
          <rect width="400" height="250" fill="url(#map-grid)" />
          <ellipse
            cx="205"
            cy="128"
            rx="145"
            ry="88"
            fill="none"
            stroke="var(--border-subtle)"
            strokeDasharray="3 4"
          />
          <ellipse
            cx="205"
            cy="128"
            rx="92"
            ry="54"
            fill="none"
            stroke="var(--border-subtle)"
            strokeDasharray="3 4"
          />

          {/* North Compass Rose Indicator */}
          <g transform="translate(368, 28)">
            <circle
              r="14"
              fill="var(--bg-surface)"
              stroke="var(--border-strong)"
              strokeWidth="1"
            />
            <polygon points="0,-9 3,0 -3,0" fill="var(--accent)" />
            <polygon points="0,9 3,0 -3,0" fill="var(--text-muted)" />
            <text
              y="-16"
              textAnchor="middle"
              fontSize="8"
              fontWeight="600"
              fill="var(--text-muted)"
              fontFamily="var(--font-jetbrains-mono)"
            >
              N
            </text>
          </g>

          {/* Route Track Halo + Dashed Path */}
          {projected.length > 1 && (
            <>
              <polyline
                points={polylinePoints}
                fill="none"
                stroke="var(--accent)"
                strokeOpacity="0.16"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={polylinePoints}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.25"
                strokeDasharray="5 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Plotted Markers & Callout Pills */}
          {projected.map((pt) => {
            const isSelected = activePoint?.id === pt.id;
            return (
              <g
                key={pt.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                onClick={() => setSelectedId(pt.id)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle
                    r="17"
                    fill="var(--accent)"
                    fillOpacity="0.18"
                  />
                )}
                <circle
                  r={isSelected ? 12 : 10.5}
                  fill={pt.isAnchor ? "var(--text-primary)" : "var(--accent)"}
                  stroke="var(--bg-surface)"
                  strokeWidth="2.25"
                />
                <text
                  textAnchor="middle"
                  dy="3.5"
                  fill="var(--bg-surface)"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="var(--font-jetbrains-mono)"
                >
                  {pt.isAnchor ? "H" : pt.order}
                </text>

                {isSelected && (
                  <g transform="translate(0, -20)">
                    <rect
                      x="-54"
                      y="-14"
                      width="108"
                      height="18"
                      rx="4"
                      fill="var(--bg-surface)"
                      stroke="var(--border-strong)"
                      strokeWidth="1"
                    />
                    <text
                      textAnchor="middle"
                      y="-2"
                      fontSize="9"
                      fontWeight="600"
                      fill="var(--text-primary)"
                    >
                      {pt.shortTitle}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {activePoint && (
        <div className="flex items-center justify-between gap-3 text-xs pt-0.5">
          <span className="inline-flex items-center gap-1.5 font-medium text-ink truncate">
            {activePoint.isAnchor ? (
              <Bed size={14} className="text-brand shrink-0" />
            ) : (
              <MapPin size={14} className="text-brand shrink-0" />
            )}
            <span className="truncate">{activePoint.label}</span>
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
