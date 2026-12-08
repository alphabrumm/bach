# Bach · Notenbücher

Eine iPad-taugliche Web-App, um in Klavierstücke von J. S. Bach einzutauchen: Notenbücher im Leinen-Look, Notenblätter als echte Daten (antippen, scrubben, Harmonik, Stimmen).

**Inhalt:** alle 15 Inventionen (BWV 772–786) und 15 Sinfonien (BWV 787–801), WTK I Fuge 1 (BWV 846), Goldberg-Variationen Aria, Variatio 1 und 2 (BWV 988)

- Noten und Takte antippen → Infokarte (Tonname, Stimme, Harmonie, Rolle im Akkord)
- Mit dem Finger waagrecht über die Noten wischen → Scrubbing; Finger ruhen lassen → Zusammenklang
- Stimmen bzw. Hände farbig, einzelne Stimmen stummschalten
- Harmonik im Notenbild (automatische Schätzung je punktierter Viertel, Stufentheorie)
- Geister-Vorzeichen: takt-gültige Vorzeichen, die nicht noch einmal dastehen
- Wiedergabe mit Tempo und Takt-Schleife; Konzertflügel (Samples), Flügel/Cembalo synthetisch

## Aufbau

- `index.html` – fertige App (wird gebaut, nicht von Hand bearbeiten)
- `pieces/` – ein JSON pro Stück + `index.json` (Katalog), wird aus `tools/ly/` erzeugt
- `src/` – Vorlage, Analyse & Notensatz-Daten (`analysis.js`) und App-Logik (`app.js`)
- `tools/ly/` – LilyPond-Quellen (Mutopia), `tools/lily.js` – Parser, prüft, dass jede Stimme Takt für Takt aufgeht

```
node tools/build-pieces.js   # tools/ly/*.ly -> pieces/*.json
node tools/build.js          # src/ -> index.html
```

## Quellen & Lizenzen

- Notentexte: [Mutopia Project](https://www.mutopiaproject.org) – Inventionen (BWV 772–786) unter CC BY-SA 3.0 (u. a. jeff covey, Urs Metzger), Sinfonien (BWV 787–801) gesetzt von Olivier Vermersch (Sinfonia 2: Public Domain). Lizenzangaben je Stück siehe Kopfzeile in `tools/ly/`.
- Wohltemperiertes Klavier I: Mutopia Project (u. a. Davide Castellone, Stelios Samelis, Sven Reichard, Itay Perl, Andrew Hawryluk, Urs Metzger, Heikki Junes; Public Domain bzw. CC BY-SA 4.0) und für Nr. 7, 9 (Präludium und Fuge), 13, 14, 18, 19, 21, 22, 23: Knute Snortum, github.com/ksnortum/bach-well-tempered-1, CC BY-SA 4.0. Lizenz je Stück in der Kopfzeile in `tools/ly/`.
- Ragtime und früher Jazz: Scott Joplin (The Entertainer, Maple Leaf Rag, Elite Syncopations, Solace, Bethena), Mutopia Project, Public Domain.
- Meine Noten: eigene MusicXML-Dateien (.musicxml, .xml, .mxl) werden im Browser gelesen und nur auf dem Gerät gespeichert (IndexedDB), nie hochgeladen.
- Französische Suiten (BWV 814, 816, 817; Suiten 1, 2 und 4 haben keine freie Quelle): Mutopia Project – Nr. 3 Knute Snortum und Joel Mayes, CC BY-SA 4.0; Nr. 5 Joel Mayes, Public Domain; Nr. 6 Knute Snortum, CC BY-SA 4.0. Auswahl in `tools/french.js`.
- Zweites Regal „Weitere Komponisten“ (Händel, Mozart, Beethoven, Schubert, Mendelssohn, Chopin, Schumann, Liszt, Brahms, Debussy; Auswahl in `tools/shelf.js`): LilyPond-Sätze aus dem Mutopia Project (Public Domain bzw. CC BY-SA, Bearbeiter und Lizenz je Stück in der Kopfzeile in `tools/ly/`) sowie MusicXML aus dem ASAP-Datensatz (Foscarin, McLeod, Rigaux, Jacquemard, Sakai 2020; github.com/fosfrancesco/asap-dataset), CC BY-NC-SA 4.0 – nur nichtkommerzielle Nutzung, Liste in `tools/mx/QUELLEN.txt`. Import: `node tools/import-shelf.js`, MusicXML umwandeln: `python3 tools/convert-musicxml.py`, dann `node tools/build-pieces.js`.
- Goldberg-Variationen: Mutopia Project, CC BY-SA 3.0 – Aria, Var. 1–2 JD Erickson; Var. 18 Benjamin D. Esham; übrige Variationen Hajo Dezelski (Quelle: Bach-Gesellschaft).
- Offline-Dateien: Flügel-Samples „Salamander Grand Piano V2“ (Alexander Holm, CC BY 3.0, über Tone.js); Notensatz Verovio (RISM Digital, LGPL-3.0) in `lib/`; Schrift EB Garamond (SIL OFL) in `fonts/`.
- Schlüssel-Symbole im Analyse-Fenster: Glyphen aus GNU FreeFont (FreeSerif), GPLv3 mit Font-Ausnahme.
- WTK I Fuge 1: Mutopia, Andreas Scherer, Public Domain. Goldberg-Variationen: Mutopia, JD Erickson, CC BY-SA 3.0.
- Anpassungen: Bei Wiederholungen mit 1./2. Klammer (Variatio 2) wird nur die 2. Klammer dargestellt. Sinfonia 15 – Schlussnote auf die 9/16-Taktlänge gebracht.
- Notensatz: [Verovio](https://www.verovio.org) (LGPL), zur Laufzeit geladen
- Flügel-Samples: Salamander Grand Piano von Alexander Holm, CC-BY 3.0 (standardmäßig über tonejs.github.io geladen; Quelle in „Ansicht“ änderbar)

## Inspector Music (Probe-App)

`inspector/app.html` ist eine Variante für die Lernplattform probe/PathFinder: **eine** HTML-Datei ohne Nachladen (Notensatz, Flügel-Samples, Schrift und das Präludium C-Dur BWV 846 sind eingebettet, ca. 6 MB; das WebAssembly von Verovio steckt gzip-komprimiert in der Datei und wird beim Start mit DecompressionStream entpackt – iPadOS 16.4 oder neuer). Sie spricht das probe-Protokoll (Stand, Ereignisse, Vorlagen und Prüfungen) und wird vollständig über Lernpfade gesteuert:

- Ansichten Stück, Quintenzirkel, Notenlesen, Harmonien bestimmen und – nur hier – **Intervalle** (hören, lesen, bauen)
- Übe-Abschnitte werden zu **Beschriftungen** (vom Lernpfad gesetzt oder von Schülern angelegt)
- Lernpfade bringen eigene Noten als **MusicXML** (`.musicxml`, `.mxl` als data:-URL) oder LilyPond mit; Format von Vorlagen und Prüfungen steht im Steckbrief (`tools/inspector-steckbrief.js`), der Demo-Lernpfad in `src/inspector-demo.md`

```
node tools/build-inspector.js   # src/ -> inspector/app.html (mit Selbstprüfung der probe-Regeln)
```

Gemeinsamer Code mit der Web-App; nur für Inspector: `src/probe-*.{js,html,css}`, `src/probe.js`, `src/intervals.js`, `src/musicxml.js`. Teile, die nur die Web-App braucht (Netz, Browser-Speicher, Service Worker), stehen in `/*<web>*/ … /*</web>*/` und werden beim Bau entfernt. In der eingebetteten Verovio-Engine werden ungenutzte Lade-Pfade (Netz, Konsolen-Eingabe) beim Bau abgeschaltet.
