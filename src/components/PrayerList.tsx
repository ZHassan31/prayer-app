import { dateTimeFormat } from '../lib/intl';
import { formatClock } from '../lib/format';
import type { PrayerEntry, Selection } from '../lib/prayer';

interface Props {
  schedule: PrayerEntry[];
  selection: Selection;
  timeZone: string;
  use24Hour: boolean;
  now: Date;
}

/**
 * `YYYY-MM-DD` for an instant in the display timezone.
 *
 * Hoisted to module scope: this runs once per schedule entry per render, and
 * building a formatter inside the component made that a per-row cost.
 */
function civilDayKey(date: Date, timeZone: string): string {
  return dateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function PrayerList({
  schedule,
  selection,
  timeZone,
  use24Hour,
  now,
}: Props) {
  /* Show today's six events (yesterday/tomorrow are only for lookups). */
  const todayKey = civilDayKey(now, timeZone);
  const today = schedule.filter((entry) => civilDayKey(entry.time, timeZone) === todayKey);

  const rows = today.length > 0 ? today : schedule.slice(0, 6);

  return (
    <ul className="prayer-list">
      {rows.map((entry) => {
        const isNext = selection.next?.time.getTime() === entry.time.getTime();
        const isCurrent =
          selection.previous?.time.getTime() === entry.time.getTime();
        const isPast = entry.time.getTime() < now.getTime();

        return (
          <li
            key={`${entry.key}-${entry.time.toISOString()}`}
            className={[
              'prayer-row',
              isNext ? 'is-next' : '',
              isCurrent ? 'is-current' : '',
              isPast && !isCurrent ? 'is-past' : '',
              entry.isPrayer ? '' : 'is-secondary',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <span className="row-name">
              {entry.label}
              <span className="row-arabic" lang="ar" dir="rtl">
                {entry.arabic}
              </span>
            </span>
            <span className="row-time">
              {formatClock(entry.time, timeZone, use24Hour)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
