/* test/helpers/pagedeal.js — THE DEAL, THE PAGE'S WAY (index.html JudgeRoom.deal), for drives of a server table.

   net.js's handshake compares catalog hashes, and a card object carries its image address, which the page builds from
   window.CDN: so the CDN address is the page's, and the catalog comes from the BUILDS' own cards (what the page's guest
   derives), not from the dealt state. A hosted function must deal the same way (server/supabase/entry.template.ts does).
   Used by tools/serverpage.js and tools/supabase-rehearse.js. */
const T = require("./judgetable.js");
const Wr = require("../../engine/wire.js");
const B_ = require("../../engine/build.js"), G_ = require("../../engine/game.js"), J_ = T.J, HJ_ = require("./judged.js");
require("../../engine/cards.js").setCDN("https://legendstory-production-s3-public.s3.amazonaws.com/media/cards/normal/");

const HEROES_ = Object.fromEntries(T.W.HEROES.map(h => [h.k, h]));
const DECKS_ = Object.fromEntries(T.W.HEROES.filter(h => T.W.DECKS[h.k]).map(h => [h.k, G_.parseDeck(T.W.DECKS[h.k])]));
/* `o.askPitch` ([true, true]): both seats are asked their pitch order, as the LIVE function's deal does (entry.template.ts) and every
   two-person page deal does — a lean record replayed on the server needs it (test/ui-leanranked.test.js). Off by default: the drives and tools that
   use this helper were measured without it (OPEN: align them). */
const dealLikeThePage = (spec, ctr0, o) => {
  const m = B_.buildMatch(spec, {db: HJ_.db(), heroes: HEROES_, decks: DECKS_, ctr0: ctr0 || 0});
  const state = J_.newMatch({builds: m.builds, names: m.names, heroKeys: m.heroKeys, first: m.first, seed: m.seed, ...(o && o.askPitch ? {askPitch: o.askPitch} : {})});
  const catalog = Wr.makeCatalog(m.builds.flatMap(b => [...(b.deck || []), ...(b.gear || []), ...(b.startItem ? [b.startItem.card] : [])]));
  return {state, catalog};
};
/* the catalog a blind guest derives for a spec */
const matchCatalog = (spec, ctr0) => dealLikeThePage({...spec, seed: "blind|" + spec.seedC}, ctr0).catalog;
module.exports = {dealLikeThePage, matchCatalog};
