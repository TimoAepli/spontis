# Changelog – spontis

Hier steht jede Änderung am Prototyp mit Grund.
Ab den Tests mit der Zielgruppe (03.–05.12.2026) gilt das Format:

> **Rückmeldung aus Test → Anpassung**

## Entscheide vor den Tests

### 25.11.2026
- **Login nur mit Benutzername statt E-Mail (Magic Link)**
  Entscheid im Team → Registrierung mit eindeutigem Benutzernamen und Vorname, ohne E-Mail und ohne Passwort (Supabase «Anonymous Sign-In»).
  Grund: möglichst schneller Einstieg für Testpersonen, kein E-Mail-Versand nötig.
  Kompromiss: Das Konto ist an den Browser gebunden.
- **Demo-Modus lokal statt in der Datenbank**
  Beispieldaten kommen aus dem App-Code und werden nie in Supabase gespeichert.
  Grund: Demo- und echte Daten können so nicht vermischt werden, und die Pitch-Demo funktioniert auch mit schlechtem WLAN.
- **Ionic 8 mit Angular 21, Node 24 oder neuer**
  Grund: Ionic 8 entspricht dem Auftrag, Angular 21 ist die neueste Version, die Ionic 8 sicher unterstützt.
  Node wurde auf 26 aktualisiert, weil npm 10.5 beim Installieren abstürzte.

- **Veröffentlicht auf https://spontis-sg.netlify.app**
  Netlify-Team-Login für diese Website ausgeschaltet, damit Testpersonen die App ohne Konto öffnen können.
  Das Abzeichen «Powered by Netlify» ist im Gratis-Plan Pflicht. Es bekommt einen eigenen Streifen unter der App, damit es keine Knöpfe verdeckt.

## Nach den Tests

### Erste Tests im Team (25.11.2026)

- **Rückmeldung aus Test:** Wer einen Link bekommt, muss sich zuerst registrieren, bevor er beitreten kann. Das hält Leute ab.
  **→ Anpassung:** Ein geteilter Link öffnet die Aktivität auch ohne Konto. Beitreten geht als **Gast** nur mit einem Anzeigenamen. Gäste können später im Profil einen Benutzernamen wählen.

- **Rückmeldung aus Test:** Das Konto geht verloren, wenn man den Browser löscht oder das Handy wechselt.
  **→ Anpassung:** Im Profil kann man unter «Konto sichern» E-Mail und Passwort hinterlegen. Neue Seite **«Anmelden»** (`/login`). Registrieren bleibt bei Benutzername und Anzeigename. «Vorname» heisst neu «Anzeigename».

- **Rückmeldung aus Test:** «Nur Freunde»-Aktivitäten lassen sich nicht in einen Gruppenchat teilen, weil dort nicht alle befreundet sind.
  **→ Anpassung:** Wer den Link hat, sieht die Aktivität und kann beitreten, auch ohne Freundschaft. In «Entdecken» erscheinen «Nur Freunde»-Aktivitäten weiterhin nur für Freunde. Wer beigetreten ist, sieht die Aktivität danach auch dort.

- **Rückmeldung aus Test:** Über einen Link kommen oft neue Leute dazu, aber man wird nicht automatisch befreundet.
  **→ Anpassung:** Wer angemeldet einen Link öffnet und mit dem Ersteller noch nicht befreundet ist, bekommt ein Pop-up «Mit Lea befreundet sein?» mit «Anfrage senden». Es erscheint pro Person einmal pro Sitzung.

- **Rückmeldung aus Test:** Gäste sollen nur die Eventseite sehen, die sie per Link geöffnet haben.
  **→ Anpassung:** Gäste werden von allen anderen Seiten (Entdecken, Profil, Erstellen, Einladungslinks) zur Registrierung umgeleitet. Dort wählen sie einen Benutzernamen, ihr Anzeigename ist vorausgefüllt. Das Gast-Konto wird so zum vollen Konto, und die Zusagen bleiben erhalten.

- **Rückmeldung aus Test:** Gäste sollen keine Pop-ups für Freundschaftsanfragen erhalten.
  **→ Anpassung:** Das Pop-up «Mit … befreundet sein?» erscheint nur noch für volle Konten.

- **Rückmeldung aus Test:** Auf der Eventseite soll für Gäste statt «Zurück» ein Knopf «Registrieren» stehen.
  **→ Anpassung:** Gäste und Besucher ohne Konto sehen oben links «Registrieren». Nach der Registrierung geht es zurück zur Eventseite.

- **Rückmeldung aus Test:** In den Eingabefeldern bei Registrierung und Konto stehen Beispiele wie «z. B. lea_sg». Das verwirrt.
  **→ Anpassung:** Die Felder zeigen nur noch ihren Namen («Benutzername», «Anzeigename», «E-Mail», «Passwort», «Einladungscode»). Benutzernamen werden weiterhin klein gespeichert (Entscheid Team).

### Tests vom 02.12.2026

- **Rückmeldung aus Test:** In «Entdecken» ist nicht ersichtlich, was von Freunden kommt und wo Freunde mitmachen.
  **→ Anpassung:** Liste und Karte sind gruppiert: «Von Freunden», «Mit Freunden» (Freunde machen mit), «Öffentlich», dazu «Von dir». Filter oben gelten für Liste und Karte. Auf der Karte hat jede Gruppe eine eigene Pin-Farbe. Die Aktivität zeigt «Mit Sara und Luca».

- **Rückmeldung aus Test:** Eigene Aktivitäten lassen sich nicht mehr ändern.
  **→ Anpassung:** Auf der eigenen Aktivität gibt es «Bearbeiten». Das Formular ist vorausgefüllt. Die Datenbank erlaubt das nur dem Ersteller.

- **Rückmeldung aus Test:** Es braucht neben der Mindestanzahl auch ein Personenlimit.
  **→ Anpassung:** Schalter «Personenlimit» beim Erstellen (bis 50 Personen). Ist es erreicht, steht «Ausgebucht» und niemand kann mehr beitreten, auch nicht über die API.

- **Rückmeldung aus Test:** Sichtbarkeit zu grob.
  **→ Anpassung:** Drei Stufen: «Nur Freunde», neu «Freunde von Freunden» und «Öffentlich» (statt «Alle in der Nähe», ohne 15-km-Umkreis). Mit «Später ändern» wechselt die Sichtbarkeit nach einer gewählten Zeit (30 Min. bis 3 Std.) automatisch, z. B. zuerst nur Freunde, nach 1 Std. öffentlich.

- **Rückmeldung aus Test:** Die Zeitwahl (zwei Auswahlfelder) sieht nicht schön aus.
  **→ Anpassung:** Zeit-Rad direkt im Formular (Ionic «ion-datetime»), fest im 24-Stunden-Format mit Minuten in 5er-Schritten, im neuen Design. Die Schnellwahl («in 30 Min.» usw.) steht darüber und stellt das Rad mit ein.

- **Rückmeldung aus Test:** Das Zeit-Rad im Formular ist viel zu gross. Lieber wieder das kompakte Feld wie früher, nur ohne AM/PM.
  **→ Anpassung:** Kompaktes Zeitfeld («12:30») neben der Schnellwahl wie früher. Antippen öffnet ein kleines Pop-up mit dem Rad, fest im 24-Stunden-Format.

- **Neues Logo vom Team → komplettes Redesign der App.**
  Ziel: professionell und eigenständig statt «KI-generiert».
  - Farben aus dem Logo: Nachtblau für Text und Struktur, Orange nur für das, was etwas auslöst (Plus, «Ich bin dabei», «Findet statt»).
  - Schriften: Fredoka (rund wie der Logo-Schriftzug) für Titel und Zahlen, Figtree für Text.
  - Logo auf Registrieren und Anmelden, Schriftzug im Kopf von «Entdecken», neue App-Icons aus dem Bildzeichen.
  - «Entdecken» als Tagesprogramm: Uhrzeit links als Zeitachse, Aktivität rechts.
  - Zusagen als Segmente (ein Feld pro benötigte Person). «Findet statt» mit den drei Strahlen aus dem Logo.
  - Linien-Icons statt Emojis für Kategorien, Ort, Ersteller und Sichtbarkeit. Ruhigere Karte (gedämpfte OpenStreetMap) mit Pins, die Icon und Uhrzeit zeigen.

- **Rückmeldung aus Test:** Die Zeitwahl beim Erstellen zeigt auf manchen Handys AM/PM statt 00:00–23:59.
  **→ Anpassung:** Statt der eingebauten Zeitwahl des Handys (abhängig von dessen Spracheinstellung) gibt es eine eigene Auswahl: Stunde 00–23 und Minute in 5er-Schritten, angezeigt als «18 : 30 Uhr». Die Schnellwahl («in 30 Min.» usw.) bleibt.

- **Rückmeldung aus Test:** Das Abzeichen «Powered by Netlify» stört und wirkt unprofessionell.
  **→ Anpassung:** Hosting zu **Vercel** gewechselt (gratis, ohne Abzeichen). Neue Adresse: **https://spontis-sg.vercel.app**. Der Streifen für das Abzeichen ist entfernt, die App geht wieder bis zum unteren Rand.

- **Rückmeldung aus Test:** Den Anzeigenamen kann man nach der Registrierung nicht mehr ändern.
  **→ Anpassung:** Im Profil steht neben dem Namen «Ändern». Der neue Anzeigename (1–40 Zeichen) wird gespeichert und erscheint überall, wo der Name vorkommt (Zusagen, Freunde, Ersteller).

- **Rückmeldung aus Test:** Der Hinweis «Du bist als Gast dabei …» auf der Registrierungsseite verwirrt.
  **→ Anpassung:** Hinweis entfernt. Die Registrierungsseite zeigt für alle denselben Text «Heute spontan etwas unternehmen.».

- **Rückmeldung aus Test:** Man kann nur für heute etwas erstellen. Manche Treffen (z. B. am Wochenende) plant man ein paar Tage vorher.
  **→ Anpassung:** Aktivitäten lassen sich bis **7 Tage im Voraus** erstellen. Beim Erstellen gibt es einen Tagesstreifen («Heute», «Morgen», «Mi 9.» …), die Schnellwahl («in 30 Min.») erscheint nur für heute. «Entdecken» hat oben denselben Streifen: Ein Punkt zeigt, an welchem Tag etwas los ist, Liste und Karte zeigen den gewählten Tag. Teilen-Text und Detailseite nennen den Tag («morgen 18:30», «am Sa 12.12.»). Die Datenbank erlaubt neu heute bis in 7 Tagen (Migration `20261206120000_week_ahead.sql`).

- **Rückmeldung aus Test:** In «Entdecken» muss man die Aktivitäten suchen, bei denen man schon zugesagt hat.
  **→ Anpassung:** Die Liste beginnt mit dem Abschnitt «Du bist dabei» (inkl. eigener Aktivitäten). Danach folgen die übrigen Gruppen. Innerhalb jedes Abschnitts sind die Aktivitäten zeitlich geordnet.

- **Rückmeldung aus Test:** Beim Erstellen fällt einem oft nicht spontan ein Titel und ein passender Treffpunkt ein.
  **→ Anpassung:** Unter dem Titel erscheint ein Slider mit Vorschlägen (z. B. «Volleyball · Kreuzbleiche», «Feierabendbier · Gallusplatz»). Gezeigt werden Vorschläge der gewählten Kategorie, passende zum eingegebenen Titel zuerst (auch über Suchwörter wie «bier» oder «bbq»). Antippen überschreibt Titel und Treffpunkt und setzt die Karte. Beim Bearbeiten gibt es keine Vorschläge.
