// The creator with the four peoples (the concept artist, 28 Nov 2026; backlog L1; OG-050): the approved one sheet (Michael's A on #126)
// with the builder's body in the bronze window, three ways (creator.js's LEVELS). ?level=a|b|c, &who=aoife|aldric (a Gatelander woman,
// a duelist; a Markman man, a warrior), &view=scale (the four peoples, man and woman, beside a 1.8 m post). Drag the figure to turn it.
// Serve docs/prototypes/ (the kit's CSS, icons and fonts are read from ../hud and ../ui).
import * as THREE from 'three';
import { Q, STATS } from './common.js';
import { loadPack, statureOf, makePerson } from './people.js';
import { PEO, PEOPLE, TUNICS, BREECHES, BOOTS, STYLES, STYLES_DRAWN, BEARDS, BEARDS_DRAWN, BUILDS5, SIX, youGenome, rangeOf, portrait, picture, yearsOf, hex, INK, RUBRIC } from './creator.js';

const LEVEL = ['a', 'b', 'c'].includes(Q.get('level')) ? Q.get('level') : 'b', VIEW = Q.get('view') || 'sheet';
const DEFS = window.HUD_DEFS || await fetch('../hud/defs.html').then(r => r.text());
document.body.insertAdjacentHTML('afterbegin', DEFS);
const IC = { might: 'i-sword', fortitude: 'i-shield', finesse: 'i-dagger', swiftness: 'i-wind', resolve: 'i-star', intelligence: 'i-quill', charisma: 'i-person', fortune: 'i-coin',
  warrior: 'i-sword', sentinel: 'i-shield', duelist: 'i-rapier', scout: 'i-bow', monk: 'i-enso', scholar: 'i-book', diplomat: 'i-speech', vagrant: 'i-pack', sword: 'i-sword', club: 'i-club', dagger: 'i-dagger', staff: 'i-staff', bow: 'i-bow', greatclub: 'i-club' };
const ico = id => `<svg class="ico"><use href="#${IC[id] || id}"/></svg>`;
// the game's beginnings, weapons and gifts (92-creator.js and 12-character.js, as docs/prototypes/creator/current.json caught them; the bow and the great club as the picker shows them since S2752)
const ARCH = [['warrior', 'Warrior', 'A born fighter. Steel arms. Steady ground. You take a hit and stay standing.', ['might', 'fortitude', 'resolve'], { might: 3, fortitude: 3, resolve: 2 }],
  ['sentinel', 'Sentinel'], ['duelist', 'Duelist', 'Quick blade and sharper instincts. Footwork wins fights you didn’t think you could.', ['finesse', 'swiftness', 'might'], { finesse: 3, swiftness: 3, might: 2 }],
  ['scout', 'Scout'], ['monk', 'Monk'], ['scholar', 'Scholar'], ['diplomat', 'Diplomat'], ['vagrant', 'Vagrant']];
const WPN = [['sword', 'Sword', '5–9', 'slash', 0, 'Balanced edge. The honest first sword.'], ['club', 'Club', '6–10', 'blunt', 0, 'Slow swing, heavy hit. Good against bone and stone.'], ['dagger', 'Dagger', '4–7', 'pierce', 0],
  ['staff', 'Staff', '4–7', 'blunt', 0], ['bow', 'Bow', '5–6', 'pierce', 1], ['greatclub', 'Great Club', '4–6', 'blunt', 1, 'A heavy two-handed stick. Slow, brutal, single-target. Hold to commit a crushing power blow.']];
const ATTR = [['might', 'Might'], ['fortitude', 'Fortitude'], ['finesse', 'Finesse'], ['swiftness', 'Swiftness'], ['resolve', 'Resolve'], ['intelligence', 'Intelligence'], ['charisma', 'Charisma'], ['fortune', 'Fortune']];
// who is made: Aoife, the approved sheet's Gatelander duelist (her look the one the game dealt her, with a braid); Aldric, a Markman warrior
const WHO = {
  aoife: { name: 'Aoife', arch: 'duelist', weapon: 'sword', look: { people: 'gatelander', body: 'woman', seed: 'player:Aoife', skin: 0xd8b090, hair: 0x8a3a1a, style: 'braid', beard: 'no', tunic: 0x5a2a20, breeches: 0x3a2a1a, boots: 0x2a1c10, tall: .5, build: .5 } },
  aldric: { name: 'Aldric', arch: 'warrior', weapon: 'greatclub', look: { people: 'markman', body: 'man', seed: 'player:Aldric', skin: 0xecd4c0, hair: 0xb8a070, style: 'tied', beard: 'full', tunic: 0x2a3a6a, breeches: 0x4a4030, boots: 0x4a3018, tall: .5, build: .5, buildB: 2 } } };
const who = WHO[Q.get('who')] || WHO.aoife, L = { ...who.look, ...(LEVEL !== 'a' && who.look.buildB != null ? { build: who.look.buildB } : {}) }, man = L.body === 'man', arch = ARCH.find(a => a[0] === who.arch), wpn = WPN.find(w => w[0] === who.weapon);
const BG = window.SHEET_BG || 'pieces-gatelands-street-a.jpg';
const t0 = performance.now(); let bodies = 0, tris = 0; const note = (k, p) => { bodies++; tris += p.tris; (STATS.pics = STATS.pics || {})[k] = { tris: p.tris, stature: p.stature, ms: p.ms, ...(p.area ? { area: p.area, wide: p.wide } : {}) }; };
await loadPack('mh/');

// ——— the scale view: the four peoples, a man and a woman of each at the middle of their ranges, beside a 1.8 m post
if (VIEW === 'scale') {
  document.body.insertAdjacentHTML('beforeend', '<canvas id="sc" style="position:fixed;inset:0;width:100vw;height:100vh;background:radial-gradient(ellipse 70% 60% at 50% 45%,#4a3826,#1c140c 70%,#0c0805)"></canvas><div id="cap" style="position:fixed;left:0;right:0;bottom:22px;text-align:center;font:italic 22px \'IM Fell English\',serif;color:#d8c290;text-shadow:0 1px 2px #000"></div>');
  const cv = document.getElementById('sc'); cv.width = innerWidth; cv.height = innerHeight;
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(cv.width, cv.height, false); R.toneMapping = THREE.ACESFilmicToneMapping; R.setClearColor(0, 0);
  R.shadowMap.enabled = true; const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xf4ead8, 0x4a3a28, .55));
  const key = new THREE.DirectionalLight(0xffe2b8, 3.2); key.position.set(-2.2, 3.4, 4.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 3, bottom: -1, near: .5, far: 12 }); scene.add(key);
  const rim = new THREE.DirectionalLight(0xa8c4ff, 2); rim.position.set(2.4, 2.6, -2.8); scene.add(rim);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 4).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .5 })); fl.receiveShadow = true; scene.add(fl);
  const caps = []; let x = -3.15;
  for (const pp of PEO) for (const body of ['man', 'woman']) {
    const G = youGenome({ people: pp, body, seed: 'scale:' + pp + body, skin: PEOPLE[pp].skin[1], hair: PEOPLE[pp].hair[1], style: body === 'man' ? 'short' : 'braid', beard: 'no', tunic: TUNICS[(PEO.indexOf(pp) * 2 + (body === 'man' ? 0 : 3)) % 8], tall: .5, build: .5 });
    const P = makePerson(G); P.root.position.x = x; P.root.rotation.y = -.15; P.root.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); scene.add(P.root);
    const st = statureOf(G); caps.push(`${PEOPLE[pp].name} ${body}, ${st.toFixed(2)} m`); bodies++; P.root.traverse(m => { if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    x += .78 + (body === 'woman' ? .12 : 0); }
  const m = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: .7 }), post = new THREE.Group(); post.add(new THREE.Mesh(new THREE.BoxGeometry(.03, 1.8, .03).translate(0, .9, 0), m));
  for (let i = 1; i <= 18; i++) post.add(new THREE.Mesh(new THREE.BoxGeometry(.03, .012, i % 5 ? .08 : .16).translate(0, i * .1, .04), m)); post.position.set(x + .1, 0, 0); post.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(post);
  const cam = new THREE.PerspectiveCamera(22, cv.width / cv.height, .5, 40); cam.position.set(.26, 1.2, 12.4); cam.lookAt(.26, .9, 0); R.info.autoReset = false; R.info.reset(); R.render(scene, cam);
  document.getElementById('cap').textContent = 'The post is 1.8 m · ' + caps.join(' · ');
  Object.assign(STATS, { view: 'scale', bodies, tris: Math.round(tris), calls: R.info.render.calls, ms: Math.round(performance.now() - t0), caps }); window.__done = true;
} else {

// ——— the sheet
const ST = Object.fromEntries(ATTR.map(([k]) => [k, arch[4]?.[k] || 0]));
const sw = (label, row, on) => `<div class="sws">${row.map(c => `<i style="background:${hex(c)}" class="${c === on ? 'on' : ''}"></i>`).join('')}</div>`;
const lk = (label, inner, l2) => `<div class="lk2"><span class="l">${label}</span>${inner}</div>`;
const stepper = (val, i, n, cls = '') => `<div class="step ${cls}"><span class="ar">‹</span><b>${val}</b><span class="ar">›</span><small>${i + 1} of ${n}</small></div>`;
const chips = (items, on) => `<div class="chips">${items.map(([k, t]) => `<span class="${k === on ? 'on' : ''}">${t}</span>`).join('')}</div>`;
const rng = rangeOf(L.people, L.body), you = youGenome(L), youH = statureOf(you);
const peopleA = `<div class="peo">${PEO.map(p => `<span class="${p === L.people ? 'on' : ''}">${PEOPLE[p].name}</span>`).join('')}</div><div class="gloss">${PEOPLE[L.people].gloss}</div>`;
const peopleB = `<div class="peo4">${PEO.map(p => `<div class="pc${p === L.people ? ' on' : ''}" id="pp-${p}"><canvas width="88" height="${LEVEL === 'c' ? 92 : 128}" style="width:88px;height:${LEVEL === 'c' ? 92 : 128}px"></canvas><b>${PEOPLE[p].name}</b><small id="ph-${p}">—</small></div>`).join('')}</div><div class="gloss" style="font-size:14px;margin-top:3px">${PEOPLE[L.people].gloss.split('. ').slice(0, 1).join('. ')}. ${PEOPLE[L.people].gloss.split('. ').slice(1).join('. ')}</div>`;
const tallW = [[0, 'Short'], [.5, 'Middling'], [1, 'Tall']], buildW = [[0, 'Slight'], [.5, 'Middling'], [1, 'Strong']];
const styleI = (LEVEL === 'a' ? STYLES : STYLES_DRAWN).findIndex(s => s[0] === L.style), beardI = (LEVEL === 'a' ? BEARDS : BEARDS_DRAWN).findIndex(b => b[0] === L.beard);
let look = '';
if (LEVEL === 'a') {
  look = lk('Body', chips([['man', 'Man'], ['woman', 'Woman']], L.body)) + lk('Height', chips(tallW, L.tall)) + lk('Build', chips(buildW, L.build))
    + lk('Skin', sw('Skin', PEOPLE[L.people].skin, L.skin)) + lk('Hair', sw('Hair', PEOPLE[L.people].hair, L.hair))
    + lk('Style', stepper(STYLES[styleI][1], styleI, STYLES.length)) + (man ? lk('Beard', stepper(BEARDS[Math.max(0, beardI)][1], Math.max(0, beardI), BEARDS.length)) : '')
    + lk('Tunic', sw('Tunic', TUNICS, L.tunic)) + `<div class="lk2"><span class="l">Breeches</span>${sw('', BREECHES, L.breeches)}<span class="l2">Boots</span>${sw('', BOOTS, L.boots)}</div>`;
} else {
  const ht = `<div class="step sm" style="margin-left:auto"><span class="ar">‹</span><b class="num">${youH.toFixed(2)} m</b><span class="ar">›</span><small>${rng[0].toFixed(2)}–${rng[1].toFixed(2)}</small></div>`;
  look = `<div class="lk2"><span class="l">Body</span>${chips([['man', 'Man'], ['woman', 'Woman']], L.body)}${ht}</div>`
    + `<div class="lk2" style="min-height:${LEVEL === 'c' ? 78 : 92}px"><span class="l">Build</span><div class="sil">${BUILDS5.map(([v, t], i) => `<div class="s${v === L.build ? ' on' : ''}"><canvas id="sil${i}" width="${LEVEL === 'c' ? 60 : 64}" height="${LEVEL === 'c' ? 62 : 76}"></canvas><small>${t}</small></div>`).join('')}</div></div>`
    + `<div class="lk2"><span class="l">Skin</span>${sw('', PEOPLE[L.people].skin, L.skin)}<span class="l2">Hair</span>${sw('', PEOPLE[L.people].hair, L.hair)}</div>`
    + (LEVEL === 'b' ? lk('Style', stepper(STYLES_DRAWN[styleI][1], styleI, STYLES_DRAWN.length)) + (man ? lk('Beard', stepper(BEARDS_DRAWN[beardI][1], beardI, BEARDS_DRAWN.length)) : '')
      : `<div class="lk2"><span class="l">Style<small class="hn" id="nstyle"></small></span><div class="heads" id="hstyle"><span class="ar">‹</span></div></div>` + (man ? `<div class="lk2"><span class="l">Beard<small class="hn" id="nbeard"></small></span><div class="heads" id="hbeard"><span class="ar">‹</span></div></div>` : ''))
    + lk('Tunic', sw('', TUNICS, L.tunic)) + `<div class="lk2"><span class="l">Breeches</span>${sw('', BREECHES, L.breeches)}<span class="l2">Boots</span>${sw('', BOOTS, L.boots)}</div>`;
}
const begins = LEVEL === 'a' ? `<div class="beg">${ARCH.map(a => `<div class="bt ${a[0] === who.arch ? 'on' : ''}">${ico(a[0])}${a[1]}</div>`).join('')}</div><div class="desc">${arch[2]}</div>`
  : `<div class="beg1">${ARCH.map(a => `<div class="bt ${a[0] === who.arch ? 'on' : ''}">${ico(a[0])}${a[1]}</div>`).join('')}</div><div class="desc1">${arch[2]}</div>`;
const prim = `<div class="prim">Gifted in <b>${arch[3].map(k => ATTR.find(a => a[0] === k)[1]).join(' · ')}</b> — one more in each at every level.</div>`;
const weapons = WPN.map(w => `<div class="wp ${w[0] === who.weapon ? 'on' : ''}">${ico(w[0])}<span class="n">${w[1]}</span><span class="d num">${w[2]}</span><span class="ty">${w[3]}</span><span class="h2h">${w[4] ? '2H' : ''}</span></div>`).join('') + `<div class="wdesc">${wpn[5]}</div>`;
const gifts = ATTR.map(([k, t]) => { const v = ST[k], pr = arch[3].includes(k); return `<div class="gift ${pr ? 'pr' : ''}">${ico(k)}<span>${t}${pr ? '<span class="star">✦</span>' : ''}</span><span class="pm ${v <= 0 ? 'off' : ''}">−</span><span class="v num">${v}</span><span class="pm off">+</span><span class="pips">${[0, 1, 2].map(i => `<span class="pip${i < v ? ' on' : ''}"></span>`).join('')}</span></div>`; }).join('');
const figH = LEVEL === 'c' ? 300 : 446;
const six = LEVEL === 'c' ? `<div class="lbl" style="margin-top:8px">Six of you <span class="r">OG-050’s builds · ${yearsOf(you.age)} years</span></div><div class="six">${SIX.map(([k, t], i) => `<div class="b6${i === 0 ? ' on' : ''}"><canvas id="six${i}" width="49" height="122"></canvas><small>${t}</small></div>`).join('')}</div>` : '';
document.body.insertAdjacentHTML('beforeend', `<div id="bg" style="background-image:url(${BG})"></div><div id="layer"><section class="screen menu" style="background:none;margin:0">
 <div class="parch cc"><div class="head"><span class="h">Begin Your Tale</span></div><div class="rule"></div>
 <div class="esc"><span class="key" style="width:auto;padding:0 6px">Esc</span> back to the title</div>
 <div class="cols3">
  <div class="col"><div class="lbl">Name</div><div class="namefield">${who.name}<span class="caret"></span><small>up to 20 letters</small></div>
   <div class="fig lit" style="height:${figH}px"><canvas id="pc"></canvas><div class="cap2">${who.name} · ${youH.toFixed(2)} m</div></div>${six}
   <div class="turnhint"><span>‹ drag to turn ›</span><span class="btn">Shuffle</span></div></div>
  <div class="col colrule"><div class="lbl">Your people</div>${LEVEL === 'a' ? peopleA : peopleB}<div class="lbl">Your look</div>${look}<div class="lbl">Your beginning</div>${begins}${LEVEL === 'a' ? prim : ''}</div>
  <div class="col colrule"><div class="lbl">Starting weapon</div>${weapons}<div class="lbl">Your gifts <span class="r"><b>0</b> of 8 to give · 3 at most in one</span></div>${gifts}
   <div class="beginrow"><div class="what">${who.name}, a ${PEOPLE[L.people].name} ${arch[1].toLowerCase()},<br>with the ${wpn[1].toLowerCase()}</div><span class="seal">✠</span><span class="go">Begin</span></div></div>
 </div></div></section></div>`);
const layer = document.getElementById('layer'), Z = innerWidth / 1280, fit = () => { layer.style.zoom = innerWidth / 1280; }; fit(); addEventListener('resize', fit);
await document.fonts.ready;
const put = (cv, p) => { const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(p.canvas, 0, 0, cv.width, cv.height); };
const SS = Math.min(2, Z * 1.25);
try {
  // the portrait, live
  const cv = document.getElementById('pc'), box = cv.parentElement.getBoundingClientRect(); cv.width = Math.round(box.width * 1.1); cv.height = Math.round(box.height * 1.1);
  const tp = performance.now(), P = portrait(cv, you, { yaw: -.32, span: LEVEL === 'c' ? youH + .3 : youH + .5 }); note('portrait', { ...P, ms: Math.round(performance.now() - tp) });
  let yaw = -.32, drag = null; cv.addEventListener('pointerdown', e => { drag = e.clientX; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (drag == null) return; yaw += (e.clientX - drag) * .012; drag = e.clientX; P.draw(yaw); }); cv.addEventListener('pointerup', () => { drag = null; });
  if (LEVEL !== 'a') {
    // the four peoples: you as each would make you (the same seed, body and choices of height and build; the people's own first skin and hair)
    const span = 2.05;
    for (const p of PEO) { const c = document.querySelector(`#pp-${p} canvas`), G = p === L.people ? you : youGenome({ ...L, people: p, skin: PEOPLE[p].skin[0], hair: PEOPLE[p].hair[1] });
      const pic = picture(G, { w: Math.round(c.width * SS), h: Math.round(c.height * SS), span, yaw: -.25 }); put(c, pic); note('people-' + p, pic);
      document.getElementById('ph-' + p).textContent = pic.stature.toFixed(2) + ' m';
      const rl = document.createElement('div'); rl.className = 'ruler'; rl.style.top = (c.offsetTop + c.offsetHeight * (1 - 1.8 / span)) + 'px'; if (p === 'gatelander') rl.innerHTML = '<i>1.8 m</i>'; c.parentElement.appendChild(rl); }
    // the five silhouettes: your own body at five builds, in ink, the chosen one in rubric
    for (let i = 0; i < BUILDS5.length; i++) { const c = document.getElementById('sil' + i), v = BUILDS5[i][0], G = v === L.build ? you : youGenome({ ...L, build: v });
      const pic = picture(G, { w: Math.round(c.width * SS), h: Math.round(c.height * SS), span: youH + .04, yaw: 0, ink: v === L.build ? RUBRIC : INK }); put(c, pic); note('build-' + i, pic); }
  }
  if (LEVEL === 'c') {
    // six of you (OG-050): the same face, each pushed one way, lit on the window's dark, at one scale
    for (let i = 0; i < SIX.length; i++) { const c = document.getElementById('six' + i), G = i === 0 ? you : youGenome({ ...L, ...SIX[i][2] });
      const pic = picture(G, { w: Math.round(c.width * SS), h: Math.round(c.height * SS), span: 1.98, yaw: -.3 }); put(c, pic); note('six-' + SIX[i][0], pic); }
    // the hair and the beard as strips of your own head: the chosen first, then the next ones round the list
    const strip = (id, list, at, mk, n, yaw) => { const box = document.getElementById(id), D = 42;
      for (let j = 0; j < n; j++) { const i = (at + j) % list.length, d = document.createElement('div'); d.className = 'hd' + (j === 0 ? ' on' : ''); d.style.width = d.style.height = D + 'px'; const c = document.createElement('canvas'); c.width = c.height = D; d.appendChild(c); box.appendChild(d);
        const pic = picture(mk(list[i]), { w: Math.round(D * SS), h: Math.round(D * SS), frame: 'head', fit: .42, yaw }); put(c, pic); note(id + '-' + list[i][0], pic); }
      box.insertAdjacentHTML('beforeend', `<span class="ar">›</span>`); document.getElementById('n' + id.slice(1)).innerHTML = `${list[at][1]}<br>${at + 1} of ${list.length}`; };
    strip('hstyle', STYLES_DRAWN, styleI, s => youGenome({ ...L, style: s[0] }), 6, 2.35);
    if (man) strip('hbeard', BEARDS_DRAWN, beardI, b => youGenome({ ...L, beard: b[0] }), 5, -.55);
  }
} catch (e) { STATS.err = String(e && e.stack || e); console.error(e); }
Object.assign(STATS, { level: LEVEL, who: who.name, people: L.people, body: L.body, stature: +youH.toFixed(3), range: rng, bodies, tris: Math.round(tris), ms: Math.round(performance.now() - t0), scale: +Z.toFixed(3) });
window.__done = true;
}
