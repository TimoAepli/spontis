import { Category } from '../models';

/** Vorschlag beim Erstellen: Titel und Treffpunkt in St. Gallen. */
export interface Suggestion {
  category: Category;
  title: string;
  placeName: string;
  lat: number;
  lng: number;
  /** Weitere Suchwörter, z. B. «bier» für Feierabendbier */
  keywords?: string[];
}

// Treffpunkte (Koordinaten aus OpenStreetMap / Nominatim)
const P = {
  kreuzbleiche: { placeName: 'Kreuzbleiche', lat: 47.4195, lng: 9.3615 },
  dreiWeieren: { placeName: 'Drei Weieren', lat: 47.4214, lng: 9.3873 },
  marktplatz: { placeName: 'Marktplatz', lat: 47.4258, lng: 9.3752 },
  gallusplatz: { placeName: 'Gallusplatz', lat: 47.4226, lng: 9.376 },
  klosterhof: { placeName: 'Klosterhof', lat: 47.4228, lng: 9.3764 },
  palace: { placeName: 'Palace', lat: 47.4266, lng: 9.3731 },
  spisertor: { placeName: 'Spisertor', lat: 47.4248, lng: 9.3796 },
  lokremise: { placeName: 'Lokremise', lat: 47.4216, lng: 9.3657 },
  bahnhof: { placeName: 'Bahnhof St. Gallen', lat: 47.4233, lng: 9.3698 },
  sitter: { placeName: 'Sitter beim Kubel', lat: 47.4022, lng: 9.3245 },
  stadtpark: { placeName: 'Stadtpark', lat: 47.4278, lng: 9.3825 },
} as const;

export const SUGGESTIONS: readonly Suggestion[] = [
  // Sport
  { category: 'sport', title: 'Volleyball', ...P.kreuzbleiche, keywords: ['beachvolleyball', 'ball'] },
  { category: 'sport', title: 'Fussball', ...P.kreuzbleiche, keywords: ['tschutten', 'ball', 'match'] },
  { category: 'sport', title: 'Joggen um die Drei Weieren', ...P.dreiWeieren, keywords: ['laufen', 'rennen', 'run'] },
  { category: 'sport', title: 'Schwimmen', ...P.dreiWeieren, keywords: ['baden', 'weier', 'see'] },
  { category: 'sport', title: 'Tischtennis', ...P.stadtpark, keywords: ['pingpong', 'ping', 'pong'] },
  { category: 'sport', title: 'Velotour an die Sitter', ...P.sitter, keywords: ['velo', 'bike', 'fahrrad'] },

  // Ausgang
  { category: 'ausgang', title: 'Feierabendbier', ...P.gallusplatz, keywords: ['bier', 'drink', 'trinken'] },
  { category: 'ausgang', title: 'Apéro am Marktplatz', ...P.marktplatz, keywords: ['apero', 'wein', 'drink'] },
  { category: 'ausgang', title: 'Drinks im Klosterviertel', ...P.gallusplatz, keywords: ['bar', 'cocktail', 'trinken'] },
  { category: 'ausgang', title: 'Bar-Abend am Spisertor', ...P.spisertor, keywords: ['bar', 'bier', 'party'] },

  // Essen
  { category: 'essen', title: 'Zmittag am Marktplatz', ...P.marktplatz, keywords: ['mittagessen', 'lunch', 'essen'] },
  { category: 'essen', title: 'Grillieren an der Sitter', ...P.sitter, keywords: ['grill', 'bbq', 'braten', 'bratwurst'] },
  { category: 'essen', title: 'Pizza essen', ...P.spisertor, keywords: ['pizza', 'znacht', 'abendessen'] },
  { category: 'essen', title: 'Kaffee am Gallusplatz', ...P.gallusplatz, keywords: ['kafi', 'coffee', 'kuchen'] },
  { category: 'essen', title: 'Picknick im Stadtpark', ...P.stadtpark, keywords: ['picnic', 'park'] },

  // Kultur
  { category: 'kultur', title: 'Kino in der Lokremise', ...P.lokremise, keywords: ['film', 'kinok', 'movie'] },
  { category: 'kultur', title: 'Konzert im Palace', ...P.palace, keywords: ['musik', 'live', 'band', 'gig'] },
  { category: 'kultur', title: 'Stiftsbibliothek besuchen', ...P.klosterhof, keywords: ['museum', 'kloster', 'bibliothek'] },
  { category: 'kultur', title: 'Ausstellung in der Lokremise', ...P.lokremise, keywords: ['kunst', 'museum', 'galerie'] },

  // Anderes
  { category: 'anderes', title: 'Spieleabend', ...P.spisertor, keywords: ['brettspiel', 'spiele', 'games'] },
  { category: 'anderes', title: 'Jassen', ...P.gallusplatz, keywords: ['karten', 'jass', 'spielen'] },
  { category: 'anderes', title: 'Spaziergang im Stadtpark', ...P.stadtpark, keywords: ['spazieren', 'laufen', 'park'] },
  { category: 'anderes', title: 'Zusammen lernen', ...P.bahnhof, keywords: ['lernen', 'hausaufgaben', 'prüfung', 'schule'] },
];

/** Klein, ohne Akzente/Umlaute-Punkte, nur Buchstaben und Ziffern als Wörter. */
function words(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0);
}

/** Passt der eingegebene Titel? Jedes Wort (ab 2 Zeichen) muss ein Wort des Vorschlags anfangen oder darin vorkommen. */
export function matchesTitle(s: Suggestion, title: string): boolean {
  const query = words(title).filter((w) => w.length >= 2);
  if (query.length === 0) return false;
  const haystack = words([s.title, s.placeName, ...(s.keywords ?? [])].join(' '));
  return query.every((q) => haystack.some((h) => h.includes(q)));
}

/**
 * Vorschläge für das Formular: nur die gewählte Kategorie (ohne Kategorie alle),
 * passende zum eingegebenen Titel zuerst, danach die übrigen.
 */
export function suggestionsFor(
  category: Category | null,
  title: string,
  all: readonly Suggestion[] = SUGGESTIONS,
): Suggestion[] {
  const inCategory = category ? all.filter((s) => s.category === category) : [...all];
  const matching = inCategory.filter((s) => matchesTitle(s, title));
  return [...matching, ...inCategory.filter((s) => !matching.includes(s))];
}
