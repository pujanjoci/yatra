"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowSquareOut,
  Bicycle,
  Bus,
  CarProfile,
  Footprints,
  PersonSimpleWalk,
} from "@phosphor-icons/react";
import { CITIES } from "@/lib/data/cities";
import { getPlacesByCity } from "@/lib/data/destinations";
import { SITE_CONFIG } from "@/lib/config/site";
import {
  estimateLocalTransit,
  formatNpr,
} from "@/lib/services/travelService";
import type { CityId, Coordinates, HotelBookingRecord } from "@/lib/types";
import {
  DemoNote,
  FormField,
  fieldInputClass,
} from "@/components/ui/primitives";

interface TransitPointOption {
  id: string;
  label: string;
  coords: Coordinates;
}

export function LocalTransitWidget({
  city,
  bookedHotel,
}: {
  city: CityId;
  bookedHotel?: HotelBookingRecord;
}) {
  const cityInfo = CITIES[city];
  const places = useMemo(() => getPlacesByCity(city), [city]);

  const pointOptions: TransitPointOption[] = useMemo(() => {
    const opts: TransitPointOption[] = [];
    if (bookedHotel) {
      opts.push({
        id: `hotel-${bookedHotel.id}`,
        label: `${bookedHotel.hotelName} (${bookedHotel.neighborhood})`,
        coords: bookedHotel.coordinates,
      });
    }
    opts.push({
      id: `hub-${city}`,
      label: cityInfo.popularHubs[0],
      coords: cityInfo.coordinates,
    });
    for (const p of places) {
      opts.push({
        id: p.id,
        label: `${p.name} (${p.neighborhood})`,
        coords: p.coordinates,
      });
    }
    return opts;
  }, [bookedHotel, city, cityInfo, places]);

  const [fromId, setFromId] = useState<string>(pointOptions[0]?.id ?? "");
  const [toId, setToId] = useState<string>(
    pointOptions[1]?.id ?? pointOptions[0]?.id ?? ""
  );

  const fromPoint =
    pointOptions.find((p) => p.id === fromId) ?? pointOptions[0];
  const toPoint =
    pointOptions.find((p) => p.id === toId) ??
    pointOptions[1] ??
    pointOptions[0];

  const estimates = useMemo(() => {
    if (!fromPoint || !toPoint) return [];
    return estimateLocalTransit(city, fromPoint.coords, toPoint.coords);
  }, [city, fromPoint, toPoint]);

  const getModeIcon = (mode: string) => {
    if (mode === "ride-share-bike") return Bicycle;
    if (mode === "ride-share-car" || mode === "metered-taxi")
      return CarProfile;
    if (mode === "local-bus") return Bus;
    if (mode === "walking") return PersonSimpleWalk;
    return Footprints;
  };

  return (
    <section id="local-transit" className="space-y-4">
      <h2 className="font-display text-lg font-semibold text-ink">
        Local transport
      </h2>

      <div className="p-4 rounded-xl border border-line bg-surface space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField id="trn-from" label="From">
            <select
              id="trn-from"
              value={fromPoint?.id ?? ""}
              onChange={(e) => setFromId(e.target.value)}
              className={fieldInputClass}
            >
              {pointOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="trn-to" label="To">
            <select
              id="trn-to"
              value={toPoint?.id ?? ""}
              onChange={(e) => setToId(e.target.value)}
              className={fieldInputClass}
            >
              {pointOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="rounded-lg border border-line divide-y divide-line">
          {estimates.map((est) => {
            const Icon = getModeIcon(est.mode);
            return (
              <div
                key={est.id}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
              >
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0 mt-0.5">
                    <Icon size={18} weight="duotone" />
                  </span>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-ink">
                        {est.providerName}
                      </span>
                      <span className="text-xs text-ink-muted">
                        ({est.vehicleLabel})
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary">
                      {est.availabilityNote}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="sm:text-right">
                    <span className="font-mono font-semibold text-ink block">
                      {est.estimatedFareMinNpr === 0
                        ? "Free"
                        : `${formatNpr(est.estimatedFareMinNpr)} - ${formatNpr(est.estimatedFareMaxNpr)}`}
                    </span>
                    <span className="font-mono text-xs text-ink-muted">
                      {est.distanceKm} km · ~{est.estimatedMinutes} min
                    </span>
                  </div>

                  {est.externalUrl && (
                    <a
                      href={est.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] px-3 rounded-lg border border-line-strong bg-surface hover:border-brand text-xs font-medium text-brand inline-flex items-center gap-1"
                    >
                      <span>Website</span>
                      <ArrowSquareOut size={12} />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <DemoNote text={SITE_CONFIG.transitNote} />
      </div>
    </section>
  );
}
