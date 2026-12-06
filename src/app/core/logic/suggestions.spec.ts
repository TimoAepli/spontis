import { matchesTitle, SUGGESTIONS, suggestionsFor } from './suggestions';

describe('Vorschläge beim Erstellen', () => {
  it('zeigt nur Vorschläge der gewählten Kategorie', () => {
    const list = suggestionsFor('kultur', '');
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((s) => s.category === 'kultur')).toBe(true);
  });

  it('ohne Kategorie alle Vorschläge', () => {
    expect(suggestionsFor(null, '')).toHaveLength(SUGGESTIONS.length);
  });

  it('passende zum Titel kommen zuerst', () => {
    const list = suggestionsFor('ausgang', 'bier');
    expect(list[0].title).toBe('Feierabendbier');
    expect(list.length).toBe(SUGGESTIONS.filter((s) => s.category === 'ausgang').length);
  });

  it('findet über Suchwörter, ohne Gross/klein und Akzente', () => {
    const grill = SUGGESTIONS.find((s) => s.title === 'Grillieren an der Sitter')!;
    expect(matchesTitle(grill, 'BBQ')).toBe(true);
    expect(matchesTitle(grill, 'Grill')).toBe(true);
    const apero = SUGGESTIONS.find((s) => s.title === 'Apéro am Marktplatz')!;
    expect(matchesTitle(apero, 'apero')).toBe(true);
  });

  it('einzelne Buchstaben und unpassende Wörter zählen nicht', () => {
    const volley = SUGGESTIONS.find((s) => s.title === 'Volleyball')!;
    expect(matchesTitle(volley, 'v')).toBe(false);
    expect(matchesTitle(volley, 'Volleyball Kino')).toBe(false);
  });

  it('jeder Vorschlag hat Titel, Ort und Koordinaten in St. Gallen', () => {
    for (const s of SUGGESTIONS) {
      expect(s.title.length).toBeGreaterThan(1);
      expect(s.placeName.length).toBeGreaterThan(1);
      expect(s.lat).toBeGreaterThan(47.38);
      expect(s.lat).toBeLessThan(47.46);
      expect(s.lng).toBeGreaterThan(9.3);
      expect(s.lng).toBeLessThan(9.45);
    }
  });
});
