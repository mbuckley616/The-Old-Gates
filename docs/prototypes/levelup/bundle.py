# python3 docs/prototypes/levelup/bundle.py OUTDIR (Session 769): one self-contained page per scene for a host that
# allows scripts only from a CDN (the claude.ai artifact). three.js comes from jsDelivr at the vendored version; the
# slice's own modules are inlined.
import re, sys, os, json
here = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1]; os.makedirs(out, exist_ok=True)
V = '0.170.0'
HEAD = '''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title><style>html,body{{margin:0;height:100%;background:#0d1014;overflow:hidden}}canvas{{display:block;width:100vw;height:100vh}}
#note{{position:fixed;left:12px;bottom:10px;color:#f3ead6;font:13px/1.4 system-ui,sans-serif;text-shadow:0 1px 2px #000}}#note a{{color:#f0c96a}}</style>
<script type="importmap">{{"imports":{{"three":"https://cdn.jsdelivr.net/npm/three@{V}/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@{V}/examples/jsm/"}}}}</script>
<script>window.MH_BIN = 'pack.wasm';</script></head><body><div id="note">{note} · <a href="./">all scenes</a></div><script type="module">
'''
def strip_common(src):
    src = re.sub(r"^export (const|function|let|async function)", r"\1", src, flags=re.M)
    return src
def scene(src):
    return re.sub(r"^import \{[^}]*\} from './(common|people).js';\n", '', src, flags=re.M)
_c = strip_common(open(os.path.join(here, 'common.js'), encoding='utf-8').read()); _p = strip_common(open(os.path.join(here, 'people.js'), encoding='utf-8').read())
# a top-level name people.js keeps to itself and common.js also declares (people.js's WIND from Session 1024 until 1095) is renamed in
# people.js's copy: the two modules share one scope here, and a module cannot both import a name and declare it, so none is shared
_top = lambda src: set(re.findall(r"^(?:const|let|var|function|async function|class) (\w+)", src, flags=re.M))
for _n in sorted(_top(_c) & _top(_p)): _p = re.sub(r"\b%s\b" % _n, 'P_' + _n, _p)
# people.js imports the helms (Session 1197); the host serves no relative module, so the bundle carried a dead `import ... from
# './helms.js'` into every page with people (22 of 23, found 20 Oct 2026). helms.js goes in as a closure ahead of people.js, and
# people.js's three names are renamed P_ so a page that also wraps helms.js (helmkit) does not meet them
def _helms_for_people(p):
    m = re.search(r"^import \{([^}]*)\} from './helms.js';\n", p, flags=re.M)
    if not m: return p
    hs = open(os.path.join(here, 'helms.js'), encoding='utf-8').read(); names = re.findall(r"^export (?:const|function) (\w+)", hs, flags=re.M)
    body = re.sub(r"^import .*;\n", '', strip_common(hs), flags=re.M); pairs = [x.strip().split(' as ') for x in m.group(1).split(',') if x.strip()]
    local = [pr[-1] for pr in pairs]
    for n in local: p = re.sub(r"\b%s\b" % n, 'P_' + n, p)
    m = re.search(r"^import \{([^}]*)\} from './helms.js';\n", p, flags=re.M)
    wrapped = 'const P_HELMS = (() => {\n' + body + '\nreturn { ' + ', '.join(names) + ' };\n})();\nconst { ' + ', '.join(pr[0] + ': P_' + pr[-1] for pr in pairs) + ' } = P_HELMS;\n'
    return p[:m.start()] + wrapped + p[m.end():]
_p = _helms_for_people(_p)
common = _c + '\n' + _p
imports_c = re.findall(r"^import .*;$", common, flags=re.M)
common_body = re.sub(r"^import .*;\n", '', common, flags=re.M)
# the world's corruption (concept, 20 Oct 2026): any number of the folder's kits, each as one closure in the order given, a kit's own
# imports of the kits before it read from their closures; then the page's imports from them
def kits(s, mods):
    done = {}
    def exports(src):
        names = [(n, n) for n in re.findall(r"^export (?:const|let|function|async function|class) (\w+)", src, flags=re.M)]
        for lst in re.findall(r"^export \{([^}]*)\};?$", src, flags=re.M): names += [(x.strip().split(' as ')[0], x.strip().split(' as ')[-1]) for x in lst.split(',') if x.strip()]
        return names
    def uses(src):
        out = []
        for names, mod in re.findall(r"^import \{([^}]*)\} from './(\w+)\.js';\n", src, flags=re.M):
            if mod in done: out.append('const { ' + ', '.join(': '.join(dict.fromkeys(x.strip().split(' as '))) for x in names.split(',') if x.strip()) + ' } = ' + done[mod] + ';')
        return out
    pre = []
    for mod in mods:
        src = open(os.path.join(here, mod + '.js'), encoding='utf-8').read(); ex = exports(src); tag = 'K_' + mod
        imps = [i for i in re.findall(r"^import .*;$", src, flags=re.M) if not re.search(r"from '\./", i)]
        body = re.sub(r"^export \{[^}]*\};?\n", '', strip_common(src), flags=re.M); body = re.sub(r"^import .*;\n", '', body, flags=re.M)
        pre.append('\n'.join(imps) + '\nconst ' + tag + ' = (() => {\n' + '\n'.join(uses(src)) + '\n' + body + '\nreturn { ' + ', '.join(o if o == n else o + ': ' + n for n, o in ex) + ' };\n})();')
        done[mod] = tag
    head = '\n'.join(pre) + '\n' + '\n'.join(uses(s)) + '\n'
    s = re.sub(r"^import \{[^}]*\} from './(%s)\.js';\n" % '|'.join(mods), '', s, flags=re.M)
    return head + s
# light indoors (concept, 26 Oct 2026): two kits importing the same name from one module (pieces.js and places.js both take
# mergeGeometries) met as a duplicate declaration; named imports are merged by module, each name once
def merge_imports(imps):
    named, other = {}, []
    for i in imps:
        m = re.match(r"^import \{([^}]*)\} from '([^']+)';$", i)
        if m: named.setdefault(m.group(2), []).extend(x.strip() for x in m.group(1).split(',') if x.strip())
        else: other.append(i)
    return list(dict.fromkeys(other)) + ['import { ' + ', '.join(dict.fromkeys(v)) + " } from '" + k + "';" for k, v in named.items()]
def build(name, title, note, srcfile, use_common, query=''):
    src = open(os.path.join(here, srcfile), encoding='utf-8').read()
    if use_common:
        s = scene(src)
        if "from './wrongness.js'" in s: s = kits(s, ['gatekit', 'creatures', 'wrongness'])
        if "from './singer.js'" in s: s = kits(s, ['pieces', 'ships', 'singer'])
        if "from './camp.js'" in s: s = kits(s, ['camp'])
        if "from './kids.js'" in s: s = kits(s, ['pieces', 'shrines', 'kids'])
        if "from './powers.js'" in s: s = kits(s, ['shrines', 'powers'])
        if "from './underworld.js'" in s: s = kits(s, ['shrines', 'underworld'])
        if "from './guildheads.js'" in s: s = kits(s, ['shrines', 'guildheads'])
        if "from './travellers.js'" in s: s = kits(s, ['shrines', 'creatures', 'travellers'])
        if "from './rivals.js'" in s: s = kits(s, ['shrines', 'creatures', 'rivals'])
        if "from './faith.js'" in s: s = kits(s, ['shrines', 'faith'])
        if "from './townsfolk.js'" in s: s = kits(s, ['shrines', 'creatures', 'faith', 'rivals', 'townsfolk'])
        if "from './families.js'" in s: s = kits(s, ['shrines', 'creatures', 'faith', 'rivals', 'families'])
        if "from './ports.js'" in s: s = kits(s, ['pieces', 'ships', 'ports'])
        if "from './strange2.js'" in s: s = kits(s, ['shrines', 'creatures', 'faith', 'strange', 'strange2'])
        if "from './strange.js'" in s: s = kits(s, ['shrines', 'faith', 'strange'])
        if "from './festivals.js'" in s: s = kits(s, ['pieces', 'shrines', 'creatures', 'festivals'])
        if "from './naves.js'" in s: s = kits(s, ['gatekit', 'gatecond', 'naves'])
        if "from './impacts.js'" in s: s = kits(s, ['gatekit', 'gatecond', 'bind', 'impacts'])
        if "from './telegraphs.js'" in s: s = kits(s, ['gatekit', 'gatecond', 'bind', 'telegraphs'])
        if "from './bind.js'" in s: s = kits(s, ['gatekit', 'gatecond', 'bind'])
        if "from './gatecond.js'" in s: s = kits(s, ['gatekit', 'gatecond'])
        if "from './vaults.js'" in s: s = kits(s, ['gatekit', 'pieces', 'props', 'vaults'])
        if "from './legendary.js'" in s: s = kits(s, ['legendary'])
        if "from './wagons.js'" in s: s = kits(s, ['creatures', 'wagons'])
        if "from './herbs.js'" in s: s = kits(s, ['herbs'])
        if "from './wonders.js'" in s: s = kits(s, ['gatekit', 'wonders'])
        if "from './spiritstag.js'" in s: s = kits(s, ['creatures', 'spiritstag'])
        if "from './veilwood.js'" in s: s = kits(s, ['gatekit', 'veilwood'])
        if "from './eldertree.js'" in s: s = kits(s, ['gatekit', 'eldertree'])
        if "from './fens.js'" in s: s = kits(s, ['gatekit', 'pieces', 'ships', 'places', 'fens'])
        if "from './bluffs.js'" in s: s = kits(s, ['gatekit', 'pieces', 'ships', 'places', 'bluffs'])
        if "from './ridge.js'" in s: s = kits(s, ['gatekit', 'ridge'])
        if "from './halls.js'" in s: s = kits(s, ['pieces', 'ships', 'places', 'rooms', 'light', 'halls'])
        if "from './light.js'" in s: s = kits(s, ['pieces', 'ships', 'places', 'rooms', 'light'])
        if "from './air.js'" in s: s = kits(s, ['gatekit', 'pieces', 'shrines', 'corruption', 'air'])
        if "from './weather.js'" in s: s = kits(s, ['gatekit', 'pieces', 'shrines', 'corruption', 'seasons', 'weather'])
        if "from './hours.js'" in s: s = kits(s, ['gatekit', 'pieces', 'shrines', 'corruption', 'hours'])
        if "from './seasons.js'" in s: s = kits(s, ['gatekit', 'pieces', 'shrines', 'corruption', 'seasons'])
        if "from './corruption.js'" in s: s = kits(s, ['gatekit', 'pieces', 'shrines', 'corruption'])
        if "from './pieces.js'" in s: s = kits(s, ['pieces'])
        if "from './creatures.js'" in s: s = kit(s)
        if "from './implements.js'" in s: s = implkit(s)
        if "from './helms.js'" in s: s = helmkit(s)
        if "from './shrines.js'" in s: s = shrinekit(s)
        if "from './musicians.js'" in s: s = musickit(s)
        imps = re.findall(r"^import .*;$", s, flags=re.M); body = re.sub(r"^import .*;\n", '', s, flags=re.M)
        allimps = merge_imports(imports_c + imps); code = '\n'.join(allimps) + '\n' + common_body + '\n' + body
    else: code = src
    if query: code = code.replace("new URLSearchParams(location.search)", f"new URLSearchParams(location.search || '{query}')")
    open(os.path.join(out, name), 'w', encoding='utf-8').write(HEAD.format(title=title, note=note, V=V) + code + '\n</script></body></html>\n')
# Session 772: the creature kit goes in as one closure, so its many small names cannot meet the slices' own
def kit(s):
    src = open(os.path.join(here, 'creatures.js'), encoding='utf-8').read()
    names = re.findall(r"^export (?:const|function) (\w+)", src, flags=re.M)
    imps = re.findall(r"^import .*;$", src, flags=re.M); body = re.sub(r"^import .*;\n", '', strip_common(src), flags=re.M)
    m = re.search(r"^import \{([^}]*)\} from './creatures.js';\n", s, flags=re.M)
    wrapped = '\n'.join(imps) + '\nconst CK = (() => {\n' + body + '\nreturn { ' + ', '.join(names) + ' };\n})();\nconst {' + m.group(1) + '} = CK;\n'
    return s[:m.start()] + wrapped + s[m.end():]
build('vista.html', 'The Gatelands vista', 'The hero vista. Drag to look.', 'main.js', False)
build('lane.html', 'A village lane', 'A village lane at eye level. Drag to look.', 'street.js', True)
build('gate.html', 'An old gate', 'An old gate, from the path: the outer arch is 100 m high. Drag to look.', 'gate.js', True, '?view=gate')
build('door.html', 'At the gate', 'At the door of an old gate: the slit is 24 m high. Drag to look.', 'gate.js', True, '?view=gate&cam=foot')
build('people.html', 'Markfolk from a genome', 'Markfolk from a genome (MakeHuman body, our wardrobe). Drag to look.', 'lineup.js', True)
build('hall.html', 'Inside a gate', 'Inside a gate: the vault is 50 m up. Drag to look.', 'gate.js', True, '?view=hall')
build('creatures.html', 'Creatures from parts', 'Creatures from parts: one kit of skeletons, one gait engine, at true size beside a 1.8 m figure. Drag to look.', 'bestiary.js', True)
build('creature.html', 'One creature', 'One creature walking: change the plan, the gait, the seed and the sliders.', 'bestiary.js', True, '?view=one&plan=ironwolf')
build('gatelands-pieces.html', 'Gatelands building pieces', 'The Gatelands’ buildings as pieces (F6): a town street running out to its cottages. ?mix=a|b|c, &cam=eye|high|cottage|town. Drag to look.', 'pieces-gatelands.js', True, '?view=street&mix=a')
build('gatelands-plans.html', 'Gatelands plans in a row', 'Six Gatelands plans at true size, a person at each door. Drag to look.', 'pieces-gatelands.js', True, '?view=line')
build('gatelands-kit.html', 'Gatelands pieces, one by one', 'The Gatelands pieces one by one beside a person. Drag to look.', 'pieces-gatelands.js', True, '?view=kit')
# the schools' implements (concept, 16 Oct 2026): implements.js goes in as one closure, as the creature kit does, its common.js
# import dropped (common.js is inlined already)
def implkit(s):
    src = open(os.path.join(here, 'implements.js'), encoding='utf-8').read()
    names = re.findall(r"^export (?:const|function) (\w+)", src, flags=re.M)
    imps = [i for i in re.findall(r"^import .*;$", src, flags=re.M) if "./common.js" not in i]; body = re.sub(r"^import .*;\n", '', strip_common(src), flags=re.M)
    m = re.search(r"^import \{([^}]*)\} from './implements.js';\n", s, flags=re.M)
    wrapped = '\n'.join(imps) + '\nconst IK = (() => {\n' + body + '\nreturn { ' + ', '.join(names) + ' };\n})();\nconst {' + m.group(1) + '} = IK;\n'
    return s[:m.start()] + wrapped + s[m.end():]
build('gates-six.html', 'The six great gates', 'The six schools’ great gates (F5): one skeleton, the outer arch 100 m high, dressed by school. ?school=tine|uisce|cloch|scath|solas|gaoth &cam=wide|far|foot|scale. Drag to look.', 'gates.js', True, '?school=tine&cam=wide')
build('implements-schools.html', 'The schools’ implements', 'The six schools’ magical implements (L7, OG-094): a staff, a hand piece, a focus and a tome each. &cam=wide|tine|uisce|cloch|scath|solas|gaoth. Drag to look.', 'implements-view.js', True, '?view=schools')
build('implements-islands.html', 'Staffs by island', 'The common staff in each island’s make, the school in its stone; each rack holds the six schools. Drag to look.', 'implements-view.js', True, '?view=islands')
build('implements-hand.html', 'Staffs in hand', 'A Gatelander, a Markman and an Aurennais with a staff in the fist. ?tier=island|school. Drag to look.', 'implements-view.js', True, '?view=hand&tier=school')
# the armour's helms by tier (concept, 17 Oct 2026): helms.js goes in as one closure, as implements.js does
def helmkit(s):
    src = open(os.path.join(here, 'helms.js'), encoding='utf-8').read()
    names = re.findall(r"^export (?:const|function) (\w+)", src, flags=re.M)
    imps = [i for i in re.findall(r"^import .*;$", src, flags=re.M) if "./common.js" not in i]; body = re.sub(r"^import .*;\n", '', strip_common(src), flags=re.M)
    m = re.search(r"^import \{([^}]*)\} from './helms.js';\n", s, flags=re.M)
    wrapped = '\n'.join(imps) + '\nconst HK = (() => {\n' + body + '\nreturn { ' + ', '.join(names) + ' };\n})();\nconst {' + m.group(1) + '} = HK;\n'
    return s[:m.start()] + wrapped + s[m.end():]
build('helms-line.html', 'Helms by tier', 'The heavy line’s ten helms, Wooden to Cosmic (L7, OG-052 and OG-019). ?set=a (one shape) | b (OG-052’s silhouettes) | c (b, visors shut), &cam=whole|far|heads|close. Drag to look.', 'helms-view.js', True, '?view=line&set=b')
build('helms-hoods.html', 'Hoods by tier', 'The robe line’s raised hoods, Mithril to Cosmic: circlets (?set=a) or antlers, horns, a crescent and a halo (?set=b). Drag to look.', 'helms-view.js', True, '?view=robes&set=b')
# the six gods' shrines by island (concept, 18 Oct 2026): shrines.js goes in as one closure, as helms.js does
def shrinekit(s):
    src = open(os.path.join(here, 'shrines.js'), encoding='utf-8').read()
    names = re.findall(r"^export (?:const|function) (\w+)", src, flags=re.M)
    imps = [i for i in re.findall(r"^import .*;$", src, flags=re.M) if "./common.js" not in i]; body = re.sub(r"^import .*;\n", '', strip_common(src), flags=re.M)
    m = re.search(r"^import \{([^}]*)\} from './shrines.js';\n", s, flags=re.M)
    wrapped = '\n'.join(imps) + '\nconst SK_ = (() => {\n' + body + '\nreturn { ' + ', '.join(names) + ' };\n})();\nconst {' + m.group(1) + '} = SK_;\n'
    return s[:m.start()] + wrapped + s[m.end():]
build('shrines-row.html', 'Shrines by island', 'The six gods’ niches and the Guest’s, the common form dressed by island (L9, OG-113). ?island=gatelands|mark|aurenne, &cam=wide|figures|guest|far, &time=dusk. Drag to look.', 'shrines-view.js', True, '?view=row&island=gatelands')
build('shrines-wayside.html', 'Wayside shrines', 'One god’s wayside shrine in the three islands’ dress, a person of each island beside it. &god=teallach|muir|speir|beithigh|cloch|fiodoir, &time=dusk. Drag to look.', 'shrines-view.js', True, '?view=three')
# the players by island (concept, 19 Oct 2026): musicians.js goes in as one closure (its H and V would meet common.js's), as shrines.js does
def musickit(s):
    src = open(os.path.join(here, 'musicians.js'), encoding='utf-8').read()
    names = re.findall(r"^export (?:const|function) (\w+)", src, flags=re.M)
    imps = re.findall(r"^import .*;$", src, flags=re.M); body = re.sub(r"^import .*;\n", '', strip_common(src), flags=re.M)
    m = re.search(r"^import \{([^}]*)\} from './musicians.js';\n", s, flags=re.M)
    wrapped = '\n'.join(imps) + '\nconst MU_ = (() => {\n' + body + '\nreturn { ' + ', '.join(names) + ' };\n})();\nconst {' + m.group(1) + '} = MU_;\n'
    return s[:m.start()] + wrapped + s[m.end():]
build('players-band.html', 'Players by island', 'Each island’s five players with OG-112’s instruments, held (L9). ?island=gatelands|mark|aurenne, &cam=wide|close|far|scale. Drag to look.', 'musicians-view.js', True, '?view=band&island=gatelands')
build('players-kit.html', 'The fifteen instruments', 'OG-112’s fifteen instruments at their true size, an island a row, the 1.8 m post beside them. &cam=wide|close. Drag to look.', 'musicians-view.js', True, '?view=kit')
# the HUD in the new look (concept, 15 Oct 2026): the slice's scene, then hud.js in place of its dynamic import, the
# approved kit's CSS, icons and fonts inlined (fonts from Google, the host allows no others)
def hud(name, title, note, scene_src, query, addon=None):
    css = open(os.path.join(here, '..', 'hud', 'kit.css'), encoding='utf-8').read() + open(os.path.join(here, 'hud.css'), encoding='utf-8').read()
    defs = open(os.path.join(here, '..', 'hud', 'defs.html'), encoding='utf-8').read()
    h = open(os.path.join(here, 'hud.js'), encoding='utf-8').read()
    h = re.sub(r"// HUD-SCENE .*?// HUD-SCENE-END\n", '', h, flags=re.S)
    h = h.replace('const DEFS = window.HUD_DEFS ||', 'const DEFS = ' + json.dumps(defs) + ' ||')
    s = scene(open(os.path.join(here, scene_src), encoding='utf-8').read())
    hs = scene(h); himps = re.findall(r"^import .*;$", hs, flags=re.M); hbody = re.sub(r"^import .*;\n", '', hs, flags=re.M)
    # hud.js's catch goes in before the scene renders; the rest after it, in a block of its own
    cut = hbody.index('const until'); pre, post = hbody[:cut], hbody[cut:]
    # an add-on page (notify.js) runs after hud.js's own code, in its block: its import of hud.js is cut, its imports joined to the rest
    if addon:
        a = re.sub(r"// (NOTIFY|SETTINGS)-HUD .*?// \1-HUD-END\n", '', open(os.path.join(here, addon), encoding='utf-8').read(), flags=re.S)
        a = scene(a); himps += re.findall(r"^import .*;$", a, flags=re.M); post += '\n' + re.sub(r"^import .*;\n", '', a, flags=re.M)
    src = '\n'.join(himps) + '\n' + pre + '\n' + s + '\n{\n' + post + '\n}\n'
    if "from './creatures.js'" in src: src = kit(src)
    if "from './pieces.js'" in src: src = kits(src, ['pieces'])
    imps = re.findall(r"^import .*;$", src, flags=re.M); body = re.sub(r"^import .*;\n", '', src, flags=re.M)
    code = '\n'.join(dict.fromkeys(imports_c + imps)) + '\n' + common_body + '\n' + body
    code = code.replace("new URLSearchParams(location.search)", f"new URLSearchParams(location.search || '{query}')")
    head = HEAD.format(title=title, note=note, V=V).replace('<style>', '<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap" rel="stylesheet"><style>' + css, 1)
    open(os.path.join(out, name), 'w', encoding='utf-8').write(head + code + '\n</script></body></html>\n')
hud('hud-lane.html', 'The HUD in the new look', 'The approved HUD over the new look, in a Gatelands lane. ?frame=metal|carved|bare. Drag to look.', 'street.js', '?scene=lane&frame=metal')
# notification cards (concept, 25 Nov 2026; OG-136): the five moments over the HUD, as ledger slips (A), a card (B), OG-136's card with a picture (C)
hud('notify-cards.html', 'Notification cards', 'Notification cards (OG-136): a level, a quest’s step, a place found, a skill rising, a word learned, over the approved HUD in a Gatelands lane. ?level=a|b|c (A ledger slips, B a card, C OG-136’s card with a picture) &kind=level|quest|place|skill|word &play=1. Drag to look.', 'street.js', '?scene=lane&frame=metal&level=b&play=1', addon='notify.js')
# the interface's settings (concept, 30 Nov 2026; OG-136): a fourth column on the game's sheet and each setting at work over the HUD
hud('interface-settings.html', 'Interface settings', 'The interface’s settings (OG-136): text size, high contrast, a hold for a crime, and the HUD in levels, on the game’s settings sheet and at work over the approved HUD in a Gatelands lane. ?level=a|b|c &view=sheet|play &hud=full|quiet|clear &text=100|125|150 &contrast=0|1 &hold=0|1|2. Drag to look.', 'street.js', '?scene=lane&frame=metal&level=b&view=play&hud=quiet&contrast=0&text=125', addon='settings.js')
hud('hud-hall.html', 'The HUD inside a gate', 'The approved HUD over the new look, a skeleton in a gate’s hall. ?frame=metal|carved|bare. Drag to look.', 'gate.js', '?scene=hall&view=hall&frame=metal')
# the character sheet's portrait (concept, 9 Nov 2026; OG-134): the approved Inventory page with your own body between the worn slots;
# the kit's CSS, icons and fonts inlined as hud()'s are, the bind kit (its sword and reach) and the sheet's in closures
def sheet_page(name, title, note, query):
    css = open(os.path.join(here, '..', 'hud', 'kit.css'), encoding='utf-8').read() + open(os.path.join(here, 'sheet.css'), encoding='utf-8').read()
    defs = open(os.path.join(here, '..', 'hud', 'defs.html'), encoding='utf-8').read()
    s = scene(open(os.path.join(here, 'sheet-view.js'), encoding='utf-8').read())
    s = s.replace('window.HUD_DEFS ||', json.dumps(defs) + ' ||').replace("window.SHEET_BG || 'pieces-gatelands-street-a.jpg'", "''")
    s = kits(s, ['bind', 'sheet'])
    imps = re.findall(r"^import .*;$", s, flags=re.M); body = re.sub(r"^import .*;\n", '', s, flags=re.M)
    code = '\n'.join(merge_imports(imports_c + imps)) + '\n' + common_body + '\n' + body
    code = code.replace("new URLSearchParams(location.search)", f"new URLSearchParams(location.search || '{query}')")
    head = HEAD.format(title=title, note=note, V=V).replace('<style>', '<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap" rel="stylesheet"><style>' + css, 1)
    open(os.path.join(out, name), 'w', encoding='utf-8').write(head + code + '\n</script></body></html>\n')
sheet_page('sheet-portrait.html', 'The character sheet’s portrait', 'The character sheet’s portrait (L, OG-134): your own body between the worn slots of the approved Inventory page. ?mode=a|b|c (A the slots alone, as approved; B your body inked into the paper; C your body lit in a bronze window), &kit=traveller|mail|plate. Drag the figure to turn it.', '?mode=b&kit=mail')
# the creator with the four peoples (concept, 28 Nov 2026; OG-050): the approved one sheet (#126 A) with the builder's body in the bronze
# window (#1363 C); the kit's CSS, icons and fonts inlined as sheet_page's are, the creator's kit in a closure
def creator_page(name, title, note, query):
    css = open(os.path.join(here, '..', 'hud', 'kit.css'), encoding='utf-8').read() + open(os.path.join(here, 'creator.css'), encoding='utf-8').read()
    defs = open(os.path.join(here, '..', 'hud', 'defs.html'), encoding='utf-8').read()
    s = scene(open(os.path.join(here, 'creator-view.js'), encoding='utf-8').read())
    s = s.replace('window.HUD_DEFS ||', json.dumps(defs) + ' ||').replace("window.SHEET_BG || 'pieces-gatelands-street-a.jpg'", "''")
    s = kits(s, ['creator'])
    imps = re.findall(r"^import .*;$", s, flags=re.M); body = re.sub(r"^import .*;\n", '', s, flags=re.M)
    code = '\n'.join(merge_imports(imports_c + imps)) + '\n' + common_body + '\n' + body
    code = code.replace("new URLSearchParams(location.search)", f"new URLSearchParams(location.search || '{query}')")
    head = HEAD.format(title=title, note=note, V=V).replace('<style>', '<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap" rel="stylesheet"><style>' + css, 1)
    open(os.path.join(out, name), 'w', encoding='utf-8').write(head + code + '\n</script></body></html>\n')
creator_page('creator-peoples.html', 'The creator’s peoples', 'The creator with the four peoples (L1, OG-050): the approved one sheet with your own body in the bronze window. ?level=a|b|c (A the sheet in words; B the peoples, the height and the build drawn; C OG-050 as drawn, strips of you), &who=aoife|aldric, &view=scale. Drag the figure to turn it.', '?level=b')
# the item card and the herbal card (concept, 26 Nov 2026; OG-136): the approved Inventory page, the pointer on a row, and what the bag
# says about it; the kit's CSS, icons and fonts inlined as sheet_page's are, the bind kit (its sword), the plant kit and the cards in closures
def cards_page(name, title, note, query):
    css = open(os.path.join(here, '..', 'hud', 'kit.css'), encoding='utf-8').read() + open(os.path.join(here, 'sheet.css'), encoding='utf-8').read()
    css += re.search(r"<style>(.*?)</style>", open(os.path.join(here, 'cards.html'), encoding='utf-8').read(), flags=re.S).group(1)
    defs = open(os.path.join(here, '..', 'hud', 'defs.html'), encoding='utf-8').read()
    s = scene(open(os.path.join(here, 'cards-view.js'), encoding='utf-8').read())
    s = s.replace('window.HUD_DEFS ||', json.dumps(defs) + ' ||').replace("window.SHEET_BG || 'pieces-gatelands-street-a.jpg'", "''")
    s = kits(s, ['bind', 'herbs', 'cards'])
    imps = re.findall(r"^import .*;$", s, flags=re.M); body = re.sub(r"^import .*;\n", '', s, flags=re.M)
    code = '\n'.join(merge_imports(imports_c + imps)) + '\n' + common_body + '\n' + body
    code = code.replace("new URLSearchParams(location.search)", f"new URLSearchParams(location.search || '{query}')")
    head = HEAD.format(title=title, note=note, V=V).replace('<style>', '<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap" rel="stylesheet"><style>' + css, 1)
    open(os.path.join(out, name), 'w', encoding='utf-8').write(head + code + '\n</script></body></html>\n')
cards_page('cards-bag.html', 'Item and herbal cards', 'The item card and the herbal card (L, OG-136): what the bag says about one thing. ?level=a|b|c (A the game’s tooltip as built; B a card in coloured ink; C OG-136 as drawn, with a picture), &kind=item|herb.', '?level=b&kind=item')
# the schools on cards (concept, 27 Nov 2026; OG-128): the Magic page composing a spell, as built (A), the school's card in coloured
# ink (B), and OG-128 as drawn with the spell shown working (C); the kit's CSS, icons and fonts inlined as cards_page's are
def schools_page(name, title, note, query):
    css = open(os.path.join(here, '..', 'hud', 'kit.css'), encoding='utf-8').read() + open(os.path.join(here, 'sheet.css'), encoding='utf-8').read()
    defs = open(os.path.join(here, '..', 'hud', 'defs.html'), encoding='utf-8').read()
    s = scene(open(os.path.join(here, 'schools-view.js'), encoding='utf-8').read())
    s = s.replace('window.HUD_DEFS ||', json.dumps(defs) + ' ||').replace("window.SHEET_BG || 'pieces-gatelands-street-a.jpg'", "''")
    s = kits(s, ['schools'])
    imps = re.findall(r"^import .*;$", s, flags=re.M); body = re.sub(r"^import .*;\n", '', s, flags=re.M)
    code = '\n'.join(merge_imports(imports_c + imps)) + '\n' + common_body + '\n' + body
    code = code.replace("new URLSearchParams(location.search)", f"new URLSearchParams(location.search || '{query}')")
    head = HEAD.format(title=title, note=note, V=V).replace('<style>', '<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap" rel="stylesheet"><style>' + css, 1)
    open(os.path.join(out, name), 'w', encoding='utf-8').write(head + code + '\n</script></body></html>\n')
schools_page('schools-magic.html', 'The schools on cards', 'The schools on cards (L11, OG-128): the Magic page composing a spell. ?level=a|b|c (A the page as built; B the school’s card in coloured ink; C OG-128 as drawn, the spell shown working), &spell=bridge|caor (Tonn and Sioc laid; Caor at three tiers), &view=seen (C’s pictures at full size).', '?level=c&spell=bridge')
build('corruption-field.html', 'The world corrupted', 'The world’s corruption, 0 to 6 (L12, OG-145; F12): one Gatelands lane as each great gate is torn. The slider and the cast switch are top left; ?level=0..6, &cast=none|sky|world, &cam=field|hill|scale. Drag to look.', 'corruption-view.js', True, '?level=3')
build('seasons-field.html', 'The seasons in the land', 'The seasons in the land (L12, OG-139; F3): one Gatelands lane through the year. The year, the rows (OG-139’s four seasons or OG-140’s green all year) and the snow are top left; ?season=spring|summer|autumn|winter, &rows=full|gentle, &snow=0..1, &cam=field|high|hedge|scale. Drag to look.', 'seasons-view.js', True, '?season=autumn')
build('hours-lane.html', 'The hours of the day', 'The hours, island by island (L12, OG-137; F3): one Gatelands lane through a summer day and night. The hour, the night (A readable, B by the moon’s phase, C by phase with a starlit floor) and the moon are top left; ?hour=dawn|sunrise|midday|golden|twilight|moonlit|deep, &night=readable|phase|floor, &moon=0..1, &cam=field|hill|scale|high. Drag to look.', 'hours-view.js', True, '?hour=twilight')
build('weather-lane.html', 'Weather that matters', 'Weather that matters (L12, OG-138; F3): one Gatelands lane through OG-138’s nine conditions, a rainbow and a gate storm. The weather, how far you see (A a veil, B as drawn, C by kind) and the season are top left; ?wx=clear|partly|overcast|rain|heavy|storm|snow|blizzard|fog|rainbow|gate, &sight=veil|drawn|kind, &cam=field|hill|scale|high. Drag to look.', 'weather-view.js', True, '?wx=rain')
build('air-islands.html', 'Each island’s air', 'Each island’s air (L12, OG-140; F3): one viewpoint an island at a summer mid-afternoon, its light, sky, haze, grade, land and trees as one row. The island and the air (A one air, B each its own, C its mark always on) are top left; ?island=gatelands|mark|aurenne, &air=one|own|marked, &cam=vista|scale|high. Drag to look.', 'air-view.js', True, '?island=mark')
build('light-rooms.html', 'Light indoors', 'Light indoors (L12, OG-141; F2 and F3): one rule lights three rooms from what each records, its openings, fires and lamps, at four hours. ?room=cottage|longhouse|home, &hour=morning|noon|golden|night, &mode=even|sources|eye (A the eye wide open, B the sources alone, C the sources and the eye half open), &view=room|scale, &hand=1. Drag to look.', 'light-view.js', True, '?room=cottage&hour=night&mode=eye')
build('light-halls.html', 'Lighting the halls', 'Lighting the halls (L12, OG-141; F2 and F3): the fixtures a hall carries by night, under the lights and the eye half open (C on #765). ?hall=guild|alehall|tavern|inn, &fix=own|torches|island (A the room’s own, B torches on every wall, C each island’s own: Gatelands candle sconces, the Mark’s torches, Aurenne’s lamp stands and wall lamps), &hour=night|golden|noon, &view=hall|scale|crowd. Drag to look.', 'halls-view.js', True, '?hall=guild&fix=island')
build('herbs-field.html', 'Herbs by island', 'Every herb’s look, by island (L8, OG-039): the game’s herbs and OG-039’s new ones at their true size on their island’s ground. ?view=atlas|field|scale|close, &island=gatelands|mark|aurenne, &mode=true|glow|lifted (A the plant alone, B today’s light and halo on every herb, C the plant 1.15 larger, its colour lifted, the grass short about it and a glint within 6 m), &herb=<key>. Drag to look.', 'herbs-view.js', True, '?view=field&island=gatelands&mode=lifted')
build('wonders-places.html', 'Strange places', 'Strange places (L5, OG-106): a wonder an island, each the mark a failing gate left on a place. ?kind=lough|skyfall|orrery (the Drowned Ring, the Skyfall Fields, the Broken Orrery), &mode=quiet|alive|hour (A the shape alone, B always awake, C awake from dusk to dawn), &hour=day|night, &cam=wide|near. Drag to look.', 'wonders-view.js', True, '?kind=lough&mode=hour&hour=night')
build('shattered-ridge.html', 'The Shattered Ridge', 'The Shattered Ridge (L5, OG-099): the home island\'s moor up to a ridge of broken stone, a track over its pass. ?mode=worn|split|drawn (A tors as weather leaves them, B split on one lean with one impossible element, C as drawn: spires to 42 m and a span over the pass), &cam=wide|track|gap|crest|far. Drag to look.', 'ridge-view.js', True, '?mode=split&cam=wide')
build('wildbloom-fens.html', 'The Wildbloom Fens', 'The Wildbloom Fens (L5, OG-099): a fen of the home island, channels and islets, flowers in the wet margins, a ruined tower house in the haze. ?mode=togher|boardwalk|drawn (A planks on the peat, B a boardwalk on posts with the flowers in drifts, C as drawn: the way forks and sinks, the art\'s flowers and mist), &cam=wide|way|flowers|scale|far|fork. Drag to look.', 'fens-view.js', True, '?mode=boardwalk&cam=wide')
build('veilwood.html', 'The Veilwood', 'The Veilwood (L5, OG-099): an old oak wood of the home island, a track past a lone broken arch to a roofless chapel in a dell. ?mode=old|wrong|drawn (A an old wood and nothing more; B one wrong thing and nothing lit: the trees round the chapel dead and leaning away from it, mist in the dell; C as drawn: dusk, dead trees all through, wisps and a lit window), &cam=wide|track|ruin|scale|far. Drag to look.', 'veilwood-view.js', True, '?mode=wrong&cam=wide')
build('eldertree-vale.html', 'The Eldertree Vale', 'The Eldertree Vale (L5, OG-099): an oak wood of the home island, a path through a mossy ruined arch to a standing stone in a glade. ?mode=old|elder|drawn (A an old wood, the kit\'s oaks; B the elders: ten veteran oaks at the oldest real size, moss on all, one riding the arch, shafts of sun; C as drawn: the elders beyond nature, a gold haze, shafts and motes), &cam=wide|arch|stone|scale. Drag to look.', 'eldertree-view.js', True, '?mode=elder&cam=wide')
build('stormcoast-bluffs.html', 'The Stormcoast Bluffs', 'The Stormcoast Bluffs (L5, OG-099; P10b\'s Coastal Cliffs): a Gatelands coast of jointed cliffs, a sea arch through a headland, stacks, a ruined tower house on the top and a cog wrecked in the cove. ?mode=game|bluffs|drawn (A the coast as the game lays it, cliffs about 18 m, two stacks, no arch; B the bluffs at a real coast\'s size, about 42 m, an arch 12 by 16 m, six stacks, white water; C as drawn, about 73 m, the arch 20 by 28 m, nine stacks, a heavy sea and gold air), &cam=wide|arch|scale|wreck|far. Drag to look.', 'bluffs-view.js', True, '?mode=bluffs&cam=wide')
build('spirit-stag.html', 'The spirit stag', 'The spirit stag (L12, Animals by the hour; OG-142, OG-040): the Crownstag seen rarely at night in a clearing of the Gatelands wood, a Gatelander at its edge. ?mode=pale|sheen|drawn (A a white hart, no light of its own; B a faint sheen under the fur and a few motes off the antlers; C as drawn, a stag of light that lights the ground), &cam=wide|close|scale|far. Drag to look.', 'spiritstag-view.js', True, '?mode=sheen&cam=wide')
build('legendary-arms.html', 'Legendary weapons', 'Legendary weapons by island (L7, OG-075): five an island, each its own shape, material and effect, beside a person of the island. ?view=rack|all|atlas|close|scale, &island=gatelands|mark|aurenne, &mode=still|always|rest (A the shapes alone, B the effect always at full, C a fifth of it at rest and full in the hand), &piece=<key>. Drag to look.', 'legendary-view.js', True, '?view=rack&island=gatelands&mode=rest')
build('wrongness-lane.html', 'Small wrongnesses', 'Small wrongnesses in a pleasant world (L5, OG-096): a Weaver door, a watcher and a carving beside one Gatelands lane. ?mode=plain|one|marked (A no impossible element, B one each and nothing lit, C the element and a faint light), &cam=wide|door|doorWide|watcher|watcherHigh|carving. Drag to look.', 'wrongness-view.js', True, '?mode=one&cam=wide')
build('wagons-roads.html', 'Wagons by island', 'Wagons and carts by island (L3, OG-046): three an island on one running gear, with their teams from the creature kit. ?view=road|close|side|front, &island=gatelands|mark|aurenne, &mode=one|own|snow (A one kit painted by island, B each island its own three, C B and the Mark on runners in snow), &piece=<key>. Drag to look.', 'wagons-view.js', True, '?view=road&island=gatelands&mode=own')
build('vaults-gate.html', 'What a gate keeps', 'What a gate keeps (L10, OG-123): a great gate’s vault under its turning rings and a lesser gate’s keep under its shaft of light. ?room=great|lesser, &mode=relics|hoard|left (A the gate’s own things, B the hoard as drawn, C the gate’s own and what the delvers left), &cam=door|dais|close|high|scale. Drag to look.', 'vaults-view.js', True, '?room=great&mode=left&cam=door')
build('gatecond-hall.html', 'A gate’s condition', 'A gate’s condition, seen (L10, OG-120): one nave of the gate kit steady, failing and catastrophic, its door, lift and ring chamber with it. ?cond=steady|failing|catastrophic, &mode=stones|drawn|school (A one light, B OG-120 as drawn, C the school’s colour holds and the light weakens), &cam=wide|high|door|scale|script, &school=<one of the six>. Drag to look.', 'gatecond-view.js', True, '?cond=failing&mode=school&cam=wide')
build('bind-hall.html', 'The bind', 'The bind (L7, OG-045 and OG-063): the beat after a perfect parry, posed on two people in a steady gate’s first bay. ?pose=deflect|bind|spell (A the blade beaten aside, B blades crossed high and both leaning in, C the bind with a spell cocked low behind), &cam=back|side|close|front|wide|scale, &school=<the spell’s school>. Drag to look.', 'bind-view.js', True, '?pose=spell&cam=back')
build('impacts-hall.html', 'Impact by surface', 'Impact by surface (L, “Melee, read clearly”; OG-127): what a blow throws off where it lands, posed at its contact in a steady gate’s first bay. ?surface=steel|wood|stone|flesh, &level=a|b|c (A quiet, true to size; B clear, a size up and lit; C loud, as drawn), &t=<seconds after contact>, &cam=close|back|side|scale. Drag to look.', 'impacts-view.js', True, '?surface=steel&level=b&cam=close')
build('telegraphs-hall.html', 'A foe’s tell', 'A foe’s tell (L11, “Foes and bosses”; OG-130): where the warning before a foe’s blow shows, at the top of its wind-up in a steady gate’s first bay. ?kind=light|heavy|slam (a cut, gold; an overhead, red; the war hammer’s 3 m ring), &level=a|b|c (A the body glows, today’s rule; B the weapon’s edge carries the colour and the ring is a line; C loud, as drawn), &k=<0 to 1, the glow’s share>, &cam=back|foe|wide|scale. Drag to look.', 'telegraphs-view.js', True, '?kind=heavy&level=b&cam=back')
build('naves-hall.html', 'The six schools’ halls', 'The six schools’ great halls, inside (L10, OG-119; F5): one nave of the gate kit dressed by each school. ?school=tine|uisce|cloch|scath|solas|gaoth, &level=colour|dressed|drawn (A the kit as built; B dressed: walls, aisles, air and light, the floor the same; C OG-119 as drawn: the floor changed and a set piece), &cam=wide|eye|high|aisle|up|scale. Drag to look.', 'naves-view.js', True, '?school=tine&level=dressed&cam=wide')
build('camp-fire.html', 'The campfire and the stump', 'The campfire and the stump (L8/L11, OG-132, OG-133; the survival sheet’s props, camp and rest’s fire): your fire and a felled tree’s stump on each island. ?island=gatelands|mark|aurenne, &mode=plain|ring|island (A the fire alone, B a ring of stones everywhere, C laid as each island lays it), &stage=lit|burning|embers|out, &hour=dusk|night|day, &cam=close|wide|scale|high, &what=fire|stumps. Drag to look.', 'camp-view.js', True)
build('kids-play.html', 'Children at play', 'Children at play, by island (L9, OG-116; L1’s children): each island’s children at its own games, the toys in metres. ?island=gatelands|mark|aurenne, &cam=wide|close|scale|high, &view=play|toys. Drag to look.', 'kids-view.js', True)
build('singing-ship.html', 'The singing ship', 'The singing ship in fog (Sea legends, L6, OG-049; the quest writer’s Sea Legends I): a Compact cog long at sea, her sails full on the wrong side of the wind, seen from your own deck in fog of 60 m. ?mode=close|lane|lit (A the fog holds, B a lane opens to her, C lit, as drawn), &cam=deck|near|scale|high, &plain. Drag to look.', 'singer-view.js', True)
build('festivals-green.html', 'The Gatelands’ festivals', 'The Gatelands’ three festivals on the green (L9, OG-107; the quest writer’s Festivals on the Calendar, I): the Greening’s pole and ribbons, Riverfair’s booths and the blessing at the water, the Night of the Lanterns. ?fest=greening|riverfair|lanterns, &level=a|b|c (A the custom alone, B the green dressed, C the town dressed), &cam=wide|close|scale|high. Drag to look.', 'festivals-view.js', True)
build('powers-costume.html', 'The powers’ costume', 'The powers’ costume (L1, OG-042): the dress and things of rank on the canon’s seven offices, a lord and an Elder of the Gatelands, a captain and a reeve of the Mark, a Prior and a Factor of the Compact, an elder of the Old Blood. ?level=a|b|c, &cam=wide|close|scale|high, &who=lord|elder|captain|reeve|prior|factor|oldblood, &turn=1. Drag to look.', 'powers-view.js', True)
build('underworld-five.html', 'The underworld', 'The underworld (L2, OG-006; the quest writer’s The Underworld): the five of the draft, Philo the fence, Uallach the broker, Brógán the black market, Eadburh Two-Purses and Siadhal the highwayman-pilgrim. ?level=a|b|c (A as townsfolk, B one tell each, C OG-006 as drawn), &cam=wide|close|face|scale|high, &who=philo|uallach|brogan|eadburh|siadhal, &turn=1. Drag to look.', 'underworld-view.js', True)
build('guild-heads.html', 'The guild heads', 'The guild heads (L2, OG-064): the Fighters’ Guildmaster and the Mages’ Archmage as a Gatelander, a Markman, an Aurennais and one of the Old Blood. ?level=a|b|c (A their people’s own, B the guild’s livery over their people, C OG-064 as drawn), &cam=wide|close|face|scale|high, &who=f_gl|f_mk|f_au|f_ob|m_gl|m_mk|m_au|m_ob, &turn=1. Drag to look.', 'guildheads-view.js', True)
build('travellers-five.html', 'The travellers', 'The travellers (L2, OG-051; the quest writer’s Travellers): Zahra al-Mahdi the navigator, Tidwulf called Tid and his wolf, Sister Elidan of the shrines, Cuimín the reader and Markos Serra the patron. ?level=a|b|c (A as townsfolk, B the sheet’s faces, C on the road), &cam=wide|close|face|scale|high, &who=zahra|tid|elidan|cuimin|markos, &turn=1. Drag to look.', 'travellers-view.js', True)
build('rivals-five.html', 'The rivals', 'The rivals (L2, OG-083; the quest writer’s Rivals): the five of the draft, Cynric Stonehand the guide, Lysandra Per-Akhet the patron, Alard de Drac the unmade knight, Ailill the seeker and Tadhg Ó Faoláin the scout with his wolf. ?level=a|b|c (A as the draft dresses them, B armed as the player is armed, C OG-083 as drawn), &cam=wide|close|face|scale|high, &who=cynric|lysandra|alard|ailill|tadhg, &turn=1. Drag to look.', 'rivals-view.js', True)
build('faith-five.html', 'Faith', 'Faith (L2, OG-091; the quest writer’s Faith): the five of the draft, Mother Amani the Lantern of Ash, Brother Alain of the Church, Sæwynn called Shevra the tide-reader, Father Calix the Smiling Lamb and the Veiled Child, before the Gatelands’ row of the six gods and the Guest’s niche. ?level=a|b|c (A by their calling only, B the draft’s faces, C OG-091 as drawn), &cam=wide|close|face|scale|high, &who=amani|alain|saewynn|calix|child, &turn=1, &time=dusk. Drag to look.', 'faith-view.js', True)
build('townsfolk-five.html', 'Townsfolk with names', 'Townsfolk with names (L2, OG-082): Mairead of the Salt and Lantern, Darragh the gravekeeper and mason, Iliana the shipwright, Brother Caelen the doubter and Lyra the herbalist and hunter. ?level=a|b|c (A the trade alone, B the sheet’s faces and tools, C in their place: the inn’s sign, the ringed stone, the hull on the stocks, the altar, a red deer), &cam=wide|close|face|scale|scene|high, &who=mairead|darragh|iliana|caelen|lyra, &turn=1. Drag to look.', 'townsfolk-view.js', True)
build('families-five.html', 'Families and feuds', 'Families and feuds (L2, OG-090; the quest writer’s Families and Feuds): the house Velleius, the Ironmeres and the Stannards, the house of Caelmont, the lines of Gleann an Bhróin and the Redmarsh, eleven in all. ?level=a|b|c (A by their people and station, B the draft’s faces and one sign of the house, C OG-090 as drawn: the banners, the furs, the knight, the stone and the punt), &cam=wide|kin|feud|close|face|hands|scale|high, &house=velleii|ironmere|stannard|caelmont|glen|redmarsh, &who=marcia|kallias|gifu|brand|leofric|wynn|clemence|amaury|muirgel|ciarnait|muireann, &turn=1. Drag to look.', 'families-view.js', True)
build('strange-three.html', 'The strange and the legendary', 'The strange and the legendary, I (L2, OG-054 and OG-071; the quest writer’s The Strange and the Legendary, I): Fiontán the pilgrim in the brass face, Bláthnat the Rooted One, the Veiled Merchant. ?level=a|b|c (A strange in the words alone, B the draft’s faces, C OG-054 as drawn: the construct, the green-grey woman grown into her tree, the impossible goods and the Painted Woman’s portrait), &cam=wide|close|face|scale|high, &who=fiontan|blathnat|veiled, &turn=1. Drag to look.', 'strange-view.js', True)
build('strange-four.html', 'The strange and the legendary, II', 'The strange and the legendary, II (L2, OG-071; the quest writer’s The Strange and the Legendary, II): Tomcán the fool and his raven, Nell Dammer and Stump, Ordwin the ferryman and his heron, Elias Nikandros the collector, on a Markish riverbank. ?level=a|b|c (Stump: A in the river, unseen; B half out at the bank; C on the bank, whole, six-legged), &cam=wide|stump|close|face|scale|high, &who=tomcan|nell|ord|elias, &turn=1. Drag to look.', 'strange2-view.js', True)
build('ports-five.html', 'Ports and their trades', 'Ports and their trades (L6, OG-093; the quest writer’s Ports and Their Trades): the harbourmaster, the chandler, the broker, the salvager and the Navigators’ Hall’s master on a Gatelands quay, and the free captains’ nailed penny at a black sail’s masthead. ?level=a|b|c (A as townsfolk, B the trade in hand, C the quay dressed), &cam=wide|close|face|scale|scene|high|penny, &who=harbour|chandler|broker|salvager|hall. Drag to look.', 'ports-view.js', True)
# the rare specimens and the field guide's plates (concept, 29 Nov 2026; OG-097): the guide open in the approved book (#116 A), the nine
# plates, and the specimens in their place at their hour; the books kit's CSS and defs inlined, the specimen kit in a closure
def specimens_page(name, title, note, query):
    css = open(os.path.join(here, '..', 'books', 'kit.css'), encoding='utf-8').read() + open(os.path.join(here, 'guide.css'), encoding='utf-8').read()
    defs = open(os.path.join(here, '..', 'books', 'defs.html'), encoding='utf-8').read()
    s = scene(open(os.path.join(here, 'specimens-view.js'), encoding='utf-8').read())
    s = s.replace('window.BOOK_DEFS ||', json.dumps(defs) + ' ||').replace("window.GUIDE_BG || '../books/backdrop-inn.png'", "''")
    s = kits(s, ['specimens'])
    imps = re.findall(r"^import .*;$", s, flags=re.M); body = re.sub(r"^import .*;\n", '', s, flags=re.M)
    code = '\n'.join(merge_imports(imports_c + imps)) + '\n' + common_body + '\n' + body
    code = code.replace("new URLSearchParams(location.search)", f"new URLSearchParams(location.search || '{query}')")
    head = HEAD.format(title=title, note=note, V=V).replace('<style>', '<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap" rel="stylesheet"><style>' + css, 1)
    open(os.path.join(out, name), 'w', encoding='utf-8').write(head + code + '\n</script></body></html>\n')
specimens_page('specimens-guide.html', 'Rare specimens', 'Rare specimens and the field guide (L8, OG-097): the nine, open and shut, and the guide’s plates. ?view=guide|plates|field|scale, &level=a|b|c (A the guide’s words as built; B a plate in ink and wash; C OG-097 as drawn, in colour in its place at its hour), &isle=gatelands|mark|aurenne, &all=1, &kind=<specimen>, &far=40.', '?view=guide&level=b')
# the three map scales (concept, 1 Dec 2026; OG-136's panel 2): the approved Map page with a world view, a region on paper and a local
# plan, as built (A), three scales on paper (B), and B with the world painted (C); the kit's CSS, icons and fonts inlined as cards_page's are
def maps_page(name, title, note, query):
    css = open(os.path.join(here, '..', 'hud', 'kit.css'), encoding='utf-8').read() + open(os.path.join(here, 'sheet.css'), encoding='utf-8').read() + open(os.path.join(here, 'maps.css'), encoding='utf-8').read()
    defs = open(os.path.join(here, '..', 'hud', 'defs.html'), encoding='utf-8').read()
    s = scene(open(os.path.join(here, 'maps-view.js'), encoding='utf-8').read())
    s = s.replace('window.HUD_DEFS ||', json.dumps(defs) + ' ||')
    s = kits(s, ['maps'])
    imps = re.findall(r"^import .*;$", s, flags=re.M); body = re.sub(r"^import .*;\n", '', s, flags=re.M)
    code = '\n'.join(merge_imports(imports_c + imps)) + '\n' + common_body + '\n' + body
    code = code.replace("new URLSearchParams(location.search)", f"new URLSearchParams(location.search || '{query}')")
    head = HEAD.format(title=title, note=note, V=V).replace('<style>', '<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap" rel="stylesheet"><style>' + css, 1)
    open(os.path.join(out, name), 'w', encoding='utf-8').write(head + code + '\n</script></body></html>\n')
maps_page('map-scales.html', 'The three map scales', 'The three map scales (L, OG-136): a world view, a region on paper, a local plan, on the approved Map page. ?level=a|b|c (A the map as built; B three scales on paper; C B with the world painted), &scale=world|region|local. Tab steps the scales.', '?level=c&scale=world')
print('ok')
