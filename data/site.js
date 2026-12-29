/* ============================================================
   data/site.js — THE ONE HAND-KEPT COPY of the game's version and its lists: APP_VER, DATA_VER, CDN, SERVER_TABLE, PUB, HEROES, DECKS
   (v9.64; until then a <script> inside index.html, and a generated second copy). play.html loads it light (min/data/site.js), the
   classic board loads it as it is, tools/supabase-bundle.js puts it in the server function, and every drill reads it (loadData).
   After any edit: `node tools/strip.js` (it writes min/ and stamps sw.js with APP_VER).

   DATA — Official Silver Age precon decklists (Chapters 1–3)
   Sources: fabtcg.com/decklists/* (Legend Story Studios) and
   starcitygames.com Silver Age product pages, July 2026.
   Format per line:  qty|Card Name|pitch(1/2/3, 0=lookup)|printCode(optional)
   G| prefix = hero zone (weapons + equipment). H| = hero card.
   Images: LSS public card CDN, keyed by print code, with
   database + typographic fallbacks. Not affiliated with LSS.
   ============================================================ */
window.CDN = "https://legendstory-production-s3-public.s3.amazonaws.com/media/cards/normal/";
/* THE HOSTED REFEREE (SERVER S2/S3, RULING user 2026-11-13: Supabase). ONE switch. `on:false` (the shipped state until the
   function is deployed): the table screen does not offer a server table at all and no server code path can start — no
   request, no script tag. `on:true`: the server-table button appears and the page talks to <url>/functions/v1/<fn>.
   `url` and `key` are PUBLIC by design (the project's address and its publishable key) — config, not a secret; the
   service-role key lives only in the function's own environment and is never in this repo. Flip `on` in the same
   release that deploys the function (DEPLOY.md under the supabase folder). */
window.SERVER_TABLE = {on: true, url: "https://fokcpzplomjsraquaaid.supabase.co", key: "sb_publishable_E-p8S8CA_F2C-RD25nLiuw_xPZttEAu", fn: "table"};
/* THE PUB (v9.46, ui/pub.js): `on` puts the list of open tables on play.html's Multiplayer page, for everybody. ON since v9.53 (RULING, user, 2026-12-27: "Pub list open to all but adding
   a password should be an option"). Switched off, a page opened once with ?pub=1 still has it on that phone alone. `night`: table night, the hour everybody tries to be there, on a New Zealand clock (day 0 = Sunday; RULING, user, 2026-12-27: "Time zone for everything should be New Zealand"), shown beside the reader's own time */
window.PUB = {on: true, night: {day: 6, hour: 19}};
window.APP_VER = "9.64"; /* v9.64 - One file holds the version and the deck lists for both pages, and Shuffle up waits for the deal */
/* HOW SEATING IS DECIDED. RULING (user, 2026-11-07): "Keep the coin flip for
   now I like the speed of it. Let's plan for the ranked Elo ladder we will
   use rock paper scissors but for vs ai use coin flip." So against the AI the
   COIN IS PERMANENT — no longer the testing affordance the 2026-08-08 ruling
   made it (the throw is slow when you are starting your ninth Kayo game of
   the afternoon, and its ties replay). Rock-paper-scissors is reserved for
   the future ranked ladder (ROADMAP-MULTIPLAYER.md); two-phone casual games
   keep the throw they already use (`TableThrow`, `engine/lobby.js`).

   `engine/rps.js` IS UNTOUCHED AND STILL DRILLED, and so is every line of
   the throw UI below — set this to "rps" and the throw returns here exactly
   as it was.

   WHAT DOES NOT CHANGE: the flip is drawn from the SAME seeded sub-stream
   the throw used, so a match is still reproducible from its seed; and the
   WINNER STILL CHOOSES, because "the winner decides who goes first" is the
   rule, not a feature of throwing hands. A coin that seated you directly
   would be a rules change wearing a convenience hat. */
window.THROW_MODE = "coin";   /* "coin" (fast) | "rps" (the real thing) */
window.DATA_VER = "sage-v20"; /* The pool diet (S4, v8.66): each record keeps only the fields the page or a drill reads (tools/pin-pool.js KEEP), its plain text derived from its functional text. Before that, Prism, Advent of Thrones opens (v6.47): her staged records joined the pool, both faces of Figment of Hope (Suraya) included, every other record unchanged. Before that, Viserai, Between Worlds opens (v6.46): his staged records joined the pool, both hero faces included, every other record unchanged. Before that, the full re-pin (2026-11-13): Hyper Inflation yellow and blue power and the ban metadata moved, no deck-played text did, so the bump keeps a phone on the old pool off a table with one on the new. Before that, the Line Crossers re-pin (2026-11-10): one pinned record's text changed ("as a hero" -> "as another hero", read the same), so the bump keeps a phone on the old pool off a table with one on the new. v5.74: the cards come from the PINNED POOL (data/pool.js) and nowhere else — RULING (user, 2026-11-02) — so there is no localStorage card cache any more; the bump retires every sage-v14 build id, so a table never seats a phone still playing live upstream text against one playing the pool. v4.72: cards carry `cx`, the X count of a printed "XX" cost — a warm sage-v13 cache has none, so Ice Eternal's X would be free. v3.76: the loader keeps DEMI-HERO records by type, the way it already keeps tokens. Arakni prints "you become a random Agent of Chaos" and the six Agents are Demi-Heroes no deck lists, so a warm sage-v12 cache has none of them and her hero ability finds nothing to become. v3.34: cards carry `hz` (`played_horizontally`), which is the database SAYING a card is a SPLIT card — two halves on one card, told apart by `tt`, playable one or both (Meld). A warm sage-v11 cache has no `hz` on any card, so both split cards would silently keep running BOTH halves for free with no choice offered. v2.44: cards carry `ty`, the STRUCTURED type array. `tt` is a display string and the two disagree on 5 database records — it calls Den of the Spider an "Action Defense Reaction", and a reaction cannot be an action. A warm sage-v10 cache has no `ty` on any card, so every type question would fall back to parsing the display string. v2.35: cards carry `prs` (image per SET), which is what lets a card resolve to its Silver Age printing instead of the database's arbitrary first — a warm sage-v9 cache has no `prs` at all and every card would fall back. v2.23: resolveEntry now carries an ally's `life` (the DB's `health`). It used to drop it, so allies had no life and could not be attacked at all — a warm sage-v8 cache has no life on any ally. v2.13: Crouching Tiger + Inner Chi join NEEDED — a warm sage-v7 cache has neither */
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

window.HEROES = [
 {k:"kayo",n:"Kayo",cls:"Brute",ch:1,code:"SKA001",blurb:"Hit big, laugh bigger. Kayo clashes and gambles his way through every fight."},
 {k:"iyslander",n:"Iyslander",cls:"Elemental Wizard",ch:1,code:"SIY001",blurb:"Frostbite arcane pressure. Chip, freeze, and let the ice do the arguing."},
 {k:"viserai",n:"Viserai",cls:"Runeblade",ch:1,code:"SVI001",blurb:"Every spell feeds the blade. Stack runes, then cash them in."},
 {k:"dash",n:"Dash",cls:"Mechanologist",ch:1,code:"SDA001",blurb:"Boost items, chain attacks, never stop moving."},
 {k:"bravo",n:"Bravo, Flattering Showman",cls:"Guardian",ch:1,code:"SBR001",blurb:"The crowd came for a show. Give them a very heavy one."},
 {k:"azalea",n:"Azalea",cls:"Ranger",ch:2,code:"SAZ001",blurb:"One arrow in the arsenal is worth ten in the hand."},
 {k:"dorinthea",n:"Dorinthea",cls:"Warrior",ch:2,code:"SDO001",blurb:"Dawnblade in hand, every swing sharpened by the last."},
 {k:"fai",n:"Fai",cls:"Draconic Ninja",ch:2,code:"SFA001",blurb:"Burn fast, rise faster. The phoenix does not apologize."},
 {k:"enigma",n:"Enigma",cls:"Mystic Illusionist",ch:2,code:"SEN001",blurb:"What they cannot touch, they cannot beat."},
 {k:"arakni",n:"Arakni, Web of Deceit",cls:"Chaos Assassin",ch:2,code:"SAR001",blurb:"Traps, marks, and a thousand small cuts."},
 {k:"blaze",n:"Blaze, Firemind",cls:"Wizard",ch:3,code:"SBZ001",blurb:"Think fast, cast faster. The mind is the tinderbox."},
 {k:"boltyn",n:"Boltyn",cls:"Light Warrior",ch:3,code:"SBL001",blurb:"Charge your soul, then spend it in blinding swings."},
 {k:"briar",n:"Briar",cls:"Elemental Runeblade",ch:3,code:"SBA001",blurb:"Lightning in one hand, rot in the other."},
 {k:"gravy",n:"Gravy Bones",cls:"Pirate Necromancer",ch:3,code:"SGB001",blurb:"Dead men tell no tales, but they crew a fine ship."},
 {k:"lyath",n:"Lyath Goldmane",cls:"Reviled Guardian",ch:3,code:"SLY001",blurb:"Five cards, dirty tricks, one colossal payoff."},
 /* OPENED v6.46 (RULING user 2026-11-15: a new precon joins when the engine reads its
    whole list). Usurp the Shadow Throne, not a numbered chapter: `blk` names the block
    on the loadout and `ch` only picks the stripe colour. */
 {k:"viseraibw",n:"Viserai, Between Worlds",short:"Viserai BW",cls:"Shadow Runeblade",ch:4,blk:"Usurp the Shadow Throne",code:"SBW001",blurb:"Make runes, feed the banished zone, and cross over to the Demon on the other side."},
 /* OPENED v6.47: the same block's other precon. Her figments wake into
    Suraya; the AI seat never awakens one yet (ROADMAP-NEWDECKS.md, Phase 3). */
 {k:"prism",n:"Prism, Advent of Thrones",cls:"Light Illusionist",ch:4,blk:"Usurp the Shadow Throne",code:"SAT001",blurb:"Herald after Herald into the soul, then wake a figment into an archangel."}
];

window.DECKS = {
kayo:`H|Kayo|0|SKA001
G|Beaten Trackers|0|
G|Blade Beckoner Gauntlets|0|
G|Knucklehead|0|
G|Mandible Claw|0|
G|Nullrune Gloves|0|
G|Nullrune Hood|0|
G|Nullrune Robe|0|
G|Predatory Plating|0|
2|Bare Fangs|1|
2|Buckwild|1|
2|Clash of Agility|1|
2|Clash of Might|1|
2|High Pitched Howl|1|
2|Pulping|1|
2|Rough Up|1|
2|Savage Feast|1|
2|Strongest Survive|1|
2|Test of Might|0|
2|Wild Ride|1|
2|Bare Fangs|2|
1|Clash of Might|2|
2|Strongest Survive|2|
2|Wild Ride|2|
2|Agile Windup|3|
2|Bear Hug|3|
2|Buckwild|3|
2|Rally the Coast Guard|3|
2|Reincarnate|3|
2|Run Roughshod|0|
2|Smash Instinct|3|
2|Strongest Survive|3|
2|Unexpected Backhand|3|`,
iyslander:`H|Iyslander|0|SIY001
G|Aetherstorm Wellingtons|0|
G|Blade Beckoner Boots|0|SBZ008
G|Blade Beckoner Gauntlets|0|SBZ005
G|Blade Beckoner Helm|0|SBA004
G|Crucible of Aetherweave|0|
G|Nullrune Gloves|0|
G|Nullrune Hood|0|
G|Spellfire Cloak|0|
2|Absorb in Aether|1|
2|Aether Icevein|1|
2|Fyendal's Fighting Spirit|1|
2|Ice Bolt|1|
1|Look Tuff|1|
2|On the Horizon|1|
2|Polar Cap|1|
2|Wounded Bull|1|
2|Aether Icevein|2|
2|Aether Hail|3|
2|Aether Icevein|3|
2|Arcane Twining|3|
2|Brain Freeze|3|
2|Brothers in Arms|3|
2|Cold Snap|3|
2|Emeritus Scolding|3|
2|Frosting|3|
2|Frost Spike|0|
2|Ice Bolt|3|
2|Ice Eternal|0|
2|Photon Splicing|3|
1|Pyroglyphic Protection|3|
1|Stir the Aetherwinds|3|
2|Voltic Bolt|3|
2|Winter's Bite|3|`,
viserai:`H|Viserai|0|SVI001
G|Beckoning Haunt|0|
G|Blade Beckoner Boots|0|SBZ008
G|Blade Beckoner Helm|0|SBA004
G|Blossom of Spring|0|
G|Crown of Dichotomy|0|
G|Nullrune Boots|0|
G|Nullrune Gloves|0|
G|Reaping Blade|0|
G|Runebleed Robe|0|
2|Amplify the Arknight|1|
2|Condemn to Slaughter|1|
2|Hit the High Notes|1|
2|Malefic Incantation|1|
2|Mauvrion Skies|1|
2|Read the Runes|1|
2|Reduce to Runechant|1|
2|Rune Flash|1|
2|Runerager Swarm|1|
2|Runic Fellingsong|1|
2|Shrill of Skullform|1|
2|Sigil of Suffering|0|
2|Spellblade Assault|1|
2|Malefic Incantation|2|
2|Shrill of Skullform|2|
2|Condemn to Slaughter|3|
2|Flying High|3|
2|Mauvrion Skies|3|
2|Shrill of Skullform|3|
2|Sigil of Silphidae|0|
2|Spellblade Assault|3|
2|Trot Along|0|
2|Vexing Malice|3|`,
dash:`H|Dash|0|SDA001
G|Achilles Accelerator|0|SDA010
G|Blade Beckoner Boots|0|SBZ008
G|Blade Beckoner Gauntlets|0|SBZ005
G|Blade Beckoner Helm|0|SBA004
G|Blossom of Spring|0|
G|Hope Merchant's Hood|0|SFA004
G|Nullrune Gloves|0|
G|Nullrune Hood|0|
G|Plasma Barrel Shot|0|SDA002
G|Talishar, the Lost Prince|0|SDA003
2|Boom Grenade|1|SDA023
2|Crankshaft|1|SDA012
2|Fender Bender|1|SDA013
1|Hyper Driver|1|SDA024
2|Jump Start|1|SDA014
2|Out Pace|1|SDA015
2|Overblast|1|SDA016
2|Re-Charge!|1|SDA022
2|Rev Up|1|SDA017
2|Throttle|1|SDA018
2|Under Loop|1|SDA019
2|Zero to Sixty|1|SDA020
2|Zipper Hit|1|SDA021
2|Jump Start|2|SDA025
2|Zero to Sixty|2|SDA026
2|Zipper Hit|2|SDA027
2|Big Bertha|3|SDA028
2|Crankshaft|3|SDA029
2|Jump Start|3|SDA030
2|Teklo Trebuchet 2000|3|
2|Throttle|3|SDA032
2|Zero to Sixty|3|SDA033
2|Zipper Hit|3|SDA034`,
bravo:`H|Bravo, Flattering Showman|0|SBR001
G|Basalt Boots|0|
G|Blade Beckoner Gauntlets|0|SBZ005
G|Blade Beckoner Helm|0|SBA004
G|Enclosed Firemind|0|
G|Magmatic Carapace|0|
G|Nullrune Boots|0|
G|Nullrune Gloves|0|
G|Nullrune Robe|0|
G|Sledge of Anvilheim|0|
G|Steelbraid Buckler|0|
G|Titan's Fist|0|
2|Boulder Drop|1|
2|Buckling Blow|1|
2|Cartilage Crush|1|
2|Chokeslam|1|
2|Crash and Bash|1|
2|Debilitate|1|
2|Fault Line|0|
2|Pummel|1|
2|Staunch Response|1|
2|Zealous Belting|1|
2|Boulder Drop|3|
2|Buckling Blow|3|
2|Chokeslam|3|
2|Clash of Vigor|3|
2|Crush the Weak|3|
2|Debilitate|3|
2|Disable|3|
2|Edge of Their Seats|3|
2|Flatten the Field|3|
2|Macho Grande|3|
2|The Suspense is Killing Me|0|
2|Thunder Quake|3|`,
azalea:`H|Azalea|0|SAZ001
G|Blade Beckoner Helm|0|SBA004
G|Blossom of Spring|0|
G|Bolt'n Boots|0|
G|Bull's Eye Bracers|0|
G|Crow's Nest|0|
G|Death Dealer|0|
G|Quick Clicks|0|
G|Talismanic Lens|0|SBZ003
2|Bolt'n' Shot|1|
2|Call in the Big Guns|1|
2|Drill Shot|1|
2|Drop the Anchor|0|
2|Dry Powder Shot|0|
2|Entangling Shot|0|
2|Infecting Shot|1|
2|Lace with Bloodrot|0|
2|Lace with Frailty|0|
2|Lace with Inertia|0|
2|Murkmire Grapnel|1|
2|Nimblism|1|
2|Ravenous Rabble|1|
2|Read the Glide Path|1|
2|Release the Tension|1|
2|Ridge Rider Shot|1|
2|Scout the Periphery|1|
2|Searing Shot|1|
2|Swift Shot|0|
2|Take Aim|1|
2|Infecting Shot|2|
1|Memorial Ground|2|
2|Spire Sniping|2|
2|Widowmaker|2|`,
dorinthea:`H|Dorinthea|0|SDO001
G|Blossom of Spring|0|
G|Dawnblade|0|MPW156-MV
G|Gauntlets of Unity|0|SBL007
G|Helm of Unity|0|SBL004
G|Nullrune Gloves|0|
G|Nullrune Hood|0|
G|Nullrune Robe|0|SBL006
G|Refraction Bolters|0|SDO009
2|Agile Engagement|1|SDO012
2|Ironsong Response|1|SDO013
2|Lead with Speed|1|SDO018
2|Oasis Respite|1|SLY019
2|Out for Blood|1|SDO014
2|Overpower|1|SDO015
2|Puncture|1|SDO016
2|Scar for a Scar|1|
2|Sharpen Steel|1|SDO019
2|Stroke of Foresight|1|SDO017
2|Warrior's Valor|1|
2|Wreck Havoc|1|SDO010
1|Run Through|2|
2|Springboard Somersault|2|
2|Warrior's Valor|2|SDO024
1|Energy Potion|3|SDO030
2|Goblet of Bloodrun Wine|3|SDO031
2|Hit and Run|3|SDO032
2|Ironsong Response|3|SDO025
2|Nip at the Heels|3|SDO026
2|Overpower|3|SDO027
1|Puncture|3|SDO028
2|Put in Context|3|SEN029
2|Trot Along|3|
2|Warrior's Valor|3|SDO034`,
fai:`H|Fai|0|SFA001
G|Blade Beckoner Helm|0|SBA004
G|Blood Scent|0|
G|Double Cross Strap|0|
G|Hope Merchant's Hood|0|SFA004
G|Mask of the Swarming Claw|0|
G|Pouncing Paws|0|
G|Searing Emberblade|0|
G|Tearing Shuko|0|
1|Arcane Polarity|1|SBA030
1|Art of the Dragon: Fire|0|
2|Blaze Headlong|0|
2|Brand with Cinderclaw|1|
2|Display Loyalty|0|
2|Enflame the Firebrand|0|
2|Fire Tenet: Strike First|1|
2|Fire that Burns Within|0|
2|Flamecall Awakening|0|
2|Hot on Their Heels|0|
2|Lava Burst|0|
2|Mounting Anger|1|
2|Phoenix Flame|0|
2|Rise from the Ashes|1|
2|Rising Resentment|1|
2|Ronin Renegade|1|
2|Scar for a Scar|1|
2|Snatch|1|
1|Wax On|1|
2|Brand with Cinderclaw|2|
1|Salt the Wound|0|
2|Brand with Cinderclaw|3|
2|Cinderskin Devotion|3|
2|Dragon Power|3|
1|Energy Potion|3|SDO030
2|Nip at the Heels|3|SDO026`,
enigma:`H|Enigma|0|SEN001
G|Blade Beckoner Boots|0|SBZ008
G|Blade Beckoner Helm|0|SBA004
G|Blossom of Spring|0|
G|Cosmo, Scroll of Ancestral Tapestry|0|
G|Nullrune Hood|0|
G|Nullrune Robe|0|SBL006
G|Silent Stilettos|0|
G|Uphold Tradition|0|
2|Astral Etchings|1|
2|Enigma Chimera|1|
2|Look Tuff|0|
2|Oasis Respite|1|SLY019
2|On the Horizon|1|
2|Spectral Manifestations|1|
2|Test of Strength|0|
2|Unmovable|1|
2|Waning Vengeance|1|
2|Waxing Specter|1|
2|Enigma Chimera|3|
2|Springboard Somersault|2|
1|A Drop in the Ocean|0|
2|Big Blue Sky|0|
2|Fluid Motion|0|
1|Homage to Ancestors|3|
2|Manifest Muscle|0|
1|Pass Over|3|
2|Phantasmal Haze|3|
1|Preserve Tradition|3|
2|Put in Context|3|SEN029
1|Rising Sun, Setting Moon|3|
2|Second Tenet of Chi: Wind|0|
2|Spears of Surreality|3|
2|Spectral Rider|3|
2|Unmovable|3|`,
arakni:`H|Arakni, Web of Deceit|0|SAR001
G|Blade Beckoner Boots|0|SBZ008
G|Blossom of Spring|0|
G|Danger Digits|0|
G|Mark of the Huntsman|0|
G|Mark of the Huntsman|0|
G|Nullrune Robe|0|SBL006
G|Prey Spotters|0|
G|Stalker's Steps|0|
G|Topsy Turvy|0|
2|Art of Desire: Body|0|
2|Concoct Disorder|1|
2|Den of the Spider|0|
2|Frailty Trap|0|
2|Hyper Inflation|1|
2|Inertia Trap|0|
2|Infect|1|
2|Lair of the Spider|0|
2|Mark of the Black Widow|1|
2|Mark of the Funnel Web|1|
2|Mark the Prey|1|
2|Orb-Weaver Spinneret|1|
2|Pick Up the Point|1|
2|Scar Tissue|1|
2|Spike with Bloodrot|0|
2|Stains of the Redback|1|
2|Two Sides to the Blade|0|
2|Up Sticks and Run|1|
2|Art of Desire: Mind|0|
2|Mark of the Black Widow|3|
2|Night's Embrace|0|
2|Reaper's Call|3|
2|Shred|3|`,
blaze:`H|Blaze, Firemind|0|SBZ001
G|Aetherstorm Wellingtons|0|SBZ007
G|Blade Beckoner Boots|0|SBZ008
G|Blade Beckoner Gauntlets|0|SBZ005
G|Crucible of Aetherweave|0|SBZ002
G|Seeker's Mitts|0|
G|Spellfire Cloak|0|SBZ004
G|Talismanic Lens|0|SBZ003
2|Absorb in Aether|1|SBZ012
2|Aether Spindle|1|SBZ013
2|Arcane Polarity|1|SBA030
2|Cindering Foresight|1|SBZ014
2|Emeritus Scolding|1|SBZ015
2|Fyendal's Fighting Spirit|1|SBZ009
2|Look Tuff|1|SBZ010
2|Snapback|1|SBZ016
2|Turn to Mindfire|1|SBZ017
2|Voltic Bolt|1|SBZ018
2|Whisper of the Oracle|1|SBZ019
2|Wounded Bull|1|SBZ011
2|Cindering Foresight|2|SBZ021
2|Emeritus Scolding|2|SBZ022
2|Whisper of the Oracle|2|SBZ023
2|Aether Quickening|3|SBZ024
2|Aether Spindle|3|SBZ025
2|Arcane Twining|3|SBZ026
2|Cindering Foresight|3|SBZ027
2|Emeritus Scolding|3|SBZ028
2|Open the Flood Gates|3|SBZ029
2|Photon Splicing|3|SBZ030
2|Voltic Bolt|3|SBZ031
2|Whisper of the Oracle|3|SBZ032`,
boltyn:`H|Boltyn|0|SBL001
G|Flat Trackers|0|SBL009
G|Garland of Spring|0|SBL005
G|Gauntlets of Unity|0|SBL007
G|Halo of Illumination|0|SBL003
G|Helm of Unity|0|SBL004
G|Nullrune Boots|0|
G|Nullrune Robe|0|SBL006
G|Radiant Touch|0|
G|Raydn, Duskbane|0|
2|Beaming Bravado|1|
2|Bolt of Courage|1|
2|Courageous Steelhand|1|
2|Duty Bound Blitz|1|
2|Edict of Steel|1|
2|Engulfing Light|1|
2|Glisten|1|
2|Illuminate|1|
2|Light the Way|1|
2|Snatch|1|
2|Take Flight|1|
2|Toe the Line|0|
2|Banneret of Salvation|0|
2|Beaming Bravado|2|
2|Bolt of Courage|2|
2|Duty Bound Blitz|2|
2|Engulfing Light|2|
2|Light the Way|2|
2|Roaring Beam|0|
2|Springboard Somersault|2|
2|Take Flight|2|
2|V of the Vanguard|0|
2|Valiant Thrust|2|`,
briar:`H|Briar|0|SBA001
G|Blade Beckoner Boots|0|SBZ008
G|Blade Beckoner Gauntlets|0|SBZ005
G|Blade Beckoner Helm|0|SBA004
G|Blossom of Spring|0|
G|Crown of Dichotomy|0|SBA005
G|Quick Clicks|0|
G|Scorpio, Comet Tail|0|
G|Star Fall|0|
G|Swiftstrike Bracers|0|
2|Arcane Polarity|1|SBA030
2|Arcane Seeds // Life|0|
2|Arcanic Shockwave|1|
2|Burn Up // Shock|0|
2|Cloud Cover|1|
2|Entwine Lightning|1|
2|Fry|1|
2|Jack Be Quick|0|
2|Lightning Press|1|
2|Lightning Surge|1|
2|Nimblism|1|
2|Path of Same Ends|1|
2|Ravenous Rabble|1|
2|Rush of Power|1|
2|Scar for a Scar|1|
2|Second Strike|1|
2|Sigil of Suffering|0|
2|Sizzle|1|
2|Snatch|1|
2|Sprout Strength|1|
2|Static Shock|1|
2|Weave Lightning|1|
2|Nimblism|2|`,
gravy:`H|Gravy Bones|0|SGB001
G|Carrion Crown|0|SGB003
G|Compass of Sunken Depths|0|SGB002
G|Mage Master Boots|0|SGB008
G|Mournful Casket|0|SGB004
G|Nullrune Gloves|0|
G|Nullrune Robe|0|SBL006
G|Scuttle Toes|0|
G|Washed Up Wave|0|
2|Battalion Barque|1|
2|Golden Tipple|1|
2|Saltwater Swell|1|
2|Swiftwater Sloop|1|
2|Barnacle|0|
2|Cutty Shark, Quick Clip|0|
2|Golden Tipple|2|
2|Limpit, Hop-a-long|0|
2|Oysten, Heart of Gold|0|
2|Riggermortis|0|
2|Swabbie|0|
2|Avast Ye!|0|
1|Back Alley Breakline|3|
2|Flying High|3|
2|Golden Tipple|3|
2|Jittery Bones|3|
2|Loot the Arsenal|0|
2|Loot the Hold|0|
2|Murderous Rabble|3|
2|Portside Exchange|0|
2|Saltwater Swell|3|
2|Swiftwater Sloop|3|
2|Throw Caution to the Wind|0|
1|Timesnap Potion|0|
1|Yo Ho Ho!|0|`,
lyath:`H|Lyath Goldmane|0|SLY001
G|Arcane Lantern|0|
G|Blade Beckoner Helm|0|SBA004
G|Blade Beckoner Plating|0|
G|Line Crossers|0|
G|Nullrune Hood|0|
G|Nullrune Robe|0|SBL006
G|Stand Strong|0|
G|Stonewall Impasse|0|
G|Titan's Fist|0|
2|Act of Glory|1|
2|Drag Down|1|
2|Edge of Their Seats|1|
2|Mocking Blow|1|
2|Oasis Respite|1|SLY019
2|Prime the Crowd|1|
2|Sadistic Scowl|1|
2|Tension in the Air|1|
2|Villainous Pose|1|
2|Mocking Blow|2|
2|Short Shrift|2|
2|Walk in My Shoes|2|
2|Wee Wrecking Ball|2|
2|Booze!|3|
2|Brothers in Arms|3|
2|Concealed Object|3|
2|Edge of Their Seats|3|
2|Full of Bravado|3|
2|Goon Beatdown|3|
2|Goon Tactics|3|
2|Mocking Blow|3|
2|Power Play|3|
2|The Suspense is Killing Me|0|`,
viseraibw:`H|Viserai, Between Worlds|0|SBW001
G|Seven Sin Nebula|0|SBW003
G|Corrupted Crown|0|SBW004
G|Blossom of Spring|0|SBW006
G|Runehold Release|0|SBW007
G|Olde Leather Boots|0|SBW009
G|Galaxxi Black|0|SBW002
G|Crown of Dichotomy|0|SBW005
G|Nullrune Boots|0|SBW008
2|Bloodfrenzy Gloomblade|1|SBW010
2|Cullingsong Gloomblade|1|SBW011
2|Demonbound Gloomblade|1|SBW012
2|Embrace Ursur|1|SBW013
2|Murmuring Gloomblade|1|SBW015
2|Plundersong Gloomblade|1|SBW016
1|Runic Disposition|1|SBW017
2|Vexing Gloomblade|1|SBW018
2|Malefic Incantation|1|SBW020
2|Otherworldly Sins|1|SBW021
2|Pull from Beyond|1|SBW022
2|Embrace Ursur|2|SBW024
2|Malefic Incantation|2|SBW025
2|Runechant of Lust|2|SBW026
2|Runechant of Sloth|2|SBW027
2|Bloodfrenzy Gloomblade|3|SBW028
2|Demonbound Gloomblade|3|SBW029
2|Embrace Ursur|3|SBW030
2|Murmuring Gloomblade|3|SBW031
2|Vexing Malice|3|SBW032
2|Pull from Beyond|3|SBW033
2|Looking for a Scrap|1|SBW014
2|Weeping Battleground|1|SBW019
2|Arcane Polarity|1|SBW023`,
prism:`H|Prism, Advent of Thrones|0|SAT001
G|Iris of Reality|0|SAT002
G|Luminaris, Celestial Fury|0|SAT003
G|Halo of Illumination|0|SAT004
G|Blossom of Spring|0|SAT005
G|Dream Weavers|0|SAT006
G|Ironhide Gauntlet|0|SAT007
G|Wave of Reality|0|SAT008
G|Blade Beckoner Boots|0|SAT009
G|Silent Stilettos|0|SAT010
2|Herald of Hope|1|SAT011
2|Herald of Protection|1|SAT012
2|Herald of Ravages|1|SAT013
2|Herald of Triumph|1|SAT014
2|Wartune Herald|1|SAT015
2|Spectral Manifestations|1|SAT016
2|Herald of Hope|2|SAT017
2|Herald of Judgment|2|SAT018
2|Herald of Protection|2|SAT019
2|Herald of Victoria|2|SAT020
2|Wartune Herald|2|SAT021
2|Lay Low|2|SAT022
4|Figment of Hope|2|SAT023
2|Herald of Hope|3|SAT024
2|Herald of Protection|3|SAT025
2|Herald of Ravages|3|SAT026
2|Herald of Triumph|3|SAT027
2|Phantasmal Haze|3|SAT028
2|Wartune Herald|3|SAT029
2|Passing Mirage|3|SAT030
2|Pierce Reality|3|SAT031
2|Angelic Wrath|3|SAT032`
};

window.JUDGE_QS = [
 {q:"Your opponent declares a card with no defense value as a blocker. Legal?",a:["Yes, it blocks for 0","No — a card without a defense value can't be declared as a defending card","Only if they pitch it first"],c:1,x:"Cards with no defense value (like many instants and some actions) can never be declared as defending cards."},
 {q:"Where do pitched cards go?",a:["Graveyard immediately","Bottom of the deck at end of turn","Banished face-down"],c:1,x:"Pitched cards sit in the pitch zone, then go to the BOTTOM of your deck at end of turn — Silver Age games often come down to knowing what you pitched early."},
 {q:"End of your turn, you have 2 cards in hand and an empty arsenal. What happens?",a:["Discard both, draw 4","Optionally arsenal 1 face-down, then draw up to intellect","Keep both, draw nothing"],c:1,x:"You may set one card into arsenal if it's empty, then draw up to your hero's intellect. No discarding."},
 {q:"An attack reaction adds +3 power mid-chain. When is power checked?",a:["When the attack was declared","At the damage step, after reactions","At start of combat only"],c:1,x:"Attack power is calculated when damage would be dealt — after both players' reaction windows."},
 {q:"A card is banished face-down. Who can look at it?",a:["Its owner","Both players","Neither player"],c:2,x:"Face-down banished cards are hidden information for BOTH players unless an effect says otherwise."},
 {q:"Is the soul zone public?",a:["Yes — cards in soul are face up","No — face down","Only the count is public"],c:0,x:"Soul (used by Light heroes like Boltyn) is face-up, public information."},
 {q:"Two of your triggered effects go off at once. Who orders them?",a:["Random","You — their controller chooses the order","Opponent chooses"],c:1,x:"When multiple effects you control trigger simultaneously, you stack them in the order you choose."},
 {q:"Azalea wants to play an arrow from her hand. Legal?",a:["Yes, arrows play like any attack","No — arrows can only be played from arsenal","Only with a bow equipped AND from hand"],c:1,x:"Arrows can only be played from the arsenal zone — the heart of Ranger play. Get them there first."}
];

window.TROPHIES = [
 {n:"Command and Conquer",r:"Majestic",w:40},{n:"Enlightened Strike",r:"Majestic",w:40},
 {n:"Art of War",r:"Majestic",w:40},{n:"Fyendal's Spring Tunic",r:"Majestic",w:40},
 {n:"Arknight Shard",r:"Legendary",w:10},{n:"Crown of Seeds",r:"Legendary",w:10},
 {n:"Heartened Cross Strap",r:"Legendary",w:10},
 {n:"Eye of Ophidia",r:"Fabled",w:3},{n:"Heart of Fyendal",r:"Fabled",w:3}
];
