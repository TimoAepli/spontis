import { friendsLine, groupActivities, groupOf } from './groups';

const a = (id: string, creatorId: string, creatorIsFriend: boolean, friendNames: string[] = []) => ({
  id,
  creatorId,
  creatorIsFriend,
  friendNames,
});

describe('Gruppen in «Entdecken»', () => {
  it('ordnet Aktivitäten richtig zu', () => {
    expect(groupOf(a('1', 'me', false), 'me')).toBe('mine');
    expect(groupOf(a('2', 'luca', true), 'me')).toBe('friends');
    expect(groupOf(a('3', 'timo', false, ['Sara']), 'me')).toBe('with_friends');
    expect(groupOf(a('4', 'noah', false), 'me')).toBe('public');
  });

  it('«Von Freunden» hat Vorrang, auch wenn weitere Freunde mitmachen', () => {
    expect(groupOf(a('5', 'luca', true, ['Sara']), 'me')).toBe('friends');
  });

  it('teilt in Gruppen in fester Reihenfolge, leere fallen weg', () => {
    const groups = groupActivities(
      [a('p', 'noah', false), a('f', 'luca', true), a('w', 'timo', false, ['Sara'])],
      'me',
    );
    expect(groups.map((g) => g.group)).toEqual(['friends', 'with_friends', 'public']);
    expect(groups[0].items.map((x) => x.id)).toEqual(['f']);
  });

  it('Aktivitäten, bei denen ich dabei bin, kommen zuoberst und bleiben zeitlich geordnet', () => {
    const groups = groupActivities(
      [
        { ...a('f1', 'luca', true), isJoined: false },
        { ...a('p1', 'noah', false), isJoined: true },
        { ...a('m1', 'me', false), isJoined: true },
        { ...a('p2', 'noah', false), isJoined: false },
      ],
      'me',
    );
    expect(groups.map((g) => g.group)).toEqual(['joined', 'friends', 'public']);
    expect(groups[0].items.map((x) => x.id)).toEqual(['p1', 'm1']);
    expect(groups[2].items.map((x) => x.id)).toEqual(['p2']);
  });

  it('nennt mitmachende Freunde', () => {
    expect(friendsLine([])).toBe('');
    expect(friendsLine(['Sara'])).toBe('Mit Sara');
    expect(friendsLine(['Sara', 'Luca'])).toBe('Mit Sara und Luca');
    expect(friendsLine(['Sara', 'Luca', 'Nina'])).toBe('Mit Sara, Luca und 1 weiteren Freund');
    expect(friendsLine(['Sara', 'Luca', 'Nina', 'Mia'])).toBe('Mit Sara, Luca und 2 weiteren Freunden');
  });
});
