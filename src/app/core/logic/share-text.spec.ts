import { sharePath, shareText, ShareableActivity } from './share-text';

describe('Teilen', () => {
  const a: ShareableActivity = {
    id: 'abc-123',
    category: 'sport',
    title: 'Volleyball',
    startsAt: new Date('2026-11-25T17:00:00Z'), // 18:00 Zürich
    placeName: 'Kreuzbleiche',
    participantCount: 2,
    minParticipants: 4,
    creatorInviteCode: 'F27FA5',
  };

  const now = new Date('2026-11-25T08:00:00Z');

  it('Link öffnet die Aktivität und enthält den Code des Erstellers', () => {
    expect(sharePath(a)).toBe('/a/abc-123?f=F27FA5');
  });

  it('Text nennt Zeit, Ort und wie viele noch fehlen', () => {
    expect(shareText(a, now)).toBe('⚽ Volleyball – heute 18:00 @ Kreuzbleiche. 2/4 dabei, noch 2 fehlen. Wer kommt mit?');
  });

  it('Einzahl bei einer fehlenden Person', () => {
    expect(shareText({ ...a, participantCount: 3 }, now)).toContain('noch 1 fehlt');
  });

  it('meldet, wenn es schon stattfindet', () => {
    expect(shareText({ ...a, participantCount: 4 }, now)).toContain('4/4 dabei – findet statt!');
  });

  it('nennt an anderen Tagen «morgen» oder das Datum', () => {
    expect(shareText({ ...a, startsAt: new Date('2026-11-26T17:00:00Z') }, now)).toContain('– morgen 18:00 @');
    expect(shareText({ ...a, startsAt: new Date('2026-12-02T17:00:00Z') }, now)).toContain('– am Mi 2.12. 18:00 @');
  });
});
