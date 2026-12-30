// What every sound is called on the page of them (soundspage.js, index.html?sounds; Session 3864), in the sets a player would know. Text only: `node tools/sounds.mjs`
// reads it too, and compares each sound with the others of its set, so a set is things that ought to be about as loud as one another.
//
// A set is [the group, 0 or the session nobody has heard since, its title, its rows]. A row is a line: the sound's own name, `@` how loud the game plays it at its
// loudest (1 where nothing is said), and its plain name. (`coast:sea` is one part of a bed, `crowd:talk` a manner of voice.) A bed or a held sound (core/audio.js) is a row like any other and goes on until it is stopped; `*` before the
// name says it is a different thing from the rest of its set, and is not compared with them.
//
// The number is kept where Michael has said nothing yet of the thing that makes it. When he has heard a set, put 0 there. A new sound with no row here is named by the
// `smoke` suite and by the tool, and stands at the head of the page as itself until it has one.
/* no sound at all, by intent: a recipe that only makes something ready. Neither on the page nor measured */
export const MUTE = ['stone_near'];
export const SETS = [
/* ---- never heard ---- */
['You', 4078, 'The maul and the great axe', `
maul_tap@0.8 A maul hits the ground
maul_ground A held blow of the maul shakes the ground
axe_round A great axe swung all the way round`],
['Places', 4013, 'The Mark: the heights', `
snow_creak@0.6 Loose snow creaks under your weight
snow_whumpf The snow slope gives: the warning
snow_roar The slope comes down
snow_dig@0.6 You dig yourself out of the snow
windlass_turn@0.8 A hoist is wound up`],
['You', 3988, 'The cold', `
cold_breath@0.8 A long breath in the cold
cold_shudder@0.9 You shiver, and your teeth chatter
*cold_plunge You fall into a freezing sea
*cold_heart Your heart, as the sea kills you`],
['Magic, by gate', 3912, 'What a gate gives you to cast', `
air_blast The blast before the air stops
air_stop The air stops
air_go The wind comes back
spring_rise A spring rises
spring_sink It sinks away
water_catch An arrow taken by the standing water
spring_douse It puts out a fire
ring_rise A ring of standing stones comes up
ring_hit An arrow stops at a stone
ring_sink The stones go down again
ring_fall The stones fall outward
boulder_rise Boulders are pulled out of the ground
boulder_throw A boulder is thrown
boulder_break A boulder breaks
*air_catch@0.7 An arrow caught in still air`],
['The sea and the ship', 3973, 'Your ship, hurt', `
hull_burst@0.9 A plank breaks and the sea comes in
hull_leak@0.6 Water running in below
hull_pump@0.45 One stroke of the pump
hull_nail@0.8 A nail driven into wet oak`],
['Places', 4099, 'The Mark: the dead beacon', `
beacon_gust The wind gets up at the old beacon, and hits
beacon_chain@0.6 The basket’s chain knocks in the wind`],
['The sea and the ship', 4014, 'The whirlpool', `
*whirl@0.8 The sea going down round a rock
whirl_take The water pulls you under
whirl_cask A floating cask broken open`],
['The sea and the ship', 3851, 'The crews in the fog', `
fog_deep@0.7 A great bell far below you
fog_call@1.1 Three men call as they haul
fog_throw A rope thrown across
fog_tied The rope goes tight on your ship
fog_loosed The rope let go
fog_sigh One of the crew hurt
fog_gone One of the crew gone`],
['The sea and the ship', 3904, 'The crews in the fog: their hands', `
fog_reach One of them reaches for you
fog_grab He has hold of you
fog_wrench You pull at it
fog_loose You break free
fog_drag Your heels on the planks
fog_heave Over the rail
fog_rise One comes up out of the water
fog_hand A wet hand on the ship’s side
deep_far@1.6 Something, a long way under you`],
['The sea and the ship', 3862, 'Other ships', `
seaship_hail A sailor calls to you
seaship_hail2 Another answers
seaship_roar@0.8 The raider’s crew all shout
*seaship_bell@0.8 The trader’s bell
*seaship_pipe@0.7 The Crown ship’s pipe
*seaship_horn@0.9 The raider’s horn
*seahull Water along another ship’s side`],
['The sea and the ship', 3911, 'A raider who boards you', `
raid_iron The harpoon thrown
raid_bite It goes into your side
raid_haul@0.8 The rope hauled tight
raid_saw@0.9 A blade at the rope
raid_cut The rope parts
raid_grab@0.9 Hands on your rail
raid_hulls The two ships come together`],
['The sea and the ship', 3854, 'The island that breathes', `
isle_blow The island breathes out
isle_draw Its last breath, drawn in
isle_drain The pool drains through the floor
isle_go The island goes under
isle_shut The sea closes over it
*isle_pick@0.8 Hitting the shell
*isle_breath Its breathing (goes on)
*isle_rush Water rushing past as it sinks, and the sea on its rocks (goes on)`],
['The sea and the ship', 3838, 'The ship on the rock', `
perch_run@0.55 Water running off the deck
perch_wash@0.6 Water moving in the hold
*perch_cup@0.45 A cup falls over
*perch_flap@0.5 A torn sail flaps`],
['The sea and the ship', 3819, 'The great ice', `
ice_groan@0.75 The ice mountain groans
floe_crack@0.75 A crack runs through it
*ice_knock@0.8 Small ice knocks on your hull`],
['Magic, by gate', 3837, 'The five rings in the air', `
ring_note0 First ring lit
ring_note1 Second ring lit
ring_note2 Third ring lit
ring_note3 Fourth ring lit
ring_note4 Fifth ring lit
*ring_out@0.7 A ring goes dark again
*ring_all All five lit, and the wind gets up
*rings The rings humming (goes on)`],
['Magic, by gate', 3915, 'The old stones that give a power', `
stone_reveal_wind Wind: the stone wakes
stone_gift_wind Wind: it gives you the power
*stone_light_wind Wind: the light goes into you, at a gate
stone_reveal_water Water: the stone wakes
stone_gift_water Water: it gives you the power
*stone_light_water Water: the light goes into you, at a gate
stone_reveal_stone Stone: the stone wakes
stone_gift_stone Stone: it gives you the power
*stone_light_stone Stone: the light goes into you, at a gate
stone_reveal_fire Fire: the stone wakes
stone_gift_fire Fire: it gives you the power
*stone_light_fire Fire: the light goes into you, at a gate
stone_reveal_shadow Shadow: the stone wakes
stone_gift_shadow Shadow: it gives you the power
*stone_light_shadow Shadow: the light goes into you, at a gate
stone_reveal_light Light: the stone wakes
stone_gift_light Light: it gives you the power
*stone_light_light Light: the light goes into you, at a gate
*stone_hum The stone humming (goes on)`],
['Magic, by gate', 3913, 'The great seal of the Wind gate', `
seal_grip Both hands on the dark stone
seal_draw The dark stone dragged down
seal_palm A hand laid on the seal
seal_pull The light drawn out of it
seal_back Let go of: it goes back
seal_ease0 The seal eases under a mending hand, the lowest
seal_ease1 The second
seal_ease2 The third
seal_ease3 The fourth
seal_ease4 The fifth
seal_ease5 The sixth, the highest
seal_cry The stone cries out under a hand that takes
seal_first It is done
seal_still Every light in the hall goes out, and the wind stops
seal_gather The light comes in, and the voices
seal_hall The hall answers
seal_torn Taken: the same music, gone wrong
seal_haul Taken: the hall’s light dragged in
seal_land Taken: the land outside goes bad
seal_glimpse What you see as you touch it
seal_look He is before you again
*varek_there Varek is seen: a low chord
*varek_turns His face comes round: the same, lower
seal_free Mended: the rings go free
seal_bar A bar of dark stone falls
seal_dead Taken: the wind dies
seal_ring_out A ring goes dark and settles
seal_yours The power in your hand, mended
seal_yours_dark The power in your hand, taken
seal_gone He goes
seal_vane0 A hung ring sings, the lowest
seal_vane1 The second
seal_vane2 The third
seal_vane3 The fourth, the highest`],
['Magic, by gate', 3833, 'The great gate of water opens', `
gate_breath@0.9 The hall draws in its breath
gate_call The light is called to the gate
gate_part The two great stones slide apart
gate_open It stands open
gate_touch@0.8 You touch the light
gate_gift@0.45 It goes into you
gate_flood The water comes back
*gatehum The open gate humming (goes on)`],
['Enemies', 0, 'The Mark: bears, trolls and the ring', `
mw_creep@0.8 A bear creeping on snow
mw_snore@0.9 A troll asleep under snow
mw_heave It gets up
mw_burst It breaks through the snow
mw_dig It comes under the snow
mw_beat@0.9 Shields beaten
mw_wall Thrown on the shields
mw_stick A great axe sticks in the ice
mw_tug He pulls at it
mw_wrench It comes out of the ice
mw_catch An axe hooks a shield`],
['Enemies', 3921, 'The Warden (the dungeon boss): his wind', `
ww_draw@0.9 He draws the wind in
ww_slip He slips away from in front of you
ww_rush@1.1 He rushes across the floor
ww_up@1.1 He is thrown up into the dark
ww_fall@1.2 He comes down
ww_land@1.2 He lands, and the air goes out along the floor
ww_close@0.8 His pieces come together again`],
['Enemies', 3840, 'The thing in the ice', `
ib_prowl It goes by inside the wall
ib_crack The wall cracks
ib_breath The room shuts
ib_burst It breaks through
ib_slam Its fist comes down
ib_tug Its hand is stuck, and pulls
ib_rip Its hand comes free
ib_sweep Its arm sweeps across
ib_fall The ceiling falls
ib_loose Ice breaks loose overhead
ib_spear A spike of ice lands
ib_step Its footstep
ib_hurt@0.8 You hurt it
ib_far Far off, the end begins
ib_cry Its voice, dying
ib_scream Its scream, as it comes through the wall
ib_roar It roars
ib_draw It draws its breath, before the great bite
ib_lunge It snaps
ib_clack Its teeth meet
ib_maul It has you in its teeth
ib_shaken It shakes you
ib_gape Its mouth opens on you
ib_yelp@0.8 You strike its mouth`],
['Towns', 3737, 'The changing of the guard', `
guard_drum The drum, close by
guard_tap A tap on its rim
guard_ruff A short roll
guard_ground Eight poles set down
*guard_drum_far@0.34 The drum, far off
*guard_tap_far@0.34 The tap, far off
*guard_ruff_far@0.34 The roll, far off`],
['Towns', 3731, 'The mages’ machine under the church', `
mages_works@0.75 The machine, close by
mages_works_far@0.9 The machine, from the church above`],
/* ---- you ---- */
['You', 0, 'Your steps', `
step_bare@0.7 Barefoot, on stone or boards
step_grass@0.7 On grass
step_dirt@0.7 On dirt
step_stone@0.7 On stone
step_wood@0.7 On wood
step_ash@0.7 On ash
step_water@0.6 In shallow water`],
['You', 0, 'Moving', `
jump Jump
land Land
roll Roll
hurt You are hurt
*death You die
*body_land@0.9 You hit the ground hard
*tackle You are knocked over`],
['You', 3986, 'Sliding down', `
slide_rope Down a rope (goes on)
slide_pole Down a ladder (goes on)`],
['You', 0, 'The great jump and the glide', `
charge The jump gathers (goes on)
charged It is full
leap@1.5 The great jump
still The jump fails to gather
glide The glide (goes on)
*cloak Your cloak in the wind (goes on)`],
['You', 0, 'Drinking and healing', `
potion Drink
flask_fill A drink refilled
heal You are healed
*gulp Swallowing water
*venom_pulse@0.8 Poisoned: your pulse`],
['You', 0, 'Under the water', `
dive_in@0.7 Your head goes under
plunge@0.75 You fall in from high up
vault_plunge@0.8 You fall into deep water
stroke_under@0.7 A stroke under water
gasp A great breath as you come up
breath_in@0.6 A small breath
*heart_under Your heart, short of air
*deep Being under water (goes on)`],
['You', 3920, 'Fighting in the water', `
thrust_under A thrust under water
thrust_water@1 A thrust on top of the water
thud_under A blow that lands under water
kick_under@0.9 A hard kick away
string_under@0.8 A bowstring that will not shoot
fizz_under@0.7 A spell gone out in the water
drowner_call One of the drowned coming up under you`],
['You', 0, 'The menus', `
ui_open Open
ui_close Close
ui_tick Move to the next thing
ui_page Turn a page
deny You cannot do that
*pen Writing your name`],
['You', 0, 'Your pack', `
pickup Pick something up
coin Coins
equip Put on
equip_cloth Put on cloth
equip_leather Put on leather
equip_iron@0.5 Put on iron`],
['You', 0, 'Good news', `
quest A quest moves on
levelup A new level
skillup A skill goes up`],
/* ---- blows ---- */
['Blows', 0, 'Your weapon', `
swing_light@0.25 A quick swing
swing_heavy A heavy swing
swing_fourth The fourth swing of a chain
riposte The answer after a parry
bow_draw@0.7 Bow drawn
bow_loose Bow let go
arrow An arrow goes by`],
['Blows', 0, 'A blow lands', `
hit_flesh On a body
hit_metal@0.8 On armor
hit_dull It hardly hurts them
head_hit A shot in the head
right_bone The right weapon: bone splits
right_beast The right weapon: a beast bleeds
right_wing The right weapon: a small flier is knocked away
right_magic Magic goes through what it hit
crit A hard hit
stagger They lose their footing
block Blocked
parry Parried
*arrow_stick@0.8 An arrow sticks in wood`],
['Blows', 0, 'Staff and wand', `
gather@0.7 Magic gathers
dart@0.8 A bolt leaves
dart_hit@0.6 A bolt lands
ward A spell stopped by a ward
spell_cast A spell is cast
spell_hit@1.1 A spell lands
ember_gather Fire gathers
ember_throw Fire is thrown`],
/* ---- enemies ---- */
['Enemies', 0, 'Wolves', `
wolf_growl Growl
wolf_bark Bite
wolf_yelp Yelp`],
['Enemies', 0, 'Boar', `
boar_grunt Grunt
boar_squeal Charge, or death`],
['Enemies', 0, 'Bear', `
bear_roar@0.7 Roar
bear_growl Growl
bear_huff Huff
bear_snap Bite
bear_groan It dies
pounce_land It lands on you
maul It mauls you`],
['Enemies', 0, 'The stalker', `
stalker_rattle Its quills rattle
stalker_hiss Hiss
stalker_shriek Shriek`],
['Enemies', 0, 'The mimic (a chest that bites)', `
mimic_creak Creak
mimic_snap Bite
mimic_shriek Shriek
mimic_lash@0.9 Its tongue
mimic_spit It spits you out`],
['Enemies', 0, 'Spiders', `
spider_scuttle Many legs
spider_hiss Hiss
spider_bite Bite
web_spit It throws a web
silk_creak@0.8 The web strains
*spider_tick@0.9 One leg
*nest_rustle@0.9 The nest rustles
*nest_creak@0.8 Something hanging turns`],
['Enemies', 0, 'The dead', `
undead_groan Groan
shield_turn A blow slides off the shield
bones_fall One falls to bones
bones_rattle The bones stir
bones_rise It gets up again
ash_fall A burnt one falls to ash
ash_rise It rises out of the ash
*ash_stir The ash stirs
wraith_wail The wraith wails
wraith_sigh The wraith dies`],
['Enemies', 0, 'Outlaws and soldiers', `
bellow The chief bellows
*horn The band’s horn
*body_slam A body is thrown down`],
['Enemies', 0, 'The Warden (the dungeon boss)', `
boss_roar Roar
boss_breath A breath before a chain of blows
boss_slam@1.2 His great blow
boss_step@1.1 His step`],
['Enemies', 0, 'The being of light', `
sn_wake It wakes
sn_gather Light gathers
sn_brand@0.8 A mark on the ground
sn_flare@0.5 The mark burns
sn_blink@0.9 It vanishes and comes back
sn_beam Its beam
sn_die It dies`],
['Enemies', 0, 'The gargoyle', `
gg_wake@0.6 It wakes
gg_shriek Shriek
gg_wing Wings
gg_stone It turns to stone
gg_die It dies`],
['Enemies', 0, 'The fire creature', `
fe_wake It wakes
fe_whoosh@0.8 It sweeps
fe_burst It bursts
fe_gutter It burns low
fe_die It dies`],
['Enemies', 0, 'The water horse (ice)', `
ic_wake It wakes
ic_rise It rises out of its pool
ic_creak A joint creaks
ic_hoof A hoof
ic_gather@0.8 It gathers
ic_crack You crack it
ic_break A piece breaks off
ic_shatter@1.2 It all shatters
ic_sing@0.9 It calls the pieces back
ic_throw It throws ice
ic_spike@0.9 Spikes come up
ic_slam It slams down
ic_burst It bursts out
ic_freeze@0.8 The floor freezes
ic_die It dies`],
['Enemies', 0, 'The stone giant', `
giant_wake It wakes
giant_step@0.9 Its step
giant_slam Its fist lands
giant_lift It lifts its arm
giant_drag Stone dragged
giant_hum Its light gathers
giant_open Its stones open
giant_crack A stone cracks
giant_light You hit the light inside
giant_burst It bursts apart
giant_gather It comes together
giant_fall It falls`],
['Enemies', 0, 'The Faolchú (the great wolf)', `
fa_step@0.8 Its step
fa_breath Its breath
fa_growl Growl
fa_howl Howl
fa_wave It is about to leap
fa_leap It leaps
fa_land It lands
fa_gape Its jaws open
fa_snap Bite
fa_joints Its arms bend
fa_rake Claws
fa_slam Both arms come down
fa_grab It catches you
fa_tear Its hide tears
fa_birth A smaller wolf comes out
fa_yelp@0.8 The small wolf’s yelp
fa_draw Fire gathers
fa_spit@0.8 It spits fire
fa_burst@0.9 The fire lands
fa_spent It is worn out
fa_unmake It dies`],
['Enemies', 0, 'The Sky Leviathan', `
lv_song It wakes
lv_far Far down the hall
lv_moan Moan
lv_draw It is about to dive
lv_dive It dives
lv_pass It goes by you
lv_coil Its tail draws back
lv_lash Its tail strikes
lv_fill Its sails fill
lv_gust The wind it throws
lv_empty It breathes out, before it draws you in
lv_inhale It draws you in
lv_rail A length of the railing torn away
lv_stone A length of the railing shifts, and holds
um_wind It comes apart
um_iron The Warden’s armour comes apart
um_water The ice horse comes apart
lv_web You hit a sail
lv_tear A sail tears
lv_wince Hurt
lv_pain Badly hurt
lv_lurch It drops and catches itself
lv_crash It crashes down
lv_slide It slides
lv_growl Growl on the ground
lv_bite Bite
lv_heave It rolls on you
lv_heart You hit its heart
lv_rise It gets up
lv_wrath It is angry
lv_end It dies
*lv_rumble Its rumble as it comes (goes on)`],
['Enemies', 0, 'The crab in the wreck', `
wk_wake It wakes
wk_step Its step
wk_plash Its step in water
wk_suck A foot out of wet sand
wk_slam A claw slams down
wk_groan The ship groans
wk_creak The ship creaks
wk_roar Roar
wk_clack A click of its claws
wk_drag It drags itself
wk_lift It lifts a claw
wk_open A claw opens
wk_shoot A claw shoots out
wk_down A claw on its way down
wk_sweep It sweeps
wk_shut A claw shuts
wk_bite It has you
wk_haul It hauls you in
wk_mast It swings the mast
wk_rush It rushes
wk_gulp It fills with water
wk_jet A jet of water
wk_leap It leaps
wk_fall It falls
wk_crash It crashes down
wk_heave It heaves up
wk_snapleg A leg or a claw breaks
wk_crack@0.8 You hit a leg
wk_knock You hit the shell
wk_plank You hit the planks
wk_soft You hit the soft part
wk_deep Your blade goes into its soft body
wk_bunch Its back plates rattle
wk_slap Its hind body lashes out
wk_hooks Its hooked legs lift
wk_raking Its hooked legs rake
wk_rear A leg rears up
wk_kick A leg kicks down
wk_mend It pulls planks over itself
wk_end It dies`],
['Enemies', 0, 'What lives in the drowned dungeon', `
vault_pale@0.8 Something huge moves under the water
vault_pale_go@0.5 It goes
vault_pale_up It breaks the surface
vault_strike It strikes`],
/* ---- magic ---- */
['Magic, by gate', 0, 'Wind: gusts, and the small spirits', `
gust A gust
gust_big@1.3 A great gust
wi_wake Spirit: it wakes
wi_gather Spirit: it gathers
wi_gust Spirit: it blows
wi_draw Spirit: it pulls you in
wi_spin Spirit: it spins you
wi_toss Spirit: it throws you
wi_spent Spirit: worn out
wi_hurt Spirit: hurt
wi_burst Spirit: gone
*lift Rising air (goes on)`],
['Magic, by gate', 0, 'Fire: your power, and its spirit', `
flame_lash A lash of flame
ws_fire Spirit: its voice
ws_swell Spirit: it swells
ws_snuff Spirit: it goes out
ws_boom Spirit: it bursts`],
['Magic, by gate', 0, 'Water and ice: your power, and its spirit', `
ice_crack@0.6 Ice under you cracks
skate_push@0.9 A push of the skates
ice_form Water turns to ice
ice_break@1.2 Ice breaks
spear_go The water dash
spear_end@0.6 The dash ends
ws_water Spirit: its voice
ws_well Spirit: it gathers
ws_wave Spirit: it throws a wave
ws_plop@0.9 Spirit: hurt
*skate Skating (goes on)
*spear The water dash (goes on)`],
['Magic, by gate', 0, 'Stone: your power, and its spirit', `
rock_rise@1.3 Rock rises
rock_hit@1.2 Rock hits
*rock_step@0.75 A step with rock on your arms
ws_stone Spirit: its voice
ws_grind Spirit: it grinds
ws_clack Spirit: hit
ws_sling@0.8 Spirit: it throws`],
['Magic, by gate', 0, 'Shadow: your power, and its spirit', `
shade You vanish
shade_swing@0.8 Your shadow strikes
ws_shadow Spirit: its voice
ws_breath Spirit: it breathes in
ws_close Spirit: it closes round you
ws_shy Spirit: it backs away from light`],
['Magic, by gate', 0, 'Light: its spirit', `
ws_light Its voice
ws_draw It draws in
ws_flash It flashes
ws_call It calls
ws_end Any of the spirits comes apart`],
['Magic, by gate', 0, 'The gates themselves', `
*gate_note The great gate stirs, over the whole valley
gate_hum A gate hums
sigil_seal You seal it
sigil_tear You tear it open`],
['Magic, by gate', 0, 'The wayshrines (where you rest)', `
shrine_hum The shrine hums
shrine_chime@0.6 It chimes`],
/* ---- doors ---- */
['Doors, chests and machines', 0, 'Chests and locks', `
chest A chest opens
lock_open The lock opens
lock_snap Your pick breaks
*lock_bind The pick catches`],
['Doors, chests and machines', 0, 'Doors', `
door A door
bridge The bridge comes down
crypt_grille The crypt’s iron gate
crypt_slab The crypt’s stone slab
door_give The burnt house’s door grinds
door_down It breaks open
door_knock Three knocks on stone
bar_drawn A bar lifted off
stone_door A stone door
stone_push Pushing a great door
gate_clank@0.95 The Lake Gate’s chain
vault_bar A bar in the drowned dungeon`],
['Doors, chests and machines', 0, 'The burnt crypt’s fires', `
torch_light A torch lit
torch_gutter A torch burns low
torch_out A torch goes out
hearth_catch@0.85 The hearth begins to catch
hearth_take The hearth burns
hearth_out The hearth goes out
burned_settle@0.9 A burnt house settles`],
['Doors, chests and machines', 0, 'The drowned dungeon', `
vault_door_go@1.5 The flood door starts to turn
vault_door_groan@1.5 It groans round
vault_door_home@1.5 It shuts
vault_door_off@1.2 It comes off its seat
vault_wheel The wheel
vault_valve The valve
vault_bell@0.8 The bell
vault_bell_great The great bell
vault_dull A hand on the bell
*vault_run@0.9 Water in the passage
*vault_gulp The last of the water drains
*vault_drip@0.5 A drip
*tide The water rising or falling (goes on)
*fallwater The falls inside (goes on)
*bellhum The bells humming (goes on)`],
['Doors, chests and machines', 0, 'The fountain and its stone', `
ftn_wheel The wheel under it
ftn_rush@0.9 Water rushes
ftn_knock@0.8 A pipe knocks
ftn_groan@0.8 The stone groans
ftn_heave@1.05 It heaves up
ftn_slam@1.8 It drops back
ftn_run@1.1 The water runs again
*ftn_drip@0.8 Drips
*ftn_spoon@0.9 A spoon on stone`],
['Doors, chests and machines', 0, 'The quarry tunnel', `
qt_wheel The wheel
qt_plunge@0.5 Something falls in
qt_drain The water drains
qt_flood The water comes back
qt_taken It takes you`],
['Doors, chests and machines', 4015, 'The iron mine', `
mm_knock Three knocks in the rock: a stone is coming
mm_fall The stone comes down
mm_wind The weight is wound up
mm_strike The weight lands, and the green stone rings
mm_flake@0.5 A flake struck off
*mm_pick@0.8 A miner’s hammer
mm_shatter@0.9 A shard breaks under the hammer
mm_cage The cage going down
*mm_cage_down The cage lands
mm_bar@0.8 The bar lifted off the hole they shut
mm_bar_down The bar falls into its hook
mm_leaf@0.9 The leaf of planks swings
mm_push@0.9 Something leans on it from behind
mm_nails@0.8 A hand drawn down the planks`],
['Doors, chests and machines', 0, 'The ice cave in the cliff', `
ice_breath@0.95 A cold breath
ice_scrape@0.9 Sliding
ice_stone The stone in the ice
ice_wind@0.7 The wind there
*ice_drip@0.7 A drip`],
/* ---- sea ---- */
['The sea and the ship', 0, 'Your ship', `
ship_creak@0.65 Timber creaks
ship_canvas@0.8 The sail fills
ship_furl@0.8 The sail is taken in
ship_wheel@0.7 The wheel
ship_ground@0.5 She touches sand
ship_rock She hits a rock
ship_slap@0.3 A wave on her bow
*hull Water along her side (goes on)`],
['The sea and the ship', 0, 'The lighthouse', `
light_catch The lamp takes fire
light_turn@0.9 It begins to turn`],
['The sea and the ship', 0, 'The ships in the fog', `
fog_lap Water between two hulls
fog_rope A rope takes the weight
fog_knock@0.7 One hull touches another
fog_crack@0.9 A plank gives
fog_lamp@0.8 A lamp lit
fog_bell@0.75 The ship’s bell`],
['The sea and the ship', 0, 'The drowned town', `
town_bell Its bell
town_answer The bell that answers
*town_rope@0.9 The bell’s rope`],
['The sea and the ship', 0, 'A harbor', `
rope_creak@0.7 A rope creaks
timber_groan@1.1 A timber groans
halyard@0.8 Ropes tap on a mast`],
/* ---- towns ---- */
['Towns', 0, 'Ashenmoor', `
bell The bell
anvil@0.25 The smith’s hammer`],
['Towns', 0, 'Ironhaven: bells and hammers', `
iron_bell@0.8 The hour
iron_bell_dusk@0.45 The bell at dusk
iron_hammer@0.5 The great hammer
iron_hammer_far@0.9 The same, from across the city
iron_anvil@0.82 A smith
smith_blow@0.9 The smithy, close by
grind_stone@0.75 The grindstone
iron_bellows@1.3 The bellows
works_beat@0.92 The great works through a wall
works_chain@0.9 Its chain
*iron_pawl@1.3 A crane
*iron_tub@0.35 An ore cart
*iron_tip@0.95 Its load tipped out
*drill_call@0.8 A drill sergeant
*drill_clash@0.45 Wooden swords`],
['Towns', 0, 'Ironhaven: the great furnace', `
furnace_hammer The hammer
furnace_blast The blast
furnace_pour The pour
furnace_quench Hot iron in water
*hot_foot@0.5 You step on hot iron
*hot_near@0.6 Hot iron spits`],
['Towns', 0, 'People indoors', `
cup_down@0.37 A cup set down
cups_meet@0.37 Cups knocked together
spoon_plate@0.37 A spoon on a plate
bench_scrape@0.3 A bench
page_over@0.45 A page turned
dice_roll@0.37 Dice`],
['Towns', 0, 'People talking (each goes on until you stop it)', `
crowd:talk Eight people talking
crowd:merry A merry room
crowd:whisper Whispering
crowd:prayer Praying
crowd:shout Men shouting over hammers
*crowd:hum Somebody humming
*crowd:dirge Somebody humming on the Mark, low
*crowd:snore Somebody asleep`],
['Towns', 0, 'Coeur de Vie', `
*coast_bell The great church’s bell
*coast_bell_far The same, far off
court_clap Clapping in the square
court_cheer A cheer
court_child@0.8 A child
court_bowl@0.8 A bowling game
court_pan@0.5 A pan on the fire
court_dog@0.8 A happy dog
court_jig0 The pipe and drum, first part
court_jig1 Second part
court_jig2 Third part
court_jig3 Last part`],
/* ---- weather and the open air ---- */
['Weather and the open air', 3870, 'Things on the roads', `
road_whirr@2.8 A little windmill starts to spin
road_chime_0@0.6 The first windmill’s note
road_chime_1@0.6 The second windmill’s note
road_chime_2@0.6 The third windmill’s note
road_chime_3@0.6 The fourth windmill’s note
road_chime_4@0.6 The fifth windmill’s note
road_chime_5@0.6 The sixth windmill’s note
road_chime_6@0.6 The seventh windmill’s note
road_chime_7@0.6 The eighth windmill’s note
road_stick@0.8 A stick on a stick
road_clonk@0.8 A stick on a bucket
road_bell_0@0.8 The first bell on the cord
road_bell_1@0.8 The second bell on the cord
road_bell_2@0.8 The third bell on the cord
road_bell_3@0.8 The fourth bell on the cord
road_bell_4@0.8 The fifth bell on the cord
road_salt@0.8 Salt kicked aside
road_snail@0.6 The great snail
road_glass@0.35 Bottles touching
road_chalk@0.7 Chalk on a slate
road_owl@1 A wing going over
road_bread@0.7 A loaf broken
*road_bearers The four who carry somebody, humming`],
['Weather and the open air', 0, 'The open air (each goes on until you stop it)', `
wind Wind
birds Birds
rain Rain
roof:thatch Rain on thatch
roof:slate Rain on slate
roof:canvas Rain on canvas
roof:wood Rain on boards
roof:stone Rain on stone
night Night
river A river
falls A waterfall`],
['Weather and the open air', 0, 'Places (each goes on until you stop it)', `
camp A camp
fire A fire
cave A cave
rock Deep in a cave
tomb Inside a tomb
gate Inside the Old Gate
gale The Old Gate’s great wind
furnace The Furnace House
embers The burnt crypt
shutwind Wind behind a shut door`],
['Weather and the open air', 0, 'Heard in the cities (each goes on until you stop it)', `
coast:sea Coeur de Vie: the sea
coast:lap Coeur de Vie: small water at the quay
coast:rig Coeur de Vie: masts and ropes
coast:fount Coeur de Vie: a fountain
coast:roar Coeur de Vie: the great falls
coast:down Coeur de Vie: wind on the open hill
coast:murmur Coeur de Vie: people, far off
iron:forge Ironhaven: the furnace from outside
iron:lap Ironhaven: the lake at the quay
iron:flame Ironhaven: the beacon
iron:high Ironhaven: wind on the wall`],
/* ---- animals ---- */
['Animals', 0, 'On the farm', `
ewe_bleat@0.6 A ewe
ram_bleat@0.6 A ram
lamb_bleat@0.6 A lamb
cow_low@0.7 A cow
calf_low@0.7 A calf
goat_bleat A goat
hen_cluck@0.4 A hen
hen_squawk@0.6 A hen in a fright
cock_crow@0.9 The cock at dawn`],
['Animals', 0, 'Your horse', `
hoof_grass@0.85 On grass
hoof_dirt@0.85 On dirt
hoof_stone@0.85 On stone
hoof_wood@0.85 On wood
hoof_water@0.9 In water
*horse_snort Snort
*horse_whinny@0.8 Whinny
*ride_whistle@0.8 You whistle for it`],
['Animals', 0, 'The giant hare', `
hare_grass@0.8 On grass
hare_dirt@0.8 On dirt
hare_stone@0.8 On stone
hare_wood@0.8 On wood
hare_land It lands
hare_jink@0.8 It turns sharply
hare_thump It thumps the ground`],
['Towns', 4045, 'The Mark: the snowy city and its ice', `
mark:snow Wind over snow
mark:brash Broken ice in the strait
mark:fall The river falling, under the arches
mark:lap Small water at the quay
mark:rig Frozen ropes
mark:work The iron street’s bellows
*mark_horn@0.5 The great horn, near
*mark_horn_far@0.3 The great horn, far off
mark_ice_far@0.25 Ice cracks, a long way off
mark_ice_crack@0.2 Ice cracks beside you
mark_ice_groan@0.3 Ice settles
mark_rope@0.7 A frozen rope knocks
mark_snowfall@0.3 Snow slides off a roof`],
['Towns', 4050, 'The Mark: inside, and the hall of the gate of stone', `
markin:vast The gate’s hall: a very large still air
markin:bear Stone that holds up a mountain
markin:chain The three great chains
markin:timber A log house in the cold
markin:hull In a ship turned over
markin:draught The keep’s great chimney
markin:spring The hot spring in the baths
markin:drop Wind up between the floor’s boards
mi_chain@0.3 A great chain settles
mi_strain@0.2 Stone that carries too much
mi_grit@0.5 Grit falls from high up
mi_gust@0.2 A gust under the floor
mi_drip@0.3 A drip into a pool
mi_timber@0.3 A log ticks in the cold`],
['Animals', 0, 'Birds and small animals', `
lark A lark
coast_lark A lark over the Coast
swallow@0.8 A swallow
dipper@0.8 A small bird by the falls
burned_bird A robin
gull@0.9 A gull
crow_caw A crow
raven_croak A raven
pigeon_coo@0.7 A pigeon
pigeon_clap Pigeons fly up
heron_cry A heron
woodpecker A woodpecker
squirrel_chit@0.8 A squirrel
deer_bleat@0.5 A deer`],
];
/* the order of the groups on the page */
export const GROUPS = ['You', 'Blows', 'Enemies', 'Magic, by gate', 'Doors, chests and machines', 'The sea and the ship', 'Towns', 'Weather and the open air', 'Animals'];

/* the sets as things: [{ group, since, title, rows: [{ name, vol, label, odd }] }] */
export function sets() {
  return SETS.map(([group, since, title, text]) => ({ group, since, title, rows: text.trim().split('\n').map((l) => { const [, odd, name, vol, label] = l.match(/^(\*?)([\w:]+)(?:@([\d.]+))? (.+)$/); return { name, label, odd: !!odd, vol: vol ? +vol : 1 }; }) }));
}
