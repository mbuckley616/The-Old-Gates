// The face a speaker wears for a line (Session 3646). A writer names one here; where nothing is named, the first guess is
// made from the line's own words and marks (actors/mood-wire.js: `guess`). No line of talk is in this file or changed by it.
//
//   LINE_MOOD['<conversation id>']['<node id>'] = '<mood>'     one line
//   LINE_MOOD['<conversation id>']['*'] = '<mood>'             every line of that conversation with no row of its own
//
// The moods: calm, noticing, pleased, amused, wary, angry, afraid, sad, pain, tired, heed, dour, firm, wry (actors/mood.js: MOODS).
// The ids are TALK's (game/quests.js): the conversation's key there, and the node's key in its `nodes`.
export const LINE_MOOD = {
};
