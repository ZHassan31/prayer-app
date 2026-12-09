import { describe, expect, it } from 'vitest';
import {
  anchorUtcNoon,
  daysUntilRamadan,
  hijriDate,
  hijriMonthName,
  hijriParts,
  ramadanLabel,
} from './hijri';

describe('hijriDate', () => {
  it('reads the Umm al-Qura date for an instant', () => {
    // 9 Dec 2026 is 29 Jumada al-Akhirah 1448.
    expect(hijriDate(new Date(Date.UTC(2026, 11, 9, 12)))).toEqual({
      year: 1448,
      month: 6,
      day: 29,
    });
  });

  it('formats in UTC, so the device timezone cannot shift the day', () => {
    const lateInTheDay = new Date(Date.UTC(2026, 11, 9, 23, 59));
    expect(hijriDate(lateInTheDay)?.day).toBe(29);
  });

  it('returns null for an invalid date instead of throwing', () => {
    expect(hijriDate(new Date(Number.NaN))).toBeNull();
  });
});

describe('hijriMonthName', () => {
  it('maps 1-12 to Arabic month names', () => {
    expect(hijriMonthName(1)).toBe('محرم');
    expect(hijriMonthName(9)).toBe('رمضان');
    expect(hijriMonthName(12)).toBe('ذو الحجة');
  });

  it('returns an empty string outside the 1-12 range', () => {
    expect(hijriMonthName(0)).toBe('');
    expect(hijriMonthName(13)).toBe('');
  });
});

describe('hijriParts', () => {
  it('splits the date into display parts with an Arabic month name', () => {
    expect(hijriParts(new Date(Date.UTC(2026, 11, 9, 12)))).toEqual({
      day: 29,
      month: 'جمادى الآخرة',
      year: 1448,
    });
  });

  it('shifts by the configured offset, rolling the month over', () => {
    const base = new Date(Date.UTC(2026, 11, 9, 12));
    // 29 Jumada al-Akhirah 1448 + 1 day = 1 Rajab 1448.
    expect(hijriParts(base, 1)).toMatchObject({ day: 1, month: 'رجب', year: 1448 });
    // 29 Jumada al-Akhirah - 1 day = 28 Jumada al-Akhirah.
    expect(hijriParts(base, -1)).toMatchObject({ day: 28, month: 'جمادى الآخرة' });
  });

  it('crosses a Gregorian month boundary when shifted past it', () => {
    // 31 Dec 2026 + 1 day lands in January, and the Hijri day advances.
    const endOfYear = new Date(Date.UTC(2026, 11, 31, 12));
    expect(hijriParts(endOfYear, 1)).not.toEqual(hijriParts(endOfYear));
  });
});

describe('daysUntilRamadan', () => {
  it('counts from an arbitrary civil date', () => {
    expect(daysUntilRamadan(anchorUtcNoon(2026, 12, 9))).toBe(61);
  });

  it('returns 1 on the day before Ramadan starts', () => {
    expect(daysUntilRamadan(anchorUtcNoon(2026, 2, 17))).toBe(1);
  });

  it('returns 0 on the first day of Ramadan', () => {
    // 18 Feb 2026 is 1 Ramadan 1447; the day before reported 1.
    expect(daysUntilRamadan(anchorUtcNoon(2026, 2, 18))).toBe(0);
  });

  it('looks forward to next year once Ramadan has passed', () => {
    // 20 Mar 2026 is 1 Shawwal, the day after Ramadan ended.
    const days = daysUntilRamadan(anchorUtcNoon(2026, 3, 20));
    expect(days).toBeGreaterThan(300);
    expect(days).toBeLessThan(400);
  });

  it('applies the hijri offset to both the anchor and the search', () => {
    const anchor = anchorUtcNoon(2026, 12, 9);
    const offset = daysUntilRamadan(anchor, 1);
    const plain = daysUntilRamadan(anchor);
    expect(offset).not.toBeNull();
    expect(plain).not.toBeNull();
    expect(offset).toBe((plain as number) - 1);
  });

  it('returns the same answer on repeated calls, whatever the offset order', () => {
    const anchor = anchorUtcNoon(2026, 12, 9);
    const first = daysUntilRamadan(anchor);
    daysUntilRamadan(anchor, 2);
    // The cache must be keyed per anchor, not shared across anchors.
    expect(daysUntilRamadan(anchor)).toBe(first);
  });
});

describe('ramadanLabel', () => {
  it('uses singular, plural and same-day wording', () => {
    expect(ramadanLabel(0)).toBe('Ramadan begins today');
    expect(ramadanLabel(1)).toBe('1 day until Ramadan');
    expect(ramadanLabel(61)).toBe('61 days until Ramadan');
  });
});