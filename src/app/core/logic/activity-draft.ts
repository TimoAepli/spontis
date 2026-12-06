import { Category, Visibility } from '../models';
import { dayAt, daysFromToday, MAX_DAYS_AHEAD } from './time';

/** Eingaben im Formular «Erstellen» bzw. «Bearbeiten». */
export interface ActivityDraft {
  category: Category | null;
  title: string;
  /** Kalendertag in Zürich, «2026-12-07» */
  day: string;
  /** «18:30» */
  time: string;
  lat: number | null;
  lng: number | null;
  placeName: string;
  minParticipants: number;
  /** Personenlimit; null = ohne Limit */
  maxParticipants: number | null;
  visibility: Visibility;
  /** Geplanter Wechsel: auf diese Sichtbarkeit … (null = kein Wechsel) */
  visibilityAfter: Visibility | null;
}

/** Zusätzliche Angaben beim Bearbeiten */
export interface DraftContext {
  now?: Date;
  /** So viele sind schon dabei → Limit darf nicht darunter liegen */
  currentCount?: number;
  /** Ursprünglicher Tag und Startzeit: unverändert sind sie erlaubt, auch wenn die Zeit schon vorbei ist */
  original?: { day: string; time: string };
}

export type DraftField = 'category' | 'title' | 'time' | 'place' | 'minParticipants' | 'maxParticipants' | 'switch';
export type DraftErrors = Partial<Record<DraftField, string>>;

export const MIN_PARTICIPANTS = 2;
export const MAX_PARTICIPANTS = 10;
/** Höchstes Personenlimit */
export const MAX_LIMIT = 50;
/** So viele Minuten darf die Startzeit in der Vergangenheit liegen («wir sind schon dort»). */
export const PAST_TOLERANCE_MIN = 5;

/** Prüft das Formular. Leeres Objekt = alles in Ordnung. */
export function validateDraft(d: ActivityDraft, ctx: DraftContext | Date = {}): DraftErrors {
  const { now = new Date(), currentCount = 0, original } = ctx instanceof Date ? { now: ctx } : ctx;
  const errors: DraftErrors = {};

  if (!d.category) errors.category = 'Wähle eine Kategorie.';

  const title = d.title.trim();
  if (title.length < 2) errors.title = 'Gib einen Titel ein (mind. 2 Zeichen).';
  else if (title.length > 60) errors.title = 'Höchstens 60 Zeichen.';

  const start = dayAt(d.day, d.time);
  const unchanged = original?.day === d.day && original?.time === d.time;
  if (!start) errors.time = 'Wähle eine Startzeit.';
  else if (!unchanged && start.getTime() < now.getTime() - PAST_TOLERANCE_MIN * 60000) {
    errors.time = 'Diese Zeit ist schon vorbei.';
  } else if (daysFromToday(d.day, now) > MAX_DAYS_AHEAD) {
    errors.time = `Höchstens ${MAX_DAYS_AHEAD} Tage im Voraus.`;
  }

  if (d.lat === null || d.lng === null) errors.place = 'Setze den Treffpunkt auf der Karte oder suche einen Ort.';
  else if (!d.placeName.trim()) errors.place = 'Gib dem Treffpunkt einen Namen.';

  if (
    !Number.isInteger(d.minParticipants) ||
    d.minParticipants < MIN_PARTICIPANTS ||
    d.minParticipants > MAX_PARTICIPANTS
  ) {
    errors.minParticipants = `Zwischen ${MIN_PARTICIPANTS} und ${MAX_PARTICIPANTS} Personen.`;
  }

  if (d.maxParticipants !== null) {
    if (d.maxParticipants < d.minParticipants) {
      errors.maxParticipants = 'Das Limit muss mindestens so gross sein wie die Mindestanzahl.';
    } else if (d.maxParticipants > MAX_LIMIT) {
      errors.maxParticipants = `Höchstens ${MAX_LIMIT} Personen.`;
    } else if (d.maxParticipants < currentCount) {
      errors.maxParticipants = `Es sind schon ${currentCount} Personen dabei.`;
    }
  }

  if (d.visibilityAfter !== null && d.visibilityAfter === d.visibility) {
    errors.switch = 'Wähle eine andere Sichtbarkeit als die jetzige.';
  }

  return errors;
}

/** Hält die Mindestanzahl im erlaubten Bereich (für die Plus-/Minus-Knöpfe). */
export function clampParticipants(n: number): number {
  return Math.min(MAX_PARTICIPANTS, Math.max(MIN_PARTICIPANTS, Math.round(n)));
}

/** Hält das Limit zwischen Mindestanzahl und 50. */
export function clampLimit(n: number, min: number): number {
  return Math.min(MAX_LIMIT, Math.max(min, Math.round(n)));
}
