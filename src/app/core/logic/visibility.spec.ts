import { ST_GALLEN, distanceKm, formatDistance } from './geo';
import { canSee, defaultVisibility, effectiveVisibility, switchTimeIn, visibilityDescription } from './visibility';

describe('Sichtbarkeit', () => {
  it('Standard: Sport = «Öffentlich», sonst «Nur Freunde»', () => {
    expect(defaultVisibility('sport')).toBe('public');
    expect(defaultVisibility('ausgang')).toBe('friends');
    expect(defaultVisibility('essen')).toBe('friends');
    expect(defaultVisibility('kultur')).toBe('friends');
    expect(defaultVisibility('anderes')).toBe('friends');
  });

  const anna = (visibility: 'friends' | 'friends_of_friends' | 'public') => ({ creatorId: 'anna', visibility });

  it('«Nur Freunde»: Ersteller und Freunde sehen sie, andere nicht', () => {
    expect(canSee(anna('friends'), 'anna', new Set())).toBe(true);
    expect(canSee(anna('friends'), 'ben', new Set(['anna']))).toBe(true);
    expect(canSee(anna('friends'), 'eva', new Set(), new Set(['anna']))).toBe(false);
  });

  it('«Freunde von Freunden»: auch Freunde der Freunde', () => {
    expect(canSee(anna('friends_of_friends'), 'ben', new Set(['anna']))).toBe(true);
    expect(canSee(anna('friends_of_friends'), 'eva', new Set(), new Set(['anna']))).toBe(true);
    expect(canSee(anna('friends_of_friends'), 'dora', new Set(), new Set())).toBe(false);
  });

  it('«Öffentlich»: alle sehen sie', () => {
    expect(canSee(anna('public'), 'dora', new Set())).toBe(true);
  });
});

describe('Geplanter Wechsel der Sichtbarkeit', () => {
  const now = new Date('2026-12-02T16:00:00Z'); // 17:00 Zürich
  const later = new Date('2026-12-02T17:30:00Z'); // 18:30 Zürich

  it('gilt erst ab der gewählten Zeit', () => {
    expect(effectiveVisibility('friends', 'public', later, now)).toBe('friends');
    expect(effectiveVisibility('friends', 'public', later, later)).toBe('public');
    expect(effectiveVisibility('friends', null, null, now)).toBe('friends');
  });

  it('beschreibt den Wechsel verständlich', () => {
    expect(visibilityDescription('friends', 'public', later, now)).toBe('Nur Freunde, ab 18:30 öffentlich');
    expect(visibilityDescription('friends', 'public', later, later)).toBe('Öffentlich');
    expect(visibilityDescription('friends_of_friends', null, null, now)).toBe('Freunde von Freunden');
  });

  it('Wechselzeit: jetzt + Minuten, auf 5 Min. aufgerundet', () => {
    const t = switchTimeIn(60, new Date('2026-12-02T16:02:00Z'));
    expect(t.toISOString()).toBe('2026-12-02T17:05:00.000Z');
  });
});

describe('Distanz', () => {
  it('rechnet Luftlinie in km', () => {
    const km = distanceKm(ST_GALLEN, { lat: 47.3769, lng: 8.5417 });
    expect(km).toBeGreaterThan(60);
    expect(km).toBeLessThan(66);
  });

  it('formatiert Meter und Kilometer', () => {
    expect(formatDistance(0.34)).toBe('300 m');
    expect(formatDistance(2.44)).toBe('2.4 km');
  });
});
