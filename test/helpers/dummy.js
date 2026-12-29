/* THE DUMMY'S LISTS. No player meets it since T1 (user, 2026-12-12) and the page has not carried them since v9.67; the cup, the audit and some
   drills still spar with it (`build.buildVanilla`), and tools/pin-pool.js keeps its cards in the pool. loadData() hands them out. */
module.exports = window => {
window.DUMMY_GEAR = ["Ironrot Helm","Ironrot Plate","Ironrot Gauntlet","Ironrot Legs"];
/* The dummy's 30-card pile: [name, pitch, copies]. Every one is a real
   Silver-Age-legal Generic attack action with NO rules text, chosen on
   purpose — the dummy blocks with printed defense and swings with printed
   power, so nothing about its cards is faked or needs the parser. Give it
   carded effects only once the engine can actually read them. */
window.DUMMY_DECK = [
  ["Raging Onslaught",1,2],["Raging Onslaught",2,2],["Raging Onslaught",3,2],
  ["Brutal Assault",1,3],["Brutal Assault",2,3],["Brutal Assault",3,3],
  ["Critical Strike",1,3],["Critical Strike",2,3],["Critical Strike",3,3],
  ["Wounding Blow",1,2],["Wounding Blow",2,2],["Wounding Blow",3,2]
];
window.DUMMY_INT = 4;
};
