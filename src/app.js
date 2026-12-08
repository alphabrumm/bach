// ===================== App =====================
(function () {
'use strict';
/*PRELUDE*/
/*<web>*/
// Datenzugriff der Web-App (in Inspector Music ersetzt durch eingebettete Daten und den Stand des Players)
const PROBE = false;
const STORE = {
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  del: k => { try { localStorage.removeItem(k); } catch (e) {} },
  keys: () => { try { return Object.keys(localStorage); } catch (e) { return []; } },
};
// Eigene Noten (Regal „Meine Noten“): nur auf diesem Gerät, in IndexedDB; Kennungen beginnen mit „my-“
const PRIV = (() => {
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open('bach-private', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pieces', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = (mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction('pieces', mode), r = fn(t.objectStore('pieces'));
    t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }));
  return {
    list: () => tx('readonly', st => st.getAll()).then(a => (a || []).map(x => x.meta)).catch(() => []),
    get: id => tx('readonly', st => st.get(id)).then(x => { if (!x) throw new Error('Stück fehlt'); return x.piece; }),
    put: (meta, piece) => tx('readwrite', st => st.put({ id: meta.id, meta, piece })),
    del: id => tx('readwrite', st => st.delete(id)),
  };
})();
const DATA = {
  catalog: () => fetch('pieces/index.json', { cache: 'no-cache' }).then(r => r.json()),
  piece: id => id.startsWith('my-') ? PRIV.get(id) : fetch('pieces/' + id + '.json').then(r => { if (!r.ok) throw new Error('Stück fehlt'); return r.json(); }),
  priv: PRIV,
  books: () => fetch('pieces/books.json').then(r => r.ok ? r.json() : []).catch(() => []),
  notes: id => id.startsWith('my-') ? Promise.resolve(null) : fetch('pieces/notes/' + id + '.json').then(r => r.ok ? r.json() : null).catch(() => null),
  sample: (base, file) => fetch(base + file).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }),
  ir: room => fetch('ir/' + room + '.wav').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null),
};
const srcLink = s => `<a href="${s.u}" target="_blank" rel="noopener">${s.t}</a>`;
const VEROVIO_SRC = ['lib/verovio-toolkit-wasm.js', 'https://www.verovio.org/javascript/latest/verovio-toolkit-wasm.js',
  'https://cdn.jsdelivr.net/npm/verovio@4.3.1/dist/verovio-toolkit-wasm.js'];
/*</web>*/
// Andockpunkte für Inspector Music (in der Web-App ohne Wirkung)
const HOOK = {};
// Prüfungsmodus (nur Inspector Music): keine Rückmeldung richtig/falsch
const EXAM = () => PROBE && typeof exam !== 'undefined' && !!exam;
const hook = (n, ...a) => { try { if (HOOK[n]) HOOK[n](...a); } catch (e) { console.warn('hook', n, e); } };
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

// ---------- Modell & Analyse ----------
let model = null, harmony = null, playable = [], TOTAL = 0, piece = null, catalog = [], catalogLoaded = false;
let VOICE_NAMES = { 1: 'Sopran', 2: 'Alt', 3: 'Bass' };
const mLabel = m => (piece && piece.pickup ? m - 1 : m) + ((piece && piece.mOff) || 0); // Taktnummer wie in der Ausgabe (Auftakt = 0; Ausschnitte zählen weiter)
const VOICE_COLORS = { 1: 'var(--v1)', 2: 'var(--v2)', 3: 'var(--v3)', 4: 'var(--v4)' };
const DUR_NAMES = { '1': 'Ganze', '2': 'Halbe', '4': 'Viertel', '8': 'Achtel', '16': 'Sechzehntel', '32': 'Zweiunddreißigstel' };

// ---------- Einstellungen ----------
const DEFAULTS = { hr: 'zz', col: 'voices', harm: true, ghosts: true, zoom: 1, orn: true, follow: false, explain: true, labels: 'stufen', why: false, tempoPct: 100, room: 'halle', instr: 'grand', mute: [], sampleBase: 'samples/salamander/' };
let S = Object.assign({}, DEFAULTS);
try { Object.assign(S, JSON.parse(STORE.get('bach.settings') || '{}')); } catch (e) {}
// Tempo-Regler reicht jetzt bis 130 %, Grundstellung 100 % (früher 25–100 %, Standard 75 %): einmalig auf 100 % setzen
if (!S.tempo130) { S.tempoPct = 100; S.tempo130 = true; }
setHarmRhythm(S.hr);
// Flügel-Samples liegen inzwischen in der App (offline); die alte Online-Adresse wird umgestellt
/*<web>*/if (S.sampleBase === 'https://tonejs.github.io/audio/salamander/') S.sampleBase = DEFAULTS.sampleBase;/*</web>*/
const save = () => { STORE.set('bach.settings', JSON.stringify(S)); };

function toast(msg, ms = 2200) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), ms); }

// ---------- Ansichten ----------
function show(id) { $$('.view').forEach(v => v.classList.toggle('show', v.id === id)); hideCards(); hook('view', id); }
function hideCards() { if (typeof clearChordMarks === 'function') clearChordMarks(); $('#info').classList.remove('show'); $('#viewPanel').classList.remove('show'); $('#aboutPanel').classList.remove('show'); $('#page').style.paddingBottom = ''; if (typeof syncSelTools === 'function') syncSelTools(); }

// Scroll-Bereiche nie ganz oben/unten (Safari-Wischgeste beendet sonst das Vollbild)
function keepOffEdges(el) {
  const fix = () => {
    const max = el.scrollHeight - el.clientHeight;
    if (max < 4) return;
    if (el.scrollTop <= 0) el.scrollTop = 1;
    else if (el.scrollTop >= max) el.scrollTop = max - 1;
  };
  el.addEventListener('scroll', fix, { passive: true });
  el.addEventListener('touchstart', fix, { passive: true });
  setTimeout(fix, 300);
}
['#libScroll', '#tocScroll', '#scroller', '#studyScroll', '#readScroll', '#harmScroll'].forEach(s => keepOffEdges($(s)));

$$('.fsBtn').forEach(b => b.addEventListener('click', () => {
  const d = document, el = d.documentElement;
  const inFs = d.fullscreenElement || d.webkitFullscreenElement;
  try {
    if (inFs) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
  } catch (e) { toast('Vollbild wird hier nicht unterstützt'); }
}));

// ---------- Bibliothek ----------
const BOOKS = [
  { id: 'inv', t: 'Inventionen & Sinfonien', s: 'BWV 772–801', c: '#2f4a3a', active: true,
    sub: 'Aufrichtige Anleitung · Köthen 1723 · BWV 772–801', h: ['Inventionen', 'Sinfonien'] },
  { id: 'wtk1', t: 'Das Wohltemperierte Klavier', cover: 'Das<br>Wohl<br>Temperierte<br>Klavier', s: 'Teil I<br>BWV 846–869', c: '#5b2626', active: true,
    sub: 'Teil I · Köthen 1722 · BWV 846–869', h: ['Präludien', 'Fugen'] },
  { id: 'fs', t: 'Französische Suiten', s: 'BWV 812–817', c: '#273956', active: true,
    sub: 'Köthen/Leipzig um 1722–1725 · BWV 812–817', h: ['Suiten 1–3', 'Suiten 4–6'] },
  { id: 'gold', t: 'Goldberg-Variationen', s: 'BWV 988', c: '#4b3a26', active: true,
    sub: 'Clavier-Übung IV · Nürnberg 1741 · BWV 988', h: ['Aria · Variationen 1–15', 'Variationen 16–30 · Aria da capo'] },
];
$('#shelf').innerHTML = BOOKS.map((b, i) => `
  <button class="book linen ${b.active ? '' : 'dim'}" style="--c:${b.c}" data-i="${i}">
    <div class="frame"><div class="orn">❦</div><div class="t">${b.cover || b.t}</div><div class="s">${b.s}</div><div class="orn">·</div></div>
    ${b.active ? '<div class="ribbon"></div>' : ''}
  </button>`).join('');
// Weitere Regale: 2 = Komponisten, 3 = Ragtime und früher Jazz (pieces/books.json, erzeugt von tools/build-pieces.js), 4 = Meine Noten (eigene Dateien)
function renderShelves() {
  [2, 3, 4].forEach(n => {
    const el = $('#shelf' + n); if (!el) return;
    const list = BOOKS.map((b, i) => [b, i]).filter(([b]) => b.shelf === n);
    el.innerHTML = list.map(([b, i]) => `
  <button class="book linen${b.add ? ' addbook' : ''}" style="--c:${b.c}" data-i="${i}">
    <div class="frame"><div class="orn">${b.add ? '+' : '❦'}</div><div class="t">${b.cover}</div><div class="s">${b.s}</div><div class="orn">·</div></div>
    ${b.add ? '' : '<div class="ribbon"></div>'}
  </button>`).join('');
    $('#shelf' + n + 'wrap').style.display = list.length ? '' : 'none';
  });
}
if (DATA.books) DATA.books().then(list => {
  (list || []).forEach(b => { if (!BOOKS.some(x => x.id === b.id)) BOOKS.push({ id: b.id, t: b.full, cover: b.t, s: b.life, c: b.c, active: true, list: true, sub: b.full + ' · ' + b.life, h: ['Stücke', ''], shelf: b.shelf || 2 }); });
  renderShelves();
});
['#shelf2', '#shelf3', '#shelf4'].forEach(s => $(s) && $(s).addEventListener('click', e => { const b = e.target.closest('.book'); if (!b) return;
  const book = BOOKS[+b.dataset.i]; if (book.add) pickFiles(); else openBook(book); }));

// ---------- Meine Noten: eigene MusicXML-Dateien, nur auf diesem Gerät ----------
const PRIV_COLORS = ['#3d4f3a', '#4b3550', '#5a4026', '#2f4858', '#5c2e3c', '#40463a', '#36405c', '#584a2a'];
const privSlug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
async function refreshPrivate() {
  if (!DATA.priv) return;
  const metas = await DATA.priv.list();
  catalog = catalog.filter(c => !c.private).concat(metas);
  for (let i = BOOKS.length - 1; i >= 0; i--) if (BOOKS[i].shelf === 4) BOOKS.splice(i, 1);
  const comps = [...new Set(metas.map(m => m.composer))].sort((a, b) => a.localeCompare(b, 'de'));
  comps.forEach((c, k) => { const last = c.split(/\s+/).pop();
    BOOKS.push({ id: 'my:' + privSlug(c), t: c, cover: last, s: 'eigene Noten', c: PRIV_COLORS[k % PRIV_COLORS.length], active: true, list: true, priv: true, sub: c + ' · eigene Noten, nur auf diesem Gerät', h: ['Stücke', ''], shelf: 4 }); });
  BOOKS.push({ id: 'my-add', t: 'Noten laden', cover: 'Noten<br>laden', s: 'MusicXML', c: '#5d5548', active: true, add: true, shelf: 4 });
  renderShelves();
  if (curBook && curBook.priv) { const nb = BOOKS.find(b => b.id === curBook.id); if (nb) { curBook = nb; renderToc(); } else show('library'); }
}
function pickFiles() { const f = $('#privFile'); if (!f || typeof MX === 'undefined') return toast('Eigene Noten gehen nur in der Web-App'); f.value = ''; f.click(); }
async function importFiles(files) {
  let ok = 0, last = null;
  for (const f of files) {
    try {
      const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(f); });
      const xml = await MX.toText(url), res = MX.parse(xml, {}), P = res.piece;
      if (!P.events.some(e => e.y === 'n')) throw new Error('In der Datei wurden keine Töne gefunden.');
      if (res.modeGiven === false) {   // Dur oder Moll? Die Datei sagt es nicht – die Analyse des Anfangs entscheidet
        const cur = piece;
        try { const M0 = buildModel(P), H0 = analyzeHarmony(M0, null), k0 = H0.keys[0], pk = pieceKey(P);
          if (k0 && k0.minor && (k0.tonic + 3) % 12 === pk.tonic) P.key = Object.assign({}, P.key, { mode: 'minor' }); } catch (e) {}
        if (cur) setupPiece(cur);
      }
      const title = (res.title || '').trim() || f.name.replace(/\.(musicxml|mxl|xml)$/i, ''), composer = (res.composer || '').trim() || 'Unbekannt';
      const id = 'my-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const meta = { id, book: 'my:' + privSlug(composer), private: true, available: true, title, composer, keyName: keyName(pieceKey(P)), measures: P.measures, time: P.time,
        opus: 'eigene Datei', license: 'eigene Datei – nur auf diesem Gerät gespeichert' };
      P.title = title;
      await DATA.priv.put(meta, P); ok++; last = meta;
    } catch (e) { console.warn(e); toast(`„${f.name}“ konnte nicht gelesen werden: ${e.message || e}`); }
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  await refreshPrivate();
  if (ok) { toast(ok === 1 ? `„${last.title}“ steht jetzt im Regal „Meine Noten“` : `${ok} Stücke stehen jetzt im Regal „Meine Noten“`);
    const bk = BOOKS.find(b => b.id === last.book); if (bk) openBook(bk); }
}
if ($('#privFile')) $('#privFile').addEventListener('change', e => { if (e.target.files && e.target.files.length) importFiles([...e.target.files]); });
async function renamePrivate(name) {   // alle Stücke des offenen eigenen Buchs einem anderen Komponisten zuordnen
  name = (name || '').trim(); if (!name || !curBook || !curBook.priv) return;
  const ids = catalog.filter(c => c.book === curBook.id).map(c => c.id);
  for (const id of ids) { const m = Object.assign({}, catalog.find(c => c.id === id), { composer: name, book: 'my:' + privSlug(name) }); await DATA.priv.put(m, await DATA.priv.get(id)); }
  curBook = { id: 'my:' + privSlug(name), priv: true }; await refreshPrivate();
  const nb = BOOKS.find(b => b.id === curBook.id); if (nb) openBook(nb);
}
async function deletePrivate(btn) {   // erster Tipp: „Löschen?“, zweiter Tipp: löschen (die Datei selbst bleibt unberührt)
  const id = btn.dataset.del, m = catalog.find(c => c.id === id); if (!m) return;
  if (!btn.classList.contains('arm')) { $$('.privdel.arm').forEach(x => { x.classList.remove('arm'); x.textContent = '×'; });
    btn.classList.add('arm'); btn.textContent = 'Löschen?'; setTimeout(() => { if (btn.isConnected) { btn.classList.remove('arm'); btn.textContent = '×'; } }, 4000); return; }
  await DATA.priv.del(id); await refreshPrivate(); toast(`„${m.title}“ gelöscht`);
}
$('#shelf').addEventListener('click', e => {
  const b = e.target.closest('.book'); if (!b) return;
  const book = BOOKS[+b.dataset.i];
  if (!book.active) return toast('Dieses Buch ist noch in Vorbereitung');
  openBook(book);
});

// ---------- Studierplätze ----------
const DESKS = [
  { id: 'circle', t: 'Quintenzirkel', s: 'Tonarten, Vorzeichen, Dreiklänge', active: true,
    ic: '<circle cx="22" cy="22" r="17"/><circle cx="22" cy="22" r="9"/><path d="M22 5v8M22 31v8M5 22h8M31 22h8M10 10l5.6 5.6M28.4 28.4L34 34M34 10l-5.6 5.6M15.6 28.4L10 34"/>' },
  { id: 'read', t: 'Notenlesen', s: 'Töne, Intervalle, Dreiklänge – mit Klaviatur', active: true,
    ic: '<path d="M4 12h36M4 18h36M4 24h36M4 30h36M4 36h36"/><ellipse cx="15" cy="27" rx="4" ry="3" fill="#6b5843"/><path d="M19 27V9"/><ellipse cx="30" cy="21" rx="4" ry="3" fill="#6b5843"/><path d="M34 21V4"/>' },
  { id: 'harm', t: 'Harmonien bestimmen', s: 'Stufen und Funktionen in Bachs Stücken', active: true,
    ic: '<path d="M6 34V10M6 10h12c9 0 9 12 0 12H6M24 34V10h8c8 0 8 24 0 24z"/>' },
];
$('#desks').innerHTML = DESKS.map(d => `<button class="desk ${d.active ? '' : 'dim'}" data-d="${d.id}"><svg viewBox="0 0 44 44">${d.ic}</svg><b>${d.t}</b><span>${d.active ? d.s : 'in Vorbereitung'}</span></button>`).join('');
$('#desks').addEventListener('click', e => {
  const b = e.target.closest('.desk'); if (!b) return;
  if (b.dataset.d === 'circle') { show('studyView'); renderCircle(); renderCircleDetail(); } else if (b.dataset.d === 'read') openRead(); else if (b.dataset.d === 'harm') openHarm();
});
$('#studyBack').onclick = () => show('library');

// ----- Quintenzirkel -----
const CQ = { pos: 0, minor: false, alt: false };   // pos 0 = C/a oben, im Uhrzeigersinn in Quinten
const CQ_MAJ = ['C', 'G', 'D', 'A', 'E', 'H', 'Fis', 'Des', 'As', 'Es', 'B', 'F'], CQ_MIN = ['a', 'e', 'h', 'fis', 'cis', 'gis', 'dis', 'b', 'f', 'c', 'g', 'd'];
const CQ_SHARPS = [3, 0, 4, 1, 5, 2, 6], CQ_FLATS = [6, 2, 5, 1, 4, 0, 3], CQ_NAT = [0, 2, 4, 5, 7, 9, 11];
const cqFifths = (pos, alt) => { const f = pos <= 6 ? pos : pos - 12; return alt && pos >= 5 && pos <= 7 ? (f > 0 ? f - 12 : f + 12) : f; };
const cqSigAlt = (step, f) => f > 0 && CQ_SHARPS.slice(0, f).includes(step) ? 1 : f < 0 && CQ_FLATS.slice(0, -f).includes(step) ? -1 : 0;
const cqName = (step, alt, minor) => { const n = germanStepName(step, alt); return minor ? n : n[0].toUpperCase() + n.slice(1); };
// Tonleiter (zwei Oktaven) der gewählten Tonart: Stufe, Vorzeichen, MIDI
function cqScale(f, minor, raise7) {
  const majStep = (((4 * f) % 7) + 7) % 7, tonicStep = minor ? (majStep + 5) % 7 : majStep, out = [];
  let midi = 60 + CQ_NAT[tonicStep] + cqSigAlt(tonicStep, f); if (midi > 66) midi -= 12;
  let prev = midi - 1;
  for (let d = 0; d < 15; d++) {
    const step = (tonicStep + d) % 7; let alt = cqSigAlt(step, f); if (minor && raise7 && d % 7 === 6) alt++;
    let m = Math.floor(prev / 12) * 12 + ((CQ_NAT[step] + alt + 12) % 12); while (m <= prev) m += 12;
    out.push({ step, alt, midi: m, sig: cqSigAlt(step, f) }); prev = m;
  }
  return out;
}
function cqTriads(f, minor) {
  const ROM = minor ? ['i', 'ii°', 'III', 'iv', 'V', 'VI', 'vii°'] : ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
  const FN = minor ? ['t', 's6', 'tP', 's', 'D', 'sP', 'Đ7'] : ['T', 'Sp', 'Dp', 'S', 'D', 'Tp', 'Đ7'];
  const FNT = minor ? ['Tonika', 'Subdominante mit Sexte', 'Tonikaparallele', 'Subdominante', 'Dominante (Dur, mit Leitton)', 'Subdominantparallele', 'verkürzte Dominante']
    : ['Tonika', 'Subdominantparallele', 'Dominantparallele', 'Subdominante', 'Dominante', 'Tonikaparallele', 'verkürzte Dominante'];
  const nat = cqScale(f, minor, false), har = cqScale(f, minor, true);
  return ROM.map((rom, d) => {
    const sc = minor && (d === 4 || d === 6) ? har : nat, tones = [sc[d], sc[d + 2], sc[d + 4]];
    const a = tones[1].midi - tones[0].midi, b = tones[2].midi - tones[1].midi;
    const q = a === 4 && b === 3 ? 'Dur' : a === 3 && b === 4 ? 'Moll' : 'vermindert';
    return { rom, fn: FN[d], fnt: FNT[d], tones, q, name: q === 'vermindert' ? cqName(tones[0].step, tones[0].alt, true) + ' vermindert' : cqName(tones[0].step, tones[0].alt, q === 'Moll') + '-' + q };
  });
}
// Weitere Akkorde: Septakkorde der Stufen, Dominant-Erweiterungen, Subdominante und Farbklänge
function cqExtras(f, minor) {
  const nat = cqScale(f, minor, false), har = cqScale(f, minor, true), out = [];
  const tone = (root, up, semi) => { const step = (root.step + up) % 7, midi = root.midi + semi; let alt = (((midi - CQ_NAT[step]) % 12) + 12) % 12; if (alt > 6) alt -= 12;
    return { step, alt, midi, sig: cqSigAlt(step, f) }; };
  const mk = (grp, fn, root, iv, suf, desc, lower) => { const tones = iv.map(([u, s]) => tone(root, u, s)), minorish = iv[1] && iv[1][0] === 2 && iv[1][1] === 3;
    out.push({ grp, fn, tones, desc, sym: cqName(root.step, root.alt, minorish) + suf }); };
  const T = { maj7: [[0, 0], [2, 4], [4, 7], [6, 11]], dom7: [[0, 0], [2, 4], [4, 7], [6, 10]], min7: [[0, 0], [2, 3], [4, 7], [6, 10]], hdim7: [[0, 0], [2, 3], [4, 6], [6, 10]], dim7: [[0, 0], [2, 3], [4, 6], [6, 9]] };
  // A: leitereigene Septakkorde
  const ROM = minor ? ['i7', 'iiø7', 'IIImaj7', 'iv7', 'V7', 'VImaj7', 'vii°7'] : ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viiø7'];
  const QA = minor ? ['min7', 'hdim7', 'maj7', 'min7', 'dom7', 'maj7', 'dim7'] : ['maj7', 'min7', 'min7', 'maj7', 'dom7', 'min7', 'hdim7'];
  const SUF = { maj7: 'maj7', dom7: '7', min7: '7', hdim7: 'ø7', dim7: '°7' };
  const QT = { maj7: 'großer Septakkord (Dur mit großer Septime) – weich, schwebend', dom7: 'Dominantseptakkord (Dur mit kleiner Septime) – will sich auflösen', min7: 'Moll-Septakkord (Moll mit kleiner Septime)',
    hdim7: 'halbverminderter Septakkord (verminderter Dreiklang mit kleiner Septime)', dim7: 'verminderter Septakkord (lauter kleine Terzen) – sehr spannungsreich' };
  ROM.forEach((rom, d) => mk('A', rom, (minor && (d === 4 || d === 6) ? har : nat)[d], T[QA[d]], SUF[QA[d]], `${rom}: ${QT[QA[d]]}.`));
  // B: Dominante
  const V = har[4], LT = har[6], n9 = minor ? 13 : 14, n13 = minor ? 20 : 21;
  mk('B', 'D7', V, T.dom7, '7', 'Dominantseptakkord: Leitton (Terz) strebt aufwärts zur Tonika, die Septime abwärts zur Terz der Tonika.');
  mk('B', minor ? 'D9>' : 'D9', V, T.dom7.concat([[8, n9]]), minor ? '7♭9' : '9', `Dominantseptnonakkord: D7 mit ${minor ? 'kleiner' : 'großer'} None. Die None löst sich abwärts in die Quinte der Tonika.`);
  mk('B', 'D11', V, [[0, 0], [4, 7], [6, 10], [8, n9], [10, 17]], '11', 'Undezimakkord, meist ohne Terz: klingt wie die Subdominante über dem Dominant-Grundton.');
  mk('B', 'D13', V, [[0, 0], [2, 4], [6, 10], [12, n13]], '13', 'Tredezimakkord: die Sexte (13) über dem D7 ersetzt die Quinte und fällt meist zur Tonika-Terz.');
  mk('B', 'D4', V, [[0, 0], [3, 5], [4, 7]], 'sus4', 'Quartvorhalt (D 4–3): die Quarte hält den Grundton der Tonika fest und löst sich in die Terz (den Leitton) auf.');
  mk('B', 'D64', V, [[0, 0], [3, 5], [5, minor ? 8 : 9]], ' 6/4', 'Kadenzierender Quartsextakkord: Tonika-Töne über dem Dominantbass, lösen sich schrittweise in die Dominante auf.');
  mk('B', 'Đ7', LT, [[0, 0], [2, 3], [4, 6]], '°', 'Verkürzter Dominantseptakkord: D7 ohne Grundton = verminderter Dreiklang auf dem Leitton (vii°).');
  if (!minor) mk('B', 'Đ9', LT, T.hdim7, 'ø7', 'Verkürzter Dominantseptnonakkord: D9 ohne Grundton = halbverminderter Septakkord auf dem Leitton (viiø7).');
  mk('B', 'Dv', LT, T.dim7, '°7', `Verminderter Septakkord auf dem Leitton: D7 mit kleiner None ohne Grundton${minor ? '' : ' (aus Moll entlehnt)'}. Bachs stärkster Spannungsklang.`);
  // C: Subdominante, Zwischendominanten, Farbklänge
  const IV = nat[3], s3 = minor ? 3 : 4;
  mk('C', minor ? 's65' : 'S65', IV, [[0, 0], [2, s3], [4, 7], [5, 9]], ' 6/5', 'Subdominante mit hinzugefügter Sexte (sixte ajoutée) – dieselben Töne wie der Septakkord der II. Stufe; klassische Vorbereitung der Dominante.');
  mk('C', minor ? 's6' : 'S6', IV, [[0, 0], [2, s3], [5, 9]], ' 6', 'Subdominante mit Sexte statt Quinte – entspricht dem Sextakkord der II. Stufe.');
  if (!minor) mk('C', 's', IV, [[0, 0], [2, 3], [4, 7]], '', 'Moll-Subdominante in Dur (aus der Variante entlehnt): dunkle Färbung, oft kurz vor dem Schluss.');
  mk('C', 'sN', IV, [[0, 0], [2, 3], [5, 8]], ' N', 'Neapolitanischer Sextakkord: Moll-Subdominante mit kleiner Sexte statt Quinte (tiefalterierte II. Stufe als Sextakkord). Führt zur Dominante.');
  mk('C', 'DD7', nat[1], T.dom7, '7', 'Doppeldominante: Dominante der Dominante (V7/V). Ihr Leitton ist die erhöhte 4. Stufe.');
  mk('C', 'DDv', Object.assign({}, nat[3], { alt: nat[3].alt + 1, midi: nat[3].midi + 1 }), T.dim7, '°7', 'Verkürzte Doppeldominante: verminderter Septakkord auf der erhöhten 4. Stufe, zieht zur Dominante.');
  mk('C', minor ? '(D7)s' : '(D7)S', nat[0], T.dom7, '7', 'Zwischendominante zur Subdominante: die Tonika bekommt eine kleine Septime und wird zur Dominante der IV. Stufe.');
  if (minor) { mk('C', '(D7)tP', nat[6], T.dom7, '7', 'Zwischendominante zur Tonikaparallele (III): der Weg in die parallele Durtonart.');
    mk('C', 'III+', nat[2], [[0, 0], [2, 4], [4, 8]], '+', 'Übermäßiger Dreiklang auf der III. Stufe von harmonisch Moll (mit Leitton) – bei Bach meist als Durchgangsklang.');
    mk('C', 'T', nat[0], [[0, 0], [2, 4], [4, 7]], '', 'Picardische Terz: Dur-Tonika als Schlussklang eines Moll-Stücks.'); }
  else mk('C', '(D7)Tp', nat[2], T.dom7, '7', 'Zwischendominante zur Tonikaparallele (vi): die III. Stufe wird zum Dur-Septakkord, ihr Leitton ist die erhöhte 5. Stufe.');
  // Akkordsymbole als Slash-Akkorde, wo der Basston nicht der Grundton ist
  out.forEach(x => { const nm = (t, low) => cqName(t.step, t.alt, low), b = nm(x.tones[0], false);
    if (x.fn === 'sN') x.sym = nm(x.tones[2], false) + '/' + b; if (x.fn === 'D64') x.sym = nm(x.tones[1], minor) + '/' + b;
    if (/^[sS]6$/.test(x.fn)) x.sym = nm(x.tones[2], !minor ? true : false) + (minor ? '°' : '') + '/' + b; });
  return out;
}
// ----- Akkord-Baukasten: Intervalle als [Stufenabstand, Halbtöne] -----
const IVL = { '1': [0, 0], 'b3': [2, 3], '3': [2, 4], '4': [3, 5], 'b5': [4, 6], '5': [4, 7], '#5': [4, 8], '6': [5, 9], 'bb7': [6, 9], 'b7': [6, 10], '7': [6, 11],
  'b9': [8, 13], '9': [8, 14], '#9': [8, 15], '11': [10, 17], '#11': [10, 18], 'b13': [12, 20], '13': [12, 21] };
function cqTone(f, root, up, semi) {
  const step = (root.step + up) % 7, midi = root.midi + semi; let alt = (((midi - CQ_NAT[step]) % 12) + 12) % 12; if (alt > 6) alt -= 12;
  return { step, alt, midi, sig: cqSigAlt(step, f) };
}
// Grundton relativ zur Tonika: Stufenabstand und Halbtöne (z. B. ♭II = [1, 1])
const cqRoot = (f, T, deg, semi) => cqTone(f, T, deg, semi);
const cqChord = (f, root, spec) => spec.split(' ').map(k => cqTone(f, root, IVL[k][0], IVL[k][1]));
const engName = t => 'CDEFGAB'[t.step] + ({ '-2': '𝄫', '-1': '♭', 0: '', 1: '♯', 2: '𝄪' })[t.alt];
// Jazz-Klänge (Akkordsymbole mit englischen Tonnamen)
function cqJazz(f, minor) {
  const T = cqScale(f, minor, false)[0], out = [];
  const J = (grp, deg, semi, spec, suf, fn, desc) => { const root = cqRoot(f, T, deg, semi); out.push({ grp, fn, tones: cqChord(f, root, spec), sym: engName(root) + suf, desc }); };
  if (!minor) {
    J('D', 0, 0, '1 3 5 6', '6', 'I6', 'Dur-Sextakkord: der klassische Swing-Schlussklang, ruhiger als maj7.');
    J('D', 0, 0, '1 3 5 6 9', '6/9', 'I6/9', 'Sext-Nonen-Akkord: offen und hell, beliebter Schlussakkord (Quartenschichtung im Klang).');
    J('D', 0, 0, '1 3 5 7', 'maj7', 'Imaj7', 'Major-Septakkord (Δ7): die typische Jazz-Tonika mit großer Septime.');
    J('D', 0, 0, '1 3 5 7 9', 'maj9', 'Imaj9', 'Major-Nonenakkord: Δ7 mit großer None, weicher Klangteppich.');
    J('D', 0, 0, '1 3 7 9 #11', 'maj7♯11', 'Imaj7♯11', 'Lydischer Klang: die übermäßige Quarte (♯11) vermeidet die Reibung von 4 gegen 3 – schwebend, modern.');
    J('D', 5, 9, '1 b3 5 b7', 'm7', 'VIm7', 'Tonika-Ersatz (Tonikaparallele): teilt drei Töne mit Cmaj7, oft im Turnaround.');
    J('D', 2, 4, '1 b3 5 b7', 'm7', 'IIIm7', 'Tonika-Ersatz (III): ebenfalls drei gemeinsame Töne mit Imaj7.');
    J('E', 1, 2, '1 b3 5 b7', 'm7', 'IIm7', 'Die „II“ im II–V–I: Subdominant-Funktion, bereitet die Dominante vor.');
    J('E', 1, 2, '1 b3 5 b7 9', 'm9', 'IIm9', 'Moll-Nonenakkord: IIm7 mit großer None – der Standard-Klang der II.');
    J('E', 1, 2, '1 b3 b7 9 11', 'm11', 'IIm11', 'Moll-Undezimakkord: dorischer Klang, Quarten-Färbung (So-What-Klang verwandt).');
    J('E', 3, 5, '1 3 5 7', 'maj7', 'IVmaj7', 'Subdominante als Δ7.');
    J('E', 3, 5, '1 3 7 9 #11', 'maj7♯11', 'IVmaj7♯11', 'IV lydisch: die ♯11 ist hier leitereigen (die 7. Stufe der Tonart) – der natürliche lydische Klang.');
    J('E', 3, 5, '1 b3 5 6', 'm6', 'IVm6', 'Moll-Subdominante (aus der Variante entlehnt): melancholische Wendung vor der Tonika.');
    J('E', 6, 10, '1 3 5 b7', '7', '♭VII7', 'Backdoor-Dominante: kommt „durch die Hintertür“ zur Tonika (♭VII7 → I), weich statt zwingend.');
  } else {
    J('D', 0, 0, '1 b3 5 6', 'm6', 'Im6', 'Moll-Sextakkord: die typische Moll-Tonika im Jazz (dorische Sexte).');
    J('D', 0, 0, '1 b3 5 7', 'm(maj7)', 'Im(maj7)', 'Moll-Major-Septakkord: Moll mit großer Septime – düster-elegant, Filmmusik-Klang.');
    J('D', 0, 0, '1 b3 5 b7', 'm7', 'Im7', 'Moll-Septakkord als Tonika (dorisch/äolisch).');
    J('D', 0, 0, '1 b3 5 b7 9', 'm9', 'Im9', 'Moll-Nonenakkord: weich, offen.');
    J('D', 2, 3, '1 3 5 7', 'maj7', '♭IIImaj7', 'Durparallele als Δ7: Tonika-Ersatz.');
    J('D', 5, 8, '1 3 5 7', 'maj7', '♭VImaj7', 'VI. Stufe als Δ7: warmer Ersatzklang, oft vor IIø7.');
    J('E', 1, 2, '1 b3 b5 b7', 'm7♭5', 'IIm7♭5', 'Halbverminderter Akkord (ø): die „II“ im Moll-II–V–i.');
    J('E', 3, 5, '1 b3 5 b7', 'm7', 'IVm7', 'Moll-Subdominante als Septakkord.');
    J('E', 3, 5, '1 b3 5 6', 'm6', 'IVm6', 'Moll-Subdominante mit Sexte.');
    J('E', 1, 1, '1 3 5 7', 'maj7', '♭IImaj7', 'Neapolitaner als Δ7: Subdominant-Klang auf der tiefen II. Stufe.');
  }
  const V = [4, 7];
  J('F', ...V, '1 3 5 b7', '7', 'V7', 'Dominantseptakkord: Terz (Leitton) und Septime bilden den Tritonus – das Spannungszentrum.');
  J('F', ...V, '1 3 b7 9', '9', 'V9', 'Dominant-Nonenakkord: weicher als V7, in Dur gebräuchlich.');
  J('F', ...V, '1 3 b7 9 13', '13', 'V13', 'Dominant-Tredezimakkord: 13 statt Quinte – der klassische Swing-Dominantklang.');
  J('F', ...V, '1 4 5 b7', '7sus4', 'V7sus4', 'Sus-Dominante: Quarte statt Terz, kein Tritonus – schwebend, wird oft zu V7 aufgelöst.');
  J('F', ...V, '1 3 b7 b9', '7♭9', 'V7♭9', 'Dominante mit kleiner None: dunkel, typisch vor Moll-Tonika (aus harmonisch Moll).');
  J('F', ...V, '1 3 b7 #9', '7♯9', 'V7♯9', 'Dominante mit übermäßiger None: große und kleine Terz zugleich – bluesig (Hendrix-Akkord).');
  J('F', ...V, '1 3 b7 9 #11', '7♯11', 'V7♯11', 'Lydisch-Dominant: ♯11 klingt hell und offen (typisch für Tritonus-Substitutionen).');
  J('F', ...V, '1 3 b7 b13', '7♭13', 'V7♭13', 'Dominante mit kleiner Tredezime: die ♭13 zieht abwärts zur Quinte der Tonika.');
  J('F', ...V, '1 3 b7 #9 b13', '7alt', 'V7alt', 'Alterierte Dominante: Grundton, Terz und Septime fest, None und Quinte/Tredezime alteriert – maximale Spannung.');
  J('F', 1, 1, '1 3 5 b7', '7', '♭II7', 'Tritonus-Substitution: teilt mit V7 den Tritonus (Terz und Septime vertauscht) und führt chromatisch abwärts zur Tonika.');
  J('F', 6, 11, '1 b3 b5 bb7', '°7', 'VII°7', 'Verminderter Septakkord auf dem Leitton: V7♭9 ohne Grundton.');
  out.forEach(x => { if (x.fn.startsWith('VII°')) x.sym = engName(x.tones[0]) + '°7'; });
  return out;
}
// Verbindungen (Progressionen): Folge von Akkorden mit Bezeichnung
function cqProgs(f, minor, jazz) {
  const T = cqScale(f, minor, false)[0], P = [];
  const C = (deg, semi, spec, lab, sym, bass) => { const root = cqRoot(f, T, deg, semi), tones = cqChord(f, root, spec);
    return { tones, lab, sym: sym != null ? sym : engName(root) + '', bass: bass != null ? cqTone(f, root, IVL[bass][0], IVL[bass][1]) : root }; };
  const add = (name, desc, chords) => P.push({ name, desc, chords });
  const nm = (deg, semi, suf) => { const r = cqRoot(f, T, deg, semi); return (jazz ? engName(r) : cqName(r.step, r.alt, /^(m|°|ø)/.test(suf))) + suf; };
  if (!jazz) {
    const t = minor ? '1 b3 5' : '1 3 5', s = minor ? '1 b3 5' : '1 3 5', Tl = minor ? 't' : 'T', Sl = minor ? 's' : 'S';
    add('Authentischer Ganzschluss', 'Tonika – Subdominante – Dominantseptakkord – Tonika: die Grundkadenz. Der Leitton der Dominante steigt zur Tonika.',
      [C(0, 0, t, Tl), C(3, 5, s, Sl), C(4, 7, '1 3 5 b7', 'D7'), C(0, 0, t, Tl)]);
    add('Kadenz mit Quartsextvorhalt', 'S mit Sixte ajoutée, dann der kadenzierende Quartsextakkord (Tonika-Töne über dem Dominantbass), der sich in D7 auflöst – die typische Schlussformel.',
      [C(0, 0, t, Tl), C(3, 5, minor ? '1 b3 5 6' : '1 3 5 6', Sl + '65'), C(0, 0, t, 'D64', null, '5'), C(4, 7, '1 3 5 b7', 'D7'), C(0, 0, t, Tl)]);
    add('Halbschluss', 'Die Phrase endet auf der Dominante – ein „Komma“, die Musik bleibt offen.', [C(0, 0, t, Tl), C(3, 5, s, Sl), C(4, 7, '1 3 5', 'D')]);
    add('Trugschluss', 'Statt zur Tonika löst sich die Dominante zur ' + (minor ? 'Durparallele der Subdominante (VI)' : 'Tonikaparallele (vi)') + ' auf – die Erwartung wird getäuscht.',
      [C(0, 0, t, Tl), C(3, 5, s, Sl), C(4, 7, '1 3 5 b7', 'D7'), minor ? C(5, 8, '1 3 5', 'sP') : C(5, 9, '1 b3 5', 'Tp')]);
    add('Plagalschluss', 'Subdominante → Tonika ohne Dominante: der weiche „Amen-Schluss“.', [C(0, 0, t, Tl), C(3, 5, s, Sl), C(0, 0, t, Tl)]);
    add('Doppeldominante', 'Die Dominante der Dominante (mit erhöhter 4. Stufe als Leitton) verstärkt den Zug zur Dominante.',
      [C(0, 0, t, Tl), C(1, 2, '1 3 5 b7', 'DD7', null, '3'), C(4, 7, '1 3 5', 'D'), C(4, 7, '1 3 5 b7', 'D7'), C(0, 0, t, Tl)]);
    add('Neapolitanische Kadenz', 'Der Neapolitaner (Moll-Subdominante mit kleiner Sexte, Terz im Bass) führt über die Dominante zur Tonika – bei Bach ein Ausdruck von Schmerz.',
      [C(0, 0, minor ? t : '1 b3 5', minor ? 't' : 't'), C(1, 1, '1 3 5', 'sN', null, '3'), C(4, 7, '1 3 5 b7', 'D7'), C(0, 0, minor ? t : '1 b3 5', 't')]);
    if (!minor) add('Quintfallsequenz', 'Die Grundtöne fallen jeweils um eine Quinte (bzw. steigen um eine Quarte) durch alle Stufen der Tonart – Bachs liebstes Sequenzmodell, z. B. in vielen Präludien.',
      [C(0, 0, '1 3 5', 'T'), C(3, 5, '1 3 5', 'S'), C(6, 11, '1 b3 b5', 'Đ7'), C(2, 4, '1 b3 5', 'Dp'), C(5, 9, '1 b3 5', 'Tp'), C(1, 2, '1 b3 5', 'Sp'), C(4, 7, '1 3 5 b7', 'D7'), C(0, 0, '1 3 5', 'T')]);
    else add('Quintfallsequenz', 'Die Grundtöne fallen jeweils um eine Quinte durch alle Stufen von Moll – über die Durparallele zurück zur Tonika.',
      [C(0, 0, t, 't'), C(3, 5, s, 's'), C(6, 10, '1 3 5', 'dP'), C(2, 3, '1 3 5', 'tP'), C(5, 8, '1 3 5', 'sP'), C(1, 2, '1 b3 b5', 's6'), C(4, 7, '1 3 5 b7', 'D7'), C(0, 0, t, 't')]);
    add('Lamento-Bass', 'Der Bass steigt chromatisch von der Tonika zur Dominante hinab (Passus duriusculus) – Barock-Figur der Klage, etwa im „Crucifixus“ der h-Moll-Messe.',
      [C(0, 0, '1 b3 5', 't'), C(4, 7, '1 3 5', 'D', null, '3'), C(6, 10, '1 3 5', 'dP'), C(1, 2, '1 3 5', '(D)s', null, '3'), C(3, 5, '1 b3 5', 's'), C(4, 7, '1 3 5', 'D')]);
  } else {
    const I = minor ? ['1 b3 5 6', 'm6'] : ['1 3 5 7', 'maj7'];
    if (!minor) {
      add('II–V–I', 'Die Grundformel des Jazz: Subdominante (IIm7) – Dominante (V7) – Tonika (Imaj7). Die Grundtöne fallen in Quinten; Terz und Septime gleiten jeweils nur einen Halbton.',
        [C(1, 2, '1 b3 5 b7', 'IIm7', nm(1, 2, 'm7')), C(4, 7, '1 3 5 b7', 'V7', nm(4, 7, '7')), C(0, 0, '1 3 5 7', 'Imaj7', nm(0, 0, 'maj7'))]);
      add('Turnaround I–VI–II–V', 'Kreist zurück zum Anfang: Tonika – VI7 (Zwischendominante zur II) – IIm7 – V7. Steht am Ende vieler Standards.',
        [C(0, 0, '1 3 5 7', 'Imaj7', nm(0, 0, 'maj7')), C(5, 9, '1 3 5 b7', 'VI7', nm(5, 9, '7')), C(1, 2, '1 b3 5 b7', 'IIm7', nm(1, 2, 'm7')), C(4, 7, '1 3 5 b7', 'V7', nm(4, 7, '7')), C(0, 0, '1 3 5 7', 'Imaj7', nm(0, 0, 'maj7'))]);
      add('Tritonus-Substitution', 'Statt V7 erklingt ♭II7: beide teilen den Tritonus. Der Bass gleitet chromatisch abwärts zur Tonika.',
        [C(1, 2, '1 b3 5 b7', 'IIm7', nm(1, 2, 'm7')), C(1, 1, '1 3 5 b7', '♭II7', nm(1, 1, '7')), C(0, 0, '1 3 5 7', 'Imaj7', nm(0, 0, 'maj7'))]);
      add('Backdoor-Kadenz', 'IVm7 – ♭VII7 – Imaj7: die Tonika wird über die Moll-Subdominante „durch die Hintertür“ erreicht.',
        [C(3, 5, '1 b3 5 b7', 'IVm7', nm(3, 5, 'm7')), C(6, 10, '1 3 5 b7', '♭VII7', nm(6, 10, '7')), C(0, 0, '1 3 5 7', 'Imaj7', nm(0, 0, 'maj7'))]);
      add('Kettendominanten', 'III7 – VI7 – II7 – V7 – I: jede Dominante löst sich in die nächste auf (Quintfall nur mit Dominantseptakkorden), z. B. in „Sweet Georgia Brown“.',
        [C(2, 4, '1 3 5 b7', 'III7', nm(2, 4, '7')), C(5, 9, '1 3 5 b7', 'VI7', nm(5, 9, '7')), C(1, 2, '1 3 5 b7', 'II7', nm(1, 2, '7')), C(4, 7, '1 3 5 b7', 'V7', nm(4, 7, '7')), C(0, 0, '1 3 5 7', 'Imaj7', nm(0, 0, 'maj7'))]);
      add('Moll-Subdominante', 'Imaj7 – IVmaj7 – IVm6 – Imaj7: die Subdominante wird nach Moll eingetrübt – eine der schönsten Farbwendungen.',
        [C(0, 0, '1 3 5 7', 'Imaj7', nm(0, 0, 'maj7')), C(3, 5, '1 3 5 7', 'IVmaj7', nm(3, 5, 'maj7')), C(3, 5, '1 b3 5 6', 'IVm6', nm(3, 5, 'm6')), C(0, 0, '1 3 5 7', 'Imaj7', nm(0, 0, 'maj7'))]);
      add('Blues (12 Takte)', 'I7 – IV7 – I7 – I7 – IV7 – IV7 – I7 – I7 – V7 – IV7 – I7 – V7: alle Hauptstufen als Dominantseptakkorde.',
        [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7].map(x => { const d = { 0: 0, 5: 3, 7: 4 }[x], lab = { 0: 'I7', 5: 'IV7', 7: 'V7' }[x]; return C(d, x, '1 3 5 b7', lab, nm(d, x, '7')); }));
    } else {
      add('Moll-II–V–i', 'IIm7♭5 – V7♭9 – Im6: die Moll-Kadenz. Die ♭9 der Dominante ist die ♭6 der Tonart und fällt zur Quinte.',
        [C(1, 2, '1 b3 b5 b7', 'IIø7', nm(1, 2, 'm7♭5')), C(4, 7, '1 3 b7 b9', 'V7♭9', nm(4, 7, '7♭9')), C(0, 0, I[0], 'Im6', nm(0, 0, 'm6'))]);
      add('Moll-Turnaround', 'Im6 – VIm7♭5 – IIm7♭5 – V7alt: kreisende Moll-Wendung zurück zur Tonika.',
        [C(0, 0, I[0], 'Im6', nm(0, 0, 'm6')), C(5, 9, '1 b3 b5 b7', 'VIø7', nm(5, 9, 'm7♭5')), C(1, 2, '1 b3 b5 b7', 'IIø7', nm(1, 2, 'm7♭5')), C(4, 7, '1 3 b7 #9 b13', 'V7alt', nm(4, 7, '7alt')), C(0, 0, I[0], 'Im6', nm(0, 0, 'm6'))]);
      add('Tritonus-Substitution', 'IIm7♭5 – ♭II7 – Im6: der Bass gleitet chromatisch zur Moll-Tonika.',
        [C(1, 2, '1 b3 b5 b7', 'IIø7', nm(1, 2, 'm7♭5')), C(1, 1, '1 3 5 b7', '♭II7', nm(1, 1, '7')), C(0, 0, I[0], 'Im6', nm(0, 0, 'm6'))]);
      add('Klischee-Linie', 'Im – Im(maj7) – Im7 – Im6: eine Stimme fällt chromatisch über dem liegenden Moll-Akkord (z. B. „My Funny Valentine“).',
        [C(0, 0, '1 b3 5', 'Im', nm(0, 0, 'm')), C(0, 0, '1 b3 5 7', 'Im(maj7)', nm(0, 0, 'm(maj7)')), C(0, 0, '1 b3 5 b7', 'Im7', nm(0, 0, 'm7')), C(0, 0, '1 b3 5 6', 'Im6', nm(0, 0, 'm6'))]);
      add('Moll-Blues (12 Takte)', 'Im7 – IVm7 – Im7 – Im7 – IVm7 – IVm7 – Im7 – Im7 – ♭VI7 – V7 – Im7 – V7.',
        [['m7', 0, 0], ['m7', 3, 5], ['m7', 0, 0], ['m7', 0, 0], ['m7', 3, 5], ['m7', 3, 5], ['m7', 0, 0], ['m7', 0, 0], ['7', 5, 8], ['7', 4, 7], ['m7', 0, 0], ['7', 4, 7]]
          .map(([q, d, x]) => C(d, x, q === 'm7' ? '1 b3 5 b7' : '1 3 5 b7', { 0: 'Im7', 5: 'IVm7', 8: '♭VI7', 7: 'V7' }[x], nm(d, x, q))));
    }
  }
  return P;
}
// Stimmführung: obere Stimmen eng und möglichst nah am vorigen Akkord, Grundton (bzw. Basston) im Bass
function cqVoice(chords) {
  let prev = null;
  return chords.map(c => {
    const pcs = c.tones.length >= 4 && c.tones[0].step === c.bass.step && c.tones[0].alt === c.bass.alt ? c.tones.slice(1) : c.tones;
    let best = null;
    for (let base = 52; base <= 66; base++) {   // tiefster Ton der Oberstimmen
      const up = pcs.map(t => { let m = t.midi; while (m < base) m += 12; while (m >= base + 12) m -= 12; return Object.assign({}, t, { midi: m }); }).sort((a, b) => a.midi - b.midi);
      if (up[up.length - 1].midi > 81) continue;
      const cost = prev ? up.reduce((a, t, i) => a + Math.abs(t.midi - (prev[Math.min(i, prev.length - 1)] || t.midi)), 0) : Math.abs(up[0].midi - 60) * 2;
      if (!best || cost < best.cost) best = { up, cost };
    }
    prev = best.up.map(t => t.midi);
    let b = c.bass.midi; while (b >= 52) b -= 12; while (b < 40) b += 12;
    return { up: best.up, bass: Object.assign({}, c.bass, { midi: b }) };
  });
}
function renderCircle() {
  const P = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; };
  const seg = (r0, r1, i) => { const a0 = i * 30 - 15, a1 = i * 30 + 15, [x0, y0] = P(r1, a0), [x1, y1] = P(r1, a1), [x2, y2] = P(r0, a1), [x3, y3] = P(r0, a0);
    return `M${x0},${y0} A${r1},${r1} 0 0 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 0 0 ${x3},${y3} Z`; };
  const fam = {}, F = CQ.minor ? { in0: 't', in1: 'd', in11: 's', out0: 'tP', out1: 'dP', out11: 'sP' } : { out0: 'T', out1: 'D', out11: 'S', in0: 'Tp', in1: 'Dp', in11: 'Sp' };
  for (const [k, v] of Object.entries(F)) fam[(k.startsWith('out') ? 'o' : 'i') + ((CQ.pos + +k.replace(/\D+/, '')) % 12)] = v;
  let h = '';
  for (let i = 0; i < 12; i++) {
    const selO = !CQ.minor && CQ.pos === i, selI = CQ.minor && CQ.pos === i;
    const [xo, yo] = P(160, i * 30), [xi, yi] = P(103, i * 30), [xf, yf] = P(180, i * 30 + 9), [xg, yg] = P(120, i * 30 + 9);
    const two = i >= 5 && i <= 7, mj = ['H', 'Fis', 'Des'][i - 5], mjA = ['Ces', 'Ges', 'Cis'][i - 5], mn = ['gis', 'dis', 'b'][i - 5], mnA = ['as', 'es', 'ais'][i - 5];
    h += `<path class="seg${selO ? ' sel' : fam['o' + i] ? ' fam' : ''}" data-p="${i}" data-m="0" d="${seg(132, 192, i)}"/>`;
    h += `<path class="seg${selI ? ' sel' : fam['i' + i] ? ' fam' : ''}" data-p="${i}" data-m="1" d="${seg(76, 132, i)}"/>`;
    h += two ? `<text class="maj" x="${xo}" y="${yo - 9}" style="font-size:17px">${mj}</text><text class="maj" x="${xo}" y="${yo + 9}" style="font-size:13px;fill:var(--ink2)">${mjA}</text>` : `<text class="maj" x="${xo}" y="${yo}">${CQ_MAJ[i]}</text>`;
    h += two ? `<text class="min" x="${xi}" y="${yi - 7}" style="font-size:14px">${mn}</text><text class="min" x="${xi}" y="${yi + 7}" style="font-size:11px;fill:var(--ink2)">${mnA}</text>` : `<text class="min" x="${xi}" y="${yi}">${CQ_MIN[i]}</text>`;
    if (fam['o' + i]) h += `<text class="fn" x="${xf}" y="${yf}">${fam['o' + i]}</text>`;
    if (fam['i' + i]) h += `<text class="fn" x="${xg}" y="${yg}">${fam['i' + i]}</text>`;
  }
  const f = cqFifths(CQ.pos, CQ.alt);
  h += `<circle r="76" fill="rgba(255,255,255,.2)" stroke="rgba(107,88,67,.55)"/>`;
  if (S.cqSig !== false) h += `<text class="ctr" y="-8">${f === 0 ? '0' : Math.abs(f) + ' ' + (f > 0 ? '♯' : '♭')}</text><text class="ctr2" y="20">${f === 0 ? 'keine Vorzeichen' : f > 0 ? (f === 1 ? 'Kreuz' : 'Kreuze') : (f === -1 ? 'Be' : 'Bes')}</text>`;
  else h += `<text class="ctr2" y="0">Vorzeichen?</text>`;
  if (S.cqSig !== false) {   // kleine Notenzeile mit den Vorzeichen außen an jeder Tonart
    const SH = [0, 1.5, -0.5, 1, 2.5, 0.5, 2], FL = [2, 0.5, 2.5, 1, 3, 1.5, 3.5], sp = 4.8;
    for (let i = 0; i < 12; i++) {
      const fi = cqFifths(i, CQ.alt && i === CQ.pos), [cx, cy] = P(230, i * 30), w = 52, x0 = cx - w / 2, y0 = cy - 2 * sp;
      for (let l = 0; l < 5; l++) h += `<path class="stl" d="M${x0},${y0 + l * sp}H${x0 + w}"/>`;
      const n = Math.abs(fi), pos = fi > 0 ? SH : FL, gx = x0 + (w - (n - 1) * 6.4) / 2;
      for (let k = 0; k < n; k++) h += `<text class="acc" x="${gx + k * 6.4}" y="${y0 + pos[k] * sp - (fi > 0 ? 0 : 2.8)}">${fi > 0 ? '♯' : '♭'}</text>`;
    }
  }
  const svg = $('#circle'); svg.setAttribute('viewBox', S.cqSig !== false ? '-266 -266 532 532' : '-200 -200 400 400');
  svg.innerHTML = h;
  $('#cqSigBtn').textContent = S.cqSig !== false ? 'Vorzeichen ausblenden' : 'Vorzeichen einblenden';
}
$('#cqSigBtn').onclick = () => { S.cqSig = S.cqSig === false; save(); renderCircle(); hook('cq'); };
$('#circle').addEventListener('click', e => { const s = e.target.closest('.seg'); if (!s) return; CQ.pos = +s.dataset.p; CQ.minor = s.dataset.m === '1'; CQ.alt = false; renderCircle(); renderCircleDetail(); cqPlay('tonic'); hook('key'); });
let cqTk = null, cqData = null, cqTimers = [];
function renderCircleDetail() {
  const f = cqFifths(CQ.pos, CQ.alt), minor = CQ.minor, sc = cqScale(f, minor, true), tri = cqTriads(f, minor);
  cqData = { f, minor, sc, tri, ex: cqExtras(f, minor) };
  const title = cqName(sc[0].step, sc[0].alt, minor) + (minor ? '-Moll' : '-Dur');
  const ord = f >= 0 ? CQ_SHARPS : CQ_FLATS, sgn = f >= 0 ? 1 : -1, n = Math.abs(f);
  const names = ord.map((st, i) => { const nm = cqName(st, sgn, false); return i < n ? `<b>${nm}</b>` : nm; });
  const keyAt = (pos, mi) => ({ pos: (pos + 12) % 12, minor: mi, label: (mi ? CQ_MIN : CQ_MAJ)[(pos + 12) % 12] + (mi ? '-Moll' : '-Dur') });
  const varPos = minor ? CQ.pos + 3 : CQ.pos - 3;   // gleichnamige Tonart (Variante) liegt drei Quinten entfernt
  const rel = [['Dominante', keyAt(CQ.pos + 1, minor)], ['Subdominante', keyAt(CQ.pos - 1, minor)], ['Parallele', keyAt(CQ.pos, !minor)], ['Variante', keyAt(varPos, !minor)]];
  let h = `<h2>${title}</h2><div class="sig">${n === 0 ? 'keine Vorzeichen' : `${n} ${f > 0 ? (n === 1 ? 'Kreuz' : 'Kreuze') : (n === 1 ? 'Be' : 'Bes')}: ${names.slice(0, n).join(', ')}`}</div>`;
  h += `<div class="order">Reihenfolge der ${f >= 0 ? 'Kreuze' : 'Bes'}: ${names.join(' · ')}</div>`;
  if (CQ.pos >= 5 && CQ.pos <= 7) { const o = cqScale(cqFifths(CQ.pos, !CQ.alt), minor, false)[0];
    h += `<div class="rel" style="margin-top:6px"><button data-act="enh">enharmonisch als ${cqName(o.step, o.alt, minor)}${minor ? '-Moll' : '-Dur'} schreiben</button></div>`; }
  h += `<div class="k">Tonleiter${minor ? ' (harmonisch Moll: 7. Stufe erhöht als Leitton)' : ''} und Dreiklänge</div><div id="studyStaff"></div>`;
  h += `<div class="plays"><button data-act="scale">${IC.play}Tonleiter</button><button data-act="cad">${IC.play}Kadenz ${minor ? 't – s – D – t' : 'T – S – D – T'}</button></div>`;
  h += `<div class="k">Leitereigene Dreiklänge – antippen zum Hören</div><div class="triads">${tri.map((t, d) => `<button data-act="tri${d}" title="${t.fnt}"><b>${t.rom}</b><em>${t.fn}</em>${t.name}<br>${t.tones.map(x => cqName(x.step, x.alt, false)).join('–')}</button>`).join('')}</div>`;
  h += `<div class="small" style="margin-top:4px">${minor ? 'In Moll ist die Dominante meist ein Dur-Akkord: die 7. Stufe wird zum Leitton erhöht.' : 'Hauptdreiklänge: T, S, D (Dur). Nebendreiklänge: ihre Parallelen Tp, Sp, Dp (Moll), jeweils eine kleine Terz tiefer.'}</div>`;
  const jazz = S.cqTab === 'jazz';
  cqData.ex = jazz ? cqJazz(f, minor) : cqData.ex; cqData.prog = cqProgs(f, minor, jazz); cqData.jazz = jazz;
  h += `<div class="cqtabs"><button data-act="tabklassik" class="${jazz ? '' : 'act'}">Klassische Harmonik</button><button data-act="tabjazz" class="${jazz ? 'act' : ''}">Jazz-Harmonik</button></div>`;
  if (jazz) h += `<div class="small" style="margin:4px 0 0">Jazz-Akkordsymbole verwenden englische Tonnamen: <b>B</b> = H, <b>B♭</b> = B. Notiert mit dem Grundton im Bass und den übrigen Tönen eng darüber.</div>`;
  const GRP = jazz ? { D: 'Tonika-Klänge', E: 'Subdominant-Klänge', F: 'Dominanten, Optionen und Alterationen' } : { A: 'Septakkorde der Stufen', B: 'Die Dominante und ihre Erweiterungen', C: 'Subdominante, Zwischendominanten und Farbklänge' };
  for (const g of Object.keys(GRP)) h += `<div class="k">${GRP[g]}</div><div class="cqstaff" id="cqStaff${g}"></div><div class="triads">${cqData.ex.map((x, k) => x.grp !== g ? '' :
    `<button data-act="ex${k}"><b>${jazz ? x.sym : x.fn}</b><em>${jazz ? x.fn : x.sym}</em>${x.tones.map(t => cqName(t.step, t.alt, false)).join('–')}</button>`).join('')}</div><div class="cqdesc" id="cqDesc${g}">Akkord antippen: hören und Erklärung lesen.</div>`;
  h += `<div class="k">${jazz ? 'Typische Verbindungen (Changes)' : 'Kadenzen und Verbindungen'}</div><div class="rel">${cqData.prog.map((p, k) => `<button data-act="prog${k}">${p.name}</button>`).join('')}</div>`;
  h += `<div class="cqstaff" id="cqProgStaff"></div><div class="cqdesc" id="cqProgDesc">Verbindung antippen: anhören und mitlesen.</div>`;
  h += `<div class="k">Verwandte Tonarten</div><div class="rel">${rel.map(([t, k]) => `<button data-act="go${k.pos}_${k.minor ? 1 : 0}"><i>${t}</i>${k.label}</button>`).join('')}</div>`;
  $('#circleDetail').innerHTML = h;
  renderCircleStaff();
}
async function renderCircleStaff() {
  const d = cqData, box = $('#studyStaff'); if (!box) return;
  try { await initVerovio(); cqTk = cqTk || new verovio.toolkit(); } catch (e) { box.innerHTML = '<div class="small">Notenbild nicht verfügbar.</div>'; return; }
  if (d !== cqData) return;
  const LET = 'cdefgab', ACC = { '-2': 'ff', '-1': 'f', 0: 'n', 1: 's', 2: 'x' };
  let seen = {};   // im Takt schon gesetzte Vorzeichen (gelten bis zum Taktstrich)
  const note = (x, id, dur) => { const oct = Math.floor((x.midi - x.alt) / 12) - 1, key = x.step + '_' + oct, cur = key in seen ? seen[key] : x.sig, acc = x.alt !== cur; seen[key] = x.alt;
    return `<note${id ? ` xml:id="${id}"` : ''} pname="${LET[x.step]}" oct="${oct}"${dur ? ` dur="${dur}"` : ''}${acc ? ` accid="${ACC[x.alt]}"` : ''}/>`; };
  const head = '<?xml version="1.0" encoding="UTF-8"?><mei xmlns="http://www.music-encoding.org/ns/mei" meiversion="4.0.1"><meiHead><fileDesc><titleStmt><title/></titleStmt><pubStmt/></fileDesc></meiHead><music><body><mdiv><score>' +
    `<scoreDef key.sig="${d.f === 0 ? '0' : Math.abs(d.f) + (d.f > 0 ? 's' : 'f')}"><staffGrp><staffDef n="1" lines="5" clef.shape="G" clef.line="2"/></staffGrp></scoreDef><section>`;
  let mei = '<?xml version="1.0" encoding="UTF-8"?><mei xmlns="http://www.music-encoding.org/ns/mei" meiversion="4.0.1"><meiHead><fileDesc><titleStmt><title/></titleStmt><pubStmt/></fileDesc></meiHead><music><body><mdiv><score>';
  mei += `<scoreDef key.sig="${d.f === 0 ? '0' : Math.abs(d.f) + (d.f > 0 ? 's' : 'f')}"><staffGrp><staffDef n="1" lines="5" clef.shape="G" clef.line="2"/></staffGrp></scoreDef><section>`;
  mei += `<measure n="1" right="dbl"><staff n="1"><layer n="1">${d.sc.slice(0, 8).map((x, i) => note(x, 'cqs' + i, 4)).join('')}</layer></staff></measure>`;
  seen = {};
  mei += `<measure n="2" right="end"><staff n="1"><layer n="1">${d.tri.map((t, i) => `<chord xml:id="cqc${i}" dur="1">${t.tones.map(x => note(x)).join('')}</chord>`).join('')}</layer></staff>${d.tri.map((t, i) => `<harm startid="#cqc${i}" place="below">${S.labels === 'funk' ? t.fn : t.rom}</harm>`).join('')}</measure>`;
  mei += '</section></score></mdiv></body></music></mei>';
  const w = Math.max(300, box.clientWidth), scale = w < 520 ? 34 : 42;
  cqTk.setOptions({ pageWidth: Math.round(w * 100 / scale), pageHeight: 60000, adjustPageHeight: true, scale, breaks: 'auto', header: 'none', footer: 'none',
    pageMarginLeft: 10, pageMarginRight: 10, pageMarginTop: 30, pageMarginBottom: 20, svgViewBox: false, smuflTextFont: 'embedded' });
  cqTk.loadData(mei); box.innerHTML = cqTk.renderToSVG(1);
  const ks = d.f === 0 ? '0' : Math.abs(d.f) + (d.f > 0 ? 's' : 'f');
  const head2 = head.replace(/<scoreDef[\s\S]*?<\/scoreDef>/, `<scoreDef key.sig="${ks}"><staffGrp symbol="brace" bar.thru="true"><staffDef n="1" lines="5" clef.shape="G" clef.line="2"/><staffDef n="2" lines="5" clef.shape="F" clef.line="4"/></staffGrp></scoreDef>`);
  const grand = (items, idp) => {   // Oberstimmen im Violin-, Basston im Bassschlüssel
    const vs = cqVoice(items.map(x => ({ tones: x.tones, bass: x.bass || x.tones[0] })));
    return items.map((x, k) => { seen = {}; const up = `<chord xml:id="${idp}${x.k}" dur="1">${vs[k].up.map(t => note(t)).join('')}</chord>`; seen = {};
      return `<measure n="${k + 1}"><staff n="1"><layer n="1">${up}</layer></staff><staff n="2"><layer n="1">${note(vs[k].bass, null, 1)}</layer></staff><harm startid="#${idp}${x.k}" place="above">${esc(x.label)}</harm></measure>`; }).join('');
  };
  for (const g of 'ABCDEF') {   // je Gruppe eine Notenzeile; jeder Akkord in eigenem Takt
    const el = $('#cqStaff' + g); if (!el) continue;
    let m = d.jazz ? head2 : head, n = 0;
    if (d.jazz) m += grand(d.ex.map((x, k) => ({ x, k })).filter(o => o.x.grp === g).map(o => ({ k: o.k, tones: o.x.tones, label: o.x.sym })), 'cqx');
    else d.ex.forEach((x, k) => { if (x.grp !== g) return; seen = {}; n++;
      m += `<measure n="${n}"><staff n="1"><layer n="1"><chord xml:id="cqx${k}" dur="1">${x.tones.map(t => note(t)).join('')}</chord></layer></staff><harm startid="#cqx${k}" place="below">${x.fn}</harm></measure>`; });
    cqTk.loadData(m + '</section></score></mdiv></body></music></mei>'); el.innerHTML = cqTk.renderToSVG(1);
  }
  cqRenderProg = k => {   // gewählte Verbindung als Klaviersatz
    const el = $('#cqProgStaff'), p = d.prog[k]; if (!el || !p) return;
    const lab = c => d.jazz ? c.sym : (S.labels === 'funk' ? c.lab : c.lab);
    cqTk.loadData(head2 + grand(p.chords.map((c, i) => ({ k: i, tones: c.tones, bass: c.bass, label: d.jazz ? c.sym : c.lab })), 'cqp') + '</section></score></mdiv></body></music></mei>');
    el.innerHTML = cqTk.renderToSVG(1); $('#cqProgDesc').textContent = p.desc;
    $$('#circleDetail [data-act^="prog"]').forEach(b => b.classList.toggle('on', b.dataset.act === 'prog' + k));
  };
}
let cqRenderProg = () => {};
function cqLight(sel, at, dur) {
  cqTimers.push(setTimeout(() => { $$(sel).forEach(el => el.classList.add('on')); }, at * 1000));
  cqTimers.push(setTimeout(() => { $$(sel).forEach(el => el.classList.remove('on')); }, (at + dur) * 1000));
}
function cqPlay(what) {
  const d = cqData; if (!d) return;
  audio.ensure(); cqTimers.forEach(clearTimeout); cqTimers = []; $$('#studyStaff .on, .triads .on').forEach(el => el.classList.remove('on'));
  const t0 = audio.now() + 0.04;
  const chord = (i, at, dur) => { const t = d.tri[i]; audio.note(t.tones[0].midi - 12, t0 + at, dur, 0.5, 3); t.tones.forEach(x => audio.note(x.midi, t0 + at, dur, 0.55, 1));
    cqLight('#cqc' + i + ', .triads [data-act="tri' + i + '"]', at, dur); };
  if (what === 'tonic') chord(0, 0, 1.2);
  else if (what === 'scale') d.sc.slice(0, 8).forEach((x, i) => { audio.note(x.midi, t0 + i * 0.34, i === 7 ? 1 : 0.36, 0.6, 1); cqLight('#cqs' + i, i * 0.34, 0.34); });
  else if (what === 'cad') [0, 3, 4, 0].forEach((c, k) => chord(c, k * 0.85, k === 3 ? 1.6 : 0.85));
  else if (what.startsWith('tri')) chord(+what.slice(3), 0, 1.3);
  else if (what.startsWith('ex') && !d.jazz) { const k = +what.slice(2), x = d.ex[k];
    audio.note(x.tones[0].midi - 12, t0, 1.6, 0.5, 3); x.tones.forEach((t, i) => audio.note(t.midi, t0 + i * 0.07, 1.6 - i * 0.07, 0.5, 1));
    cqLight('#cqx' + k + ', .triads [data-act="ex' + k + '"]', 0, 1.6);
    const de = $('#cqDesc' + x.grp); if (de) de.textContent = x.desc; }
  else if (what.startsWith('prog')) { const k = +what.slice(4), p = d.prog[k]; cqRenderProg(k);
    const vs = cqVoice(p.chords), dt = d.jazz ? 1.25 : 0.95;
    vs.forEach((v, i) => { const at = i * dt, len = i === vs.length - 1 ? 1.8 : dt;
      audio.note(v.bass.midi, t0 + at, len, 0.55, 3); v.up.forEach(t => audio.note(t.midi, t0 + at + 0.01, len, 0.48, 1)); cqLight('#cqp' + i, at, len); }); }
  else if (what.startsWith('ex') && d.jazz) { const k = +what.slice(2), x = d.ex[k], v = cqVoice([{ tones: x.tones, bass: x.tones[0] }])[0];
    audio.note(v.bass.midi, t0, 1.8, 0.55, 3); v.up.forEach((t, i) => audio.note(t.midi, t0 + 0.02 + i * 0.05, 1.8, 0.48, 1));
    cqLight('#cqx' + k + ', .triads [data-act="ex' + k + '"]', 0, 1.8); const de = $('#cqDesc' + x.grp); if (de) de.textContent = x.desc; }
  else if (what.startsWith('note')) { const x = d.sc[+what.slice(4)]; audio.note(x.midi, t0, 0.9, 0.6, 1); cqLight('#cqs' + what.slice(4), 0, 0.6); }
}
$('#circleDetail').addEventListener('click', e => {
  const g = e.target.closest('#studyStaff g.chord, #studyStaff g.note, .cqstaff g.chord');
  if (g && g.id) { if (g.id.startsWith('cqp')) { /* Verbindung: ganze Folge über den Knopf */ } else if (g.id.startsWith('cqx')) cqPlay('ex' + g.id.slice(3)); else if (g.id.startsWith('cqc')) cqPlay('tri' + g.id.slice(3)); else if (g.id.startsWith('cqs')) cqPlay('note' + g.id.slice(3)); return; }
  const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
  if (act === 'tabklassik' || act === 'tabjazz') { S.cqTab = act === 'tabjazz' ? 'jazz' : 'klassik'; save(); renderCircleDetail(); hook('cq'); return; }
  if (act === 'enh') { CQ.alt = !CQ.alt; renderCircle(); renderCircleDetail(); }
  else if (act.startsWith('go')) { const [p, m] = act.slice(2).split('_'); CQ.pos = +p; CQ.minor = m === '1'; CQ.alt = false; renderCircle(); renderCircleDetail(); cqPlay('tonic'); hook('key'); }
  else { cqPlay(act); if (act.startsWith('prog')) hook('prog', act); }
});

// ---------- Inhalt ----------
const KEYS = ['C-Dur', 'c-Moll', 'D-Dur', 'd-Moll', 'Es-Dur', 'E-Dur', 'e-Moll', 'F-Dur', 'f-Moll', 'G-Dur', 'g-Moll', 'A-Dur', 'a-Moll', 'B-Dur', 'h-Moll'];
const WTK_KEYS = ['C-Dur', 'c-Moll', 'Cis-Dur', 'cis-Moll', 'D-Dur', 'd-Moll', 'Es-Dur', 'es-Moll', 'E-Dur', 'e-Moll', 'F-Dur', 'f-Moll',
  'Fis-Dur', 'fis-Moll', 'G-Dur', 'g-Moll', 'As-Dur', 'gis-Moll', 'A-Dur', 'a-Moll', 'B-Dur', 'b-Moll', 'H-Dur', 'h-Moll'];
let curBook = BOOKS[0];
const tocEntry = (label, key, bwv, id, on) => `<button class="entry ${on ? 'on' : 'off'}" ${on ? `data-open="${id}"` : ''}>
  <span class="num">${label}</span><span>${key}</span><span class="dots"></span><span class="bwv">${typeof bwv === 'number' ? 'BWV ' + bwv : esc(bwv || '')}</span></button>`;
function renderToc() {
  const avail = id => catalog.some(c => c.id === id && c.available);
  const b = curBook;
  $('#bookTitle').textContent = b.t; $('#tocTitle').textContent = b.t; $('#tocSub').textContent = b.sub;
  $('#tocH1').textContent = b.h[0]; $('#tocH2').textContent = b.h[1];
  $('#tocSin').parentElement.style.display = b.list ? 'none' : '';
  if (b.priv) {   // eigenes Buch: Stücke mit Löschen-Knopf, darunter „weitere Noten laden“
    $('#tocInv').innerHTML = catalog.filter(c => c.book === b.id).map(c => `<div class="privrow">${tocEntry(esc(c.title), c.keyName, c.time ? c.time.num + '/' + c.time.den : '', c.id, true)}<button class="privdel" data-del="${c.id}" title="Stück löschen">×</button></div>`).join('') +
      '<button class="privadd">+ Weitere Noten laden</button> <button class="privadd privren">Komponist ändern</button>' +
      `<div class="privrenbox" style="display:none"><input id="privComp" value="${esc(b.t)}" autocomplete="off"> <button class="privadd privrenok">Übernehmen</button></div>` +
      '<div class="small privhint">Nur auf diesem Gerät gespeichert, nicht online. Auf dem iPad bleiben die Noten am sichersten erhalten, wenn die App über „Zum Home-Bildschirm“ installiert ist.</div>';
    $('#tocSin').innerHTML = '';
  } else if (b.list) {   // Komponisten-Buch: eine Liste der Stücke
    $('#tocInv').innerHTML = catalog.filter(c => c.book === b.id).map(c => tocEntry(esc(c.title), c.keyName === 'Ganztonleiter' ? '' : c.keyName, c.opus, c.id, c.available)).join('') ||
      `<div class="small">${catalogLoaded ? 'Die Stücke dieses Buchs sind noch nicht angekommen. Bitte die Seite einmal neu laden.' : 'Die Stücke werden geladen …'}</div>`;
    $('#tocSin').innerHTML = '';
  } else if (b.id === 'inv') {
    $('#tocInv').innerHTML = KEYS.map((k, i) => tocEntry('Inventio ' + (i + 1), k, 772 + i, 'bwv' + (772 + i), avail('bwv' + (772 + i)))).join('');
    $('#tocSin').innerHTML = KEYS.map((k, i) => tocEntry('Sinfonia ' + (i + 1), k, 787 + i, 'bwv' + (787 + i), avail('bwv' + (787 + i)))).join('');
  } else if (b.id === 'fs') {   // je Suite eine Überschrift, darunter die Sätze; Sätze ohne Notentext ausgegraut
    const SU = [[1, 812, 'd-Moll'], [2, 813, 'c-Moll'], [3, 814, 'h-Moll'], [4, 815, 'Es-Dur'], [5, 816, 'G-Dur'], [6, 817, 'E-Dur']];
    const col = list => list.map(([n, bwv, k]) => `<div class="tocsuite">Suite ${n} · ${k}</div>` +
      catalog.filter(c => c.book === 'fs' && c.suite === n).map(c => tocEntry(esc(c.title), '', bwv, c.id, c.available)).join('')).join('');
    $('#tocInv').innerHTML = col(SU.slice(0, 3)); $('#tocSin').innerHTML = col(SU.slice(3));
  } else if (b.id === 'gold') {
    const gk = n => [15, 21, 25].includes(n) ? 'g-Moll' : 'G-Dur';
    const ge = (label, n, id) => tocEntry(label, gk(n), 988, id, avail(id));
    $('#tocInv').innerHTML = ge('Aria', 0, 'bwv988a') + Array.from({ length: 15 }, (_, i) => ge('Variatio ' + (i + 1), i + 1, 'bwv988v' + (i + 1))).join('');
    // Variatio 16 (Ouverture) wechselt die Taktart und steht deshalb als zwei Teile im Inhalt
    $('#tocSin').innerHTML = ge('Variatio 16 · Ouverture', 16, 'bwv988v16a') + ge('Variatio 16 · Fughetta', 16, 'bwv988v16b') +
      Array.from({ length: 14 }, (_, i) => ge('Variatio ' + (i + 17), i + 17, 'bwv988v' + (i + 17))).join('') + ge('Aria da capo', 31, 'bwv988da');
  } else {
    $('#tocInv').innerHTML = WTK_KEYS.map((k, i) => tocEntry('Präludium ' + (i + 1), k, 846 + i, `bwv${846 + i}p`, avail(`bwv${846 + i}p`))).join('');
    $('#tocSin').innerHTML = WTK_KEYS.map((k, i) => tocEntry('Fuge ' + (i + 1), k, 846 + i, `bwv${846 + i}f`, avail(`bwv${846 + i}f`))).join('');
  }
}
function openBook(book) {
  curBook = book;
  ['#bookView', '#scoreView'].forEach(v => $(v).style.setProperty('--c', book.c));
  renderToc(); show('bookView');
}
renderToc();
DATA.catalog().then(c => { catalog = c.concat(catalog.filter(x => x.private)); catalogLoaded = true; renderToc(); return refreshPrivate(); }).catch(() => toast('Inhaltsverzeichnis nicht erreichbar'));
$('#bookView').addEventListener('click', e => {
  const del = e.target.closest('.privdel'); if (del) return deletePrivate(del);
  if (e.target.closest('.privren')) { $('.privrenbox').style.display = ''; $('#privComp').focus(); $('#privComp').select(); return; }
  if (e.target.closest('.privrenok')) return renamePrivate($('#privComp').value);
  if (e.target.closest('.privadd')) return pickFiles();
  const en = e.target.closest('.entry'); if (!en) return;
  if (en.dataset.open) openPiece(en.dataset.open);
  else toast('Dieses Stück ist noch nicht im Buch');
});
$('#tocBack').onclick = () => show('library');
$('#scoreBack').onclick = () => { stopPlayback(); show('bookView'); };

// ---------- Verovio ----------
let tk = null, verovioReady = null;
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
}
function initVerovio() {
  if (verovioReady) return verovioReady;
  verovioReady = (async () => {
    for (const u of [null].concat(VEROVIO_SRC)) {   // null: schon eingebettet
      try {
        if (u) await loadScript(u);
        if (!window.verovio) continue;
        await new Promise(res => {
          const m = verovio.module;
          if (m.calledRun || (m.asm && m._malloc)) return res();
          const prev = m.onRuntimeInitialized;
          m.onRuntimeInitialized = () => { prev && prev(); res(); };
          setTimeout(res, 15000);
        });
        tk = new verovio.toolkit();
        if (PROBE && verovio.enableLog) try { verovio.enableLog(verovio.LOG_OFF); } catch (e) {}   // keine Verovio-Warnungen in der Konsole
        return tk;
      } catch (e) { console.warn('Verovio-Quelle fehlgeschlagen', u, e); }
    }
    throw new Error('Verovio konnte nicht geladen werden');
  })();
  return verovioReady;
}

let rendered = false;
async function openPiece(id) {
  stopPlayback(); clearSelection(); hideCards();
  show('scoreView');
  const meta = catalog.find(c => c.id === id) || { id };
  const bk = meta.book && BOOKS.find(b => b.id === meta.book); if (bk && bk !== curBook) { curBook = bk; ['#bookView', '#scoreView'].forEach(v => $(v).style.setProperty('--c', bk.c)); renderToc(); }
  $('#scoreView .topbar .title').textContent = [meta.title, meta.keyName && meta.keyName !== 'Ganztonleiter' && !(meta.title || '').includes(meta.keyName) ? meta.keyName : ''].filter(Boolean).join(' · ');
  $('#pageHead').innerHTML = `<h2>${esc(meta.title || '')}</h2><div class="meta">${[meta.composer ? esc(meta.composer) : '', meta.keyName === 'Ganztonleiter' || (meta.title || '').includes(meta.keyName) ? '' : meta.keyName, meta.bwv ? 'BWV ' + meta.bwv : meta.opus ? esc(meta.opus) : '', meta.voicesLabel].filter(Boolean).join(' · ')}</div>`;
  $('#score').innerHTML = '<div id="loading">Notenstecher bei der Arbeit …</div>';
  $('#secLayer').innerHTML = ''; $('#cursor').style.display = 'none'; layout = null; rendered = false;
  $('#aboutBtn').style.display = 'none';
  try {
    const [p] = await Promise.all([DATA.piece(id), initVerovio()]);
    piece = p;
    model = buildModel(piece); computeAccidentals(model); loadOwn(id); harmony = analyzeHarmony(model, own);
    playable = model.notes.filter(n => !n.tieEnd).sort((a, b) => a.onset - b.onset || a.role - b.role);
    TOTAL = mStart(model.measures + 1);
    VOICE_NAMES = model.voiceCount === 2 ? { 1: 'Oberstimme', 3: 'Unterstimme' } : { 1: 'Sopran', 2: 'Alt', 4: 'Tenor', 3: 'Bass' };
    loadSections(id); buildChips(); syncPanel();
    playhead = piece.pickup ? MEASURE - piece.pickup : 0;
    loadAbout(id, meta);
    STORE.set('bach.last', id);
    $('#scroller').scrollTop = 1;
    render(); rendered = true;
    hook('piece', id);
  } catch (e) {
    console.error(e);
    $('#score').innerHTML = '<div id="loading">Das Stück oder der Notenstecher (Verovio) konnte nicht geladen werden. Bitte Internetverbindung prüfen.</div>';
  }
}

let layout = null;
function render() {
  const pageEl = $('#page');
  const w = Math.min($('#scroller').clientWidth, 1100);
  pageEl.style.width = w + 'px';
  const scale = Math.round(S.zoom * Math.max(28, Math.min(48, w / 19)));
  const mei = buildMEI(model, harmony, { harm: S.harm, ghosts: S.ghosts, func: S.labels === 'funk' });
  tk.setOptions({
    pageWidth: Math.round(w * 100 / scale), pageHeight: 60000, adjustPageHeight: true, scale,
    breaks: 'auto', header: 'none', footer: 'none',
    pageMarginLeft: 40, pageMarginRight: 40, pageMarginTop: sections.length ? 120 : 40, pageMarginBottom: 40,
    spacingSystem: S.harm ? 15 : 11, svgViewBox: false, smuflTextFont: 'embedded',
  });
  tk.loadData(mei);
  let svg = '';
  const pc = tk.getPageCount();
  for (let p = 1; p <= pc; p++) svg += tk.renderToSVG(p, {});
  $('#score').innerHTML = svg;
  decorate();
  requestAnimationFrame(() => { computeLayout(); updateCursor(); markSelection(); drawSections(); });
}

function decorate() {
  const root = $('#score');
  // eigene Deutungen im Notenbild grün
  harmony.beats.forEach(bt => { if ((bt.chord && bt.chord.own) || bt.keyOwn) { const h = document.getElementById(`h${bt.measure}_${bt.beat}`); if (h) h.classList.add('own'); } });
  for (const e of model.events) {
    if (e.type === 'space') continue;
    const el = document.getElementById(e.id);
    if (el) el.classList.add('v' + e.role, 'st' + e.staff);
    if (e.ghost) { const g = document.getElementById('ga_' + e.id); if (g) g.classList.add('ghost'); }
  }
  root.querySelectorAll('g.beam, g.chord, g.tuplet').forEach(b => { const n = b.querySelector('g.note'); if (n) n.classList.forEach(c => { if (/^(v|st)\d$/.test(c)) b.classList.add(c); }); });
  $('#scoreView').classList.remove('col-voices', 'col-hands');
  if (S.col !== 'none') $('#scoreView').classList.add('col-' + S.col);
  drawOrnaments();
}

// Barocke Verzierungszeichen, die Verovio nicht als eigene Zeichen kennt, zeichnen wir selbst
// (in Zwischenlinien-Einheiten, Ursprung = Mitte des Zeichens)
const ORN_GLYPH = (() => {
  const W = n => ' l.3,-.56 l.3,.56'.repeat(n);   // Wellen ab dem aktuellen Punkt
  return {
    prallprall: 'M-.9,.28' + W(3),
    trillmord: 'M-.9,.28' + W(3) + ' M.15,-.8 V.95',
    dcad: 'M-.7,-.75 C-1.45,-.95 -1.6,.28 -.95,.28' + W(3),
    acad: 'M-.7,1 C-1.45,1.1 -1.55,.28 -.95,.28' + W(3),
    ltrill: 'M-.95,-1.1 V.28' + W(3),
    prallup: 'M-1.05,.28' + W(3) + ' l.28,-.3 l.12,-.6',
  };
})();
function drawOrnaments() {
  const NS = 'http://www.w3.org/2000/svg';
  for (const n of model.notes) {
    const g = ORN_GLYPH[n.orn]; if (!g || n.tieEnd) continue;
    const el = document.getElementById(n.id); if (!el || !el.getBBox) continue;
    const staff = el.closest('g.staff'); if (!staff) continue;
    const lines = [...staff.children].filter(c => c.tagName === 'path' && !c.classList.contains('xorn')).map(p => p.getBBox().y).sort((a, b) => a - b);
    if (lines.length < 2) continue;
    const il = (lines[lines.length - 1] - lines[0]) / (lines.length - 1);
    const head = el.querySelector('.notehead') || el, hb = head.getBBox(), nb = el.getBBox();
    const top = Math.min(lines[0], nb.y);
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', g);
    p.setAttribute('class', 'xorn');
    p.setAttribute('transform', `translate(${hb.x + hb.width / 2},${top - 1.25 * il}) scale(${il})`);
    p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '.17'); p.setAttribute('stroke-linejoin', 'round'); p.setAttribute('stroke-linecap', 'round');
    staff.appendChild(p);
  }
}

// Positionen der Noten / Systeme / Takte für Antippen und Scrubbing
function computeLayout() {
  const pr = $('#page').getBoundingClientRect();
  const rel = r => ({ l: r.left - pr.left, r: r.right - pr.left, t: r.top - pr.top, b: r.bottom - pr.top });
  const systems = $$('#score g.system').map(s => rel(s.getBoundingClientRect()));
  const sysEls = $$('#score g.system');
  const measures = {};
  $$('#score g.measure').forEach(m => {
    const n = +m.id.slice(1); if (!n) return;
    // Takt-Rechteck: Systemlinien-Bereich (ohne Harmonik-Text darunter)
    const staves = m.querySelectorAll('g.staff');
    let r = rel(m.getBoundingClientRect());
    if (staves.length) { const a = rel(staves[0].getBoundingClientRect()), b = rel(staves[staves.length - 1].getBoundingClientRect()); r = { l: r.l, r: r.r, t: a.t, b: b.b }; }
    measures[n] = Object.assign(r, { sys: sysEls.indexOf(m.closest('g.system')) });
  });
  const heads = [];
  for (const e of model.events) {
    if (e.type === 'space') continue;
    const el = document.getElementById(e.id); if (!el) continue;
    const h = el.querySelector('.notehead') || el;
    const r = rel(h.getBoundingClientRect());
    if (!r.r && !r.l) continue;
    heads.push({ e, x: (r.l + r.r) / 2, y: (r.t + r.b) / 2 });
  }
  // Zeitachse je System: (t, x)-Stützpunkte
  const sysPts = systems.map(() => []);
  const firstX = new Map();
  heads.forEach(h => { if (h.e.staff !== h.e.layerStaff) return; const k = h.e.onset; if (!firstX.has(k) || h.x < firstX.get(k)) firstX.set(k, h.x); });
  for (let n = 1; n <= model.measures; n++) {
    const m = measures[n]; if (!m) continue;
    const pts = sysPts[m.sys];
    const t0 = mStart(n), t1 = mStart(n + 1);
    const inner = [...firstX.entries()].filter(([t]) => t >= t0 && t < t1).sort((a, b) => a[0] - b[0]);
    if (!inner.length || inner[0][0] !== t0) pts.push({ t: t0, x: m.l + 12 });
    inner.forEach(([t, x]) => pts.push({ t, x }));
    pts.push({ t: t1 - 0.001, x: m.r - 6 });
  }
  sysPts.forEach(p => { p.sort((a, b) => a.t - b.t); for (let i = 1; i < p.length; i++) if (p[i].x < p[i - 1].x) p[i].x = p[i - 1].x; });
  layout = { systems, measures, heads, sysPts };
}
function tickToPos(t) {
  if (!layout) return null;
  t = Math.max(0, Math.min(TOTAL - 0.01, t));
  const m = layout.measures[mOf(t)]; if (!m) return null;
  const pts = layout.sysPts[m.sys];
  let x = pts[0].x;
  for (let i = 0; i < pts.length - 1; i++) if (t >= pts[i].t && t <= pts[i + 1].t) {
    const a = pts[i], b = pts[i + 1]; x = a.x + (b.x - a.x) * ((t - a.t) / (b.t - a.t || 1)); break;
  } else if (t > pts[i + 1].t) x = pts[i + 1].x;
  const sys = layout.systems[m.sys];
  return { x, top: m.t - 6, h: m.b - m.t + 12, sys: m.sys };
}
function posToTick(x, y) {
  if (!layout) return 0;
  let si = 0, bd = 1e9;
  layout.systems.forEach((s, i) => { const d = y < s.t ? s.t - y : y > s.b ? y - s.b : 0; if (d < bd) { bd = d; si = i; } });
  const pts = layout.sysPts[si]; if (!pts.length) return 0;
  if (x <= pts[0].x) return pts[0].t;
  for (let i = 0; i < pts.length - 1; i++) if (x >= pts[i].x && x <= pts[i + 1].x) {
    const a = pts[i], b = pts[i + 1]; return a.t + (b.t - a.t) * ((x - a.x) / (b.x - a.x || 1));
  }
  return pts[pts.length - 1].t;
}

// Schlichte SVG-Symbole statt Emoji (iOS zeigt ${IC.play}& Co. sonst als bunte Emoji)
const IC = {
  play: '<svg class="ic" viewBox="0 0 20 20"><path d="M5 3.2v13.6c0 .6.7 1 1.2.7l10.6-6.8c.5-.3.5-1 0-1.3L6.2 2.5C5.7 2.2 5 2.6 5 3.2z"/></svg>',
  loop: '<svg class="ic" viewBox="0 0 20 20"><path d="M10 3a7 7 0 0 1 6.6 4.7l1.6-.9-.7 4.3-3.9-1.8 1.4-.8A5 5 0 0 0 5.2 8.6L3.3 8A7 7 0 0 1 10 3zm-6.6 9.3 3.9 1.8-1.4.8a5 5 0 0 0 9-1.6l1.9.6A7 7 0 0 1 3.4 13.3l-1.6.9.6-4.3z"/></svg>',
  stop: '<svg class="ic" viewBox="0 0 20 20"><rect x="4.5" y="4.5" width="11" height="11" rx="1.5"/></svg>',
  timer: '<svg class="ic" viewBox="0 0 20 20"><path d="M8 1.5h4v1.8H8zM10 4.5a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 1.9a5.1 5.1 0 1 0 0 10.2 5.1 5.1 0 0 0 0-10.2zm-.9 1.6h1.8v3.7l2.5 1.5-.9 1.5-3.4-2z"/></svg>',
  note: '<svg class="ic" viewBox="0 0 20 20"><path d="M8.5 2.5h1.8c.4 2.2 2.2 3.2 3.8 4.4 1.4 1 2 2.6 1.6 4.2-.2-1.4-1.3-2.7-3.1-3.2l-2.3-.6v7.2c0 1.9-1.8 3.2-3.8 3.2-1.4 0-2.5-.8-2.5-2 0-1.7 1.9-3.1 4-3.1.2 0 .4 0 .5.1z"/></svg>',
  warn: '<svg class="ic" viewBox="0 0 20 20"><path d="M10 2.2c.4 0 .8.2 1 .6l7.3 12.8c.4.8-.1 1.7-1 1.7H2.7c-.9 0-1.4-.9-1-1.7L9 2.8c.2-.4.6-.6 1-.6zm-.9 5v4.6h1.8V7.2zm0 6.2v1.8h1.8v-1.8z"/></svg>',
};

// ---------- Cursor & Auswahl ----------
let playhead = 0, selNote = null, selRange = null, loopOn = false;
let markAnchor = null, markUntil = 0, markTimer = null; // Markiermodus
function updateCursor() {
  const c = $('#cursor'), p = tickToPos(playhead);
  if (!p) { c.style.display = 'none'; return; }
  c.style.display = 'block'; c.style.left = p.x + 'px'; c.style.top = p.top + 'px'; c.style.height = p.h + 'px';
}
function markSelection() { hook('sel');
  $$('#score g.note.sel').forEach(el => el.classList.remove('sel'));
  if (selNote) { const el = document.getElementById(selNote.id); el && el.classList.add('sel'); }
  syncSelTools();
  const ms = $('#msel');
  if (!selRange || !layout || selHidden) { ms.style.display = 'none'; return; }
  ms.style.display = 'block';
  ms.classList.toggle('pulse', Date.now() < markUntil);
  drawSel(selRange.a - 1, selRange.b);
}
// Zeichnet die Markierung zwischen zwei Taktgrenzen (in Takteinheiten, auch gebrochen – fürs Ziehen)
function drawSel(P0, P1) {
  const ms = $('#msel'), N = model.measures;
  P0 = Math.max(0, Math.min(N, P0)); P1 = Math.max(P0, Math.min(N, P1));
  const xAt = (m, f) => m.l + Math.max(0, Math.min(1, f)) * (m.r - m.l);
  const rects = []; let cur = null;
  const flush = () => { if (cur && cur.r - cur.l > 1) rects.push({ l: cur.l, t: cur.t - 8, w: cur.r - cur.l, h: cur.b - cur.t + 16 }); };
  for (let k = Math.floor(P0 + 1e-6) + 1; k <= Math.ceil(P1 - 1e-6); k++) {
    const m = layout.measures[k]; if (!m) continue;
    const l = xAt(m, P0 - (k - 1)), r = xAt(m, P1 - (k - 1));
    if (cur && cur.sys === m.sys) { cur.r = r; cur.t = Math.min(cur.t, m.t); cur.b = Math.max(cur.b, m.b); }
    else { flush(); cur = { l, r, t: m.t, b: m.b, sys: m.sys }; }
  }
  flush();
  // Rechteck-Elemente wiederverwenden (damit das Einschnappen weich animiert)
  const els = [...ms.querySelectorAll('.r')];
  while (els.length < rects.length) { const d = document.createElement('div'); d.className = 'r'; ms.insertBefore(d, ms.firstChild); els.unshift(d); }
  while (els.length > rects.length) els.pop().remove();
  rects.forEach((r, i) => Object.assign(els[i].style, { left: r.l + 'px', top: r.t + 'px', width: r.w + 'px', height: r.h + 'px' }));
  // Griffe: links am Anfang, rechts am Ende, Verschiebe-Griff mittig unten
  const f = rects[0], z = rects[rects.length - 1];
  if (!f) return;
  const pos = (el, x, y) => { el.style.left = x + 'px'; el.style.top = y + 'px'; };
  pos($('#hdlL'), f.l, f.t + f.h / 2);
  pos($('#hdlR'), z.l + z.w, z.t + z.h / 2);
  pos($('#hdlM'), z.l + z.w / 2, z.t + z.h);
}

// ---------- Markierung: Griffe & schwebende Werkzeugleiste ----------
let selHidden = false, handleDrag = false;   // gelbes Rechteck ausgeblendet (Auswahl bleibt bestehen)
function infoShown() { return $('#info').classList.contains('show'); }
function syncSelTools() {
  const on = !!(selRange && layout);
  $('#selTools').classList.toggle('show', on);
  $('#stSel').classList.toggle('off', selHidden);
  $('#stFollow').classList.toggle('off', !S.follow);
  $('#stInfo').classList.toggle('off', !infoShown());
}
function toggleInfo() {
  if (!selRange) return;
  if (infoShown()) { $('#info').classList.remove('show'); $('#page').style.paddingBottom = ''; clearChordMarks(); syncSelTools(); }
  else showRangeInfo();
}
(function setupHandles() {
  const ms = $('#msel');
  ms.insertAdjacentHTML('beforeend',
    '<div class="hdl side" id="hdlL"><i></i></div><div class="hdl side" id="hdlR"><i></i></div>' +
    '<div class="hdl menu" id="hdlM" title="Markierung verschieben"><i></i><i></i><i></i></div>');
  // Fingerposition → Taktgrenze in Takteinheiten (System zuerst, dann waagrecht im Takt interpoliert)
  const posAt = (x, y) => {
    let best = null, bd = Infinity;
    for (const [k, m] of Object.entries(layout.measures)) {
      const dy = y < m.t ? m.t - y : y > m.b ? y - m.b : 0, dx = x < m.l ? m.l - x : x > m.r ? x - m.r : 0;
      const d = dy * 4 + dx;
      if (d < bd) { bd = d; best = [+k, m]; }
    }
    if (!best) return null;
    const [k, m] = best;
    return k - 1 + Math.max(0, Math.min(1, (x - m.l) / (m.r - m.l)));
  };
  let drag = null;
  const live = (P0, P1) => { drag.p0 = P0; drag.p1 = P1; drawSel(P0, P1); };
  for (const id of ['hdlL', 'hdlR', 'hdlM']) {
    const el = $('#' + id);
    el.addEventListener('pointerdown', e => {
      e.stopPropagation(); e.preventDefault();
      if (!selRange || !layout) return;
      const pr = $('#page').getBoundingClientRect();
      endMarkMode(); $('#msel').classList.remove('pulse');
      drag = { id: e.pointerId, kind: id, a: selRange.a, b: selRange.b, start: posAt(e.clientX - pr.left, e.clientY - pr.top) };
      handleDrag = true;
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      el.classList.add('drag'); $('#msel').classList.add('live');
    });
    el.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      e.preventDefault();
      const pr = $('#page').getBoundingClientRect();
      const P = posAt(e.clientX - pr.left, e.clientY - pr.top); if (P == null) return;
      const N = model.measures;
      if (drag.kind === 'hdlL') live(Math.min(P, drag.b - 1), drag.b);           // mindestens ein Takt bleibt
      else if (drag.kind === 'hdlR') live(drag.a - 1, Math.max(P, drag.a));
      else {                                                                       // ganzes Rechteck verschieben
        const len = drag.b - drag.a + 1;
        const d = Math.max(-(drag.a - 1), Math.min(N - drag.b, P - drag.start));
        live(drag.a - 1 + d, drag.a - 1 + d + len);
      }
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      e.stopPropagation();
      const d = drag; drag = null; handleDrag = false;
      el.classList.remove('drag'); $('#msel').classList.remove('live');
      let { a, b } = d;
      if (d.p0 != null) {   // Einschnappen: über die Hälfte eines Takts gezogen → nächster Takt, sonst zurück
        if (d.kind === 'hdlL') a = Math.round(d.p0) + 1;
        else if (d.kind === 'hdlR') b = Math.round(d.p1);
        else { const sh = Math.round(d.p0 - (d.a - 1)); a += sh; b += sh; }
      }
      const changed = a !== selRange.a || b !== selRange.b;
      selRange = { a, b };
      if (changed) { playhead = mStart(a); updateCursor(); }
      markSelection();
      if (changed && infoShown()) showRangeInfo();
      if (changed && loopOn && playing) startPlayback(mStart(a));
      requestAnimationFrame(keepSelectionVisible);
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  $('#stSel').onclick = () => { selHidden = !selHidden; markSelection(); };
  $('#stFollow').onclick = () => { S.follow = !S.follow; save(); syncSelTools(); toast(S.follow ? 'Markierung folgt dem Abspielkopf' : 'Markierung bleibt stehen'); };
  $('#stInfo').onclick = toggleInfo;
  $('#stClear').onclick = () => { clearSelection(); hideCards(); };
})();

// ---------- Hörfilter: nur Violin- oder Bassschlüssel ----------
// Hörfilter: Violin- bzw. Bassschlüssel einzeln stumm schalten (Symbole oben im Analyse-Fenster)
const hearOff = { 1: false, 2: false };
function audible(n) { return !S.mute.includes(n.role) && !hearOff[n.staff]; }
function syncHear() {
  $$('#hearTog button').forEach(b => b.classList.toggle('off', hearOff[b.dataset.st]));
  const c = $('#handChip'), t = hearOff[1] && hearOff[2] ? 'beide Systeme stumm' : hearOff[1] ? 'nur Bassschlüssel' : hearOff[2] ? 'nur Violinschlüssel' : '';
  c.style.display = t ? '' : 'none'; c.textContent = t ? t + ' ×' : '';
}
function setHear(v) { hearOff[1] = v === 2; hearOff[2] = v === 1; syncHear(); }   // 0 = beide, 1 = nur oben, 2 = nur unten
$('#hearTog').onclick = e => { const b = e.target.closest('button[data-st]'); if (!b) return; hearOff[b.dataset.st] = !hearOff[b.dataset.st]; syncHear(); };
$('#handChip').onclick = () => setHear(0);
function hearControls() { return ''; }
function refreshCard() { const sec = selRange && sections.find(x => x.a === selRange.a && x.b === selRange.b); if (sec && Date.now() >= markUntil) showSection(sec); else showRangeInfo(); }

// Ein Knopf für Abspielen/Stopp in den Karten
function playBtn(label) { return `<button data-act="play" data-label="${label}">${playing ? IC.stop + 'Stopp' : IC.play + label}</button>`; }

// ---------- Info-Karte ----------
function beatLabel(e) {
  const b = Math.floor(e.pos / BEAT + 1e-9) + 1, off = e.pos - (b - 1) * BEAT;
  if (off < 1e-6) return `Zählzeit ${b}`;
  return `Zählzeit ${b} + ${Math.round(off / (TPW / 16))} Sechzehntel`;
}
function durName(e) {
  let t = (e.dots ? 'punktierte ' : '') + DUR_NAMES[e.dur];
  if (e.tieStart) t += ' (übergebunden)';
  return t;
}
const ACC_SIGN = { '-1': '♭', '0': '♮', '1': '♯' };
function showNoteInfo(n) {
  const bt = beatAt(harmony, n.onset);
  const role = noteRole(n, harmony);
  const ch = bt.chord;
  let h = `<div class="lbl"><span class="vdot" style="background:${VOICE_COLORS[n.role]}"></span>${VOICE_NAMES[n.role] || 'Stimme'} · ${n.staff === 1 ? 'rechte' : 'linke'} Hand</div>
    <h4>${helmholtz(n)}</h4>
    <div class="row"><span class="k">Ort</span><span>Takt ${mLabel(n.measure)}, ${beatLabel(n)}</span></div>
    <div class="row"><span class="k">Dauer</span><span>${durName(n)}</span></div>
    <div class="row"><span class="k">Harmonie</span><span>${ch ? `${ch.name} – ${keyName(bt.key)}: <b>${ch.roman}</b>` : '–'}</span></div>
    <div class="row"><span class="k">Rolle</span><span>${n.grace ? (n.grace === 'acc' ? 'langer Vorschlag (Appoggiatura): auf den Schlag, nimmt der Hauptnote etwa die Hälfte ihres Werts' : 'kurzer Vorschlag: ganz kurz auf den Schlag') : role.text}</span></div>`;
  const ORN_TEXT = { trill: 'Triller – beginnt barock auf der oberen Nebennote', trillmord: 'Triller mit Nachschlag (beginnt oben, endet über die untere Nebennote)',
    prallprall: 'Langer Pralltriller – mehrmals obere Nebennote und Hauptnote im Wechsel',
    dcad: 'Doppelt-Cadence – beginnt oben, Schleife über die untere Nebennote, dann Triller',
    acad: 'Triller von unten – beginnt mit der unteren Nebennote, dann Triller',
    ltrill: 'Triller mit gehaltenem Vorhalt – die obere Nebennote wird zuerst etwas gehalten, dann Triller',
    prallup: 'Triller mit Nachschlag – Triller, der über die untere Nebennote zur Hauptnote schließt',
    prall: 'Pralltriller – kurz: obere Nebennote, Hauptnote', mordent: 'Mordent – Hauptnote, untere Nebennote, Hauptnote', turn: 'Doppelschlag – obere Nebennote, Hauptnote, untere Nebennote, Hauptnote' };
  if (n.orn && ORN_TEXT[n.orn]) h += `<div class="row"><span class="k">Verzierung</span><span>${ORN_TEXT[n.orn]}</span></div>`;
  if (n.graces && n.graces.length) h += `<div class="row"><span class="k">Vorschlag</span><span>${n.graces.map(g => helmholtz(g)).join(', ')} (${n.graces[0].grace === 'acc' ? 'lang' : 'kurz'})</span></div>`;
  if (n.ghost) h += `<div class="ghostnote">${IC.warn}Takt-gültiges Vorzeichen: Hier steht kein Zeichen, aber das ${ACC_SIGN[n.alter]} von weiter vorn im Takt gilt noch – also <b>${helmholtz(n)}</b>.</div>`;
  h += `<div class="btns"><button data-act="hear">${IC.note}anhören</button><button data-act="from">${IC.play}ab hier spielen</button><button data-act="measure">Takt ${mLabel(n.measure)}</button></div>`;
  openInfo(h, act => {
    if (act === 'hear') { audio.ensure(); if (n.grace) audio.note(n.midi, audio.now() + 0.02, 0.4, 0.8, n.role); else playOrnamented(n, audio.now() + 0.02, Math.min(2.5, n.playTicks * spt()) || 0.6, 0.8); }
    if (act === 'from') startPlayback(n.onset);
    if (act === 'measure') selectMeasure(n.measure);
  });
}
// ---------- Eigene Deutungen, „Warum?“ und Alternativen ----------
let own = { keys: {}, beats: {} }, OWN_KEY = 'bach.harm.none', altOpen = false, pinBeat = null;
function loadOwn(id) {
  OWN_KEY = 'bach.harm.' + id; own = { keys: {}, beats: {} }; altOpen = false;
  try { Object.assign(own, JSON.parse(STORE.get(OWN_KEY) || '{}')); } catch (e) {}
  own.keys = own.keys || {}; own.beats = own.beats || {}; own.beatsHR = own.beatsHR || {};
}
function saveOwn() { STORE.set(OWN_KEY, JSON.stringify(own)); markDirty(); }
const lab = ch => (S.labels === 'funk' ? ch.func : ch.roman).replace(/ \(picardische Terz\)/, '');
const capName = s => s[0].toUpperCase() + s.slice(1);
// eigene Akkord-Deutungen getrennt nach Harmonierhythmus (Zählzeit / halber Takt / Takt)
function ownB() { if (HR_MODE === 'zz') return own.beats; own.beatsHR[HR_MODE] = own.beatsHR[HR_MODE] || {}; return own.beatsHR[HR_MODE]; }
const hrWhere = bt => HR_MODE === 'takt' ? `Takt ${mLabel(bt.measure)}` : `Takt ${mLabel(bt.measure)}, Zählzeit ${hbZz(bt)}`;
function reanalyze() {
  harmony = analyzeHarmony(model, own);
  pinBeat = openBeat; rerender();
  if (infoMode === 'range' && selRange) showRangeInfo();
}
function beatBoxHTML(i) {
  const bt = harmony.beats[i], ch = bt.chord;
  const tag = ch && ch.own ? ' · <span class="owntag">deine Deutung</span>' : bt.keyOwn ? ' · <span class="owntag">deine Tonart</span>' : '';
  let h = `<div class="small" style="font-style:normal;margin-bottom:2px">${hrWhere(bt)}${tag}</div>`;
  h += (S.labels === 'funk' && ch && lab(ch) !== ch.roman ? `<b>${lab(ch)}</b> · ` : '') + explainChord(bt);
  if (ch && ch.own) h += `<div class="small" style="margin-top:4px">Vorschlag der App: ${bt.auto ? lab(bt.auto) + ' (' + bt.auto.name + ')' : 'keiner'}</div>`;
  h += `<div class="exbtns"><button data-act="why" class="${S.why ? 'act' : ''}">Warum?</button><button data-act="alt" class="${altOpen ? 'act' : ''}">Andere Deutung</button></div>`;
  if (S.why) h += whyHTML(bt);
  if (altOpen) h += altHTML(bt);
  return h;
}
// Offenlegen, worauf die Deutung beruht: Töne, Bass, Alternativen, Tonart
function whyHTML(bt) {
  const ch = bt.chord, ev = ch && ch.ev;
  let h = '<div class="whybox">';
  if (!ch || !ev) return h + 'Zu dieser Zählzeit gibt es keine Berechnung.</div>';
  const TONE = iv => iv === 0 ? 'Grundton' : (iv === 3 || iv === 4) ? 'Terz' : (iv === 6 || iv === 7) ? 'Quinte' : 'Septime';
  const sounding = model.notes.filter(n => n.onset < bt.to - 1e-6 && n.onset + n.ticks > bt.from + 1e-6);
  const rows = ev.w.map((x, pc) => ({ pc, x })).filter(r => r.x > 0).sort((a, b) => b.x - a.x).map(r => {
    const name = capName(pcSpelling(r.pc, model, bt.from, bt.to)), share = Math.round(100 * r.x / ev.total);
    if (ch.pcs.includes(r.pc)) return `<b>${name}</b><span class="pc">${share} %</span><span>${TONE((r.pc - ch.root + 12) % 12)}</span>`;
    const n = sounding.filter(n => n.pc === r.pc).sort((a, b) => b.ticks - a.ticks)[0];
    let role = 'akkordfremd';
    if (n && !ch.own) { const t = noteRole(n, harmony).text; if (t && !/des Akkords/.test(t)) role = t; }
    return `<b class="nc">${name}</b><span class="pc">${share} %</span><span class="nc">${role}</span>`;
  });
  h += `<div class="k">Töne dieser Zählzeit (Anteil nach Dauer und Gewicht)</div><div class="tones">${rows.join('')}</div>`;
  const missing = ch.pcs.filter(p => !ev.w[p]).map(p => TONE((p - ch.root + 12) % 12));
  if (missing.length) h += `<div class="small">Nicht erklingend: ${missing.join(', ')} – aus dem Zusammenhang ergänzt.</div>`;
  if (ev.bass != null) { const bn = capName(pcSpelling(ev.bass, model, bt.from, bt.to));
    h += `<div class="k">Bass</div>${bn} – ${ch.pcs.includes(ev.bass) ? (ev.bass === ch.root ? 'Grundton im Bass (Grundstellung)' : TONE((ev.bass - ch.root + 12) % 12) + ' im Bass (Umkehrung)') : 'kein Akkordton (Durchgang oder Orgelpunkt im Bass)'}`; }
  // Alternativen
  const auto = bt.auto || ch, alts = ev.cands.filter(c => !(c.root === auto.root && c.q === auto.q) && !(auto.q === 'dim7' && c.q === 'dim7' && c.pcs.every(p => auto.pcs.includes(p)))).slice(0, 3);
  if (ev.top > 0 && alts.length) h += `<div class="k">Was sonst in Frage käme</div>` + alts.map(c => { const d = makeChord(model, bt, c.root, c.q);
    return `${lab(d)} (${d.name}) – passt zu ${Math.max(0, Math.round(100 * c.score / ev.top))} % so gut wie ${lab(auto)}`; }).join('<br>');
  h += `<div class="small" style="margin-top:3px">Die App wählt den Akkord, dessen Töne am längsten und gewichtigsten klingen; fremde Töne zählen dagegen, Grundton im Bass und leitereigene Töne geben einen kleinen Bonus.</div>`;
  // Tonart
  h += `<div class="k">Warum ${keyName(bt.key)}?</div>` + keyWhy(bt) + '</div>';
  return h;
}
function keyWhy(bt) {
  if (bt.keyOwn) return 'Diese Tonart hast du selbst festgelegt. Die App hätte ' + keyName(harmony.autoKeys[bt.measure - 1]) + ' gewählt.';
  const K = bt.key, ks = harmony.keys, same = (x, y) => x.tonic === y.tonic && x.minor === y.minor, pm = harmony.perMeasure;
  let a = bt.measure - 1, b = a; while (a > 0 && same(ks[a - 1], K)) a--; while (b < ks.length - 1 && same(ks[b + 1], K)) b++;
  const home = same(K, pieceKey(piece)), span = a === b ? `Takt ${mLabel(a + 1)}` : `Takte ${mLabel(a + 1)}–${mLabel(b + 1)}`;
  if (a === 0 && home) return `Grundtonart des Stücks (Vorzeichnung). Sie gilt, bis eine andere Tonart durch eine Kadenz bestätigt wird.`;
  const cad = cadences(harmony.beats, K, harmony.mFirst ? harmony.mFirst[a] : a * pm, (harmony.mFirst ? harmony.mFirst[Math.min(ks.length, b + 2)] : Math.min(ks.length, b + 2) * pm) - 1).map(j => mLabel(harmony.beats[j].measure));
  const uniq = [...new Set(cad)];
  let t = `Die Töne der ${span} passen am besten zu ${keyName(K)}. `;
  if (uniq.length) t += `Bestätigt durch eine Kadenz (Dominante → Tonika mit Grundton im Bass) in Takt ${uniq.slice(0, 4).join(', ')}${uniq.length > 4 ? ' …' : ''}; danach folgt nicht gleich wieder eine Kadenz in der vorigen Tonart.`;
  else if (home) t += 'Rückkehr zur Grundtonart am Schluss.';
  return t;
}
const QUAL_SHORT = { maj: 'Dur', min: 'Moll', dim: 'vermindert', dom7: 'Dominantsept (Dur + kl. 7)', min7: 'Moll-Sept', hdim7: 'halbvermindert', dim7: 'vermindert-Sept' };
function altHTML(bt) {
  const cur = bt.chord, auto = bt.auto || (cur && !cur.own ? cur : null), ev = (auto && auto.ev) || (cur && cur.ev);
  const opts = []; if (auto) opts.push(auto);
  if (ev) ev.cands.forEach(c => { if (c.score > 0 && !opts.some(o => o.root === c.root && o.q === c.q)) opts.push(c); });
  const isCur = c => cur && cur.root === c.root && cur.q === c.q;
  let h = '<div class="altbox"><div class="k">Akkord dieser Zählzeit</div><div class="altrow">';
  h += opts.slice(0, 5).map((c, k) => { const d = makeChord(model, bt, c.root, c.q); return `<button data-act="pick${c.root}_${c.q}" class="${isCur(c) ? 'act' : ''}">${lab(d)} <i>${d.name}${k === 0 && auto ? ' · App' : ''}</i></button>`; }).join('');
  h += '</div><div class="altrow">eigener Akkord: <select id="ownRoot">' + Array.from({ length: 12 }, (_, pc) => `<option value="${pc}"${cur && cur.root === pc ? ' selected' : ''}>${capName(pcSpelling(pc, model, bt.from, bt.to))}</option>`).join('') + '</select>';
  h += '<select id="ownQ">' + Object.entries(QUAL_SHORT).map(([q, t]) => `<option value="${q}"${cur && cur.q === q ? ' selected' : ''}>${t}</option>`).join('') + '</select><button data-act="ownset">übernehmen</button>';
  if (cur && cur.own) h += '<button data-act="ownreset">zurück zum Vorschlag</button>';
  const { a, b } = selRange, span = a === b ? `Takt ${mLabel(a)}` : `Takte ${mLabel(a)}–${mLabel(b)}`;
  let hasKey = false; for (let m = a; m <= b; m++) if (own.keys[m]) hasKey = true;
  h += `</div><div class="k">Tonart für ${span} (die Markierung)</div><div class="altrow"><select id="ownKey">`;
  for (let t = 0; t < 12; t++) for (const minor of [false, true]) h += `<option value="${t}_${minor ? 1 : 0}"${bt.key.tonic === t && !!bt.key.minor === minor ? ' selected' : ''}>${keyName({ tonic: t, minor })}</option>`;
  h += `</select><button data-act="keyset">festlegen</button>${hasKey ? '<button data-act="keyreset">zurück zum Vorschlag</button>' : ''}</div>`;
  return h + '<div class="small">Eigene Deutungen erscheinen grün und werden mit „Sichern“ exportiert.</div></div>';
}
function ownAct(act) {
  if (openBeat == null || !/^(why|alt|pick|ownset|ownreset|keyset|keyreset)/.test(act)) return false;
  const i = openBeat, bt = harmony.beats[i], box = $('#beatExp');
  if (act === 'why') { S.why = !S.why; save(); box.innerHTML = beatBoxHTML(i); requestAnimationFrame(keepSelectionVisible); return true; }
  if (act === 'alt') { altOpen = !altOpen; box.innerHTML = beatBoxHTML(i); requestAnimationFrame(keepSelectionVisible); return true; }
  const setBeat = (root, q) => { const auto = bt.auto || (bt.chord && !bt.chord.own ? bt.chord : null);
    if (auto && auto.root === root && auto.q === q) delete ownB()[i]; else ownB()[i] = { root, q }; };
  if (act.startsWith('pick')) { const [r, q] = act.slice(4).split('_'); setBeat(+r, q); }
  if (act === 'ownset') setBeat(+$('#ownRoot').value, $('#ownQ').value);
  if (act === 'ownreset') delete ownB()[i];
  if (act === 'keyset') { const [t, mi] = $('#ownKey').value.split('_'); for (let m = selRange.a; m <= selRange.b; m++) { const k = harmony.autoKeys[m - 1];
    if (k.tonic === +t && !!k.minor === (mi === '1')) delete own.keys[m]; else own.keys[m] = { tonic: +t, minor: mi === '1' }; } }
  if (act === 'keyreset') for (let m = selRange.a; m <= selRange.b; m++) delete own.keys[m];
  saveOwn(); reanalyze();
  // geänderten Klang kurz anspielen
  if (/^(pick|ownset|ownreset)/.test(act)) { audio.ensure(); const c = harmony.beats[i].chord; if (c) { const lo = 48 + ((c.root - 0 + 12) % 12); c.pcs.forEach((pc, k) => audio.note(lo + ((pc - c.root + 12) % 12), audio.now() + 0.03 + k * 0.05, 1.1, 0.5, 1)); } }
  return true;
}

// ---------- Stufen erklären ----------
const DEG_WORD = ['1.', '2.', '3.', '4.', '5.', '6.', '7.'];
function spellChord(ch, from, to) {
  // Akkordtöne mit deutschen Namen in Terzschichtung, z. B. E–Gis–H–D
  const n0 = model.notes.find(n => n.pc === ch.root && n.onset < to && n.onset + n.ticks > from);
  let rStep, rAlt;
  if (n0) { rStep = n0.step; rAlt = n0.alter; }
  else {
    const nm = pcSpelling(ch.root, model, from, to);
    rStep = 'cdefgab'.indexOf(nm[0] === 'h' ? 'b' : nm[0] === 'b' ? 'b' : nm[0]);
    rAlt = nm === 'b' ? -1 : nm.endsWith('is') ? 1 : nm.length > 1 && nm.endsWith('s') ? -1 : 0;
  }
  const NAT = [0, 2, 4, 5, 7, 9, 11];
  return ch.pcs.map((pc, k) => {
    const step = (rStep + 2 * k) % 7;
    let alt = ((pc - NAT[step]) % 12 + 12) % 12; if (alt > 6) alt -= 12;
    if (k === 0) alt = rAlt;
    const nm = germanStepName(step, alt);
    return nm[0].toUpperCase() + nm.slice(1);
  }).join('–');
}
function explainChord(bt) {
  const ch = bt.chord; if (!ch) return 'Hier ist keine Akkordschätzung möglich (zu wenige Töne).';
  const key = bt.key, kn = keyName(key), notes = spellChord(ch, bt.from, bt.to), minor = key.minor;
  const r = ch.roman.replace(/ \(picardische Terz\)/, '');
  const base = r.replace(/^[♭♯]/, '').replace(/[°ø7]/g, '').split('/')[0];
  const deg = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].indexOf(base.toUpperCase());
  const where = `(in ${kn}: ${notes})`;
  const isSec = r.includes('/');
  let txt;
  if (ch.roman.includes('picardische')) txt = `I – Dur-Tonika am Schluss eines Moll-Stücks („picardische Terz“) ${where}: die Molltonika wird zum hellen Dur-Schlussklang aufgehellt.`;
  else if (isSec) {
    const target = r.split('/')[1];
    txt = r.startsWith('vii') ? `${r} – verminderter Akkord als Zwischendominante ${where}: Leittonakkord zur Stufe ${target}, zieht stark dorthin.`
      : `${r} – Zwischendominante ${where}: Dominant${ch.q === 'dom7' ? 'sept' : ''}akkord zur Stufe ${target}; macht ${target} kurz zur „Tonika“ und leitet dorthin.`;
  } else if (/^[♭♯]/.test(r)) txt = `${r} – leiterfremde Stufe ${where}: ${r.startsWith('♭') ? 'erniedrigte' : 'erhöhte'} ${DEG_WORD[deg]} Stufe, Klang aus der Nachbartonart (Mischklang/Ausweichung), färbt die Harmonik ein.`;
  else switch (base.toUpperCase() + '|' + ch.q) {
    default: {
      const T = {
        I: minor ? 'Tonika (Moll-Grundakkord) – Ruhepunkt, die Entspannung nach der Spannung.' : 'Tonika (Dur-Grundakkord) – Ruhepunkt, die Entspannung nach der Spannung.',
        II: minor ? (ch.q === 'hdim7' ? 'halbverminderter Septakkord auf der 2. Stufe – typische Subdominant-Vorbereitung der Dominante in Moll (iiø7–V–i).' : 'Akkord auf der 2. Stufe – bereitet die Dominante vor.')
          : 'Akkord auf der 2. Stufe (Subdominantparallele) – klassische Vorbereitung der Dominante (ii–V–I).',
        III: minor ? 'Dur-Akkord auf der 3. Stufe (Tonikaparallele) – das Dur-Gegenstück zur Molltonika, häufiges Ausweichziel.' : 'Moll-Akkord auf der 3. Stufe (Dominantparallele) – vermittelnder, eher selten eigenständiger Klang.',
        IV: minor ? 'Subdominante (Moll) – entfernt sich von der Tonika und bereitet oft die Dominante vor.' : 'Subdominante (Dur) – entfernt sich von der Tonika und bereitet oft die Dominante vor.',
        V: ch.q === 'dom7' ? 'Dominantseptakkord auf der 5. Stufe – Leitton und Septime erzeugen starke Auflösungsspannung zur Tonika.'
          : (ch.q === 'min' || ch.q === 'min7') ? `Moll-Variante der Dominante (${ch.q === 'min7' ? 'mit Mollseptime, ' : ''}ohne Leitton) – klingt weicher, eher modal; meist im Durchgang.`
          : 'Dominante ohne Septime – strebt zur Tonika.',
        VI: minor ? 'Dur-Akkord auf der 6. Stufe (Tonikagegenklang) – häufig als tröstende Ausweichstufe; nach V ein Trugschluss.' : 'Moll-Akkord auf der 6. Stufe (Tonikaparallele) – verwandt mit der Tonika; nach V ein Trugschluss.',
        VII: ch.q === 'dim7' ? 'verminderter Septakkord auf der 7. Stufe – sehr spannungsreich, oft als „Verstärker“ der Dominante (verkürzter Dominantseptnonakkord).'
          : ch.q === 'hdim7' ? 'halbverminderter Septakkord auf der 7. Stufe – verkürzte Dominante, strebt zur Tonika.'
          : ch.q === 'dim' ? 'verminderter Dreiklang auf der 7. Stufe – verkürzte Dominante (Leittonakkord), strebt zur Tonika.'
          : 'Dur-Akkord auf der 7. Stufe (natürliches Moll) – oft Dominante der Durparallele (III).',
      }[base.toUpperCase()] || 'Akkord der Tonart.';
      txt = `${r} – ${T.split(' – ')[0]} ${where}${T.includes(' – ') ? ', ' + T.split(' – ').slice(1).join(' – ') : ''}`;
    }
  }
  // Umkehrung
  if (ch.bass != null && ch.bass !== ch.root) {
    const iv = (ch.bass - ch.root + 12) % 12;
    const inv = (iv === 3 || iv === 4) ? (ch.pcs.length === 4 ? 'Quintsextakkord (Terz im Bass)' : 'Sextakkord (Terz im Bass)')
      : (iv === 6 || iv === 7) ? (ch.pcs.length === 4 ? 'Terzquartakkord (Quinte im Bass)' : 'Quartsextakkord (Quinte im Bass)')
      : 'Sekundakkord (Septime im Bass)';
    txt += ` Umkehrung: ${inv}.`;
  }
  // Tonartwechsel
  const i = harmony.beats.indexOf(bt), prev = harmony.beats[i - 1];
  if (prev && (prev.key.tonic !== key.tonic || prev.key.minor !== key.minor)) txt += ` Hier beginnt der Bereich in ${kn} (vorher ${keyName(prev.key)}).`;
  return txt;
}
let openBeat = null, chordTimers = [];
function clearChordMarks() {
  chordTimers.forEach(clearTimeout); chordTimers = [];
  $$('#score g.chordnote').forEach(el => el.classList.remove('chordnote', 'on'));
}
function toggleBeatExplain(i, silent) { if (PROBE && S.explainLock) return;   // Lernpfad: Erklärungen gesperrt
  hook('explain', i, silent); // erneutes Tippen spielt den Akkord noch einmal; schließen über ×
  const box = $('#beatExp'); if (!box) return;
  $$('#infoBody [data-act^="beat"]').forEach(b => b.classList.toggle('act', +b.dataset.act.slice(4) === i));
  openBeat = i;
  const bt = harmony.beats[i];
  box.innerHTML = beatBoxHTML(i);
  box.classList.add('show');
  // Noten im Notenbild markieren, die den Akkord bilden
  clearChordMarks();
  const tones = model.notes.filter(n => n.onset < bt.to - 1e-6 && n.onset + n.ticks > bt.from + 1e-6 && (!bt.chord || bt.chord.pcs.includes(n.pc)));
  tones.forEach(n => { const el = document.getElementById(n.id); if (el) el.classList.add('chordnote'); });
  if (silent) return;   // beim Mitverfolgen während der Wiedergabe nichts zusätzlich anspielen
  // aufgerollt von unten nach oben im Sechzehntel-Tempo; der gerade klingende Ton leuchtet auf
  audio.ensure();
  const snd = tones.filter(audible);
  const midis = [...new Map(snd.map(n => [n.midi, n])).values()].sort((x, y) => x.midi - y.midi);
  const step = (TPW / 16) * spt(), t0 = audio.now() + 0.03, total = midis.length * step;
  midis.forEach((n, k) => {
    audio.note(n.midi, t0 + k * step, total - k * step + 0.9, 0.55, n.role);
    const same = snd.filter(x => x.midi === n.midi);
    chordTimers.push(setTimeout(() => same.forEach(x => { const el = document.getElementById(x.id); if (el) el.classList.add('on'); }), (0.03 + k * step) * 1000));
  });
  chordTimers.push(setTimeout(() => $$('#score g.chordnote.on').forEach(el => el.classList.remove('on')), (0.03 + total + 0.9) * 1000));
}

// Analyse-Fenster: welcher markierte Takt ist „aktuell“? Der des Abspielkopfs, sonst der erste
let shownCur = null, infoMode = null;
function analysisMeasure() {
  const t = playing ? curTick() : playhead, m = mOf(t);
  return m >= selRange.a && m <= selRange.b ? m : selRange.a;
}
function refreshAnalysis() {
  if (document.activeElement && document.activeElement.id === 'secName') return;   // Namen nicht beim Tippen überschreiben
  if (infoMode === 'range' && selRange && infoShown() && analysisMeasure() !== shownCur) showRangeInfo();
  followBeat();
}
// Aufgeklappte Stufen-Erklärung springt im Folgen-Modus zur Zählzeit des Abspielkopfs
// Ausgeklappt (Standard): die Stufe unter dem Abspielkopf ist grün hinterlegt und erklärt
function followBeat() {
  if (infoMode !== 'range' || !selRange || !infoShown()) return;
  if (pinBeat != null) { const p = pinBeat; pinBeat = null; if ($('#infoBody [data-act="beat' + p + '"]')) { toggleBeatExplain(p, true); return; } }
  if (!S.explain || altOpen) return;   // beim Bearbeiten einer Deutung nicht weiterspringen
  const t = playing ? curTick() : playhead;
  let i = harmony.beats.findIndex(x => t >= x.from - 1e-6 && t < x.to - 1e-6);
  if (i < 0 || harmony.beats[i].measure < selRange.a || harmony.beats[i].measure > selRange.b)
    i = harmony.beats.findIndex(x => x.measure === analysisMeasure());
  if (i >= 0 && i !== openBeat && $('#infoBody [data-act="beat' + i + '"]')) toggleBeatExplain(i, true);
}
function collapseExplain() {
  openBeat = null; clearChordMarks();
  const box = $('#beatExp'); if (box) { box.classList.remove('show'); box.innerHTML = ''; }
  $$('#infoBody [data-act^="beat"]').forEach(b => b.classList.remove('act'));
}
function syncExp() { const b = $('#expTog'); b.classList.toggle('on', !!S.explain); b.style.display = infoMode === 'range' && !(PROBE && (S.explainLock || S.harm === false)) ? '' : 'none'; $('#hearTog .sep').style.display = b.style.display; }
$('#expTog').onclick = e => { e.stopPropagation(); S.explain = !S.explain; save(); syncExp(); if (S.explain) followBeat(); else collapseExplain(); };
function showRangeInfo() {
  openBeat = null;
  const { a, b } = selRange, single = a === b;
  const sec = Date.now() >= markUntil ? sections.find(x => x.a === a && x.b === b) : null;
  const bs = harmony.beats.filter(x => x.measure >= a && x.measure <= b);
  const keys = bs.map(x => keyName(x.key)).filter((k, i, arr) => i === 0 || k !== arr[i - 1]).join(' → ');
  const pulsing = Date.now() < markUntil;
  const span = single ? `Takt ${mLabel(a)}` : `Takte ${mLabel(a)}–${mLabel(b)}`;
  let h = `<div class="lbl">${sec ? (PROBE ? 'Beschriftung · ' : 'Übe-Abschnitt · ') + span : single ? `Takt ${mLabel(a)} von ${mLabel(model.measures)}` : `${span} · ${b - a + 1} Takte markiert`}</div>`;
  h += sec ? `<div class="sechead"><h4>${keys}</h4><input class="secname" id="secName" value="${sec.name.replace(/"/g, '&quot;')}" maxlength="60" enterkeyhint="done" title="${PROBE ? 'Name der Beschriftung' : 'Name des Übe-Abschnitts'}"${secLocked(sec) ? ' readonly' : ''}></div>` + sectionHTML(sec) : `<h4>${keys}</h4>`;
  if (selNote) h += noteLineHTML(selNote);
  const bi = x => harmony.beats.indexOf(x);
  const noHarm = PROBE && S.harm === false;   // Inspector Music: Lernpfad hat die Harmonien ausgeblendet
  if (noHarm) h = h.replace(`<h4>${keys}</h4>`, '<h4></h4>');
  if (!noHarm) h += `<div class="beatexp" id="beatExp"></div>`;
  // Aktueller Takt groß, die übrigen markierten Takte links/rechts klein
  const cur = analysisMeasure();
  const big = m => { const mb = bs.filter(x => x.measure === m);
    return `<div class="main">${single ? '' : `<div class="mlbl">Takt ${mLabel(m)}</div>`}<div class="beats" style="grid-template-columns:repeat(${Math.min(4, harmony.perMeasure)},1fr)">${mb.map((x, i) => `<button class="beat${(x.chord && x.chord.own) || x.keyOwn ? ' own' : ''}" data-act="beat${bi(x)}"><i>${HR_MODE === 'takt' ? 'Takt' : hbZz(x)}</i><b>${x.chord ? lab(x.chord) : '–'}</b>${x.chord ? x.chord.name : ''}</button>`).join('')}</div></div>`; };
  const mini = m => `<div class="mini"><i>T. ${mLabel(m)}</i>${bs.filter(x => x.measure === m).map(x => `<button class="rn${(x.chord && x.chord.own) || x.keyOwn ? ' own' : ''}" data-act="beat${bi(x)}">${x.chord ? lab(x.chord) : '–'}</button>`).join('')}</div>`;
  const before = [], after = []; for (let m = a; m <= b; m++) { if (m < cur) before.push(m); if (m > cur) after.push(m); }
  if (!noHarm) h += `<div class="harmstrip">${before.length ? `<div class="side l">${before.map(mini).join('')}</div>` : ''}${big(cur)}${after.length ? `<div class="side r">${after.map(mini).join('')}</div>` : ''}</div>`;
  shownCur = cur;
  if (single && pulsing) h += `<div class="small" style="margin-top:6px">Markiermodus: Tippe jetzt auf einen anderen Takt, um bis dorthin zu markieren.</div>`;
  h += hearControls();
  const running = sec && practice && practice.id === sec.id;
 h += `<div class="btns">${sec && !PROBE ? `<button data-act="timer" class="${running ? 'timerOn' : ''}">${running ? IC.stop + 'Üben beenden' : IC.timer + 'Üben starten'}</button>` : ''}${playBtn(single ? 'Takt spielen' : 'Abschnitt spielen')}<button data-act="loop">${loopOn ? IC.loop + 'Schleife aus' : IC.loop + 'Schleife'}</button><button data-act="from" title="Spielt ab diesem Takt bis zum Ende des Stücks">ab hier bis Schluss</button>${sec ? (secLocked(sec) ? '' : `<button data-act="del">${confirmDel === sec.id ? 'Wirklich löschen?' : (PROBE ? 'Beschriftung löschen' : 'Abschnitt löschen')}</button>`) : (PROBE && S.canLabel === false ? '' : `<button data-act="addsec">${PROBE ? '＋ Beschriften' : '＋ Übe-Abschnitt'}</button>`)}</div>`;
  openInfo(h, act => {
    if (ownAct(act)) return;
    if (sec && sectionAct(sec, act)) return;
    if (act === 'play') { if (playing) stopPlayback(); else { loopOn = false; startPlayback(mStart(a), mStart(b + 1)); } }
    if (act === 'loop') { loopOn = !loopOn; if (loopOn) startPlayback(mStart(a)); else stopPlayback(); showRangeInfo(); }
    if (act === 'from') { loopOn = false; startPlayback(mStart(a)); }
    if (act === 'clear') { clearSelection(); }
    if (act === 'nlx') { selNote = null; markSelection(); showRangeInfo(); return; }
    if (act === 'nlhear' && selNote) { const n = selNote; audio.ensure(); if (n.grace) audio.note(n.midi, audio.now() + 0.02, 0.4, 0.8, n.role); else playOrnamented(n, audio.now() + 0.02, Math.min(2.5, n.playTicks * spt()) || 0.6, 0.8); return; }
    if (act.startsWith('hear')) { setHear(+act.slice(4)); showRangeInfo(); }
    if (act === 'addsec') { endMarkMode(); markSelection(); addSection(a, b); showRangeInfo(); if (PROBE) { const inp = $('#secName'); if (inp) { inp.focus(); inp.select(); } } }
    if (act.startsWith('beat')) { if (PROBE && S.explainLock) return; toggleBeatExplain(+act.slice(4)); if (!S.explain) { S.explain = true; save(); syncExp(); } }
  });
  infoMode = 'range';
  if (sec) { const inp = $('#secName');
    inp.addEventListener('change', () => { if (secLocked(sec)) return; sec.name = inp.value.trim() || sec.name; saveSections(); drawSections(); renderSecList(); hook('label', sec); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); }); }
  syncExp(); followBeat();
  const l = $('#infoBody .harmstrip .side.l'); if (l) l.scrollLeft = l.scrollWidth;
}
function openInfo(html, onAct) {
  clearChordMarks(); infoMode = null; openBeat = null;
  $('#viewPanel').classList.remove('show'); $('#aboutPanel').classList.remove('show'); const sp = $('#secPanel'); if (sp) sp.classList.remove('show');
  $('#infoBody').innerHTML = html;
  $('#infoBody').onclick = e => { const b = e.target.closest('[data-act]'); if (b) onAct(b.dataset.act); };
  $('#info').classList.add('show');
  syncSelTools(); syncExp();
  requestAnimationFrame(keepSelectionVisible);
}
$('#infoX').onclick = () => { $('#info').classList.remove('show'); $('#page').style.paddingBottom = ''; clearChordMarks(); syncSelTools(); };
// Karte darf die markierten Noten nicht verdecken: unten Platz schaffen und ggf. hochscrollen
function keepSelectionVisible() {
  const card = $('#info'), sc = $('#scroller'), pg = $('#page');
  if (!card.classList.contains('show') || !layout || handleDrag) return;   // beim Ziehen nicht scrollen
  const cardTop = card.getBoundingClientRect().top;
  pg.style.paddingBottom = Math.max(140, card.offsetHeight + 60) + 'px';
  let target = null;
  if (selRange && layout.measures[selRange.b]) target = layout.measures[selRange.b];
  else if (selNote) { const el = document.getElementById(selNote.id); if (el) { const r = el.getBoundingClientRect(), pr = pg.getBoundingClientRect(); target = { b: r.bottom - pr.top }; } }
  if (!target) return;
  const bottomOnScreen = pg.getBoundingClientRect().top + target.b + 24;
  if (bottomOnScreen > cardTop - 12) sc.scrollBy({ top: bottomOnScreen - cardTop + 24, behavior: 'smooth' });
}

function selectNote(n) { endMarkMode(); selNote = n;
  // Ist ein Bereich markiert, bestimmt er, was unten steht: Analysefenster bleibt, die Note erscheint dort als Zeile;
  // Abspielkopf und Markierung bleiben stehen
  if (selRange) { selHidden = false; markSelection(); showRangeInfo(); return; }
  loopOn = false; playhead = n.onset; markSelection(); updateCursor(); showNoteInfo(n); }
// Kompakte Angaben zu einer angetippten Note im Analysefenster
function noteLineHTML(n) {
  const where = n.measure < selRange.a || n.measure > selRange.b ? ' <i>(außerhalb der Markierung)</i>' : '';
  return `<div class="noteline"><span class="vdot" style="background:${VOICE_COLORS[n.role]}"></span><b>${helmholtz(n)}</b>` +
    `<span>Takt ${mLabel(n.measure)}, ${beatLabel(n)} · ${durName(n)} · ${VOICE_NAMES[n.role] || 'Stimme'}${where}</span>` +
    `<button data-act="nlhear" title="Note anhören">${IC.note}</button><button data-act="nlx" title="Notenzeile schließen">×</button></div>`;
}
function selectMeasure(m) {
  selNote = null; selHidden = false;
  if (markAnchor != null && Date.now() < markUntil && m !== markAnchor) {
    // Markiermodus: vom ursprünglichen Takt bis zum angetippten Takt
    selRange = { a: Math.min(markAnchor, m), b: Math.max(markAnchor, m) };
    endMarkMode();
  } else {
    selRange = { a: m, b: m };
    markAnchor = m; markUntil = Date.now() + 2000;
    clearTimeout(markTimer);
    markTimer = setTimeout(() => { endMarkMode(); markSelection(); if ($('#info').classList.contains('show') && selRange && selRange.a === selRange.b) showRangeInfo(); }, 2000);
  }
  if (playing && loopOn) startPlayback(mStart(selRange.a));
  playhead = mStart(selRange.a);
  markSelection(); updateCursor(); showRangeInfo();
}
function endMarkMode() { markAnchor = null; markUntil = 0; clearTimeout(markTimer); }
function clearSelection() { endMarkMode(); selRange = null; selNote = null; loopOn = false; markSelection(); $('#info').classList.remove('show'); }

// ---------- Sicherung (Export / Import) ----------
let meta = { changes: 0, lastExport: null };
try { Object.assign(meta, JSON.parse(STORE.get('bach.meta') || '{}')); } catch (e) {}
const saveMeta = () => { STORE.set('bach.meta', JSON.stringify(meta)); };
function markDirty() { meta.changes++; saveMeta(); syncDirty(); }
function syncDirty() { $$('.dirtyable').forEach(b => b.classList.toggle('dirty', meta.changes > 0)); }
const fmtDT = ts => { const d = new Date(ts); return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}, ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')} Uhr`; };
function backupStatus() {
  if (!meta.changes) return meta.lastExport ? `Alles gesichert (zuletzt ${fmtDT(meta.lastExport)}).` : 'Noch keine Änderungen.';
  return `<b>${meta.changes} Änderung${meta.changes > 1 ? 'en' : ''}</b> seit ${meta.lastExport ? 'der letzten Sicherung am ' + fmtDT(meta.lastExport) : 'Beginn – noch nie gesichert'}.`;
}
function collectData() {
  const pieces = {};
  for (const k of STORE.keys()) {
    if (!k || !k.startsWith('bach.sections.')) continue;
    try { pieces[k.slice('bach.sections.'.length)] = { sections: JSON.parse(STORE.get(k)) }; } catch (e) {}
  }
  for (const k of STORE.keys()) {   // eigene Harmonie-Deutungen
    if (!k || !k.startsWith('bach.harm.')) continue;
    try { const id = k.slice('bach.harm.'.length), h = JSON.parse(STORE.get(k)); if (Object.keys(h.keys || {}).length || Object.keys(h.beats || {}).length) (pieces[id] = pieces[id] || { sections: [] }).harm = h; } catch (e) {}
  }
  return { app: 'bach-notenbuecher', version: 1, exported: new Date().toISOString(), settings: S, pieces };
}
async function exportData() {
  const json = JSON.stringify(collectData(), null, 1);
  const d = new Date(), name = `bach-sicherung-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  const done = () => { meta.changes = 0; meta.lastExport = Date.now(); saveMeta(); syncDirty(); toast('Gesichert: ' + name); showBackup(); };
  try {
    const file = new File([json], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Bach-Sicherung' }); return done(); }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); done();
}
let pendingImport = null;
function importFile(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (d.app !== 'bach-notenbuecher' || !d.pieces) throw new Error('kein Bach-Format');
      pendingImport = d; showBackup();
    } catch (e) { toast('Diese Datei ist keine Bach-Sicherung'); }
  };
  r.readAsText(file);
}
function applyImport() {
  const d = pendingImport; pendingImport = null;
  Object.entries(d.pieces).forEach(([k, v]) => { STORE.set('bach.sections.' + k, JSON.stringify(v.sections || [])); });
  Object.entries(d.pieces).forEach(([k, v]) => { if (v.harm) STORE.set('bach.harm.' + k, JSON.stringify(v.harm)); else STORE.del('bach.harm.' + k); });
  try { sections = JSON.parse(STORE.get(SEC_KEY) || '[]'); } catch (e) {}
  if (model && piece) { loadOwn(piece.id); harmony = analyzeHarmony(model, own); }
  meta.changes = 0; meta.lastExport = Date.parse(d.exported) || Date.now(); saveMeta(); syncDirty();
  if (rendered) rerender(); renderSecList(); toast('Sicherung eingespielt'); showBackup();
}
function showBackup() {
  const n = pendingImport ? Object.values(pendingImport.pieces).reduce((x, p) => x + (p.sections || []).length, 0) : 0;
  const h = `<div class="lbl">Sicherung</div><h4>Deine Notenbuch-Daten</h4>
    <div class="row" style="display:block">${backupStatus()}</div>
    <div class="small">Übe-Abschnitte, Bewertungen und Übezeiten liegen nur in diesem Browser. Exportiere sie als Datei (z. B. in „Dateien“ oder iCloud), um sie zu sichern oder auf ein anderes Gerät zu bringen.</div>
    ${pendingImport ? `<div class="ghostnote">Datei vom ${fmtDT(Date.parse(pendingImport.exported))} mit ${n} Übe-Abschnitt${n === 1 ? '' : 'en'}. Einspielen ersetzt die aktuellen Daten.</div>` : ''}
    <div class="btns">${pendingImport ? '<button data-act="apply">Jetzt einspielen</button><button data-act="cancel">Abbrechen</button>'
      : '<button data-act="export">Exportieren</button><button data-act="import">Importieren …</button>'}</div>`;
  openInfo(h, act => {
    if (act === 'export') exportData();
    if (act === 'import') $('#importFile').click();
    if (act === 'apply') applyImport();
    if (act === 'cancel') { pendingImport = null; showBackup(); }
  });
}
$('#importFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) importFile(f); e.target.value = ''; });
$$('.backupBtn').forEach(b => b.addEventListener('click', () => { $('#secPanel').classList.remove('show'); showBackup(); }));
syncDirty();

// ---------- Übe-Abschnitte ----------
let SEC_KEY = 'bach.sections.none';
const RATINGS = [
  { name: 'neu', c: '#9a8b75' }, { name: 'wackelt', c: '#b4442f' }, { name: 'geht', c: '#c3912a' }, { name: 'sitzt', c: '#3f7d4f' },
];
let sections = [];
function loadSections(id) {
  if (practice) stopPractice();
  SEC_KEY = 'bach.sections.' + id; sections = [];
  try { sections = JSON.parse(STORE.get(SEC_KEY) || '[]'); } catch (e) {}
  const lbl = $('#secPanel .lbl'); if (lbl) lbl.textContent = (PROBE ? 'Beschriftungen · ' : 'Übe-Abschnitte · ') + ((catalog.find(c => c.id === id) || {}).title || id);
}
const saveSections = () => { if (!STORE.set(SEC_KEY, JSON.stringify(sections))) toast('Speichern nicht möglich'); markDirty(); };
let practice = null, practiceTick = null, secHits = [], confirmDel = null;
const fmtTime = sec => { sec = Math.round(sec); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s2 = sec % 60;
  return h ? `${h} h ${m} min` : m ? `${m}:${String(s2).padStart(2, '0')} min` : `${s2} s`; };
const fmtDate = ts => { const d = new Date(ts); return `${d.getDate()}.${d.getMonth() + 1}.`; };
function addSection(a, b) {
  const sec = { id: 's' + Date.now().toString(36), a, b, name: a === b ? `Takt ${mLabel(a)}` : `Takte ${mLabel(a)}–${mLabel(b)}`, rating: 0, total: 0, sessions: [], created: Date.now() };
  if (PROBE) { sec.name = 'Neue Beschriftung'; sec.src = 'eigen'; sec.c = (sections.length + 1) % LABEL_COLORS.length; }
  sections.push(sec); sections.sort((x, y) => x.a - y.a || x.b - y.b); saveSections(); if (sections.length === 1) rerender(); else drawSections();
  hook('label', sec);
  return sec;
}
function selectSection(sec) {
  endMarkMode(); selNote = null; selHidden = false; selRange = { a: sec.a, b: sec.b };
  playhead = mStart(sec.a); markSelection(); updateCursor(); showSection(sec);
}
function practiceSec(sec) { return practice && practice.id === sec.id ? (Date.now() - practice.start) / 1000 : 0; }
// Ein Übe-Abschnitt ist ein normales Analyse-Fenster mit Namen, Bewertung und Übezeit
function showSection(sec) {
  if (!selRange || selRange.a !== sec.a || selRange.b !== sec.b) selRange = { a: sec.a, b: sec.b };
  showRangeInfo();
}
// Inspector Music: Abschnitte sind Beschriftungen (Farbe wählbar, Vorgaben des Lernpfads gesperrt)
const LABEL_COLORS = ['#2d4f86', '#b4570f', '#2f6b4f', '#7a3e8f', '#9b2d2a', '#5d6b12', '#1f6f7a', '#6b5843'];
const secColor = sec => PROBE ? LABEL_COLORS[(sec.c || 0) % LABEL_COLORS.length] : RATINGS[sec.rating].c;
const secLocked = sec => PROBE && sec.src === 'vorlage';
function sectionHTML(sec) {
  if (PROBE) return secLocked(sec) ? '<div class="small">Diese Beschriftung kommt aus dem Lernpfad.</div>' :
    `<div class="row"><span class="k">Farbe</span></div><div class="rate">${LABEL_COLORS.map((c, i) => `<button data-act="col${i}" class="colbtn${(sec.c || 0) === i ? ' act' : ''}" style="--rc:${c};background:${c}" title="Farbe ${i + 1}">${(sec.c || 0) === i ? '✓' : ''}</button>`).join('')}</div>`;
  const last = sec.sessions.slice(-3).reverse();
  return `<div class="row"><span class="k">Wie klappt’s?</span></div>
    <div class="rate">${RATINGS.map((r, i) => `<button data-act="rate${i}" class="${sec.rating === i ? 'act' : ''}" style="--rc:${r.c}">${r.name}</button>`).join('')}</div>
    <div class="row"><span class="k">Übezeit</span><span id="secTime">${fmtTime(sec.total + practiceSec(sec))} gesamt · ${sec.sessions.length} Mal geübt</span></div>
    ${last.length ? `<div class="sesslog">${last.map(x => `<div>${fmtDate(x.at)} · ${fmtTime(x.sec)} · <span style="color:${RATINGS[x.rating].c}">${RATINGS[x.rating].name}</span></div>`).join('')}</div>` : ''}`;
}
function sectionAct(sec, act) {
  const running = practice && practice.id === sec.id;
  if (PROBE && act.startsWith('col') && !secLocked(sec)) { sec.c = +act.slice(3); saveSections(); drawSections(); renderSecList(); showRangeInfo(); hook('label', sec); return true; }
  if (PROBE && act === 'del' && secLocked(sec)) return true;
  if (act.startsWith('rate')) { sec.rating = +act.slice(4); saveSections(); drawSections(); renderSecList(); showRangeInfo(); return true; }
  if (act === 'timer') { if (running) stopPractice(); else startPractice(sec); showRangeInfo(); return true; }
  if (act === 'del') {
    if (confirmDel !== sec.id) { confirmDel = sec.id; showRangeInfo(); setTimeout(() => { confirmDel = null; }, 3000); return true; }
    if (practice && practice.id === sec.id) stopPractice();
    sections = sections.filter(x => x.id !== sec.id); saveSections(); drawSections(); renderSecList(); confirmDel = null; showRangeInfo(); return true;
  }
  return false;
}
function startPractice(sec) {
  if (practice) stopPractice();
  practice = { id: sec.id, start: Date.now() };
  $('#practiceChip').style.display = '';
  clearInterval(practiceTick);
  practiceTick = setInterval(() => {
    const s2 = sections.find(x => x.id === practice.id); if (!s2) return;
    const run = (Date.now() - practice.start) / 1000;
    $('#practiceChip').innerHTML = IC.timer + fmtTime(run).replace(' min', '');
    const el = $('#secTime'); if (el && $('#secName')) el.textContent = `${fmtTime(s2.total + run)} gesamt · ${s2.sessions.length} Mal geübt`;
  }, 1000);
  $('#practiceChip').innerHTML = IC.timer + '0 s';
}
function stopPractice() {
  if (!practice) return;
  const sec = sections.find(x => x.id === practice.id), dur = (Date.now() - practice.start) / 1000;
  if (sec && dur >= 5) { sec.total += dur; sec.sessions.push({ at: Date.now(), sec: Math.round(dur), rating: sec.rating }); saveSections(); renderSecList(); }
  practice = null; clearInterval(practiceTick); $('#practiceChip').style.display = 'none';
}
// Farbige Leisten über den Takten jedes Abschnitts
function drawSections() {
  const layer = $('#secLayer'); layer.innerHTML = ''; secHits = [];
  if (!layout) return;
  // Oberkante je System (höchster Punkt aller Takte), damit alle Leisten einer Zeile fluchten
  const sysTop = {};
  Object.values(layout.measures).forEach(m => { sysTop[m.sys] = Math.min(sysTop[m.sys] ?? 1e9, m.t); });
  // Spuren: überlappende Abschnitte bekommen eine eigene Spur
  const laneEnd = [], lanes = {};
  [...sections].sort((x, y) => x.a - y.a || y.b - x.b).forEach(sec => {
    let l = laneEnd.findIndex(e => e < sec.a); if (l < 0) { l = laneEnd.length; laneEnd.push(0); }
    laneEnd[l] = sec.b; lanes[sec.id] = l;
  });
  sections.forEach(sec => {
    const lane = lanes[sec.id], col = secColor(sec);
    let cur = null, first = true;
    const flush = () => {
      if (!cur) return;
      const top = sysTop[cur.sys] - 14 - lane * 22;
      const l = cur.l + 2, w = cur.r - cur.l - 4;
      const bar = document.createElement('div'); bar.className = 'secbar';
      Object.assign(bar.style, { left: l + 'px', width: w + 'px', top: top + 'px', background: col });
      layer.appendChild(bar);
      const lb = document.createElement('div'); lb.className = 'seclbl';
      lb.textContent = first ? sec.name : '… ' + sec.name; lb.style.left = l + 'px'; lb.style.top = (top - 18) + 'px'; lb.style.color = col;
      if (!first) lb.style.opacity = .6;
      layer.appendChild(lb); first = false;
      secHits.push({ id: sec.id, l, r: l + w, t: top - 18, b: top + 5 });
    };
    for (let k = sec.a; k <= sec.b; k++) {
      const m = layout.measures[k]; if (!m) continue;
      if (cur && cur.sys === m.sys) cur.r = m.r;
      else { flush(); cur = { l: m.l, r: m.r, sys: m.sys }; }
    }
    flush();
  });
}
// Liste aller Abschnitte
function renderSecList() {
  const el = $('#secList'); if (!el) return;
  if (!sections.length) { el.innerHTML = PROBE ? '<div class="small">Noch keine Beschriftungen. Tippe doppelt in einen Takt, dann innerhalb von 2 s auf einen zweiten Takt, dann „＋ Beschriften“.</div>' : '<div class="small">Noch keine Abschnitte. Doppelt in einen Takt tippen, innerhalb von 2 s einen zweiten Takt antippen, dann „＋ Übe-Abschnitt“.</div>'; return; }
  if (PROBE) { el.innerHTML = sections.map(sec => `<button class="secitem" data-id="${sec.id}"><span class="dot" style="background:${secColor(sec)}"></span><span class="nm">${esc(sec.name)}<br><i>T. ${mLabel(sec.a)}${sec.b !== sec.a ? '–' + mLabel(sec.b) : ''}${secLocked(sec) ? ' · aus dem Lernpfad' : ''}</i></span></button>`).join(''); return; }
  const total = sections.reduce((x, y) => x + y.total, 0);
  el.innerHTML = sections.map(sec => `<button class="secitem" data-id="${sec.id}">
      <span class="dot" style="background:${RATINGS[sec.rating].c}"></span>
      <span class="nm">${sec.name}<br><i>T. ${sec.a}${sec.b !== sec.a ? '–' + sec.b : ''} · ${RATINGS[sec.rating].name}</i></span>
      <span class="tm">${fmtTime(sec.total)}</span></button>`).join('') + `<div class="small" style="margin-top:8px">Gesamt geübt: ${fmtTime(total)}</div>`;
}
$('#practiceBtn').onclick = () => { $('#aboutPanel').classList.remove('show'); $('#info').classList.remove('show'); $('#viewPanel').classList.remove('show'); renderSecList(); $('#secPanel').classList.toggle('show'); };
$('#secList').addEventListener('click', e => {
  const b = e.target.closest('.secitem'); if (!b) return;
  const sec = sections.find(x => x.id === b.dataset.id); $('#secPanel').classList.remove('show');
  selectSection(sec);
  const m = layout && layout.measures[sec.a]; if (m) $('#scroller').scrollTo({ top: Math.max(1, m.t + $('#page').offsetTop - 120), behavior: 'smooth' });
});
$('#practiceChip').onclick = () => { const sec = practice && sections.find(x => x.id === practice.id); if (sec) selectSection(sec); };

// ---------- Gesten: Antippen & Scrubbing ----------
const pageEl = $('#page');
let g = null;
pageEl.addEventListener('pointerdown', e => {
  if (!layout) return;
  audio.ensure();
  const pr = pageEl.getBoundingClientRect();
  g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, scrub: false, lastTick: null, pr };
});
pageEl.addEventListener('pointermove', e => {
  if (!g || e.pointerId !== g.id) return;
  const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
  if (!g.scrub && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) {
    g.scrub = true; try { pageEl.setPointerCapture(e.pointerId); } catch (_) {}
    if (playing) stopPlayback();
    $('#info').classList.remove('show');
    selNote = null; markSelection();
  }
  if (g.scrub) {
    e.preventDefault();
    const pr = pageEl.getBoundingClientRect();
    const t = posToTick(e.clientX - pr.left, (g.y0 - g.pr.top));
    scrubTo(t);
  }
});
const endG = e => {
  audio.ensure();
  if (!g || e.pointerId !== g.id) return;
  if (!g.scrub && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 10) tapAt(e.clientX - g.pr.left, e.clientY - g.pr.top);
  if (g.scrub) clearTimeout(holdTimer);
  g = null;
};
pageEl.addEventListener('pointerup', endG);
pageEl.addEventListener('pointercancel', () => { g = null; clearTimeout(holdTimer); });

function measureAt(x, y) {
  for (const [k, m] of Object.entries(layout.measures)) if (x >= m.l && x <= m.r && y >= m.t - 30 && y <= m.b + 30) return +k;
  return null;
}
// Doppeltipp irgendwo im Takt markiert den Takt (auch auf einer Note). Ein einfacher Tipp gilt erst,
// wenn kein zweiter folgt – so erklingt beim Doppeltipp keine versehentlich getroffene Note.
const DBL_MS = 300, DBL_PX = 40;
let tapPend = null;
function tapAt(x, y) {
  if (tapPend && Date.now() - tapPend.t < DBL_MS && Math.hypot(x - tapPend.x, y - tapPend.y) < DBL_PX) {
    clearTimeout(tapPend.timer); tapPend = null;
    const mk = measureAt(x, y);
    if (mk) { endMarkMode(); selectMeasure(mk); }
    return;
  }
  if (tapPend) { clearTimeout(tapPend.timer); const p = tapPend; tapPend = null; singleTap(p.x, p.y); }
  const p = { x, y, t: Date.now() };
  p.timer = setTimeout(() => { if (tapPend === p) { tapPend = null; singleTap(x, y); } }, DBL_MS);
  tapPend = p;
}
function singleTap(x, y) {
  const sh = secHits.find(h => x >= h.l - 4 && x <= h.r + 4 && y >= h.t - 12 && y <= h.b + 12);
  if (sh && Date.now() >= markUntil) { const sec = sections.find(z => z.id === sh.id); if (sec) { selectSection(sec); return; } }
  if (Date.now() < markUntil) { const mk = measureAt(x, y); if (mk) { selectMeasure(mk); return; } } // Markiermodus hat Vorrang
  let best = null, bd = 26;
  for (const h of layout.heads) { if (h.e.type !== 'note') continue; const d = Math.hypot(h.x - x, h.y - y); if (d < bd) { bd = d; best = h.e; } }
  if (best) {
    const n = best.tieEnd ? findTieStart(best) : best;
    selectNote(best);
    if (n.grace) audio.note(n.midi, audio.now() + 0.01, 0.35, 0.8, n.role);
    else playOrnamented(n, audio.now() + 0.01, Math.min(1.6, n.playTicks * spt()), 0.8);
    return;
  }
  // Aktive Markierungen werden nur über den Mülleimer gelöscht – Tippen daneben ändert sie nicht;
  // Tippen in die Markierung zeigt wieder ihre Harmonien
  if (selRange) {
    const mk = measureAt(x, y);
    if (selNote) { selNote = null; markSelection(); }
    if (mk && mk >= selRange.a && mk <= selRange.b) refreshCard();
    return;
  }
  for (const [k, m] of Object.entries(layout.measures)) {
    if (x >= m.l && x <= m.r && y >= m.t - 30 && y <= m.b + 30) { selectMeasure(+k); return; }
  }
  clearSelection(); hideCards();
}
function findTieStart(n) { let c = n; while (c.tieEnd && c.prev) c = c.prev; return c; }

let holdTimer = null;
function scrubTo(t) {
  const prev = playhead;
  playhead = t; updateCursor();
  const lo = Math.min(prev, t), hi = Math.max(prev, t);
  if (hi > lo) {
    const crossed = playable.filter(n => n.onset > lo && n.onset <= hi && audible(n));
    crossed.slice(-6).forEach(n => audio.note(n.midi, audio.now() + 0.005, Math.min(0.5, n.ticks * spt()), 0.62, n.role));
    flashNotes(crossed.map(n => n.id));
  }
  clearTimeout(holdTimer);
  holdTimer = setTimeout(() => { // Finger ruht: Zusammenklang erklingt
    const snd = playable.filter(n => n.onset <= playhead && n.onset + n.playTicks > playhead && audible(n));
    snd.forEach(n => audio.note(n.midi, audio.now() + 0.01, 1.3, 0.5, n.role));
    flashNotes(snd.map(n => n.id));
  }, 380);
}
let flashSet = [];
function flashNotes(ids) {
  flashSet.forEach(id => { const el = document.getElementById(id); el && el.classList.remove('on'); });
  flashSet = ids;
  ids.forEach(id => { const el = document.getElementById(id); el && el.classList.add('on'); });
}

// ---------- Raumklang ----------
// Synthetische Raumimpulsantworten: frühe Reflexionen per Spiegelquellen-Modell (Quaderraum)
// + diffuser Nachhall mit frequenzabhängiger Abklingzeit (Höhen klingen schneller ab).
const ROOMS = {
  zimmer: { name: 'Zimmer', dim: [5.2, 4.1, 2.7], src: [1.6, 2.4, 1.1], mic: [3.4, 1.9, 1.2], rt: 0.42, hfRatio: 0.6, lfRatio: 1.1, pre: 0.002, wet: 0.30, dry: 0.95, order: 4 },
  halle:  { name: 'Halle',  dim: [34, 22, 15],   src: [17, 6, 1.4],    mic: [15.5, 15, 1.6], rt: 1.9, hfRatio: 0.55, lfRatio: 1.2, pre: 0.016, wet: 0.36, dry: 0.85, order: 3 },
  kirche: { name: 'Kirche', dim: [52, 19, 24],   src: [12, 9.5, 1.4],  mic: [24, 8.5, 1.7],  rt: 4.2, hfRatio: 0.42, lfRatio: 1.3, pre: 0.028, wet: 0.46, dry: 0.74, order: 3 },
};
function buildIR(ctx, P) {
  const sr = ctx.sampleRate, len = Math.ceil(sr * (P.rt * 1.35 + 0.1));
  const ir = ctx.createBuffer(2, len, sr);
  const [Lx, Ly, Lz] = P.dim, V = Lx * Ly * Lz, S = 2 * (Lx * Ly + Lx * Lz + Ly * Lz);
  const alpha = Math.min(0.9, Math.max(0.02, 0.161 * V / (S * P.rt)));
  const R = Math.sqrt(1 - alpha), c = 343;
  const ears = [-0.12, 0.12]; // zwei Mikrofone, leicht versetzt -> Stereobild
  const direct = Math.hypot(P.src[0] - P.mic[0], P.src[1] - P.mic[1], P.src[2] - P.mic[2]);
  const erEnd = Math.min(0.12, 0.02 + P.rt * 0.04);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    const mic = [P.mic[0] + ears[ch], P.mic[1], P.mic[2]];
    // --- frühe Reflexionen ---
    const N = P.order;
    for (let nx = -N; nx <= N; nx++) for (let ny = -N; ny <= N; ny++) for (let nz = -N; nz <= N; nz++) {
      for (const px of [0, 1]) for (const py of [0, 1]) for (const pz of [0, 1]) {
        const refl = Math.abs(2 * nx - px) + Math.abs(2 * ny - py) + Math.abs(2 * nz - pz);
        if (refl === 0 || refl > N) continue;
        const ix = (1 - 2 * px) * P.src[0] + 2 * nx * Lx, iy = (1 - 2 * py) * P.src[1] + 2 * ny * Ly, iz = (1 - 2 * pz) * P.src[2] + 2 * nz * Lz;
        const dist = Math.hypot(ix - mic[0], iy - mic[1], iz - mic[2]);
        const t = P.pre + (dist - direct) / c;
        if (t < 0 || t > erEnd) continue;
        const amp = Math.pow(R, refl) * direct / dist * 0.9;
        const pos = t * sr, i0 = Math.floor(pos), fr = pos - i0;
        // Wandreflexionen dämpfen Höhen: Impuls etwas verschmiert, je öfter reflektiert
        const spread = 1 + refl;
        for (let k = 0; k < spread * 2 && i0 + k < len; k++) d[i0 + k] += amp * (k === 0 ? 1 - fr : 1) * Math.exp(-k / spread) / spread * 1.6;
      }
    }
    // --- diffuser Nachhall in drei Bändern ---
    const tm = erEnd * 0.6;
    const bands = [{ rt: P.rt * P.lfRatio, lp: 300 }, { rt: P.rt, lp: 3000 }, { rt: P.rt * P.hfRatio, lp: 0 }];
    const lowA = Math.exp(-2 * Math.PI * 300 / sr), midA = Math.exp(-2 * Math.PI * 3000 / sr);
    let l1 = 0, l2 = 0;
    const tailGain = 0.5 * Math.pow(R, 2);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      if (t < P.pre + tm * 0.3) continue;
      const n = Math.random() * 2 - 1;
      l1 = (1 - lowA) * n + lowA * l1;          // tief
      l2 = (1 - midA) * n + midA * l2;          // bis 3 kHz
      const low = l1, mid = l2 - l1, high = n - l2;
      const tt = t - P.pre;
      const env = b => Math.exp(-6.91 * tt / b.rt);
      const fadeIn = Math.min(1, (t - P.pre - tm * 0.3) / (tm * 1.2 + 0.005));
      d[i] += tailGain * fadeIn * (low * env(bands[0]) * 1.6 + mid * env(bands[1]) + high * env(bands[2]) * 0.55);
    }
  }
  // Energie normieren, damit die Räume gleich laut wirken (Mischung über wet)
  let e = 0; for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) e += d[i] * d[i]; }
  const g = 1 / Math.sqrt(e / 2 + 1e-9) * 0.35;
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] *= g; }
  return ir;
}

// ---------- Audio ----------
const audio = {
  ctx: null, out: null, buffers: {}, loading: null, waves: {},
  now() { return this.ctx ? this.ctx.currentTime : 0; },
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = this.ctx = new AC();
      const master = ctx.createGain(); master.gain.value = 0.85;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 2.5; comp.knee.value = 12;
      comp.attack.value = 0.02; comp.release.value = 0.25;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 28; hp.Q.value = 0.6; // entfernt Gleichanteil/Rumpeln
      master.connect(hp); hp.connect(comp); comp.connect(ctx.destination);
      // Raumklang: trocken + Faltungshall
      this.master = master;
      this.out = ctx.createGain();
      this.dry = ctx.createGain(); this.wet = ctx.createGain();
      this.out.connect(this.dry); this.dry.connect(master); this.wet.connect(master);
      this.irCache = {};
      this.setRoom(S.room, true);
      const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); // iOS entsperren
      this.makeWaves();
      if (S.instr === 'grand') this.loadSamples();
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
  },
  async setRoom(room, instant) {
    const ctx = this.ctx; if (!ctx) return;
    const P = ROOMS[room] || ROOMS.halle;
    let buf = this.irCache[room];
    if (!buf) {
      try { // gemessene Impulsantwort im Repo (ir/zimmer.wav …) hat Vorrang
        const ab = await DATA.ir(room);
        if (ab) buf = await new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)).catch(() => null);
      } catch (e) {}
      if (!buf) buf = buildIR(ctx, P);
      this.irCache[room] = buf;
    }
    const conv = ctx.createConvolver(); conv.normalize = false; conv.buffer = buf;
    this.out.connect(conv); conv.connect(this.wet);
    const t = ctx.currentTime, k = instant ? 0.001 : 0.12;
    if (this.conv) { const old = this.conv; setTimeout(() => { try { this.out.disconnect(old); old.disconnect(); } catch (e) {} }, 400); }
    this.conv = conv;
    this.dry.gain.setTargetAtTime(P.dry, t, k);
    this.wet.gain.setTargetAtTime(P.wet, t, k);
  },
  makeWaves() {
    const mk = amps => { const re = new Float32Array(amps.length + 1), im = new Float32Array(amps.length + 1); amps.forEach((a, i) => im[i + 1] = a); return this.ctx.createPeriodicWave(re, im); };
    this.waves.piano = mk(Array.from({ length: 18 }, (_, i) => (1 / Math.pow(i + 1, 1.7)) * (i === 1 ? 1.4 : 1)));
    this.waves.harp = mk(Array.from({ length: 28 }, (_, i) => Math.abs(Math.sin(Math.PI * (i + 1) * 0.14)) / Math.pow(i + 1, 0.75)));
  },
  sampleList() {
    const names = ['C', 'Ds', 'Fs', 'A'], res = [];
    for (let o = 1; o <= 7; o++) names.forEach((nm, i) => { const midi = 12 * (o + 1) + [0, 3, 6, 9][i]; if (midi >= 33 && midi <= 96) res.push({ midi, file: nm + o + '.mp3' }); });
    return res;
  },
  loadSamples() {
    if (this.loading) return this.loading;
    const base = S.sampleBase.endsWith('/') ? S.sampleBase : S.sampleBase + '/';
    const list = this.sampleList(); let done = 0;
    toast('Flügel wird geladen …', 1500);
    this.loading = Promise.all(list.map(s => DATA.sample(base, s.file)
      .then(ab => new Promise((res, rej) => this.ctx.decodeAudioData(ab, res, rej)))
      .then(buf => { this.buffers[s.midi] = buf; done++; })))
      .then(() => { toast('Konzertflügel bereit'); })
      .catch(e => { console.warn(e); this.loading = null; this.buffers = {}; toast('Flügel-Samples nicht erreichbar – nutze synthetischen Klang', 3500); });
    return this.loading;
  },
  note(midi, when, dur, vel, voice) {
    if (!this.ctx) return;
    const inst = S.instr;
    const keys = Object.keys(this.buffers);
    if (inst === 'grand' && keys.length) return this.sample(midi, when, dur, vel, keys);
    if (inst === 'harpsichord') return this.harpsi(midi, when, dur);
    return this.synth(midi, when, dur, vel);
  },
  sample(midi, when, dur, vel, keys) {
    let best = +keys[0]; for (const k of keys) if (Math.abs(k - midi) < Math.abs(best - midi)) best = +k;
    const ctx = this.ctx, src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = this.buffers[best]; src.playbackRate.value = Math.pow(2, (midi - best) / 12);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vel * 0.9, when + 0.004); // weicher Einsatz, kein Knacken
    g.gain.setTargetAtTime(0, when + dur, 0.11);
    src.connect(g); g.connect(this.out); src.start(when); src.stop(when + dur + 1.2);
  },
  synth(midi, when, dur, vel) {
    const ctx = this.ctx, f = 440 * Math.pow(2, (midi - 69) / 12);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), g2 = ctx.createGain();
    o1.setPeriodicWave(this.waves.piano); o2.setPeriodicWave(this.waves.piano);
    o1.frequency.value = f; o2.frequency.value = f; o2.detune.value = 3; g2.gain.value = 0.5;
    lp.type = 'lowpass'; lp.Q.value = 0.6;
    lp.frequency.setValueAtTime(Math.min(16000, f * 9), when); lp.frequency.setTargetAtTime(f * 2.2, when, 0.35);
    const tau = 0.7 * Math.pow(2, (60 - midi) / 24), a = vel * 0.32;
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(a, when + 0.006);
    g.gain.setTargetAtTime(a * 0.04, when + 0.01, tau);
    g.gain.setTargetAtTime(0, when + dur, 0.09);
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(this.out);
    o1.start(when); o2.start(when); o1.stop(when + dur + 0.7); o2.stop(when + dur + 0.7);
  },
  harpsi(midi, when, dur) {
    const ctx = this.ctx, f = 440 * Math.pow(2, (midi - 69) / 12);
    const o = ctx.createOscillator(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.setPeriodicWave(this.waves.harp); o.frequency.value = f;
    hp.type = 'highpass'; hp.frequency.value = 140;
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.2, when + 0.002);
    g.gain.setTargetAtTime(0.05, when + 0.004, 0.3 * Math.pow(2, (60 - midi) / 30));
    g.gain.setTargetAtTime(0, when + dur, 0.035);
    o.connect(hp); hp.connect(g); g.connect(this.out); o.start(when); o.stop(when + dur + 0.4);
  },
};

// ---------- Wiedergabe ----------
const BASE_BPM = 60; // punktierte Viertel bei 100 %
const spt = () => 60 / (BASE_BPM * S.tempoPct / 100) / BEAT; // Sekunden pro Tick
let playing = false, pl = null, timer = null, raf = null, onSet = [], lastUserScroll = 0;
function startPlayback(from, until) {
  audio.ensure();
  stopPlayback(true);
  if (from >= TOTAL - 1) from = 0;
  let loopStart = null, loopEnd = null;
  if (loopOn) {
    const r = selRange || { a: mOf(from), b: mOf(from) };
    loopStart = mStart(r.a); loopEnd = mStart(r.b + 1);
    if (from < loopStart || from >= loopEnd) from = loopStart;
  }
  snapSelToPlayhead(from);
  pl = { from, t0Tick: from, t0Time: audio.now() + 0.08, prev: null, idx: playable.findIndex(n => n.onset >= from),
    end: until || (loopOn ? loopEnd : TOTAL), loopStart };
  if (pl.idx < 0) pl.idx = playable.length;
  playing = true; setPlayIcon();
  timer = setInterval(schedule, 25); schedule();
  raf = requestAnimationFrame(frame);
}
function stopPlayback(silent) {
  playing = false; clearInterval(timer); cancelAnimationFrame(raf);
  setPlayIcon();
  flashNotes([]);
  if (!silent && pl) { /* Cursor bleibt stehen */ }
}
// ---------- Verzierungen und Vorschläge hörbar machen (barocke Ausführung) ----------
const SEMI_STEPS = [0, 2, 4, 5, 7, 9, 11];
function auxPitch(n, dir) { // diatonischer Nachbarton über (+1) oder unter (−1) der Note
  let step = n.step + dir, oct = n.oct;
  if (step > 6) { step = 0; oct++; } if (step < 0) { step = 6; oct--; }
  const base = 12 * (oct + 1) + SEMI_STEPS[step];
  // geschriebenes Vorzeichen derselben Stufe weiter vorn im Takt gilt
  const prev = model.notes.filter(x => x.measure === n.measure && x.step === step && x.oct === oct && x.onset < n.onset - 1e-6).pop();
  if (prev) return base + prev.alter;
  const sc = scaleSet(harmony.keys[n.measure - 1] || pieceKey(piece));
  for (const a of [KEY_ALTER[step] || 0, 0, -1, 1]) if (sc.has(((base + a) % 12 + 12) % 12)) return base + a;
  return base + (KEY_ALTER[step] || 0);
}
function playOrnamented(n, when, len, vel) {
  const play = (midi, t, d, v) => audio.note(midi, t, Math.max(0.03, d), v, n.role);
  if (!S.orn || (!n.graces && !n.orn)) return play(n.midi, when, len, vel);
  const dt = 0.068 * Math.sqrt(100 / S.tempoPct); // Dauer eines Verzierungstons
  let t = when, L = len;
  // Vorschläge
  if (n.graces && n.graces.length) {
    const g = n.graces;
    if (g[0].grace === 'acc' && g.length === 1) {
      // langer Vorschlag: auf den Schlag, nimmt die Hälfte (bei punktierter Note zwei Drittel) des Werts
      const a = Math.min(n.dots ? L * 2 / 3 : L / 2, Math.max(L / 2, 0.6));
      play(g[0].midi, t, a * 1.02, vel * 1.08); t += a; L -= a; vel *= 0.8;
    } else {
      // kurzer Vorschlag: sehr kurz auf den Schlag
      const d = Math.min(dt, L / (g.length + 2));
      g.forEach(x => { play(x.midi, t, d * 1.1, vel * 0.9); t += d; L -= d; });
    }
  }
  const o = n.orn;
  const up = () => auxPitch(n, 1), down = () => auxPitch(n, -1);
  const seq = (list, f = 1) => { list.forEach(m => { play(m, t, dt * 1.08, vel * 0.85 * f); t += dt; L -= dt; }); };
  const TRILLS = ['trill', 'trillmord', 'prallprall', 'dcad', 'acad', 'ltrill', 'prallup'];
  if (TRILLS.includes(o)) {
    const TR = 0.7; // echte Triller deutlich leiser
    // Anfang: Doppelt-Cadence (oben–Haupt–unten–Haupt), Triller von unten, gehaltener Vorhalt
    if (o === 'dcad' && L > 7 * dt) seq([up(), n.midi, down(), n.midi], TR);
    if (o === 'acad' && L > 6 * dt) seq([down(), n.midi], TR);
    if (o === 'ltrill' && L > 6 * dt) { const h = Math.min(L * 0.3, 0.45); play(up(), t, h * 1.02, vel * 0.9); t += h; L -= h; seq([n.midi], TR); }
    if (L < 4 * dt) seq([up(), n.midi], TR);
    else {
      const u = up(), tail = (o === 'trillmord' || o === 'prallup') ? 2 : 0;
      let k = Math.floor((L * (o === 'prallprall' ? 0.6 : 0.8)) / dt) - tail; if (k % 2) k--; k = Math.max(2, k);
      for (let i = 0; i < k; i++) { play(i % 2 ? n.midi : u, t, dt * 1.08, vel * TR * (i === 0 ? 1 : 0.8)); t += dt; L -= dt; }
      if (tail) seq([down(), n.midi], TR);
    }
  } else if (o === 'prall') {
    seq(L < 5 * dt ? [up(), n.midi] : [up(), n.midi, up()]);
  } else if (o === 'mordent') {
    seq([n.midi, down()]);
  } else if (o === 'turn') {
    seq([up(), n.midi, down()]);
  }
  if (L > 0.02) play(n.midi, t, L, vel * 0.95);
}

function schedule() {
  if (!playing) return;
  const s = spt(), now = audio.now();
  const horizon = pl.t0Tick + (now + 0.18 - pl.t0Time) / s;
  while (pl.idx < playable.length && playable[pl.idx].onset < Math.min(horizon, pl.end)) {
    const n = playable[pl.idx++];
    if (!audible(n)) continue;
    const when = pl.t0Time + (n.onset - pl.t0Tick) * s;
    const len = Math.min(n.playTicks, pl.end - n.onset) * s;
    const np = n.onset - mStart(n.measure), accent = Math.abs(np % BEAT) < 1e-6 ? 1 : Math.abs(np % (TPW / 8)) < 1e-6 ? 0.88 : 0.78;
    const vv = { 1: 0.95, 2: 0.78, 4: 0.78, 3: 0.88 }[n.role] || 0.85;
    playOrnamented(n, Math.max(when, now), Math.max(0.05, len * 0.97), accent * vv);
  }
  if (horizon >= pl.end) {
    if (loopOn && pl.loopStart != null) {
      pl.prev = { t0Tick: pl.t0Tick, t0Time: pl.t0Time };
      pl.t0Time = pl.t0Time + (pl.end - pl.t0Tick) * s; pl.t0Tick = pl.loopStart;
      pl.idx = playable.findIndex(n => n.onset >= pl.loopStart);
      hook('played', pl.from, pl.end); pl.from = pl.loopStart;
    } else if (now > pl.t0Time + (pl.end - pl.t0Tick) * s + 0.2) {
      playhead = Math.min(pl.end, TOTAL - 0.01); stopPlayback(); updateCursor(); hook('played', pl.from, pl.end);
    }
  }
}
function curTick() {
  const now = audio.now(), s = spt();
  if (now < pl.t0Time && pl.prev) return pl.prev.t0Tick + (now - pl.prev.t0Time) / s;
  return pl.t0Tick + (now - pl.t0Time) / s;
}
function frame() {
  if (!playing) return;
  const t = Math.min(curTick(), pl.end - 0.01);
  if (t >= 0) {
    playhead = t; updateCursor(); followPlayhead(t); refreshAnalysis();
    const ids = model.notes.filter(n => n.onset <= t && n.onset + n.ticks > t && audible(n)).map(n => n.id);
    if (ids.join() !== onSet.join()) { flashNotes(ids); onSet = ids; }
    autoScroll();
  }
  raf = requestAnimationFrame(frame);
}
// Markierung folgt dem Abspielkopf: erreicht er die erste Note hinter dem markierten Abschnitt,
// rückt das Rechteck um seine eigene Länge weiter
function firstOnsetFrom(tick) { const n = playable.find(x => x.onset >= tick - 1e-6 && !x.grace); return n ? n.onset : Infinity; }
function snapSelToPlayhead(t) {   // bei Neupositionierung: Rechteck springt zum Abspielkopf
  if (!S.follow || !selRange || loopOn || handleDrag) return;
  const m = mOf(t);
  if (m >= selRange.a && m <= selRange.b) return;
  const len = selRange.b - selRange.a + 1, N = model.measures;
  selRange = { a: m, b: Math.min(N, m + len - 1) }; markSelection();
  if (infoShown()) showRangeInfo();
}
function followPlayhead(t) {
  if (!S.follow || !selRange || loopOn || handleDrag) return;
  let { a, b } = selRange, moved = false;
  const len = b - a + 1, N = model.measures;
  while (b < N && t >= firstOnsetFrom(mStart(b + 1))) { a = b + 1; b = Math.min(N, b + len); moved = true; }
  if (moved) { selRange = { a, b }; markSelection(); if (infoShown()) showRangeInfo(); }
}
function autoScroll() {
  if (Date.now() - lastUserScroll < 2000) return;
  const p = tickToPos(playhead), sc = $('#scroller'); if (!p) return;
  const top = p.top + pageEl.offsetTop, bottom = top + p.h;
  if (top < sc.scrollTop + 20 || bottom > sc.scrollTop + sc.clientHeight - 120) sc.scrollTo({ top: Math.max(1, top - sc.clientHeight * 0.22), behavior: 'smooth' });
}
$('#scroller').addEventListener('touchmove', () => { lastUserScroll = Date.now(); }, { passive: true });
$('#scroller').addEventListener('wheel', () => { lastUserScroll = Date.now(); }, { passive: true });

// ---------- Transport ----------
const ICON_PLAY = '<svg viewBox="0 0 20 20"><path d="M5 3.2v13.6c0 .6.7 1 1.2.7l10.6-6.8c.5-.3.5-1 0-1.3L6.2 2.5C5.7 2.2 5 2.6 5 3.2z"/></svg>';
const ICON_STOP = '<svg viewBox="0 0 20 20"><rect x="4" y="3" width="4.2" height="14" rx="1"/><rect x="11.8" y="3" width="4.2" height="14" rx="1"/></svg>';
function setPlayIcon() {
  const b = $('#play'); b.innerHTML = playing ? ICON_STOP : ICON_PLAY; b.title = playing ? 'Anhalten' : 'Abspielen';
  $$('#infoBody [data-act="play"]').forEach(x => { x.innerHTML = playing ? IC.stop + 'Stopp' : IC.play + x.dataset.label; });
}
setPlayIcon();
// Spielt ab der aktuellen Stelle (Cursor); nach dem Öffnen steht er am Anfang
$('#play').onclick = () => { if (playing) stopPlayback(); else startPlayback(playhead); };
const tempo = $('#tempo');
const showTempo = () => { $('#tempoVal').textContent = S.tempoPct + ' %'; };
tempo.value = S.tempoPct; showTempo();
tempo.oninput = () => {
  const t = playing ? curTick() : null;
  S.tempoPct = +tempo.value; showTempo(); save();
  if (playing && t != null) { pl.t0Tick = t; pl.t0Time = audio.now(); pl.prev = null; }
};
function buildChips() {
  const box = $('.chips'); if (!box || !model) return;
  box.innerHTML = model.roles.map(r => `<button class="chip" data-v="${r}" title="${VOICE_NAMES[r]} stumm/an">${(VOICE_NAMES[r] || '?')[0]}</button>`).join('');
  $$('.chip').forEach(c => {
    const v = +c.dataset.v; c.classList.toggle('mute', S.mute.includes(v));
    c.onclick = () => { S.mute = S.mute.includes(v) ? S.mute.filter(x => x !== v) : S.mute.concat(v); c.classList.toggle('mute', S.mute.includes(v)); save(); };
  });
}
$('#roomSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.room = b.dataset.r; save(); syncPanel(); if (audio.ctx) audio.setRoom(S.room); else audio.ensure(); toast('Raum: ' + ROOMS[S.room].name); };
$('#instr').value = S.instr;
$('#instr').onchange = () => { S.instr = $('#instr').value; save(); audio.ensure(); if (S.instr === 'grand') audio.loadSamples(); };

// ---------- Tastenkürzel (Notenansicht) ----------
function cursorVisible() {
  const p = tickToPos(playhead), sc = $('#scroller'); if (!p) return;
  const top = p.top + pageEl.offsetTop, bottom = top + p.h;
  if (top < sc.scrollTop + 10 || bottom > sc.scrollTop + sc.clientHeight - 40) sc.scrollTo({ top: Math.max(1, top - sc.clientHeight * 0.25), behavior: 'smooth' });
}
let lastJump = null;
function jumpTo(tick, audition) {
  tick = Math.max(0, Math.min(TOTAL - 1, tick));
  lastJump = { tick, at: performance.now() };
  if (playing) { startPlayback(tick); return; }
  playhead = tick; updateCursor(); cursorVisible(); snapSelToPlayhead(tick); refreshAnalysis();
  if (audition) {   // angesprungenen Zusammenklang kurz anspielen
    audio.ensure();
    const ns = playable.filter(n => !n.grace && Math.abs(n.onset - tick) < 1e-6 && audible(n));
    ns.forEach(n => audio.note(n.midi, audio.now() + 0.02, Math.min(0.9, Math.max(0.25, n.ticks * spt())), 0.7, n.role));
    flashNotes(ns.map(n => n.id)); clearTimeout(jumpTo.t); jumpTo.t = setTimeout(() => flashNotes([]), 450);
  }
}
const measStart = k => mStart(k);
document.addEventListener('keydown', e => {
  if (!$('#scoreView').classList.contains('show') || !model) return;
  const tg = e.target; if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) && tg.type !== 'range')) return;
  const k = e.key, mod = e.metaKey || e.ctrlKey, alt = e.altKey, eps = 1e-6;
  // Während der Wiedergabe läuft der Abspielkopf weiter: schnell hintereinander gedrückte Tasten
  // zählen vom letzten Sprungziel aus, sonst von der gerade klingenden Note bzw. dem Taktanfang
  let here = playing ? curTick() : playhead;
  if (playing && lastJump && performance.now() - lastJump.at < 1500) here = lastJump.tick;
  const curM = mOf(here);
  if (k === ' ') { e.preventDefault(); if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur(); $('#play').click(); return; }
  if (k === 'ArrowLeft' || k === 'ArrowRight') {
    e.preventDefault();
    const right = k === 'ArrowRight';
    if (mod) {            // Übe-Abschnitte
      const secs = sections.slice().sort((x, y) => x.a - y.a);
      if (!secs.length) { toast('Noch keine Übe-Abschnitte angelegt'); return; }
      const starts = secs.map(x => firstOnsetFrom(measStart(x.a)));
      let t;
      if (right) t = starts.find(x => x > here + eps);
      else t = starts.filter(x => x < here - eps).pop();   // Anfang des aktuellen, am Anfang stehend des vorigen
      if (t == null || !isFinite(t)) { toast(right ? 'Kein weiterer Übe-Abschnitt' : 'Kein früherer Übe-Abschnitt'); return; }
      const sec = secs[starts.indexOf(t)];
      jumpTo(t, false); toast('Übe-Abschnitt: ' + sec.name);
    } else if (alt) {     // taktweise
      const st = measStart(curM);
      const inside = here > firstOnsetFrom(st) + (playing ? BEAT : 0) + eps;
      const t = right ? measStart(curM + 1) : (inside ? st : measStart(curM - 1));
      if (t >= TOTAL) return;
      jumpTo(Math.max(firstOnsetFrom(Math.max(0, t)), 0), true);
    } else {              // notenweise
      const ons = [...new Set(playable.filter(n => !n.grace).map(n => n.onset))];
      const cur = ons.filter(x => x <= here + eps).pop();   // Anfang der gerade klingenden Note
      const t = right ? ons.find(x => x > here + eps) : ons.filter(x => x < (cur == null ? here : cur) - eps).pop();
      if (t != null) jumpTo(t, true);
    }
    return;
  }
  if (mod || alt) return;
  if (k === 'i' || k === 'I') { e.preventDefault(); if ($('#aboutBtn').style.display === 'none') toast('Für dieses Stück gibt es noch keine Werkinfo'); else $('#aboutBtn').click(); return; }
  if (k === 'm' || k === 'M') {
    e.preventDefault();
    endMarkMode(); selNote = null; selHidden = false;
    selRange = { a: curM, b: curM }; markSelection(); showRangeInfo();
    return;
  }
});

// ---------- Ansicht-Panel ----------
// ---------- Über das Stück (i) ----------
let aboutFor = null;
async function loadAbout(id, meta) {
  aboutFor = id;
  let d = null;
  d = await DATA.notes(id);
  if (aboutFor !== id) return;
  $('#aboutBtn').style.display = d ? '' : 'none';
  if (!d) return;
  const mref = (a, b) => `<button class="mref" data-a="${a}" data-b="${b || a}">T. ${a}${b && b !== a ? '–' + b : ''}</button>`;
  const fmt = t => t.replace(/(\(?)\{T(\d+)(?:-(\d+))?\}([),:;.]*)/g, (_, o, a, b, c) => `<span class="nw">${o}${mref(+a, b ? +b : +a)}${c}</span>`);
  $('#aboutBody').innerHTML = `<h3>${meta.title || ''}</h3><div class="sub">${[meta.keyName, meta.bwv ? 'BWV ' + meta.bwv : ''].filter(Boolean).join(' · ')}</div>` +
    d.sections.map(s => `<h4>${s.h}</h4>` + s.p.map(p => `<p>${fmt(p)}</p>`).join('')).join('') +
    (d.sources && d.sources.length ? `<div class="src">Quellen: ${d.sources.map(srcLink).join(' · ')}</div>` : '');
}
$('#aboutBtn').onclick = () => { $('#info').classList.remove('show'); $('#secPanel').classList.remove('show'); $('#viewPanel').classList.remove('show'); $('#aboutPanel').classList.toggle('show'); $('#aboutPanel').scrollTop = 0; };
$('#aboutX').onclick = () => $('#aboutPanel').classList.remove('show');
$('#aboutBody').addEventListener('click', e => {
  const b = e.target.closest('.mref'); if (!b || !layout) return;
  const off = PIECE && PIECE.pickup ? 1 : 0;   // gedruckte Taktnummer → interner Takt
  const a = +b.dataset.a + off, z = +b.dataset.b + off;
  $('#aboutPanel').classList.remove('show');
  endMarkMode(); selNote = null; selRange = { a, b: z }; loopOn = false;
  playhead = mStart(a); markSelection(); updateCursor(); showRangeInfo();
  const m = layout.measures[a]; if (m) $('#scroller').scrollTo({ top: Math.max(1, m.t + $('#page').offsetTop - 140), behavior: 'smooth' });
});

$('#viewBtn').onclick = () => { $('#aboutPanel').classList.remove('show'); $('#info').classList.remove('show'); $('#secPanel').classList.remove('show'); $('#viewPanel').classList.toggle('show'); };
function syncPanel() {
  $$('#colSeg button').forEach(b => b.classList.toggle('act', b.dataset.c === S.col));
  $('#harmSw').classList.toggle('act', S.harm);
  $$('#labSeg button').forEach(b => b.classList.toggle('act', b.dataset.l === S.labels));
  { const modes = model ? harmRhythmModes() : ['zz', 'halb', 'takt'], per = model ? Math.round(MEASURE / BEAT) : 4;
    const L = { zz: `Zählzeit (${per})`, halb: 'halber Takt (2)', takt: 'ganzer Takt (1)' };
    const eff = !model ? HR_MODE : HBEAT === BEAT ? 'zz' : HBEAT === MEASURE ? 'takt' : 'halb';   // wirksame Einteilung (3/4 kennt keinen halben Takt)
    $$('#hrSeg button').forEach(b => { b.style.display = modes.includes(b.dataset.h) ? '' : 'none'; b.textContent = L[b.dataset.h]; b.classList.toggle('act', b.dataset.h === eff); }); }
  $('#ornSw').classList.toggle('act', S.orn);
  $$('#roomSeg button').forEach(b => b.classList.toggle('act', b.dataset.r === S.room));
  $('#ghostSw').classList.toggle('act', S.ghosts);
  $('#ghostCount').textContent = model ? `(${model.notes.filter(n => n.ghost).length} Stellen)` : '';
  $('#sampleBase').value = S.sampleBase;
}
syncPanel();
$('#colSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.col = b.dataset.c; save(); syncPanel(); decorate(); };
$('#hrSeg').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.h === HR_MODE) return;
  S.hr = b.dataset.h; save(); setHarmRhythm(S.hr); syncPanel();
  if (model) { collapseExplain(); pinBeat = null; harmony = analyzeHarmony(model, own); rerender(); if (infoMode === 'range' && selRange && infoShown()) showRangeInfo(); }
};
$('#labSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.labels = b.dataset.l; save(); syncPanel(); rerender(); if (infoMode === 'range' && infoShown()) { pinBeat = openBeat; showRangeInfo(); } };
$('#harmSw').onclick = () => { S.harm = !S.harm; save(); syncPanel(); rerender(); };
$('#ornSw').onclick = () => { S.orn = !S.orn; save(); syncPanel(); };
$('#ghostSw').onclick = () => { S.ghosts = !S.ghosts; save(); syncPanel(); rerender(); };
$('#zoomIn').onclick = () => { S.zoom = Math.min(1.6, +(S.zoom + 0.1).toFixed(2)); save(); rerender(); };
$('#zoomOut').onclick = () => { S.zoom = Math.max(0.6, +(S.zoom - 0.1).toFixed(2)); save(); rerender(); };
$('#sampleBase').onchange = () => { S.sampleBase = $('#sampleBase').value.trim() || DEFAULTS.sampleBase; save(); audio.buffers = {}; audio.loading = null; if (audio.ctx && S.instr === 'grand') audio.loadSamples(); };
// ---------- Offline: Service Worker ----------
/*<web>*/
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const first = !navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => {
    if (!first) return;
    const sw = reg.installing || reg.waiting; if (!sw) return;
    sw.addEventListener('statechange', () => { if (sw.state === 'activated') toast('Alles gespeichert – die App funktioniert jetzt auch offline', 3500); });
  }).catch(e => console.warn('Service Worker', e));
}
/*</web>*/
function rerender() { if (rendered && tk) render(); }
let rz = null;
window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(rerender, 250); });
})();
