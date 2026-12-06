import { ActivityDraft, clampLimit, clampParticipants, validateDraft } from './activity-draft';

describe('Erstellen-Formular', () => {
  const now = new Date('2026-11-25T16:00:00Z'); // 17:00 Zürich
  const valid: ActivityDraft = {
    category: 'sport',
    title: 'Volleyball',
    day: '2026-11-25',
    time: '18:00',
    lat: 47.42,
    lng: 9.37,
    placeName: 'Kreuzbleiche',
    minParticipants: 4,
    maxParticipants: null,
    visibility: 'public',
    visibilityAfter: null,
  };

  it('akzeptiert ein vollständiges Formular', () => {
    expect(validateDraft(valid, now)).toEqual({});
  });

  it('verlangt Kategorie, Titel, Zeit und Treffpunkt', () => {
    const errors = validateDraft(
      { ...valid, category: null, title: ' ', time: '', lat: null, lng: null },
      now,
    );
    expect(Object.keys(errors).sort()).toEqual(['category', 'place', 'time', 'title']);
  });

  it('lehnt vergangene Zeiten ab, erlaubt aber 5 Minuten Toleranz', () => {
    expect(validateDraft({ ...valid, time: '16:30' }, now).time).toBe('Diese Zeit ist schon vorbei.');
    expect(validateDraft({ ...valid, time: '16:56' }, now).time).toBeUndefined();
  });

  it('verlangt einen Namen für den Treffpunkt', () => {
    expect(validateDraft({ ...valid, placeName: '' }, now).place).toBe('Gib dem Treffpunkt einen Namen.');
  });

  it('Mindestanzahl 2–10 (inkl. Ersteller)', () => {
    expect(validateDraft({ ...valid, minParticipants: 1 }, now).minParticipants).toBeDefined();
    expect(validateDraft({ ...valid, minParticipants: 11 }, now).minParticipants).toBeDefined();
    expect(validateDraft({ ...valid, minParticipants: 10 }, now).minParticipants).toBeUndefined();
    expect(clampParticipants(1)).toBe(2);
    expect(clampParticipants(12)).toBe(10);
    expect(clampParticipants(5)).toBe(5);
  });

  it('Titel höchstens 60 Zeichen', () => {
    expect(validateDraft({ ...valid, title: 'x'.repeat(61) }, now).title).toBe('Höchstens 60 Zeichen.');
  });

  it('Personenlimit: mindestens die Mindestanzahl, höchstens 50', () => {
    expect(validateDraft({ ...valid, maxParticipants: 8 }, now)).toEqual({});
    expect(validateDraft({ ...valid, maxParticipants: 3 }, now).maxParticipants).toBe(
      'Das Limit muss mindestens so gross sein wie die Mindestanzahl.',
    );
    expect(validateDraft({ ...valid, maxParticipants: 51 }, now).maxParticipants).toBe('Höchstens 50 Personen.');
    expect(clampLimit(1, 4)).toBe(4);
    expect(clampLimit(70, 4)).toBe(50);
  });

  it('Bearbeiten: Limit nicht unter die Zahl der Zugesagten', () => {
    expect(validateDraft({ ...valid, maxParticipants: 5 }, { now, currentCount: 6 }).maxParticipants).toBe(
      'Es sind schon 6 Personen dabei.',
    );
  });

  it('Bearbeiten: unveränderte Startzeit ist erlaubt, auch wenn sie vorbei ist', () => {
    expect(validateDraft({ ...valid, time: '16:30' }, { now, original: { day: '2026-11-25', time: '16:30' } }).time).toBeUndefined();
  });

  it('erlaubt Aktivitäten bis 7 Tage im Voraus', () => {
    expect(validateDraft({ ...valid, day: '2026-11-26', time: '09:00' }, now).time).toBeUndefined();
    expect(validateDraft({ ...valid, day: '2026-12-02', time: '23:30' }, now).time).toBeUndefined();
    expect(validateDraft({ ...valid, day: '2026-12-03', time: '09:00' }, now).time).toBe('Höchstens 7 Tage im Voraus.');
  });

  it('ein früherer Tag ist vorbei', () => {
    expect(validateDraft({ ...valid, day: '2026-11-24', time: '20:00' }, now).time).toBe('Diese Zeit ist schon vorbei.');
  });

  it('Wechsel nur auf eine andere Sichtbarkeit', () => {
    expect(validateDraft({ ...valid, visibility: 'friends', visibilityAfter: 'public' }, now)).toEqual({});
    expect(validateDraft({ ...valid, visibility: 'public', visibilityAfter: 'public' }, now).switch).toBeDefined();
  });
});
