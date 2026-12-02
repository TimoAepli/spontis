/** Profil einer Person (Tabelle `profiles`). */
export interface Profile {
  id: string;
  /** null = Gast (nur mit Anzeigename über einen Link beigetreten) */
  username: string | null;
  first_name: string;
  invite_code: string;
}

export type Category = 'sport' | 'ausgang' | 'essen' | 'kultur' | 'anderes';
/** Sichtbarkeit: nur Freunde, Freunde und deren Freunde, oder für alle. */
export type Visibility = 'friends' | 'friends_of_friends' | 'public';

/** Aktivität, wie sie die App anzeigt (aus der View `activity_feed`). */
export interface Activity {
  id: string;
  creatorId: string;
  creatorFirstName: string;
  creatorInviteCode: string;
  category: Category;
  title: string;
  startsAt: Date;
  lat: number;
  lng: number;
  placeName: string;
  minParticipants: number;
  /** Personenlimit; null = ohne Limit */
  maxParticipants: number | null;
  /** Eingestellte Sichtbarkeit (vor einem geplanten Wechsel) */
  visibility: Visibility;
  /** Geplanter Wechsel: ab visibilitySwitchAt gilt visibilityAfter */
  visibilityAfter: Visibility | null;
  visibilitySwitchAt: Date | null;
  /** Sichtbarkeit, die gerade gilt (Wechsel berücksichtigt) */
  visibilityNow: Visibility;
  isSponsored: boolean;
  participantCount: number;
  isJoined: boolean;
  /** Ist die Person, die es erstellt hat, mit mir befreundet? */
  creatorIsFriend: boolean;
  /** Anzeigenamen meiner Freunde, die mitmachen (ohne mich und Ersteller) */
  friendNames: string[];
}

/** Eine zugesagte Person. */
export interface Participant {
  userId: string;
  firstName: string;
  joinedAt: Date;
}

/** Eine Freundschaft aus meiner Sicht. */
export interface Friend {
  /** Die andere Person */
  userId: string;
  firstName: string;
  username: string;
  status: 'pending' | 'accepted';
  /** incoming = die andere Person hat mich angefragt */
  direction: 'incoming' | 'outgoing';
}

/**
 * Anzeige-Infos pro Kategorie.
 * icon = Ionicons-Name (in der App), emoji = nur für den Text beim Teilen im Gruppenchat.
 */
export const CATEGORIES: Record<Category, { label: string; icon: string; emoji: string }> = {
  sport: { label: 'Sport', icon: 'football-outline', emoji: '⚽' },
  ausgang: { label: 'Ausgang', icon: 'beer-outline', emoji: '🍻' },
  essen: { label: 'Essen', icon: 'restaurant-outline', emoji: '🍝' },
  kultur: { label: 'Kultur', icon: 'ticket-outline', emoji: '🎭' },
  anderes: { label: 'Anderes', icon: 'shapes-outline', emoji: '✨' },
};

export const VISIBILITY_LABELS: Record<Visibility, string> = {
  friends: 'Nur Freunde',
  friends_of_friends: 'Freunde von Freunden',
  public: 'Öffentlich',
};

/** Erklärung zu jeder Sichtbarkeit (im Formular) */
export const VISIBILITY_HINTS: Record<Visibility, string> = {
  friends: 'Deine Freunde sehen es in «Entdecken».',
  friends_of_friends: 'Deine Freunde und deren Freunde.',
  public: 'Alle, die spontis nutzen.',
};

export const VISIBILITY_ICONS: Record<Visibility, string> = {
  friends: 'people-outline',
  friends_of_friends: 'git-network-outline',
  public: 'globe-outline',
};
