import { addDays, dayAt, zurichDay } from '../logic/time';
import { Category, Friend, Participant, Profile, Visibility } from '../models';

/**
 * Beispieldaten für den Demo-Modus rund um St. Gallen.
 * Alle IDs beginnen mit «demo-», damit sie nie mit echten Daten verwechselt werden.
 * Die Zeiten werden relativ zu «jetzt» berechnet, damit die Demo zu jeder Tageszeit passt.
 */

export const DEMO_ME: Profile = {
  id: 'demo-me',
  username: 'lena_sg',
  first_name: 'Lena',
  invite_code: 'DE0001',
};

/** Demo-Personen: Freunde von Lena und Leute aus der Nähe. */
export const DEMO_PEOPLE = {
  jonas: { id: 'demo-jonas', firstName: 'Jonas', username: 'jonas.k', code: 'DE0002' },
  sara: { id: 'demo-sara', firstName: 'Sara', username: 'sara_sg', code: 'DE0003' },
  luca: { id: 'demo-luca', firstName: 'Luca', username: 'luca99', code: 'DE0004' },
  nina: { id: 'demo-nina', firstName: 'Nina', username: 'nina.b', code: 'DE0005' },
  elena: { id: 'demo-elena', firstName: 'Elena', username: 'elena_m', code: 'DE0006' },
  noah: { id: 'demo-noah', firstName: 'Noah', username: 'noah.run', code: 'DE0007' },
  mia: { id: 'demo-mia', firstName: 'Mia', username: 'mia_sg', code: 'DE0008' },
  timo: { id: 'demo-timo', firstName: 'Timo', username: 'timo.climb', code: 'DE0009' },
  lara: { id: 'demo-lara', firstName: 'Lara', username: 'lara_l', code: 'DE000A' },
  dario: { id: 'demo-dario', firstName: 'Dario', username: 'dario_d', code: 'DE000B' },
  selin: { id: 'demo-selin', firstName: 'Selin', username: 'selin.s', code: 'DE000C' },
  ben: { id: 'demo-ben', firstName: 'Ben', username: 'ben_sg', code: 'DE000D' },
} as const;

type PersonKey = keyof typeof DEMO_PEOPLE;

export interface DemoActivity {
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
  maxParticipants: number | null;
  visibility: Visibility;
  visibilityAfter: Visibility | null;
  visibilitySwitchAt: Date | null;
  isSponsored: boolean;
  participants: Participant[];
}

export interface DemoSeed {
  activities: DemoActivity[];
  friends: Friend[];
}

/** Startzeit: jetzt + Minuten, auf 5 Minuten gerundet. */
function inMinutes(now: Date, minutes: number): Date {
  const fiveMin = 5 * 60000;
  return new Date(Math.round((now.getTime() + minutes * 60000) / fiveMin) * fiveMin);
}

function person(key: PersonKey, joinedAt: Date): Participant {
  return { userId: DEMO_PEOPLE[key].id, firstName: DEMO_PEOPLE[key].firstName, joinedAt };
}

export function buildDemoSeed(now: Date = new Date()): DemoSeed {
  const earlier = new Date(now.getTime() - 40 * 60000);

  const make = (
    id: string,
    creator: PersonKey,
    category: Category,
    title: string,
    /** Minuten ab jetzt, oder ein fester Zeitpunkt (für spätere Tage) */
    start: number | Date,
    place: { name: string; lat: number; lng: number },
    min: number,
    visibility: Visibility,
    others: PersonKey[],
    extra: { max?: number; after?: Visibility; switchInMin?: number } = {},
  ): DemoActivity => ({
    id: `demo-${id}`,
    creatorId: DEMO_PEOPLE[creator].id,
    creatorFirstName: DEMO_PEOPLE[creator].firstName,
    creatorInviteCode: DEMO_PEOPLE[creator].code,
    category,
    title,
    startsAt: typeof start === 'number' ? inMinutes(now, start) : start,
    lat: place.lat,
    lng: place.lng,
    placeName: place.name,
    minParticipants: min,
    maxParticipants: extra.max ?? null,
    visibility,
    visibilityAfter: extra.after ?? null,
    visibilitySwitchAt: extra.after ? inMinutes(now, extra.switchInMin ?? 60) : null,
    isSponsored: false,
    participants: [creator, ...others].map((k) => person(k, earlier)),
  });

  // Gruppen für die Vorführung:
  //   Von Freunden: Thai (Luca), Volleyball (Jonas), Feierabendbier (Sara), Spieleabend (Mia)
  //   Mit Freunden: Bouldern (Timo, Sara macht mit), Open Stage (Elena, Nina macht mit)
  //   Öffentlich:   Joggen (Noah)
  //   Später:       Grillieren morgen (Jonas), Wanderung in 3 Tagen (Noah), Kino in 5 Tagen (Sara)
  const inDays = (days: number, time: string) => dayAt(addDays(zurichDay(now), days), time)!;
  const activities: DemoActivity[] = [
    make('thai', 'luca', 'essen', 'Zmittag Thai am Marktplatz', 25,
      { name: 'Marktplatz', lat: 47.4245, lng: 9.3767 }, 2, 'friends', ['sara'], { max: 4 }),
    make('joggen', 'noah', 'sport', 'Joggen um die Drei Weieren', 45,
      { name: 'Drei Weieren', lat: 47.4166, lng: 9.3845 }, 2, 'public', []),
    make('volleyball', 'jonas', 'sport', 'Volleyball auf der Kreuzbleiche', 75,
      { name: 'Kreuzbleiche', lat: 47.4262, lng: 9.3611 }, 6, 'public', ['sara', 'luca', 'nina'], { max: 8 }),
    make('bier', 'sara', 'ausgang', 'Feierabendbier im Klosterviertel', 120,
      { name: 'Gallusplatz', lat: 47.4233, lng: 9.3766 }, 3, 'friends', ['nina'], { after: 'public', switchInMin: 60 }),
    make('bouldern', 'timo', 'sport', 'Bouldern – wer kommt mit?', 180,
      { name: 'Boulderhalle Kreuzbleiche', lat: 47.4212, lng: 9.3555 }, 3, 'public', ['lara', 'sara'], { max: 6 }),
    make('openstage', 'elena', 'kultur', 'Open Stage im Palace', 240,
      { name: 'Palace, Blumenbergplatz', lat: 47.4252, lng: 9.372 }, 4, 'friends_of_friends', ['nina']),
    make('spiele', 'mia', 'anderes', 'Spieleabend mit Pizza', 300,
      { name: 'Linsebühl', lat: 47.4271, lng: 9.3843 }, 4, 'friends', ['jonas'], { max: 6 }),
    make('grill', 'jonas', 'essen', 'Grillieren an der Sitter', inDays(1, '18:30'),
      { name: 'Sitter beim Kubel', lat: 47.4022, lng: 9.3245 }, 4, 'friends', ['luca']),
    make('wandern', 'noah', 'sport', 'Wanderung auf den Freudenberg', inDays(3, '10:00'),
      { name: 'Bahnhof St. Gallen', lat: 47.4233, lng: 9.3697 }, 3, 'public', ['lara'], { max: 10 }),
    make('kino', 'sara', 'kultur', 'Kino im Kinok', inDays(5, '20:15'),
      { name: 'Kinok, Lokremise', lat: 47.4218, lng: 9.3658 }, 3, 'friends', []),
  ];

  const friend = (key: PersonKey, status: Friend['status'], direction: Friend['direction']): Friend => ({
    userId: DEMO_PEOPLE[key].id,
    firstName: DEMO_PEOPLE[key].firstName,
    username: DEMO_PEOPLE[key].username,
    status,
    direction,
  });

  const friends: Friend[] = [
    friend('jonas', 'accepted', 'outgoing'),
    friend('sara', 'accepted', 'incoming'),
    friend('luca', 'accepted', 'outgoing'),
    friend('nina', 'accepted', 'incoming'),
    friend('mia', 'accepted', 'incoming'),
    friend('ben', 'pending', 'incoming'),
  ];

  return { activities, friends };
}

/** Reihenfolge, in der simulierte Personen beitreten (Freunde zuerst). */
export const DEMO_JOIN_ORDER: PersonKey[] = ['jonas', 'sara', 'nina', 'luca', 'mia', 'dario', 'selin', 'lara', 'noah', 'timo', 'elena', 'ben'];
