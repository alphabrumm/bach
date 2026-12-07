// Französische Suiten BWV 812–817: Sätze je Suite. file = Mutopia-Pfad (relativ zu ftp/), null = (noch) keine freie Quelle
const P3 = 'BachJS/BWV814/french-suite-3/french-suite-3-lys/parts/bach-french-suite-3-', P5 = 'BachJS/BWV816/french-suite-5/french-suite-5-lys/french-suite-5-',
  P6 = 'BachJS/BWV817/french-suite-6/french-suite-6-lys/bach-french-suite-6-';
const L3 = 'Mutopia Project (Knute Snortum, Joel Mayes), CC BY-SA 4.0', L5 = 'Mutopia Project (Joel Mayes), Public Domain', L6 = 'Mutopia Project (Knute Snortum), CC BY-SA 4.0';
const S = (n, bwv, keyName, movs, pre, lic) => ({ n, bwv, keyName, movs: movs.map(([title, f]) => ({ title, file: pre && f ? pre + f + '.ly' : null, license: lic })) });
module.exports = [
  S(1, 812, 'd-Moll', [['Allemande'], ['Courante'], ['Sarabande'], ['Menuet I'], ['Menuet II'], ['Gigue']]),
  S(2, 813, 'c-Moll', [['Allemande'], ['Courante'], ['Sarabande'], ['Air'], ['Menuet'], ['Gigue']]),
  S(3, 814, 'h-Moll', [['Allemande', 'allemande'], ['Courante', 'courante'], ['Sarabande', 'sarabande'], ['Menuet', 'menuet'], ['Trio', 'trio'], ['Gavotte', 'gavotte'], ['Gigue', 'gigue']], P3, L3),
  S(4, 815, 'Es-Dur', [['Allemande'], ['Courante'], ['Sarabande'], ['Gavotte'], ['Air'], ['Menuet'], ['Gigue']]),
  S(5, 816, 'G-Dur', [['Allemande', 'allemande'], ['Courante', 'courante'], ['Sarabande', 'sarabande'], ['Gavotte', 'gavotte'], ['Bourrée', 'bourree'], ['Loure', 'loure'], ['Gigue', 'gigue']], P5, L5),
  S(6, 817, 'E-Dur', [['Allemande', 'allemande'], ['Courante', 'courante'], ['Sarabande', 'sarabande'], ['Gavotte', 'gavotte'], ['Polonaise', 'polonaise'], ['Bourrée', 'bourree'], ['Menuet', 'menuet'], ['Gigue', 'gigue']], P6, L6),
];
// Stück-IDs: bwv814-1 … (Suite, Satznummer)
module.exports.forEach(s => s.movs.forEach((m, i) => { m.id = `bwv${s.bwv}-${i + 1}`; m.num = i + 1; }));
