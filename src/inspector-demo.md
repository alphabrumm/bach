# Inspector Music – Demo
Art: Lernpfad
Kopfbild: anhang:kopf
Kopfbild-Art: klein

## Station: Das Präludium C-Dur untersuchen
Stations-Deko: anhang:deko-station
In der App siehst du das **Präludium C-Dur** aus Bachs Wohltemperiertem Klavier. Tippe einen Takt an und kurz danach einen zweiten: Dann ist der Abschnitt markiert, und unten erscheint das Analysefenster mit den Harmonien. Mit ▶ spielst du ab, mit dem Finger kannst du waagrecht durch die Noten spulen.
Deko: anhang:deko-fermate

### App-Aufgabe: Den Anfang anhören
Hör dir die markierten Takte 1–4 vollständig an. Achte darauf, wie die Harmonie zur Tonika zurückkehrt.
```vorlage
{"ansicht": "stueck", "stueck": "bwv846p", "markierung": [1, 4], "einstellungen": {"tempo": 70, "bezeichnung": "funktionen"},
 "beschriftungen": [{"name": "Kadenz in C-Dur", "von": 1, "bis": 4}, {"name": "Weg nach G-Dur", "von": 5, "bis": 11}, {"name": "Schluss über dem Orgelpunkt C", "von": 32, "bis": 35}]}
```
Prüfung: {"abgespielt": {"von": 1, "bis": 4}}
Tipp: Im Analysefenster auf „Abschnitt spielen“ tippen.
XP: 10

### App-Aufgabe: Harmonien erklären lassen
Tippe im Analysefenster zwei Harmonien an und lies, warum die App sie so deutet.
```vorlage
{"ansicht": "stueck", "stueck": "bwv846p", "markierung": [1, 4], "einstellungen": {"bezeichnung": "funktionen"}}
```
Prüfung: {"ereignis": "akkord-erklaert", "anzahl": 2}
Tipp: Die Kästchen mit T, S, D oder Sp sind antippbar.
XP: 10

### App-Aufgabe: Den Orgelpunkt beschriften
Im Bass liegt lange ein G. Markiere diese Takte, tippe „＋ Beschriften“ und nenne den Abschnitt „Orgelpunkt“.
```vorlage
{"ansicht": "stueck", "stueck": "bwv846p", "beschriftungen": [{"name": "Kadenz in C-Dur", "von": 1, "bis": 4}, {"name": "Schluss über dem Orgelpunkt C", "von": 32, "bis": 35}]}
```
Prüfung: {"beschriftung": {"von": 24, "bis": 31, "toleranz": 1, "name": "Orgelpunkt"}}
Tipp: Achte auf die tiefste Note in jedem Takt.
XP: 15

### App-Aufgabe: Harmonien selbst bestimmen
Bestimme drei Harmonien aus dem Präludium richtig.
```vorlage
{"ansicht": "harmonien", "stueck": "bwv846p", "harmonieuebung": {"niveau": 1, "antworten": "funktionen"}}
```
Prüfung: {"ereignis": "harmonie-richtig", "anzahl": 3}
Tipp: Suche zuerst den Grundton: Über welchem Ton liegen die anderen in Terzen?
XP: 15

### Quiz
? Welcher Ton bildet in den Takten 24–31 den Orgelpunkt?
[x] G
[ ] C
[ ] D

## Station: Tonarten und Intervalle
Stations-Deko: anhang:deko-zirkel
Im Quintenzirkel stehen die Tonarten im Abstand einer Quinte. Unter „Intervalle“ übst du Abstände zwischen zwei Tönen: hören, lesen und selbst bauen. Notenlesen und Harmonien bestimmen findest du auf der Startseite der App.

### App-Aufgabe: Die Zieltonart finden
In den Takten 5–11 wandert das Präludium in eine neue Tonart. Tippe sie im Quintenzirkel an.
```vorlage
{"ansicht": "quintenzirkel", "quintenzirkel": {"tonart": "C-Dur", "reiter": "klassisch"}}
```
Prüfung: {"tonart": "G-Dur"}
Tipp: Es ist die Tonart der Dominante.
XP: 10

### App-Aufgabe: Intervalle hören
Höre drei Intervalle richtig heraus.
```vorlage
{"ansicht": "intervalle", "intervalle": {"modus": "hoeren", "auswahl": ["k3", "g3", "r5", "r8"], "richtung": "auf"}}
```
Prüfung: {"ereignis": "intervall-richtig", "anzahl": 3}
Tipp: Mit „nochmal“ hörst du das Intervall erneut.
XP: 10

### App-Aufgabe: Intervalle lesen
Benenne drei Intervalle im Notenbild richtig.
```vorlage
{"ansicht": "intervalle", "intervalle": {"modus": "lesen", "auswahl": ["k2", "g2", "k3", "g3", "r4", "r5"], "richtung": "gemischt"}}
```
Prüfung: {"ereignis": "intervall-richtig", "anzahl": 3}
Tipp: Zähle die Linien und Zwischenräume – beide Töne mitzählen.
XP: 10

### App-Aufgabe: Intervalle bauen
Baue drei Intervalle auf der Klaviatur richtig.
```vorlage
{"ansicht": "intervalle", "intervalle": {"modus": "bauen", "auswahl": ["k3", "g3", "r4", "r5"], "richtung": "auf"}}
```
Prüfung: {"ereignis": "intervall-richtig", "anzahl": 3}
Tipp: Große Terz = 4 Halbtöne, kleine Terz = 3, reine Quinte = 7.
XP: 15

## Anhang
kopf: <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><rect width="200" height="200" rx="28" fill="#f5eddb"/><g stroke="#6b5843" stroke-width="2.2"><path d="M22 70h156M22 84h156M22 98h156M22 112h156M22 126h156"/></g><g fill="#2b2119"><ellipse cx="52" cy="119" rx="9" ry="6.5" transform="rotate(-20 52 119)"/><ellipse cx="80" cy="105" rx="9" ry="6.5" transform="rotate(-20 80 105)"/><ellipse cx="108" cy="91" rx="9" ry="6.5" transform="rotate(-20 108 91)"/></g><g stroke="#2b2119" stroke-width="3"><path d="M60 117V70M88 103V56M116 89V44"/><path d="M60 70l56-26" stroke-width="7"/></g><circle cx="128" cy="112" r="34" fill="rgba(201,164,92,.18)" stroke="#9b2d2a" stroke-width="9"/><path d="M152 136l26 26" stroke="#9b2d2a" stroke-width="13" stroke-linecap="round"/><ellipse cx="128" cy="112" rx="9" ry="6.5" transform="rotate(-20 128 112)" fill="#2d4f86"/></svg>
deko-station: <svg viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#c9a45c" stroke-width="2"><path d="M20 60h160"/><path d="M60 52h80M60 68h80" stroke-width="1"/></g><g fill="#9b2d2a"><path d="M100 30c-10 0-18 7-18 16 0 12 18 22 18 30 0-8 18-18 18-30 0-9-8-16-18-16z" opacity=".85"/></g><g fill="#6b5843"><circle cx="40" cy="60" r="4"/><circle cx="160" cy="60" r="4"/></g><path d="M70 92c10 8 50 8 60 0" fill="none" stroke="#2f6b4f" stroke-width="3" stroke-linecap="round"/></svg>
deko-zirkel: <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><circle cx="100" cy="100" r="78" fill="#f5eddb" stroke="#6b5843" stroke-width="3"/><circle cx="100" cy="100" r="44" fill="none" stroke="#6b5843" stroke-width="2"/><g stroke="#c9a45c" stroke-width="2"><path d="M100 22v34M100 144v34M22 100h34M144 100h34M45 45l24 24M131 131l24 24M155 45l-24 24M69 131l-24 24"/></g><path d="M100 22A78 78 0 0 1 155 45L131 69A44 44 0 0 0 100 56z" fill="#2f6b4f" opacity=".7"/><circle cx="100" cy="100" r="8" fill="#9b2d2a"/></svg>
deko-fermate: <svg viewBox="0 0 200 80" xmlns="http://www.w3.org/2000/svg"><path d="M50 62a50 50 0 0 1 100 0" fill="none" stroke="#2b2119" stroke-width="9" stroke-linecap="round"/><circle cx="100" cy="58" r="8" fill="#2b2119"/><path d="M10 72h60M130 72h60" stroke="#c9a45c" stroke-width="2"/></svg>
