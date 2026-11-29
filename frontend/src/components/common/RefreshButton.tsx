import { RefreshCw } from 'lucide-react';

interface RefreshButtonProps {
  isValidating: boolean;
  lastUpdated?: number | null;
  onRefresh?: () => void;
}

/**
 * Tactile refresh action button displaying the latest sync timestamp.
 */
export function RefreshButton({ isValidating, lastUpdated, onRefresh }: RefreshButtonProps) {
  const formattedTime = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  const ariaLabel = isValidating
    ? 'Refreshing telemetry data'
    : formattedTime
      ? `Refresh telemetry data, last updated at ${formattedTime}`
      : 'Refresh telemetry data';

  return (
    <button
      type="button"
      onClick={onRefresh}
      disabled={isValidating || !onRefresh}
      aria-label={ariaLabel}
      aria-busy={isValidating}
      title={isValidating ? 'Refreshing telemetry data...' : 'Refresh telemetry data'}
      className={`group inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap font-mono text-xs rounded-md border px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-[38px] transition-colors hit-slop-44 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-mint/70 focus-visible:ring-offset-1 focus-visible:ring-offset-background ${
        isValidating
          ? 'bg-accent-blue/10 border-accent-blue/40 text-accent-blue cursor-not-allowed'
          : 'bg-surface-alt border-border text-brand-primary hover:bg-white/[0.06] hover:border-brand-secondary/60 active:bg-white/[0.1] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
      }`}
    >
      <RefreshCw
        size={13}
        aria-hidden="true"
        className={`shrink-0 ${
          isValidating
            ? 'animate-spin text-accent-blue'
            : 'text-accent-mint transition-transform duration-200 group-hover:rotate-45'
        }`}
      />
      <span className="font-medium tracking-wide uppercase text-[11px]">
        {isValidating ? 'Refreshing' : 'Refresh'}
      </span>
      {!isValidating && formattedTime && (
        <>
          <span aria-hidden="true" className="h-3.5 w-px bg-border shrink-0" />
          <span className="text-[11px] text-brand-secondary tabular-nums">
            {formattedTime}
          </span>
        </>
      )}
    </button>
  );
}
