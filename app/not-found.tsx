import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
      <p className="font-mono text-xs font-medium text-ink-muted">404</p>
      <h1 className="font-display text-2xl font-semibold text-ink">
        Page not found
      </h1>
      <p className="text-sm text-ink-secondary">
        The page or hotel you requested could not be found.
      </p>
      <div className="pt-2 flex flex-wrap justify-center gap-2.5">
        <Link
          href="/"
          className="min-h-[44px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-brand-fg text-sm font-medium inline-flex items-center"
        >
          Back to Home
        </Link>
        <Link
          href="/explore"
          className="min-h-[44px] px-4 rounded-lg border border-line-strong bg-surface text-sm font-medium text-ink inline-flex items-center"
        >
          Explore destinations
        </Link>
      </div>
    </div>
  );
}
