const UNITS: Array<{ limit: number; divisor: number; unit: Intl.RelativeTimeFormatUnit }> = [
  { limit: 60, divisor: 1, unit: 'second' },
  { limit: 3600, divisor: 60, unit: 'minute' },
  { limit: 86_400, divisor: 3600, unit: 'hour' },
  { limit: 2_592_000, divisor: 86_400, unit: 'day' },
  { limit: 31_536_000, divisor: 2_592_000, unit: 'month' },
];

const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' });

/** Formats an ISO timestamp as "2m ago", "15m ago", "1h ago", etc. */
export function formatRelativeTime(isoTimestamp: string): string {
  const diffSeconds = Math.round((Date.now() - new Date(isoTimestamp).getTime()) / 1000);

  if (diffSeconds < 5) {
    return 'just now';
  }

  const unitConfig = UNITS.find((u) => diffSeconds < u.limit) ?? UNITS[UNITS.length - 1];
  const value = Math.round(diffSeconds / unitConfig.divisor);

  return formatter.format(-value, unitConfig.unit);
}
