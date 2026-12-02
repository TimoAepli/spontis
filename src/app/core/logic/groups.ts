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

/** Teilt die (nach Zeit sortierte) Liste in Gruppen auf; leere Gruppen fallen weg. */
export function groupActivities<T extends GroupInput>(
  items: readonly T[],
  myId: string | null,
): { group: ActivityGroup; items: T[] }[] {
  return GROUP_ORDER.map((group) => ({ group, items: items.filter((a) => groupOf(a, myId) === group) })).filter(
    (g) => g.items.length > 0,
  );
}

/** «Mit Sara» / «Mit Sara und Luca» / «Mit Sara, Luca und 2 weiteren Freunden» */
export function friendsLine(names: readonly string[]): string {
  if (names.length === 0) return '';
  if (names.length === 1) return `Mit ${names[0]}`;
  if (names.length === 2) return `Mit ${names[0]} und ${names[1]}`;
  const rest = names.length - 2;
  return `Mit ${names[0]}, ${names[1]} und ${rest === 1 ? '1 weiteren Freund' : `${rest} weiteren Freunden`}`;
}
