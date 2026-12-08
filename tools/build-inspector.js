// Baut Inspector Music (Probe-App): EINE HTML-Datei ohne Nachladen – inspector/app.html
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const R = p => fs.readFileSync(path.join(root, p), 'utf8');
const B64 = p => fs.readFileSync(path.join(root, p)).toString('base64');
const stripWeb = s => s.replace(/\/\*<web>\*\/[\s\S]*?\/\*<\/web>\*\//g, '');
// Verovio (Emscripten) enthält ungenutzte Lade-Pfade für Netz und Konsole. Die Partitur-Engine ist eingebettet;
// diese Pfade werden hart abgeschaltet, damit die App garantiert nichts nachlädt und keine Dialoge öffnet.
function offlineVerovio(js) {
  const n0 = js.length;
  // Bereitschaft merken (die App wartet sonst auf ein Signal, das schon vorbei ist, weil Verovio hier sofort startet)
  js = js.replace('initRuntime();Module["onRuntimeInitialized"]?.();', 'initRuntime();Module["calledRun"]=true;Module["onRuntimeInitialized"]?.();');
  js = js.replace(/await fetch\(url,\{credentials:"same-origin"\}\)/g, 'await Promise.reject(new Error("offline"))')
    .replace(/new XMLHttpRequest/g, 'new (function(){throw new Error("offline")})')
    .replace(/globalThis\.XMLHttpRequest/g, 'globalThis.__noXHR')
    .replace(/globalThis\.window\?\.prompt\)\{result=window\.prompt\("Input: "\)/g, 'false){result=null')
    // nur im eingebetteten WebAssembly als Zeichenkette (Option „linked“ für Schriften, hier ungenutzt): gleich lang ersetzen
    .replace(/https:\/\/www\.verovio\.org\/javascript\/%s\/data\/%s\.css/g, 'about://www.verovio.org/javascript/%s/data/%s.css');
  // WebAssembly komprimiert einbetten: Base64 eines gzip-Stroms, beim Start mit DecompressionStream entpackt (kein eval, kein Netz)
  const A = "function findWasmBinary(){return binaryDecode('", B = "')}function getBinarySync(file){return file}async function getWasmBinary(binaryFile){return getBinarySync(binaryFile)}";
  const i = js.indexOf(A), j = js.indexOf(B);
  if (i < 0 || j < 0) throw new Error('Verovio: Einbettung des WebAssembly-Moduls nicht gefunden');
  const lit = js.slice(i + A.length - 1, j + 1);                       // das Zeichenketten-Literal samt Anführungszeichen
  const bin = new Function('return ' + lit)();                        // nur hier beim Bauen (Node), nicht in der App
  const bytes = Buffer.alloc(bin.length); for (let k = 0; k < bin.length; k++) { const c = bin.charCodeAt(k); bytes[k] = ~c >> 8 & c; }
  if (bytes.slice(0, 4).toString('latin1') !== '\0asm') throw new Error('Verovio: WebAssembly-Daten unerwartet');
  VRV_GZ = require('zlib').gzipSync(bytes, { level: 9 }).toString('base64');
  console.log('  WebAssembly', (bytes.length / 1048576).toFixed(1), 'MB → gzip+Base64', (VRV_GZ.length / 1048576).toFixed(1), 'MB');
  js = js.slice(0, i) + "function findWasmBinary(){return 'eingebettet'}function getBinarySync(file){return file}async function getWasmBinary(binaryFile){" +
    "const b=atob(document.getElementById('vrv-wasm').textContent.trim()),u=new Uint8Array(b.length);for(let k=0;k<b.length;k++)u[k]=b.charCodeAt(k);" +
    "const s=new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));return new Uint8Array(await new Response(s).arrayBuffer())}" + js.slice(j + B.length);
  ['fetch(', 'XMLHttpRequest', 'prompt('].forEach(w => { if (js.includes(w)) console.log('  Verovio enthält noch', JSON.stringify(w)); });
  return js;
}
let VRV_GZ = '';
const safeScript = s => s.replace(/<\/script/gi, '<\\/script');

// Daten: Präludium C-Dur, Werkinfo, Flügel-Samples
const ids = ['bwv846p'];
const cat = JSON.parse(R('pieces/index.json')).filter(c => ids.includes(c.id));
cat.forEach(c => { if (c.id === 'bwv846p') Object.assign(c, { title: 'Präludium C-Dur', composer: 'Johann Sebastian Bach', voicesLabel: 'Wohltemperiertes Klavier I' }); });
const data = { catalog: cat, pieces: {}, notes: {}, samples: {} };
ids.forEach(id => { data.pieces[id] = JSON.parse(R('pieces/' + id + '.json')); if (fs.existsSync(path.join(root, 'pieces/notes/' + id + '.json'))) data.notes[id] = JSON.parse(R('pieces/notes/' + id + '.json')); });
fs.readdirSync(path.join(root, 'samples/salamander')).filter(f => f.endsWith('.mp3')).forEach(f => { data.samples[f] = B64('samples/salamander/' + f); });

// Analyse + App (ohne Web-Teile) + Studierplätze + Intervalle + Probe-Anbindung
const analysis = R('src/analysis.js').replace(/if \(typeof module[\s\S]*$/, '');
let app = R('src/app.js').replace('/*PRELUDE*/', () => R('src/probe-prelude.js'));
app = stripWeb(app).replace(/\}\)\(\);\s*$/, () => R('src/study.js') + '\n' + R('src/intervals.js') + '\n' + R('src/probe.js') + '\n})();\n');

let html = R('src/template.html');
html = html.replace('<title>Bach · Notenbücher</title>', '<title>Inspector Music</title>')
  .replace(/<link rel="(apple-touch-icon|icon|manifest)"[^>]*>\n?/g, '')
  .replace(/<meta name="apple-mobile-web-app[^>]*>\n?/g, '')
  .replace('url(fonts/EBGaramond.woff)', 'url(data:font/woff;base64,' + B64('fonts/EBGaramond.woff') + ')')
  .replace('url(fonts/EBGaramond-Italic.woff)', 'url(data:font/woff;base64,' + B64('fonts/EBGaramond-Italic.woff') + ')')
  .replace(/Notentexte: Mutopia Project \(Inventionen CC BY-SA 3\.0\) · Notensatz: Verovio · Flügel: Salamander Grand Piano von Alexander Holm \(CC-BY 3\.0\)/,
    'Präludium C-Dur: Mutopia Project (Tobias Erbsland), Public Domain · Notensatz: Verovio (LGPL) · Flügel: Salamander Grand Piano von Alexander Holm (CC BY 3.0) · Schrift: EB Garamond (OFL)')
  .replace('</style>', () => R('src/probe.css') + '\n</style>')
  .replace('<meta charset="utf-8">', () => '<meta charset="utf-8">\n' + R('src/probe-head.html'))
  .replace('<div id="toast"></div>', () => R('src/probe.html') + '\n<div id="toast"></div>');
const demo = R('src/inspector-demo.md');
const steck = require('./inspector-steckbrief.js')(demo);
const steckJSON = JSON.stringify(steck, null, 1).replace(/<\//g, '<\\/');
const scripts =
  '<script type="application/json" id="probe-app">\n' + steckJSON + '\n</script>\n' +
  (() => { const v = safeScript(offlineVerovio(R('lib/verovio-toolkit-wasm.js'))); return '<script type="application/octet-stream" id="vrv-wasm">' + VRV_GZ + '</script>\n<script>\n' + v + '\n</script>\n'; })() +
  '<script>\nwindow.IM_DATA = ' + JSON.stringify(data) + ';\n</script>\n' +
  '<script>\n(function () {\n' + safeScript(R('tools/lily.js')) + '\n})();\n' + safeScript(R('src/musicxml.js')) + '\n</script>\n' +
  '<script>\n' + safeScript(analysis) + '\n</script>\n<script>\n' + safeScript(app) + '\n</script>';
html = html.replace('<script>\n/*IMPORT*/\n</script>\n', '');
html = html.replace(/<script>\n\/\*ANALYSIS\*\/\n<\/script>\n<script>\n\/\*APP\*\/\n<\/script>/, () => scripts);
if (html.includes('/*APP*/')) throw new Error('Platzhalter nicht ersetzt');
fs.mkdirSync(path.join(root, 'inspector'), { recursive: true });
fs.writeFileSync(path.join(root, 'inspector/app.html'), html);
if (html.includes('Inventionen CC BY-SA')) console.log('  Hinweis: Quellenzeile nicht ersetzt');
console.log('inspector/app.html', (html.length / 1048576).toFixed(1), 'MB');
// Selbstprüfung (Regeln des probe-Checks)
const appCode = analysis + app + R('tools/lily.js') + R('src/musicxml.js') + R('src/probe-head.html');
const bad = ['fetch(', 'XMLHttpRequest', 'localStorage', 'sessionStorage', 'indexedDB', 'document.cookie', 'alert(', 'confirm(', 'prompt(', 'window.open', 'importScripts', 'new Worker', 'WebSocket', 'top.location', 'parent.location', 'target="_blank"'];
bad.forEach(w => { const c = appCode.split(w).length - 1, all = html.split(w).length - 1; if (all) console.log('  Hinweis:', JSON.stringify(w), 'eigener Code', c, '× / ganze Datei', all, '×'); });
const ext = html.match(/(?:src|href)\s*=\s*["']https?:[^"']*|url\(\s*["']?https?:[^)]*/gi); console.log('  externe Adressen in src/href/url():', ext ? ext.length : 0);
JSON.parse(steckJSON.replace(/<\\\//g, '</')); console.log('  Steckbrief: gültiges JSON,', steck.events.length, 'Ereignisse');
