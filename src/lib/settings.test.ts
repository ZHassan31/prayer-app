import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  applyConfig,
  normalizeSettings,
} from './settings';

describe('normalizeSettings', () => {
  it('returns the defaults for garbage input', () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings('nonsense')).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({})).toEqual(DEFAULT_SETTINGS);
  });

  it('clamps coordinates to valid ranges instead of rejecting them', () => {
    expect(normalizeSettings({ latitude: 120 }).latitude).toBe(90);
    expect(normalizeSettings({ latitude: -120 }).latitude).toBe(-90);
    expect(normalizeSettings({ longitude: 400 }).longitude).toBe(180);
  });

  it('accepts numeric strings, which is what a form input hands over', () => {
    expect(normalizeSettings({ latitude: '51.5' }).latitude).toBe(51.5);
  });

  it('falls back for non-numeric values', () => {
    expect(normalizeSettings({ latitude: 'abc' }).latitude).toBe(
      DEFAULT_SETTINGS.latitude,
    );
  });

  it('only accepts known themes, defaulting to mint', () => {
    expect(normalizeSettings({ theme: 'sand' }).theme).toBe('sand');
    expect(normalizeSettings({ theme: 'neon' }).theme).toBe('mint');
  });

  it('only accepts hanafi as a non-default madhab', () => {
    expect(normalizeSettings({ madhab: 'hanafi' }).madhab).toBe('hanafi');
    expect(normalizeSettings({ madhab: 'maliki' }).madhab).toBe('shafi');
  });

  it('clamps every adjustment to +/-60 minutes', () => {
    const next = normalizeSettings({
      adjustments: { fajr: 500, dhuhr: -500, asr: 3 },
    });
    expect(next.adjustments.fajr).toBe(60);
    expect(next.adjustments.dhuhr).toBe(-60);
    expect(next.adjustments.asr).toBe(3);
    // Keys absent from the input keep the default.
    expect(next.adjustments.isha).toBe(DEFAULT_SETTINGS.adjustments.isha);
  });

  it('respects an explicit empty adhan list', () => {
    expect(normalizeSettings({ adhanPrayers: [] }).adhanPrayers).toEqual([]);
  });

  it('drops unknown adhan prayer keys', () => {
    expect(
      normalizeSettings({ adhanPrayers: ['fajr', 'sunrise', 'bogus'] })
        .adhanPrayers,
    ).toEqual(['fajr']);
  });

  it('treats configured as true only for the literal boolean', () => {
    expect(normalizeSettings({ configured: true }).configured).toBe(true);
    expect(normalizeSettings({ configured: 'yes' }).configured).toBe(false);
  });
});

describe('applyConfig', () => {
  const base = normalizeSettings({});

  it('does nothing when the config has no location', () => {
    const { settings, changed } = applyConfig(base, { theme: 'sand' });
    expect(changed).toBe(false);
    expect(settings).toBe(base);
  });

  it('lets the server location win over saved settings', () => {
    const saved = normalizeSettings({ latitude: 1, longitude: 2 });
    const { settings, changed } = applyConfig(saved, {
      latitude: 51.5,
      longitude: -0.12,
      timezone: 'Europe/London',
    });

    expect(changed).toBe(true);
    expect(settings.latitude).toBe(51.5);
    expect(settings.longitude).toBe(-0.12);
    expect(settings.timezone).toBe('Europe/London');
    expect(settings.configured).toBe(true);
  });

  it('reports no change when the config matches the current settings', () => {
    const current = normalizeSettings({
      latitude: 51.5,
      longitude: -0.12,
      timezone: 'Europe/London',
      configured: true,
    });
    const { changed } = applyConfig(current, {
      latitude: 51.5,
      longitude: -0.12,
      timezone: 'Europe/London',
    });
    expect(changed).toBe(false);
  });

  it('merges partial adjustments over the existing values', () => {
    const current = normalizeSettings({ adjustments: { fajr: 5, isha: 7 } });
    const { settings } = applyConfig(current, {
      latitude: 1,
      longitude: 1,
      adjustments: { fajr: 10 },
    });
    expect(settings.adjustments.fajr).toBe(10);
    expect(settings.adjustments.isha).toBe(7);
  });

  it('ignores an invalid madhab instead of corrupting the setting', () => {
    const current = normalizeSettings({ madhab: 'hanafi' });
    const { settings } = applyConfig(current, {
      latitude: 1,
      longitude: 1,
      madhab: 'shafi',
    });
    expect(settings.madhab).toBe('hanafi');
  });
});