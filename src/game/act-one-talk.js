// What is said in the first act's joined half (Session 3700): Aldwyn, Captain Brynn, and Edna and Brother Oswin in the burned village.
// EVERY WORD IS MICHAEL'S, from docs/quest_writing.md and the old game's own text (`legacy-final`, js/20-quests.js and 22-dialogue.js),
// set here as it stood but for the cuts listed in docs/story/act-one-spine.md. Never add a line: where he has none, nobody speaks
// (`mute`, world/act-one-people.js). A label with no words of its own is a quest's name or a topic of his.
// While a thing is still to be done its giver says the brief again; when all is done, the last of what he wrote for them.
import { S, count, flag } from './state.js';
import { stage } from './quests.js';
import { SPINE, Steps, acting, has, saw } from './act-one.js';

const W = {
  q3a: 'Sigil markings on the deep walls. Yes. I know them. I’ve been trying to get someone to corroborate what I found for two years — and Edna saw them too? That changes things. Those marks aren’t decorative, traveler. They’re binding inscriptions — holding whatever is inside those dungeons in place. And they’re failing.',
  q3b: 'Degrading. Weakening. The oldest examples are in the Crypt of Embers. If what’s down there matches what I’ve been calculating, Ironhaven has one season before the containment breaks entirely. Go to the Crypt. Reach the lower floor. Tell me what state the sigils are in — intact, damaged, or gone. I need to know before I take this to Lord Caldric.',
  q3c: 'Sitting on unverifiable speculation, yes. Now it’s not speculation. Go to the Crypt of Embers. Come back and tell me the state of the sigils. That’s the work.',
  q4: 'You’ll want the details I wasn’t ready to give you a moment ago. The sigils at the Crypt of Embers are the oldest binding stones in the region. If that site is degrading at the rate I calculate, it fails first — and whatever the original builders locked inside gets out. Find the sigils. Memorise what you see. Touch nothing.',
  q4a: 'Good. Travel well — and if something down there moves that shouldn’t, don’t fight it. Retreat and come back.',
  q4b: 'Patterns. Unbroken inscriptions form a closed ring — each sigil flows into the next. If any are cracked, chipped, overwritten, or simply absent, that’s what I need to know. Missing ones worst of all.',
  q4c: 'Then we have a much larger problem than broken stone. Don’t confirm what isn’t yours to confirm. Look at the marks. Come back.',
  q4r: 'You saw them. Broken — I expected that. But the overwrites you describe are recent. Months, not centuries. Someone is down there working.',
  q4ra: 'On making the bindings fail faster. Which is — to be direct — a catastrophic piece of information. I need to bring this to Lord Caldric tonight. Speak with Captain Brynn at the gatehouse. She’ll have orders for you by morning.',
  q4rb: 'That is the question. I do not have a good answer yet — and I will not guess at one aloud. What I need from you now is the next step. Go to Captain Brynn at the gatehouse. Lord Caldric will be briefed before morning.',
  q5: 'Aldwyn’s report reached Lord Caldric an hour after you did. Here’s the order, and it’s direct from him: the Vault of the Tide is the least mapped and the most active of the three active sites. Reach the lower floor. Clear eight targets — we need the deeper population thinned enough that Caldric can send a survey team in behind you. Standard rules: clear, don’t chase. Come back.',
  q5a: 'Good. Speed matters — Lord Caldric wants the survey team in before the week is out.',
  q5b: 'No. But it’s what we have. You’re also what we have. Go.',
  q5c: 'Because that’s the number at which the floor stays cleared long enough for the surveyors to work. Aldwyn’s count, not mine. I trust it.',
  q5r: 'Clean work. The survey team deploys tomorrow. Here — this belonged to one of Caldric’s sworn men, who no longer needs it. It’ll serve you better than it served him.',
  q5ra: 'Aldwyn wants to see you. He’s been pulling together everything we’ve learned — something about how the three sites connect. He’ll brief you himself. Don’t keep him waiting.',
  q5rb: 'Thank Aldwyn. He is the reason I am giving you a house instead of a contract. I prefer contracts. He persuaded me you respond better to trust. We will see if he is right. Go. Brynn will not detain you on your way out.',
  q6: 'I’ve pieced it together. The sigils in the three sites — Shadows, Embers, Tide — aren’t separate systems. They’re fragments of one binding inscription, split between three anchor points and reinforcing each other. Weaken one, you weaken them all. Someone has been doing exactly that, deliberately, for a long time. I need you to clear twenty more targets from any Ironhaven dungeon — we need the pressure dropped while I put the next move together. Come back when it’s done. What I show you afterwards will change the shape of this.',
  q6a: 'Good. And — be careful. You’re not just clearing dungeons now. You’re being watched by whoever is doing this, whether we’ve seen them or not.',
  q6b: 'I have a working theory. I’ll tell you when you return. Not here, not before. Twenty targets first.',
  q6c: 'I mean what I said. Everything you’ve done so far has been Act One. When you come back, I hand you Act Two. Twenty targets first.',
  q6r: 'It’s done. Good — sit a moment. Here. Wax seal, Royal Mage corps. Don’t ask how I have it. Carry it on you from now on. One other thing, and I want you to hear it plainly. A rider came in from the South Road an hour ago. He says there’s smoke on the horizon — Ashenmoor direction, more than a hearth fire. Probably nothing. Probably a stubble burn run late. But go home first. Before anything else. Check on your people. Then come find me.',
  q6ra: 'Could be a dozen things. Rider wasn’t sure. I wouldn’t send you if I thought you could do more good here tonight. Go see. If it’s nothing, you’ve lost an evening. If it’s something — I’d rather it be you than me who walks into it first.',
  q6rb: 'For later. A name goes with it — I’ll give you the name when you come back and the smoke is explained. Until then, keep the seal pocketed and keep your mouth shut about it. That’s the whole instruction.',
  q6rc: 'I have a working theory and a name I’ve been sitting on. I’ll share it with you next time we speak. Not tonight — there’s only so much weight a night holds. Go see to your village.',
  q6rd: 'Good. Don’t ride hard — you’re tired and the road isn’t kind to tired riders. Go carefully. I’ll be here.',
  rub: 'She kept this. Thirty years. And a match on her own wall — the same mark, inverted. Look at the strokes here, and here. That’s not weathering, traveler. That’s the inversion operator I’ve only ever seen in one hand. He was in Ashenmoor. In her house. While she slept. He is faster than I estimated.',
  ruba: 'On him? No. He has been careful for two hundred years and we have a drawing. But it’s enough to change how we look. And it’s enough to change what I can give you. Come to the desk.',
  rubb: 'That’s the name he buried. The man who carries it now is called Varek — on the few occasions anyone sees him carry anything. Do not say either name to a stranger. I mean that plainly. Now — the desk.',
  desk: 'Royal Mage corps commission. Full ink, full seal. It says you act under Lord Caldric’s authority in matters of anomalous magic across the realm. Dagna will show you her back-room stock when she sees it. The carriage-masters will take you on routes that don’t exist on any public schedule. And — this matters — the academies must let you in. Whether they like it or not.',
  rest: 'Keep the commission on you. Always. It doesn’t guarantee safety — the opposite, sometimes — but it guarantees doors open. I’ve told Captain Brynn you’ll be returning. When you’re ready, Act Two begins at the gatehouse. Not today. Rest.',
  resta: 'Do. And eat. You look like you haven’t. There’s a kitchen two doors down that feeds the Herald’s office — tell them you’re on my ledger.',
  restb: 'Still at her cottage. She wouldn’t leave. I’ve sent a cart; if she wants to come to Ironhaven she can. I don’t expect her to. Some people root.',
  mark: 'Yes. The strokes are right. The order is wrong. This is the deep tongue — or it’s trying to be. The script the binding’s makers carved in. Not a hand at work here, traveler. The binding itself, misfiring.\n\nI have been waiting for one of these. Longer than I should admit.\n\nI will not translate this for you tonight. I want to be careful with it. What I can tell you is what it confirms — what is happening underground is not a strain that can be reinforced. It is a structure being unwritten, and the world is producing... transcription errors. Like this one. You killed the first I have heard of by name.\n\nNow. The rubbing.',
  e1: 'Sit, if you can. I can’t stand long, so I won’t.',
  e2: 'You came back. Good. Iron sword — clean-forged, my own hammer on it. Keep it sharp.',
  e3: 'I won’t offer tea. There isn’t any. Sit anyway.',
  ew: 'You tell me what you saw on the way in and I’ll tell you which of them were ours. Bram went out at the forge. He went out the way he was going to. Corwin got the children into a cart and drove them east — I don’t know if they made the Bealach road before nightfall. Mira and Barnaby and Tom went together up the Ironhaven road. Sera fought. I watched her fight. I didn’t see her after.',
  ew1: 'I have a guess and Aldwyn has the name. I’ll keep mine to myself tonight. What came to Ashenmoor were the kind of things that come out of the Shadows. More than I’d ever seen. They didn’t come to fight. They came to erase.',
  ew2: 'Oh, I was. I walked out of the cottage with my hip broken and sat down against the garden wall and counted the ones I could hear screaming. When I’d counted everyone I knew, I pulled myself back inside and I watched the rest through the window. My hip will mend. The counting won’t.',
  el: 'I told them to go and I told myself I’d follow. I haven’t, yet. My knees were giving before this and they’re giving more now. And I wanted to see the village once more in daylight, whatever state it was in. That’s the honest answer. Everything else is pride.',
  eg: 'Still there. Still open. The gate didn’t close — why would it? What was holding things in is what broke. If you go back through, don’t expect the same dungeon. Whatever he did to the anchors, it shows in the lower floors first. Be careful. I won’t be patching you up this time.',
  eask: 'Two things. My legs won’t carry me that far and I need to know. Go to the forge — Bram went out there, I watched him fall. Then walk to the oratory. Brother Oswin was inside when it started. The door is stone and heavy and I think he’s alive in there, but I can’t walk that far to check. See to both of them and come back to me. Then I’ll tell you what I’ve been holding.',
  eask1: 'Thank you. Bram first or Oswin first — either way. Just come back.',
  eask2: 'Something I made thirty years ago that matches something that has been carved onto my west wall. That is the whole answer. You’ll see the rest when you’ve checked on the others. Go. Please.',
  eb: 'I know. I felt it when you walked in. You don’t have to say the rest — not yet. Later.\n\nI was watching through the window when it happened. I saw enough. Thank you for going to him.',
  eb1: 'Brother Oswin. He stayed inside the oratory when it started — I heard him barring the door. The door is stone and heavy; I believe he is alive in there. I cannot walk that far. Please — go and see.',
  ebq: 'Brother Oswin. He was inside the oratory when it started — I heard the door bar drop. The door is stone and heavy; I think he’s alive in there. But I can’t walk that far to know. Please. Walk to the oratory and see what you can see.',
  ebq1: 'Thank you. Come back to me when you’ve seen him. One way or the other.',
  eo: 'Thank God. Truly. I’ve been sitting here trying not to imagine the worst of it for him. That’s one piece of news I needed and couldn’t get for myself.',
  eo1: 'Bram. He went out the south side of the forge when they came. I watched him go. I watched him fall. Please — please walk to the forge and tell me what you see. I need to know for certain.',
  eoq: 'Bram. He went out the south side of the forge when they came. I watched him go. I watched him fall. I’ve been sitting with it since the morning. Please — walk to the forge and tell me what you see. I need to hear it said out loud.',
  eoq1: 'Thank you. Be gentle with him if he is what I think he is. And come back to me after.',
  eh: 'Thank you for going. Bram — no, you don’t have to say it. I watched it from the window. Someone going to him was what I needed. I’ll grieve him. Later. Right now this is what I need you to do. Under that floorboard. No — the one next to the hearth. Yes. Bring it up. That’s the one.\n\nThirty years. I made this rubbing when I was a younger woman than you probably think, and I couldn’t read what was on the wall then and I still can’t. But last summer — last summer someone carved something on the outside of my cottage that matches this. Not the same. Mirrored. Inverted. Like someone who could read it, rewriting it.\n\nTake this to Aldwyn in Ironhaven. Tell him Edna sent it and tell him the mark on my west wall is dated — I haven’t scrubbed it. He’ll know what that means. Go carefully. And take your time getting back.',
  eh1: 'Good. And — one thing more. Aldwyn has been sitting on a name. He’ll share it with you when he sees what I’ve sent. Don’t press him for it on the road. Wait till you’re in his office with the door shut. That’s a scholar’s conversation, not a market one. Go now.',
  o1: 'You’re not one of them. I can hear that much. Thank — no. I don’t deserve to say that today.',
  o2: 'Come in, if you’re coming. The door held. It’s the one thing that did.',
  o3: 'You should sit. I won’t get up. I’m sorry. I’ve been trying to and I can’t.',
  ow: 'Someone pounded on the door. I know who — I recognized the voice. One of the Glenn children, the middle one. I didn’t open it. I heard her for a while and then I didn’t. That was perhaps an hour in. I stopped counting after that. There were other voices. I didn’t know all of them.',
  ow1: 'I know. I know that. I am a grown man who did not open a door when a child was dying behind it, and I know with my whole intellect that opening the door would have meant both of us dying in the next minute. I know that. It does not help.',
  ow2: 'It does. Someone needs to remember the names and someone needs to say the last words over what can be found. I will do both of those things. Tomorrow. Today I cannot.',
  of: 'I am not a fighting man. I haven’t been since I was seventeen and I went to the capital and saw what a fighting man actually was, and came home and asked the old priest here to teach me something else. I would have died in the first minute. I would have saved no one. All of that is true. All of that can be true and the shame can still be the shape it is.',
  of1: 'I know. I’ll get to knowing it. Give me time.',
  os: 'I’ll walk to Ironhaven when my legs work. Not tonight. There’s work here first — the people I can find, I will say the words over. I don’t want company for it. It isn’t a brave thing I’m doing. It’s the only thing I know how to do, and it still has to be done.',
  og: 'I’ve been writing about those sigils for eleven years and I have never been so afraid of them as I have been this afternoon. Whatever he did, it wasn’t a binding being strained. It was a binding being edited. That is a different kind of harm. Tell Aldwyn I said so. He’ll understand what I mean.',
  oe: 'Edna. Edna is alive then. I didn’t know — I heard her cry out near the end and then nothing, and I thought — tell her I’m sorry I wasn’t the one who went out. Tell her that. And tell her I’m alive, and I will come see her when I can walk that far.',
  oe1: 'She knows me. She knows what I am. She’s a better judge of men than the men she judges.',
  oc: 'I’m alive. That’s as much as I can honestly claim today.\n\nEdna — have you seen Edna? I haven’t heard anything from her cottage. I’ve been sitting here imagining and unable to walk that far to know.',
  oc1: 'Thank you. Tell her I’m alive. Tell her I will come to her when I can walk the distance. And tell her I’m sorry I wasn’t the one who went out.',
  aldwyn: () => `Welcome to Ironhaven, ${S.c.name || 'Wanderer'}. Aldwyn — the Royal Herald, in such capacity as the Reach still has need of one. Do come in. There’s tea, of a sort.`,
  brynn: () => `Brynn. Captain of the Gatehouse. I’ll log the name, ${S.c.name || 'Wanderer'}. If it turns out to be the wrong one, that’s information too.`,
  bag: 'Wait. What’s that in your bag? — Set it on the desk before the rubbing. Carefully. The bone is fresher than it looks.',
};
const bye = ['Farewell.', null], at = (k) => stage(SPINE[k]);
/* an answer that ends the talk, and one that goes back to what else may be asked */
const leaf = (text, on) => [text, [bye], on], back = (text, opts) => [text, opts];

const crypt = [['I’ll report back with what I see.', 'q4a', null, Steps.toCrypt], ['What exactly am I looking for?', 'q4b', null, Steps.toCrypt], ['And if the builders are still around?', 'q4c', null, Steps.toCrypt]];
const vault = [['Understood. Eight on the lower floor.', 'q5a', null, Steps.toVault], ['Is a survey team going to be enough?', 'q5b', null, Steps.toVault], ['Why eight?', 'q5c', null, Steps.toVault]];
const twenty = [['Twenty targets. I’ll handle it.', 'q6a', null, Steps.toTwenty], ['Who is the ‘someone’ doing this?', 'q6b', null, Steps.toTwenty], ['What do you mean, ‘change the shape of this’?', 'q6c', null, Steps.toTwenty]];
const smoke = [['Smoke. From Ashenmoor.', 'q6ra'], ['What’s the seal for?', 'q6rb'], ['And the person behind all this?', 'q6rc'], ['I’ll head home.', 'q6rd']];
const rest = [['I’ll rest, then.', 'resta'], ['Where’s Edna now?', 'restb']];
export const TALKS = {
  aldwyn: { root: () => (at('home') >= 100 ? 'rest' : at('home') === 50 ? (count('faolchu_mark') ? 'bag' : 'rub') : at('home') >= 10 ? 'q6ra' : at('stone') === 20 ? 'q6r' : at('stone') >= 5 ? 'q6' : at('order') >= 5 || at('crypt') >= 100 ? 'q4ra' : at('crypt') === 20 ? 'q4r' : at('crypt') >= 5 ? 'q4' : 'hello'), nodes: {
    hello: [W.aldwyn, [['Tell him about Edna’s sigils.', 'q3a', () => at('merchant') === 20], bye]],
    /* told of here, and his work given in the same breath */
    q3a: [W.q3a, [['What do you mean, ‘failing’?', 'q3b', null, Steps.marksTold], ['You’ve been sitting on this for two years?', 'q3c', null, Steps.marksTold], ['I’ll come back when I’m ready.', null]]],
    q3b: [W.q3b, [['The Crypt of Embers', 'q4'], bye]], q3c: [W.q3c, [['The Crypt of Embers', 'q4'], bye]],
    q4: [W.q4, crypt], q4a: leaf(W.q4a), q4b: leaf(W.q4b), q4c: leaf(W.q4c),
    q4r: [W.q4r, [['Working on what?', 'q4ra', null, Steps.cryptTold], ['Who would be down there working?', 'q4rb', null, Steps.cryptTold]]], q4ra: leaf(W.q4ra), q4rb: leaf(W.q4rb),
    q6: [W.q6, twenty], q6a: leaf(W.q6a), q6b: leaf(W.q6b), q6c: leaf(W.q6c),
    /* the seal, and the smoke. He says it whole before anything is given; whichever is asked first, the village has burned */
    q6r: [W.q6r, smoke.map(([l, n]) => [l, n, null, Steps.sentHome])], q6ra: [W.q6ra, smoke.slice(1)], q6rb: [W.q6rb, [smoke[0], smoke[2], smoke[3]]], q6rc: [W.q6rc, [smoke[0], smoke[1], smoke[3]]], q6rd: leaf(W.q6rd),
    bag: [W.bag, [['I took it off the seam.', 'mark']]], mark: [W.mark, [['Edna’s rubbing. Here.', 'rub']]],
    rub: [W.rub, [['Is this enough to move on him?', 'ruba'], ['Aldred, then. That’s the name.', 'rubb']]], ruba: [W.ruba, [['The desk.', 'desk']]], rubb: [W.rubb, [['The desk.', 'desk']], Steps.heard],
    desk: leaf(W.desk, Steps.commission),
    rest: [W.rest, [...rest, bye]], resta: [W.resta, [rest[1], bye]], restb: [W.restb, [rest[0], bye]],
  } },
  brynn: { root: () => (at('order') === 20 ? 'q5r' : at('order') >= 5 && at('order') < 100 ? (S.c.met.act_brynn ? 'q5' : 'hello') : at('order') >= 100 && at('stone') < 10 ? 'q5ra' : 'hello'), nodes: {
    hello: [W.brynn, [['Lord Caldric’s Commission', 'q5', () => at('order') >= 5 && at('order') < 20], bye]],
    q5: [W.q5, vault], q5a: leaf(W.q5a), q5b: leaf(W.q5b), q5c: leaf(W.q5c),
    q5r: [W.q5r, [['What comes next?', 'q5ra', null, Steps.vaultTold], ['My thanks, Captain.', 'q5rb', null, Steps.vaultTold]]], q5ra: leaf(W.q5ra), q5rb: leaf(W.q5rb),
  } },
};

/* the two in the burned village: his topics that depend on whom you have been to, then the ones anybody may ask */
const open = () => stage(SPINE.home) < 50, turns = { edna: 0, oswin: 0 }, one = (who, ...L) => () => L[turns[who]++ % L.length];
const E = [
  ['I saw to them both.', 'eh', () => open() && has('bram') && has('oswin')],
  ['I found Bram at the forge.', 'eb', () => open() && has('bram') && !has('oswin')],
  ['Brother Oswin is alive. He’s in the oratory.', 'eo', () => open() && has('oswin') && !has('bram')],
  ['What else do you need, Edna?', () => (has('bram') ? 'ebq' : 'eoq'), () => open() && has('bram') !== has('oswin')],
  ['What do you need from me, Edna?', 'eask', () => open() && !has('bram') && !has('oswin')],
  ['What happened here?', 'ew'], ['Why didn’t you leave with the others?', 'el'], ['What about the old gate?', 'eg'], ['Take care of yourself, Edna.', null]];
const O = [
  ['Edna sent me to check on you.', 'oe', () => open() && has('edna')], ['I came to see if you made it.', 'oc', () => open() && !has('edna')],
  ['What happened here?', 'ow'], ['Why didn’t you fight?', 'of'], ['Will you stay here?', 'os'], ['What about the old gate?', 'og'], ['Rest, Brother. I’ll come back.', null]];
TALKS.edna = { root: () => 'hub', nodes: {
  hub: [one('edna', W.e2, W.e1, W.e3), E, () => saw('edna')],
  eask: [W.eask, [['I’ll go. I’ll come back when I’ve seen them both.', 'eask1'], ['What are you holding?', 'eask2']]], eask1: leaf(W.eask1), eask2: leaf(W.eask2),
  eb: [W.eb, [['What else do you need?', 'eb1']]], eb1: leaf(W.eb1), ebq: [W.ebq, [['I’ll go.', 'ebq1']]], ebq1: leaf(W.ebq1),
  eo: [W.eo, [['What else do you need?', 'eo1']]], eo1: leaf(W.eo1), eoq: [W.eoq, [['I’ll go to the forge.', 'eoq1']]], eoq1: leaf(W.eoq1),
  eh: [W.eh, [['I’ll take it to him. Straight there.', 'eh1', null, Steps.rubbing]]], eh1: leaf(W.eh1),
  ew: [W.ew, [['Who did this?', 'ew1'], ['You weren’t hurt worse?', 'ew2'], ...E.slice(6)]], ew1: back(W.ew1, E), ew2: back(W.ew2, E), el: back(W.el, E), eg: back(W.eg, E),
} };
TALKS.oswin = { root: () => 'hub', nodes: {
  hub: [one('oswin', W.o2, W.o1, W.o3), O, () => saw('oswin')],
  oe: [W.oe, [['She said you’d be inside.', 'oe1'], ...O.slice(2)]], oe1: back(W.oe1, O.slice(2)), oc: [W.oc, [['I’ll go check on her next.', 'oc1'], ...O.slice(2)]], oc1: back(W.oc1, O.slice(2)),
  ow: [W.ow, [['You couldn’t have opened it.', 'ow1'], ['You survived. That matters.', 'ow2'], ...O.slice(3)]], ow1: back(W.ow1, O), ow2: back(W.ow2, O), of: [W.of, [['That’s not cowardice.', 'of1'], ...O.slice(4)]], of1: back(W.of1, O), os: back(W.os, O), og: back(W.og, O),
} };

/* whose talk it is, asked by game/quests.js as one begins: null leaves the game's own */
export function talkFor(id) {
  if (!acting()) return null;
  if (id === 'act_aldwyn') return TALKS.aldwyn; if (id === 'act_brynn') return TALKS.brynn;
  return flag('burned') && TALKS[id] ? TALKS[id] : null;
}
/* whether one of the two of the city has anything to say (world/act-one-people.js: one who has not is not offered) */
export const speaks = (id) => (id === 'act_aldwyn' ? at('home') < 20 || at('home') >= 50 :  !S.c.met.act_brynn || (at('order') >= 5 && at('stone') < 10));
