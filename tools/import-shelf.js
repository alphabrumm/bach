// Holt die Quellen des zweiten Regals: LilyPond aus der lokalen Mutopia-Kopie (\include aufgelöst) → tools/ly/<id>.ly,
// MusicXML aus dem ASAP-Datensatz → tools/mx/<id>.musicxml. Lizenz und Herkunft stehen in der ersten Zeile bzw. in tools/mx/QUELLEN.txt
const fs = require('fs'), path = require('path');
const MUT = '/home/claude/mutopiaproject/mutopiaproject/ftp/', ASAP = '/home/claude/dl/asap/';
const BOOKS = require('./shelf.js'), out = __dirname;
fs.mkdirSync(path.join(out, 'mx'), { recursive: true });
function inline(p, depth = 0) {
  let s = fs.readFileSync(p, 'utf8'); const d = path.dirname(p);
  return s.replace(/\\include\s+"([^"]+)"/g, (m, f) => { const q = path.join(d, f); return fs.existsSync(q) && depth < 5 ? inline(q, depth + 1) : m; });
}
const quellen = [];
for (const b of BOOKS) for (const pc of b.pieces) {
  for (const src of [pc.src, pc.alt].filter(Boolean)) {
    const [kind, rel] = [src.slice(0, src.indexOf(':')), src.slice(src.indexOf(':') + 1)];
    if (kind === 'ly') {
      const p = MUT + rel; if (!fs.existsSync(p)) { console.log('FEHLT', pc.id, rel); continue; }
      const s = inline(p);
      const who = /maintainer\s*=\s*"([^"]*)"/.exec(s), cc = /creativecommons\.org\/licenses\/(by-sa|by)\/(\d\.\d)/.exec(s) || /(?:license|copyright)\s*=\s*"Creative Commons (Attribution-ShareAlike|Attribution) (\d\.\d)/.exec(s);
      const lic = cc ? (/sa|ShareAlike/i.test(cc[1]) ? 'CC BY-SA ' : 'CC BY ') + cc[2] : 'Public Domain';
      fs.writeFileSync(path.join(out, 'ly', pc.id + '.ly'), `% ${pc.id} – Mutopia Project (${who ? who[1] : '?'}), ${lic}\n` + s);
      console.log('ly ', pc.id.padEnd(16), lic, '–', who ? who[1] : '?');
    } else {
      const p = ASAP + rel + '/xml_score.musicxml'; if (!fs.existsSync(p)) { console.log('FEHLT', pc.id, rel); continue; }
      fs.copyFileSync(p, path.join(out, 'mx', pc.id + '.musicxml'));
      quellen.push(`${pc.id}: ASAP-Datensatz (Foscarin u. a., github.com/fosfrancesco/asap-dataset), ${rel}/xml_score.musicxml – CC BY-NC-SA 4.0`);
      console.log('xml', pc.id.padEnd(16), 'ASAP, CC BY-NC-SA 4.0');
    }
  }
}
fs.writeFileSync(path.join(out, 'mx', 'QUELLEN.txt'), quellen.join('\n') + '\n');
// Französische Suiten (Bach-Regal)
for (const su of require('./french.js')) for (const m of su.movs) {
  if (!m.file) continue; const p = MUT + m.file; if (!fs.existsSync(p)) { console.log('FEHLT', m.id, m.file); continue; }
  fs.writeFileSync(path.join(out, 'ly', m.id + '.ly'), `% ${m.id} – ${m.license}\n` + inline(p));
  console.log('ly ', m.id.padEnd(16), m.license);
}
