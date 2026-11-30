// The interface's settings in the new look (concept artist, 30 Nov 2026; backlog L, "The interface's missing pieces"; OG-136's
// last panel, "settings with HUD levels, rebinding, larger text, high contrast and an interaction hold time"). The game's
// settings sheet (S691, Michael's B on #208: Sound, The light, The mouse, The renderer, kept in this browser under 'og.settings')
// has no row for the HUD or for reading it. This page lays a fourth column, *The interface*, on that sheet as built, three ways,
// and shows each setting at work on hud.js's scene (the approved HUD, #198 A, in a Gatelands lane):
// ?level=a  reading only: Text (100, 125, 150 %), Contrast (as drawn, high), Hold E to do wrong (off, 0.5 s, 1 s)
//        b  A, and one row for the HUD in three levels: Full (as approved), Quiet (the compass's job and three thin bars;
//           the rest only while it changes), Clear (the crosshair and the prompt; the vitals only when hurt)
//        c  A, and the HUD piece by piece: six rows (the compass, the map, the vitals, the ledger, the numbers, the foe's
//           bar), each Always, When needed or Never
// &view=sheet (the sheet open, the world stilled) | play (default: the HUD at work)
// &hud=full|quiet|clear  &text=100|125|150  &contrast=0|1  &hold=0|1|2 (the prompt's hold: off, short, long; shown 60% held)
// For the builder: the rows go in `settingRows()` (92-creator.js) as a fourth group, 'The interface', each a key of SETTINGS_DEF
// (hud 0..2, text 100|125|150, contrast false, hold 0..2); the HUD reads them as three classes on its root (`.hud-quiet`,
// `.hud-clear`, `.hc`) and one custom property (`--ts`), all of it in this file's S_CSS; the hold is `holdNeed(act)` in the
// E handler: a crime (`theftAt`, a lock, a house at night) waits for the key to be held HOLD_S[SETTINGS.hold] seconds.
import { Q, STATS } from './common.js';

// SETTINGS-HUD (bundle.py cuts here: in the bundle this file runs after hud.js's own code, in its block)
await import('./hud.js');
// SETTINGS-HUD-END

const S_LEVEL = ['a', 'b', 'c'].includes(Q.get('level')) ? Q.get('level') : 'b';
const S_VIEW = Q.get('view') === 'sheet' ? 'sheet' : 'play';
const S_HOLD = [0, .5, 1];
const sico = id => `<svg class="ico"><use href="#${id}"/></svg>`;

// ── what each setting does to the HUD (classes on #hud, the text size as --ts) ──
const S_CSS = `
#hud{--ts:1}
#hud .ln{font-size:calc(15px*var(--ts))} #hud .ln svg{font-size:calc(16px*var(--ts))}
#hud .ledger{width:calc(430px*var(--ts));bottom:calc(134px + 84px*(var(--ts) - 1))}
#hud .lbl{bottom:calc(82px + 4px*(var(--ts) - 1))}
#hud .lbl .r{font-size:calc(16px*var(--ts))} #hud .lbl .r b{font-size:calc(16px*var(--ts))} #hud .lbl .r i,#hud .lbl .r .d{font-size:calc(15px*var(--ts))}
#hud .vit{height:auto;min-height:100px;width:calc(306px + 64px*(var(--ts) - 1)*2)}
#hud .vit .br{grid-template-columns:calc(13px*var(--ts)) 1fr calc(56px*var(--ts))}
#hud .vit .br .v{font-size:calc(13px*var(--ts))} #hud .vit .br svg{font-size:calc(13px*var(--ts))} #hud .vit .lv{font-size:calc(12px*var(--ts))}
#hud .band .cd{font-size:calc(16px*(1 + (var(--ts) - 1)*.6))} #hud .band .cd.big{font-size:calc(21px*(1 + (var(--ts) - 1)*.6));top:calc(0px - 3px*(var(--ts) - 1))}
#hud .prompt{top:398px;font-size:calc(17px*var(--ts));gap:calc(10px*var(--ts))}
#hud .prompt .key{position:relative;width:calc(26px*var(--ts));height:calc(26px*var(--ts));font-size:calc(14px*var(--ts))}
#hud .prompt b{font-weight:600;color:#f6dca0}
#hud .prompt i{font:italic calc(15px*var(--ts)) var(--fell);color:#f0a088}
#hud .prompt .ring{position:absolute;left:50%;top:50%;width:calc(40px*var(--ts));height:calc(40px*var(--ts));transform:translate(-50%,-50%) rotate(-90deg);overflow:visible}
#hud .prompt .ring circle{fill:none;stroke-width:3.2}
#hud .prompt .ring .bg{stroke:rgba(10,8,6,.55)} #hud .prompt .ring .fg{stroke:#f2c25a;stroke-linecap:round}
#hud .prompt .hold{font:italic calc(13px*var(--ts)) var(--fell);color:#e6d4a8;opacity:.9}
/* Quiet: the compass keeps its job's mark and the cardinals, the vitals are three thin bars, one ledger line, no map */
#hud.hud-quiet .mini,#hud.hud-quiet .miniring,#hud.hud-quiet .sunr{display:none}
#hud.hud-quiet .mk:not(.tracked){display:none}
#hud.hud-quiet .band{opacity:.88}
#hud.hud-quiet .vit{display:none}
#hud.hud-quiet .ln:not(:last-child){display:none}
#hud.hud-quiet .ledger{bottom:calc(64px + 30px*(var(--ts) - 1))}
#hud .slim{display:none;position:absolute;left:22px;bottom:26px;width:calc(190px + 40px*(var(--ts) - 1));flex-direction:column;gap:calc(5px*var(--ts));z-index:3}
#hud .slim .hbar{height:calc(5px*var(--ts));box-shadow:0 0 0 1px rgba(0,0,0,.6),0 1px 3px rgba(0,0,0,.5)}
#hud.hud-quiet .slim{display:flex}
/* Clear: the crosshair and the prompt; nothing else until it is needed */
#hud.hud-clear .mini,#hud.hud-clear .miniring,#hud.hud-clear .sunr,#hud.hud-clear .band,#hud.hud-clear .lbl,#hud.hud-clear .vit,#hud.hud-clear .ledger,#hud.hud-clear .slim,#hud.hud-clear .orn{display:none}
/* High contrast: black ink on white paper, every slip at full strength, the bars ringed, the compass on black */
#hud.hc{--paper-hi:#fffdf6;--paper:#fbf3de;--paper-lo:#f2e4c0;--ink:#0b0602;--ink-soft:#22150a;--rubric:#8e0c00}
#hud.hc .ln{opacity:1!important;font-weight:500}
#hud.hc .ln::before,#hud.hc .lbl::before{filter:none;border-radius:2px;box-shadow:0 0 0 2px #0b0602,0 0 0 4px #fffdf6,0 3px 8px rgba(0,0,0,.7)}
#hud.hc .lbl .r i{color:#22150a}
#hud.hc .band{background:#000}
#hud.hc .band .cd{color:#fff;text-shadow:none} #hud.hc .band .cd.big{color:#ffd23a} #hud.hc .band .tk{background:#fff}
#hud.hc .mk{background:#fffdf6;color:#0b0602;box-shadow:0 0 0 2px #0b0602,0 0 0 4px #fffdf6}
#hud.hc .mk.q{color:#8e0c00;box-shadow:0 0 0 2.5px #ffd23a,0 0 0 4.5px #000}
#hud.hc .vit .br .v,#hud.hc .vit .lv{color:#fff;opacity:1;-webkit-text-stroke:3px #000;paint-order:stroke fill;text-shadow:none}
#hud.hc .hbar{box-shadow:0 0 0 1.5px #fff,0 0 0 3px #000}
#hud.hc .hbar .tail{background:#fff!important;opacity:1}
#hud.hc .xpbar{box-shadow:0 0 0 1px #fff}
#hud.hc .prompt{padding:calc(4px*var(--ts)) calc(14px*var(--ts));background:#000;border:2px solid #fff;border-radius:4px;color:#fff;text-shadow:none}
#hud.hc .prompt b{color:#ffd23a} #hud.hc .prompt i{color:#ff9d84} #hud.hc .prompt .hold{color:#fff}
#hud.hc .prompt .ring .fg{stroke:#ffd23a} #hud.hc .prompt .ring .bg{stroke:#fff;stroke-opacity:.5}
#hud.hc .miniring b{color:#fff}
#hud.hc .xh{filter:drop-shadow(0 0 0 #000) drop-shadow(0 0 1px #000)}
/* the sheet, as the game draws it (92-creator.js's settingsSheetHTML), in real pixels over the stilled world */
#pauseui{position:fixed;inset:0;z-index:30;background:rgba(10,8,4,.45);backdrop-filter:blur(2px) sepia(.25);-webkit-backdrop-filter:blur(2px) sepia(.25)}
#pauseui .still{position:absolute;top:28px;right:36px;font:14px Georgia,serif;letter-spacing:.32em;color:#e9dcc2cc;text-transform:uppercase}
#pauseui .paper{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(1180px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:hidden;box-sizing:border-box;padding:24px 30px 16px;background:#e9dcc2;color:#3a2c18;border:6px double #8a7040;border-radius:6px;font-family:Georgia,serif;box-shadow:0 18px 50px rgba(0,0,0,.6)}
#pauseui .sfoot{position:absolute;right:36px;bottom:22px;font:italic 12px Georgia,serif;color:#e9dcc2cc}
#pauseui .kc{display:inline-block;min-width:16px;padding:1px 6px;margin-right:3px;border:1px solid #8a7040;border-bottom-width:2px;border-radius:3px;background:#f3e8d0;font:12px Georgia,serif;color:#3a2c18;text-align:center;font-style:normal}
#pauseui .col.new{background:rgba(122,31,16,.045);box-shadow:inset 0 0 0 1px rgba(122,31,16,.25);border-radius:3px;padding:0 8px 6px}
#pauseui .new-tag{font:italic 12px Georgia,serif;color:#7a1f10;margin-left:6px;letter-spacing:0;font-variant:normal}
`;
document.head.insertAdjacentHTML('beforeend', `<style>${S_CSS}</style>`);
const HUD = document.getElementById('hud');

// ── the pieces the settings add to the HUD: the tracked mark, Quiet's thin bars, the prompt with its hold ──
HUD.querySelectorAll('.mk').forEach(m => { if (m.querySelector('use[href="#i-skull"]')) m.classList.add('tracked'); });
const pc = (a, b) => (a / b * 100).toFixed(1);
HUD.insertAdjacentHTML('beforeend', `<div class="slim"><div class="hbar hp"><i style="width:${pc(94, 130)}%"></i></div><div class="hbar mp"><i style="width:${pc(56, 100)}%"></i></div><div class="hbar st"><i style="width:${pc(95, 115)}%"></i></div></div>`);
const PROMPT = document.createElement('div'); PROMPT.className = 'prompt'; HUD.appendChild(PROMPT);
// the act: a loaf from the baker's stall up the lane, which is stealing (the game's theft rule: owned, and someone sees)
function sPrompt(hold, held = .6) {
  const r = 17, L = 2 * Math.PI * r;
  const ring = hold ? `<svg class="ring" viewBox="0 0 40 40"><circle class="bg" cx="20" cy="20" r="${r}"/><circle class="fg" cx="20" cy="20" r="${r}" stroke-dasharray="${(L * held).toFixed(1)} ${L.toFixed(1)}"/></svg>` : '';
  PROMPT.innerHTML = `<span class="key">${ring}E</span><span>Take <b>a loaf</b></span><i>the baker’s · stealing</i>${hold ? `<span class="hold">hold ${S_HOLD[hold]} s</span>` : ''}`;
}

// ── the sheet ──
// the game's rows as S691 draws them (the defaults of SETTINGS_DEF), then the new column by level
const GAME_ROWS = [
  { g: 'Sound', w: 'Everything', v: '100', note: 'over the speaker button’s loud or quiet', range: 1 },
  { w: 'Music', v: '100', note: 'by the place you stand', range: 1 },
  { w: 'Blows and steps', v: '100', note: 'the sword, the bow, the doors, the weather', range: 1 },
  { w: 'Ambience', v: '100', note: 'the place: the wind, the water, a town about you', range: 1 },
  { w: 'Spoken lines', v: '100', note: 'the people’s voices; M still mutes them anywhere', range: 1 },
  { g: 'The light', w: 'Brightness', v: '0', note: 'set it so the left mark can only just be seen', range: .5 },
  { w: 'Field of view', v: '75°', note: '75 as it was; from 60 to 100', range: .375 },
  { w: 'Full screen', opts: ['On', 'Off'], sel: 1 },
  { g: 'The mouse', w: 'Look speed', v: '1.00×', note: 'at 1×, 0.23° a pixel, as it was; from a quarter to three times', range: .27 },
  { w: 'Up and down', opts: ['As is', 'Inverted'], sel: 0 },
  { g: 'The renderer', w: 'Renderer', opts: ['As it was', 'three.js 0.170'], sel: 1, note: 'running on three.js 0.170: the same world, the new look to come' },
  { w: 'Quality', opts: ['Low', 'Middle', 'High'], sel: 1, note: 'the land: grass, shadows, clouds; Middle suits most machines, Low a slow one' },
];
const READ_ROWS = [
  { w: 'Text', opts: ['100%', '125%', '150%'], sel: 0, note: 'the HUD’s lines, the prompt, the cards and the pages; the places on the screen stay' },
  { w: 'Contrast', opts: ['As drawn', 'High'], sel: 0, note: 'black ink on white paper, every slip at full strength, the bars ringed in white' },
  { w: 'Hold E to do wrong', opts: ['Off', '½ s', '1 s'], sel: 1, note: 'taking what is not yours, a lock, a door at night: held, not pressed; the rest stays a press' },
];
const HUD_ROW = { w: 'The HUD', opts: ['Full', 'Quiet', 'Clear'], sel: 0, note: 'Full as it is. Quiet: the compass’s job and three thin bars; the ledger’s newest line. Clear: the crosshair alone, the bars when you are hurt' };
const PIECE_ROWS = ['The compass', 'The map', 'The vitals', 'The ledger', 'Damage numbers', 'The foe’s bar'].map((w, i) => ({ w, opts: ['Always', 'When needed', 'Never'], sel: 0, compact: 1, note: i === 0 ? 'when needed: while a job is tracked, or for 4 s after you turn' : i === 2 ? 'when needed: while a bar is not full, or in a fight' : '' }));
function newRows(level) { return level === 'a' ? READ_ROWS : level === 'b' ? [HUD_ROW, ...READ_ROWS] : [...PIECE_ROWS, ...READ_ROWS]; }
function sheetHTML(level) {
  const ink = '#3a2c18', rub = '#7a1f10', soft = '#8a7050';
  const row = (r, on) => {
    let ctl, val = '';
    if (r.opts) ctl = `<span style="display:flex;gap:${r.compact ? 7 : 10}px;flex-wrap:wrap;justify-content:flex-end">${r.opts.map((o, j) => `<span style="font-variant:small-caps;font-size:${r.compact ? 13 : 15}px;color:${j === r.sel ? rub : soft};border-bottom:2px solid ${j === r.sel ? rub : 'transparent'}">${o}</span>`).join('')}</span>`;
    else { val = r.v; ctl = `<span style="display:block;position:relative;height:6px;margin:9px 2px 4px;border-radius:3px;background:#cdbb94"><span style="position:absolute;left:0;top:0;bottom:0;width:${r.range * 100}%;border-radius:3px;background:${rub}"></span><span style="position:absolute;left:${r.range * 100}%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:${rub};box-shadow:0 0 0 2px #e9dcc2"></span></span>`; }
    const wide = r.opts && r.opts.length > 2 && !r.compact && r.w === 'The HUD';
    return `<div style="padding:${r.compact ? '5px 10px' : '8px 10px'};border-top:1px solid #c8b48a;border-left:3px solid ${on ? rub : 'transparent'};background:${on ? 'rgba(122,31,16,.07)' : 'none'}">`
      + `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px"><span style="font-size:${r.compact ? 15 : 17}px;color:${ink};white-space:nowrap;flex:none">${r.w}</span>${r.opts && !wide ? ctl : `<span style="color:${rub};font-variant:small-caps">${val || r.opts[r.sel]}</span>`}</div>`
      + (r.opts && !wide ? '' : `<div style="margin-top:4px">${wide ? ctl.replace('justify-content:flex-end', 'justify-content:flex-start') : ctl}</div>`)
      + (r.note ? `<div style="font-style:italic;font-size:11px;color:${soft};margin-top:2px">${r.note}</div>` : '') + '</div>';
  };
  const grp = {}; let cur = null; GAME_ROWS.forEach(r => { if (r.g) cur = r.g; (grp[cur] = grp[cur] || []).push(r); });
  const head = g => `<div style="font-variant:small-caps;letter-spacing:.12em;color:${soft};font-size:14px;margin:8px 0 2px">${g}</div>`;
  const cols = [['Sound'], ['The light', 'The mouse'], ['The renderer']].map(gs => `<div style="flex:1 1 210px;min-width:200px">${gs.map(g => head(g) + grp[g].map(r => row(r)).join('')).join('')}</div>`);
  const nr = newRows(level);
  cols.push(`<div class="col new" style="flex:${level === 'c' ? 1.55 : 1.2} 1 290px;min-width:270px">${head('The interface<span class="new-tag">new</span>')}${nr.map((r, i) => row(r, i === 0)).join('')}</div>`);
  return `<div style="display:flex;align-items:baseline;gap:16px;flex-wrap:wrap"><span style="font-size:34px;color:${rub};font-variant:small-caps;letter-spacing:.04em">Settings</span><span style="flex:1;font-style:italic;font-size:14px;color:#5a4128">Kept in this browser, for every character</span></div>`
    + '<div style="border-top:1px solid #a89060;margin:8px 0 4px"></div>'
    + `<div style="display:flex;gap:20px;flex-wrap:nowrap;align-items:flex-start">${cols.join('')}</div>`
    + `<div style="border-top:1px solid #a89060;margin:10px 0 6px"></div><div style="display:flex;align-items:center;gap:14px"><span style="border:1px solid #8a7040;border-radius:2px;padding:3px 10px;font:14px Georgia,serif;color:${ink};font-variant:small-caps">As they were</span><span style="font-style:italic;font-size:12px;color:${soft}">every row back to its first setting</span></div>`;
}
let SHEET = null;
function showSheet(level) {
  if (!SHEET) { SHEET = document.createElement('div'); SHEET.id = 'pauseui'; document.body.appendChild(SHEET); }
  SHEET.style.display = '';
  SHEET.innerHTML = `<div class="still">The world stands still</div><div class="paper">${sheetHTML(level)}</div><div class="sfoot"><span class="kc">↑</span><span class="kc">↓</span> choose · <span class="kc">←</span><span class="kc">→</span> set · <span class="kc">Esc</span> back</div>`;
  HUD.style.visibility = 'hidden';
  const r = SHEET.querySelector('.paper').getBoundingClientRect();
  STATS.sheet = { level, rows: GAME_ROWS.length + newRows(level).length, newRows: newRows(level).length, w: Math.round(r.width), h: Math.round(r.height) };
}

// ── the HUD at work ──
window.settingsShow = (o = {}) => {
  const s = { view: S_VIEW, level: S_LEVEL, hud: Q.get('hud') || 'full', text: +(Q.get('text') || 100), contrast: +(Q.get('contrast') || 0), hold: Q.get('hold') == null ? 1 : +Q.get('hold'), ...o };
  if (s.view === 'sheet') { showSheet(s.level); return s; }
  if (SHEET) SHEET.style.display = 'none';
  HUD.style.visibility = '';
  HUD.classList.remove('hud-quiet', 'hud-clear', 'hc');
  if (s.hud !== 'full') HUD.classList.add('hud-' + s.hud);
  if (s.contrast) HUD.classList.add('hc');
  HUD.style.setProperty('--ts', s.text / 100);
  sPrompt(s.hold);
  const vis = [...HUD.children].filter(e => getComputedStyle(e).display !== 'none' && e.offsetParent !== null).map(e => e.className.toString().split(' ')[0] || e.tagName).filter(Boolean);
  STATS.play = { ...s, shown: vis };
  return s;
};
window.settingsShow();
STATS.settings = { level: S_LEVEL, view: S_VIEW };
window.__settings = true;
