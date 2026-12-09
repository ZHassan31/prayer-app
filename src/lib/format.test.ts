import { describe, expect, it } from 'vitest';
import { dateTimeFormat } from './intl';
import { formatClock, formatCountdown, formatGregorian } from './format';

describe('dateTimeFormat', () => {
  it('returns the same instance for identical options', () => {
    const a = dateTimeFormat('en-GB', { hour: '2-digit', timeZone: 'UTC' });
    const b = dateTimeFormat('en-GB', { hour: '2-digit', timeZone: 'UTC' });
    expect(a).toBe(b);
  });

  it('does not share an instance across different options', () => {
    const a = dateTimeFormat('en-GB', { hour: '2-digit', timeZone: 'UTC' });
    const b = dateTimeFormat('en-GB', { hour: '2-digit', timeZone: 'Europe/London' });
    expect(a).not.toBe(b);
  });

  it('does not share an instance across locales', () => {
    const a = dateTimeFormat('en-GB', { hour: '2-digit', timeZone: 'UTC' });
    const b = dateTimeFormat('en-US', { hour: '2-digit', timeZone: 'UTC' });
    expect(a).not.toBe(b);
  });

  it('still formats correctly through the cache', () => {
    const instant = new Date(Date.UTC(2026, 11, 9, 14, 5));
    const formatter = dateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    });
    expect(formatter.format(instant)).toBe('14:05');
  });
});

describe('formatClock', () => {
  it('renders 24-hour and 12-hour forms of the same instant', () => {
    const instant = new Date(Date.UTC(2026, 11, 9, 14, 5));
    expect(formatClock(instant, 'UTC', true)).toBe('14:05');
    expect(formatClock(instant, 'UTC', false)).toBe('02:05 PM');
  });

  it('respects the display timezone, not the host zone', () => {
    const instant = new Date(Date.UTC(2026, 11, 9, 14, 5));
    expect(formatClock(instant, 'Europe/London', true)).toBe('14:05');
    expect(formatClock(instant, 'America/New_York', true)).toBe('09:05');
  });
});

describe('formatGregorian', () => {
  it('renders a long, locale-stable date', () => {
    expect(formatGregorian(new Date(Date.UTC(2026, 11, 9, 12)), 'UTC')).toBe(
      'Wednesday, 9 December 2026',
    );
  });
});

describe('formatCountdown', () => {
  it('splits a duration into padded hours, minutes and seconds', () => {
    expect(formatCountdown(3_723_000)).toEqual({
      hours: 1,
      minutes: 2,
      seconds: 3,
      text: '01:02:03',
    });
  });

  it('clamps negative durations to zero rather than rendering a minus sign', () => {
    expect(formatCountdown(-5000).text).toBe('00:00:00');
  });

  it('floors sub-second remainders so the countdown never ticks early', () => {
    expect(formatCountdown(999).text).toBe('00:00:00');
    expect(formatCountdown(1000).text).toBe('00:00:01');
  });
});