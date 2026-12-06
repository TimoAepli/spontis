/** Zeitfunktionen. Massgebend ist immer die Schweizer Zeit (Europe/Zurich). */
export const TIME_ZONE = 'Europe/Zurich';

const timeFormat = new Intl.DateTimeFormat('de-CH', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
});

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** «18:30» */
export function formatTime(date: Date): string {
  return timeFormat.format(date);
}

/** Kalendertag in Zürich als «2026-11-25». */
export function zurichDay(date: Date): string {
  return dayFormat.format(date);
}

/** Liegt das Datum am selben Kalendertag (Zürich) wie `now`? */
export function isToday(date: Date, now: Date = new Date()): boolean {
  return zurichDay(date) === zurichDay(now);
}

/** «in 25 Min.», «in 2 Std.», «jetzt», «seit 10 Min.»; an einem anderen Tag «morgen» oder «am Mi 9.12.» */
export function relativeStart(start: Date, now: Date = new Date()): string {
  const minutes = Math.round((start.getTime() - now.getTime()) / 60000);
  if (Math.abs(minutes) <= 2) return 'jetzt';
  if (minutes > 0 && !isToday(start, now)) return dayPhrase(start, now);
  if (minutes > 0) {
    if (minutes < 60) return `in ${minutes} Min.`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest === 0 ? `in ${hours} Std.` : `in ${hours} Std. ${rest} Min.`;
  }
  const since = -minutes;
  if (since < 60) return `seit ${since} Min.`;
  return `seit ${Math.floor(since / 60)} Std.`;
}

const partsFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** Abweichung der Zürcher Zeit von UTC in Minuten (Winter +60, Sommer +120). */
export function zurichOffsetMinutes(date: Date): number {
  const parts = partsFormat.formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return Math.round((asUtc - date.getTime()) / 60000);
}

/** So viele Tage im Voraus kann man eine Aktivität erstellen (heute + 7 Tage). */
export const MAX_DAYS_AHEAD = 7;

/** «2026-12-06» + 1 → «2026-12-07» (Kalendertage, unabhängig von der Zeitumstellung). */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Wählbare Tage: heute und die nächsten 7 Tage («2026-12-06», …). */
export function upcomingDays(now: Date = new Date()): string[] {
  const today = zurichDay(now);
  return Array.from({ length: MAX_DAYS_AHEAD + 1 }, (_, i) => addDays(today, i));
}

/** Wie viele Kalendertage liegt der Tag nach heute? (0 = heute, 1 = morgen, -1 = gestern) */
export function daysFromToday(day: string, now: Date = new Date()): number {
  const [y1, m1, d1] = zurichDay(now).split('-').map(Number);
  const [y2, m2, d2] = day.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

/** «2026-12-07» + «18:30» → Zeitpunkt an diesem Tag um 18:30 Zürcher Zeit, oder null bei ungültiger Eingabe. */
export function dayAt(day: string, time: string): Date | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  const dayMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match || !dayMatch) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;

  const wallClockAsUtc = Date.UTC(Number(dayMatch[1]), Number(dayMatch[2]) - 1, Number(dayMatch[3]), hours, minutes);
  let result = new Date(wallClockAsUtc - zurichOffsetMinutes(new Date(wallClockAsUtc)) * 60000);
  // An Tagen mit Zeitumstellung nochmals mit dem richtigen Offset rechnen
  result = new Date(wallClockAsUtc - zurichOffsetMinutes(result) * 60000);
  return result;
}

/** «18:30» → Zeitpunkt heute um 18:30 Zürcher Zeit, oder null bei ungültiger Eingabe. */
export function todayAt(time: string, now: Date = new Date()): Date | null {
  return dayAt(zurichDay(now), time);
}

const weekdayLong = new Intl.DateTimeFormat('de-CH', { timeZone: 'UTC', weekday: 'long' });
const weekdayShort = new Intl.DateTimeFormat('de-CH', { timeZone: 'UTC', weekday: 'short' });
const dateLong = new Intl.DateTimeFormat('de-CH', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });

function dayAsUtcDate(day: string): Date {
  return new Date(`${day}T12:00:00Z`);
}

/** «Mo» (ohne Punkt) */
export function weekdayAbbr(day: string): string {
  return weekdayShort.format(dayAsUtcDate(day)).replace('.', '');
}

/** Tag des Monats als Zahl, z. B. 7 */
export function dayOfMonth(day: string): number {
  return Number(day.slice(8, 10));
}

/** «Heute», «Morgen», sonst der Wochentag («Mittwoch») */
export function dayTitle(day: string, now: Date = new Date()): string {
  const diff = daysFromToday(day, now);
  if (diff === 0) return 'Heute';
  if (diff === 1) return 'Morgen';
  return weekdayLong.format(dayAsUtcDate(day));
}

/** «Mittwoch, 9. Dezember» */
export function longDate(day: string): string {
  return dateLong.format(dayAsUtcDate(day));
}

/** Für Texte: «heute», «morgen» oder «am Mi 9.12.» */
export function dayPhrase(date: Date, now: Date = new Date()): string {
  const day = zurichDay(date);
  const diff = daysFromToday(day, now);
  if (diff === 0) return 'heute';
  if (diff === 1) return 'morgen';
  return `am ${weekdayAbbr(day)} ${dayOfMonth(day)}.${Number(day.slice(5, 7))}.`;
}

/**
 * Vorschlag für die Startzeit: in etwa 30 Minuten, auf die nächste Viertelstunde gerundet.
 * Spät am Abend höchstens 23:45 (der Vorschlag gilt für heute; andere Tage wählt man im Formular).
 */
export function suggestStart(now: Date = new Date()): Date {
  const quarter = 15 * 60000;
  const candidate = new Date(Math.ceil((now.getTime() + 30 * 60000) / quarter) * quarter);
  if (isToday(candidate, now)) return candidate;
  const latest = todayAt('23:45', now)!;
  return latest.getTime() > now.getTime() ? latest : now;
}

/** «18:30» → { hour: '18', minute: '30' }; Minuten werden auf 5 abgerundet, damit sie in der Auswahl vorkommen. */
export function splitTime(time: string): { hour: string; minute: string } {
  const [h = '00', m = '00'] = time.split(':');
  const minute = Math.floor(Math.min(59, Math.max(0, Number(m) || 0)) / 5) * 5;
  return { hour: h.padStart(2, '0'), minute: String(minute).padStart(2, '0') };
}

/** Tag + «18:30» → «2026-12-02T18:30», für das Zeit-Rad ion-datetime. */
export function isoForDay(day: string, time: string): string {
  const { hour, minute } = splitTime(time);
  return `${day}T${hour}:${minute}`;
}

/** «18:30» → «2026-12-02T18:30» (heute in Zürich), für das Zeit-Rad ion-datetime. */
export function isoForToday(time: string, now: Date = new Date()): string {
  return isoForDay(zurichDay(now), time);
}

/** Wert vom Zeit-Rad («2026-12-02T18:30:00» oder «18:30») → «18:30», sonst null. */
export function timeFromIso(value: string | null | undefined): string | null {
  const match = /(?:T|^)(\d{2}):(\d{2})/.exec(value ?? '');
  return match ? `${match[1]}:${match[2]}` : null;
}

/** Kurze Form für die Zeitachse: «jetzt», «in 25 Min.», «in 2 Std.», «läuft». */
export function relativeShort(start: Date, now: Date = new Date()): string {
  const minutes = Math.round((start.getTime() - now.getTime()) / 60000);
  if (Math.abs(minutes) <= 2) return 'jetzt';
  if (minutes < 0) return 'läuft';
  if (!isToday(start, now)) return dayPhrase(start, now);
  if (minutes < 60) return `in ${minutes} Min.`;
  return `in ${Math.floor(minutes / 60)} Std.`;
}

/** Sortiert nach Startzeit, früheste zuerst (neue Liste, Original bleibt unverändert). */
export function sortByStart<T extends { startsAt: Date }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}
