import Link from "next/link";
import {
  AirplaneInFlight,
  ArrowLeft,
  Bed,
  Bus,
  Compass,
  Mountains,
} from "@phosphor-icons/react/dist/ssr";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const QUICK_ROUTES = [
  {
    href: "/hotels",
    title: "Hotels & Stays",
    description: "Courtyard inns, lakeside resorts, and alpine lodges.",
    icon: Bed,
  },
  {
    href: "/helicopters",
    title: "Helicopter Charters",
    description: "Everest, Annapurna, and Mustang scenic flights.",
    icon: AirplaneInFlight,
  },
  {
    href: "/travel",
    title: "Buses & Flights",
    description: "Intercity tourist buses and domestic air routes.",
    icon: Bus,
  },
  {
    href: "/explore",
    title: "Explore Places",
    description: "Temples, trails, heritage squares, and viewpoints.",
    icon: Mountains,
  },
];

export default function NotFound() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <Card className="p-6 sm:p-10 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <Badge variant="secondary" className="font-mono">
              404
            </Badge>
            <span className="text-xs text-ink-muted">Route unavailable</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-medium text-ink">
            This trail isn&apos;t on our map
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary max-w-xl leading-relaxed">
            The page, listing, or itinerary route you requested may have moved
            or is no longer available. Jump back home or browse verified Nepal
            listings below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/">
            <Button type="button" size="lg">
              <ArrowLeft size={16} />
              <span>Back to home</span>
            </Button>
          </Link>
          <Link href="/listings">
            <Button type="button" variant="outline" size="lg">
              <Compass size={16} />
              <span>Browse all listings</span>
            </Button>
          </Link>
        </div>

        <Separator />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {QUICK_ROUTES.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-lg border border-line bg-canvas p-3.5 hover:border-brand transition-colors flex items-start gap-3"
              >
                <span className="w-9 h-9 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <Icon size={18} weight="duotone" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink group-hover:text-brand transition-colors">
                    {item.title}
                  </p>
                  <p className="text-xs text-ink-secondary mt-0.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
