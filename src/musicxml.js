// =====================================================================
//  MusicXML-Import (score-partwise, .musicxml/.xml und komprimiert .mxl)
//  Ergebnis: dasselbe kompakte Stückformat wie der LilyPond-Import (über LILY.finishPiece)
// =====================================================================
const MX = (() => {
  const TYPES = { maxima: 1, long: 1, breve: 1, whole: 1, half: 2, quarter: 4, eighth: 8, '16th': 16, '32nd': 32, '64th': 64, '128th': 64 };
  const SEMI = [0, 2, 4, 5, 7, 9, 11], STEPS = 'CDEFGAB';
  const ORN = { 'trill-mark': 'trill', mordent: 'mordent', 'inverted-mordent': 'prall', turn: 'turn', 'inverted-turn': 'turn', shake: 'trill' };
  const kids = (el, name) => el ? Array.from(el.children).filter(c => c.localName === name) : [];
  const kid = (el, name) => kids(el, name)[0] || null;
  const txt = (el, name, d) => { const k = kid(el, name); return k ? k.textContent.trim() : d; };
  const num = (el, name, d) => { const v = parseFloat(txt(el, name, '')); return isFinite(v) ? v : d; };

  function keyFrom(fifths, mode) {
    const minor = /minor|aeolian|dorian|phrygian/.test(mode || '');
    const majStep = ((4 * fifths) % 7 + 7) % 7, majPc = ((7 * fifths) % 12 + 12) % 12;
    const step = minor ? (majStep + 5) % 7 : majStep, pc = minor ? (majPc + 9) % 12 : majPc;
    let alter = ((pc - SEMI[step]) % 12 + 12) % 12; if (alter > 6) alter -= 12;
    return { fifths, mode: minor ? 'minor' : 'major', tonicStep: step, tonicAlter: alter };
  }
  function clefName(sign, line) {
    if (sign === 'F') return 'bass';
    if (sign === 'C') return { 1: 'soprano', 3: 'alto', 4: 'tenor' }[line] || 'alto';
    return 'treble';
  }
  function durOf(ticks, TPW) {
    for (const d of [1, 2, 4, 8, 16, 32, 64]) for (const dots of [0, 1, 2]) {
      let v = TPW / d, add = v; for (let k = 0; k < dots; k++) { add /= 2; v += add; }
      if (Math.abs(v - ticks) < 1e-6) return [d, dots];
    }
    return [4, 0];
  }

  // xml: Text einer MusicXML-Datei. Liefert { piece, problems, title, composer }
  function parse(xml, meta = {}) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('Die MusicXML-Datei ist kein gültiges XML.');
    const root = doc.documentElement;
    if (root.localName === 'score-timewise') throw new Error('MusicXML im Format „score-timewise“ wird nicht unterstützt – bitte als „partwise“ exportieren.');
    if (root.localName !== 'score-partwise') throw new Error('Keine MusicXML-Partitur gefunden.');
    const L = window.LILY, TPW = L.TPW, Q = TPW / 4; partStarts.length = 0;
    const parts = kids(root, 'part');
    if (!parts.length) throw new Error('Die Partitur enthält keine Stimmen.');
    const problems = [];
    const ctx = { events: [], clefs: [], repeats: [], barchecks: [], key: null, time: null, partial: 0, tupId: 0, chordId: 0 };
    const voiceIds = new Map(), voices = [];
    const vid = (pi, v, staff) => { const k = pi + ':' + v; if (!voiceIds.has(k)) { const id = String(voices.length + 1); voiceIds.set(k, id); voices.push({ id, staff }); } return voiceIds.get(k); };
    // Taktlängen: aus der ersten Stimme (alle Stimmen laufen parallel)
    const nMeasures = Math.max(...parts.map(p => kids(p, 'measure').length));
    const mLen = new Array(nMeasures).fill(0);
    let staffBase = 0, modeGiven = false, curTime = null; const meterAt = [];   // Taktwechsel (Takt, Taktart) aus der ersten Stimme
    parts.forEach((part, pi) => {
      const measures = kids(part, 'measure');
      let div = 1, staves = 1, start = 0;
      const last = {};         // letzte Note je Stimme (für Akkorde)
      const tup = {};          // laufende Triole je Stimme
      measures.forEach((me, mi) => {
        let cur = 0, maxT = 0;
        const mStart = pi > 0 && partStarts[mi] != null ? partStarts[mi] : start;
        for (const el of Array.from(me.children)) {
          const n = el.localName;
          if (n === 'attributes') {
            div = num(el, 'divisions', div);
            staves = Math.max(staves, num(el, 'staves', staves));
            const k = kid(el, 'key');
            if (k && !ctx.key) { ctx.key = keyFrom(num(k, 'fifths', 0), txt(k, 'mode', 'major')); modeGiven = !!kid(k, 'mode'); }
            const ti = kid(el, 'time');
            if (ti) { const t = { num: num(ti, 'beats', 4), den: num(ti, 'beat-type', 4) };
              if (!ctx.time) ctx.time = t;
              if (pi === 0 && (!curTime || t.num !== curTime.num || t.den !== curTime.den)) { if (curTime) meterAt.push({ m: mi + 1, num: t.num, den: t.den }); curTime = t; } }
            kids(el, 'clef').forEach(c => {
              const sn = +(c.getAttribute('number') || 1), name = clefName(txt(c, 'sign', 'G'), num(c, 'line', 2));
              ctx.clefs.push({ voice: '*', staff: staffBase + sn, t: mi === 0 && cur === 0 ? -1 : mStart + cur, clef: name });
            });
          } else if (n === 'backup') { cur -= num(el, 'duration', 0) / div * Q; if (cur < 0) cur = 0; }
          else if (n === 'forward') { cur += num(el, 'duration', 0) / div * Q; maxT = Math.max(maxT, cur); }
          else if (n === 'barline') {
            const r = kid(el, 'repeat');
            if (r && r.getAttribute('direction') === 'forward' && pi === 0) ctx.repeats.push({ from: mStart, to: null, voice: '1' });
            if (r && r.getAttribute('direction') === 'backward' && pi === 0) {
              const open = ctx.repeats.find(x => x.to == null);
              if (open) open.to = mStart + Math.max(maxT, cur); else ctx.repeats.push({ from: 0, to: mStart + Math.max(maxT, cur), voice: '1' });
            }
          } else if (n === 'note') {
            const isChord = !!kid(el, 'chord'), grace = kid(el, 'grace'), restEl = kid(el, 'rest');
            const vNum = txt(el, 'voice', '1'), sn = staffBase + num(el, 'staff', 1);
            const v = vid(pi, vNum, sn);
            const tm = kid(el, 'time-modification');
            let ticks = grace ? 0 : num(el, 'duration', 0) / div * Q;
            const type = txt(el, 'type', ''), dots = kids(el, 'dot').length;
            let dur = TYPES[type] ? [TYPES[type], dots] : null;
            const onset = isChord && last[v] ? last[v].onset : mStart + cur;
            const e = { type: 'note', voice: v, staff: sn, onset, ticks, dur: 4, dots: 0 };
            if (restEl) {
              if (el.getAttribute('print-object') === 'no') e.type = 'space';
              else { e.type = 'rest'; if (restEl.getAttribute('measure') === 'yes') { e.mrest = true; dur = [1, 0]; } }
            } else {
              const p = kid(el, 'pitch'), unp = kid(el, 'unpitched');
              const step = STEPS.indexOf(txt(p || unp, p ? 'step' : 'display-step', 'C')), oct = num(p || unp, p ? 'octave' : 'display-octave', 4), alter = Math.round(num(p, 'alter', 0));
              Object.assign(e, { step, oct, alter, midi: 12 * (oct + 1) + SEMI[step] + alter });
              const acc = kid(el, 'accidental'); if (acc && (acc.getAttribute('cautionary') === 'yes' || acc.getAttribute('parentheses') === 'yes')) e.cautionary = true;
              kids(el, 'tie').forEach(t => { if (t.getAttribute('type') === 'start') e.tieStart = true; if (t.getAttribute('type') === 'stop') e.tieEnd = true; });
              const nots = kids(el, 'notations');
              nots.forEach(nt => {
                kids(nt, 'tied').forEach(t => { if (t.getAttribute('type') === 'start') e.tieStart = true; if (t.getAttribute('type') === 'stop') e.tieEnd = true; });
                kids(nt, 'ornaments').forEach(o => Array.from(o.children).forEach(c => { if (ORN[c.localName] && !e.orn) e.orn = ORN[c.localName]; }));
                if (kid(nt, 'fermata') && !e.orn) e.orn = 'fermata';
              });
              if (grace) e.grace = grace.getAttribute('slash') === 'yes' ? 'unacc' : 'acc';
            }
            if (!dur) dur = durOf(tm ? ticks * num(tm, 'actual-notes', 1) / num(tm, 'normal-notes', 1) : ticks, TPW);
            e.dur = dur[0]; e.dots = dur[1];
            // Triolen & Co.
            if (tm && !grace) {
              const a = num(tm, 'actual-notes', 3), b = num(tm, 'normal-notes', 2);
              const starts = kids(el, 'notations').some(nt => kids(nt, 'tuplet').some(t => t.getAttribute('type') === 'start'));
              const stops = kids(el, 'notations').some(nt => kids(nt, 'tuplet').some(t => t.getAttribute('type') === 'stop'));
              if (!isChord && (starts || !tup[v] || tup[v].num !== a || tup[v].numbase !== b)) tup[v] = { id: 't' + (ctx.tupId++), num: a, numbase: b };
              e.tuplet = tup[v];
              if (stops && !isChord) tup[v] = null;
            } else if (!isChord && !grace) tup[v] = null;
            // Akkorde
            if (isChord && last[v] && !last[v].grace === !e.grace) {
              if (!last[v].chord) last[v].chord = 'c' + (ctx.chordId++);
              e.chord = last[v].chord; e.ticks = last[v].ticks; e.dur = last[v].dur; e.dots = last[v].dots; e.tuplet = last[v].tuplet;
            } else if (!grace) { cur += ticks; maxT = Math.max(maxT, cur); }
            if (e.type === 'note') last[v] = e; else delete last[v];
            ctx.events.push(e);
          }
        }
        maxT = Math.max(maxT, cur);
        if (pi === 0) mLen[mi] = maxT || (curTime ? TPW * curTime.num / curTime.den : TPW);
        // weitere Stimmen richten ihre Taktanfänge an der ersten Stimme aus
        start = mStart + (pi === 0 ? mLen[mi] : maxT);
      });
      if (pi === 0) { partStarts.length = 0; let s0 = 0; for (let i = 0; i < nMeasures; i++) { partStarts.push(s0); s0 += mLen[i]; } partStarts.push(s0); }
      staffBase += staves;
    });
    if (!ctx.key) ctx.key = keyFrom(0, 'major');
    if (!ctx.time) ctx.time = { num: 4, den: 4 };
    const MT = TPW * ctx.time.num / ctx.time.den;
    // Auftakt: erster Takt kürzer als die Taktart
    if (mLen[0] > 0 && mLen[0] < MT - 1e-6) ctx.partial = mLen[0];
    ctx.repeats = ctx.repeats.filter(r => r.to != null);
    // zweigeteilte Takte (Wiederholungszeichen mitten im Takt) wieder zusammenfügen, damit die Taktzahlen dem Druck entsprechen
    { const lenAt = i => { let t = ctx.time; meterAt.forEach(c => { if (c.m <= i + 1) t = c; }); return TPW * t.num / t.den; };
      const keep = [0]; let i = 0;
      while (i < nMeasures) {
        if (i > 0 && mLen[i] < lenAt(i) - 1e-6 && i + 1 < nMeasures && Math.abs(mLen[i] + mLen[i + 1] - lenAt(i)) < 1e-6 && !meterAt.some(c => c.m === i + 2)) {
          meterAt.forEach(c => { if (c.m > i + 1) c.m--; }); ctx.bars0Merged = (ctx.bars0Merged || 0) + 1; keep.push(partStarts[i + 2]); i += 2; continue; }
        keep.push(partStarts[i + 1]); i++;
      }
      ctx.bars = keep; }
    ctx.meterAt = meterAt;   // Taktraster wie in der Datei (auch Taktwechsel und unvollständige Takte)
    if (!voices.length) throw new Error('Die Partitur enthält keine Noten.');
    // Schlüssel ohne Stimmzuordnung: der ersten Stimme der Notenzeile zuordnen
    ctx.clefs.forEach(c => { const v = voices.find(x => x.staff === c.staff) || voices[0]; c.voice = v.id; });
    ctx.repeats.forEach(r => { r.voice = voices[0].id; });
    for (let s = 1; s <= staffBase; s++) if (!ctx.clefs.some(c => c.staff === s && c.t === -1)) ctx.clefs.push({ voice: voices[0].id, staff: s, t: -1, clef: s === staffBase && staffBase > 1 ? 'bass' : 'treble' });
    // Stimmen ohne Noten entfernen (z. B. nur Pausen in Stimme 2)
    const used = new Set(ctx.events.filter(e => e.type === 'note').map(e => e.voice));
    const keepV = voices.filter(v => used.has(v.id));
    ctx.events = ctx.events.filter(e => used.has(e.voice));
    const title = txt(kid(root, 'work'), 'work-title', '') || txt(root, 'movement-title', '');
    const cre = kids(kid(root, 'identification'), 'creator').find(c => c.getAttribute('type') === 'composer');
    const composer = cre ? cre.textContent.trim() : '';
    const res = L.finishPiece(ctx, keepV, staffBase, meta, {});
    return { piece: res.piece, problems: problems.concat(res.problems.filter(p => !/^Hinweis/.test(p))), title, composer, modeGiven };
  }
  const partStarts = [];

  // .mxl (ZIP): Datei der Partitur entpacken – ohne Bibliothek, mit DecompressionStream
  async function unzipMxl(bytes) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let eocd = -1; for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65600); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('Die .mxl-Datei ist beschädigt.');
    const cnt = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true);
    const files = {};
    for (let k = 0; k < cnt; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nlen));
      files[name] = { method, csize, off }; p += 46 + nlen + xlen + clen;
    }
    const read = async name => {
      const f = files[name]; if (!f) return null;
      const lnl = dv.getUint16(f.off + 26, true), lxl = dv.getUint16(f.off + 28, true), data = bytes.subarray(f.off + 30 + lnl + lxl, f.off + 30 + lnl + lxl + f.csize);
      if (f.method === 0) return new TextDecoder().decode(data);
      if (typeof DecompressionStream === 'undefined') throw new Error('Dieser Browser kann .mxl nicht entpacken – bitte unkomprimiertes MusicXML verwenden.');
      const s = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return await new Response(s).text();
    };
    let target = null;
    const cont = await read('META-INF/container.xml');
    if (cont) { const m = /full-path="([^"]+)"/.exec(cont); if (m) target = m[1]; }
    if (!target) target = Object.keys(files).find(n => !n.startsWith('META-INF') && /\.(xml|musicxml)$/i.test(n));
    const x = target && await read(target);
    if (!x) throw new Error('In der .mxl-Datei wurde keine Partitur gefunden.');
    return x;
  }
  // Text oder data:-URL → MusicXML-Text
  async function toText(src) {
    if (!/^data:/.test(src)) return src;
    const comma = src.indexOf(','), head = src.slice(5, comma), body = src.slice(comma + 1);
    let bytes;
    if (/;base64/.test(head)) { const bin = atob(body); bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); }
    else bytes = new TextEncoder().encode(decodeURIComponent(body));
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) return unzipMxl(bytes);
    return new TextDecoder().decode(bytes);
  }
  return { parse, toText, keyFrom };
})();
