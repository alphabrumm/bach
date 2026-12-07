# Wandelt die MusicXML-Quellen des zweiten Regals (tools/mx/*.musicxml) mit dem App-eigenen Parser
# (tools/lily.js + src/musicxml.js) im Browser in das Stückformat um: tools/mx/<id>.json
import asyncio, json, os, sys
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MX = os.path.join(ROOT, 'tools', 'mx')
async def main():
    ids = sys.argv[1:] or [f[:-9] for f in sorted(os.listdir(MX)) if f.endswith('.musicxml')]
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.set_content('<html><body></body></html>')
        await pg.add_script_tag(path=os.path.join(ROOT, 'tools', 'lily.js'))
        await pg.add_script_tag(path=os.path.join(ROOT, 'src', 'musicxml.js'))
        for pid in ids:
            xml = open(os.path.join(MX, pid + '.musicxml'), encoding='utf-8').read()
            r = await pg.evaluate("x => { try { const r = MX.parse(x, {}); return { piece: r.piece, problems: r.problems, title: r.title, composer: r.composer, modeGiven: r.modeGiven }; } catch (e) { return { error: e.message }; } }", xml)
            if 'error' in r: print(pid, 'FEHLER', r['error']); continue
            json.dump(r, open(os.path.join(MX, pid + '.json'), 'w'))
            pc = r['piece']; n = sum(1 for e in pc['events'] if e['y'] == 'n')
            print(f"{pid:15} {pc['time']['num']}/{pc['time']['den']:<3} T{pc['measures']:<4} V{len(pc['voices']):<3} N{n:<6} Probl {len(r['problems'])} {'; '.join(r['problems'][:2])[:120]}")
        await b.close()
asyncio.run(main())
