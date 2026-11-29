// ----- Inspector Music: Datenzugriff ohne Netz und ohne Browser-Speicher -----
// Alles Gespeicherte liegt im Stand des Players („state“, siehe probe.js); Noten, Klänge und Schrift stecken in dieser Datei.
const PROBE = true;
const IMX = { snap: null, mem: {}, changed: () => {}, catalog: () => [], piece: () => Promise.reject(new Error('Noten fehlen')) };
const IM_SKIP = new Set(['bach.last', 'bach.meta']);   // nur für die Web-App von Bedeutung
const imStore = () => (IMX.snap ? IMX.snap.store : IMX.mem);
const STORE = {
  get: k => { const st = imStore(); return Object.prototype.hasOwnProperty.call(st, k) ? st[k] : null; },
  set: (k, v) => {
    if (IM_SKIP.has(k) || readonly) return true;
    const st = imStore(); if (st[k] === v) return true;
    st[k] = v; IMX.changed(k); return true;
  },
  del: k => { if (readonly) return; const st = imStore(); if (k in st) { delete st[k]; IMX.changed(k); } },
  keys: () => Object.keys(imStore()),
};
const b64buf = b64 => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
const DATA = {
  catalog: () => Promise.resolve(IMX.catalog()),
  piece: id => IMX.piece(id),
  notes: id => Promise.resolve((window.IM_DATA.notes || {})[id] || null),
  sample: (base, file) => window.IM_DATA.samples[file] ? Promise.resolve(b64buf(window.IM_DATA.samples[file])) : Promise.reject(new Error('Klang fehlt')),
  ir: () => Promise.resolve(null),
};
const VEROVIO_SRC = [];
const srcLink = s => esc(s.t);   // Quellen nur als Text (keine Links aus der App heraus)
