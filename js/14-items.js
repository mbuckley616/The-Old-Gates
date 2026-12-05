
// v61v: Rusty Sword retuned from atk [8,14] to [5,9]. Pre-v61v it out-damaged
// every wooden-tier shop weapon AND matched bronze tier 2 on the low end,
// making the early shop progression meaningless. New range sits between Wooden
// Dagger (4–6) and Wooden Mace (7–9), giving every T1 and T2 weapon a reason
// to exist. Bronze longsword (9–11) becomes the immediate first real upgrade.
// Weight also bumped 2→3 to match the new WEAPON_TYPES scale.
//
// Starter armor (Tattered Tunic, Worn Breeches, Leather Boots) got explicit
// weight fields — pre-v61v they had neither `weight` nor `type`/`slot`, so
// `itemWeight` fell all the way through to the default 0.5 (potion-weight).
// That silent bug meant a fresh character's worn kit registered at ~1.5 total
// instead of 5. Now reads correctly at tunic:2, breeches:2, boots:1.
// v61au: weapon slot starts null. Used to ship a hardcoded "Rusty Sword"
// here, but starter weapons are now picked at character creation
// (STARTER_WEAPONS, applied in ccBegin). Save loads of pre-v61at characters
// (no creator) get a Wooden Sword applied as a fallback in _applyLoadData.
const EQ={head:null,chest:{name:'Tattered Tunic',ico:'👕',def:1,weight:2},hands:null,legs:{name:'Worn Breeches',ico:'👖',def:1,weight:2},feet:{name:'Leather Boots',ico:'👢',def:0,weight:1},weapon:null,offhand:null,ring:null,amulet:null,back:null,ammo:null};
const BAG=[];
// v80 S173 — every slot may be empty (Michael, 27 Sep). With no weapon you fight with your fists:
// light, quick and weak. The starter clothes and anything else taken off go to the bag as gear
// that can be put back on (the starter kit never carried a type or slot, so it could not).
const FISTS={name:'Fists',atk:[2,3],weight:1,wType:'blunt'};
/* S2745 — a range as the sheet shows it, both ends: ATK 8–9 rolls 8 or 9 (lo + floor(r × (hi − lo)) never reached hi). Fists' 2–4 and Stone hand's 4–8 rolled 2–3 and 4–7, and are written so */
function rollRange(lo,hi,r){return lo+Math.floor(r*Math.max(1,hi-lo+1));}
function eqBagCopy(it,slot){return {...it,qty:1,type:it.type||'equip',slot:it.slot||slot};}
// v61d4 — Persistent shared stash. Lives in the Caldric Safehouse, accessed
// via the chest on the back wall. Mirrors BAG's structure (array of item
// objects, same _serItem serialization) but has NO weight cap and persists
// across all zones/dungeons. Unique items are allowed in (they need a home),
// and unlike BAG-side sells they retain their unique flag while in stash.
// Migration-safe: loadFromSlot defaults to [] when the saved payload predates
// this field.
const stashBag=[];
function isStackable(it){
  if(!it)return false;
  if(it.type==='potion')return true;
  if(it.type==='herb')return true;
  if(it.type==='ammo')return true;
  if(it.type==='cargo')return true; // S390 — trade goods stack by kind
  if(it.type==='misc'&&it.name==='Mystic Scroll')return true;
  if(it.type==='misc'&&it.name==='Gold Coins')return true;
  if(it.type==='misc'&&it.name==='Lockpick')return true; // v80 S170 — picks stack, so the count on the lock is the whole bag's
  if(it.type==='misc'&&it.tool==='stone')return true; /* S3044 — the diver's stone is the one tool that stacks: one is spent a dive */
  // S1525 — survival's goods stack by kind (the critic's s995: four fellings were four rows of logs); its tools never do
  if(it.type==='misc'&&!it.tool&&(it.log||it.ore||it.ingot||it.plank||it.spar||it.heartwood||it.lodestone||it.feather||it.food||it.second||it.name==='Charcoal'||it.name==='Pitch'||it.name==='Clay Pot'||it.firePot||it.hide||it.salt||it.leather||it.clay||it.jar||it.vial||it.gateCrystal))return true; /* S2560 — glass vials */ /* S2139 — leather, clay and empty jars too */ /* S1837 — pots stack */ /* S2123 — hides and salt */
  return false;
}
// S732 — a stack is one name and one mark: stolen goods stack only with stolen goods (the cells take BAG[i].stolen whole).
function sameStack(a,b){return a.name===b.name&&!a.stolen===!b.stolen&&(a.stolenAt||'')===(b.stolenAt||'')&& /* S2227 — and from one town */(a.brewKey||'')===(b.brewKey||'');} /* S1483 — tinctures stack by strength and day */
function bagAdd(item){
  // v64 — Honor the incoming item's qty when stackable. Pre-v64 this always
  // added "1 of name" regardless of the item.qty field, so arrow bundles
  // (qty:12 on the template) would only land 1 arrow at a time. The dq
  // ("delta-qty") fallback to 1 preserves all legacy callers that don't set
  // qty explicitly (single drops from corpses, unequip-to-bag, etc.).
  const dq = (item.qty && item.qty > 1) ? item.qty : 1;
  if(isStackable(item)){const ex=BAG.find(b=>sameStack(b,item));if(ex){ex.qty += dq;return;}}
  // No weight cap here — callers (buyItem/takeLootItem/harvestHerb) pre-check via canCarry().
  // Unequip also calls bagAdd but the item was already in EQ (same total weight), so no cap check applies.
  BAG.push({...item,qty:dq});
}

// ── ENCUMBRANCE / CARRY WEIGHT ─────────────────────────────────────────
// Pure-weight inventory (no slot cap). Each item has a weight; total is summed across BAG + EQ.
// Thresholds (ratio of total / maxCarry):
//   < 0.80: clear — no penalty
//   0.80..1.00: burdened — -20% stamina regen
//   1.00..1.25: overloaded — can't sprint, -50% move speed
//   >= 1.25: immobile — movement zeroed, pickup blocked
// Per-slot fallback weights for items missing explicit weight (legacy saves, shop stock without it).
// v61v: fallback weights — used for legacy items that don't carry an explicit
// `weight` field. Mirrors ARMOR_TYPES.armorW so new items (which use armorW)
// and legacy items (which fall through here) read the same weight.
const ARMOR_WEIGHT_BY_SLOT = {head:3, chest:8, hands:2, legs:5, feet:2, offhand:4, ring:0.1, amulet:0.2};
function itemWeight(it){
  if(!it) return 0;
  let w = it.weight;
  if(w === undefined){
    if(it.type==='potion') w=0.5;
    else if(it.type==='herb') w=0.2;
    else if(it.type==='misc' && it.name==='Mystic Scroll') w=0.1;
    else if(it.type==='misc') w=0.3;
    else if(it.type==='gold') w=0;
    else if(it.type==='equip') w=ARMOR_WEIGHT_BY_SLOT[it.slot]||2;
    else w=0.5;
  }
  return w * (it.qty || 1);
}
function bagWeight(){let t=0; for(const it of BAG) t+=itemWeight(it); return t-packCarried();}
// S2213 — the adventurer's kit, A (Michael's B on #1504, docs/design/adventurers-kit.md): a pack (2 kg, 40 gold, at every goods shop,
// by island in looks only: the Gatelands' wicker creel, the Mark's birch frame, Aurenne's saddle-roll). The first 20 kg of tools and
// goods in the bag (anything not `equip`: never a weapon, armour, a ring, a shield or a cloak) weigh nothing; past 10 kg in it the
// roll is the heavy roll (rollLoad, 12-character.js). One pack counts, and the pack itself is weighed. It saves as a bag item.
const PACK_HOLD=20,PACK_HEAVY=10,PACK_DEF={gatelands:{name:'Wicker Creel',ico:'🧺'},mark:{name:'Birch Pack Frame',ico:'🎒'},aurenne:{name:'Saddle-Roll',ico:'🎒'}};
function packItem(nk){const k=PACK_DEF[nk]?nk:'gatelands',P=PACK_DEF[k];return {name:P.name,ico:P.ico,type:'misc',weight:2,buyPrice:40,sellMult:.4,tool:'pack',pack:k};}
function hasPack(){return BAG.some(b=>b&&b.tool==='pack');}
function packable(it){return !!it&&it.type!=='equip'&&it.tool!=='pack';}
// what the pack holds: the packable bag's weight, to its 20 kg
function packCarried(){if(!hasPack())return 0;let s=0;for(const it of BAG)if(packable(it))s+=itemWeight(it);return Math.min(PACK_HOLD,s);}
// S977 — Fitted (Armour 25): the five worn pieces weigh half; a shield, the weapon, rings and the cloak as before
const ARMOUR_SLOTS=['head','chest','hands','legs','feet'];
function equipWeight(){const fit=perk('armour',25)?.5:1;let t=0; for(const k of Object.keys(EQ)) t+=itemWeight(EQ[k])*(ARMOUR_SLOTS.includes(k)?fit:1); return t;}
function totalCarryWeight(){return bagWeight() + equipWeight();}
function maxCarry(){return (50 + attrEff('might') * 5 + ((typeof WORLD!=='undefined'&&activeZoneId==='world')?WORLD.cargoBonus():0) + (typeof mountBagBonus==='function'?mountBagBonus():0) + (typeof fxOn==='function'&&fxOn('feather')?40:0) + (typeof _hasBuff==='function'&&_hasBuff('carryBoost')?(_activeBuffs('carryBoost')[0].amount||0):0))*(typeof gateGift==='function'&&gateGift('cloch')?1.5:1);} // v80 — the ship's hold counts when she's near
function encumbranceState(){
  const r = totalCarryWeight() / maxCarry();
  if(r >= 1.25) return 'immobile';
  if(r >= 1.00) return 'overloaded';
  if(r >= 0.80) return 'burdened';
  return 'clear';
}
function encumbranceColor(s){return s==='immobile'?'#cc4444':s==='overloaded'?'#dd8844':s==='burdened'?'#ccaa44':'#44cc66';}
function encumbranceLabel(s){return s==='immobile'?'IMMOBILE':s==='overloaded'?'Overloaded':s==='burdened'?'Burdened':'';}
// Returns true if adding `item` would keep total carry weight at or below 125% of max (the immobile threshold).
// Used by pickup/buy/harvest paths to prevent getting stuck above the immobile cap.
function canCarry(item){return totalCarryWeight() + itemWeight(item) <= maxCarry() * 1.25;}

// ── VIEWMODEL SWORD ──────────────────────────────────────────
// Weapon tier colours: name fragment → {blade, glow}
// ══════════════════════════════════════════════════════════════
// ITEM SYSTEM — Materials, Types, Enchantments
// ══════════════════════════════════════════════════════════════

// 10 material tiers — col=blade/body colour, guard=guard/trim, glow=enchant-ready light (null if no inherent glow)
const MATERIALS=[
  {tier:1,name:'Wooden',   blade:0x8B5E3C,guard:0x6B3E20,glow:null,        reqAttr:null,reqVal:0,  dropW:40},
  {tier:2,name:'Bronze',   blade:0xCD7F32,guard:0x9B5F12,glow:null,        reqAttr:null,reqVal:0,  dropW:28},
  {tier:3,name:'Iron',     blade:0xA8B0B8,guard:0x787880,glow:null,        reqAttr:'skill',reqVal:15, dropW:18},
  {tier:4,name:'Steel',    blade:0xDDE8EC,guard:0xA0B0B8,glow:null,        reqAttr:'skill',reqVal:30, dropW:10},
  {tier:5,name:'Mithril',  blade:0x3A5DA8,guard:0x2A3D88,glow:0x4466cc,   reqAttr:'skill',reqVal:45, dropW:4},
  {tier:6,name:'Adamant',  blade:0x2D6A2D,guard:0x1D4A1D,glow:0x33aa33,   reqAttr:'skill',reqVal:55, dropW:2.0},
  {tier:7,name:'Obsidian', blade:0x1A1A1A,guard:0x0D0D0D,glow:0x440088,   reqAttr:'skill',reqVal:65, dropW:1.0},
  {tier:8,name:'Draconic', blade:0xCC2200,guard:0x881100,glow:0xff4400,   reqAttr:'skill',reqVal:75, dropW:0.5},
  {tier:9,name:'Demonic',  blade:0x8800CC,guard:0x550088,glow:0xcc00ff,   reqAttr:'skill',reqVal:90, dropW:0.2},
  {tier:10,name:'Cosmic',  blade:0x88EEFF,guard:0x44CCDD,glow:0x00ddff,   reqAttr:'skill',reqVal:100, dropW:0.08},
];

// Weapon types — shape, slot, weight, base atk range multiplier
const WEAPON_TYPES=[
  // v61v: weights scaled from ~2 to ~3.5 for main weapons. Pre-v61v a sword weighed
  // 2, a potion 0.5 — a full plate loadout was still well under the 40-point burdened
  // threshold. Now weapons anchor at 2–5, armor at 2–8, so a worn kit (weapon +
  // cuirass + greaves + helmet) sits at 15–18 and a bag of 20 items pushes the
  // player toward burdened. Relative weights preserved — dagger still lightest,
  // flail still heaviest of the one-handers. Stamina-per-swing (weight × 7) also
  // goes up proportionally, which tracks with the "heavy weapon = heavier swing"
  // design the system already models.
  {type:'Dagger',    slot:'weapon',weight:1.5,atkMult:[0.55,0.70],shape:'dagger',   wType:'pierce'},
  {type:'Sword',     slot:'weapon',weight:3,  atkMult:[0.75,0.90],shape:'sword',    wType:'slash'},
  {type:'Longsword', slot:'weapon',weight:4,  atkMult:[0.85,1.05],shape:'longsword',wType:'slash'},
  {type:'Scimitar',  slot:'weapon',weight:3,  atkMult:[0.80,0.95],shape:'scimitar', wType:'slash'},
  {type:'Mace',      slot:'weapon',weight:4,  atkMult:[0.90,1.15],shape:'mace',     wType:'blunt'},
  {type:'Flail',     slot:'weapon',weight:5,  atkMult:[0.95,1.25],shape:'flail',    wType:'blunt'},
  // S1456 — the spear (Michael's 1 A on #745): a one-handed thrust, the shield kept, 2.4 m hull to hull in a 40° line, one
  // target, the longsword's tell (its row, WEAPON_ATTACKS.Spear in 74-strikes.js). Pierce, trained by Blade (weaponSkill).
  {type:'Spear',     slot:'weapon',weight:3.5,atkMult:[0.80,1.00],shape:'spear',    wType:'pierce'},
  // v64 — Bow. Two-handed (clears offhand on equip via _clearOffhandForTwoHander).
  // atkMult is the BOW's contribution; the arrow's arrowDmg stacks on top via
  // applyBowDamage at release time. Bows are deliberately lighter than swords on
  // their atkMult — the arrow is half the damage equation. Finesse, not Might,
  // is the primary stat (BOW_FINESSE_DMG bonus, +4% per point). The hi-end on
  // atkMult is what TIER_VALUE prices off of, so bows cost between sword and
  // dagger tier at the same material — appropriate for an "approach weapon"
  // class that also requires ammo.
  {type:'Bow',       slot:'weapon',weight:3,  atkMult:[0.60,0.80],shape:'bow',      wType:'pierce', twoHand:true},
  // S1457 — the crossbow (Michael's 2 A on #745): the bow's roll, no draw, shot at the full draw ×1.15, a 2.0 s span (XBOW,
  // 10-player.js); bolts, not arrows. Two-handed, so it stows the shield. Weight 4, a pound over the bow.
  {type:'Crossbow',  slot:'weapon',weight:4,  atkMult:[0.60,0.80],shape:'crossbow', wType:'pierce', twoHand:true},
  // v65 — Two-handed melee weapons. Shipped as the second user of the
  // _clearOffhandForTwoHander() helper (Bow was the first). Defining traits:
  //   - twoHand:true            → auto-stows offhand on equip
  //   - cleaveTargets:N         → single swing hits up to N enemies in arc
  //   - postureMult:M           → multiplier on POSTURE_DRAIN_* per hit
  //   - blockReduce:R           → RMB-held block damage reduction (vs .35 bare/1H)
  //
  // Identity grid:
  //   Claymore   → balanced 2H sword. Cleave 3, block 50%, slash. Pack-clear weapon.
  //   Great Axe  → pure offense, narrower arc. Cleave 2, block 50%, slash. Mid spec.
  //   War Hammer → single-target specialist. Cleave 1, posture 2.25, +damage,
  //                blunt. Best vs brutes / bosses / armored singletons.
  //   Great Club → wooden T1 starter, between mace and war hammer. Cleave 1,
  //                postureMult 1.5, block 40%, blunt. Barnaby stocks it.
  //
  // atkMult numbers calibrated against the 1H baseline: Sword [.75,.90] → Claymore
  // [1.4,1.7]. War Hammer gets +15% over Claymore to compensate for cleave 1.
  /* S2773 — Michael's C on #2166: between the mace's 0.90–1.15 and the war hammer's 1.65–2.00, a two-hander's premium at the mace's pace (was 0.55–0.75, a dagger's) */
  {type:'GreatClub', slot:'weapon',weight:4,  atkMult:[1.10,1.35],shape:'greatclub',  wType:'blunt', twoHand:true, cleaveTargets:1, postureMult:1.5,  blockReduce:0.40},
  {type:'Claymore',  slot:'weapon',weight:6,  atkMult:[1.40,1.70],shape:'claymore',   wType:'slash', twoHand:true, cleaveTargets:3, postureMult:1.75, blockReduce:0.50},
  {type:'GreatAxe',  slot:'weapon',weight:7,  atkMult:[1.50,1.85],shape:'greataxe',   wType:'slash', twoHand:true, cleaveTargets:2, postureMult:1.75, blockReduce:0.50},
  {type:'WarHammer', slot:'weapon',weight:7,  atkMult:[1.65,2.00],shape:'warhammer',  wType:'blunt', twoHand:true, cleaveTargets:1, postureMult:2.25, blockReduce:0.50},
];

// Weapon physical damage type inference. New weapons from makeItem carry wType directly; legacy gear
// (Rusty Sword, quest rewards) falls back via weaponShape. Unarmed defaults to blunt.
// Declared here (not near applyMeleeDamage) because itemStatShort/itemDesc reference it and need
// guaranteed visibility — forward-referencing a later `const` was causing ReferenceErrors in some browsers.
const WSHAPE_TO_WTYPE = {dagger:'pierce', sword:'slash', longsword:'slash', scimitar:'slash', mace:'blunt', flail:'blunt', spear:'pierce', bow:'pierce', crossbow:'pierce', claymore:'slash', greataxe:'slash', warhammer:'blunt', greatclub:'blunt', staff:'blunt', wand:'blunt'};
// S1849 — magical implements (Michael's B on #1111, docs/design/magical-implements.md, session 1): an implement changes one form, never a
// spell's damage. The staff (two hands, the Great Club's row): Held's cone reaches 5.5 m (4), Laid reaches 16 m (12), a laid thing lasts
// ×1.25. The wand (one hand, blunt 0.35–0.45; Cloch's is the maul, the Mace's row): a sent bolt flies ×1.5 as far (45 m for 30) and the
// Cast row's wind-up is 0.28 s (0.35). Each bears one school's emblem (`school`, or none): that school's words cost 10% less, 20% for a
// piece found in a gate (`found`), added to Thrift's 15% (at most 35% off). They are kept out of WEAPON_TYPES, so no loot table, forge or
// shop rolls one until the sheet's third session stocks the guild and the vaults; the orb and the tome are its second.
const IMPLEMENT_TYPES={
  staff:{type:'Staff',slot:'weapon',weight:4,  atkMult:[0.55,0.75],shape:'staff',wType:'blunt',twoHand:true,cleaveTargets:1,postureMult:1.5,blockReduce:0.40},
  wand: {type:'Wand', slot:'weapon',weight:1.5,atkMult:[0.35,0.45],shape:'wand', wType:'blunt'},
  maul: {type:'Maul', slot:'weapon',weight:4,  atkMult:[0.90,1.15],shape:'mace', wType:'blunt'},
};
const IMPLEMENT={heldReach:5.5,laidReach:16,laidDur:1.25,sentReach:45,castTell:.28,cut:.10,foundCut:.20,cutMax:.35,
  tomeWild:.10,tomeWildSteady:.05,tomeMixed:.03,tomeTell:2,orbKeep:60,
  guildPrice:{staff:60,wand:80,tome:120},orbPrice:120,tomeRank:1,orbGate:1/3,foundMaster:1/4,foundChest:1/20,foundChestTier:4,orbEnchants:['mp_regen','magic_boost','fortify_int']}; /* S1850 — the tome: Impression ×0.8 (TIER_MAG_TOME), wild a third as often, every wind-up doubled */
// S2370 — what a gate keeps (what-a-gate-keeps-build.md, Michael's C on #1092): a lesser gate's coffer holds 2 pieces, its floor's tier
// plus one and at most 4; a weapon roll in five is a found implement of the gate's school. 68-dungeon-misc.js lays it.
const GATE_KEEP={cofferN:2,tierUp:1,tierMax:4,implement:1/5};
// S1850 — the tome (the sheet's second session, its other half the orb's kept cast): an off-hand book, no shield, no block, weight 1.
const TOME_TYPE={type:'Tome',slot:'offhand',weight:1};
// S1854 — the orb (the sheet's second session, its first half the tome): an off-hand glass, no shield, no block, weight 1; it keeps one cast.
// Never sold (the page): one gate in three keeps one, the sheet's third session.
const ORB_TYPE={type:'Orb',slot:'offhand',weight:1};
function weaponDamageType(w){
  if(!w) return 'blunt';
  if(w.wType) return w.wType;
  if(w.weaponShape && WSHAPE_TO_WTYPE[w.weaponShape]) return WSHAPE_TO_WTYPE[w.weaponShape];
  return 'slash';
}

// ── Pre-attack telegraph tuning ─────────────────────────────────────────────
// Each enemy archetype has a wind-up duration before its strike lands. Brutes take longer
// (telegraphing heavy blows), light/fast enemies telegraph briefly. The player sees a red
// emissive pulse during this window and hears sndTelegraph at the start, giving a legible
// tell for timing a block/parry.
// v61d5 — Roster audit. Phantom + Wraith were missing entries (fell through to the
// 0.35 default) and now have tuned values matching their role: ranged casters with
// brief melee wind-ups when forced into close range. Slime dropped from 0.40 → 0.30
// — a tier-1 trash mob shouldn't telegraph longer than a Skeleton. Vestigial Wolf
// entry removed — the only wolf-shape in the game is the Faolchú boss, which uses
// its own bossDef.telegraphBase path, not this table. No retuning of the existing
// 11 values; that's a playtest-driven pass deferred to a future session now that
// the visuals actually render (v61d1).
// S282 — the tells lengthened to 0.45–0.9 s (combat, Michael's B: A's second piece). At 0.24–0.55 s they sat near a
// human reaction time, so a parry went by rhythm, not by reading. Each value is today's mapped onto the new range
// (0.24 → 0.45, 0.55 → 0.90), so the order is kept: the kobold is still the quickest, the golem the slowest. The tell
// is read from the body now: the shared wind-up pose (e._wind, Session 130) runs the whole tell, and the red glow
// comes only in its last 0.15 s (TELL_GLOW_S).
// S940 — the tells by kind live in the attack table now (FOE_ATTACKS, 74-strikes.js), and TELEGRAPH_BY_NAME is built there from it.
const TELL_MIN=.45,TELL_DEFAULT=.61,TELL_GLOW_S=.15; /* S940 — TELL_DEFAULT is the families' tell in the attack table */
function telegraphDuration(e){
  if(!e) return TELL_DEFAULT;
  const t=TELEGRAPH_BY_NAME[e.baseType] ?? TELEGRAPH_BY_NAME[e.name] ?? foeAttack(e).tell;
  return (typeof bossPhased==='function'&&bossPhased(e)&&!e.isBoss)?Math.max(TELL_MIN,t*bossTellMult(e)):t; /* S2865 — a master's and a dragon's tells ×0.9 a phase (BOSS_PHASES); the Faolchú's are its own tick's */
}
// Pulse the enemy's emissive red during wind-up; reset to black when done/cancelled.
// Shared across dungeon + zone telegraph ticks so visual behavior stays consistent.
// v61d1 — Resolve the primary "body" Mesh on an enemy for telegraph and
// stagger-flash effects. Pre-v61d1 these effects accessed e.mesh.children[0]
// directly, which silently failed on humanoid/brute/wolf-shaped enemies
// where children[0] is a leg-pivot Group (no .material property). Slimes,
// elementals, and wraiths/phantoms had a Mesh at children[0] and worked
// fine. The bug was masked by the audio cue (sndTelegraph) carrying the
// warning signal even when the visual flash didn't render — players
// learned to react to the sound and never noticed the missing visual.
//
// Resolution priority:
//   1. limbs.torso — humanoids, brutes, wolf (Faolchú). Set in buildEnemy
//      and buildFaolchuMesh.
//   2. limbs.body  — slimes, elementals. Set in their respective branches.
//   3. First child with a material — any shape that didn't register
//      torso/body in limbs (mimics, wraiths use this fallback).
//   4. children[0] — legacy last-resort path; same as the old behavior.
//
// Returning null is also safe — both telegraphPulse and the parry stagger
// guard with `if(m && m.material/.emissive)` before mutating.
function enemyBodyMesh(e){
  if(!e || !e.mesh) return null;
  if(e.limbs && e.limbs.torso) return e.limbs.torso;
  if(e.limbs && e.limbs.body) return e.limbs.body;
  if(e.mesh.children){
    const m = e.mesh.children.find(c => c && c.material);
    if(m) return m;
  }
  return e.mesh.children && e.mesh.children[0];
}
function telegraphPulse(e, progress){
  e._wind=progress; // v80 S130 — the shared attack pose reads it
  if(e._feint>0){const T=e.telegraphMax||TELL_DEFAULT;e._wind=Math.min(1,progress*T/Math.max(.05,T-e._feint));} /* S1140 — a feint's pose tops out at the kind's tell and holds through the pause */
  // S282 — the glow only in the tell's last TELL_GLOW_S seconds; the pose carries the rest
  const left=(1-progress)*(e.telegraphMax||TELL_DEFAULT),k=Math.max(0,Math.min(1,1-left/TELL_GLOW_S));
  const body = enemyBodyMesh(e);
  const m = body && body.material;
  // S1136 — a heavy blow's glow is red, a light one's gold (Michael's A on #430: the heavy is read by its length and its red)
  if(m && m.emissive){ if(e._heavy) m.emissive.setRGB(k*0.75, k*0.08, k*0.05); else m.emissive.setRGB(k*0.75, k*0.52, k*0.08); }
}
function telegraphReset(e){
  e._wind=0;e._feint=0;
  const body = enemyBodyMesh(e);
  const m = body && body.material;
  if(m && m.emissive) m.emissive.setRGB(0,0,0);
}
// v71 — Shieldbearer shield prop. Builds a round wooden shield with an iron rim
// and boss, parents it to the LEFT arm pivot (limbs.armL) so it follows the body,
// and raises that arm across the torso into a guard pose. Stores refs on limbs so
// dropShieldGuard can lower the arm when the guard breaks. Only the humanoid build
// exposes armL/torso; guarded against missing limbs defensively.
function attachShieldProp(g, limbs, sc, kind){
  if(!limbs || !limbs.armL) return;
  const arm = limbs.armL;
  // Round shield — short cylinder (disc) faced forward, wood body + dark rim + boss.
  const shieldG = new THREE.Group();
  // S231 — a person carries the weapon kit's shield (the captain's round, the shieldbearer's tower), its face turned to +z
  if(limbs.person&&typeof buildWeapon==='function'){const k=buildWeapon(kind||'round');k.rotation.y=-Math.PI/2;shieldG.add(k);shieldG.userData.kit=kind||'round';}
  else{
  const wood = new THREE.MeshLambertMaterial({color:0x6b4a2a});
  const iron = new THREE.MeshLambertMaterial({color:0x3a3a40});
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.20*sc,.20*sc,.05*sc,16), wood);
  disc.rotation.x = Math.PI/2;            // face the disc forward (+Z)
  shieldG.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.20*sc,.025*sc,8,18), iron);
  rim.position.z = .01*sc;
  shieldG.add(rim);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(.05*sc,8,8), iron);
  boss.position.z = .04*sc;
  shieldG.add(boss);}
  // Position the shield off the forearm, rotated to sit across the front of the body.
  shieldG.position.set(0, -0.20*sc, 0.12*sc);
  arm.add(shieldG);
  limbs.shieldProp = shieldG;
  // Raised-guard pose: rotate the left arm forward + inward so the shield covers
  // the torso front. Stored as the "up" pose; dropShieldGuard lerps toward armDownX.
  limbs.shieldArm = arm;
  limbs.shieldArmUpX = -1.15;   // arm raised forward
  limbs.shieldArmUpZ = 0.5;     // swung inward across the body
  limbs.shieldArmDownX = 0.0;
  limbs.shieldArmDownZ = 0.0;
  arm.rotation.x = limbs.shieldArmUpX;
  arm.rotation.z = limbs.shieldArmUpZ;
}
// v71 — Lower a broken Shieldbearer's guard: snap the shield arm down to its
// rest pose. Called from the guard-break branch in both strike resolvers. Cheap
// and idempotent — no-op if the enemy has no shield prop.
function dropShieldGuard(e){
  const L = e && e.limbs;
  if(!L || !L.shieldArm) return;
  L.shieldArm.rotation.x = L.shieldArmDownX || 0;
  L.shieldArm.rotation.z = L.shieldArmDownZ || 0;
}
// v71.1 — Re-raise a Shieldbearer's guard after it recovers from a stagger.
// Called at the stagger-expiry point in both enemy ticks. Only acts on an enemy
// that HAS a shield prop but whose guard is currently down (broken) — so it's a
// no-op for everything else, and for a Shieldbearer whose guard never broke.
// Makes a drawn-out fight require re-breaking the guard rather than being a
// one-and-done: power-attack/flank to break, kill it before it recovers, or
// break it again. The brief flash + toast tells the player the window closed.
function reraiseGuard(e){
  const L = e && e.limbs;
  if(!L || !L.shieldArm || !L.shieldProp) return;   // not a Shieldbearer
  if(e.shieldUp) return;                             // guard already up
  if(e.dead) return;
  if(e._rung){if(e.alert)return;e._rung=false;}      // S1077 — Ringing broke it: down while the fight lasts
  e.shieldUp = true;
  L.shieldArm.rotation.x = (typeof L.shieldArmUpX==='number') ? L.shieldArmUpX : -1.15;
  L.shieldArm.rotation.z = (typeof L.shieldArmUpZ==='number') ? L.shieldArmUpZ : 0.5;
  // Brief cyan-white flash to read "guard back up" — distinct from the orange
  // stagger/telegraph flash so it doesn't read as another break.
  const body = enemyBodyMesh(e);
  const m = body && body.material;
  if(m && m.emissive){
    m.emissive.setHex(0x66aaff);
    setTimeout(()=>{ if(m && m.emissive) m.emissive.setHex(0); }, 200);
  }
  showMsg(`🛡️ ${e.name} raises its guard again.`, '#88bbff');
}

// Armor types
const ARMOR_TYPES=[
  // v61v: armorW scaled up alongside WEAPON_TYPES weights. Cuirass is the clear
  // anchor at 8 (was 5) — a decision to wear heavy chest is now a real trade with
  // carry capacity. Accessories (ring/amulet) kept at trivial weight — they're
  // not the encumbrance lever. Shield bumped to 4 so dual-wielding trades against
  // equip weight, not just stamina cost.
  {type:'Helmet',    slot:'head',   defMult:0.8, armorW:3},
  {type:'Amulet',    slot:'amulet', defMult:0.3, armorW:0.2},  // small def (2 at tier 5) + enchants
  {type:'Cuirass',   slot:'chest',  defMult:2.0, armorW:8},
  {type:'Buckler',   slot:'offhand',defMult:1.0, shieldType:'shield',blockMult:1.0, armorW:4},
  {type:'Ring',      slot:'ring',   defMult:0.15,armorW:0.1},  // very slight def (1) + enchants
  {type:'Gauntlets', slot:'hands',  defMult:0.6, armorW:2},
  {type:'Greaves',   slot:'legs',   defMult:0.9, armorW:5},
  {type:'Boots',     slot:'feet',   defMult:0.5, armorW:2},
];
// S564 — the light and robe lines (Michael's A on DECISION #163; the look is #161, read from `item.line`). Each piece is the
// heavy piece of its slot scaled: light at 60% of its defence and 40% of its weight (a set of five weighs 8), gated by
// Finesse; robes at 25% and a quarter (cowl, robe, wraps, under-robe; no boots), gated by Intelligence; both on the heavy
// line's curve (ARMOR_FORT_REQ). One small virtue each, read where the thing is decided: a light piece worn makes you 3%
// harder to notice while sneaking (_sneakDetectMult), a robe piece adds 3 max mana a tier (getArmorEnchantBonuses).
// Priced at 90% (light) and 100% (robes) of the heavy piece.
const ARMOR_LINES={
  light:{def:.6,w:.4,price:.9,req:'finesse',     names:{head:'Hood',chest:'Jerkin',hands:'Bracers',legs:'Leggings',feet:'Soft Boots'}},
  robe: {def:.25,w:.25,price:1,req:'intelligence',names:{head:'Cowl',chest:'Robe',hands:'Wraps',legs:'Under-robe'}}};
const ARMOR_LINE_TYPES=[];
for(const ln in ARMOR_LINES){const L=ARMOR_LINES[ln];for(const slot in L.names){const H=ARMOR_TYPES.find(t=>t.slot===slot);
  ARMOR_LINE_TYPES.push({type:L.names[slot],slot,line:ln,defMult:H.defMult*L.def,armorW:Math.round(H.armorW*L.w*100)/100,priceDefMult:H.defMult,priceMult:L.price});}}
function lineType(line,slot){return ARMOR_LINE_TYPES.find(t=>t.line===line&&t.slot===slot)||null;}
// the type an armour item was made from: its line's piece, or the heavy piece of its slot (shields by shieldType)
function armorTypeOf(it){if(!it||!it.slot)return null;if(it.line)return lineType(it.line,it.slot);
  if(it.shieldType==='shield')return ARMOR_TYPES.find(t=>t.type==='Buckler');return ARMOR_TYPES.find(t=>t.slot===it.slot)||null;}
function armorPrice(t,typeObj){return Math.max(5,Math.round(TIER_VALUE[t]*(0.5+((typeObj.priceDefMult||typeObj.defMult)||0.3)*0.3)*(typeObj.priceMult||1)));}
function armorReq(t,typeObj){if(t<3)return {reqAttr:null,reqVal:0};const ln=typeObj&&typeObj.line;return ln?{reqAttr:ARMOR_LINES[ln].req,reqVal:ARMOR_FORT_REQ[t]||0}:{reqAttr:'armour',reqVal:SKILL_GATE[t]||0};} /* S941 — heavy armour reads the Armour skill (skills and perks A); the light and robe lines keep their attribute, asked in decisions.md */
function linePieces(line){let n=0;for(const k in EQ){const it=EQ[k];if(it&&it.line===line)n++;}return n;}

// ── BOOKS ────────────────────────────────────────────────────────
// Read-once skill books (Oblivion model). First read: +1 to the attribute + book is consumed.
// Book title stays in `booksRead` Set so if another copy appears, reading it shows the lore
// but skips the bonus (with a message). 6 books — one per attribute. Lore is tied to the
// Three Registers and to existing NPCs where possible.
//
// Each book has: id, name, ico, attr (which attribute key gets +1), pages (array of strings).
// Pages are rendered one at a time in the book reader UI.
const BOOKS=[
  {id:'aldrics_third', name:"The Forge-Man's Third Treatise", ico:'📕', attr:'might',
   pages:[
     "THE FORGE-MAN'S THIRD TREATISE ON THE BLADE\n\nBeing a short accounting of what the first two treatises got wrong, written in the thirty-seventh year at the forge. As is the custom of the forge-men of Ashenmoor, the author's name is not given — only the work.",
     "A sword is heavier than you think and lighter than you fear. The mistake of the young arm is to swing from the shoulder. The mistake of the old arm is to swing from the hip. A proper strike comes from the foot planted in the earth, travels the spine, and leaves at the wrist. The shoulder is only the path.",
     "Against a larger man, never meet steel with steel. Let his blow pass. Let the weight of his own swing pull him. He will step where you were, and you will not be there.\n\nAgainst a smaller man, never chase. A smaller man who will not stand is not a smaller man — he is a man you have not yet caught. Plant. Wait. He must come.",
     "The old argument says the blade is a tool. I have never agreed. A tool does what the hand asks. A blade does what the blade was made for, and the hand is only permitted to hold it for a while.\n\n— the forge-man of Ashenmoor, year thirty-seven."
   ]},
  {id:'stoics_rampart', name:"The Stoic's Rampart", ico:'📗', attr:'fortitude',
   pages:[
     "THE STOIC'S RAMPART\n\nA soldier's collection. Author unknown. Copied from a garrison manuscript at Mur Pierre in an unremembered year.",
     "You will be struck. Accept this before you walk the road. The blow is coming; the only question is what shape it arrives in, and what shape you are in when it does.\n\nFear is not the blow. Fear is the arriving. The blow itself is nothing — it is over before you know it has begun.",
     "The shield does not save you. The shield buys you a breath. A breath is enough to remember your footing. Footing is enough to remember the blade. The blade is enough to answer.\n\nSo: the shield saves you, after all. Just not in the way the young think."
   ]},
  {id:'fletchers_hand', name:"The Fletcher's Hand", ico:'📘', attr:'finesse',
   pages:[
     "THE FLETCHER'S HAND\n\nNotes on precision work. For the apprentice who has passed the first year and still wishes to continue.",
     "A crooked arrow is not an arrow. It is a short stick with feathers. Do not loose it — it will embarrass the bow, the fletcher, and the target, in that order.",
     "The mistake beginners make is to work quickly. The mistake masters make is to work slowly. Neither is precision. Precision is a single correct motion done without pause because the hand has already done it ten thousand times.\n\nWork until the motion thinks for you. Then, and only then, work faster."
   ]},
  {id:'winds_account', name:"The Wind's Account", ico:'📙', attr:'swiftness',
   pages:[
     "THE WIND'S ACCOUNT\n\nFrom the journals of a courier of the northern roads. The author's name is lost; the route is not.",
     "The first thing a runner learns is that the road is longer than the map. The map promises a straight line. The road gives you a river to cross, a landowner to argue with, and a hill the cartographer was too polite to draw.\n\nLearn your roads by foot. Maps are for men who sit.",
     "The second thing a runner learns is that the body will lie to you. It will tell you to stop at mile four. It is wrong. Stop at mile nine, and only if there is water.\n\nThe third thing a runner learns is never tell anyone what the second thing was. Let them find out. They will run faster for having been fooled."
   ]},
  {id:'of_binding_stones', name:"Of Binding Stones", ico:'📔', attr:'intelligence',
   pages:[
     "OF BINDING STONES\n\nA commentary on the deep carvings. Academic draft — not for circulation outside the Royal Herald's office. Aldwyn of Ironhaven, revised.",
     "It is a common error to call the sigils decorative. They are not. Decoration is a later language's word for something whose purpose has been forgotten. The sigils had a purpose when they were cut.\n\nThe purpose was to hold something still. The something is not in the stone. The something is the stone — the world itself, at that point, at that moment.",
     "The three registers are not interchangeable. A sigil carved in the deep tongue binds. The same figure copied in the common tongue is a drawing of a sigil, which is a different object entirely. The academies know this and pretend otherwise.\n\nWhen you see a sigil that has been overwritten in a later hand, you are looking at an act of war.",
     "I have not yet told Lord Caldric the extent of my findings. I am not yet sure whether that is prudence or cowardice. The two often look the same from inside.\n\n— A., Royal Herald's Office, spring."
   ]},
  {id:'letters_from_ashwold', name:"Letters from Ashwold", ico:'📓', attr:'resolve',
   pages:[
     "LETTERS FROM ASHWOLD\n\nCorrespondence recovered from a cottage on the southern moor. Written during the Long Winter. The addressee is a young healer; the writer is her teacher.",
     "My dear girl,\n\nYou asked me how I keep going. I will tell you honestly, because you have asked honestly. I do not keep going. I stop, every evening, and do not believe I will begin again. And every morning, against my better judgment, I begin again.\n\nThis is all there is. The trick is that the stopping is real and the beginning is also real, and the world does not ask you to pretend otherwise. It only asks you to do the beginning part, one more time.",
     "You will lose patients. You will lose the ones you were sure you could save. You will find yourself at a table after, drinking something you usually don't, and you will think: I am not made for this.\n\nYou are. You are made for this precisely because you thought you weren't. The ones who never doubt themselves are the ones I refuse to teach.",
     "The winter will end. I know this because it always has, and because I have counted. Seventy-one winters. The last one, I think, will end too, though I will not be there to see it.\n\nKeep writing. The letters help me more than you know.\n\n— M."
   ]},
];

// Runtime Set of book ids the player has read. Persisted in saves.
const booksRead=new Set();

// v80 S470 — co-op rules (Michael's A on #119): a roll that decides an outcome comes from a seeded stream keyed by place
// and id. Every loot roll below draws from lootRand(): Math.random unless a stream is set, which rollContainerLoot does when
// its caller gives the container a key, so two machines that agree on the key and the clock roll the same contents.
function seededRng(place,id){let h=2166136261>>>0;const s=String(place)+'|'+String(id);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}let a=h||1;
  return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
let LOOT_RNG=null;
function lootRand(){return LOOT_RNG?LOOT_RNG():Math.random();}
function withLootRng(rng,fn){const was=LOOT_RNG;LOOT_RNG=rng;try{return fn();}finally{LOOT_RNG=was;}}
// the day of the world's clock, for a container that refills: the same key rolls the same contents within one game day
// S1073 — the loot follows the place (Michael's A on DECISION #394: the tier sets the metal). A roll's material cap reads the level of
// the danger tier where it is rolled (1, 6, 11, 16), never yours: a foe's corpse its own tier, a dungeon's container its floor's,
// a site's or a wreck's chest the region where it stands. LOOT_TIER is set for one roll by withLootTier; a roll with none set
// reads the tier where you are (indoors, the town the room belongs to).
let LOOT_TIER=null;
let LOOT_SCHOOL=null; /* S2370 — the school a coffer's found implement takes, set for its roll (gateCofferItems) */
function withLootTier(t,fn){if(t==null)return fn();const was=LOOT_TIER;LOOT_TIER=t;try{return fn();}finally{LOOT_TIER=was;}}
function lootTierHere(){
  try{
    if(typeof isInterior==='function'&&isInterior()&&typeof currentHouse!=='undefined'&&currentHouse){const h=currentHouse.parent||currentHouse,S_=h.site&&typeof SETTLE!=='undefined'&&SETTLE.get?SETTLE.get(h.site):null,o=S_&&S_.site?S_.site:(h.x!=null?h:null);if(o&&o.x!=null&&typeof worldTierAt==='function')return worldTierAt(o.x,o.z);}
    if(typeof tierHere==='function')return tierHere();
  }catch(e){}
  return 1;
}
function lootLevel(){return typeof tierLevel==='function'?tierLevel(LOOT_TIER!=null?LOOT_TIER:lootTierHere()):1;}
function lootDay(){return Math.floor(((typeof worldState!=='undefined'&&worldState&&worldState.gameTimeAbsMinutes)||0)/1440);}

function makeBookItem(def){
  // Build a bag-ready copy. weight: 0.5, worth small sell value (books are for reading, not selling).
  return {name:def.name, ico:def.ico, type:'book', bookId:def.id, weight:0.5,
          buyPrice:0, sellMult:0.1};
}
function randomBookItem(){
  const skill=BOOKS.filter(b=>b.attr); /* S979 — the lore books (attr:null, 20-quests.js) are not in the skill-book roll */
  return makeBookItem(skill[Math.floor(lootRand()*skill.length)]);
}

// Pick a random herb suitable for loot drops. Strategy: pick from all herbs whose zone isn't
// the special 'dungeon' marker. HERB_DEF values have an `item` field ready to pocket.
function randomLootHerb(){
  const keys=Object.keys(HERB_DEF);
  if(!keys.length)return null;const isle=typeof herbIsleHere==='function'?herbIsleHere():'gatelands';
  // Filter out any dungeon-only herbs so adventurers/barrels don't cough up rare underground flora.
  const pool=keys.filter(k=>HERB_DEF[k].zone!=='dungeon'&&HERB_DEF[k].zone!=='gate'&&(typeof herbIsland!=='function'||herbIsland(k)===null||herbIsland(k)===isle)); /* S1886 — a gate's plants grow only by their gate; S1940 — the land herbs of the island it lies on (#1202 A) */
  const k=pool.length?pool[Math.floor(lootRand()*pool.length)]:keys[Math.floor(lootRand()*keys.length)];
  return {...HERB_DEF[k].item, qty:1};
}

// Weapon enchantments
const WEAPON_ENCHANTS=[
  {id:'fire',    name:'of Flames',    col:0xff4400,light:0xff6600,
    effect:(dmg)=>({extraDmg:Math.floor(dmg*0.25),extraType:'fire',   msg:'🔥 Fire'})},
  {id:'frost',   name:'of Frost',     col:0x88ddff,light:0x44aaff,
    effect:(dmg)=>({extraDmg:Math.floor(dmg*0.20),extraType:'frost',  msg:'❄ Frost', stagger:0.8})},
  {id:'shock',   name:'of Shock',     col:0xffee22,light:0xddcc00,
    effect:(dmg)=>({extraDmg:Math.floor(dmg*0.22),extraType:'shock',  msg:'⚡ Shock'})},
  {id:'absorb_hp',  name:'of Life Drain', col:0xff2244,light:0xdd0033,
    effect:(dmg)=>({extraDmg:0,extraType:'absorb_hp',  healPlayer:Math.floor(dmg*0.20),msg:'🩸 Drain'})},
  {id:'absorb_st',  name:'of Fatigue',    col:0xaaff44,light:0x88dd22,
    effect:(dmg)=>({extraDmg:0,extraType:'absorb_st',  stealStam:Math.floor(dmg*0.15), msg:'💪 Fatigue'})},
  {id:'absorb_mp',  name:'of Soul Tap',   col:0xaa44ff,light:0x8822dd,
    effect:(dmg)=>({extraDmg:0,extraType:'absorb_mp',  gainMana:Math.floor(dmg*0.18),  msg:'✦ Soul Tap'})},
];

// Armor enchantments
const ARMOR_ENCHANTS=[
  {id:'stamina_boost', name:'of Endurance',  apply:(it)=>({maxStaminaBonus:(it.tier||1)*8})},
  {id:'magic_boost',   name:'of the Mage',   apply:(it)=>({maxManaBonus:(it.tier||1)*10})},
  {id:'health_boost',  name:'of Vitality',   apply:(it)=>({maxHPBonus:(it.tier||1)*12})},
  {id:'hp_regen',      name:'of Mending',    apply:(it)=>({hpRegen:(it.tier||1)*0.08})},
  {id:'st_regen',      name:'of Vigor',      apply:(it)=>({stRegen:(it.tier||1)*0.12})},
  {id:'mp_regen',      name:'of Clarity',    apply:(it)=>({mpRegen:(it.tier||1)*0.10})},
  {id:'fortify_might', name:'of Might',      apply:(it)=>({mightBonus:Math.ceil((it.tier||1)/3)})},
  {id:'fortify_fort',  name:'of Fortitude',  apply:(it)=>({fortitudeBonus:Math.ceil((it.tier||1)/3)})},
  {id:'fortify_fin',   name:'of Finesse',    apply:(it)=>({finesseBonus:Math.ceil((it.tier||1)/3)})},
  {id:'fortify_swift', name:'of Swiftness',  apply:(it)=>({swiftnessBonus:Math.ceil((it.tier||1)/3)})},
  {id:'fortify_int',   name:'of Intellect',  apply:(it)=>({intBonus:Math.ceil((it.tier||1)/3)})},
  // v61c8 — Unique boss-drop enchants. Flagged _unique:true so the random
  // armor enchant roller (line ~1697) skips them — only spawn via explicit
  // attachment in boss death code. Must live in this array so save/load
  // reconstruction can find them by id (_restoreEnchant searches this
  // array). Stats are tier-fixed (don't scale by item.tier) since these
  // enchants aren't applied to procedurally-tiered loot.
  {id:'faolchu_mark', name:'of the Sigil-Reader', _unique:true,
   apply:(it)=>({intBonus:3, maxManaBonus:30, mpRegen:0.30})},
];

// Base atk values per tier (before weapon type multiplier)
// v56 rebalance: softened from old curve [0, 8, 14, 20, 28, 38, 50, 64, 82, 104, 130] (~1.4×/tier)
// to ~1.29×/tier. New weapons are still meaningfully better per tier, but the jump from e.g. Iron
// to Mithril is "10 vs 15 hits" not "3 vs 1 hit". Paired with level-scaled enemy HP so combat
// stays engaging as the player progresses.
const TIER_BASE_ATK=[0, 8, 10, 13, 17, 22, 28, 36, 47, 61, 80]; // index=tier

// Base def per tier (before armor type multiplier)
const TIER_BASE_DEF=[0, 1, 2, 3, 5, 7, 10,14,19,25, 32]; // index=tier

// v57 price curve — base gold value per tier. Weapons scale by atkMult[1]; armor scales by
// (0.5 + defMult*0.3). Designed so Mithril longsword ≈ 290g, Adamant ≈ 790g — matching the
// user's "mundane tiers cheap, magical tiers expensive" progression. Big jumps at T5 (Mithril —
// first magical tier with glow) and T7 (Obsidian — endgame-tier).
const TIER_VALUE=[0, 5, 20, 40, 75, 275, 750, 2000, 5000, 12000, 30000];

// v57 armor fortitude requirements — mirrors MATERIALS.reqVal (the weapon might curve).
// Kept as a table instead of a formula so the curve is obvious at a glance.
const ARMOR_FORT_REQ=[0, 0, 0, 5, 10, 16, 24, 32, 40, 48, 56];

// Shield block% per tier
const TIER_BLOCK=[0,.20,.30,.40,.50,.60,.68,.75,.82,.88,.94];

// Build an item object from components
// S552 — capes and cloaks (Michael's B on DECISION #148, docs/design/capes-and-cloaks.md): a back slot and six mundane
// kinds, def 1 and no tier, each with one small virtue in its place, read where that thing is decided: the dark hood in
// _sneakDetectMult and witnessOf, oilskin and the cloth drag in the swim speed, the fur in the stamina regen, the
// Aurennais cape in barterPct, the pilgrim's grey in the shrine's boon. Sold by place (cloaksFor); looted at tier 4 and
// up, one armour drop in twelve, always with one of five cloak enchants at 0.6 of a ring's strength.
const CLOAK_KINDS={
  wool:   {name:'Traveller’s Cloak',  ico:'🧥',weight:1.5,buyPrice:12,swim:.9, virtue:'none: the plain one'},
  hood:   {name:'Dark Hood',          ico:'🧥',weight:1.5,buyPrice:25,swim:.9, virtue:'seen 5% less while sneaking; a witness’s reach 12 → 11'},
  oilskin:{name:'Oilskin Cloak',      ico:'🧥',weight:2,  buyPrice:30,swim:1,  virtue:'no drag in the water'},
  fur:    {name:'Fur-lined Cloak',    ico:'🧥',weight:3,  buyPrice:45,swim:.85,virtue:'stamina +10% in snow, or at night above the snowline; Warmth 1 against the Mark’s cold'},
  cape:   {name:'Aurennais Short Cape',ico:'🧥',weight:.5,buyPrice:60,swim:.9, virtue:'barter +2% at Aurenne’s counters; Cool 1 against Aurenne’s heat'},
  pilgrim:{name:'Pilgrim’s Grey',     ico:'🧥',weight:1,  buyPrice:20,swim:.9, virtue:'a shrine’s boon lasts 25% longer'}};
const CLOAK_ENCHANTS=[['stamina_boost','cloak_endurance'],['st_regen','cloak_vigor'],['mp_regen','cloak_clarity'],['hp_regen','cloak_mending'],['fortify_swift','cloak_swiftness']].map(([from,id])=>{
  const e=ARMOR_ENCHANTS.find(x=>x.id===from);return {id,name:e.name,_unique:true,_cloak:true,apply:(it)=>{const s=e.apply(it),o={};for(const k in s)o[k]=/Bonus$/.test(k)?Math.max(1,Math.round(s[k]*.6)):Math.round(s[k]*.6*100)/100;return o;}};});
ARMOR_ENCHANTS.push(...CLOAK_ENCHANTS);
function makeCloak(kind,tier,enchant){const K=CLOAK_KINDS[kind]||CLOAK_KINDS.wool;
  const it={type:'equip',slot:'back',name:K.name,ico:K.ico,def:1,weight:K.weight,buyPrice:K.buyPrice,sellMult:.4,virtue:kind,cloak:kind};
  if(enchant){it.tier=tier||4;it.name+=` ${enchant.name}`;it.enchant=enchant;it.enchantId=enchant.id;it.enchantStats=enchant.apply(it);it.buyPrice=Math.round(K.buyPrice+40*it.tier);}
  return it;}
function cloakOn(kind){return !!(EQ.back&&EQ.back.virtue===kind);}
function cloakSwimMult(){const K=EQ.back&&CLOAK_KINDS[EQ.back.virtue];return K?K.swim:1;}
// S1849 — an implement: makeItem's weapon of the kind's row, with its kind and its school's emblem. A wand of Cloch is a maul.
function makeImplement(matTier,kind,school,o){o=o||{};if(kind==='wand'&&school==='cloch')kind='maul';const T=IMPLEMENT_TYPES[kind];if(!T)return null;
  const it=makeItem(matTier||1,T,null,false);it.implement=kind;it.school=(school&&typeof SCHOOL_DEF!=='undefined'&&SCHOOL_DEF[school])?school:null;
  if(o.found)it.found=true;it.ico=kind==='staff'?'🥢':kind==='wand'?'🪄':'🔨';it.desc=implementDesc(it);return it;}
// the implement an item is ('staff', 'wand', 'maul', 'tome', 'orb'), or null
function implementOf(w){return w&&w.implement&&(IMPLEMENT_TYPES[w.implement]||w.implement==='tome'||w.implement==='orb')?w.implement:null;}
function tomeHeld(){return typeof EQ!=='undefined'&&implementOf(EQ.offhand)==='tome';}
function orbHeld(){return typeof EQ!=='undefined'&&implementOf(EQ.offhand)==='orb';}
// S1850 — a tome: Wooden is the Gatelands' bound leather; the island's make is look only (the page), so the tier is its price, never its power
function makeTome(matTier,school,o){o=o||{};const mat=MATERIALS[(matTier||1)-1]||MATERIALS[0];
  const it={type:'equip',tier:mat.tier,material:mat.name,slot:'offhand',name:`${mat.name} Tome`,ico:'📖',weight:TOME_TYPE.weight,implement:'tome',
    school:(school&&typeof SCHOOL_DEF!=='undefined'&&SCHOOL_DEF[school])?school:null,matCol:mat.blade,buyPrice:Math.max(3,Math.round(TIER_VALUE[mat.tier]*1.5)),sellMult:.45};
  if(o.found)it.found=true;it.desc=implementDesc(it);return it;}
// S1854 — an orb: Wooden is the Gatelands' turned wood about a clouded glass; the make is look only, so the tier is its price, never its power
function makeOrb(matTier,school,o){o=o||{};const mat=MATERIALS[(matTier||1)-1]||MATERIALS[0];
  const it={type:'equip',tier:mat.tier,material:mat.name,slot:'offhand',name:`${mat.name} Orb`,ico:'🔮',weight:ORB_TYPE.weight,implement:'orb',
    school:(school&&typeof SCHOOL_DEF!=='undefined'&&SCHOOL_DEF[school])?school:null,matCol:mat.blade,buyPrice:orbPrice(mat.tier),sellMult:.45};
  if(o.found)it.found=true;it.desc=implementDesc(it);return it;}
// S1884 — an orb's price (Michael's A on #1176): the tome's guild price, 120, and a finer make's material value where that is more
function orbPrice(tier){return Math.max(IMPLEMENT.orbPrice,Math.round(TIER_VALUE[tier||1]*1.5));}
function heldImplement(){return typeof EQ!=='undefined'?implementOf(EQ.weapon):null;}
function implementDesc(it){const k=implementOf(it);if(!k)return it.desc||'';
  const what=k==='staff'?'Held reaches 5.5 m and Laid 16 m; a laid thing lasts a quarter longer.':k==='tome'?'Read aloud, a word not yet understood comes stronger and goes wild a third as often; every cast is twice as slow.':k==='orb'?'Cast a sent or touched word into it with your guard raised, and it keeps the cast a minute; your next cast lets it go at once.':'A sent spell flies half as far again, and the cast comes quicker.';
  const S=it.school&&SCHOOL_DEF[it.school];return what+(S?` It bears ${S.name}’s emblem: ${S.name}’s words cost ${Math.round((it.found?IMPLEMENT.foundCut:IMPLEMENT.cut)*100)}% less.`:'');}
// S1863 — the rule in a line (the page's "the rule, not a percentage"), for the shop's row, the loot list, the bag's tooltip and the
// worn slot: what the implement changes, in metres and seconds, and its emblem's cut. The numbers are IMPLEMENT's, so the line follows them.
function implementRule(it){const k=implementOf(it);if(!k)return '';const I=IMPLEMENT;
  const what=k==='staff'?`Held ${I.heldReach} m · Laid ${I.laidReach} m, lasts ×${I.laidDur}`:k==='tome'?`Impression ×${typeof TIER_MAG_TOME!=='undefined'?TIER_MAG_TOME[0]:0.8}, wild ${Math.round(I.tomeWild*100)}% · wind-up ×${I.tomeTell}`:k==='orb'?`Keeps a cast ${I.orbKeep} s`:`Sent ${I.sentReach} m · wind-up ${I.castTell} s`;
  const S=it.school&&typeof SCHOOL_DEF!=='undefined'&&SCHOOL_DEF[it.school];
  return what+(S?` · ${S.name} −${Math.round((it.found?I.foundCut:I.cut)*100)}% mana`:'');}
// the share off a word's mana from the implement in hand: its school's 10% (20% found), or 0
// S1850 — the weapon's and the tome's emblems are not added: the better of the two counts
function implementCut(school){if(typeof EQ==='undefined')return 0;let c=0;for(const w of [EQ.weapon,EQ.offhand]){if(!implementOf(w)||!w.school||w.school!==school)continue;c=Math.max(c,w.found?IMPLEMENT.foundCut:IMPLEMENT.cut);}return c;}
// S1849 — a staff from before the implements (one hand; the save never kept its spellPower) becomes a Staff of no school at its tier; the
// yard's staff and anything else are unchanged
function implementMigrate(it){if(it&&it.implement==='orb'&&(it.buyPrice||0)<orbPrice(it.tier))it.buyPrice=orbPrice(it.tier);
  if(!it||implementOf(it)||it.weaponShape!=='staff'||it.twoHand||it.yard||it.name==='Yard Staff')return it;
  const n=makeImplement(it.tier||1,'staff',null);if(it.name)n.name=it.name;if(it.enchant){n.enchant=it.enchant;n.enchantId=it.enchantId;}
  if(it.yard)n.yard=it.yard;if(it.sellMult!=null)n.sellMult=it.sellMult;if(it.buyPrice!=null)n.buyPrice=it.buyPrice;return n;}
// S1858 — the sheet's third session (magical-implements.md, Michael's B on #1111): the Mages' Guild's stock and the gates' orbs.
// The guild sells its island's make (`make`, look only) at the common grade, Wooden, in every school's emblem: a staff for 60 gold and a
// wand for 80 (Cloch's is the maul) from Novice, a tome for 120 from Adept. Orbs are never sold.
function guildImplements(make,rank){const out=[];if(typeof SCHOOL_DEF==='undefined')return out;
  for(const s of Object.keys(SCHOOL_DEF)){const ps=[makeImplement(1,'staff',s),makeImplement(1,'wand',s)];if((rank||0)>=IMPLEMENT.tomeRank)ps.push(makeTome(1,s));
    for(const it of ps){if(!it)continue;it.make=make||'gatelands';it.buyPrice=IMPLEMENT.guildPrice[it.implement==='maul'?'wand':it.implement];it.name+=` of ${SCHOOL_DEF[s].name}`;out.push(it);}}
  return out;}
// One gate in three (by its seed) keeps an orb of its school: a great gate's school, else the school its carvings are drawn from. It lies
// in the deepest floor's treasure chest, or since S2370 in a keep's coffer (gateCofferItems), found: 20% off its school's words and one enchant
// (Clarity, the Mage or Intellect), its material and enchant rolled on the gate's own stream. Taken once (`takeGateOrb`), it is gone for good.
function gateOrbDue(portal){if(!portal||portal.seed==null||portal.tutorial)return false;
  const W=typeof worldState!=='undefined'&&worldState&&worldState.gateOrbs;if(W&&W[portal.seed])return false;
  return seededRng('gateorb-has',portal.seed)()<IMPLEMENT.orbGate;}
function gateOrbSchool(portal){const g=typeof greatSchoolOf==='function'?greatSchoolOf(portal):null;if(g)return g;
  try{return typeof gateSchool==='function'?gateSchool(portal):null;}catch(e){return null;}}
function gateOrbItem(portal,school,tier,make){return withLootRng(seededRng('gateorb',portal.seed),()=>withLootTier(tier,()=>{
  const it=makeOrb(lootMatTier(portal.diffScale),school,{found:true}),ids=IMPLEMENT.orbEnchants,id=ids[Math.floor(lootRand()*ids.length)],e=ARMOR_ENCHANTS.find(x=>x.id===id); /* S1885 — one draw, not one a row: the orb sometimes had none */
  if(e){it.name+=` ${e.name}`;it.enchant=e;it.enchantId=e.id;it.enchantStats=e.apply(it);}
  if(make)it.make=make;it.gateOrb=String(portal.seed);return it;}));}
function gateOrbPlace(portal,chests){if(!gateOrbDue(portal)||!chests||!chests.length)return null;if(typeof gateCofferDue==='function'&&gateCofferDue(portal))return null; /* S2370 — a keep's coffer holds it now (gateCofferItems) */
  const deep=Math.max(...chests.map(c=>c.floor||1)),on=chests.filter(c=>(c.floor||1)===deep),tr=on.filter(c=>c.treasure),pool=tr.length?tr:on,ch=pool[pool.length-1];
  const it=gateOrbFor(portal,deep);if(!it)return null;ch.items.unshift(it);return ch;}
// the gate's orb, as rolled for a floor's tier: null when the gate keeps none, or its orb is taken
function gateOrbFor(portal,floor){if(!gateOrbDue(portal))return null;const school=gateOrbSchool(portal);if(!school)return null;
  let make=null;try{if(portal.x!=null&&typeof nationKeyOf==='function')make=nationKeyOf(...cellOf(portal.x,portal.z));}catch(e){}
  return gateOrbItem(portal,school,typeof dungeonTier==='function'?dungeonTier(portal,floor):null,make);}
// S1885 — a found staff, wand or tome (Michael's A on #1169): a lair master's hoard holds one in four (`foundMaster`, on the lair's seed)
// and a chest's weapon roll of tier 4 or finer is one in twenty (`foundChest`). Of the place's school where it has one (a gate's), else any;
// its kind, school and one of the orb's enchants drawn from the stream the caller sets (lootRand), found: 20% off its school's words.
function foundImplement(tier,school){const ks=['staff','wand','tome'],kind=ks[Math.floor(lootRand()*ks.length)];
  const all=typeof SCHOOL_DEF!=='undefined'?Object.keys(SCHOOL_DEF):[],pick=all[Math.floor(lootRand()*all.length)]||null,sc=school&&all.includes(school)?school:pick;
  const it=kind==='tome'?makeTome(tier,sc,{found:true}):makeImplement(tier,kind,sc,{found:true});if(!it)return null;
  const ids=IMPLEMENT.orbEnchants,id=ids[Math.floor(lootRand()*ids.length)],e=ARMOR_ENCHANTS.find(x=>x.id===id);
  if(e){it.name+=` ${e.name}`;it.enchant=e;it.enchantId=e.id;it.enchantStats=e.apply(it);}return it;}
// the school of the gate you stand in, for a chest's found piece; a lair, a fort or the open world has none
function foundPlaceSchool(){try{if(typeof activeZoneId==='undefined'||activeZoneId!=='dungeon'||typeof currentPortal==='undefined'||!currentPortal||currentPortal.lair)return null;
  return gateOrbSchool(currentPortal);}catch(e){return null;}}
// the named action (co-op rules): the gate's orb is taken, and the gate keeps no other
function takeGateOrb(seed){if(seed==null)return;(worldState.gateOrbs||(worldState.gateOrbs={}))[seed]=1;}
// S2117 — swords by island (Michael's B on #1425): a Sword or a Scimitar records its make, for its look only; the name and the numbers
// are the type's. `make` is the island it was sold, found or forged on; `swordMake` names the kit's blade (people.js, S2096): the arming
// sword in the Gatelands, the Norse sword in the Mark, and in Aurenne the takouba (1 in 2), the falchion or the flyssa (1 in 4 each), drawn
// from the item's own stream (a counter's by its house and row, a chest's from its loot stream). A Scimitar is the nimcha everywhere.
const SWORD_MAKES={gatelands:'arming',mark:'norse',aurenne:'takouba'};
function isSwordItem(it){return !!it&&(it.weaponType==='Sword'||it.weaponType==='Scimitar');}
function swordStamp(it,isle,rng){if(!isSwordItem(it))return it;isle=SWORD_MAKES[isle]?isle:'gatelands';it.make=isle;
  if(it.weaponType==='Scimitar')it.swordMake='nimcha';
  else if(isle==='aurenne'){const r=(rng||Math.random)();it.swordMake=r<.5?'takouba':r<.75?'falchion':'flyssa';}
  else it.swordMake=SWORD_MAKES[isle];return it;}
// S2180 — the spear and the crossbow by island too (L7, OG-028; the bodies builder's ask in S2178, on #1425's rule: looks only, the name and the
// numbers the type's). A Spear records its island and the kit's head (people.js SPEAR_HEADS: the Gatelands' leaf, the Mark's winged head,
// Aurenne's long head), a Crossbow its island and the kit's make (CROSSBOWS: wood, steel, horn), the same keys the foes' carry (S2178). No
// draw: one head and one make an island, so no loot or counter stream moves.
const SPEAR_ISLE_HEAD={gatelands:'leaf',mark:'winged',aurenne:'long'},XBOW_ISLE_MAKE={gatelands:'wood',mark:'steel',aurenne:'horn'};
function isMadeWeapon(it){return isSwordItem(it)||!!it&&(it.weaponType==='Spear'||it.weaponType==='Crossbow');}
function weaponStamp(it,isle,rng){if(isSwordItem(it))return swordStamp(it,isle,rng);if(!isMadeWeapon(it))return it;isle=SWORD_MAKES[isle]?isle:'gatelands';it.make=isle;
  if(it.weaponType==='Spear')it.spearHead=SPEAR_ISLE_HEAD[isle];else it.crossbowMake=XBOW_ISLE_MAKE[isle];return it;}
function isleAt(x,z){try{if(x==null||typeof cellOf!=='function'||typeof nationKeyOf!=='function')return 'gatelands';return nationKeyOf(...cellOf(x,z))||'gatelands';}catch(e){return 'gatelands';}}
// the island you stand on: indoors the house's town (`houseIsle`, 50-travel.js, the island's bedroll's), in a gate its portal, else where you are
function isleHere(){try{
  if(typeof isInterior==='function'&&isInterior()&&typeof currentHouse!=='undefined'&&currentHouse){const i=typeof houseIsle==='function'?houseIsle(currentHouse.parent||currentHouse):null;if(i)return i;}
  if(typeof activeZoneId!=='undefined'&&activeZoneId==='dungeon'){const P=typeof currentPortal!=='undefined'?currentPortal:null;return P&&P.x!=null?isleAt(P.x,P.z):'gatelands';}
  if(typeof activeZoneId!=='undefined'&&activeZoneId==='world'&&typeof px==='number')return isleAt(px,pz);}catch(e){}
  return 'gatelands';}
/* S2612 — a weapon's glyph by its shape, one table for the bag, the sheet and the plate's roundel (the critic, 24 Nov: a new
   character's Wooden GreatClub showed crossed swords). The blades keep ⚔️; a club takes the creator's 🏏 */
const WEAPON_GLYPH={dagger:'🗡',sword:'⚔️',longsword:'⚔️',scimitar:'⚔️',claymore:'⚔️',mace:'🔨',warhammer:'🔨',greatclub:'🏏',
  greataxe:'🪓',axe:'🪓',flail:'⛓',spear:'🔱',bow:'🏹',crossbow:'🏹',staff:'🪄'};
function weaponGlyph(it){if(!it)return '✊';if(implementOf(it)&&it.ico)return it.ico;return WEAPON_GLYPH[it.weaponShape]||it.ico||'⚔️';}
function makeItem(matTier, typeObj, enchant, isArmor){
  const mat=MATERIALS[matTier-1]||MATERIALS[0];
  const t=matTier;
  let item={type:'equip', tier:t, material:mat.name, slot:typeObj.slot};

  if(!isArmor){
    // Weapon
    const lo=Math.round(TIER_BASE_ATK[t]*typeObj.atkMult[0]);
    const hi=Math.round(TIER_BASE_ATK[t]*typeObj.atkMult[1]);
    item.name=`${mat.name} ${typeObj.type}`;
    item.ico=WEAPON_GLYPH[typeObj.shape]||'⚔️';
    item.atk=[lo,hi];
    item.weight=typeObj.weight;
    item.weaponType=typeObj.type;
    item.weaponShape=typeObj.shape;
    item.wType=typeObj.wType;
    // v64 — twoHand is set on the WEAPON_TYPES def for two-handed classes (bow,
    // future claymore/great axe/war hammer). Equip path reads this to clear
    // the offhand slot via _clearOffhandForTwoHander().
    if(typeObj.twoHand) item.twoHand = true;
    // v65.1 — Propagate the 2H combat fields onto the item itself so the
    // combat call sites read them at swing time. Pre-v65.1 these lived on
    // the WEAPON_TYPES def only; makeItem dropped them, so a freshly-made
    // Claymore had cleaveTargets=undefined → CLEAVE_DEFAULT (1) at runtime.
    // Looking up the WEAPON_TYPES def from the item every swing would also
    // work, but inlining the fields is simpler and matches the pattern
    // already used for wType/twoHand.
    if(typeObj.cleaveTargets) item.cleaveTargets = typeObj.cleaveTargets;
    if(typeObj.postureMult)   item.postureMult   = typeObj.postureMult;
    if(typeObj.blockReduce)   item.blockReduce   = typeObj.blockReduce;
    item.matCol=mat.blade;
    item.matGuard=mat.guard;
    item.matGlow=mat.glow;
    if(enchant){
      item.name+=` ${enchant.name}`;
      item.enchant=enchant;
      item.enchantId=enchant.id;
    }
    item.reqAttr=mat.reqAttr;
    item.reqVal=mat.reqVal;
    // v57 pricing: TIER_VALUE baseline × weapon's hi-end atkMult. Heavier/punchier weapons cost more.
    item.buyPrice=Math.max(3, Math.round(TIER_VALUE[t]*typeObj.atkMult[1]));
    item.sellMult=0.45;
    if(isMadeWeapon(item))weaponStamp(item,isleHere(),LOOT_RNG?lootRand:null); /* S2117 — its make, by island; S2180 the spear's and the crossbow's too */
  } else {
    // Armor
    const isShield=typeObj.shieldType==='shield';
    const isAccessory=typeObj.defMult<0.2&&!isShield; // rings/amulets — very low defMult but still nonzero now
    item.name=`${mat.name} ${typeObj.type}`;
    if(typeObj.line)item.line=typeObj.line;
    item.ico=typeObj.line==='robe'&&typeObj.slot==='chest'?'👘':typeObj.slot==='head'?'🪖':typeObj.slot==='amulet'?'📿':
             typeObj.slot==='chest'?'🛡':typeObj.slot==='offhand'?'🛡':
             typeObj.slot==='ring'?'💍':typeObj.slot==='hands'?'🧤':
             typeObj.slot==='legs'?'👖':'👢';
    if(isShield){item.shieldType='shield';item.block=Math.min(0.94,TIER_BLOCK[t]);}
    // Def applies to everything with a nonzero defMult now — shields, accessories, plate.
    if(typeObj.defMult>0){item.def=Math.max(1,Math.round(TIER_BASE_DEF[t]*typeObj.defMult));}
    item.weight=typeObj.armorW||ARMOR_WEIGHT_BY_SLOT[typeObj.slot]||2;
    item.matCol=mat.blade;
    if(enchant){
      item.name+=` ${enchant.name}`;
      item.enchant=enchant;
      item.enchantId=enchant.id;
      item.enchantStats=enchant.apply(item);
    }
    // v57 armor gating: fortitude reqs mirror the weapon might curve (0, 0, 5, 10, 16, 24, 32, 40, 48, 56).
    Object.assign(item,armorReq(t,typeObj)); /* S564 — Finesse for the light line, Intelligence for robes */
    // v57 pricing: TIER_VALUE × (0.5 + defMult*0.3). Cuirasses more expensive than rings. S564: a line piece at its share of the heavy piece's
    item.buyPrice=armorPrice(t,typeObj);
    item.sellMult=0.45;
  }
  return item;
}

// S941 — what a requirement reads: 'skill' is the weapon's own skill (Blade, Blunt or Bow), a skill's id that skill, else an attribute
function reqHave(it){if(it.reqAttr==='skill')return skillLv(weaponSkill(it));if(SKILL_DEF[it.reqAttr])return skillLv(it.reqAttr);return ATTRS[it.reqAttr]||0;}
function reqName(it){if(it.reqAttr==='skill')return SKILL_DEF[weaponSkill(it)].label;if(SKILL_DEF[it.reqAttr])return SKILL_DEF[it.reqAttr].label;return (ATTR_DEF[it.reqAttr]&&ATTR_DEF[it.reqAttr].label)||it.reqAttr;}
// Check if player can equip an item
function canEquip(item){
  if(!item.reqAttr||!item.reqVal)return{ok:true};
  const have=reqHave(item);
  if(have>=item.reqVal)return{ok:true};
  return{ok:false,msg:`Requires ${reqName(item)} ${item.reqVal} (you have ${have})`};
}

// v61c0: gold drop roll. Three knobs:
//   - tier : 'barrel' | 'corpse' | 'chest' — scales the base range
//   - level : current player level — adds a small flat bonus per level
//   - fortune : ATTRS.fortune — multiplies total by 1% per point (5% until S953)
//   - goldFind : `goldFind` buff multiplier (Goldenrod's herb passive, etc.)
// Result is clamped to >=1 so a Fortune 0 / Level 1 player can't roll
// 0 gold from a barrel and feel cheated. Pre-v61c0 ranges were
// 5-19/12-35/8-27 (barrel/chest/corpse). New base ranges are 1-6/4-12/2-8
// — meaningfully smaller at level 1, but the level+fortune additive
// scaling keeps mid-game gold drops in the same neighborhood as before
// while letting Fortune characters genuinely outpace them.
//
// At Level 1, Fortune 0: barrel 1-6 (avg 3), corpse 2-8 (avg 5), chest 4-12 (avg 8)
// At Level 5, Fortune 5: barrel ~3-13 (avg 8), corpse ~6-18 (avg 12), chest ~13-31 (avg 22)
// At Level 10, Fortune 10: barrel ~8-26 (avg 17), corpse ~13-34 (avg 24), chest ~28-66 (avg 47)
// At Level 1, Fortune 0: similar to a single small treasure drop in a
// classic JRPG opening hour. By late game with Fortune commitment the
// drops scale meaningfully but don't break economy (a single greater
// potion still costs 40g, a tier 3 weapon hundreds).
function rollGold(tier){
  const t = (tier==='treasure') ? {min:8, max:18, lvBonus:1.5}
          : (tier==='chest') ? {min:4, max:12, lvBonus:1.0}
          : (tier==='corpse') ? {min:2, max:8, lvBonus:0.7}
          : {min:1, max:6, lvBonus:0.5};
  const base = Math.floor(lootRand()*(t.max - t.min + 1)) + t.min;
  // S1135 — the pile follows the place, as the metal does (Michael's A on DECISION #431): the level term is the tier's level where
  // it is rolled (1, 6, 11, 16; lootLevel, above), never yours, so two players at one chest find one pile.
  const lv = lootLevel();
  const fortune = (typeof ATTRS!=='undefined' && ATTRS && ATTRS.fortune) ? ATTRS.fortune : 0;
  const lvAdd = Math.floor(lv * t.lvBonus);
  const fortuneMult = 1 + fortune * 0.01; /* S953 — 1% a Fortune point (was 5%), the attributes at ≤1% */
  const buffMult = (typeof _buffMult==='function') ? _buffMult('goldFind', 1) : 1;
  return Math.max(1, Math.round((base + lvAdd) * fortuneMult * buffMult));
}

// Procedural loot roller — called on enemy death
// Weights drop chances by dungeon difficulty and tier caps
// Per-container-kind consumable pools. Each entry: {w: weight, roll: () => item}
// Weights are relative within each pool. The `roll` fn is deferred so we can re-randomise
// gold, herbs, books on each call.
// Mystic Scrolls are intentionally absent — vestigial from the pre-sigil magic system.
const LOOT_POOLS={
  barrel:[
    {w:40, roll:()=>randomLootHerb()||{name:'Health Potion',ico:'🧪',type:'potion',heal:25,weight:0.5}},
    {w:20, roll:()=>({name:'Torch',ico:'🔦',type:'equip',slot:'offhand',torchType:'torch',def:0,tier:1,material:'Wooden',matCol:0x6a3e12,weight:1,sellMult:.3,buyPrice:8})},
    {w:15, roll:()=>({name:'Stamina Draught',ico:'🥤',type:'potion',stam:40,weight:0.5,sellMult:.5,buyPrice:22})},
    {w:10, roll:()=>({name:'Health Potion',ico:'🧪',type:'potion',heal:25,weight:0.5,sellMult:.4,buyPrice:18})},
    {w:10, roll:()=>({name:'Gold Coins',ico:'🪙',type:'gold',value:rollGold('barrel')})},
    {w: 5, roll:()=>({name:'Mana Draught',ico:'💧',type:'potion',mana:40,weight:0.5,sellMult:.5,buyPrice:30})},
  ],
  chest:[
    {w:25, roll:()=>({name:'Gold Coins',ico:'🪙',type:'gold',value:rollGold('chest')})},
    {w:15, roll:()=>({name:'Greater Potion',ico:'🫙',type:'potion',heal:60,weight:0.5,sellMult:.5,buyPrice:40})},
    {w:12, roll:()=>({name:'Health Potion',ico:'🧪',type:'potion',heal:25,weight:0.5,sellMult:.4,buyPrice:18})},
    {w:10, roll:()=>({name:'Mana Draught',ico:'💧',type:'potion',mana:40,weight:0.5,sellMult:.5,buyPrice:30})},
    {w:10, roll:()=>({name:'Stamina Draught',ico:'🥤',type:'potion',stam:40,weight:0.5,sellMult:.5,buyPrice:22})},
    {w:30, roll:()=>({name:'Lockpick',ico:'🗝',type:'misc',buyPrice:12,sellMult:.4,weight:.05,qty:3})}, // S633 — 12 → 30 (Michael's A on #191: about 5 picks a dungeon)
    {w:10, roll:()=>({name:'Torch',ico:'🔦',type:'equip',slot:'offhand',torchType:'torch',def:0,tier:1,material:'Wooden',matCol:0x6a3e12,weight:1,sellMult:.3,buyPrice:8})},
    {w: 8, roll:()=>randomLootHerb()||{name:'Health Potion',ico:'🧪',type:'potion',heal:25,weight:0.5}},
    {w: 5, roll:()=>randomBookItem()}, // rare — books only appear in chests
  ],
  // v61c1: treasure pool — mirrors chest but the gold roll calls rollGold('treasure')
  // for the higher base range (8-18 + 1.5/level + Fortune scaling). Required because
  // rollLoot now passes 'treasure' through to rollConsumable; without this entry the
  // fallback in rollConsumable (`LOOT_POOLS[kind] || LOOT_POOLS.corpse`) would land
  // on corpse loot from a treasure chest. Same item mix as chest so treasure feels
  // like "premium chest" rather than a different category.
  treasure:[
    {w:25, roll:()=>({name:'Gold Coins',ico:'🪙',type:'gold',value:rollGold('treasure')})},
    {w:15, roll:()=>({name:'Greater Potion',ico:'🫙',type:'potion',heal:60,weight:0.5,sellMult:.5,buyPrice:40})},
    {w:12, roll:()=>({name:'Health Potion',ico:'🧪',type:'potion',heal:25,weight:0.5,sellMult:.4,buyPrice:18})},
    {w:10, roll:()=>({name:'Mana Draught',ico:'💧',type:'potion',mana:40,weight:0.5,sellMult:.5,buyPrice:30})},
    {w:10, roll:()=>({name:'Stamina Draught',ico:'🥤',type:'potion',stam:40,weight:0.5,sellMult:.5,buyPrice:22})},
    {w:30, roll:()=>({name:'Lockpick',ico:'🗝',type:'misc',buyPrice:12,sellMult:.4,weight:.05,qty:3})}, // S633 — the treasure chest rolls picks as the chest does (#191 A)
    {w:10, roll:()=>({name:'Torch',ico:'🔦',type:'equip',slot:'offhand',torchType:'torch',def:0,tier:1,material:'Wooden',matCol:0x6a3e12,weight:1,sellMult:.3,buyPrice:8})},
    {w: 8, roll:()=>randomLootHerb()||{name:'Health Potion',ico:'🧪',type:'potion',heal:25,weight:0.5}},
    {w: 5, roll:()=>randomBookItem()},
  ],
  // v61ga: library chest pool. Books are the centerpiece (heavy weight),
  // worn tomes are flavor junk (sellable but no read effect — unlike BOOKS
  // entries which are read-once skill bonuses). Torches and herbs round
  // out the pool with the period-appropriate "what's actually in a library"
  // register: light sources for reading and dried herbs as bookmarks /
  // herbarium specimens. No potions, no gold piles — libraries are
  // scholarly spaces, not treasuries.
  library_chest:[
    {w:35, roll:()=>randomBookItem()},
    {w: 3, roll:()=>loreBookItem('seventh_niche')||randomBookItem()}, // S979 — The Seventh Niche, rare (the approved draft)
    {w: 2, roll:()=>loreBookItem('words_on_stones')||randomBookItem()}, // S1092 — The Words on the Stones, rare (What the Stones Say)
    {w:20, roll:()=>({name:'Worn Tome',ico:'📕',type:'junk',weight:0.6,sellMult:.4,buyPrice:0,desc:'Pages too damaged to read. The binding still has value to a collector.'})},
    {w:15, roll:()=>randomLootHerb()||{name:'Torch',ico:'🔦',type:'equip',slot:'offhand',torchType:'torch',def:0,tier:1,material:'Wooden',matCol:0x6a3e12,weight:1,sellMult:.3,buyPrice:8}},
    {w:12, roll:()=>({name:'Torch',ico:'🔦',type:'equip',slot:'offhand',torchType:'torch',def:0,tier:1,material:'Wooden',matCol:0x6a3e12,weight:1,sellMult:.3,buyPrice:8})},
    {w: 8, roll:()=>({name:'Ink Vial',ico:'🖋️',type:'junk',weight:0.2,sellMult:.4,buyPrice:0,desc:'A small glass vial of black ink. Half-evaporated.'})},
    {w: 5, roll:()=>({name:'Quill',ico:'🪶',type:'junk',weight:0.1,sellMult:.4,buyPrice:0,desc:'A goose-feather quill, the nib worn smooth.'})},
    {w: 5, roll:()=>({name:'Gold Coins',ico:'🪙',type:'gold',value:rollGold('chest')})},
  ],
  corpse:[
    {w:30, roll:()=>({name:'Gold Coins',ico:'🪙',type:'gold',value:rollGold('corpse')})},
    {w:20, roll:()=>({name:'Health Potion',ico:'🧪',type:'potion',heal:25,weight:0.5,sellMult:.4,buyPrice:18})},
    {w:15, roll:()=>({name:'Stamina Draught',ico:'🥤',type:'potion',stam:40,weight:0.5,sellMult:.5,buyPrice:22})},
    {w:12, roll:()=>({name:'Greater Potion',ico:'🫙',type:'potion',heal:60,weight:0.5,sellMult:.5,buyPrice:40})},
    {w:10, roll:()=>({name:'Mana Draught',ico:'💧',type:'potion',mana:40,weight:0.5,sellMult:.5,buyPrice:30})},
    {w:13, roll:()=>randomLootHerb()||{name:'Health Potion',ico:'🧪',type:'potion',heal:25,weight:0.5}},
    // NOTE: no torches, no books — adventurers don't carry either in the field
  ],
};

function rollConsumable(kind){
  const pool=LOOT_POOLS[kind]||LOOT_POOLS.corpse;
  const total=pool.reduce((a,p)=>a+p.w,0);
  let r=lootRand()*total;
  for(const p of pool){r-=p.w; if(r<=0)return p.roll();}
  return pool[0].roll();
}

// the material tier a found piece rolls: capped by the place's level and the difficulty, weighted by dropW (one draw)
function lootMatTier(diffScale){
  if(typeof diffScale==='number')diffScale={hp:diffScale};
  const playerLv = lootLevel(); /* S1073 — the place's level, not yours (DECISION #394) */
  const diffFactor = diffScale ? diffScale.hp : 1.0;
  const maxTier = Math.min(10, Math.max(1, Math.floor(1 + playerLv*0.4 + diffFactor*1.2)));
  const weights=MATERIALS.map(m=>m.dropW*(m.tier<=maxTier?1:0));
  const totalW=weights.reduce((a,b)=>a+b,0);
  let r2=lootRand()*totalW,t=1;
  for(let i=0;i<weights.length;i++){r2-=weights[i];if(r2<=0){t=i+1;break;}}
  return t;
}
function rollLoot(diffScale, theme, kind){
  // v80 S472 — the world's containers pass the difficulty as a number (1 a town barrel, 1.4 a wreck, 2.4 a hoard); read it as {hp}
  if(typeof diffScale==='number')diffScale={hp:diffScale};
  // Chance of getting an equip vs consumable/gold — scales up with difficulty
  const equipChance=0.28+(diffScale?diffScale.hp*0.08:0);
  const roll=lootRand();
  if(roll>equipChance&&kind!=='coffer'){ /* S2370 — a gate's coffer keeps arms, armour and implements only (what-a-gate-keeps-build.md) */
    // Consumable path — use kind-aware pool (defaults to corpse table if kind is missing)
    return rollConsumable(kind||'corpse');
  }
  // Pick material tier — weighted, skewed by player level AND difficulty.
  // v57: previously `round(3 + diffScale.hp*5)` gave too-generous drops at low level (Obsidian at L5).
  // New cap blends player level (0.4/level) with difficulty (1.2/diffScale.hp), floored at T1.
  // At L5 normal → cap T4 (Steel). L10 normal → T6 (Adamant). L15 hard → T9 (Demonic).
  const t=lootMatTier(diffScale); /* S1858 — the material's roll, shared with a gate's orb; the same one draw */
  const isWeapon=lootRand()<0.45;
  const typeObj=isWeapon?WEAPON_TYPES[Math.floor(lootRand()*WEAPON_TYPES.length)]
                        :ARMOR_TYPES[Math.floor(lootRand()*ARMOR_TYPES.length)];
  if(isWeapon&&t>=IMPLEMENT.foundChestTier&&(kind==='chest'||kind==='treasure')&&lootRand()<IMPLEMENT.foundChest)return foundImplement(t,foundPlaceSchool()); /* S1885 — #1169 A: one in twenty, in place of the weapon */
  if(isWeapon&&kind==='coffer'&&lootRand()<GATE_KEEP.implement)return foundImplement(t,LOOT_SCHOOL||foundPlaceSchool()); /* S2370 — a coffer's weapon roll is one in five a found implement of the gate's school */
  if(!isWeapon&&t>=4&&lootRand()<1/12){const ks=Object.keys(CLOAK_KINDS);return makeCloak(ks[Math.floor(lootRand()*ks.length)],t,CLOAK_ENCHANTS[Math.floor(lootRand()*CLOAK_ENCHANTS.length)]);} /* S552 — a magical cloak */
  let armorObj=typeObj;
  if(!isWeapon&&ARMOR_LINES.light.names[typeObj.slot]){const lr=lootRand();if(lr>=.5){const ln=(lr<.75||typeObj.slot==='feet')?'light':'robe';armorObj=lineType(ln,typeObj.slot);}} /* S564 — a body piece: heavy half the time, light a quarter, robes a quarter (no robe boots: light) */
  // Enchantment — rare, scales with tier
  const enchChance=Math.min(0.55,(t-1)*0.065);
  let enchant=null;
  if(lootRand()<enchChance){
    // v61c8 — Filter out _unique enchants (boss-drop signatures) so they
    // can't roll on procedurally-generated loot. Unique enchants must
    // exist in the table for save/load id-lookup, but should never
    // attach to anything outside their authored drop site.
    const pool=(isWeapon?WEAPON_ENCHANTS:ARMOR_ENCHANTS).filter(e=>!e._unique);
    enchant=pool[Math.floor(lootRand()*pool.length)];
  }
  return makeItem(t,isWeapon?typeObj:armorObj,enchant,!isWeapon);
}

// Roll a pre-filled loot array for a container. Called at spawn so contents are fixed per seed/run.
// Count distribution per kind:
//   chest    — up to 5 items. First roll 90%, each subsequent roll ½ the previous. Breaks on first miss.
//              So P(empty) = 10%, P(1) ≈ 45%, P(2) ≈ 22%, P(3) ≈ 11%, P(4) ≈ 6%, P(5) ≈ 6% (cap).
//   treasure — same as chest but first roll 100% (never empty) and gold is tripled.
//   barrel   — up to 2 items. First 40%, second 20% of that. P(empty) = 60%.
//   corpse   — up to 2 items. First uses passed baseChance (existing fortune+difficulty roll); second 25% bonus.
function rollContainerLoot(kind, diffScale, theme, baseChance, key, tier){
  if(tier!=null&&LOOT_TIER!==tier)return withLootTier(tier,()=>rollContainerLoot(kind, diffScale, theme, baseChance, key));
  if(key!=null){const got=LOOT_RNG?rollContainerLoot(kind, diffScale, theme, baseChance):withLootRng(seededRng('loot',key),()=>rollContainerLoot(kind, diffScale, theme, baseChance));
    const b=typeof bottleFind==='function'?bottleFind(kind==='treasure'?'chest':kind,key):null;if(b)got.push(b);return got;} /* S2062 — water B's found bottle, on its own stream (50-travel.js) */
  const items=[];
  if((kind==='chest'||kind==='treasure')&&typeof spellbookItem==='function'&&lootRand()<.07){const rare=['suil_oiche','eitilt','sciath','siul_uisce'];items.push(spellbookItem(rare[Math.floor(lootRand()*rare.length)],1));} // v80 — rare spells live in chests
  if(kind==='chest' || kind==='treasure'){
    const maxItems=5;
    let p = kind==='treasure' ? 1.0 : 0.9;
    for(let i=0;i<maxItems;i++){
      if(lootRand() >= p) break;
      // v61c1: pass 'treasure' through so the gold roll fires `rollGold('treasure')`
      // (its own tier with higher base + level scaling), not `rollGold('chest')`
      // multiplied by 3. The flat ×3 made treasure feel oversized in the new
      // post-v61c0 economy — a regular chest's max-of-12 became 36 in a
      // treasure chest, well above the design ask of "1-12 base." Treasure
      // is now its own clean tier (8-18 base, 1.5/level), still meaningfully
      // better than a regular chest but proportional.
      const it = rollLoot(diffScale, theme, kind==='treasure'?'treasure':'chest');
      items.push(it);
      p *= 0.5;
    }
  } else if(kind==='library_chest'){
    // v61ga: library chests skip rollLoot entirely — no equipment drops.
    // Roll 1-3 items from the library_chest pool directly. P(1) ≈ 50%,
    // P(2) ≈ 30%, P(3) ≈ 15%, P(4) ≈ 5% (capped).
    let p = 0.95;
    for(let i = 0; i < 4; i++){
      if(lootRand() >= p) break;
      items.push(rollConsumable('library_chest'));
      p *= 0.55;
    }
    if(items.length === 0) items.push(rollConsumable('library_chest'));
  } else if(kind==='library_shelf'){
    // v61gh: per-shelf loot for the 6 bookshelves in a library. Thin —
    // most shelves are empty (well-read register). Shares the
    // library_chest item pool. Math: P(any loot) = 0.17; given any,
    // P(2nd item) = 0.25. Expected items per shelf ≈ 0.21. Expected items
    // per library across 6 shelves ≈ 1.3 (canon "scholarly, picked over").
    if(lootRand() < 0.17){
      items.push(rollConsumable('library_chest'));
      if(lootRand() < 0.25) items.push(rollConsumable('library_chest'));
    }
  } else if(kind==='barrel'){
    if(lootRand() < 0.40) items.push(rollLoot(diffScale, theme, 'barrel'));
    if(items.length && lootRand() < 0.20) items.push(rollLoot(diffScale, theme, 'barrel'));
  } else if(kind==='corpse'){
    if(lootRand() < (baseChance!=null?baseChance:0.5)) items.push(rollLoot(diffScale, theme, 'corpse'));
    if(items.length && lootRand() < 0.25) items.push(rollLoot(diffScale, theme, 'corpse'));
  }
  return items;
}
// S633 — a humanoid foe's body may hold 1–2 lockpicks (Michael's A on #191: chests and bodies, about 5 picks a dungeon).
// Bandits, kobolds, skeletons and goblins, whatever their rank. A's draft said a quarter of bodies, counting on a handful a
// dungeon; eight of the world's dungeons hold 17 on average (up to 40 skeletons), which at a quarter is 6.4 picks on top of
// the chests' 4.9. At one body in twenty it is 1.3, and a clear finds about 6. A keyed foe rolls on its corpse key.
const PICK_BODIES=/\b(Bandit|Kobold|Skeleton|Goblin)/, PICK_BODY_ODDS=.05;
function bodyPicks(e,items,key){
  if(!e||e._guard||!PICK_BODIES.test(e.name||''))return items;
  const r=key!=null?seededRng('picks',key):lootRand;
  if(r()<PICK_BODY_ODDS)items.push({name:'Lockpick',ico:'🗝',type:'misc',buyPrice:12,sellMult:.4,weight:.05,qty:1+Math.floor(r()*2)});
  return items;
}
