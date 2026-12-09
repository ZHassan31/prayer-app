/**
 * Cached `Intl.DateTimeFormat` instances.
 *
 * Constructing one costs ~40–55 µs; reusing one costs ~0.8 µs. Several call
 * sites here sit on a one-second render path, so they must not build a new
 * formatter per call. Keyed by locale + full option set, so two call sites
 * asking for the same shape share one instance.
 *
 * The cache is deliberately unbounded but small: the options used here are
 * literal objects written in source, so the key space is a handful of entries
 * rather than anything data-driven.
 */

const cache = new Map<string, Intl.DateTimeFormat>();

/** Returns a formatter for these options, creating it at most once. */
export function dateTimeFormat(
  locale: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(options)}`;

  let formatter = cache.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    cache.set(key, formatter);
  }
  return formatter;
}