import { describe, expect, it } from 'vitest';
import { sleepWindow } from './sleep';
import { buildSchedule, pickSelection, prayerProgress } from './prayer';
import { normalizeSettings } from './settings';

const LONDON = normalizeSettings({
  latitude: 51.5074,
  longitude: -0.1278,
  timezone: 'Europe/London',
  method: 'MoonsightingCommittee',
  configured: true,
});

/** Local instant for a London civil date/time, so tests do not depend on the host zone. */
function londonInstant(iso: string): Date {
  return new Date(iso);
}

describe('pickSelection', () => {
  const schedule = buildSchedule(LONDON, londonInstant('2026-12-09T12:00:00Z'));

  it('picks the next prayer strictly after now', () => {
    const now = londonInstant('2026-12-09T12:00:00Z'); // 12:00 London, after Dhuhr
    const { next, previous } = pickSelection(schedule, now);
    expect(next?.key).toBe('asr');
    expect(previous?.key).toBe('dhuhr');
  });

  it('resolves the next prayer late at night across the day boundary', () => {
    const now = londonInstant('2026-12-09T23:00:00Z'); // after Isha
    const { next } = pickSelection(schedule, now);
    expect(next?.key).toBe('fajr');
    // Must be tomorrow's Fajr, not today's.
    expect(next!.time.getTime()).toBeGreaterThan(now.getTime());
  });

  it('returns a null next prayer when the schedule has nothing ahead', () => {
    const future = londonInstant('2030-01-01T00:00:00Z');
    expect(pickSelection(schedule, future).next).toBeNull();
  });

  it('never selects sunrise as current or next, since it is not a prayer', () => {
    const now = londonInstant('2026-12-09T07:30:00Z'); // between Fajr and sunrise
    const { next, previous } = pickSelection(schedule, now);
    expect(next?.key).not.toBe('sunrise');
    expect(previous?.key).not.toBe('sunrise');
  });
});

describe('prayerProgress', () => {
  it('is 0 at the previous prayer and 1 at the next', () => {
    const schedule = buildSchedule(LONDON, londonInstant('2026-12-09T12:00:00Z'));
    const { next, previous } = pickSelection(
      schedule,
      londonInstant('2026-12-09T12:00:00Z'),
    );

    expect(prayerProgress(previous, next, previous!.time)).toBe(0);
    expect(prayerProgress(previous, next, next!.time)).toBe(1);
  });

  it('is halfway through a symmetric window', () => {
    const start = new Date(Date.UTC(2026, 0, 1, 10));
    const end = new Date(Date.UTC(2026, 0, 1, 12));
    const previous = { time: start } as never;
    const next = { time: end } as never;
    const middle = new Date(Date.UTC(2026, 0, 1, 11));
    expect(prayerProgress(previous, next, middle)).toBeCloseTo(0.5);
  });

  it('clamps outside the window instead of going negative or past 1', () => {
    const previous = { time: new Date(Date.UTC(2026, 0, 1, 10)) } as never;
    const next = { time: new Date(Date.UTC(2026, 0, 1, 12)) } as never;
    expect(
      prayerProgress(previous, next, new Date(Date.UTC(2026, 0, 1, 9))),
    ).toBe(0);
    expect(
      prayerProgress(previous, next, new Date(Date.UTC(2026, 0, 1, 13))),
    ).toBe(1);
  });

  it('returns 0 when the window is inverted or empty', () => {
    const same = new Date(Date.UTC(2026, 0, 1, 10));
    const entry = { time: same } as never;
    expect(prayerProgress(entry, entry, same)).toBe(0);
    expect(prayerProgress(null, entry, same)).toBe(0);
    expect(prayerProgress(entry, null, same)).toBe(0);
  });
});

describe('sleepWindow', () => {
  const options = {
    enabled: true,
    afterIshaMinutes: 5,
    beforeSunriseMinutes: 0,
  };

  it('is inactive during the day', () => {
    const now = londonInstant('2026-12-09T12:00:00Z');
    const window = sleepWindow(buildSchedule(LONDON, now), now, options);
    expect(window.active).toBe(false);
    expect(window.sleepAt).not.toBeNull();
    expect(window.wakeAt).not.toBeNull();
  });

  it('is active just after the configured Isha offset', () => {
    const now = londonInstant('2026-12-09T23:00:00Z');
    const schedule = buildSchedule(LONDON, now);
    const { sleepAt, wakeAt } = sleepWindow(schedule, now, options);

    expect(sleepAt!.getTime()).toBeLessThan(wakeAt!.getTime());
    // 23:00 London is comfortably inside the quiet window.
    expect(sleepWindow(schedule, now, options).active).toBe(true);
  });

  it('does nothing when disabled, whatever the time', () => {
    const now = londonInstant('2026-12-09T23:00:00Z');
    const window = sleepWindow(buildSchedule(LONDON, now), now, {
      ...options,
      enabled: false,
    });
    expect(window).toEqual({ active: false, sleepAt: null, wakeAt: null });
  });

  it('stays awake when the window would be shorter than an hour', () => {
    const now = londonInstant('2026-12-09T23:00:00Z');
    const schedule = buildSchedule(LONDON, now);
    // A sunrise lead of 15 hours pushes wakeAt back before sleepAt, so the
    // window inverts. The guard must keep the app awake rather than sleep
    // for a negative duration.
    const window = sleepWindow(schedule, now, {
      ...options,
      beforeSunriseMinutes: 900,
    });
    expect(window).toEqual({ active: false, sleepAt: null, wakeAt: null });
  });
});