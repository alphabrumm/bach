// =====================================================================
//  Studierplatz Intervalle: hören, lesen, bauen
// =====================================================================
const IVS = {
  r1: { s: 0, h: 0, n: 'reine Prime' }, k2: { s: 1, h: 1, n: 'kleine Sekunde' }, g2: { s: 1, h: 2, n: 'große Sekunde' },
  k3: { s: 2, h: 3, n: 'kleine Terz' }, g3: { s: 2, h: 4, n: 'große Terz' }, r4: { s: 3, h: 5, n: 'reine Quarte' },
  tt: { s: 3, h: 6, n: 'Tritonus' }, r5: { s: 4, h: 7, n: 'reine Quinte' }, k6: { s: 5, h: 8, n: 'kleine Sexte' },
  g6: { s: 5, h: 9, n: 'große Sexte' }, k7: { s: 6, h: 10, n: 'kleine Septime' }, g7: { s: 6, h: 11, n: 'große Septime' },
  r8: { s: 7, h: 12, n: 'reine Oktave' },
};
const IV_ORDER = Object.keys(IVS);
const IV = loadStore('im.iv', { cfg: { modus: 'hoeren', auswahl: ['k3', 'g3', 'r4', 'r5', 'r8'], richtung: 'auf', schluessel: 'G' }, stat: {}, total: { ok: 0, bad: 0 } });
let ivTask = null, ivKb = null, ivStreak = 0;
const IV_RANGE = { G: [30, 37], F: [18, 25] };   // diatonische Nummern des Grundtons (Oktave*7 + Stufe)
function ivPool() { const a = (IV.cfg.auswahl || []).filter(k => IVS[k]); return a.length >= 2 ? a : ['k3', 'g3', 'r5']; }
function ivGenerate() {
  const c = IV.cfg, pool = ivPool();
  for (let tries = 0; tries < 60; tries++) {
    const code = pick(pool), iv = IVS[code];
    const dir = c.richtung === 'gemischt' ? pick(['auf', 'ab', 'zusammen']) : c.richtung;
    const [lo, hi] = IV_RANGE[c.schluessel === 'F' ? 'F' : 'G'];
    // unterer Ton: diatonisch im System, Vorzeichen selten
    const dn = lo + Math.floor(Math.random() * (hi - lo + 1)), step = ((dn % 7) + 7) % 7;
    let alt = Math.random() < 0.18 ? pick([-1, 1]) : 0;
    if ((step === 2 || step === 6) && alt === 1) alt = 0; if ((step === 0 || step === 3) && alt === -1) alt = 0;
    const low = { dn, step, oct: Math.floor(dn / 7), alt }; low.midi = dnMidi(dn, alt);
    // Tritonus: übermäßige Quarte oder verminderte Quinte
    const steps = code === 'tt' ? pick([3, 4]) : iv.s;
    const hdn = dn + steps, hstep = ((hdn % 7) + 7) % 7, want = low.midi + iv.h, nat = dnMidi(hdn, 0), halt = want - nat;
    if (Math.abs(halt) > 1) continue;
    if ((hstep === 3 || hstep === 0) && halt === -1 || (hstep === 2 || hstep === 6) && halt === 1) continue;   // kein fes, ces, eis, his
    const high = { dn: hdn, step: hstep, oct: Math.floor(hdn / 7), alt: halt, midi: want };
    const first = dir === 'ab' ? high : low, second = dir === 'ab' ? low : high;
    return { code, dir, first, second, clef: c.schluessel === 'F' ? 'F' : 'G', modus: c.modus, at: performance.now() };
  }
  return null;
}
const ivNoteName = n => helmholtz({ step: n.step, alter: n.alt, oct: n.oct });
async function ivRender(showBoth) {
  const t = ivTask, box = $('#ivStaff'); if (!t) return;
  let tk; try { tk = await studyToolkit(); } catch (e) { box.innerHTML = '<div class="small">Notenbild nicht verfügbar.</div>'; return; }
  if (t !== ivTask) return;
  const ACC = { '-1': 'f', 0: 'n', 1: 's' };
  const nt = (n, extra = '') => `<note pname="${LETTERS[n.step]}" oct="${n.oct}"${n.alt ? ` accid="${ACC[n.alt]}"` : ''}${extra}/>`;
  let body;
  if (!showBoth) body = nt(t.first, ' dur="1"');
  else if (t.dir === 'zusammen') body = `<chord dur="1">${nt(t.first)}${nt(t.second)}</chord>`;
  else body = nt(t.first, ' dur="2"') + nt(t.second, ' dur="2"');
  const mei = MEI_HEAD + `<scoreDef key.sig="0" meter.count="${showBoth && t.dir !== 'zusammen' ? 2 : 1}" meter.unit="2" meter.form="invis"><staffGrp><staffDef n="1" lines="5" clef.shape="${t.clef}" clef.line="${t.clef === 'G' ? 2 : 4}"/></staffGrp></scoreDef><section>` +
    `<measure n="1" right="invis"><staff n="1"><layer n="1">${body}</layer></staff></measure>` + MEI_FOOT;
  tk.setOptions({ pageWidth: 900, pageHeight: 3000, adjustPageHeight: true, adjustPageWidth: true, scale: 70, header: 'none', footer: 'none', pageMarginLeft: 20, pageMarginRight: 20, pageMarginTop: 60, pageMarginBottom: 60, svgViewBox: true, smuflTextFont: 'embedded' });
  tk.loadData(mei); box.innerHTML = tk.renderToSVG(1);
}
function ivPlay(t = ivTask) {
  if (!t) return; audio.ensure(); const t0 = audio.now() + 0.05;
  if (t.dir === 'zusammen') { audio.note(t.first.midi, t0, 1.6, 0.6, 1); audio.note(t.second.midi, t0, 1.6, 0.6, 1); }
  else { audio.note(t.first.midi, t0, 0.9, 0.6, 1); audio.note(t.second.midi, t0 + 0.85, 1.1, 0.6, 1); }
}
const ivDirText = d => ({ auf: 'aufwärts', ab: 'abwärts', zusammen: 'zusammenklingend' }[d]);
function ivNext() {
  if (PROBE && IMX.fertig()) { ivTask = null; $('#ivOpts').innerHTML = ''; $('#ivAfter').innerHTML = ''; $('#ivKb').style.display = 'none'; $('#ivStaff').innerHTML = ''; $('#ivMsg').innerHTML = IMX.fertigText(); return; }
  ivTask = ivGenerate(); if (!ivTask) return;
  const t = ivTask, m = t.modus;
  $('#ivAfter').innerHTML = '';
  $('#ivOpts').innerHTML = ''; $('#ivKb').style.display = m === 'bauen' ? '' : 'none';
  if (m === 'hoeren') {
    $('#ivStaff').innerHTML = '<div class="ivear">♪</div>';
    $('#ivMsg').innerHTML = `Welches Intervall hörst du? <span class="small">(${ivDirText(t.dir)})</span> <button class="pill" data-iv="again">${IC.play}nochmal</button>`;
    ivOptions(); setTimeout(() => ivPlay(t), 250);
  } else if (m === 'lesen') {
    $('#ivMsg').innerHTML = 'Welches Intervall siehst du?';
    ivRender(true); ivOptions();
  } else {
    if (t.dir === 'zusammen') t.dir = 'auf';
    $('#ivMsg').innerHTML = `Baue eine <b>${IVS[t.code].n}</b> ${t.dir === 'ab' ? 'abwärts' : 'aufwärts'} vom Ton <b>${ivNoteName(t.first)}</b>. Tippe den zweiten Ton.`;
    ivRender(false); ivKb.clear('down', 'ok', 'bad', 'hint', 'lab'); ivKb.set(t.first.midi, 'hint'); ivKb.label(t.first.midi, germanStepName(t.first.step, t.first.alt));
  }
}
function ivOptions() {
  const pool = ivPool().slice().sort((a, b) => IV_ORDER.indexOf(a) - IV_ORDER.indexOf(b));
  $('#ivOpts').innerHTML = pool.map(k => `<button data-iv="ans" data-k="${k}">${IVS[k].n}</button>`).join('');
}
function ivResult(ok, given) {
  const t = ivTask; if (!t || t.done) return; t.done = true;
  const st = IV.stat[t.code] = IV.stat[t.code] || { ok: 0, bad: 0 }; st[ok ? 'ok' : 'bad']++; IV.total[ok ? 'ok' : 'bad']++;
  ivStreak = ok ? ivStreak + 1 : 0;
  saveStore('im.iv', IV); hook('answer', 'iv', ok);
  if (EXAM()) { $('#ivAfter').innerHTML = `<div style="margin:4px 0 8px">Antwort gespeichert.</div><div class="plays"><button data-iv="next" class="primary">Weiter</button></div>`; ivStats(); return; }
  const names = `${ivNoteName(t.first)} – ${ivNoteName(t.second)}`;
  $('#ivAfter').innerHTML = `<div class="${ok ? 'okc' : 'badc'}" style="font-size:19px">${ok ? 'Richtig!' : 'Nicht ganz – gesucht war: ' + IVS[t.code].n}</div>` +
    `<div style="margin:4px 0 8px">${names} · ${IVS[t.code].n}${given && !ok ? ` <span class="small">(deine Antwort: ${given})</span>` : ''}</div>` +
    `<div class="plays"><button data-iv="again">${IC.play}Anhören</button><button data-iv="next" class="primary">Weiter</button></div>`;
  if (t.modus !== 'lesen') ivRender(true);
  if (t.modus !== 'hoeren') ivPlay(t);
  ivStats();
}
function ivAnswer(btn) {
  const t = ivTask; if (!t || t.done) return;
  const ok = btn.dataset.k === t.code;
  $$('#ivOpts button').forEach(b => { b.disabled = true; if (!EXAM() && b.dataset.k === t.code) b.classList.add('ok'); });
  if (EXAM()) btn.classList.add('chosen'); else if (!ok) btn.classList.add('bad');
  ivResult(ok, IVS[btn.dataset.k].n);
}
function ivPress(m) {
  const t = ivTask; if (!t || t.done || t.modus !== 'bauen') return;
  audio.ensure(); audio.note(m, audio.now() + 0.01, 0.6, 0.55, 1);
  if (m === t.first.midi) return;
  const ok = m === t.second.midi;
  if (EXAM()) ivKb.set(m, 'down');
  else { ivKb.set(m, ok ? 'ok' : 'bad'); if (!ok) ivKb.set(t.second.midi, 'hint'); ivKb.label(t.second.midi, germanStepName(t.second.step, t.second.alt)); }
  let given = ''; if (!ok) { const d = Math.abs(m - t.first.midi); const k = IV_ORDER.find(x => IVS[x].h === d); given = k ? IVS[k].n : d + ' Halbtöne'; }
  ivResult(ok, given);
}
function ivStats() {
  if (EXAM()) { $('#ivStats').innerHTML = ''; return; }
  const tot = IV.total, all = tot.ok + tot.bad;
  const weak = Object.entries(IV.stat).filter(([, s]) => s.ok + s.bad >= 3).map(([k, s]) => ({ k, r: s.ok / (s.ok + s.bad) })).sort((a, b) => a.r - b.r).slice(0, 4);
  $('#ivStats').innerHTML = all ? `<div class="stat"><b>${tot.ok}</b><span>richtig</span></div><div class="stat"><b>${tot.bad}</b><span>Fehler</span></div><div class="stat"><b>${ivStreak}</b><span>Serie</span></div>` +
    (weak.length && weak[0].r < 1 ? `<div class="weak">Noch unsicher: ${weak.filter(w => w.r < 1).map(w => `<span>${IVS[w.k].n} <i>${Math.round(100 * w.r)} %</i></span>`).join('')}</div>` : '') : '';
}
function ivSetup() {
  const c = IV.cfg;
  const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-ivc="${k}:${v}" class="${String(c[k]) === String(v) ? 'act' : ''}">${l}</button>`).join('')}</div>`;
  $('#ivCfg').innerHTML =
    `<div class="opt"><span>Übung</span>${seg('modus', [['hoeren', 'Hören'], ['lesen', 'Lesen'], ['bauen', 'Bauen']])}</div>` +
    `<div class="opt"><span>Richtung</span>${seg('richtung', [['auf', 'aufwärts'], ['ab', 'abwärts'], ['zusammen', 'zusammen'], ['gemischt', 'gemischt']])}</div>` +
    `<div class="opt"><span>Schlüssel</span>${seg('schluessel', [['G', 'Violin'], ['F', 'Bass']])}</div>` +
    `<div class="opt" style="display:block"><span>Intervalle</span><div class="ivpick">${IV_ORDER.map(k => `<button data-ivp="${k}" class="${(c.auswahl || []).includes(k) ? 'act' : ''}">${IVS[k].n}</button>`).join('')}</div></div>`;
  const [lo, hi] = c.schluessel === 'F' ? [36, 64] : [55, 84];
  ivKb = makeKeyboard($('#ivKb'), lo, hi, ivPress);
}
$('#ivCfg').addEventListener('click', e => {
  const p = e.target.closest('[data-ivp]');
  if (p) { const k = p.dataset.ivp, a = new Set(IV.cfg.auswahl || []); if (a.has(k)) { if (a.size > 2) a.delete(k); } else a.add(k);
    IV.cfg.auswahl = IV_ORDER.filter(x => a.has(x)); saveStore('im.iv', IV); ivSetup(); ivNext(); return; }
  const b = e.target.closest('[data-ivc]'); if (!b) return;
  const [k, v] = b.dataset.ivc.split(':'); IV.cfg[k] = v; saveStore('im.iv', IV); ivSetup(); ivNext();
});
$('#ivStudy').addEventListener('click', e => {
  const b = e.target.closest('[data-iv]'); if (!b) return; const a = b.dataset.iv;
  if (a === 'ans') ivAnswer(b); else if (a === 'again') ivPlay(); else if (a === 'next') ivNext();
});
function openIv() { show('ivView'); ivSetup(); ivStats(); ivNext(); }
