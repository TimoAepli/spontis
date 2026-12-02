import { Category, Visibility } from '../models';
import { formatTime } from './time';

/**
 * Sichtbarkeitsregeln.
 * Die eigentliche Sicherheit liegt in der Datenbank (RLS). Diese Funktionen
 * bilden dieselben Regeln in der App ab – für Standardwerte, den Demo-Modus
 * und die Unit-Tests.
 */

/** Standard beim Erstellen: Sport = «Öffentlich», alles andere = «Nur Freunde». */
export function defaultVisibility(category: Category): Visibility {
  return category === 'sport' ? 'public' : 'friends';
}

/**
 * Sichtbarkeit, die gerade gilt (gleiche Regel wie effective_visibility() in der Datenbank):
 * Ist ein Wechsel geplant und die Zeit erreicht, gilt die neue Sichtbarkeit.
 */
export function effectiveVisibility(
  visibility: Visibility,
  after: Visibility | null,
  switchAt: Date | null,
  now: Date = new Date(),
): Visibility {
  return after && switchAt && switchAt.getTime() <= now.getTime() ? after : visibility;
}

export interface VisibilityInput {
  creatorId: string;
  visibility: Visibility;
}

/**
 * Darf viewerId die Aktivität sehen? (gleiche Regel wie visible_to() in der Datenbank)
 * friendIds = meine Freunde, friendsOfFriendIds = Freunde meiner Freunde.
 */
export function canSee(
  activity: VisibilityInput,
  viewerId: string,
  friendIds: ReadonlySet<string>,
  friendsOfFriendIds: ReadonlySet<string> = new Set(),
): boolean {
  if (activity.creatorId === viewerId) return true;
  switch (activity.visibility) {
    case 'public':
      return true;
    case 'friends':
      return friendIds.has(activity.creatorId);
    case 'friends_of_friends':
      return friendIds.has(activity.creatorId) || friendsOfFriendIds.has(activity.creatorId);
  }
}

/** Zeitpunkt für den Wechsel: jetzt + Minuten, auf 5 Minuten aufgerundet. */
export function switchTimeIn(minutes: number, now: Date = new Date()): Date {
  const fiveMin = 5 * 60000;
  return new Date(Math.ceil((now.getTime() + minutes * 60000) / fiveMin) * fiveMin);
}

/** «Nur Freunde, ab 18:30 öffentlich» – für Detail und Liste. */
export function visibilityDescription(
  visibility: Visibility,
  after: Visibility | null,
  switchAt: Date | null,
  now: Date = new Date(),
): string {
  const labels: Record<Visibility, string> = {
    friends: 'Nur Freunde',
    friends_of_friends: 'Freunde von Freunden',
    public: 'Öffentlich',
  };
  const current = effectiveVisibility(visibility, after, switchAt, now);
  if (!after || !switchAt || switchAt.getTime() <= now.getTime()) return labels[current];
  const target: Record<Visibility, string> = {
    friends: 'nur für Freunde',
    friends_of_friends: 'für Freunde von Freunden',
    public: 'öffentlich',
  };
  return `${labels[visibility]}, ab ${formatTime(switchAt)} ${target[after]}`;
}
