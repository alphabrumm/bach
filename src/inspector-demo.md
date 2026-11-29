# Inspector Music – Demo
Art: Lernpfad
Kopfbild: anhang:kopf
Kopfbild-Art: klein

## Station: Das Präludium C-Dur untersuchen
Stations-Deko: anhang:deko-noten | rechts
In der App siehst du das **Präludium C-Dur** aus Bachs Wohltemperiertem Klavier. Tippe doppelt in einen Takt und kurz danach auf einen zweiten: Der Abschnitt ist markiert, unten öffnet sich das Analysefenster mit den Harmonien. Mit ▶ spielst du ab, mit dem Finger spulst du waagrecht durch die Noten.

### App-Aufgabe: Den Anfang anhören
Hör dir die markierten Takte 1–4 vollständig an. Wie kehrt die Harmonie zur Tonika zurück?
```vorlage
{"ansicht": "stueck", "stueck": "bwv846p", "markierung": [1, 4], "einstellungen": {"tempo": 70, "bezeichnung": "funktionen"},
 "beschriftungen": [{"name": "Kadenz in C-Dur", "von": 1, "bis": 4}, {"name": "Weg nach G-Dur", "von": 5, "bis": 11}, {"name": "Schluss über dem Orgelpunkt C", "von": 32, "bis": 35}]}
```
Ereignis: abschnitt-gehoert
Tipp: Im Analysefenster auf „Abschnitt spielen“ tippen.
XP: 10

### App-Aufgabe: Eine Harmonie erklären lassen
Tippe im Analysefenster eine Harmonie an und lies, warum die App sie so deutet.
```vorlage
{"ansicht": "stueck", "stueck": "bwv846p", "markierung": [1, 4], "einstellungen": {"bezeichnung": "funktionen"}}
```
Ereignis: akkord-erklaert
Tipp: Die Kästchen mit T, S, D oder Sp sind antippbar – „Warum?“ zeigt die Begründung.
XP: 10

### App-Aufgabe: Den Orgelpunkt beschriften
Im Bass liegt lange ein G. Markiere diese Takte, tippe „＋ Beschriften“ und nenne den Abschnitt „Orgelpunkt“.
```vorlage
{"ansicht": "stueck", "stueck": "bwv846p", "beschriftungen": [{"name": "Kadenz in C-Dur", "von": 1, "bis": 4}, {"name": "Schluss über dem Orgelpunkt C", "von": 32, "bis": 35}]}
```
Ereignis: beschriftung-gesetzt
Prüfung: {"beschriftung": {"von": 24, "bis": 31, "toleranz": 1, "name": "Orgelpunkt"}}
Tipp: Achte auf die tiefste Note in jedem Takt.
XP: 15

### App-Aufgabe: Harmonien selbst bestimmen
Bestimme drei Harmonien aus dem Präludium richtig.
```vorlage
{"ansicht": "harmonien", "stueck": "bwv846p", "harmonieuebung": {"niveau": 1, "antworten": "funktionen"}, "einstellungen": {"optionen": "aus"}}
```
Ereignis: harmonie-richtig
Prüfung: {"ereignis": "harmonie-richtig", "anzahl": 3}
Tipp: Suche zuerst den Grundton: Über welchem Ton liegen die anderen in Terzen?
XP: 15

### App-Aufgabe: Das ganze Präludium hören
Spiel das Präludium einmal vom Anfang bis zum Schluss ab und verfolge die Harmonien mit.
```vorlage
{"ansicht": "stueck", "stueck": "bwv846p", "einstellungen": {"tempo": 100}}
```
Ereignis: stueck-gehoert
Tipp: ▶ oben links startet am Anfang.
XP: 10

### Quiz
? Welcher Ton bildet in den Takten 24–31 den Orgelpunkt?
[x] G
[ ] C
[ ] D

## Station: Tonarten, Noten und Intervalle
Stations-Deko: anhang:deko-zirkel | rechts
Im Quintenzirkel stehen die Tonarten im Abstand einer Quinte. Unter „Notenlesen“ liest du Töne und tippst sie auf der Klaviatur, unter „Intervalle“ übst du Abstände zwischen zwei Tönen: hören, lesen und selbst bauen.

### App-Aufgabe: Die Zieltonart finden
In den Takten 5–11 wandert das Präludium in eine neue Tonart. Tippe sie im Quintenzirkel an.
```vorlage
{"ansicht": "quintenzirkel", "quintenzirkel": {"tonart": "C-Dur", "reiter": "klassisch"}}
```
Ereignis: tonart-gewaehlt
Prüfung: {"tonart": "G-Dur"}
Tipp: Es ist die Tonart der Dominante.
XP: 10

### App-Aufgabe: Eine Kadenz anhören
Spiel in G-Dur eine Kadenz oder Akkordverbindung ab.
```vorlage
{"ansicht": "quintenzirkel", "quintenzirkel": {"tonart": "G-Dur", "reiter": "klassisch"}}
```
Ereignis: verbindung-gespielt
Tipp: Scrolle unter der Tonleiter zu den Verbindungen und tippe ▶.
XP: 10

### App-Aufgabe: Noten lesen
Lies Töne im Violinschlüssel und tippe sie auf der Klaviatur.
```vorlage
{"ansicht": "notenlesen", "notenlesen": {"schluessel": "violin", "aufgabe": "ton", "umfang": "system", "vorzeichen": "keine"}, "einstellungen": {"optionen": "aus"}}
```
Ereignis: note-richtig
Tipp: Die Linien von unten: e – g – h – d – f.
XP: 5

### App-Aufgabe: Intervalle hören
Höre drei Intervalle richtig heraus.
```vorlage
{"ansicht": "intervalle", "intervalle": {"modus": "hoeren", "auswahl": ["k3", "g3", "r5", "r8"], "richtung": "auf"}, "einstellungen": {"optionen": "aus"}}
```
Ereignis: intervall-richtig
Prüfung: {"ereignis": "intervall-richtig", "anzahl": 3}
Tipp: Mit „nochmal“ hörst du das Intervall erneut.
XP: 10

### App-Aufgabe: Intervalle lesen
Benenne drei Intervalle im Notenbild richtig.
```vorlage
{"ansicht": "intervalle", "intervalle": {"modus": "lesen", "auswahl": ["k2", "g2", "k3", "g3", "r4", "r5"], "richtung": "gemischt"}, "einstellungen": {"optionen": "aus"}}
```
Prüfung: {"ereignis": "intervall-richtig", "anzahl": 3}
Tipp: Zähle Linien und Zwischenräume – beide Töne mitzählen.
XP: 10

### App-Aufgabe: Intervalle bauen
Baue zehn Intervalle hintereinander richtig auf der Klaviatur.
```vorlage
{"ansicht": "intervalle", "intervalle": {"modus": "bauen", "auswahl": ["k3", "g3", "r4", "r5"], "richtung": "auf"}, "einstellungen": {"optionen": "aus"}}
```
Ereignis: serie-zehn
Tipp: Große Terz = 4 Halbtöne, kleine Terz = 3, reine Quinte = 7.
XP: 15

## Anhang
kopf: <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><rect width="200" height="200" rx="28" fill="#f5eddb"/><g stroke="#6b5843" stroke-width="2.2"><path d="M22 70h156M22 84h156M22 98h156M22 112h156M22 126h156"/></g><g fill="#2b2119"><ellipse cx="52" cy="119" rx="9" ry="6.5" transform="rotate(-20 52 119)"/><ellipse cx="80" cy="105" rx="9" ry="6.5" transform="rotate(-20 80 105)"/><ellipse cx="108" cy="91" rx="9" ry="6.5" transform="rotate(-20 108 91)"/></g><g stroke="#2b2119" stroke-width="3"><path d="M60 117V70M88 103V56M116 89V44"/><path d="M60 70l56-26" stroke-width="7"/></g><circle cx="128" cy="112" r="34" fill="rgba(201,164,92,.18)" stroke="#9b2d2a" stroke-width="9"/><path d="M152 136l26 26" stroke="#9b2d2a" stroke-width="13" stroke-linecap="round"/><ellipse cx="128" cy="112" rx="9" ry="6.5" transform="rotate(-20 128 112)" fill="#2d4f86"/></svg>
deko-noten: <svg viewBox="0 0 80 300" xmlns="http://www.w3.org/2000/svg"><g stroke="#c9a45c" stroke-width="1.6"><path d="M16 0v300M28 0v300M40 0v300M52 0v300M64 0v300"/></g><g fill="#2b2119"><ellipse cx="34" cy="52" rx="7" ry="5" transform="rotate(-70 34 52)"/><ellipse cx="46" cy="118" rx="7" ry="5" transform="rotate(-70 46 118)"/><ellipse cx="22" cy="190" rx="7" ry="5" transform="rotate(-70 22 190)"/></g><g stroke="#2b2119" stroke-width="2.4"><path d="M32 46H8M44 112H20M20 184H2"/></g><ellipse cx="58" cy="254" rx="7" ry="5" transform="rotate(-70 58 254)" fill="#9b2d2a"/><path d="M40 286c0-8 10-12 10-20" fill="none" stroke="#2f6b4f" stroke-width="3" stroke-linecap="round"/></svg>
deko-zirkel: <svg viewBox="0 0 80 300" xmlns="http://www.w3.org/2000/svg"><path d="M40 0v40" stroke="#c9a45c" stroke-width="2"/><circle cx="40" cy="78" r="36" fill="#f5eddb" stroke="#6b5843" stroke-width="2.5"/><circle cx="40" cy="78" r="18" fill="none" stroke="#6b5843" stroke-width="1.6"/><path d="M40 42A36 36 0 0 1 65.5 52.5L52.7 65.3A18 18 0 0 0 40 60z" fill="#2f6b4f" opacity=".75"/><g stroke="#c9a45c" stroke-width="1.4"><path d="M40 42v18M40 96v18M4 78h18M58 78h18"/></g><path d="M40 114v86" stroke="#c9a45c" stroke-width="2"/><path d="M22 236a18 18 0 0 1 36 0" fill="none" stroke="#2b2119" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="234" r="4.5" fill="#2b2119"/><path d="M40 252v48" stroke="#c9a45c" stroke-width="2"/></svg>
