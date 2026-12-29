// Everything the game's designer would want to tune lives here: items, recipes, building pieces, creatures, food, words.

export const G = { // shared state, filled in as the game runs
  mode: 'title', W: null, me: null, ents: new Map(), pl: new Map(), net: null, host: true,
  cfg: { gfx: 'high', sens: 1, vol: 0.7, music: 0.5, invert: false, look: { tunic: 0, hair: 0, style: 0 }, name: '' },
  now: 0, paused: false, freeLook: false,
};

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const hash = (x, z, s = 0) => { // whole-number hash, so every computer lays out exactly the same island
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export const DAY = 1200;        // seconds in a full day (20 minutes)
export const DAYLIGHT = 0.7;    // the first 70% of the day is light
export const isNight = t => t > 0.69 && t < 0.985;

export const DIFF = {
  easy: { n: 'Easy', hurt: 0.55, hp: 0.8, skill: 0, about: 'Creatures hit softer, and dying costs no skill.' },
  normal: { n: 'Normal', hurt: 1, hp: 1, skill: 0.05, about: 'The way Arcadia was planned.' },
  hard: { n: 'Hard', hurt: 1.4, hp: 1.25, skill: 0.1, about: 'Eat well, build walls, and learn to dodge.' },
};

// st: stack size · slot: where it is worn · kind: which skill it uses
export const ITEMS = {
  branch: { n: 'Branch', st: 50 }, stone: { n: 'Stone', st: 50 }, flint: { n: 'Flint', st: 50 }, wood: { n: 'Wood', st: 50 }, resin: { n: 'Resin', st: 50 },
  leather: { n: 'Leather', st: 50 }, bone: { n: 'Bone', st: 50 }, fat: { n: 'Deer fat', st: 20 }, meat: { n: 'Raw meat', st: 20 }, flax: { n: 'Flax', st: 50 },
  barley: { n: 'Barley', st: 50 }, bfeather: { n: 'Bronze feather', st: 50 }, hide: { n: 'Hide of the Calydonian Boar', st: 1 }, tusk: { n: 'Calydonian tusk', st: 5 },
  berries: { n: 'Wild berries', st: 20, food: { hp: 5, sp: 20, min: 10 } }, honey: { n: 'Honey', st: 20, food: { hp: 10, sp: 30, min: 15 } },
  gmeat: { n: 'Grilled meat', st: 20, food: { hp: 30, sp: 10, min: 20 } }, bread: { n: 'Barley bread', st: 20, food: { hp: 20, sp: 20, min: 20 } },
  stew: { n: "Hunter's stew", st: 10, food: { hp: 40, sp: 15, min: 25 } },
  axe: { n: 'Hand axe', st: 1, slot: 'hand', tool: 'axe', kind: 'axes', dmg: 9, chop: 10, cost: 7, rate: 0.62, reach: 2.3, block: 6, about: 'Cuts trees. Bigger trees take longer.' },
  hammer: { n: 'Hammer', st: 1, slot: 'hand', tool: 'hammer', kind: 'clubs', dmg: 5, cost: 6, rate: 0.6, reach: 2, block: 4, about: 'Hold it, then right click to choose what to build.' },
  club: { n: 'Club', st: 1, slot: 'hand', kind: 'clubs', dmg: 12, cost: 8, rate: 0.6, reach: 2.3, block: 9, about: 'A first weapon.' },
  torch: { n: 'Torch', st: 5, slot: 'hand', kind: 'clubs', dmg: 5, cost: 6, rate: 0.6, reach: 2.1, block: 4, light: 1, about: 'Wolves keep their distance from fire.' },
  spear: { n: 'Flint spear', st: 1, slot: 'hand', kind: 'spears', dmg: 20, cost: 8, rate: 0.56, reach: 3, block: 10, thrust: 1, about: 'Press G to throw it. Then go and fetch it.' },
  bow: { n: 'Hunting bow', st: 1, slot: 'hand', kind: 'bows', dmg: 0, cost: 7, bow: 1, about: 'Hold the left button to draw, let go to shoot.' },
  arrow: { n: 'Flint arrow', st: 100, ammo: 22 }, barrow: { n: 'Bronze-feather arrow', st: 100, ammo: 32 },
  shield: { n: 'Round shield', st: 1, slot: 'off', block: 26, about: 'Right click to block. Block at the last moment to stagger the attacker.' },
  armor: { n: 'Leather armor', st: 1, slot: 'body', armor: 0.25, about: 'Cuts damage by a quarter.' },
  cloak: { n: "Wolf-king's cloak", st: 1, slot: 'cape', armor: 0.08, quiet: 0.7, about: 'Your steps are softer, and wolves think twice.' },
  net: { n: 'Net', st: 1, slot: 'hand', tool: 'net', cost: 10, rate: 0.9, about: 'Left click to throw. It holds the hind only when she is wading, worn out, or has not noticed you.' },
  rattle: { n: 'Bronze rattle', st: 1, slot: 'hand', tool: 'rattle', cost: 4, rate: 1.2, about: 'Left click to shake it. The birds of the lake cannot bear the sound.' },
  pick: { n: 'Tusk pick', st: 1, slot: 'hand', kind: 'axes', dmg: 14, cost: 9, rate: 0.7, reach: 2.3, block: 6, about: 'Strong enough for the copper and tin of Crete.' },
};
for (const k in ITEMS) ITEMS[k].id = k;
const MANY = { branch: 'branches', stone: 'stones', bone: 'bones', bfeather: 'bronze feathers', tusk: 'tusks', hide: 'boar hide', net: 'nets', arrow: 'flint arrows', barrow: 'bronze-feather arrows' };
export const nameFor = (i, n) => n === 1 && i !== 'hide' ? ITEMS[i].n.toLowerCase() : MANY[i] || ITEMS[i].n.toLowerCase();

export const RECIPES = [
  { i: 'axe', q: 1, at: null, need: { branch: 5, stone: 4 } }, { i: 'hammer', q: 1, at: null, need: { branch: 3, stone: 2 } },
  { i: 'club', q: 1, at: null, need: { branch: 6 } }, { i: 'torch', q: 1, at: null, need: { branch: 1, resin: 1 } },
  { i: 'spear', q: 1, at: 'bench', need: { wood: 5, flint: 8, leather: 2 } }, { i: 'bow', q: 1, at: 'bench', need: { wood: 10, leather: 8 } },
  { i: 'arrow', q: 20, at: 'bench', need: { wood: 8, flint: 4 } }, { i: 'barrow', q: 20, at: 'bench', need: { wood: 8, bfeather: 4 } },
  { i: 'shield', q: 1, at: 'bench', need: { wood: 10, leather: 4 } }, { i: 'armor', q: 1, at: 'bench', need: { leather: 18, bone: 5 } },
  { i: 'net', q: 1, at: 'bench', need: { flax: 10, leather: 2 } }, { i: 'pick', q: 1, at: 'bench', need: { wood: 10, tusk: 1 } },
  { i: 'gmeat', q: 1, at: 'hearth', need: { meat: 1 } }, { i: 'bread', q: 1, at: 'hearth', need: { barley: 3 } },
  { i: 'stew', q: 1, at: 'hearth', need: { meat: 2, berries: 2, barley: 1 } },
];

// Building pieces. Each box is [x, y, z, half-width, half-height, half-depth] around the piece's own origin.
// ramp boxes slope from low (z = -depth) to high (z = +depth). snaps are the points that click together.
const c4 = (y, w = 1) => [[-w, y, -w], [w, y, -w], [-w, y, w], [w, y, w]];
export const PIECES = {
  floor: { n: 'Floor', need: { wood: 2 }, hp: 160, loss: .22, boxes: [[0, -.08, 0, 1, .08, 1]], snaps: [...c4(0), [0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0]] },
  wall: { n: 'Wall', need: { wood: 2 }, hp: 180, loss: .14, boxes: [[0, 1, 0, 1, 1, .09]], snaps: [[-1, 0, 0], [1, 0, 0], [-1, 2, 0], [1, 2, 0], [0, 0, 0], [0, 2, 0]] },
  half: { n: 'Half wall', need: { wood: 1 }, hp: 140, loss: .14, boxes: [[0, .5, 0, 1, .5, .09]], snaps: [[-1, 0, 0], [1, 0, 0], [-1, 1, 0], [1, 1, 0], [0, 0, 0], [0, 1, 0]] },
  window: { n: 'Window wall', need: { wood: 2 }, hp: 160, loss: .14, boxes: [[0, .45, 0, 1, .45, .09], [0, 1.8, 0, 1, .2, .09], [-.78, 1.2, 0, .22, .4, .09], [.78, 1.2, 0, .22, .4, .09]], snaps: [[-1, 0, 0], [1, 0, 0], [-1, 2, 0], [1, 2, 0], [0, 0, 0], [0, 2, 0]] },
  door: { n: 'Door', need: { wood: 4 }, hp: 160, loss: .14, boxes: [[-.8, 1, 0, .2, 1, .09], [.8, 1, 0, .2, 1, .09], [0, 1.93, 0, 1, .07, .09]], shut: [0, .92, 0, .6, .92, .06], snaps: [[-1, 0, 0], [1, 0, 0], [-1, 2, 0], [1, 2, 0], [0, 0, 0], [0, 2, 0]] },
  gable: { n: 'Gable', need: { wood: 1 }, hp: 140, loss: .14, boxes: [[.4, .35, 0, .6, .35, .09]], snaps: [[-1, 0, 0], [1, 0, 0], [1, 1, 0], [0, 0, 0]] },
  roof: { n: 'Tiled roof', need: { wood: 2 }, hp: 160, loss: .15, boxes: [[0, .5, 0, 1, .09, 1, 1]], rise: 1, roof: 1, snaps: [[-1, 0, -1], [1, 0, -1], [-1, 1, 1], [1, 1, 1], [0, 0, -1], [0, 1, 1]] },
  stairs: { n: 'Stairs', need: { wood: 3 }, hp: 160, loss: .18, boxes: [[0, 1, 0, .9, .12, 1, 1]], rise: 2, snaps: [[-1, 0, -1], [1, 0, -1], [-1, 2, 1], [1, 2, 1]] },
  column: { n: 'Column', need: { wood: 2 }, hp: 260, loss: .07, boxes: [[0, 1, 0, .2, 1, .2]], snaps: [[0, 0, 0], [0, 2, 0]] },
  fence: { n: 'Fence', need: { wood: 1 }, hp: 90, loss: .3, boxes: [[0, .5, 0, 1, .5, .07]], snaps: [[-1, 0, 0], [1, 0, 0]] },
  bench: { n: 'Workbench', need: { wood: 10 }, hp: 150, loss: .3, free: 1, boxes: [[0, .45, 0, .95, .45, .45]], snaps: [], use: 'Craft', about: 'Craft tools and weapons, and build within 20 paces of it.' },
  hearth: { n: "Hestia's hearth", need: { stone: 5, wood: 2 }, hp: 200, loss: 1, free: 1, ground: 1, boxes: [[0, .16, 0, .62, .16, .62]], snaps: [], use: 'Cook', light: 1, comfort: 1, about: 'Cook here. Rest near it under a roof. Must stand on the ground.' },
  bed: { n: 'Bed', need: { wood: 8, leather: 4 }, hp: 120, loss: .3, boxes: [[0, .28, 0, .55, .28, 1]], snaps: [], use: 'Sleep', comfort: 1, about: 'Sleep through the night, and wake here if you fall.' },
  chest: { n: 'Chest', need: { wood: 10 }, hp: 150, loss: .3, boxes: [[0, .35, 0, .6, .35, .38]], snaps: [], use: 'Open', about: 'Everyone in the world can open it.' },
  lamp: { n: 'Standing torch', need: { wood: 2, resin: 2 }, hp: 60, loss: .3, free: 1, boxes: [[0, .8, 0, .1, .8, .1]], snaps: [], light: 1, about: 'Light that wolves will not cross.' },
  table: { n: 'Table', need: { wood: 6 }, hp: 100, loss: .3, boxes: [[0, .4, 0, .9, .4, .5]], snaps: [], comfort: 1 },
  stool: { n: 'Stool', need: { wood: 2 }, hp: 60, loss: .3, boxes: [[0, .24, 0, .26, .24, .26]], snaps: [], comfort: 1 },
  rug: { n: 'Deerskin rug', need: { leather: 4 }, hp: 50, loss: .3, boxes: [], snaps: [], comfort: 1 },
  banner: { n: 'Banner', need: { flax: 4, wood: 1 }, hp: 50, loss: .3, boxes: [], snaps: [], comfort: 1 },
  jar: { n: 'Painted jar', need: { stone: 3, resin: 1 }, hp: 50, loss: .3, boxes: [[0, .4, 0, .26, .4, .26]], snaps: [], comfort: 1 },
  level: { n: 'Level ground', need: {}, free: 1, boxes: [], snaps: [], about: 'Flattens a small circle to the height you are standing at.' },
  raft: { n: 'Raft with hide sail', need: { wood: 20, resin: 6, hide: 1 }, hp: 900, loss: 0, water: 1, boxes: [[0, .05, 0, 1.6, .16, 2.4]], snaps: [], use: 'Set sail for Crete', about: 'Place it in shallow water, with a workbench on the shore nearby.' },
};
for (const k in PIECES) PIECES[k].id = k;
export const PIECE_ORDER = ['bench', 'hearth', 'floor', 'wall', 'half', 'window', 'door', 'gable', 'roof', 'stairs', 'column', 'fence', 'bed', 'chest', 'lamp', 'table', 'stool', 'rug', 'banner', 'jar', 'level', 'raft'];

export const MOBS = {
  deer: { n: 'Deer', hp: 10, sp: 2, run: 8.2, r: .5, see: 24, drops: [['meat', 1, 2], ['leather', 2, 3], ['fat', 1, 1, .7]] },
  boar: { n: 'Wild boar', hp: 15, dmg: 8, sp: 1.6, run: 6.4, r: .5, see: 13, drops: [['meat', 1, 2], ['leather', 1, 2], ['bone', 1, 1, .7]] },
  kobalos: { n: 'Kobalos', hp: 25, dmg: 6, sp: 2.2, run: 6.6, r: .35, see: 20, drops: [['resin', 1, 3]] },
  bird: { n: 'Stymphalian bird', hp: 20, dmg: 10, sp: 5, run: 9, r: .5, see: 52, drops: [['bfeather', 2, 4]] },
  wolf: { n: 'Wolf', hp: 35, dmg: 12, sp: 2.4, run: 7.4, r: .5, see: 26, drops: [['leather', 1, 2], ['bone', 1, 2]] },
  lycaon: { n: 'Lycaon, the wolf king', hp: 200, dmg: 25, sp: 3, run: 7.9, r: .9, see: 40, drops: [['cloak', 1, 1], ['leather', 4, 6], ['bone', 4, 6]] },
  hind: { n: 'The golden hind', hp: 40, sp: 2.2, run: 10.6, r: .55, see: 24, drops: [] },
  boss: { n: 'The Calydonian Boar', hp: 600, dmg: 25, sp: 4.2, run: 14, r: 1.7, see: 200, drops: [['tusk', 2, 2], ['hide', 1, 1], ['meat', 6, 6]] },
};

export const NODES = { // things you gather by hand
  branch: { n: 'Branch', give: [['branch', 1, 2]], again: 1 }, stone: { n: 'Stone', give: [['stone', 1, 2]], again: 1.5 }, flint: { n: 'Flint', give: [['flint', 1, 2]], again: 1.2 },
  berry: { n: 'Wild berries', give: [['berries', 1, 2]], again: 1 }, barley: { n: 'Wild barley', give: [['barley', 1, 2]], again: 1.5 },
  flax: { n: 'Flax', give: [['flax', 1, 2]], again: 1.5 }, hive: { n: 'Wild honey', give: [['honey', 2, 3]], again: 2 }, rattle: { n: 'Bronze rattle', give: [['rattle', 1, 1]], again: .5 },
};
export const TREES = [ // hp is how much chopping, wood is how many logs fall out
  { n: 'Oak', hp: 80, wood: [7, 10], r: .42, resin: 0, h: 7 }, { n: 'Stone pine', hp: 70, wood: [6, 9], r: .34, resin: .8, h: 9 },
  { n: 'Cypress', hp: 60, wood: [5, 7], r: .32, resin: .4, h: 9 }, { n: 'Olive', hp: 50, wood: [4, 6], r: .4, resin: 0, h: 4 }, { n: 'Young tree', hp: 20, wood: [2, 3], r: .16, resin: .15, h: 3 },
];

export const SKILLS = { axes: 'Axes', clubs: 'Clubs', spears: 'Spears', bows: 'Bows', block: 'Blocking', run: 'Running', swim: 'Swimming', sneak: 'Sneaking' };

export const HERMES = { // what Hermes says, in the order things happen
  wake: ["Up you get. The river Lethe has washed your memory clean, but the sea has washed you to Arcadia, so I'd call it even.", "I am Hermes. I carry messages, and I guide the dead. You are not dead yet, so today it's messages.", "Artemis rules these woods, and she has a labor for you. First, stay alive. Pick up branches and stones along the beach, press Tab, and make a hand axe."],
  axe: ['A fine axe. Now make a hammer, cut some young trees, and build a workbench. Hold the hammer and right click to choose what to build.'],
  bench: ["Now a hearth, with walls and a roof around it. Hestia looks after people who keep a fire. When it gets dark, you'll want her."],
  night: ['Night is coming. Wolves come out of the trees after dark. They hate fire, and they hate doors even more.'],
  hunt: ["You've slept in Arcadia and lived. Hunt deer and boar for leather, and make a spear, a bow and some armor. Eat three different foods, always."],
  explore: ['Look for my herms, the stone pillars with my face on them. A good likeness. The one past the river points to the temple of Artemis.'],
  temple: ['Artemis wants her golden hind brought here, unharmed. Heracles chased that animal for a whole year.', 'Follow the golden hoofprints. Weave a net from flax, which grows by the river. She is slow when she wades, so drive her to a ford and throw it there.'],
  caught: ['You have her! Walk her back to the temple. Gently. Artemis is watching.'],
  returned: ["Artemis is pleased, which is rare. Now the boar. A king named Oeneus once forgot her at harvest time, and she has never forgotten that.", 'Lay the first fruits he owed her on the altar in the north: 5 barley, 3 honey and 2 deer fat. Then get ready to run.'],
  boss: ["He charges straight. Stand in front of a standing stone, and don't be there when he arrives."],
  victory: ['Well, well. The Calydonian Boar. His hide will make a sail, and his tusks will make a pick.', 'Build a raft in shallow water with a workbench on the shore. Crete is waiting, and Poseidon has a complaint about a bull.'],
};

export const CODEX = {
  hermes: { n: 'Hermes', r: 'Mercury', t: "Messenger of the gods, and the one who leads the dead down to the Underworld. Greeks set up herms, stone pillars topped with his head, along roads and at boundaries. That is why they guide you here." },
  lethe: { n: 'Lethe', r: 'Lethe', t: 'One of the rivers of the Underworld. The dead drank from it and forgot the lives they had lived.' },
  hestia: { n: 'Hestia', r: 'Vesta', t: 'Goddess of the hearth. In a Greek home the fire was hers, and she received a share of every household offering.' },
  artemis: { n: 'Artemis', r: 'Diana', t: 'Goddess of the hunt and of wild places, and the twin sister of Apollo. Arcadia, a land of mountains and forests, was full of her shrines.' },
  hind: { n: 'The golden hind', r: 'Cerynitian Hind', t: "A deer with golden horns, sacred to Artemis. For his third labor, Heracles had to bring her back alive. He hunted her for a year and finally took her as she was about to cross the river Ladon. He used an arrow. You get a net, which Artemis prefers." },
  boar: { n: 'The Calydonian Boar', r: 'Aper Calydonius', t: 'King Oeneus of Calydon offered the first fruits of the harvest to every god except Artemis. She sent this boar to wreck his land. Ovid says its breath burned the leaves. In the myth it lived in Calydon; the game moves it to Arcadia.' },
  atalanta: { n: 'Atalanta', r: 'Atalanta', t: 'The huntress whose arrow drew the first blood from the Calydonian Boar. Meleager killed it, and gave her the hide because she had struck first.' },
  birds: { n: 'Stymphalian birds', r: 'Stymphalides', t: 'They crowded the lake of Stymphalus in Arcadia, and some said they shot their bronze feathers like arrows. Heracles could not reach them until Athena gave him a bronze rattle made by Hephaestus. The noise drove them into the air.' },
  lycaon: { n: 'Lycaon', r: 'Lycaon', t: 'A king of Arcadia who insulted Zeus at his own table. Zeus turned him into a wolf. His name is close to lykos, the Greek word for wolf.' },
  kobalos: { n: 'Kobaloi', r: 'Cobali', t: 'Mischievous little spirits of Greek country tales, fond of tricks and stealing. They kept company with Dionysus.' },
};

export const TUNICS = [['Terracotta', 0xb9502f], ['Aegean', 0x2f6f8f], ['Olive', 0x6d7a35], ['Saffron', 0xd49a2c], ['Wine', 0x7a2f4a], ['Undyed', 0xe6dcc4]];
export const HAIRS = [['Black', 0x241a14], ['Brown', 0x5a3a22], ['Bronze', 0x9a6a35], ['Gray', 0x8d8a84]];
export const STYLES = ['Short', 'Long', 'Bearded', 'Braided'];
export const cleanName = v => String(v || '').replace(/[^A-Za-z0-9 _-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
