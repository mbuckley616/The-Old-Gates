
// ══════════════════════════════════════════════════════════════════════════
// SAVE / LOAD SYSTEM  (10 slots)
// ══════════════════════════════════════════════════════════════════════════
// v61ad: bumped to 2 for worldState key. Old saves (v1) still load via the
// load-path fallback — worldState defaults to all-false, which is the "fresh
// Act I" state any pre-burn save would correctly inhabit.
// Session 456: bumped to 3 for the two-row save (character and world, see TWO SAVES below). A v1 or v2 row is
// one row holding both; ssMigrate splits it on the first boot and ssLoadRows splits one in memory if it must.
const SAVE_VERSION=3;
const SAVE_SLOTS=10;
// Serialize one item (no function refs — enchants stored by id)
function _serItem(it){
  if(!it)return null;
  const s={};
  // Whitelist of item properties persisted to save. CRITICAL: any new item field that useItem/sellPrice
  // depends on must be added here, otherwise it gets stripped on save→load roundtrip. Prior bug: heal/mana
  // were missing, causing potions to silently become inert after any auto-save (zone travel, dungeon exit).
  for(const k of['name','ico','type','tier','material','slot','atk','def','weight',
                  'weaponShape','weaponType','wType','matCol','matGuard','matGlow','blockPct','twoHand',
                  'cleaveTargets','postureMult','blockReduce', // v65 — 2H weapon combat fields
                  'ammoType','qty','sellVal','buyPrice','sellMult','effect','hiddenEffect',
                  'arrowDmg','arrowHead', // v64 — preserve arrow damage range across save/load; S2777 — its head by purpose
                  '_boughtBack', // v68 — buy-back overlay tag
                  '_bagPrice','bundle', // S366 — a bought-back piece's own price; ammo's bundle size
                  'heal','mana','stam','value','weight',
                  'zone','col','glowCol','respawn','desc','knownDesc','hiddenDesc',
                  'herbKey','isHerb','isMisc','shieldType','torchType','block','blockMult',
                  'bookId','virtue','cloak','line', // S552 — a cloak's kind; S564 — an armour piece's line (light, robe)
                  'unique','stolen','stolenAt','salvage','artifact','half','licence','brew','brewKey','meal','cup','food','log','ore','tool','ingot','made','tempers','baseAtk','baseDef','quality','plank','spar','feather','bowKind','heartwood','skywood','lodestone','figurehead','implement','school','found','make','second','hide','salt','leather','clay','jar','jarred','firePot','toolMetal','dragonScale','sigilStone','nails','gateCrystal','vial','arc','arcSpare','crystalSet','gateOrb','vessel','wUses','wKind','wSeed','wN','wHot','pack','spearHead','crossbowMake','roll','tent','swordMake','deepPearl','sow']){ /* S3075 — a bed's seed */ /* S2520 — a deep pearl */ /* S2508 — three more lost on a reload: a bedroll's kind and a tent (S2090: neither could be laid again) and a sword's make (S2117: the kit's blade by island) */ /* S2494 — a tool's metal and a dragon's scale; and fifteen fields lost on a reload until now: hobnails, a gate's crystal, an arc and a spare, a set crystal, a gate-found piece's gate, a vessel and its water, a pack's kind, a spear's head and a crossbow's make */ /* S2139 — resources' goods: a hide, a salt, leather, clay, a jar and a fire pot were plain things after a load */ /* S1849 — an implement's kind, its emblem's school, found in a gate */ /* S1517 — the bench's planks, spars and feathers; S1549 — a longbow's or a war bow's kind */ /* S1494 — ore and the pick (S1491's were lost on a reload), an ingot, a made piece and its tempers */ /* S1486 — a meal's kind and strength, a food, a log */ /* S781 — the Wolf-Mother's Cloak gone thin */  // S776 — kept through a reload: a quest piece stays unsellable, stolen goods stay stolen, a Maker's tool knows which it is
    if(it[k]!==undefined)s[k]=it[k];
  }
  if(it.enchant){
    s._enchantId=it.enchant.id;
    // Stamp the table this id belongs to. Detected from the enchant object: armor
    // enchants expose .apply(item) → stats; weapon enchants expose .effect(dmg) → hit
    // payload. Prior code tried to read it._enchantType which was never set anywhere,
    // so _restoreEnchant always fell through to ARMOR_ENCHANTS and silently dropped
    // weapon enchants on reload. (v61i fix.)
    s._enchantType=it.enchant.apply?'armor':'weapon';
  }
  return s;
}

// Rebuild enchant function refs from saved id. Searches both tables (ids are disjoint
// between WEAPON_ENCHANTS and ARMOR_ENCHANTS), then for armor enchants also re-derives
// `enchantStats` — that field isn't in the _serItem whitelist, so on a fresh load the
// item has no stats object and getArmorEnchantBonuses() silently sums zeros. Back-compat
// with pre-v61i saves that never stamped _enchantType (we just scan both tables).
//
// v61j: added name-based recovery. Some saves were damaged by a prior v61/v61h load→save
// cycle: the old restore dropped weapon enchants by looking in the wrong table, then the
// next save stripped _enchantId because it.enchant was undefined. The decorated name
// ("Iron Dagger of Life Drain") survived the cycle though, so we parse "of X" and match
// by name as a last resort.
function _restoreEnchant(s){
  if(!s)return s;
  if(s._enchantId){
    let enc=null;
    if(s._enchantType==='weapon')     enc=WEAPON_ENCHANTS.find(e=>e.id===s._enchantId);
    else if(s._enchantType==='armor') enc=ARMOR_ENCHANTS.find(e=>e.id===s._enchantId);
    else enc=WEAPON_ENCHANTS.find(e=>e.id===s._enchantId)
          ||ARMOR_ENCHANTS.find(e=>e.id===s._enchantId);
    if(enc){
      s.enchant=enc; s.enchantName=enc.name; if(enc.col)s.enchantCol=enc.col;
      // Armor path: regenerate the bonus stats from the item's tier. Safe to do
      // regardless of whether stats already existed — .apply() is pure on item.tier.
      if(enc.apply)s.enchantStats=enc.apply(s);
    }
    delete s._enchantId; delete s._enchantType;
  }
  // Name-based recovery for pre-damaged saves. Only fires if no enchant was resolved
  // above. Matches against enchant.name exactly (no fuzzy matching), so false positives
  // are impossible — a name that didn't come from an enchant roll can't match.
  if(!s.enchant && s.type==='equip' && typeof s.name==='string'){
    const ofIdx=s.name.lastIndexOf(' of ');
    if(ofIdx>=0){
      const suffix=s.name.substring(ofIdx+1); // "of Life Drain", "of the Mage", etc.
      const enc=WEAPON_ENCHANTS.find(e=>e.name===suffix)
             ||ARMOR_ENCHANTS.find(e=>e.name===suffix);
      if(enc){
        s.enchant=enc; s.enchantName=enc.name; s.enchantId=enc.id;
        if(enc.col)s.enchantCol=enc.col;
        if(enc.apply)s.enchantStats=enc.apply(s);
      }
    }
  }
  return s;
}

// Zone display names for slot previews
const ZONE_LABEL={overworld:'🌿 Ashenmoor',forest:'🌲 Deepwood',ironhaven:'🏰 Ironhaven'};

// ═══ SAVE STORE (Session 136) ═══════════════════════════════════════
// Payloads live in IndexedDB (a quota of hundreds of MB, and not shared
// with every other local page the way file:// localStorage is); a small
// index of what exists lives in localStorage so the menus render at once.
// Saves belong to a character (charId set when the character is made) and
// come in two kinds: manual slots 1–8 and an autosave ring of 5 that
// rotates. Old DOS_save_N entries are moved into the store on first boot.
// S3055 — a jump-in (docs/design/jump-ins.md, rule 2: it never touches the real save). An address with ?jump (an id, or none for the
// list) keeps every save of the page in a store of its own: its own IndexedDB database, index and Continue keys, and localStorage prefix.
// SS_JUMP is the id ('' for the list), or null on an ordinary boot. It is read here, the first file that writes a save.
const SS_JUMP=(()=>{try{const m=/[?&]jump(?:=([^&#]*))?(?:[&#]|$)/.exec(location.search);return m?decodeURIComponent(m[1]||''):null;}catch(e){return null;}})();
const SS_NS=SS_JUMP!=null?'jump_':'';
const SS={db:null,ready:false,idx:[],cache:{},fallback:false};
const SS_INDEX_KEY=SS_NS?'OG_jump_save_index':'OG_save_index',SS_ACTIVE_KEY=SS_NS?'OG_jump_save_active':'OG_save_active',SS_MANUAL=8,SS_AUTO=5,SS_LS=SS_NS?'OGJ_':'OGS_';
function ssLoadIndex(){try{SS.idx=JSON.parse(localStorage.getItem(SS_INDEX_KEY)||'[]');}catch(e){SS.idx=[];}
  /* S1367 — an unmaking cut short (the tab closed after the stamp) is finished here: no row older than the stamp is listed again */
  const u=ssUnmadeAt();if(u){const old=SS.idx.filter(e=>!(e.ts>=u));if(old.length){SS.idx=SS.idx.filter(e=>e.ts>=u);ssSaveIndex();for(const e of old){ssDel(e.key);ssDel(ssWorldKey(e.key));ssDel(ssPicKey(e.key));}}}
  return SS.idx;}
// ── the unmaking (S1367; the great gates' build sheet, session 5: Michael's B on #413, every save ends; his A on #650, a file
// made before it is refused) ── og_unmade={at} is written first and is not itself a save; then every row in the store, the index,
// the active key, any old DOS_save_ key and og_carry go. The settings stay (they are the machine's). Writes are refused meanwhile.
const SS_UNMADE_KEY=SS_NS?'og_jump_unmade':'og_unmade',SS_GONE='That world is gone.';
function ssUnmadeAt(){try{const u=JSON.parse(localStorage.getItem(SS_UNMADE_KEY)||'null');return u&&u.at>0?u.at:0;}catch(e){return 0;}}
function ssClearStore(){return ssOpen().then(db=>new Promise(res=>{if(!db){res(true);return;}let tx;try{tx=db.transaction('saves','readwrite');tx.objectStore('saves').clear();}catch(e){res(false);return;}
  tx.oncomplete=()=>res(true);tx.onerror=tx.onabort=()=>res(false);})).catch(()=>false);}
function unmakeWorld(){SS.unmaking=true;const at=Date.now();try{localStorage.setItem(SS_UNMADE_KEY,JSON.stringify({at}));}catch(e){}
  const keys=SS.idx.map(e=>e.key);SS.idx=[];ssSaveIndex();SS.cache={};
  try{localStorage.removeItem(SS_ACTIVE_KEY);if(!SS_NS){localStorage.removeItem('og_carry');localStorage.removeItem('DOS_save_active');} /* S3055 — a jump's unmaking ends only the jump's saves */
    const gone=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&(k.startsWith(SS_LS)||(!SS_NS&&k.startsWith('DOS_save_'))))gone.push(k);}gone.forEach(k=>localStorage.removeItem(k));}catch(e){}
  return Promise.all(keys.flatMap(k=>[ssDel(k),ssDel(ssWorldKey(k)),ssDel(ssPicKey(k))])).then(()=>ssClearStore()).then(ok=>({at,rows:keys.length,cleared:ok}));}
function ssSaveIndex(){try{localStorage.setItem(SS_INDEX_KEY,JSON.stringify(SS.idx));}catch(e){}}
// v80 S2351 — the store's wall: it counts the time the page was free to hear the store, not the clock. A 250 ms beat credits at most
// 500 ms however long the gap since the last, so a frame that holds the thread 10 s (SwiftShader, S2350) counts as half a second and a
// write that completed behind it is heard first; a store that never answers is still named after the full span. Returns its cancel.
function ssWatch(ms,onEnd){let live=0,last=performance.now(),tm=0,done=false;
  const beat=()=>{if(done)return;const now=performance.now();live+=Math.min(now-last,500);last=now;if(live>=ms){done=true;onEnd();return;}tm=setTimeout(beat,250);};
  tm=setTimeout(beat,250);return()=>{done=true;clearTimeout(tm);};}
function ssOpen(){return new Promise((res,rej)=>{if(SS.db||SS.fallback)return res(SS.db);
  if(typeof indexedDB==='undefined'){SS.fallback=true;return res(null);}
  // v80 S137 — settle exactly once; a request that never answers (blocked, stalled) is an error with a name, not a hang
  let settled=false;const fin=(f,v)=>{if(settled)return;settled=true;to();f(v);};
  const to=ssWatch(8000,()=>fin(rej,new Error('the save store did not open')));
  let req;try{req=indexedDB.open(SS_NS?'the_old_gates_jump':'the_old_gates',1);}catch(e){SS.fallback=true;return fin(res,null);}
  req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('saves'))db.createObjectStore('saves');};
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{try{db.close();}catch(e){}if(SS.db===db)SS.db=null;};db.onclose=()=>{if(SS.db===db)SS.db=null;};SS.db=db;fin(res,db);};
  req.onerror=()=>{SS.fallback=true;fin(res,null);};});}
function ssPut(key,str,retried){return ssOpen().then(db=>new Promise((res,rej)=>{if(!db){try{localStorage.setItem(SS_LS+key,str);res(true);}catch(e){rej(e);}return;}
  // v80 S137 — a quota failure arrives as 'abort', not 'error'; without onabort the promise never settled and the menu just sat there
  let settled=false;const fin=(f,v)=>{if(settled)return;settled=true;to();f(v);};
  const to=ssWatch(10000,()=>fin(rej,new Error('the save store did not answer')));
  let tx;try{tx=db.transaction('saves','readwrite');tx.objectStore('saves').put(str,key);}
  catch(e){if(e&&e.name==='InvalidStateError'&&!retried){if(SS.db===db)SS.db=null;to();settled=true;return ssPut(key,str,true).then(res,rej);}return fin(rej,e);}
  tx.oncomplete=()=>fin(res,true);tx.onerror=()=>fin(rej,tx.error||new Error('the write failed'));tx.onabort=()=>fin(rej,tx.error||new Error('the write was aborted'));}));}
function ssGet(key){if(SS.cache[key])return Promise.resolve(SS.cache[key]);return ssOpen().then(db=>new Promise((res,rej)=>{if(!db){res(localStorage.getItem(SS_LS+key));return;}
  const tx=db.transaction('saves','readonly');tx.onabort=()=>rej(tx.error||new Error('the read was aborted'));const rq=tx.objectStore('saves').get(key);rq.onsuccess=()=>res(rq.result||null);rq.onerror=()=>rej(rq.error);}));}
function ssDel(key){return ssOpen().then(db=>new Promise((res)=>{delete SS.cache[key];if(!db){try{localStorage.removeItem(SS_LS+key);}catch(e){}res(true);return;}
  const tx=db.transaction('saves','readwrite');tx.objectStore('saves').delete(key);tx.oncomplete=()=>res(true);tx.onerror=tx.onabort=()=>res(false);})).catch(()=>false);}
// ── the index ──
function ssEntry(key){return SS.idx.find(e=>e.key===key)||null;}
function ssChars(){const m={};for(const e of SS.idx){const c=m[e.charId]||(m[e.charId]={id:e.charId,name:e.charName||'Unnamed',people:e.people||'',arch:e.arch||'',level:0,last:0,saves:[]});c.saves.push(e);if(e.ts>c.last){c.last=e.ts;c.level=e.level;}}return Object.values(m).sort((a,b)=>b.last-a.last);}
function ssActiveKey(){try{return localStorage.getItem(SS_ACTIVE_KEY);}catch(e){return null;}}
function ssSetActive(key){try{localStorage.setItem(SS_ACTIVE_KEY,key);}catch(e){}}
function ssCharId(){if(typeof worldState!=='undefined'&&worldState){if(!worldState.charId)worldState.charId='c'+Date.now().toString(36);return worldState.charId;}return 'legacy';}
function ssMetaFrom(d,kind,slot){return {key:`${d.charId||'legacy'}_${kind}_${slot}`,charId:d.charId||'legacy',charName:d.pName||'Unnamed',people:(d.wS&&d.wS.people)||'',arch:d.arch||'',kind,slot,level:d.level,gold:d.gold,zone:d.zone,where:d.where,place:d.placeName||'',at:(d.wS&&typeof d.wS.gameTimeAbsMinutes==='number')?Math.floor(d.wS.gameTimeAbsMinutes):null,tod:(d.wS&&typeof d.wS.gameTimeMinutes==='number')?Math.floor(d.wS.gameTimeMinutes)%1440:null,ts:d.ts||Date.now(),size:0};} /* S489 — at, tod: the game's date when saved, for the slot's line */
// ═══ TWO SAVES (Session 456 — backlog K, Michael's A on #119, docs/design/online-play.md rule 1) ═══════════
// A save is two rows. The CHARACTER row is who you are and what you carry: attributes, level, health, skills,
// EQ, BAG, the stash, gold, the known words (spells, sigils, books, herbs), the journal, where you stand, and the
// worldState keys that describe the character (listed in SS_CHAR_WS: their look, their people, their counters,
// the tutorial's lines, who they have met, their standing and record, their rented room and coach seat). The
// WORLD row is the state of the places and things: QS and the quests' stages, the shops' buy-back stock, and
// every other worldState key — the clock, the towns, the story's flags, doors picked, boxes taken, lairs
// cleared, ships, routes, wars, markets — including any key added later and not named here. Solo play writes
// and reads both, exactly as the one row did; a later co-op build loads a guest's character row into the
// host's world row (_applyLoadData(c,w)). The index keeps one entry per slot at the character row's key;
// the world row sits beside it at ssWorldKey(key). Loading joins the two (ssJoinPayload), so a key read from
// either row still lands: moving a key between the lists is a change to what the next save writes, nothing more.
const SS_CHAR_WS={mount:1,relicArcs:1,register:1,roadAlms:1,charId:1,gatesWalked:1,shuttleCarry:1,look:1,people:1,stats:1,tut:1,met:1,speech:1,quests:1,guild:1,cold:1,knowing:1,unbound:1,masteries:1,varek:1,chapelAt:1,roadsWalked:1,wdisc:1,sighted:1,rubbings:1,sigilsRead:1,favor:1,factions:1,crime:1,crimes:1,church:1,refuse:1,rented:1,coachSeat:1,tutorialDone:1,journal:1,told:1,mapNotes:1,feastMeals:1,artifactTries:1,herbsKnown:1,dishesKnown:1,cup:1,fed:1,watered:1,rested:1,queasy:1,masterworks:1,arena:1,festivals:1,exposureSeen:1,licences:1,tithe:1}; /* S1495 — the metals you have made a Masterwork of */
const SS_WORLD_TOP={QS:1,merchantStock:1}; /* top-level fields of the one-row payload that are the world's; wS is divided by SS_CHAR_WS */
function ssWorldKey(key){return key+'~w';}
function ssSplitPayload(d){const c={},w={v:d.v,ts:d.ts,charId:d.charId};
  for(const k in d){if(k==='wS')continue;if(SS_WORLD_TOP[k])w[k]=d[k];else c[k]=d[k];}
  if(d.wS&&typeof d.wS==='object'){c.wS={};w.wS={};for(const k in d.wS){(SS_CHAR_WS[k]?c.wS:w.wS)[k]=d.wS[k];}}
  return {c,w};}
function ssJoinPayload(c,w){if(!w)return c;const d=Object.assign({},w,c);if(c.wS||w.wS)d.wS=Object.assign({},w.wS||{},c.wS||{});return d;}
function _buildSaveRows(){const d=_buildSavePayload();d.charId=ssCharId();d.ts=Date.now();return ssSplitPayload(d);}
// ── writing ──
// v80 S137 — the payload is data, never the scene. Quests and guild tasks park live handles on themselves
// (a lost person's NPC, a relic's mesh and light); three.js objects stringify through toJSON into whole
// scene-graph dumps (a 7 KB save became 62 KB), and anything circular threw. Both are skipped here.
const SS_RUNTIME_KEYS={_npc:1,_obj:1};
function ssEngineObj(v){return !!(v&&typeof v==='object'&&(v.isObject3D||v.isMaterial||v.isBufferGeometry||v.isGeometry||v.isTexture||v.isSkeleton||(typeof Node!=='undefined'&&v instanceof Node)));}
function ssStringify(d){SS.cut=[];
  const base=function(k,v){if(SS_RUNTIME_KEYS[k])return undefined;const raw=this?this[k]:v;if(ssEngineObj(raw)){SS.cut.push(k);return undefined;}return v;};
  try{return JSON.stringify(d,base);}
  catch(e){if(!(e instanceof TypeError))throw e;const seen=new WeakSet();
    const s=JSON.stringify(d,function(k,v){v=base.call(this,k,v);if(v&&typeof v==='object'){if(seen.has(v)){SS.cut.push('cycle:'+k);return undefined;}seen.add(v);}return v;});
    console.warn('save: cut circular references at',SS.cut);return s;}}
function ssWhy(e){if(!e)return 'unknown error';if(e.name==='QuotaExceededError')return 'the browser refused the space';return ((e.name&&e.name!=='Error')?e.name+': ':'')+String(e.message||e).slice(0,140);}
// ═══ THE PICTURE OF A SAVE (Session 653 — Michael's B on DECISION #199, the register with a picture) ═══
// Each save keeps a 320×180 JPEG of the view as it was written (about 15 KB), in its own row beside the save at
// ssPicKey(key); the index entry carries pic:1 when it has one. Not in the index itself: the index lives in
// localStorage, and a dozen pictures a character would bring a few characters to its quota, where a failed index
// write loses the list. The view is rendered and read in one task, so the canvas needs no preserveDrawingBuffer.
const SS_PIC_W=320,SS_PIC_H=180;
function ssPicKey(key){return key+'~p';}
function ssShot(){try{if(typeof REN==='undefined'||!REN||!scene||typeof CAM==='undefined'||!CAM)return null;
  REN.render(scene,CAM);const src=REN.domElement,sw=src.width,sh=src.height;if(!sw||!sh)return null;
  const cv=document.createElement('canvas');cv.width=SS_PIC_W;cv.height=SS_PIC_H;const k=Math.max(SS_PIC_W/sw,SS_PIC_H/sh),w=SS_PIC_W/k,h=SS_PIC_H/k; /* the middle of the view at 16:9 */
  cv.getContext('2d').drawImage(src,(sw-w)/2,(sh-h)/2,w,h,0,0,SS_PIC_W,SS_PIC_H);const url=cv.toDataURL('image/jpeg',.72);return /^data:image\/jpeg/.test(url)?url:null;}catch(e){return null;}}
function ssPic(key){const m=ssEntry(key);if(m&&!m.pic)return Promise.resolve(null);return ssGet(ssPicKey(key)).catch(()=>null);}
function ssPutPic(key,url){if(!url||typeof url!=='string'||!/^data:image\/jpeg;base64,/.test(url)||url.length>200000)return Promise.resolve(false); /* a picture lost is never a save lost */
  return ssPut(ssPicKey(key),url).then(()=>{SS.cache[ssPicKey(key)]=url;return true;}).catch(()=>false);}
// S951 — a write points Continue at itself only if nothing was loaded while it was in flight: a slow autosave that lands after
// you load another save from the menu kept the save but pointed Continue back at the one you left (QA, 14 Oct). Every load
// passes through _applyLoadData, which counts it.
let _ssLoadGen=0;
function ssWrite(kind,slot,label){let meta,str,wstr,pic=null;const lg=_ssLoadGen;
  if(SS.unmaking)return Promise.resolve(null); /* S1367 — nothing is written while the world is unmade */
  return Promise.resolve().then(()=>{const r=_buildSaveRows();pic=ssShot(); /* S662 — the rows (and the place's name) are read before the picture, which takes 2–3 s on a slow GL and ran out the threshold's 3 s (SS_THRESHOLD) */ str=ssStringify(r.c);wstr=ssStringify(r.w);meta=ssMetaFrom(ssJoinPayload(r.c,r.w),kind,slot);meta.size=str.length+wstr.length;meta.v=SAVE_VERSION;
      const rows=()=>ssPut(ssWorldKey(meta.key),wstr).then(()=>ssPut(meta.key,str)); /* S658 — a write the store refuses once is tried once more on a fresh connection before the player is told it failed (main's first menu save failed so on CI, 8 Oct, and the next went through); the first refusal is kept in SS.retried */
      return rows().catch(e=>{SS.retried={ts:Date.now(),why:ssWhy(e),kind};console.warn('save: retrying once after',e);if(SS.db){try{SS.db.close();}catch(_){}SS.db=null;}return rows();}).then(()=>ssPutPic(meta.key,pic)).then(ok=>{if(ok){meta.pic=1;meta.picSize=pic.length;}else ssDel(ssPicKey(meta.key));});}) /* Session 456 — the world row first: a v3 character row with no world beside it is the failure the load names */
    .then(()=>{SS.lastErr=null;SS.cache[meta.key]=str;SS.cache[ssWorldKey(meta.key)]=wstr;SS.idx=SS.idx.filter(e=>e.key!==meta.key);SS.idx.push(meta);ssSaveIndex();if(_ssLoadGen===lg)ssSetActive(meta.key);if(label!==false)showMsg(label||`💾 Saved — ${kind==='auto'?'autosave':'slot '+(slot+1)}.`,'#c8e88a');return meta;})
    .catch(e=>{const why=ssWhy(e);SS.lastErr={ts:Date.now(),why,kind};console.error('save',e);try{addLog('⚠',`Save failed (${kind==='auto'?'autosave':'slot '+(slot+1)}): ${why}`);}catch(_){}showMsg('⚠ Save failed — '+why,'#e88a8a');return null;});}
function saveToSlot(n){return ssWrite('manual',n);}
function ssAutosave(){const cid=ssCharId();const autos=SS.idx.filter(e=>e.charId===cid&&e.kind==='auto').sort((a,b)=>a.ts-b.ts);let slot=0;const used=new Set(autos.map(a=>a.slot));for(let i=0;i<SS_AUTO;i++){if(!used.has(i)){slot=i;break;}if(i===SS_AUTO-1)slot=autos[0].slot;}
  return ssWrite('auto',slot,'💾 Autosaved.');}
function saveGame(force){if(typeof worldState==='undefined'||!worldState)return;const now=Date.now();if(!force&&SS.lastAuto&&now-SS.lastAuto<90000)return; /* the ring holds distinct moments, not five saves from one minute */ SS.lastAuto=now;ssAutosave();}
function ssDelete(key){SS.idx=SS.idx.filter(e=>e.key!==key);ssSaveIndex();if(ssActiveKey()===key){const c=ssChars()[0];const n=c?c.saves.sort((a,b)=>b.ts-a.ts)[0]:null;if(n)ssSetActive(n.key);else{try{localStorage.removeItem(SS_ACTIVE_KEY);}catch(e){}}}return Promise.all([ssDel(key),ssDel(ssWorldKey(key)),ssDel(ssPicKey(key))]).then(r=>r[0]);}
function ssDeleteChar(charId){const keys=SS.idx.filter(e=>e.charId===charId).map(e=>e.key);return Promise.all(keys.map(ssDelete));}
// ── reading ──
// Session 456 — ssLoadRows gives the two rows {c,w}; ssLoad gives them joined, the one-row shape every caller reads.
// A one-row save (v1, v2) the boot's split has not reached is split in memory and loads the same. A v3 character
// row with no world row beside it loads alone: the character into a fresh world (the shape a guest's load takes).
function ssVersionOk(v){return v===SAVE_VERSION||v===2||v===1;}
function ssLoadRows(key){return ssGet(key).catch(e=>{console.error('load',e);showMsg('⚠ Could not read that save — '+ssWhy(e),'#e88a8a');return undefined;}).then(raw=>{if(raw===undefined)return null;if(!raw){showMsg('⚠ That save is missing.','#e88a8a');return null;}let d;try{d=JSON.parse(raw);}catch(e){showMsg('⚠ Save data corrupted.','#e88a8a');return null;}
  if(!d||!ssVersionOk(d.v)){showMsg('⚠ Save version mismatch.','#e8c88a');return null;}
  if(d.v<3)return ssSplitPayload(d);
  return ssGet(ssWorldKey(key)).catch(()=>null).then(wraw=>{let w=null;if(wraw){try{w=JSON.parse(wraw);}catch(e){w=null;}}
    if(!w){console.warn('load: no world row beside',key);showMsg('⚠ No world was saved with this character — the world starts fresh.','#e8c88a');}return {c:d,w:w||null};});});}
function ssLoad(key){return ssLoadRows(key).then(r=>r&&ssJoinPayload(r.c,r.w));}
// v80 S137 — saves from before S137 carry scene-graph dumps where live handles were, and 'spawned'
// flags whose NPC, pickup or camp no longer exists after a load: the quest could never finish.
function ssSanitizeLoaded(){
  /* S1849 — a Wooden Staff saved before the implements (one hand, spellPower) is the Staff of no school now, in hand, in the bag and in the stash */
  if(typeof implementMigrate==='function'){if(typeof EQ!=='undefined'&&EQ.weapon)EQ.weapon=implementMigrate(EQ.weapon);if(typeof EQ!=='undefined'&&EQ.offhand)EQ.offhand=implementMigrate(EQ.offhand);
    if(typeof BAG!=='undefined')for(let i=0;i<BAG.length;i++)BAG[i]=implementMigrate(BAG[i]);
    const ST=typeof stashBag!=="undefined"?stashBag:null;if(Array.isArray(ST))for(let i=0;i<ST.length;i++)ST[i]=implementMigrate(ST[i]);}
  const Q=worldState.quests;if(Array.isArray(Q))for(const q of Q){if(!q)continue;delete q._npc;delete q._obj;if(q.turnedIn||q.done||!q.data)continue;
    if(q.kind==='find'&&q.data.spawned&&!q.data.found)q.data.spawned=false;
    if(q.kind==='road'&&q.data.spawned&&(q.data.have||0)<(q.data.count||0))q.data.spawned=false;}
  const G=worldState.guild;if(G&&typeof G==='object')for(const g in G){const t=G[g]&&G[g].active;if(!t)continue;delete t._obj;
    if((t.kind==='beast'||t.kind==='wizard'||t.kind==='creature')&&t.spawned&&!t.done)t.spawned=false;
    if(t.kind==='raid'&&t.spawned&&(t.have||0)<(t.count||0))t.spawned=false;}
  /* S674 — the foes a job raised (a guild task's beast or raiders, a road quest's band) are raised again by the loaded job
     when you come near, as on a fresh page; the ones from before the load go, or a load made before the spawn doubles them
     (two Shore Wisps, one id). The duel's rival is the duel's own and stays. */
  const ZW=typeof ZONES!=='undefined'&&ZONES.world&&ZONES.world.enemies;if(ZW)for(let i=ZW.length-1;i>=0;i--){const e=ZW[i];if(!e||!(e._guildTag||(e._questTag&&!e._duel)))continue;
    e.dead=true;try{if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);}catch(err){}ZW.splice(i,1);}
  /* S695 — a site's beasts (a lair's, a camp's, a glade's) are the site's, raised by its builder from the save's worldState.lairs:
     a loaded site is put down and built again as you come near, so a load gives them back as they were when you saved, not as
     you left them (a wounded Marsh Hag stayed wounded through a death and a load, and her dead wolves stayed dead). */
  if(typeof SETTLE!=='undefined'&&typeof disposeSettlement==='function')for(const [id,S] of [...SETTLE])if(S&&S.creatures&&(S.creatures.length||S._deadMarked))disposeSettlement(id);
}
// ── v80 S139: a character as a file, out of the browser and back ──
// One file holds a character's saves as they are stored, so it survives a cleared profile, a new
// machine, or a browser that loses its IndexedDB. Import never overwrites: it lands as a new
// character when its own id is already here.
const SS_FILE='the-old-gates/character',SS_FILE_WORLD='the-old-gates/world',SS_FILE_MAX=48*1024*1024,SS_FILE_SAVES=64;
function ssSlug(t){return String(t||'character').normalize('NFKD').replace(/[^\w-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,40)||'character';}
// Session 456 — two files, one a row: the CHARACTER file (`the-old-gates/character`, v2) holds the character rows alone,
// no world state in it, and is what a friend would carry into a host's world; the WORLD file (`the-old-gates/world`)
// holds the world rows of the same slots. ⇱ Export writes the first, ⇱ World the second. Import takes either, or both
// at once, and pairs them by character id, kind and slot. A v1 file (one-row saves) still imports: each row is split.
function ssReadRowsQuiet(key){return ssGet(key).then(raw=>{if(!raw)return null;let d;try{d=JSON.parse(raw);}catch(e){return null;}if(!d||typeof d!=='object'||!ssVersionOk(d.v))return null;
  if(d.v<3){d.v=SAVE_VERSION;return ssSplitPayload(d);}
  return ssGet(ssWorldKey(key)).catch(()=>null).then(wraw=>{let w=null;if(wraw){try{w=JSON.parse(wraw);}catch(e){w=null;}}return {c:d,w};});}).catch(()=>null);}
function ssDownload(str,name){const url=URL.createObjectURL(new Blob([str],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>{try{URL.revokeObjectURL(url);}catch(e){}},8000);}
function ssExportChar(charId,world){
  const c=ssChars().find(x=>x.id===charId);if(!c)return Promise.resolve(false);
  const rows=c.saves.slice().sort((a,b)=>a.ts-b.ts);
  return Promise.all(rows.map(e=>ssReadRowsQuiet(e.key).then(r=>{if(!r)return null;const row=world?r.w:r.c;if(!row)return null;const o={kind:e.kind,slot:e.slot,ts:e.ts,level:e.level,gold:e.gold,zone:e.zone,data:ssStringify(row)};return (world?Promise.resolve(null):ssPic(e.key)).then(pic=>{if(pic)o.pic=pic;return o;});})))
    .then(got=>{const keep=got.filter(Boolean);
      if(!keep.length)throw new Error(world?'no world was saved with those saves':'those saves could not be read');
      const doc={format:world?SS_FILE_WORLD:SS_FILE,v:world?1:2,build:ssBuildTag(),exported:Date.now(),char:{id:c.id,name:c.name,people:c.people||'',arch:c.arch||'',level:c.level},saves:keep};
      const str=JSON.stringify(doc);
      ssDownload(str,`the-old-gates_${ssSlug(c.name)}_${world?'world':'lv'+(c.level||1)}_${new Date().toISOString().slice(0,10)}.json`);
      const what=world?`${c.name}'s world`:c.name;
      showMsg(`💾 ${what} exported — ${keep.length} save${keep.length===1?'':'s'}, ${(str.length/1024).toFixed(0)} KB.${world?'':' The world is its own file (⤱ World).'}`,'#c8e88a');
      try{addLog('💾',`${what} exported to a file (${keep.length} saves).`);}catch(e){}
      return true;})
    .catch(e=>{console.error('export',e);showMsg('⚠ Export failed — '+(e&&e.message||ssWhy(e)),'#e88a8a');return false;});
}
function ssExportWorld(charId){return ssExportChar(charId,true);}
function ssReadFileText(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result||''));fr.onerror=()=>rej(fr.error||new Error('the file could not be read'));fr.readAsText(file);});}
function ssImportFile(file){return ssImportFiles(file?[file]:[]);}
function ssImportFiles(files){
  files=Array.from(files||[]).filter(Boolean);if(!files.length)return Promise.resolve(null);
  const big=files.find(f=>f.size>SS_FILE_MAX);if(big){showMsg('⚠ Import failed — that file is far too large to be a character.','#e88a8a');return Promise.resolve(null);}
  return Promise.all(files.map(ssReadFileText))
    .then(texts=>{const docs=texts.map(text=>{let doc;try{doc=JSON.parse(text);}catch(e){throw new Error('that file is not a character export');}
        if(!doc||(doc.format!==SS_FILE&&doc.format!==SS_FILE_WORLD)||!Array.isArray(doc.saves))throw new Error('that file is not a character export');return doc;});
      {const u=ssUnmadeAt();if(u&&docs.some(d=>!(d.exported>=u)))throw new Error(SS_GONE);} /* S1367 — Michael's A on #650: a file made before the unmaking is refused */
      const chars=docs.filter(d=>d.format===SS_FILE),worlds=docs.filter(d=>d.format===SS_FILE_WORLD);
      const taken=new Set(SS.idx.map(e=>e.charId));const idMap={},nameOf={};let skipped=0;const metas=[];const written=new Set();
      const cidFor=(doc)=>{const src=(doc.char&&doc.char.id)||null;if(src&&idMap[src])return idMap[src];let cid=src||('c'+Date.now().toString(36)),fresh=false;
        if(taken.has(cid)){cid='c'+Date.now().toString(36)+Math.floor(Math.random()*90+10);fresh=true;} /* already here: a second character, not an overwrite */
        taken.add(cid);if(src)idMap[src]=cid;idMap[cid]=cid;nameOf[cid]=((doc.char&&doc.char.name)||'Imported')+(fresh?' (imported)':'');return cid;};
      const slotFree=(cid,kind,slot)=>!SS.idx.some(e=>e.charId===cid&&e.kind===kind&&e.slot===slot)&&!written.has(cid+'_'+kind+'_'+slot);
      const pick=(cid,kind,want)=>{const max=kind==='auto'?SS_AUTO:SS_MANUAL;if(want>=0&&want<max&&slotFree(cid,kind,want))return want;for(let i=0;i<max;i++)if(slotFree(cid,kind,i))return i;return -1;};
      // the character files first: each row a character (v3) or a one-row save (v1, v2) that is split here
      let chain=Promise.resolve();
      for(const doc of chars){const cid=cidFor(doc),name=nameOf[cid];
        for(const r of doc.saves.filter(r=>r&&typeof r.data==='string').slice(0,SS_FILE_SAVES)){chain=chain.then(()=>{
          let d;try{d=JSON.parse(r.data);}catch(e){skipped++;return;}
          if(!d||typeof d!=='object'||!ssVersionOk(d.v)){skipped++;return;}
          const kind=r.kind==='auto'?'auto':'manual';const slot=pick(cid,kind,r.slot|0);if(slot<0){skipped++;return;}
          let c=d,w=null;if(d.v<3){d.v=SAVE_VERSION;const sp=ssSplitPayload(d);c=sp.c;w=sp.w;}
          c.charId=cid;if(c.wS&&typeof c.wS==='object')c.wS.charId=cid;if(w)w.charId=cid;
          const str=ssStringify(c);const meta=ssMetaFrom(c,kind,slot);meta.charName=name;meta.v=SAVE_VERSION;meta.size=str.length;written.add(cid+'_'+kind+'_'+slot);
          const wk=ssWorldKey(meta.key);const putW=w?ssStringify(w):null;
          return (putW?ssPut(wk,putW).then(()=>{SS.cache[wk]=putW;meta.size+=putW.length;}):Promise.resolve()).then(()=>ssPut(meta.key,str)).then(()=>ssPutPic(meta.key,r.pic)).then(ok=>{if(ok){meta.pic=1;meta.picSize=r.pic.length;}}).then(()=>{SS.cache[meta.key]=str;SS.idx=SS.idx.filter(e=>e.key!==meta.key);SS.idx.push(meta);metas.push(meta);});});}}
      // then the world files: each row beside the character row of the same id, kind and slot (an id renamed above follows the rename)
      let wrows=0;const orphan=[];
      for(const doc of worlds){const src=(doc.char&&doc.char.id)||null;const cid=(src&&idMap[src])||src;if(!cid){skipped++;continue;}
        for(const r of doc.saves.filter(r=>r&&typeof r.data==='string').slice(0,SS_FILE_SAVES)){chain=chain.then(()=>{
          let w;try{w=JSON.parse(r.data);}catch(e){skipped++;return;}
          if(!w||typeof w!=='object'||!ssVersionOk(w.v)){skipped++;return;}
          const kind=r.kind==='auto'?'auto':'manual';const key=`${cid}_${kind}_${r.slot|0}`;const meta=ssEntry(key);
          if(!meta)orphan.push(key);
          w.charId=cid;w.v=SAVE_VERSION;const str=ssStringify(w);const wk=ssWorldKey(key);
          return ssPut(wk,str).then(()=>{SS.cache[wk]=str;wrows++;if(meta){meta.v=SAVE_VERSION;meta.size=(meta.size||0)+str.length;}});});}}
      return chain.then(()=>{if(!metas.length&&!wrows)throw new Error('none of those saves could be read');
        ssSaveIndex();
        // a character row with no world row beside it loads into a fresh world: say so, once
        return Promise.all(metas.map(m=>ssGet(ssWorldKey(m.key)).catch(()=>null))).then(ws=>{const noWorld=ws.filter(x=>!x).length;
          const names=[...new Set(chars.map(d=>nameOf[idMap[(d.char&&d.char.id)||'']]).filter(Boolean))];const who=names.join(', ')||(worlds[0]&&worlds[0].char&&worlds[0].char.name)||'World';
          let msg=`📂 ${who} imported — ${metas.length?metas.length+' save'+(metas.length===1?'':'s'):''}${metas.length&&wrows?', ':''}${wrows?wrows+' world row'+(wrows===1?'':'s'):''}${skipped?`, ${skipped} skipped`:''}.`;
          if(noWorld)msg+=` ${noWorld===metas.length?'No world came with them':noWorld+' of them have no world'} — import the world file too (⤱ World), or they start in a fresh one.`;
          if(orphan.length&&!metas.length)msg+=` ${orphan.length} world row${orphan.length===1?' has':'s have'} no character here yet; import the character file.`;
          msg+=' Load from this menu.';showMsg(msg,'#c8e88a');
          try{addLog('📂',`${who} imported from a file (${metas.length} saves${wrows?', '+wrows+' world rows':''}${skipped?', '+skipped+' skipped':''}).`);}catch(e){}
          return metas;});});})
    .catch(e=>{if(e&&e.message===SS_GONE){showMsg(SS_GONE,'#9a9a92');return null;}console.error('import',e);showMsg('⚠ Import failed — '+(e&&e.message||ssWhy(e)),'#e88a8a');return null;});
}
function ssPickImport(){ /* the browser's own picker; nothing is read until a file is chosen. Several at once: a character file and its world file */
  const inp=document.createElement('input');inp.type='file';inp.accept='.json,application/json';inp.multiple=true;inp.style.display='none';
  inp.onchange=()=>{const fs=inp.files?Array.from(inp.files):[];inp.remove();if(fs.length)ssImportFiles(fs).then(()=>renderSLSlots());};
  document.body.appendChild(inp);inp.click();
}
function hasAnySave(){return SS.idx.length>0;}
function getSlotMeta(key){return ssEntry(key);}
function getActiveSlot(){return ssActiveKey();}
function setActiveSlot(key){ssSetActive(key);}
function loadFromSlot(key){return ssLoad(key);} // async now: a Promise of the payload
// ── first boot: move the old localStorage slots into the store ──
function ssMigrate(){ssLoadIndex();const moves=[];if(SS_NS)return Promise.resolve(); /* S3055 — a jump never moves the player's old slots */try{for(let n=0;n<10;n++){const raw=localStorage.getItem('DOS_save_'+n);if(!raw)continue;let d;try{d=JSON.parse(raw);}catch(e){continue;}d.charId=d.charId||'legacy';const meta=ssMetaFrom(d,'manual',n);meta.charName=d.pName||'Earlier saves';meta.size=raw.length;
      moves.push(ssPut(meta.key,JSON.stringify(d)).then(()=>{SS.idx=SS.idx.filter(e=>e.key!==meta.key);SS.idx.push(meta);ssSaveIndex();localStorage.removeItem('DOS_save_'+n);}).catch(()=>{}));}
  }catch(e){}
  return Promise.all(moves).then(()=>{try{const oldActive=localStorage.getItem('DOS_save_active');if(oldActive!==null&&!ssActiveKey()){const m=SS.idx.find(e=>e.charId==='legacy'&&e.kind==='manual'&&e.slot===parseInt(oldActive));if(m)ssSetActive(m.key);}}catch(e){}try{localStorage.removeItem('DOS_save_active');}catch(e){}})
    .then(()=>ssSplitStored().catch(e=>{console.warn('save split',e);return 0;})).then(()=>{SS.ready=true;return SS.idx;});}
// Session 456 — every one-row save in the store becomes two rows holding the same state (only `v` changes). The world
// row is written first, then the character row over the old one; a row that cannot be read or written is left as it
// was, and loads through ssLoadRows' in-memory split. Lossless: ssJoinPayload(ssSplitPayload(d)) is d.
function ssSplitStored(){const old=SS.idx.filter(e=>!(e.v>=SAVE_VERSION));if(!old.length)return Promise.resolve(0);let n=0;
  return old.reduce((chain,e)=>chain.then(()=>ssGet(e.key).then(raw=>{if(!raw)return;let d;try{d=JSON.parse(raw);}catch(_){return;}if(!d||typeof d!=='object'||!ssVersionOk(d.v))return;
      if(d.v>=SAVE_VERSION){e.v=d.v;return;}
      d.v=SAVE_VERSION;const r=ssSplitPayload(d);const cs=ssStringify(r.c),ws=ssStringify(r.w);
      return ssPut(ssWorldKey(e.key),ws).then(()=>ssPut(e.key,cs)).then(()=>{delete SS.cache[e.key];delete SS.cache[ssWorldKey(e.key)];e.v=SAVE_VERSION;e.size=cs.length+ws.length;n++;});}).catch(err=>console.warn('save split',e.key,err))),Promise.resolve())
    .then(()=>{ssSaveIndex();if(n)console.log('saves: split '+n+' one-row save'+(n===1?'':'s')+' into character and world');return n;});}

// S475 — a save's place, for the slot list (the critic, 4 Oct: every open-world save read "the open country"). Indoors
// activeZoneId stays 'world' and px/pz are the room's, so a house names its site; outdoors the nearest loaded place, by
// name inside its pad, "near" it within 1,500; underground the gate's name. '' falls back to the zone's label.
let SS_THRESHOLD=null; /* S627 — {name,x,z,t}: the door going down saves you at its threshold, so that save is named for the door, not the nearest town */
function ssPlaceName(){try{
  if(activeZoneId==='dungeon')return (currentPortal&&currentPortal.name)||'';
  if(SS_THRESHOLD&&activeZoneId==='world'&&performance.now()-SS_THRESHOLD.t<3000&&Math.hypot(px-SS_THRESHOLD.x,pz-SS_THRESHOLD.z)<8)return SS_THRESHOLD.name;
  if(activeZoneId!=='world'||typeof WORLD==='undefined')return '';
  if(currentHouse){const sid=currentHouse.siteId||(currentHouse.parent&&currentHouse.parent.siteId),t=sid&&WORLD.siteAnywhere(sid);return [currentHouse.name,t&&t.name].filter(Boolean).join(', ');}
  let best=null,bd=1e9;for(const t of WORLD.SITES){if(!t||!t.name)continue;const d=Math.hypot(px-t.x,pz-t.z);if(d<bd){bd=d;best=t;}}
  if(!best)return '';return bd<(best.pad||40)+40?best.name:bd<1500?'near '+best.name:'';
}catch(e){return '';}}
function ssBuildTag(){const m=/build (s\d+)/.exec((document.getElementById('cbar')||{}).textContent||'');return m?m[1]:'';}
function _buildSavePayload(){
  return {
    v:SAVE_VERSION, ts:Date.now(),
    xp,level,xpNext,kills,gold,
    PHP,maxHP,mana,maxMana,stamina:Math.min(stamina,_baseMaxStamina()+effMaxStamina()-maxStamina),maxStamina:_baseMaxStamina(), // S325 — never a herb's borrowed stamina
    ATTRS:{...ATTRS}, lvAct:{...lvAct},
    skills:JSON.parse(JSON.stringify(skillsReady())), majors:skillMajors.slice(), minors:skillMinors.slice(), levelMarks, levelUps:{...levelUps}, /* S952 — the level's marks and this level's skill-ups */ /* S941 — the character's skills (character row) */
    EQ:Object.fromEntries(Object.entries(EQ).map(([k,v])=>[k,_serItem(v)])),
    BAG:BAG.map(_serItem),
    // v61d4 — Persist stash inventory. Same _serItem serialization as BAG.
    // Migration-safe on load (defaults to [] if absent in older saves).
    stash:stashBag.map(_serItem),
    // v68 — buy-back overlay: per-merchant arrays of sold items. Serialize each
    // item; migration-safe → {} on load. buyPrice + _boughtBack survive via the
    // _serItem whitelist additions.
    merchantStock:Object.fromEntries(Object.entries(merchantStock).map(([k,arr])=>[k,(arr||[]).map(_serItem)])),
    knownWords:{...knownWords},
    touchedSigils:[...touchedSigils],
    activeSpellId,
    spellBook:spellBook.map(b=>({...b})),activeSpell:bookSync(),formsGranted:[...formsGranted], /* S1574 — magic B's book */
    QS:JSON.parse(JSON.stringify(QS)),
    uQ:[...untrackedQuests],
    HERB_CONSUME_COUNTS:{...HERB_CONSUME_COUNTS},
    WM_discovered:{...WM.discovered},
    booksRead:[...booksRead],
    seenFoes:[...seenEnemyTypes], /* S2962 — the kinds you have killed, so a load does not write their First blood again */
    arch:(typeof playerArchetype!=='undefined'?playerArchetype:''),charId:(typeof worldState!=='undefined'&&worldState&&worldState.charId)||null, // v80 S136
    wS:{...worldState}, // v61ad: worldState flags (ashenmoorBurned, ashenmoorPending, commissioned, bramBodyRead)
    // v61at: character-creator persistence. metNPCs is a Set, serialize as
    // an array; restored back into a Set on load.
    pName:playerName, pArch:playerArchetype, mN:[...metNPCs],
    zone:activeZoneId, px, pz, yaw,
    // v80 — a world game saved underground or indoors comes back to the world at the door you'd come out of
    worldGame:(typeof WORLD!=='undefined'),
    // v80 — WHERE you are, as a place that regenerates from its id: the world, a house (by id), or a dungeon (by seed and floor)
    where:(function(){try{
      if(currentHouse&&currentHouse.id)return {kind:'house',id:currentHouse.id,parent:currentHouse.parent&&currentHouse.parent.id||null,site:currentHouse.siteId||null,x:px,z:pz,yaw,jumpY,door:{x:currentHouse.exitX,z:currentHouse.exitZ,yaw:currentHouse.exitYaw||0}};
      if(activeZoneId==='dungeon'&&currentPortal){const p=(typeof WORLD!=='undefined')&&WORLD.dungeonPos[currentPortal.seed];return {kind:'dungeon',seed:currentPortal.seed,floor:currentFloor||1,x:px,z:pz,yaw,jumpY,gone:dunGone(),door:p?{x:p.x,z:p.z+3,yaw:0}:null};}
      if(activeZoneId==='world')return {kind:'world',x:px,z:pz,yaw};
    }catch(e){}return null;})(),
    placeName:ssPlaceName(), /* S475 — the slot list's label: the town, near one, a house in one, or the gate */
    itemsV:1, /* S2752 — the items' numbers are kept as saved: the v56/v57/v61v recomputes in _applyLoadData run only on a save without this */
  };
}



function _applyLoadData(d,w){
  _ssLoadGen++; /* S951 — a write still in flight no longer points Continue at itself (ssWrite) */
  if(w)d=ssJoinPayload(d,w); /* Session 456 — the character row and the world row; one joined payload, or an old one-row save, is d alone */
  const _itemsOld=!(d.itemsV>=1); /* S2752 — a save written before S2752: its weapons' attack, prices and weights are rebuilt from the tables once, as every load did; after, an item keeps what it was made with */
  _castMin=null; /* S685 — a load starts the caster's count afresh, so a cast made after loading rolls as it did after the save (casterRand) */
  xp=d.xp||0; level=d.level||1; xpNext=d.xpNext||200;
  kills=d.kills||0; gold=d.gold||0;
  maxHP=d.maxHP||100; PHP=d.PHP||maxHP; /* S335 — clamped to the worn maximum once the gear is back, below */
  maxMana=d.maxMana||100; mana=d.mana||maxMana;
  ACTIVE_BUFFS.length=0; // S325 — as the note at the end of this function always said: buffs don't survive a load (a Stonecress still running would take its share off the loaded maximum)
  maxStamina=d.maxStamina||100; stamina=d.stamina||maxStamina;
  if(d.ATTRS)Object.assign(ATTRS,d.ATTRS);
  if(d.lvAct)Object.assign(lvAct,d.lvAct);
  // v61at: character-creator persistence. Pre-v61at saves have no pName /
  // pArch / mN, so we fall back to defaults. metNPCs comes back as an
  // array and gets re-Set'd; clearing first protects against reloading
  // mid-session and inheriting stale entries.
  if(d.pName) playerName=d.pName;
  if(d.pArch) playerArchetype=d.pArch;
  /* S941 — skills (skills and perks A): a character saved before them is migrated once, from its archetype and level */
  if(d.skills&&typeof d.skills==='object'){skillsInit(playerArchetype,1);for(const id in SKILLS){const s=d.skills[id];if(s&&typeof s.lv==='number')SKILLS[id]={lv:Math.max(1,Math.min(100,s.lv|0)),p:Math.max(0,+s.p||0)};}
    if(Array.isArray(d.majors))skillMajors=d.majors.filter(k=>SKILL_DEF[k]);if(Array.isArray(d.minors))skillMinors=d.minors.filter(k=>SKILL_DEF[k]);}
  else skillsInit(playerArchetype,level);
  /* S952 — the level on marks: a character saved before them keeps its banked xp as marks, in proportion */
  levelUps={};if(d.levelUps&&typeof d.levelUps==='object')for(const id in d.levelUps)if(SKILL_DEF[id]&&d.levelUps[id]>0)levelUps[id]=d.levelUps[id]|0;
  if(typeof d.levelMarks==='number'&&d.levelMarks>=0)levelMarks=d.levelMarks;
  else levelMarks=Math.min(marksNeeded(level),Math.max(0,(d.xp||0)/(d.xpNext||200))*marksNeeded(level));
  luPts={};_lvlReadyShown=false;
  metNPCs.clear();
  if(Array.isArray(d.mN)) d.mN.forEach(n=>metNPCs.add(n));
  // v54 migration: rings, amulets, and shields used to have defMult=0 and so saved items have no `def`.
  // Recompute from ARMOR_TYPES lookup + item's stored tier. Idempotent — only upgrades def upwards, so
  // it won't clobber a correctly-rolled item with a smaller one. Skips torches (slot:offhand without shieldType).
  function _migrateAccessoryDef(it){
    if(!it||it.type!=='equip'||!it.tier)return;
    let typeObj=null;
    if(it.shieldType==='shield') typeObj=ARMOR_TYPES.find(t=>t.type==='Buckler');
    else if(it.slot==='amulet')   typeObj=ARMOR_TYPES.find(t=>t.type==='Amulet');
    else if(it.slot==='ring')     typeObj=ARMOR_TYPES.find(t=>t.type==='Ring');
    if(!typeObj||!typeObj.defMult)return;
    const tier=Math.max(1,Math.min(10,it.tier|0));
    const newDef=Math.max(1,Math.round((TIER_BASE_DEF[tier]||0)*typeObj.defMult));
    if(!it.def||it.def<newDef) it.def=newDef;
  }
  // v56 migration: weapon damage curve softened. Recompute atk range for tiered weapons from the
  // new TIER_BASE_ATK + weaponShape's atkMult. Unlike the accessory def migration this can both
  // reduce and raise values — the softening means most existing weapons will now hit for less.
  // Only touches items that have both `tier` and `weaponShape` (skips legacy hand-crafted items
  // like the Rusty Sword which don't have a shape but do have hardcoded atk).
  function _migrateWeaponAtk(it){
    if(!_itemsOld||!it||it.type!=='equip'||!it.atk||!it.tier||!it.weaponShape)return;
    // v61v: Rusty Sword has a bespoke [5,9] range — wider spread than the generic
    // tier-1 sword formula would produce ([6,7]). Skip it by name so the migration
    // doesn't flatten the "inconsistent junk" character back into a clean statline.
    if(it.name==='Rusty Sword'){ it.atk=[5,9]; return; }
    const typeObj=WEAPON_TYPES.find(t=>t.shape===it.weaponShape);
    if(!typeObj||!typeObj.atkMult)return;
    const tier=Math.max(1,Math.min(10,it.tier|0));
    const base=TIER_BASE_ATK[tier];
    if(!base)return;
    const newLo=Math.round(base*typeObj.atkMult[0]);
    const newHi=Math.round(base*typeObj.atkMult[1]);
    it.atk=[newLo,newHi];
    if(it.quality&&typeof FORGE_QUALITY!=='undefined'&&FORGE_QUALITY[it.quality])it.atk=it.atk.map(v=>Math.round(v*FORGE_QUALITY[it.quality].mult)); /* S1495 — a Fine or Masterwork blade keeps its step */
    if(it.tempers&&typeof temperApply==='function'){it.baseAtk=it.atk.slice();const n=it.tempers;it.tempers=n-1;temperApply(it);} /* S1494 — a tempered blade keeps its tempers */
  }
  // v57 migration: price curve + requirement curve updated. Recompute buyPrice from TIER_VALUE
  // and reqVal from MATERIALS (weapons) or ARMOR_FORT_REQ (armor). Replaces stored values outright
  // since the curves changed in both directions at different tiers.
  function _migrateItemValueAndReq(it){
    if(!it||it.type!=='equip'||!it.tier)return;
    const tier=Math.max(1,Math.min(10,it.tier|0));
    // Weapon path
    if(it.atk && it.weaponShape){
      const typeObj=WEAPON_TYPES.find(t=>t.shape===it.weaponShape);
      if(_itemsOld && typeObj && typeof TIER_VALUE!=='undefined'){
        it.buyPrice=Math.max(3, Math.round(TIER_VALUE[tier]*typeObj.atkMult[1]));
      }
      // Material-derived might req
      const mat=MATERIALS.find(m=>m.tier===tier);
      if(mat){ it.reqAttr=mat.reqAttr||null; it.reqVal=mat.reqVal||0; }
      return;
    }
    // Armor/shield/accessory path
    if(it.slot && it.slot!=='weapon' && !it.cloak){ // S564 — a cloak keeps its own price and needs nothing
      const typeObj=armorTypeOf(it); /* S564 — a light or robe piece by its line, not as the heavy piece of its slot */
      if(_itemsOld && typeObj && typeof TIER_VALUE!=='undefined'){
        it.buyPrice=armorPrice(tier,typeObj);
      }
      // Fortitude req from table — only T3+ (Finesse for the light line, Intelligence for robes)
      Object.assign(it,armorReq(tier,typeObj));
    }
  }
  // v61v migration: weight table scaled up. _serItem bakes `weight` into every save,
  // so pre-v61v saves keep their old lightweight values unless we explicitly rewrite
  // them. Replaces the stored weight outright — no "only upgrade" guard because the
  // scale changed in one direction (up) and partial values leave the player in a
  // confused mixed state. Three paths:
  //   1. Named starter items — match by name (they have no tier/slot).
  //   2. Crafted weapons — look up by weaponShape in WEAPON_TYPES.
  //   3. Crafted armor/accessories — look up by slot (shields via shieldType) in ARMOR_TYPES.
  function _migrateItemWeight(it){
    if(!_itemsOld||!it)return;
    // 1. Starter kit — legacy hand-rolled items with no slot/tier
    const STARTER_WEIGHTS = {
      'Rusty Sword':3, 'Tattered Tunic':2, 'Worn Breeches':2, 'Leather Boots':1,
    };
    if(STARTER_WEIGHTS[it.name]!==undefined){ it.weight=STARTER_WEIGHTS[it.name]; return; }
    if(it.type!=='equip') return;
    // 2. Crafted weapons — by shape
    if(it.weaponShape){
      const typeObj=WEAPON_TYPES.find(t=>t.shape===it.weaponShape);
      if(typeObj && typeObj.weight!==undefined){ it.weight=typeObj.weight; return; }
    }
    // 3. Crafted armor/accessories — by slot (or shieldType for shields)
    if(it.slot && !it.cloak){
      const typeObj=armorTypeOf(it); /* S564 — by its line */
      if(typeObj && typeObj.armorW!==undefined){ it.weight=typeObj.armorW; return; }
    }
  }
  if(d.EQ){
    for(const slot of Object.keys(EQ)){
      EQ[slot]=d.EQ[slot]?_restoreEnchant(d.EQ[slot]):null;
      _migrateAccessoryDef(EQ[slot]);
      _migrateWeaponAtk(EQ[slot]);
      _migrateItemValueAndReq(EQ[slot]);
      _migrateItemWeight(EQ[slot]);
    }
  }
  // v61au: pre-character-creator saves had a hardcoded Rusty Sword. The
  // initial EQ shape now starts weapon-null — but loading an old save
  // restores whatever EQ.weapon it had. If a save somehow loads without
  // any weapon at all (corrupted save, mid-migration), drop in a Wooden
  // Sword so the player isn't unarmed by surprise.
  if(!EQ.weapon&&!(d.EQ&&'weapon' in d.EQ)){ // S173 — a saved empty hand stays empty
    EQ.weapon = JSON.parse(JSON.stringify(STARTER_WEAPONS.sword));
  }
  BAG.length=0;
  // Potion migration — pre-fix saves stripped heal/mana from potions. Reapply by item name so existing
  // inventories aren't permanently broken. Safe to leave in long-term; it's idempotent when values are already set.
  // v54: added Stamina Draught + drop-on-load filter for vestigial Mystic Scrolls.
  const POTION_STATS={
    'Health Potion':{heal:25},
    'Greater Potion':{heal:60},
    'Mana Draught':{heal:0, mana:40},
    'Stamina Draught':{stam:40},
  };
  if(d.BAG)d.BAG.forEach(it=>{
    if(!it)return;
    // Filter Mystic Scrolls — vestigial from the old magic system, now removed from all drop tables.
    if(it.type==='misc' && it.name==='Mystic Scroll')return;
    if(it.type==='potion' && POTION_STATS[it.name]){
      const ps=POTION_STATS[it.name];
      if(it.heal===undefined && ps.heal!==undefined) it.heal=ps.heal;
      if(it.mana===undefined && ps.mana!==undefined) it.mana=ps.mana;
      if(it.stam===undefined && ps.stam!==undefined) it.stam=ps.stam;
    }
    const restored=_restoreEnchant(it);
    _migrateAccessoryDef(restored);
    _migrateWeaponAtk(restored);
    _migrateItemValueAndReq(restored);
    _migrateItemWeight(restored);
    if(restored&&restored.type==='cargo'&&!restored.ico)restored.ico='📦'; /* S426 — a crate saved before it had an icon */
    BAG.push(restored);
  });
  // v61d4 — Restore stash inventory. Same migration chain as BAG.
  // d.stash is undefined for pre-v61d4 saves; the conditional handles that
  // case naturally (no items to restore = empty stash).
  stashBag.length=0;
  if(d.stash)d.stash.forEach(it=>{
    if(!it)return;
    if(it.type==='misc' && it.name==='Mystic Scroll')return;
    if(it.type==='potion' && POTION_STATS[it.name]){
      const ps=POTION_STATS[it.name];
      if(it.heal===undefined && ps.heal!==undefined) it.heal=ps.heal;
      if(it.mana===undefined && ps.mana!==undefined) it.mana=ps.mana;
      if(it.stam===undefined && ps.stam!==undefined) it.stam=ps.stam;
    }
    const restored=_restoreEnchant(it);
    _migrateAccessoryDef(restored);
    _migrateWeaponAtk(restored);
    _migrateItemValueAndReq(restored);
    _migrateItemWeight(restored);
    stashBag.push(restored);
  });
  // v68 — restore buy-back overlay. Migration-safe: pre-v68 saves have no
  // d.merchantStock, so it resets to {} (no buy-back items — correct).
  merchantStock={};
  if(d.merchantStock && typeof d.merchantStock==='object'){
    for(const [key,arr] of Object.entries(d.merchantStock)){
      if(!Array.isArray(arr))continue;
      merchantStock[key]=arr.filter(Boolean).map(it=>{
        const _bbPrice=it.buyPrice; // capture before migrations recompute it
        const restored=_restoreEnchant(it);
        _migrateAccessoryDef(restored);
        _migrateWeaponAtk(restored);
        _migrateItemValueAndReq(restored); // recomputes buyPrice for equips — undo below
        _migrateItemWeight(restored);
        restored._boughtBack=true;          // ensure the tag survives migration
        if(_bbPrice!==undefined) restored.buyPrice=_bbPrice; // keep the player's sell-back price
        return restored;
      });
    }
  }
  // v57: after all items restored + req-migrated, check if any equipped item now fails its req.
  // Auto-unequip to bag so the player can at least see+sell+grow-into it, with a one-shot toast.
  const _eqUnequipped=[];
  for(const slot of Object.keys(EQ)){
    const eq=EQ[slot];
    if(!eq||!eq.reqAttr||!eq.reqVal)continue;
    const have=reqHave(eq); /* S941 — a skill or an attribute */
    if(have<eq.reqVal){
      _eqUnequipped.push(eq.name);
      BAG.push(eq);
      EQ[slot]=null;
    }
  }
  if(_eqUnequipped.length && typeof showMsgLong==='function'){
    setTimeout(()=>showMsgLong(`⚠ Requirements tightened. Unequipped: ${_eqUnequipped.join(', ')}. You'll need to grow into them.`,'#cc8844'),1500);
  }
  if(typeof invalidateArmorCache==='function')invalidateArmorCache();
  if(typeof buildViewmodel==='function' && (_eqUnequipped.length||worldState.look))buildViewmodel();
  if(typeof buildShieldViewmodel==='function' && _eqUnequipped.length)buildShieldViewmodel();
  invalidateArmorCache();
  PHP=Math.min(PHP,effMaxHP());mana=Math.min(mana,effMaxMana());stamina=Math.min(stamina,effMaxStamina());
  // knownWords migration: legacy saves stored an array of spell ids (e.g. ['fireball','iceshard']).
  // New format is an object map {spellId: tier}. Legacy array → migrate each entry to tier 1,
  // remapping old ids (fireball→caor, iceshard→sioc, heallight→leigheas) to their Irish equivalents.
  // Unknown legacy ids are dropped silently.
  const LEGACY_ID_MAP={fireball:'caor', iceshard:'sioc', heallight:'leigheas'};
  // S1574 — magic B: the words. `knownWords` replaced `knownSpells` (the same {id: tier}, one id each); a save from before reads the old key.
  for(const k of Object.keys(knownWords))delete knownWords[k];
  const _kw=d.knownWords||d.knownSpells;
  if(_kw){
    if(Array.isArray(_kw)){
      _kw.forEach(id=>{
        const mapped=LEGACY_ID_MAP[id]||id;
        if(WORD_BY[mapped])knownWords[mapped]=1;
      });
    } else if(typeof _kw==='object'){
      Object.entries(_kw).forEach(([id,tier])=>{
        if(WORD_BY[id])knownWords[id]=Math.max(1,Math.min(3,tier|0));
      });
    }
  }
  touchedSigils.clear();
  if(Array.isArray(d.touchedSigils))d.touchedSigils.forEach(u=>touchedSigils.add(u));
  activeSpellId=d.activeSpellId||null;
  // If loaded save had an activeSpellId that's no longer known, fall back to first known or null
  if(activeSpellId&&!knownWords[activeSpellId]){
    const first=Object.keys(knownWords)[0];
    activeSpellId=first||null;
  } else if(!activeSpellId){
    const first=Object.keys(knownWords)[0];
    if(first)activeSpellId=first;
  }
  spellBookLoad(d); /* S1574 — the book, or its migration from the spells known */
  qsInit(); /* S474 — the quests start fresh before the saved ones are laid over them: qsInit ran only at page load, so a load from the in-game menu kept the running game's QS where the save had none (a character row alone) or lacked a quest */
  if(d.QS)Object.assign(QS,d.QS);
  // v61af: quest-shape migration. When a quest gets new objectives added in a
  // later version (Q7 went from 1 to 4 in v61ae), old saves still contain the
  // 1-shape QS entry. Object.assign above stomped the fresh qsInit() shape
  // with the saved one, so the saved shape is now live — but checkQuestProgress
  // iterates qDef.objectives (the canonical list), which means indices 1/2/3
  // try to read qs.objectives[i] === undefined → reading .current throws.
  // That single exception kills the whole forEach loop, which is what was
  // breaking quest markers + compass + minimap for v61ad saves loaded into v61ae.
  //
  // Fix: after restore, walk every quest def and pad/rebuild objectives as needed.
  // Strategy:
  //   - If the saved objectives array is shorter than the def, append fresh
  //     {current:0} entries for the new objectives.
  //   - If the saved quest is in 'active'/'reward'/'complete' and the shape has
  //     fundamentally changed (objective types differ at same index), reset to
  //     'available' and clear all objective progress. Safest for mid-progress
  //     saves on a quest whose design was reshuffled.
  //   - If the saved quest is 'locked' or 'available', just pad — no progress
  //     to lose and no invariants to preserve.
  //   - New quests added after the save are NOT present in d.QS; qsInit has
  //     already put them in QS, so they're fine.
  QUEST_DEFS.forEach(qDef=>{
    const qs=QS[qDef.id];
    if(!qs) return; // never happens — qsInit ran before restore
    if(!Array.isArray(qs.objectives)) qs.objectives = [];
    const defLen = qDef.objectives.length;
    const savLen = qs.objectives.length;
    if(savLen < defLen){
      // Pad missing objective slots with fresh {current:0}.
      for(let i=savLen;i<defLen;i++){
        qs.objectives.push({current:0});
      }
      // If the quest was already 'active' or later and we just grew the shape,
      // the new objectives are incomplete — state is still valid (player hasn't
      // finished the new objectives yet). No state change needed.
    } else if(savLen > defLen){
      // Shape shrank (unlikely but defensive) — trim.
      qs.objectives.length = defLen;
    }
  });
  // Sanity check: every objective slot must be an object with a numeric current.
  // Defensive against any malformed save data.
  QUEST_DEFS.forEach(qDef=>{
    const qs=QS[qDef.id];
    if(!qs || !Array.isArray(qs.objectives)) return;
    qs.objectives.forEach((o,i)=>{
      if(!o || typeof o.current!=='number'){
        qs.objectives[i] = {current:0};
      }
    });
  });
  // v61o: restore tracking exceptions. Clear first so a load doesn't merge with
  // the live session's choices — the saved set is authoritative.
  untrackedQuests.clear();
  if(Array.isArray(d.uQ)) d.uQ.forEach(id=>untrackedQuests.add(id));
  if(d.HERB_CONSUME_COUNTS)Object.assign(HERB_CONSUME_COUNTS,d.HERB_CONSUME_COUNTS);
  if(d.WM_discovered)Object.assign(WM.discovered,d.WM_discovered);
  booksRead.clear();
  if(Array.isArray(d.booksRead))d.booksRead.forEach(id=>booksRead.add(id));
  // v61ad: restore worldState. Reset flags first so a load doesn't merge with
  // the live session's state. Missing keys (old v1 saves) fall through to the
  // "fresh Act I" defaults — all flags false — which is the correct state for
  // any save that predates the burn system.
  worldState.ashenmoorBurned  = !!(d.wS && d.wS.ashenmoorBurned);
  worldState.ashenmoorPending = !!(d.wS && d.wS.ashenmoorPending);
  worldState.commissioned     = !!(d.wS && d.wS.commissioned);
  worldState.bramBodyRead     = !!(d.wS && d.wS.bramBodyRead);
  worldState.wdisc            = (d.wS && d.wS.wdisc) || {};      // v80 — discovered places
  worldState.wcleared         = (d.wS && d.wS.wcleared) || {};   // v80 — cleared encounter chunks
  worldState.guild            = (d.wS && d.wS.guild) || null;     // v80 S12 — guild ranks and active tasks
  worldState.ship             = (d.wS && d.wS.ship) || null;      // v80 C — the player's ship
  worldState.owned            = (d.wS && d.wS.owned) || null;     // v80 G — houses you own
  worldState.met              = (d.wS && d.wS.met) || null;       // v80 J — who you've spoken to
  worldState.quests           = (d.wS && d.wS.quests) || null;    // v80 K — the journal
  worldState.people           = (d.wS && d.wS.people) || null;    // v80 N — the player's people
  worldState.towns            = (d.wS && d.wS.towns) || null;     // v80 O — settlement states
  worldState.favor            = (d.wS && d.wS.favor) || null;
  worldState.speech           = (d.wS && d.wS.speech) || null;    // S1795 — Hearing's day by town, Word given's day
  worldState.roadsCleared     = (d.wS && d.wS.roadsCleared) || null;
  worldState.lairs            = (d.wS && d.wS.lairs) || null;
  worldState.camps            = (d.wS && d.wS.camps) || null;
  worldState.rubbings         = (d.wS && d.wS.rubbings) || null;  // v80 P — marked sigil gates
  worldState.routes           = (d.wS && d.wS.routes) || null;    // v80 R — trade routes
  worldState.factions         = (d.wS && d.wS.factions) || null;  // v80 S — standing
  worldState.coaches          = (d.wS && d.wS.coaches) || null;   // v80 T — coaching roads
  worldState.story            = (d.wS && d.wS.story) || null;     // v80 U — the acts
  worldState.tut              = (d.wS && d.wS.tut) || null;       // v80 S125 — the tutorial lines
  worldState.look             = (d.wS && d.wS.look) || null;      // v80 S127 — the look
  worldState.charId           = d.charId || (d.wS && d.wS.charId) || 'legacy';  // v80 S136 — which character's saves
  try{applyLook();}catch(e){}
  worldState.stats            = (d.wS && d.wS.stats) || null;     // v80 — the Character tab's counters
  worldState.masters          = (d.wS && d.wS.masters) || null;   // v80 — cavern masters slain
  worldState.siteChests       = (d.wS && d.wS.siteChests) || null;   // S700 — a lair's Hoard, a camp's Takings, once taken from
  worldState.cold             = (d.wS && d.wS.cold) || 0;         // v80 P — an Old Blood reader's cost
  worldState.sigilsRead       = (d.wS && d.wS.sigilsRead) || null;
  worldState.rented           = (d.wS && d.wS.rented) || null;    // v80 G — the inn room you rented
  // v80 S242 — keys the save always carried (wS is the whole worldState) but the load never read back: the day count,
  // the crime record, the Church's notes, the war, the Reader. Absent from the save, they are cleared, so one
  // character's record never carries into another's.
  /* S2464 — coachSeat (S267, the character's in SS_CHAR_WS) and zoneSpawnT (the zones' last spawn, the world's) were saved and never read back */
  ['mount','coachSeat','zoneSpawnT','register','roadfolk','roadAlms','bridges','netted','sighted','gameTimeAbsMinutes','_rentWk','crime','crimes','boxes','picked','refuse','church','war','wars','lairDays','shrines','towerLoot','towerPicked','shelfTaken','masteries','varek','roadsWalked','chapelAt','knowing','unbound','varekList','cargoMkt','told','mapNotes','feastMeals','challenge','artifacts','artifactTries','shrineVerse','gatesWalked','shuttleCarry','greatGates','herbsKnown','dishesKnown','cup','fed','watered','rested','queasy','veins','pearlBeds','felled','racks','fittings','clay','garden','masterworks','arena','festivals','festChampions','firstSnow','rings','sunkShips','gateOrbs','gateKeeps','gateSecrets','skywood','relicArcs','exposureSeen','wxSeen','licences','tithe'].forEach(k=>{const v=d.wS?d.wS[k]:undefined;if(v===undefined||v===null)delete worldState[k];else worldState[k]=v;});
  if(typeof mountDrop==='function')mountDrop(); /* S2989 — a load sets you on foot; the beast is rebuilt where its saved record stands */
  journalLoad(d.wS&&d.wS.journal); // S486 — the journal is the character's; a save without one (older than S486) starts it empty
  /* S2962 — the kinds already slain: never saved before, so every load wrote First blood again for each kind on its next kill. A save
     from before S2962 has none, so they are read back from the journal's own First blood lines (foeLogName's "a"/"an" taken off). */
  seenEnemyTypes.clear();if(Array.isArray(d.seenFoes))d.seenFoes.forEach(n=>{if(typeof n==='string')seenEnemyTypes.add(n);});
  GAME_LOG.forEach(e=>{const m=/^First blood — slew (?:an? )?(.+)$/.exec(e.text);if(m)seenEnemyTypes.add(m[1]);});
  try{ssSanitizeLoaded();}catch(e){console.warn('sanitize',e);}  // v80 S137
  // v61aw: tutorialDone migration. Saves predating v61aw never had this
  // flag, so fall back to TRUE — those characters are already past the
  // tutorial (they're playing in the world). New v61aw saves carry the
  // flag explicitly. Also fix up the QS state for the pre-v61aw quest
  // setup: if the save has no Q0 entry, add it as 'complete' so the quest
  // log isn't surprised by a sudden new active quest. If the save's Q1 is
  // 'available' (the old default for a fresh game), leave it — that means
  // the player is mid-arrival in pre-v61aw style and the unlocks chain
  // doesn't need to fire here.
  if(d.wS && d.wS.tutorialDone !== undefined){
    worldState.tutorialDone = !!d.wS.tutorialDone;
  } else {
    worldState.tutorialDone = true;
  }
  // v61c2: faolchuDefeated migration. Saves predating v61c2 don't have this
  // flag. The smart default depends on burn state:
  //   - ashenmoorBurned===true on a pre-v61c2 save means the player has
  //     ALREADY completed Q7 (or is mid-Q7) under the legacy 4-objective
  //     structure — the boss didn't exist. Default faolchuDefeated=true so
  //     they don't get a surprise wolf-shape on next overworld entry.
  //   - ashenmoorBurned===false means the burn hasn't fired yet; the boss
  //     will spawn naturally when it does. Default faolchuDefeated=false.
  // New v61c2+ saves carry the flag explicitly via d.wS.faolchuDefeated.
  if(d.wS && d.wS.faolchuDefeated !== undefined){
    worldState.faolchuDefeated = !!d.wS.faolchuDefeated;
  } else {
    worldState.faolchuDefeated = !!worldState.ashenmoorBurned;
  }
  // v61d6: safehouseGranted migration. Saves predating v61d6 don't have this
  // flag. Default to false — pre-v61d6 characters who already finished Q7 can
  // pick up the grant scene naturally on their next visit to Caldric (the
  // relay topic surfaces on Brynn the moment they're commissioned, the scene
  // auto-fires the moment they walk into the keep). No replay surprise; no
  // accidental skip of the safehouse beat.
  worldState.safehouseGranted = !!(d.wS && d.wS.safehouseGranted);
  // v61e6 Session A: gameTimeMinutes migration. Saves predating v61e6 don't
  // have this field. Default to 360 (06:00 = dawn) so the player loads into
  // first light, matching new-game behavior. New v61e6+ saves carry the
  // value explicitly via d.wS.gameTimeMinutes.
  if(d.wS && typeof d.wS.gameTimeMinutes === 'number'){
    worldState.gameTimeMinutes = d.wS.gameTimeMinutes;
  } else {
    worldState.gameTimeMinutes = 360;
  }
  if(typeof clockAlign==='function')clockAlign(); /* S3009 — a save from before the count started at 6h: carried forward to the clock's hour */
  if(QS && d.QS && !d.QS.q0_arrival){ /* S474 — a save with quests but no Q0; a character row alone has no QS and keeps the fresh world's */
    // Saved data has no Q0 entry → pre-v61aw character. Mark Q0 complete
    // so the quest log doesn't show a stale "active" tutorial quest, and
    // so Q1 unlock logic stays consistent (Q1 was 'available' for a
    // pre-v61aw fresh game, which is the post-Q0-completion state anyway).
    QS.q0_arrival = {state:'complete', objectives:[{current:1}]};
  }
  // Sync ZONE_BUILDERS.overworld to the loaded flag state. If ashenmoorBurned
  // is true, this also triggers the burned-scene lazy build on next overworld
  // entry (via the swapped builder).
  if(typeof _syncAshenmoorZoneEntry==='function') _syncAshenmoorZoneEntry();
  try{ssPinLook();}catch(e){console.warn('pin look',e);}
  // ACTIVE_BUFFS intentionally cleared on load
}
// S1300 (F13) — a look saved before F10 has no builder genome: tpBuild rolls one on every build from `player:<name>` and the old
// driver's sex (personGenome's, by the name). On the new look a load pins that same body into the look (look.hb, and look.body
// for the creator's and the barber's Body row), so the character row carries it from the next save on and nothing re-rolls it.
// The genome is the one tpBuild would make (lookHBGenome on the same look, people and sex): the body does not change by a vertex
function ssPinLook(){const L=worldState.look;if(!L||L.hb||typeof lookHBGenome!=='function'||typeof hbOn!=='function'||!hbOn())return false;
  let pp='gatelander';try{pp=WORLD.playerPeople()||pp;}catch(e){}
  const LK=Object.assign(lookDefault(pp,playerArchetype,playerName),L);
  const female=L.body?L.body==='woman':personGenome({name:playerName||'you',role:'',people:pp,sCol:LK.skin,hairCol:LK.hair},{key:'player'}).female;
  const E=lookHBGenome(LK,pp,playerName,female);if(!E)return false;
  L.hb=E.saved;if(!L.body)L.body=female?'woman':'man';if(L.tall!=null){L.hbTall=L.tall;L.hbBuild=L.build;}return true;}

// S664 — a door's save names its place: if that place was moved to the shore (S452) and the door stands by where it was drawn,
// the door goes with it, even when its old spot is dry ground (a door on the edge of a drowned village; movedPlaceAt alone reads
// that spot as unmoved). A door already at the new place is far from the old centre and is left alone.
function _movedDoorPlace(W,r){
  if(!W||W.kind==='world'||!W.door||!WORLD.routed)return null;
  if(!WORLD.routed.ready&&WORLD.routeWorld)WORLD.routeWorld();
  const L=WORLD.routed.shore&&WORLD.routed.shore.list;if(!L)return null;
  const site=W.site||(typeof W.id==='string'&&(W.id.match(/^g_(.+)_[^_]+$/)||[])[1])||null;if(!site)return null;
  for(const m of L)if(m.id===site&&Math.hypot(r.x-m.from.x,r.z-m.from.z)<=m.pad*1.5)return m;
  return null;
}
function _applyZoneFromSave(d){
  _clearInteractPrompt();
  let sz=d.zone||'overworld';
  // v61eb: Wastes architectural refactor. The 'hollowed_wastes' zone was
  // deleted and replaced with wastes_west + wastes_east. Pre-v61eb saves
  // referencing the old zone get remapped to wastes_west on load — the
  // player wakes up at the western reach of the Wastes, which is
  // narratively the same approach (off Bealach Central) the old hub-zone
  // was reached from. Their saved px/pz survives but may be irrelevant
  // to the new zone geometry; the gate-snap logic in zone-build will
  // pull them to a sensible spawn if they're off-grid.
  if(sz==='hollowed_wastes') sz='wastes_west';
  px=d.px||15; pz=d.pz||20; yaw=d.yaw||0;
  pitch=0; velY=0; jumpY=0; onGround=true;
  lid='overworld'; blocking=false; staggered=[];
  currentHouse=null; // v61ae: belt-and-suspenders — ensure no stale interior state from prior session
  // v80 — a world game restores by LOCATION: into the world at the place's door, then back into the place itself
  // S3142 — on the new look every save restores into the world: a 1.0 save in Ashenmoor, the Deepwood or Ironhaven starts at the world's spawn, as an old save with no place does
  if(typeof WORLD!=='undefined'&&(window.OG_LOOK==='new'||d.worldGame||d.where||d.wret||sz==='dungeon'||(d.wS&&(d.wS.people!=null||d.wS.towns!=null)))){
    const W=d.where||(d.wret?Object.assign({kind:'world'},d.wret):null);
    let r=(W&&W.kind==='world')?W:(W&&W.door)?W.door:(d.wret||null);
    // S455 — saved in a place the lakes were laid over (S452 moved 42 to the shore): the spot goes with the place, door and all
    if(r&&r.x!=null&&WORLD.movedPlaceAt){const m=_movedDoorPlace(W,r)||WORLD.movedPlaceAt(r.x,r.z);if(m){r=Object.assign({},r,{x:r.x+m.dx,z:r.z+m.dz});if(W&&W.kind!=='world'&&W.door)W.door=Object.assign({},W.door,{x:W.door.x+m.dx,z:W.door.z+m.dz});}}
    // an old save made indoors carries interior coordinates as if they were the world's: with no place saved beside it, a position in
    // the water is not trusted, and you start on the road out of Ashenmoor. S2543 — a save that names its place (where) is trusted
    // in the water too: you saved aboard or swimming. Before, both fell back on WORLD.lastWorldPos and WORLD.spawn, which no build
    // ever defined, so the old save kept its room's coordinates (the map's corner, in the sea) and every save at sea lost its yaw.
    if(!r||r.x==null||r.z==null||!isFinite(r.x)||!isFinite(r.z)||(!d.where&&WORLD.worldH(r.x,r.z)<0.5))r=WORLD.spawn;
    px=r.x;pz=r.z;if(r.yaw!=null)yaw=r.yaw;sz='world';
    if(W&&W.kind!=='world')window._reenter=W;
  }
  if(sz==='world'){
    // v80 — streamed world restore. Position comes straight from the save.
    WORLD.noteSessionGap();WORLD.restore(px,pz,yaw);
    if(window._reenter){const W=window._reenter;window._reenter=null;setTimeout(()=>_reenterPlace(W),300);}
  } else if(sz==='forest'){
    if(!forestScene)buildForest();
    scene=forestScene; activeZoneId='forest'; ZE=ZONES.forest?ZONES.forest.enemies:[]; ZB=[];
    PORTALS=ZONES.forest.portals||[];
    showZoneName('🌲 The Deepwood Forest');
  } else if(sz==='ironhaven'){
    if(!ironhavenScene)buildIronhaven();
    scene=ironhavenScene; activeZoneId='ironhaven'; ZE=[]; ZB=[];
    PORTALS=ZONES.ironhaven?ZONES.ironhaven.portals||[]:[];
    showZoneName('🏰 Ironhaven');
  } else {
    // v61ad: respect burn state on load. If the save says ashenmoorBurned, build
    // the burned scene (if it doesn't exist yet) and route the player into it
    // rather than the pristine owScene. Same zone id, different scene contents.
    if(worldState.ashenmoorBurned){
      if(!owBurnedScene) owBurnedScene = buildAshenmoorBurned();
      scene=owBurnedScene;
      showZoneName('🔥 Ashenmoor — Ruins');
    } else {
      scene=owSceneNow();
      showZoneName('🌿 Village of Ashenmoor');
    }
    activeZoneId='overworld'; ZE=[]; ZB=[];
    PORTALS=WORLD_DUNGEONS.filter(e=>e.zone==='overworld').map(makePortalDef);
    // v61c2 — Faolchú spawn check on save-load into burned Ashenmoor.
    // If the saved character was mid-Q7 with the boss still alive, spawn
    // it back at full HP. ZE was just reset to [], so there's no existing
    // boss to clobber. Idempotent guard inside spawnFaolchu still fires.
    if(worldState.ashenmoorBurned && !worldState.faolchuDefeated){
      if(typeof spawnFaolchu==='function') spawnFaolchu();
    }
  }
  jumpY=activeTerrainH(px,pz);
}

// Convenience: save to active slot (auto-save)

// Read slot metadata without full parse (for UI listing)


// ── Save/Load menu ────────────────────────────────────────────────────────
let _slMode='save'; // 'save' | 'load'
let _slFromTitle=false; // true when opened from title screen
let _slLoaded=false; // S251 — set once a save is loaded from the menu

function openSLMenu(mode, fromTitle){
  _releasePointerLockForMenu();
  _slMode=mode||'save';
  _slFromTitle=!!fromTitle;
  _slChar=null;_slSel=null;
  _slNowPic=(_slMode==='save'&&!_slFromTitle)?ssShot():null; /* S1965 — the view you would keep, for the save page's large pane */
  setSLTab(_slMode);
  document.getElementById('slmenu').style.display='flex';
}
function closeSLMenu(){
  document.getElementById('slmenu').style.display='none';
  if(_slFromTitle&&!_slLoaded){location.reload();return;} // S251 — Load Game has already stepped into the scene; back out to the title for real
  if(_slFromTitle){
    // Return to title — don't start the game
  } else {
    // Return focus to game
    const G=document.getElementById('g');
    if(G)G.focus();
  }
  if(typeof pauseReturn==='function')pauseReturn(); /* S690 — opened from the pause leaf: back to it */
}

function setSLTab(mode){
  if(mode==='save'&&_slFromTitle)mode='load';
  _slMode=mode;_slSel=null;
  if(mode==='save'&&!_slNowPic&&document.getElementById('slmenu').style.display==='flex')_slNowPic=ssShot(); /* S1965 — turned to Save by Tab: the view under the register */
  document.getElementById('sl-tab-save').classList.toggle('active',mode==='save');
  document.getElementById('sl-tab-load').classList.toggle('active',mode==='load');
  // Hide save tab when opened from title (can only load from there)
  document.getElementById('sl-tab-save').style.display=_slFromTitle?'none':'';
  renderSLSlots();
}

// ═══ THE REGISTER (Session 1965 — Michael's B on DECISION #199, docs/prototypes/saves/ b-load and b-save) ═══
// One sheet of the parchment: your characters down the left, the chosen one's saves in the middle (newest first to load; the eight
// slots as leaves to write), and the chosen save's picture large on the right with its day, era, hour, place, level and gold. The
// rules are today's: eight slots and five autosaves a character, a second press to load or to write over, the two exports, Import.
// A row is chosen by the mouse or by ↑↓, pressed by a click or E/Enter; Tab turns between Save and Load.
let _slChar=null,_slSel=null,_slNowPic=null;
const SL_PEOPLE={gatelander:'Gatelander',markman:'Markman',aurennais:'Aurennais',oldblood:'Old Blood'};
function slEsc(t){return String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);}
function slAgo(ts){const d=Math.floor((Date.now()-ts)/60000);return d<1?'just now':d<60?`${d} min ago`:d<1440?`${Math.floor(d/60)} h ago`:`${Math.floor(d/1440)} d ago`;}
function slPlace(m){return m.place?m.place:m.zone==='world'?'the open country':((ZONE_LABEL&&ZONE_LABEL[m.zone])||m.zone||'…').replace(/^\S+\s/,'');}
function slKind(m,slot){return m&&m.kind==='auto'?'autosave':'slot '+((m?m.slot:slot)+1);}
function slArch(id){try{const a=ARCHETYPES.find(x=>x.id===id);return a?a.label:'';}catch(e){return '';}}
function slDay(m){return m.at!=null?calDateLine(m.at):'';}
function slEra(m){if(m.at==null)return '';const s=gameDateLine(m.at,m.tod,'date'),i=s.indexOf(', in the ');return i<0?'':s.slice(i+2);}
function slHour(m){return m.at!=null?gameDateLine(m.at,m.tod,'time'):'';}
function slAsk(m,slot){return _slMode==='load'?'Press again to load: the day as it was. What you have not saved is lost.':`Press again to write over Slot ${slot+1}. The day it holds is lost.`;}

function renderSLSlots(){
  const C=document.getElementById('sl-slots');C.innerHTML='';
  const save=_slMode==='save',chars=ssChars(),active=ssActiveKey();
  const curId=(typeof worldState!=='undefined'&&worldState&&worldState.charId)||null,playing=!_slFromTitle&&typeof started!=='undefined'&&started;
  let cid;
  if(save){cid=ssCharId();if(!chars.some(c=>c.id===cid))chars.unshift({id:cid,name:(typeof playerName!=='undefined'&&playerName)||'This character',people:(worldState&&worldState.people)||'',arch:(typeof playerArchetype!=='undefined'&&playerArchetype)||'',level:typeof level!=='undefined'?level:0,last:Date.now(),saves:[]});}
  else{if(!_slChar||!chars.some(c=>c.id===_slChar)){const a=active&&ssEntry(active);_slChar=curId&&chars.some(c=>c.id===curId)?curId:a&&chars.some(c=>c.id===a.charId)?a.charId:chars[0]?chars[0].id:null;}cid=_slChar;}
  const ch=chars.find(c=>c.id===cid)||null;
  {const sub=document.getElementById('sl-sub');if(sub){let t='Choose a day to go back to.';
    if(save){try{t=`${gameDateLine(undefined,undefined,'day')} · ${gameDateLine(undefined,undefined,'time')}${typeof ssPlaceName==='function'&&ssPlaceName()?', '+ssPlaceName():''}`;}catch(e){t='Write this day in a slot.';}}sub.textContent=t;}}
  // the characters
  const who=document.createElement('div');who.className='sl-who';who.innerHTML='<div class="sl-colh">characters</div>';C.appendChild(who);
  if(!chars.length){const n=document.createElement('div');n.className='sl-none';n.textContent='No saves yet.';who.appendChild(n);} // S251 — a new browser is where a character comes in: Import is in the foot
  for(const c of chars){const last=c.saves.slice().sort((a,b)=>b.ts-a.ts)[0],off=save&&c.id!==cid;
    const card=document.createElement('div');card.className='sl-ch'+(c.id===cid?' sl-on':'')+(off?' sl-off':'');card.dataset.char=c.id;
    const ln=[slArch(c.arch),SL_PEOPLE[c.people]||''].filter(Boolean).concat(c.level?['level '+c.level]:[]).join(' · ');
    card.innerHTML=`<div class="sl-ch-nm">${slEsc(c.name)}${c.id===curId&&playing?'<span class="sl-ch-play">PLAYING</span>':''}</div>`+(ln?`<div class="sl-ch-ln">${slEsc(ln)}</div>`:'')+
      (last?`<div class="sl-ch-ln2">${slEsc([slDay(last),slPlace(last)].filter(Boolean).join(', '))}</div><div class="sl-ch-ln2">${c.saves.length} save${c.saves.length===1?'':'s'} · ${slAgo(c.last)}</div>`:'<div class="sl-ch-ln2">Not yet written in the register</div>');
    if(c.saves.length)card.appendChild(_slExportBtn(c.id)); // v80 S139 — a copy of this character, outside the browser
    if(!save&&c.id!==cid)card.onclick=ev=>{if(ev.target.closest('button'))return;_slChar=c.id;_slSel=null;renderSLSlots();};
    who.appendChild(card);}
  // the saves
  const list=document.createElement('div');list.className='sl-list';C.appendChild(list);
  list.innerHTML=`<div class="sl-colh">${save?'write this day in a slot':ch?slEsc(ch.name)+'’s saves':'saves'}</div>`;
  if(SS.lastErr&&save){const er=document.createElement('div');er.className='sl-err';er.textContent=`The last save failed (${slAgo(SS.lastErr.ts)}): ${SS.lastErr.why}`;list.appendChild(er);}
  const rows=[];
  if(save){const mine=ch?ch.saves:[];for(let i=0;i<SS_MANUAL;i++)rows.push([mine.find(e=>e.kind==='manual'&&e.slot===i)||null,i]);}
  else if(ch)ch.saves.slice().sort((a,b)=>b.ts-a.ts).forEach(m=>rows.push([m,m.slot]));
  if(!save&&!rows.length&&chars.length){const n=document.createElement('div');n.className='sl-none';n.textContent='Nothing written for this character.';list.appendChild(n);}
  for(const [m,slot] of rows)list.appendChild(slRow(m,slot));
  if(save&&ch){const autos=ch.saves.filter(e=>e.kind==='auto').length;const s2=document.createElement('div');s2.className='sl-sub2';s2.textContent=`${autos} of ${SS_AUTO} autosaves kept · loaded from the Load page`;list.appendChild(s2);}
  // the large pane
  const big=document.createElement('div');big.className='sl-big';C.appendChild(big);
  // the foot: Import, delete, the store, the keys
  const foot=document.createElement('div');foot.className='sl-foot';C.appendChild(foot);
  const imp=document.createElement('button');imp.type='button';imp.textContent='⤓ Import';imp.className='sl-btn';imp.title='Load a character from a file you exported';imp.onclick=ssPickImport;foot.appendChild(imp); // v80 S139
  const dels=document.createElement('button');dels.type='button';dels.className='sl-btn sl-danger';dels.id='sl-delsave';dels.textContent='Delete this save';dels.title='Remove the chosen save';foot.appendChild(dels);
  dels.onclick=()=>{const m=_slSel&&ssEntry(_slSel);if(!m)return;if(dels.dataset.primed==='1'){ssDelete(m.key).then(()=>{_slSel=null;renderSLSlots();});}else{dels.dataset.primed='1';dels.textContent='Delete it?';dels.classList.add('sl-armed');setTimeout(()=>{if(dels.isConnected){dels.dataset.primed='0';dels.textContent='Delete this save';dels.classList.remove('sl-armed');}},2500);}};
  if(ch&&ch.saves.length&&!save){const delc=document.createElement('button');delc.type='button';delc.textContent='Delete character';delc.className='sl-btn sl-danger';delc.title=`Remove ${ch.name} and every one of their saves`;
    delc.onclick=()=>{if(delc.dataset.primed==='1'){ssDeleteChar(ch.id).then(()=>{_slChar=null;_slSel=null;renderSLSlots();});}else{delc.dataset.primed='1';delc.textContent='Delete all their saves?';delc.classList.add('sl-armed');setTimeout(()=>{if(delc.isConnected){delc.dataset.primed='0';delc.textContent='Delete character';delc.classList.remove('sl-armed');}},3000);}};foot.appendChild(delc);}
  // v80 S137 — where the saves live and how much they take
  {const st=document.createElement('span');st.className='sl-store';const tot=SS.idx.reduce((a,e)=>a+(e.size||0)+(e.picSize||0),0);
    st.textContent=`${SS.idx.length} save${SS.idx.length===1?'':'s'}, ${(tot/1024).toFixed(0)} KB ${SS.fallback?"in this browser's localStorage (IndexedDB unavailable)":SS.db?'in this browser':'· the store is not open yet'}`;foot.appendChild(st);
    try{if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(e=>{if(st.isConnected&&e&&e.quota)st.textContent+=` · ${(e.usage/1048576).toFixed(1)} of ${(e.quota/1048576).toFixed(0)} MB used`;}).catch(()=>{});}catch(e){}}
  {const k=document.createElement('span');k.className='sl-keyline';const K=t=>`<span class="sl-key">${t}</span>`;k.innerHTML=`${K('↑')}${K('↓')} choose · ${K('E')} twice to ${save?'write over':'load'}${_slFromTitle?'':` · ${K('Tab')} save / load`} · ${K('Esc')} close`;foot.appendChild(k);}
  // the chosen row: kept across a redraw, else the active save, else the first
  const all=[...list.querySelectorAll('.sl-slot')];let pick=all.find(r=>r.dataset.sel===_slSel);
  if(!pick&&!save)pick=all.find(r=>r.dataset.key===active)||all[0];
  if(!pick&&save)pick=null;
  slChoose(pick||null);
}

function slRow(m,slot){
  const auto=m&&m.kind==='auto',div=document.createElement('div');
  div.className='sl-slot'+(auto?' sl-auto':'')+(m?'':' sl-slot-empty');div.dataset.key=m?m.key:'';div.dataset.sel=m?m.key:'slot:'+slot;div.dataset.slot=slot;
  const day=m?slDay(m):'',place=m?slEsc(slPlace(m)):'';
  div.innerHTML=(m&&m.pic?'<img class="sl-thumb" alt="">':'<span class="sl-nothumb"></span>')+
    `<span class="sl-slot-info"><div class="sl-slot-name">${m?(day||`<span class="sl-slot-place">${place}</span>`):'An empty leaf'}</div>`+
    `<div class="sl-slot-detail">${m?`${day?`${slHour(m)}, <span class="sl-slot-place">${place}</span> · `:''}<span class="sl-k">${slKind(m)}</span>`:`<span class="sl-k">slot ${slot+1}</span>`}</div></span>`+
    `<span class="sl-slot-ago">${m?`${slAgo(m.ts)}<small>level ${m.level} · ${m.gold} gold</small>`:''}</span>`;
  if(m&&m.pic){const im=div.querySelector('.sl-thumb');ssPic(m.key).then(u=>{if(u&&im&&im.isConnected)im.src=u;else if(im)im.replaceWith(Object.assign(document.createElement('span'),{className:'sl-nothumb'}));});} /* S653 — the picture of the save */
  if(_slMode==='save'||m){div.onclick=()=>slPress(div);div.onmouseenter=()=>slChoose(div,true);}
  else div.classList.add('sl-idle');
  return div;}

// choose a row: it is marked and the large pane shows it; a press elsewhere disarms any row that was asking
function slChoose(div){
  const list=document.querySelector('#sl-slots .sl-list');if(!list)return;
  list.querySelectorAll('.sl-slot').forEach(r=>r.classList.toggle('sl-on',r===div));_slSel=div?div.dataset.sel:null;
  slBigDraw(div);}

function slUnprime(){document.querySelectorAll('#sl-slots .sl-slot').forEach(r=>{if(r.dataset.primed==='1'){r.dataset.primed='0';r.classList.remove('sl-primed');const d=r.querySelector('.sl-slot-detail');if(d&&r._was!=null)d.innerHTML=r._was;}});}

function slPress(div){
  const m=div.dataset.key?ssEntry(div.dataset.key):null,slot=+div.dataset.slot;slChoose(div);
  if(_slMode==='save'){if(m)_slotSaveClick(div,slot,m);else _slotSaveClick(div,slot,null);}
  else if(m)_slotLoadClick(div,m);}

function slBigDraw(div){
  const big=document.querySelector('#sl-slots .sl-big');if(!big)return;
  const m=div&&div.dataset.key?ssEntry(div.dataset.key):null,save=_slMode==='save';
  if(save){const slot=div?+div.dataset.slot:null;let place='';try{place=ssPlaceName()||'';}catch(e){}
    let html=`<div class="sl-colh">now</div><div class="sl-bigpic${_slNowPic?'':' sl-blank'}"${_slNowPic?` style="background-image:url(${_slNowPic})"`:''}></div>`;
    try{html+=`<div class="sl-big-t">${gameDateLine(undefined,undefined,'day')}</div><div class="sl-big-l">${gameDateLine(undefined,undefined,'time')}${place?', '+slEsc(place):''}</div>`;}catch(e){}
    html+=`<div class="sl-big-l">level ${typeof level!=='undefined'?level:'?'} · ${typeof gold!=='undefined'?gold:'?'} gold</div><div class="sl-big-rule"></div>`;
    if(div)html+=m?`<div class="sl-big-f">Slot ${slot+1} holds ${slEsc([slDay(m),slPlace(m)].filter(Boolean).join(', '))}, level ${m.level}. Writing over it keeps this day and loses that one.</div>`:`<div class="sl-big-f">Slot ${slot+1} is an empty leaf. This day is written there at a press.</div>`;
    else html+='<div class="sl-big-f">Choose a leaf to write this day in.</div>';
    big.innerHTML=html;return;}
  if(!m){big.innerHTML='<div class="sl-colh">&nbsp;</div><div class="sl-bigpic sl-blank"></div>';return;}
  big.innerHTML=`<div class="sl-colh">${slKind(m)}</div><div class="sl-bigpic${m.pic?'':' sl-blank'}"></div>`+
    (m.at!=null?`<div class="sl-big-t">${slDay(m)}</div><div class="sl-big-l">${slEra(m)}</div><div class="sl-big-l">${slHour(m)}, ${slEsc(slPlace(m))}</div>`:`<div class="sl-big-t">${slEsc(slPlace(m))}</div><div class="sl-big-f">Saved before the register kept the day.</div>`)+
    `<div class="sl-big-rule"></div><div class="sl-dv"><span>Level</span><b>${m.level}</b></div><div class="sl-dv"><span>Gold</span><b>${m.gold}</b></div><div class="sl-dv"><span>Written</span><b>${slAgo(m.ts)}</b></div>`+
    `<div class="sl-big-f" style="margin-top:6px">${m.size?(m.size/1024).toFixed(0)+' KB':''}${m.size&&m.build?' · ':''}${m.build?'build '+slEsc(m.build):''}</div>`;
  if(m.pic){const pc=big.querySelector('.sl-bigpic');ssPic(m.key).then(u=>{if(u&&pc.isConnected)pc.style.backgroundImage=`url(${u})`;else if(pc.isConnected)pc.classList.add('sl-blank');});}}

// the keys while the register is open: ↑↓ choose, E or Enter press, Tab turns the page (Esc is the game's, in 92-creator.js)
window.addEventListener('keydown',e=>{const M=document.getElementById('slmenu');if(!M||M.style.display!=='flex')return;const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'))return;
  const c=e.code,rows=[...document.querySelectorAll('#sl-slots .sl-slot:not(.sl-idle)')];let hit=true;
  if(c==='ArrowDown'||c==='ArrowUp'){if(rows.length){const i=rows.findIndex(r=>r.classList.contains('sl-on'));const j=i<0?(c==='ArrowDown'?0:rows.length-1):Math.max(0,Math.min(rows.length-1,i+(c==='ArrowDown'?1:-1)));slUnprime();slChoose(rows[j]);rows[j].scrollIntoView({block:'nearest'});}}
  else if(c==='KeyE'||c==='Enter'){const r=rows.find(r=>r.classList.contains('sl-on'));if(r&&!e.repeat)slPress(r);}
  else if(c==='Tab'){if(!_slFromTitle)setSLTab(_slMode==='save'?'load':'save');}
  else hit=false;
  if(hit){e.preventDefault();e.stopPropagation();}},true);

function _slExportBtn(charId){ // v80 S139; Session 456 — two buttons, the character and their world; S1965 on each character's card
  const wrap=document.createElement('span');wrap.className='sl-ch-acts';
  const mk=(label,title,world)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.className='sl-btn sl-small';b.title=title;
    b.onclick=(ev)=>{ev.stopPropagation();b.disabled=true;b.textContent='Exporting\u2026';ssExportChar(charId,world).then(()=>{if(b.isConnected){b.disabled=false;b.textContent=label;}});};return b;};
  wrap.appendChild(mk('\u2912 Export','Save this character to a file you can keep: who they are and what they carry, no world in it',false));
  wrap.appendChild(mk('\u2931 World','Save their world to a second file: the clock, the towns, the quests\u2019 stages, everything the places remember',true));
  return wrap;
}
function _fmtTime(ts){
  if(!ts)return '';
  const d=new Date(ts);
  return d.toLocaleDateString()+' '+d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
}

function _slotSaveClick(div,slot,existing){
  const after=m=>{if(m)closeSLMenu();else renderSLSlots();}; // v80 S137 — a failed save keeps the register open with the reason
  if(existing){if(div.dataset.primed==='1'){saveToSlot(slot).then(after);}
    else{slUnprime();div.dataset.primed='1';div.classList.add('sl-primed');const d=div.querySelector('.sl-slot-detail');if(d){div._was=d.innerHTML;d.innerHTML=`<span class="sl-ask">${slAsk(existing,slot)}</span>`;}}}
  else{saveToSlot(slot).then(after);}
}

function _slotLoadClick(div,meta){
  if(div.dataset.primed==='1'){
    ssLoad(meta.key).then(d=>{if(!d){closeSLMenu();return;}_slLoaded=true;ssSetActive(meta.key);_applyLoadData(d);_applyZoneFromSave(d);closeSLMenu();updateHUD();renderInv();buildViewmodel();buildShieldViewmodel();
      addLog('💾',`${meta.kind==='auto'?'Autosave':'Slot '+(meta.slot+1)} loaded — Lv${d.level}, ${d.gold}\uD83E\uDE99`);showMsg(`Save loaded. (${ZONE_LABEL[activeZoneId]||activeZoneId})`,'#c8e88a');});
  } else {
    slUnprime();div.dataset.primed='1';div.classList.add('sl-primed');const d=div.querySelector('.sl-slot-detail');if(d){div._was=d.innerHTML;d.innerHTML=`<span class="sl-ask">${slAsk(meta)}</span>`;}
  }
}
