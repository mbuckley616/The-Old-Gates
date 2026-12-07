// Tier-scaled spell audio. Tier 1 is the base SFX. Tier 2 adds richer harmonics.
// Tier 3 adds a sub-bass impact + layered overtones, so Mastery casts FEEL physical.
// Gain multipliers (1.0 / 1.3 / 1.7) mirror the damage scalars — audio presence tracks mechanical presence.
// ═══════════════════════════════════════════════════════════════════════
// Monster Overhaul Session 1 — Damage pipeline
// ═══════════════════════════════════════════════════════════════════════
// All spell hits route through applySpellDamage → resist multiplier → buff mults → flat def subtraction → floor at 1.
// Smól Mastery (The Quiet-Sent-Out) bypasses def but respects resist. Other Mastery traits are unaffected by this pipeline.
// Melee hits use applyMeleeDamage — simpler: buff mults → flat def → floor at 1, no resist (no elemental school).

// S1601 — o.power scales the blow and the armour it meets alike (the held form's ×0.25 a tick: a second of it is one bolt; skillUse's
// own second a foe keeps its four ticks one use)
function applySpellDamage(e, sp, tier, o){
  o=o||{};const pw=o.power!=null?o.power:1;
  const baseDmg = (spellMag(sp,tier) + Math.floor(foeRand(e)*10)) * (SKILL_DEF[sp.school]?skillMult(sp.school):1) * pw; // S480 — the spread on the struck foe's stream
  /* S941 — the school's skill sets the power; the flat level term is gone (skills and perks A). A hit on an alert foe is a use. */
  if(e.alert&&SKILL_DEF[sp.school])skillUse(sp.school,tier===3?2:1,e);
  const resistMult = (e.resist && e.resist[sp.school] !== undefined) ? e.resist[sp.school] : 1.0;
  // Dormant enemies (Gargoyle statue form) take 2× damage — rewards the player for spotting and attacking first.
  const dormantMult = e.dormant ? 2.0 : 1.0;
  // v61au: Intelligence scales spell damage. +1% per point (S173; was 3%), parallel to
  // Might's melee scaling. Staff weapons add a small passive (spellPower
  // field on EQ.weapon, currently +5% on Wooden Staff). Both stack
  // multiplicatively with the existing buff multipliers.
  const intMult = 1 + attrEff('intelligence') * ATTR_DMG_PER_POINT;
  const weaponSpellMult = (EQ.weapon && EQ.weapon.spellPower) || 1.0;
  const afterMults = baseDmg * resistMult * dormantMult * intMult * weaponSpellMult * _buffMult('spellDmg',1) * _buffMult('magicDmg',1);
  // Smól Mastery — The Quiet-Sent-Out: ignores armor entirely. Resist still applies.
  const defPierced = (sp.id==='smol' && tier===3);
  const effDef = defPierced ? 0 : (e.def || 0) * pw;
  const dmg = challengeDealt(Math.max(1, Math.round(afterMults - effDef))); /* S684 — the challenge */
  return {dmg, resistMult, defPierced};
}

// ═══════════════════════════════════════════════════════════════════════
// S940 — the attack table and one resolver (combat, Michael's B: its deep-work session; v2-scope.md §4)
// ═══════════════════════════════════════════════════════════════════════
// Every blow in a fight reads a row here: yours by the weapon in your hand, a foe's by its family. A row is one attack:
//   tell      seconds of wind-up before the blow lands (yours: click to impact; a foe's: its wind-up pose and glow)
//   strike    seconds from the blow landing to the end of the commitment (yours; a foe's lands the frame its tell ends)
//   recovery  seconds after that, the last third of your swing, the only part a roll or a block can cut short
//   reach     metres, hull to hull (F2b, Session 1035): from the edge of your body to the edge of the foe's (hullOf)
//   arc       degrees, the whole cone the blow lands in
//   dmg       a multiplier on the blow's roll; posture: yours, what the swing drains from the foe's posture;
//             a foe's, the multiple of its blow that drains yours unguarded (a held block drains ×1)
//   blockable, parryable  whether a raised guard takes a share, and a raised guard in time parries it
//   heavy, third  the columns for the heavy attack and the family's third move (combat.md's six Opus sessions fill them)
// The light rows are today's numbers. A swing's times are today's: 0.55 s at a sword's weight, ×(0.67 + 0.11 × weight)
// between ×0.72 and ×1.40, its impact at 0.55 of the swing and its recovery the last third. A power attack keeps its own
// (powerDur, POWER_DMG_MULT, POSTURE_DRAIN_POWER) until the heavy column is filled. The cone is cos .45 either side of
// the facing, which is 126.5° whole (the old comments said 117°; the number never changed).
// S1456 — the spear's row is #745's 1 A: the longsword's times (so not its weight's, 3.5), a thrust that reaches 2.4 m in a 40° line.
const WEAPON_ATTACKS={
  Fists:    {tell:.236,strike:.050,recovery:.143,reach:0.9,arc:126.5,dmg:1,posture:8, cleave:1,blockable:true,parryable:false,heavy:null,third:null},
  Dagger:   {tell:.253,strike:.054,recovery:.153,reach:1.2,arc:126.5,dmg:1,posture:8, cleave:1,blockable:true,parryable:false,heavy:null,third:null},
  Sword:    {tell:.303,strike:.064,recovery:.183,reach:1.6,arc:126.5,dmg:1,posture:8, cleave:1,blockable:true,parryable:false,heavy:null,third:null},
  Scimitar: {tell:.303,strike:.064,recovery:.183,reach:1.6,arc:126.5,dmg:1,posture:8, cleave:1,blockable:true,parryable:false,heavy:null,third:null},
  Bow:      {tell:.303,strike:.064,recovery:.183,reach:1.6,arc:126.5,dmg:1,posture:8, cleave:1,blockable:true,parryable:false,heavy:null,third:null},
  Crossbow: {tell:.336,strike:.071,recovery:.204,reach:1.6,arc:126.5,dmg:1,posture:8, cleave:1,blockable:true,parryable:false,heavy:null,third:null}, /* S1457 — as the bow's row, at its weight's (4) pace; a click shoots, so nothing swings it yet */
  Longsword:{tell:.336,strike:.071,recovery:.204,reach:1.8,arc:126.5,dmg:1,posture:8, cleave:1,blockable:true,parryable:false,heavy:null,third:null},
  Mace:     {tell:.336,strike:.071,recovery:.204,reach:1.6,arc:126.5,dmg:1,posture:8, cleave:1,blockable:true,parryable:false,heavy:null,third:null},
  GreatClub:{tell:.336,strike:.071,recovery:.204,reach:1.9,arc:126.5,dmg:1,posture:12,cleave:1,blockable:true,parryable:false,heavy:null,third:null},
  Spear:    {tell:.336,strike:.071,recovery:.204,reach:2.4,arc:40,   dmg:1,posture:8, cleave:1,blockable:true,parryable:false,heavy:null,third:null},
  Flail:    {tell:.369,strike:.078,recovery:.224,reach:1.8,arc:126.5,dmg:1,posture:8, cleave:1,blockable:true,parryable:false,heavy:null,third:null},
  Claymore: {tell:.402,strike:.085,recovery:.244,reach:2.2,arc:126.5,dmg:1,posture:14,cleave:3,blockable:true,parryable:false,heavy:null,third:null},
  GreatAxe: {tell:.424,strike:.090,recovery:.257,reach:2.2,arc:126.5,dmg:1,posture:14,cleave:2,blockable:true,parryable:false,heavy:null,third:null},
  WarHammer:{tell:.424,strike:.090,recovery:.257,reach:1.9,arc:126.5,dmg:1,posture:18,cleave:1,blockable:true,parryable:false,heavy:null,third:null},
  // S1575 — a sent cast (magic-build.md, the Sent form): 0.35 s wind-up at ×0.35 walk, released at its end, 0.30 s before the next;
  // a spell is neither blocked nor parried. Reach is the bolt's 30 m; its damage and posture are the word's, not the row's.
  Cast:     {tell:.35,strike:0,recovery:.30,reach:30,arc:null,dmg:1,posture:0,cleave:1,blockable:false,parryable:false,heavy:null,third:null,walk:.35},
};
// S1849 — the Cast row's wind-up with a wand (or a maul) in hand, 0.28 s; a sent bolt's flight ×1.5 (45 m for 30)
/* S1850 — a tome in the off hand doubles every cast's wind-up (0.70 s; 0.56 with a wand; Touched's 0.25 to 0.50) */
function castTell(){const k=typeof heldImplement==='function'?heldImplement():null;return (k==='wand'||k==='maul'?IMPLEMENT.castTell:WEAPON_ATTACKS.Cast.tell)*(typeof tomeHeld==='function'&&tomeHeld()?IMPLEMENT.tomeTell:1);}
function touchTell(){return FORMS.touched.windup*(typeof tomeHeld==='function'&&tomeHeld()?IMPLEMENT.tomeTell:1);}
function sentReachMult(){const k=typeof heldImplement==='function'?heldImplement():null;return k==='wand'||k==='maul'?IMPLEMENT.sentReach/FORMS.sent.reach:1;}
// S1035 — F2b, session 1 (docs/design/scale-numbers-build.md, *Reach*): the reach column is hull to hull, so a blow lands when
// the foe's centre is inside your hull + the weapon's reach + its hull. Against a townsperson a sword lands at 2.2 centre to
// centre, today's number; the dagger loses 0.4, the two-handers gain 0.6, a punch is a close thing (1.5). The hulls are the
// sheet's until F4 gives each family's built value (e.hullR): you, a townsperson, a bandit or a skeleton 0.30; a goblin 0.25;
// a wolf 0.35; a spider or a bear (the brutes) 0.6; a troll 0.8. A boss is 1.1, so a sword reaches it at 3.0, the flat number
// it replaces; a kind the sheet does not name is 0.3 of its size, the disc it stands as (bodyR, 90-main.js).
const HULL_YOU=.30,BOSS_HULL=1.1;
const HULL_FAMILY={humanoid:.30,wraith:.30,beast:.35,spider:.6,brute:.6,troll:.8};
const HULL_KIND={Goblin:.25,'Kobold Thief':.25};
function hullOf(e){
  if(!e)return .3;if(typeof e.hullR==='number')return e.hullR;
  const k=HULL_KIND[e.baseType||e.baseName];if(k!=null)return k;
  if(e.isBoss)return BOSS_HULL;
  const f=HULL_FAMILY[foeFamily(e)];return f!=null?f:Math.max(.2,.3*(e.size||1));
}
// the centre-to-centre distance a blow of reach r (hull to hull) lands within, against e
function reachTo(e,r){return HULL_YOU+r+hullOf(e);}
const WSHAPE_TO_ROW={dagger:'Dagger',sword:'Sword',longsword:'Longsword',scimitar:'Scimitar',mace:'Mace',flail:'Flail',spear:'Spear',bow:'Bow',crossbow:'Crossbow',claymore:'Claymore',greataxe:'GreatAxe',warhammer:'WarHammer',greatclub:'GreatClub'};
// S1849 — an implement's row: the staff the Great Club's, the wand the Dagger's, the maul the Mace's (by its shape)
const IMPLEMENT_ROW={staff:'GreatClub',wand:'Dagger'};
function weaponAttack(w){if(!w)return WEAPON_ATTACKS.Fists;if(w.implement&&IMPLEMENT_ROW[w.implement])return WEAPON_ATTACKS[IMPLEMENT_ROW[w.implement]];return WEAPON_ATTACKS[WSHAPE_TO_ROW[w.weaponShape]]||WEAPON_ATTACKS.Sword;}
// The foes, a row per family built today. Each has one attack, its light one, from today's numbers: a tell by kind
// (S282's 0.45–0.9 s; a kind not named takes the family's 0.61), a blow in a 1.6-unit, 90° arc about the way it faced
// at the wind-up (S275), a troll's sweep 2.4 and 140°, a boss's bite its own reach. Recovery is the dungeon's 1.0 s;
// the open world's kinds keep their own pace (their `atk`). The blow's roll is the foe's own (foeBlowRaw).
const FOE_ROW=(o)=>Object.assign({tell:TELL_DEFAULT,tells:{},strike:0,recovery:1.0,reach:1.6,arc:90,dmg:1,posture:1.5,blockable:true,parryable:true,heavy:null,third:null},o);
// S1041 — F2b, session 1, part 2 (docs/design/scale-numbers-build.md, *Foes' reach*): the five families the sheet names carry
// `hulls:true`, and their `reach` (the blow) and `engage` (where the tell starts) are metres hull to hull, from the edge of its
// body to the edge of yours, as your own reach is (S1035). An armed humanoid's blow is its weapon's reach (foeWeaponReach); the
// wolf engages at 0.6 and lunges up to 1.5 at the bite (`lunge`), so it may start its tell from 2.1. The other families keep
// today's numbers, centre to centre: the tell at 1.1 in the open world and 0.9 in a dungeon, the blow within 1.6.
// S1136 — the heavy blow (combat.md's move sets; Michael's A on DECISION #430), humanoids and wolves first. One wind-up in four
// (`share`, the roll a third after a light blow) is heavy, a seeded roll on the foe's id and its blow's count (co-op rules), never twice running. Its tell is 1.0 s or the
// kind's tell + 0.35, whichever is longer, the same wind-up pose held longer, its last 0.15 s glowing red where a light blow's glows
// gold (telegraphPulse). S1137 — every family has it now but the shark, a boss and the master's slam, each of which keeps its own blow.
// It lands for twice the damage and twice the posture; a held block takes its share of the damage but the
// guard breaks (Guard's Iron wall, 75, holds it: twice a held block's posture instead); a perfect parry is as good as ever.
const HEAVY_ROW=(o)=>Object.assign({share:.25,tell:1.0,add:.35,dmg:2,posture:2,breaks:true},o);
// S1140 — the third move (combat.md's move sets; the third moves follow #430's answer). The humanoids' is the bandit's feint, the
// page's delayed swing: the wind-up pose reaches its top at the kind's own tell and holds there `pause` (0.3 s) before the blow, so a
// roll timed to the usual tell is spent when it lands. A light blow in all else: the gold glow in its last 0.15 s, the light damage.
// One wind-up in four, as the heavy: a seeded roll of its own (`feint`, on the id and the blow's count) after the heavy roll has said
// light, never twice running; `roll` is that roll's odds on a light blow, which lands one in four in all (25.1% of 4,000, tests/feint).
const FEINT_ROW=(o)=>Object.assign({share:.25,roll:.43,pause:.3},o);
// S1162 — the two-hit string (combat.md's move sets; Michael's A on DECISION #438): the wolf's lunge and snap, the troll's sweep and
// stamp. The first blow is a light blow as any; the second follows `gap` (0.45 s, TELL_MIN) after it, a wind-up of its own with its
// own gold glow in its last 0.15 s, so one roll cannot cover both. Each is a light blow. The wolf's snap is a second bite at its own
// reach and arc with no second leap; the troll's stamp reaches `reach` (1.6 m, hull to hull) all round it. A parried first blow
// staggers the foe and the second never comes. One wind-up in four, as the feint: its own seeded roll (`string`) after the heavy roll.
const STRING_ROW=(o)=>Object.assign({share:.25,roll:.43,gap:TELL_MIN},o);
const FOE_ATTACKS={
  humanoid: FOE_ROW({tells:{Goblin:.51,'Kobold Thief':.45,Skeleton:.60,Bandit:.57},hulls:true,engage:1.2,heavy:HEAVY_ROW({}),feint:FEINT_ROW({})}),
  beast:    FOE_ROW({hulls:true,engage:.6,lunge:1.5,reach:.9,arc:70,heavy:HEAVY_ROW({}),string:STRING_ROW({})}),
  spider:   FOE_ROW({tells:{Spider:.51},hulls:true,engage:.8,reach:1.2,arc:100,heavy:HEAVY_ROW({})}),
  brute:    FOE_ROW({tells:{Golem:.90,Gargoyle:.80},hulls:true,engage:.8,reach:1.2,arc:100,heavy:HEAVY_ROW({})}),
  troll:    FOE_ROW({tells:{'Cave Troll':.83,'Forest Troll':.83},hulls:true,engage:1.6,reach:2.4,arc:140,heavy:HEAVY_ROW({}),string:STRING_ROW({reach:1.6,arc:360})}),
  slime:    FOE_ROW({tells:{Slime:.54,'Small Slime':.54},heavy:HEAVY_ROW({})}),
  elemental:FOE_ROW({tells:{'Fire Elemental':.65},heavy:HEAVY_ROW({})}),
  wraith:   FOE_ROW({tells:{Phantom:.54,Wraith:.57},heavy:HEAVY_ROW({})}),
  mimic:    FOE_ROW({tells:{Mimic:.57},heavy:HEAVY_ROW({})}),
  shark:    FOE_ROW({}),
  boss:     FOE_ROW({}), // the tell is the boss's own (bossDef.telegraphBase by phase), the reach its biteRange
  slam:     FOE_ROW({tell:.9,reach:3,arc:360,blockable:false,parryable:false}), // the cavern master's (S404, S617): its blow is a share of your health
};
// every kind's tell by name, as Session 282 kept them (telegraphDuration and tests/tells read it)
const TELEGRAPH_BY_NAME=Object.assign({},...Object.values(FOE_ATTACKS).map(r=>r.tells));
const FOE_FAMILY_OF={Skeleton:'humanoid',Goblin:'humanoid','Kobold Thief':'humanoid',Shieldbearer:'humanoid',Bandit:'humanoid',
  Golem:'brute',Gargoyle:'brute','Cave Bear':'brute',Ogre:'brute',Phantom:'wraith',Slime:'slime','Small Slime':'slime',
  'Fire Elemental':'elemental',Mimic:'mimic',Spider:'spider','Shore Wisp':'spider','Gale Wisp':'spider','Dusk Eagle':'beast',Shark:'shark'}; /* S2115 — Gaoth's wisp fights as the coast's */
const FOE_SHAPE_FAMILY={humanoid:'humanoid',wolf:'beast',spider:'spider',brute:'brute',shark:'shark'};
function foeFamily(e){
  if(!e)return 'humanoid';
  if(/Troll/.test(e.baseType||e.name||''))return 'troll';
  if(e.isBoss)return 'boss';
  if(e.isWraith)return 'wraith';
  return FOE_FAMILY_OF[e.baseType||e.baseName]||FOE_SHAPE_FAMILY[e.shape]||'humanoid';
}
function foeAttack(e){return FOE_ATTACKS[foeFamily(e)];}
// S1136 — the heavy blow's row for this foe (a boss keeps its own phases), its roll at a wind-up, and the tell that wind-up runs
function foeHeavyRow(e){if(!e||e.isBoss||e._noHeavy)return null; /* S1639 — a ring fighter's moves by bout */const r=foeAttack(e);return r&&r.heavy||null;}
function foeHeavyRoll(e){
  const n=e._blowN=(e._blowN||0)+1; /* S1639 — counted before the row, so a foe with the heavy off still feints on a fresh roll each blow */
  const H=foeHeavyRow(e);if(!H)return false;
  if(e._heavyLast){e._heavyLast=false;return false;}
  const u=seededRng('heavy',(e.id||e.baseType||e.baseName||e.name||'foe')+':'+n)(); /* a foe with no id yet rolls on its kind's name, still seeded */
  return e._heavyLast=u<H.share/(1-H.share); /* a third after a light blow: never twice running, still one in four in all */
}
// S1140 — the feint's row (humanoids only, so far) and its roll, made only on a wind-up the heavy roll has left light
function foeFeintRow(e){if(!e||e.isBoss||e._noFeint)return null;const r=foeAttack(e);return r&&r.feint||null;}
function foeFeintRoll(e){
  const F=foeFeintRow(e);if(!F)return false;
  if(e._feintLast){e._feintLast=false;return false;}
  const u=seededRng('feint',(e.id||e.baseType||e.baseName||e.name||'foe')+':'+(e._blowN||0))();
  return e._feintLast=u<F.roll;
}
// S1162 — the string's row (wolves and trolls) and its roll, made as the feint's on a wind-up the heavy roll has left light
function foeStringRow(e){if(!e||e.isBoss)return null;const r=foeAttack(e);return r&&r.string||null;}
function foeStringRoll(e){
  const S=foeStringRow(e);if(!S)return false;
  if(e._stringLast){e._stringLast=false;return false;}
  const u=seededRng('string',(e.id||e.baseType||e.baseName||e.name||'foe')+':'+(e._blowN||0))();
  return e._stringLast=u<S.roll;
}
// S1162 — after a string's first blow (landed, blocked, rolled or whiffed): the second wind-up, `gap` long, facing you anew. Not
// after a perfect parry (the foe is staggered) or a death. Returns true when the second blow is armed.
function foeStringNext(e){
  if(e._string!==1){e._string=0;return false;}
  if(e.dead||e.hp<=0||isStaggered(e)){e._string=0;return false;}
  const S=foeStringRow(e);if(!S){e._string=0;return false;}
  e._string=2;e._heavy=false;e._feint=0;e.telegraphMax=e.telegraphT=S.gap;
  const T=targetOf(e);if(T)e.combatYaw=Math.atan2(T.x-e.x,T.z-e.z);
  foeTellCue(e); /* S2851 — from outside your view, the heavier cue */
  return true;
}
// Session 2855 — foes and bosses B, session 5 (Michael's B on #2204; `docs/design/foes-and-bosses-build.md`, *Elites*). In a tier 3 or
// 4 place (DANGER_LV 11 and 16) one foe of a pack of three or more is an elite, chosen on the pack's own seeded stream (`elite`, keyed by
// the camp's chunk and epoch, or the dungeon floor), so a host and a friend see the same one; nothing is saved, it is rolled again at
// each spawn. ×1.6 health and ×1.25 posture on the tier's numbers. Where it would roll a heavy it takes its family's third move (the
// humanoid's feint, the wolf's and the troll's string); a family with no third keeps the heavy, its tell ×0.9 (floored at TELL_MIN)
// and its blow ×1.15. One more roll on its place's corpse table (foeEliteLoot). A boss, a lair's master, a disguised or dormant foe and
// a wild animal are never one; a lair's master picked from an elite hands the mark on (foeEliteRepick).
const FOE_ELITE={tier:3,min:3,hp:1.6,posture:1.25,tell:.9,blow:1.15};
function foeEliteOk(e){return !!e&&!e.dead&&!e.isBoss&&!e.wild&&!e.disguised&&!e.dormant&&!e._noElite&&!e.elite;}
function foeElitePack(list,key,tier){
  if(!list||!(tier>=FOE_ELITE.tier)||list.length<FOE_ELITE.min||list.some(o=>o&&o.elite&&!o.dead))return null;
  const P=list.filter(foeEliteOk).sort((a,b)=>String(a.id).localeCompare(String(b.id)));if(!P.length)return null;
  const e=P[Math.min(P.length-1,Math.floor(seededRng('elite',String(key))()*P.length))];
  e.elite=true;e._elitePack={list,key,tier};e._eliteBase={maxHp:e.maxHp,maxPosture:e.maxPosture};
  e.maxHp=Math.max(1,Math.round(e.maxHp*FOE_ELITE.hp));e.hp=Math.max(1,Math.round(e.hp*FOE_ELITE.hp));
  if(typeof e.maxPosture==='number'){e.maxPosture=Math.round(e.maxPosture*FOE_ELITE.posture);e.posture=e.maxPosture;}
  return e;
}
// Session 2920 — foes and bosses B, session 4, the break (Michael's B on #2204, and A on #2253: 4.2 m/s; `docs/design/foes-and-bosses-build.md`,
// *The break*). A pack is the foes alertPack woke together, counted once at the first alert (n). A pack of three or more breaks when
// its leader falls (a Captain, failing one the most health, ties by id) or when ceil(2n/3) are down for people, ceil(n/2) for beasts
// (the leader's kind decides). Then every living member that can fear runs straight away from its target, turning at most 180° a
// second, at 4.2 m/s (people) or 6.0 (beasts), slowed by snow and mud as the chase is; it takes no turn and strikes no blow, and a
// blow does not stop it. Killed, it falls as any foe; past 30 m from its target it is gone, no corpse and no loot. The undead, slimes,
// constructs, the gates' foes, bosses, lairs' masters and wild animals never fear, and fight on. A camp whose foes are all dead or
// fled is cleared (tickSiteDeaths). Below ground (a fort or a lair) see foeDunPack, Session 2923. The cries wait on the quest writer's
// draft being approved.
const FOE_BREAK={min:3,humanSpd:4.2,beastSpd:6.0,turn:Math.PI,gone:30};
const FOE_NEVER_BREAK=new Set(['Skeleton','Phantom','Wraith','Hollowed','Ghoul','Ash Wight','Golem','Gargoyle','Slime','Small Slime','Mimic','Fire Elemental','Shore Wisp','Gale Wisp','Cave Troll']);
function foeKindName(e){return e&&(e.baseType||e.baseName||e.name)||'';}
function foeBreakable(e){return !!e&&!e.dead&&!e.isBoss&&!e.boss&&!e.lair&&!e.master&&!e.dragon&&!e.wild&&!e._duel&&!e._guard&&!FOE_NEVER_BREAK.has(foeKindName(e))&&!(typeof foeUndead==='function'&&foeUndead(e));}
function foeBreakHuman(e){return e&&e.shape!=='wolf'&&e.shape!=='spider'&&e.shape!=='brute'&&e.shape!=='shark'&&foeFamily(e)==='humanoid';}
// Called by alertPack: e and every living foe within r of it with no pack yet are one pack.
function foePackForm(e,E,r){
  if(!e||e._pack||e.dead||e.wild)return null;
  /* S2930 — a site's foes (a camp's, a glade's) are one pack by their site, however far apart they stand (the critic's s2238: Dunowen
     Camp's five, up to 23 m apart, woke as three packs and its Captain's fall broke none); a foe of no site takes those within r */
  /* S2937 — and a foe of no site never takes a site's foe into its own pack: a stray that wakes first near a camp's edge split the camp
     (S2930's note). The site's foes in its reach form their site's whole pack instead, as if one of them had woken first */
  const free=o=>o&&!o.dead&&!o._pack&&!o.wild;
  const m=(E||[]).filter(o=>free(o)&&(o===e||(e._site?o._site===e._site:(!o._site&&Math.hypot(o.x-e.x,o.z-e.z)<r))));if(!m.includes(e))m.push(e);
  if(!e._site)for(const o of (E||[]))if(free(o)&&o._site&&Math.hypot(o.x-e.x,o.z-e.z)<r)foePackForm(o,E,r);
  const byId=(a,b)=>foeTurnId(a)<foeTurnId(b)?-1:foeTurnId(a)>foeTurnId(b)?1:0;
  const leader=m.filter(o=>/Captain/.test(foeKindName(o))).sort(byId)[0]||m.slice().sort((a,b)=>((b.maxHp||0)-(a.maxHp||0))||byId(a,b))[0];
  const P={m,n:m.length,leader,human:foeBreakHuman(leader),broken:false,at:null};
  for(const o of m)o._pack=P;
  return P;
}
function foePackNeed(P){return P.human?Math.ceil(2*P.n/3):Math.ceil(P.n/2);}
// Once a tick over the list the foes' tick walks: a pack whose leader is down, or enough of it, breaks.
function foePackTick(list){
  let seen=null;
  for(const e of (list||[])){const P=e&&e._pack;if(!P||P.broken||P.n<FOE_BREAK.min)continue;if(!seen)seen=new Set();if(seen.has(P))continue;seen.add(P);
    let down=0;for(const o of P.m)if(o.dead)down++;
    if((P.leader&&P.leader.dead)||down>=foePackNeed(P))foePackBreak(P);}
}
function foePackBreak(P){
  if(!P||P.broken)return 0;P.broken=true;P.at=typeof playClockS==='number'?playClockS:0;let n=0;
  for(const o of P.m){if(!foeBreakable(o))continue;n++;o._rout=true;o.alert=false;o._agg=false;o._flee=false;o.telegraphT=0;o._windup=null;o._turnTo=null;o._waitFrom=null;o._string=0;o._heavy=false;o._feint=0;o._routYaw=null;o._cower=false;o._cowerPath=null;o._deckC=null;}
  return n;
}
function foeRoutSpeed(e){return foeBreakHuman(e)?FOE_BREAK.humanSpd:FOE_BREAK.beastSpd;}
// One tick of a routed foe in the open world: away from its target, turning at most 180°/s, sliding along what blocks it. Returns
// true when it is gone (past 30 m), having taken it out of the world.
function foeRoutStep(e,dt,solid){
  e.alert=false;e._agg=false; /* a blow wakes it (applyMeleeDamage): it runs on, and holds no place in the turns */
  const T=targetOf(e);const ax=e.x-T.x,az=e.z-T.z,d=Math.hypot(ax,az);
  if(d>FOE_BREAK.gone){foeRoutGone(e);return true;}
  const want=Math.atan2(ax,az);if(e._routYaw==null)e._routYaw=want;
  let dy=want-e._routYaw;while(dy>Math.PI)dy-=2*Math.PI;while(dy<-Math.PI)dy+=2*Math.PI;
  const mx=FOE_BREAK.turn*dt;e._routYaw+=Math.max(-mx,Math.min(mx,dy));
  const ux=Math.sin(e._routYaw),uz=Math.cos(e._routYaw);
  const step=foeRoutSpeed(e)*(typeof foeFootMult==='function'?foeFootMult(e):1)*(typeof foeSlowMult==='function'?foeSlowMult(e):1)*dt;
  const nx=e.x+ux*step,nz=e.z+uz*step;
  if(!(solid||currentZoneSolid)(nx,nz)){e.x=nx;e.z=nz;}else if(typeof foeSlide==='function')foeSlide(e,ux,uz,step);
  return false;
}
// Session 2931 — the break on a deck (saltwater2, blacksail red since S2918): a ship's deck is too small to run 30 m on, and its edge
// is her rail. A crewman or a boarder (e._ship) runs from you along her deck as in the open, and once it gains under 0.25 m on you in
// a second it is cornered at her rail and goes over the side: gone as past 30 m in the open (no corpse, no loot, no kill), and the deck
// counts it cleared. Returns true when it has gone.
const FOE_DECK={gain:.25,t:1};
function foeDeckRout(e,dt){
  const T=targetOf(e),d=Math.hypot(e.x-T.x,e.z-T.z);let C=e._deckC;if(!C)C=e._deckC={t:0,d};
  C.t+=dt;if(C.t>=FOE_DECK.t){if(d-C.d<FOE_DECK.gain){foeRoutGone(e);e._overboard=true;return true;}C.t=0;C.d=d;}
  return false;
}
// Gone: no corpse, no loot, no kill. Out of the scene; dead to every list that walks the living.
function foeRoutGone(e){
  e.dead=true;e._gone=true;e._rout=false;e.alert=false;try{unstagger(e);}catch(err){}
  if(e.mesh){e.mesh.visible=false;if(e.mesh.parent)e.mesh.parent.remove(e.mesh);}
  if(e.el){e.el.visible=false;if(e.el.parent)e.el.parent.remove(e.el);}
  if(e.hpFg)e.hpFg.visible=false;if(e.hpBg)e.hpBg.visible=false;
}
// Session 2923 — the break below ground (the sheet's row *Below ground (forts, lairs)*). In a fort or a lair (dunKeepKind; never a
// gate, whose foes do not fear, nor the tutorial) an alert foe with no pack makes one of the living foes of its floor within 10 m, the
// reach alertPack wakes underground. The pack breaks by the same count as in the open. A dungeon has no edge to vanish past, so each
// survivor runs at the rout's speed along the cells to the cell it can reach that is farthest from you (by the cells' walk, counted
// once, as it breaks), and cowers there (e._cower, S2916's pose): killable, no turn, no tell, no blow, for good. One that cannot
// get on (0.05 m in a second) cowers where it stands.
const FOE_COWER={reach:10,stuck:1};
function foeDunBreaks(){return activeZoneId==='dungeon'&&!!currentPortal&&!currentPortal.tutorial&&typeof dunKeepKind==='function'&&dunKeepKind(currentPortal);}
// Once a tick, from the dungeon's chase, over the foes of the floor you are on.
function foeDunPack(list,floor){
  if(!foeDunBreaks())return;
  const L=(list||[]).filter(o=>o&&!o.dead&&(o.floor||1)===floor);
  for(const e of L)if(e.alert&&!e._pack&&!e.dormant&&!e.disguised)foePackForm(e,L,FOE_COWER.reach);
  foePackTick(L);
}
// The cells' walk from each cell to (c0,r0) on the floor's map; par, when given, holds each cell's step back toward it.
function foeCellWalk(c0,r0,par){
  const N=dC*dR,d=new Int32Array(N).fill(-1);if(c0<0||r0<0||c0>=dC||r0>=dR)return d;
  const k0=r0*dC+c0,q=[k0];d[k0]=0;
  for(let h=0;h<q.length;h++){const k=q[h],c=k%dC,r=(k-c)/dC;
    for(const[dc,dr]of[[0,1],[0,-1],[1,0],[-1,0]]){const nc=c+dc,nr=r+dr;if(nc<0||nr<0||nc>=dC||nr>=dR)continue;const nk=nr*dC+nc;
      if(d[nk]>=0||dSolid(dAt(nc),dAt(nr)))continue;d[nk]=d[k]+1;if(par)par[nk]=k;q.push(nk);}}
  return d;
}
// Where it runs: of the cells it can reach, the one farthest from you by the walk (a cell you cannot reach at all, farther still).
function foeCowerPlan(e,T){
  const ec=dCellOf(e.x),er=dCellOf(e.z),par=new Int32Array(dC*dR).fill(-1);
  const dE=foeCellWalk(ec,er,par),dP=foeCellWalk(dCellOf(T.x),dCellOf(T.z));
  let best=-1,bv=-1;
  for(let k=0;k<dE.length;k++){if(dE[k]<0)continue;const v=dP[k]>=0?dP[k]:1e6+dE[k];if(v>bv){bv=v;best=k;}}
  const path=[];if(best>=0)for(let k=best;k>=0&&k!==er*dC+ec;k=par[k])path.unshift([k%dC,Math.floor(k/dC)]);
  e._cowerPath=path;e._cowerI=0;e._cowerChk={t:0,x:e.x,z:e.z};
  return path;
}
// One tick of a routed foe below ground. Returns true once it cowers.
function foeCowerStep(e,dt,T){
  e.alert=false;e._agg=false;e.telegraphT=0;
  if(e._cower)return true;
  const P=e._cowerPath||foeCowerPlan(e,T);
  let left=foeRoutSpeed(e)*(typeof foeSlowMult==='function'?foeSlowMult(e):1)*dt;
  while(left>1e-6&&e._cowerI<P.length){const tx=dAt(P[e._cowerI][0]),tz=dAt(P[e._cowerI][1]),dx=tx-e.x,dz=tz-e.z,d=Math.hypot(dx,dz);
    if(d<.08){e._cowerI++;continue;}
    const s=Math.min(d,left),ux=dx/d,uz=dz/d;const[nx,nz]=dSlide(e.x,e.z,ux*s,uz*s);e.x=nx;e.z=nz;e._routYaw=Math.atan2(ux,uz);left-=s;
    if(Math.hypot(tx-e.x,tz-e.z)<.08)e._cowerI++;else break;}
  const C=e._cowerChk;C.t+=dt;
  if(e._cowerI>=P.length){e._cower=true;}
  else if(C.t>=FOE_COWER.stuck){if(Math.hypot(e.x-C.x,e.z-C.z)<.05)e._cower=true;C.t=0;C.x=e.x;C.z=e.z;}
  return !!e._cower;
}
function foeEliteRepick(e){
  if(!e||!e.elite)return;const B=e._eliteBase||{},p=e._elitePack;
  if(B.maxHp){e.hp=Math.min(e.hp,B.maxHp);e.maxHp=B.maxHp;}if(typeof B.maxPosture==='number'){e.maxPosture=B.maxPosture;e.posture=Math.min(e.posture,B.maxPosture);}
  e.elite=false;e._noElite=true;delete e._eliteBase;delete e._elitePack;
  if(p)foeElitePack(p.list,p.key,p.tier);
}
function foeEliteLoot(e,items,ds,th){
  if(!e||!e.elite||!Array.isArray(items))return;
  const more=rollContainerLoot('corpse',ds||null,th||null,lootDropChance(e),e.id?`${e.id}:elite:${lootDay()}`:undefined,e.tier);
  for(const it of more)items.push(it);
}
function foeWindUp(e){
  const base=telegraphDuration(e);e._heavy=foeHeavyRoll(e);e._feint=0;e._string=0;
  if(e._heavy&&e.elite){ /* S2855 — the elite's third move in the heavy's place; a family with none, a quicker, harder heavy */
    const F=foeFeintRow(e),S=foeStringRow(e);
    if(F){e._heavy=false;e._feintLast=true;e._stringLast=false;e._feint=F.pause;return base+F.pause;}
    if(S){e._heavy=false;e._stringLast=true;e._feintLast=false;e._string=1;return base;}
    e._feintLast=false;e._stringLast=false;return Math.max(TELL_MIN,Math.max(foeHeavyRow(e).tell,base+foeHeavyRow(e).add)*FOE_ELITE.tell);
  }
  if(e._heavy){e._feintLast=false;e._stringLast=false;return Math.max(foeHeavyRow(e).tell,base+foeHeavyRow(e).add);}
  if(foeFeintRoll(e)){e._feint=foeFeintRow(e).pause;return base+e._feint;} /* the pose tops out at base and holds (telegraphPulse) */
  if(foeStringRoll(e))e._string=1; /* S1162 — a light blow, and the second follows it (foeStringNext) */
  return base;
}
// S1041 — the weapon a person-bodied foe holds (its genome's, 32-people.js), and that weapon's reach from your table: a knife
// the dagger's 1.2, the rest (sword, axe, mace, cutlass, and the staff the sheet does not list) the sword's 1.6
// S1462 — a spear is your Spear's row (Michael's A on #755): 2.4 m in a 40° line, the Skeleton's, the Ash Wight's and a Deserter's.
// Only its reach and arc are the row's; its tell, damage, heavy blow and feint stay the humanoid's. It starts its tell as much
// farther out as its reach is past the sword's (2.0 m, hull to hull), so a spearman thrusts from its own distance.
const FOE_WPN_ROW={dagger:'Dagger',sword:'Sword',axe:'Mace',mace:'Mace',cutlass:'Scimitar',spear:'Spear',fists:'Fists'};
function foeWeaponKind(e){if(e&&e._disarmed)return 'fists';if(e&&e._ringWpn)return e._ringWpn; /* S1639 — a ring fighter's weapon, rolled on its id */const P=e&&e.limbs&&e.limbs.person,G=P&&P.g;return G?(G.gear==='spear'?'spear':G.wpn||null):null;}
function foeWeaponRow(e){return WEAPON_ATTACKS[FOE_WPN_ROW[foeWeaponKind(e)]||'Sword'];}
function foeWeaponReach(e){return foeWeaponRow(e).reach;}
function foeWeaponArc(e,deg){const k=foeWeaponKind(e);return k==='spear'?WEAPON_ATTACKS.Spear.arc:deg;}
// a foe's reach, centre to centre: engage (its tell starts inside it; null = the place's own, 1.1 or 0.9), the blow, its arc,
// and the wolf's lunge. A boss with a bite (the Faolchú) engages and bites at its biteRange less 0.9 (its snout), hull to hull.
function foeReach(e,inDun){
  const r=foeAttack(e);
  if(e&&e.isBoss&&e.bossDef&&e.bossDef.biteRange){const b=reachTo(e,e.bossDef.biteRange-.9);return {engage:b,blow:b,deg:r.arc,lunge:0};}
  if(!r.hulls)return {engage:inDun?.9:1.1,blow:r.reach,deg:r.arc,lunge:0};
  const hum=foeFamily(e)==='humanoid',blow=hum?foeWeaponReach(e):r.reach,L=r.lunge||0;
  const eng=r.engage+(hum?Math.max(0,blow-WEAPON_ATTACKS.Sword.reach):0); /* S1462 — the spear's 0.8 past the sword */
  return {engage:reachTo(e,eng+L),blow:reachTo(e,blow),deg:hum?foeWeaponArc(e,r.arc):r.arc,lunge:L,stand:reachTo(e,eng)};
}
// Session 2659 (Michael's playtest, 25 Nov 2026: foes "almost on top of the player" in first person): a chasing foe holds at its
// stand, where its tell starts (1.8 m centre to centre for a humanoid with a sword, more with a spear), less 0.15 m so the tell
// still starts, and steps no nearer; it used to close to 1.0 m in the world and 0.6 m in a dungeon, inside its own reach. A foe
// with no stand on the sheet keeps the old floor.
function foeHoldDist(e,inDun,floor){const f=foeReach(e,inDun);return f.stand?Math.max(floor,f.stand-.15):floor;}
// Session 2843 — foes and bosses B (Michael's B on #2204, `docs/design/foes-and-bosses.md`), the turns. At most 2 melee foes hold a
// turn against one target at a time: a turn runs from the tell's start through the blow's recovery and 0.6 s after it. The rest
// hold a ring 3.5–5 m off, side-stepping at 1.2 m/s and facing you, and the turn passes to whichever has waited longest (ties by
// id, so a host and a friend see one order). A foe you strike takes a free turn at once. Ranged: 2 shooting at one target, and no
// two loosings within 0.8 s of each other. Counted per target through targetOf; read by the world's and the dungeon's wind-up
// checks; nothing saved. A boss always takes its turn (it still counts as one), and the timing reads the play clock.
// Session 3069 — Michael's A on #2452 (the camp's pass mark): at tiers 1–2 one blade holds a turn at a time (`meleeLow`); tier 3 and up keep two.
// A foe's cap is its own tier's (`foeTurnCap`), read where it asks.
const FOE_TURNS={melee:2,meleeLow:1,lowTier:2,ranged:2,gap:.8,after:.6,ring:[3.5,5],side:1.2,fresh:.25,shooting:3,free:2};
function foeTurnCap(e){const t=e&&e.tier!=null?e.tier:tierHere();return t<=FOE_TURNS.lowTier?FOE_TURNS.meleeLow:FOE_TURNS.melee;}
const FOE_LOOSE=new Map(); /* target → the play clock's last loosing at it */
function foeTurnId(e){return e&&e.id!=null?String(e.id):(e&&e.name||'')+':'+((e&&e.homeX)||0).toFixed(2)+','+((e&&e.homeZ)||0).toFixed(2);}
function foeTurnHeld(e){return !!e&&e._turnTo!=null&&e._turnTo>playClockS;}
function foeTurnMelee(o){return !!o&&!o.dead&&!o.ranged&&(!/Archer|Slinger/.test(o.name||'')||!!o._knife);} /* S2845 — an archer with its knife out takes melee turns */
// Whether e may start a melee tell now; a foe asking marks its place in the queue (a foe in its cooldown asks too, so its place is
// kept). A foe whose turn is spent may not, until the turn has run out.
function foeTurnOpen(e,list){
  if(!e||e.isBoss||e.wild)return true;
  if(e._freeTurn!=null&&playClockS-e._freeTurn<FOE_TURNS.free)return true;
  const T=targetOf(e);
  if(foeIsFlanker(e)&&T&&typeof T.yaw==='number'&&Math.abs(foeBackOff(e,T))<FOE_ROLES.back&&!foeBehindClaim(e,T,list)){e._askAt=playClockS;return false;} /* S2851 — behind you is the one flanker's: another there waits, and the ring takes it out of the arc */
  const cap=foeTurnCap(e);
  if(foeTurnHeld(e)){ /* a turn is one blow (or one string): with another waiting, it backs off through its recovery and 0.6 s after it, then joins the back of the queue; with none waiting it fights on */
    let others=0; /* S2876 — and only while under the cap: a free turn made three, and the three fought on together for good */
    for(const o of (list||[])){if(o===e||!foeTurnMelee(o)||!o.alert||targetOf(o)!==T)continue;if(o.floor!=null&&e.floor!=null&&o.floor!==e.floor)continue;
      if(foeTurnHeld(o)){if(++others>=cap)return false;continue;}
      if(o._askAt!=null&&playClockS-o._askAt<FOE_TURNS.fresh)return false;}
    return true;}if(e._waitFrom==null)e._waitFrom=playClockS;e._askAt=playClockS;
  let held=0;const ahead=[];const id=foeTurnId(e);
  for(const o of (list||[])){if(o===e||!foeTurnMelee(o)||!o.alert||targetOf(o)!==T)continue;if(o.floor!=null&&e.floor!=null&&o.floor!==e.floor)continue;
    if(foeTurnHeld(o)){held++;continue;}
    if(o._waitFrom!=null&&o._askAt!=null&&playClockS-o._askAt<FOE_TURNS.fresh&&(o._waitFrom<e._waitFrom||(o._waitFrom===e._waitFrom&&foeTurnId(o)<id)))ahead.push(o);}
  return ahead.length<cap-held;
}
// e takes its turn: called where its tell starts, after telegraphMax is set.
function foeTurnTake(e){if(!e)return;e._waitFrom=null;e._freeTurn=null;e._turnTo=playClockS+(e.telegraphMax||TELL_DEFAULT)+Math.max(.3,e.atkSpd||1)+FOE_TURNS.after;}
// At the blow: the turn ends 0.6 s after its recovery (a string's second blow is its own tell inside the same turn).
function foeTurnStruck(e){if(!e)return;e._turnTo=Math.max(e._turnTo||0,playClockS+Math.max(0,e.atkCd||0)+(e._string===2?e.telegraphT||0:0)+FOE_TURNS.after);}
// A foe struck by you takes a free turn at once (applyMeleeDamage).
function foeTurnDrawn(e){if(e&&!e.dead&&!foeTurnHeld(e))e._freeTurn=playClockS;}
// The ring a waiting foe holds: a step (dx,dz) for this tick, away inside 3.5 m, in beyond 5, round you between at 1.2 m/s.
// S2851 — a beast's (a flanker's, foeIsFlanker) round you at 2.4 m/s: one of them (the first to ask) works to your back, 180° ± 40°
// from where you face, and holds there as you turn; the rest keep out of that arc, so there is never more than one behind you.
function foeRingStep(e,T,dt,inSpd,list){const dx=e.x-T.x,dz=e.z-T.z,d=Math.hypot(dx,dz)||1,R=FOE_TURNS.ring;
  if(e._flank==null)e._flank=(foeRand(e)<.5?-1:1)*(.5+foeRand(e)*.8);let sg=e._flank<0?-1:1;
  let rad=null;if(d<R[0]){const st=Math.min(R[0]-d,(e.spd||1.5)*dt);rad=[dx/d*st,dz/d*st];}else if(d>R[1]){const st=Math.min(d-R[1],inSpd*dt);rad=[-dx/d*st,-dz/d*st];}
  const fl=foeIsFlanker(e)&&T&&typeof T.yaw==='number';
  if(!fl){if(rad)return rad;const st=FOE_TURNS.side*dt;return [-dz/d*st*sg,dx/d*st*sg];}
  /* a flanker goes round as it comes in or backs out too: backing straight out from behind you kept it behind you */
  let spd=FOE_ROLES.flankSpd;const off=foeBackOff(e,T); /* signed, from straight behind you */
  if(foeBehindClaim(e,T,list)){if(Math.abs(off)<.06)spd=0;else{sg=off>0?1:-1;spd=Math.min(spd,Math.abs(off)*d/Math.max(dt,1e-3));}}
  else if(Math.abs(off)<FOE_ROLES.back+.1){sg=off>0?-1:1;e._flank=sg*Math.abs(e._flank);} /* in the arc, or at its edge: out the near side, and keep going round that way */
  const st=spd*dt,tx=-dz/d*st*sg,tz=dx/d*st*sg;return rad?[rad[0]+tx,rad[1]+tz]:[tx,tz];}
// Ranged: whether e may loose at its target now (2 shooting, 0.8 s apart); foeLoosed marks the loosing.
function foeShotOk(e,list){const T=targetOf(e),last=FOE_LOOSE.get(T);if(last!=null&&playClockS-last<FOE_TURNS.gap&&playClockS>=last)return false;
  let n=0;for(const o of (list||[])){if(o===e||o.dead||targetOf(o)!==T)continue;if(o._loosedAt!=null&&playClockS-o._loosedAt<FOE_TURNS.shooting&&playClockS>=o._loosedAt)n++;}
  return n<FOE_TURNS.ranged;}
function foeLoosed(e){e._loosedAt=playClockS;FOE_LOOSE.set(targetOf(e),playClockS);}
// ── Defenders and flankers (foes and bosses B, 3 of 7; Session 2851, `docs/design/foes-and-bosses-build.md`). A foe with a shield
// (the Shieldbearer, a Captain: foeIsDefender) stands between you and the nearest archer of its pack within 10 m, one defender to an
// archer, on the archer's line to you, min(4 m, half the way) out from it; it re-picks its spot every 0.5 s and walks there, and
// takes a melee turn only with you within 2 m. Its guard broken (a power blow, as built), it fights as a plain blade for the 1.5 s
// stagger and 6 s after. A beast (foeIsFlanker) waiting on the ring works round to your back (foeRingStep), one at a time. And a
// tell from a foe more than 45° off where you look always plays its cue at the tell's start (foeTellCue). Nothing is saved; the
// spot and the claim are per target through targetOf, and the timing reads the play clock.
const FOE_ROLES={guard:10,out:4,repick:.5,close:2,broken:6,back:40*Math.PI/180,flankSpd:2.4,unseen:Math.PI/4,behindR:8};
const FOE_CUES={n:0,unseen:0};
function foeIsDefender(e){return !!e&&!e.dead&&!e.isBoss&&!!(e.limbs&&e.limbs.shieldProp);}
function foeIsArcherRole(o){return !!o&&!o.dead&&!o.isBoss&&!o._knife&&(/Archer|Slinger/.test(o.name||'')||!!o.ranged);}
function foeIsFlanker(e){return !!e&&!e.dead&&!e.isBoss&&!e.wild&&foeFamily(e)==='beast';}
// where e stands, signed from straight behind T (0 behind you, ±π in front)
function foeBackOff(e,T){let a=Math.atan2(e.x-T.x,e.z-T.z)-T.yaw;a=((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return a;}
// whether e holds your back: the claim is the first flanker's to ask, kept while it is alert and within 8 m of you
function foeBehindClaim(e,T,list){
  const live=o=>o&&!o.dead&&(o.alert||o._agg)&&o._behindT===T&&foeIsFlanker(o)&&Math.hypot(o.x-T.x,o.z-T.z)<FOE_ROLES.behindR;
  if(live(e))return true;
  for(const o of (list||[])){if(o!==e&&live(o)&&(o.floor==null||e.floor==null||o.floor===e.floor))return false;}
  e._behindT=T;return true;}
// a defender's spot this tick, or null when it has no archer to guard (or its guard is broken): {x,z,a}
function foeGuardSpot(e,T,list){
  if(!foeIsDefender(e)){return null;}
  if(e._guardBroke!=null&&playClockS>=e._guardBroke&&playClockS-e._guardBroke<POSTURE_BREAK_STUN+FOE_ROLES.broken){foeGuardDrop(e);return null;}
  const a0=e._gsArch;
  if(e._gs!==undefined&&e._gsAt!=null&&playClockS>=e._gsAt&&playClockS-e._gsAt<FOE_ROLES.repick&&(!a0||(!a0.dead&&!a0._knife)))return e._gs;
  let best=null,bd=FOE_ROLES.guard;
  for(const o of (list||[])){if(!foeIsArcherRole(o)||!(o.alert||o._agg)||targetOf(o)!==T)continue;if(o.floor!=null&&e.floor!=null&&o.floor!==e.floor)continue;
    const g=o._guardBy;if(g&&g!==e&&!g.dead&&g._gsArch===o&&!(g._guardBroke!=null&&playClockS-g._guardBroke<POSTURE_BREAK_STUN+FOE_ROLES.broken))continue;
    const dd=Math.hypot(o.x-e.x,o.z-e.z);if(dd<bd){bd=dd;best=o;}}
  if(a0&&a0!==best&&a0._guardBy===e)a0._guardBy=null;
  e._gsAt=playClockS;e._gsArch=best;
  if(!best){e._gs=null;return null;}
  best._guardBy=e;const ax=T.x-best.x,az=T.z-best.z,ad=Math.hypot(ax,az)||1,k=Math.min(FOE_ROLES.out,ad/2);
  e._gs={x:best.x+ax/ad*k,z:best.z+az/ad*k,a:best};return e._gs;}
function foeGuardDrop(e){const a=e&&e._gsArch;if(a&&a._guardBy===e)a._guardBy=null;if(e){e._gsArch=null;e._gs=undefined;e._gsAt=null;}}
// the tell's sound at its start: the wind-up's chirp, and from outside your view (more than 45° off where you look) a heavier one
function foeTellCue(e,snd){FOE_CUES.n++;let unseen=false;const T=e&&targetOf(e);
  if(T&&T.player&&typeof T.yaw==='number'){const fx=-Math.sin(T.yaw),fz=-Math.cos(T.yaw),dx=e.x-T.x,dz=e.z-T.z,d=Math.hypot(dx,dz)||1;
    unseen=Math.acos(Math.max(-1,Math.min(1,(dx*fx+dz*fz)/d)))>FOE_ROLES.unseen;}
  if(unseen)FOE_CUES.unseen++;if(e){e._cueAt=playClockS;e._cueUnseen=unseen;}
  if(snd)snd();else if(unseen&&typeof sndTellUnseen==='function')sndTellUnseen();else if(typeof sndTelegraph==='function')sndTelegraph();
  return unseen;}
// ── Archers in cover (foes and bosses B, 2 of 7; Session 2845). An archer shoots from 8–20 m. It stands at the edge of the nearest
// solid within 8 m of it that breaks your line (a tree, a rock, a wall), steps out to a clear line for the 0.7 s draw and goes back
// once it has loosed. Within 6 m it backs off at ×1.2 its walk; still that close after 3 s it draws a knife and takes a melee turn,
// and goes back to the bow past 10 m. archerStep is one tick of it: io gives the solid test (solid), the move (step, a free step only),
// the walk (spd) and the foes (list) for foeShotOk. It returns 'loose' when the draw ends on a clear line with a turn to shoot (the
// caller looses and calls foeLoosed), 'knife' while the knife is out, else null. Only the knife and nothing else is kept on e past a tick.
const ARCHER_COVER={shoot:[8,20],keep:[9,18],back:6,backT:3,backMul:1.2,knifeOff:10,cover:8,draw:.7,out:1.2,every:1,moved:3,hold:1.5,reach:.3};
function archerClear(x,z,T,solid){const dx=T.x-x,dz=T.z-z,d=Math.hypot(dx,dz);const n=Math.max(2,Math.ceil(d/.5));
  for(let i=1;i<n;i++){const t=i/n;if(d*t<.5||d*(1-t)<.6)continue;if(solid(x+dx*t,z+dz*t))return false;}return true;}
// The cover nearest e: a free spot with a solid 0.7–1.5 m from it toward you, 8–20 m from you, and a free spot 1.2 m (or 2.4 m) to
// one side of it with a clear line to you. Rings of 1.5 m out to 8 m, 24 bearings; the first found on the nearest ring wins.
function archerFindCover(e,T,solid,reach){const A=ARCHER_COVER; /* S2867 — reach, if given: the spot must be walkable to from where it stands (below ground, not through a wall) */
  for(let r=0;r<=A.cover+1e-6;r+=1.5){const nb=r===0?1:24;let best=null,bd=1e9;
    for(let k=0;k<nb;k++){const a=k*Math.PI*2/nb,x=e.x+Math.sin(a)*r,z=e.z+Math.cos(a)*r;
      const dx=T.x-x,dz=T.z-z,d=Math.hypot(dx,dz)||1;if(d<A.shoot[0]||d>A.shoot[1])continue;const ux=dx/d,uz=dz/d;
      if(solid(x,z))continue;if(!(solid(x+ux*.7,z+uz*.7)||solid(x+ux*1.1,z+uz*1.1)||solid(x+ux*1.5,z+uz*1.5)))continue;
      if(archerClear(x,z,T,solid))continue;if(reach&&!reach(x,z))continue;
      for(const m of [1,2])for(const s of [1,-1]){const ox=x-uz*s*A.out*m,oz=z+ux*s*A.out*m;if(solid(ox,oz)||solid((x+ox)/2,(z+oz)/2))continue;
        if(!archerClear(ox,oz,T,solid))continue;const dd=Math.hypot(x-e.x,z-e.z);if(dd<bd){bd=dd;best={x,z,ox,oz};}break;}
    }
    if(best)return best;}
  return null;}
function archerStep(e,T,dt,io){const A=ARCHER_COVER;const dx=T.x-e.x,dz=T.z-e.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d;
  e._shotT=(e._shotT||0)-dt;
  if(e._knife){if(d>A.knifeOff){e._knife=false;}else return 'knife';}
  if(d<A.back){e._draw=null;e._arcOut=null;e._backT=(e._backT||0)+dt;
    if(e._backT>=A.backT){e._backT=null;e._knife=true;return 'knife';}
    const st=io.spd*A.backMul*dt;io.step(-ux*st,-uz*st);return null;}
  e._backT=null;
  const C=e._cov;
  if(!C||playClockS<C.at||(playClockS-C.at>=A.every&&(!C.p||Math.hypot(T.x-C.tx,T.z-C.tz)>A.moved||(e._draw==null&&e._arcOut==null&&!archerHides(C.p,T,io.solid))))){
    const p=archerFindCover(e,T,io.solid,io.reach);e._cov={p,tx:T.x,tz:T.z,at:playClockS};}
  const P=e._cov.p;
  const go=(x,z,sp)=>{const gx=x-e.x,gz=z-e.z,gd=Math.hypot(gx,gz);if(gd<.05)return true;const st=Math.min(gd,sp*dt);io.step(gx/gd*st,gz/gd*st);return gd-st<A.reach;};
  if(e._draw!=null){e._draw-=dt;if(e._draw>0)return null;
    const inBand=d>=A.shoot[0]&&d<=A.shoot[1],clear=archerClear(e.x,e.z,T,io.solid);
    if(inBand&&clear&&foeShotOk(e,io.list)){e._draw=null;e._arcOut=null;return 'loose';}
    if(!inBand||!clear||e._draw<-A.hold){e._draw=null;e._arcOut=null;e._shotT=.5;}return null;}
  const ready=e._shotT<=0&&d>=A.shoot[0]&&d<=A.shoot[1];
  if(P){if(ready){if(e._arcOut==null)e._arcOut=playClockS;const at=go(P.ox,P.oz,io.spd);
      if((at||playClockS-e._arcOut>A.hold)&&archerClear(e.x,e.z,T,io.solid)&&foeShotOk(e,io.list))e._draw=A.draw;
      else if(playClockS-e._arcOut>A.hold*2){e._arcOut=null;e._shotT=.5;e._cov=null;}
      return null;}
    e._arcOut=null;go(P.x,P.z,io.spd);return null;}
  if(d>A.keep[1])io.step(ux*io.spd*dt,uz*io.spd*dt);else if(d<A.keep[0])io.step(-ux*io.spd*dt,-uz*io.spd*dt); /* in the open it keeps 9–18 m, inside the 8–20 it shoots from, so a draw begun at the edge is not lost */
  if(ready&&archerClear(e.x,e.z,T,io.solid)&&foeShotOk(e,io.list))e._draw=A.draw;
  return null;}
// Whether the spot p still hides from T (the solid between is still there and you have not walked round it).
function archerHides(p,T,solid){const dx=T.x-p.x,dz=T.z-p.z,d=Math.hypot(dx,dz)||1;if(d<ARCHER_COVER.shoot[0]||d>ARCHER_COVER.shoot[1])return false;return !archerClear(p.x,p.z,T,solid);}
// ── Armour as a share (decision #181 B, held for this table): every blow on you is × 50 / (50 + armour), so 50 armour
// halves it and nothing reaches 1 by armour alone. It replaces the flat half a point a point that put the cliff between
// 20 and 40 armour (S610). Retuned so an ordinary blow of your level's tier, at a heavy kit of your level, lands near
// BLOW_SHARE of your health: the reference player has 100 + 15 a level of health and wears the heavy kit of the
// material the loot reaches at their level (tier 1 + 0.4 a level), helmet to boots and a buckler. The ordinary blow is
// today's at level 1, a Skeleton's in a normal dungeon (15 × 2.0) and a Bandit's in the open world (7); a foe's own roll
// is scaled from that, so every kind keeps its place against the others. The slam stays a share of your health (S617).
// BLOW_SHARE is a sixth, Michael's B on DECISION #355 (S949): six unguarded blows to fall, about eight through a held block.
// It is .17, not 1/6: at exactly a sixth the rounding left 1 health after the sixth blow at levels 10 and 20.
const ARMOUR_K=50,BLOW_SHARE=.17,BLOW_ORDINARY={dungeon:30,world:7},KIT_PIECES=['Helmet','Cuirass','Gauntlets','Greaves','Boots','Buckler'];
function armourShare(d,arm){const a=Math.max(0,arm==null?_armour():arm);return d*ARMOUR_K/(ARMOUR_K+a);}
function hpRef(L){return 100+15*(Math.max(1,L)-1);}
function kitTier(L){return Math.min(10,Math.max(1,Math.floor(1+Math.max(1,L)*.4)));}
function kitRef(L){const b=TIER_BASE_DEF[kitTier(L)];return KIT_PIECES.reduce((a,t)=>{const T=ARMOR_TYPES.find(x=>x.type===t);return a+(T?Math.max(1,Math.round(b*T.defMult)):0);},0);}
// the blow before armour that lands at BLOW_SHARE of the reference health at level L
function blowRef(L){return BLOW_SHARE*hpRef(L)*(ARMOUR_K+kitRef(L))/ARMOUR_K;}
// a foe's roll before armour, as each place rolled it (the open world's kinds carry dmg, the dungeon's a dmgMult on 10–20)
function foeBlowRaw(e){return typeof e.dmg==='number'?e.dmg+Math.floor(foeRand(e)*4):(10+Math.floor(foeRand(e)*11))*(e.dmgMult||1);}
function foePlaceK(e){return blowRef(1)/(typeof e.dmg==='number'?BLOW_ORDINARY.world:BLOW_ORDINARY.dungeon);}
// the blow that reaches you: the roll, the row's multiplier, the place's scale, then your armour's share
function foeBlow(e,raw,arm){const r=foeAttack(e);return Math.max(1,Math.round(armourShare((raw==null?foeBlowRaw(e):raw)*r.dmg*foePlaceK(e)*(e&&e._disarmed?CATCH_BLOW:1)*(e&&e._heavy&&r.heavy?r.heavy.dmg*(e.elite?FOE_ELITE.blow:1):1),arm)));} /* S1079 — a disarmed foe's fists, half its blow */

// ── The one resolver for your swing (S940). The dungeon, the open world and the legacy zones each had their own
// (_resolveDungeonStrike, _resolveZoneStrike), the same rules written twice; both are now this. At the swing's impact
// it gathers the foes in reach (hull to hull, S1035) and in the arc of the weapon's row, nearest first, up to the
// row's cleave; a power blow breaks a raised shield without damage (S485: not when swung spent), every other blow runs
// the damage chain, applyMeleeDamage (riposte, finisher, stagger, backstab, armour), posture, the rune's rider and
// the kill. The third light swing of a chain lands ×1.3 and drains ×1.5 posture (COMMIT, the light chain).
function strikeFoes(){return isOverworldZone()?ZE:ENEMIES;}
function strikeCandidate(e){
  if(!e||e.dead||e.locked||e.aloft)return false; /* S1711 — a bird in the air is out of a blade's reach */
  if(e.swim&&!e.ashore&&weaponAttack(EQ.weapon)!==WEAPON_ATTACKS.Spear)return false; /* S2624 — a seal hauled out is on the ground */ /* S1759 — a trout under the water: of the blows only the spear's reaches it (#1014 A) */
  if(!isOverworldZone()&&(e.floor!==currentFloor||e.disguised))return false;
  return true;
}
// The damage chain, one function a skills build can swap: the weapon's roll on the struck foe's stream, today's flat
// level × 1.5, Might's 1% a point, the melee buffs, the power blow's ×1.8, a shield's front, the row and the chain.
function meleeDamageChain(e,o){
  const w=EQ.weapon,fa=!w&&perk('hand',100)?STONE_HAND_ATK:FISTS.atk,lo=w?w.atk[0]:fa[0],hi=w?w.atk[1]:fa[1]; // S1051 — Stone hand (Hand-to-hand 100)
  const mightMult=1+(attrEff('might')*ATTR_DMG_PER_POINT);
  const meleeBuff=_buffMult('meleeDmg',1)*_buffMult('dmgBurst',1); // S322 — Firemoss and Caor Dubh everywhere
  const powerMult=o.isPow?POWER_DMG_MULT:1.0;
  // S941 — the weapon's skill carries the damage, ×0.64 at 5 to ×1.4 at 100; the flat level × 1.5 is gone (skills and perks A)
  return Math.floor(rollRange(lo,hi,foeRand(e))*skillMult(weaponSkill(w))*mightMult*meleeBuff*powerMult*o.shMult*o.row.dmg*o.chainDmg);
}
function staggerFlash(e){
  const body=enemyBodyMesh(e),m=body&&body.material;
  if(m&&m.emissive){m.emissive.setHex(0xffaa00);setTimeout(()=>{if(m&&m.emissive)m.emissive.setHex(0);},220);}
}
function resolvePlayerStrike(_isPow){
  sndSwing();
  const inW=isOverworldZone(),row=weaponAttack(EQ.weapon);
  const third=!_isPow&&SWING&&SWING.chain===3;
  const chainDmg=third?COMMIT.chainDmg:1,chainPost=third?COMMIT.chainPosture:1;
  const _cleaveCap=(EQ.weapon&&EQ.weapon.cleaveTargets)||row.cleave||CLEAVE_DEFAULT;
  const cosArc=Math.cos(row.arc*Math.PI/360);
  const _candidates=[];
  strikeFoes().forEach(e=>{
    if(!strikeCandidate(e))return;
    const ex=e.x-px,ez=e.z-pz,dist=Math.sqrt(ex*ex+ez*ez);
    const reach=reachTo(e,row.reach);
    if(dist<reach&&(ex*fwdX+ez*fwdZ)/(dist||1)>cosArc)_candidates.push({e,dist});
  });
  _candidates.sort((a,b)=>a.dist-b.dist);
  const _struckNpc=!_candidates.length&&activeZoneId==='world'&&typeof WORLD!=='undefined'&&WORLD.strikeNpc&&WORLD.strikeNpc(fwdX,fwdZ); // S157 — assault
  if(!_candidates.length&&!_struckNpc)impactWallAhead(row.reach); /* S1952 — the swing meets the wall (#1239 B); S1960 — the open world's too */
  const out=[];
  let _hitsLanded=0;
  const _impSide=SWING&&SWING.chain%2===0?-1:1; /* S1949 — the cut's way across the foe, alternating with the chain */
  for(const _c of _candidates){
    if(_hitsLanded>=_cleaveCap)break;
    const e=_c.e;
    _hitsLanded++;
    // v65 — a power blow on a raised shield: pure stagger, no damage, the guard down. S485 — a power attack swung on too
    // little stamina (_exhaustedStrike) does not break the guard (Michael's A on #131): it lands as a guarded hit.
    const _spent=_isPow&&e.shieldUp&&!riposteOpen(e)&&_exhaustedStrike;
    if(_isPow&&e.shieldUp&&!riposteOpen(e)&&!_spent){
      if(typeof e.posture==='number'&&!isStaggered(e)){
        applyPostureDamage(e,(e.maxPosture||999),performance.now()/1000);
        staggered.push({e,t:dazeS(POSTURE_BREAK_STUN)}); /* S1051 — Daze (Blunt 75) */
        staggerFlash(e);
      }
      e.shieldUp=false;dropShieldGuard(e);e.alert=true;e._guardBroke=playClockS;foeGuardDrop(e); /* S2851 — a plain blade for the stagger and 6 s after (foeGuardSpot) */
      if(armsPerk('blunt',50))e._rung=true; /* S1077 — Ringing (Blunt 50, Michael's A on #399): the shield stays down for the fight (reraiseGuard) */
      sndPowerHit();
      showMsg(`💥 ${e.name}'s guard breaks!`,'#ffcc66');
      impactAt(e,{guardBroke:true,side:_impSide}); /* S1949 — the shield's wood (#1239 B) */
      out.push({e,guardBroke:true});
      if(e._spar&&typeof sparPoint==='function')sparPoint('you'); /* S1638 — a posture break is a clean hit */
      continue;
    }
    // v71 — a Shieldbearer's front takes SHIELDBEARER_FRONT_BLOCK of the blow (shieldFrontMult is 1 for the rest)
    const shMult=riposteOpen(e)?1:shieldFrontMult(e);
    const _wasAlert=!!e.alert; /* S941 — a hit on a foe already alert is a use of the weapon's skill */
    const rawDmg=meleeDamageChain(e,{isPow:_isPow,shMult,row,chainDmg});
    const info=applyMeleeDamage(e,rawDmg);
    const dmg=info.dmg;
    {const ws=weaponSkill(EQ.weapon);if(_wasAlert&&ws)skillUse(ws,(info.riposte||info.finisher)?3:1,e);else if(info.backstab)skillUse('stealth',3,e);}
    if(!e._spar)e.hp=Math.max(0,e.hp-(e._stun>0?dmg*2:dmg)); // a dazed beast (S634) takes double; S1638 — a yard staff takes no health
    if(e.hpFg){e.hpFg.scale.x=e.hp/e.maxHp;e.hpFg.position.x=(e.hp/e.maxHp-1)*.275;}
    e.alert=true;if(inW)alertPack(e,16);
    if(_isPow)sndPowerHit();else sndHitEnemy(info.wType,info.resistMult<.8);
    // v61gj — posture: the row's drain (8, ×postureMult on the two-handers), a power blow's POSTURE_DRAIN_POWER × the
    // weapon's postureMult, the chain's third ×1.5; skipped on a kill or a foe already staggered
    let _sb=false;
    if(e.hp>0&&typeof e.posture==='number'&&!isStaggered(e)){
      const pm=(EQ.weapon&&EQ.weapon.postureMult)||1;
      const drain=(_isPow&&!_spent?POSTURE_DRAIN_POWER*pm:row.posture)*chainPost*armsPostureMult()*(SWING&&SWING.drawCut&&armsPerk('blade',25)?DRAW_CUT_POSTURE:1); // S485 — a spent power blow on a guard drains as the guarded hit it is; S1051 — Weight (Blunt 25), Hard knuckles (Hand-to-hand 25)
      if(applyPostureDamage(e,drain,performance.now()/1000)){
        staggered.push({e,t:dazeS(POSTURE_BREAK_STUN)});staggerFlash(e);_sb=true;
        showMsg(`💥 ${e.name} staggered!`,'#ffcc66');
      }
    }
    if(e._spar){if((shMult>=1||_sb)&&typeof sparPoint==='function')sparPoint('you');out.push({e,dmg:0,info,third,spar:true});continue;} /* S1638 — the yard: a blow it did not guard is clean, and a guarded one that broke its posture */
    const _guardTag=(shMult<1.0)?' (GUARDED)':'';
    const _killTag=`${_isPow?' (POWER)':''}${info.backstab?' (BACKSTAB)':''}${info.finisher?' (FINISHER)':info.riposte?' (RIPOSTE)':info.crit?' (CRIT)':''}${_guardTag}${dmgTag(info,e)}`;
    dmgNum(e,dmg,info,{guarded:shMult<1.0,power:_isPow}); /* S761 — the blow's number at its head (#198 A) */
    if(dmg>0)impactAt(e,{guarded:shMult<1.0,side:_impSide,surface:EQ.weapon?undefined:null}); /* S1949 — what the blow throws off where it lands (#1239 B); fists throw nothing and still hold */
    const kill=()=>{if(inW)killZoneEnemy(e,activeZoneId==='forest'?forestScene:ironhavenScene,_killTag);else killE(e,_killTag);};
    if(e.hp<=0)kill();
    else{
      const enc=applyWeaponEnchant(dmg,e);
      dmgNumRider(e,enc);
      if(e.hp>0&&BLADE_POISON)bladePoisonHit(e); /* S1483 — a poisoned blade, three blows */
      if(e.hp<=0)kill();
      else if(_spent)showMsg('Too spent to break the guard.','#ff9944');
    }
    out.push({e,dmg,info,third});
  }
  // S1051 — Earthshaker (Blunt 100): the chain's third hit, landed, staggers every foe within 2 m of you
  if(third&&armsPerk('blunt',100)&&out.some(o=>o.dmg>0)){const nowS=performance.now()/1000;
    strikeFoes().forEach(f=>{if(!strikeCandidate(f)||f.hp<=0||isStaggered(f)||Math.hypot(f.x-px,f.z-pz)>EARTHSHAKER_R+hullOf(f))return;
      staggered.push({e:f,t:dazeS(1.2)});staggerFlash(f);f.alert=true;out.push({e:f,shaken:true});});}
  document.getElementById('df').style.boxShadow='inset 0 0 28px rgba(220,160,60,.4)';
  setTimeout(()=>document.getElementById('df').style.boxShadow='',150);
  return out;
}
// ── Commitment (combat B): during a swing's wind-up and strike you move at ×0.35 and turn at most 90° a second; only
// the recovery, the last third, cancels into a roll or a block. Light swings chain: three in a row, the third ×1.3 damage
// and ×1.5 posture, the chain lost after 0.4 s idle (from the end of the last swing to the start of the next). A potion
// takes 0.8 s at walking pace and works when it is down. Every time is on the play clock (playClockS), against the
// swing's own start, so a dropped frame changes nothing and a host could run it.
const COMMIT={move:.35,turnDeg:90,chainIdle:.4,chainDmg:1.3,chainPosture:1.5,drinkS:.8,drinkMove:.5};
let SWING=null,CHAIN={n:0,endG:-1e9},DRINK=null;
// S1080 — the sheath (Michael's A on #399, with his note: "a 'sheath' button where you can sheath your equipped weapon. Torches or
// shields in your off hand stay equipped and in hand"). H sheathes the weapon in hand, or draws it. Until Session 2659 a drawn
// weapon was also sheathed on its own after SHEATH_IDLE_S at peace; Michael's playtest (25 Nov 2026) read that as the weapon
// "disappearing" on entering a dungeon or after a roll, so now only H puts it away. Sheathed, the first-person
// view is the empty hand's (buildViewmodel with the weapon held aside for the call); the off hand's shield or torch is built on its
// own and stays. A swing begun sheathed draws as it swings: that swing is the draw cut, and with Draw cut (Blade 25) it drains ×2
// posture. A bow is not sheathed (its draw is the aim). Changing the weapon in hand draws the new one.
const SHEATH_IDLE_S=5,SHEATH_FOE_R=14,DRAW_CUT_POSTURE=2;
let SHEATHED=false,_sheathedItem=null,_lastSwingG=-1e9;
function sheathable(){return !!EQ.weapon&&weaponSkill(EQ.weapon)!=='bow';}
function sheathView(){const w=EQ.weapon;if(SHEATHED)EQ.weapon=null;try{if(typeof buildViewmodel==='function')buildViewmodel();}finally{EQ.weapon=w;}}
function sheathWeapon(){if(SHEATHED||SWING||!sheathable())return false;SHEATHED=true;_sheathedItem=EQ.weapon;sheathView();if(typeof sndSheathe==='function')sndSheathe(EQ.weapon);return true;} /* S2515 — heard as well as seen */
function drawWeapon(){if(!SHEATHED)return false;SHEATHED=false;_sheathedItem=null;if(EQ.weapon){sheathView();if(typeof sndDraw==='function')sndDraw(EQ.weapon);}return true;}
function toggleSheath(){if(SHEATHED){drawWeapon();showMsg(`You draw the ${EQ.weapon?EQ.weapon.name:'weapon'}.`,'#c8b880');}
  else if(sheathWeapon())showMsg(`You sheathe the ${EQ.weapon.name}.`,'#c8b880');}
function tickSheath(){
  if(SHEATHED&&EQ.weapon!==_sheathedItem){SHEATHED=false;_sheathedItem=null;sheathView();}
}
// a swing begins: its times from the weapon's row (a power blow keeps powerDur), scaled by what a buff does to its pace
function beginSwing(isPow,resolveFn){
  const _drawCut=drawWeapon();_lastSwingG=playClockS; /* S1080 — a swing from the sheath draws as it goes */
  const row=weaponAttack(EQ.weapon),buff=_buffMult('atkSpeed',1);
  const total=isPow?ANIM_PARAMS.swing.powerDur*_weaponSwingFactor():(row.tell+row.strike+row.recovery)/buff;
  const k=isPow?total/(row.tell+row.strike+row.recovery):1/buff;
  let chain=0;
  if(!isPow){chain=(CHAIN.n>0&&CHAIN.n<3&&playClockS-CHAIN.endG<=COMMIT.chainIdle)?CHAIN.n+1:1;CHAIN.n=chain;}else CHAIN.n=0;
  SWING={t0:playClockS,tell:row.tell*k,strike:row.strike*k,recovery:row.recovery*k,total,isPow:!!isPow,chain,drawCut:_drawCut};
  _commitYaw=yaw; // a turn made before the click is yours; the clamp holds from here
  CHAIN.endG=playClockS+total;
  swingT=total;
  sndWhoosh(); // v69.1 — the whoosh at the swing's start; the contact and the hit at impact (_pendingStrike)
  _pendingStrike={resolveFn,isPow:!!isPow,fired:false};_swingStartS=performance.now()/1000;_offenceS=playClockS;
  return SWING;
}
function swingPhase(nowG){
  if(!SWING)return null;
  const t=(nowG==null?playClockS:nowG)-SWING.t0;
  if(t<0||t>=SWING.total){return null;}
  return t<SWING.tell?'tell':t<SWING.tell+SWING.strike?'strike':'recovery';
}
function swingCommitted(nowG){const p=swingPhase(nowG);return p==='tell'||p==='strike';}
// a roll or a block in the recovery cuts the swing short (its hit has landed); in the wind-up or the strike it is refused
function swingCancel(){if(!SWING)return;SWING=null;swingT=Math.min(swingT,.001);if(_pendingStrike&&!_pendingStrike.fired)_pendingStrike=null;}
// the right button: the guard goes up, unless a swing is committed (its recovery it cuts short)
function raiseGuard(){
  if(swingCommitted())return false;
  swingCancel();
  blocking=true;lastBlockAttemptT=performance.now()/1000;lastBlockAttemptG=playClockS;
  if(typeof sparGuard==='function')sparGuard(); /* S1638 — the yard calls a late guard */
  return true;
}
function commitMoveMult(){return swingCommitted()?COMMIT.move:castWinding()?WEAPON_ATTACKS.Cast.walk:heldOn()?FORMS.held.walk:(DRINK||xbowSpanning()||warBowDrawn())?COMMIT.drinkMove:1;} /* S1549 — and a war bow drawn */ /* S1457 — a crossbow is spanned at a potion's walk */
// the turn this frame, held to 90° a second while committed: the view's yaw is pulled back toward last frame's
let _commitYaw=null;
function commitTurn(dt){
  if(swingCommitted()&&_commitYaw!=null){
    const max=COMMIT.turnDeg*Math.PI/180*dt;let d=yaw-_commitYaw;d=Math.atan2(Math.sin(d),Math.cos(d));
    if(Math.abs(d)>max)yaw=_commitYaw+Math.sign(d)*max;
  }
  _commitYaw=yaw;
}
// a potion: out of the bag now, into you when the 0.8 s are up (tickDrink in the loop)
function startDrink(apply,name,kind){
  if(DRINK)return false;
  DRINK={t0:playClockS,apply,name};
  try{sndConsume(kind||'potion');}catch(err){} /* S2710 — a potion's cork and glugs, a drink's glugs, a meal's bites */
  return true;
}
function tickDrink(){
  if(!DRINK)return;
  if(dead){DRINK=null;return;}
  if(playClockS-DRINK.t0<COMMIT.drinkS)return;
  const d=DRINK;DRINK=null;d.apply();
}

function applyMeleeDamage(e, rawDmg){
  foeTurnDrawn(e); /* S2843 — a foe you strike takes a free turn at once */
  if(_exhaustedStrike)rawDmg=Math.max(1,Math.floor(rawDmg*.45)); // v80 S9 — exhausted swings land soft
  const effDef = (finisherOpen(e,performance.now()/1000)&&armsPerk('blade',100)) ? 0 : (e.def || 0); // S1051 — Clean edge (Blade 100)
  // Dormant enemies take 2× damage here too — consistent behavior across melee and magic.
  const dormantMult = e.dormant ? 2.0 : 1.0;
  // Physical damage-type resistance. Weapon's wType ('slash'/'pierce'/'blunt') looked up in enemy.resist.
  // Undead resist pierce; stone creatures resist slash; ethereals resist all physical; blunt shatters bones/stone.
  const wType = weaponDamageType(EQ.weapon);
  const physResistMult = (e.resist && e.resist[wType] !== undefined) ? e.resist[wType] : 1.0;
  // v61gj — Staggered-crit bonus. Striking an enemy currently in the staggered[]
  // list applies POSTURE_CRIT_MULT (×1.5) before resist + def. This is the payoff
  // the parry-into-staggered-crit chain delivers, and the reward Bram's dialog
  // ("a perfect parry costs you nothing and staggers the attacker") has been
  // promising since v61c6. Posture-break triggers the same staggered[] entry, so
  // posture-break also unlocks the crit bonus — both routes feel rewarding.
  const _nowS = performance.now()/1000, _fin = finisherOpen(e,_nowS), _rip = !_fin && riposteOpen(e);
  const staggerMult = _fin ? FINISHER_MULT * shatterMult(e) /* S1659 — Uisce 100 */ : _rip ? RIPOSTE_MULT : isStaggered(e) ? POSTURE_CRIT_MULT : 1.0;
  if(_fin){ e._finUntil = 0; e._ripUntil = -1e9; FINISHER_SAFE_UNTIL = _nowS + FINISHER_SAFE_S; }
  if(_rip) e._ripUntil = -1e9;
  if(!_fin && !_rip && isStaggered(e) && armsPerk('hand',50) && !(e._downUntil > _nowS)) throwFoe(e, _nowS); // S1078 — Throw (Hand-to-hand 50)
  // v63 — Backstab multiplier (Combat Redesign Session 2). Stacks
  // multiplicatively with staggerMult so dagger + parry-staggered enemy
  // = ×3.0 × ×1.5 = ×4.5, the canonical burst-window combo. See
  // applyBackstab for the trigger rules and exclusion list.
  const backstabMult = applyBackstab(e);
  const luckMult = _fortuneCrit(e);
  const dmg = challengeDealt(Math.max(1, Math.round(rawDmg * dormantMult * physResistMult * staggerMult * backstabMult * luckMult) - effDef)); /* S684 — the challenge */
  return {dmg, resistMult: physResistMult, wType, crit: staggerMult > 1.0 || luckMult > 1.0, lucky: luckMult > 1.0, backstab: backstabMult > 1.0, riposte: _rip, finisher: _fin, spent: !!_exhaustedStrike};
}

// Execute a dungeon enemy's melee strike AFTER its telegraph has completed. Re-checks range so
// a player kiting away during the wind-up causes a whiff (lunge animation + swing SFX, no damage).
// Handles perfect-parry / late-block / unblocked-hit branches just like the old inline block.
// Shared strike resolver — handles the parry/late-block/unblocked three-way branch.
// Extracted from executeDungeonStrike in v61l so zone combat can share it. Pre-v61l,
// the zone path in tickZoneEnemies applied straight damage with no `blocking` check,
// so raising guard on the overworld was cosmetic — stamina drained, damage didn't.
// Callers compute their own rawDmg (dungeon and zone have independently tuned formulas)
// and pass it in; this function handles everything downstream of that.
// S275 — an enemy's blow lands in an arc about the way it faced when it wound up (combatYaw, frozen at the wind-up):
// 1.6 units and 90° for most, 2.4 units and 140° for a troll's sweep, a boss's own reach where it has one. Before, it
// hit anyone within 1.4 units (1.3 in a dungeon) whichever way it faced.
// S940 — the reach and the arc are the family's row in the attack table (FOE_ATTACKS).
// S1041 — F2b: the reach is foeReach's blow, hull to hull for the families the sheet names (see FOE_ATTACKS).
function strikeArc(e){const f=foeReach(e);if(e&&e._string===2){const S=foeStringRow(e);if(S&&S.reach!=null)return {reach:reachTo(e,S.reach),deg:S.arc};}return {reach:f.blow,deg:f.deg};} /* S1162 — the troll's stamp, all round */
// S1041 — the wolf's lunge (F2b): at the bite it leaps along the line it wound up on (combatYaw), up to its lunge, to stand at
// its engage distance from you, so a wolf that started its tell from 2.1 hull to hull still bites a player who stood still,
// and one who stepped aside during the tell is bitten at the end of the leap only if still in its 70°.
function foeLunge(e,solid){
  const f=foeReach(e);if(!f.lunge||typeof e.combatYaw!=='number')return 0;
  const sx=Math.sin(e.combatYaw),sz=Math.cos(e.combatYaw),along=(px-e.x)*sx+(pz-e.z)*sz;
  const go=Math.max(0,Math.min(f.lunge,along-f.stand));if(go<=0)return 0;
  let d=0;while(d<go-1e-6){const st=Math.min(.1,go-d);if(solid&&solid(e.x+sx*(d+st),e.z+sz*(d+st)))break;d+=st;}
  e.x+=sx*d;e.z+=sz*d;return d;
}
function strikeReaches(e,arc){
  arc=arc||strikeArc(e);
  const dx=px-e.x,dz=pz-e.z,d=Math.hypot(dx,dz);
  if(d>arc.reach)return false;
  if(typeof e.combatYaw!=='number'||d<.35)return true;
  return (dx*Math.sin(e.combatYaw)+dz*Math.cos(e.combatYaw))/d>=Math.cos(arc.deg*Math.PI/360);
}
// S564 — undo a perfect parry's flash: the body's own material back (see executeStrike)
function parryFlashEnd(e){const P=e&&e._parryFlash;if(!P)return;e._parryFlash=null;if(P.body.material===P.fl)P.body.material=P.orig;try{P.fl.dispose();}catch(_){}}
function executeStrike(e, rawDmg, now){
  const _hv = e._heavy ? foeHeavyRow(e) : null; e._heavy = false; // S1136 — this blow's heavy row, spent with it
  // S275 — mid-roll you are not there to be hit
  if(rollUntouchable(now/1000)){sndSwing();e._lunge=.3;showMsg(`${e.name} strikes empty air.`,'#c8b880');if(e._spar&&typeof sparBlow==='function')sparBlow(e,'roll');return;}
  if(typeof mountBlow==='function'&&mountBlow(e,rawDmg,_hv))return; /* S3000 — in the saddle the beast takes the blow; a heavy one throws you and lands on you below */
  const sh = EQ.offhand;
  const hasShield = sh && sh.shieldType==='shield';
  // v65 — Block reduction tier (canon order):
  //   Shield equipped              → sh.block or .65 (full defense)
  //   2H weapon w/ blockReduce     → weapon.blockReduce (steel 2H: .50, wood: .40)
  //   1H no shield, or bare hand   → BLOCK_REDUCE_NO_SHIELD (.35)
  // The 2H block tier is unlocked at equip time by WEAPON_TYPES.blockReduce
  // being set. Without the field (1H entries), this falls through to the
  // bare-hand path. Encodes the "half-sword / haft-parry" canon: claymores
  // half-sword to parry, great axes / war hammers parry with their hafts.
  const w2hBlock = (!hasShield && EQ.weapon && EQ.weapon.blockReduce) || 0;
  const shieldBlock = hasShield ? (sh.block||.65) : (w2hBlock || BLOCK_REDUCE_NO_SHIELD);
  const bareBlock = BLOCK_REDUCE_NO_SHIELD;
  // v61c7 — Resolve scaling applied to ALL block-related stamina costs
  // (parry, late block). Mirrors the passive-block-drain Resolve mult:
  // each Resolve point cuts 5% off the cost, floored at 50% at Resolve 10.
  // Pre-v61c7, Resolve only helped passive holding — actual block events
  // (parries, late blocks) ignored Resolve entirely. Sentinel-style builds
  // now get a real defensive payoff in sustained multi-attacker fights.
  const _resolveMult = resolveBlockMult(); // S1047 — 1% a Resolve point (was 5%)
  // v61gj-a2 — Parry window. Pre-v61gj-a2 the parry branch was simply `if(blocking)`,
  // which meant holding the block button locked in a perfect parry on every incoming
  // hit (no timing required, no skill check). Bram's canon dialog ("block early, not
  // late — a perfect parry, blocking BEFORE the blow lands, costs you nothing and
  // staggers the attacker") promised a skill mechanic the implementation didn't
  // deliver. Now: parry only fires if the block was raised within the last N seconds,
  // where N = 200ms base + 10ms per Finesse point. Holding past the window falls
  // through to the held-block branch (the previously-named "late block" branch,
  // which has been dead code since v61c6 because the parry branch always ate first).
  const _parryWindow = parryWindowS(); // S1047 — Guard's, 160 ms + 1 ms a level
  const _justRaisedBlock = (playClockS - lastBlockAttemptG) < _parryWindow || secondParryOpen(); // S1048 — Second parry (Guard 100)
  const _row = foeAttack(e); // S940 — the blow's row: whether a guard takes it, whether it parries, what it drains from your posture
  if(blocking && _justRaisedBlock && _row.parryable){
    // PERFECT PARRY — block raised within the timing window before the hit landed
    hurtT = 0;
    sndParry(); blockFlashT = 0.55; blockFlashCol = '#ffd700';
    let _parryBroke = false;
    if(typeof e.posture==='number' && !isStaggered(e)) _parryBroke = applyPostureDamage(e, (e.maxPosture||0)*RIPOSTE_POSTURE, now/1000);
    staggered.push({e, t:dazeS(_parryBroke?POSTURE_BREAK_STUN:1.2)});
    e._ripAt = now/1000; e._ripUntil = now/1000 + riposteSecs(); // S1051 — Long riposte (Blade 50), Daze (Blunt 75)
    if(armsPerk('blade',75)){ // S1051 — Crossing (Blade 75): the nearest other alert foe within 3 m is staggered too
      let o2=null,d2=CROSSING_R;for(const f of strikeFoes()){if(f===e||!strikeCandidate(f)||!f.alert||f.hp<=0||isStaggered(f))continue;const d=Math.hypot(f.x-px,f.z-pz);if(d<=d2){d2=d;o2=f;}}
      if(o2){staggered.push({e:o2,t:1.2});staggerFlash(o2);o2.atkCd=Math.max(o2.atkCd||0,2.0);}}
    if(armsPerk('hand',75))catchBlade(e); // S1079 — Catch the blade (Hand-to-hand 75)
    e.atkCd = 2.0;
    // v61d1 — Route the stagger flash through enemyBodyMesh(e) instead of
    // mesh.children[0]. Pre-v61d1 this was children[0].material assignment,
    // which silently absorbed on humanoid/brute/wolf-shaped enemies (their
    // children[0] is a leg-pivot Group). The yellow flash now actually
    // renders on the torso of every enemy shape — goblins, trolls, the
    // Faolchú, the lessers — bringing the visual into parity with the
    // sndParry audio cue that had been carrying the feedback alone.
    // S564 — the flash is a tinted copy of the body's own material, and the undo puts that material back, alive or dead.
    // It was a new plain Lambert: on a skinned body (the people-bodied foes, the skeleton among them) that draws the bind
    // pose, the undo made another plain one, and a foe killed inside the 1.2 s kept the yellow one over its ragdoll,
    // standing (Michael, 5 Oct). killE and killZoneEnemy end it before they darken the corpse.
    const _staggerBody = enemyBodyMesh(e);
    if(_staggerBody && _staggerBody.material){
      parryFlashEnd(e);
      const orig = _staggerBody.material, fl = orig.clone();
      if(fl.color) fl.color.setHex(0xffdd44);
      if(fl.emissive) fl.emissive.setHex(0x664400);
      _staggerBody.material = fl; e._parryFlash = {body:_staggerBody, orig, fl};
      setTimeout(()=>parryFlashEnd(e), 1200);
    }
    sndParry();
    showMsg(`⚡ Perfect Parry! ${e.name} staggered — riposte!`, '#ffd700');
    lvAct.parries++;skillUse('guard',3,e);_lastParryG=playClockS;if(e._spar&&typeof sparBlow==='function')sparBlow(e,'parry'); /* S1638 — the yard's call */
    // v61gj-a2 — Shield/sword recoil. Forward kick — you deflected the strike outward.
    shieldImpact('parry', rawDmg, e.x, e.z);
    impactOnYou(e,'parry'); /* S1951 — the blow meets your guard (#1239 B) */
    // v61c7 — Parry stamina cost rebalanced. WAS rawDmg (100% — meaning a
    // 32-dmg Faolchú bite parried cost 32 stamina, more than a sloppy
    // late-block at 65% of raw). That punished perfect timing. NOW: 20%
    // of raw damage as the base cost, then Resolve scaling on top. So a
    // 32-dmg parry costs 6.4 stamina at Resolve 0, ~3 at Resolve 10.
    // Floor of 1 prevents zero-cost parries against very weak attacks.
    // Math.round before Math.max so the result is always an integer.
    const parryStamCost = Math.max(1, Math.round(rawDmg * 0.20 * _resolveMult));
    stamina = Math.max(0, stamina - parryStamCost);
    if(stamina===0){ staminaCD = 2; lvAct.staminaDepleted++; }
  } else if(_row.blockable && (blocking || (now/1000 - lastHitT < 0.5 && now/1000 - lastBlockAttemptT < 0.5))){
    // HELD BLOCK — partial damage reduction. v61gj-a2 expanded this branch from
    // "recently-pressed block (within 0.5s of a hit)" to ALSO cover "currently
    // holding block but missed the parry window." Pre-v61gj-a2 this branch was
    // dead code in practice — the parry branch always ate first when `blocking`
    // was true. Now it's the proper "tank" state: shield up, damage reduced,
    // stamina cost based on absorbed damage. Also covers the original case
    // (player pressed-then-released block in the moments around a hit landing).
    // v65 — shieldBlock now encodes the full block tier (shield > 2H > bare/1H),
    // so we use it directly. The old `hasShield ? shieldBlock : bareBlock`
    // ternary collapsed back into shieldBlock for shield wielders and bareBlock
    // for everyone else — the new tier system handles all cases uniformly.
    const reduction = _blockBoost(shieldBlock);
    const blockedDmg = Math.max(1, Math.round(rawDmg*(1-reduction)));
    const absorbed = rawDmg - blockedDmg;
    const finalDmg = e._spar ? 0 : guardBlowCap(e, _warded(blockedDmg, e));skillUse('guard',1,e); /* S1638 — a yard staff takes posture only */ /* S1173 — a drawn guard's blow stops at the yield's line until it is offered (#456 A) */
    PHP = Math.max(0, PHP-finalDmg); hurtT = .3; lvAct.damageTaken += finalDmg;armourUse();
    // v61c7 — Held block stamina also scales with Resolve (was raw `absorbed`).
    // Held block stays MORE expensive than parry (because 0.65 absorbed beats
    // 0.20 parry baseline at any Resolve level), so perfect timing remains the
    // cheaper choice — incentive to read the telegraph and time the press, not
    // just turtle.
    const lateBlockStamCost = Math.max(1, Math.round(absorbed * _resolveMult));
    stamina = Math.max(0, stamina - lateBlockStamCost);
    if(stamina===0){ staminaCD = 2; lvAct.staminaDepleted++; }
    sndBlock(); blockFlashT = 0.4; blockFlashCol = '#4488ff';
    // S762 — the line (*🛡 Blocked! … hits for N (reduced)*, with the shield hint) is gone: the bar's pale tail says it (#198 A)
    let _gBroke;
    if(_hv && _hv.breaks && !perk('guard',75)) _gBroke=playerPostureHit(PPOST.maxPosture*4, now/1000, true, true); // S1136 — a heavy blow breaks the guard, unless Iron wall (Guard 75)
    else _gBroke=playerPostureHit(rawDmg*(_hv?_hv.posture:1), now/1000, true, !!_hv); // S281 — after the toast, so a guard that breaks says so
    if(e._spar&&typeof sparBlow==='function')sparBlow(e,'block',!!_gBroke);
    // v61gj-a2 — Shield/sword recoil. Backward push — you absorbed the blow.
    shieldImpact('block', rawDmg, e.x, e.z);
    impactOnYou(e,'block'); /* S1951 */
    if(PHP<=0 && !dead) playerDead();
  } else {
    // Unblocked hit — apply damage reduction buffs
    const finalDmg = e._spar ? 0 : guardBlowCap(e, _warded(rawDmg, e)); /* S1173 — #456 A; S1638 — a yard staff, posture only */
    PHP = Math.max(0, PHP-finalDmg); hurtT = .5;
    sndPlayerHurt(); lvAct.damageTaken += finalDmg;armourUse();
    lastHitT = now/1000;
    playerPostureHit(rawDmg*_row.posture*(_hv?_hv.posture:1), now/1000, false, !!_hv); // S281; S940 — the row's multiple (1.5 for every family today); S1136 — twice for a heavy
    if(finalDmg>0)impactOnYou(e,'hit'); /* S1951 — on a heavy chest, sparks (#1239 B) */
    if(e.shove&&finalDmg>0)foeShoveYou(e); /* S2115 — a Gale Wisp's blow shoves you 1 m (68-dungeon-misc.js) */
    e._lunge=.3; // v80 — every strike moves the body
    if(e._spar&&typeof sparBlow==='function')sparBlow(e,'hit');
    if(PHP<=0 && !dead) playerDead();
  }
}

// S1111 — the pounce's level is the mimic's tier's (Michael's A on #373), not yours: 15 on a tier-1 floor, 25 on a tier-3
function mimicPounceRaw(e){return (14 + foeTierLevel(e)) * ((e&&e.dmgMult)||1.0);}
function executeDungeonStrike(e, now){
  const dx2 = px - e.x, dz3 = pz - e.z, dd = Math.hypot(dx2, dz3) || 1;
  e.atkCd = 1.0;
  e.atkDir = {x: dx2/dd, z: dz3/dd};
  e.atkAnim = 0.35;
  // Whiff — player stepped out of reach during wind-up, or out of its arc (S275). Enemy still commits to the lunge.
  if(!strikeReaches(e)){ e._heavy = false; sndSwing(); foeStringNext(e); return; }
  // v61d5 — Mimic burst-pounce branch. The first strike after reveal uses
  // the burst formula (14 + level + dmgMult, scaled by .3 of def) instead
  // of the standard melee roll. This is the "pounced from a chest" hit —
  // higher than normal melee, lower than the pre-v61d5 unblockable burst
  // because executeStrike now runs the full block/parry pipeline. The
  // _burstNext flag is one-shot: cleared after the strike, so subsequent
  // attacks from this revealed mimic are normal melee.
  if(e._burstNext){
    e._burstNext = false;
    // S940 — the pounce rolls (14 + level) on its multiplier where a blow rolls 10–20, and armour takes its share as of any blow
    executeStrike(e, foeBlow(e, mimicPounceRaw(e)), now);
    return;
  }
  executeStrike(e, foeBlow(e), now); // S940 — the blow from the attack table, armour as a share
  foeStringNext(e); /* S1162 — the string's second blow */

}

// v61d5 — Mimic E-press reveal. Replaces the v61c-era proximity landmine.
// Player walks up, sees the "Press E to open chest" prompt (issued from
// the iprEl logic which now finds disguised mimics in addition to real
// chests), presses E, and THIS function fires: reveal visuals, cry, burst
// telegraph. The actual burst hit lands when the telegraph completes via
// the _burstNext branch in executeDungeonStrike. Player has a block
// window between the cry and the strike, matching every other enemy in
// the game. The "betrayal" of opening a chest-that-wasn't is preserved —
// the mimic still gets a high-damage opening hit, but it's fair.
function revealMimic(e){
  if(!e || !e.disguised) return;
  e.disguised = false;
  e.alert = true;
  e.hasCried = true;
  if(typeof sndEnemyCry==='function') sndEnemyCry('Mimic');
  if(e.limbs){
    if(e.limbs.revealEye) e.limbs.revealEye.visible = true;
    if(e.limbs.revealTeeth){ e.limbs.revealTeeth.visible = true; (e.limbs.revealTeeth.userData.rows||[]).forEach(m=>m.visible=true); }
    if(e.limbs.revealEyeGl) e.limbs.revealEyeGl.intensity = 1.4;
    if(e.limbs.hpBg) e.limbs.hpBg.visible = true;
  }
  if(e.hpFg) e.hpFg.visible = true;
  // Restore aura so the revealed monster has presence
  e.el.intensity = 0.7;
  showMsg('The chest was a Mimic!', '#ff4444');
  // Start the burst telegraph. Mimic's existing 0.32 wind-up is enough to
  // give a block-time read, and the _burstNext flag tells executeDungeonStrike
  // to use the burst formula on resolution.
  e.telegraphMax = telegraphDuration(e);
  e.telegraphT = e.telegraphMax;
  e._burstNext = true;
  foeTellCue(e);
}

// S404 — the cavern master's slam (Michael's A on #95). Every 8–10 s, with you within six units, a lair's master
// (lairFinish sets e.master) stops, winds up for 0.9 s in the shared tell (the pose from e._wind, the glow in the last
// .15 s) while a ring of its reach shows on the floor, and strikes the ground. Anyone inside the 3-unit ring takes the
// slam (slamBlow: since S617 a share of your health), and no shield, block or parry takes any of it: be out of the ring, or mid-roll in the roll's
// untouchable window, when it lands. A staggered master loses its slam. Returns true while the slam is wound up, so the
// loop holds the master still and starts no other blow.
const SLAM_TELL=.9,SLAM_R=3,SLAM_NEAR=6,SLAM_EVERY=[8,10];
function slamEvery(e){return SLAM_EVERY[0]+foeRand(e)*(SLAM_EVERY[1]-SLAM_EVERY[0]);}
// S617 (Michael's C on #181) — the slam is a share of your health, not the master's blow: 45% of your max health, 60% with
// no chest piece, whatever the master, its level and your armour (S610 measured the old twice-a-blow: dead outright bare
// from level 3, 2 from 40 armour). A ward still takes its share (_warded, at the call); a block takes nothing, a roll or a
// step out of the ring all of it, as before. Two slams leave you standing only if you have a chest piece on.
const SLAM_SHARE={dressed:.45,bare:.6};
function slamBlow(e){return Math.max(1,Math.round(maxHP*(EQ.chest?SLAM_SHARE.dressed:SLAM_SHARE.bare)));}
/* S2095 — Michael's B on #1278, the ring's half (S2092 carried the edge): a thin hard line at the slam's 3 m with a faint wash inside rising
   toward it, so you read where it ends, not a floor painted red (the prototype's ringTex 'line', docs/prototypes/levelup/telegraphs.js).
   One disc, its look in a shared texture: clear at the centre, 1.5% at half the radius, 13% at 93%, 22% at 97.5%, then the line at full from
   97.9% to 99.6% (about 5 cm at 3 m) and nothing past it. The heavy tell's red ×1.4, added, not tone-mapped; its strength rises through the
   0.9 s from a fifth to all of it. The material is the master's own (its opacity is its tell); the geometry and the texture are shared. */
const SLAM_LINE={hue:[1,.16,.08],gain:1.4,seg:96,o0:.2};let _slamTex=null,_slamGeo=null;
function slamRingTex(){if(_slamTex)return _slamTex;const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d'),gr=x.createRadialGradient(512,512,0,512,512,512);
  for(const [t,a] of [[0,0],[.55,.015],[.93,.13],[.975,.22],[.979,1],[.996,1],[1,0]])gr.addColorStop(t,`rgba(255,255,255,${a})`);
  x.fillStyle=gr;x.fillRect(0,0,1024,1024);_slamTex=new THREE.CanvasTexture(c);_slamTex.anisotropy=8;return _slamTex;}
function slamRingMesh(){if(!_slamGeo)_slamGeo=new THREE.CircleGeometry(SLAM_R,SLAM_LINE.seg);
  const h=SLAM_LINE.hue,g=SLAM_LINE.gain,m=new THREE.Mesh(_slamGeo,new THREE.MeshBasicMaterial({map:slamRingTex(),color:new THREE.Color(h[0]*g,h[1]*g,h[2]*g),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.DoubleSide}));
  m.rotation.x=-Math.PI/2;m.renderOrder=2;m.userData.noHit=true;m.visible=false;return m;}
function slamRingOpacity(p){return SLAM_LINE.o0+(1-SLAM_LINE.o0)*Math.max(0,Math.min(1,p));}
function slamRing(e){
  if(!e._slamRing)e._slamRing=slamRingMesh();
  const r=e._slamRing;if(r.parent!==dScene)dScene.add(r);r.position.set(e.x,(e.floor===2?FLOOR2_Y:0)+.04,e.z);return r;}
function slamCancel(e){e._slamT=0;telegraphReset(e);if(e._slamRing)e._slamRing.visible=false;e._slamCd=slamEvery(e);}
function tickMasterSlam(e,dt,dist,now){
  if(!e.master||e.dead)return false;
  if(e._slamCd==null)e._slamCd=slamEvery(e);
  if(e._slamT>0){
    if(isStaggered(e)){slamCancel(e);return false;}
    e._slamT-=dt;const p=1-Math.max(0,e._slamT)/SLAM_TELL;
    e.telegraphMax=SLAM_TELL;e._feint=0;telegraphPulse(e,p);
    const r=slamRing(e);r.visible=true;r.material.opacity=slamRingOpacity(p);
    if(e._slamT>0)return true;
    e._slamT=0;telegraphReset(e);r.visible=false;e.atkCd=Math.max(e.atkCd||0,1.2);e._slamCd=slamEvery(e);e._slams=(e._slams||0)+1;e._slamAt=playClockS; /* S2864 — the charge keeps 3 s from it */
    if(typeof sfxNoise==='function')sfxNoise(.5,0,0,.32,220);
    const d=Math.hypot(px-e.x,pz-e.z);
    if(d>=SLAM_R){e._slamLast='clear';showMsg('The ground cracks where you stood.','#c8e88a');return false;}
    if(rollUntouchable(now/1000)){e._slamLast='rolled';showMsg('You roll through the blow.','#c8e88a');return false;}
    const dmg=_warded(slamBlow(e),e);PHP=Math.max(0,PHP-dmg);hurtT=.5;lastHitT=now/1000;lvAct.damageTaken+=dmg;armourUse();e._slamLast=dmg;
    if(typeof sndPlayerHurt==='function')sndPlayerHurt();updateHUD();
    showMsg(`${e.name} slams the ground under you: ${dmg}.`,'#ff6060');
    if(PHP<=0&&!dead)playerDead();
    return false;}
  if(!e.alert||e.disguised||e.dormant||bossBusy(e))return false; /* S2865 — no slam while it rears or stands open */
  if(e._charge||playClockS-(e._chargeEnd??-99)<CHARGE.slamGap)return false; /* S2864 — never within 3 s of its charge */
  if(bossPhased(e)&&(e._phase||bossPhaseOf(e))<2)return false; /* S2862 — the slam from phase 2 (the build sheet's *The masters' and dragons' moves*) */
  e._slamCd-=dt;
  if(e._slamCd>0||dist>=SLAM_NEAR||e.telegraphT>0||isStaggered(e))return false;
  e._slamT=SLAM_TELL;e.telegraphMax=SLAM_TELL;e.path=[];
  if(typeof sndTelegraph==='function')sndTelegraph();
  showMsg(`${e.name} rears up to strike the ground.`,'#ffb060');
  {const r=slamRing(e);r.material.opacity=slamRingOpacity(0);r.visible=true;}
  return true;}

// S2865 — the phase machine (foes and bosses B, session 6; docs/design/foes-and-bosses-build.md, *The phase machine*). A boss's phase
// is read from its health, 100 / 60 / 30%, and never saved: a reload takes it up where its health stands, with no rear. Crossing down
// into a phase (two thresholds in one blow is one crossing, to the lower) it rears 1.2 s, holding still and beyond any stagger, then
// strikes a 4 m ring for its heavy blow (×1.0), rolled through or stepped out of as the slam, through any block. Then it stands open
// 1.5 s: it starts no blow, slam or breath, and takes posture ×2 (applyPostureDamage). Each phase's tells are ×0.9 the last (×0.9, then
// ×0.81), never under TELL_MIN. The Faolchú, a lair's master and a dragon have it; the sea serpent keeps its own. The clock is playClockS.
// The masters' and dragons' new moves by phase are session 7's.
const BOSS_PHASES={at:[.6,.3],tell:.9,rear:1.2,ring:4,ringMult:1.0,open:1.5,openPosture:2,slamAfter:2};
function bossPhased(e){return !!(e&&(e.master||e.dragon||(e.isBoss&&e.bossDef&&e.bossId==='faolchu')));}
function bossPhaseOf(e){const f=e&&e.maxHp>0?e.hp/e.maxHp:1;return f<=BOSS_PHASES.at[1]?3:f<=BOSS_PHASES.at[0]?2:1;}
function bossTellMult(e){return bossPhased(e)?Math.pow(BOSS_PHASES.tell,((e._phase!=null)?e._phase:bossPhaseOf(e))-1):1;}
function bossRearing(e){return !!(e&&e._rearUntil>playClockS);}
function bossOpen(e){return !!(e&&!bossRearing(e)&&e._openUntil>playClockS);}
function bossBusy(e){return bossRearing(e)||bossOpen(e);}
function bossRing(e){if(activeZoneId!=='dungeon'||typeof dScene==='undefined'||!dScene)return null;const r=slamRing(e);r.scale.setScalar(BOSS_PHASES.ring/SLAM_R);return r;}
// Ticked by the dungeon's and the world's foe ticks; true while the boss rears or stands open, when the tick moves it no further.
function bossPhaseTick(e,now){
  if(!bossPhased(e)||e.dead)return false;
  if(e._phase==null){e._phase=bossPhaseOf(e);return false;}
  const p=bossPhaseOf(e);
  if(p>e._phase){
    e._phase=p;e._rearUntil=playClockS+BOSS_PHASES.rear;if(e.master)e._slamCd=BOSS_PHASES.slamAfter; /* S2862 — its first slam 2 s after the opening ends (the clock waits while it is busy) */if(e._breath)e._breath=null;e._openUntil=e._rearUntil+BOSS_PHASES.open;e._rearStruck=false;e._rears=(e._rears||0)+1;
    if(e._slamT>0)slamCancel(e);else telegraphReset(e);
    e.telegraphT=0;e._heavy=false;e._feint=0;e._string=0;e.path=[];unstagger(e);
    if(typeof sndTelegraph==='function')sndTelegraph();
    showMsg(`${e.name} rears up to strike the ground.`,'#ffb060');
  }
  if(bossRearing(e)){
    unstagger(e);e.telegraphMax=BOSS_PHASES.rear;const k=1-(e._rearUntil-playClockS)/BOSS_PHASES.rear;telegraphPulse(e,k);
    const r=bossRing(e);if(r){r.visible=true;r.material.opacity=slamRingOpacity(k);}
    return true;
  }
  if(e._rearUntil>0&&!e._rearStruck){
    e._rearStruck=true;telegraphReset(e);if(e._slamRing){e._slamRing.visible=false;e._slamRing.scale.setScalar(1);}
    if(typeof sfxNoise==='function')sfxNoise(.5,0,0,.32,220);
    const T=targetOf(e),d=Math.hypot(T.x-e.x,T.z-e.z);
    if(d>=BOSS_PHASES.ring)e._rearLast='clear';
    else if(rollUntouchable(now/1000))e._rearLast='rolled';
    else{const dmg=_warded(Math.max(1,Math.round(foeBlow(e)*HEAVY_ROW({}).dmg*BOSS_PHASES.ringMult)),e);PHP=Math.max(0,PHP-dmg);hurtT=.5;lastHitT=now/1000;lvAct.damageTaken+=dmg;armourUse();e._rearLast=dmg;
      if(typeof sndPlayerHurt==='function')sndPlayerHurt();updateHUD();
      showMsg(`${e.name} slams the ground under you: ${dmg}.`,'#ff6060');
      if(PHP<=0&&!dead)playerDead();}
  }
  if(bossOpen(e)){e.atkCd=Math.max(e.atkCd||0,e._openUntil-playClockS);return true;}
  return false;}

// S2864 — the master's charge (foes and bosses B, session 7; the build sheet's *The masters' and dragons' moves*). In phase 3 a lair's
// master (not a dragon) with you within 8 m, its slam at least 3 s off and none landed in the last 3 s, draws its line: 0.9 s of tell
// with a strip 8 m × 1.2 m on the floor along the way it faces you. Then it crosses it in 0.6 s. Standing in the strip as it comes you
// take its heavy ×1.3 (foeBlow ×2 ×1.3), once, through any block; stepped off it or mid-roll, nothing. A solid in its way stops it and
// stuns it 1.5 s. Every 12–15 s on its own stream; the first 12–15 s after phase 3 begins. Below ground only. The clock is playClockS,
// and the run is walked in 0.1 m steps, so a long frame cannot carry it through you or through a wall.
const CHARGE={tell:.9,len:8,w:1.2,cross:.6,mult:1.3,every:[12,15],slamGap:3,stun:1.5,near:8};let _chargeGeo=null;
function chargeEvery(e){return CHARGE.every[0]+foeRand(e)*(CHARGE.every[1]-CHARGE.every[0]);}
function chargeLine(e){if(!e._chargeLine){if(!_chargeGeo){_chargeGeo=new THREE.PlaneGeometry(CHARGE.w,CHARGE.len);_chargeGeo.rotateX(-Math.PI/2);_chargeGeo.translate(0,0,CHARGE.len/2);}
    const h=SLAM_LINE.hue,g=SLAM_LINE.gain;e._chargeLine=new THREE.Mesh(_chargeGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(h[0]*g,h[1]*g,h[2]*g),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.DoubleSide}));
    e._chargeLine.renderOrder=2;e._chargeLine.userData.noHit=true;}
  const L=e._chargeLine;if(L.parent!==dScene)dScene.add(L);return L;}
function chargeEnd(e,why){const C=e._charge;e._charge=null;e._chargeEnd=playClockS;e._chargeCd=chargeEvery(e);e._chargeLast=C&&C.hit?C.hit:why;telegraphReset(e);if(e._chargeLine)e._chargeLine.visible=false;
  e.atkCd=Math.max(e.atkCd||0,1.2);if(why==='wall'){const q=staggered.find(s=>s.e===e);if(q)q.t=Math.max(q.t,CHARGE.stun);else staggered.push({e,t:CHARGE.stun});if(typeof staggerFlash==='function')staggerFlash(e);}}
function tickMasterCharge(e,dt,dist,now){
  if(!e.master||e.dragon||e.dead){if(e._charge)chargeEnd(e,'gone');return false;}
  const C=e._charge;
  if(C){const el=playClockS-C.t0;
    if(el<CHARGE.tell){e.telegraphMax=CHARGE.tell;e._feint=0;telegraphPulse(e,el/CHARGE.tell);const L=chargeLine(e);L.visible=true;L.material.opacity=slamRingOpacity(el/CHARGE.tell)*.5;return true;}
    if(e._chargeLine)e._chargeLine.visible=false;
    const want=Math.min(CHARGE.len,(el-CHARGE.tell)/CHARGE.cross*CHARGE.len),T=targetOf(e);
    while(C.along<want-1e-6){const st=Math.min(.1,want-C.along),nx=e.x+C.ux*st,nz=e.z+C.uz*st;
      if(dBlk(nx,nz)){chargeEnd(e,'wall');return false;}
      e.x=nx;e.z=nz;C.along+=st;
      if(!C.hit){const ax=T.x-C.x0,az=T.z-C.z0,a=ax*C.ux+az*C.uz,p=Math.abs(ax*C.uz-az*C.ux);
        if(p<=CHARGE.w/2+.3&&a>=C.along-.6&&a<=C.along+.9){
          if(rollUntouchable(now/1000))C.hit='rolled';
          else{const dmg=_warded(Math.max(1,Math.round(foeBlow(e)*HEAVY_ROW({}).dmg*CHARGE.mult)),e);PHP=Math.max(0,PHP-dmg);hurtT=.5;lastHitT=now/1000;lvAct.damageTaken+=dmg;armourUse();C.hit=dmg;
            if(typeof sndPlayerHurt==='function')sndPlayerHurt();updateHUD();showMsg(`${e.name} runs you down: ${dmg}.`,'#ff6060');if(PHP<=0&&!dead)playerDead();}}}}
    if(C.along>=CHARGE.len-1e-6){chargeEnd(e,'clear');return false;}
    return true;}
  if(activeZoneId!=='dungeon'||!e.alert||e.disguised||e.dormant||bossBusy(e)||(e._phase||bossPhaseOf(e))<3)return false;
  if(e._chargeCd==null)e._chargeCd=chargeEvery(e);
  e._chargeCd-=dt;
  if(e._chargeCd>0||dist>CHARGE.near||e.telegraphT>0||e._slamT>0||isStaggered(e))return false;
  if((e._slamCd||0)<CHARGE.slamGap||playClockS-(e._slamAt??-99)<CHARGE.slamGap)return false;
  const T=targetOf(e),d=Math.hypot(T.x-e.x,T.z-e.z)||1;
  e._charge={t0:playClockS,x0:e.x,z0:e.z,ux:(T.x-e.x)/d,uz:(T.z-e.z)/d,along:0,hit:null};e._charges=(e._charges||0)+1;e.telegraphMax=CHARGE.tell;e.path=[];
  e.combatYaw=Math.atan2(e._charge.ux,e._charge.uz);
  const L=chargeLine(e);L.position.set(e.x,(e.floor===2?FLOOR2_Y:0)+.05,e.z);L.rotation.y=e.combatYaw;L.material.opacity=slamRingOpacity(0)*.5;L.visible=true;
  if(typeof sndTelegraph==='function')sndTelegraph();
  showMsg(`${e.name} lowers its head.`,'#ffb060');
  return true;}

// S2935 — a dragon turns at 90° a second, and its tail sweeps its back (foes and bosses B, session 7's last move; Michael's B on #2269:
// "A dragon turns at about 90° a second"). Every other foe faces you every tick, so a dragon had no back. Now its facing, combatYaw,
// turns toward you at DRAGON_TURN and no faster, and its body, its bite's arc and its breath's line all read it: circling it puts you
// behind it. It holds its facing while it winds up a bite, draws or breathes, sweeps, rears, stands open or is staggered. It begins a
// bite only with you inside the bite's arc, and draws breath only with you within 45° of where it faces; the breath goes down that line.
// The sweep (the build sheet's row): you within 5 m of its middle in its back 120°, at most every 4 s, from phase 1. A 0.7 s tell (×0.9 a
// phase, as every boss tell, never under TELL_MIN), holding still; then, if you are still within 5 m and in that 120° of the facing it
// held, its heavy ×1.25 (foeBlow ×2 ×1.25), through any block, and you are knocked 2 m away from it (walked in 0.1 m steps, stopped by a
// solid). Stepped out or mid-roll, nothing. On the play clock; no worldState key. Below ground and in the open world alike.
const DRAGON_TURN=Math.PI/2,TAIL_SWEEP={r:5,back:120,tell:.7,mult:1.25,knock:2,every:4},BREATH_FRONT=Math.PI/4;
function dragonHeld(e){return e.telegraphT>0||!!e._breath||!!e._sweep||bossBusy(e)||isStaggered(e);}
function dragonTurn(e,T,dt){const want=Math.atan2(T.x-e.x,T.z-e.z);if(typeof e.combatYaw!=='number'){e.combatYaw=want;return;}if(dragonHeld(e))return;
  let dy=want-e.combatYaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));const st=DRAGON_TURN*dt;e.combatYaw+=Math.max(-st,Math.min(st,dy));
  e.combatYaw=Math.atan2(Math.sin(e.combatYaw),Math.cos(e.combatYaw));}
function dragonOff(e,T){if(typeof e.combatYaw!=='number')return 0;let dy=Math.atan2(T.x-e.x,T.z-e.z)-e.combatYaw;return Math.abs(Math.atan2(Math.sin(dy),Math.cos(dy)));} /* radians off its facing, 0 to π */
function dragonFacesFor(e,T){return dragonOff(e,T)<=strikeArc(e).deg*Math.PI/360;} /* you inside its bite's arc */
function foeFace(e,T,y){if(e.dragon&&typeof e.combatYaw==='number')e.mesh.rotation.set(0,e.combatYaw,0);else e.mesh.lookAt(T.x,y,T.z);}
function sweepBehind(e,T){return Math.hypot(T.x-e.x,T.z-e.z)<=TAIL_SWEEP.r&&dragonOff(e,T)>=Math.PI-TAIL_SWEEP.back*Math.PI/360;}
function sweepKnock(e,solid){const T=targetOf(e);if(!T||!T.player)return 0;const d=Math.hypot(px-e.x,pz-e.z);if(!(d>1e-3))return 0;const ux=(px-e.x)/d,uz=(pz-e.z)/d,x0=px,z0=pz,n=Math.round(TAIL_SWEEP.knock*(typeof knockMult==='function'?knockMult():1)/.1); /* S2942 — ×1.5 on ice */
  for(let i=0;i<n;i++){if(activeZoneId==='dungeon'&&typeof dSlideP==='function'){const[nx,nz]=dSlideP(px,pz,ux*.1,uz*.1);if(nx===px&&nz===pz)break;px=nx;pz=nz;}
    else{const nx=px+ux*.1,nz=pz+uz*.1;if(solid&&solid(nx,nz))break;px=nx;pz=nz;}}
  return Math.hypot(px-x0,pz-z0);}
function tickTailSweep(e,dt,now,solid){
  if(!e.dragon||e.dead){if(e._sweep){e._sweep=null;telegraphReset(e);}return false;}
  const S=e._sweep,T=targetOf(e);
  if(S){if(isStaggered(e)){e._sweep=null;telegraphReset(e);e._sweepEnd=playClockS;return false;}
    const el=playClockS-S.t0;e.telegraphMax=S.tell;e._feint=0;telegraphPulse(e,Math.min(1,el/S.tell));
    if(el<S.tell)return true;
    e._sweep=null;e._sweepEnd=playClockS;telegraphReset(e);e.atkCd=Math.max(e.atkCd||0,.8);e._sweeps=(e._sweeps||0)+1;
    if(typeof sfxNoise==='function')sfxNoise(.35,0,0,.28,420);
    if(!sweepBehind(e,T)){e._sweepLast='clear';return false;}
    if(rollUntouchable(now/1000)){e._sweepLast='rolled';showMsg('You roll under the tail.','#c8e88a');return false;}
    const dmg=_warded(Math.max(1,Math.round(foeBlow(e)*HEAVY_ROW({}).dmg*TAIL_SWEEP.mult)),e);PHP=Math.max(0,PHP-dmg);hurtT=.5;lastHitT=now/1000;lvAct.damageTaken+=dmg;armourUse();e._sweepLast=dmg;
    e._sweepKnock=sweepKnock(e,solid);
    if(typeof sndPlayerHurt==='function')sndPlayerHurt();updateHUD();
    showMsg(`${e.name}’s tail sweeps you aside: ${dmg}.`,'#ff6060');
    if(PHP<=0&&!dead)playerDead();
    return false;}
  if(!e.alert||e.disguised||e.dormant||bossBusy(e)||e._breath||e.telegraphT>0||isStaggered(e))return false;
  if(playClockS-(e._sweepEnd??-99)<TAIL_SWEEP.every||!sweepBehind(e,T))return false;
  const tell=Math.max(TELL_MIN,TAIL_SWEEP.tell*bossTellMult(e));
  e._sweep={t0:playClockS,tell};e.telegraphMax=tell;e.path=[];
  foeTellCue(e);
  showMsg(`${e.name} swings its tail round.`,'#ffb060');
  return true;}

// Returns a display tag showing notable resist/def interaction, or '' if fully neutral.
// Priority: defPierced (Smól Mastery) > strong weak/resist > mild weak/resist > neutral.
function dmgTag(info, e){
  if(info.defPierced && (e.def||0) > 0) return ' (Armor pierced!)';
  if(info.resistMult >= 1.45) return ' (Very weak!)';
  if(info.resistMult >= 1.25) return ' (Weak!)';
  if(info.resistMult <= 0.55) return ' (Heavily resisted)';
  if(info.resistMult <= 0.75) return ' (Resisted)';
  return '';
}

// S761 — damage numbers (Michael's A on DECISION #198, the concept artist's docs/prototypes/hud/): every blow you land rises as a
// number at the struck foe's head, its kind in its colour, and is gone in 0.9 s; the bottom centre no longer says it. Kinds, first
// that applies: crit (a finisher, a riposte, a lucky blow, a staggered foe), back (from behind), res (a shield's front, or ×.75 or
// less), weak (×1.25 or more), and plain, with the word under it; a rune's rider rises beside the blow in its colour. The anchor
// is the foe's health bar (its head), taken when the blow lands. Cosmetic: nothing reads them back, and the clock is the page's.
const DMG_NUM_S=.9,DMG_NUM_RISE=40,DMG_NUM_MAX=14,DMG_NUMS=[],_dnV=new THREE.Vector3();
function dmgNumKind(info,e,o){
  info=info||{};o=o||{};
  if(info.finisher)return {kind:'crit',word:'finisher'};
  if(info.riposte)return {kind:'crit',word:'riposte'};
  if(info.lucky)return {kind:'crit',word:'lucky'};
  if(info.crit)return {kind:'crit',word:'staggered'};
  if(info.backstab)return {kind:'back',word:'from behind'};
  if(o.guarded)return {kind:'res',word:'guarded'};
  const r=typeof info.resistMult==='number'?info.resistMult:1;
  /* S799 — a blow swung on too little stamina lands at 45%: the foe's weakness word under its small number read as the blow's strength (the critic's s597) */
  if(r>=1.45&&!info.spent)return {kind:'weak',word:'very weak'};
  if(r>=1.25&&!info.spent)return {kind:'weak',word:'weak'};
  if(r<=.75)return {kind:'res',word:'resisted'};
  if(info.defPierced&&e&&(e.def||0)>0)return {kind:'',word:'armour pierced'};
  if(o.power)return {kind:'',word:'power'};
  return {kind:'',word:''};
}
function dmgNumAnchor(e,out){
  if(e&&e.hpFg&&e.hpFg.parent){e.hpFg.updateWorldMatrix(true,false);e.hpFg.getWorldPosition(out);return out;}
  const m=e&&(e.mesh||e.g);return out.set(e?e.x:0,(m?m.position.y:0)+1.8,e?e.z:0);
}
function dmgNum(e,n,info,o){
  o=o||{};if(!e||!(n>0))return null;
  const layer=document.getElementById('dmgnums');if(!layer)return null;
  const k=o.kind!=null?{kind:o.kind,word:o.word||''}:dmgNumKind(info,e,o);
  const el=document.createElement('div');el.className='dn'+(k.kind?' '+k.kind:'');
  el.textContent=(o.prefix||'')+n+(o.suffix||'');
  if(k.word){const s=document.createElement('span');s.className='sm';s.textContent=k.word;el.appendChild(s);}
  if(o.col)el.style.color=o.col;
  if(o.leftAnchor)el.style.transform='translate(0,-100%)';
  layer.appendChild(el);
  const d={el,p:dmgNumAnchor(e,new THREE.Vector3()),t0:performance.now(),dx:o.dx||0,dy:o.dy||0,n,kind:k.kind,word:k.word,foe:e.name||'',e};
  DMG_NUMS.push(d);
  while(DMG_NUMS.length>DMG_NUM_MAX){const x=DMG_NUMS.shift();if(x.el.parentNode)x.el.parentNode.removeChild(x.el);}
  placeDmgNum(d,d.t0);return d;
}
// a rune's rider (applyWeaponEnchant's return) beside the blow's number: from its right edge, a little higher
function dmgNumRider(e,enc){
  if(!enc||!(enc.amt>0))return null;
  const k=/^(fire|frost|shock)$/.test(enc.id)?enc.id:'rider';
  let main=null;for(let i=DMG_NUMS.length-1;i>=0;i--)if(DMG_NUMS[i].e===e){main=DMG_NUMS[i];break;}
  const half=main&&main.el.offsetWidth?main.el.offsetWidth/2:24;
  return dmgNum(e,enc.amt,null,{kind:k,prefix:'+',suffix:enc.ico?' '+enc.ico:'',col:k==='rider'?enc.col:null,dx:half+6,dy:-30,leftAnchor:true});
}
function placeDmgNum(d,now){
  const u=Math.max(0,(now-d.t0)/1000/DMG_NUM_S);
  CAM.updateMatrixWorld();const v=_dnV.copy(d.p).applyMatrix4(CAM.matrixWorldInverse);
  if(v.z>-.05){d.el.style.display='none';d.onScreen=false;return;} /* behind the eye (NDC depth is no guide this near) */
  v.applyMatrix4(CAM.projectionMatrix);
  if(Math.abs(v.x)>1.2||Math.abs(v.y)>1.2){d.el.style.display='none';d.onScreen=false;return;}
  const c=REN.domElement,r=c.getBoundingClientRect(),w=r.width||innerWidth,h=r.height||innerHeight;
  d.x=r.left+(v.x*.5+.5)*w+d.dx;d.y=r.top+(-v.y*.5+.5)*h+d.dy-u*DMG_NUM_RISE;d.onScreen=true;
  d.el.style.display='';d.el.style.left=d.x.toFixed(1)+'px';d.el.style.top=d.y.toFixed(1)+'px';
  d.el.style.opacity=String(u<.45?1:Math.max(0,1-(u-.45)/.55));
}
function tickDmgNums(){
  if(!DMG_NUMS.length)return;const now=performance.now();
  for(let i=DMG_NUMS.length-1;i>=0;i--){const d=DMG_NUMS[i];
    if((now-d.t0)/1000>=DMG_NUM_S){if(d.el.parentNode)d.el.parentNode.removeChild(d.el);DMG_NUMS.splice(i,1);continue;}
    placeDmgNum(d,now);}
}

// ── S1949 — Impact by surface (#1239 B, Michael 6 Nov 2026: "clear: a size up, lit, a 50 ms hold"; OG-127; the concept artist's
// docs/prototypes/levelup/impacts.js, its 'clear' numbers). A landed blow of yours throws off what the thing it lands on throws:
// sparks off mail and plate, splinters and a pale gouge off a shield, dust, chips and a scar off stone and bone, a few dark drops
// and a nick off cloth and flesh. A warm light lights the two of you for 80 ms (a pooled light, as every glow). The picture holds
// 50 ms on contact: the frame is not drawn again for that long, and nothing waits on it (no outcome reads it, no window). The burst
// is placed by the clock from a seeded stream, so it never depends on the frame rate. New look only. What it lands on is
// impactSurface: a raised shield's front, or a guard broken, is the shield's wood; the dressed stone and bone kinds are stone;
// a foe whose dress has a chest of armour, and a fire elemental, steel; a ghost nothing; a mimic its chest's wood; the rest
// flesh. Fists throw nothing off (they still hold).
const IMPACT_HOLD_S=.05,IMPACT_LIFE_S=.8,IMPACT_MARK_S=4,IMPACT_MAX=6;
const IMPACT_STONE=/^(Golem|Gargoyle)$/,IMPACT_BONE=/^Skeleton/,IMPACT_GHOST=/^(Wraith|Phantom)$/,IMPACT_TINT={Slime:[.3,.5,.22],'Small Slime':[.3,.5,.22]};
// S1955 — bone and fur (owed by S1949): a Skeleton's bone throws pale chips and a breath of bone dust with its scar, and no spark
// (bone strikes none); a beast in a coat (the creature kit's wolves, bears, boars, deer, foxes, hares, cats, cattle, horses) throws
// tufts of its hair, which drift as they fall, with fewer drops than bare flesh and the same nick. The coat's colour is IMPACT_COAT's.
const IMPACT_FUR=/Wolf|Hound|Faolch|Bear|Boar|Stag|Deer|Hind|Elk|Fox|Hare|Badger|Otter|Stoat|Lynx|Hollowcat|Marmot|Cow|Sheep|Goat|Ram$|Horse|Mule|Icehorn|Frostmane|Duneskimmer/;
const IMPACT_COAT=[[/Snow|Frost|Sheep|Icehorn|Glacial/,[.8,.8,.78]],[/Dire|Ash Hound|Shadows|Faolch|Blight/,[.18,.17,.17]],[/Fox|Deer|Hind|Stag|Elk|Lynx/,[.52,.3,.16]],[/Wolf/,[.44,.42,.39]]];
function impactCoat(k){for(const [re,c] of IMPACT_COAT)if(re.test(k))return c;return [.36,.27,.19];}
const IMPACT={list:[],marks:[],hold:{pending:false,until:0},n:0,last:null,tex:{}};
const _IG=new THREE.Vector3(0,-9.8,0);
function impactOn(){return window.OG_LOOK==='new';}
function impactKind(e){return e&&(e.baseType||e.baseName||e.name)||'';}
function impactSurface(e,o){
  o=o||{};const k=impactKind(e);
  if(IMPACT_GHOST.test(k)||(e&&e.isWraith))return null;
  if(o.guarded||o.guardBroke||/Mimic/.test(k))return 'wood';
  if(IMPACT_STONE.test(k))return 'stone';
  if(IMPACT_BONE.test(k))return 'bone';
  if(/Elemental/.test(k))return 'steel';
  const dr=typeof FOE_DRESS!=='undefined'&&FOE_DRESS[k];
  if(dr&&dr.kit&&dr.kit.chest)return 'steel';
  if(IMPACT_FUR.test(k))return 'fur';
  return 'flesh';
}
function impactRng(seed){let s=0;for(const ch of String(seed))s=(s*31+ch.charCodeAt(0))%2147483647;s=s||7;return ()=>(s=(s*16807)%2147483647)/2147483647;}
function impactSpray(r,axis,k){return axis.clone().add(new THREE.Vector3(r()*2-1,r()*2-1,r()*2-1).multiplyScalar(k)).normalize();}
// where a thing thrown from the point at v is after t, with air drag k (1/s) and gravity scaled by gk
function impactPos(out,v,t,k,gk){const f=k?(1-Math.exp(-k*t))/k:t;return out.copy(v).multiplyScalar(f).addScaledVector(_IG,.5*t*t*gk);}
function impactPuffTex(){if(IMPACT.tex.puff)return IMPACT.tex.puff;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return IMPACT.tex.puff=new THREE.CanvasTexture(c);}
function impactMarkTex(kind){if(IMPACT.tex[kind])return IMPACT.tex[kind];const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,64);
  if(kind==='nick'){g.addColorStop(0,'rgba(40,6,6,0)');g.addColorStop(.5,'rgba(60,8,8,.95)');g.addColorStop(1,'rgba(40,6,6,0)');}
  else{g.addColorStop(0,'rgba(255,240,215,0)');g.addColorStop(.35,'rgba(240,222,190,.9)');g.addColorStop(.6,'rgba(255,248,232,1)');g.addColorStop(1,'rgba(120,96,70,0)');}
  x.fillStyle=g;x.beginPath();x.moveTo(4,32);x.quadraticCurveTo(128,-4,252,30);x.quadraticCurveTo(128,70,4,32);x.fill();return IMPACT.tex[kind]=new THREE.CanvasTexture(c);}
// the burst's parts, each a list of throws made once at contact and placed from the clock in impactPlace
function impactSparks(B,r,n,sp,life,smear,axis,k){
  const S=[];for(let i=0;i<n;i++){const v=impactSpray(r,axis,k).multiplyScalar(sp[0]+r()*(sp[1]-sp[0]));S.push({v,L:life*(.35+r()*.65),tk:.85+r()*.3});}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(n*6),3));g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(n*6),3));
  const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));m.frustumCulled=false;
  B.g.add(m);B.sparks={m,S,smear};B.counts.sparks=n;}
function impactBits(B,r,kind,n,sp,size,axis,k,cols,drag,gk){
  const geo=kind==='chip'||kind==='bone'?new THREE.IcosahedronGeometry(1,0):kind==='drop'?new THREE.SphereGeometry(1,7,5):new THREE.BoxGeometry(1,1,1);
  const im=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({roughness:kind==='drop'?.25:kind==='tuft'?.95:.85,metalness:0}),n),c=new THREE.Color(),P=[];
  for(let i=0;i<n;i++){const v=impactSpray(r,axis,k).multiplyScalar(sp[0]+r()*(sp[1]-sp[0])),L=size[0]+r()*(size[1]-size[0]);
    P.push({v,L,a:r(),b:r(),c:r(),spin:8+r()*30,e:new THREE.Euler(r()*6,r()*6,r()*6)});im.setColorAt(i,c.setRGB(...cols[Math.floor(r()*cols.length)]));}
  im.frustumCulled=false;B.g.add(im);(B.bits=B.bits||[]).push({im,P,kind,drag,gk:gk==null?1:gk});B.counts[kind]=n;}
function impactPuffs(B,r,n,sp,r0,r1,axis,k,col,op){
  const P=[];for(let i=0;i<n;i++){const v=impactSpray(r,axis,k).multiplyScalar(sp[0]+r()*(sp[1]-sp[0]));
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:impactPuffTex(),color:new THREE.Color(...col).multiplyScalar((.85+r()*.3)*.45),transparent:true,depthWrite:false,opacity:0}));
    s.material.rotation=r()*6;B.g.add(s);P.push({s,v,sz:.6+r()*.6,o:.6+r()*.4});}
  (B.puffs=B.puffs||[]).push({P,r0,r1,op});B.counts.puffs=(B.counts.puffs||0)+n;}
// a mark left on the thing struck, laid flat along the cut, carried by its body and gone after IMPACT_MARK_S
function impactMark(B,e,kind,len,wid,n,cut){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(len,wid),new THREE.MeshStandardMaterial({map:impactMarkTex(kind),transparent:true,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-4}));
  const Z=n.clone(),X=cut.clone().addScaledVector(Z,-cut.dot(Z)).normalize(),Y=Z.clone().cross(X);m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z));
  m.position.copy(B.at).addScaledVector(Z,.004);m.userData.impactMark=kind;
  const host=e&&(e.mesh||e.g);B.scene.add(m);if(host&&host.parent){host.updateMatrixWorld(true);host.attach(m);}
  IMPACT.marks.push({m,t0:B.t0,kind});B.counts.mark=kind;
  while(IMPACT.marks.length>IMPACT_MAX*2)impactDropMark(IMPACT.marks.shift());}
function impactDropMark(k){if(k.m.parent)k.m.parent.remove(k.m);k.m.geometry.dispose();k.m.material.dispose();}
function impactFlash(B,I,core,col){
  if(I){const l=new THREE.PointLight(new THREE.Color(...(col||[1,.72,.4])),I,4,1.6);l.position.copy(B.n).multiplyScalar(.08);B.g.add(l);B.light={l,I};}
  if(core){const m=new THREE.Mesh(new THREE.SphereGeometry(core,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,1.7,1.1),toneMapped:false,transparent:true,depthWrite:false}));B.g.add(m);B.core={m,core};}}
// what a blow of yours throws off where it lands on e: o.surface (impactSurface's), o.seed, o.side (the cut's way, ±1)
function impactAt(e,o){
  o=o||{};if(!impactOn()||!e||typeof scene==='undefined'||!scene)return null;
  const surface=o.surface!==undefined?o.surface:impactSurface(e,o);
  if(o.hold!==false)impactHold();
  if(!surface)return null;
  const host=e.mesh||e.g,base=host?host.position.y:0,top=dmgNumAnchor(e,new THREE.Vector3()).y;
  let dx=px-e.x,dz=pz-e.z;const dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;const h=hullOf(e)*.9,side=o.side||1;
  const at=new THREE.Vector3(e.x+dx*h,base+.6*Math.max(.3,top-base),e.z+dz*h),n=new THREE.Vector3(dx,.15,dz).normalize(),cut=new THREE.Vector3(-dz*side,-.25,dx*side).normalize();
  return impactSpawn(surface,{at,n,cut,seed:o.seed!=null?o.seed:(impactKind(e)+':'+(e.id||'')+':'+(++IMPACT.n)),tint:IMPACT_TINT[impactKind(e)],coat:impactCoat(impactKind(e)),e,ground:base});
}
// S1951 — a foe's blow on you (owed by S1949): what it meets throws its burst at your arm, 0.6 m out toward the foe and 0.28 m
// under your eye, so the first-person view sees it past the hands. A shield takes it in its wood, a blade or a haft in steel, and
// a heavy chest (no light or robe line) takes an unguarded blow in steel. Your own flesh throws nothing: the blow's drops are the
// foe's alone. No mark is left (there is nothing of yours in the scene to carry it). The hold is the same 50 ms.
function impactYouSurface(kind){
  if(kind==='parry'||kind==='block'){const sh=EQ.offhand;if(sh&&sh.shieldType==='shield')return 'wood';return EQ.weapon&&EQ.weapon.weaponShape!=='bow'&&EQ.weapon.weaponShape!=='crossbow'?'steel':null;}
  const ch=EQ.chest;return ch&&!ch.line?'steel':null;
}
function impactOnYou(e,kind){
  if(!impactOn()||!e||typeof scene==='undefined'||!scene)return null;
  const surface=impactYouSurface(kind);
  if(surface||kind!=='hit')impactHold();
  if(!surface)return null;
  let dx=e.x-px,dz=e.z-pz;const dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;
  const eye=jumpY+(typeof _eyeHeightCur==='number'?_eyeHeightCur:SCALE.EYE_STAND);
  const at=new THREE.Vector3(px+dx*.6,eye-.28,pz+dz*.6),n=new THREE.Vector3(dx,.15,dz).normalize(),cut=new THREE.Vector3(-dz,-.25,dx).normalize();
  return impactSpawn(surface,{at,n,cut,seed:'you:'+kind+':'+impactKind(e)+':'+(++IMPACT.n),ground:jumpY,mark:false,you:kind});
}
// S1952 — a swing that meets a wall (owed by S1949): in a gate or a dungeon, a swing of a weapon that finds no foe in reach and
// meets the rock within the row's reach (HULL_YOU + reach, along your facing) throws the stone's burst off the wall's face and
// leaves its scar on it; a door's leaf throws its wood and a gouge, a column its stone; a room's furniture nothing. The face's normal is the grid's (the cell edge the line
// crossed). The open world's solids are trees, timber and stone with nothing to say which, so they throw nothing yet; fists
// nothing anywhere, as on a foe. The hold is the same 50 ms. Nothing else changes: the swing still misses.
function impactWallAhead(reach){
  if(impactOn()&&activeZoneId==='world'&&EQ.weapon&&!isInterior())return impactWorldAhead(reach);
  if(!impactOn()||activeZoneId!=='dungeon'||!EQ.weapon||typeof dSolid!=='function')return null;
  const R=HULL_YOU+reach,eye=jumpY+(typeof _eyeHeightCur==='number'?_eyeHeightCur:SCALE.EYE_STAND),map=activeMap();
  let pc=dCellOf(px),pr=dCellOf(pz);if(dSolid(px,pz))return null;
  for(let d=.05;d<=R+1e-6;d+=.05){const x=px+fwdX*d,z=pz+fwdZ*d;if(!dSolid(x,z)){pc=dCellOf(x);pr=dCellOf(z);continue;}
    const c=dCellOf(x),r=dCellOf(z),v=map[r]?map[r][c]:0;let surface='stone',n=null;
    if(v===8)return null; /* a chasm's open air */
    if(v===4||v===5){const D=DOORS.find(o=>o.c===c&&o.r===r&&o.floor===currentFloor);
      if(!dPropHit(x,z)&&D){surface='wood';n=D.isEW?new THREE.Vector3(Math.sign(px-D.x)||1,0,0):new THREE.Vector3(0,0,Math.sign(pz-D.z)||1);}}
    else if(v!==0&&v!==9&&v!=null){if(!dColumnHit(x,z))return null;n=new THREE.Vector3(-fwdX,0,-fwdZ);} /* a room's props are of no one stuff: nothing; a column is stone */
    if(!n)n=c!==pc?new THREE.Vector3(c>pc?-1:1,0,0):r!==pr?new THREE.Vector3(0,0,r>pr?-1:1):new THREE.Vector3(-fwdX,0,-fwdZ);
    const at=new THREE.Vector3(x,eye-.3,z).addScaledVector(n,.03),side=SWING&&SWING.chain%2===0?-1:1,cut=new THREE.Vector3(-n.z*side,-.25,n.x*side).normalize();
    impactHold();
    return impactSpawn(surface,{at,n:n.clone().setY(.15),cut,seed:'wall:'+c+','+r+':'+(++IMPACT.n),ground:jumpY,wall:true});}
  return null;
}
// S1960 — the open world's solids (owed by S1952): a swing with a weapon that finds no foe and no townsperson in reach walks your
// facing out to HULL_YOU plus the row's reach, as in a gate, and the first solid it meets throws its stuff. The builders' solids carry
// no material, so impactWorldSurface reads it from the tags they do carry: a tree's id is wood; a chunk's other square solid is a rock;
// a wall, a tower house, an abbey, a cairn, a barracks, a cave's or a tunnel's rock, a door's jambs, an aqueduct, a wonder, a road's
// carving, a bridge, a road's retaining wall and a town gate's jambs are stone; a town gate's leaves and its yard timber (racks, benches, the ring's stands and
// post) are wood; a house is wood in the Mark (its longhouses are timber) and stone elsewhere (plaster, whitewash and rubble). Anything
// else (a tent, a lamp, a barrel, a camp's fire, a signpost, a wreck) throws nothing, as a gate's furniture does. A solid whose top you
// stand over (an aqueduct's channel) is passed. The face's normal is the box's own, the side the line came in by.
function impactWorldSurface(s,S){
  if(!s)return null;
  if(s.tid!=null)return 'wood';
  if(S){if(s.jamb)return 'stone';if(s.bt==='gate'||s.yard||s.ring)return 'wood';
    if(s.hid!=null){const P=impactSitePeople(S.site);return P==='markman'?'wood':'stone';}
    return s.bt==='wall'||s.bt==='barracks'?'stone':null;}
  if(s.cave||s.wdoor||s.aqueduct||s.wonder||s.carving||s.bt==='wall'||s.bt==='barracks'||s.cell!=null)return 'stone'; /* s.cell: a bridge's parapets and a road's retaining walls */
  if(s.chunk&&s.rx===s.rz)return 'stone';
  return null;
}
function impactSitePeople(t){try{const [ni,nj]=cellOf(t.x,t.z);const N=nationOf(ni,nj);return N&&N.people||'';}catch(e){return '';}}
function impactInBox(s,x,z){const dx=x-s.cx,dz=z-s.cz;if(s.c!==undefined){const lx=dx*s.c-dz*s.s,lz=dx*s.s+dz*s.c;return Math.abs(lx)<s.rx&&Math.abs(lz)<s.rz;}return Math.abs(dx)<s.rx&&Math.abs(dz)<s.rz;}
/* S3144 — the first static solid (STATIC_SOL's order) at (x,z) for feet height y, read through the world's 16 m bins (S3138's SOL_IDX, 81):
   a swing asks about 40 points and walked all 4,771 boxes at each, 113 µs a point. A bin keeps its boxes in the list's order, and a box too big
   to bin is kept apart, so when a bin's box and a big one both hold the point the earlier in the list answers, as the whole scan did. */
function impactStaticAt(x,z,y){
  const ok=s=>!(s.top!=null&&y>=s.top-STEP_UP)&&impactInBox(s,x,z);
  if(typeof solIdxBin!=='function'){for(const s of STATIC_SOL)if(ok(s))return s;return null;}
  const B=solIdxBin(x,z),G=SOL_IDX.big;let a=null,b=null;
  if(B)for(let i=0;i<B.length;i++)if(ok(B[i])){a=B[i];break;}
  for(let i=0;i<G.length;i++)if(ok(G[i])){b=G[i];break;}
  return a&&b?(STATIC_SOL.indexOf(a)<STATIC_SOL.indexOf(b)?a:b):a||b;}
/* the solid at (x,z) for a swing at feet height y: the chunks' (tagged chunk:true here, not on the record), the stamps', the towns' */
function impactWorldSolid(x,z,y){
  const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK);
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const ch=chunks.get(chunkKey(cx+dx,cz+dz));if(!ch)continue;for(const s of ch.sol)if(impactInBox(s,x,z))return {s:s.tid!=null||s.rx!==s.rz?s:Object.assign({chunk:true},s),src:s};}
  {const st=impactStaticAt(x,z,y);if(st)return {s:st,src:st};}
  for(const S of SETTLE.values()){const t=S.site,reach=S.reach||t.pad+6;if(Math.abs(x-t.x)>reach||Math.abs(z-t.z)>reach)continue;for(const s of S.sol)if(impactInBox(s,x,z))return {s,src:s,S};}
  return null;
}
function impactBoxNormal(s,x,z,fx,fz){
  const c=s.c!==undefined?s.c:1,sn=s.c!==undefined?s.s:0,dx=x-s.cx,dz=z-s.cz,lx=dx*c-dz*sn,lz=dx*sn+dz*c;
  const ux=Math.abs(lx)/Math.max(s.rx,1e-3),uz=Math.abs(lz)/Math.max(s.rz,1e-3);
  let nx=0,nz=0;if(s.tid!=null||s.chunk){const L=Math.hypot(dx,dz)||1;return new THREE.Vector3(dx/L,0,dz/L);} /* a trunk or a rock is round */
  if(ux>=uz)nx=Math.sign(lx)||1;else nz=Math.sign(lz)||1;
  const wx=nx*c+nz*sn,wz=-nx*sn+nz*c,n=new THREE.Vector3(wx,0,wz);
  if(n.x*fx+n.z*fz>0)n.multiplyScalar(-1);return n;
}
function impactWorldAhead(reach){
  if(typeof chunks==='undefined'||typeof STATIC_SOL==='undefined')return null;
  const R=HULL_YOU+reach,eye=jumpY+(typeof _eyeHeightCur==='number'?_eyeHeightCur:SCALE.EYE_STAND);
  if(impactWorldSolid(px,pz,jumpY))return null;
  for(let d=.05;d<=R+1e-6;d+=.05){const x=px+fwdX*d,z=pz+fwdZ*d,hit=impactWorldSolid(x,z,jumpY);if(!hit)continue;
    const surface=impactWorldSurface(hit.s,hit.S);if(!surface)return null;
    const n=impactBoxNormal(hit.s,x,z,fwdX,fwdZ),side=SWING&&SWING.chain%2===0?-1:1;
    const at=new THREE.Vector3(x,eye-.3,z).addScaledVector(n,.03),cut=new THREE.Vector3(-n.z*side,-.25,n.x*side).normalize();
    impactHold();
    return impactSpawn(surface,{at,n:n.clone().setY(.15),cut,seed:'world:'+Math.round(x*10)+','+Math.round(z*10)+':'+(++IMPACT.n),ground:jumpY,wall:true});}
  return null;
}
function impactSpawn(surface,o){
  const r=impactRng('impact:'+surface+':'+o.seed),g=new THREE.Group();g.position.copy(o.at);g.userData.impact=surface;
  const n=o.n.clone().normalize(),cut=o.cut.clone().normalize(),off=(a,b)=>n.clone().multiplyScalar(a).addScaledVector(cut,b).normalize();
  const B={g,surface,at:o.at.clone(),n,cut,t0:performance.now()/1000+(IMPACT.hold.pending||performance.now()<IMPACT.hold.until?IMPACT_HOLD_S:0),ground:o.ground!=null?o.ground-o.at.y:-2,scene,counts:{}};
  if(surface==='steel'){impactSparks(B,r,40,[4,9],.22,.014,off(.7,1),.75);impactFlash(B,1.8,.022);}
  else if(surface==='wood'){const fresh=[[.86,.72,.52],[.8,.64,.44],[.74,.58,.4]];impactBits(B,r,'splinter',14,[1.6,4],[.025,.065],off(1,.6),.65,[...fresh,o.tint||[.5,.14,.1]],2);
    impactPuffs(B,r,4,[.3,.9],.03,.14,off(1,.3),.8,[.72,.6,.44],.28);if(o.mark!==false)impactMark(B,o.e,'gouge',.13,.028,n,cut);impactFlash(B,.5,0,[1,.85,.6]);}
  else if(surface==='stone'){impactPuffs(B,r,10,[.6,1.6],.05,.24,off(1,.5),.9,[.66,.6,.5],.32);impactBits(B,r,'chip',8,[2,5],[.005,.014],off(1,.7),.7,[[.62,.58,.5],[.5,.47,.42],[.72,.68,.6]],2);
    impactSparks(B,r,8,[3,8],.14,.012,off(.4,1),.7);if(o.mark!==false)impactMark(B,o.e,'scar',.16,.025,n,cut);impactFlash(B,.6,0);}
  else if(surface==='bone'){impactPuffs(B,r,5,[.4,1.1],.04,.17,off(1,.5),.9,[.82,.79,.7],.26);impactBits(B,r,'bone',10,[2,4.5],[.006,.016],off(1,.7),.7,[[.88,.84,.72],[.8,.76,.64],[.92,.89,.8]],2);
    if(o.mark!==false)impactMark(B,o.e,'scar',.14,.022,n,cut);}
  else if(surface==='fur'){const coat=o.coat||[.36,.27,.19];impactBits(B,r,'tuft',10,[.8,2.2],[.015,.035],off(.8,.8),.6,[coat,coat.map(v=>v*.8),coat.map(v=>Math.min(1,v*1.15))],4,.18);
    impactBits(B,r,'drop',5,[1.2,3],[.003,.007],off(.45,1),.45,[[.24,.03,.03],[.18,.02,.02]],.8);if(o.mark!==false)impactMark(B,o.e,'nick',.09,.014,n,cut);}
  else{impactBits(B,r,'drop',9,[1.2,3],[.003,.007],off(.45,1),.45,o.tint?[o.tint]:[[.24,.03,.03],[.18,.02,.02]],.8);if(o.mark!==false)impactMark(B,o.e,'nick',.09,.014,n,cut);}
  scene.add(g);IMPACT.list.push(B);IMPACT.last={surface,counts:B.counts,t0:B.t0,you:o.you||null,wall:!!o.wall};
  while(IMPACT.list.length>IMPACT_MAX)impactDrop(IMPACT.list.shift());
  impactPlace(B,performance.now()/1000);return B;
}
const _ipA=new THREE.Vector3(),_ipB=new THREE.Vector3(),_ipM=new THREE.Matrix4(),_ipQ=new THREE.Quaternion(),_ipQ2=new THREE.Quaternion(),_ipS=new THREE.Vector3(),_ipU=new THREE.Vector3(0,1,0),_ipX=new THREE.Vector3(1,0,0),_ipD=new THREE.Vector3();
function impactPlace(B,now){
  const t=Math.max(.02,now-B.t0);
  if(B.sparks){const {m,S,smear}=B.sparks,P=m.geometry.attributes.position.array,C=m.geometry.attributes.color.array;
    S.forEach((s,i)=>{const ts=t*s.tk,j=i*6;if(ts>s.L){P.fill(0,j,j+6);C.fill(0,j,j+6);return;}
      impactPos(_ipA,s.v,Math.max(0,ts-smear),1.5,.6);impactPos(_ipB,s.v,ts,1.5,.6);const hot=1-ts/s.L;
      P[j]=_ipA.x;P[j+1]=_ipA.y;P[j+2]=_ipA.z;P[j+3]=_ipB.x;P[j+4]=_ipB.y;P[j+5]=_ipB.z;
      C[j]=1.2*hot+.5;C[j+1]=.55*hot+.18;C[j+2]=.12*hot+.02;C[j+3]=2.2*hot+.8;C[j+4]=1.6*hot+.3;C[j+5]=.7*hot+.05;});
    m.geometry.attributes.position.needsUpdate=true;m.geometry.attributes.color.needsUpdate=true;}
  (B.bits||[]).forEach(b=>{b.P.forEach((p,i)=>{impactPos(_ipA,p.v,t,b.drag,b.gk);
      if(_ipA.y<B.ground){_ipS.set(0,0,0);_ipM.compose(_ipA,_ipQ.identity(),_ipS);b.im.setMatrixAt(i,_ipM);return;} /* on the ground: gone */
      _ipD.copy(p.v).addScaledVector(_IG,t);const dir=_ipD.lengthSq()>1e-6?_ipD.normalize():_ipU,L=p.L;
      if(b.kind==='splinter'){_ipQ.setFromUnitVectors(_ipU,dir).multiply(_ipQ2.setFromAxisAngle(_ipX,t*p.spin));_ipS.set(L*(.1+p.a*.12),L,L*(.05+p.b*.05));}
      else if(b.kind==='tuft'){_ipQ.setFromUnitVectors(_ipU,dir).multiply(_ipQ2.setFromAxisAngle(_ipX,t*p.spin*.4));_ipS.set(L*(.05+p.a*.05),L,L*(.05+p.b*.05));}
      else if(b.kind==='chip'||b.kind==='bone'){_ipQ.setFromEuler(p.e);_ipS.set(L,L*(.6+p.a*.4),L*(.5+p.b*.4));}
      else{_ipQ.setFromUnitVectors(_ipU,dir);_ipS.set(L,L*(1+Math.min(3,p.v.length()*.5)),L);}
      _ipM.compose(_ipA,_ipQ,_ipS);b.im.setMatrixAt(i,_ipM);});b.im.instanceMatrix.needsUpdate=true;});
  (B.puffs||[]).forEach(f=>{const grow=1-Math.exp(-t*5),fade=t<.5?1:Math.max(0,1-(t-.5)/.3);
    f.P.forEach(p=>{impactPos(p.s.position,p.v,t,6,.05);p.s.scale.setScalar(f.r0+(f.r1-f.r0)*grow*p.sz);p.s.material.opacity=f.op*(1-grow*.55)*p.o*fade;});});
  const fl=Math.max(0,1-t/.08);
  if(B.light)B.light.l.intensity=B.light.I*fl;
  if(B.core){B.core.m.visible=fl>0;B.core.m.scale.setScalar(.5+fl*.5);B.core.m.material.opacity=fl;}
}
function impactDrop(B){if(B.light)B.light.l.intensity=0;if(B.g.parent)B.g.parent.remove(B.g);
  B.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}
// the hold: the frame that shows the contact is drawn, then none for IMPACT_HOLD_S (the loop asks impactHeld before it draws)
function impactHold(){if(!impactOn())return;if(performance.now()>=IMPACT.hold.until)IMPACT.hold.pending=true;}
function impactHeld(){const now=performance.now();if(IMPACT.hold.pending){IMPACT.hold.pending=false;IMPACT.hold.until=now+IMPACT_HOLD_S*1000;return false;}return now<IMPACT.hold.until;}
function tickImpacts(){
  if(!IMPACT.list.length&&!IMPACT.marks.length)return;const now=performance.now()/1000;
  for(let i=IMPACT.list.length-1;i>=0;i--){const B=IMPACT.list[i];if(now-B.t0>IMPACT_LIFE_S||B.scene!==scene){impactDrop(B);IMPACT.list.splice(i,1);continue;}impactPlace(B,now);}
  for(let i=IMPACT.marks.length-1;i>=0;i--){const k=IMPACT.marks[i],a=now-k.t0;
    if(a>IMPACT_MARK_S||!k.m.parent){impactDropMark(k);IMPACT.marks.splice(i,1);continue;}k.m.material.opacity=a<IMPACT_MARK_S-1?1:IMPACT_MARK_S-a;}
}

// ═══════════════════════════════════════════════════════════════════════
// Monster Overhaul Session 2 — Variants + Spawn Gating
// ═══════════════════════════════════════════════════════════════════════
// Variants are runtime overlays applied to base enemy defs at spawn time. Each variant has:
//   - stat multipliers (hp/dmg/scale/xp) and flat additions (def)
//   - color tint (RGB multiplier, clamped 0-1) for visual differentiation
//   - resist overlay merged onto the base enemy's resist map
//   - gating (minLevel + optional minDiff) and spawn chance
// Variants are tested rarest-first so a qualifying Wraith can roll Frost or Shadow before falling through to Greater.
// Name prefix ('Greater Cave Troll', 'Frost Wraith') flows through kill/damage messages AND counts as a separate
// first-kill entry — seenEnemyTypes keys on the full prefixed name.

const DIFF_ORDER = ['veryeasy','easy','normal','hard','veryhard'];
function isDifficultyAtLeast(current, min){
  return DIFF_ORDER.indexOf(current||'normal') >= DIFF_ORDER.indexOf(min);
}

const VARIANTS = {
  greater: {
    label: 'Greater',
    minLevel: 5,
    minDiff: null,
    chance: 0.10,
    eligible: null, // null = any base enemy
    hp: 1.5, dmg: 1.25, scale: 1.15, def: 1, xp: 1.5,
    tintRGB: [0.8, 0.8, 0.8], // darker
    resistOverlay: {},
  },
  frost: {
    label: 'Frost',
    minLevel: 10,
    minDiff: 'hard',
    chance: 0.20,
    eligible: ['Cave Troll','Golem','Wraith','Forest Troll'],
    hp: 1.3, dmg: 1.2, scale: 1.05, def: 2, xp: 1.75,
    tintRGB: [0.7, 0.95, 1.35], // blue shift
    resistOverlay: {uisce: 0.5, tine: 1.5},
  },
  shadow: {
    label: 'Shadow',
    minLevel: 10,
    minDiff: 'hard',
    chance: 0.20,
    eligible: ['Skeleton','Phantom','Wraith'],
    hp: 1.3, dmg: 1.2, scale: 1.0, def: 1, xp: 1.75,
    tintRGB: [1.1, 0.7, 1.35], // purple shift
    resistOverlay: {scath: 0.5, solas: 1.5},
  },
};

// S1034 — enemies by place (Michael's A on DECISION #373): a foe's health and blow grow with the danger of where it stands,
// not with your level. Each region has a tier: home's coast, Ashen, Bealach and Royale 1; Deepwood, the Foothills and Greywood 2;
// the Wastes 3; a far island's region by its biome (tundra, swamp and wasteland 3, the rest 2). A dungeon is its door's tier, and
// each floor below the first adds one, to 4. A gate's school does not change it. A tier is worth what the level curve gave at
// levels 1, 6, 11 and 16 (health ×1, 1.75, 2.5, 3; the blow as the resolver's reference blow there), and the rare variants'
// chance reads that level too. The region is read from the foe's cell and its neighbours (getCell), never the live REGIONS.
const DANGER_LV=[1,1,6,11,16];
const REGION_TIER={coastal:1,ashen:1,bealach:1,royale:1,deepwood:2,foothills:2,greywood:2,wastes:3};
const BIOME_TIER={tundra:3,swamp:3,wasteland:3};
const LEGACY_ZONE_REGION={overworld:'ashen',hearthwick:'bealach',bealach_south:'bealach',forest:'deepwood',ironhaven:'royale'};
function tierLevel(t){return DANGER_LV[Math.max(1,Math.min(4,t|0||1))];}
function regionTier(r){if(!r)return 1;if(REGION_TIER[r.id]!=null)return REGION_TIER[r.id];return BIOME_TIER[r.biome]||2;}
// the open world: the region whose field weighs most at (x,z) among the cell's and its neighbours' (the ring widens to three
// cells for an islet in open sea, as lairBiome does); none at all is home's tier 1 at home and 2 elsewhere
// the home ring (S2919, Michael's B on #2273): within 400 m of the start town, Dunmore, the open world is at most tier 1, within
// 800 m at most tier 2; past that every region is its own tier. A dungeon's door inside the ring follows it (dungeonTier reads this)
const HOME_RING=[[400,1],[800,2]];
function homeRingCap(x,z){
  if(typeof HOME_SITES==='undefined'||typeof HOME_I==='undefined'||typeof SIZE==='undefined')return 4;
  const t=HOME_SITES.find(s=>s.id==='dunmore');if(!t)return 4;
  const d=Math.hypot(x-(HOME_I*SIZE+t.x),z-(HOME_J*SIZE+t.z));
  for(const [r,cap] of HOME_RING)if(d<=r)return cap;
  return 4;
}
function worldTierAt(x,z){return Math.min(worldTierRaw(x,z),homeRingCap(x,z));}
function worldTierRaw(x,z){
  if(typeof getCell!=='function'||typeof cellOf!=='function')return 1;
  const [ci,cj]=cellOf(x,z);const regs=[];
  for(let k=1;k<=3&&!regs.length;k++)for(let i=ci-k;i<=ci+k;i++)for(let j=cj-k;j<=cj+k;j++){const c=getCell(i,j);if(c&&c.regions)regs.push(...c.regions);}
  if(!regs.length)return (typeof HOME_I!=='undefined'&&ci===HOME_I&&cj===HOME_J)?1:2;
  let best=null,bw=0,near=null,nd=1e9;
  for(const r_ of regs){const d=Math.hypot(x-r_.x,z-r_.z);const w=Math.max(0,1-d/r_.r);if(w>bw){bw=w;best=r_;}if(d/r_.r<nd){nd=d/r_.r;near=r_;}}
  return regionTier(best||near);
}
// a legacy zone: its region, as its config names it
function zoneTier(id){const Z=(typeof ZONES!=='undefined')&&ZONES[id];const reg=(Z&&Z._cfg&&Z._cfg.region)||LEGACY_ZONE_REGION[id];return REGION_TIER[reg]||1;}
// a dungeon: its door's place, plus one a floor below the first, to 4; the tutorial's crypt is 1. A cell's door is zone 'gen'
// until the world places it (S1058: it read as a legacy zone, tier 1)
function dungeonTier(portal,floor){
  if(!portal||portal.tutorial)return 1;
  const base=(portal.zone==='world'||portal.zone==='gen')?worldTierAt(portal.x,portal.z):zoneTier(portal.zone||(typeof _preDungeonZone!=='undefined'?_preDungeonZone:'overworld'));
  return Math.min(4,base+Math.max(0,(floor||1)-1));
}
// where a foe is built: the world's scene (or world coordinates) reads the region, a legacy zone's scene its zone, else where you are
function foeTier(sc,x,z){
  try{
    const W=(typeof ZONES!=='undefined')&&ZONES.world;
    if(W&&((sc&&sc===W.scene)||x>2500||z>2500))return worldTierAt(x,z);
    if(sc&&typeof ZONES!=='undefined')for(const id in ZONES){const Z=ZONES[id];if(id!=='world'&&Z&&Z.scene===sc)return zoneTier(id);}
  }catch(e){}
  return tierHere();
}
function tierHere(){
  const z=typeof activeZoneId!=='undefined'?activeZoneId:'world';
  if(z==='dungeon')return dungeonTier(typeof currentPortal!=='undefined'?currentPortal:null,typeof currentFloor!=='undefined'?currentFloor:1);
  if(z==='world')return worldTierAt(px,pz);
  return zoneTier(z);
}
// the level a foe's own extra terms read (a wraith's orb and its drain, a ship's volley): its tier's, as its health and blow (S1036)
function foeTierLevel(e){return tierLevel(e&&e.tier!=null?e.tier:tierHere());}
// S1059 — a kind's least tier (the enemies-by-place sheet): its old minLevel 1–3 is tier 1, 4–6 tier 2, 7 and up tier 3. A spawn
// table is filtered by it before the pick, in the open, in a legacy zone and in a dungeon's roster, so no foe is ever latent on
// the field (the minLevel lock, hidden until your level reached it, is gone). A site's own beasts and a quest's foes are set down
// on purpose and are not filtered, as they were never locked (S386).
function minTierOf(minLevel){const m=minLevel||1;return m>=7?3:m>=4?2:1;}
function kindAllowed(name,tier){const D=ZONE_FOE_DEF[name];return minTierOf(D&&D.minLevel)<=(tier||1);}
function enemyHpScale(tier){
  const lv=tierLevel(tier==null?tierHere():tier);
  return Math.min(3.0, 1 + (lv - 1) * 0.15);
}
// S940 — a foe's blow grows as the reference blow does (blowRef), so that with armour as a share an ordinary blow at the kit of
// the tier's level stays near BLOW_SHARE of that level's health (S1034: the tier's level, not yours).
function enemyDmgScale(tier){
  const lv=tierLevel(tier==null?tierHere():tier);
  return blowRef(lv)/blowRef(1);
}

// Pick a variant key (or null) for an enemy about to spawn. Rarest (highest minLevel) checked first.
// v56: effective spawn chance now scales with player level above the variant's minLevel. At level 15,
// Greater (minLevel 5) chance is 10% × (1 + 10×0.15) = 25%, up from 10%. Capped at 50% to preserve
// occasional "clean" encounters. This is the "variant density ramp" piece of the balance hybrid.
function pickVariant(baseName, playerLevel, difficultyKey, rnd){
  const candidates = [];
  for(const [key, v] of Object.entries(VARIANTS)){
    if(playerLevel < v.minLevel) continue;
    if(v.minDiff && !isDifficultyAtLeast(difficultyKey, v.minDiff)) continue;
    if(v.eligible && !v.eligible.includes(baseName)) continue;
    const levelOver = Math.max(0, playerLevel - v.minLevel);
    const effChance = Math.min(0.5, v.chance * (1 + levelOver * 0.15));
    candidates.push({key, v, effChance});
  }
  candidates.sort((a,b) => (b.v.minLevel||0) - (a.v.minLevel||0));
  for(const c of candidates){
    if((rnd?rnd():Math.random()) < c.effChance) return c.key;
  }
  return null;
}

// Produce a hex color with tintRGB multiplied channel-wise (clamped 0-1).
function tintHexColor(hexCol, tintRGB){
  const c = new THREE.Color(hexCol);
  c.r = Math.min(1, c.r * tintRGB[0]);
  c.g = Math.min(1, c.g * tintRGB[1]);
  c.b = Math.min(1, c.b * tintRGB[2]);
  return c.getHex();
}

// Returns a NEW def object with variant overlays applied (doesn't mutate the input).
// Also returns a displayName and xpMult to be used by the caller at spawn + kill time.
function applyVariantToDef(baseDef, baseName, variantKey){
  if(!variantKey || !VARIANTS[variantKey]) return {def: baseDef, displayName: baseName, xpMult: 1.0, variant: null};
  const v = VARIANTS[variantKey];
  const def = {...baseDef};
  if(baseDef.hp) def.hp = Math.round(baseDef.hp * v.hp);
  if(baseDef.maxHp) def.maxHp = Math.round(baseDef.maxHp * v.hp);
  if(baseDef.dmg) def.dmg = Math.round(baseDef.dmg * v.dmg);
  if(baseDef.dmgMult) def.dmgMult = baseDef.dmgMult * v.dmg;
  if(baseDef.scale) def.scale = baseDef.scale * v.scale;
  def.def = (baseDef.def || 0) + v.def;
  def.col = tintHexColor(baseDef.col, v.tintRGB);
  def.resist = {...(baseDef.resist || {}), ...v.resistOverlay};
  if(baseDef.xpVal) def.xpVal = Math.round(baseDef.xpVal * v.xp);
  return {def, displayName: `${v.label} ${baseName}`, xpMult: v.xp, variant: variantKey};
}

// Phantom/Wraith life-drain visual — 4 small purple orbs spawning at player, floating toward the drainer over ~500ms.
// Uses RAF like the Caor blast FX so it runs independent of game dt.
function spawnDrainFX(scene, fromX, fromZ, toX, toZ){
  for(let i=0; i<4; i++){
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 5, 5),
      new THREE.MeshBasicMaterial({color: 0xaa44cc, transparent: true, opacity: 0.95})
    );
    const startY = 0.8 + Math.random()*0.4;
    p.position.set(fromX + (Math.random()-0.5)*0.3, startY, fromZ + (Math.random()-0.5)*0.3);
    scene.add(p);
    const delay = i * 70;
    const startTime = performance.now() + delay;
    const DUR = 480;
    const endY = 0.9 + Math.random()*0.4;
    const tick = () => {
      const now = performance.now();
      if(now < startTime){ requestAnimationFrame(tick); return; }
      const t = (now - startTime) / DUR;
      if(t >= 1){ scene.remove(p); return; }
      p.position.x = fromX + (toX - fromX) * t;
      p.position.z = fromZ + (toZ - fromZ) * t;
      p.position.y = startY + (endY - startY) * t + Math.sin(t * Math.PI) * 0.25;
      p.material.opacity = 0.95 * (1 - t);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

// Drain tick SFX — descending whisper-like tone + subtle noise. Quiet so the per-second tick isn't fatiguing.
function sndDrain(){
  if(!AX || volLevel===0) return;
  sfxTone(380, 180, 0.38, 0.07, 'sine');
  sfxTone(220, 110, 0.42, 0.05, 'sine', -7);
  sfxNoise(0.25, 1, 1, 0.035, 700);
}

// Caor Mastery "Living Ember" — blast on impact. Fires from three places: enemy-contact in zone/dungeon hit handlers
// and wall-contact in the projectile tick. Damages all enemies within BLAST_R of the impact point.
// Visual: expanding ring (torus), impact flash (PointLight), 7 ember sparks on ballistic arcs.
// Damage uses the same roll as a single-target hit — Mastery's 1.30× magnitude is already baked in via TIER_MULT.
const CAOR_BLAST_RADIUS = 2.2;
function triggerCaorBlast(sc, cx, cy, cz, sp, tier, isZone){
  // Visual FX
  spawnCaorBlastFX(sc, cx, cy, cz);
  // Audio
  sndCaorBlast();
  // Damage — every live enemy within radius, using normal per-target damage roll
  const R2 = CAOR_BLAST_RADIUS * CAOR_BLAST_RADIUS;
  const targets = isZone ? ZE : ENEMIES;
  let hitCount = 0;
  const hitNames = [];
  targets.forEach(e=>{
    if(e.dead) return;
    if(e.disguised) return; // Mimics shielded while hidden
    if(!isZone && e.floor !== currentFloor) return;
    const d2 = (e.x-cx)*(e.x-cx) + (e.z-cz)*(e.z-cz);
    if(d2 > R2) return;
    const info = applySpellDamage(e, sp, tier);
    e.hp = Math.max(0, e.hp - info.dmg);
    e.alert = true;
    // Dungeon enemies have visible HP bars; zone enemies have them on the mesh but zone hit handler didn't update them pre-v35.
    // Match the existing hit handlers' behavior per scene.
    if(!isZone){
      e.hpFg.scale.x = e.hp/e.maxHp;
      e.hpFg.position.x = (e.hp/e.maxHp - 1)*.275;
    }
    hitNames.push(e.name);
    hitCount++;
    if(e.hp <= 0){
      const tag = dmgTag(info, e);
      if(isZone) killZoneEnemy(e, sc, tag);
      else killE(e, tag);
    }
  });
  // Summary message — singular for 1 target, count for 2+
  if(hitCount === 1){
    showMsg(`🔥 Living Ember bursts — ${hitNames[0]} caught in the blast!`, '#ff7733');
  } else if(hitCount > 1){
    showMsg(`🔥 Living Ember bursts — ${hitCount} enemies caught in the blast!`, '#ff7733');
  } else {
    // Wall-hit with no enemies nearby — still announce the detonation for feedback
    showMsg(`🔥 Living Ember bursts against the stone.`, '#ff9955');
  }
}

// Visual effect for Caor Mastery blast. Runs independently of the game tick via requestAnimationFrame;
// auto-cleans up after ~550ms. Spawned objects are added to the scene passed in (works in both dungeon and zone).
function spawnCaorBlastFX(sc, cx, cy, cz){
  // Expanding flat ring (torus rotated flat). Scales 0.3 → 2.2 (matches blast radius), fades opacity.
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.0, 0.10, 6, 24),
    new THREE.MeshBasicMaterial({color: 0xff7733, transparent:true, opacity:0.9, side:THREE.DoubleSide})
  );
  ring.rotation.x = Math.PI/2;
  ring.position.set(cx, cy, cz);
  ring.scale.setScalar(0.3);
  sc.add(ring);
  // Impact flash — bright PointLight that decays fast
  const light = new THREE.PointLight(0xff7733, 5.0, 7);
  light.position.set(cx, cy, cz);
  sc.add(light);
  // Ember sparks — 7 small orbs spawning outward with ballistic (gravity) arcs
  const sparks = [];
  for(let i=0;i<7;i++){
    const sp = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 5, 5),
      new THREE.MeshBasicMaterial({color: 0xffaa44, transparent:true, opacity:1.0})
    );
    sp.position.set(cx, cy, cz);
    const ang = Math.random() * Math.PI * 2;
    const spd = 2.5 + Math.random() * 2.0;
    sparks.push({mesh: sp, vx: Math.cos(ang)*spd, vy: 1.4 + Math.random()*1.6, vz: Math.sin(ang)*spd});
    sc.add(sp);
  }
  // Animation driver — tied to real time via RAF, independent of game dt so fps doesn't affect visual pacing
  const startTime = performance.now();
  const DUR_MS = 550;
  const tick = () => {
    const t = (performance.now() - startTime) / DUR_MS;
    if(t >= 1){
      sc.remove(ring); sc.remove(light);
      for(const s of sparks) sc.remove(s.mesh);
      return;
    }
    // Ring: expand + fade
    ring.scale.setScalar(0.3 + (CAOR_BLAST_RADIUS - 0.3) * t);
    ring.material.opacity = 0.9 * (1 - t);
    // Light: decay over first 60% of duration
    light.intensity = 5.0 * Math.max(0, 1 - t/0.6);
    // Sparks: integrate velocity + gravity, fade opacity
    const dtStep = 1/60;
    for(const s of sparks){
      s.mesh.position.x += s.vx * dtStep;
      s.mesh.position.y += s.vy * dtStep;
      s.mesh.position.z += s.vz * dtStep;
      s.vy -= 6 * dtStep; // gravity
      s.mesh.material.opacity = 1 - t;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Blast SFX — noise burst + low boom + mid sawtooth layer. Louder than a normal Caor hit to signal the AoE.
function sndCaorBlast(){
  if(!AX||volLevel===0)return;
  sfxNoise(.18, 1, 1, 0.38, 900);
  sfxTone(140, 60, .30, 0.32, 'sawtooth');
  sfxTone(250, 110, .20, 0.20, 'sawtooth', 5);
}
