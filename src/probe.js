// =====================================================================
//  Inspector Music – Anbindung an den probe-Player (Lernpfade, Stand, Aufgaben)
//  Stand („state“, siehe Gerüst im Kopf der Datei):
//   { v: 1, frei: Snap|null, aufgaben: { [Aufgaben-id]: Snap }, stuecke: { [id]: { meta, piece } }, aktiv: id|null, stat: { ok, bad } }
//   Snap = { ansicht, stueck, store: { Schlüssel: JSON-Text }, ui: { sel, info, cq }, zaehler: { ereignis: n }, gehoert: [[von, bis]], geloest }
// =====================================================================
const IM = window.IM = {};
const IMD = window.IM_DATA;
const memPieces = {};                     // eingelesene Stücke (auch zu große für den Stand)
let imQuiet = 0, imDirty = false, imSaveT = null, imReady = false, imChain = Promise.resolve(), imCur = null;
const imStreak = { note: 0, harm: 0, iv: 0 };
const IM_DEF = { RD: JSON.parse(JSON.stringify(RD)), HB: JSON.parse(JSON.stringify(HB)), IV: JSON.parse(JSON.stringify(IV)) };
const STATE_PIECE_MAX = 150000;           // Zeichen: größere Stücke bleiben nur im Speicher

const validState = s => !!s && typeof s === 'object' && s.v === 1 && s.aufgaben && typeof s.aufgaben === 'object' && s.stuecke && typeof s.stuecke === 'object';
const validSnap = s => !!s && typeof s === 'object' && s.store && typeof s.store === 'object';
const blankSnap = () => ({ ansicht: 'start', stueck: null, store: {}, ui: {}, zaehler: {}, gehoert: [], geloest: false });

// ---------- Stücke ----------
function rebuildCatalog() {
  const list = IMD.catalog.map(c => Object.assign({}, c));
  const add = (id, meta) => { if (meta && !list.some(c => c.id === id)) list.push(Object.assign({ available: true }, meta, { id })); };
  if (state && state.stuecke) Object.entries(state.stuecke).forEach(([id, x]) => add(id, x && x.meta));
  Object.entries(memPieces).forEach(([id, x]) => add(id, x.meta));
  catalog = list;
}
const pieceObj = id => IMD.pieces[id] || (memPieces[id] && memPieces[id].piece) || (state && state.stuecke && state.stuecke[id] && state.stuecke[id].piece) || null;
IMX.catalog = () => catalog;
IMX.piece = id => { const p = pieceObj(id); return p ? Promise.resolve(JSON.parse(JSON.stringify(p))) : Promise.reject(new Error('Die Noten dieses Stücks sind hier nicht verfügbar.')); };
IMX.hbPool = () => { const s = IMX.snap && IMX.snap.stueck; const all = catalog.filter(c => pieceObj(c.id)); return s && pieceObj(s) ? all.filter(c => c.id === s) : all; };
const printedM = (P, m) => m - (P && P.pickup ? 1 : 0) + ((P && P.mOff) || 0);
const internalM = (P, m) => m + (P && P.pickup ? 1 : 0) - ((P && P.mOff) || 0);

const PCS = { c: 0, his: 0, cis: 1, des: 1, d: 2, dis: 3, es: 3, e: 4, fes: 4, eis: 5, f: 5, fis: 6, ges: 6, g: 7, gis: 8, as: 8, a: 9, ais: 10, b: 10, h: 11, ces: 11 };
function parseKeyName(s) {
  const m = /^\s*([a-h](?:is|es|s)?)[\s-]*(dur|moll)\s*$/i.exec(String(s || ''));
  if (!m || PCS[m[1].toLowerCase()] == null) return null;
  return { tonic: PCS[m[1].toLowerCase()], minor: /moll/i.test(m[2]) };
}
function fifthsFor(k, name) {
  const MAJ = { 0: 0, 7: 1, 2: 2, 9: 3, 4: 4, 11: 5, 6: 6, 1: -5, 8: -4, 3: -3, 10: -2, 5: -1 };
  let f = MAJ[k.minor ? (k.tonic + 3) % 12 : k.tonic];
  if (f === 6 && /^\s*(ges|es)/i.test(name)) f = -6;
  if (f === 5 && /^\s*ces/i.test(name)) f = -7;
  if (f === -5 && /^\s*(cis|ais)/i.test(name)) f = 7;
  return f;
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
// Ausschnitt in gedruckten Taktnummern [A, B]
function excerpt(P, A, B) {
  const a = Math.max(1, internalM(P, A)), b = Math.min(P.measures, internalM(P, B));
  if (b < a) throw new Error('Der Taktausschnitt liegt außerhalb des Stücks.');
  const t0 = barStart(P, a), t1 = barStart(P, b + 1), keepPick = a === 1 && P.pickup, ma = meterOf(P, a);
  const clefs = P.staffClefs.map(c => c.slice());
  (P.clefChanges || []).filter(c => c.t <= t0 + 1e-6).forEach(c => { clefs[c.staff - 1] = [c.shape, c.line]; });
  const events = P.events.filter(e => e.t >= t0 - 1e-6 && e.t < t1 - 1e-6).map(e => { const x = Object.assign({}, e, { t: +(e.t - t0).toFixed(4) }); if (x.t < 1e-6 && x.te) delete x.te; if (x.t + x.k > t1 - t0 + 1e-6) x.k = t1 - t0 - x.t; return x; });
  return Object.assign({}, P, { events, measures: b - a + 1, time: ma, measureTicks: TPW * ma.num / ma.den,
    bars: P.bars ? Array.from({ length: b - a + 2 }, (_, i) => barStart(P, a + i) - t0) : undefined,
    meters: (P.meters || []).filter(c => c.m > a && c.m <= b).map(c => Object.assign({}, c, { m: c.m - a + 1 })),
    pickup: keepPick ? P.pickup : 0, mOff: keepPick ? (P.mOff || 0) : printedM(P, a) - 1, staffClefs: clefs,
    repeats: (P.repeats || []).filter(r => r.from >= a && r.to <= b).map(r => ({ from: r.from - a + 1, to: r.to - a + 1 })),
    clefChanges: (P.clefChanges || []).filter(c => c.t > t0 && c.t < t1).map(c => Object.assign({}, c, { t: c.t - t0 })) });
}
function registerPiece(id, meta, P, memOnly) {
  memPieces[id] = { meta, piece: P };
  if (!memOnly && !readonly && state && state.stuecke && !state.stuecke[id]) {
    const used = JSON.stringify(state.stuecke).length, size = JSON.stringify(P).length;
    state.stuecke[id] = used + size < STATE_PIECE_MAX ? { meta, piece: P } : { meta, gross: true };
  }
  rebuildCatalog();
}
// stueck: Kennung ("bwv846p") oder { musicxml | lilypond, titel, komponist, tonart, takte: [von, bis] }
async function importStueck(spec) {
  if (typeof spec === 'string') spec = { id: spec };
  if (!spec || typeof spec !== 'object') throw new Error('„stueck“ fehlt oder ist ungültig.');
  let id, P, meta;
  const src = spec.musicxml || spec.lilypond || null;
  if (src) {
    id = 'x' + hashStr(String(src).slice(0, 200000) + '|' + (spec.titel || '') + '|' + (spec.tonart || ''));
    if (!pieceObj(id)) {
      let res, title = '', composer = '';
      if (spec.musicxml) { const xml = await MX.toText(String(spec.musicxml)); res = MX.parse(xml, {}); title = res.title; composer = res.composer; }
      else res = LILY.buildPiece(String(spec.lilypond), {});
      P = res.piece;
      if (!P.events.some(e => e.y === 'n')) throw new Error('In den Noten wurden keine Töne gefunden.');
      const k = spec.tonart && parseKeyName(spec.tonart);
      if (k) { P.key = { fifths: fifthsFor(k, spec.tonart), mode: k.minor ? 'minor' : 'major' }; }
      else if (res.modeGiven === false) {   // Dur oder Moll? Die Datei sagt es nicht – die Analyse des Anfangs entscheidet
        const cur = piece;
        try { const M0 = buildModel(P), H0 = analyzeHarmony(M0, null), k0 = H0.keys[0], pk = pieceKey(P);
          if (k0 && k0.minor && (k0.tonic + 3) % 12 === pk.tonic) P.key = Object.assign({}, P.key, { mode: 'minor' }); } catch (e) {}
        if (cur) setupPiece(cur);
      }
      meta = { id, title: spec.titel || title || 'Stück', composer: spec.komponist || composer || '', keyName: keyName(pieceKey(P)), measures: P.measures, time: P.time };
      P.title = meta.title;
      registerPiece(id, meta, P, Array.isArray(spec.takte));   // bei Ausschnitt kommt nur der Ausschnitt in den Stand
    }
  } else {
    id = spec.id || spec.kennung;
    if (!id || !pieceObj(id)) throw new Error(`Das Stück „${id || '?'}“ gibt es in der App nicht.`);
  }
  if (Array.isArray(spec.takte) && spec.takte.length === 2) {
    const [A, B] = spec.takte.map(Number), xid = id + '~' + A + '-' + B;
    if (!pieceObj(xid)) {
      const base = pieceObj(id), E = excerpt(base, A, B), bm = catalog.find(c => c.id === id) || {};
      registerPiece(xid, Object.assign({}, bm, { id: xid, title: (bm.title || 'Stück') + ` (T. ${A}–${B})`, measures: E.measures }), E);
    }
    id = xid;
  }
  return id;
}

// ---------- Vorlage → neuer Stand einer Aufgabe ----------
const ART_Q = { dur: 'maj', moll: 'min', vermindert: 'dim', dom7: 'dom7', moll7: 'min7', halbvermindert7: 'hdim7', vermindert7: 'dim7' };
function parseVorlage(v) {
  if (v == null || v === '') return {};
  if (typeof v === 'object') return v;
  const t = String(v).trim();
  if (/^data:/.test(t) || t.startsWith('<')) return { ansicht: 'stueck', stueck: { musicxml: t } };
  if (/^\\(version|relative|score|header)|^%/.test(t)) return { ansicht: 'stueck', stueck: { lilypond: t } };
  try { return JSON.parse(t); } catch (e) { throw new Error('Die Vorlage ist kein gültiges JSON.'); }
}
async function snapFromVorlage(v) {
  const snap = blankSnap();
  let V; try { V = parseVorlage(v); } catch (e) { snap.fehler = e.message; return snap; }
  const S0 = JSON.parse(JSON.stringify(DEFAULTS));
  const E = V.einstellungen || {};
  if (E.tempo != null) S0.tempoPct = Math.max(25, Math.min(130, Math.round(+E.tempo / 5) * 5 || 100));
  if (E.bezeichnung) S0.labels = /funk/i.test(E.bezeichnung) ? 'funk' : 'stufen';
  if (E.harmonik != null) S0.harm = !!E.harmonik;
  if (E.farben) S0.col = { stimmen: 'voices', haende: 'hands', 'hände': 'hands', aus: 'none' }[E.farben] || 'voices';
  if (E.beschriften === false) S0.canLabel = false;
  if (E.erklaerung === false || /gesperrt|aus/i.test(String(E.erklaerung))) S0.explain = false;
  if (/gesperrt|aus/i.test(String(E.erklaerung))) S0.explainLock = true;   // Schüler können die Erklärung nicht aufklappen
  if (E.warum != null) S0.why = !!E.warum;
  if (E.harmonierhythmus) S0.hr = { zaehlzeit: 'zz', 'zählzeit': 'zz', halbe: 'halb', halb: 'halb', takt: 'takt' }[String(E.harmonierhythmus).toLowerCase()] || 'zz';
  if (+E.fragen > 0) S0.fragen = Math.min(200, Math.round(+E.fragen));
  if (exam && E.harmonik == null) S0.harm = false;   // Prüfung: Harmonien sind Lösungen – nur zeigen, wenn die Vorlage es will
  if (exam && E.erklaerung == null) { S0.explain = false; S0.explainLock = true; }
  if (E.optionen != null) S0.optionen = E.optionen === false ? 'aus' : E.optionen === true ? 'offen' : ({ aus: 'aus', offen: 'offen', eingeklappt: 'eingeklappt', zu: 'eingeklappt' }[String(E.optionen).toLowerCase()] || 'eingeklappt');
  const Q = V.quintenzirkel || {};
  if (Q.reiter) S0.cqTab = /jazz/i.test(Q.reiter) ? 'jazz' : 'klassik';
  if (Q.vorzeichen != null) S0.cqSig = !!Q.vorzeichen;
  snap.store['bach.settings'] = JSON.stringify(S0);
  if (Q.tonart) { const k = parseKeyName(Q.tonart); if (k) { const f = fifthsFor(k, Q.tonart), pos = ((f % 12) + 12) % 12;
    snap.ui.cq = { pos, minor: k.minor, alt: (pos <= 6 ? pos : pos - 12) !== f }; } }
  // Übungen
  const N = V.notenlesen;
  if (N) { const c = Object.assign({}, IM_DEF.RD.cfg);
    if (N.schluessel) c.clef = { violin: 'G', bass: 'F', gemischt: 'beide' }[N.schluessel] || c.clef;
    if (N.aufgabe) c.what = { ton: 'ton', toene: 'ton', intervall: 'intervall', dreiklang: 'dreiklang' }[N.aufgabe] || c.what;
    if (N.umfang) c.range = /hilf/i.test(N.umfang) ? 'ledger' : 'staff';
    if (N.vorzeichen) c.acc = { keine: 'keine', tonarten: 'tonart', frei: 'frei' }[N.vorzeichen] || c.acc;
    if (N.modus) c.mode = /sprint/i.test(N.modus) ? 'sprint' : 'ueben';
    if (exam) c.mode = 'ueben';   // Prüfung: kein Sprint mit Ergebnisanzeige
    if (N.oktave != null) c.oct = !!N.oktave;
    if (N.tastennamen != null) c.names = !!N.tastennamen;
    snap.store['bach.read'] = JSON.stringify({ cfg: c }); }
  const H = V.harmonieuebung;
  if (H) { const c = Object.assign({}, IM_DEF.HB.cfg); if ([1, 2, 3].includes(+H.niveau)) c.level = +H.niveau; if (H.antworten) c.lab = /funk/i.test(H.antworten) ? 'funk' : 'stufen';
    snap.store['bach.hb'] = JSON.stringify({ cfg: c }); }
  const I = V.intervalle;
  if (I) { const c = Object.assign({}, IM_DEF.IV.cfg);
    if (I.modus) c.modus = { hoeren: 'hoeren', 'hören': 'hoeren', lesen: 'lesen', bauen: 'bauen' }[I.modus] || c.modus;
    if (Array.isArray(I.auswahl)) { const a = I.auswahl.filter(k => IVS[k]); if (a.length >= 2) c.auswahl = IV_ORDER.filter(k => a.includes(k)); }
    if (I.richtung) c.richtung = { auf: 'auf', aufwaerts: 'auf', ab: 'ab', abwaerts: 'ab', zusammen: 'zusammen', gemischt: 'gemischt' }[I.richtung] || c.richtung;
    if (I.schluessel) c.schluessel = /bass/i.test(I.schluessel) ? 'F' : 'G';
    snap.store['im.iv'] = JSON.stringify({ cfg: c }); }
  // Stück
  if (V.stueck) {
    try { snap.stueck = await importStueck(V.stueck); } catch (e) { console.warn(e); snap.fehler = 'Die Noten konnten nicht gelesen werden: ' + e.message; }
  }
  const P = snap.stueck && pieceObj(snap.stueck);
  if (P) {
    const clampM = m => Math.max(1, Math.min(P.measures, internalM(P, +m)));
    if (Array.isArray(V.beschriftungen)) {
      const secs = V.beschriftungen.filter(b => b && b.von != null).map((b, i) => {
        const a = clampM(b.von), z = clampM(b.bis != null ? b.bis : b.von);
        return { id: 'v' + i, a: Math.min(a, z), b: Math.max(a, z), name: String(b.name || 'Abschnitt').slice(0, 60), rating: 0, total: 0, sessions: [], created: 0, src: 'vorlage',
          c: Number.isInteger(b.farbe) ? b.farbe % LABEL_COLORS.length : i % LABEL_COLORS.length };
      });
      if (secs.length) snap.store['bach.sections.' + snap.stueck] = JSON.stringify(secs);
    }
    if (V.harmonien) {
      const own = { keys: {}, beats: {}, beatsHR: {} }, Hv = V.harmonien;
      const cur = piece; setHarmRhythm(S0.hr); setupPiece(P);
      const per = Math.max(1, Math.round(MEASURE / HBEAT)), step = Math.max(1, Math.round(HBEAT / BEAT));   // Zählzeiten → Harmonie-Einheiten
      const first = [0], cnt = [0];   // erste Einheit und Zahl der Einheiten je Takt (Taktwechsel)
      for (let m = 1; m <= P.measures; m++) { cnt[m] = S0.hr === 'takt' ? 1 : Math.max(1, Math.round((barStart(P, m + 1) - barStart(P, m)) / HBEAT)); first[m] = m === 1 ? 0 : first[m - 1] + cnt[m - 1]; }
      setHarmRhythm(S.hr); if (cur) setupPiece(cur);
      const ks = (Hv.tonarten || []).map(t => ({ m: clampM(t.ab != null ? t.ab : 1), k: parseKeyName(t.tonart) })).filter(t => t.k).sort((x, y) => x.m - y.m);
      ks.forEach((t, i) => { const end = i + 1 < ks.length ? ks[i + 1].m - 1 : P.measures; for (let m = t.m; m <= end; m++) own.keys[m] = { tonic: t.k.tonic, minor: t.k.minor }; });
      (Hv.akkorde || []).forEach(c => { const root = PCS[String(c.grundton || '').toLowerCase()], q = ART_Q[String(c.art || '').toLowerCase()];
        if (root == null || !q || c.takt == null) return; const mm = clampM(c.takt), u = Math.max(0, Math.min(cnt[mm] - 1, Math.floor(((+c.zaehlzeit || 1) - 1) / step)));
        const tgt = S0.hr === 'zz' || !S0.hr ? own.beats : (own.beatsHR[S0.hr] = own.beatsHR[S0.hr] || {});
        tgt[first[mm] + u] = { root, q }; });
      if (Object.keys(own.keys).length || Object.keys(own.beats).length || Object.keys(own.beatsHR).length) snap.store['bach.harm.' + snap.stueck] = JSON.stringify(own);
    }
    if (Array.isArray(V.markierung) && V.markierung.length) { const a = clampM(V.markierung[0]), z = clampM(V.markierung[1] != null ? V.markierung[1] : V.markierung[0]); snap.ui.sel = [Math.min(a, z), Math.max(a, z)]; snap.ui.info = true; }
  }
  const A = String(V.ansicht || (snap.stueck ? 'stueck' : 'start')).toLowerCase();
  snap.ansicht = { stueck: 'stueck', 'stück': 'stueck', noten: 'stueck', quintenzirkel: 'quintenzirkel', notenlesen: 'notenlesen', harmonien: 'harmonien', harmonieuebung: 'harmonien', intervalle: 'intervalle', start: 'start' }[A] || 'start';
  return snap;
}

// ---------- Prüfungen ----------
function parsePruefung(p) {
  if (p == null || p === '') return null;
  if (typeof p === 'object') return p;
  const t = String(p).trim();
  try { return JSON.parse(t); } catch (e) { return t; }   // bloßer Ereignisname
}
const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
function erfuellt(c, snap) {
  if (!c) return false;
  if (typeof c === 'string') return (snap.zaehler[c] || 0) >= 1;
  if (Array.isArray(c)) return c.length > 0 && c.every(x => erfuellt(x, snap));
  if (c.alle) return erfuellt([].concat(c.alle), snap);
  if (c.eine) return [].concat(c.eine).some(x => erfuellt(x, snap));
  if (c.ereignis) return (snap.zaehler[c.ereignis] || 0) >= (+c.anzahl || 1);
  if (c.beschriftung) {
    const b = c.beschriftung, tol = b.toleranz != null ? +b.toleranz : 1, P = snap.stueck && pieceObj(snap.stueck); if (!P) return false;
    let secs = []; try { secs = JSON.parse(snap.store['bach.sections.' + snap.stueck] || '[]'); } catch (e) {}
    return secs.filter(s => s.src === 'eigen').some(s => Math.abs(printedM(P, s.a) - +b.von) <= tol && Math.abs(printedM(P, s.b) - +(b.bis != null ? b.bis : b.von)) <= tol &&
      (!b.name || norm(s.name).includes(norm(b.name))));
  }
  if (c.tonart) {
    const k = parseKeyName(c.tonart), q = snap.ui && snap.ui.cq; if (!k || !q) return false;
    const f = cqFifths(q.pos, q.alt), pc = ((f * 7) % 12 + 12) % 12, tonic = q.minor ? (pc + 9) % 12 : pc;
    return tonic === k.tonic && !!q.minor === k.minor && (snap.zaehler['tonart-gewaehlt'] || 0) > 0;
  }
  if (c.abgespielt) { const r = c.abgespielt, von = +r.von, bis = +(r.bis != null ? r.bis : r.von); return (snap.gehoert || []).some(([a, b]) => a <= von && b >= bis); }
  return false;
}
function pruefe() {
  const snap = IMX.snap; if (!task || !snap || snap.geloest || readonly || exam) return;
  const c = parsePruefung(task.pruefung); if (!c) return;
  let ok = false; try { ok = erfuellt(c, snap); } catch (e) { ok = false; }
  if (ok) { snap.geloest = true; speichern(); geloest(); toast('Aufgabe erfüllt ✓', 2600); }
}

// Begrenzte Zahl an Fragen (einstellungen.fragen)
IMX.fertig = () => { const n = +S.fragen; return n > 0 && !!IMX.snap && (IMX.snap.antworten || 0) >= n; };
IMX.fertigText = () => `<b>Fertig!</b> Du hast alle ${S.fragen} Fragen beantwortet.${exam ? ' Deine Antworten sind gespeichert.' : ''}`;

// ---------- Prüfungsmodus: Auswertung bei der Lehrkraft (ändert nichts) ----------
// Teilpunkte: „ereignis“ zählt anteilig (3 von 5 = 0.6), „alle“ mittelt, „eine“ nimmt das Beste
function teil(c, snap) {
  if (!c) return 0;
  if (typeof c === 'string') return (snap.zaehler[c] || 0) >= 1 ? 1 : 0;
  if (Array.isArray(c)) return c.length ? c.reduce((s, x) => s + teil(x, snap), 0) / c.length : 0;
  if (c.alle) return teil([].concat(c.alle), snap);
  if (c.eine) return Math.max(0, ...[].concat(c.eine).map(x => teil(x, snap)));
  if (c.ereignis) return Math.min(1, (snap.zaehler[c.ereignis] || 0) / (+c.anzahl || 1));
  return erfuellt(c, snap) ? 1 : 0;
}
IM.bewerte = t => {
  if (!t || !state || !validState(state)) return { ok: false, score: 0, note: 'Kein gültiger Stand.' };
  const snap = state.aufgaben[t.id];
  if (!validSnap(snap)) return { ok: false, score: 0, note: 'Nicht bearbeitet.' };
  const c = parsePruefung(t.pruefung); if (!c) return { ok: false, score: 0, note: 'Keine Prüfung angegeben.' };
  const s2 = Object.assign({ zaehler: {}, ui: {}, gehoert: [] }, snap);
  let score = 0; try { score = teil(c, s2); } catch (e) { score = 0; }
  score = Math.round(score * 100) / 100;
  const z = s2.zaehler, n = s2.antworten || 0, rich = (z['note-richtig'] || 0) + (z['harmonie-richtig'] || 0) + (z['intervall-richtig'] || 0);
  const teile = [];
  if (n) teile.push(`${rich} von ${n} Antworten richtig`);
  let secs = []; try { secs = s2.stueck ? JSON.parse(s2.store['bach.sections.' + s2.stueck] || '[]').filter(x => x.src === 'eigen') : []; } catch (e) {}
  const P = s2.stueck && pieceObj(s2.stueck);
  if (secs.length) teile.push('Beschriftungen: ' + secs.map(x => `„${x.name}“ T. ${printedM(P, x.a)}–${printedM(P, x.b)}`).join(', '));
  if (s2.gehoert.length) teile.push('angehört: ' + s2.gehoert.map(r => r[0] === r[1] ? 'T. ' + r[0] : `T. ${r[0]}–${r[1]}`).join(', '));
  return { ok: score >= 1, score, note: (score >= 1 ? 'Erfüllt. ' : score > 0 ? 'Teilweise erfüllt. ' : 'Nicht erfüllt. ') + teile.join(' · ') };
};

// ---------- Stand schreiben ----------
function attachSnap() {
  const snap = IMX.snap; if (!snap || !state) return;
  if (task) { if (state.aufgaben[task.id] !== snap) state.aufgaben[task.id] = snap; }
  else if (state.frei !== snap) state.frei = snap;
}
function captureUI() {
  const snap = IMX.snap; if (!snap) return false;
  const vis = $$('.view.show')[0], vid = vis ? vis.id : 'library';
  const ans = { library: 'start', scoreView: 'stueck', bookView: 'start', studyView: 'quintenzirkel', readView: 'notenlesen', harmView: 'harmonien', ivView: 'intervalle' }[vid] || 'start';
  const ui = Object.assign({}, snap.ui, { cq: { pos: CQ.pos, minor: CQ.minor, alt: CQ.alt } });
  if (ans === 'stueck') { ui.sel = selRange ? [selRange.a, selRange.b] : null; ui.info = infoShown(); }
  const next = { ansicht: ans, stueck: ans === 'stueck' && imCur ? imCur : snap.stueck, ui };
  const before = JSON.stringify([snap.ansicht, snap.stueck, snap.ui]);
  if (before === JSON.stringify([next.ansicht, next.stueck, next.ui])) return false;
  Object.assign(snap, next); return true;
}
function imSchedule() {
  if (readonly || imQuiet || !imReady) return;
  clearTimeout(imSaveT);
  imSaveT = setTimeout(() => {
    if (readonly || imQuiet || !state) return;
    const ui = captureUI();
    if (imDirty || ui) { attachSnap(); state.aktiv = task ? task.id : null; imDirty = false; speichern(); }
    pruefe();
  }, 180);
}
IMX.changed = () => { if (readonly || imQuiet) return; imDirty = true; imSchedule(); };
function emit(name) {
  if (readonly || imQuiet || !IMX.snap || !state) return;
  const z = IMX.snap.zaehler = IMX.snap.zaehler || {}; z[name] = (z[name] || 0) + 1;
  imDirty = true; if (!exam) ereignis(name); imSchedule();
}

// ---------- Andockpunkte der App ----------
HOOK.view = () => imSchedule();
HOOK.sel = () => imSchedule();
HOOK.cq = () => imSchedule();
HOOK.piece = id => { imCur = id; imSchedule(); };
HOOK.key = () => { emit('tonart-gewaehlt'); };
HOOK.prog = () => emit('verbindung-gespielt');
HOOK.explain = (i, silent) => { if (!silent) emit('akkord-erklaert'); };
HOOK.label = sec => { if (sec && sec.src === 'eigen') emit('beschriftung-gesetzt'); };
HOOK.played = (from, end) => {
  if (imQuiet || readonly || !model) return;
  const a = mOf(from), b = mOf(end - 1e-3), P = piece;
  if (end - from < (mStart(a + 1) - mStart(a)) * 0.98) return;
  const snap = IMX.snap; if (!snap) return;
  const r = [printedM(P, a), printedM(P, b)];
  snap.gehoert = (snap.gehoert || []).filter(x => !(x[0] === r[0] && x[1] === r[1])).concat([r]).slice(-30);
  emit('abschnitt-gehoert');
  if (from <= (piece.pickup ? MEASURE - piece.pickup : 0) + 1e-6 && end >= TOTAL - 1) emit('stueck-gehoert');
};
HOOK.answer = (kind, ok) => {
  if (readonly || imQuiet || !state) return;
  state.stat = state.stat || { ok: 0, bad: 0 }; state.stat[ok ? 'ok' : 'bad']++;
  if (IMX.snap) IMX.snap.antworten = (IMX.snap.antworten || 0) + 1;
  if (ok) emit({ note: 'note-richtig', harm: 'harmonie-richtig', iv: 'intervall-richtig' }[kind]);
  imStreak[kind] = ok ? imStreak[kind] + 1 : 0;
  if (ok && imStreak[kind] % 10 === 0) emit('serie-zehn');
  imDirty = true; imSchedule();
};

// ---------- Stand anzeigen ----------
function resetObj(obj, def, key) {
  Object.keys(obj).forEach(k => delete obj[k]); Object.assign(obj, JSON.parse(JSON.stringify(def)));
  try { const v = JSON.parse(STORE.get(key) || '{}'); Object.keys(v).forEach(k => { obj[k] = (v[k] && typeof v[k] === 'object' && !Array.isArray(v[k]) && obj[k] && typeof obj[k] === 'object') ? Object.assign(obj[k], v[k]) : v[k]; }); } catch (e) {}
}
function loadGlobals(snap) {
  Object.keys(S).forEach(k => delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(DEFAULTS)));
  try { Object.assign(S, JSON.parse(STORE.get('bach.settings') || '{}')); } catch (e) {}
  setHarmRhythm(S.hr);
  resetObj(RD, IM_DEF.RD, 'bach.read'); resetObj(HB, IM_DEF.HB, 'bach.hb'); resetObj(IV, IM_DEF.IV, 'im.iv');
  const q = snap.ui && snap.ui.cq; CQ.pos = q && q.pos >= 0 && q.pos < 12 ? q.pos : 0; CQ.minor = !!(q && q.minor); CQ.alt = !!(q && q.alt);
  hbTask = null; ivTask = null; rdRun = null; clearInterval(rdStart.t);
  try { tempo.value = S.tempoPct; showTempo(); syncPanel(); } catch (e) {}
  syncCfgPanels();
}
// Einstellungen der Übungen: standardmäßig eingeklappt; der Lernpfad kann sie öffnen oder ganz ausblenden
function syncCfgPanels() {
  const mode = S.optionen || 'eingeklappt';
  $$('.studycfg').forEach(d => { d.open = mode === 'offen'; d.style.display = mode === 'aus' ? 'none' : ''; });
}
syncCfgPanels();
async function navigate(snap) {
  stopPlayback(true); clearSelection(); hideCards();
  const a = snap.ansicht;
  renderHome(snap);
  if (a === 'stueck' && snap.stueck && pieceObj(snap.stueck)) {
    await openPiece(snap.stueck);
    const sel = snap.ui && snap.ui.sel;
    if (sel && model && sel[0] >= 1 && sel[1] <= model.measures && sel[0] <= sel[1]) {
      selRange = { a: sel[0], b: sel[1] }; selNote = null; playhead = mStart(sel[0]);
      markSelection(); updateCursor();
      if (snap.ui.info !== false) showRangeInfo();
      const m = layout && layout.measures[sel[0]]; if (m) $('#scroller').scrollTop = Math.max(1, m.t + $('#page').offsetTop - 120);
    }
  } else if (a === 'quintenzirkel') { show('studyView'); renderCircle(); renderCircleDetail(); }
  else if (a === 'notenlesen') openRead();
  else if (a === 'harmonien') openHarm();
  else if (a === 'intervalle') openIv();
  else show('library');
}
function pickSnap() {
  if (task) return validSnap(state.aufgaben[task.id]) ? state.aufgaben[task.id] : null;
  if (readonly && state.aktiv && validSnap(state.aufgaben[state.aktiv])) return state.aufgaben[state.aktiv];
  return validSnap(state.frei) ? state.frei : null;
}
async function runShow() {
  if (!state || !validState(state)) state = neuerStand();
  imQuiet++;
  try {
    clearTimeout(imSaveT); imDirty = false;
    document.body.classList.toggle('ro', !!readonly);
    rebuildCatalog();
    let snap = pickSnap(), fresh = false;
    if (!snap && task) { snap = await snapFromVorlage(task.vorlage); fresh = true; }
    snap = snap || blankSnap();
    ['zaehler', 'ui'].forEach(k => { if (!snap[k] || typeof snap[k] !== 'object') snap[k] = {}; });
    if (!Array.isArray(snap.gehoert)) snap.gehoert = [];
    IMX.snap = snap; imCur = snap.stueck;
    loadGlobals(snap);
    await navigate(snap);
    if (snap.fehler) { toast(snap.fehler, 5000); }
    if (fresh && !readonly) { attachSnap(); state.aktiv = task.id; speichern(); }
  } catch (e) { console.warn('Inspector Music:', e); }
  finally { imQuiet--; }
}
IM.zeigeStand = () => { if (!imReady) return; imChain = imChain.then(runShow); return imChain; };
IM.ladeVorlage = () => IM.zeigeStand();
IM.zusammenfassung = () => {
  if (exam) { const n = state && state.aufgaben ? Object.values(state.aufgaben).reduce((x, v) => x + ((v && v.antworten) || 0), 0) : 0;
    return { pct: 0, text: n ? `${n} Antworten gegeben` : 'In Bearbeitung' }; }   // Prüfung: keine Rückmeldung richtig/falsch
  const st = (state && state.stat) || { ok: 0, bad: 0 }, all = (st.ok || 0) + (st.bad || 0);
  const solved = state && state.aufgaben ? Object.values(state.aufgaben).filter(s => s && s.geloest).length : 0;
  return { pct: all ? Math.round(100 * st.ok / all) : 0,
    text: (all ? `${st.ok} von ${all} Antworten richtig` : 'Noch keine Übungsantworten') + (solved ? ` · ${solved} ${solved === 1 ? 'Aufgabe' : 'Aufgaben'} gelöst` : '') };
};

// ---------- Startseite, Neu beginnen ----------
function renderHome(snap) {
  const list = catalog.filter(c => pieceObj(c.id));
  $('#shelf').innerHTML = list.map(c => `
    <button class="book linen" style="--c:${c.id === (snap && snap.stueck) ? '#5b2626' : '#2f4a3a'}" data-piece="${esc(c.id)}">
      <div class="frame"><div class="orn">❦</div><div class="t">${esc(c.title || 'Stück')}</div><div class="s">${[c.composer, c.bwv ? 'BWV ' + c.bwv : '', c.keyName].filter(Boolean).map(esc).join('<br>')}</div><div class="orn">·</div></div>
      <div class="ribbon"></div></button>`).join('');
  const sb = $('#imHomeMsg'); if (sb) sb.textContent = snap && snap.fehler ? snap.fehler : '';
}
$('#shelf').addEventListener('click', e => { const b = e.target.closest('[data-piece]'); if (b && !readonly) { e.stopPropagation(); openPiece(b.dataset.piece); } }, true);
DESKS.push({ id: 'iv', t: 'Intervalle', s: 'hören, lesen und bauen', active: true,
  ic: '<path d="M4 14h36M4 20h36M4 26h36M4 32h36M4 38h36"/><ellipse cx="14" cy="35" rx="4" ry="3" fill="#6b5843"/><ellipse cx="30" cy="23" rx="4" ry="3" fill="#6b5843"/><path d="M14 30c4-9 10-12 16-12" stroke-dasharray="2 2"/>' });
DESKS.find(d => d.id === 'harm').s = 'Stufen und Funktionen in den geladenen Stücken';
$('#desks').innerHTML = DESKS.map(d => `<button class="desk" data-d="${d.id}"><svg viewBox="0 0 44 44">${d.ic}</svg><b>${d.t}</b><span>${d.s}</span></button>`).join('');
$('#desks').addEventListener('click', e => { const b = e.target.closest('.desk'); if (b && b.dataset.d === 'iv') openIv(); });
$('#scoreBack').onclick = () => { stopPlayback(); show('library'); };
$('#ivBack').onclick = () => show('library');
['#studyBack', '#readBack', '#harmBack', '#ivBack'].forEach(s => { const b = $(s); if (b) b.textContent = '‹ Start'; });
$('#practiceBtn').title = 'Beschriftungen';
$('#practiceBtn').innerHTML = '<svg class="tbi" viewBox="0 0 24 24"><path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.2 1.2 0 0 1 0 1.7l-6.9 6.9a1.2 1.2 0 0 1-1.7 0z"/><circle cx="8" cy="8" r="1.6"/></svg>';
keepOffEdges($('#ivScroll'));
// Vollbild-Knöpfe werden zu „Neu beginnen“ (Vollbild steuert der Player)
$$('.fsBtn').forEach(b => { const n = b.cloneNode(false); n.className = 'tb imReset'; n.title = 'Neu beginnen'; n.textContent = '↺'; b.replaceWith(n); });
document.addEventListener('click', e => { const b = e.target.closest('.imReset'); if (!b || readonly) return; $('#imDlg').classList.add('show'); });
$('#imDlgNo').onclick = () => $('#imDlg').classList.remove('show');
$('#imDlgYes').onclick = () => {
  $('#imDlg').classList.remove('show'); if (readonly || !state) return;
  if (task) delete state.aufgaben[task.id];
  else { state.frei = null; state.stat = { ok: 0, bad: 0 }; }
  Object.keys(imStreak).forEach(k => imStreak[k] = 0);
  IMX.snap = null; speichern(); IM.zeigeStand();
};
// Eingaben im Nur-ansehen-Modus abfangen (zusätzlich zur CSS-Sperre)
['pointerdown', 'pointermove', 'pointerup', 'click', 'input', 'change', 'keydown'].forEach(t => document.addEventListener(t, e => {
  if (!readonly) return;
  e.stopPropagation();                                   // Scrollen bleibt möglich (kein preventDefault bei Zeiger-Ereignissen)
  if (!/^pointer/.test(t)) e.preventDefault();
}, true));

$('.libhead h1').textContent = 'Inspector Music'; $('.libhead p').textContent = 'Noten · Harmonik · Gehör';
{ const hm = document.createElement('div'); hm.id = 'imHomeMsg'; $('.libhead').after(hm); }
// ---------- Start ----------
imReady = true;
if (loaded) IM.zeigeStand();
else setTimeout(() => { if (!loaded && !state) { state = neuerStand(); IM.zeigeStand(); } }, 1500);   // ohne Player (Vorschau)
window.__im = { iv: () => ivTask && ivTask.code, hb: () => hbTask && hbTask.bt && hbLabel(hbTask.bt.chord), snap: () => IMX.snap, dbg: () => ({ playing, ctx: audio.ctx && audio.ctx.state, now: audio.ctx && audio.ctx.currentTime, pl: pl && { from: pl.from, end: pl.end, t0Tick: pl.t0Tick, t0Time: pl.t0Time }, spt: spt(), TOTAL, MEASURE }) };   // für Tests
