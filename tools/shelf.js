// Zweites Regal: je Komponist ein Notenbuch mit fünf bekannten Klavierstücken.
// src: 'ly:<Pfad im Mutopia-Archiv (ftp/)>' oder 'xml:<Pfad im ASAP-Datensatz>' (MusicXML)
module.exports = [
  { id: 'handel', t: 'Händel', full: 'Georg Friedrich Händel', life: '1685–1759', c: '#4a3b5c', pieces: [
    { id: 'han-hwv585', title: 'Sonatine B-Dur', opus: 'HWV 585', keyName: 'B-Dur', src: 'ly:HandelGF/HWV585/sonatina-in-b-flat-major/sonatina-in-b-flat-major.ly' },
    { id: 'han-air', title: 'Air', opus: 'Aylesford Pieces', src: 'ly:HandelGF/Aylesford/13-air/13-air.ly' },
    { id: 'han-gavotte', title: 'Gavotte', opus: 'Aylesford Pieces', src: 'ly:HandelGF/Aylesford/03-gavotte/03-gavotte.ly' },
    { id: 'han-menuet', title: 'Menuet', opus: 'Aylesford Pieces', src: 'ly:HandelGF/Aylesford/12-menuet/12-menuet.ly' },
    { id: 'han-passepied', title: 'Passepied', opus: 'Aylesford Pieces', src: 'ly:HandelGF/Aylesford/18-passepied/18-passepied.ly' },
  ] },
  { id: 'mozart', t: 'Mozart', full: 'Wolfgang Amadeus Mozart', life: '1756–1791', c: '#2d4f6b', pieces: [
    { id: 'moz-545-1', title: 'Sonate C-Dur, 1. Satz', opus: 'KV 545', keyName: 'C-Dur', src: 'ly:MozartWA/KV545/K545-1/K545-1.ly' },
    { id: 'moz-331-1', title: 'Sonate A-Dur, Thema', opus: 'KV 331', keyName: 'A-Dur', src: 'ly:MozartWA/KV331/KV331_1_1_tema/KV331_1_1_tema.ly' },
    { id: 'moz-331-3', title: 'Rondo alla turca', opus: 'KV 331', keyName: 'a-Moll', src: 'xml:Mozart/Piano_Sonatas/11-3' },
    { id: 'moz-397', title: 'Fantasie d-Moll', opus: 'KV 397', keyName: 'd-Moll', src: 'ly:MozartWA/KV397/Fantasia/Fantasia.ly' },
    { id: 'moz-kv2', title: 'Menuett F-Dur', opus: 'KV 2', keyName: 'F-Dur', src: 'ly:MozartWA/KV2/menuet_k2/menuet_k2.ly' },
  ] },
  { id: 'beethoven', t: 'Beethoven', full: 'Ludwig van Beethoven', life: '1770–1827', c: '#5a2e22', pieces: [
    { id: 'bee-elise', title: 'Für Elise', opus: 'WoO 59', keyName: 'a-Moll', src: 'ly:BeethovenLv/WoO59/fur_Elise_WoO59/fur_Elise_WoO59.ly' },
    { id: 'bee-27-2-1', title: 'Mondscheinsonate, 1. Satz', opus: 'op. 27 Nr. 2', keyName: 'cis-Moll', src: 'ly:BeethovenLv/O27/moonlight/moonlight-lys/moonlight1-a4.ly' },
    { id: 'bee-27-2-3', title: 'Mondscheinsonate, 3. Satz', opus: 'op. 27 Nr. 2', keyName: 'cis-Moll', src: 'xml:Beethoven/Piano_Sonatas/14-3' },
    { id: 'bee-13-1', title: 'Pathétique, 1. Satz', opus: 'op. 13', keyName: 'c-Moll', src: 'xml:Beethoven/Piano_Sonatas/8-1' },
    { id: 'bee-13-2', title: 'Pathétique, 2. Satz', opus: 'op. 13', keyName: 'As-Dur', src: 'ly:BeethovenLv/O13/pathetique-2/pathetique-2.ly' },
  ] },
  { id: 'schubert', t: 'Schubert', full: 'Franz Schubert', life: '1797–1828', c: '#33503d', pieces: [
    { id: 'sbt-899-2', title: 'Impromptu Es-Dur', opus: 'op. 90 Nr. 2 · D 899', keyName: 'Es-Dur', src: 'xml:Schubert/Impromptu_op.90_D.899/2' },
    { id: 'sbt-899-3', title: 'Impromptu Ges-Dur', opus: 'op. 90 Nr. 3 · D 899', keyName: 'Ges-Dur', src: 'xml:Schubert/Impromptu_op.90_D.899/3' },
    { id: 'sbt-899-4', title: 'Impromptu As-Dur', opus: 'op. 90 Nr. 4 · D 899', keyName: 'As-Dur', src: 'xml:Schubert/Impromptu_op.90_D.899/4' },
    { id: 'sbt-780-3', title: 'Moment musical f-Moll', opus: 'op. 94 Nr. 3 · D 780', keyName: 'f-Moll', src: 'ly:SchubertF/D780/MomentsNo3/MomentsNo3.ly' },
    { id: 'sbt-935-3', title: 'Impromptu B-Dur (Rosamunde)', opus: 'op. 142 Nr. 3 · D 935', keyName: 'B-Dur', src: 'xml:Schubert/Impromptu_op142/3' },
  ] },
  { id: 'mendelssohn', t: 'Mendelssohn', full: 'Felix Mendelssohn Bartholdy', life: '1809–1847', c: '#5b4a24', pieces: [
    { id: 'men-19-6', title: 'Venetianisches Gondellied', opus: 'Lieder ohne Worte op. 19 Nr. 6', keyName: 'g-Moll', src: 'ly:Mendelssohn-BartholdyF/O19/Lieder-ohne-Worte-Venetianisches-Gondellied-Op19-No6/Lieder-ohne-Worte-Venetianisches-Gondellied-Op19-No6.ly' },
    { id: 'men-19-5', title: 'Unruhe', opus: 'Lieder ohne Worte op. 19 Nr. 5', keyName: 'fis-Moll', src: 'ly:Mendelssohn-BartholdyF/O19/5.Inquietude/5.Inquietude.ly' },
    { id: 'men-30-6', title: 'Venetianisches Gondellied', opus: 'Lieder ohne Worte op. 30 Nr. 6', keyName: 'fis-Moll', src: 'ly:Mendelssohn-BartholdyF/O30/LiederOhneWorte_-_Op30_No6/LiederOhneWorte_-_Op30_No6.ly' },
    { id: 'men-85-1', title: 'Lied ohne Worte F-Dur', opus: 'op. 85 Nr. 1', keyName: 'F-Dur', src: 'ly:Mendelssohn-BartholdyF/O85/LiederOhneWorte_-_Op85_No1/LiederOhneWorte_-_Op85_No1.ly' },
    { id: 'men-16-2', title: 'Scherzo e-Moll', opus: 'op. 16 Nr. 2', keyName: 'e-Moll', src: 'ly:Mendelssohn-BartholdyF/O16/mendelssohn-scherzo-eminor/mendelssohn-scherzo-eminor.ly' },
  ] },
  { id: 'chopin', t: 'Chopin', full: 'Frédéric Chopin', life: '1810–1849', c: '#6b2b3a', pieces: [
    { id: 'cho-9-2', title: 'Nocturne Es-Dur', opus: 'op. 9 Nr. 2', keyName: 'Es-Dur', src: 'ly:ChopinFF/O9/chopin_nocturne_op9_n2/chopin_nocturne_op9_n2.ly' },
    { id: 'cho-28-4', title: 'Prélude e-Moll', opus: 'op. 28 Nr. 4', keyName: 'e-Moll', src: 'ly:ChopinFF/O28/Chop-28-4/Chop-28-4.ly' },
    { id: 'cho-28-15', title: 'Prélude Des-Dur (Regentropfen)', opus: 'op. 28 Nr. 15', keyName: 'Des-Dur', src: 'ly:ChopinFF/O28/Chop-28-15/Chop-28-15-lys/chopin_prelude_op28_no15.ly' },
    { id: 'cho-64-1', title: 'Walzer Des-Dur (Minutenwalzer)', opus: 'op. 64 Nr. 1', keyName: 'Des-Dur', src: 'ly:ChopinFF/O64/chopin_valse_op64_no1/chopin_valse_op64_no1-lys/chopin_valse_op64_no1.ly' },
    { id: 'cho-10-3', title: 'Etüde E-Dur (Tristesse)', opus: 'op. 10 Nr. 3', keyName: 'E-Dur', src: 'xml:Chopin/Etudes_op_10/3' },
  ] },
  { id: 'schumann', t: 'Schumann', full: 'Robert Schumann', life: '1810–1856', c: '#274a52', pieces: [
    { id: 'scm-15-7', title: 'Träumerei', opus: 'Kinderszenen op. 15 Nr. 7', keyName: 'F-Dur', src: 'ly:SchumannR/O15/SchumannOp15No07/SchumannOp15No07.ly' },
    { id: 'scm-15-1', title: 'Von fremden Ländern und Menschen', opus: 'Kinderszenen op. 15 Nr. 1', keyName: 'G-Dur', src: 'ly:SchumannR/O15/SchumannOp15No01/SchumannOp15No01.ly' },
    { id: 'scm-68-10', title: 'Fröhlicher Landmann', opus: 'Album für die Jugend op. 68 Nr. 10', keyName: 'F-Dur', src: 'ly:SchumannR/O68/schumann-op68-10-gai-laboureur/schumann-op68-10-gai-laboureur.ly' },
    { id: 'scm-68-8', title: 'Wilder Reiter', opus: 'Album für die Jugend op. 68 Nr. 8', keyName: 'a-Moll', src: 'ly:SchumannR/O68/schumann-op68-08-cavalier-sauvage/schumann-op68-08-cavalier-sauvage.ly' },
    { id: 'scm-28-2', title: 'Romanze Fis-Dur', opus: 'op. 28 Nr. 2', keyName: 'Fis-Dur', src: 'ly:SchumannR/O28/romanze-op28-2/romanze-op28-2-lys/schumann-romanze-op28-2-a4.ly' },
  ] },
  { id: 'liszt', t: 'Liszt', full: 'Franz Liszt', life: '1811–1886', c: '#3a3a52', pieces: [
    { id: 'lis-cons-3', title: 'Consolation Nr. 3', opus: 'S. 172', keyName: 'Des-Dur', src: 'ly:LisztF/S.172/liszt-consolation-no3/liszt-consolation-no3.ly' },
    { id: 'lis-cons-1', title: 'Consolation Nr. 1', opus: 'S. 172', keyName: 'E-Dur', src: 'ly:LisztF/S.172/liszt-consolation-no1/liszt-consolation-no1.ly' },
    { id: 'lis-campanella', title: 'La Campanella', opus: 'Grandes Études de Paganini S. 141 Nr. 3', keyName: 'gis-Moll', src: 'xml:Liszt/Gran_Etudes_de_Paganini/2_La_campanella' },
    { id: 'lis-waldes', title: 'Waldesrauschen', opus: 'Konzertetüde S. 145 Nr. 1', keyName: 'Des-Dur', src: 'xml:Liszt/Concert_Etude_S145/1' },
    { id: 'lis-rhaps-6', title: 'Ungarische Rhapsodie Nr. 6', opus: 'S. 244', keyName: 'Des-Dur', src: 'xml:Liszt/Hungarian_Rhapsodies/6' },
  ] },
  { id: 'brahms', t: 'Brahms', full: 'Johannes Brahms', life: '1833–1897', c: '#3d4a2a', pieces: [
    { id: 'bra-39-15', title: 'Walzer As-Dur', opus: 'op. 39 Nr. 15', keyName: 'As-Dur', src: 'ly:BrahmsJ/O39/waltz-op39-15/waltz-op39-15.ly' },
    { id: 'bra-118-2', title: 'Intermezzo A-Dur', opus: 'op. 118 Nr. 2', keyName: 'A-Dur', src: 'ly:BrahmsJ/O118/intermezzo/intermezzo.ly' },
    { id: 'bra-39-10', title: 'Walzer G-Dur', opus: 'op. 39 Nr. 10', keyName: 'G-Dur', src: 'ly:BrahmsJ/O39/waltz-op39-10/waltz-op39-10.ly' },
  ] },
  { id: 'debussy', t: 'Debussy', full: 'Claude Debussy', life: '1862–1918', c: '#2b4f57', pieces: [
    { id: 'deb-clair', title: 'Clair de lune', opus: 'Suite bergamasque L. 75', keyName: 'Des-Dur', src: 'ly:DebussyC/L75/debussy_Ste_Bergamesq_Clair/debussy_Ste_Bergamesq_Clair.ly' },
    { id: 'deb-arab-1', title: 'Arabesque Nr. 1', opus: 'L. 66', keyName: 'E-Dur', src: 'ly:DebussyC/L66/debussy_Arabesque_1/debussy_Arabesque_1.ly' },
    { id: 'deb-arab-2', title: 'Arabesque Nr. 2', opus: 'L. 66', keyName: 'G-Dur', src: 'ly:DebussyC/L66/debussy_Arabesque_2/debussy_Arabesque_2.ly' },
    { id: 'deb-voiles', title: 'Voiles', opus: 'Préludes I Nr. 2 · L. 117', keyName: 'Ganztonleiter', src: 'ly:DebussyC/L117/debussy-L117-prels/debussy-L117-prels-lys/L117-prel-2/L117-prel-2-lys/debussy-L117-prel-2.ly' },
    { id: 'deb-reflets', title: 'Reflets dans l’eau', opus: 'Images I · L. 110', keyName: 'Des-Dur', src: 'xml:Debussy/Images_Book_1/1_Reflets_dans_lEau' },
  ] },
  // Drittes Regal: Ragtime und früher Jazz (gemeinfrei; von Morton, J. P. Johnson und Waller gibt es keinen freien Notentext)
  { id: 'joplin', shelf: 3, t: 'Joplin', full: 'Scott Joplin', life: '1868–1917', c: '#6b2f2a', pieces: [
    { id: 'jop-entertainer', title: 'The Entertainer', opus: 'Ragtime Two-Step, 1902', keyName: 'C-Dur', src: 'ly:JoplinS/entertainer/entertainer.ly' },
    { id: 'jop-maple', title: 'Maple Leaf Rag', opus: '1899', keyName: 'As-Dur', src: 'ly:JoplinS/maple/maple.ly' },
    { id: 'jop-elite', title: 'Elite Syncopations', opus: '1902', keyName: 'F-Dur', src: 'ly:JoplinS/EliteSyncopations/EliteSyncopations.ly' },
    { id: 'jop-solace', title: 'Solace', opus: 'A Mexican Serenade, 1909', keyName: 'C-Dur', src: 'ly:JoplinS/solace/solace-lys/joplin_solace.ly' },
    { id: 'jop-bethena', title: 'Bethena', opus: 'A Concert Waltz, 1905', keyName: 'G-Dur', src: 'ly:JoplinS/bethena/bethena-lys/joplin_bethena.ly' },
  ] },
];
