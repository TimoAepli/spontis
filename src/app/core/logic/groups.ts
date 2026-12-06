/**
 * Gruppen in «Entdecken» (Liste und Karte):
 * - mine:         von mir erstellt
 * - friends:      von Freunden erstellt
 * - with_friends: von anderen erstellt, aber Freunde machen mit
 * - public:       alle übrigen sichtbaren (öffentlich bzw. Freunde von Freunden)
 */
export type ActivityGroup = 'mine' | 'friends' | 'with_friends' | 'public';

export interface GroupInput {
  creatorId: string;
  creatorIsFriend: boolean;
  friendNames: readonly string[];
}

export function groupOf(a: GroupInput, myId: string | null): ActivityGroup {
  if (myId && a.creatorId === myId) return 'mine';
  if (a.creatorIsFriend) return 'friends';
  if (a.friendNames.length > 0) return 'with_friends';
  return 'public';
}

export const GROUP_ORDER: readonly ActivityGroup[] = ['mine', 'friends', 'with_friends', 'public'];

export const GROUP_LABELS: Record<ActivityGroup, string> = {
  mine: 'Von dir',
  friends: 'Von Freunden',
  with_friends: 'Mit Freunden',
  public: 'Öffentlich',
};

/** Abschnitte der Liste: zuoberst «Du bist dabei», danach die Gruppen. */
export type ListSection = 'joined' | ActivityGroup;

export const SECTION_LABELS: Record<ListSection, string> = {
  joined: 'Du bist dabei',
  ...GROUP_LABELS,
};

/**
 * Teilt die (nach Zeit sortierte) Liste in Abschnitte auf; leere fallen weg.
 * Aktivitäten, bei denen ich dabei bin (auch eigene), kommen zuoberst; die Reihenfolge
 * innerhalb eines Abschnitts bleibt zeitlich.
 */
export function groupActivities<T extends GroupInput & { isJoined?: boolean }>(
  items: readonly T[],
  myId: string | null,
): { group: ListSection; items: T[] }[] {
  const joined = items.filter((a) => a.isJoined);
  const rest = items.filter((a) => !a.isJoined);
  return [
    { group: 'joined' as ListSection, items: joined },
    ...GROUP_ORDER.map((group) => ({ group, items: rest.filter((a) => groupOf(a, myId) === group) })),
  ].filter((g) => g.items.length > 0);
}

/** «Mit Sara» / «Mit Sara und Luca» / «Mit Sara, Luca und 2 weiteren Freunden» */
export function friendsLine(names: readonly string[]): string {
  if (names.length === 0) return '';
  if (names.length === 1) return `Mit ${names[0]}`;
  if (names.length === 2) return `Mit ${names[0]} und ${names[1]}`;
  const rest = names.length - 2;
  return `Mit ${names[0]}, ${names[1]} und ${rest === 1 ? '1 weiteren Freund' : `${rest} weiteren Freunden`}`;
}
