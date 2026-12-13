// Deterministic island simulation. Runs identically in Node and the browser.
// Rules: no Math.random, no Date, no trig/exp in the step path; all state lives in
// the JSON-serialisable world object so save -> load -> continue == continue.

export const SIM_VERSION = 132;
export const TICK_MS = 10000;            // 1 game hour = 10 real seconds
export const HOURS_PER_DAY = 24;
export const DAYS_PER_SEASON = 90;
export const DAYS_PER_YEAR = 360;
export const TICKS_PER_DAY = HOURS_PER_DAY;
export const TICKS_PER_YEAR = DAYS_PER_YEAR * HOURS_PER_DAY; // 8640 ticks = 1 real day
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const MAP = 64;

export const T = { WATER: 0, SAND: 1, GRASS: 2, FOREST: 3, FIELD: 4, BUILD: 5, ROAD: 6 };

// Balance knobs
const SPEED = 3;             // tiles per hour
const FIELD_YIELD = 260;     // food per field per harvest (x harvest factor)
const GROW_DAYS = 80;
const HOUSE_COST = 15;       // wood
const HOUSE_WORK = 16;       // hours
const HOUSE_CAP = 6;
const TREE_MAX = 12;
const CHOP = 4;
const WILD_CAP = 300;
const WILD_REGEN = 8;
const FUEL_PER_HOUSE = 0.3;  // wood per winter day
const SPOIL = 0.0005;        // share of sheltered food lost per day
const SPOIL_OPEN = 0.002;    // share lost per day from food heaped in the open (~50% a year)
const HOME_STORE = 150;      // food each house keeps dry in its rafters
const GRANARY_CAP = 2500;    // food a granary keeps dry
const GRANARY_COST = 30;     // wood
const GRANARY_WORK = 24;     // hours
const FISH_CAP = 240;        // fish in the shallows around the island
const FISH_REGEN = 5;        // per day, spring to autumn (2 in winter)

export const TECHS = {
  fire:     { name: 'Fire',      added: '2026-11-14T20:14Z', desc: 'A hearth at the heart of the village. Warmth, light, cooked food.', req: [] },
  shelter:  { name: 'Shelter',   added: '2026-11-14T20:14Z', desc: 'Timber houses keep families together through winter.', req: ['fire'] },
  gather:   { name: 'Gathering', added: '2026-11-14T20:14Z', desc: 'Berries, roots and nuts foraged from the wild.', req: ['fire'] },
  farming:  { name: 'Farming',   added: '2026-11-14T20:14Z', desc: 'Grain planted in spring, harvested before the frost.', req: ['gather'] },
  woodcut:  { name: 'Woodcutting', added: '2026-11-14T20:14Z', desc: 'Stone axes fell trees for timber and firewood.', req: ['fire'] },
  fishing:  { name: 'Fishing',   added: '2026-11-14T20:33Z', desc: 'Spears and lines cast from the beach. Food in every season, even winter.', req: ['gather'] },
  granary:  { name: 'Granaries', added: '2026-11-14T20:47Z', desc: 'Raised timber stores keep grain dry and safe from rot and mice.', req: ['farming', 'woodcut'] },
  hunting:  { name: 'Hunting',   added: '2026-11-14T22:21Z', desc: 'Ash spears with flint points. Pairs of hunters track boars to their lair and, in winter, the wolves to their den. Meat for the pot, hides for the doorways.', req: ['gather', 'woodcut'] },
  fencing:  { name: 'Fences',    added: '2026-11-15T00:13Z', desc: 'Hazel rods woven between stakes around the fields by the woods. Most nights they turn the boars away; they rot, blow down and must be mended.', req: ['farming', 'woodcut'] },
  midsummer: { name: 'Midsummer', added: '2026-11-15T00:30Z', desc: 'On the longest day work stops early. A great bonfire, a feast from the stores, a ring dance until late, and couples pledged in the firelight.', req: ['fire', 'farming'] },
  race:     { name: 'Midsummer race', added: '2026-11-24T21:12Z', desc: 'Before the feast the young of the island, from nine to thirty, line up by the bonfire, run out to a hazel stake across the open grass, slap it and run back. The whole village shouts them home. The winner wears an oak-leaf wreath for the rest of the night, and a single winner of age seldom goes home unpledged. Win three times and the island calls you the Swift.', req: ['midsummer'] },
  paths:    { name: 'Footpaths', added: '2026-11-15T01:30Z', desc: 'Nobody lays them out: the grass the islanders cross every day is trodden down to bare earth. Walking is quicker on a path, and the woods cannot creep back over it. Unused paths grass over.', req: ['shelter'] },
  burial:   { name: 'Burying ground', added: '2026-11-15T01:59Z', desc: 'A low ring of stones near the village where the dead are laid in rows, each under a mound and a marker. The morning after a death the family stands at the graveside.', req: ['shelter'] },
  herbs:    { name: 'Herb lore', added: '2026-11-15T05:00Z', desc: 'Willow bark and bitter leaves from the edge of the woods, dried in bundles under the eaves. One healer goes from bed to bed: a tended fever is half as deadly, a tended wound closes sooner. The basket passes on when the healer dies or grows old.', req: ['gather'] },
  farisle:  { name: 'The far isle', added: '2026-11-17T22:26Z', desc: 'Another isle lies beyond the sea haze, and its people can see a big midsummer fire. Some years a dugout full of strangers paddles over for the dance. They trade hides for grain, and now and then one of them stays to marry an islander who had nobody at home; once the island is crowded, a restless islander may sail away with them.', req: ['midsummer', 'fishing'] },
  foghorn:  { name: 'Fog horn', added: '2026-11-17T21:42Z', desc: 'A great whelk shell from the beach with its tip knocked off. On fog days the oldest islander who can stand keeps by the hearth and blows it every little while. Within earshot nobody is alone: a wolf will not single out someone who can call back to the horn. Someone lost in the grey can follow the sound home.', req: ['fire', 'fishing'] },
  tales:    { name: 'Winter tales', added: '2026-11-18T01:02Z', desc: 'On the longest night of the year the whole island sits close round the hearth, children in front, and the eldest tells a tale from the island\'s own past: the landing, the dead in the burying ground and what they did, how the named got their names, what the fog can do. A new tale each winter. Once the fog has been told of, the children keep close to the houses when it comes in.', req: ['fire', 'burial'] },
  dogs:     { name: 'Dogs', added: '2026-11-18T00:21Z', desc: 'A wolf cub raised by the hearth that never went back to the woods. Each grown dog keeps at the heels of one islander and sleeps across their doorway. It flies at a wolf that springs on its owner, barks the village awake when the pen is raided, keeps the goats from straying, follows a scent through the fog and snaps up rats. A litter most springs, as many as the scraps can feed.', req: ['hunting'] },
  pottery:  { name: 'Pottery', added: '2026-11-21T00:12Z', desc: 'Clay dug from the bank above the beach, coiled into big-bellied jars and fired in a domed kiln of turf and clay. One potter digs, shapes a jar a day in dry weather and fires them in batches; some crack in the fire. Grain sealed in a jar under a lid of clay is out of reach of the rats. Jars break with use and must be made again.', req: ['granary', 'fire'] },
  watch:    { name: 'Beach watch', added: '2026-11-21T02:39Z', desc: 'Robbed twice by the far isle, the village keeps watch. On autumn and early-winter nights one islander in turn sits up by a driftwood fire on the beach below the granary and watches the sea. A dugout seen coming in is shouted at with a burning branch and turns back before it lands. The fire keeps the wolves off; the watcher sleeps late the next morning.', req: ['fire', 'farisle'] },
  wading:   { name: 'The shallows', added: '2026-11-21T11:20Z', desc: 'On hot summer afternoons the children are let off down to the beach below the village. They wade in to the knee, shriek at the cold, splash each other and feel in the wet sand with their toes for cockles, which they carry home in their shirts. The beach is close to the houses, but the sea pulls harder than it looks, and now and then someone grown has to go in after a child who went too far.', req: ['fishing'] },
  snowmen:  { name: 'Snowmen', added: '2026-11-21T04:41Z', desc: 'When the snow lies deep the children are sent out of the smoke and onto the green by the hearth. They roll it into balls, stack three, and give each figure pebble eyes, a stick nose and a name: often the name of someone the island tells of. Up to three stand at once, the rest of the snow goes in fights. They keep all winter and slump into the mud in the first warm days of spring.', req: ['fire'] },
  gifts:    { name: 'Peace gifts', added: '2026-11-21T03:05Z', desc: 'The far isle has thin years, and in a thin year its dugout comes back by night for the granaries. Once robbed, the islanders learn the signs: guests who come to midsummer with sharp cheekbones and nothing to trade. Before they push off at first light each one is given a sack of grain to carry home, and that autumn nobody comes by night.', req: ['farisle'] },
  canoe:    { name: 'Dugout', added: '2026-11-21T06:13Z', desc: 'A tall oak felled above the beach, its back burnt out with small fires and scraped hollow with shell adzes, a little each dry day. Pushed into the sea it carries one islander past the surf to the deep water, where the shore fishers cannot reach and the big fish are. Out on calm days from spring to autumn, home by mid-afternoon. A storm can drag it off the sand and smash it, and in time the sun splits it, and a new oak must be felled.', req: ['fishing', 'farisle', 'woodcut'] },
  coppice:  { name: 'Coppice', added: '2026-11-21T07:01Z', desc: 'A hazel cut low sends up a ring of straight poles from the stump. Trees felled near the village are left as stools instead of grubbed out; the fields and houses go round them and the goats and deer are kept off. A stool grows back to a stand of poles in a year or two, far faster than a wild tree, so there is still wood in reach of the hearth when the fields have eaten the woods.', req: ['woodcut'] },
  hedges:   { name: 'Hedges', added: '2026-11-21T09:42Z', desc: 'Slips of hawthorn dug from the wood\'s edge and set a hand apart along the fields by the trees, in autumn and winter while the thorn sleeps. For three years a hedge is only twigs behind the wattle; then it is a wall of thorn that turns nearly every boar and keeps the goats out of the grain. It costs no timber, does not rot and stands up to storms, so the fence behind it is left to fall. Only fire kills it.', req: ['fencing'] },
  laying:   { name: 'Hedge laying', added: '2026-12-11T21:41Z', desc: 'An old hawthorn hedge gone up into thin grey trunks is cut back into a wall. Each stem is cut nearly through at the foot with a billhook and bent over along the line, still joined by a strip of bark, so it lives and sprouts all along its length; stakes are driven between and the tops bound with hazel. A day\'s work in autumn or winter for one field edge, and the hedge holds at once. In twenty years it has grown up thin again and must be laid again.', req: ['hedges'] },
  saltpan:  { name: 'Salt pan', added: '2026-12-12T12:45Z', desc: 'A shallow pan scraped out of the sand behind the jetty and lined with puddled clay, with a gap in its seaward lip. At the spring tides, new moon and full, the sea runs in and the gap is stopped with turf. Then the sun and the wind do the work: a few hot days in summer, more in spring and autumn, and the brine goes thick and leaves a grey-white crust that is raked up into baskets. Rain thins the brine and melts a crust left lying; a storm tide fills the pan with sand. The far isle\'s salt runs out every winter. The pan\'s lasts.', req: ['landing'] },
  whale:    { name: 'Whales', added: '2026-11-21T10:08Z', desc: 'Once in a few years a long storm drives a whale onto the sand. The morning after, everyone who can hold a flint knife goes down to the beach and cuts: strips of meat for the stores, blubber for the fires. In three days it begins to stink and the gulls and the tide take what is left; the great ribs stay on the beach for good.', req: ['fishing'] },
  smudge:   { name: 'Smudge fires', added: '2026-11-21T11:57Z', desc: 'Twice blackened by a late frost, the village fights back. When a spring cold snap settles in and the evenings turn clear and still, the young and strong carry damp straw and green wood out between the rows at dusk and keep small fires smouldering till dawn. The smoke lies low over the young grain like a blanket and the frost mostly cannot settle under it. It costs firewood and a night\'s sleep; the smudgers lie in late the next morning.', req: ['fire', 'farming'] },
  frost:    { name: 'Late frost', added: '2026-11-21T10:44Z', desc: 'Some springs the cold comes back after the sowing. On a still, clear night the frost settles on the fields, and by morning the young green shoots have gone black and limp. Grain killed while it is still short has to be dug over and sown again; grain already knee-high only has its leaf tips burnt. Nobody on the island yet knows how to read a frost coming.', req: ['farming'] },
  moon:     { name: 'Moon lore', added: '2026-11-21T12:31Z', desc: 'The moon fills and empties every thirty days, twelve times a year. Sitting up night after night by the beach fire, the watchers learn what the far isle already knew: a dugout only comes in when the moon is dark, or under a fog. A notch is cut in the doorpost of the granary for each night, and on bright nights the beach fire is left unlit and the watcher sleeps in a bed. Fog still keeps somebody down by the water.', req: ['watch'] },
  rust:     { name: 'Grain rust', added: '2026-11-21T13:07Z', desc: 'In a warm, wet summer orange flecks come up on the leaves of the grain, like rust on a blade. Wet days and wind carry it from a spotted field to the fields beside it, and wherever it sits the ears fill thin and light. Hot dry weather stops it; the harvest or the autumn frost ends it for the year. Fields packed side by side lose the most. Nobody on the island yet knows how to stop it spreading.', req: ['farming'] },
  rogue:    { name: 'Rogueing', added: '2026-11-21T14:42Z', desc: 'After a bad rust year the islanders treat sick grain the way the healer treats a fever: keep it apart from the well. A day or two after orange flecks are seen in a field, idle hands walk its rows, pull every spotted plant up by the roots and carry the armfuls off to burn. The field gives a little less, but the rust goes no further from it. Once every spotted field is pulled clean, the outbreak is over. The faster the rows are walked, the fewer fields it reaches.', req: ['rust'] },
  bees:     { name: 'Bees', added: '2026-11-21T15:23Z', desc: 'A wild swarm found humming in a hollow tree, the log sawn off and stood up by the houses with a flat stone on top. The bees work the flowers from spring into autumn. When a hive grows crowded in late spring, half of it swarms; caught in time, it fills a new log. In late summer someone takes the honey with a smoking brand and leaves the bees enough to eat through the winter. A poor summer or a long hard winter can starve a hive. Honey dresses wounds, and at midsummer it is poured out as mead.', req: ['woodcut'] },
  lone:     { name: 'The lone wolf', added: '2026-11-21T16:37Z', desc: 'Years of spears have kept the pack at the den down to two, and a young wolf driven out of it has no pack to run with. It stays near the village, lies up in a thicket by the fields and walks the treeline by day, when the pack sleeps. It takes goats that stray and springs on anyone working alone. While it lives every hunt goes after it, and the pack at the den is left to grow. If nobody kills it, in a few years it moves on.', req: ['hunting'] },
  lore:     { name: 'Sky lore', added: '2026-11-21T20:43Z', desc: 'The eldest has sat out a lifetime of storms and at dusk reads the sky over the sea: a red sky in the west with mares\' tails high up, a long swell under a flat sea, gulls coming in off the water, hearth smoke that beats down instead of rising. When the signs say a storm by morning the village works on into the dark: the ripe grain is cut by firelight, and ropes weighted with stones are thrown over every roof so the wind cannot lift the thatch. The signs are not always right, and some storms come without any.', req: ['fire', 'shelter'] },
  muck:     { name: 'Muck', added: '2026-11-21T21:34Z', desc: 'Dung forked out of the goat pen goes on a heap beside it, with the hearth ash and the kitchen scraps, and steams there through the winter. After the harvest it is carried out in baskets and forked over the bare fields, nearest the pen first. Every harvest tires the ground a little, and a mucked field gets its strength back, so the fields by the pen stay heavy while the far ones, which the heap never reaches, stand thinner year by year. The more goats, the bigger the heap.', req: ['goats', 'farming'] },
  cheese:   { name: 'Cheese', added: '2026-11-22T02:52Z', desc: 'Half the summer milk goes into the pails instead of the cups. It is curdled, pressed in a wicker basket under a stone and set out on a rack of hazel rods by the goat pen, where the rounds dry and harden and keep for months. On the bitter days of winter, and whenever the woodpile is bare, rounds come down off the rack and are shared out by the fire among the small children and the old, and the cold reaches them less than half as hard.', req: ['goats'] },
  footrot:  { name: 'Foot rot', added: '2026-11-21T22:51Z', desc: 'After days of rain the goat pen turns to a wallow of mud and dung, and the hooves go soft in it. A goat starts holding up a foot and hobbling on three; the hoof is grey and stinking between the claws. Lame goats lie in the straw and will not go out to graze, give no milk and kid no more, and a few never stand up again. It passes from hoof to hoof through the mud, fastest when the pen is wet and crowded, and goes when the ground dries. Nobody yet knows what to do for it.', req: ['goats'] },
  paring:   { name: 'Hoof paring', added: '2026-11-21T23:32Z', desc: 'A little hurdle fold against the goat pen, with a dry straw floor. A day after a goat starts to limp it is caught, the soft grey horn is pared back with a flint to clean hoof, the foot is washed in sea water or the healer\'s willow-bark brew, and the goat is put in the fold until it walks sound. Out of the mud it passes the rot to nobody and mends in days instead of weeks; caught early, an outbreak stops at a goat or two.', req: ['footrot'] },
  cloak:    { name: 'Wolf-skin cloak', added: '2026-11-22T00:06Z', desc: 'The pelt of a lone wolf, bigger and paler than any from the den, scraped, rubbed with ash and brains and worn over the shoulders by the one whose spear killed it. No wolf will single out someone who walks in a wolf\'s skin. When the wearer dies the cloak goes to the eldest child, or to the widow or widower; with nobody to take it, it is laid in the grave.', req: ['lone'] },
  squall:   { name: 'Squalls', added: '2026-11-22T02:14Z', desc: 'Out past the surf the weather turns faster than anyone on the beach can see. On a hot afternoon, or in autumn, or the day before a storm, a black squall can come down on the deep water in minutes: wind, slanting rain and a short steep sea. The one in the dugout turns for home and fights the paddle; the village runs down to the landing to watch. Some come in through the surf with the catch thrown over the side, some are rolled over and swim for it, and the sea keeps a few. Nobody has an answer for it yet.', req: ['canoe'] },
  crows:    { name: 'Rooks', added: '2026-11-22T03:27Z', desc: 'A flock of rooks from the woods that comes down by day on new-sown fields to dig out the seed, and on the ripe grain to strip the ears. A field picked bare of its seed has to be sown again. The flock grows a little every year with the fields.', req: ['farming'] },
  scaring:  { name: 'Bird-scaring', added: '2026-11-22T03:27Z', desc: 'Two flat boards tied loosely with a thong, swung so they clap like a breaking branch. When the rooks come down on the grain the children run out with clappers and stones and shout until the flock lifts and goes back to the trees for a while. A flock driven off often enough in a year loses some of its birds to other woods.', req: ['crows'] },
  scarecrow: { name: 'Scarecrows', added: '2026-11-24T22:42Z', desc: 'Two poles lashed in a cross and driven into the middle of a field, stuffed with straw, a turnip-pale head and an old hide hung on the arms to flap in the wind. A flock that wheels in over the rows sees a man standing there and goes on to a field nobody is guarding. Rooks are not fools: every time they are turned away they look a little longer, and in a few weeks one lands on its head and the rest come down around it. Then it has to be pulled up and stood somewhere new, where they have not seen it yet. One dressed in a hide frightens them longer than one in straw.', req: ['scaring'] },
  foglore:  { name: 'Fog signs', added: '2026-11-22T04:18Z', desc: 'The sky reader learns the fog as well as the storm. On the evening before a sea fog the wind dies away, the sea lies flat and oily, the far isle stands up sharp and close, and the dew comes down heavy before dark. When the eldest says "fog by morning", the goats stay shut in the pen next day and the small children and the old are kept by the houses, so the wolves that walk in the grey find nothing to take. Once the fog is down, anyone can see it, and the goats stay in until it lifts. Some fogs come in with no sign the evening before.', req: ['lore', 'goats'] },
  drought:  { name: 'Dry spring', added: '2026-11-22T04:45Z', desc: 'The spring by the village is fed by the rain. A hot, dry summer draws it down, and the more mouths there are the faster it goes, until one morning there is only cracked mud between the stones. Then the water comes from a deep pool in the woods, a long walk each way with a skin bag, or a jar once there is a potter. On a day with too few carries the small children and the old go thirsty and some sicken, and the goats give less milk. The autumn rains fill the spring again. Nobody has an answer for it yet.', req: ['fire'] },
  bear:     { name: 'The bear', added: '2026-11-24T20:06Z', desc: 'Some summers, when the bees are heavy with comb, a brown bear wades over the sand bar from the far isle at low tide and lies up in a thicket near the village until the first frosts. On quiet nights it comes out of the trees for the honey logs and the cheese rack: it tears the comb out with its claws, sometimes knocks a log over and splits it, and pulls the rounds off the rods. If a dog barks or someone sleeping nearby wakes, they run out with a burning brand and shout it back into the dark, and now and then it turns and swipes before it goes. A bear nobody kills comes back. Nobody has an answer for it yet.', req: ['bees'] },
  bearpit:  { name: 'Bear pit', added: '2026-11-25T21:15Z', desc: 'A pit as deep as a man is tall, dug between the bee logs and the trees the bear comes out of, with a wattle hurdle over it while no bear is on the island. When the clawed prints come in off the bar again, the hunters drive sharpened stakes into its floor and hide it under hazel rods and turf. A bear walking in for the comb may go straight through it, and in the morning the spears finish it from the rim: meat for the stores, a great skin for one hearth. A wary bear smells the fresh earth and goes round, and a child running about in the dark can find it too.', req: ['bear', 'hunting'] },
  seals:    { name: 'Seals', added: '2026-11-24T20:41Z', desc: 'Grey seals that followed the dugout in from the deep water. They haul out on a quiet beach out of sight of the village, lie on the sand groaning to each other, and slide into the sea when anyone comes near. They eat from the same deep water as the dugout all year round, and every early winter they pup on the sand, so the herd grows and the catch out past the surf grows thin.', req: ['canoe'] },
  sealing:  { name: 'Sealing', added: '2026-11-24T20:41Z', desc: 'When the white pups are on the sand in early winter, a hunter walks out with a short blackthorn club and keeps between the seals and the sea. Most days they all flop into the water first; now and then one is taken and carried home: meat for the pot, blubber for the fires and a thick grey skin. An old bull may rear up and bite. After each try the herd keeps to the water for days, and it is never taken below eight, or it would not come back. A sealskin sewn up and blown full like a bladder rides in the dugout, and whoever a squall rolls into the sea hangs on to it; the sea keeps far fewer. A float perishes after a few years and is sewn again.', req: ['seals', 'hunting'] },
  goats:    { name: 'Goats', added: '2026-11-17T20:22Z', desc: 'A wattle pen beside the village and a child with a crook. The herd grazes the open grass by day and eats the saplings back, gives milk in spring and summer, eats spare grain in winter, and the surplus goes to the pot in autumn. Unminded goats get into the young grain; in fog the wolves come for them.', req: ['fencing'] },
  stones:   { name: 'Standing stones', added: '2026-11-25T03:47Z', desc: 'A ring of eight stakes on open grass away from the houses, and grey boulders as long as a man lying on the shore. Every summer, once the grain is in and the stores are full, the strongest go down with ropes of plaited hide and an armful of logs, lever one boulder onto the rollers and drag it up to the ring, a few steps at a time, moving the back log to the front as they go. A pit is dug, the stone tipped in and hauled upright, and that night there is a feast in the ring. Each stone is raised for one of the dead. Now and then it slews off the logs onto a foot.', req: ['burial', 'midsummer'] },
  vigil:    { name: 'The night at the stones', added: '2026-11-26T07:51Z', desc: 'In the first autumn after turning thirteen, on a clear night near the full moon, a child of the island walks out to the standing stones after supper with a cloak and a heel of bread. The eldest goes as far as the ring and turns back. The child sits alone till first light by a stone raised for one of the dead, a small fire in the middle of the ring, and walks home at dawn to the first bowl at the hearth, counted among the grown. An owl, a howl in the woods or a stone that seems to lean in the firelight sends some running home in the dark; they must sit it again, and nobody is pledged to one who ran until they have.', req: ['stones'] },
  feud:     { name: 'Feuds', added: '2026-11-25T20:06Z', desc: 'Two households next door to each other fall out over something small: goats in the young grain, a trip at the race, comb gone from the bee log, a stone thrown at a dog. Then they stop speaking. A thorn branch lies across each doorstep, they sit apart at the fire, and no child of one is married to a child of the other. Now and then it comes to blows and somebody is laid up for a few days. It can last for years, and it ends at a graveside if nothing ends it sooner.', req: ['fire'] },
  peacecup: { name: 'The peace cup', added: '2026-11-25T20:06Z', desc: 'At midsummer or on the longest night the eldest who is not of either house brings the two heads of a feud into the firelight and makes them drink from one bowl, mead if there is any, in front of everyone. Once it has worked, it is the custom: a quarrel is brought to the next gathering and nearly always ended there, and fewer of them come to blows while they last. Often a match between the two houses seals it.', req: ['feud', 'midsummer'] },
  incomers: { name: 'Incomers', added: '2026-11-25T20:38Z', desc: 'The far isle is small and stony, and some springs a household there has nothing left to stay for: a thin year that ate the seed grain, a house burnt in the winter, a husband lost at sea, a match a father will not allow. They load their dugout with bundles and a pot of embers and come over by day. While the granaries are full and the island has room, the eldest takes them in. They sleep where there is space until a house is raised for them, their dugout is broken up for its roof-beams, and their children grow up to marry island children.', req: ['farisle'] },
  loom:     { name: 'Spinning and weaving', added: '2026-11-25T21:44Z', desc: 'Each spring, when the goats moult, the herder combs the loose winter coats out of them with a bone comb. The children and the old spin the hair into yarn on drop spindles, a stone whorl twirling on a thread, in every idle moment. One weaver keeps an upright loom against the wall of their house, the warp threads pulled straight by hanging weights, and on winter days and wet days the cloth grows on it a finger at a time. A blanket on every bed means a house keeps warm on less firewood, and the cold reaches the small and the old less hard. Blankets wear through in a few years and have to be woven again.', req: ['goats'] },
  surge:    { name: 'Storm tides', added: '2026-11-26T00:44Z', desc: 'Twice a month, at new moon and full moon, the tide runs higher than on other days. When a gale out of the sea comes on top of such a tide, the water does not stop at the sand: it pours over the low ground behind the beach, through the hedges and over the nearest fields. In a day it drains away, and leaves the earth grey and crusted with salt. Grain sown in it comes up yellow and dies, so a drowned field lies bare until enough rain has fallen to wash the salt back out, most of a year. The tide line is left heaped with wrack and driftwood. Nobody has an answer for it yet.', req: ['farming'] },
  ale:      { name: 'Ale', added: '2026-11-26T06:44Z', desc: 'Grain that gets wet in the jar sprouts; dried by the fire, cracked on a flat stone and steeped in hot water, it turns sweet, and a few days later it froths and turns to ale. One brewer keeps a wooden vat against the wall of their house and mashes a sack of the spare grain whenever the jugs run low. Ale is poured at midsummer and on the night the last sheaf comes in, the harvest home, when the whole village sits up late round the hearth. When the spring fails the children drink small ale and fewer skins have to come in from the pool. Ale goes sour in the summer heat, and a jug too many can turn words into blows.', req: ['pottery'] },
  well:     { name: 'The well', added: '2026-11-26T11:43Z', desc: 'The water of the spring does not come from the stones but up from under them. Once the spring has failed, it is dug down in the dry of the year while the water is low: one islander in the shaft with a digging stick, another hauling up the clay in a basket, the sides lined ring on ring with round stones from the beach. A ring is dug in a summer when the water gets down near the bottom, four at most before the rock. Each ring lets the spring fall further before there is only mud, and past two rings a sweep pole on a forked post dips the bucket. A wet side can slump in on the digger. More mouths draw it down faster, and in a long hot summer the deepest well can still go dry.', req: ['drought'] },
  wreck:    { name: 'Castaways', added: '2026-11-26T12:19Z', desc: 'Some autumn and winter gales out of the open sea throw up more than weed: the broken planks of a boat from no shore anyone on the island knows, and now and then someone still alive among them, face down in the surf and blue with cold. The morning after, whoever walks the beach first runs for help, and two of them carry the stranger up between them to the herb-healer\'s fire. Out on the sand in winter the cold kills in hours, so a long walk can come too late; the drowned are buried with the island\'s own. Those who live stay. For a year they have only their own name and a few island words; after that they can tell where the sea took them from. The planks are dragged up above the tide line and the ribs of the boat are left on the sand.', req: ['fishing'] },
  tracks:   { name: 'Tracks in the snow', added: '2026-11-26T17:34Z', desc: 'Once the snow stops falling, everything that walks on the island writes it down: the paired slots of deer, the round pads of wolves, the trough a boar ploughs. The prints can be read for a day and a half, until new snow fills them or a thaw takes them. At first light the best hunter goes out to read them. Wolf prints right up to the doors or the goat pen mean the pack came in close in the night, and the village keeps by the houses and is in by mid-afternoon. A hunt that sets out while the prints are fresh follows them straight to the beast and comes home with it more often, and the deer can be hunted on a fresh trail in winter too.', req: ['hunting'] },
  thornfold: { name: 'Thorn fold', added: '2026-11-26T18:01Z', desc: 'Blackthorn brush cut at the wood\'s edge and heaped against the back wall of the goat pen, spines outward, where the winter wolves break in. A full fold turns nearly every wolf. It does not grow like a hedge: it rots and settles and blows about, and a wolf that forces its way through drags half of it out, so every autumn and winter it is cut again and heaped back up.', req: ['goats', 'hedges'] },
  cough:    { name: 'Whooping cough', added: '2026-11-25T00:43Z', desc: 'A cough that comes in long fits until the child cannot breathe, then a great whooping gasp. Every settler had it as a child far over the sea, and anyone who has had it never takes it again, so it waits until enough children have been born who never have. Then it goes through them in a few weeks, in the house and wherever they play together. The big children are kept by the door; a mother sits at home with a coughing baby. It is the babies it kills. Nobody has an answer for it yet.', req: ['fire'] },
  landing:  { name: 'Trading jetty', added: '2026-11-28T20:28Z', desc: 'A row of oak posts hammered into the sand at low tide below the hearth, running out into the water, with planks pegged along the top, and a thatched lean-to on the beach to keep the goods dry. On calm summer mornings a trading dugout comes over from the far isle, ties up at the end and lays its goods out under the shelter until mid-afternoon: hides, baskets of salt, axe heads of a hard grey stone the island does not have, strings of amber. They want jars and ale, which they cannot make, and grain. In a thin year over there a sack of grain buys twice as much; in a good year they drive a hard bargain. Salted meat and fish keep twice as long, a good axe fells a tree in two hours instead of three until it wears down, and amber is hung round the neck of a bride.', req: ['farisle', 'woodcut'] },
  street:   { name: 'The street and the hall', added: '2026-11-28T21:47Z', desc: 'Once the ring of houses round the hearth is full, the eldest paces out a straight way from the fire across open ground and drives in a stake at the far end. The turf is cut off it a stretch at a time, trees in the way come down, and the bare earth is beaten flat and edged with stones from the beach. New houses no longer go wherever there is room: they are raised in rows along both sides, a doorway every other step. Beside the first stretch, nearest the fire, a long hall of oak posts goes up with a thatched roof and a fire down the middle. On the longest night the whole island sits in it out of the wind, snow or no snow, and the tale is told there; quarrels are brought to its fire for the peace cup. When every plot along the street is taken, it is run on further.', req: ['landing'] },
  hay:      { name: 'Hay', added: '2026-12-06T01:11Z', desc: 'On dry summer days the herders, and whoever else can be spared, go out to the grass round the goat pen with flint sickles. A patch is mown, spread in the sun, turned with a stick until it rustles, and forked onto a stack on a bed of brushwood beside the pen, until the stack would carry the whole herd through a winter. In winter the goats eat off the stack first and only what it cannot cover comes out of the grain stores. Rain soaks into a stack and a storm tears at it. Grass that is mown every summer stays grass: no sapling takes in it.', req: ['goats', 'farming'] },
  woodshed: { name: 'The woodshed', added: '2026-12-01T20:02Z', desc: 'Felled trees are carried home on the shoulder to the woodyard and split at an oak block: billets for the hearths, and planks and beams stacked green to season for a year before they are built with. Rain on the open stacks rots their bottom rows, so once enough has been lost the builders sink posts round the yard and put a long thatched roof over it, open at the sides for the wind. Under it nothing more rots.', req: ['woodcut', 'shelter'] },
  pigs:     { name: 'Pigs', added: '2026-12-10T05:24Z', desc: 'Striped piglets brought home from the boar wallow, kept in a wattle sty beside the goat pen. Every day the grain that has gone sour in the stores is swept into their trough; what else they need they root for, best in autumn under the oaks. The sows farrow in spring. On the first day of winter the fat young go to the knife and the pork is salted and hung in the hearth smoke, and a young sow is kept back for every few thousand grain the stores lose in a year. A pig with an empty trough pushes out under the wattle and roots up the nearest open field; a fence or a grown hedge keeps it off.', req: ['hunting', 'goats'] },
};

// ---------- weather ----------
// One state per day, a Markov chain: a spell holds with `stay`, otherwise the season's odds pick
// tomorrow. Bad days come in runs. Lists, not object keys, so the order never depends on the engine.
export const WEATHER = {
  clear: { name: 'clear', stay: 0.7 },
  rain:  { name: 'rain', stay: 0.55 },
  storm: { name: 'storm', stay: 0.4 },
  heat:  { name: 'heatwave', stay: 0.72 },
  cold:  { name: 'cold snap', stay: 0.66 },
  snow:  { name: 'snow', stay: 0.6 },
  fog:   { name: 'sea fog', stay: 0.55 },
};
const WX_ODDS = [ // per season, weights out of 100
  [['clear', 48], ['rain', 34], ['fog', 7], ['storm', 5], ['cold', 6]],
  [['clear', 53], ['rain', 20], ['fog', 3], ['storm', 9], ['heat', 15]],
  [['clear', 36], ['rain', 34], ['fog', 10], ['storm', 12], ['cold', 8]],
  [['clear', 37], ['snow', 34], ['fog', 5], ['cold', 16], ['storm', 8]],
];
// spells of years (w.clim): runs of several years with their own sky. Each kind shifts the day odds above, season by
// season (spring, summer, autumn, winter), and the year's growing luck (w.harvest). After a spell's first year the eldest
// names it and the village works differently until it is over; afterwards it is remembered in the tales.
export const SPELLS = {
  usual: { name: 'ordinary years', short: 'ordinary years', crop: 0, wx: [[], [], [], []] },
  hard:  { name: 'the hard winters', short: 'hard winters', crop: -0.04, rgb: '160,200,230',
    wx: [[['cold', 6], ['clear', -6]], [['storm', 2], ['clear', -2]], [['cold', 8], ['storm', 3], ['clear', -11]], [['cold', 12], ['snow', 8], ['clear', -20]]] },
  wet:   { name: 'the wet years', short: 'wet years', crop: -0.15, rgb: '110,150,200',
    wx: [[['rain', 14], ['clear', -12], ['cold', -2]], [['rain', 16], ['heat', -9], ['clear', -7]], [['rain', 10], ['fog', 4], ['clear', -14]], [['fog', 3], ['clear', -3]]] },
  dry:   { name: 'the dry years', short: 'dry years', crop: -0.12, rgb: '214,170,100',
    wx: [[['rain', -14], ['clear', 14]], [['heat', 14], ['rain', -10], ['clear', -4]], [['rain', -10], ['clear', 10]], [['snow', -8], ['clear', 8]]] },
  kind:  { name: 'the long summers', short: 'long summers', crop: 0.18, rgb: '89,240,139',
    wx: [[['clear', 10], ['cold', -4], ['rain', -6]], [['clear', 6], ['storm', -5], ['rain', -4], ['heat', 3]], [['clear', 12], ['storm', -6], ['rain', -6]], [['cold', -6], ['clear', 6]]] },
};
const SPELL_KINDS = [['hard', 3], ['wet', 3], ['kind', 3], ['dry', 2]]; // weights for the next spell (never the same kind twice running)
const SPELL_LEN = 3, SPELL_SPAN = 3;     // a spell runs 3-5 years
const SPELL_GAP = 3, SPELL_GAP_SPAN = 5; // with 3-7 ordinary years between spells
const SPELL_PAST = 12;                   // spells remembered for the tales
const SPELL_FUEL = 1.3;                  // the woodpile is built this much higher in the hard winters
const SPELL_GOATS = 4;                   // and in hard or dry years one goat in this many more goes to the pot before winter
const SPELL_KEEP = { hard: 1.2, wet: 1.4, dry: 1.4, kind: 0.85 }; // grain kept back from brewing and trade, x the usual
const WX_SPELL = {}; // the day odds for each kind of spell, built once from WX_ODDS
for (const [k, s] of Object.entries(SPELLS)) WX_SPELL[k] = WX_ODDS.map((row, si) => row.map(([q, p]) => {
  let v = p;
  for (const [dq, d] of s.wx[si]) if (dq === q) v += d;
  return [q, Math.max(1, v)];
}));
const WX_TOTAL = {};
for (const k of Object.keys(WX_SPELL)) WX_TOTAL[k] = WX_SPELL[k].map((row) => row.reduce((a, [, p]) => a + p, 0));
const WX_GROW = { clear: 1, rain: 1.25, storm: 1, heat: 0.4, cold: 0.5, snow: 0, fog: 0.8 };
// sea fog: nobody can see the fish or follow a trail, people grope along off the paths, and the
// wolves, hidden in the grey, come out of the trees by day
const FOG_SPEED = 2;         // tiles per hour off a path in fog (a path is still PATH_SPEED)
const FOG_BOLD = 0.5;        // share of its dusk boldness a wolf has by day in fog
// lost in the fog: a small child or a very old islander wanders off into the grey and the village goes out searching
const LOST_ODDS = 0.002;   // chance per fog hour (09:00-15:00) that someone strays
const LOST_NOTICE = 2;       // hours before anyone misses them
const LOST_WALK = 1;         // tiles per hour, wandering off blind
const LOST_HEAR = 6.25;      // a searcher this close (squared) hears them answer in the fog
const LOST_SEE = 25;         // and this close once the fog has lifted
const LOST_COLD = 0.06;     // chance per winter night hour out in the open that the cold takes them
const LOST_MAX = 40;         // hours before they stumble home on their own
const HORN_EAR = 169;        // the fog horn: within 13 tiles of the hearth (squared) nobody is alone in the fog
const HORN_FOLLOW = 0.5;   // chance per hour that someone lost picks out the horn and turns toward it
const HORN_WALK = 2;         // tiles per hour, walking toward the sound
const HORN_HOME = 16;        // this close (squared) to the hearth and they are home
const STORM_FLATTEN = 0.03;  // chance per storm day that a tall or ripe field is flattened
// laid grain (w.laid {n fields cut where they lay, g grain off them, y fields laid this year, yg grain this year, r rotted, yr this year,
// nm, at}; f.flat on a planted or ripe field). Once learned, a flattened field is no longer given up: it lies in the mud and is cut by
// hand, slower and for less, and every wet day it lies there the ears sprout or mould a little more.
const LAID_YEARS = 2;        // learned at the first storm that lays a field from the third year on
const LAID_LOSS = 0.35;      // share of a full or ripe field lost when it goes down (shattered ears, trampled straw)
const LAID_GREEN = 0.2;      // a field still green when it goes down lifts its heads a little and loses less
const LAID_RISE = 0.75;      // growth below this counts as green
const LAID_SPROUT = 0.1;     // more lost each wet day a ripe field lies flat (the grain sprouts in the ear)
const LAID_MOULD = 0.04;     // and each wet day for a green one (the straw yellows and moulds)
const LAID_ROT = 0.8;        // past this it is not worth cutting: given up to the muck heap
const LAID_HOURS = 6;        // cutting it bent double, stalk by stalk (a standing field takes 4)
const STORM_ROOF = 0.15;    // chance per storm day that one building loses its roof
// sky lore: the eldest reads the dusk sky and calls a storm a day ahead. Once it is learned, tomorrow's weather is rolled a
// day early (w.wx.nx) so a reading can be right; the reader still misses some storms and calls some that never come
const LORE_STORMS = 100;     // storm days the island has lived through before the signs are put together
const LORE_AGE = 30;         // and the eldest must be at least this old
const LORE_READ = 19;        // the hour the sky is read, at the evening fire
const LORE_HIT = 0.45;       // chance a coming storm is read right by a reader new to it (plus LORE_HIT_SK at skill 100)
const LORE_HIT_SK = 0.47;
const LORE_FALSE = 0.025;    // chance, on an evening before rain or fog, of calling a storm that never comes (at skill 75; more when less)
// the sky reader's skill (p.sk.sky, 0..100) grows with every evening at the fire and faster with every morning that
// shows whether the reading was right. One young islander (w.lore.ap) sits at the reader's elbow and learns at
// SKY_AP of the pace; when the reader dies or the eye goes, whoever reads the sky best takes over (w.lore.ri, rk readers so far)
const SKY_EVE = 0.015;       // skill gained by the reader each evening
const SKY_MORN = 0.2;        // and each morning that tests a reading (a called storm or fog, or one that came unwarned)
const SKY_AP = 0.6;          // the apprentice's share
const SKY_FIRST = 50;        // skill of the one who first puts the signs together
const SKY_AP_AGE = 10;       // youngest the apprentice can be
const SKY_AP_PICK = 20;      // oldest who is taken on
const SKY_AP_TOP = 45;       // an apprentice still waiting at this age gives it up
const SKY_OLD = 72;          // the reader's eyes are too dim for the sky after this
const skyHit = (s) => LORE_HIT + LORE_HIT_SK * s / 100;
const skyFalse = (s) => (175 - s) / 100;
const LORE_LATE = 23;        // on a warned night the work goes on until this hour
const LORE_HOLD = 0.85;      // chance a stone-weighted roof holds through a gust that would have torn it
const LORE_REAP = 2;         // hours to cut a ripe field by firelight, all hands
// fog signs: once the fog has cost the village (a wolf out of it, someone lost in it), a long fog that ends teaches the
// reader its signs. w.lore gains fl (tick learned), fnm (who), fg (day fog is called for), fn calls, fh right, fm missed,
// ff false, fk days the goats were kept in, fc strays kept by the houses.
const FOG_LEARN = 2;         // days a fog must last before its signs are put together
const FOG_HIT = 0.35;        // chance a coming fog is read right by a new reader (fog gives fewer signs than a storm), plus LORE_HIT_SK at 100
const FOG_FALSE = 0.004;    // chance, on an evening before a clear day, of calling a fog that never comes (at skill 75)
const FOG_HEED = 0.85;       // chance, while the fog is kept, that a child or old one who would stray stays by the houses
const FOG_FRESH = () => ({ fl: null, fnm: null, fg: -1, fn: 0, fh: 0, fm: 0, ff: 0, fk: 0, fc: 0 });
const SKY_FRESH = () => ({ ri: null, rk: 1, ap: null, ay: 0, rn: 0 }); // reader id, readers so far, apprentice id and year taken on, nights read by the reader
// frost signs: once the smudgers have sat up FROST_LORE_WASTE nights by fires in fields the frost never reached (the
// snap broke in the night), the reader learns the signs of a cold snap breaking. On a smudge evening the reader looks
// at tomorrow; "the cold breaks tonight" keeps the fires unlit. A wrong word leaves the young grain bare to the frost.
// w.lore gains zl (tick learned), znm (who), zt (day the cold was said to break), zn calls, zh right, zw wrong, zs nights spared;
// w.smudge gains wz (nights the fires burnt for nothing)
const FROST_LORE_WASTE = 3;
const FROST_HIT = 0.5;       // chance a breaking snap is read right by a new reader, plus LORE_HIT_SK at skill 100
const FROST_FALSE = 0.06;    // chance, on an evening the cold holds, of saying it breaks (at skill 75; more when less)
const FROST_FRESH = () => ({ zl: null, znm: null, zt: -1, zn: 0, zh: 0, zw: 0, zs: 0 });
const BREAK_SIGNS = ['the wind has backed round to the south-west and smells of the sea', 'a bank of soft grey cloud is creeping up over the far isle', 'the stars have a blur round them', 'the hearth smoke rises and leans away inland', 'the gulls are crying high up, out over the water'];
const FOG_SIGNS = ['the wind has died away and the sea lies flat and oily', 'the far isle stands up sharp and close, every tree on it plain', 'the dew is down on the grass before dark', 'the sea is warm and the air above it cold and still', 'the hearth smoke hangs in a flat sheet over the roofs'];
const LORE_SIGNS = ['the sky in the west is red as an ember and mares\' tails stand high up', 'a long swell rolls in under a sea as flat as a plate', 'the gulls are coming in off the sea in a hurry', 'the hearth smoke beats down and creeps along the ground', 'a ring stands round the sun as it goes down'];

// ---------- creatures ----------
const WOLF_SPEED = 4;        // tiles per hour
const BOAR_SPEED = 3;
const WOLF_SAFE = 49;        // wolves keep 7 tiles from the hearth (squared)
const WOLF_STALK = 0.015;   // chance per hour that a prowling wolf picks out a lone villager nearby (a third by day)
const WOLF_KILL = 0.2;      // share of attacks on someone alone that end in death
const WOUND_DAYS = 12;
const FEAR_DAYS = 45;        // after an attack, nobody lingers outside at dusk or dawn
const BOAR_RAID = 0.08;      // chance per spring/summer night that the boars come for the growing grain
// ---------- the lone wolf ----------
// Once the spears have held the pack down for years, a young wolf driven from the den with no pack to
// join may stay near the village. It lies up in a thicket close to the fields and walks out by day.
const LONE_KILLS = 3;        // wolves the hunters must have taken before one turns up
const LONE_DAY = 60;         // the day of the year it may be first seen (spring, after the cubs)
const LONE_ODDS = 0.5;       // chance that spring, once the pack is held at two
const LONE_GAP = 8;          // years before another can come after one is gone
const LONE_STALK = 0.006;   // chance per hour at the treeline that it picks out someone alone or a goat
const LONE_REST = 5;         // days it lies low after it strikes
const LONE_YEARS = 3;        // a lone wolf nobody kills moves on after this long
const LONE_HUNT = 0.1;     // chance the hunters corner it at its bed (a pair; alone it is half that)
const LONE_NAMES = [['One-Ear', 'one ear torn half away'], ['Greyback', 'a back gone grey as ash'], ['Pale-Eye', 'one eye milky and blind'],
  ['Longshank', 'legs as long as a deer\'s'], ['Scar-Muzzle', 'an old white scar across its muzzle']];

// ---------- the bear ----------
// Once the village keeps honey or cheese, now and then a summer brings a bear over the bar from the far isle.
const BEAR_YEAR = 5;         // the first summer one can come
const BEAR_DAY = 150;        // the day of the year it may wade over (late summer, the comb heavy in the logs)
const BEAR_LEAVE = 282;      // the day it goes back over the bar (the first frosts)
const BEAR_ODDS = 0.5;       // chance that summer
const BEAR_GAP = 3;          // years at least between two visits
const BEAR_BACK = 0.6;       // chance the bear that comes is the one that came before
const BEAR_NIGHT = 0.12;     // chance per quiet night it comes out of the trees
const BEAR_SPEED = 2.5;      // tiles per hour
const BEAR_COMB = 7;         // comb it eats each hour at a log
const BEAR_SPLIT = 0.18;     // chance per night at the hives that it knocks a log over and splits it (the hive dies)
const BEAR_CHEESE = 3;       // rounds it pulls off the rack each hour
const BEAR_WAKE = 0.22;      // chance per hour that someone sleeping near wakes and runs out with a brand
const BEAR_BARK = 0.65;      // the same with a grown dog near
const BEAR_NEAR = 100;       // a house this close (squared) is close enough to hear it
const BEAR_SWIPE = 0.12;     // chance it turns and swipes at whoever drives it off (a wound, never worse)
// the bear pit: dug once a bear has been in the village often enough, staked and covered whenever one is on the island
const PIT_NIGHTS = 5;        // nights in the village over one visit (or a split log) before the hunters dig for it
export const PIT_DIG = 64;   // work hours to dig it
const PIT_SPELL = 4;         // hours in one spell of digging
const PIT_FALL = 0.2;        // chance a bear walking in by it goes through the cover
const PIT_WISE = 0.06;       // the same for a bear that has once smelled it out and gone round
const PIT_DAWN = 7;        // the hour the spears come to the rim
const PIT_MEAT = 300;        // meat and fat off a bear
const PIT_HIDES = 2;         // hides' worth of skin
const PIT_CHILD = 0.003;     // chance per day, while it is covered, that a child running about after dusk drops through
const BEAR_NAMES = [['Old Brown', 'a coat the colour of wet bark'], ['Honey-Paw', 'one forepaw pale as a peeled stick'], ['the Grey Sow', 'a grizzled back and a sow\'s heavy belly'],
  ['Broad-Back', 'shoulders as wide as a doorway'], ['Notch-Ear', 'a notch bitten out of one ear']];

// ---------- hunting ----------
const HUNT_GAP = 6;          // days between hunts
const HUNT_WORK = 3;         // hours spent tracking and closing in at the lair
const HUNT_REACH = 24 * 24;  // a lair farther than this from the hearth is out of a day's reach
const HUNT_KEEP = 3;         // hunters leave the last two of a herd, so it can breed again
const MEAT = { boar: 45, wolf: 12, deer: 30, seal: 60 }; // a seal is carried home for the pot like any kill
// ---------- deer ----------
const DEER_SPEED = 1.5;      // tiles per hour, grazing along
const DEER_FLEE = 4;         // bounding away
const DEER_SHY = 12;         // a grown person this close (squared) sends them off
const DEER_PER = 45;         // open grass tiles it takes to feed one deer
const DEER_MAX = 8;
const DEER_KEEP = 4;         // hunters leave three, and only hunt them in autumn
const DEER_YEAR = 2;         // and take no more than two a year
const DEER_BROWSE = 3;       // saplings this small are nibbled back to grass where the herd feeds
const WOLF_DEER = 0.012;     // chance per winter day that the pack pulls down a deer (and leaves people be a while)
const HIDE_WARM = 0.3;       // hides over every doorway cut winter firewood by up to 30%

// ---------- fences ----------
const FENCE_COST = 3;        // timber for the stakes and rods around one field
const FENCE_WORK = 3;        // hours of weaving
const FENCE_HOLD = 0.85;     // chance a fence turns a boar away; otherwise it shoulders through
const FENCE_ROT = 0.2;       // share of fences that rot through over a year
const FENCE_STORM = 0.02;    // chance per storm day that a fence blows down
const FENCE_LEARN = 8;       // raids before someone thinks of a fence
// ---------- hedges ----------
// Hawthorn slips dug from the wood's edge and set along the fields by the woods in autumn and winter.
// A hedge does nothing for three years; grown, it turns nearly every boar, never rots, shrugs off storms
// and costs no timber, so the wattle behind it is no longer mended.
const HEDGE_LEARN = 5;       // fences shouldered through (once fencing is known) before someone thinks of thorn
const HEDGE_WORK = 4;        // hours to dig the slips and set a field's edge
export const HEDGE_GROW = 3 * 360 * 24; // ticks from planting until the thorn is thick enough to hold
const HEDGE_HOLD = 0.97;     // chance a grown hedge turns a boar away
// Hawthorn left to itself grows up into a row of thin trees: after about twenty years the foot of the hedge is bare
// stems and a boar walking the line finds a hole. Nobody has thought of laying a hedge yet, so the holes stay open.
export const HEDGE_OLD = 20 * 360 * 24; // ticks from planting before an unlaid hedge starts to open at the foot
const HEDGE_GAP_ODDS = 0.2;  // chance a year that an old hedge is found gappy (each spring, when the leaf shows the holes)
const HEDGE_GAP_HOLD = 0.5;  // chance a gappy hedge still turns a boar
const HEDGE_LOOK = 40;       // day of the year the hawthorn is in leaf and the holes show
// Laying: once boars have come through the holes a few times, someone thinks to cut the old stems half through and
// bend them down along the line. A laid hedge holds at once, sprouts again from every bent stem, and goes thin again
// HEDGE_OLD after it was laid.
const HEDGE_LAY_LEARN = 3;   // boars through a gappy hedge before anyone thinks of laying it
const HEDGE_LAY_WORK = 10;   // hours to lay one field's edge: cut, bend, stake and bind
// ---------- muck ----------
// Dung forked out of the goat pen, with hearth ash and kitchen scraps, goes on a heap beside the pen. After the
// harvest idle hands carry it out in baskets and fork it over the bare fields, nearest the pen first. A mucked
// field gets back the strength its last harvest took out of the soil (see SOIL_*), nearest the pen first.
const MUCK_YEARS = 2;        // years of goats before someone sees the grain stand tallest by the pen
const MUCK_NEAR = 6;         // the field whose harvest shows it lies within this many tiles of the pen
const MUCK_GOAT = 0.35;      // heap per goat per day (most of the dung is dropped out on the grazing)
const MUCK_HOME = 0.1;       // heap per islander per day (ash and scraps)
export const MUCK_FIELD = 100; // heap it takes to muck one field
export const MUCK_CAP = 40;        // the heap holds at most this many fields' worth
// ---------- soil ----------
// f.sl, 0..100 (unset = 100, fresh ground): every harvest takes SOIL_TIRE of what is left, and a field lying bare
// gets back SOIL_REST of what it lost each day, so a winter's rest gives back about a third and a year left
// fallow about half. A field's grain is in proportion to its soil. Muck puts back up to SOIL_MUCK at once,
// so the fields by the pen stay strong and the far ones settle well down.
const SOIL_TIRE = 0.15;      // share of the soil's strength a harvest takes out
const SOIL_REST = 0.002;     // share of the lost strength a bare field gets back each day
const SOIL_MUCK = 15;        // strength a field's round of muck puts back
const SOIL_ASK = 4;          // a field is only mucked once it has lost at least this much
export const SOIL_TIRED = 85; // below this the grain stands visibly thin
const SOIL_NEW = 3;          // once muck is known, new fields a year at most, plus one per ten islanders
const SOIL_STORES = 0.5;    // once muck is known, years of food in store (at sowing time) above which nobody clears new ground
export function soilOf(f) { return f.sl == null ? 100 : f.sl; }
// Lea: once tired ground is known, in a year when the stores are deep the elders leave the most worn fields
// unsown (f.rs = the year). Clover and grass come up on them, and at the next spring's digging the green is
// turned under and the field gets SOIL_LEA back on top of a full year of rest. The new year is the lean point
// before the harvest: a field is only rested while the grain in store, last year's fish, milk and wild food and
// this spring's harvest off the sown fields will still leave LEA_KEEP of a year in store by the next new year.
// They leave unsown no more than the grain that rotted in the stores last year.
const LEA_STORES = 0.5;      // years of food in store at the new year before any field is rested
const LEA_KEEP = 0.85;  // years of food the elders want still in store a year from now
const LEA_DRY = 0.8;         // nothing is rested in a dry spring (harvest factor below this)
const LEA_SHARE = 4;         // at most one field in this many rests in a year
const LEA_HARVEST = 1;       // the harvest the elders count on from the sown fields (never more than this year's spring promises)
const LEA_SPOIL = 0.85;      // share of the stores they count on still being there
export const SOIL_LEA = 8;   // strength the turned-under clover gives back
// Grazed lea: a herder takes the goats out onto the clover of a resting field within reach of the pen (spring to
// autumn), instead of the thin grass by the wattle. Each goat-hour on the clover leaves dung on it, dug under with the
// green next spring for up to LEA_DUNG_MAX more strength, and a day on clover fills the udders. w.lea gains
// gz goat-hours ever, gy this year, gd soil from dung ever, gk extra milk ever, ch goat-hours since the last milking,
// gf tick first grazed (null); f.lg is a resting field's goat-hours; G.at.l/f mark the herd's patch as a lea field.
export const LEA_REACH = 12;      // how far from the pen the herder will take the goats to a resting field
const LEA_GO = 0.6;               // chance a fresh patch is the clover, when there is a resting field in reach
const LEA_ON = 0.75;              // share of the herd that crops the clover itself (the rest pick at the verge)
export const LEA_DUNG = 0.01;    // strength a goat-hour of dung gives back at the digging
export const LEA_DUNG_MAX = 7;    // the most dung can give one field, on top of the clover
const LEA_MILK = 0.3;             // more milk on a day spent wholly on clover
const LEA_FRESH = () => ({ gz: 0, gy: 0, gd: 0, gk: 0, ch: 0, gf: null, gt: -1, ...LEA_KEEP_FRESH() }); // gt: year the herd was last first taken out
// Clover carries goats: at the autumn cull each resting field within LEA_REACH of the pen counts as LEA_CARRY tiles of
// grass, so in a rest year the herd keeps more young goats. w.lea gains gc goats spared ever, gs spared at the last
// cull, gsy year of that cull (-1), gn tick first spared (null). Next year, with no fields resting, the cull trims back.
const LEA_KEEP_FRESH = () => ({ gc: 0, gs: 0, gsy: -1, gn: null });
const LEA_CARRY = 4;             // tiles of grass a resting field of clover is worth to the herd
const MUCK_WORK = 3;         // hours to fork a field over
// Wrack: once the tired ground has been seen, every storm casts weed up on the strand nearest the fields
// (w.muck.wr). Idle hands carry it up in baskets to the tired bare fields nearest that beach, so the shore
// fields that the pen's heap never reaches get something back too. Weed left on the sand rots or washes away.
const WRACK_DAY = 1.5;       // baskets of weed cast up per day of storm
export const WRACK_CAP = 12;        // most the strand holds at once
const WRACK_ROT = 0.03;      // share that rots or washes back each day
const WRACK_HANDS = 2;       // carriers out at once, plus one per 40 islanders
const WRACK_SOIL = 10;      // strength a basket of weed puts back (thinner stuff than dung)
const WRACK_FAR = 18;        // fields farther than this from the strand are not worth the carry; the strand is the beach with most fields this near

// ---------- cheese ----------
// Summer milk curdled, pressed under a stone and dried on a rack by the pen. The rounds keep, and come
// down off the rack on the bitter days of winter for the small children and the old.
const CHEESE_YEARS = 3;      // years of goats before someone sees the milk turn in the sun
const CHEESE_FIND = 0.05;    // daily chance on a warm summer day, once 4+ goats are in milk
const CHEESE_SHARE = 0.5;    // share of each day's milk set aside for the press
const CHEESE_PAIL = 24;      // milk the pails hold; whatever does not fit is drunk
export const CHEESE_MILK = 8; // milk for one round
const CHEESE_WORK = 3;       // hours to curd, press and set out a round
export const CHEESE_RACK = 60; // rounds the rack holds
const CHEESE_FRAIL = 6;      // a round a day feeds this many of the small and the old
const CHEESE_GUARD = 0.4;    // on a day they have cheese, the cold reaches the frail this much as hard

// ---------- the spring ----------
// A spring by the village gives the water. Rain fills it; summer sun and many mouths draw it down. In a
// hot dry summer it can fail, and then water must be carried from a deep pool in the woods, a long walk
// each way. A day with too few carries leaves the small and the old thirsty, and the goats give less.
export const SPRING_FULL = 200; // the spring brim-full
const SPRING_BACK = 40;      // a failed spring runs again once it has filled back to this
const SPRING_GAIN = [['rain', 8], ['storm', 6], ['snow', 4], ['fog', 2], ['cold', 0], ['heat', -8]]; // per day; clear is below
const SPRING_CLEAR = 2;      // a clear day outside summer: the ground still gives
const SPRING_SUN = -2;       // a clear summer day
const SPRING_DRAW = 40;      // in spring and summer, one more point drawn a day for every this many islanders
const SPRING_DRAW_MAX = 4;
const SPRING_DRYYEAR = -1;   // in a dry year (thin harvest called), spring and summer
const SPRING_SKIN = 3;       // islanders one carry keeps in water: a skin bag
const SPRING_JAR = 5;        // with the potter's jars
const SPRING_LATE = 15;      // nobody sets out for the pool after this hour
const SPRING_THIRST = 0.004; // daily death risk for the small and the old on a day with no water at all (twice in a heatwave)
const SPRING_MILK = 0.5;     // share of the milk lost on a day with no water at all

// ---------- midsummer ----------
const FEST_DAY = 135;        // day of the year (summer day 46); rain puts it off a few days, a storm until it passes
const FEST_LAST = 165;       // after this the summer is too far gone and the year goes without
const FEST_FROM = 16, FEST_TO = 23; // hours of the gathering; nobody goes home until it ends
const FEST_LEARN = 10;       // people on the island before anyone thinks to keep the day
const FEST_WOOD = 12;        // timber heaped on the bonfire (at most a quarter of the pile)
const FEST_FEAST = 2;        // extra food each person eats, if the stores can spare it
const FEST_PAIR = 0.4;       // chance a single woman finds a partner in the firelight
const RACE_FROM = 17;        // midsummer race: line up at 17:00, out to the stake at 18:00, back at 19:00, winner crowned at 20:00
const RACE_MIN = 9, RACE_MAX = 30; // who runs: the young, from nine to thirty
const RACE_N = 8;            // at most this many on the line; the rest cheer from the ring
const RACE_LEN = [9, 8, 7, 6]; // tiles out to the turning stake, longest clear run first
const RACE_PAIR = 0.7;       // chance a single winner of 17+ is pledged that night (the wreath helps)
// ---------- the longest night ----------
const TALE_DAY = 315;        // day of the year (winter day 46); a storm or snow puts it off a few days
const TALE_LAST = 330;       // after this the nights are drawing out again and the year goes without
const TALE_FROM = 18, TALE_TELL = 21, TALE_TO = 23; // the village sits close round the hearth; the tale is told late
const TALE_YEAR = 2;         // the first winter is too raw for stories
const TALE_WOOD = 4;         // timber kept on the fire all evening (at most a sixth of the pile)
const TALE_HEED = 0.7;       // once the fog tale is told, chance a child stays by the houses when the fog comes in
const TALE_KEEP = 80;        // tales remembered as told; older ones may be told again
const TALE_EASE = 0.3;     // chance a temper soured by this year's grief eases when the name is said at the fire
// ---------- fever ----------
const FEVER_SEED = 0.0012;   // daily chance a fever takes hold, x crowding, x village size, x season
const FEVER_SEASON = [0.5, 0.25, 1, 1.6]; // worst in autumn and winter, when everyone is shut in together
const FEVER_HOUSE = 0.1;     // daily chance per sick housemate that it passes to you
const FEVER_TOWN = 0.04;    // daily chance x share of the village that is sick (met at the fire, the fields, the shore)
const FEVER_DAYS = 6;        // laid up for 6-10 days
const FEVER_IMMUNE = 4;      // years a survivor cannot catch it again
const FEVER_CASTAWAY = 0.15; // chance a castaway brings it ashore

const HERB_LEARN = 8;        // fever cases nursed before anyone goes looking for a cure (or one death)
const HERB_CAP = 30;         // dried bundles that hang under one roof
const HERB_LOW = 10;         // below this the healer goes out for more even while people are ill
const HERB_REACH = 14;       // how far from the hearth the healer looks for the wood's edge
const HERB_FEVER = 0.5;      // a fever patient tended the day before is half as likely to die of it
const HERB_WOUND = 2;        // days each tending takes off a wound's healing
const HERB_KEEP = 0.6;       // share of the bundles still good after a year
const HEAL_OLD = 62;         // at this age the healer hands the basket on
// ---------- rats ----------
const RAT_COME = 0.008;  // daily chance rats find a big heap of grain (year 2 on)
const RAT_HEAP = 500;        // grain heaped in the open that draws them
const RAT_RICH = 4000;       // or stores this large, even under a roof
const RAT_FIRST = 6;         // how many come
const RAT_BREED = 0.05;      // daily growth spring to autumn while grain lies in the open
const RAT_BREED_DRY = 0.015; // daily growth when every grain is under a roof
const RAT_WINTER = -0.02;    // winter with nothing in the open: they starve and freeze back
const RAT_FROST = -0.04;     // on cold and snow days
const RAT_BASE = 30;         // how many the island can feed with no granary
const RAT_PER_GRANARY = 15;  // more for every granary to nest under
const RAT_MAX = 150;
const RAT_FOOD = 80;         // and never more than one per this much grain in store
const RAT_EAT = 0.05;        // grain each rat eats (and fouls) per day
const RAT_FEVER = 0.6;       // a swarming colony makes a fever up to 60% more likely to take hold
const RAT_SWARM = 40;        // past this the village notices how many there are
// pottery: sealed jars keep grain from the rats
const POT_LEARN = 1500;      // grain the rats have eaten before anyone thinks of sealing it away
const POT_SPARK = 0.03;      // daily chance in spring to autumn, after that, that someone does
const JAR_HOLD = 100;        // grain one jar holds under its clay lid
const POT_MAX = 60;          // jars the potter keeps the stores in
const POT_CLAY = 3;          // lumps of clay dug in one trip to the bank
const POT_GAP = 2;           // days between jars: each is coiled, smoothed and left to stiffen before the next
const POT_BATCH = 8;         // shaped jars before the kiln is worth firing
const POT_WOOD = 6;          // timber burned in one firing
const POT_CRACK = 0.25;      // chance each jar cracks in the fire
const POT_BREAK = 0.12;      // chance each jar is broken over a year of use
const POT_OLD = 60;          // at this age the potter's hands are too stiff for the coils
// bees: log hives by the houses, honey in late summer, mead at midsummer
const BEE_YEAR = 3;          // from this year a woodcutter may hear a wild swarm in a hollow tree
const BEE_FIND = 0.02;       // daily chance, on a warm summer day, that someone does
const BEE_FLY = { clear: 0.42, heat: 0.3, rain: 0.04, fog: 0.08, cold: 0, storm: 0, snow: 0 }; // comb a hive fills on a day like this
const BEE_FROM = 20, BEE_TO = 230; // flowers from the end of the spring cold to the middle of autumn
const BEE_SEASON = [0.8, 1.2, 0.45, 0]; // blossom in spring, clover and lime in summer, a little heather in autumn
const BEE_COMB = 80;         // comb one log holds
const BEE_EAT = 0.12;       // comb a hive eats on each flowerless day, and twice this in a cold snap or snow
const BEE_KEEP = 22;         // comb left in the log at the honey taking, to see the bees through the winter
const BEE_KEEP_MORE = 12;    // after a winter loss the takers leave 4 more, up to this much more
const BEE_TAKE = 160, BEE_LAST = 215; // the days of the year the honey is taken
const BEE_SWARM = 0.04;      // daily chance in late spring that a crowded hive swarms
const BEE_SWARM_AT = 12;    // comb a hive needs before it is crowded enough to swarm
const BEE_CATCH = 0.7;       // chance the swarm is caught before it flies off into the woods
const BEE_MAX = 8;           // logs in the bee garden at most
const BEE_STORE = 240;       // honey the village can keep
const BEE_STUNG = 0.12;      // chance the honey taker comes home stung
const MEAD_PAIR = 0.6;       // chance a single woman finds a partner at a midsummer with mead (else FEST_PAIR)
const HONEY_WOUND = 2;       // extra days honey on a dressing takes off a wound's healing

// ---------- the far isle ----------
const ISLE_YEAR = 3;         // from this year a towering midsummer fire can be seen from the far isle
const ISLE_SEEN = 0.5;       // chance they row over to the first big fire they see
const ISLE_COME = 0.4;       // and to each one after
const ISLE_OUT = 10;         // tiles offshore the boat comes in from
const ISLE_SAIL = 8;         // hour on midsummer day the boat comes into sight
const GUEST_SPEED = 4;       // tiles per hour, the guests striding up from the beach
const BOAT_SPEED = 3;        // tiles per hour, paddling
const ISLE_WED = 0.5;        // chance a single islander with nobody to marry at home is pledged to a guest
const ISLE_LEAVE = 0.25;     // chance a single islander with nobody to marry sails away with them (a crowded island only)
const ISLE_CROWD = 30;       // people on the island before anyone would think of leaving
const ISLE_TRADE = 300;      // grain the guests take home, if the stores can spare it
const ISLE_FEVER = 0.08;     // chance the guests leave a fever behind
// raiders: in a thin year on the far isle the dugout comes back by night after the harvest, for the granaries
const RAID_LEAN = 0.25;      // chance each year, once they have seen the island, that the far isle goes hungry (less with kin on both shores)
const RAID_NIGHT = 0.05;     // chance per dark-moon (or fog) autumn or early-winter night of a thin year that they come
const RAID_FOG = 3;          // x this on a fog day: nobody will see the boat come in
const RAID_RICH = 2000;      // grain in store before the crossing seems worth the risk
const RAID_CARRY = 70;       // grain each raider carries off in a sack
const RAID_SHARE = 0.15;     // and never more than this share of the stores
const RAID_DAWN = 6;         // from this hour the first ones up see anybody still at the granary
const RAID_SEEN = 16;        // within this (squared) of it
const RAID_OUT = 3;      // tiles offshore the dugout creeps in from
const RAID_SAIL = 20;        // hour it pushes in out of the dusk
const RAID_SPEED = 5;        // tiles per hour, loping up from the beach in the dark
const RAID_ROW = 3;          // tiles per hour, paddling
const RAID_RUN = 6;          // and running for the boat
const RAID_NEAR = 100;       // a house this close (squared) to the granary is close enough to hear the door
const RAID_WAKE = 0.15;      // chance per hour they are at the granary door that someone close by wakes (x3 with a dog by the granary)
const RAID_HURT = 0.25;      // chance the first one out is struck down in the scuffle
const RAID_CHASE = 3;        // islanders who run after them with brands
const WATCH_RAIDS = 2;       // raids it takes before the village sets a watch on the beach
const WATCH_FROM = 19;       // hour the watcher goes down to the beach fire
const WATCH_TO = 6;          // and comes home at first light
const WATCH_REST = 11;       // sleeping until this hour the morning after
const WATCH_WOOD = 1;        // timber burnt on the beach each night
const WATCH_SEE = 0.8;       // chance the watcher sees a dugout come in on a clear night
const WATCH_DIM = { fog: 0.25, rain: 0.5, cold: 0.9 }; // and in worse weather
const WATCH_AT = 4;          // (squared) the watcher must be this close to the fire to see anything
export const MOON_DAYS = 30;    // new moon to new moon; day 0 of the world was a new moon
export const MOON_DARK = 6;     // a night with this much light or less (0 new .. 15 full) is dark enough to row in unseen
const MOON_WATCH = 20;          // nights at the beach fire before the watchers see the pattern
// peace gifts: once robbed, the islanders send hungry guests home with grain, and the raid does not come
const GIFT_SACK = 60;        // grain in each guest's sack
const GIFT_SHARE = 0.1;      // never more than this share of the stores
const GIFT_KEEP = 300;       // grain kept back for each islander first
const ISLE_HUNGRY = 1.5;     // x ISLE_COME in a thin year there: they come for the feast as much as the dance
export const PEN_W = 2;      // tiles inside the goat pen's wattle
export const PEN_H = 2;
const GOAT_COME = 0.05;      // daily chance in spring and summer (year 2 on) that the drifting raft finds the beach
const GOAT_FIRST = 3;
const GOAT_SPEED = 1.5;      // tiles per hour, grazing along
const GOAT_REACH = 7;        // how far from the pen the herd is taken to graze
const GOAT_OUT = 7, GOAT_HOME = 16; // let out after breakfast, brought in well before the wolves wake
const GOAT_PER = 12;         // open grass tiles near the pen it takes to feed one goat through the year
const GOAT_MAX = 14;
const GOAT_MILK = 0.8;       // milk (counted as food) per grown goat per day, spring and summer
const GOAT_FODDER = 1.5;     // grain each goat eats per winter day, when the stores can spare it
const GOAT_MEAT = 20;
const GOAT_OLD = 10;         // years before a goat is killed for the pot
const GOAT_BROWSE = 4;       // saplings this small are eaten back to grass around the pen
const GOAT_NIBBLE = 0.04;    // growth an unminded goat eats from a young field each hour it stands in it
// foot rot: a wet spell turns the pen to mud and the hooves go soft. w.rot {n outbreaks, k lame ever, d died,
// y lame this year, yd died this year, yr year of the last outbreak, last tick, cur {at, n, d} | null}; g.lm lame since, g.im sound until
const ROT_HERD = 6;          // goats in the pen before it gets crowded and fouled enough
const ROT_WET = 3;           // days of rain, fog or storm in a row before the mud gets into the hooves
const ROT_START = 0.015;     // daily chance on such a day (scaled by how full the pen is), at most one outbreak a year
const ROT_SPREAD = 0.3;      // daily chance a sound goat goes lame, times the share of the herd already lame (wet days)
const ROT_SPREAD_DRY = 0.1;  // the same on dry days
const ROT_HEAL = 0.07;       // daily chance a lame goat walks sound again once the ground is dry (after ROT_MIN days)
const ROT_HEAL_WET = 0.02;
const ROT_MIN = 6;
const ROT_DIE = 0.006;       // daily chance a lame goat dies in the straw (kids twice as likely)
const ROT_IMM = 200;        // days a goat that has had it stays sound
const PEN_ODDS = 0.025;     // chance per winter night that a hungry wolf comes to the goat pen
const PEN_COLD = 2;          // x this on a frost or snow night
const PEN_DEER = 0.5;        // x this while the pack still has more than three deer to chase
const PEN_HOLD = 0.35;       // chance the wattle holds until the wolf gives up
const PEN_WAKE = 0.5;        // chance someone sleeping close by wakes to the goats and runs out with a brand
const PEN_NEAR = 36;         // a house this close to the pen (squared) is close enough to hear
const PEN_BITE = 0.15;       // chance the one who runs out is bitten
const PEN_MEND = 2;          // timber to weave the torn wattle back
// the thorn fold: blackthorn brush heaped against the back of the pen. w.thorn {b loads heaped now, n loads ever,
// k wolves turned, y turned this year, nm who thought of it, at tick}
export const THORN_FULL = 12; // loads of brush for a fold as high as a man's waist all along the back
const THORN_HOLD = 0.88;      // chance the pen holds against a wolf with a full fold (the wattle alone: PEN_HOLD)
const THORN_WORK = 3;         // hours to cut a load at the wood's edge and drag it to the pen
const THORN_TOP = 9;          // in autumn and winter the fold is topped up once it sinks below this
const THORN_ROT = 0.025;      // loads a day that rot, settle and blow away
const THORN_STORM = 0.3;      // and more on a storm day
const THORN_TORN = 2.5;       // dragged out where a wolf forces its way through
const THORN_SPENT = 0.4;      // pulled about by a wolf that gives up
const DOG_CUB = 0.01;        // daily chance in spring and summer (year 3 on) that a cub is found at the edge of the woods
const DOG_GROWN = 1;         // years before a pup is any use
const DOG_SPEED = 6;         // tiles per hour, trotting at heel
const DOG_NEAR = 9;          // a grown dog this close (squared) is at your side
const DOG_NOSE = 49;         // and this close to someone lost in the fog it has their scent
const DOG_DIES = 0.15;       // chance a dog that flies at a wolf is killed doing it
const DOG_WAKE = 0.9;        // chance someone wakes when a dog by the pen barks
const DOG_RAT = 0.15;        // daily chance each grown dog catches a rat
const DOG_EAT = 0.5;         // scraps each dog eats a day
const DOG_PER = 7;           // islanders it takes to feed one dog
const DOG_MAX = 8;
const DOG_OLD = 10;          // years; the hardiest live a few more
const DOG_HERD = 300;        // hours a dog must trot out with the herd at the goatherd's heel before it can keep the goats alone
const DOG_HOLD = 0.85;       // chance each hour that a herd dog on its own keeps the goats off the grain (a quick goat slips past now and then)
const DOG_NAMES = ['Bran', 'Gyp', 'Fen', 'Tor', 'Mab', 'Rua', 'Ash', 'Nip', 'Scar', 'Brock', 'Moss', 'Tansy', 'Holt', 'Wisp', 'Cull', 'Sorrel', 'Grim', 'Dun', 'Pip', 'Rook'];
// ---------- footpaths ----------
// Every step on open grass wears it a little; the grass grows back a little each day. Where people
// walk often enough the ground is trodden bare: a path. Nobody lays them out, the feet do.
export const WEAR_MAX = 60;     // how worn a tile can get
export const WEAR_SEEN = 6;     // grass looks trampled from here
export const PATH_AT = 24;      // and is a bare-earth path from here
const PATH_SPEED = 4;           // tiles per hour along a path (3 off it)
const WEAR_HEAL = [1, 1, 1, 0]; // grass heals spring to autumn; under snow nothing grows back
// ---------- burying ground ----------
export const YARD_W = 4;               // tiles inside the low wall
export const YARD_H = 3;
export const GRAVE_COLS = 10;          // graves per row; five rows
const GRAVE_CAP = 50;
const MOURN_FROM = 9, MOURN_TO = 12;   // hours the family stands at the graveside the morning after
// where the dancers stand: 24 points on a circle of radius 1, 15 degrees apart (written out, no trig in the step)
const RING = [[1, 0], [0.966, 0.259], [0.866, 0.5], [0.707, 0.707], [0.5, 0.866], [0.259, 0.966], [0, 1], [-0.259, 0.966],
  [-0.5, 0.866], [-0.707, 0.707], [-0.866, 0.5], [-0.966, 0.259], [-1, 0], [-0.966, -0.259], [-0.866, -0.5], [-0.707, -0.707],
  [-0.5, -0.866], [-0.259, -0.966], [0, -1], [0.259, -0.966], [0.5, -0.866], [0.707, -0.707], [0.866, -0.5], [0.966, -0.259]];

// ---------- randomness ----------
export function rnd(w) {
  let t = (w.rng = (w.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (w, n) => Math.floor(rnd(w) * n);

function hash(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export { hash };
function vnoise(x, y, cell, s) {
  const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
  const fx = x / cell - gx, fy = y / cell - gy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(gx, gy, s), b = hash(gx + 1, gy, s), c = hash(gx, gy + 1, s), d = hash(gx + 1, gy + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// ---------- names ----------
const SYL = ['ka', 'lo', 'mi', 'ra', 'ten', 'sa', 'vi', 'dor', 'an', 'el', 'is', 'ru', 'ba', 'fen', 'ta', 'lin',
  'mor', 'ne', 'ol', 'ys', 'ha', 'bri', 'ce', 'du', 'go', 'wen', 'ar', 'thi', 'em', 'qua', 'ser', 'ul'];
function makeName(w) {
  const n = 2 + (rnd(w) < 0.25 ? 1 : 0);
  let s = '';
  for (let i = 0; i < n; i++) s += SYL[ri(w, SYL.length)];
  return s[0].toUpperCase() + s.slice(1);
}

// ---------- time helpers ----------
export function clock(t) {
  const day = Math.floor(t / HOURS_PER_DAY);
  const doy = day % DAYS_PER_YEAR;
  return {
    hour: t % HOURS_PER_DAY, day, doy,
    year: Math.floor(day / DAYS_PER_YEAR) + 1,
    season: Math.floor(doy / DAYS_PER_SEASON),
    dos: (doy % DAYS_PER_SEASON) + 1,
  };
}
// the moon: 0 new .. 15 full .. back to 0, integer, from the day alone (nothing saved)
export const moonAge = (day) => day % MOON_DAYS;
export const moonLight = (day) => { const a = day % MOON_DAYS; return a <= 15 ? a : MOON_DAYS - a; };
export const moonDark = (day) => moonLight(day) <= MOON_DARK;
export function moonName(day) {
  const a = day % MOON_DAYS;
  return a <= 1 || a === 29 ? 'new moon' : a < 7 ? 'waxing crescent' : a < 9 ? 'first quarter' : a < 14 ? 'waxing gibbous'
    : a <= 16 ? 'full moon' : a < 22 ? 'waning gibbous' : a < 24 ? 'last quarter' : 'waning crescent';
}
export const tickAt = (w, ms) => Math.max(0, Math.floor((ms - w.epoch) / TICK_MS));
export const ageY = (w, p) => (w.t - p.born) / TICKS_PER_YEAR;
const stamp = (w) => { const c = clock(w.t); return `Y${c.year} ${SEASONS[c.season]}`; };

// ---------- map helpers ----------
const idx = (x, y) => y * MAP + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < MAP && y < MAP;
const tile = (w, x, y) => (inMap(x, y) ? w.tiles[idx(x, y)] : T.WATER);

function lineOfLand(w, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0;
  const n = Math.ceil(Math.sqrt(dx * dx + dy * dy) / 0.4);
  for (let i = 0; i <= n; i++) {
    const x = Math.floor(x0 + (dx * i) / (n || 1)), y = Math.floor(y0 + (dy * i) / (n || 1));
    if (tile(w, x, y) === T.WATER) return false;
  }
  return true;
}
function nearBuild(w, x, y, r) {
  for (let yy = y - r; yy <= y + r; yy++)
    for (let xx = x - r; xx <= x + r; xx++) if (tile(w, xx, yy) === T.BUILD) return true;
  return false;
}
const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);

// ---------- lookup caches ----------
// Derived data only, never saved and never consulted for anything but speed: a world loaded from JSON
// gets a fresh cache and makes exactly the same choices. Change tiles in the step path only through
// setTile(), so cached searches that depend on the map know to start over.
// Every key the caches use is listed up front (undefined until first used), so the cache object keeps one
// hidden class: a key added later would throw the hot functions that read it out of their fast code.
// (written as one literal: keys added one by one in a loop would turn it into a slow dictionary)
const CACHE = new WeakMap();
const U = undefined;
function cacheOf(w) {
  let c = CACHE.get(w);
  if (!c) {
    c = { tv: 0, siteTv: -1, site: null, shoreOf: null, shore: null,
      wt: U, wf: U, wb: U, ripe: U, fallow: U, raw: U, muckNone: U, jfT: U, jf: U, nhT: U, nh: U, gb: U, g: U, exTv: U, exN: U, ex: U,
      fenceNone: U, swapT: U, swapN: U, swapSt: U, swapS: U, swapNone: U, scareKey: U, scareF: U, scareAt: U, soilD: U, soilN: U, soilV: U,
      hb: U, hbA: U, byId: U, rel: U, treesDay: U, trees: U, copS: U, copL: U, cop: U, wrackT: U, wrackN: U, hedgeNone: U, reach: U, wrackNone: U,
      yardAt: U, blazeAt: U, pplA: U, pplN: U, pplId: U };
    CACHE.set(w, c);
  }
  return c;
}
function setTile(w, i, t) {
  w.tiles[i] = t;
  const c = CACHE.get(w);
  if (c) c.tv++;
}

// ---------- logging ----------
function log(w, text, k = 'info') {
  w.log.push({ t: w.t, s: stamp(w), text, k });
  if (w.log.length > 200) w.log.splice(0, w.log.length - 200);
}
function milestone(w, text) {
  w.chronicle.push({ t: w.t, s: stamp(w), text });
  log(w, text, 'major');
}

// ---------- genesis ----------
export function genesis(seed, epoch) {
  const w = {
    v: SIM_VERSION, seed, epoch, t: 0, rng: seed | 0,
    name: '', tiles: new Array(MAP * MAP).fill(T.WATER), wood: new Array(MAP * MAP).fill(0),
    fire: { x: 0, y: 0 }, food: 500, timber: 30, wy: null, wild: 200, harvest: 1,
    buildings: [], fields: [], people: [], nextId: 1, res: {}, prog: {},
    techs: ['fire', 'shelter', 'gather', 'farming', 'woodcut'],
    learned: { fire: 0, shelter: 0, gather: 0, farming: 0, woodcut: 0 },
    log: [], chronicle: [], hist: { daily: [], yearly: [] },
    stats: { births: 0, deaths: 0, peak: 0, yb: 0, yd: 0, yh: 0, ys: 0, yf: 0, hungry: false, cold: false, gl: { o: 500 } },
    wx: newWx('clear'), lie: { d: 0, t: 0, f: -1 }, trk: { pr: [], n: 0, t: 0, k: 0, wl: null, ww: null }, thorn: null,
    beasts: [], fauna: null, fest: { y: 0, on: -1, n: 0, k: 0 }, tale: null,
    fever: { k: 0, n: 0, d: 0, all: 0 }, clim: climShape(), lodge: null, pan: null, bench: null, ergot: null, temper: { n: 0, y: 0, k: [] },
    wear: new Array(MAP * MAP).fill(0),
    graves: [], yard: null, heal: null, nLearned: 5, rats: null, goats: null, lost: { n: 0, y: 0, f: 0, d: 0, cur: null }, horn: null, isle: null, dogs: null, raid: null, pot: null, watch: null, snow: null, blaze: null, canoe: null, copse: null, hedge: null, whale: null, frost: null, wade: null, climb: climbShape(), smudge: null, moon: null, rust: null, rogue: null, bees: null, lone: null, bow: null, lore: null, muck: null, laid: null, cb: cbShape(), rot: null, pare: null, cloak: null, squall: null, cheese: null, crow: null, spring: null, bear: null, seal: null, cough: null, stones: null, quarrel: null, inc: null, loom: null, surge: null, ale: null, swap: null, vigil: null, well: null, wreck: null, land: null, mkt: null, street: null, jobs: null, pigs: null, roll: [],
  };
  // name the island
  let nm = '';
  for (let i = 0; i < 2 + (seed & 1); i++) nm += SYL[Math.floor(hash(i, 7, seed) * SYL.length)];
  w.name = nm[0].toUpperCase() + nm.slice(1);

  // terrain
  for (let y = 0; y < MAP; y++) for (let x = 0; x < MAP; x++) {
    const dx = (x - 31.5) / 29, dy = (y - 31.5) / 29;
    const d = Math.sqrt(dx * dx + dy * dy);
    const n = vnoise(x, y, 16, seed) * 0.6 + vnoise(x, y, 6, seed + 1) * 0.3 + vnoise(x, y, 3, seed + 2) * 0.1;
    const h = 1 - d * 1.1 + (n - 0.5) * 0.6;
    let tt = h < 0.12 ? T.WATER : h < 0.2 ? T.SAND : T.GRASS;
    if (tt === T.GRASS && vnoise(x, y, 7, seed + 3) + vnoise(x, y, 3, seed + 4) * 0.25 > 0.66) tt = T.FOREST;
    w.tiles[idx(x, y)] = tt;
    if (tt === T.FOREST) w.wood[idx(x, y)] = TREE_MAX;
  }
  // keep only the landmass connected to the centre
  let cx = 32, cy = 32, best = 1e9;
  for (let y = 0; y < MAP; y++) for (let x = 0; x < MAP; x++)
    if (w.tiles[idx(x, y)] !== T.WATER) { const dd = d2(x, y, 31.5, 31.5); if (dd < best) { best = dd; cx = x; cy = y; } }
  const seen = new Uint8Array(MAP * MAP), q = [idx(cx, cy)];
  seen[q[0]] = 1;
  while (q.length) {
    const i = q.pop(), x = i % MAP, y = (i / MAP) | 0;
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + ax, ny = y + ay;
      if (inMap(nx, ny) && !seen[idx(nx, ny)] && w.tiles[idx(nx, ny)] !== T.WATER) { seen[idx(nx, ny)] = 1; q.push(idx(nx, ny)); }
    }
  }
  for (let i = 0; i < MAP * MAP; i++) if (!seen[i]) { w.tiles[i] = T.WATER; w.wood[i] = 0; }

  // hearth: grass-ish tile nearest the centre, with a clearing around it
  w.fire = { x: cx, y: cy };
  for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++)
    if (tile(w, x, y) === T.FOREST || tile(w, x, y) === T.SAND) { w.tiles[idx(x, y)] = T.GRASS; w.wood[idx(x, y)] = 0; }
  for (const [ax, ay] of [[0, 0], [1, 0], [-1, 0]]) w.tiles[idx(cx + ax, cy + ay)] = T.BUILD;
  w.shore = findShore(w);
  w.terra = terraShape(w);
  w.fish = FISH_CAP;
  w.techs.push('fishing');

  // founders
  for (let c = 0; c < 3; c++) {
    const home = addBuilding(w, 1);
    const ages = [20 + ri(w, 10), 20 + ri(w, 10)];
    const f = addPerson(w, 'f', ages[0], null, null, home);
    const m = addPerson(w, 'm', ages[1], null, null, home);
    f.partner = m.id; m.partner = f.id;
    if (c < 2) addPerson(w, rnd(w) < 0.5 ? 'f' : 'm', 2 + ri(w, 4), f.id, m.id, home);
  }
  for (let i = 0; i < 3; i++) addField(w);
  milestone(w, `${w.people.length} settlers land on ${w.name} and light a fire.`);
  stockWilds(w);
  w.stats.peak = w.people.length;
  return w;
}

// beach tiles touching open water: where the fishers stand. Sand never changes, so this is fixed.
function findShore(w) {
  const out = [];
  for (let y = 0; y < MAP; y++) for (let x = 0; x < MAP; x++) {
    if (tile(w, x, y) !== T.SAND) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => tile(w, x + a, y + b) === T.WATER)) out.push(idx(x, y));
  }
  return out;
}

// ---------- object shapes ----------
// People, fields and buildings are built with every key they can ever hold, always in the same order
// (unset ones are undefined, which JSON leaves out), and the step path clears a key by setting it to
// undefined, never with delete. Then every villager shares one hidden class and property reads stay
// fast. A world loaded from JSON is rebuilt the same way in migrate(). Only speed depends on this.
const personShape = (o) => ({
  id: o.id, name: o.name, sex: o.sex, born: o.born, mother: o.mother, father: o.father, partner: o.partner, home: o.home,
  wants: o.wants, lastBirth: o.lastBirth, hunger: o.hunger, x: o.x, y: o.y, px: o.px, py: o.py, task: o.task, asleep: o.asleep,
  haul: o.haul, dd: o.dd, sick: o.sick, imm: o.imm, tend: o.tend, hurt: o.hurt, mourn: o.mourn, cl: o.cl, cg: o.cg, cgi: o.cgi, fi: o.fi, vg: o.vg, vr: o.vr, cw: o.cw, cf: o.cf, sk: o.sk, skb: o.skb, am: o.am, mw: o.mw, cb: o.cb, nk: o.nk, tr: o.tr, ty: o.ty, lg: o.lg, lv: o.lv, fo: o.fo, fy: o.fy, tm: o.tm, eg: o.eg, tw: o.tw, lh: o.lh,
});
const fieldShape = (o) => ({
  id: o.id, x: o.x, y: o.y, stage: o.stage, growth: o.growth, rg: o.rg, rl: o.rl, ru: o.ru, fr: o.fr, burnt: o.burnt,
  lost: o.lost, root: o.root, flat: o.flat, mk: o.mk, fence: o.fence, hg: o.hg, gp: o.gp, ly: o.ly, sa: o.sa, sw: o.sw, sl: o.sl, wk: o.wk, rs: o.rs, lg: o.lg, eg: o.eg, sn: o.sn,
});
// the day's weather: one shape too, since nearly every hourly function reads w.wx.k and a spell that gains a key
// (a fence blown down, a frost, a rainbow) would otherwise throw them all out of their compiled code
const wxShape = (o) => ({ k: o.k, n: o.n, f: o.f, r: o.r, d: o.d, nx: o.nx, g: o.g, held: o.held, th: o.th, fs: o.fs, fk: o.fk, fn: o.fn, bow: o.bow, b: o.b, x: o.x, gl: o.gl });
const newWx = (k) => wxShape({ k, n: 1, f: 0, r: 0, d: 0 });
// wolves, boars and deer: run (a deer bolting) and pen (a wolf at the goat pen) come and go
// goats: lm (gone lame), pf (in the sick fold) and im (sound again, for a while) come with foot rot
const goatShape = (o) => ({ id: o.id, x: o.x, y: o.y, px: o.px, py: o.py, b: o.b, tx: o.tx, ty: o.ty, h: o.h, out: o.out, lm: o.lm, pf: o.pf, im: o.im });
const beastShape = (o) => ({ id: o.id, k: o.k, x: o.x, y: o.y, px: o.px, py: o.py, out: o.out, tx: o.tx, ty: o.ty, h: o.h, prey: o.prey, f: o.f, rest: o.rest, run: o.run, pen: o.pen });
const buildingShape = (o) => ({ id: o.id, kind: o.kind, x: o.x, y: o.y, progress: o.progress, hands: o.hands, dmg: o.dmg, tie: o.tie, burnt: o.burnt, th: o.th, tp: o.tp, tr: o.tr, gd: o.gd, gp: o.gp, gq: o.gq, sd: o.sd, dk: o.dk });
// rebuild a list loaded from JSON in the shared shape, keeping any key the shape does not know about
function reshape(list, make) {
  if (!list) return list;
  return list.map((o) => {
    const n = make(o);
    for (const k of Object.keys(o)) if (!(k in n)) n[k] = o[k];
    return n;
  });
}
// A loaded world's objects first hold whatever JSON gave them (a whole number, a null), and each time a key later
// takes a new kind of value (a fraction, a string, an object) the engine throws away the compiled step and builds it
// again: on the live island that cost more than the first simulated year itself. So on load every key is walked once
// through a fraction and a string and back to its own value, which leaves each hidden class open to any value
// before the step is first compiled. Values and key order are untouched: only speed depends on this.
const LOOSE = '~';
function loosen(o, depth) {
  if (Array.isArray(o)) {
    if (depth > 0) for (let i = 0; i < o.length; i++) { const v = o[i]; if (v !== null && typeof v === 'object') loosen(v, depth - 1); }
    return;
  }
  if (ArrayBuffer.isView(o)) return;
  for (const k of Object.keys(o)) {
    const v = o[k];
    o[k] = 0.5; o[k] = LOOSE; o[k] = v;
    if (depth > 0 && v !== null && typeof v === 'object') loosen(v, depth - 1);
  }
}
// the shared shapes start open too, so newborns, new fields and new buildings never narrow them again
for (const make of [personShape, fieldShape, buildingShape]) { make({}); loosen(make({}), 0); }

function addPerson(w, sex, ageYears, mother, father, home) {
  const id = w.nextId++, name = makeName(w); // name first, then the spot: both draw on rnd(w), in this order
  const x = w.fire.x + 0.5 + (rnd(w) - 0.5) * 3, y = w.fire.y + 0.5 + (rnd(w) - 0.5) * 3;
  const p = personShape({
    id, name, sex, born: w.t - Math.floor(ageYears * TICKS_PER_YEAR),
    mother, father, partner: null, home, wants: false, lastBirth: -1e9, hunger: 0,
    x, y, px: x, py: y, task: null, asleep: false,
  });
  p.tm = temperBorn(w, id, mother, father);
  w.people.push(p);
  return p;
}

function findHouseSite(w) {
  const ss = streetPlot(w); // once there is a street, the next house goes in the row along it
  if (ss) return ss;
  let best = null, bd = 1e9;
  const { x: fx, y: fy } = w.fire;
  for (let y = 1; y < MAP - 1; y++) for (let x = 1; x < MAP - 1; x++) {
    const tt = tile(w, x, y);
    if ((tt !== T.GRASS && tt !== T.FOREST) || nearBuild(w, x, y, 1) || (tt === T.FOREST && isStool(w, idx(x, y)))) continue;
    const dd = d2(x, y, fx, fy) + hash(x, y, w.seed + 9) * 2 + (tt === T.FOREST ? 6 : 0);
    if (dd < 5 || dd >= bd || onStreet(w, x, y)) continue;
    if (!lineOfLand(w, fx + 0.5, fy + 0.5, x + 0.5, y + 0.5)) continue;
    bd = dd; best = { x, y };
  }
  return best;
}
function addBuilding(w, progress, kind = 'house') {
  const s = findHouseSite(w);
  if (!s) return null;
  logsIn(w, w.wood[idx(s.x, s.y)]);
  w.wood[idx(s.x, s.y)] = 0;
  setTile(w, idx(s.x, s.y), T.BUILD);
  const b = buildingShape({ id: w.nextId++, kind, x: s.x, y: s.y, progress });
  w.buildings.push(b);
  return b.id;
}
// the best spot for a new field depends only on the map, so it is worked out again only when a tile changes
function findFieldSite(w) {
  const c = cacheOf(w);
  if (c.siteTv !== c.tv) { c.site = scanFieldSite(w); c.siteTv = c.tv; }
  return c.site && { x: c.site.x, y: c.site.y };
}
function scanFieldSite(w) {
  let best = null, bs = 1e9;
  const { x: fx, y: fy } = w.fire;
  // once the islanders know the ash feeds the ground, a burnt tile still showing the burn draws the plough
  const burn = w.blaze && w.blaze.ak && w.blaze.ash.length ? new Set() : null;
  if (burn) for (const a of w.blaze.ash) if (a[2] !== 2) burn.add(a[0]);
  for (let y = 1; y < MAP - 1; y++) for (let x = 1; x < MAP - 1; x++) {
    const tt = tile(w, x, y);
    if (tt !== T.GRASS && tt !== T.FOREST) continue;
    const dd = d2(x, y, fx, fy);
    if (dd < 16 || (tt === T.FOREST && isStool(w, idx(x, y))) || onStreet(w, x, y)) continue;
    let adj = 0;
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tile(w, x + ax, y + ay) === T.FIELD) adj++;
    const sc = Math.sqrt(dd) - adj * 1.6 + hash(x, y, w.seed + 5) + (tt === T.FOREST ? 4 : 0) - (burn && burn.has(idx(x, y)) ? ASH_PULL : 0);
    if (sc >= bs) continue;
    if (!lineOfLand(w, fx + 0.5, fy + 0.5, x + 0.5, y + 0.5)) continue;
    bs = sc; best = { x, y };
  }
  return best;
}
function addField(w, at) {
  const s = at || findFieldSite(w);
  if (!s) return null;
  const ash = ashSoil(w, idx(s.x, s.y));
  setTile(w, idx(s.x, s.y), T.FIELD);
  const f = fieldShape({ id: w.nextId++, x: s.x, y: s.y, stage: 'fallow', growth: 0, sn: w.t });
  if (ash > 100) {
    const B = w.blaze, y = clock(w.t).year;
    f.sl = ash; B.af++;
    if (B.ak && B.al !== y) { B.al = y; log(w, `A new field is broken on the black ground ${sideOf(w, s.x, s.y)} of the village. The ash is dug in with the turf, and the soil comes up dark and crumbly.`, 'good'); }
  }
  w.fields.push(f);
  return f;
}

// ---------- the step ----------
export function step(w, fx) {
  const c = clock(w.t);
  for (const p of w.people) { p.px = p.x; p.py = p.y; }
  if (c.hour === 0) daily(w, c, fx);
  hornHour(w, c);
  if (w.mkt !== undefined && (c.hour === MKT_PLAN || c.hour === MKT_TO)) mktHour(w, c);
  if (w.watch) watchHour(w, c);
  if (w.smudge) smudgeHour(w, c);
  if (c.hour === 19) supper(w);
  if (w.lore && c.hour === LORE_READ) { loreRead(w, c); if (w.hay && w.hay.w.length) hayRush(w, c); }
  if (w.fest && w.fest.on === c.day) midsummer(w, c, fx);
  if (w.tale && w.tale.on === c.day) longNight(w, c, fx);
  if (w.ale && w.ale.hd === c.day && c.hour === ALE_POUR) harvestHome(w, c, fx);
  if (w.blaze && w.blaze.cur) blazeHour(w, c);
  if (w.stones && w.stones.cur) stoneHour(w, c, fx);
  if (w.vigil && w.vigil.cur) vigilHour(w, c, fx);
  if (w.street && w.street.wk) wakeHour(w, c, fx);
  if (c.hour === BENCH_FROM && w.street) benchHour(w, c);
  if (w.wreck && w.wreck.cur) wreckHour(w, c);
  if (w.wy && w.wy.sk === w.t) { if (w.wy.fi || BLAZE_DOUSE[w.wx ? w.wx.k : 'clear']) w.wy.sk = null; else yardLight(w, 0); }
  if (w.wy && w.wy.fi) yardFireHour(w, c);
  const P = w.people; // nothing in act() replaces the list (births and arrivals are pushed onto it and get their turn)
  for (let i = 0; i < P.length; i++) { const p = P[i]; if (!p.dead) act(w, p, c, fx); }
  if (w.beasts) prowl(w, c);
  if (w.goats) goatHour(w, c);
  if (w.crow !== undefined) crowHour(w, c);
  if (w.dogs) dogHour(w, c);
  if (w.lost) lostHour(w, c);
  if (w.isle && w.isle.boat) isleHour(w, c);
  if (w.land) landHour(w, c);
  if (w.raid && (w.raid.cur || w.raid.on === c.day)) raidHour(w, c);
  if (w.inc && (w.inc.cur ? w.inc.cur.st === 'in' : w.inc.on === c.day)) incHour(w, c);
  if (w.people.some((p) => p.dead)) w.people = w.people.filter((p) => !p.dead);
  if (w.techs.length !== w.nLearned) noteLearned(w);
  w.t++;
}

// the hour each discovery was made, for the sky
function noteLearned(w) {
  w.learned ||= {};
  for (const id of w.techs) if (!(id in w.learned)) w.learned[id] = w.t;
  w.nLearned = w.techs.length;
}

export function advanceTo(w, target, fx, maxSteps = Infinity) {
  let n = 0;
  while (w.t < target && n < maxSteps) { step(w, fx); n++; }
  return n;
}

// ---------- the food ledger: where the island's food came from and where it went, year by year ----------
// in: h harvest, f fish (shore and dugout), m meat (hunt, goats, whale, bear), w wild (forage, cockles), k milk
// out: e eaten at supper, r spoiled or rotted, t rats, a brewed, x feasts, g gifts and trade to the far isle,
//      s put by in the houses (swaps and the market), d fed to dogs and goats, b stolen or burnt
// w.stats.gl.o is the stores at the start of the year; anything not caught above lands in 'o' at the close
export const GL_IN = ['h', 'f', 'm', 'w', 'k'];
export const GL_OUT = ['e', 'r', 't', 'a', 'x', 'g', 's', 'd', 'b'];
// One year's line in the History: written at New Year for the year just gone, and asked for by the History panel
// (read-only) for the year still running, so its strips can show a column that fills in as the days pass.
export function yearRow(w, y) {
  return { y, ...(w.clim && w.clim.k !== 'usual' ? { sp: w.clim.k } : {}), pop: w.people.length, births: w.stats.yb, deaths: w.stats.yd, leftHome: w.stats.ylv || 0, joined: w.stats.yjn || 0, ...(w.stats.yfo ? { fostered: w.stats.yfo } : {}),harvest: w.stats.yh, food: Math.round(w.food), timber: Math.round(w.timber), storms: w.stats.ys || 0, flattened: w.stats.yf || 0, wolves: w.stats.yw || 0, raids: w.stats.yr || 0, hunted: w.stats.yk || 0, fences: w.fields.filter((f) => f.fence).length, sick: w.stats.yi || 0, fog: w.stats.yg || 0, rats: w.rats ? Math.round(w.rats.y) : 0, ...(w.goats ? { goats: w.goats.herd.length, goatsLost: w.goats.yl, pens: w.goats.yp || 0, ...(w.goats.df != null ? { dogHerd: w.goats.yd } : {}) } : {}), ...(w.lost ? { lost: w.lost.y } : {}), ...(w.dogs ? { dogs: w.dogs.d.length } : {}), ...(w.raid ? { stolen: w.raid.yg, given: w.raid.yv || 0 } : {}), ...(w.isle && w.isle.fo ? { isleQ: w.isle.fo.q, isleMood: w.isle.fo.m, isleP: w.isle.fo.p } : {}), ...(w.pot ? { jars: w.pot.j } : {}), ...(w.snow ? { snowmen: w.snow.y } : {}), ...(w.blaze ? { burnt: w.blaze.y, ...(w.blaze.ay ? { ashGrain: w.blaze.ay } : {}) } : {}), ...(w.canoe ? { deep: w.canoe.y, ...(w.canoe.fy ? { far: w.canoe.fy } : {}), ...(w.canoe.ry ? { farRest: w.canoe.ry } : {}) } : {}), ...(w.copse ? { copse: Math.round(w.copse.y) } : {}), ...(w.hedge ? { hedges: w.fields.filter((f) => f.hg != null).length, hedgesNew: w.hedge.y, ...(w.hedge.gp ? { gappy: w.fields.filter(gappy).length, gapRaids: w.hedge.gy || 0 } : {}), ...(w.hedge.ly ? { laid: w.hedge.ly } : {}) } : {}), ...(w.whale ? { whales: w.whale.n } : {}), ...(w.frost ? { frosted: w.stats.yfr || 0 } : {}), ...(w.wade ? { cockles: w.wade.y } : {}), ...(w.climb && w.climb.y === y && w.climb.yf ? { fell: w.climb.yf, ...(w.climb.yb ? { broke: w.climb.yb } : {}) } : {}),...(w.smudge ? { smudged: w.smudge.y } : {}), ...(w.rust ? { rusted: w.rust.y } : {}), ...(w.rogue ? { rogued: w.rogue.y } : {}), ...(w.bees ? { honey: w.bees.y, hives: beesAlive(w) } : {}), ...(w.lone ? { lone: w.lone.yh || 0 } : {}), ...(w.bear ? { bear: w.bear.yr || 0 } : {}),...(w.bow ? { bows: w.bow.y || 0 } : {}), ...(w.lore ? { held: w.lore.y } : {}), ...(w.muck ? { mucked: w.muck.y, muckGrain: w.muck.yg, ...(w.muck.wr ? { weed: w.muck.wr.y } : {}) } : {}), ...(w.rot ? { lame: w.rot.y, rotDied: w.rot.yd } : {}), ...(w.pare ? { pared: w.pare.y } : {}), ...(w.squall ? { squalls: w.squall.y } : {}), ...(w.seal ? { seals: w.seal.n, sealsTaken: w.seal.yk, sealFish: w.seal.ye } : {}), ...(w.cheese ? { cheese: w.cheese.y, cheeseEaten: w.cheese.ye } : {}), ...(w.hay ? { hay: w.hay.y, hayFed: w.hay.yf, ...(w.hay.ys ? { haySoaked: Math.round(w.hay.ys) } : {}), ...(w.hay.yb ? { hayBurnt: Math.round(w.hay.yb) } : {}), ...(w.hay.ty ? { hayTurned: w.hay.ty } : {}), ...(w.hay.ay ? { hayAfter: w.hay.ay } : {}), ...(w.hay.sy ? { haySalt: Math.round(w.hay.sy * 10) / 10 } : {}) } : {}), ...(w.pan && w.pan.yy ? { saltMade: w.pan.yy } : {}), ...(w.lea && w.lea.gy ? { clover: w.lea.gy } : {}), ...(w.lea && w.lea.gsy === y ? { cloverKept: w.lea.gs } : {}), ...(w.crow ? { rooks: Math.round(w.crow.y), scared: w.crow.ys, ...(w.crow.m ? { crowTurned: w.crow.my } : {}) } : {}), ...(w.spring && w.spring.yd ? { dry: w.spring.yd, thirst: w.spring.yt, carried: w.spring.yc } : {}), ...(w.cough && w.cough.y ? { coughs: w.cough.y, coughDied: w.cough.yd } : {}), ...(w.cough && (w.cough.yh || w.cough.yt) ? { coughHoney: w.cough.yh, coughThyme: w.cough.yt } : {}), ...(w.lodge && w.lodge.y ? { lodged: w.lodge.y, lodgedWell: w.lodge.yk } : {}), ...(w.bench && w.bench.yr === y && w.bench.y ? { hallNights: w.bench.y, hallSlept: w.bench.yk } : {}), ...(w.ergot && w.ergot.y ? { fire: w.ergot.y, fireDied: w.ergot.yd } : {}), ...(w.ergot && w.ergot.py ? { picked: Math.round(w.ergot.py) } : {}), ...(w.quarrel && (w.quarrel.y || w.quarrel.yf) ? { spats: w.quarrel.y, fights: w.quarrel.yf } : {}), ...(w.inc && w.inc.y === y && w.inc.last ? { came: w.inc.last.n } : {}), ...(w.loom ? { woven: w.loom.yb } : {}), ...(w.surge && w.surge.yt ? { tides: w.surge.yt, ...(w.surge.y ? { salted: w.surge.y } : {}) } : {}), ...(w.ale ? { brewed: w.ale.yg, drunk: Math.round(w.ale.yd) } : {}), ...(w.swap && w.swap.y ? { swaps: w.swap.y, swapGrain: w.swap.yg } : {}), ...(w.land && w.land.y ? { boats: w.land.y, traded: w.land.yg, ...(w.land.ys ? { haggled: Math.round(w.land.ys) } : {}), ...(w.land.yh ? { heapSold: w.land.yh } : {}) } : {}), ...(w.mkt && w.mkt.y ? { markets: w.mkt.y, mswaps: w.mkt.ys } : {}), infants: w.stats.ybd || 0, old: w.stats.yold || 0, mishaps: w.stats.ymis || 0,...(w.heal && w.heal.mw ? { mwSeen: w.heal.mw.y } : {}), ...(w.wy ? { firewood: Math.round(w.wy.fw), green: Math.round(wyGreen(w.wy)), split: Math.round(w.wy.ys), rotted: Math.round(w.wy.yw) } : {}), ...(w.damp && w.damp.lys ? { keptDry: w.damp.lys } : {}), ...(w.ration && w.ration.d ? { rationed: w.ration.d } : {}), ...(w.lea && w.lea.y ? { rested: w.lea.y } : {}), ...(w.pigs ? { pigs: w.pigs.s.length + w.pigs.y, pork: Math.round(w.pigs.ym), swill: Math.round(w.pigs.ye), ...(w.pigs.yr ? { pigRoot: w.pigs.yr } : {}), ...(w.pigs.by === y ? { boarSty: 1 } : {}), ...(w.pigs.w + w.pigs.ws ? { pigWild: w.pigs.w + w.pigs.ws } : {}) } : {}),...(w.stats.ysv ? { starved: w.stats.ysv } : {}), ...(w.temper && w.temper.y ? { tempers: w.temper.y } : {}), ...(w.laid && (w.laid.yg || w.laid.yr) ? { laidGrain: w.laid.yg, ...(w.laid.yr ? { laidRot: w.laid.yr } : {}) } : {}),...(w.cb && (w.cb.y || w.cb.yd) ? { hardBirths: w.cb.y, ...(w.cb.yd ? { childbed: w.cb.yd } : {}) } : {}),...(w.terra ? terraRow(w) : {}), ...(w.stats.gl && !w.stats.gl.p ? { led: glClose(w) } : {}) };
}
function gl(w, k, n) {
  const L = w.stats.gl;
  if (L && n) L[k] = Math.round(((L[k] || 0) + n) * 100) / 100;
}
function glClose(w) {
  const L = w.stats.gl, out = {};
  let net = w.food - L.o;
  for (const k of GL_IN) { const v = Math.round(L[k] || 0); if (v) out[k] = v; net -= L[k] || 0; }
  for (const k of GL_OUT) { const v = Math.round(L[k] || 0); if (v) out[k] = v; net += L[k] || 0; }
  const o = Math.round(net);
  if (o) out.o = o;
  return out;
}
export const glNow = (w) => w.stats.gl || null;

// ---------- rationing ----------
// The elders weigh the grain against the days to the next harvest (and what the shore, the woods and the goats bring
// in day by day). When it will not stretch, every bowl is measured smaller long before the store is bare, so a thin
// year is a lean one instead of a full table until the day it runs out and then a famine. A measured bowl leaves a
// body hungry but not starving: hunger settles at (1 - bowl) * RATION_LEAN (4 at three-quarter bowls), and past 4 a
// fever or a cough takes a thin body harder. Only when even the smallest bowl cannot be filled does the old famine
// come. w.ration { s bowl now (1 full), d days rationed this year, ld last year, n spells ever, m tick first rationed,
//   lo smallest bowl ever }, null until the first time
const RATION_MIN = 0.6;    // the smallest bowl the elders will measure out
const RATION_SET = 0.95;   // the stores must stretch less than this far before the bowls are cut
const RATION_PAD = 20;     // days a head the elders want in hand when the new grain comes in
const RATION_IN = 0.8;     // share of last year's daily catch, milk and wild food they count on
const RATION_LEAN = 16;    // hunger a body settles at per whole bowl short
const RATION_EASE = 0.25;  // how fast hunger climbs to that a day
function rationPlan(w, m, doy) {
  const days = harvestIn(doy);
  if (!days || m <= 0) return 1;
  if (doy >= HARVEST_DOY && w.fields.some(growing)) return 1; // this year's grain is still standing: wait until it is in
  const H = w.hist.yearly, led = H.length ? H[H.length - 1].led : null;
  const inflow = led ? Math.max(0, ((led.f || 0) + (led.m || 0) + (led.w || 0) + (led.k || 0) - (led.d || 0)) / DAYS_PER_YEAR) : 0;
  const s = (w.food + inflow * days * RATION_IN) / (m * (days + RATION_PAD));
  const R = w.ration, on = !!R && R.s < 1;
  if (s >= (on ? 1 : RATION_SET)) return 1; // once cut, the bowls stay measured until the grain truly reaches
  const b = Math.max(RATION_MIN, Math.floor(s * 20) / 20);
  return on && b > R.s && b < R.s + 0.1 ? R.s : b; // the scoop is not changed for a day's small gain
}
// the new year: last year's lea is dug under, and if the stores are deep the most worn fields are left to rest
function leaYear(w, c) {
  if (!w.muck || !w.muck.tn) return; // nobody has seen tired ground yet
  let L = w.lea, dug = 0, back = 0, dung = 0, grazed = 0;
  for (const f of w.fields) {
    if (f.rs == null) continue;
    const lg = f.lg || 0;
    f.rs = undefined; f.lg = undefined; dug++;
    if (lg) grazed++;
    const s = soilOf(f);
    if (s >= 100) continue;
    const add = Math.min(LEA_DUNG_MAX, Math.round(lg * LEA_DUNG * 100) / 100);
    const n = Math.min(100, s + SOIL_LEA + add);
    back += n - s; dung += Math.min(add, n - s); f.sl = n >= 99.95 ? undefined : Math.round(n * 100) / 100;
  }
  if (L) {
    L.y = 0; L.g = Math.round((L.g + back) * 100) / 100;
    if (L.gz != null) { L.gd = Math.round((L.gd + dung) * 100) / 100; L.gy = 0; }
  }
  if (dug) log(w, `The clover on ${plural(dug, 'rested field', 'rested fields')} is dug under for the sowing.${grazed ? ` The goats' droppings go under with it on ${grazed === dug ? (dug === 1 ? 'it' : 'all of them') : `${grazed} of them`}.` : ''} The ground comes up dark and crumbly.`, 'good');
  const pop = w.people.length, need = pop * DAYS_PER_YEAR;
  if (!pop || w.food < need * LEA_STORES || w.harvest < LEA_DRY) return;
  const H = w.hist.yearly, led = H.length ? H[H.length - 1].led : null;
  const inflow = led ? Math.max(0, (led.f || 0) + (led.m || 0) + (led.w || 0) + (led.k || 0) - (led.d || 0)) : 0;
  const hf = Math.min(w.harvest, LEA_HARVEST);
  const expect = soilWorth(w) * FIELD_YIELD * hf; // the muck heap counted in, as when new ground is weighed
  // the elders leave unsown about what rotted last year, as long as enough would still be in store a year from now
  let room = Math.min(led ? led.r || 0 : 0, w.food * LEA_SPOIL + inflow + expect - (1 + LEA_KEEP) * need);
  if (room <= 0) return;
  const cand = w.fields.filter((f) => f.stage === 'fallow' && f.sa == null && soilOf(f) < SOIL_TIRED).sort((a, b) => soilOf(a) - soilOf(b) || a.id - b.id);
  const cap = Math.floor(w.fields.length / LEA_SHARE);
  let n = 0;
  for (const f of cand) {
    if (n >= cap) break;
    const g = FIELD_YIELD * hf * soilOf(f) / 100;
    if (g > room) break;
    room -= g; f.rs = c.year; n++;
  }
  if (!n) return;
  const eld = w.people.reduce((a, p) => (!a || p.born < a.born ? p : a), null), nm = eld ? eld.name : 'The eldest';
  if (!L) {
    w.lea = L = { n: 0, y: 0, g: 0, m: w.t, nm, ...LEA_FRESH() };
    const rot = w.heap || (w.damp && w.damp.ly > 0);
    milestone(w, `${eld ? `${nm}, the eldest,` : nm} walks the field edges on the first morning of the year, prodding the worn ground with a stick. The granary is full to the rafters${rot ? ' and the overflow is going mouldy under its sacking' : ''}, and still the thinnest fields are sown every spring for a light, short crop. ${nm} says ${plural(n, 'field', 'fields')} will not be sown this year. Let the clover and the grass have ${n > 1 ? 'them' : 'it'}; next spring the green will be dug under and the ground will be strong again. ${w.name} learns to rest its fields.`);
  } else log(w, `The stores are deep. ${nm} picks out the ${plural(n, 'most worn field', 'most worn fields')} to lie under clover this year.`, 'info');
  L.n += n; L.y = n;
}
const harvestWords = (left) => left > 120 ? 'the long months to next year\'s harvest' : `the ${left} days to the harvest`;
export const bowlWord = (s) => s >= 0.9 ? 'nine-tenths full' : s >= 0.8 ? 'four-fifths full' : s >= 0.7 ? 'three-quarters full' : s >= 0.65 ? 'two-thirds full' : 'little more than half full';
function rationDay(w, plan) {
  let R = w.ration;
  if (plan >= 1) {
    if (R && R.s < 1) { R.s = 1; log(w, `The elders put the scoop away. There is grain enough to reach the harvest, and the bowls are filled to the brim again${R.d ? ` after ${plural(R.d, 'lean day', 'lean days')} this year` : ''}.`, 'good'); }
    return;
  }
  if (!R) w.ration = R = { s: 1, d: 0, ld: 0, n: 0, m: null, lo: 1 };
  const left = harvestIn(clock(w.t).doy);
  if (R.s >= 1) {
    R.n++;
    const eld = w.people.reduce((a, p) => (!a || p.born < a.born ? p : a), null);
    if (R.m == null) {
      R.m = w.t;
      milestone(w, `${eld ? `${eld.name}, the eldest,` : 'The eldest'} stands at the granary door with a wooden scoop and counts the sacks against ${harvestWords(left)}. It will not stretch. From tonight every bowl at the hearth is filled ${bowlWord(plan)}, the children's too, and nobody argues. ${w.name} learns to ration the grain in a thin year.`);
    } else log(w, `The grain will not stretch over ${harvestWords(left)}. ${eld ? eld.name : 'The eldest'} takes up the scoop again: bowls ${bowlWord(plan)}.`, 'bad');
  } else if (bowlWord(plan) !== bowlWord(R.s)) {
    if (plan < R.s) log(w, `The sacks go down faster than the days. The bowls are cut again, to ${bowlWord(plan)}.`, 'bad');
    else log(w, `The catch and the gathering have eked out the sacks. The bowls go back to ${bowlWord(plan)}.`, 'info');
  }
  R.s = plan; R.d++;
  if (plan < R.lo) R.lo = plan;
}

function supper(w) {
  // everyone shares what there is; in a thin year the elders measure the bowls; hunger builds with the shortfall
  const n = w.people.length;
  if (!n) return;
  const fed = pantrySupper(w, w.food < n), m = n - (fed ? fed.size : 0); // a trade house eats from its own store first
  const plan = m ? rationPlan(w, m, clock(w.t).doy) : 1;
  const share = m ? Math.min(plan, w.food / m) : 1;
  const planned = plan < 1 && w.food >= plan * m; // a measured bowl, not a bare store
  const lean = planned ? (1 - share) * RATION_LEAN : 0;
  const f0 = w.food;
  w.food = Math.max(0, Math.round((w.food - share * m) * 100) / 100);
  gl(w, 'e', f0 - w.food);
  for (const p of w.people) {
    const s = fed && fed.has(p.id) ? 1 : share;
    p.hunger = s >= 1 ? Math.max(0, p.hunger - 2)
      : planned ? Math.round((p.hunger < lean ? Math.min(lean, p.hunger + RATION_EASE) : Math.max(lean, p.hunger - 2)) * 100) / 100
      : Math.round((p.hunger + (1 - s)) * 100) / 100;
  }
  if (planned || plan >= 1) rationDay(w, plan);
  else if (w.ration && w.ration.s < 1) w.ration.d++; // the scoop scrapes the bottom: the bare-store famine below
  const hungry = share < 1 && !planned ? m : 0;
  if (hungry && !w.stats.hungry) { w.stats.hungry = true; log(w, share > 0.5 ? 'Rations are cut. Bowls are half full.' : 'The stores are empty. The village goes hungry.', 'bad'); }
  if (!hungry && w.stats.hungry) { w.stats.hungry = false; log(w, 'There is food on every plate again.', 'good'); }
}

// ---------- damp in the stores ----------
// Loose grain under a roof spoils by the weather: a wet day (rain, fog, storm) draws the damp up through the floor
// and the grain sweats, a heatwave brings the weevils, frost and snow keep it sound. Grain sealed in jars under a
// clay lid keeps at a quarter of the base rate whatever the sky does. dq is in quarters of the base rate.
// w.damp { y rotted this year, ys kept dry in jars this year, ly / lys last year's, ts season last told (year*4+season),
//   m tick the jars were first seen to keep the grain dry }, null until the first grain rots
const JAR_SPOIL = 0.25;        // share of the base rate lost from grain sealed in jars
const DAMP_TELL = 1000;        // loose grain under a roof before a wet spell is worth a word
const DAMP_SPELL = 3;          // wet days in a row before the grain is said to sweat
const DAMP_FIRST = 500;        // grain in jars before the potter sees the difference
function dampOf(w, c) {
  const k = w.wx ? w.wx.k : 'clear';
  if (k === 'rain' || k === 'fog' || k === 'storm') return 6;
  if (k === 'heat') return 5;
  if (k === 'cold' || k === 'snow') return 1;
  return c.season === 3 ? 2 : 3;
}
const dampWet = (w) => !!w.wx && (w.wx.k === 'rain' || w.wx.k === 'fog' || w.wx.k === 'storm');
function dampDay(w, c, rot, kept, loose, jar) {
  if (!w.damp) { if (rot <= 0) return; w.damp = { y: 0, ys: 0, ly: 0, lys: 0, ts: -1, m: null }; }
  const D = w.damp;
  if (c.doy === 0) { D.ly = Math.round(D.y); D.lys = Math.round(D.ys); D.y = 0; D.ys = 0; }
  D.y = Math.round((D.y + rot) * 100) / 100;
  D.ys = Math.round((D.ys + kept) * 100) / 100;
  if (!dampWet(w) || w.wx.n !== DAMP_SPELL || loose < DAMP_TELL) return;
  const ts = c.year * 4 + c.season;
  if (D.ts === ts) return;
  D.ts = ts;
  const wet = w.wx.k === 'fog' ? 'sea fog' : w.wx.k === 'storm' ? 'storm' : 'rain';
  const po = w.pot ? aliveId(w, w.pot.id) : null, who = po || elder(w);
  if (jar >= DAMP_FIRST && D.m == null) {
    D.m = w.t;
    milestone(w, `After three days of ${wet} ${who ? who.name : 'the potter'} breaks the clay off a jar to fill the supper pot. The grain inside pours out dry and sweet, ` +
      `while the heap on the granary floor beside it has gone grey and warm, and smells of mould. From now on ${w.name} puts the grain it means to keep longest into the jars first.`);
  } else if (jar >= DAMP_FIRST) log(w, `${spellLen(w.wx.n)} of ${wet}: the loose grain in the stores sweats and spoils, but ${Math.round(jar).toLocaleString()} sealed in jars stays dry.`, 'info');
  else log(w, `${spellLen(w.wx.n)} of ${wet}: damp creeps up through the granary floors and the loose grain sweats. Nobody can keep it dry.`, 'bad');
}

function daily(w, c, fx) {
  const pop = w.people.length;
  // food under a roof keeps; food heaped in the open rots; loose grain sweats in the wet, sealed jars keep it dry
  const open = Math.max(0, w.food - storeCap(w)), f0 = w.food;
  const jar = Math.min(sealed(w), w.food - open), loose = w.food - open - jar, base = spoilRate(w, c), dq = dampOf(w, c);
  w.food = Math.round((loose * (1 - base * dq / 4) + jar * (1 - base * JAR_SPOIL) + open * (1 - SPOIL_OPEN)) * 100) / 100;
  const rotNow = f0 - w.food;
  gl(w, 'r', rotNow);
  dampDay(w, c, rotNow, jar * base * Math.max(0, dq / 4 - JAR_SPOIL), loose, jar);
  if (open >= 1000 && !w.techs.includes('granary') && w.techs.includes('farming') && w.techs.includes('woodcut')) {
    w.techs.push('granary');
    milestone(w, `Grain rots in heaps behind the houses. The ${w.name} folk raise a store on stilts to keep it dry.`);
  }
  // new year
  if (c.doy === 0) {
    if (c.year > 1) {
      w.hist.yearly.push(yearRow(w, c.year - 1));
      log(w, `Year ${c.year - 1} ends: ${pop} people, ${w.stats.yb} born, ${w.stats.yd} died, ${w.stats.yh} grain harvested.`, 'year');
    }
    w.stats.yb = w.stats.yd = w.stats.yh = w.stats.ys = w.stats.yf = 0;
    w.stats.gl = { o: w.food };
    climYear(w, c);
    w.harvest = Math.round((0.65 + SPELLS[spellOf(w)].crop + rnd(w) * 0.65) * 100) / 100;
    if (w.harvest < 0.8 && spellOf(w) === 'wet') log(w, `A sodden spring. The seed lies cold in the wet furrows and the elders fear a thin harvest${w.techs.includes('granary') && w.food < w.people.length * birthBar(w, 0) ? ', and the young couples will wait for the grain to come in before another child' : ''}.`, 'bad');
    else if (w.harvest < 0.8) log(w, `A dry spring. The elders fear a thin harvest${w.techs.includes('granary') && w.food < w.people.length * birthBar(w, 0) ? ', and the young couples will wait for the grain to come in before another child' : ''}.`, 'bad');
    else if (w.harvest > 1.15) log(w, 'Warm rains this spring. The soil feels rich.', 'good');
    for (const f of w.fields) { if (f.stage === 'harvested') f.stage = 'fallow'; if (f.flat) f.flat = undefined; f.root = f.lost = f.burnt = f.fr = f.ru = f.rl = f.rg = f.eg = undefined; }
    leaYear(w, c);
    temperYear(w, c);
    if (w.laid) w.laid.y = w.laid.yg = w.laid.yr = 0;
    if (w.cb) w.cb.y = w.cb.yd = 0;
    w.stats.yw =w.stats.yr = w.stats.yk = w.stats.yi = w.stats.yg = w.stats.ybd = w.stats.yold = w.stats.ymis = w.stats.ylv =w.stats.yjn = w.stats.yfo = w.stats.ysv = 0;
    if (w.ration) { w.ration.ld = w.ration.d; w.ration.d = 0; }
    if (w.heal && w.heal.mw) w.heal.mw.y = 0;
    if (w.rats) {
      if (w.rats.y >= 50) log(w, `Rats ate ${Math.round(w.rats.y)} grain from the stores last year.`, 'bad');
      w.rats.y = 0;
    }
    if (w.lost) w.lost.y = 0;
    if (w.cough) w.cough.y = w.cough.yd = w.cough.yh = w.cough.yt = 0;
    if (w.lodge) w.lodge.y = w.lodge.yk = 0;
    if (w.ergot) w.ergot.y = w.ergot.yd = w.ergot.py = 0;
    if (w.quarrel) w.quarrel.y = w.quarrel.yf = 0;
    if (w.hedge) { w.hedge.y = 0; if (w.hedge.gy) w.hedge.gy = 0; if (w.hedge.ly) w.hedge.ly = 0; }
    if (w.frost) w.frost.y = 0;
    if (w.surge) w.surge.y = w.surge.yt = 0;
    if (w.ale) w.ale.yg = w.ale.yd = 0;
    if (w.bear) w.bear.yr = 0;
    if (w.wade) w.wade.y = 0;
    if (w.smudge) w.smudge.y = 0;
    w.stats.yfr = 0;
    if (w.rust) { w.rust.y = 0; w.rust.cur = null; }
    if (w.rogue) w.rogue.y = 0;
    if (w.lone) w.lone.yh = 0;
    if (w.bow) w.bow.y = 0;
    if (w.lore) w.lore.y = 0;
    if (w.muck) { w.muck.y = 0; w.muck.yg = 0; if (w.muck.wr) w.muck.wr.y = 0; }
    if (w.pare) w.pare.y = 0;
    if (w.cheese) { w.cheese.y = 0; w.cheese.ye = 0; }
    if (w.spring) { w.spring.yd = 0; w.spring.yt = 0; w.spring.yc = 0; }
    crowYear(w);
    if (w.terra) terraYear(w, c);
    raidYear(w, c);
    if (w.hides) w.hides = Math.floor(w.hides * 0.6); // hides crack and wear out over a year of use
    let rot = 0; // wattle rots at the stakes over a wet year
    for (const f of w.fields) if (f.fence && rnd(w) < FENCE_ROT) { f.fence = undefined; rot++; }
    if (rot) log(w, `${plural(rot, 'fence has', 'fences have')} rotted at the stakes over the year.`, 'info');
  }
  if (w.beasts) wilds(w, c);
  if (w.pigs !== undefined) pigDay(w, c, rotNow);
  const was = w.wx ? w.wx.k : 'clear', wasN = w.wx ? w.wx.n : 0;
  weather(w, c);
  if (w.lie) lieDay(w, c);
  if (w.blaze !== undefined) blazeDay(w, c, was, wasN);
  festDay(w, c);
  taleDay(w, c);
  snowDay(w, c);
  if (w.stones !== undefined) stoneDay(w, c);
  if (w.vigil !== undefined) vigilDay(w, c);
  if (w.wade !== undefined) wadeDay(w, c);
  const wx = w.wx.k;
  if (w.surge !== undefined) surgeDay(w, c, wx);
  if (w.raid) raidNight(w, c, wx);
  if (w.raid && !w.watch && w.raid.n >= WATCH_RAIDS && raidSeason(c)) learnWatch(w);
  if (w.watch && !w.moon && w.watch.n >= MOON_WATCH && raidSeason(c) && moonLight(c.day) === 15) learnMoon(w, c);
  // crops rot at the first frost
  if (c.doy === DAYS_PER_SEASON * 3) {
    let rot = 0;
    for (const f of w.fields) if (f.stage === 'planted' || f.stage === 'ripe') { f.stage = 'fallow'; f.growth = 0; f.lost = f.eg = undefined; rot++; }
    if (rot) log(w, `Frost takes ${rot} unharvested field${rot > 1 ? 's' : ''}.`, 'bad');
    if (w.rust && w.rust.cur) rustEnds(w);
  }
  // a cold snap after the sowing: frost on the young shoots
  if (w.frost !== undefined && c.season === 0 && wx === 'cold' && c.year >= FROST_YEAR) frostNight(w);
  // growth
  if (c.season < 3) {
    const g = WX_GROW[wx] / GROW_DAYS;
    for (const f of w.fields) if (f.stage === 'planted') {
      f.growth = Math.min(1, Math.round((f.growth + g) * 10000) / 10000);
      if (f.growth >= 1) f.stage = 'ripe';
    }
    if (w.laid && (wx === 'rain' || wx === 'storm')) laidWet(w);
    if (w.rust !== undefined) rustDay(w, c, wx);
    ergotEar(w, c, wx);
    w.wild = Math.min(WILD_CAP, w.wild + (wx === 'heat' ? WILD_REGEN / 2 : wx === 'rain' ? WILD_REGEN + 2 : WILD_REGEN));
  }
  // a storm churns the shallows; snow and ice slow the fish
  if (w.shore) w.fish = Math.min(FISH_CAP, w.fish + (wx === 'storm' ? 0 : wx === 'snow' ? 1 : c.season < 3 ? FISH_REGEN : 2));
  // forests regrow
  for (let k = 0; k < 60; k++) {
    const x = ri(w, MAP), y = ri(w, MAP), i = idx(x, y);
    if (w.tiles[i] === T.FOREST && w.wood[i] < TREE_MAX) w.wood[i]++;
    else if (w.tiles[i] === T.GRASS && rnd(w) < 0.05 && !(w.wear && w.wear[i] >= PATH_AT) && !(w.hay && w.hay.m.includes(i)) && !nearBuild(w, x, y, 1) &&
      ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => tile(w, x + a, y + b) === T.FIELD) &&
      [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => tile(w, x + a, y + b) === T.FOREST)) {
      if (w.terra) scrubStart(w, i, 1); // brambles first; the trees follow in a year or two
      else { setTile(w, i, T.FOREST); w.wood[i] = 1; }
    }
  }
  if (w.terra) terraDay(w, c, wx);
  if (w.wear) paths(w, c);
  // winter fuel; a cold snap doubles it, and even out of winter it sends people to the woodpile
  const burn = c.season === 3 ? (wx === 'cold' ? 2 : wx === 'snow' ? 1.3 : 1) : wx === 'cold' ? 0.5 : 0;
  if (burn > 0) {
    const homes = w.buildings.filter((b) => isHouse(b) && b.progress >= 1 && w.people.some((p) => p.home === b.id)).length;
    const warm = (homes ? Math.min(HIDE_WARM, ((w.hides || 0) / homes) * HIDE_WARM) : 0) + loomCover(w) * BLANKET_WARM;
    const need = Math.round(homes * FUEL_PER_HOUSE * burn * (1 - warm) * 100) / 100;
    if (hearths(w, need, c)) { if (w.stats.cold) { w.stats.cold = false; log(w, 'Every hearth is lit again.', 'good'); } }
    else if (!w.stats.cold) { w.stats.cold = true; log(w, w.wy ? 'The woodyard is bare. Homes go cold.' : 'The woodpile is bare. Homes go cold.', 'bad'); }
  } else w.stats.cold = false;

  if (w.rats !== undefined) rats(w, c);
  if (w.wy !== undefined) wyDay(w, c);
  if (w.pot !== undefined) potDay(w, c);
  if (w.bees !== undefined) beeDay(w, c);
  if (w.canoe !== undefined) canoeDay(w, c);
  if (w.seal !== undefined) sealDay(w, c);
  if (w.copse !== undefined) copseDay(w, c);
  if (w.hedge) hedgeDay(w, c);
  if (w.whale) whaleDay(w, c);
  if (w.wreck) wreckDay(w, c);
  if (w.fever) fever(w, c, fx);
  if (w.ergot) ergotDay(w, c, fx);
  if (w.cough !== undefined) coughDay(w, c, fx);
  if (w.quarrel !== undefined) quarrelDay(w, c, fx);
  if (w.inc !== undefined) incDay(w, c);
  if (w.land !== undefined) landDay(w, c);
  if (w.isle && w.isle.fo && w.isle.fo.sh) foPeaceDay(w, c);
  if (w.land && w.pan !== undefined) panDay(w, c, wx);
  if (w.street !== undefined) streetDay(w, c);
  if (w.heal !== undefined) herbs(w, c);
  if (w.spring !== undefined) springDay(w, c, wx);
  if (w.well !== undefined) wellDay(w, c);
  if (w.goats !== undefined) goatDay(w, c);
  if (w.loom !== undefined) loomDay(w, c, wx);
  if (w.ale !== undefined) aleDay(w, c, wx);
  if (w.jobs !== undefined) jobsDay(w, c);
  if (w.pot || w.loom || w.ale) { tradesDay(w); if (!w.swap) w.swap = newSwap(); swapDay(w, c); }
  if (w.muck) { muckDay(w); wrackDay(w); }
  soilDay(w);
  if (w.dogs !== undefined) dogDay(w, c);
  lifeAndDeath(w, c);
  pairing(w);
  housing(w);
  homesDay(w, c);

  w.hist.daily.push([c.day, w.people.length, Math.round(w.food), Math.round(w.timber)]);
  if (w.hist.daily.length > 400) w.hist.daily.splice(0, w.hist.daily.length - 400);
  if (w.people.length > w.stats.peak) {
    for (const m of [10, 25, 50, 100, 200, 400]) if (w.stats.peak < m && w.people.length >= m) milestone(w, `${w.name} is home to ${m} people.`);
    w.stats.peak = w.people.length;
  }
  if (w.people.length === 0 && !w.stats.empty) {
    w.stats.empty = true;
    milestone(w, `The last fire on ${w.name} goes out.`);
  }
  if (w.people.length === 0 && c.doy === 0) {
    for (let i = 0; i < 2; i++) {
      const f = addPerson(w, 'f', 19 + ri(w, 8), null, null, null), m = addPerson(w, 'm', 19 + ri(w, 8), null, null, null);
      f.partner = m.id; m.partner = f.id;
    }
    w.stats.empty = false;
    milestone(w, `A boat of four settlers finds the cold hearth on ${w.name} and relights it.`);
  }
  if (w.people.length) w.stats.empty = false;
  // castaways keep a near-empty island from emptying; on a peopled one they come by wreck in the autumn gales (wreckStorm)
  if (w.people.length < 12 && c.season < 3 && rnd(w) < 0.004) {
    const n = 1 + ri(w, 2);
    const a = addPerson(w, rnd(w) < 0.5 ? 'f' : 'm', 18 + ri(w, 12), null, null, null);
    a.x = a.px = w.fire.x + 0.5; a.y = a.py = w.fire.y + 3.5;
    let text = `${a.name}, a castaway, washes ashore`;
    if (n === 2) { const b = addPerson(w, a.sex === 'f' ? 'm' : 'f', 18 + ri(w, 12), null, null, null); b.partner = a.id; a.partner = b.id; text = `${a.name} and ${b.name} drift ashore on a raft`; }
    log(w, text + '.', 'good');
    if (w.fever && rnd(w) < FEVER_CASTAWAY) { // half drowned and shaking, and the shaking is not only the sea
      fall(w, a, fx);
      if (w.fever.n === 1) feverBegins(w, a, `${a.name} came out of the sea shivering, and the shivering does not stop.`);
    }
  }
}

// ---------- the sky ----------
const COUNT = ['', 'A day', 'Two days', 'Three days', 'Four days', 'Five days', 'Six days', 'A week'];
const spellLen = (n) => COUNT[n] || (n === 14 ? 'Two weeks' : `${n} days`);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function rollWx(w, season, k) {
  const sp = spellOf(w), odds = WX_SPELL[sp][season];
  if (odds.some(([q]) => q === k) && rnd(w) < WEATHER[k].stay) return k;
  let r = rnd(w) * WX_TOTAL[sp][season];
  for (const [q, p] of odds) { if (r < p) return q; r -= p; }
  return odds[odds.length - 1][0];
}
function weather(w, c) {
  const s = w.wx;
  const next = s.nx || rollWx(w, c.season, s.k); // with sky lore, today was already rolled yesterday
  if (w.lore) loreMorning(w, c, s.k, next);
  if (next === s.k) s.n++;
  else {
    endSpell(w, s);
    if (s.k === 'storm') { whaleStorm(w, c, s.n); wreckStorm(w, c, s.n); wrackStorm(w, c, s.n); }
    if (s.fk || s.fs) frostTold(w, s);
    if (s.k === 'cold' && w.smudge && w.smudge.on.length) frostWasted(w); // the fires burnt all night and the snap broke under them
    if (s.k === 'fog' && w.lore && w.lore.fl == null && s.n >= FOG_LEARN && w.goats && ((w.fauna && w.fauna.fa) || (w.lost && w.lost.n) || s.gl)) learnFog(w, s);
    w.wx = newWx(next);
    if ((s.k === 'rain' || s.k === 'storm') && s.n >= BOW_RAIN && (next === 'clear' || next === 'heat') && c.season < 3) bowComes(w, c, s);
    if (next === 'storm' && w.lore) { /* told in loreMorning */ }
    else if (next === 'storm') log(w, 'Black clouds roll in off the sea. Everyone runs for shelter.', 'bad');
    else if (next === 'cold' && c.season === 3) log(w, 'A hard frost grips the island. The woodpile shrinks fast.', 'bad');
    else if (next === 'heat') log(w, 'The sun beats down. The soil cracks.', 'info');
    else if (next === 'fog') fogComes(w);
  }
  if (w.wx.k === 'storm') storm(w);
  if (w.wx.k === 'fog') w.stats.yg = (w.stats.yg || 0) + 1;
  if (w.lore === null && s.k === 'storm' && next !== 'storm' && s.r) learnLore(w);
  if (w.lore) w.wx.nx = rollWx(w, clock(w.t + TICKS_PER_DAY).season, w.wx.k);
}

// ---------- spells of years ----------
// w.clim { k kind now, y first year, n years it runs, kn year the eldest named it (null until then), nm who named it,
// past [{k, a first year, b last year, nm}] }. Chosen at New Year; the islanders only know a spell once they have
// lived through a year of it, and only then change how they work.
const climShape = () => ({ k: 'usual', y: 1, n: SPELL_GAP + 1, kn: null, nm: null, past: [] });
const spellOf = (w) => (w.clim ? w.clim.k : 'usual');
const spellKnown = (w) => !!(w.clim && w.clim.k !== 'usual' && w.clim.kn != null);
export const spellNow = (w) => { const C = w.clim; return C && C.k !== 'usual' ? { k: C.k, name: SPELLS[C.k].name, short: SPELLS[C.k].short, yr: clock(w.t).year - C.y + 1, known: C.kn != null, nm: C.nm } : null; };
const spellKeep = (w) => (spellKnown(w) ? SPELL_KEEP[w.clim.k] : 1);
const SPELL_NAMED = {
  hard: (who, nm) => `The winter just gone froze the water troughs through and iced the sea along the rocks, and the frosts came early and went late. ${who} says that over the sea the old ones called this the hard winters, and that they come for years together. Until they pass the woodpile is to be built a third higher, and fewer goats kept over the winter. ${nm} is in for the hard winters.`,
  wet: (who, nm) => `All last year the rain came in off the sea: the paths went to mud, the grain stood grey in the ear and the hay would not dry. ${who} says one wet year brings others, and calls them the wet years. Until they are over more grain is kept back in the stores, and the brewer and the traders are given less of it. ${nm} is in for the wet years.`,
  dry: (who, nm) => `All last year the rain held off, and by midsummer the grass was brown as a hide. ${who} says one dry year brings others, and calls them the dry years. Grain is kept back against a thin harvest, and fewer goats are kept on the burnt grass. ${nm} is in for the dry years.`,
  kind: (who, nm) => `Last summer was long and golden, the grain standing high and the evenings warm enough to sleep outside, and ${who} says such summers come in runs. ${who} calls them the long summers and says to make the most of them while they last: the brewer is let have more grain, and the traders too. ${nm} is in for the long summers.`,
};
const SPELL_COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const SPELL_TALE = {
  hard: 'how the sea froze along the rocks, the woodpile was the size of a house by autumn and still it was gone before the spring',
  wet: 'how it rained until the grain sprouted in the ear, the paths were rivers of mud and the goats limped in the pen',
  dry: 'how the spring sank between its stones, the grass burnt brown by midsummer and the grain came up thin',
  kind: 'how the summers went on and on, the grain stood higher than the children and nobody went to bed before dark',
};
function climYear(w, c) {
  const C = w.clim || (w.clim = climShape());
  if (c.year < C.y + C.n) { if (C.k !== 'usual' && C.kn == null && c.year > C.y) spellNamed(w, C, c); return; }
  if (C.k !== 'usual') spellEnds(w, C, c);
  if (C.k !== 'usual') { C.k = 'usual'; C.n = SPELL_GAP + ri(w, SPELL_GAP_SPAN); }
  else {
    const last = C.past.length ? C.past[C.past.length - 1].k : null, opts = SPELL_KINDS.filter(([k]) => k !== last);
    let r = rnd(w) * opts.reduce((a, [, p]) => a + p, 0);
    C.k = opts[opts.length - 1][0];
    for (const [k, p] of opts) { if (r < p) { C.k = k; break; } r -= p; }
    C.n = SPELL_LEN + ri(w, SPELL_SPAN);
  }
  C.y = c.year; C.kn = null; C.nm = null;
}
function spellNamed(w, C, c) {
  const e = elder(w);
  if (!e) return;
  C.kn = c.year; C.nm = e.name;
  const before = C.past.filter((s) => s.k === C.k).pop();
  const like = before ? ` The old ones remember ${SPELLS[C.k].name} of year ${before.a}, and nod.` : '';
  milestone(w, SPELL_NAMED[C.k](e.name, w.name) + like);
}
function spellEnds(w, C, c) {
  const a = C.y, b = c.year - 1, n = b - a + 1, nm = SPELLS[C.k].name;
  C.past.push({ k: C.k, a, b, nm: C.nm });
  if (C.past.length > SPELL_PAST) C.past.shift();
  const rows = (w.hist.yearly || []).filter((r) => r.pop), per = (r) => r.harvest / r.pop;
  const inS = rows.filter((r) => r.y >= a && r.y <= b), out = rows.filter((r) => (r.y < a || r.y > b) && r.y > 2 && !r.sp);
  let crop = '';
  if (inS.length && out.length) {
    const q = inS.reduce((s, r) => s + per(r), 0) / inS.length / (out.reduce((s, r) => s + per(r), 0) / out.length);
    crop = q < 0.85 ? ' The harvests ran thin all through them.' : q > 1.12 ? ' The harvests were the best anyone can remember.' : '';
  }
  if (C.kn == null) { log(w, `The odd run of ${SPELLS[C.k].short} has passed, and the island's weather goes back to its old ways.`, 'info'); return; }
  milestone(w, `${Cap(nm)} are over: ${SPELL_COUNT[n] || n} years of them, from year ${a} to year ${b}.${crop} ${C.k === 'kind' ? 'The old ones say the island will pay for them yet.' : `The village goes back to its old ways, and ${nm} go into the tales.`}`);
}

// ---------- sky lore ----------
// w.lore { nm first reader, at, n storms called, h called right, m storms missed, f false alarms, s roofs held, y this year,
// g fields cut by firelight, on the day a storm is called for, rd who called it }; b.tie: the roof is roped down with stones
const stormDays = (w) => (w.hist.yearly || []).reduce((n, r) => n + (r.storms || 0), 0) + (w.stats.ys || 0);
function learnLore(w) {
  const who = elder(w);
  if (!who || ageY(w, who) < LORE_AGE || stormDays(w) < LORE_STORMS) return;
  w.lore = { nm: who.name, at: w.t, n: 0, h: 0, m: 0, f: 0, s: 0, y: 0, g: 0, on: -1, rd: who.name, ...FOG_FRESH(), ...SKY_FRESH(), ...FROST_FRESH() };
  w.lore.ri = who.id;
  if (skillOf(who, 'sky') < SKY_FIRST) (who.sk || (who.sk = {})).sky = SKY_FIRST;
  if (!w.techs.includes('lore')) w.techs.push('lore');
  milestone(w, `The wind drops and ${who.name} climbs up to look at the torn thatch. ${who.name} has sat out ${stormDays(w)} days of storm on ${w.name}, and says every one of them was told the evening before, for anyone who could read it: ` +
    `a red sky in the west, mares' tails high up, the gulls coming in off the sea, the hearth smoke beating down. From now on, at the evening fire, the eldest will look out over the sea and say what the morning will bring. ${w.name} learns to read the sky.`);
}
// the evening fire: the eldest looks at the sky over the sea
function loreRead(w, c) {
  const L = w.lore, nx = w.wx.nx;
  const who = skyReader(w, c);
  if (!who) return;
  skyPractise(w, who, SKY_EVE);
  if (L.zl != null && nx && smudgeEve(w, c)) frostRead(w, c, L, who, nx);
  if (w.wx.k === 'storm' || !nx) return; // in a storm already: the stones stay on
  const sk = skillOf(who, 'sky');
  let call = false;
  if (nx === 'storm') { if (rnd(w) < skyHit(sk)) call = true; else L.m++; }
  else if ((nx === 'rain' || nx === 'fog') && rnd(w) < LORE_FALSE * skyFalse(sk)) call = true;
  if (!call) { if (L.fl != null && w.wx.k !== 'fog') fogRead(w, c, L, who, nx); return; }
  L.on = c.day + 1; L.n++; L.rd = who.name;
  const ripe = w.fields.some((f) => f.stage === 'ripe');
  log(w, `At the evening fire ${who.name} looks out to sea: ${LORE_SIGNS[c.day % LORE_SIGNS.length]}. "A storm by morning." ${ripe ? 'The ripe grain is cut by firelight and stones' : 'Stones'} are hung on the thatch.`, 'info');
}
// the same evening fire in a spring cold snap, when the smudge fires would go out tonight: will the cold hold till morning?
function frostRead(w, c, L, who, nx) {
  const sk = skillOf(who, 'sky');
  let call = false;
  if (nx !== 'cold') { if (rnd(w) < FROST_HIT + LORE_HIT_SK * sk / 100) call = true; }
  else if (rnd(w) < FROST_FALSE * skyFalse(sk)) call = true;
  if (!call) return;
  L.zt = c.day + 1; L.zn++; L.rd = who.name;
  log(w, `At the evening fire ${who.name} looks up: ${BREAK_SIGNS[c.day % BREAK_SIGNS.length]}. "The cold breaks tonight." The straw stays in the byre and the young sleep in their beds.`, 'info');
}
// a spring cold snap that has held long enough for the smudge fires to go out tonight, with young grain to keep
function smudgeEve(w, c) {
  if (!w.smudge || c.season !== 0 || c.year < FROST_YEAR || !w.wx || w.wx.k !== 'cold' || w.wx.n < FROST_SET_IN - 1) return false;
  return w.fields.some((f) => f.stage === 'planted' && f.growth < 0.7);
}
// the smudgers sat up all night and the morning came in mild: after enough of those, the reader learns what a breaking snap looks like
function frostWasted(w) {
  const S = w.smudge;
  S.wz++;
  const L = w.lore;
  if (!L || L.zl != null || S.wz < FROST_LORE_WASTE) return;
  const who = aliveId(w, L.ri) || elder(w);
  if (!who) return;
  L.zl = w.t; L.znm = who.name;
  milestone(w, `The smudgers trail in at dawn with red eyes and wet straw on their backs, and the grass is not even white: the cold broke in the night while they sat by their fires. That makes ${S.wz} nights of sleep and straw for nothing. ` +
    `${who.name} thinks back over those nights, and the signs were there at dusk each time: the wind backing round to the south-west, soft cloud coming up over the far isle, a blur round the stars. ` +
    `From now on, on a smudge evening, ${pron(who)} will look at the sky first, and if the cold is breaking the straw stays in the byre. ${w.name} learns the signs of the frost.`);
}
// who reads the sky tonight: the reader while able; a stand-in (the best eye) while the reader is sick or out lost;
// a new reader (the best eye, the apprentice first among equals) once the old one is dead or too dim-sighted
const skyOk = (w, p) => !p.dead && !p.sick && ageY(w, p) >= 14 && !(w.horn && w.horn.hid === p.id) && !(w.lost && w.lost.cur && w.lost.cur.id === p.id);
function skyBest(w, not) {
  let best = null, bs = -1;
  for (const p of w.people) {
    if (p === not || !skyOk(w, p) || ageY(w, p) >= SKY_OLD) continue;
    const s = skillOf(p, 'sky') + (w.lore.ap === p.id ? 15 : 0); // the one who sat at the reader's elbow comes first
    if (s > bs || (s === bs && (p.born < best.born || (p.born === best.born && p.id < best.id)))) { bs = s; best = p; }
  }
  return best;
}
function skyReader(w, c) {
  const L = w.lore, cur = aliveId(w, L.ri);
  if (cur && ageY(w, cur) < SKY_OLD) {
    if (!skyOk(w, cur)) return skyBest(w, cur) || null; // stands in for tonight only
    if (c.dos % 30 === 0 || L.ap == null) skyApprentice(w, L, cur);
    L.rn++;
    return cur;
  }
  const next = skyBest(w, cur);
  if (!next) return null;
  const apP = L.ap != null ? aliveId(w, L.ap) : null, young = apP && apP !== next && ageY(w, apP) < 14 ? apP : null;
  const old = L.rd, sk = skillOf(next, 'sky'), ap = L.ap === next.id, yrs = ap ? Math.max(1, c.year - L.ay) : 0, N = Cap(pron(next));
  const gone = cur ? `${cur.name}'s eyes are too dim now to see the far edge of the sea.` : `With ${old} gone, the place by the evening fire that looks out to sea stands empty.`;
  const txt = ap && sk >= 15 ? `${gone} ${next.name} sat at ${old}'s elbow by the fire every evening for ${plural(yrs, 'year', 'years')}, and takes the place now. ${N} reads the sky ${sk >= 70 ? 'as well as ' + old + ' did' : sk >= 40 ? 'well enough' : 'haltingly'}.`
    : sk >= 15 ? `${gone} ${next.name}, who has watched the sky beside ${old} often enough, reads it now.`
      : `${gone} ${young ? `${young.name}, who sat at ${old}'s elbow, is still too young to be listened to.` : `Nobody sat with ${old} to learn the signs.`} ${next.name} looks out over the water at dusk and is not sure what ${pron(next)} sees: storms will come in unwarned until ${pron(next)} learns.`;
  if (L.rk === 1) milestone(w, txt); else log(w, txt, sk >= 15 ? 'good' : 'bad');
  L.ri = next.id; L.rd = next.name; L.rk++; L.rn = 0;
  if (ap) L.ap = null;
  skyApprentice(w, L, next);
  return next;
}
// one young islander sits at the reader's elbow: the reader's own child first, then someone from the same house, then the youngest who is old enough
function skyApprentice(w, L, r) {
  const a = L.ap != null ? aliveId(w, L.ap) : null;
  if (a && a !== r && ageY(w, a) < SKY_AP_TOP) return;
  L.ap = null;
  let best = null, bs = 1e9;
  for (const q of w.people) {
    if (q.dead || q === r) continue;
    const age = ageY(w, q);
    if (age < SKY_AP_AGE || age >= SKY_AP_PICK) continue;
    const sc = (q.mother === r.id || q.father === r.id ? 0 : r.home != null && q.home === r.home ? 20 : 50) + age - skillOf(q, 'sky') * 0.5;
    if (sc < bs) { bs = sc; best = q; }
  }
  if (!best) return;
  L.ap = best.id; L.ay = clock(w.t).year;
  log(w, `${best.name} starts sitting by ${r.name} at the evening fire, to learn the signs in the sky over the sea.`, 'info');
}
const SKY_MARKS = [
  [50, (p) => `${p.name} reads the evening sky with hardly a glance now. Fewer storms come in unwarned, and fewer stones are hung for nothing.`],
  [85, (p) => `${p.name} can smell a storm two tides off. People say the sea tells ${p.sex === 'f' ? 'her' : 'him'} its plans.`],
];
function skyPractise(w, p, g) {
  const L = w.lore, s = skillOf(p, 'sky');
  practise(w, p, 'sky', g, false);
  if (p.id !== L.ri) return;
  const n = skillOf(p, 'sky');
  for (const [m, t] of SKY_MARKS) if (s < m && n >= m) log(w, t(p), 'good');
  const a = L.ap != null ? aliveId(w, L.ap) : null;
  if (a && !a.sick) { practise(w, a, 'sky', g * SKY_AP, false); (a.skb || (a.skb = {})).sky = p.name; }
}
// the same evening fire: no storm, but is a fog coming in off the sea?
function fogRead(w, c, L, who, nx) {
  let call = false;
  const sk = skillOf(who, 'sky');
  if (nx === 'fog') { if (rnd(w) < FOG_HIT + LORE_HIT_SK * sk / 100) call = true; else L.fm++; }
  else if (nx === 'clear' && rnd(w) < FOG_FALSE * skyFalse(sk)) call = true;
  if (!call) return;
  L.fg = c.day + 1; L.fn++; L.rd = who.name;
  log(w, `At the evening fire ${who.name} looks out to sea: ${FOG_SIGNS[c.day % FOG_SIGNS.length]}. "Fog by morning." ${w.goats ? 'The goats will stay in the pen tomorrow, and the' : 'The'} little ones by the houses.`, 'info');
}
// the goats stay in and the little ones by the houses: on a fog day that was called, or once it has lain a day already
export function fogKept(w) {
  const L = w.lore;
  return !!(L && L.fl != null && w.wx && w.wx.k === 'fog' && (w.wx.n >= 2 || L.fg === clock(w.t).day));
}
function learnFog(w, s) {
  const who = elder(w);
  if (!who) return;
  const L = w.lore, lostN = (w.lost && w.lost.n) || 0, bit = (w.fauna && w.fauna.fa) || 0;
  L.fl = w.t; L.fnm = who.name;
  if (!w.techs.includes('foglore')) w.techs.push('foglore');
  const fogDead = (w.graves || []).filter((g) => /fog/.test(g.why)).map((g) => g.n);
  const cost = [bit && (bit === 1 ? 'a wolf has come out of it' : `wolves have come out of it ${bit} times`), lostN && (lostN === 1 ? 'one of the village has been lost in it' : `${lostN} have been lost in it`), fogDead.length && `${fogDead.slice(0, 3).join(' and ')} did not come home from it`].filter(Boolean);
  const len = spellLen(s.n);
  milestone(w, `${len} of fog ${len.startsWith('A ') ? 'lifts' : 'lift'}, and ${who.name} sits on by the evening fire long after the others have gone in. ${cost.length ? `On ${w.name} ${cost.length > 1 ? cost.slice(0, -1).join(', ') + ' and ' + cost[cost.length - 1] : cost[0]}. ` : ''}` +
    `Thinking back over every grey morning, ${pron(who)} finds the sign was always there the night before: the wind dropping away, the sea lying flat and oily, the far isle standing up sharp and close, the dew down early on the grass. ` +
    `From now on, when the eldest says "fog by morning", the goats stay in the pen and the small ones by the houses. ${w.name} learns the fog signs.`);
}
// first thing in the morning: was the reading right? The stones come off once the wind has gone
function loreMorning(w, c, was, next) {
  const L = w.lore;
  if (L.fg === c.day || L.on === c.day || (next === 'storm' && was !== 'storm') || (L.fl != null && next === 'fog' && was !== 'fog')) {
    const r = aliveId(w, L.ri); // the morning shows whether last night's sky was read right
    if (r) skyPractise(w, r, SKY_MORN);
  }
  if (L.fl != null && L.fg === c.day) {
    if (next === 'fog') {
      L.fh++;
      if (L.fh === 1) milestone(w, `Grey fog lies over ${w.name} at first light, just as ${L.rd} said it would. The pen gate stays shut and the children are kept in. Out in the white a wolf howls, and finds nothing to take.`);
    } else { L.ff++; log(w, `${L.rd} called a fog, but the morning comes in ${next === 'clear' ? 'bright and clear' : next === 'rain' ? 'wet' : 'grey but open'}. The goats are let out late.`, 'info'); }
  }
  if (L.zt === c.day) {
    L.zt = -1;
    const r = aliveId(w, L.ri);
    if (r) skyPractise(w, r, SKY_MORN);
    if (next !== 'cold') {
      L.zh++;
      if (L.zh === 1) milestone(w, `The morning comes in mild, with the wind round in the south-west and no white on the grass, and the young grain stands green in every field. ${L.rd} said the cold would break, and nobody sat up for nothing.`);
    } else {
      L.zw++;
      log(w, `${L.rd} said the cold would break, but the dawn comes in still and white, and there was no smoke over the young grain in the night.`, 'bad');
    }
  }
  if (L.on === c.day) {
    L.on = -1;
    if (next === 'storm') {
      L.h++;
      if (L.h === 1) milestone(w, `Black clouds roll in off the sea at first light, just as ${L.rd} said they would. This time the ripe grain is already in and the roofs are roped down with stones, and everyone is indoors before the first gust. Nobody on ${w.name} laughs at sky-reading now.`);
      else log(w, `The storm ${L.rd} read in the sky comes in at first light. The village is ready for it.`, 'bad');
    } else {
      L.f++;
      log(w, `${L.rd} called a storm, but the morning comes in ${next === 'rain' ? 'grey and drizzling' : next === 'fog' ? 'thick with fog' : 'calm'}. The children laugh at the stones hanging off the roofs.`, 'info');
    }
  } else if (next === 'storm' && was !== 'storm') log(w, 'Black clouds roll in off the sea with no warning in last night\'s sky. Everyone runs for shelter.', 'bad');
  if (next !== 'storm') for (const b of w.buildings) if (b.tie) b.tie = undefined;
}
// a warned evening: cut what is ripe, then rope the roofs
function prepTask(w, p) {
  const f = nearestFree(w, workLists(w).ripe, p, 'ripe', 'f');
  if (f) return { k: 'harvest', key: 'f' + f.id, x: f.x, y: f.y, h: LORE_REAP, eve: 1 };
  const b = nearest(w.buildings, p, (o) => o.progress >= 1 && !o.dmg && !o.tie && w.res['y' + o.id] == null);
  if (b) return { k: 'tie', key: 'y' + b.id, x: b.x, y: b.y, h: 1 };
  return null;
}
export const loreTied = (b) => !!b.tie;

function fogComes(w) {
  w.stats.fogs = (w.stats.fogs || 0) + 1;
  if (w.stats.fogs > 1) { log(w, 'Fog rolls in off the sea. The shore goes quiet and the trees fade to grey.', 'info'); return; }
  const who = elder(w);
  milestone(w, `A wall of grey rolls in off the sea and swallows ${w.name}. From the beach ${who ? who.name : 'nobody'} cannot see the water, and from the fields nobody can see the trees. ` +
    'Nobody fishes and nobody hunts, and somewhere out in the white a wolf howls in broad day.');
}

function storm(w) {
  const s = w.wx;
  w.stats.ys = (w.stats.ys || 0) + 1;
  // wind lays tall grain flat; it can't be sown again until spring
  for (const f of w.fields) {
    if (f.stage !== 'ripe' && !(f.stage === 'planted' && f.growth >= 0.5)) continue;
    if (f.flat) continue; // already lying in the mud
    if (rnd(w) < STORM_FLATTEN) {
      s.f++; w.stats.yf = (w.stats.yf || 0) + 1;
      if (!w.laid && w.hist.yearly.length >= LAID_YEARS) learnLaid(w, f);
      if (w.laid) layDown(w, f);
      else { f.stage = 'fallow'; f.growth = 0; f.flat = 1; }
    }
  }
  for (const f of w.fields) if (f.fence && rnd(w) < FENCE_STORM) { f.fence = undefined; s.g = (s.g || 0) + 1; }
  // and now and then it takes a roof
  if (rnd(w) < STORM_ROOF) {
    const standing = w.buildings.filter((b) => b.progress >= 1);
    if (standing.length) {
      const b = standing[ri(w, standing.length)];
      if (b.tie && rnd(w) < LORE_HOLD) { s.held = (s.held || 0) + 1; w.lore.s++; w.lore.y++; }
      else if (thatchFresh(w, b) && rnd(w) < THATCH_HOLD) { s.th = (s.th || 0) + 1; } // new thatch, pegged tight: the wind cannot get under it
      else { b.progress = 0.75; b.dmg = 1; b.tie = undefined; s.r++; }
    }
  }
}

// ---------- laid grain ----------
function learnLaid(w, f) {
  const who = elder(w), nm = who ? who.name : 'One of the old ones';
  const ripe = f.stage === 'ripe' || f.growth >= LAID_RISE;
  w.laid = { n: 0, g: 0, y: 0, yg: 0, r: 0, yr: 0, nm, at: w.t };
  milestone(w, `The wind lays a field of ${ripe ? 'full-eared' : 'green'} grain flat in the mud. Until now ${w.name} has left such fields to rot. ` +
    `This time ${nm} wades in, lifts a fistful of the stalks and finds the ears still on them. "Cut it where it lies, before the rain gets into it." ` +
    'From now on laid grain is cut by hand, bent double, stalk by stalk: slower work and less of it, but not lost.');
}
function layDown(w, f) {
  const green = f.stage === 'planted' && f.growth < LAID_RISE;
  f.flat = 1;
  f.lost = Math.min(LAID_ROT - 0.05, Math.round(((f.lost || 0) + (green ? LAID_GREEN : LAID_LOSS)) * 1000) / 1000);
  w.laid.y++;
}
// a wet day: the laid grain lies in the water and spoils a little more; past LAID_ROT it is given up
function laidWet(w) {
  const L = w.laid;
  let gone = 0;
  for (const f of w.fields) {
    if (!f.flat || (f.stage !== 'ripe' && f.stage !== 'planted')) continue;
    const l = Math.round(((f.lost || 0) + (f.stage === 'ripe' ? LAID_SPROUT : LAID_MOULD)) * 1000) / 1000;
    if (l < LAID_ROT) { f.lost = l; continue; }
    f.stage = 'fallow'; f.growth = 0; f.lost = f.eg = undefined; gone++;
  }
  if (!gone) return;
  L.r += gone; L.yr += gone;
  log(w, gone === 1 ? 'The grain in a laid field has sprouted in the ear and gone black in the wet. It is dug back into the ground.'
    : `The grain in ${gone} laid fields has sprouted in the ear and gone black in the wet. It is dug back into the ground.`, 'bad');
}
export const laidNow = (w) => (w.laid ? w.fields.filter((f) => f.flat && (f.stage === 'ripe' || f.stage === 'planted')).length : 0);

// ---------- storm tides ----------
// w.surge { n tides, k fields drowned in all, y this year, s fields salted now, g driftwood, last tick, nm who saw the first, at };
// f.sa wet days still needed to wash the salt out, f.sw tick the sea came over it. A storm day at a spring tide (new or full
// moon) can drive the sea over the low fields behind the beach; nothing is sown in them until the rain has washed them clean.
const SURGE_YEAR = 3;        // never in the first years
const SURGE_P = 0.06;        // chance per storm day at a spring tide (~1 tide in 4 years)
const SURGE_LEVEL = 230;     // how high the sea comes, on the seaReach() scale (sand lies below 200), plus up to SURGE_VAR
const SURGE_VAR = 80;
const SURGE_LONG = 50;      // higher again once the storm has blown 3 days
const SURGE_SHARE = 4;       // it drowns at most a quarter of the fields (at least 3, if that many lie low)
const SURGE_DRIFT = 6;       // driftwood off the tide line, plus up to as much again
const SURGE_WET = 30;        // hours the low ground lies under sea water
const SURGE_GAP = 10;        // days before the next spring tide can bring the sea over again
const SURGE_BOAT = 0.5;    // chance the dugout, drawn up on the landing, is taken by the tide
const SALT_WASH = 45;        // wet days (rain, storm, snow) to wash a drowned field clean, plus up to SALT_MORE
const SALT_MORE = 25;
const SURGE_WRACK = 4;       // driftwood picked off the tide line per drowned field
export const springTide = (day) => { const a = moonAge(day); return a <= 1 || a >= MOON_DAYS - 1 || (a >= 14 && a <= 16); };
// For every tile, the lowest sea (in thousandths of the land height genesis drew the island from) at which the water
// can run to it from the shore without climbing anything higher. Sand lies below 200. The ground and the sea never
// change, so it is worked out once per world and kept in the cache.
export function seaReach(w) {
  const c = cacheOf(w);
  if (c.reach) return c.reach;
  const N = MAP * MAP, H = new Int16Array(N), R = new Int16Array(N).fill(32767), B = [];
  for (let l = 0; l <= 1000; l++) B.push([]);
  for (let y = 0; y < MAP; y++) for (let x = 0; x < MAP; x++) {
    const dx = (x - 31.5) / 29, dy = (y - 31.5) / 29, s = w.seed;
    const n = vnoise(x, y, 16, s) * 0.6 + vnoise(x, y, 6, s + 1) * 0.3 + vnoise(x, y, 3, s + 2) * 0.1;
    const h = 1 - Math.sqrt(dx * dx + dy * dy) * 1.1 + (n - 0.5) * 0.6, i = idx(x, y);
    H[i] = Math.max(0, Math.min(1000, Math.round(h * 1000)));
    if (w.tiles[i] === T.WATER) { R[i] = 0; B[0].push(i); }
  }
  for (let l = 0; l <= 1000; l++) {
    const b = B[l];
    for (let k = 0; k < b.length; k++) {
      const i = b[k];
      if (R[i] !== l) continue;
      const x = i % MAP, y = (i / MAP) | 0;
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + ax, ny = y + ay;
        if (!inMap(nx, ny)) continue;
        const j = idx(nx, ny), nl = Math.max(l, H[j]);
        if (nl < R[j]) { R[j] = nl; B[nl].push(j); }
      }
    }
  }
  c.reach = R;
  return R;
}
function surgeDay(w, c, wx) {
  if (w.surge && w.surge.s) saltWash(w, w.surge, wx);
  if (wx !== 'storm' || c.year < SURGE_YEAR || !springTide(c.day) || !w.fields.length) return;
  if (w.surge && w.t - w.surge.last < SURGE_GAP * TICKS_PER_DAY) return; // one tide to a spring tide
  if (rnd(w) >= SURGE_P) return;
  const lv = SURGE_LEVEL + ri(w, SURGE_VAR) + (w.wx.n >= 3 ? SURGE_LONG : 0), R = seaReach(w), near = [];
  for (const f of w.fields) if (f.sa == null && R[idx(f.x, f.y)] <= lv) near.push(f);
  near.sort((a, b) => R[idx(a.x, a.y)] - R[idx(b.x, b.y)] || a.id - b.id);
  const hit = near.slice(0, Math.max(3, Math.floor(w.fields.length / SURGE_SHARE)));
  let crop = 0, wattle = 0, land = 0;
  for (let i = 0; i < MAP * MAP; i++) if (w.tiles[i] !== T.WATER && R[i] <= lv) land++;
  for (const f of hit) {
    if (f.stage === 'planted' || f.stage === 'ripe') crop++;
    if (f.fence) { f.fence = undefined; wattle++; }
    f.stage = 'fallow'; f.growth = 0; f.lost = f.root = f.flat = f.mk = undefined;
    f.sa = SALT_WASH + ri(w, SALT_MORE); f.sw = w.t;
  }
  const first = !w.surge, who = elder(w), n = hit.length, wood = SURGE_DRIFT + ri(w, SURGE_DRIFT) + n * SURGE_WRACK;
  const S = w.surge || (w.surge = { n: 0, k: 0, y: 0, yt: 0, s: 0, g: 0, b: 0, last: 0, lv: 0, nm: who ? who.name : '', at: w.t });
  S.n++; S.yt++; S.k += n; S.y += n; S.s += n; S.g += wood; S.last = w.t; S.lv = lv;
  logsIn(w, wood);
  const K = w.canoe, boat = !!(K && K.ok && K.at == null && R[idx(K.bx, K.by)] <= lv && rnd(w) < SURGE_BOAT);
  if (boat) { K.ok = 0; K.wk = -1; K.lost++; S.b++; }
  const bed = !!(w.wade && w.wade.c >= 1);
  if (bed) w.wade.c = 0;
  const shore = (boat ? ' The dugout is lifted off the landing and thrown up into the dunes, split from end to end.' : '') + (bed ? ' The cockle bed is scoured down to bare shingle.' : '') + panSanded(w, R, lv);
  const moon = moonLight(c.day) >= 8 ? 'full moon' : 'new moon', low = lowFields(w, R, lv);
  const near2 = low ? ` The water stopped a stone's throw below ${low === 1 ? 'the lowest field' : low <= 5 ? `the ${low} lowest fields` : 'the lowest fields'}.` : '';
  if (first) {
    if (!w.techs.includes('surge')) w.techs.push('surge');
    milestone(w, `On ${w.wx.n === 1 ? 'the first day' : `day ${w.wx.n}`} of the storm, with the ${moon} pulling the tide high, the sea does not stop at the sand. ` +
      (n ? `${who ? who.name : 'The village'} watches grey water pour in over the dunes and spread across ${plural(n, 'field', 'fields')} behind the beach${crop ? ', over the standing grain' : ''}${wattle ? ', and the wattle fences go out with it' : ''}. ` +
        `By evening it has drained back, leaving the ground crusted white and the tide line heaped with weed and ${wood} armfuls of driftwood. ${who ? `${who.name} scoops up a handful of earth, tastes it and spits` : 'The earth tastes of the sea'}: nothing will grow there until the rain has washed it out.`
        : `It comes up over the beach, into the hollows behind the dunes and ${land >= 300 ? 'far up the low ground' : 'up the low ground'} in a sheet of grey water, and by evening it has drained back and left a long line of weed and ${wood} armfuls of driftwood. No field lay low enough to drown.${near2 || ` ${who ? who.name : 'The eldest'} looks from the tide line up to the fields and says grain must never be sown down there.`}`) +
      `${shore} ${w.name} learns what a storm tide can do.`);
  } else {
    const text = (n ? `A storm tide at the ${moon} comes in over the low ground: ${plural(n, 'field', 'fields')} drowned in salt water${crop ? (crop === n ? (n === 1 ? ', grain and all' : ', all of them in grain') : `, ${crop} of them in grain`) : ''}.`
      : `A storm tide at the ${moon} runs up over the beach and into the hollows behind it.${near2}`) + `${shore} ${wood} driftwood is dragged up off the tide line.`;
    if (n >= 5 || boat) milestone(w, text); else log(w, text, n || bed ? 'bad' : 'info');
  }
  if (w.terra) { // the tide leaves the dunes heaped up over the turf behind them
    const hit = duneBlow(w, 1 + ri(w, DUNE_TIDE));
    if (hit.length) log(w, `Where the tide broke through, the dunes ${sideOf(w, hit[0] % MAP, (hit[0] / MAP) | 0)} of the village have slumped forward: ${hit.length === 1 ? 'a strip of turf lies' : `${hit.length} strips of turf lie`} under wet sand.`, 'info');
  }
}
// fields that a sea a little higher than this one would have reached
function lowFields(w, R, lv) {
  let k = 0;
  for (const f of w.fields) { const r = R[idx(f.x, f.y)]; if (r > lv && r <= lv + SURGE_VAR) k++; }
  return k;
}
export const surgeWet = (w) => !!(w.surge && w.surge.last && w.t - w.surge.last < SURGE_WET);
// each wet day rinses the drowned fields a little
function saltWash(w, S, wx) {
  if (wx !== 'rain' && wx !== 'storm' && wx !== 'snow') return;
  let left = 0;
  for (const f of w.fields) {
    if (f.sa == null) continue;
    if (--f.sa > 0) { left++; continue; }
    f.sa = f.sw = undefined;
  }
  const was = S.s;
  S.s = left;
  if (was && !left) log(w, 'The rain has washed the last of the salt out of the drowned fields. They can be dug over and sown again.', 'good');
}

// ---------- the changing land ----------
// Open ground nobody walks or mows does not go straight to woods: brambles come first, then gorse and thorn, then a
// thicket with birch coming up through it, and only then young wood. Burnt ground goes the same way once its grass is up.
// Storm winds blow sand up over the turf behind the beach, and marram binds old sand far from the waves back into turf.
// A field nobody has sown for WILD_YEARS goes back to brambles. Every TERRA_SNAP years the map is kept, so the
// eldest can tell what has changed and the page can show the island as it was.
// w.terra { sc [[tile, stage 1 bramble | 2 gorse | 3 thicket, tick]], n thickets grown to young wood ever, y this year,
//   s scrub begun ever, ys this year, d tiles sand blew over ever, dy this year, m tiles marram bound ever, my this year,
//   ml year marram was last told, f fields gone wild ever, fy this year, ago [{ y, s tiles as digits }] }
const SCRUB_GROW = 1 / 140;  // daily chance a patch of scrub thickens a stage
const SCRUB_WOOD = 1 / 160;  // daily chance a thicket has grown into young wood
const SCRUB_MAX = 400;       // patches of scrub kept track of at once
const ASH_SCRUB = 0.004;     // daily chance brambles come into a burn whose grass is up (ASH_SPROUT days on)
const DUNE_STORM = 0.15;     // chance a storm day blows sand over a strip of turf behind the beach
const DUNE_TIDE = 3;         // tiles of turf a storm tide leaves under sand, at most
const MARRAM = 0.025;        // daily chance in spring and summer that marram binds an inland tile of sand back to turf
const WILD_YEARS = 4;        // years a field can lie unsown before the brambles take it
const TERRA_SNAP = 5;        // years between the maps kept
const TERRA_KEEP = 3;        // maps kept (the oldest is 10-15 years back)
const terraShape = (w) => ({ sc: [], n: 0, y: 0, s: 0, ys: 0, d: 0, dy: 0, m: 0, my: 0, ml: -1, f: 0, fy: 0, ago: [{ y: clock(w.t).year, s: w.tiles.join('') }] });
const isScrub = (w, i) => !!(w.terra && w.terra.sc.some((e) => e[0] === i));
function scrubStart(w, i, st) {
  const S = w.terra;
  if (S.sc.length >= SCRUB_MAX || S.sc.some((e) => e[0] === i)) return;
  S.sc.push([i, st, w.t]); S.s++; S.ys++;
}
// once a day: scrub thickens, and a thicket that has stood long enough is young wood
function scrubDay(w) {
  const S = w.terra, L = S.sc, mown = w.hay && w.hay.m.length ? w.hay.m : null;
  for (let k = L.length - 1; k >= 0; k--) {
    const e = L[k], i = e[0];
    // ploughed, built on, trodden into a path or mown for hay: the scrub is gone
    if (w.tiles[i] !== T.GRASS || (w.wear && w.wear[i] >= PATH_AT) || (mown && mown.includes(i))) { L.splice(k, 1); continue; }
    if (e[1] < 3) { if (rnd(w) < SCRUB_GROW) e[1]++; continue; }
    if (rnd(w) >= SCRUB_WOOD) continue;
    const x = i % MAP, y = (i - x) / MAP;
    if (nearBuild(w, x, y, 1) || DIRS4.some(([a, b]) => tile(w, x + a, y + b) === T.FIELD)) continue; // grubbed out at the edge of the plough
    setTile(w, i, T.FOREST); w.wood[i] = 1;
    L.splice(k, 1); S.n++; S.y++;
  }
}
// tiles something has been set down on (the dugout, the watch fire, the clay bank, the salt pan, the stones ...): the
// sand and turf there are left as they are. Any {x, y} pair (or bx/by, cx/cy ...) one or two levels into the world counts.
const SPOT_KEYS = [['x', 'y'], ['bx', 'by'], ['cx', 'cy'], ['kx', 'ky'], ['lx', 'ly'], ['hx', 'hy'], ['sx', 'sy'], ['gx', 'gy'], ['tx', 'ty']];
const SPOT_SKIP = new Set(['people', 'beasts', 'fields', 'buildings', 'log', 'chronicle', 'hist', 'graves', 'roll', 'tiles', 'wood', 'wear', 'res', 'prog', 'terra', 'goats', 'dogs']);
function landmarks(w) {
  const s = new Set();
  const add = (o, deep) => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) { if (deep) for (const v of o) add(v, false); return; }
    for (const [a, b] of SPOT_KEYS) {
      const x = o[a], y = o[b];
      if (Number.isInteger(x) && Number.isInteger(y) && inMap(x, y)) for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) if (inMap(xx, yy)) s.add(idx(xx, yy));
    }
    if (deep) for (const k in o) add(o[k], false);
  };
  for (const k in w) if (!SPOT_SKIP.has(k)) add(w[k], true);
  if (w.goats && w.goats.pen) add(w.goats.pen, false);
  if (w.yard) add(w.yard, false);
  return s;
}
const nearWater = (w, x, y, r) => { for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) if (tile(w, xx, yy) === T.WATER) return true; return false; };
// turf just behind the beach (touching sand, not the sea) that a storm can bury
function duneSpots(w, keep) {
  const out = [], mown = w.hay && w.hay.m.length ? w.hay.m : null;
  for (let y = 1; y < MAP - 1; y++) for (let x = 1; x < MAP - 1; x++) {
    const i = idx(x, y);
    if (w.tiles[i] !== T.GRASS || keep.has(i) || (w.wear && w.wear[i] >= PATH_AT) || (mown && mown.includes(i))) continue;
    let sand = 0, sea = false;
    for (const [a, b] of DIRS4) { const t = w.tiles[idx(x + a, y + b)]; if (t === T.SAND) sand++; else if (t === T.WATER) sea = true; }
    if (!sand || sea || !nearWater(w, x, y, 3) || nearBuild(w, x, y, 1)) continue;
    out.push(i);
  }
  return out;
}
// sand blown or washed up over n tiles of turf in one stretch of shore; returns the tiles buried
function duneBlow(w, n) {
  const keep = landmarks(w), spots = duneSpots(w, keep);
  if (!spots.length) return [];
  const at = spots[ri(w, spots.length)], ax = at % MAP, ay = (at - ax) / MAP, S = w.terra, hit = [];
  spots.sort((a, b) => d2(a % MAP, (a / MAP) | 0, ax, ay) - d2(b % MAP, (b / MAP) | 0, ax, ay) || a - b);
  for (const i of spots) {
    if (hit.length >= n || d2(i % MAP, (i / MAP) | 0, ax, ay) > 9) break;
    setTile(w, i, T.SAND); w.wood[i] = 0; hit.push(i);
  }
  for (let k = S.sc.length - 1; k >= 0; k--) if (hit.includes(S.sc[k][0])) S.sc.splice(k, 1);
  S.d += hit.length; S.dy += hit.length;
  return hit;
}
// an old tile of sand well back from the waves, with turf on two sides, grows over
function marram(w, c) {
  const keep = landmarks(w), out = [];
  for (let y = 2; y < MAP - 2; y++) for (let x = 2; x < MAP - 2; x++) {
    const i = idx(x, y);
    if (w.tiles[i] !== T.SAND || keep.has(i) || nearWater(w, x, y, 1) || nearBuild(w, x, y, 1)) continue;
    let turf = 0;
    for (const [a, b] of DIRS4) { const t = w.tiles[idx(x + a, y + b)]; if (t === T.GRASS || t === T.FOREST || t === T.FIELD) turf++; }
    if (turf >= 2) out.push(i);
  }
  if (!out.length) return;
  const i = out[ri(w, out.length)], S = w.terra;
  setTile(w, i, T.GRASS); w.wood[i] = 0;
  S.m++; S.my++;
  if (S.ml !== c.year) { S.ml = c.year; log(w, `Marram grass has crept over the old sand ${sideOf(w, i % MAP, (i / MAP) | 0)} of the village, well back from the waves, and bound it into turf.`, 'info'); }
}
function terraDay(w, c, wx) {
  scrubDay(w);
  if (wx === 'storm' && rnd(w) < DUNE_STORM) {
    const hit = duneBlow(w, 1 + ri(w, 2));
    if (hit.length) log(w, `The storm drives sand up off the beach ${sideOf(w, hit[0] % MAP, (hit[0] / MAP) | 0)} of the village: ${hit.length === 1 ? 'a strip of turf behind the dunes lies' : `${hit.length} strips of turf behind the dunes lie`} under it.`, 'info');
  }
  if (c.season <= 1 && rnd(w) < MARRAM) marram(w, c);
}
// a field nobody has sown in WILD_YEARS, at the edge of the woods or the scrub, is given up to the brambles
function wildField(w, c) {
  const S = w.terra, old = WILD_YEARS * TICKS_PER_YEAR;
  for (let k = 0; k < w.fields.length; k++) {
    const f = w.fields[k];
    if (f.stage !== 'fallow' || f.sa != null || f.rs != null || f.sn == null || w.t - f.sn < old || w.res['f' + f.id] != null) continue;
    let edge = false;
    for (let yy = f.y - 1; yy <= f.y + 1 && !edge; yy++) for (let xx = f.x - 1; xx <= f.x + 1; xx++) {
      if (tile(w, xx, yy) === T.FOREST || (inMap(xx, yy) && isScrub(w, idx(xx, yy)))) { edge = true; break; }
    }
    if (!edge || w.people.some((p) => p.task && (p.task.f === f.id || p.task.key === 'f' + f.id))) continue;
    const yrs = Math.floor((w.t - f.sn) / TICKS_PER_YEAR), who = elder(w), side = sideOf(w, f.x, f.y);
    w.fields.splice(k, 1);
    const i = idx(f.x, f.y);
    setTile(w, i, T.GRASS); w.wood[i] = 0;
    scrubStart(w, i, 2);
    S.f++; S.fy++;
    milestone(w, `${who ? who.name : 'The eldest'} walks out to the old field ${side} of the village that nobody has sown for ${yrs} years. Brambles have come in over the furrows from the edge of the woods, and a birch sapling stands knee high in the middle of it. ` +
      `There are not the hands to win it back. ${who ? `${who.name} pulls up the sapling, looks at it and throws it down again` : 'The sapling is left standing'}: the field is given back to the woods.`);
    return; // one a year is enough to tell
  }
}
// every TERRA_SNAP years the map is kept; once one is 10 years old the eldest tells how the land has changed since
function terraYear(w, c) {
  const S = w.terra;
  wildField(w, c);
  S.y = S.ys = S.dy = S.my = S.fy = 0;
  const last = S.ago[S.ago.length - 1];
  if (last && c.year - last.y < TERRA_SNAP) return;
  const was = S.ago[0];
  if (was && c.year - was.y >= 10) landTold(w, c, was);
  S.ago.push({ y: c.year, s: w.tiles.join('') });
  while (S.ago.length > TERRA_KEEP) S.ago.shift();
}
// what has changed since the map of year was.y, counted by kind; exported for the page
export function landSince(w, was) {
  const o = { wood: 0, felled: 0, plough: 0, wild: 0, sand: 0, turf: 0, wx: 0, wy: 0 };
  if (!was) return o;
  for (let i = 0; i < MAP * MAP; i++) {
    const a = was.s.charCodeAt(i) - 48, b = w.tiles[i];
    if (a === b) continue;
    if (b === T.FOREST) { o.wood++; o.wx += i % MAP; o.wy += (i / MAP) | 0; }
    else if (a === T.FOREST) o.felled++;
    if (b === T.FIELD && a !== T.FIELD) o.plough++;
    if (a === T.FIELD && b !== T.FIELD) o.wild++;
    if (b === T.SAND) o.sand++;
    else if (a === T.SAND) o.turf++;
  }
  return o;
}
function landTold(w, c, was) {
  const o = landSince(w, was), who = elder(w), yrs = c.year - was.y;
  const bits = [];
  if (o.wood) bits.push(`the woods have come back over ${plural(o.wood, 'acre', 'acres')}${o.wood >= 6 ? `, most of it ${sideOf(w, Math.round(o.wx / o.wood), Math.round(o.wy / o.wood))} of the village` : ''}`);
  if (o.felled) bits.push(`${plural(o.felled, 'acre', 'acres')} of trees have come down for timber or the plough`);
  if (o.plough) bits.push(`${plural(o.plough, 'new field has', 'new fields have')} been broken`);
  if (o.wild) bits.push(`${plural(o.wild, 'old field has', 'old fields have')} gone back to brambles`);
  if (o.sand) bits.push(`the dunes have crept over ${plural(o.sand, 'strip', 'strips')} of turf behind the beach`);
  if (o.turf) bits.push(`marram has bound ${plural(o.turf, 'patch', 'patches')} of old sand into turf`);
  if (!bits.length) return;
  const list = bits.length === 1 ? bits[0] : bits.slice(0, -1).join(', ') + ' and ' + bits[bits.length - 1];
  milestone(w, `On the first morning of the year ${who ? who.name : 'the eldest'} climbs the rise behind the hearth and looks out over ${w.name}, and it is not the island of ${yrs} years ago. In that time ${list}.`);
}
const scrubCount = (w) => (w.terra ? w.terra.sc.length : 0);
function terraRow(w) {
  const S = w.terra;
  let wood = 0, grass = 0, sand = 0;
  for (let i = 0; i < MAP * MAP; i++) { const t = w.tiles[i]; if (t === T.FOREST) wood++; else if (t === T.GRASS) grass++; else if (t === T.SAND) sand++; }
  return { woods: wood, open: grass, sand, scrub: S.sc.length, ...(S.y ? { newWood: S.y } : {}), ...(S.dy ? { dunes: S.dy } : {}), ...(S.my ? { marram: S.my } : {}), ...(S.fy ? { wilded: S.fy } : {}) };
}
export const scrubOf = (w) => (w.terra ? w.terra.sc : []);
export const landThen = (w) => (w.terra && w.terra.ago.length ? w.terra.ago[0] : null);

// a spell ends: tell the chronicle if it was one people will remember
function endSpell(w, s) {
  const n = s.n, len = spellLen(n), v = (vb) => (len.startsWith('A ') ? vb + 's' : vb); // "A week of rain ends"
  let text = null, k = 'bad', big = false;
  if (s.k === 'storm' && (n >= 3 || s.f || s.r || s.g >= 3 || s.held)) {
    const hurt = [];
    if (s.f) hurt.push(`${plural(s.f, 'field', 'fields')} flattened`);
    if (s.r) hurt.push(`${plural(s.r, 'roof', 'roofs')} torn away`);
    if (s.g) hurt.push(`${plural(s.g, 'fence', 'fences')} blown down`);
    text = n === 1 ? `A storm tears across ${w.name}` : `${len} of storms ${v('batter')} ${w.name}`;
    text += hurt.length ? `: ${hurt.join(', ')}.` : ', but the village holds.';
    if (s.held) text += ` The stones on the thatch held ${s.held === 1 ? 'a roof' : plural(s.held, 'roof', 'roofs')} the wind tried to lift.`;
    if (s.th) text += ` The builders' new thatch held ${s.th === 1 ? 'a roof' : plural(s.th, 'roof', 'roofs')} the wind tried to lift.`;
    big = n >= 7 || s.r >= 3 || s.f >= Math.max(10, w.fields.length >> 3);
  } else if (s.k === 'heat' && n >= 7) {
    text = `${len} of blazing heat ${v('break')} at last. The grain stood still in the sun.`;
    big = n >= 18 || s.d >= 2;
  } else if (s.k === 'cold' && n >= 6 && !s.fk && !s.fs) {
    text = `${len} of bitter cold ${v('lift')}.` + (s.d ? ` ${plural(s.d, 'soul was', 'souls were')} lost to it.` : ' Every hearth was kept burning.');
    big = n >= 15 || s.d >= 2;
  } else if (s.k === 'snow' && n >= 5) {
    text = `${len} of snow ${v('end')}. Drifts lie deep against the houses.`; k = 'info';
  } else if (s.k === 'fog' && (n >= 4 || s.b)) {
    const fell = s.b === 1 ? 'a wolf fell on one of the village' : `wolves fell on ${s.b} islanders`;
    text = (n === 1 ? 'The fog lifts.' : `${len} of fog ${v('lift')}.`) + (!s.b ? ' The sea and the woods come back.'
      : s.x >= s.b ? ` Out of the grey, wolves took ${s.x === 1 ? 'one of the village' : s.x + ' islanders'}.`
      : ` Out of the grey, ${fell}${s.x ? `, and ${s.x === 1 ? 'one' : s.x} did not come home` : ''}.`);
    k = s.b ? 'bad' : 'info';
    big = n >= 12 || s.x >= 1;
  } else if (s.k === 'rain' && n >= 7) {
    text = `${len} of rain ${v('end')}. The fields have drunk deep.`; k = 'good';
  }
  if (!text) return;
  if (big) milestone(w, text); else log(w, text, k);
}

// ---------- rainbows ----------
// When a spell of rain or storm breaks into a clear day, the low sun may throw a rainbow over the island for
// a few hours: in the morning it stands in the west, in the late afternoon in the east. The children run off
// to find where it comes down. Nothing is gained but wet feet; it is there to be seen.
// w.wx.bow { a from hour, b to hour, d side (-1 west, 1 east), x, y foot tile or null, r someone reached it };
// w.bow { n rainbows ever, y this year, nm first child to chase one, at, c chases, k reached the foot }.
const BOW_RAIN = 3;          // days of rain before a clearing can bring one
const BOW_ODDS = 0.3;        // chance that a clearing brings a rainbow
const BOW_HOURS = 3;         // how long it stands
const BOW_CHASE = 2;         // of every 3 children at play, how many run after it
export const BOW_R = 12;     // tiles from the foot to the middle of the arc (render draws it from the foot)
const BOW_TOLD = ['finds only wet grass and a puddle with the sky in it', 'finds that it has moved on, further out over the sea',
  'stands in the wet grass and looks up, and cannot see it at all from there', 'comes back soaked to the knees, sure it was just past the next field'];

function bowComes(w, c, s) {
  if (rnd(w) >= BOW_ODDS) return;
  const am = rnd(w) < 0.5, d = am ? -1 : 1, a = am ? 7 : 15;
  let foot = null;
  for (let k = 0; k < 12 && !foot; k++) {
    const x = w.fire.x + d * (8 + ri(w, 9)), y = w.fire.y + ri(w, 13) - 6;
    if (x < 1 || y < 1 || x >= MAP - 1 || y >= MAP - 1 || tile(w, x, y) === T.WATER) continue;
    if (lineOfLand(w, w.fire.x + 0.5, w.fire.y + 0.5, x + 0.5, y + 0.5)) foot = [x, y];
  }
  w.wx.bow = { a, b: a + BOW_HOURS, d, x: foot ? foot[0] : null, y: foot ? foot[1] : null, r: 0 };
  w.bow ||= { n: 0, y: 0, nm: null, at: null, c: 0, k: 0 };
  const B = w.bow, what = s.k === 'storm' ? 'storms' : 'rain';
  B.n++; B.y++;
  const len = spellLen(s.n).toLowerCase(), side = am ? 'west' : 'east';
  if (B.n > 1) { log(w, `${am ? 'In the morning' : 'Late in the afternoon'} a rainbow stands over the ${side} of ${w.name}, after ${len} of ${what}.`, 'good'); return; }
  const kids = w.people.filter((p) => { const g = ageY(w, p); return g >= 5 && g < 14; });
  const kid = kids.length ? kids[ri(w, kids.length)] : null;
  if (kid) { B.nm = kid.name; B.at = w.t; }
  milestone(w, `After ${len} of ${what} the clouds tear open. ${am ? 'In the morning' : 'Late in the afternoon'} the sun comes out low ` +
    `and a great bow of colours stands over the ${side} of ${w.name}, its feet in the wet grass. Nobody has a word for it.` +
    (kid ? ` ${kid.name} runs off to find where it comes down, and the other children run after.` : ''));
}
export function bowOn(w, c, hf = c.hour) {
  const b = w.wx && w.wx.bow;
  return !!b && hf >= b.a && hf < b.b;
}
function bowTask(w, p) {
  const b = w.wx.bow;
  for (let k = 0; k < 4; k++) {
    const x = b.x + ri(w, 3) - 1, y = b.y + ri(w, 3) - 1;
    if (tile(w, x, y) !== T.WATER && lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5)) { w.bow.c++; return { k: 'bow', x, y, h: 1 }; }
  }
  return null;
}
function bowDone(w, p) {
  const b = w.wx.bow;
  if (!b || b.r) return;
  b.r = 1; w.bow.k++;
  log(w, `${p.name} reaches the place where the rainbow came down and ${BOW_TOLD[ri(w, BOW_TOLD.length)]}.`, 'info');
}

// ---------- late frost ----------
// A spring cold snap after the sowing: each frost night, young shoots in a sown field may be killed outright
// (the field goes back to fallow, black and limp, and has to be sown again while it is still spring), and
// taller grain may have its leaf tips burnt (growth set back). Nothing guards against it yet.
// w.frost { n spells that killed grain, k fields killed ever, y this year, last tick }; f.fr tick a field was
// frosted (cleared when it is sown again); w.wx.fk / fn fields killed / nipped this spell.
const FROST_YEAR = 2;        // the first spring that can turn
const FROST_YOUNG = 0.35;    // shoots shorter than this die in a frost
const FROST_SET_IN = 3;      // the first days of a cold snap are only a chill; the frost settles from the third night
const FROST_KILL = 0.2;   // chance per frost night that a field of young shoots is killed
const FROST_NIP = 0.2;       // chance that taller (but not yet tall) grain is nipped
const FROST_SET = 0.1;       // growth a nip costs
function frostNight(w) {
  const s = w.wx;
  if (s.n < FROST_SET_IN) return;
  const lit = w.smudge ? smudgeLit(w) : null;
  for (const f of w.fields) {
    if (f.stage !== 'planted') continue;
    const smoked = !!(lit && lit.length && lit.some((o) => d2(o.x, o.y, f.x, f.y) <= SMUDGE_R));
    if (f.growth < FROST_YOUNG) {
      if (rnd(w) < FROST_KILL) {
        if (smoked && rnd(w) < SMUDGE_HOLD) { s.fs = (s.fs || 0) + 1; continue; } // the smoke kept the frost off
        f.stage = 'fallow'; f.growth = 0; f.fr = w.t; s.fk = (s.fk || 0) + 1;
      }
    } else if (f.growth < 0.7 && rnd(w) < FROST_NIP) {
      if (smoked && rnd(w) < SMUDGE_HOLD) continue;
      f.growth = Math.max(0, Math.round((f.growth - FROST_SET) * 10000) / 10000); s.fn = (s.fn || 0) + 1;
    }
  }
}
function frostTold(w, s) {
  if (!s.fk) { smudgeTold(w, s); return; }
  const first = !w.frost;
  if (first) { w.frost = { n: 0, k: 0, y: 0, last: 0 }; if (!w.techs.includes('frost')) w.techs.push('frost'); }
  const F = w.frost;
  F.n++; F.k += s.fk; F.y += s.fk; F.last = w.t;
  w.stats.yfr = (w.stats.yfr || 0) + s.fk;
  const who = elder(w), len = spellLen(s.n).toLowerCase(), kill = len.startsWith('a ') ? 'kills' : 'kill';
  const nip = s.fn ? ` On ${plural(s.fn, 'more field', 'more fields')} the leaf tips are burnt brown.` : '';
  if (first) milestone(w, `The sowing is done and the shoots are up when the cold comes back. For ${len} the nights are clear and still, and every dawn the fields are white. ` +
    `When it lifts, ${who ? who.name : 'the eldest'} walks the rows and pulls up a handful of black, limp stalks: the frost has killed the young grain in ${plural(s.fk, 'field', 'fields')}.${nip} ` +
    `There is nothing for it but to dig them over and sow again, and hope the seed is quicker than the summer. Nobody on ${w.name} had thought the spring could turn.`);
  else {
    const black = w.fields.some((f) => f.fr != null);
    const after = !black ? ' The black rows were dug over and sown again before the cold even lifted.'
      : s.fk === 1 ? ' It has to be sown again.' : ' They have to be sown again.';
    if (s.fk >= Math.max(8, w.fields.length >> 2)) milestone(w, `A late frost: ${len} of white dawns ${kill} the young grain in ${plural(s.fk, 'field', 'fields')}.${nip}${after}`);
    else log(w, `A late frost blackens the young grain in ${plural(s.fk, 'field', 'fields')}.${nip}${after}`, 'bad');
  }
  if (s.fs) smudgeTold(w, s);
  if (w.smudge === null && F.n >= SMUDGE_LEARN) learnSmudge(w);
}

// ---------- grain rust ----------
// After a few wet days in late spring or summer, rust can come up on one field of growing grain and spread to the
// fields beside it (4 sides) on wet and windy days. A rusted field loses part of its yield each day it is wet
// (f.lost, which the harvest already counts); heat stops it. It ends for the year when no rusted grain is left in
// the ground. Nothing stops it yet; packed blocks of fields lose the most.
// f.ru tick a field was spotted, f.rl share of its yield the rust has taken (both cleared at harvest / new year).
// w.rust { n outbreaks, k fields spotted ever, g grain lost ever, y fields this year, yr year of the last outbreak,
// last tick, cur { at, n fields, g grain lost, d days } or null }.
const RUST_YEAR = 3;         // the first summer it can come
const RUST_FROM = 45;        // day of the year (mid-spring) from which it can come
const RUST_WET = 3;          // days into a rain or fog spell before it shows
const RUST_ODDS = 0.05;      // chance per such day, once a year at most
const RUST_SPREAD = { rain: 0.3, storm: 0.38, fog: 0.2, clear: 0.08, cold: 0.02, heat: 0, snow: 0 };
const RUST_EAT = { rain: 0.03, storm: 0.03, fog: 0.024, clear: 0.014, cold: 0.005, heat: 0, snow: 0 };
const RUST_MAX = 0.6;        // the most of a field's yield it can take
const growing = (f) => f.stage === 'planted' || f.stage === 'ripe';
function rustDay(w, c, wx) {
  const R = w.rust;
  if (!R || !R.cur) {
    if (c.year < RUST_YEAR || c.doy < RUST_FROM || c.season > 1 || (wx !== 'rain' && wx !== 'fog') || w.wx.n < RUST_WET) return;
    if (R && R.yr === c.year) return;
    const can = w.fields.filter((f) => f.stage === 'planted' && f.growth >= 0.25);
    if (!can.length || rnd(w) >= RUST_ODDS) return;
    rustBegins(w, c, can[ri(w, can.length)]);
    return;
  }
  const C = R.cur;
  C.d++;
  const at = new Map();
  for (const f of w.fields) at.set(f.y * MAP + f.x, f);
  const fresh = [], sp = RUST_SPREAD[wx] || 0, eat = RUST_EAT[wx] || 0;
  let left = 0, pulled = 0;
  for (const f of w.fields) {
    if (f.ru == null || !growing(f)) continue;
    if (f.rg != null) { pulled++; continue; } // a field pulled clean neither loses more nor passes it on
    left++;
    if (eat && (f.rl || 0) < RUST_MAX) {
      const e = Math.min(eat, RUST_MAX - (f.rl || 0));
      f.rl = Math.round(((f.rl || 0) + e) * 1000) / 1000;
      f.lost = Math.min(0.8, Math.round(((f.lost || 0) + e) * 1000) / 1000);
    }
    if (!sp) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const o = at.get((f.y + b) * MAP + f.x + a);
      if (o && o.ru == null && growing(o) && !fresh.includes(o) && rnd(w) < sp) fresh.push(o);
    }
  }
  for (const f of fresh) { f.ru = w.t; C.n++; R.k++; R.y++; }
  if (!left && !fresh.length) rustEnds(w, pulled > 0);
}
function rustBegins(w, c, f) {
  const first = !w.rust;
  if (first) { w.rust = { n: 0, k: 0, g: 0, y: 0, yr: 0, last: 0, cur: null }; if (!w.techs.includes('rust')) w.techs.push('rust'); }
  const R = w.rust;
  R.n++; R.k++; R.y++; R.yr = c.year; R.last = w.t;
  R.cur = { at: w.t, n: 1, g: 0, d: 0 };
  f.ru = w.t;
  const who = elder(w);
  if (first) milestone(w, `After ${spellLen(w.wx.n).toLowerCase()} of ${w.wx.k === 'fog' ? 'warm, dripping fog' : 'warm rain'}, ${who ? who.name : 'one of the old ones'} pulls a stalk from a field of young grain and holds it up: the leaves are flecked with orange, like a blade left out in the wet, and the dust of it comes off on the fingers. ` +
    `Nobody on ${w.name} has seen it before. Nobody knows that the wind and the rain will carry it to the fields beside it.`);
  else log(w, 'Orange flecks on the leaves of the grain again. The rust is back in the fields.', 'bad');
}
// a rusted field is cut: count what the rust took from it
function rustCut(w, f, y) {
  if (f.ru == null) return;
  const lost = f.rl ? Math.round((y / Math.max(0.2, 1 - (f.lost || 0))) * f.rl) : 0;
  if (w.rust) { w.rust.g += lost; if (w.rust.cur) w.rust.cur.g += lost; }
  f.ru = f.rl = f.rg = undefined;
}
function rustEnds(w, stopped) {
  const R = w.rust, C = R.cur;
  R.cur = null;
  if (!w.rogue && C.n >= ROGUE_LEARN) { rustSummary(w, R, C); learnRogue(w); return; }
  if (stopped && w.rogue) { // every spotted field still standing has been pulled clean
    w.rogue.k++;
    const text = `The last spotted field is pulled clean and the armfuls burnt. The rust reached ${plural(C.n, 'field', 'fields')} this year and went no further.`;
    if (!w.rogue.told && C.n >= 3) { w.rogue.told = 1; milestone(w, text + ` ${w.rogue.nm ? w.rogue.nm + ' was right' : 'The rogueing works'}: a little grain given up early saved the rest.`); }
    else log(w, text, 'good');
    return;
  }
  rustSummary(w, R, C);
}
function rustSummary(w, R, C) {
  if (C.n <= 1 && C.g < 50) { log(w, 'The rust stayed in a single field this year and went no further.', 'info'); return; }
  const text = `The rust has run its course. It spread to ${plural(C.n, 'field', 'fields')} over ${plural(C.d, 'day', 'days')}` +
    (C.g ? `, and about ${C.g} grain that should have been harvested came in as thin, light ears or not at all.` : '.');
  if (C.n >= Math.max(10, w.fields.length >> 2) && R.n <= 1) milestone(w, text + ` The fields at the heart of the village, packed side by side, were the worst.`);
  else if (C.n >= Math.max(10, w.fields.length >> 2)) milestone(w, text);
  else log(w, text, 'bad');
}

// ---------- ergot: the cold fire ----------
// Grain in the ear that stands wet day after day grows black spurs among its kernels (f.eg counts the days it stood
// wet into the third day of a spell or later). At the harvest a field with ERGOT_WET such days or more brings spurred
// grain into the stores with the clean (w.ergot.t, taken out at ERGOT_BOWL a head a day while it lasts), and nobody
// sorts it out. While it is being eaten anyone at the hearth can fall ill with the cold fire: burning, then numb hands and
// feet, fits and visions. It keeps them in bed like a fever (p.sick, with p.eg set so the fever passes over them);
// the small and the old can die of it; the healer's brew halves that. Nobody on the island knows the cause yet.
// w.ergot { k outbreaks, n cases this one, d dead this one, all, lost, y / yd this year, t spurred grain in store,
//   g spurred grain ever, sy year the spurs were last told, h times tended this outbreak, who first case's name,
//   pk tick the spurs were blamed (0: not yet), pn who said so, p spurred grain heaped by the granary for picking,
//   pg grain picked over ever, py this year, pw spurs and spoiled grain thrown on the fire ever, ps grain missed and sacked
//   with the spurs still in, pf first picker } or null
// Picking the spurs: when the cold fire leaves for the second time, the healer (or the eldest) puts it together: it came
// both times with the spurred grain. From then on spurred sheaves are threshed apart and the grain heaped on hides by the
// granary. The children (PICK_AGE-13) and the old sit round it by day and pick the black spurs out, a handful at a time.
// A quarter of what they go through is thrown on the fire; the rest goes into the sacks clean, except what young or old
// eyes miss (PICK_SLIP), which goes in with the spurs still in it and can still bring the cold fire, in a smaller dose.
const ERGOT_YEAR = 6;        // not before this year
const ERGOT_EAR = 0.45;      // growth from which the ear is open to it
const ERGOT_SPELL = 3;       // a wet spell counts from its third day
const ERGOT_WET = 10;        // such days in the ear before a field's grain is spurred (about one summer in six)
const ERGOT_PER = 0.02;      // share of a field's grain spurred for each such day from ERGOT_WET on
const ERGOT_MAX = 0.2;       // the most of a field's grain that is spurred
const ERGOT_BOWL = 0.25;     // spurred grain eaten a head a day while any is left (it is in the new sacks)
const ERGOT_RISK = 0.0015;   // daily chance someone eating it falls ill
const ERGOT_DAYS = 6;        // ill for 6-13 days
const ERGOT_GAP = 10;        // a body is not taken again for this many days after getting up
const PICK_AGE = 7;          // youngest sat down at the heap
const PICK_SIT = 3;          // hours a sitting
const PICK_RATE = 12;        // grain gone through in a sitting
const PICK_WASTE = 0.25;     // share of it thrown on the fire with the spurs
const PICK_SLIP = (a) => (a < 10 ? 0.15 : a < 14 ? 0.08 : 0.12); // share missed: small fingers and old eyes
const PICK_FROM = 8, PICK_TO = 17;
const ERGOT_FRESH = () => ({ k: 0, n: 0, d: 0, all: 0, lost: 0, y: 0, yd: 0, t: 0, g: 0, sy: 0, h: 0, who: null, pk: 0, pn: null, p: 0, pg: 0, py: 0, pw: 0, ps: 0, pf: null });
const ergotWet = (k) => k === 'rain' || k === 'fog' || k === 'storm';
function ergotEar(w, c, wx) {
  if (c.year < ERGOT_YEAR || !ergotWet(wx) || w.wx.n < ERGOT_SPELL) return;
  for (const f of w.fields) if (f.stage === 'planted' && f.growth >= ERGOT_EAR) f.eg = (f.eg || 0) + 1;
}
export const ergotShare = (f) => (f.eg || 0) >= ERGOT_WET ? Math.min(ERGOT_MAX, (f.eg - ERGOT_WET + 1) * ERGOT_PER) : 0;
// a spurred field is cut: the black grain goes into the sacks with the rest
function ergotCut(w, p, f, y) {
  const sh = ergotShare(f);
  f.eg = undefined;
  if (!sh || y <= 0) return;
  if (!w.ergot) w.ergot = ERGOT_FRESH();
  const E = w.ergot, g = Math.round(y * sh);
  E.g += g;
  if (E.pk) E.p += g; else E.t += g; // once the spurs are blamed, the spurred sheaves are threshed apart
  const c = clock(w.t);
  if (E.sy === c.year) return;
  E.sy = c.year;
  const n = w.fields.filter((o) => ergotShare(o) > 0 && o.stage === 'ripe').length + 1;
  if (E.pk) log(w, `Black spurs in ${plural(n, 'field', 'fields')} after the wet weeks. ${p.name} threshes those sheaves apart, and the grain is heaped on hides by the granary to be picked over before anyone eats it.`, 'info');
  else if (E.k === 0 && E.g === g) log(w, `${p.name} pulls a black spur out of an ear at the end of a row: hard and curved like a cockerel's claw, purple-black inside. After weeks that wet, ${n > 1 ? `the ears in ${plural(n, 'field', 'fields')} are full of them` : 'the ears are full of them'}. Nobody thinks anything of it, and they are threshed in with the rest.`, 'info');
  else if (E.k === 0) log(w, `Black spurs among the ears again after the wet weeks, in ${plural(n, 'field', 'fields')}. They go into the sacks with the rest.`, 'info');
  else log(w, `Black spurs hang among the ears in ${plural(n, 'field', 'fields')} after the wet weeks, and are threshed in with the rest. Nobody connects them with the cold fire.`, 'bad');
}
const ERGOT_SIGNS = [
  (p) => `${p.name} wakes screaming that ${poss(p)} feet are on fire, though they are cold as stone to the touch.`,
  (p) => `${p.name} sits up in the night and talks to people who are not there, and will not be calmed.`,
  (p) => `${p.name}'s hands and feet prickle as if ants ran under the skin, then burn, then go numb and white.`,
  (p) => `${p.name} falls down by the hearth twitching, and lies a long time before ${pron(p)} knows anyone.`,
];
function ergotDay(w, c, fx) {
  const E = w.ergot;
  if (E.p > w.food) E.p = Math.max(0, Math.floor(w.food)); // hunger eats into the heap
  // the sick get up again, or die
  let ill = 0;
  for (const p of w.people) {
    if (p.dead || !p.eg) continue;
    if (p.eg !== 1) { if (p.eg <= w.t) p.eg = undefined; continue; } // up again, and spared a while
    if (p.sick == null) { p.eg = undefined; continue; }
    if (p.sick <= w.t) { p.sick = undefined; p.eg = w.t + ERGOT_GAP * TICKS_PER_DAY; continue; }
    const a = ageY(w, p);
    let risk = 0.0012;
    if (a < 4) risk += 0.006; else if (a < 10) risk += 0.002;
    if (a > 55) risk += 0.004 + (a - 55) * 0.0005;
    if (p.hunger > 4) risk *= 2;
    if (p.tend === c.day - 1) risk *= HERB_FEVER;
    if (rnd(w) < risk) { E.d++; E.lost++; E.yd++; die(w, p, 'died of the cold fire'); continue; }
    ill++;
  }
  // the spurred sacks go down
  if (E.t > 0) {
    const eat = Math.min(E.t, w.people.length * ERGOT_BOWL);
    E.t = Math.max(0, Math.round((Math.min(E.t, w.food) - eat) * 100) / 100);
    const caught = [];
    for (const p of w.people) if (!p.dead && !p.sick && !p.eg && rnd(w) < ERGOT_RISK) caught.push(p);
    for (const p of caught) ergotFalls(w, c, p, fx);
    ill += caught.length;
  }
  if (!ill && E.t <= 0 && E.n) ergotEnds(w, c);
}
function ergotFalls(w, c, p, fx) {
  const E = w.ergot;
  p.sick = w.t + (ERGOT_DAYS + ri(w, 8)) * TICKS_PER_DAY; p.eg = 1;
  E.n++; E.all++; E.y++;
  if (fx) fx.push({ x: p.x, y: p.y - 0.5, text: 'cold fire', color: 'sick' });
  const sign = ERGOT_SIGNS[ri(w, ERGOT_SIGNS.length)](p);
  if (E.n === 1) {
    E.k++; E.who = p.name; E.h = 0;
    if (E.k === 1) milestone(w, `A sickness nobody knows comes to ${w.name} in the ${SEASONS[c.season].toLowerCase()}, after the wet weeks when the grain was in the ear. ${sign} The old ones have never seen it. They call it the cold fire, for hands and feet that burn and yet are cold to the touch, and nobody can say where it came from.`);
    else log(w, `The cold fire is back. ${sign}`, 'bad');
  } else if (E.n <= 3) log(w, sign, 'bad');
}
function ergotEnds(w, c) {
  const E = w.ergot, H = w.heal && aliveId(w, w.heal.id), who = H || elder(w);
  let text = E.d
    ? `The cold fire has left ${w.name}. It laid ${plural(E.n, 'islander', 'islanders')} low and took ${E.d} of them.`
    : `The cold fire has left ${w.name}. ${E.n === 1 ? `${E.who} is up again` : E.n === 2 ? 'Both who had it are up again' : `All ${E.n} who had it are up again`}, and nobody was lost.`;
  if (E.h && w.heal && w.heal.nm) text += ` ${w.heal.nm} sat by the beds with willow bark ${E.h === 1 ? 'once' : `${E.h} times`}.`;
  if (E.k >= 2 && !E.pk && who) { ergotBlamed(w, who, text); E.n = E.d = E.h = 0; E.who = null; return; }
  if (E.k === 1) milestone(w, `${text} ${who ? who.name : 'The eldest'} has noticed that it came only after the grain stood wet in the ear, and only once the new grain was being eaten, but cannot say why.`);
  else if (E.d >= 2) milestone(w, `${text} They will speak of the cold fire of year ${c.year} for a long time.`);
  else log(w, text, E.d ? 'bad' : 'good');
  E.n = E.d = E.h = 0; E.who = null;
}
// the second time it leaves, someone puts it together: the cold fire came both times with the spurred grain
function ergotBlamed(w, who, text) {
  const E = w.ergot;
  E.pk = w.t; E.pn = who.name;
  milestone(w, `${text} ${who.name} has been turning it over since the first time. Both times it came after the grain stood wet in the ear, both times when the new sacks were opened, and both times the ears were full of black spurs. ${Cap(pron(who))} lays one of them on the hearthstone in front of everyone and says that is the cold fire, and that nobody on ${w.name} will eat a spur again. ` +
    `From now on spurred sheaves will be threshed apart, and the children and the old will sit by the granary and pick the grain over before it goes in the sacks.`);
}
// the granary nearest the hearth: the heap of spurred grain lies on hides beside it
function spurGranary(w) {
  let b = null, bd = 1e9;
  for (const o of w.buildings) {
    if (o.kind !== 'granary' || o.progress < 1) continue;
    const dd = d2(o.x, o.y, w.fire.x, w.fire.y);
    if (dd < bd) { bd = dd; b = o; }
  }
  return b;
}
// a child or an old one with nothing better to do: a sitting at the heap, on a side of the granary by turns
function spurTask(w, p, c) {
  const E = w.ergot;
  if (!E || !E.pk || E.p < 1 || c.hour < PICK_FROM || c.hour >= PICK_TO || p.sick) return null;
  const b = spurGranary(w);
  if (!b) return null;
  let s = { x: b.x, y: b.y };
  const ds = [[0, 1], [-1, 0], [1, 0], [0, -1]];
  for (let k = 0; k < 4; k++) {
    const [dx, dy] = ds[(p.id + k) % 4], x = b.x + dx, y = b.y + dy;
    if (!inMap(x, y)) continue;
    const t = tile(w, x, y);
    if (t !== T.WATER && t !== T.BUILD) { s = { x, y }; break; }
  }
  if (!lineOfLand(w, p.x, p.y, s.x + 0.5, s.y + 0.5)) return null;
  return { k: 'spur', x: s.x, y: s.y, h: PICK_SIT };
}
export const spurHeap = (w) => {
  const E = w.ergot;
  if (!E || !E.pk || E.p < 1) return null;
  const b = spurGranary(w);
  return b ? { x: b.x, y: b.y, n: E.p } : null;
};
function pickDone(w, p, pop) {
  const E = w.ergot;
  if (!E || E.p <= 0) return;
  const a = ageY(w, p), n = Math.min(E.p, PICK_RATE);
  const waste = Math.round(n * PICK_WASTE * 100) / 100, slip = Math.round(n * PICK_SLIP(a) * 100) / 100;
  E.p = Math.round((E.p - n) * 100) / 100;
  E.pg = Math.round((E.pg + n) * 100) / 100; E.py = Math.round((E.py + n) * 100) / 100;
  E.pw = Math.round((E.pw + waste) * 100) / 100; E.ps = Math.round((E.ps + slip) * 100) / 100;
  E.t = Math.round((E.t + slip) * 100) / 100; // missed: into the sacks with the clean
  w.food = Math.max(0, Math.round((w.food - waste) * 100) / 100);
  pop('picked', 'muted');
  if (!E.pf) {
    E.pf = p.name;
    log(w, `${p.name}, ${Math.floor(a)}, sits cross-legged on the hide by the granary and picks the first black spur out of the heap, holding it up between finger and thumb before it goes in the fire. By evening the hide is ringed with ${a < 14 ? 'children' : 'old ones'} doing the same.`, 'good');
  }
  if (E.p < 1) { E.p = 0; log(w, `The last of the spurred grain has been picked over and sacked. ${Math.round(E.py)} grain went through ${w.name}'s fingers this year, and the spurs went in the fire.`, 'good'); }
}
export const spurPickers = (w) => {
  let n = 0;
  for (const q of w.people) if (q.task && q.task.k === 'spur') n++;
  return n;
};

// ---------- rogueing ----------
// After a rust year that reached ROGUE_LEARN fields, the healer (or the eldest) says sick grain must be kept apart
// from the well, as the fevered are. From then on, once a rusted field has been noticed (ROGUE_SEEN days after it
// was spotted), an idle adult walks its rows and pulls the spotted plants (ROGUE_WORK hours, ROGUE_COST of its
// yield). A pulled field loses no more to rust and passes it to nobody; when every spotted field still standing
// is pulled, the outbreak is over. f.rg tick pulled (cleared with f.ru).
// w.rogue { n fields pulled ever, y this year, k outbreaks stopped, nm who taught it, at, told first big one stopped }.
const ROGUE_LEARN = 6;      // fields one outbreak must reach before anyone thinks of it
export const ROGUE_SEEN = 2 * TICKS_PER_DAY; // the flecks are noticed this long after the field was spotted
const ROGUE_WORK = 3;       // hours to walk a field and carry the pulled plants off
const ROGUE_COST = 0.08;    // share of the field's yield pulled up with the sick plants
function learnRogue(w) {
  const healer = w.heal && aliveId(w, w.heal.id), who = healer || elder(w);
  w.rogue = { n: 0, y: 0, k: 0, nm: who ? who.name : null, at: w.t };
  if (!w.techs.includes('rogue')) w.techs.push('rogue');
  milestone(w, healer
    ? `${healer.name} walks through the thin, rust-red stubble and says it is the fever over again: one field takes it, and it goes to the fields beside it the way a fever goes through a crowded house. The sick are kept apart from the well, and so must the grain be. ` +
      `Next time the flecks show, the spotted plants will be pulled up by the roots before the rust can travel, and the armfuls carried off and burnt. ${w.name} learns to rogue the fields.`
    : `${who ? who.name : 'The eldest'} walks through the thin, rust-red stubble and says the rust must not be left to travel. Next time the flecks show, the spotted plants will be pulled up by the roots and carried off to burn. ${w.name} learns to rogue the fields.`);
}
function rogueTask(w, p) {
  if (!w.rogue || !w.rust || !w.rust.cur) return null;
  const f = nearest(w.fields, p, (o) => o.ru != null && o.rg == null && growing(o) && w.t - o.ru >= ROGUE_SEEN && w.res['r' + o.id] == null);
  return f && { k: 'rogue', key: 'r' + f.id, x: f.x, y: f.y, h: ROGUE_WORK };
}
function rogueDone(w, p, t, pop) {
  const f = w.fields.find((o) => 'r' + o.id === t.key);
  if (!f || f.ru == null || f.rg != null || !growing(f) || !w.rogue) return;
  f.rg = w.t;
  f.lost = Math.min(0.8, Math.round(((f.lost || 0) + ROGUE_COST) * 1000) / 1000);
  w.rogue.n++; w.rogue.y++;
  if (w.rust.cur) w.rust.cur.r = (w.rust.cur.r || 0) + 1;
  pop('pulled', 'muted');
  if (w.rogue.n === 1) milestone(w, `${p.name} wades into the rusted field with a basket and works down the rows, pulling every flecked plant up by the roots, until the orange dust coats both arms to the elbow. ` +
    `When it is done the field looks gap-toothed, and the heap of sick grain at its edge is smoking. The first field is rogued on ${w.name}.`);
}

// ---------- rooks at the seed ----------
// Once there is grain enough to be worth the flight, a flock of rooks from the woods comes down by day in spring
// and summer on a field of new-sown seed (growth < CROW_SEED) or ripe ears. While it is down it eats a share of
// that field's yield each hour (f.lost, which the harvest counts); a sown field picked bare of its seed
// (CROW_STRIP) goes back to fallow and has to be sown again. The flock grows every year with the fields.
// After CROW_LEARN fields' worth of grain has gone, the eldest sends the children out with wooden clappers: while
// a flock is down, a few idle children (CROW_KID_AGE-13) run to the field, and when one gets there the birds
// mostly lift and keep off a while. A village that scares them often enough shrinks the flock the next spring.
// w.crow { b birds, n landings ever, e fields' worth eaten ever, g grain ever, y grain this year, st fields
// stripped ever, ys scared this year, s scared ever, wait tick before the next landing, cur {f, x, y, t, h} the
// flock on a field, up {x, y, t} the flock lifting off, sc scaring learned (tick), nm who taught it, k first child
// to drive them off }.
const CROW_YEAR = 2;          // the first spring they can come
const CROW_FIELDS = 10;       // fields before a flock thinks the village worth a visit
const CROW_FROM = 6, CROW_TO = 19; // hours they feed
const CROW_SEED = 0.2;        // a sown field is seed in the ground until it is this grown
const CROW_LAND = 0.14;       // chance per daylight hour that the flock comes down (half that in rain)
const CROW_PECK = 0.001;      // share of a field's yield each bird eats per hour
const CROW_MAXLOST = 0.6;     // the most they can take of a ripe field
const CROW_STRIP = 0.35;      // seed taken from a sown field before it is bare and must be sown again
const CROW_START = 8, CROW_MAX = 40, CROW_BREED = 5; // birds in the first flock, the most, and the yearly growth
const CROW_LEARN = 2;         // fields' worth eaten before the children are sent out
const CROW_KID_AGE = 6;       // the youngest sent out with a clapper
const CROW_KIDS = 2;          // children who run out to one flock (one more for every 6 children)
const CROW_LIFT = 0.8;        // chance per hour a child at the field puts the flock up
const CROW_SHY = 3;           // hours a scared flock keeps off
const CROW_THIN = 40;         // scarings in a year that send a quarter of the flock to nest elsewhere
const crowField = (f) => (f.stage === 'planted' && f.growth < CROW_SEED) || f.stage === 'ripe';
function crowYear(w) {
  const C = w.crow;
  if (!C) return;
  const was = C.b;
  if (C.sc && C.ys >= CROW_THIN) C.b = Math.max(CROW_START, C.b - Math.floor(C.b / 4));
  else C.b = Math.max(C.b, Math.min(CROW_MAX, CROW_START + (w.fields.length >> 1), C.b + CROW_BREED));
  if (C.y >= 100) log(w, `Rooks ate ${Math.round(C.y).toLocaleString()} grain in the fields last year.`, 'bad');
  if (C.b < was) log(w, `So many times driven off the grain, some of the rooks have gone to build in other woods. The flock is down to ${C.b}.`, 'good');
  if (C.m && C.my >= 20) log(w, `The scarecrows turned the rooks away ${C.my} times last year.`, 'good');
  C.y = 0; C.ys = 0; if (C.m) C.my = 0;
}
function crowHour(w, c) {
  const C = w.crow, h = c.hour, wx = w.wx ? w.wx.k : 'clear';
  const out = c.season > 1 || h < CROW_FROM || h >= CROW_TO || wx === 'storm' || wx === 'snow' || wx === 'fog';
  if (C && C.cur) {
    const f = w.fields.find((o) => o.id === C.cur.f);
    if (out || !f || !crowField(f)) { crowUp(w, C, h >= CROW_TO - 1 ? 2 : 1); return; }
    crowEat(w, C, f, c);
    if (!C.cur) return;
    if (C.sc) crowScare(w, C, f, c);
    if (C.cur && --C.cur.h <= 0) crowUp(w, C, 1 + ri(w, 2));
    return;
  }
  if (out || c.year < CROW_YEAR || w.fields.length < CROW_FIELDS) return;
  if (C && C.wait > w.t) return;
  if (rnd(w) >= (wx === 'rain' ? CROW_LAND / 2 : CROW_LAND)) return;
  const can = w.fields.filter(crowField);
  if (!can.length) return;
  const f = can[ri(w, can.length)];
  if (!C) crowCome(w, f);
  const K = w.crow;
  if (K.m && scareTurn(w, K, f)) return;
  if (K.sc && !K.m && K.s >= SCARE_LEARN) learnScarecrow(w, K);
  K.cur ={ f: f.id, x: f.x, y: f.y, t: w.t, h: 3 + ri(w, 4) };
  K.n++;
}
function crowCome(w, f) {
  w.crow = { b: CROW_START, n: 0, e: 0, g: 0, y: 0, st: 0, ys: 0, s: 0, wait: 0, cur: null, up: null, sc: null, nm: null, k: null, ...SCARE_FRESH() };
  if (!w.techs.includes('crows')) w.techs.push('crows');
  const who = elder(w);
  milestone(w, `A ragged black cloud comes up out of the woods at first light, wheels once over the houses, calling, and drops onto ${f.stage === 'ripe' ? 'the ripe grain' : 'a field sown only days ago'}. ` +
    `Rooks: ${CROW_START} of them, walking the rows like old men, ${f.stage === 'ripe' ? 'pulling the ears down and stripping them' : 'stabbing into the soft earth for the seed'}. ${who ? `${who.name} runs at them waving both arms and they lift, but they only settle again further down the rows. ` : ''}` +
    `There is enough grain on ${w.name} now for the rooks to think it worth the flight.`);
}
function crowEat(w, C, f, c) {
  const seed = f.stage === 'planted';
  const cap = seed ? 1 : CROW_MAXLOST, had = f.lost || 0;
  const take = Math.min(C.b * CROW_PECK, Math.max(0, cap - had));
  if (take <= 0) { crowUp(w, C, 1); return; }
  f.lost = Math.round((had + take) * 10000) / 10000;
  const g = Math.round(take * FIELD_YIELD * w.harvest * 100) / 100;
  C.e = Math.round((C.e + take) * 10000) / 10000;
  C.g = Math.round((C.g + g) * 100) / 100; C.y = Math.round((C.y + g) * 100) / 100;
  if (seed && f.lost >= CROW_STRIP) { // picked bare: dig it over and sow again
    f.stage = 'fallow'; f.growth = 0; f.lost = undefined;
    C.st++;
    const again = c.season === 0;
    if (C.st === 1 || (C.st % 5 === 0)) log(w, `The rooks have had nearly every seed out of a field. ${again ? 'It will have to be sown again.' : 'It is too late in the year to sow it again.'}`, 'bad');
    crowUp(w, C, 1);
    return;
  }
  if (!C.sc && C.e >= CROW_LEARN) learnScare(w, C, f);
}
// the flock lifts off the field it was on: back to the trees for a while
function crowUp(w, C, shy) {
  if (!C.cur) return;
  C.up = { x: C.cur.x, y: C.cur.y, t: w.t };
  C.cur = null;
  C.wait = w.t + shy;
}
const crowKid = (w, p) => { const a = ageY(w, p); return a >= CROW_KID_AGE && a < 14 && !p.cg; };
function learnScare(w, C, f) {
  const kids = w.people.filter((p) => !p.dead && !p.sick && crowKid(w, p));
  if (!kids.length) return; // nobody to send yet
  const who = elder(w);
  C.sc = w.t; C.nm = who ? who.name : null;
  if (!w.techs.includes('scaring')) w.techs.push('scaring');
  const kid = kids.sort((a, b) => a.born - b.born || a.id - b.id)[0];
  milestone(w, `${who ? who.name : 'The eldest'} counts the bare patches in the rows and says the grown-ups cannot stand in the fields all day. ` +
    `That evening two flat boards are tied loosely together with a thong, and ${kid.name} is shown how to swing them so they clap like a branch breaking. ` +
    `From now on, when the rooks come down, the children run out with clappers and stones and shout until they lift. ${w.name} keeps bird-scarers.`);
}
// a few idle children run out to the flock; once one is there, the birds go up
function crowScare(w, C, f, c) {
  let there = false, going = 0;
  for (const p of w.people) {
    if (p.dead || !p.task || p.task.k !== 'scare') continue;
    if (p.task.f !== f.id) { p.task.f = f.id; p.task.x = f.x; p.task.y = f.y; p.task.h = 2; } // to the field they are on now
    going++;
    if (d2(p.x, p.y, f.x + 0.5, f.y + 0.5) <= 2.25) there = true;
  }
  if (there && rnd(w) < CROW_LIFT) {
    const by = w.people.find((p) => !p.dead && p.task && p.task.k === 'scare' && d2(p.x, p.y, f.x + 0.5, f.y + 0.5) <= 2.25);
    C.s++; C.ys++;
    if (!C.k && by) { C.k = by.name; log(w, `${by.name} runs into the rows swinging the clapper and yelling, and the whole flock goes up at once, cawing, and makes for the trees.`, 'good'); }
    crowUp(w, C, CROW_SHY);
    return;
  }
  const kids = w.people.filter((p) => !p.dead && !p.sick && !p.asleep && !p.hurt && crowKid(w, p)).length;
  const want = Math.min(kids, CROW_KIDS + Math.floor(kids / 6));
  for (let k = going; k < want; k++) {
    const p = nearest(w.people, { x: f.x + 0.5, y: f.y + 0.5 }, (o) => !o.dead && !o.sick && !o.asleep && !o.hurt && crowKid(w, o) && (!o.task || o.task.k === 'idle'));
    if (!p) break;
    release(w, p);
    p.task = { k: 'scare', f: f.id, x: f.x, y: f.y, h: 2 };
  }
}
export const crowsDown = (w) => !!(w.crow && w.crow.cur);

// ---------- scarecrows ----------
// Once the children have run out after the rooks SCARE_LEARN times, the eldest stands a cross of poles in a field
// with straw and an old hide on it. When the flock picks a field to come down on and a scarecrow still frightens
// them stands within SCARE_R2 of it, they wheel away and try again later; each time they are turned the
// scarecrow loses a little of its fright (s.d). The turn it reaches nothing, one lands on its head and the flock
// comes down around it: it is found out, guards nothing, and waits for an idle adult to pull it up and stand it
// somewhere new (spring and summer only). The village keeps 1 + fields/SCARE_PER of them (up to SCARE_MAX);
// each new one costs a pole of timber, and a hide when there are spare ones, which frightens them longer.
// w.crow gains { m null | scarecrows [{x, y, f field id, d fright left, n flocks turned, by maker, hd hide, t made}],
// mk made ever, mt flocks turned ever, my this year, mv moved ever, mo found out ever, mnm who made the first, mat }.
const SCARE_LEARN = 30;       // times the children have driven the flock off before a scarecrow is thought of
const SCARE_R2 = 10;          // squared tiles from a field to a scarecrow that guards it (about 3 tiles round)
const SCARE_FEAR = 20;        // flocks a straw scarecrow turns before it is found out
const SCARE_HIDE = 1.5;       // a hide-coated one lasts this much longer
const SCARE_HIDES = 4;        // hides kept back before one goes on a scarecrow
const SCARE_PER = 10, SCARE_MAX = 8; // fields per scarecrow, and the most kept
const SCARE_WORK = 3;         // hours to drive the poles in and dress it
const SCARE_FRESH = () => ({ m: null, mk: 0, mt: 0, my: 0, mv: 0, mo: 0, mnm: null, mat: null });
const scareMax = (w) => Math.min(SCARE_MAX, 1 + Math.floor(w.fields.length / SCARE_PER));
const scareFear = (s) => (s.hd ? Math.round(SCARE_FEAR * SCARE_HIDE) : SCARE_FEAR);
function learnScarecrow(w, C) {
  const who = elder(w);
  if (!who) return;
  C.m = []; C.mnm = who.name; C.mat = w.t;
  if (!w.techs.includes('scarecrow')) w.techs.push('scarecrow');
  milestone(w, `The children have run out after the rooks ${C.s} times, and still the flock comes back. ${who.name} watches it come in over the trees and turn away from a field where somebody stands hoeing, and laughs: they are afraid of a man, not of a clapper. ` +
    `That evening two poles are lashed into a cross and stuffed with straw, ${w.hides >= SCARE_HIDES ? 'an old hide is hung over the arms' : 'a bundle of straw is tied on for a head'}, and the figure is carried out to the fields. ${w.name} learns to make scarecrows.`);
}
// the flock comes in over a field: is it still frightened of a scarecrow by it?
function scareTurn(w, C, f) {
  let s = null, bd = 1e9;
  for (const o of C.m) {
    if (o.x == null || o.d <= 0) continue;
    const dd = d2(o.x, o.y, f.x, f.y);
    if (dd <= SCARE_R2 && dd < bd) { bd = dd; s = o; }
  }
  if (!s) return false;
  s.d--;
  if (s.d <= 0) { // they have seen through it: one sits on its head, the rest come down
    C.mo++;
    const whose = s.by ? `${s.by}'s` : 'the';
    log(w, [`A rook drops onto the hat of ${whose} scarecrow and sits there cawing, and the flock comes down round its feet. It frightens nobody now.`,
      `The rooks walk the rows right up to ${whose} scarecrow now, and one is pulling straw out of its sleeve. It will have to be moved.`,
      `The flock has seen through ${whose} scarecrow: they come down all round it and one perches on the crossbar.`][C.mo % 3], 'bad');
    return false;
  }
  s.n++; C.mt++; C.my++;
  if (C.mt === 1) log(w, `The rooks come in low over the trees, see the figure standing in the rows with its arms out, and wheel away cawing. Not one of them lands.`, 'good');
  C.up = { x: f.x, y: f.y, t: w.t };
  C.wait = w.t + 1 + ri(w, 2);
  return true;
}
// where a new or moved scarecrow should stand: the field that brings the most unguarded fields inside its reach
// The answer only depends on the fields (which never move), each scarecrow's place and whether it still frightens,
// and which one is being moved, so it is kept until one of those changes.
function scareSite(w, C, moving) {
  const F = w.fields;
  if (!F.length) return null;
  let key = F.length + ',' + F[0].id + ',' + F[F.length - 1].id + ',' + w.fire.x + ',' + w.fire.y + '|' + C.m.indexOf(moving);
  for (let k = 0; k < C.m.length; k++) { const o = C.m[k]; key += '|' + o.x + ',' + o.y + (o.d > 0 ? '+' : '-'); }
  const cc = cacheOf(w);
  if (cc.scareKey === key && cc.scareF === F) return cc.scareAt;
  const at = scareSite0(w, C, moving);
  cc.scareKey = key; cc.scareF = F; cc.scareAt = at;
  return at;
}
function scareSite0(w, C, moving) {
  const F = w.fields;
  const guarded = (f) => C.m.some((o) => o !== moving && o.x != null && o.d > 0 && d2(o.x, o.y, f.x, f.y) <= SCARE_R2);
  const open = F.filter((f) => !guarded(f));
  if (!open.length) return null;
  const st = Math.max(1, Math.floor(open.length / 60)), fx = w.fire.x, fy = w.fire.y;
  let best = null, bn = 0, bd = 1e9;
  for (let k = 0; k < open.length; k += st) {
    const f = open[k];
    if (C.m.some((o) => o.x === f.x && o.y === f.y)) continue;
    let n = 0;
    for (const g of open) if (d2(g.x, g.y, f.x, f.y) <= SCARE_R2) n++;
    const dd = d2(f.x, f.y, fx, fy);
    if (n > bn || (n === bn && dd < bd)) { bn = n; bd = dd; best = f; }
  }
  return bn >= 2 ? best : null;
}
function scareTask(w, c) {
  const C = w.crow;
  if (!C || !C.m || c.season > 1 || w.res.zk != null) return null;
  let o = -1;
  for (let k = 0; k < C.m.length; k++) if (C.m[k].d <= 0) { o = k; break; }
  if (o < 0 && (C.m.length >= scareMax(w) || w.timber < 1)) return null;
  const f = scareSite(w, C, o >= 0 ? C.m[o] : null);
  if (!f) return null;
  return { k: 'crowman', key: 'zk', x: f.x, y: f.y, h: SCARE_WORK, o, f: f.id };
}
function scareDone(w, p, t, pop) {
  const C = w.crow;
  if (!C || !C.m) return;
  const f = w.fields.find((o) => o.id === t.f);
  if (!f || C.m.some((o) => o.x === f.x && o.y === f.y)) return;
  if (t.o >= 0) { // a found-out one pulled up and stood where they have not seen it
    const s = C.m[t.o];
    if (!s || s.d > 0) return;
    s.x = f.x; s.y = f.y; s.f = f.id; s.d = scareFear(s); s.n = 0;
    C.mv++;
    pop('moved', 'muted');
    if (C.mv === 1) log(w, `${p.name} pulls the found-out scarecrow up by its poles, carries it across the fields over one shoulder and drives it in again where the rooks have not seen it. The next flock that comes in turns away.`, 'good');
    return;
  }
  if (C.m.length >= scareMax(w) || w.timber < 1) return;
  w.timber -= 1;
  const hd = w.hides >= SCARE_HIDES ? 1 : 0;
  if (hd) w.hides -= 1;
  const s = { x: f.x, y: f.y, f: f.id, d: 0, n: 0, by: p.name, hd, t: w.t };
  s.d = scareFear(s);
  C.m.push(s); C.mk++;
  pop('scarecrow', 'food');
  if (C.mk === 1) milestone(w, `${p.name} drives the poles into the middle of a field and hangs ${hd ? 'an old hide' : 'straw'} on the arms. In the wind it flaps and turns, and from the trees it looks like someone standing there. The first scarecrow stands on ${w.name}.`);
  else if (C.m.length > 1 && C.m.length === scareMax(w)) log(w, `${C.m.length} scarecrows stand in the fields now, each one keeping the rooks off the rows round it.`, 'good');
}

// ---------- smudge fires ----------
// Twice blackened by a late frost, the village fights it. On the second evening of a spring cold snap (the night
// before the frost can settle) the young and strong go out at dusk with damp straw and green wood and keep small
// smoky fires going between the rows of young grain till dawn; the smoke keeps most of the frost off the fields
// round each fire. Each fire costs firewood; the smudgers sleep late the next morning.
// w.smudge { n nights lit, f fires lit ever, s fields saved ever, y saved this year, nm who first lit them, at,
// on [{x, y, id}] tonight's fires and their tenders, last [ids] sleeping it off, k turn }.
const SMUDGE_LEARN = 2;     // killing frosts before the village fights back
const SMUDGE_FROM = 20;     // hour the smudgers go out
const SMUDGE_TO = 6;        // and come in at dawn
const SMUDGE_REST = 10;     // they sleep until
const SMUDGE_R = 10;        // (squared) the smoke from one fire covers fields this close
const SMUDGE_CREW = 12;     // most fires lit in a night
const SMUDGE_WOOD = 0.5;    // timber per fire per night
const SMUDGE_HOLD = 0.8;    // chance the smoke keeps the frost off a covered field
const SMUDGE_AT = 4;        // (squared) the tender must be this close to keep a fire going
// fires that are really burning: their tender is there, awake and well
function smudgeLit(w) {
  return w.smudge.on.filter((o) => { const p = aliveId(w, o.id); return p && !p.asleep && d2(p.x, p.y, o.x + 0.5, o.y + 0.5) < SMUDGE_AT; });
}
export const smudgeOn = (w) => !!(w.smudge && w.smudge.on.length);
function learnSmudge(w) {
  const who = elder(w);
  if (!who) return;
  w.smudge = { n: 0, f: 0, s: 0, y: 0, nm: who.name, at: w.t, on: [], last: [], k: 0, wz: 0 };
  if (!w.techs.includes('smudge')) w.techs.push('smudge');
  milestone(w, `Twice now the cold has come back after the sowing and blackened the young grain. ${who.name} has seen that the rows downwind of the hearth, where the smoke drifts in the night, came through green. ` +
    `From now on, when a spring cold snap sets in and the evenings are clear and still, the young will carry damp straw and green wood out to the fields at dusk and keep smoky fires going between the rows till dawn. ${w.name} learns to smudge the fields.`);
}
function smudgeHour(w, c) {
  const S = w.smudge, h = c.hour;
  if (h === SMUDGE_TO && S.on.length) { S.last = S.on.map((o) => o.id); S.on = []; }
  if (h === SMUDGE_REST && S.last.length) S.last = [];
  if (S.on.length) S.on = S.on.filter((o) => {
    const p = aliveId(w, o.id);
    if (p && !(p.sick || p.hurt || isLost(w, p))) return true;
    if (p && p.task && p.task.k === 'smudge') release(w, p);
    return false;
  });
  if (h !== SMUDGE_FROM || c.season !== 0 || c.year < FROST_YEAR || !w.wx || w.wx.k !== 'cold' || w.wx.n < FROST_SET_IN - 1) return;
  if (w.lore && w.lore.zt === c.day + 1) { w.lore.zs++; return; } // the reader says the cold breaks tonight
  const risk = w.fields.filter((f) => f.stage === 'planted' && f.growth < 0.7);
  if (!risk.length) return;
  const fx = w.fire.x, fy = w.fire.y;
  risk.sort((a, b) => d2(a.x, a.y, fx, fy) - d2(b.x, b.y, fx, fy) || a.id - b.id);
  const can = w.people.filter((p) => watchable(w, p) && !(w.watch && w.watch.hid === p.id));
  if (!can.length) return;
  can.sort((a, b) => a.id - b.id);
  const crew = Math.min(SMUDGE_CREW, can.length), on = [];
  let k = S.k % can.length;
  for (const f of risk) {
    if (on.length >= crew || fuelOf(w) < SMUDGE_WOOD) break;
    if (on.some((o) => d2(o.x, o.y, f.x, f.y) <= SMUDGE_R)) continue;
    on.push({ x: f.x, y: f.y, id: can[k].id });
    k = (k + 1) % can.length;
    burnFuel(w, SMUDGE_WOOD);
  }
  if (!on.length) return;
  S.k = (S.k + on.length) % 9973;
  S.on = on; S.n++; S.f += on.length;
}
function smudgeTold(w, s) {
  const S = w.smudge;
  if (!S || !s.fs) return;
  const firstSave = !S.s;
  S.s += s.fs; S.y += s.fs;
  const len = spellLen(s.n).toLowerCase();
  if (firstSave) milestone(w, `For ${len} the nights are clear and bitter, and every night the smudge fires smoulder between the rows. At dawn the grass by the houses is white, but under the smoke the young grain stands green: ` +
    `${plural(s.fs, 'field', 'fields')} the frost would have killed came through.${s.fk ? ` Farther out, past the reach of the smoke, ${plural(s.fk, 'field', 'fields')} went black all the same.` : ''} ${S.nm} walks the rows with smoke-red eyes and says the lost sleep was cheap.`);
  else if (s.fk) log(w, `The smudge fires kept the frost off ${plural(s.fs, 'more field', 'more fields')}.`, 'good');
  else log(w, `${spellLen(s.n)} of frost ${len.startsWith('a ') ? 'lifts' : 'lift'}. Under the smudge smoke ${plural(s.fs, 'field', 'fields')} of young grain came through green.`, 'good');
}

// ---------- the wild ----------
// A wolf pack dens in the deepest woods, far from the hearth; a sounder of boars lies up in thick
// cover nearer the fields. Both stay hidden by day and come out at dusk.
function thicket(w, x, y) {
  let n = 0;
  for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) if (tile(w, xx, yy) === T.FOREST) n++;
  return n;
}
function findLairs(w) {
  const F = w.fauna, { x: fx, y: fy } = w.fire;
  let den = null, ds = -1e9, lair = null, ls = -1e9;
  for (let y = 2; y < MAP - 2; y++) for (let x = 2; x < MAP - 2; x++) {
    if (w.tiles[idx(x, y)] !== T.FOREST) continue;
    const dd = d2(x, y, fx, fy);
    if (dd < 64) continue;
    const n = thicket(w, x, y);
    if (n < 18) continue;
    const r = Math.sqrt(dd), j = hash(x, y, w.seed + 41) * 2;
    const a = n + r * 0.6 + j, b = n - r * 0.5 + j;
    if (a > ds && lineOfLand(w, fx + 0.5, fy + 0.5, x + 0.5, y + 0.5)) { ds = a; den = { x, y }; }
    if (b > ls && lineOfLand(w, fx + 0.5, fy + 0.5, x + 0.5, y + 0.5)) { ls = b; lair = { x, y }; }
  }
  F.den = den; F.lair = lair;
  findMeadow(w);
  for (const b of w.beasts) {
    const home = beastHome(w, b.k);
    if (!b.out && home) { b.x = b.px = home.x + 0.5; b.y = b.py = home.y + 0.5; }
  }
}
// the deer feed on the widest stretch of open grass away from the houses, and lie up in the nearest trees
function findMeadow(w) {
  const F = w.fauna, { x: fx, y: fy } = w.fire;
  let mead = null, ms = -1e9;
  for (let y = 2; y < MAP - 2; y++) for (let x = 2; x < MAP - 2; x++) {
    if (w.tiles[idx(x, y)] !== T.GRASS) continue;
    const dd = d2(x, y, fx, fy);
    if (dd < 81 || nearBuild(w, x, y, 2)) continue;
    let n = 0;
    for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) if (tile(w, xx, yy) === T.GRASS) n++;
    if (n < 12) continue;
    const s = n + Math.sqrt(dd) * 0.3 + hash(x, y, w.seed + 43) * 2;
    if (s > ms && lineOfLand(w, fx + 0.5, fy + 0.5, x + 0.5, y + 0.5)) { ms = s; mead = { x, y }; }
  }
  F.mead = mead; F.bed = null;
  if (!mead) return;
  let bd = 1e9;
  for (let y = mead.y - 10; y <= mead.y + 10; y++) for (let x = mead.x - 10; x <= mead.x + 10; x++) {
    if (tile(w, x, y) !== T.FOREST) continue;
    const dd = d2(x, y, mead.x, mead.y) + hash(x, y, w.seed + 44);
    if (dd < bd && lineOfLand(w, mead.x + 0.5, mead.y + 0.5, x + 0.5, y + 0.5)) { bd = dd; F.bed = { x, y }; }
  }
  if (!F.bed) F.bed = { x: mead.x, y: mead.y };
}
const beastHome = (w, k) => (k === 'wolf' ? w.fauna.den : k === 'deer' ? w.fauna.bed : k === 'lone' ? (w.lone && w.lone.cur && w.lone.cur.at) : w.fauna.lair);
function addBeast(w, k) {
  const home = beastHome(w, k) || w.fire;
  const b = beastShape({ id: w.nextId++, k, x: home.x + 0.5, y: home.y + 0.5, px: 0, py: 0, out: 0, tx: null, ty: null, h: 0, prey: null, f: null, rest: 0 });
  b.px = b.x; b.py = b.y;
  w.beasts.push(b);
  return b;
}
function stockWilds(w) {
  w.beasts = [];
  w.fauna = { fear: 0, den: null, lair: null, raid: 0, hit: 0, att: 0, kills: 0, raids: 0 };
  findLairs(w);
  for (let i = 0; i < 3; i++) addBeast(w, 'wolf');
  for (let i = 0; i < 3; i++) addBeast(w, 'boar');
  for (let i = 0; i < 4; i++) addBeast(w, 'deer');
}

// once a day: wounds heal, lairs shift as the woods change, litters are born and the weak leave
function wilds(w, c) {
  const F = w.fauna;
  for (const p of w.people) if (p.hurt && p.hurt <= w.t) p.hurt = undefined;
  if (c.day % 30 === 0 || (F.den && tile(w, F.den.x, F.den.y) !== T.FOREST) || (F.lair && tile(w, F.lair.x, F.lair.y) !== T.FOREST)) findLairs(w);
  else if (!F.mead || tile(w, F.mead.x, F.mead.y) !== T.GRASS) findMeadow(w);
  deerDay(w, c);
  if (w.lone !== undefined) loneDay(w, c);
  if (w.bear !== undefined) bearDay(w, c);
  if (c.doy !== 45 && c.doy !== 300) return;
  let forest = 0;
  for (let i = 0; i < MAP * MAP; i++) if (w.tiles[i] === T.FOREST) forest++;
  for (const [k, per, hi] of [['wolf', 160, 5], ['boar', 140, 6]]) {
    const cap = Math.max(2, Math.min(hi, Math.round(forest / per)));
    const herd = w.beasts.filter((b) => b.k === k);
    const home = k === 'wolf' ? F.den : F.lair;
    if (c.doy === 45 && home && herd.length >= 2 && herd.length < cap && rnd(w) < (k === 'wolf' ? 0.5 : 0.7)) {
      addBeast(w, k);
      if (k === 'boar' && herd.length + 1 < cap && rnd(w) < 0.5) addBeast(w, k); // a sow farrows a litter
      log(w, k === 'wolf' ? 'Cubs yip somewhere in the deep woods. The pack has grown.' : 'Striped piglets trot after the sows at the forest edge.', 'info');
    } else if (c.doy === 300 && herd.length > cap) {
      const gone = herd[herd.length - 1];
      w.beasts = w.beasts.filter((b) => b !== gone);
      log(w, k === 'wolf' ? 'The woods are thinner now. One wolf has left the pack.' : 'With less cover in the woods, the boars are fewer.', 'info');
    }
  }
  // the deer follow the open grass: more meadow, more fawns; fields and young woods crowd them out
  let grass = 0;
  for (let i = 0; i < MAP * MAP; i++) if (w.tiles[i] === T.GRASS) grass++;
  const cap = Math.max(2, Math.min(DEER_MAX, Math.round(grass / DEER_PER)));
  const herd = w.beasts.filter((b) => b.k === 'deer');
  if (c.doy === 45 && F.mead && herd.length >= 2 && herd.length < cap) {
    const n = Math.min(cap - herd.length, 1 + ri(w, 1 + (herd.length >> 1)));
    for (let i = 0; i < n; i++) addBeast(w, 'deer');
    log(w, n === 1 ? 'A spotted fawn wobbles after its mother on the meadow.' : `${plural(n, 'fawn', 'fawns')} stand trembling in the long grass beside the does.`, 'info');
  } else if (c.doy === 300 && herd.length > cap) {
    const gone = herd[herd.length - 1];
    w.beasts = w.beasts.filter((b) => b !== gone);
    log(w, 'The meadows are smaller now. Fewer deer come out of the trees to graze.', 'info');
  }
}

// once a day: the herd nibbles back the saplings creeping onto its meadow, and in winter the pack may hunt it
function deerDay(w, c) {
  const F = w.fauna;
  let n = 0;
  for (const b of w.beasts) if (b.k === 'deer') n++;
  if (!n || !F.mead) return;
  for (let k = 0; k < n; k++) {
    const x = F.mead.x + ri(w, 11) - 5, y = F.mead.y + ri(w, 11) - 5;
    if (!inMap(x, y)) continue;
    const i = idx(x, y);
    if (w.tiles[i] === T.FOREST && w.wood[i] <= DEER_BROWSE && !isStool(w, i)) { setTile(w, i, T.GRASS); w.wood[i] = 0; }
  }
  if (c.season !== 3 || n <= 3 || !F.den) return;
  const pack = w.beasts.filter((b) => b.k === 'wolf');
  if (pack.length < 2 || rnd(w) >= WOLF_DEER) return;
  const prey = w.beasts.filter((b) => b.k === 'deer').pop();
  w.beasts = w.beasts.filter((b) => b !== prey);
  for (const b of pack) b.rest = Math.max(b.rest || 0, w.t + 48); // a full belly: the pack lies up for two days
  F.dw = (F.dw || 0) + 1;
  const text = 'The wolves run down a deer on the frozen meadow. At dawn the frost on the grass is trampled and red.';
  if (F.dw === 1) milestone(w, `${text} While the pack has deer to chase, it leaves the village be.`);
  else log(w, text, 'info');
}

const moveBeast = (b, tx, ty, sp) => moveToward(b, tx, ty, sp);

function prowl(w, c) {
  const F = w.fauna, h = c.hour, wx = w.wx ? w.wx.k : 'clear';
  const storm = wx === 'storm';
  // wolves come out at dusk; in a hungry winter frost they roam by day too
  const dusk = h >= 18 || h < 7;
  // and in a sea fog they slip out of the trees by day, unseen until they are close
  const fog = wx === 'fog';
  const wolfOut = !storm && !!F.den && (dusk || fog || (c.season === 3 && wx === 'cold'));
  F.bold = dusk ? WOLF_STALK : fog ? WOLF_STALK * FOG_BOLD : WOLF_STALK / 3;
  // boars raid the growing grain on spring and summer nights
  if (h === 21) F.raid = !storm && F.lair && c.season < 2 && w.fields.some((f) => f.stage === 'planted' || f.stage === 'ripe') && rnd(w) < BOAR_RAID ? 1 : 0;
  const boarOut = !!F.raid && !storm && (h >= 21 || h < 5);
  const deerOut = !storm && !!F.mead && h >= 5 && h < 21; // out on the grass by day, lying up in the trees by night
  for (const b of w.beasts) {
    b.px = b.x; b.py = b.y;
    if (b.k === 'wolf') wolf(w, b, wolfOut && b.rest <= w.t);
    else if (b.k === 'lone') loneWolf(w, b, !storm && h >= 6 && h < 19 && b.rest <= w.t);
    else if (b.k === 'deer') deer(w, b, deerOut);
    else if (b.k === 'bear') bear(w, b, c, storm);
    else boar(w, b, boarOut);
  }
  if (w.trk) trackHour(w, c);
  if (h === 6 && !F.hit && F.turned && !F.held) {
    F.held = 1;
    milestone(w, `Boars snuffle along the new fences all night and find no way in. In the morning the grain stands untouched.`);
  }
  if (h === 6 && F.hit) {
    w.stats.yr = (w.stats.yr || 0) + 1;
    const H = w.hedge, gn = H && H.gn ? H.gn : 0;
    if (H) H.gn = 0;
    const text = F.broke
      ? `A boar shoulders through ${F.broke === 1 ? 'a fence' : F.broke + ' fences'} and roots through ${plural(F.hit, 'field', 'fields')} in the night.`
      : gn ? `A boar gets in under the old hawthorn where it has gone thin at the foot, and roots through ${plural(F.hit, 'field', 'fields')} in the night.`
      : F.gap ? `A boar forces its way through a gap in the hawthorn and roots through ${plural(F.hit, 'field', 'fields')} in the night.`
      : `Boars root through ${plural(F.hit, 'field', 'fields')} by the woods in the night.`;
    if (!F.raids) milestone(w, `${text} The grain is trampled and torn up. Nobody on ${w.name} has an answer for them yet.`);
    else if (gn && !H.gf) {
      H.gf = 1;
      const who = hedgeWatcher(w);
      milestone(w, `A boar walks the old hawthorn in the night, nose to the ground, until it finds a place where the stems stand bare and wide apart at the foot. It goes through on its belly and roots through ${plural(F.hit, 'field', 'fields')} behind it. ` +
        `In the morning ${who ? who.name + ' kneels' : 'the farmers kneel'} at the hole, pulling bristle off the stems. The hedges that kept the boars out for a generation have grown old, and nobody on ${w.name} knows how to make an old hedge thick again.`);
    } else log(w, text, 'bad');
    F.raids++; F.hit = 0;
    learnHunting(w);
    if (F.raids >= FENCE_LEARN) learnFencing(w);
    if (!w.hedge && (F.br || 0) >= HEDGE_LEARN) learnHedges(w, c);
  }
  if (h === 20 && w.goats) penNight(w, c, wx);
  if (h === 6 && w.hedge && w.hedge.th && !w.hedge.held && !F.hit) {
    w.hedge.held = 1;
    milestone(w, `A boar comes snuffling out of the trees in the night and walks the length of the hawthorn, looking for a way through. There is none. In the morning there are tufts of bristle caught on the thorns and the grain behind them stands untouched. The hedges have grown.`);
  }
  if (h === 6) { F.raid = 0; F.turned = 0; F.broke = 0; F.gap = 0; if (w.hedge) w.hedge.th = 0; }
}

function wolf(w, b, active) {
  const F = w.fauna, home = F.den;
  if (!active) {
    b.prey = null;
    if (b.goat != null) b.goat = null;
    if (b.pen) b.pen = 0;
    if (b.out && moveBeast(b, (home ? home.x : b.x) + 0.5, (home ? home.y : b.y) + 0.5, WOLF_SPEED)) b.out = 0;
    return;
  }
  if (!b.out) { b.out = 1; b.x = b.px = home.x + 0.5; b.y = b.py = home.y + 0.5; edge(w, b); }
  if (b.pen) { // a hungry winter night: straight for the goat pen, hearth or no hearth
    if (!w.goats) b.pen = 0;
    else {
      const t = penBack(w);
      if (moveBeast(b, t.x, t.y, WOLF_SPEED)) penRaid(w, b);
      return;
    }
  }
  if (b.goat != null) { // running down a goat that strayed out from the herd
    const g = w.goats && w.goats.herd.find((o) => o.id === b.goat);
    if (!g || !goatOpen(w, g)) { b.goat = null; edge(w, b); }
    else {
      if (moveBeast(b, g.x, g.y, WOLF_SPEED) || d2(b.x, b.y, g.x, g.y) < 1.5) takeGoat(w, b, g);
      return;
    }
  }
  if (b.prey != null) {
    const p = w.people.find((o) => o.id === b.prey);
    if (!p || p.dead || p.asleep || !wild(w, p)) { b.prey = null; edge(w, b); }
    else {
      if (moveBeast(b, p.x, p.y, WOLF_SPEED) || d2(b.x, b.y, p.x, p.y) < 1.5) bite(w, b, p);
      return;
    }
  }
  if (!moveBeast(b, b.tx + 0.5, b.ty + 0.5, WOLF_SPEED)) return;
  // at the treeline: watch, and now and then pick out someone alone
  if (rnd(w) < F.bold) {
    const p = lone(w, b);
    if (p) { b.prey = p.id; return; }
    const g = w.goats && strayGoat(w, b);
    if (g) { b.goat = g.id; return; }
  }
  if (--b.h <= 0) edge(w, b);
}

// wolves won't come near the hearth or in among the houses
const wild = (w, p) => d2(p.x, p.y, w.fire.x + 0.5, w.fire.y + 0.5) >= WOLF_SAFE && !nearBuild(w, Math.floor(p.x), Math.floor(p.y), 2);
// a grown villager out on their own, within a wolf's sight and well away from the village
function lone(w, b) {
  let best = null, bd = 36;
  for (const p of w.people) {
    if (p.dead || p.asleep) continue;
    const dd = d2(p.x, p.y, b.x, b.y);
    if (dd >= bd || (ageY(w, p) < 14 && !isLost(w, p)) || !wild(w, p)) continue;
    if (heard(w, p) && !isLost(w, p)) continue; // they can call back to the horn: not alone
    if (w.watch && w.watch.hid === p.id) continue; // no wolf comes near the beach fire
    if (p.task && p.task.k === 'smudge') continue; // nor near the smoke in the fields
    if (p.task && p.task.k === 'vigil') continue; // nor in among the stones, round the little fire
    if (p.task && p.task.sea) continue; // out on the water in the dugout
    if (p.cl) continue; // walking in a wolf's skin: no wolf singles them out
    if (w.people.some((o) => o !== p && !o.dead && !o.asleep && d2(o.x, o.y, p.x, p.y) < 9 && ageY(w, o) >= 14)) continue;
    bd = dd; best = p;
  }
  return best;
}

function bite(w, b, p) {
  const F = w.fauna;
  b.prey = null; b.rest = w.t + 48; // the wolf slinks off and lies low for two days
  const L = b.k === 'lone' && w.lone.cur, A = L ? L.nm : 'A wolf';
  if (L) { b.rest = w.t + LONE_REST * TICKS_PER_DAY; L.b++; w.lone.yh = (w.lone.yh || 0) + 1; }
  w.stats.yw = (w.stats.yw || 0) + 1;
  const first = !F.att;
  F.att++;
  const wasAfraid = F.fear > w.t;
  F.fear = w.t + FEAR_DAYS * TICKS_PER_DAY;
  const after = wasAfraid ? '' : L ? ' For weeks after, nobody goes out to the woodpile alone.' : ' For weeks after, nobody stays out past dusk.';
  const helper = w.people.find((o) => o !== p && !o.dead && !o.asleep && ageY(w, o) >= 14 && d2(o.x, o.y, p.x, p.y) < 9);
  const fog = w.wx && w.wx.k === 'fog';
  if (fog) { w.wx.b = (w.wx.b || 0) + 1; F.fa = (F.fa || 0) + 1; }
  const where = fog ? 'out of the fog' : 'at the edge of the trees';
  let text;
  const dog = !helper && dogBy(w, p);
  if (helper) text = `${A} springs at ${p.name}${fog ? ' out of the fog' : ''}; ${helper.name} runs over and together they drive it off with sticks and stones.`;
  else if (dog) { // the dog flies at it: half wolf itself, and fighting for its own pack
    const D = w.dogs, him = dog.sex === 'f' ? 'her' : 'him';
    D.k++;
    if (rnd(w) < DOG_DIES) {
      D.d = D.d.filter((o) => o !== dog); D.dead++;
      text = `${A} springs at ${p.name}${fog ? ' out of the fog' : ''}. ${dog.nm} flies at it, and the two roll snarling over and over in the ${fog ? 'grey' : 'grass'} until the wolf breaks away and runs. ${dog.nm} does not get up. ${p.name} carries ${him} home.`;
    } else text = `${A} springs at ${p.name}${fog ? ' out of the fog' : ''}; ${p.name}'s dog ${dog.nm} flies at its throat, and the wolf breaks off and runs for the trees.`;
    if (D.k === 1) { milestone(w, `${text} That night ${w.name} ${D.dead ? `buries ${dog.nm} by the door` : `gives ${dog.nm} the best bone in the pot`}. A wolf the village raised has turned on its own kind for them.`); return; }
  } else if (rnd(w) < WOLF_KILL) {
    if (L) { // in broad day, with the village in earshot and nobody near enough to help
      die(w, p, `was dragged down by the lone wolf ${L.nm}`);
      L.k++; F.kills = (F.kills || 0) + 1;
      milestone(w, `${L.nm} takes ${p.name} ${fog ? 'out of the fog' : 'in broad daylight, a stone\'s throw from the fields'}. By the time the others come running there is only a trail of blood into the trees. Nobody on ${w.name} works alone now if they can help it.`);
      learnHunting(w);
      return;
    }
    die(w, p, fog ? 'was dragged down by wolves in the fog' : 'was dragged down by wolves');
    text = fog ? `Wolves take ${p.name} in the fog. Nobody saw them come.` : `Wolves take ${p.name} at the edge of the trees.`;
    if (fog) w.wx.x = (w.wx.x || 0) + 1;
    F.kills = (F.kills || 0) + 1;
    if (F.kills === 1) { milestone(w, text + ` ${w.name} learns to fear the dark woods.` + after); return; }
  } else {
    p.hurt = w.t + WOUND_DAYS * TICKS_PER_DAY;
    release(w, p);
    text = L ? `${A} leaps on ${p.name} ${fog ? where : 'in broad daylight'}. ${p.sex === 'f' ? 'She' : 'He'} limps home, badly bitten.`
      : `A wolf leaps on ${p.name} ${where}. ${p.sex === 'f' ? 'She' : 'He'} limps home, badly bitten.`;
  }
  if (first) milestone(w, text + after);
  else log(w, text + after, 'bad');
  if (!p.dead && p.hurt === w.t + WOUND_DAYS * TICKS_PER_DAY) shaken(w, p, L ? `${L.nm} leapt on ${p.sex === 'f' ? 'her' : 'him'}` : 'the wolf leapt on ' + (p.sex === 'f' ? 'her' : 'him'));
  learnHunting(w);
}

// ---------- the lone wolf ----------
// w.lone = { n arrivals, y year the last one came or went, dead killed by hunters, gone moved on, yh attacks this year,
// cur: { id beast, nm, at {x, y} bed, t came, g goats, b bitten, k killed, h hunts } | null, last: { nm, how, by } }
const loneOut = (w) => !!(w.lone && w.lone.cur);
// a thicket close to the fields, 10-20 tiles from the hearth, not the den
function loneBed(w) {
  const { x: fx, y: fy } = w.fire, den = w.fauna.den;
  let best = null, bs = -1e9;
  for (let y = fy - 20; y <= fy + 20; y++) for (let x = fx - 20; x <= fx + 20; x++) {
    if (!inMap(x, y) || w.tiles[idx(x, y)] !== T.FOREST) continue;
    const dd = d2(x, y, fx, fy);
    if (dd < 100 || dd > 400 || (den && d2(x, y, den.x, den.y) < 25)) continue;
    const n = thicket(w, x, y);
    if (n < 10) continue;
    const s = n * 0.4 - Math.sqrt(dd) + hash(x, y, w.seed + 61) * 3;
    if (s > bs && lineOfLand(w, fx + 0.5, fy + 0.5, x + 0.5, y + 0.5)) { bs = s; best = { x, y }; }
  }
  return best;
}
// once a day: it may come in spring, keeps a bed near the fields, and in time moves on
function loneDay(w, c) {
  const F = w.fauna;
  if (loneOut(w)) {
    const L = w.lone.cur, b = w.beasts.find((o) => o.id === L.id);
    if (!b) { w.lone.cur = null; return; }
    if (!L.at || tile(w, L.at.x, L.at.y) !== T.FOREST) L.at = loneBed(w);
    if (!L.at) L.at = F.den ? { x: F.den.x, y: F.den.y } : null;
    if (c.doy === 300 && w.t - L.t >= LONE_YEARS * TICKS_PER_YEAR) {
      w.beasts = w.beasts.filter((o) => o !== b);
      w.lone.gone++; w.lone.y = c.year; w.lone.last = { nm: L.nm, how: 'gone' };
      w.lone.cur = null;
      milestone(w, `The tracks of ${L.nm} go down onto the sand at low tide, out along the bar towards the far isle, and the sea fills them in. Nobody sees ${L.nm} again. ${w.name} lets the children out to the woodpile on their own again.`);
    }
    return;
  }
  if (c.doy !== LONE_DAY || !F.den || !w.techs.includes('hunting') || (F.sw || 0) < LONE_KILLS) return;
  if (w.lone && c.year < w.lone.y + LONE_GAP) return;
  let pack = 0;
  for (const b of w.beasts) if (b.k === 'wolf') pack++;
  if (pack > 2 || rnd(w) >= LONE_ODDS) return;
  const at = loneBed(w);
  if (!at) return;
  const who = w.people.filter((p) => !p.dead && ageY(w, p) >= 14);
  if (!who.length) return;
  const p = who[ri(w, who.length)];
  const L0 = w.lone || (w.lone = { n: 0, y: 0, dead: 0, gone: 0, yh: 0, cur: null, last: null });
  const used = L0.last ? L0.last.nm : '';
  let k = ri(w, LONE_NAMES.length);
  if (LONE_NAMES[k][0] === used) k = (k + 1) % LONE_NAMES.length;
  const [nm, look] = LONE_NAMES[k];
  const b = addBeast(w, 'lone');
  b.x = b.px = at.x + 0.5; b.y = b.py = at.y + 0.5;
  L0.n++; L0.y = c.year;
  L0.cur = { id: b.id, nm, at, t: w.t, g: 0, b: 0, k: 0, h: 0 };
  const first = !w.techs.includes('lone');
  if (first) w.techs.push('lone');
  milestone(w, first
    ? `${p.name} comes in from the woodpile white in the face. A wolf stood at the edge of the trees at midday and watched ${p.sex === 'f' ? 'her' : 'him'}, alone and bold as a dog, with ${look}. The spears have kept the pack at the den small for years, and a young wolf driven out of it has nowhere to go but here. It walks by day, when the others sleep. The islanders call it ${nm}.`
    : `${p.name} sees a lone wolf with ${look} watching the fields at midday. The den has driven out another one with nowhere to go. The islanders call it ${nm}.`);
}
function loneWolf(w, b, active) {
  const L = w.lone.cur, home = L.at || { x: Math.floor(b.x), y: Math.floor(b.y) };
  if (!active) {
    b.prey = null; b.goat = null;
    if (b.out && moveBeast(b, home.x + 0.5, home.y + 0.5, WOLF_SPEED)) b.out = 0;
    return;
  }
  if (!b.out) { b.out = 1; b.x = b.px = home.x + 0.5; b.y = b.py = home.y + 0.5; edge(w, b); }
  if (b.goat != null) {
    const g = w.goats && w.goats.herd.find((o) => o.id === b.goat);
    if (!g || !goatOpen(w, g)) { b.goat = null; edge(w, b); }
    else {
      if (moveBeast(b, g.x, g.y, WOLF_SPEED) || d2(b.x, b.y, g.x, g.y) < 1.5) takeGoat(w, b, g);
      return;
    }
  }
  if (b.prey != null) {
    const p = w.people.find((o) => o.id === b.prey);
    if (!p || p.dead || p.asleep || !wild(w, p)) { b.prey = null; edge(w, b); }
    else {
      if (moveBeast(b, p.x, p.y, WOLF_SPEED) || d2(b.x, b.y, p.x, p.y) < 1.5) bite(w, b, p);
      return;
    }
  }
  if (!moveBeast(b, b.tx + 0.5, b.ty + 0.5, WOLF_SPEED)) return;
  if (rnd(w) < LONE_STALK) {
    const p = lone(w, b);
    if (p) { b.prey = p.id; return; }
    const g = w.goats && strayGoat(w, b);
    if (g) { b.goat = g.id; return; }
  }
  if (--b.h <= 0) edge(w, b);
}
// the hunters' hours at its bed are up: cornered, gone, or it turns on them
function loneHunt(w, p) {
  const L = w.lone.cur, F = w.fauna;
  const b = L && w.beasts.find((o) => o.id === L.id);
  if (!b) return;
  L.h++;
  const mate = w.people.find((o) => o !== p && !o.dead && o.task && o.task.key === 'h1' && d2(o.x, o.y, p.x, p.y) < 9);
  const who = mate ? `${p.name} and ${mate.name}` : p.name, r = rnd(w);
  const odds = LONE_HUNT * (mate ? 1 : 0.5), harm = 0.04 * (mate ? 1 : 2);
  if (r < odds) {
    w.beasts = w.beasts.filter((o) => o !== b);
    w.hides = (w.hides || 0) + 1;
    w.stats.yk = (w.stats.yk || 0) + 1;
    F.sw = (F.sw || 0) + 1;
    p.haul = 'wolf';
    const yrs = Math.floor((w.t - L.t) / TICKS_PER_YEAR);
    w.lone.dead++; w.lone.y = clock(w.t).year; w.lone.last = { nm: L.nm, how: 'killed', by: who };
    w.lone.cur = null;
    milestone(w, `${who} ${mate ? 'come' : 'comes'} on ${L.nm} asleep in the bracken after ${L.h === 1 ? 'one hunt' : `${L.h} hunts`}${yrs ? ` and ${plural(yrs, 'year', 'years')} of it walking the treeline` : ''}, and ${mate ? 'put' : 'puts'} a spear through it before it is up. The pelt, paler and bigger than any from the den, is pegged out by the hearth, and that night everybody stays up late round the fire.`);
    deed(w, p, 'w'); deed(w, mate, 'w');
    cloakMade(w, p, L.nm, mate);
  } else if (r < odds + harm) {
    const fatal = rnd(w) < (mate ? 0.1 : 0.3);
    if (fatal) die(w, p, `was killed hunting the lone wolf ${L.nm}`);
    else p.hurt = w.t + WOUND_DAYS * TICKS_PER_DAY;
    log(w, fatal
      ? `${L.nm} doubles back on its own trail and comes at ${p.name} from behind. ${mate ? mate.name + ' brings the body home.' : 'Nobody was there to help.'}`
      : `${L.nm} doubles back on its own trail and comes at ${p.name} from behind. ${p.sex === 'f' ? 'She' : 'He'} comes home bitten.`, 'bad');
    if (!fatal) shaken(w, p, `${L.nm} came at ${p.sex === 'f' ? 'her' : 'him'} from behind`);
  } else if (L.h % 3 === 1) log(w, `${who} ${mate ? 'find' : 'finds'} the bed where ${L.nm} lies up, the bracken still warm, but the wolf is gone.`, 'info');
}

// ---------- the bear ----------
// w.bear = { n visits, y year the last one came, r nights it raided, yr this year, hc comb eaten, cc cheese rounds eaten,
// k logs split, dv nights driven off, m swipes, last { nm, look, y, how } the bear that went last,
// cur: { id beast, nm, look, at {x, y} bed, t came, r, hc, cc, k, dv, m this visit, back came before } | null }.
// While it is out for the night the beast carries b.raid ('hive' | 'rack'), b.tx/ty the target tile, b.hv the log,
// b.eat hours at it, b.hc/b.cc eaten tonight, b.sp log split tonight. A split log is h.tp (stood up again when the bear goes).
const BEAR_FRESH = () => ({ n: 0, y: 0, r: 0, yr: 0, hc: 0, cc: 0, k: 0, dv: 0, m: 0, last: null, cur: null });
const bearSweet = (w) => beesAlive(w) > 0 || !!(w.cheese && w.cheese.r && w.cheese.c > 0);
// what it goes for tonight: the heaviest log, or the cheese rack
function bearPrey(w) {
  let hive = null, bc = 12;
  if (w.bees) for (let i = 0; i < w.bees.h.length; i++) { const h = w.bees.h[i]; if (h.a && h.c > bc) { bc = h.c; hive = { k: 'hive', i, x: h.x, y: h.y }; } }
  const R = w.cheese, rack = R && R.r && R.c > 0 ? { k: 'rack', i: -1, x: R.r.x, y: R.r.y } : null;
  if (hive && rack) return rnd(w) < 0.6 ? hive : rack;
  return hive || rack;
}
// once a day: late in summer it may wade over the bar, and with the first frosts it goes back
function bearDay(w, c) {
  const B = w.bear;
  if (B && B.cur) {
    const C = B.cur, b = w.beasts.find((o) => o.id === C.id);
    if (!b) { B.cur = null; return; }
    if (!C.at || tile(w, C.at.x, C.at.y) !== T.FOREST) C.at = loneBed(w) || C.at;
    if (b.pit) return; // in the pit: the spears come at dawn
    if (c.doy >= BEAR_LEAVE) { bearGoes(w, b, c); return; }
    pitChild(w, c);
    return;
  }
  if (c.doy !== BEAR_DAY || c.year < BEAR_YEAR || !w.fauna || !bearSweet(w)) return;
  if (B && B.n && c.year < B.y + BEAR_GAP) return;
  if (rnd(w) >= BEAR_ODDS) return;
  const at = loneBed(w);
  if (!at) return;
  const who = w.people.filter((p) => !p.dead && ageY(w, p) >= 14);
  if (!who.length) return;
  const p = who[ri(w, who.length)];
  const B0 = B || (w.bear = BEAR_FRESH());
  let nm, look, back = 0;
  if (B0.last && B0.last.how === 'gone' && rnd(w) < BEAR_BACK) { nm = B0.last.nm; look = B0.last.look; back = 1; }
  else {
    let k = ri(w, BEAR_NAMES.length);
    if (B0.last && BEAR_NAMES[k][0] === B0.last.nm) k = (k + 1) % BEAR_NAMES.length;
    [nm, look] = BEAR_NAMES[k];
  }
  const b = addBeast(w, 'bear');
  b.x = b.px = at.x + 0.5; b.y = b.py = at.y + 0.5;
  B0.n++; B0.y = c.year;
  B0.cur = { id: b.id, nm, look, at, t: w.t, r: 0, hc: 0, cc: 0, k: 0, dv: 0, m: 0, back };
  if (back && B0.last.wise) B0.cur.wise = 1; // it went round the pit last time, and remembers
  const first = !w.techs.includes('bear'), Nm = Cap(nm), sweet = beesAlive(w) ? 'the honey' : 'the cheese';
  if (first) w.techs.push('bear');
  if (first) milestone(w, `${p.name} comes up from the beach at first light white in the face. In the wet sand below the tide line there are prints as long as a forearm, five claws pressed deep in front of each, coming in off the bar from the far isle and going straight up into the woods. ` +
    `At dusk something big breaks through the bracken at the edge of the trees, stands up on its hind legs to sniff the wind, and drops down again: a bear, with ${look}. Nobody alive on ${w.name} has ever seen one. It has smelled ${sweet} from across the water. The islanders call it ${nm}.`);
  else if (back) milestone(w, `The great clawed prints are in the sand below the tide line again, coming in off the bar. ${Nm} is back for ${sweet}, and the children are kept by the houses after dark.`);
  else milestone(w, `Clawed prints come in off the bar at low tide again, but this bear is a stranger, with ${look}. It goes up into the woods by the village. The islanders call it ${nm}.`);
  pitCover(w, p);
}
// the first frosts: it goes back over the bar
function bearGoes(w, b, c) {
  const B = w.bear, C = B.cur;
  w.beasts = w.beasts.filter((o) => o !== b);
  B.last = { nm: C.nm, look: C.look, y: c.year, how: 'gone' };
  if (C.wise) B.last.wise = 1;
  B.cur = null;
  if (B.pit && B.pit.s === 2) B.pit.s = 1; // the cover is lifted and the hurdle laid back over it
  else if (!B.pit && w.techs.includes('hunting') && (C.r >= PIT_NIGHTS || C.k)) B.pd = 1; // next spring the hunters dig for it
  let split = 0;
  if (w.bees) for (const h of w.bees.h) if (h.tp != null) { h.tp = undefined; split++; }
  const took = [C.hc >= 1 && `${Math.round(C.hc)} comb from the logs`, C.cc && `${plural(C.cc, 'round', 'rounds')} of cheese off the rack`].filter(Boolean);
  const Nm = Cap(C.nm);
  milestone(w, `The first frost is white on the grass, and the prints of ${C.nm} go down onto the sand at low tide and out along the bar towards the far isle. ` +
    (C.r ? `${Nm} came into the village on ${plural(C.r, 'night', 'nights')} and took ${took.length ? took.join(' and ') : 'little'}${C.k ? `, and split ${plural(C.k, 'log', 'logs')} open` : ''}; ${C.dv ? `it was driven off with brands ${plural(C.dv, 'time', 'times')}` : 'nobody ever woke to drive it off'}. ` : `${Nm} never once came out of the trees. `) +
    (split ? `The split ${split === 1 ? 'log is' : 'logs are'} stood up again and bound with withies for a swarm next spring. ` : '') + `It will remember the way.`);
}
// every hour: lie up by day; on a quiet night go for the logs or the rack until driven off or the dawn
function bear(w, b, c, storm) {
  const C = w.bear && w.bear.cur;
  if (!C) return;
  if (b.pit) { if (c.hour === PIT_DAWN) pitKill(w, b, c); return; } // down in the pit, roaring, until the spears come
  const h = c.hour, home = C.at || { x: Math.floor(b.x), y: Math.floor(b.y) };
  if (h === 22 && !b.raid && !storm && (b.rest || 0) <= w.t && rnd(w) < BEAR_NIGHT) {
    const g = bearPrey(w);
    if (g) {
      b.raid = g.k; b.tx = g.x; b.ty = g.y; b.hv = g.i; b.eat = 0; b.hc = 0; b.cc = 0; b.sp = 0;
      b.vp = w.bear.pit && w.bear.pit.s === 2 ? 1 : 0; // the way in from the trees runs past the covered pit
      if (!b.out) { b.out = 1; b.x = b.px = home.x + 0.5; b.y = b.py = home.y + 0.5; }
    }
  }
  if (!b.raid) {
    if (b.out && moveBeast(b, home.x + 0.5, home.y + 0.5, BEAR_SPEED)) b.out = 0;
    return;
  }
  if (h >= 5 && h < 22) { bearNightEnds(w, b, null, null); return; } // dawn: back to the trees
  if (b.vp) {
    const P = w.bear.pit;
    if (!P || P.s !== 2) b.vp = 0;
    else {
      if (!moveBeast(b, P.x + 0.5, P.y + 0.5, BEAR_SPEED)) return;
      b.vp = 0;
      pitStep(w, b, C);
      return;
    }
  }
  const tx = b.tx + 0.5, ty = b.ty + 1.2; // it stands at the foot of the log or the rack
  if (!moveBeast(b, tx, ty, BEAR_SPEED)) return;
  b.eat++;
  if (b.raid === 'hive') {
    const hv = w.bees && w.bees.h[b.hv];
    if (!hv || !hv.a) { bearNightEnds(w, b, null, null); return; }
    if (b.eat === 1 && rnd(w) < BEAR_SPLIT) { // over it goes: the log splits and the comb spills out
      b.hc += hv.c; hv.c = 0; hv.a = 0; hv.tp = w.t; b.sp = 1;
      bearNightEnds(w, b, null, null);
      return;
    }
    const e = Math.min(BEAR_COMB, Math.round((hv.c - 1) * 100) / 100);
    if (e <= 0) { bearNightEnds(w, b, null, null); return; }
    hv.c = Math.round((hv.c - e) * 100) / 100; b.hc += e;
  } else {
    const R = w.cheese;
    if (!R || !R.c) { bearNightEnds(w, b, null, null); return; }
    const e = Math.min(BEAR_CHEESE, R.c);
    R.c -= e; b.cc += e;
  }
  const p = waker(w, tx, ty, BEAR_NEAR), bark = dogNear(w, tx, ty, BEAR_NEAR);
  if (p && rnd(w) < (bark ? BEAR_BARK : BEAR_WAKE)) bearNightEnds(w, b, p, bark);
  else if (b.raid === 'rack' && !w.cheese.c) bearNightEnds(w, b, null, null);
}
// the night is over: it is driven off, or it has had its fill, or the dawn sends it back to the trees
function bearNightEnds(w, b, p, bark) {
  const B = w.bear, C = B.cur, what = b.raid, hc = Math.round(b.hc), cc = b.cc;
  b.raid = null; b.rest = w.t + 48; b.tx = null; b.ty = null;
  if (!b.eat && !p) return; // the dawn came before it got there
  C.r++; B.r++; B.yr = (B.yr || 0) + 1;
  C.hc += hc; B.hc += hc; C.cc += cc; B.cc += cc;
  if (b.sp) { C.k++; B.k++; }
  const first = B.r === 1, tail = !first ? '' : p ? ` Nobody on ${w.name} sleeps soundly after that.` : ` Nobody on ${w.name} has an answer for it yet.`;
  let text;
  if (p) {
    const swipe = rnd(w) < BEAR_SWIPE, P = Cap(pron(p));
    C.dv++; B.dv++;
    deed(w, p, 'u');
    if (bark) w.dogs.p++;
    text = `In the dead of night ${bark ? `${bark.nm} starts up barking ${what === 'hive' ? 'at the bee logs' : 'by the goat pen'} and will not stop` : what === 'hive' ? 'the bees roar in the dark' : 'the goats scream in the pen'}. ` +
      `${p.name} runs out with a burning brand and finds ${C.nm} ${what === 'hive' ? 'up on its hind legs with its head in a log, eating the comb' : 'pulling the cheese off the rods'}. ${P} shouts and swings the brand, and the bear drops down and lumbers off into the trees${what === 'hive' ? ', swatting at the bees' : ''}.`;
    if (swipe) {
      C.m++; B.m++;
      p.hurt = w.t + WOUND_DAYS * TICKS_PER_DAY;
      text += ` Before it goes it turns and swipes once, and ${p.name} is carried home with ${poss(p)} shoulder torn open.`;
    }
  } else if (what === 'hive') {
    text = b.sp ? `In the morning a bee log lies on its side in the grass, split from end to end, the comb torn out and the bees crawling dazed in the dew. ${Cap(C.nm)} has been in the village in the night.`
      : `In the morning the stone is off the top of a bee log and there are claw marks down its side: ${hc} comb is gone. ${Cap(C.nm)} has been at the hives in the night.`;
  } else text = `In the morning the cheese rack by the goat pen is dragged half down and ${plural(cc, 'round is', 'rounds are')} gone. In the mud below it are the prints of ${C.nm}.`;
  if (first) milestone(w, text + tail); else log(w, text, 'bad');
  if (p && p.hurt === w.t + WOUND_DAYS * TICKS_PER_DAY) shaken(w, p, `${C.nm} tore ${poss(p)} shoulder open`);
}

// ---------- the bear pit ----------
// w.bear.pd: the hunters mean to dig one; w.bear.pit = { x, y tile (a BUILD tile, so no field or house goes on it), d hours dug,
// s 0 digging | 1 open, a hurdle over it | 2 staked and covered | 3 a bear in it, nm who began it, at tick begun,
// c bears taken, sk times a bear went round it, ch children who fell in }. w.bear.kl bears taken ever,
// w.bear.skin { nm bear, by, id, y } the last skin, on the floor of the one whose spear finished it.
// On the beast: b.vp the way in tonight runs past the covered pit; b.pit it is down in it.
// a grass tile two or three steps out from the bee logs (or the cheese rack) on the side toward the trees
function pitSite(w) {
  const h0 = w.bees && w.bees.h.length ? w.bees.h[0] : w.cheese && w.cheese.r ? w.cheese.r : null;
  if (!h0) return null;
  let best = null, bs = 1e9;
  for (let y = h0.y - 3; y <= h0.y + 3; y++) for (let x = h0.x - 3; x <= h0.x + 3; x++) {
    if (Math.max(Math.abs(x - h0.x), Math.abs(y - h0.y)) < 2 || x < 2 || y < 2 || x >= MAP - 2 || y >= MAP - 2) continue;
    const i = idx(x, y);
    if (w.tiles[i] !== T.GRASS || (w.wear && w.wear[i] >= PATH_AT) || nearBuild(w, x, y, 1)) continue;
    if (w.goats && w.goats.pen && d2(x, y, w.goats.pen.x, w.goats.pen.y) < 4) continue;
    let fd = 50; // how far to the nearest trees
    for (let yy = y - 5; yy <= y + 5; yy++) for (let xx = x - 5; xx <= x + 5; xx++) if (tile(w, xx, yy) === T.FOREST) fd = Math.min(fd, d2(x, y, xx, yy));
    const sc = fd + hash(x, y, w.seed + 71);
    if (sc < bs && lineOfLand(w, w.fire.x + 0.5, w.fire.y + 0.5, x + 0.5, y + 0.5)) { bs = sc; best = { x, y }; }
  }
  return best;
}
// a spell of digging, for two grown hands at a time, spring to autumn by day
function pitTask(w, p, c) {
  const B = w.bear;
  if (!B || !B.pd || (B.pit && B.pit.s > 0) || c.season > 2 || c.hour < 7 || c.hour > 15) return null;
  const a = ageY(w, p);
  if (a < 16 || a > 50) return null;
  const key = w.res.bp0 == null ? 'bp0' : w.res.bp1 == null ? 'bp1' : null;
  if (!key) return null;
  let P = B.pit;
  if (!P) {
    const s = pitSite(w);
    if (!s) return null;
    P = B.pit = { x: s.x, y: s.y, d: 0, s: 0, nm: p.name, at: w.t, c: 0, sk: 0, ch: 0 };
    setTile(w, idx(s.x, s.y), T.BUILD);
    log(w, `${p.name} paces out a square of turf between the bee logs and the trees, where the prints of the bear came in, and cuts the first sod. A pit is to be dug there, deep enough that a bear cannot climb out.`, 'info');
  }
  const side = key === 'bp1' && tile(w, P.x + 1, P.y) === T.GRASS ? 1 : 0;
  return { k: 'pit', key, x: P.x + side, y: P.y, h: PIT_SPELL };
}
function pitDone(w, p, t, pop) {
  const B = w.bear, P = B && B.pit;
  if (!P || P.s !== 0) return;
  P.d += PIT_SPELL;
  pop('digging', 'wood');
  if (P.d < PIT_DIG) return;
  P.s = B.cur ? 2 : 1; B.pd = 0;
  const first = !w.techs.includes('bearpit');
  if (first) w.techs.push('bearpit');
  const last = B.last && B.last.how === 'gone' ? B.last.nm : null;
  if (first) milestone(w, `${p.name} climbs out of the pit by the bee logs on a notched pole and pulls it up after ${p.sex === 'f' ? 'her' : 'him'}. It is deeper than a man is tall, the sides cut sheer, the spoil carried off into the trees so nothing shows. ` +
    (B.cur ? 'Sharpened stakes go into its floor that same evening, and hazel rods and turf over the top. ' : 'A wattle hurdle is laid over it for now. When the clawed prints come in off the bar again, stakes will go into its floor and turf over the top. ') +
    `${last ? `Let ${last} come for the comb again. ` : ''}${w.name} has a bear pit.`);
}
// the prints are seen: the hurdle comes off, stakes go into the floor, rods and turf over the top
function pitCover(w, p) {
  const P = w.bear && w.bear.pit;
  if (!P || P.s !== 1) return;
  P.s = 2;
  log(w, `By evening the hurdle is off the bear pit. ${p.name} drives sharpened stakes into its floor, and hazel rods and turf go over the top until it looks like the grass around it. The children are told where it is, and told again.`, 'info');
}
// it reaches the covered pit on the way in: through it, or it smells the fresh earth and goes round
function pitStep(w, b, C) {
  const P = w.bear.pit;
  if (rnd(w) < (C.wise ? PIT_WISE : PIT_FALL)) {
    b.pit = 1; b.raid = null; b.tx = null; b.ty = null; b.vp = 0;
    b.x = b.px = P.x + 0.5; b.y = b.py = P.y + 0.5;
    P.s = 3;
    log(w, `In the dead of night there is a crash of rods by the bee logs and a roaring that wakes every house. ${Cap(C.nm)} is in the pit. Nobody goes near it in the dark.`, 'bad');
    return;
  }
  P.sk++;
  if (!C.wise) log(w, `In the morning the prints of ${C.nm} come down from the trees to the edge of the bear pit, stop, and go round it. A clawed hole is torn in the turf at one corner where it smelled the fresh earth.`, 'info');
  C.wise = 1;
}
// dawn: the hunters come to the rim with spears and finish it
function pitKill(w, b, c) {
  const B = w.bear, C = B.cur, P = B.pit;
  const kills = (p) => (p.dd ? (p.dd.b || 0) + (p.dd.d || 0) + (p.dd.w || 0) : 0);
  const able = w.people.filter((p) => !p.dead && !p.sick && !p.hurt && !isLost(w, p) && ageY(w, p) >= 16 && ageY(w, p) <= 55)
    .sort((a, z) => kills(z) - kills(a) || a.id - z.id);
  w.beasts = w.beasts.filter((o) => o !== b);
  B.cur = null;
  P.s = 1; P.c++; B.kl = (B.kl || 0) + 1;
  if (w.bees) for (const h of w.bees.h) if (h.tp != null) h.tp = undefined;
  const p0 = able[0], p1 = able[1];
  const by = p0 ? (p1 ? `${p0.name} and ${p1.name}` : p0.name) : 'the islanders';
  B.last = { nm: C.nm, look: C.look, y: c.year, how: 'pit', by };
  w.food += PIT_MEAT; gl(w, 'm', PIT_MEAT); w.hides = (w.hides || 0) + PIT_HIDES;
  if (p0) { B.skin = { nm: C.nm, by: p0.name, id: p0.id, y: c.year }; deed(w, p0, 'b'); }
  const text = `At first light ${by} stand at the rim of the bear pit with spears, and the whole village behind them. ${Cap(C.nm)} rears up against the stakes, and it is a long time before it lies still. ` +
    `It takes six to haul it out on ropes: ${PIT_MEAT} meat and fat go into the stores, and the great skin is pegged out ${p0 ? `by the door of ${p0.name}` : 'by the hearth'}. ${C.r ? `It came into the village on ${plural(C.r, 'night', 'nights')}; it will not come again.` : 'It never reached the logs.'}`;
  if (B.kl === 1) milestone(w, text + ` The first bear ever taken on ${w.name}.`); else log(w, text, 'good');
}
// while it is covered and a bear is about, a child playing out late may find it first
function pitChild(w, c) {
  const P = w.bear && w.bear.pit;
  if (!P || P.s !== 2 || c.season > 2 || rnd(w) >= PIT_CHILD) return;
  const kids = w.people.filter((p) => !p.dead && !p.sick && !p.hurt && !isLost(w, p) && ageY(w, p) >= 4 && ageY(w, p) < 13);
  if (!kids.length) return;
  const k = kids[ri(w, kids.length)];
  k.hurt = w.t + 4 * TICKS_PER_DAY;
  P.ch++;
  if (w.bear.cur) w.bear.cur.wise = 1; // it heard the screaming from the trees
  log(w, `At dusk ${k.name} runs after the others across the grass by the bee logs and drops through the turf into the bear pit, between the stakes. ${Cap(pron(k))} is pulled out by the arms, screaming, with a torn leg. The cover is mended in the morning, but the bear in the trees heard it all.`, 'bad');
}

// ---------- the wolf-skin cloak ----------
// The one whose spear kills a lone wolf wears its pelt: p.cl = { nm wolf, y year made, by first wearer, n hands it has passed }.
// No wolf singles out the wearer (lone()). At death it passes to the eldest grown child, else the partner, else into the grave.
// w.cloak = { n made, h handed down, g laid in graves }
function cloakMade(w, p, nm, mate) {
  if (!p || p.dead) return;
  const C = w.cloak || (w.cloak = { n: 0, h: 0, g: 0 });
  if (p.cl && mate && !mate.dead && !mate.cl) {
    log(w, `${p.name} already wears a wolf's skin, so ${pron(p)} gives the pelt of ${nm} to ${mate.name}, who was at ${poss(p)} side.`, 'good');
    p = mate;
  } else if (p.cl) { log(w, `${p.name} already wears a wolf's skin, so the pelt of ${nm} is hung on the wall of the house beside the hearth.`, 'info'); return; }
  p.cl = { nm, y: clock(w.t).year, by: p.name, n: 0 };
  C.n++;
  const first = !w.techs.includes('cloak'), He = pron(p)[0].toUpperCase() + pron(p).slice(1);
  if (first) w.techs.push('cloak');
  milestone(w, first
    ? `${p.name} scrapes the pelt of ${nm} clean, rubs it soft with ash and works it for days by the fire, then throws it over ${poss(p)} shoulders, the head hanging down ${poss(p)} back. ${He} wears it everywhere now. The wolves at the treeline smell one of their own on ${p.sex === 'f' ? 'her' : 'him'} and keep away. ${w.name} learns to make a wolf-skin cloak.`
    : `${p.name} works the pelt of ${nm} soft by the fire and wears it over ${poss(p)} shoulders from now on.`);
}
function cloakPass(w, p) {
  const c = p.cl;
  if (!c) return;
  const C = w.cloak || (w.cloak = { n: 0, h: 0, g: 0 });
  let heir = null;
  for (const o of w.people) {
    if (o.dead || o.cl || (o.mother !== p.id && o.father !== p.id) || ageY(w, o) < 14) continue;
    if (!heir || o.born < heir.born) heir = o;
  }
  if (!heir && p.partner != null) { const o = w.people.find((q) => q.id === p.partner && !q.dead && !q.cl); if (o) heir = o; }
  const yrs = clock(w.t).year - c.y;
  if (heir) {
    p.cl = null;
    heir.cl = { nm: c.nm, y: c.y, by: c.by, n: c.n + 1 };
    C.h++;
    const old = yrs >= 2 ? `, ${yrs} years after ${c.by} took it,` : '';
    milestone(w, `${heir.name} takes the wolf-skin cloak of ${c.nm} down from the peg where ${p.name} hung it every night${old} and wears it to the burying ground. ${c.n ? `It has passed through ${c.n + 2} pairs of hands now, and the fur is wearing thin at the shoulders.` : `The teeth of ${c.nm} still hang at the hood.`}`);
  } else {
    C.g++;
    log(w, `There is nobody to take the wolf-skin cloak of ${c.nm}, so ${p.name} is laid in the earth wrapped in it.`, 'info');
  }
}

function edge(w, b) {
  const { x: fx, y: fy } = w.fire;
  let best = null, bs = 1e9;
  for (let k = 0; k < 24; k++) {
    const x = fx + ri(w, 33) - 16, y = fy + ri(w, 33) - 16;
    if (tile(w, x, y) !== T.FOREST) continue;
    const dd = d2(x, y, fx, fy);
    if (dd < WOLF_SAFE) continue;
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => { const t = tile(w, x + a, y + c); return t === T.GRASS || t === T.FIELD || t === T.SAND; })) continue;
    const sc = dd + hash(x, y, b.id) * 60;
    if (sc < bs && lineOfLand(w, b.x, b.y, x + 0.5, y + 0.5)) { bs = sc; best = { x, y }; }
  }
  const home = w.fauna.den || { x: Math.floor(b.x), y: Math.floor(b.y) };
  b.tx = best ? best.x : home.x; b.ty = best ? best.y : home.y;
  b.h = 2 + ri(w, 4);
}

function boar(w, b, active) {
  const F = w.fauna, home = F.lair || { x: Math.floor(b.x), y: Math.floor(b.y) };
  if (!active) {
    b.f = null; b.tx = null;
    if (b.out && moveBeast(b, home.x + 0.5, home.y + 0.5, BOAR_SPEED)) b.out = 0;
    return;
  }
  if (!b.out) { b.out = 1; b.x = b.px = home.x + 0.5; b.y = b.py = home.y + 0.5; b.tx = null; }
  if (b.tx == null) {
    const f = pickCrop(w, b);
    if (f) { b.tx = f.x; b.ty = f.y; b.f = f.id; b.h = 3; }
    else { b.tx = home.x; b.ty = home.y; b.f = null; }
  }
  const off = (b.id % 3) * 0.25 - 0.25;
  if (!moveBeast(b, b.tx + 0.5 + off, b.ty + 0.5 - off, BOAR_SPEED) || b.f == null) return;
  if (--b.h > 0) return;
  const f = w.fields.find((o) => o.id === b.f);
  if (f && f.fence && (f.stage === 'planted' || f.stage === 'ripe')) {
    f.fence = undefined; F.broke = (F.broke || 0) + 1;
    if (!w.hedge && w.techs.includes('fencing')) F.br = (F.br || 0) + 1;
  } else if (f && hedged(w, f) && (f.stage === 'planted' || f.stage === 'ripe')) {
    F.gap = (F.gap || 0) + 1; // the thorn springs back behind it
    if (f.gp != null) { w.hedge.gn = (w.hedge.gn || 0) + 1; w.hedge.gb = (w.hedge.gb || 0) + 1; w.hedge.gy = (w.hedge.gy || 0) + 1; } // through a hole at the foot
  }
  if (f && f.stage === 'planted') { f.growth = Math.max(0, Math.round((f.growth - 0.3) * 10000) / 10000); f.root = 1; F.hit++; }
  else if (f && f.stage === 'ripe') { f.lost = Math.min(0.8, Math.round(((f.lost || 0) + 0.4) * 100) / 100); f.root = 1; F.hit++; }
  b.f = null; b.tx = home.x; b.ty = home.y;
}

// deer graze the meadow by day, a few steps at a time, and bound off when anyone grown comes close
function deer(w, b, active) {
  const F = w.fauna, bed = F.bed || F.mead || { x: Math.floor(b.x), y: Math.floor(b.y) };
  if (!active) {
    b.tx = null; b.run = 0;
    if (b.out && moveBeast(b, bed.x + 0.5, bed.y + 0.5, DEER_FLEE)) b.out = 0;
    return;
  }
  if (!b.out) { b.out = 1; b.x = b.px = bed.x + 0.5; b.y = b.py = bed.y + 0.5; b.tx = null; b.run = 0; }
  let near = null, nd = DEER_SHY;
  const grown = w.t - 14 * TICKS_PER_YEAR;
  for (const p of w.people) {
    if (p.dead || p.asleep || p.born > grown) continue;
    const dd = d2(p.x, p.y, b.x, b.y);
    if (dd < nd) { nd = dd; near = p; }
  }
  if (near) {
    const dx = b.x - near.x, dy = b.y - near.y, dd = Math.sqrt(dx * dx + dy * dy) || 1;
    let tx = Math.floor(b.x + (dx / dd) * 6), ty = Math.floor(b.y + (dy / dd) * 6);
    const tt = tile(w, tx, ty);
    if (tt === T.WATER || tt === T.BUILD || !lineOfLand(w, b.x, b.y, tx + 0.5, ty + 0.5)) { tx = bed.x; ty = bed.y; }
    b.tx = tx; b.ty = ty; b.h = 1; b.run = 1;
  }
  if (b.tx == null) {
    const m = F.mead || bed;
    b.tx = m.x; b.ty = m.y;
    for (let k = 0; k < 6; k++) {
      const x = m.x + ri(w, 9) - 4, y = m.y + ri(w, 9) - 4;
      if (tile(w, x, y) === T.GRASS && lineOfLand(w, b.x, b.y, x + 0.5, y + 0.5)) { b.tx = x; b.ty = y; break; }
    }
    b.h = 2 + ri(w, 3);
  }
  const off = (b.id % 3) * 0.3 - 0.3;
  const far = d2(b.x, b.y, b.tx + 0.5, b.ty + 0.5) > 16; // out from the trees at a walk, then a step at a time
  if (!moveBeast(b, b.tx + 0.5 + off, b.ty + 0.5 - off, b.run ? DEER_FLEE : far ? SPEED : DEER_SPEED)) return;
  b.run = 0;
  if (--b.h <= 0) b.tx = null;
}

// standing grain beside the trees, where a boar can slip out of cover
function byWoods(w, f) {
  for (let yy = f.y - 2; yy <= f.y + 2; yy++) for (let xx = f.x - 2; xx <= f.x + 2; xx++) if (tile(w, xx, yy) === T.FOREST) return true;
  return false;
}
function pickCrop(w, b) {
  const near = [];
  for (const f of w.fields) if ((f.stage === 'planted' || f.stage === 'ripe') && byWoods(w, f)) near.push(f);
  for (let k = 0; k < 6 && near.length; k++) {
    const f = near[ri(w, near.length)];
    if (!lineOfLand(w, b.x, b.y, f.x + 0.5, f.y + 0.5)) continue;
    if (hedged(w, f) && rnd(w) < (f.gp != null ? HEDGE_GAP_HOLD : HEDGE_HOLD)) { w.fauna.turned = 1; w.hedge.k++; w.hedge.th = 1; return null; } // a wall of thorn (or what is left of one)
    if (f.fence && rnd(w) < FENCE_HOLD) { w.fauna.turned = 1; return null; } // the wattle holds: the boar gives up for the night
    return f;
  }
  return null;
}

// ---------- footpaths ----------
// Feet wear the grass on every tile they cross (sampled along the hour's walk); paths are only ever
// counted, never laid, so they run wherever the work actually is: the shore, the fields, the woodlot.
function tread(w, x0, y0, x1, y1) {
  const W = w.wear, dx = x1 - x0, dy = y1 - y0;
  const n = Math.ceil(Math.abs(dx) + Math.abs(dy));
  let last = -1;
  for (let k = 1; k <= n; k++) {
    const x = Math.floor(x0 + (dx * k) / n), y = Math.floor(y0 + (dy * k) / n);
    if (!inMap(x, y)) continue;
    const i = idx(x, y);
    if (i === last) continue;
    last = i;
    if (w.tiles[i] === T.GRASS && W[i] < WEAR_MAX) W[i]++;
  }
}
// a villager's walk for the hour: quicker where the ground is trodden bare
function walk(w, p, tx, ty) {
  const W = w.wear;
  if (!W) return moveToward(p, tx, ty);
  const x0 = p.x, y0 = p.y, cx = Math.floor(x0), cy = Math.floor(y0);
  const on = inMap(cx, cy) && W[idx(cx, cy)] >= PATH_AT;
  const done = moveToward(p, tx, ty, on ? PATH_SPEED : w.wx && w.wx.k === 'fog' ? FOG_SPEED : SPEED);
  if (p.x !== x0 || p.y !== y0) tread(w, x0, y0, p.x, p.y);
  return done;
}
// once a day the grass creeps back over the ground nobody crossed
function paths(w, c) {
  const W = w.wear, heal = WEAR_HEAL[c.season];
  let n = 0, far = -1, fd = -1;
  for (let i = 0; i < W.length; i++) {
    if (!W[i]) continue;
    if (w.tiles[i] !== T.GRASS) { W[i] = 0; continue; } // ploughed, built on or overgrown: the old track is gone
    if (heal) W[i] -= heal;
    if (W[i] >= PATH_AT) {
      n++;
      const x = i % MAP, y = (i - x) / MAP, dd = d2(x, y, w.fire.x, w.fire.y);
      if (dd > fd) { fd = dd; far = i; }
    }
  }
  w.paths = n;
  if (n >= 12 && fd >= 49 && !w.techs.includes('paths')) { // a track that leads somewhere, not just the yard by the fire
    w.techs.push('paths');
    const x = far % MAP, y = (far - x) / MAP;
    let to = 'the fields';
    for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) {
      const t = tile(w, xx, yy);
      if (t === T.SAND) to = 'the beach';
      else if (t === T.FOREST && to !== 'the beach') to = 'the woods';
    }
    const who = elder(w);
    milestone(w, `The grass between the hearth and ${to} is trodden down to bare earth. Nobody laid it out; the feet of ${w.name} did.` +
      (who ? ` ${who.name} notices the walk is quicker on it, and the others follow the track.` : ' The walk is quicker along it.'));
  }
}

// ---------- midsummer ----------
// Once a year, on the longest day, the village stops work early and gathers at a great bonfire:
// a feast from the stores, a ring dance until late, and single folk pair off in the firelight.
function learnMidsummer(w) {
  if (w.techs.includes('midsummer')) return;
  w.techs.push('midsummer');
  w.fest = w.fest || { y: 0, on: -1, n: 0, k: 0 };
  const who = elder(w);
  milestone(w, who
    ? `${who.name} says the longest day should not pass like any other. On midsummer evening the work will stop, the fire will be built high, and all of ${w.name} will dance around it.`
    : `The islanders agree that the longest day should be kept with a great fire and a dance.`);
}
// at the day's reckoning: is today the day? Rain puts it off a few days, a storm until it blows over
function festDay(w, c) {
  if (!w.techs.includes('midsummer')) {
    if (c.doy >= FEST_DAY && c.doy <= FEST_LAST && w.people.length >= FEST_LEARN && w.techs.includes('farming')) learnMidsummer(w);
    else return;
  }
  const F = w.fest;
  if (F.y >= c.year || c.doy < FEST_DAY || c.doy > FEST_LAST || w.people.length < 2) return;
  const wait = c.doy - FEST_DAY, wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'storm' || (wx === 'rain' && wait < 4)) {
    if (wait === 0) log(w, wx === 'storm' ? 'A storm on midsummer day. The bonfire must wait.' : 'Rain on midsummer day. The bonfire is put off until the sky clears.', 'info');
    return;
  }
  F.y = c.year; F.on = c.day; F.wait = wait;
}
// a place in the ring: twelve close round the fire, then wider rings of twenty-four
function festSpot(w) {
  const F = w.fest, n = F.k++;
  let ring = 0, j = n;
  if (j >= 12) { j -= 12; ring = 1 + Math.floor(j / 24); j %= 24; }
  const r = 2.5 + Math.min(ring, 5), [ux, uy] = RING[ring === 0 ? j * 2 : (j + ring) % 24];
  return { k: 'fest', x: Math.round((w.fire.x + ux * r) * 1000) / 1000, y: Math.round((w.fire.y + uy * r) * 1000) / 1000, h: 99, r: ring };
}
// ---------- the midsummer race ----------
// Before the feast the young run out from the bonfire to a hazel stake and back (w.fest.race for the day:
// d day, sx/sy start line, ex/ey stake, lx/ly lane step, rs [[id, share of the course run by 18:00]], win id, nm;
// w.fest.rn races run, w.fest.rl last winner {nm, y, a}). The positions are set by the hour, not walked.
const raceOn = (w, c) => !!(w.fest && w.fest.race && w.fest.race.d === c.day && c.hour >= RACE_FROM && c.hour < FEST_TO);
export const raceNow = (w, c) => !!(raceOn(w, c) && c.hour < RACE_FROM + 3);
const racer = (w, p, a) => !p.dead && !p.sick && !p.hurt && !p.cg && a >= RACE_MIN && a <= RACE_MAX && !(w.horn && w.horn.hid === p.id);
// the longest clear run of grass from the fire, in one of eight directions (no water, no buildings, no woods)
function raceCourse(w) {
  let best = null, bs = -1;
  for (const L of RACE_LEN) {
    for (let k = 0; k < 24; k += 3) {
      const [vx, vy] = RING[k];
      let sc = 0, ok = true;
      for (let q = 2; q <= L * 2 && ok; q++) {
        const x = Math.floor(w.fire.x + 0.5 + vx * q / 2), y = Math.floor(w.fire.y + 0.5 + vy * q / 2);
        const t = inMap(x, y) ? w.tiles[idx(x, y)] : T.WATER;
        if (t === T.WATER || t === T.BUILD || t === T.FOREST) ok = false;
        else sc += t === T.GRASS ? 2 : t === T.SAND ? 1 : 0;
      }
      if (ok && sc > bs) { bs = sc; best = { L, vx, vy }; }
    }
    if (best) return best;
  }
  return null;
}
function raceStart(w, c, fx) {
  const F = w.fest;
  const able = w.people.filter((p) => racer(w, p, ageY(w, p)));
  if (able.length < 3 || (!w.techs.includes('race') && !able.some((p) => ageY(w, p) < 16))) return; // the children start it
  const co = raceCourse(w);
  if (!co) return;
  const keen = (p) => Math.abs(ageY(w, p) - 17);
  const run = able.length > RACE_N ? able.slice().sort((a, b) => keen(a) - keen(b) || a.id - b.id).slice(0, RACE_N) : able;
  const sp = run.map((p) => {
    const a = ageY(w, p);
    const base = a < 12 ? 5 : a < 14 ? 6.5 : a < 16 ? 7.5 : a < 25 ? 8.5 : 7.5;
    const legs = (((p.id * 2654435761) >>> 0) % 3) * 0.6; // some are just born quick
    return [p.id, base + legs + rnd(w) * 4];
  });
  const top = Math.max(...sp.map((q) => q[1]));
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const fx0 = w.fire.x + 0.5, fy0 = w.fire.y + 0.5;
  F.race = {
    d: c.day, sx: r3(fx0 + co.vx * 1.6), sy: r3(fy0 + co.vy * 1.6), ex: r3(fx0 + co.vx * co.L), ey: r3(fy0 + co.vy * co.L),
    lx: r3(-co.vy * 0.45), ly: r3(co.vx * 0.45),
    rs: sp.map(([id, s]) => [id, r3(Math.max(0.55, s / top))]), win: null, nm: null,
  };
  if (fx) fx.push({ x: fx0, y: fy0 - 2, text: 'the race', color: 'food' });
}
// where a runner is at the end of hour h: lined up, out toward the stake, then back toward the fire
function racePos(R, i, h) {
  const r = R.rs[i][1], u = h <= RACE_FROM ? 0 : h === RACE_FROM + 1 ? r : Math.min(2, r * 2);
  const lane = i - (R.rs.length - 1) / 2;
  const f = u <= 1 ? u : 2 - u;
  return [Math.round((R.sx + (R.ex - R.sx) * f + R.lx * lane) * 1000) / 1000, Math.round((R.sy + (R.ey - R.sy) * f + R.ly * lane) * 1000) / 1000];
}
function raceEnd(w, c) {
  const F = w.fest, R = F.race;
  let best = null;
  for (const [id, r] of R.rs) { const p = aliveId(w, id); if (p && (!best || r > best[1])) best = [p, r]; }
  if (!best) return;
  const p = best[0], a = Math.floor(ageY(w, p)), first = !w.techs.includes('race');
  R.win = p.id; R.nm = p.name;
  F.rn = (F.rn || 0) + 1; F.rl = { nm: p.name, y: c.year, a };
  const big = R.rs.filter(([id]) => { const q = aliveId(w, id); return q && ageY(w, q) >= 16; }).length;
  const n = R.rs.length;
  if (first) {
    w.techs.push('race');
    const who = elder(w);
    milestone(w, `All summer the children of ${w.name} have been racing each other down to the beach and back. On midsummer evening ${who ? who.name : 'the eldest'} drives a hazel stake into the grass out past the bonfire and says that whoever slaps it and is back at the fire first will wear the oak wreath. ${n} line up, the whole village shouts, and ${p.name}, ${a}, comes in first. From now on the young run at every midsummer.`);
  } else if (a < 14 && big >= 2) log(w, `Midsummer race: ${p.name}, only ${a}, leaves ${big} grown runners behind at the stake and wears the oak wreath. The old ones shake their heads and laugh.`, 'good');
  else log(w, `Midsummer race: ${n} run out to the stake and back, and ${p.name} wears the oak wreath.`, 'good');
  deed(w, p, 'r');
}
function raceWed(w, F) {
  const p = F.race && F.race.win != null ? aliveId(w, F.race.win) : null;
  if (!p || p.partner != null || ageY(w, p) < 17 || rnd(w) >= RACE_PAIR) return;
  const f = p.sex === 'f' ? p : w.people.find((o) => !o.dead && o.sex === 'f' && o.partner == null && ageY(w, o) >= 17 && matches(w, o, p));
  const m = p.sex === 'f' ? mate(w, p) : p;
  if (!f || !m) return;
  f.partner = m.id; m.partner = f.id; f.wants = true;
  F.pairs.push(`${f.name} and ${m.name}`);
  log(w, `${p.name}, still in the oak wreath, is pledged to ${p === f ? m.name : f.name} in the firelight.`, 'love');
}
function midsummer(w, c, fx) {
  const F = w.fest, h = c.hour, pop = w.people.length;
  if (h === RACE_FROM) raceStart(w, c, fx);
  else if (h === RACE_FROM + 3 && F.race && F.race.d === c.day) raceEnd(w, c);
  if (h === ISLE_SAIL) boatComes(w, c); // on the far isle they know the day, and the smoke of the fire-building
  if (h === FEST_FROM) {
    F.k = 0; F.pairs = [];
    F.mead = meadPoured(w, pop);
    F.ale = alePoured(w, pop, ALE_FEST);
    F.wood = Math.min(FEST_WOOD, Math.floor(fuelOf(w) / 4));
    burnFuel(w, F.wood);
    if (fx) fx.push({ x: w.fire.x + 0.5, y: w.fire.y - 1, text: 'midsummer', color: 'food' });
  } else if (h === 19) { // after the plain supper, a feast from what the stores can spare
    F.feast = Math.max(0, Math.min(pop * FEST_FEAST, Math.floor(w.food - pop * 60)));
    w.food = Math.round((w.food - F.feast) * 100) / 100; gl(w, 'x', F.feast);
    if (F.feast >= pop) for (const p of w.people) p.hunger = 0;
  } else if (h === 21) { // late in the dance, the unpaired find each other
    if (w.quarrel && w.quarrel.cur) quarrelMend(w, c, 'fest', !!F.mead); // a feud ended first, so its houses can dance together
    if (F.race && F.race.d === c.day) raceWed(w, F); // the wreath first
    for (const f of w.people) {
      if (f.dead || f.sex !== 'f' || f.partner != null || ageY(w, f) < 17 || rnd(w) >= (F.mead ? MEAD_PAIR : FEST_PAIR)) continue;
      const m = mate(w, f);
      if (!m) continue;
      f.partner = m.id; m.partner = f.id; f.wants = true;
      F.pairs.push(`${f.name} and ${m.name}`);
    }
    if (w.isle && w.isle.boat) isleWed(w);
    if (w.isle && w.isle.boat && w.quarrel && w.quarrel.cur) loveBoat(w);
  } else if (h === 22) {
    F.n = (F.n || 0) + 1;
    const feast = F.feast >= pop ? ' and feast on the best of the stores' : F.feast > 0 ? ' and share what the stores can spare' : ' on empty stomachs';
    const fire = F.wood >= 6 ? 'a towering bonfire' : F.wood > 0 ? 'a small bonfire' : 'the hearth, with no wood to spare for more';
    let text = `${F.wait ? `After ${plural(F.wait, 'day', 'days')} of waiting for the sky to clear, midsummer` : 'Midsummer'} on ${w.name}: ${pop} ${pop === 1 ? 'soul dances' : 'people dance'} around ${fire}${feast}${F.mead && F.ale ? ', and the mead and the ale go round' : F.mead ? ', and the mead goes round' : F.ale ? ', and the ale jugs go round' : ''}.`;
    if (F.mead && w.bees.m === 1) {
      const by = w.people.find((q) => q.name === w.bees.nm) || elder(w);
      milestone(w, `Last summer's honey has stood all year in ${w.pot ? 'a sealed jar' : 'a covered tub'} with water from the spring, and it has turned. ${by ? by.name : 'Somebody'} lifts the lid at midsummer and the smell fills the hearth: sweet, sharp and strong. A bowl goes from hand to hand round the bonfire, and the dancing gets louder and later than it has ever been. ${w.name} has mead.`);
    }
    const P = F.pairs;
    if (P.length === 1) text += ` ${P[0]} are pledged in the firelight.`;
    else if (P.length > 1) text += ` ${P.length} couples are pledged in the firelight: ${P.slice(0, 3).join(', ')}${P.length > 3 ? ' and more' : ''}.`;
    if (w.isle && w.isle.boat) text += isleFeast(w);
    if (F.n === 1) milestone(w, `${text} The first midsummer fire on ${w.name} burns until nearly midnight.`);
    else if (F.n % 25 === 0) milestone(w, `${text} It is the ${F.n}th midsummer kept on ${w.name}.`);
    else log(w, text, P.length ? 'love' : 'good');
    F.pairs = F.feast = F.wood = F.wait = F.mead = F.ale = undefined; // not delete: keeps w.fest quick to read every hour
  }
}

// ---------- the street and the hall ----------
// Once the houses fill the ground round the hearth and the market has brought every house to the green, the
// eldest paces out a straight street from the fire across open ground. Two islanders cut it a stretch at a time
// (turf off, trees down, the earth beaten flat), and from then on new houses go up in rows along both sides of it.
// Beside its first stretch a long hall is raised, two tiles wide, where the island keeps the longest night out of
// the weather and quarrels are brought for the peace cup. When every plot along it is taken, it is run on.
// w.street: { x0, y0 first tile, dx, dy which way it runs, len staked out, n laid, hx, hy the hall's west tile,
//   hp timber dragged to the hall, hb work done on it, nm who paced it, at tick, ext times run on,
//   nt longest nights kept in the hall, nc quarrels ended there }
const STREET_MIN = 6;        // tiles of clear ground in a line before a street is worth staking out
const STREET_MAX = 10;       // tiles staked out at first
const STREET_RUN = 6;        // tiles more each time it is run on
const STREET_CAP = 26;       // longest it ever gets
const STREET_HOUSES = 10;    // houses standing before anyone thinks of it
const STREET_ODDS = 0.04;    // daily chance on a fair spring or summer day after that
const HALL_COST = 45;        // timber in the posts, beams and rafters
export const HALL_WORK = 30; // sessions of work to raise it (a month or so of one pair of hands)
const HALL_WOOD = 0.5;       // x the timber burnt on the longest night: one long fire under a roof
const buildable = (w, x, y) => {
  const t = tile(w, x, y);
  return (t === T.GRASS || (t === T.FOREST && !isStool(w, idx(x, y)))) && !(w.spring && w.spring.x === x && w.spring.y === y);
};
export const hallBuilt = (w) => !!(w.street && w.street.hb >= HALL_WORK);
export const streetTile = (S, k) => ({ x: S.x0 + S.dx * k, y: S.y0 + S.dy * k });
// is (x, y) staked out for the street but not laid yet? Nothing else is put there
function onStreet(w, x, y) {
  const S = w.street;
  if (!S) return false;
  const k = S.dx ? (x - S.x0) * S.dx : (y - S.y0) * S.dy;
  return k >= S.n && k < S.len && (S.dx ? y === S.y0 : x === S.x0);
}
// the two tiles of the hall beside street tile k on one side, west tile first
function hallAt(S, k, side) {
  const t = streetTile(S, k), qx = -S.dy * side, qy = S.dx * side;
  const a = { x: t.x + qx, y: t.y + qy };
  const b = S.dx === 0 ? { x: a.x + qx, y: a.y } : { x: a.x + S.dx, y: a.y };
  return a.x <= b.x ? [a, b] : [b, a];
}
const inStreetBounds = (x, y) => x >= 2 && y >= 2 && x <= MAP - 3 && y <= MAP - 3;
function streetPlan(w) {
  const fx = w.fire.x, fy = w.fire.y;
  let best = null;
  for (const [dx, dy] of DIRS4) {
    const qx = -dy, qy = dx;
    for (const off of [0, 1, -1, 2, -2]) for (let s = 2; s <= 6; s++) {
      // it starts at the edge of the hearth ground or straight after whatever stands in the way, never leaving a gap
      if (s > 2 && buildable(w, fx + dx * (s - 1) + qx * off, fy + dy * (s - 1) + qy * off)) continue;
      const S = { x0: fx + dx * s + qx * off, y0: fy + dy * s + qy * off, dx, dy, len: 0 };
      let len = 0, plots = 0, trees = 0;
      while (len < STREET_MAX) {
        const { x, y } = streetTile(S, len);
        if (!inStreetBounds(x, y) || !buildable(w, x, y)) break;
        if (len % 2 === 0) for (const side of [1, -1]) { const px = x + qx * side, py = y + qy * side; if (buildable(w, px, py) && !nearBuild(w, px, py, 1)) plots++; }
        if (tile(w, x, y) === T.FOREST) trees++;
        len++;
      }
      if (len < STREET_MIN) continue;
      const sc = plots * 2 + len - s * 1.5 - Math.abs(off) * 2 - trees * 0.3 + hash(dx + 2 * dy + 5, off * 7 + s, w.seed + 307);
      if (best && sc <= best.sc) continue;
      if (!lineOfLand(w, fx + 0.5, fy + 0.5, S.x0 + 0.5, S.y0 + 0.5)) continue;
      S.len = len;
      let hall = null;
      for (let k = 0; k < 4 && !hall; k++) for (const side of [1, -1]) {
        const [a, b] = hallAt(S, k, side);
        if (buildable(w, a.x, a.y) && buildable(w, b.x, b.y) && !nearBuild(w, a.x, a.y, 1) && !nearBuild(w, b.x, b.y, 1)) { hall = a; break; }
      }
      if (hall) best = { x0: S.x0, y0: S.y0, dx, dy, len, hx: hall.x, hy: hall.y, sc, trees };
    }
  }
  return best;
}
// the next plot in the rows: beside the street nearest the fire first, a door every other step
function streetPlot(w) {
  const S = w.street;
  if (!S) return null;
  const qx = -S.dy, qy = S.dx;
  for (let k = 0; k < S.len; k++) {
    const t = streetTile(S, k);
    for (const side of (k & 1 ? [-1, 1] : [1, -1])) {
      const x = t.x + qx * side, y = t.y + qy * side;
      if (inStreetBounds(x, y) && buildable(w, x, y) && !nearBuild(w, x, y, 1)) return { x, y };
    }
  }
  return null;
}
function learnStreet(w) {
  const P = streetPlan(w);
  if (!P) return;
  const who = elder(w);
  w.street = { x0: P.x0, y0: P.y0, dx: P.dx, dy: P.dy, len: P.len, n: 0, hx: P.hx, hy: P.hy, hp: 0, hb: 0, nm: who ? who.name : null, at: w.t, ext: 0, nt: 0, nc: 0, wk: null, nw: 0, wl: null };
  for (const x of [P.hx, P.hx + 1]) { const i = idx(x, P.hy); logsIn(w, w.wood[i]); w.wood[i] = 0; setTile(w, i, T.BUILD); }
  w.techs.push('street');
  let houses = 0;
  for (const b of w.buildings) if (b.kind === 'house') houses++;
  const end = streetTile(P, P.len - 1), side = sideOf(w, end.x, end.y), nm = who ? who.name : 'The eldest';
  milestone(w, `${nm} walks out from the hearth with an armful of stakes. ${houses} houses stand close about the fire now, and the next would have to go in among the fields or the trees. ` +
    `${who ? Cap(pron(who)) : 'They'} paces a straight line out to the ${side} ${P.trees * 2 > P.len ? 'into the trees' : P.trees ? 'across the open ground and in among the first trees' : 'across the open ground'}, ${P.len} long strides, and drives a stake in at the far end: the turf is to come off between, and new houses will go up in rows along both sides, a door every other step. ` +
    `Beside the first stretch ${who ? pron(who) : 'they'} marks out a long hall, where the whole island can sit out of the wind on the longest night. ${w.name} lays out a street.`);
}
function streetDay(w, c) {
  const S = w.street, wx = w.wx ? w.wx.k : 'clear';
  if (!S) {
    if (!w.mkt || !w.mkt.n || c.season > 1 || wx === 'storm' || wx === 'snow' || wx === 'fog' || w.timber < HOUSE_COST * 2) return;
    let houses = 0;
    for (const b of w.buildings) if (b.kind === 'house') houses++;
    if (houses >= STREET_HOUSES && rnd(w) < STREET_ODDS) learnStreet(w);
    return;
  }
  if (!S.hp && S.n >= 2 && w.timber >= HALL_COST + HOUSE_COST) {
    w.timber = Math.round((w.timber - HALL_COST) * 100) / 100;
    S.hp = 1;
    log(w, 'Oak trunks are rolled down the street on logs to the hall plot, and holes are dug for the posts.', 'info');
  }
  // every plot along it taken and somebody still needs a roof: the stake at the end is moved on
  if (S.n >= S.len && S.len < STREET_CAP && c.season < 3 && needHouse(w) && !streetPlot(w)) {
    let more = 0;
    while (more < STREET_RUN && S.len + more < STREET_CAP) {
      const t = streetTile(S, S.len + more);
      if (!inStreetBounds(t.x, t.y) || !buildable(w, t.x, t.y)) break;
      more++;
    }
    if (more >= 2) {
      S.len += more; S.ext++;
      log(w, `Every plot along the street has a house on it. The stake at the end is pulled up and driven in again ${more} strides further on.`, 'info');
    }
  }
}
// two grown hands by day outside winter: one cuts the street on, the other works on the hall once its timber is in
function streetTask(w, p, c) {
  const S = w.street;
  if (!S || c.season === 3 || c.hour < 8 || c.hour > 15) return null;
  const road = S.n < S.len, hall = S.hp && S.hb < HALL_WORK;
  if (!road && !hall) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'storm' || wx === 'snow' || wx === 'fog') return null;
  const a = ageY(w, p);
  if (a < 15 || a > 55) return null;
  if (road && w.res.sr0 == null) { const t = streetTile(S, S.n); return { k: 'street', key: 'sr0', x: t.x, y: t.y, h: 4 }; }
  if (w.res.sr1 != null) return null;
  if (hall) return { k: 'hall', key: 'sr1', x: S.hx + (p.id & 1), y: S.hy, h: 4 };
  const t = streetTile(S, Math.min(S.len - 1, S.n + 1));
  return { k: 'street', key: 'sr1', x: t.x, y: t.y, h: 4 };
}
function streetDone(w, p, t, pop) {
  const S = w.street;
  if (!S || S.n >= S.len) return;
  const { x, y } = streetTile(S, S.n), i = idx(x, y);
  if (!buildable(w, x, y)) { S.len = S.n; return; } // something has been put in the way since: the street stops short of it
  logsIn(w, w.wood[i]); w.wood[i] = 0;
  setTile(w, i, T.ROAD);
  S.n++;
  pop('+street', 'wood');
  if (S.n === S.len && !S.ext) log(w, `${p.name} beats down the last stretch of the street and stands at the stake looking back at the fire. It runs straight from the hearth for ${S.len} strides, edged with stones from the beach.`, 'good');
}
function hallDone(w, p, t, pop) {
  const S = w.street;
  if (!S || !S.hp || S.hb >= HALL_WORK) return;
  S.hb++;
  pop(S.hb * 2 > HALL_WORK ? '+thatch' : '+post', 'wood');
  if (S.hb === HALL_WORK) milestone(w, `${p.name} pegs the last bundle of thatch onto the ridge of the long hall beside the street, and climbs down to look at it. It is twice the length of any house, with a door onto the street, a smoke hole at the top and a hearth-trench down the middle for one long fire. ` +
    `There is room for all of ${w.name} under its roof at once. From now on the longest night is kept in the hall, out of the wind and the snow, and quarrels are brought to its fire. ${w.name} has a meeting hall.`);
}
export function streetSummary(w) {
  const S = w.street, qx = -S.dy, qy = S.dx, on = new Set();
  for (let k = 0; k < S.len; k++) { const t = streetTile(S, k); for (const s of [1, -1]) on.add(idx(t.x + qx * s, t.y + qy * s)); }
  let houses = 0;
  for (const b of w.buildings) if (b.kind === 'house' && on.has(idx(b.x, b.y))) houses++;
  const c = clock(w.t);
  return {
    len: S.len, n: S.n, houses, nm: S.nm, ext: S.ext, hall: hallBuilt(w), hp: !!S.hp, work: Math.round((S.hb / HALL_WORK) * 100),
    building: w.people.filter((p) => !p.dead && p.task && (p.task.k === 'street' || p.task.k === 'hall')).length,
    nt: S.nt, nc: S.nc, inHall: hallBuilt(w) && taleNow(w, c) ? w.people.filter((p) => !p.dead && p.task && p.task.k === 'tale').length : 0,
    nw: S.nw || 0, wake: wakeNow(w, c) ? { nm: S.wk.dead.map((o) => o.nm), n: w.people.filter((p) => !p.dead && p.task && p.task.k === 'wake').length } : null,
    wl: S.wl || null,
    bed: benchTonight(w, c) ? w.bench.ids.length : 0, bn: w.bench ? w.bench.n : 0,
  };
}

// ---------- bitter nights in the hall ----------
// Once the hall stands and the cold has taken one of the frail, on the evening of a bitter winter day the small children
// (with the mothers of babes in arms) and the old are brought along the street to sleep on the benches by one long fire,
// banked high till morning. One big fire under one roof keeps the cold off better than a dozen small hearths. The sick,
// the whooping and the little ones lodged out of a fever house stay where they are, so nothing is carried in among them.
// w.bench: { nm who thought of it, at tick, n nights ever, k sleeper-nights ever, y nights in year yr, yk sleeper-nights
//   in year yr, yr, d day of the last bench night (-1), ids who slept in the hall that night, sp nights in the spell so far }
const BENCH_WOOD = 3;        // firewood on the long fire for a night, banked up till dawn
const BENCH_BEDS = 30;       // places along the benches
const BENCH_GUARD = 0.35;    // in the hall the cold reaches the frail this much
const BENCH_OLD = 60;        // the old who are brought in
const BENCH_FROM = 20;       // the evening hour it is decided
const benchShape = (o) => ({ nm: null, at: 0, n: 0, k: 0, y: 0, yk: 0, yr: 0, d: -1, ids: [], sp: 0, ...o });
// is tonight (or the night just ending) a bench night?
export const benchTonight = (w, c) => !!(w.bench && w.bench.ids.length && (w.bench.d === c.day ? c.hour >= BENCH_FROM : w.bench.d === c.day - 1 && c.hour < 12));
// where p sleeps tonight if p is on the benches, else null
function benchBed(w, p, c) {
  if (!benchTonight(w, c)) return null;
  const k = w.bench.ids.indexOf(p.id);
  if (k < 0) return null;
  const S = w.street;
  return { x: S.hx + (k & 1), y: S.hy };
}
// the last of the frail the cold has taken, from the graves and the roll
function coldLost(w) {
  let g0 = null;
  for (const L of [w.graves || [], w.roll || []]) for (const g of L) if (g.why === 'died of the cold' && (!g0 || g.d > g0.d)) g0 = g;
  return g0;
}
function benchHour(w, c) {
  if (c.season !== 3 || !w.wx || w.wx.k !== 'cold' || !hallBuilt(w) || fuelOf(w) < BENCH_WOOD) return;
  let first = false, lost = null;
  if (!w.bench) {
    lost = coldLost(w);
    if (!lost) return; // nobody has died of the cold yet: every house keeps its own
    const H = w.heal && aliveId(w, w.heal.id), who = H || elder(w);
    if (!who) return;
    w.bench = benchShape({ nm: who.name, at: w.t });
    first = true;
  }
  const B = w.bench, cand = [];
  const keeper = (p) => (w.horn && w.horn.hid === p.id) || (w.watch && w.watch.hid === p.id);
  for (const p of w.people) {
    if (p.dead || p.sick || p.cg || p.lh != null || p.home == null || keeper(p)) continue;
    const a = ageY(w, p);
    if (a < 6 || a >= BENCH_OLD) cand.push([a < 6 ? a : 200 - a, p.id, p, a]);
  }
  if (!cand.length) return;
  cand.sort((u, v) => u[0] - v[0] || u[1] - v[1]); // the smallest first, then the oldest
  const ids = [];
  let kids = 0, old = 0, mums = 0;
  for (const [, id, p, a] of cand) {
    if (ids.length >= BENCH_BEDS) break;
    if (ids.includes(id)) continue;
    ids.push(id);
    if (a < 6) kids++; else old++;
    if (a < 2 && p.mother != null && ids.length < BENCH_BEDS && !ids.includes(p.mother)) { // a babe in arms comes in with its mother
      const m = aliveId(w, p.mother);
      if (m && !m.sick && m.home === p.home && !keeper(m)) { ids.push(m.id); mums++; }
    }
  }
  burnFuel(w, BENCH_WOOD);
  B.sp = B.d === c.day - 1 ? B.sp + 1 : 1;
  B.d = c.day; B.ids = ids; B.n++; B.k += ids.length;
  if (B.yr !== c.year) { B.yr = c.year; B.y = 0; B.yk = 0; }
  B.y++; B.yk += ids.length;
  const who = [kids && plural(kids, 'small child', 'small children'), mums && plural(mums, 'mother', 'mothers'), old && `${old} of the old`].filter(Boolean);
  const list = who.length > 1 ? `${who.slice(0, -1).join(', ')} and ${who[who.length - 1]}` : who[0];
  if (first) {
    const nmL = lost.n, ageL = Math.floor((lost.d - lost.b) / TICKS_PER_YEAR), yL = clock(lost.d).year;
    milestone(w, `The frost bites so hard that the water skins over in the jars by the beds, and ${B.nm} has not forgotten ${ageL < 6 ? `little ${nmL}` : `old ${nmL}`}, whom the cold took in year ${yL}. ` +
      `At dusk ${B.nm} goes from door to door along the street: tonight the small ones and the old sleep in the hall, on the benches either side of the long fire, and the fire is banked high and kept till morning. ` +
      `One big fire under one roof holds more warmth than a dozen small ones, and the sick stay at home, so nothing is carried in among them. ${Cap(list)} sleep in the hall that night. From now on, on the bitter nights, ${w.name} puts its frail to bed by the long fire.`);
  } else if (B.sp === 1) log(w, `A bitter night: ${list} are wrapped up and brought along the street to sleep in the hall, by the long fire.`, 'info');
}

// ---------- the wake ----------
// Once the hall stands, the night after a death is kept in it. The family, the eldest and the neighbours (the whole
// island for one who was old or had a name) sit up along the benches round the long fire with the dead, someone
// who knew them best gets up and speaks of them, and a jug goes round if the brewer has one. At 23:00 they go home;
// the burial at the graveside is next morning, as before.
// w.street.wk null | { d day, dead [{ id, nm, by, dd deeds, a age, x sex, pt partner, why }], ids [who comes],
//   k seats taken, lit, said }; w.street.nw wakes kept ever, wl { nm, n, y } the last one
const WAKE_FROM = 19, WAKE_SPEAK = 20, WAKE_TO = 23; // hours in the hall; a death after 20:00 is sat with at home
const WAKE_WOOD = 3;        // timber on the long fire for a wake
const WAKE_ALL = 40;        // dead this old (or with a byname): the whole island comes
const WAKE_COME = 0.35;     // otherwise each grown neighbour comes with this chance
export const wakeNow = (w, c) => !!(w.street && w.street.wk && w.street.wk.lit && w.street.wk.d === c.day && c.hour >= WAKE_FROM && c.hour < WAKE_TO);
function wakeCall(w, p, why, kin) {
  const S = w.street, c = clock(w.t);
  if (!hallBuilt(w) || c.hour >= WAKE_SPEAK + 1) return;
  if ((w.tale && w.tale.on === c.day) || (w.fest && w.fest.on === c.day)) return; // the whole island is together already
  const a = ageY(w, p), me = { id: p.id, nm: p.name, by: byname(p), dd: p.dd ? deedsText(p.dd) : '', a, x: p.sex, pt: p.partner, m: p.mother, f: p.father, why };
  let W = S.wk;
  if (W && W.d === c.day) W.dead.push(me); // a second death the same day: one wake for both
  else W = S.wk = { d: c.day, dead: [me], ids: [], k: 0, lit: 0, said: 0 };
  const all = a >= WAKE_ALL || !!me.by, ld = elder(w), ids = new Set(W.ids);
  for (const o of w.people) {
    if (o.dead || o === p || ids.has(o.id)) continue;
    if (kin.has(o.id) || o === ld || (ageY(w, o) >= 14 && (all || rnd(w) < WAKE_COME))) ids.add(o.id);
  }
  W.ids = [...ids].sort((x, y) => x - y);
}
// along the benches either side of the long fire, the one who will speak at the far end
function wakeSpot(w, p) {
  const S = w.street, W = S.wk, r3 = (v) => Math.round(v * 1000) / 1000;
  if (p.id === W.sp) return { k: 'wake', x: r3(S.hx + 1.42 - 0.5), y: r3(S.hy - 0.05), h: 99 };
  const n = W.k++, col = n % 8, row = (n >> 3) % 4;
  return { k: 'wake', x: r3(S.hx - 0.38 + col * 0.22), y: r3(S.hy - 0.32 + row * 0.18), h: 99 };
}
// who gets up to speak: the partner, else the eldest grown child, else the eldest in the hall
function wakeSpeaker(w, W) {
  const here = W.ids.map((id) => aliveId(w, id)).filter((o) => o && !o.sick && !o.hurt && ageY(w, o) >= 14);
  const D = W.dead[0];
  const pt = here.find((o) => o.id === D.pt);
  if (pt) return pt;
  if (D.a < 14) { // a child: the mother, else the father
    const par = here.find((o) => o.id === D.m) || here.find((o) => o.id === D.f);
    if (par) return par;
  }
  const kids = here.filter((o) => o.mother === D.id || o.father === D.id).sort((a, b) => a.born - b.born || a.id - b.id);
  if (kids.length) return kids[0];
  here.sort((a, b) => a.born - b.born || a.id - b.id);
  return here[0] || null;
}
function wakeHour(w, c, fx) {
  const S = w.street, W = S.wk;
  if (W.d !== c.day || c.hour >= WAKE_TO) { S.wk = null; return; }
  if (c.hour < WAKE_FROM) return;
  if (!W.lit) {
    W.lit = 1;
    const sp = wakeSpeaker(w, W);
    W.sp = sp ? sp.id : null;
    const wood = Math.min(WAKE_WOOD, Math.floor(fuelOf(w) / 6));
    burnFuel(w, wood);
    S.nw = (S.nw || 0) + 1;
    S.wl = { nm: W.dead.map((o) => o.nm).join(' and '), n: W.ids.length, y: c.year };
    if (fx) fx.push({ x: S.hx + 1, y: S.hy - 1, text: `the wake for ${W.dead[0].nm}`, color: 'food' });
  }
  if (W.said || c.hour < WAKE_SPEAK) return;
  W.said = 1;
  const sp = aliveId(w, W.sp);
  const n = W.ids.filter((id) => { const o = aliveId(w, id); return o && o.task && o.task.k === 'wake'; }).length;
  const text = wakeText(w, W, sp, n, c);
  if (S.nw === 1) milestone(w, text);
  else log(w, text, 'death');
}
function wakeText(w, W, sp, n, c) {
  const D = W.dead[0], him = D.x === 'f' ? 'her' : 'him', he = D.x === 'f' ? 'she' : 'he', his = D.x === 'f' ? 'her' : 'his';
  const full = D.nm + (D.by ? ' ' + D.by : ''), both = W.dead.length > 1 ? W.dead.map((o) => o.nm).join(' and ') : full;
  const first = w.street.nw === 1;
  let t = first
    ? `Nobody wants ${both} to lie alone in the dark the night before the burying. ${n || 'A few'} of ${w.name} carry ${W.dead.length > 1 ? 'them' : him} into the hall on a hurdle, lay ${W.dead.length > 1 ? 'them' : him} by the long fire, and sit up along the benches.`
    : `In the hall that night ${n || 'a few'} of ${w.name} sit up round the long fire with ${both}.`;
  if (!sp) t += ' Nobody can find the words, and the fire does the talking.';
  else if (D.a < 2) t += ` Nobody speaks. ${sp.name} holds the little bundle until the fire is low.`;
  else if (D.a < 14) t += ` ${sp.name} tells how ${D.nm} ${['raced the others down to the shore every morning', 'followed the goats about and named every one', 'asked for the tale twice every longest night', 'was always first to the snowmen'][D.id % 4]}. After that nobody says anything for a long time.`;
  else {
    const kin = sp.id === D.pt ? '' : sp.mother === D.id || sp.father === D.id ? `, ${his} ${sp.sex === 'f' ? 'daughter' : 'son'},` : '';
    const life = D.dd ? `how ${he} ${andJoin(D.dd)}` : `of ${D.a} years on ${w.name}, and ${['the fields ' + he + ' cleared', 'the roofs ' + he + ' helped thatch', 'what ' + he + ' used to say at the fire', 'the children ' + he + ' carried on ' + his + ' shoulders'][D.id % 4]}`;
    t += ` ${sp.name}${kin} gets up and speaks of ${him}: ${life}.`;
    if (sp.id === D.pt && D.a >= 30) t += ` ${sp.name}'s voice goes at the end.`;
  }
  if (w.ale && w.ale.a >= 1) {
    const j = Math.min(Math.floor(w.ale.a), Math.max(1, Math.round(n / 6)));
    w.ale.a = Math.round((w.ale.a - j) * 100) / 100; w.ale.d += j; w.ale.yd += j;
    t += ` ${j === 1 ? `A jug of ${w.ale.nm}'s ale goes` : `${j} jugs of ${w.ale.nm}'s ale go`} round the benches.`;
  }
  t += [' When the fire is low they walk home along the street, quieter than they came.', ' Somebody starts one of the old songs, and the rest take it up.', ' Outside, the street is dark and still.'][(D.id + c.day) % 3];
  if (first) t += ` From now on nobody on ${w.name} is left alone the night before the burying.`;
  return t;
}

// ---------- the longest night ----------
// On the longest night of the year the whole village sits close round the hearth, children in front,
// and the eldest tells a tale from the island's own past (w.tale: y last year kept, on day, n tales told,
// id teller, told [keys], lore once the fog tale is told, k/j ring slots for grown-ups and children).
// The fog tale is a lesson: once the children have heard it, most keep by the houses when the fog comes in.
export const taleNow = (w, c) => !!(w.tale && w.tale.on === c.day && c.hour >= TALE_FROM && c.hour < TALE_TO);
const TALE_A = [6, 4, 8, 2, 10, 0, 12, 22, 14, 20, 16], TALE_B = [5, 7, 3, 9, 1, 11, 23, 13, 21, 15];
const TALE_ALL = [6, 5, 7, 4, 8, 3, 9, 2, 10, 1, 11, 0, 12, 23, 13, 22, 14, 21, 15, 20, 16]; // all round, but never in front of the teller
const Cap = (s) => s[0].toUpperCase() + s.slice(1);
const yearOf = (tick) => { const y = clock(tick).year; return ORD[y] ? `the ${ORD[y]} year` : `year ${y}`; };
const andJoin = (s) => s.replace(/; ([^;]*)$/, ' and $1').replace(/; /g, ', ');
function taleDay(w, c) {
  if (c.year < TALE_YEAR || c.doy < TALE_DAY || c.doy > TALE_LAST || w.people.length < 2) return;
  if (!w.tale) {
    if (!w.yard) return; // nobody has died yet: there is nothing to remember
    w.tale = { y: 0, on: -1, n: 0, k: 0, j: 0, id: null, told: [], lore: 0, at: null, nd: 0 };
  }
  const F = w.tale, wx = w.wx ? w.wx.k : 'clear';
  if (F.y >= c.year || (!hallBuilt(w) && (wx === 'storm' || (wx === 'snow' && c.doy < TALE_LAST)))) return; // under the hall roof the weather does not matter
  F.y = c.year; F.on = c.day;
}
function teller(w) {
  const L = w.lost && w.lost.cur, ok = (p, a) => !p.dead && !p.sick && ageY(w, p) >= a && !(w.horn && w.horn.hid === p.id) && !(L && L.id === p.id);
  let best = null;
  for (const p of w.people) if (ok(p, 30) && (!best || p.born < best.born || (p.born === best.born && p.id < best.id))) best = p;
  if (!best) for (const p of w.people) if (ok(p, 14) && (!best || p.born < best.born || (p.born === best.born && p.id < best.id))) best = p;
  return best;
}
// children in a tight ring round the fire, the grown-ups in wider rings behind; the teller stands on the far side
function taleSpot(w, p) {
  const F = w.tale, fx = w.fire.x, fy = w.fire.y, r3 = (v) => Math.round(v * 1000) / 1000;
  if (hallBuilt(w)) { // packed along the benches either side of the long fire, the teller at the far end
    const S = w.street;
    if (p.id === F.id) return { k: 'tale', x: r3(S.hx + 1.42 - 0.5), y: r3(S.hy - 0.05), h: 99 };
    const n = F.k++, col = n % 8, row = ((n >> 3) % 4);
    return { k: 'tale', x: r3(S.hx - 0.38 + col * 0.22), y: r3(S.hy - 0.32 + row * 0.18), h: 99 };
  }
  if (p.id === F.id) return { k: 'tale', x: fx, y: r3(fy - 1.5), h: 99 };
  const kid = ageY(w, p) < 14;
  let n = kid ? F.j++ : F.k++, ring = 0, list;
  for (;;) {
    list = ring < 2 ? (ring % 2 ? TALE_B : TALE_A) : TALE_ALL;
    if (n < list.length) break;
    n -= list.length; ring++;
  }
  const inner = kid ? 0 : Math.ceil((F.kids || 0) / 11);
  const r = 1.4 + Math.min(ring + inner, 9) * 0.65 + (kid ? 0 : 0.15), [ux, uy] = RING[list[n]];
  return { k: 'tale', x: r3(fx + ux * r), y: r3(fy + uy * r), h: 99 };
}
function longNight(w, c, fx) {
  const F = w.tale, h = c.hour;
  if (h === TALE_FROM) {
    F.k = 0; F.j = 0;
    const t = teller(w);
    F.id = t ? t.id : null;
    F.kids = w.people.filter((p) => !p.dead && !p.sick && ageY(w, p) < 14).length;
    const hall = hallBuilt(w), wood = Math.min(TALE_WOOD * (hall ? HALL_WOOD : 1), Math.floor(fuelOf(w) / 6));
    burnFuel(w, wood);
    if (hall) w.street.nt++;
    if (fx) fx.push(hall ? { x: w.street.hx + 1, y: w.street.hy - 1, text: 'the longest night in the hall', color: 'food' } : { x: w.fire.x + 0.5, y: w.fire.y - 1, text: 'the longest night', color: 'food' });
  } else if (h === TALE_TELL) {
    const t = aliveId(w, F.id);
    if (t && !t.sick) tellTale(w, t);
    if (w.quarrel && w.quarrel.cur) {
      const m = w.quarrel.m;
      quarrelMend(w, c, 'tale', false);
      if (hallBuilt(w) && w.quarrel.m > m) w.street.nc++;
    }
  } else if (h === TALE_TO) {
    F.id = null; F.k = 0; F.j = 0;
    F.kids = undefined;
  }
}
// what the island remembers, most pressing first
function taleChoices(w, t) {
  const out = [], His = Cap(poss(t)), He = Cap(pron(t));
  const fogDead = (w.graves || []).filter((g) => /fog/.test(g.why));
  if ((w.lost && w.lost.n) || (w.fauna && w.fauna.fa) || fogDead.length) {
    const fd = fogDead.length ? ` ${fogDead.length === 1 ? fogDead[0].n : fogDead.slice(0, -1).map((g) => g.n).join(', ') + ' and ' + fogDead[fogDead.length - 1].n} went out into it and did not come home.` : '';
    out.push({ key: 'fog', lore: 1, text: `of the fog: how it comes in off the sea without a sound, how a child who strays past the last house cannot find the way back, and how the wolves walk in it by day.${fd} Nobody fidgets.` });
  }
  for (const s of (w.clim ? w.clim.past : [])) if (s.nm) out.push({ key: 'sp' + s.a, text: `of ${SPELLS[s.k].name}, from year ${s.a} to year ${s.b}: ${SPELL_TALE[s.k]}. ${s.nm === t.name ? `${t.name} named them ${t.sex === 'f' ? 'herself' : 'himself'}.` : `It was ${s.nm} who named them.`} The children ask when they will come again, and nobody can say.` });
  const m = /^(\d+) settlers/.exec((w.chronicle[0] && w.chronicle[0].text) || '');
  const founder = t.born < 0 && t.born % TICKS_PER_YEAR === 0 && t.id < 40; // came ashore at the first hour
  if (m) out.push({ key: 'land', text: `of the landing: how ${m[1]} people came over the sea in the first spring with seed grain, stone axes and a pot of embers, and lit the fire they are sitting round.${founder ? ` ${He} was one of them, ${Math.floor(-t.born / TICKS_PER_YEAR)} years old, and ${pron(t)} remembers the smell of the wet ashes.` : ''}` });
  const graves = w.graves || [];
  for (const g of graves) if (g.by && g.dd) out.push({ key: 'g' + g.id, text: `of ${g.n} ${g.by}, who ${andJoin(g.dd)}, and ${g.why} in ${yearOf(g.d)}. The children make ${t.sex === 'f' ? 'her' : 'him'} tell it twice.` });
  const own = t.dd && deedsText(t.dd);
  if (own) out.push({ key: 'me' + t.id, text: `of ${poss(t)} own young days: ${pron(t)} ${andJoin(own)}. ${His} hands show it as ${pron(t)} talks.` });
  for (const p of w.people) if (p !== t && !p.dead && p.dd && p.dd.by) out.push({ key: 'by' + p.id, text: `how ${p.name} came to be called ${p.name} ${byname(p)}: ${pron(p)} ${andJoin(deedsText(p.dd))}. ${p.name} looks into the fire and says nothing.` });
  for (const g of graves) {
    if (g.by) continue;
    const kin = t.mother === g.id ? `${poss(t)} mother, ` : t.father === g.id ? `${poss(t)} father, ` : g.m === t.id || g.f === t.id ? `${poss(t)} own child, ` : '';
    const end = ['The fire cracks, and for a while nobody speaks.', 'The little ones ask where the mound is, and are told.', 'Somebody wipes their eyes on a sleeve.'][g.id % 3];
    out.push({ key: 'g' + g.id, text: `of ${g.n}, ${kin}who ${g.why} in ${yearOf(g.d)}. ${end}` });
  }
  for (const e of w.chronicle) {
    if (w.t - e.t < TICKS_PER_YEAR) break;
    const s = /^Y(\d+) (\w+)/.exec(e.s), first = (/^.*?[.!?](?=\s|$)/.exec(e.text) || [e.text])[0];
    if (!s || first.length < 40 || first.length > 220 || /^\d|is home to|aged \d|longest night|nights are long/.test(first)) continue;
    const y = +s[1];
    out.push({ key: 'c' + e.t, text: `again of the ${s[2].toLowerCase()} of ${ORD[y] ? `the ${ORD[y]} year` : `year ${y}`}: "${first}"` });
  }
  return out;
}
// Before the tale the teller names everyone the island has lost since the last longest night (w.tale.at: the tick
// it was last told; nd names said ever). A grieving partner or parent at the fire may let go of the worst of it
// when the name is said, instead of carrying the short fuse for years.
function taleDead(w, F) {
  const from = F.at == null ? w.t - TICKS_PER_YEAR : F.at;
  return (w.graves || []).filter((g) => g.d > from && g.d <= w.t);
}
function deadName(g, t) {
  const little = g.d - g.b < 5 * TICKS_PER_YEAR ? 'little ' : '';
  const rel = g.pt === t.id ? (g.x === 'f' ? 'wife' : 'husband') : g.m === t.id || g.f === t.id ? (g.x === 'f' ? 'daughter' : 'son')
    : t.mother === g.id ? 'mother' : t.father === g.id ? 'father' : '';
  return rel ? `${poss(t)} own ${little}${rel} ${g.n}` : little + g.n;
}
function taleNames(w, t, dead) {
  const names = dead.map((g) => deadName(g, t)), list = names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  const kin = dead.some((g) => g.pt === t.id || g.m === t.id || g.f === t.id || t.mother === g.id || t.father === g.id);
  return `First ${t.name} names ${dead.length === 1 ? 'the one' : 'the ' + (['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][dead.length - 2] || dead.length)} ${w.name} has lost since the last longest night, and ${dead.length === 1 ? 'a stick of green wood goes on the fire for' : 'for each name a stick of green wood goes on the fire:'} ${list}.${kin ? ` ${Cap(poss(t))} voice catches, and ${pron(t)} waits for it to come back.` : ''}`;
}
function taleEase(w, dead) {
  for (const g of dead) {
    const gy = clock(g.d).year;
    for (const id of [g.pt, g.m, g.f]) {
      const p = id != null && aliveId(w, id);
      if (!p || p.dead || p.tm !== 'h' || !p.tw || p.tw[2] !== 'g' || p.tw[1] < gy || !p.task || p.task.k !== 'tale' || rnd(w) >= TALE_EASE) continue;
      const was = p.tw[0] || null, calm = was === 'c' ? `the old calm is back in ${poss(p)} voice` : `${pron(p)} can laugh at a spilt pot again`;
      temperShift(w, p, was, 'e', `When the name of ${g.d - g.b < 5 * TICKS_PER_YEAR ? 'little ' : ''}${g.n} is said at the fire, ${p.name} weeps for the first time since the burying, with all of ${w.name} sitting round, and nobody looks away. After that night ${calm}.`);
    }
  }
}
function tellTale(w, t) {
  const F = w.tale, first = !w.techs.includes('tales'), who = `${t.name}${byname(t) ? ' ' + byname(t) : ''}`;
  const all = taleChoices(w, t), fresh = all.filter((o) => !F.told.includes(o.key));
  const at = hallBuilt(w) ? 'in the hall round the long fire' : 'round the hearth';
  const dead = taleDead(w, F), named = dead.length ? taleNames(w, t, dead) : '';
  F.n++; F.at = w.t; F.nd = (F.nd || 0) + dead.length;
  if (!fresh.length) {
    log(w, `On the longest night ${w.name} sits close ${at}.${named ? ' ' + named : ''} Then ${who} tells the old tales again. The children know every word and say them along with ${t.sex === 'f' ? 'her' : 'him'}.`, 'good');
    if (dead.length) taleEase(w, dead);
    return;
  }
  const o = rnd(w) < 0.6 ? fresh[0] : fresh[ri(w, fresh.length)];
  F.told.push(o.key);
  if (F.told.length > TALE_KEEP) F.told.shift();
  const sit = `On the longest night all of ${w.name} sits close ${at}, the children in front`;
  let text = first
    ? `The nights are long and black, and ${who}, the eldest, says the old days must not be forgotten. ${sit}${named ? `. ${named} Then ${pron(t)}` : `, and ${t.name}`} tells ${o.text}`
    : named ? `${sit}. ${named} Then ${who} tells ${o.text}` : `${sit}, and ${who} tells ${o.text}`;
  if (!/[.!?"]$/.test(text)) text += '.';
  if (o.lore && !F.lore) { F.lore = 1; text += ` Since that night the children of ${w.name} keep close to the houses when the fog comes in.`; }
  if (first) { w.techs.push('tales'); text += ' From now on a tale is told every year on the longest night.'; }
  milestone(w, text);
  if (dead.length) taleEase(w, dead);
}

// ---------- the far isle ----------
// Beyond the sea haze lies another isle, and a towering midsummer fire can be seen from it. Some years
// a dugout paddles over: the guests dance, feast, sleep by the fire, trade hides for grain and leave at
// first light. An islander with nobody to marry at home may be pledged to one of them, who stays.
// Once the island is crowded, a restless single islander may sail away with them instead.
function landing(w) { return landAt(w, w.fire.x, w.fire.y, ISLE_OUT); }
function landAt(w, x, y, out) {
  // the beach nearest (x, y), the water off it, and a spot out to sea straight beyond
  let bi = -1, bd = 1e9;
  for (const i of w.shore || []) { const dd = d2(i % MAP, (i / MAP) | 0, x, y); if (dd < bd) { bd = dd; bi = i; } }
  if (bi < 0) return null;
  const bx = bi % MAP, by = (bi / MAP) | 0;
  const off = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => tile(w, bx + a, by + b) === T.WATER);
  if (!off) return null;
  let sx = bx + off[0], sy = by + off[1];
  for (let k = 0; k < out && inMap(sx + off[0], sy + off[1]) && tile(w, sx + off[0], sy + off[1]) === T.WATER; k++) { sx += off[0]; sy += off[1]; }
  return { bx, by, lx: bx + off[0], ly: by + off[1], sx, sy };
}
function boatComes(w, c) {
  if (c.year < ISLE_YEAR || Math.min(FEST_WOOD, Math.floor(fuelOf(w) / 4)) < 6 || (w.isle && w.isle.boat)) return; // only a towering fire is seen
  if (w.isle && w.isle.feud >= c.year) return; // the summer after a raid, nobody from the far isle dares show their face
  const F = w.isle && w.isle.fo, peace = !!(F && F.pf === c.year);
  const come = !w.isle ? ISLE_SEEN : peace ? 1 : ISLE_COME * (w.raid && w.raid.lean === c.year ? ISLE_HUNGRY : F ? FO_COME[F.q] : 1) * (F && F.m < 0 ? 0.7 : 1);
  if (rnd(w) >= come) return;
  const L = landing(w);
  if (!L) return;
  w.isle ||= { n: 0, wed: 0, gone: 0, hides: 0, grain: 0, boat: null };
  const gs = [], n = 2 + ri(w, 3) + (F && F.p >= 80 ? 1 : 0) + (peace ? 1 : 0);
  for (let i = 0; i < n; i++) {
    gs.push({ nm: makeName(w), sex: rnd(w) < 0.5 ? 'f' : 'm', a: 18 + ri(w, 20), x: L.sx + 0.5, y: L.sy + 0.5, px: L.sx + 0.5, py: L.sy + 0.5, k: 'boat' });
  }
  w.isle.boat = { ...L, x: L.sx + 0.5, y: L.sy + 0.5, px: L.sx + 0.5, py: L.sy + 0.5, st: 'in', d: c.day, gs };
}
// nobody on the island they could marry
function alone(w, p) {
  if (p.sex === 'f') return !mate(w, p);
  const a = ageY(w, p);
  return !w.people.some((f) => !f.dead && f.sex === 'f' && f.partner == null && ageY(w, f) >= 17 &&
    Math.abs(ageY(w, f) - a) < 14 && !sibling(f, p) && f.mother !== p.id && p.mother !== f.id);
}
// late in the dance: one guest may be pledged to an islander who had nobody, and stays
function isleWed(w) {
  const B = w.isle.boat;
  if (B.st !== 'ashore' || B.wed) return;
  for (const g of B.gs) {
    if (g.k !== 'fest') continue;
    const p = w.people.find((o) => !o.dead && o.sex !== g.sex && o.partner == null && ageY(w, o) >= 17 && ageY(w, o) <= 45 &&
      Math.abs(ageY(w, o) - g.a) < 14 && alone(w, o) && !inLove(w, o));
    const F = w.isle.fo, wed = ISLE_WED * (F && (F.q === 3 || F.m >= 3) ? 1.3 : F && F.m < 0 ? 0.6 : 1); // a good year over there means a dowry
    if (!p || rnd(w) >= wed) continue;
    const q = addPerson(w, g.sex, g.a, null, null, null);
    q.name = g.nm; q.x = q.px = g.x; q.y = q.py = g.y;
    q.partner = p.id; p.partner = q.id;
    (p.sex === 'f' ? p : q).wants = true;
    B.gs.splice(B.gs.indexOf(g), 1);
    B.wed = `${g.nm} of the far isle is pledged to ${p.name} and will stay on ${w.name}`;
    w.isle.wed++;
    foPeople(w, -1); foMood(w, 1);
    if (F && F.pf === clock(w.t).year) { // a match at the peace feast seals it
      const e = elder(w), kin = e && (p.mother === e.id || p.father === e.id || w.people.some((k) => (k.id === p.mother || k.id === p.father) && (k.mother === e.id || k.father === e.id)));
      if (kin) B.wed += `: ${e.name}'s own ${p.mother === e.id || p.father === e.id ? (p.sex === 'f' ? 'daughter' : 'son') : (p.sex === 'f' ? 'granddaughter' : 'grandson')}, so the eldest houses of both shores are joined`;
      foMood(w, kin ? 2 : 1);
    }
    return;
  }
}
// the feast: the guests trade, and the evening's tale gains a line
function isleFeast(w) {
  const B = w.isle.boat, I = w.isle, pop = w.people.length;
  if (B.st !== 'ashore') return ' Out on the dark water a boat is still paddling toward the fire.';
  const n = B.gs.length + (B.wed ? 1 : 0), R = w.raid, y = clock(w.t).year;
  let text = ` ${n === 2 ? 'Two' : n === 3 ? 'Three' : n === 4 ? 'Four' : n} guests from the far isle dance with them.`;
  const lean = !!(R && R.lean === y);
  const take = lean ? 0 : Math.max(0, Math.min(ISLE_TRADE, Math.floor(w.food - pop * 400)));
  const give = take >= 50 ? 1 + ri(w, 3) : 0;
  if (lean) text += isleGift(w, B, R, y);
  else if (give) {
    w.food = Math.round((w.food - take) * 100) / 100; gl(w, 'g', take); w.hides = (w.hides || 0) + give;
    I.grain += take; I.hides += give;
    text += ` They trade ${plural(give, 'hide', 'hides')} for ${take} grain.`;
  }
  const F = I.fo;
  if (F && F.pf === y) {
    text += ` It is a peace feast: the guests' eldest and ${elder(w) ? elder(w).name : "the island's eldest"} drink from one cup, and what lay between the shores${F.why ? ` since ${F.why}` : ''} is put away.`;
    F.pf = 0; F.why = null; foMood(w, 2);
  } else if (F && F.q === 3 && !lean) text += ' They have had a good year over there, and say so.';
  if (B.wed) text += ` ${B.wed}.`;
  if (I.feud) { text += ' Nobody speaks of the stolen grain.'; delete I.feud; }
  return text;
}
// a thin year on the far isle: the guests come with nothing to trade. Once the islanders have been robbed they
// know what that means, and send each guest home with a sack of grain; that year no dugout comes by night.
function isleGift(w, B, R, y) {
  if (!R.n) { foMood(w, -1, 'a hungry summer when they went home from the midsummer fire empty-handed'); return ' They are thin and have brought nothing to trade, and their eyes keep going to the granaries.'; }
  const want = B.gs.filter((g) => !g.isl).length * GIFT_SACK;
  const give = Math.max(0, Math.min(want, Math.floor(w.food * GIFT_SHARE), Math.floor(w.food - w.people.length * GIFT_KEEP)));
  if (give < GIFT_SACK) { foMood(w, -1, 'a hungry summer when they went home from the midsummer fire empty-handed'); return ' They are thin and have brought nothing to trade, and there is no grain to spare for them.'; }
  foMood(w, 2); // the grain itself is counted into their stores at New Year
  if (!w.techs.includes('gifts')) {
    w.techs.push('gifts');
    const who = elder(w), nm = who ? who.name : 'The eldest';
    milestone(w, `${nm} watches the guests at the midsummer fire: sharp cheekbones, no hides, nothing to trade. ${nm} remembers the open granary door of year ${R.y} and says it is better to give the grain by day than lose it by night. ${w.name} learns to send hungry guests home with a gift.`);
  }
  w.food = Math.round((w.food - give) * 100) / 100; gl(w, 'g', give);
  R.peace = (R.peace || 0) + 1; R.pg = (R.pg || 0) + give; R.yv = (R.yv || 0) + give; R.gift = y;
  B.gift = give;
  for (const g of B.gs) if (!g.isl) g.s = 1;
  return ` They are thin and have brought nothing to trade. Before they sleep, ${give} grain is sacked up for them to carry home.`;
}
function boatLands(w, B) {
  const I = w.isle;
  I.n++;
  if (w.quarrel && w.quarrel.el) loveBack(w, B);
  B.gs.forEach((g, k) => { // up the beach to wait by the hearth until the fire is lit
    g.x = B.bx + 0.5; g.y = B.by + 0.5;
    g.tx = w.fire.x + 0.5 + (k % 3) - 1; g.ty = w.fire.y + 2.5 + (k >> 1) * 0.5;
    g.k = 'walk';
  });
  if (w.techs.includes('farisle')) return;
  w.techs.push('farisle');
  const who = elder(w), n = B.gs.length;
  milestone(w, `On midsummer day ${who ? who.name : 'a child'} sees a dugout come in over the sea with ${n} strangers at the paddles. ` +
    `They come from an isle beyond the haze, where the midsummer fires of ${w.name} have been seen. Their words are strange, but they have come for the dance. ${w.name} is not alone in the sea.`);
}
// the boat that leaves at first light: perhaps with an islander aboard, perhaps leaving a fever behind
function boatLeaves(w, B) {
  B.st = 'out';
  for (const g of B.gs) { g.x = B.x; g.y = B.y; g.k = 'boat'; }
  const I = w.isle, pop = w.people.length;
  if (B.el) loveGone(w, B);
  const wishers = pop >= ISLE_WISH_POP && w.people.some((o) => !o.dead && o.wi && o.wi.k === 'i');
  if (pop >= ISLE_CROWD || wishers) {
    const free = (o) => !o.dead && o.partner == null && !o.sick && !o.hurt && ageY(w, o) >= 17 && ageY(w, o) <= 34 && !inLove(w, o) &&
      !(w.heal && w.heal.id === o.id) && !(w.horn && w.horn.hid === o.id) && !(w.goats && w.goats.hid === o.id) && !(w.lost && w.lost.cur && w.lost.cur.id === o.id) &&
      !w.people.some((k) => !k.dead && (k.mother === o.id || k.father === o.id) && ageY(w, k) < 14);
    const wisher = wishers ? w.people.find((o) => o.wi && o.wi.k === 'i' && free(o)) : null; // one who has always wanted to see it goes first
    const p = wisher || (pop >= ISLE_CROWD ? w.people.find((o) => ageY(w, o) <= 30 && free(o) && alone(w, o)) : null);
    if (p && rnd(w) < (wisher ? ISLE_WISH : ISLE_LEAVE)) {
      const wy = wisher ? p.wi.y : 0;
      if (wisher) wishEnd(w, p, clock(w.t), 1, null);
      rollCall(w, { id: p.id, n: p.name, x: p.sex, b: p.born, d: w.t, why: 'sailed away to the far isle', m: p.mother, f: p.father, pt: null, by: byname(p) });
      release(w, p); p.dead = true; I.gone++; unname(w, p); foPeople(w, 1);
      B.gs.push({ nm: p.name, sex: p.sex, a: Math.floor(ageY(w, p)), x: B.x, y: B.y, px: p.x, py: p.y, k: 'boat', isl: 1 });
      const why = wisher ? `${p.name} has wanted to see the far isle since year ${wy}, and has a bundle tied up before the guests are awake.` : `Nobody on ${w.name} was left for ${p.sex === 'f' ? 'her' : 'him'} to marry.`;
      if (I.gone === 1) milestone(w, `At first light the guests push off for the far isle, and ${p.name} goes with them. ${why} The first islander to leave ${w.name} waves from the boat until it is gone into the haze.`);
      else if (wisher) log(w, `${why} At first light ${pron(p)} sails away with them to the far isle, and does not look back until the boat is past the point.`, 'good');
      else log(w, `${p.name} sails away with the guests to the far isle.`, 'info');
    }
  }
  if (w.fever && rnd(w) < ISLE_FEVER) {
    const sick = w.people.filter((o) => !o.dead && !o.sick && !(o.imm > w.t));
    if (sick.length) {
      const p = sick[ri(w, sick.length)];
      fall(w, p, null);
      if (w.fever.n === 1) feverBegins(w, p, `The boat from the far isle is hardly out of sight when ${p.name} begins to shiver.`);
    }
  }
}
function isleHour(w, c) {
  const B = w.isle.boat, h = c.hour;
  B.px = B.x; B.py = B.y;
  for (const g of B.gs) { g.px = g.x; g.py = g.y; }
  if (B.st === 'in') {
    if (moveToward(B, B.lx + 0.5, B.ly + 0.5, BOAT_SPEED)) { B.st = 'ashore'; boatLands(w, B); }
    else for (const g of B.gs) { g.x = B.x; g.y = B.y; }
  } else if (B.st === 'ashore') {
    const fest = w.fest && w.fest.on === c.day && h >= FEST_FROM && h < FEST_TO;
    if (c.day > B.d && h >= 6) { // first light: back down to the boat
      let all = true;
      for (const g of B.gs) { g.k = 'walk'; if (!moveToward(g, B.bx + 0.5, B.by + 0.5, GUEST_SPEED)) all = false; }
      if (all) boatLeaves(w, B);
      return;
    }
    for (const g of B.gs) {
      if (fest && g.r == null) { const s = festSpot(w); g.tx = s.x + 0.5; g.ty = s.y + 0.5; g.r = s.r; } // into the ring, behind the islanders
      else if (!fest && g.r != null) { // the dance is over: they lie down by the embers
        g.tx = Math.round(((g.tx + w.fire.x + 0.5) / 2) * 1000) / 1000; g.ty = Math.round(((g.ty + w.fire.y + 0.5) / 2 + 0.6) * 1000) / 1000; g.r = undefined;
      }
      g.k = moveToward(g, g.tx, g.ty, GUEST_SPEED) ?(fest ? 'fest' : c.day === B.d && h < FEST_FROM ? 'wait' : 'sleep') : 'walk';
    }
  } else if (moveToward(B, B.sx + 0.5, B.sy + 0.5, BOAT_SPEED)) w.isle.boat = null;
  else for (const g of B.gs) { g.x = B.x; g.y = B.y; }
}

// ---------- the landing ----------
// Once the far isle has come to the midsummer fire a few times, the islanders drive a row of posts out from the beach
// below the hearth and lay planks on them, with a thatched lean-to on the sand for the goods. From then on a trading
// dugout comes over on calm summer mornings, ties up at the end of the jetty and lays its goods out under the shelter
// until mid-afternoon: hides, salt, good axe stone, amber. The far isle wants jars and ale, which it cannot make, and
// grain; what a sack of grain is worth over there depends on their own harvest, and a little on how full the granaries
// of the island are. Hides go over the doorways, salt goes into the meat and fish (spoilage halves while it lasts), a
// good axe head fells a tree in two hours instead of three until it wears out, and amber is hung round a bride's neck.
// w.land { bx, by beach, dx, dy out over the water, len, sx, sy out at sea, b work done, nm builder, at, n boats ever,
//   y boats this year, g grain traded ever, yg this year, j jars, a jugs ever, got {h, s, x, a} ever, s salt, x axe heads,
//   am amber, fy year of the far isle's harvest fq (0 thin .. 3 good), nd first day the next boat may come, fed year a
//   thin far isle bought enough grain, cur boat {x, y, px, py, st 'in'|'moored'|'out', gs [{nm, sex, a, x, y, px, py, k}],
//   br cargo {h, s, x, a}, d day, done}, last {t, nm, txt}, hp grain sent off the open heap ever, yh this year };
//   p.am an amber bead worn for life
const LAND_VISITS = 2;       // midsummer visits from the far isle before anyone thinks of a landing
const LAND_ODDS = 0.05;      // daily chance on a calm summer day after that
const LAND_COST = 30;        // timber in the posts and planks
export const LAND_WORK = 8;        // sessions of work to drive the posts and lay the planks
const LAND_LEN = 3;          // tiles the jetty runs out over the water
const LAND_FROM = 95, LAND_TO = 200; // days of the year the trading boats come: after the sowing into the early autumn
const LAND_GAP = 6;          // days at least between boats
const LAND_COME = 0.14;      // daily chance after that (x1.5 in a thin year over there)
const LAND_IN = 8, LAND_OFF = 16; // hour the boat comes into sight, hour it pushes off
const LAND_LATE = 18;        // with no bargain struck yet, the traders wait for one until supper
const LAND_KEEP = 450;       // grain per islander that is never traded away
const LAND_GRAIN = 160;      // most grain that goes into one boat
const LAND_MUSTY = 0.8;      // what grey grain off the open heap fetches against good grain, when that is all there is to offer
export const LAND_RATE = [2, 1.4, 1, 0.75]; // what a sack of island grain buys over there: thin, poor, fair, good year
export const LAND_PRICE = { h: 30, s: 20, x: 45, a: 60 }; // goods, in grain at a fair rate
const LAND_JAR = 25, LAND_JUG = 8; // what they give for a jar, a jug
const LAND_CRAFT = 0.5;      // at most this share of a deal is paid in jars and jugs: they want grain as well
const LAND_JARS = 3, LAND_JUGS = 6; // kept ready for the boat by the potter and the brewer
const SALT_USE = 0.05;       // baskets of salt a day rubbed into the meat and fish
const SALT_KEEP = 8, AXE_KEEP = 3, AMBER_KEEP = 4, HIDE_SPARE = 2; // wanted on hand
const AXE_WEAR = 0.025;      // of a good axe head, each tree felled with it
const LAND_FED = 250;        // grain bought in a thin year that keeps them from coming back by night
const landBuilt = (w) => !!(w.land && w.land.b >= LAND_WORK);
export const landWord = (q) => ['thin', 'poor', 'fair', 'good'][q];
// what a sack of grain is worth over there: their harvest, and a little the island's own granaries
export function landRate(w) {
  const L = w.land, per = w.food / Math.max(1, w.people.length);
  return Math.round(LAND_RATE[L ? L.fq : 2] * (per > 700 ? 0.85 : per < 350 ? 1.25 : 1) * 100) / 100;
}
const landHomes = (w) => w.buildings.filter((b) => isHouse(b) && b.progress >= 1 && w.people.some((p) => p.home === b.id)).length;
const jarsSpare = (w) => (w.pot ? Math.max(0, Math.min(LAND_JARS * 2, w.pot.j - Math.min(POT_MAX, Math.ceil(w.food / JAR_HOLD)))) : 0);
const jugsSpare = (w) => (w.ale ? Math.max(0, Math.min(LAND_JUGS * 2, Math.floor(w.ale.a - aleCap(w)))) : 0);
const landCalm = (wx) => wx !== 'storm' && wx !== 'fog' && wx !== 'snow' && wx !== 'rain';
export const landEnd = (L) => ({ x: L.bx + L.dx * L.len + 0.5, y: L.by + L.dy * L.len + 0.5 });
export const landStall = (L) => ({ x: L.bx + 0.5 - L.dx * 0.6, y: L.by + 0.5 - L.dy * 0.6 }); // the shelter, at the top of the beach
function learnLanding(w, c) {
  const A = landAt(w, w.fire.x, w.fire.y, ISLE_OUT + LAND_LEN);
  if (!A) return;
  const dx = A.lx - A.bx, dy = A.ly - A.by;
  let len = 1;
  while (len < LAND_LEN && tile(w, A.bx + dx * (len + 1), A.by + dy * (len + 1)) === T.WATER) len++;
  const who = elder(w), I = w.isle;
  w.timber = Math.round((w.timber - LAND_COST) * 100) / 100;
  w.land = { bx: A.bx, by: A.by, dx, dy, len, sx: A.sx, sy: A.sy, b: 0, nm: who ? who.name : null, at: w.t, n: 0, y: 0, g: 0, yg: 0, j: 0, a: 0,
    got: { h: 0, s: 0, x: 0, a: 0 }, s: 0, x: 0, am: 0, ask: null, wy: -1, wd: 0, fy: c.year, fq: w.raid && w.raid.lean === c.year ? 0 : 2, nd: 0, fed: -1, cur: null, last: null, hp: 0, yh: 0, ...TRADE_FRESH() };
  w.techs.push('landing');
  milestone(w, `${who ? who.name : 'The eldest'} stands on the beach below the hearth and counts on ${who ? poss(who) : 'their'} fingers: the far isle has come over to the midsummer fire ${I.n} times now, and every time it trades ${I.hides ? 'hides' : 'what it has'} for grain and goes home asking for more. ` +
    `Once a year is not enough. Oak posts are sharpened and hammered into the sand at low tide, out into the water, and a thatch lean-to goes up on the beach to keep the goods dry. ${w.name} builds a jetty for the boats of the far isle.`);
}
function landDay(w, c) {
  if (!w.land) {
    const I = w.isle, wx = w.wx ? w.wx.k : 'clear';
    if (I && I.n >= LAND_VISITS && !(I.feud >= c.year) && c.season === 1 && landCalm(wx) && w.timber >= LAND_COST + HOUSE_COST &&
      w.food >= w.people.length * 250 && !(w.fest && w.fest.on === c.day) && rnd(w) < LAND_ODDS) learnLanding(w, c);
    return;
  }
  const L = w.land;
  if (c.doy === 0) { L.y = 0; L.yg = 0; L.ys = 0; L.yh = 0; }
  if (L.fy !== c.year && c.doy >= LAND_FROM - 5) { // word of the far isle's own harvest comes with the first boat of the summer
    const r = rnd(w), F = w.isle && w.isle.fo;
    L.fy = c.year; L.fq = F && F.y === c.year ? F.q : w.raid && w.raid.lean === c.year ? 0 : r < 0.2 ? 1 : r < 0.75 ? 2 : 3;
  }
  const back = saltBack(w, c);
  if (L.s > back) L.s = Math.max(back, Math.round((L.s - SALT_USE) * 1000) / 1000);
}
// once the hay is salted, a couple of baskets are kept back from the meat through the haymaking months
const saltBack = (w, c) => (w.hay && w.hay.sl && c.season <= 1 ? HAY_SALT_BACK : 0);
// the share of sheltered food lost today: salted meat and fish keep twice as long
const spoilRate = (w, c) => (w.land && w.land.s > saltBack(w, c) ? SPOIL / 2 : SPOIL);
function landBoat(w, c) {
  const L = w.land, wx = w.wx ? w.wx.k : 'clear';
  const mk = !!(w.mkt && w.mkt.d === c.day && farStall(w)); // market day: the far isle comes whether or not it was due
  if (!mk) {
    if (c.doy < LAND_FROM || c.doy > LAND_TO || dayNo(w) < L.nd || !landCalm(wx) || (w.fest && w.fest.on === c.day)) return;
    if ((w.isle && (w.isle.boat || w.isle.feud >= c.year)) || (w.raid && w.raid.cur)) return;
    const F = w.isle && w.isle.fo;
    if (rnd(w) >= LAND_COME * (F ? FO_TRADE[L.fq] * (F.m < 0 ? 0.6 : 1) : L.fq === 0 ? 1.5 : 1)) return;
  }
  const n = 2 + (rnd(w) < 0.35 ? 1 : 0), gs = [];
  for (let i = 0; i < n; i++) gs.push({ nm: makeName(w), sex: rnd(w) < 0.4 ? 'f' : 'm', a: 18 + ri(w, 30), x: L.sx + 0.5, y: L.sy + 0.5, px: L.sx + 0.5, py: L.sy + 0.5, k: 'boat' });
  const m = wordMatch(w, c);
  if (m) gs.push({ ...m, x: L.sx + 0.5, y: L.sy + 0.5, px: L.sx + 0.5, py: L.sy + 0.5, k: 'boat' });
  const q = L.fq; // a thin year over there: fewer hides, and the amber comes out of the chests
  const br = { h: q === 0 ? ri(w, 2) : 1 + ri(w, 4), s: 1 + ri(w, 4), x: ri(w, 3), a: q === 0 ? 1 + ri(w, 3) : ri(w, 2) };
  L.cur = { x: L.sx + 0.5, y: L.sy + 0.5, px: L.sx + 0.5, py: L.sy + 0.5, st: 'in', gs, br, d: c.day, done: 0, ...(mk ? { mk: 1 } : {}) };
  L.nd = dayNo(w) + LAND_GAP;
  traderFor(w, null); // somebody to go down and meet it
}
function landHour(w, c) {
  const L = w.land, h = c.hour;
  if (!L.cur) { if ((h === LAND_IN || (h === MKT_PLAN && w.mkt && w.mkt.d === c.day && farStall(w))) && landBuilt(w)) landBoat(w, c); return; }
  const B = L.cur, E = landEnd(L), S0 = landStall(L);
  B.px = B.x; B.py = B.y;
  for (const g of B.gs) { g.px = g.x; g.py = g.y; }
  if (B.st === 'in') {
    if (moveToward(B, E.x, E.y, BOAT_SPEED)) {
      B.st = 'moored'; L.n++; L.y++;
      B.gs.forEach((g) => { g.k = 'walk'; });
      wordSend(w, B);
      if (L.n === 1) milestone(w, `A dugout comes in over the flat sea in the morning and ties up at the end of the new jetty, the first to come on an ordinary day. ${B.gs.map((g) => g.nm).join(' and ')} carry bundles up the planks and lay them out under the lean-to: ${landGoods(B.br)}. They have come to trade.`);
    } else for (const g of B.gs) { g.x = B.x; g.y = B.y; }
  } else if (B.st === 'moored') {
    if (h >= (B.mk ? MKT_TO - 1 : B.done ? LAND_OFF : LAND_LATE) || c.day !== B.d) { // pack up what is left and back down the planks
      if (!B.done) landTrade(w, null);
      if (B.gs.some((g) => g.wb != null)) wordWed(w, B, c);
      let all = true;
      for (const g of B.gs) { g.k = 'walk'; if (!moveToward(g, E.x, E.y, GUEST_SPEED)) all = false; }
      if (all) { B.st = 'out'; for (const g of B.gs) g.k = 'boat'; }
      return;
    }
    const fs = B.mk ? farStall(w) : null; // on market day, up to their trestle on the green
    B.gs.forEach((g, k) => {
      const tx = fs ? fs.x + 0.5 + (k - (B.gs.length - 1) / 2) * 0.6 : S0.x + (k - (B.gs.length - 1) / 2) * 0.7 * (L.dy ? 1 : 0);
      const ty = fs ? fs.y + 0.15 : S0.y + (k - (B.gs.length - 1) / 2) * 0.7 * (L.dx ? 1 : 0);
      g.k = moveToward(g, Math.round(tx * 1000) / 1000, Math.round(ty * 1000) / 1000, GUEST_SPEED) ? 'stall' : 'walk';
    });
  } else if (moveToward(B, L.sx + 0.5, L.sy + 0.5, BOAT_SPEED)) L.cur = null;
  else for (const g of B.gs) { g.x = B.x; g.y = B.y; }
}
const GOOD_WORDS = { h: ['hide', 'hides'], s: ['basket of salt', 'baskets of salt'], x: ['axe head of good grey stone', 'axe heads of good grey stone'], a: ['string of amber', 'strings of amber'] };
export function landGoods(o) {
  const xs = ['h', 's', 'x', 'a'].filter((k) => o[k] > 0).map((k) => plural(o[k], GOOD_WORDS[k][0], GOOD_WORDS[k][1]));
  return xs.length ? (xs.length > 1 ? xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1] : xs[0]) : 'nothing much';
}
// ---------- the trader ----------
// One islander goes down to the boats: the trader (L.tr id, L.tn name, L.tk traders so far). Skill (p.sk.trade, 0..100)
// grows with every bargain struck, slower near the top. A practised trader gets more for a sack of grain and for the
// jars and jugs: the going rate times TRADE_LO (new to it) up to TRADE_LO + TRADE_UP (a master). Until noon the boat
// waits for the trader; after that, or if the trader is sick, away or dead, whoever is free goes down and learns a
// little. When the trader dies or grows too old, the most practised hand takes the place. L.sv / L.ys: grain the
// haggling has saved (or cost) against the plain going rate, ever and this year.
const TRADE_START = 10;      // skill of a new trader who has never haggled
const TRADE_GAIN = 1.5;      // skill gained from each bargain struck (half if nothing is bought, half for a stand-in)
const TRADE_LO = 0.9, TRADE_UP = 0.3; // what the island's goods fetch, times the going rate: new to it .. a master
const TRADE_WAIT = LAND_OFF; // hour until which the boat waits for the trader
const TRADE_OLD = 66;        // the trader gives it up at this age
const TRADE_FRESH = () => ({ tr: null, tn: null, tk: 0, sv: 0, ys: 0 });
const tradeOk = (w, p) => !!p && !p.dead && !p.sick && ageY(w, p) >= 18 && ageY(w, p) < TRADE_OLD && !isLost(w, p) && !(w.horn && w.horn.hid === p.id);
const haggle = (sk) => TRADE_LO + TRADE_UP * sk / 100;
export const traderOf = (w) => (w.land && w.land.tr != null ? aliveId(w, w.land.tr) : null);
const TRADE_MARKS = [
  [50, (p, h) => `${p.name} knows the far-isle traders by name now, and ${h} knows ${pron(p)} will walk away from a bad bargain. A sack of grain goes further at the jetty than it did.`],
  [85, (p) => `They say on the far isle that ${p.name} could sell them back their own hides. The boats still come, but they grumble all the way up the planks.`],
];
function tradePractise(w, p, head, f) {
  if (!p) return;
  const L = w.land, was = skillOf(p, 'trade');
  practise(w, p, 'trade', TRADE_GAIN * f * (p.id === L.tr ? 1 : 0.5), false);
  if (p.id === L.tr) for (const [mk, t] of TRADE_MARKS) if (was < mk && skillOf(p, 'trade') >= mk) log(w, t(p, head), 'good');
}
// the trader for this bargain: the one already named while able, else the most practised hand among the free adults
function traderFor(w, p) {
  const L = w.land, cur = traderOf(w);
  if (cur && ageY(w, cur) < TRADE_OLD) return cur;
  let best = null, bs = -1;
  for (const q of w.people) {
    if (!tradeOk(w, q) || ageY(w, q) >= 60) continue;
    const s = skillOf(q, 'trade') + (q === p ? 0.5 : 0) - Math.abs(ageY(w, q) - 35) * 0.2 - (tradeBusy(w, q) || (w.lore && w.lore.ri === q.id) ? 30 : 0); // not one who already has a craft or the sky to see to
    if (s > bs || (s === bs && q.born < best.born)) { bs = s; best = q; }
  }
  if (!best) return null;
  const old = L.tn, first = L.tk === 0;
  if (skillOf(best, 'trade') < TRADE_START) (best.sk || (best.sk = {})).trade = TRADE_START;
  L.tr = best.id; L.tn = best.name; L.tk++;
  const sk = skillOf(best, 'trade');
  if (first) milestone(w, `The boats come so often now that ${w.name} cannot send down whoever happens to be free. ${best.name} is given the trading: from now on the far isle haggles with ${pron(best) === 'she' ? 'her' : 'him'}, and ${pron(best)} learns their tricks one bargain at a time.`);
  else log(w, `${cur ? `${old} is too old now to stand haggling at the jetty all morning.` : `With ${old} gone, nobody goes down to meet the boats.`} ${best.name}${sk >= 40 ? `, who has struck enough bargains to know the far isle's tricks,` : ''} takes over the trading${sk < 40 ? ` and will be talked up for a while` : ''}.`, sk >= 40 ? 'good' : 'info');
  return best;
}
// the boat is in and its goods laid out (or gone, or the bargain struck: nothing more to wait for)
const barterReady = (w) => { const B = w.land && w.land.cur; return !B || !!B.done || B.st === 'out' || (B.st === 'moored' && B.gs.every((g) => g.k === 'stall')); };
// down to the shelter to strike a bargain, once the goods are laid out
function barterTask(w, p, c) {
  const L = w.land, B = L && L.cur;
  if (!B || B.done || c.hour < LAND_IN || c.hour >= (B.mk ? MKT_TO - 2 : LAND_LATE - 1) || w.res.lb != null || ageY(w, p) < 18) return null;
  if (L.tr === p.id) { if (B.st === 'out') return null; } // the trader sees the sail and goes down to meet it
  else {
    if (B.st !== 'moored' || c.hour < 9 || !B.gs.every((g) => g.k === 'stall')) return null;
    if (c.hour < (B.mk ? MKT_TO - 3 : TRADE_WAIT)) { const T = traderOf(w); if (T && tradeOk(w, T)) return null; } // the boat waits for the trader
  }
  const fs = B.mk ? farStall(w) : null;
  return fs ? { k: 'barter', key: 'lb', x: fs.x, y: Math.round((fs.y + 0.7) * 100) / 100, h: 2 } : { k: 'barter', key: 'lb', x: L.bx, y: L.by, h: 2 };
}
// the bargain: what the island wants of the goods laid out, as far as its spare jars, jugs and grain will go
function landTrade(w, p) {
  const L = w.land, B = L.cur, pop = w.people.length, y = clock(w.t).year;
  if (!B || B.done) return;
  B.done = 1;
  if (p) traderFor(w, p);
  const hp = p || elder(w), hs = skillOf(hp, 'trade'), m = haggle(hs);
  const rate0 = landRate(w), rate1 = Math.round(rate0 * m * 100) / 100, vJ = Math.round(LAND_JAR * m * 100) / 100, vU = Math.round(LAND_JUG * m * 100) / 100;
  const jars = jarsSpare(w), jugs = jugsSpare(w);
  // grain rotting out in the open heap is spare whatever the keep says: it goes down first, but it is grey and musty
  // and the far isle pays less for it when that is all there is to offer
  const keepSpare = Math.floor(w.food - pop * LAND_KEEP * spellKeep(w)), open = w.techs.includes('granary') ? Math.floor(w.food - storeCap(w)) : 0;
  const grain = Math.max(0, Math.min(LAND_GRAIN, Math.max(keepSpare, open)));
  const musty = grain > 0 && keepSpare < grain && open >= grain;
  const rate = musty ? Math.round(rate1 * LAND_MUSTY * 100) / 100 : rate1;
  const craft = jars * vJ + jugs * vU, purse = grain * rate + craft;
  const want = { h: Math.max(0, landHomes(w) + HIDE_SPARE - (w.hides || 0)), x: Math.max(0, AXE_KEEP - Math.ceil(L.x)), s: Math.max(0, SALT_KEEP + (w.hay && w.hay.sl ? HAY_SALT_KEEP : 0) - Math.floor(L.s)), a: Math.max(0, AMBER_KEEP - L.am) };
  const got = { h: 0, s: 0, x: 0, a: 0 };
  let cost = 0;
  for (let more = true; more;) {
    more = false;
    for (const k of ['h', 'x', 's', 'a']) {
      if (got[k] < want[k] && got[k] < B.br[k] && cost + LAND_PRICE[k] <= purse && (k !== 'a' || cost + LAND_PRICE.a <= grain * rate)) { got[k]++; cost += LAND_PRICE[k]; more = true; }
    }
  }
  const who = p ? p.name : (elder(w) || {}).name || 'Someone';
  const head = B.gs[0] ? B.gs[0].nm : 'the trader';
  if (!cost) {
    tradePractise(w, p, head, 0.5); // looking the goods over and saying no teaches a little too
    L.last = { t: w.t, nm: who, txt: 'nothing traded' };
    log(w, `${who} goes down to the jetty and looks over the ${landGoods(B.br)} under the lean-to, but ${want.h + want.x + want.s + want.a ? `${w.name} has no grain, jars or ale to spare for them` : `${w.name} has all of it it needs`}. ${head} shrugs and starts to pack up.`, 'info');
    return;
  }
  // jars and jugs first, up to half the deal, then grain at the going rate
  let left = cost, cv = Math.min(craft, Math.floor(cost * LAND_CRAFT));
  const nj = Math.min(jars, Math.floor(cv / vJ)); cv -= nj * vJ;
  const nu = Math.min(jugs, Math.floor(cv / vU));
  left -= nj * vJ + nu * vU;
  const ng = Math.min(grain, Math.max(0, Math.ceil(left / rate)));
  const rp = musty ? Math.round(rate0 * LAND_MUSTY * 100) / 100 : rate0;
  const plain = Math.min(grain, Math.max(0, Math.ceil((cost - nj * LAND_JAR - nu * LAND_JUG) / rp))), saved = plain - ng; // against the plain going rate
  L.sv += saved; L.ys += saved;
  tradePractise(w, p, head, 1);
  const hg = Math.min(ng, Math.max(0, open)); // of it, sacks off the open heap
  if (hg > 0) {
    if (!L.hp) milestone(w, `${who} pulls the sacking off the heap behind the granaries, where the grain the stores cannot hold lies greying in the rain, and has ${hg} of it carried down to the jetty. ${head} pushes a hand into a sack, sniffs it and pulls a face${musty ? ', and gives less for it than for good grain' : ''}. But it goes over the sea, and what comes back up the beach will not rot by winter. From now on the open heap goes to the boats first.`);
    L.hp = (L.hp || 0) + hg; L.yh = (L.yh || 0) + hg;
  }
  if (nj) { w.pot.j -= nj; L.j += nj; }
  if (nu) { w.ale.a = Math.round((w.ale.a - nu) * 100) / 100; L.a += nu; }
  w.food = Math.round((w.food - ng) * 100) / 100; gl(w, 'g', ng); L.g += ng; L.yg += ng;
  w.hides = (w.hides || 0) + got.h; L.x = Math.round((L.x + got.x) * 1000) / 1000; L.s = Math.round((L.s + got.s) * 1000) / 1000; L.am += got.a;
  for (const k of ['h', 's', 'x', 'a']) L.got[k] += got[k];
  if (L.fq === 0 && L.yg >= LAND_FED && L.fed !== y) {
    L.fed = y; foMood(w, 1);
    if (w.raid && w.raid.n) log(w, `${w.name} has sent ${L.yg} grain over to the far isle this summer at the jetty. Nobody there will need to come for the granary by night this year.`, 'good');
  }
  const paid = [nj && plural(nj, 'jar', 'jars'), nu && plural(nu, 'jug of ale', 'jugs of ale'), ng && `${ng} grain`].filter(Boolean);
  const pay = paid.length > 1 ? paid.slice(0, -1).join(', ') + ' and ' + paid[paid.length - 1] : paid[0] || 'a promise';
  const dear = L.fq === 0 ? ` It is a thin year over there and grain is dear: ${head} keeps looking up at the granaries.` : L.fq === 3 ? ' The far isle has had a good harvest, and its grain-sacks are full; it drives a hard bargain.' : '';
  L.last = { t: w.t, nm: who, txt: `${landGoods(got)} for ${pay}` };
  if (B.mk && w.mkt) w.mkt.ft = `${who} got ${L.last.txt}`;
  if (L.y === 1 && L.n > 1 && L.fq !== 2) log(w, `Word comes over with the boat: the far isle has had a ${landWord(L.fq)} harvest this year.`, 'info');
  const hh = B.gs[0] && B.gs[0].sex === 'f' ? 'her' : 'his';
  const feel = saved >= 3 ? ` ${head} throws up ${hh} hands: ${who} has knocked ${saved} grain off the price.` : saved <= -2 ? ` ${head} talks ${who} up: it costs ${-saved} grain more than it should have.` : '';
  const F = w.isle && w.isle.fo;
  if (F && L.fq === 0 && saved >= 3 && F.hb !== y) { F.hb = y; foMood(w, -1, `the hungry summer ${who} beat their traders down at the jetty`); } // a hard bargain is remembered in a hungry year
  const heapy = hg > 0 && L.hp > hg ? ` ${hg === ng ? 'All of the grain' : `${hg} of the grain`} comes off the open heap${musty ? ', and the musty smell knocks the price down' : ''}.` : '';
  log(w, `${who} haggles with ${head} ${B.mk ? 'at the far-isle trestle on the green and carries home' : 'under the lean-to at the jetty and comes back up the beach with'} ${landGoods(got)}, for ${pay}.${dear}${heapy}${feel}`, 'good');
  if (got.x && L.got.x === got.x) { log(w, `The new axe head is lashed to a handle the same evening. It is a hard, fine-grained grey stone that the island does not have, and it bites twice as deep as the old flints.`, 'good'); }
  if (got.s && L.got.s === got.s) log(w, 'The salt is rubbed into the meat and the split fish and they are packed down in the jars. Salted, they keep twice as long.', 'good');
}
function barterDone(w, p, t, pop) {
  if (!w.land || !w.land.cur) return;
  landTrade(w, p);
  pop('traded', 'good');
}
function jettyTask(w, p, c) {
  const L = w.land;
  if (!L || L.b >= LAND_WORK || c.season === 3 || c.hour < 8 || c.hour > 15) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'storm' || wx === 'snow' || wx === 'fog') return null;
  const a = ageY(w, p);
  if (a < 15 || a > 55) return null;
  const key = w.res.lj0 == null ? 'lj0' : w.res.lj1 == null ? 'lj1' : null;
  return key ? { k: 'jetty', key, x: L.bx, y: L.by, h: 4 } : null;
}
function jettyDone(w, p, t, pop) {
  const L = w.land;
  if (!L || L.b >= LAND_WORK) return;
  L.b++;
  pop('+post', 'wood');
  if (L.b === LAND_WORK) log(w, `${p.name} pegs down the last plank at the end of the jetty and walks out along it over the water. It holds. Now the far isle can come any calm summer morning.`, 'good');
}
export function landSummary(w) {
  const L = w.land, B = L.cur, T = traderOf(w), tsk = T ? Math.floor(skillOf(T, 'trade')) : 0, rate = Math.round(landRate(w) * haggle(tsk) * 100) / 100, pr = {};
  for (const k of ['h', 's', 'x', 'a']) pr[k] = Math.round(LAND_PRICE[k] / rate);
  return {
    built: landBuilt(w), work: Math.round((L.b / LAND_WORK) * 100), building: w.people.filter((p) => !p.dead && p.task && p.task.k === 'jetty').length,
    boat: B ? B.st : null, traders: B ? B.gs.length : 0, cargo: B && !B.done ? B.br : null, bartering: !!(B && w.people.some((p) => !p.dead && p.task && p.task.k === 'barter')),
    boats: L.n, boatsYear: L.y, grain: L.g, grainYear: L.yg, jars: L.j, jugs: L.a, got: L.got,
    salt: Math.round(L.s * 10) / 10, axes: Math.round(L.x * 100) / 100, amber: L.am, worn: w.people.filter((p) => !p.dead && p.am).length,
    year: landWord(L.fq), rate, prices: pr, fed: L.fed === clock(w.t).year, last: L.last, nm: L.nm,
    trader: T ? T.name : null, traderId: T ? T.id : null, traderSkill: tsk, traderNo: L.tk, haggled: Math.round(L.sv), haggledYear: Math.round(L.ys),
    heapSold: L.hp || 0, heapYear: L.yh || 0, pan: w.pan ? panSummary(w) : null,
  };
}
// ---------- the salt pan ----------
// The far isle's salt comes only with the summer boats, and the meat and fish use it up by late winter, so every spring
// the stores spoil at the full rate again. The first clear spring day with the salt gone, the trader (or the eldest)
// finds the sun has dried a rock pool to a white rind, and a pan is dug on the sand by the jetty and lined with clay.
// The spring tides (new and full moon) fill it; each dry day takes the brine nearer a crust (more in summer heat);
// rain thins it, a storm washes it out, and rain on a crust left lying melts it back. When the crust is ready, one
// pair of hands rakes it up into a basket for the jetty store (w.land.s), the same salt the far isle sells. A storm
// tide fills the pan with sand and it has to be dug out again.
// w.pan { x, y tile on the sand, nm who thought of it, at when, b spells of digging done, st 0 empty | 1 brine |
//   2 crust, d drying done, n baskets raked ever, yy this year, f fills, k rakes, wa brines lost to rain and storm,
//   ml crusts melted, sc storm tides that sanded it }; yearly `saltMade`
export const PAN_WORK = 4;       // spells of digging and clay-lining (and of digging the sand out after a storm tide)
export const PAN_DRY = 10;       // drying a brine needs before it crusts
const PAN_SUN = [1, 2, 1, 0];    // a clear day's drying, by season; a heatwave dries 3, a cold dry wind 1
const PAN_RAIN = 4;              // a rain or snow day thins the brine by this much
const PAN_YIELD = 1;             // baskets of salt in one crust
const PAN_CAP = 24;              // with this much salt in the store, the crust is left on the pan
const PAN_REDIG = 2;             // spells of the digging undone by a storm tide
const PAN_SPELL = 4;             // hours in a spell of digging
const PAN_RAKE = 3;              // hours to rake up a crust
const PAN_FRESH = () => ({ b: 0, st: 0, d: 0, n: 0, yy: 0, f: 0, k: 0, wa: 0, ml: 0, sc: 0 });
const panBuilt = (w) => !!(w.pan && w.pan.b >= PAN_WORK);
// a sand tile beside the sea, a few steps along from the jetty, clear of the lean-to, the dugout and the watch fire
function panSite(w, L) {
  const st = landStall(L), sx = Math.floor(st.x), sy = Math.floor(st.y), K = w.canoe, Wt = w.watch;
  let best = null, bd = 1e9;
  for (let y = L.by - 6; y <= L.by + 6; y++) for (let x = L.bx - 6; x <= L.bx + 6; x++) {
    if (!inMap(x, y) || tile(w, x, y) !== T.SAND) continue;
    if ((x === L.bx && y === L.by) || (x === sx && y === sy) || (K && x === K.bx && y === K.by) || (Wt && x === Wt.x && y === Wt.y)) continue;
    const dd = (x - L.bx) * (x - L.bx) + (y - L.by) * (y - L.by);
    if (dd < 4 || dd >= bd) continue;
    let sea = false;
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inMap(x + ax, y + ay) && tile(w, x + ax, y + ay) === T.WATER) sea = true;
    if (sea && lineOfLand(w, L.bx + 0.5, L.by + 0.5, x + 0.5, y + 0.5)) { bd = dd; best = { x, y }; }
  }
  return best;
}
function learnPan(w, c, L) {
  const s = panSite(w, L);
  if (!s) return;
  const T0 = traderOf(w), who = T0 && tradeOk(w, T0) ? T0 : elder(w), nm = who ? who.name : 'The eldest';
  w.pan = { x: s.x, y: s.y, nm: who ? who.name : null, at: w.t, ...PAN_FRESH() };
  if (!w.techs.includes('saltpan')) w.techs.push('saltpan');
  const clay = w.pot ? "clay from the potter's bank" : 'clay dug from the stream bank';
  milestone(w, `The last of the far isle's salt went into the meat in the winter, and no trading boat will come before the summer. ${nm} goes down past the jetty with the empty basket and stops at a rock pool above the tide line: the sun has dried the sea in it to a white rind round the edge. ${who ? Cap(pron(who)) : 'The eldest'} scrapes it up with a thumbnail and tastes it. ` +
    `It is salt, the same as the far isle's, only greyer. A shallow pan is to be scraped out of the sand beside the jetty and puddled with ${clay}; the spring tides will fill it and the sun will do the rest. ${w.name} learns to make its own salt.`);
}
function panDay(w, c, wx) {
  const L = w.land;
  if (!w.pan) {
    if (L.b >= LAND_WORK && c.season === 0 && L.s < 1 && L.got.s > 0 && (wx === 'clear' || wx === 'heat')) learnPan(w, c, L);
    return;
  }
  const P = w.pan;
  if (c.doy === 0) P.yy = 0;
  if (P.b < PAN_WORK) return;
  const wet = wx === 'rain' || wx === 'snow';
  if (P.st === 0) {
    if (c.season < 3 && springTide(c.day) && wx !== 'storm') { P.st = 1; P.d = 0; P.f++; } // the sea let in over the lip at high water
    return;
  }
  if (P.st === 1) {
    if (wx === 'storm') { if (P.d > PAN_RAIN) P.wa++; P.d = 0; return; } // rain and spray beat the brine back to plain sea water
    if (wet) { P.d = Math.max(0, P.d - PAN_RAIN); return; }
    P.d += wx === 'heat' ? 3 : wx === 'cold' ? 1 : wx === 'clear' ? PAN_SUN[c.season] : 0;
    if (P.d >= PAN_DRY) {
      P.st = 2;
      if (!P.k) log(w, `The brine in the salt pan has gone thick and still, and this morning there is a grey-white crust across it that cracks like thin ice under a finger.`, 'good');
    }
    return;
  }
  if (wet || wx === 'storm') { // the crust left lying melts back into brine
    P.st = 1; P.d = PAN_DRY - PAN_RAIN; P.ml++;
    if (P.ml === 1) log(w, `Rain falls on the salt pan before anyone has raked it, and by noon the crust has gone back to grey water. The next one will be raked the morning it forms.`, 'info');
  }
}
// a storm tide comes over the beach: the pan is filled with sand
function panSanded(w, R, lv) {
  const P = w.pan;
  if (!P || P.b < PAN_WORK - PAN_REDIG || R[idx(P.x, P.y)] > lv) return '';
  P.b = Math.min(P.b, PAN_WORK - PAN_REDIG); P.st = 0; P.d = 0; P.sc++;
  return ' The salt pan is buried in wet sand and its clay lip torn open.';
}
function panTask(w, p, c) {
  const P = w.pan;
  if (!P || c.hour < 7 || c.hour > 15 || w.res.sp != null) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'rain' || wx === 'storm' || wx === 'snow' || wx === 'fog') return null;
  const a = ageY(w, p);
  if (a < 15 || a > 60) return null;
  if (P.b < PAN_WORK) return c.season < 3 ? { k: 'pan', key: 'sp', x: P.x, y: P.y, h: PAN_SPELL } : null;
  if (P.st === 2 && w.land.s < PAN_CAP) return { k: 'pan', key: 'sp', x: P.x, y: P.y, h: PAN_RAKE, r: 1 };
  return null;
}
function panDone(w, p, t, pop) {
  const P = w.pan, L = w.land;
  if (!P || !L) return;
  if (!t.r) {
    if (P.b >= PAN_WORK) return;
    P.b++;
    pop('digging', 'wood');
    if (P.b === PAN_WORK) {
      if (P.sc) log(w, `${p.name} digs the last of the storm's sand out of the salt pan and pats its clay lip back into shape. The next spring tide can fill it again.`, 'good');
      else log(w, `${p.name} smooths the last of the wet clay over the floor of the pan with the flat of a hand and cuts a gap in its seaward lip, stopped with a turf. At the next spring tide the sea will be let in.`, 'good');
    }
    return;
  }
  if (P.st !== 2) return;
  P.st = 0; P.d = 0; P.k++; P.n += PAN_YIELD; P.yy += PAN_YIELD;
  L.s = Math.round((L.s + PAN_YIELD) * 1000) / 1000;
  pop('+salt', 'good');
  if (P.k === 1) milestone(w, `${p.name} scrapes the crust off the salt pan with a wooden rake and heaps it at the edge to drain: a whole basket, grey and gritty and bitter at the back of the tongue, but salt. It goes up the beach to the store under the lean-to, beside what is left of the far isle's. From now on ${w.name} has salt of its own when the boats stop coming.`);
  else if (P.n === 25 || P.n === 100 || P.n === 250) log(w, `${P.n} baskets of salt have been raked off the pan by the jetty.`, 'info');
}
export function panSummary(w) {
  const P = w.pan;
  return { built: P.b >= PAN_WORK, work: Math.round((P.b / PAN_WORK) * 100), st: P.st, dry: Math.min(100, Math.round((P.d / PAN_DRY) * 100)), n: P.n, y: P.yy,
    k: P.k, lost: P.wa + P.ml, sc: P.sc, nm: P.nm, at: (w.people.find((q) => !q.dead && q.task && q.task.k === 'pan') || {}).name || null,
    raking: w.people.some((q) => !q.dead && q.task && q.task.k === 'pan' && q.task.r), full: w.land.s >= PAN_CAP };
}
// a bride is given a string of amber from the far isle, if there is one in the house of the eldest
function amberBride(w, f) {
  if (!w.land || w.land.am < 1 || f.am) return '';
  w.land.am--; f.am = 1;
  return ` A string of amber from the far isle is hung round ${f.name}'s neck.`;
}

// ---------- word over the water ----------
// When a grown islander has nobody on the island to marry (all widowed, or too many girls and too few boys of an
// age), the eldest asks the traders at the jetty to carry word home. A boat some weeks later may bring somebody
// from the far isle to meet them, who stays and is joined at the fire. One such joining a year.
// L.ask {id, d, by}: who word went over for, the day, and who sent it. L.wy: year of the last joining, L.wd: how many.
const WORD_WAIT = 20;    // days before an answer can come back over the water
const WORD_MATCH = 0.5;  // chance the first boat after that brings somebody; otherwise the answer is no, for this year
function wordFit(w, p) {
  if (!p || p.dead || p.partner != null || p.home == null || isLost(w, p) || inLove(w, p) || vigilShy(p)) return false;
  const a = ageY(w, p);
  return a >= 18 && a <= 45 && alone(w, p);
}
export const wordFor = (w) => (w.land && w.land.ask ? w.land.ask.id : null);
function wordSend(w, B) {
  const L = w.land, y = clock(w.t).year;
  if (L.wy === y || B.gs.some((g) => g.wb != null)) return;
  if (L.ask && wordFit(w, w.people.find((o) => o.id === L.ask.id))) return;
  L.ask = null;
  if (w.food < w.people.length * 250) return;
  let p = null;
  for (const o of w.people) if (wordFit(w, o) && (!p || o.born < p.born)) p = o; // the one who has waited longest
  if (!p) return;
  const e = elder(w), head = B.gs[0] ? B.gs[0].nm : 'the traders';
  L.ask = { id: p.id, d: dayNo(w), by: e ? e.name : p.name };
  log(w, e && e !== p
    ? `${e.name} takes ${head} aside at the jetty and asks a favour: to carry word home that ${p.name}, ${Math.floor(ageY(w, p))}, has nobody on ${w.name} to marry.`
    : `${p.name} takes ${head} aside at the jetty and asks a favour: to carry word home that there is nobody on ${w.name} for ${p.sex === 'f' ? 'her' : 'him'} to marry.`, 'love');
}
function wordMatch(w, c) {
  const L = w.land, A = L.ask;
  if (!A || L.wy === c.year || dayNo(w) - A.d < WORD_WAIT) return null;
  const p = w.people.find((o) => o.id === A.id);
  if (!wordFit(w, p)) { L.ask = null; return null; }
  if (rnd(w) >= WORD_MATCH) { // the answer comes back with this boat: not this year
    L.ask = null; L.wy = c.year;
    log(w, `The traders bring an answer to the word ${A.by === p.name ? `${p.name} sent` : `sent for ${p.name}`}: nobody on the far isle will come over this year.`, 'info');
    return null;
  }
  const a = Math.floor(ageY(w, p)), sex = p.sex === 'f' ? 'm' : 'f';
  const ga = sex === 'f' ? Math.min(38, Math.max(18, a - 2 - ri(w, 10))) : Math.min(50, Math.max(18, a - 1 + ri(w, 8)));
  return { nm: makeName(w), sex, a: ga, wb: p.id };
}
function wordWed(w, B, c) {
  const L = w.land, g = B.gs.find((o) => o.wb != null), p = w.people.find((o) => o.id === g.wb);
  delete g.wb;
  if (!wordFit(w, p)) {
    log(w, `${g.nm} came over on the boat to meet ${p && !p.dead ? p.name : 'somebody who is no longer here'}, and goes home again with the traders.`, 'info');
    if (L.ask && L.ask.id === (p && p.id)) L.ask = null;
    return;
  }
  const q = addPerson(w, g.sex, g.a, null, null, null);
  q.name = g.nm; q.x = q.px = g.x; q.y = q.py = g.y; q.fi = c.year;
  q.partner = p.id; p.partner = q.id;
  if (occupants(w, p.home) < HOUSE_CAP) q.home = p.home;
  else (p.sex === 'f' ? p : q).wants = true;
  B.gs.splice(B.gs.indexOf(g), 1);
  const by = L.ask ? L.ask.by : null;
  L.wy = c.year; L.wd = (L.wd || 0) + 1; L.ask = null;
  if (w.isle) w.isle.wed++;
  const amber = amberBride(w, p.sex === 'f' ? p : q);
  if (L.wd === 1) milestone(w, `The word ${by && by !== p.name ? `${by} sent` : 'that went'} over with the traders has gone round the far isle. This morning's boat brings ${g.nm}, ${g.a}, who has come to meet ${p.name}. ` +
    `The two of them walk up and down the beach all afternoon, and when the traders go back down the planks at evening ${g.nm} does not go with them. ${g.nm} and ${p.name} are joined at the fire that night.${amber} ` +
    `Now, when somebody on ${w.name} has nobody to marry, word goes over the water with the boats.`);
  else log(w, `${g.nm} of the far isle came over on the trading boat to meet ${p.name}, and stays. They are joined at the fire that evening.${amber}`, 'love');
}

// ---------- market day ----------
// Once the jetty is busy and the houses swap among themselves, the island fixes a day for it: the day of the full moon,
// every month. In the morning trestles go up on the green round the hearth, a stall for each trade that has something to
// spare, with the master behind it, and in the boat season one for the far isle, whose dugout comes in for the market
// whether or not it was due. Every lived-in house sends someone over during the day: to buy what the house is short of,
// at four fifths of the usual price, or only to look round the stalls and hear the news. The old sit by the hearth to
// watch. Fog, a storm or snow put it off a day; a storm or snow the day after as well puts it off to the next full moon.
// In the week before, a house waits for the market rather than swap at the trade house door (blankets in winter excepted).
// w.mkt { at, nm, n markets ever, y this year, ys swaps at market this year, yg grain paid there this year,
//   d day of the market under way (-1), pp day it was put off to, st [{k 'j'|'c'|'a'|'f', x, y, id keeper}],
//   tk {j, c, a, b} today (b only looked round), hv [house ids been today], far 1 if the far isle has a stall today,
//   last {d, h houses, tk, far} }
const MKT_MOON = 15;          // day of the moon (the full moon)
const MKT_PLAN = 1;           // hour the day is settled on (the far isle sets out by the full moon to be there by morning)
const MKT_FROM = 8, MKT_TO = 16; // hour the trestles go up, hour they come down
const MKT_PRICE = 0.8;        // of the usual price, at the market
const MKT_SWAPS = 10;         // swaps between the houses before anyone thinks of a fixed day
const MKT_WAIT = 7;           // days before the market that a house holds off swapping at the trade house door
const MKT_JUGS = 2;           // jugs a house takes home from the market to keep on the shelf
const mktOn = (w, c) => !!(w.mkt && w.mkt.d === c.day && c.hour >= MKT_FROM && c.hour < MKT_TO);
const mktBad = (wx) => wx === 'storm' || wx === 'snow' || wx === 'fog'; // rain does not stop it
// the far isle can come today: in the boat season, calm, nothing else going on at sea
const landCan = (w, c) => landBuilt(w) && c.doy >= LAND_FROM && c.doy <= LAND_TO && landCalm(w.wx ? w.wx.k : 'clear') && !(w.fest && w.fest.on === c.day) &&
  !(w.isle && (w.isle.boat || w.isle.feud >= c.year)) && !(w.raid && w.raid.cur) && !w.land.cur;
// open grass round the hearth, nearest first, each trestle a couple of steps from the next
function mktSpots(w, n) {
  const fx = w.fire.x, fy = w.fire.y, cand = [];
  for (let y = fy - 4; y <= fy + 4; y++) for (let x = fx - 4; x <= fx + 4; x++) {
    const dd = d2(x, y, fx, fy);
    if (dd < 4 || dd > 20 || !inMap(x, y) || (tile(w, x, y) !== T.GRASS && tile(w, x, y) !== T.ROAD)) continue;
    if (w.spring && x === w.spring.x && y === w.spring.y) continue;
    cand.push({ x, y, s: dd + hash(x, y, w.seed + 211) });
  }
  cand.sort((a, b) => a.s - b.s);
  const out = [];
  for (const o of cand) {
    if (out.length >= n) break;
    if (out.some((q) => d2(q.x, q.y, o.x, o.y) < 5)) continue;
    out.push({ x: o.x, y: o.y });
  }
  return out;
}
// which trades have something for the trestles today, and who stands behind each
function mktTrades(w) {
  const out = [];
  const ok = (m) => m && !m.sick && !m.hurt && ageY(w, m) < 70;
  const P = w.pot, pm = P && aliveId(w, P.id);
  if (ok(pm) && houseOf(w, pm) && P.j >= 1 && P.j > storeJars(w)) out.push({ k: 'j', id: pm.id });
  const L = w.loom, lm = L && aliveId(w, L.id), lb = houseOf(w, lm);
  if (ok(lm) && lb && goodsOf(lb).c > BLANKET_HOUSE) out.push({ k: 'c', id: lm.id });
  const A = w.ale, am = A && aliveId(w, A.id);
  if (ok(am) && houseOf(w, am) && A.a >= aleKeep(w) + 1) out.push({ k: 'a', id: am.id });
  return out;
}
function mktOpen(w, c) {
  const M = w.mkt, tr = mktTrades(w), far = landCan(w, c);
  if (!tr.length && !far) return false;
  const sp = mktSpots(w, tr.length + (far ? 1 : 0));
  if (!sp.length) return false;
  if (far) tr.unshift({ k: 'f', id: null });
  M.st = tr.slice(0, sp.length).map((o, i) => ({ k: o.k, x: sp[i].x, y: sp[i].y, id: o.id }));
  M.far = M.st.some((s) => s.k === 'f') ? 1 : 0;
  M.d = c.day; M.tk = { j: 0, c: 0, a: 0, b: 0 }; M.hv = [];
  M.n++; M.y++;
  return true;
}
function learnMarket(w, c) {
  const who = elder(w);
  w.mkt = { at: w.t, nm: who ? who.name : null, n: 0, y: 0, ys: 0, yg: 0, d: -1, pp: -1, st: [], tk: { j: 0, c: 0, a: 0, b: 0 }, hv: [], far: 0, ft: null, last: null };
  if (!mktOpen(w, c)) { w.mkt = null; return; }
  const M = w.mkt, names = M.st.map((s) => (s.k === 'f' ? 'the far isle' : aliveId(w, s.id).name));
  milestone(w, `${who ? who.name : 'The eldest'} says it at the hearth: the boats come when they like, the houses send over to the trade houses when they are short, and half the time nobody knows who has what. ` +
    `From now on, on the day of the full moon, everything will be brought to the green. This morning trestles go up round the fire for ${names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0]}, and every house sends someone over. ${w.name} holds its first market day.`);
}
function mktHour(w, c) {
  const M = w.mkt, wx = w.wx ? w.wx.k : 'clear';
  if (c.hour === MKT_PLAN) {
    if (M && c.doy === 0) { M.y = 0; M.ys = 0; M.yg = 0; }
    const due = moonAge(c.day) === MKT_MOON || (M && M.pp === c.day);
    if (!due) return;
    if (!M) {
      if (moonAge(c.day) === MKT_MOON && landBuilt(w) && w.land.n >= 1 && w.swap && w.swap.n >= MKT_SWAPS && !mktBad(wx) && !(w.fest && w.fest.on === c.day)) learnMarket(w, c);
      return;
    }
    if (w.fest && w.fest.on === c.day) return; // midsummer is market enough
    if (M.pp !== c.day && mktBad(wx)) {
      M.pp = c.day + 1;
      log(w, `It is the day of the full moon, but ${wx === 'snow' ? 'snow is coming down' : wx === 'storm' ? 'a storm is blowing' : 'fog lies thick on the green'}. The trestles stay leaning against the walls: the market waits for tomorrow.`, 'info');
      return;
    }
    if (wx === 'storm' || wx === 'snow') { log(w, `The ${wx} holds a second day. There will be no market this month.`, 'info'); return; } // rain or fog the next day: they hold it anyway
    mktOpen(w, c);
    return;
  }
  if (!M || M.d !== c.day || c.hour !== MKT_TO) return;
  const k = M.tk, sold = [k.c && plural(k.c, 'blanket', 'blankets'), k.j && plural(k.j, 'jar', 'jars'), k.a && plural(k.a, 'jug of ale', 'jugs of ale')].filter(Boolean);
  const far = M.ft || null;
  M.last = { d: c.day, h: M.hv.length, tk: { ...k }, far };
  if (M.n > 1 && (sold.length || M.far)) log(w, `The trestles come down off the green. ${plural(M.hv.length, 'house', 'houses')} came to the market${sold.length ? `; ${sold.length > 1 ? sold.slice(0, -1).join(', ') + ' and ' + sold[sold.length - 1] : sold[0]} changed hands` : ', but nobody needed anything'}${M.far ? (far ? '. The far-isle traders pack up lighter than they came' : ". The far-isle traders carry everything back down to their boat") : ''}.`, 'info');
  M.d = -1; M.st = []; M.hv = []; M.far = 0; M.ft = null;
}
// a house that has not been yet sends someone over: to the stall for what it is short of, or only to look round
function mktVisit(w, p, c) {
  const M = w.mkt;
  if (!mktOn(w, c) || c.hour < MKT_FROM + 1 || c.hour >= MKT_TO - 1 || !M.st.length) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'storm' || wx === 'snow') return null;
  const a = ageY(w, p);
  if (a < 14 || a > 64 || p.sick || p.hurt) return null;
  const hb = houseOf(w, p);
  if (!hb || M.hv.includes(hb.id) || w.res['sw' + hb.id] != null) return null;
  if (M.st.some((s) => s.id === p.id)) return null; // minding a stall of their own
  const g = goodsOf(hb), keeperAt = (k) => M.st.find((s) => s.k === k && s.id != null);
  let s = null, q = 'b';
  for (const k of ['c', 'j', 'a']) {
    const st = keeperAt(k);
    if (!st) continue;
    const m = aliveId(w, st.id), mb = houseOf(w, m);
    if (!m || mb === hb) continue;
    if (k === 'c' ? g.c < BLANKET_HOUSE && goodsOf(mb).c > BLANKET_HOUSE : k === 'j' ? g.j < HOUSE_JARS && w.pot && w.pot.j >= 1 : g.a < MKT_JUGS && w.ale && w.ale.a >= 1) { s = st; q = k; break; }
  }
  if (!s) s = M.st[(hb.id + c.day) % M.st.length];
  M.hv.push(hb.id);
  const m = s.id != null ? aliveId(w, s.id) : null;
  const mh = m && houseOf(w, m);
  return { k: 'swap', key: 'sw' + hb.id, x: s.x, y: Math.round((s.y + 0.7) * 100) / 100, h: q === 'b' || !mh ? 2 : 1, q: mh ? q : 'b', s: mh ? mh.id : -1, hb: hb.id, sn: m ? m.name : 'the far isle', mk: 1 };
}
// the master goes to the trestle and stays behind it until the market is over
function stallTask(w, p, c) {
  const M = w.mkt;
  if (!mktOn(w, c) || c.hour >= MKT_TO - 1) return null;
  const s = M.st.find((o) => o.id === p.id);
  if (!s || p.sick || p.hurt) return null;
  return { k: 'stall', key: 'mk' + s.k, x: s.x, y: Math.round((s.y - 0.35) * 100) / 100, h: Math.max(1, MKT_TO - c.hour - 1), q: s.k };
}
// the far-isle traders mind their own trestle on market day
const farStall = (w) => (w.mkt && w.mkt.far ? w.mkt.st.find((s) => s.k === 'f') : null);
const mktBrowse = (w, p, t, pop) => { if (w.mkt) w.mkt.tk.b++; pop('news', 'muted'); };
export function mktSummary(w) {
  const M = w.mkt, c = clock(w.t), on = mktOn(w, c);
  let next = (MKT_MOON - moonAge(c.day) + MOON_DAYS) % MOON_DAYS;
  if (next === 0 && (c.hour >= MKT_FROM || M.d === c.day)) next = MOON_DAYS;
  if (M.pp > c.day) next = M.pp - c.day;
  return {
    on, n: M.n, y: M.y, ys: M.ys, yg: M.yg, next, far: !!M.far, houses: on ? M.hv.length : 0, homes: landHomes(w), tk: on ? M.tk : null, last: M.last, nm: M.nm,
    stalls: on ? M.st.map((s) => { const m = s.id != null ? aliveId(w, s.id) : null; return { k: s.k, x: s.x, y: s.y, nm: m ? m.name : null, at: !!(m && m.task && m.task.k === 'stall' && m.x === m.task.x + 0.5 && m.y === m.task.y + 0.5) }; }) : [],
    put: M.pp > c.day,
  };
}

// ---------- incomers ----------
// The far isle is small and stony. Some springs a household there has nothing left to stay for: a thin year, a house
// burnt in the winter, a man lost at sea, a match the girl's father will not allow. Once the far isle knows Hais well,
// such a household may load its dugout and come over by day, in the hungry gap between the snow and the sowing.
// A rich, half-empty island takes them in; they sleep where there is room until a house is raised for them, and
// the dugout they came in is broken up for its roof-beams.
// w.inc: n households taken in, p people ever, y year the last came, on day one is due, cur the boat
// {bx, by, lx, ly, sx, sy, x, y, px, py, st 'in'|'beached', gs [{nm, sex, a, r role 'm'|'f'|'c'}], k kind, why, d, ids},
// last {nm, n, y}. p.fi is the year an islander came over.
const INC_FROM = 6;          // not before this year
const INC_VISITS = 2;        // and not before the far isle has been to midsummer this often
const INC_ODDS = 0.3;        // chance each spring that a household makes up its mind (x INC_LEAN in a thin year there)
const INC_LEAN = 2;
const INC_GAP = 3;           // years between households
const INC_FOOD = 160;       // grain in store per head before the eldest says there is room
const INC_POP = 70;          // a crowded island has no room, and its own young are leaving
const INC_DAY = 12;          // the first day of spring they might set out, and the window after it
const INC_WIN = 45;
const INC_SAIL = 9;          // hour the boat comes into sight
const INC_WOOD = 10;         // timber the broken-up dugout gives
const INC_BEACHED = 3;       // days it lies on the sand first
export const incBoat = (w) => (w.inc && w.inc.cur) || null;
function incDay(w, c) {
  const I = w.inc;
  if (I && I.cur && I.cur.st === 'beached' && c.day >= I.cur.d + INC_BEACHED) { // the dugout is broken up for roof-beams
    logsIn(w, INC_WOOD);
    log(w, `The dugout ${I.cur.nm} came over in is dragged up the beach and broken up. Its sides will be roof-beams.`, 'info');
    I.cur = null;
  }
  if (c.doy !== INC_DAY || !w.isle || w.isle.n < INC_VISITS || c.year < INC_FROM) return;
  if (I && (I.cur || c.year - I.y < INC_GAP)) return;
  if (w.isle.feud >= c.year || w.people.length >= INC_POP || w.food < w.people.length * INC_FOOD) return;
  const lean = !!(w.raid && w.raid.lean === c.year - 1); // the thin year was last year; this is the hungry spring after it
  const F = w.isle.fo, full = !!(F && F.p >= 90); // a crowded far isle has no ground left for its younger sons
  if (rnd(w) >= INC_ODDS * (lean ? INC_LEAN : 1) * (full ? 1.5 : 1) * (F && F.m < 0 ? 0.5 : 1)) return;
  w.inc ||= { n: 0, p: 0, y: 0, on: null, cur: null, last: null };
  w.inc.on = c.day + 1 + ri(w, INC_WIN);
  w.inc.lean = lean ? 1 : 0;
}
// hour by hour on the day: the boat comes in, and the household walks up the beach
function incHour(w, c) {
  const I = w.inc, h = c.hour;
  if (!I.cur) {
    if (h !== INC_SAIL) return;
    const wx = w.wx ? w.wx.k : 'clear';
    if (wx === 'storm' || wx === 'fog' || wx === 'snow') { I.on = c.day + 1; return; } // nobody crosses in that; they wait for a better day
    I.on = null;
    if (w.food < w.people.length * INC_FOOD * 0.6 || w.people.length >= INC_POP) return; // a bad spring here after all: they turn back unseen
    const L = landing(w);
    if (!L) return;
    incSail(w, c, L);
    return;
  }
  const B = I.cur;
  if (B.st !== 'in') return;
  B.px = B.x; B.py = B.y;
  if (moveToward(B, B.lx + 0.5, B.ly + 0.5, BOAT_SPEED)) incLand(w, c, B);
}
function incSail(w, c, L) {
  const kinds = [['house', 50], ['pair', 25], ['widow', 25]];
  let r = rnd(w) * 100, k = 'house';
  for (const [kk, n] of kinds) { if (r < n) { k = kk; break; } r -= n; }
  const gs = [];
  const fa = 20 + ri(w, 14);
  gs.push({ nm: makeName(w), sex: 'f', a: k === 'pair' ? 17 + ri(w, 5) : fa, r: 'f' });
  if (k !== 'widow') gs.push({ nm: makeName(w), sex: 'm', a: Math.max(18, gs[0].a - 2 + ri(w, 7)), r: 'm' });
  if (k !== 'pair') {
    const n = k === 'widow' ? 2 + ri(w, 2) : 1 + ri(w, 3);
    let age = ri(w, 3);
    for (let i = 0; i < n && age < gs[0].a - 16; i++) { gs.push({ nm: makeName(w), sex: rnd(w) < 0.5 ? 'f' : 'm', a: age, r: 'c' }); age += 2 + ri(w, 3); }
  }
  const mum = gs[0].nm, dad = gs[1] && gs[1].r === 'm' ? gs[1].nm : null;
  const why = k === 'pair' ? `${mum}'s father on the far isle would not have ${dad} for her, and the two of them took the old man's boat in the night`
    : k === 'widow' ? `${mum}'s man was lost at sea in the autumn, and the house she was left in is not hers`
      : I_WHY[w.inc.lean ? 0 : 1 + ri(w, I_WHY.length - 1)](mum, dad);
  w.inc.cur = { ...L, x: L.sx + 0.5, y: L.sy + 0.5, px: L.sx + 0.5, py: L.sy + 0.5, st: 'in', gs, k, why, d: c.day, nm: mum, ids: [] };
}
const I_WHY = [
  (m, d) => `the far isle had a thin year, and by the end of winter ${d}'s house had eaten its seed grain`,
  (m, d) => `${m} and ${d}'s house burnt down in the winter with everything in it`,
  (m, d) => `there is no more ground to clear on the far isle, and ${d} is a fourth son`,
  (m, d) => `${d} fell out with his brothers over their father's fields, and will not live beside them`,
];
function incLand(w, c, B) {
  const I = w.inc;
  B.st = 'beached'; B.d = c.day; B.px = B.x; B.py = B.y;
  let mum = null, dad = null;
  for (const g of B.gs) {
    const q = addPerson(w, g.sex, g.a, g.r === 'c' && mum ? mum.id : null, g.r === 'c' && dad ? dad.id : null, null);
    q.name = g.nm; q.x = q.px = B.bx + 0.5; q.y = q.py = B.by + 0.5; q.fi = c.year;
    if (g.r === 'f') mum = q;
    else if (g.r === 'm') dad = q;
    if (g.r !== 'c') q.cgi = 1; // they had the cough as children over there
    B.ids.push(q.id);
  }
  if (mum && dad) { mum.partner = dad.id; dad.partner = mum.id; mum.wants = true; }
  else if (mum) mum.wants = true;
  I.n++; I.p += B.gs.length; I.y = c.year;
  I.last = { nm: B.nm, n: B.gs.length, y: c.year };
  foPeople(w, -B.gs.length); foMood(w, 1);
  const kids = B.gs.filter((g) => g.r === 'c'), N = B.gs.length;
  const who = kids.length ? `${B.gs.filter((g) => g.r !== 'c').map((g) => g.nm).join(' and ')} with ${kids.length === 1 ? (kids[0].a < 2 ? 'a baby' : 'a child') : `${kids.length} children`}` : `${B.gs[0].nm} and ${B.gs[1].nm}, hardly grown`;
  B.gs = [];
  const el = elder(w), en = el ? el.name : 'The eldest';
  if (!w.techs.includes('incomers')) {
    w.techs.push('incomers');
    milestone(w, `In broad day a dugout comes in over the sea from the far isle, low in the water with bundles and a pot of embers, and ${N} people climb out onto the sand: ${who}. They have not come for a dance. ${Cap(B.why)}. ` +
      `${en} walks down to meet them, looks back at the full granaries and the empty ground beyond the fields, and says there is room on ${w.name}. They sleep where there is space until a house is raised for them. For the first time since the landing, ${w.name} has taken in new people.`);
  } else log(w, `A dugout from the far isle runs up on the beach by day: ${who}. ${Cap(B.why)}. ${en} says there is room, and they stay.`, 'good');
}

// ---------- raiders ----------
// The far isle has danced at the midsummer fire and seen the granaries. In a thin year there, the dugout comes
// back by night after the harvest, lands below the granary nearest the sea and creeps up to empty it.
// w.raid: n raids, g grain carried off ever, yg this year, d driven off, lean year of hunger, y year of the
// last raid, on the night chosen, cur the raid under way (the boat, rs raiders, ch islanders running after them).
// After a raid w.isle.feud holds the next year: no boat comes to that midsummer fire.
function raidYear(w, c) {
  const I = w.isle;
  const sent = (w.raid ? w.raid.yv || 0 : 0) + (w.land ? w.land.yg || 0 : 0); // grain that went over last year, given or traded
  if (w.raid) w.raid.yg = w.raid.yv = 0;
  if (!I || !I.n) return;
  w.raid ||= { n: 0, g: 0, yg: 0, d: 0, lean: 0, y: 0, on: null, cur: null, peace: 0, pg: 0, yv: 0, gift: 0 };
  isleYear(w, c, sent);
}

// ---------- the far isle's fortunes ----------
// The far isle has its own year: the same sea and much the same sky, but its own fields and its own stores. Good years
// fill its barns and its boats; two bad ones in a row empty them, and a hungry far isle either comes begging or, if it
// bears Hais a grudge, comes by night. What Hais does moves its mood: grain given or sold in a thin year, weddings and
// households taken in warm it; raiders driven off with brands, or a hard bargain in a hungry summer, sour it. Soured
// far enough, it shuts the sea for two or three years; then a peace feast at midsummer (or a gift rowed over in the
// dugout) opens it again.
// w.isle.fo { p people, g stores 0..FO_G, m mood toward Hais -FO_M..FO_M, q this year's harvest 0 thin..3 good, y year,
//   lean last famine year, run good harvests running, sh year the sea stays shut until, why what shut it, pf peace feast
//   year, ps year a peace gift was rowed over, gv help counted into next year's stores, h [[y, q, p, g, m]] }
const FO_G = 3, FO_M = 6, FO_HIST = 12;
const FO_PMIN = 30, FO_PMAX = 120;
const FO_DELTA = [-2, 0, 1, 1];         // stores after a thin, poor, fair, good harvest
export const FO_COME = [0.7, 0.85, 1, 1.35]; // x ISLE_COME at midsummer
const FO_TRADE = [1.5, 1, 1, 1.3];      // x LAND_COME: hungry or laden, they come more
const FO_SHUT = -3;                     // mood at which the sea is shut
const FO_RAID = 0;                      // a hungry far isle comes by night only if its mood is no better than this
const FO_HELP = 250;                    // grain sent over in a year that counts as a season's food for them
const FO_PEACE = 200;                   // grain rowed over in the dugout as a peace gift
const FO_PEACE_DAY = 40;                // a calm spring day for it
const foKin = (w) => Math.min(2, Math.floor(((w.isle.wed || 0) + (w.isle.gone || 0) + (w.inc ? w.inc.n : 0)) / 4));
const foShape = (w, q) => ({ p: 60, g: 2, m: foKin(w), q: q == null ? 2 : q, y: 0, lean: 0, ln: 0, run: 0, sh: 0, why: null, pf: 0, ps: 0, hb: 0, gv: 0, h: [] });
export const FO_STORE = ['bare', 'low', 'fair', 'full'];
export const foMoodWord = (m) => (m <= FO_SHUT ? 'angry' : m < 0 ? 'cool' : m === 0 ? 'wary' : m <= 2 ? 'friendly' : 'warm');
export const foShut = (w, y) => !!(w.isle && w.isle.fo && w.isle.fo.sh >= y);
function isleYear(w, c, sent) {
  const I = w.isle, F = I.fo || (I.fo = foShape(w)), R = w.raid;
  const own = 0.65 + SPELLS[spellOf(w)].crop + rnd(w) * 0.65; // their own fields under the same spell of years
  const hv = (w.harvest + own) / 2, q = hv < 0.8 ? 0 : hv < 0.93 ? 1 : hv < 1.15 ? 2 : 3;
  const help = F.gv + (sent >= FO_HELP * 3 ? 2 : sent >= FO_HELP ? 1 : 0);
  F.g = Math.max(0, Math.min(FO_G, F.g + FO_DELTA[q] + help)); F.gv = 0;
  F.q = q; F.y = c.year; F.run = q === 3 ? F.run + 1 : 0;
  const kin = foKin(w); // the mood drifts back to what kin on both shores make it, but not while the sea is shut
  if (F.m > kin) F.m--; else if (F.m < kin && !(F.sh >= c.year)) F.m++;
  const lean = F.g === 0 && q <= 1;
  if (lean) {
    F.ln = F.lean === c.year - 1 ? (F.ln || 1) + 1 : 1;
    F.lean = c.year; R.lean = c.year; F.m = Math.max(-FO_M, F.m - 1);
    F.p = Math.max(FO_PMIN, F.p - 2 - ri(w, 3));
    const ask = F.m > FO_RAID ? 'Its people will come begging this summer.' : `Its people are hungry, and there is no love lost between them and ${w.name}.`;
    log(w, F.ln === 1 ? `Word comes over the water that the far isle's harvest has failed and its barns are bare. ${ask}`
      : `A ${F.ln === 2 ? 'second' : F.ln === 3 ? 'third' : `${F.ln}th`} hungry year on the far isle: its barns were not filled last autumn either, and there are fewer of them now. ${ask}`, 'bad');
  } else {
    if (F.lean === c.year - 1 && F.ln >= 2) log(w, `The far isle has a harvest in its barns again, after ${F.ln} hungry years. There are about ${F.p} of them left over there.`, 'info');
    if (F.g >= 3 && q >= 2) F.p = Math.min(FO_PMAX, F.p + 1 + ri(w, 2));
  }
  if (F.run === 3) log(w, `The far isle has had three good harvests running. Its barns are full, there are more of them every year, and its boats come over laden.`, 'good');
  if (F.sh && F.sh === c.year - 1) { // the sea has been shut long enough: they will come to the midsummer fire again
    F.sh = 0; F.pf = c.year; F.m = Math.max(F.m, FO_SHUT + 2);
    log(w, `Over the winter the far isle's anger has cooled. A fisher out past the surf is hailed from one of their boats: they will come to the midsummer fire, and make peace there.`, 'good');
  }
  F.h.push([c.year, q, F.p, F.g, F.m]);
  if (F.h.length > FO_HIST) F.h.shift();
}
// something Hais did moves the far isle's mood; soured far enough, the sea is shut
function foMood(w, d, why) {
  const F = w.isle && w.isle.fo;
  if (!F) return;
  const y = clock(w.t).year;
  F.m = Math.max(-FO_M, Math.min(FO_M, F.m + d));
  if (d < 0 && F.m <= FO_SHUT && !(F.sh >= y)) {
    F.sh = y + 1 + ri(w, 2); F.why = why; F.pf = 0;
    w.isle.feud = Math.max(w.isle.feud || 0, F.sh);
    log(w, `Word comes from the far isle: after ${why}, no boat of theirs will come to ${w.name} until year ${F.sh + 1}, not for the dance and not to trade. ${w.land ? 'The jetty stands empty.' : ''}`.trim(), 'bad');
  }
}
// people moving between the shores
function foPeople(w, d) { const F = w.isle && w.isle.fo; if (F) F.p = Math.max(FO_PMIN, Math.min(FO_PMAX, F.p + d)); }
// while the sea is shut, the eldest may send grain over in the dugout on a calm spring day
function foPeaceDay(w, c) {
  const F = w.isle && w.isle.fo, K = w.canoe;
  if (!F || !(F.sh >= c.year) || F.ps === c.year || c.doy < FO_PEACE_DAY || c.season > 0 || !K || !K.ok || K.at != null) return;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx !== 'clear' || w.food < w.people.length * GIFT_KEEP + FO_PEACE) return;
  const e = elder(w), p = (K.hid != null && aliveId(w, K.hid)) || e;
  if (!p) return;
  F.ps = c.year;
  w.food = Math.round((w.food - FO_PEACE) * 100) / 100; gl(w, 'g', FO_PEACE);
  F.gv++; F.m = Math.min(FO_M, F.m + 3);
  const open = F.m > FO_SHUT;
  if (open) { F.sh = c.year - 1; w.isle.feud = c.year - 1; F.pf = c.year; }
  log(w, `${e && e !== p ? `${e.name} has ${FO_PEACE} grain sacked up, and ` : ''}${p.name} paddles it over the water to the far isle in the dugout, alone, with a green branch in the bow. ${open ? `${p.name} comes back at dusk with a branch of theirs: the far isle will come to the midsummer fire this year, and make peace there.` : `${p.name} comes back at dusk with the sacks taken but no answer.`}`, open ? 'good' : 'info');
}
// the finished granary nearest the sea
function raidTarget(w) {
  let best = null, bd = 1e9;
  for (const b of w.buildings) {
    if (b.kind !== 'granary' || b.progress < 1) continue;
    for (const i of w.shore || []) { const dd = d2(i % MAP, (i / MAP) | 0, b.x, b.y); if (dd < bd) { bd = dd; best = b; } }
  }
  return best;
}
function raidNight(w, c, wx) {
  const R = w.raid;
  if (R.lean !== c.year || R.gift === c.year || (w.land && w.land.fed === c.year) || R.cur || R.on != null || R.y === c.year) return;
  if (w.isle && w.isle.fo && w.isle.fo.m > FO_RAID) return; // friends who are hungry come begging by day
  if (!raidSeason(c) || wx === 'storm' || wx === 'snow') return;
  if (wx !== 'fog' && !moonDark(c.day)) return; // under a bright moon a boat is seen a mile off
  if (w.food < RAID_RICH || (w.isle && w.isle.boat) || !raidTarget(w)) return;
  if (rnd(w) < RAID_NIGHT * (wx === 'fog' ? RAID_FOG : 1)) { R.on = c.day; R.y = c.year; }
}
function raidHour(w, c) {
  const R = w.raid, h = c.hour;
  if (!R.cur) {
    if (h !== RAID_SAIL) return;
    R.on = null;
    const g = raidTarget(w), L = g && landAt(w, g.x, g.y, RAID_OUT);
    if (!L) return;
    const rs = [], n = 3 + ri(w, 3);
    for (let i = 0; i < n; i++) rs.push({ nm: makeName(w), x: L.sx + 0.5, y: L.sy + 0.5, px: L.sx + 0.5, py: L.sy + 0.5, k: 'boat', s: 0 });
    R.cur = { ...L, gx: g.x, gy: g.y, x: L.sx + 0.5, y: L.sy + 0.5, px: L.sx + 0.5, py: L.sy + 0.5, st: 'in', rs, ch: [], take: 0, drop: 0, woke: null, hurt: null, dog: null };
    return;
  }
  const C = R.cur;
  C.px = C.x; C.py = C.y;
  for (const r of C.rs) { r.px = r.x; r.py = r.y; }
  for (const o of C.ch) { o.px = o.x; o.py = o.y; }
  if (C.st === 'in') {
    if (watchSees(w, C)) return;
    if (moveToward(C, C.lx + 0.5, C.ly + 0.5, RAID_ROW)) {
      C.st = 'ashore';
      C.rs.forEach((r, k) => { // up the beach in a file, to crouch along the granary's front
        r.x = C.bx + 0.5; r.y = C.by + 0.5; r.k = 'walk';
        r.tx = C.gx + 0.15 + (k % 4) * 0.25; r.ty = C.gy + 1.15 + (k >> 2) * 0.35;
      });
    } else for (const r of C.rs) { r.x = C.x; r.y = C.y; }
    return;
  }
  if (C.st === 'ashore') {
    // creeping, they make no sound; at the door they do, and from first light anyone near the granary is seen
    if (C.rs.some((r) => r.k === 'wait' || (h >= RAID_DAWN && d2(r.x, r.y, C.gx + 0.5, C.gy + 0.5) < RAID_SEEN))) raidAlarm(w, C, h);
    if (C.st === 'ashore') {
      if (C.rs.every((r) => r.k === 'wait')) { // the door is forced and the sacks filled
        C.take = Math.max(0, Math.min(C.rs.length * RAID_CARRY, Math.floor(w.food * RAID_SHARE)));
        w.food = Math.round((w.food - C.take) * 100) / 100; gl(w, 'b', C.take);
        for (const r of C.rs) { r.k = 'back'; r.s = 1; }
        return;
      }
      for (const r of C.rs) {
        if (r.k === 'walk' && moveToward(r, r.tx, r.ty, RAID_SPEED)) r.k = 'wait';
        else if (r.k === 'back' && moveToward(r, C.bx + 0.5, C.by + 0.5, RAID_SPEED)) { r.k = 'boat'; r.x = C.x; r.y = C.y; }
      }
    }
  }
  if (C.st === 'flee') {
    for (const r of C.rs) if (r.k !== 'boat' && moveToward(r, C.bx + 0.5, C.by + 0.5, RAID_RUN)) { r.k = 'boat'; r.x = C.x; r.y = C.y; }
    C.ch.forEach((o, k) => moveToward(o, C.bx + 0.5 + (k - 1) * 0.6, C.by + 0.5 + (C.by > w.fire.y ? -1 : 1), GUEST_SPEED));
  }
  if ((C.st === 'ashore' || C.st === 'flee') && C.rs.every((r) => r.k === 'boat')) { raidOver(w, C); return; }
  if (C.st === 'out') {
    if (C.ch.length) C.ch.forEach((o, k) => moveToward(o, C.bx + 0.5 + (k - 1) * 0.6, C.by + 0.5 + (C.by > w.fire.y ? -1 : 1), GUEST_SPEED));
    if (moveToward(C, C.sx + 0.5, C.sy + 0.5, BOAT_SPEED)) {
      if (C.tell && h < 6) C.st = 'gone'; // nobody knows yet: it is found at first light
      else { if (C.tell) raidTold(w, C); R.cur = null; }
    } else for (const r of C.rs) { r.x = C.x; r.y = C.y; }
  } else if (C.st === 'gone' && h >= 6 && h < RAID_SAIL) { raidTold(w, C); R.cur = null; }
}
// a door creaks, a dog barks, or someone up before dawn sees shapes at the granary
function raidAlarm(w, C, h) {
  const gx = C.gx + 0.5, gy = C.gy + 0.5, p = waker(w, gx, gy, RAID_NEAR);
  if (!p) return;
  const dog = dogNear(w, gx, gy, RAID_NEAR), fog = w.wx && w.wx.k === 'fog';
  const dawn = h >= RAID_DAWN && h < RAID_SAIL;
  const odds = dawn ? 1 : RAID_WAKE * (dog ? 3 : 1) * (fog ? 0.5 : 1);
  if (rnd(w) >= odds) return;
  C.st = 'flee'; C.woke = p.id;
  if (dawn) C.dawn = 1;
  else if (dog) { C.dog = dog.nm; w.dogs.p++; }
  if (C.take) { // half the sacks are flung down in the dark
    C.drop = Math.floor(C.take / 2); C.take -= C.drop;
    w.food = Math.round((w.food + C.drop) * 100) / 100; gl(w, 'b', -C.drop);
    C.rs.forEach((r, k) => { if (k & 1) r.s = 0; });
  }
  if (rnd(w) < RAID_HURT) { p.hurt = w.t + WOUND_DAYS * TICKS_PER_DAY; C.hurt = p.id; }
  const run = C.hurt == null ? [p] : [], skip = [p.id];
  while (run.length < RAID_CHASE) {
    const q = waker(w, gx, gy, 400, skip);
    if (!q) break;
    run.push(q); skip.push(q.id);
  }
  C.ch = run.map((q) => {
    const b = w.buildings.find((o) => o.id === q.home);
    return { id: q.id, nm: q.name, x: b.x + 0.5, y: b.y + 0.5, px: b.x + 0.5, py: b.y + 0.5 };
  });
  for (const r of C.rs) if (r.k !== 'boat') r.k = 'run';
}
function raidOver(w, C) {
  const R = w.raid;
  C.st = 'out';
  R.n++; R.g += C.take; R.yg += C.take;
  if (w.isle) w.isle.feud = Math.max(w.isle.feud || 0, clock(w.t).year + 1);
  if (C.woke == null) C.tell = 1;
  else { R.d++; raidTold(w, C); }
}
function raidTold(w, C) {
  const R = w.raid, p = aliveId(w, C.woke), hurt = aliveId(w, C.hurt);
  let text;
  if (C.woke == null) {
    const f = waker(w, C.gx + 0.5, C.gy + 0.5, 1e9) || elder(w);
    text = `In the grey of the morning ${f ? f.name : 'someone'} finds the granary door hanging open and the floor swept half bare: ${C.take} grain are gone. Down on the beach there are footprints and the long groove of a keel, and only the far isle has a boat.`;
  } else {
    const who = p ? p.name : 'Someone';
    text = C.dawn ? `At first light ${who} steps out to see strangers at the granary door. ${who} snatches a brand from the hearth and shouts the village awake.`
      : `${C.dog ? `In the dead of night ${C.dog} starts up barking at the granary.` : 'In the dead of night the granary door creaks.'} ${who} runs out with a brand from the hearth and shouts the village awake.`;
    if (hurt) text += ` A dark figure swings a paddle at ${hurt.name} and knocks ${hurt.sex === 'f' ? 'her' : 'him'} flat.`;
    text += ` Shapes ${C.take || C.drop ? 'with sacks on their backs ' : ''}scatter for the beach${C.drop ? `, flinging down half of what they carry` : ''}, and a dugout slides off into the night.`;
    text += C.take ? ` ${C.take} grain are gone.` : ' They get away with nothing.';
  }
  if (R.n === 1) milestone(w, `${text} The far isle has had a thin year, and its people have not forgotten the granaries they saw at midsummer. Next summer nobody on ${w.name} will look for their boat.`);
  else log(w, text, 'bad');
  if (C.woke == null) foMood(w, -1, 'the night their raiders emptied the granary');
  else foMood(w, C.hurt != null ? -3 : -2, C.hurt != null ? 'the night their raiders were driven off with brands and blood was spilt' : 'the night their raiders were driven off from the granary with brands');
}

// ---------- the beach watch ----------
// Robbed twice, the village stops trusting to luck. On autumn and early-winter nights, the season the raiders
// come in, one islander in turn sits up by a driftwood fire on the beach below the granary nearest the sea.
// A dugout seen creeping in is shouted at and turns back before it lands; nothing is taken and no feud follows.
// w.watch: hid tonight's watcher, last the one sleeping it off, x/y the beach, n nights kept, s boats turned back,
// k turn (whose night it is next).
const raidSeason = (c) => c.season >= 2 && c.doy < DAYS_PER_SEASON * 3 + 45;
export const watchOn = (w) => !!(w.watch && w.watch.hid != null);
function watchable(w, p) {
  if (p.dead || p.sick || p.hurt || isLost(w, p) || p.home == null) return false;
  const a = ageY(w, p);
  if (a < 16 || a >= 56) return false;
  if ((w.goats && w.goats.hid === p.id) || (w.heal && w.heal.id === p.id) || (w.horn && w.horn.hid === p.id)) return false;
  if (w.vigil && w.vigil.cur && w.vigil.cur.on.some((o) => o.id === p.id)) return false; // out at the stones tonight
  return !(p.haul || (p.task && (p.task.k === 'hunt' || p.task.k === 'haul')));
}
function learnWatch(w) {
  const g = raidTarget(w), L = g && landAt(w, g.x, g.y, RAID_OUT);
  const who = elder(w);
  if (!L || !who) return;
  w.techs.push('watch');
  w.watch = { hid: null, last: null, x: L.bx, y: L.by, n: 0, s: 0, k: 0 };
  milestone(w, `${w.raid.n === 2 ? 'Twice' : 'Again and again'} now raiders from the far isle have come for the granary in the night. ${who.name} walks down to the beach where their dugout ran ashore, ` +
    `piles up driftwood above the tide line and says that from now on, from the harvest to midwinter, somebody will sit up there by a fire and watch the sea. ${w.name} keeps a beach watch.`);
}
function watchHour(w, c) {
  const W = w.watch, h = c.hour;
  if (h === WATCH_TO && W.hid != null) { W.last = W.hid; W.hid = null; }
  if (h === WATCH_REST) W.last = null;
  if (W.hid != null) {
    const p = aliveId(w, W.hid);
    if (!p || p.sick || p.hurt || isLost(w, p)) { if (p && p.task && p.task.k === 'watch') release(w, p); W.hid = null; }
  }
  if (h !== WATCH_FROM || !raidSeason(c)) return;
  const wx = w.wx && w.wx.k;
  if (wx === 'storm' || wx === 'snow' || fuelOf(w) < WATCH_WOOD || (w.tale && w.tale.on === c.day)) return;
  const g = raidTarget(w), L = g && landAt(w, g.x, g.y, RAID_OUT);
  if (!L) return;
  if (w.moon && wx !== 'fog' && !moonDark(c.day)) { w.moon.s++; return; } // a bright moon keeps the watch: everyone sleeps
  const can = w.people.filter((p) => p.id !== W.last && watchable(w, p));
  if (!can.length) return;
  can.sort((a, b) => a.id - b.id);
  const p = can[W.k % can.length];
  W.k = (W.k + 1) % 9973;
  W.x = L.bx; W.y = L.by; W.hid = p.id; W.n++;
  burnFuel(w, WATCH_WOOD);
}
// ---------- moon lore ----------
// Twenty nights and more at the beach fire, and the watchers see what the far isle has always known: a dugout
// only comes in under a dark moon, or a fog. From the next full moon the beach fire is lit only on dark or
// foggy nights. w.moon: s bright nights the watch was let off, nm who saw it, at when.
function learnMoon(w, c) {
  const who = aliveId(w, w.watch.hid) || elder(w);
  if (!who) return;
  w.techs.push('moon');
  w.moon = { s: 0, nm: who.name, at: w.t };
  const n = w.watch.n, by = w.raid ? w.raid.n + w.watch.s : 0;
  milestone(w, `${who.name} sits up by the beach fire under a moon as round as a jar lid, after ${n} nights of watching, and the sea lies bright and empty all the way to the far isle. ` +
    `Counting back on ${poss(who)} fingers, ${pron(who)} sees it: ${by === 2 ? 'both boats' : by > 2 ? `all ${by} boats` : 'the boats'} came in the dark of the moon, or under a fog. ` +
    `${who.name} cuts a notch in the granary doorpost for this night and says they will cut one for every night after, and light the beach fire only when the moon is thin. ${w.name} learns to count the moon.`);
}

// the dugout creeps in toward the beach: does the one at the fire see it?
function watchSees(w, C) {
  const W = w.watch;
  if (!W || W.hid == null || C.bx !== W.x || C.by !== W.y) return false;
  const p = aliveId(w, W.hid);
  if (!p || d2(p.x, p.y, W.x + 0.5, W.y + 0.5) >= WATCH_AT) return false;
  if (rnd(w) >= WATCH_SEE * (WATCH_DIM[w.wx && w.wx.k] || 1)) return false;
  C.st = 'out'; C.ch = []; C.seen = p.id;
  W.s++;
  const fog = w.wx && w.wx.k === 'fog';
  const text = `${fog ? 'Through the fog' : 'Out of the dark'} ${p.name}, sitting up by the beach fire, sees a dugout creeping in, low in the water and full of hooded shapes. ` +
    `${p.name} snatches a burning branch from the fire, runs down to the water's edge and shouts. The paddles stop; the boat swings round and slides back into the night. Not a grain is lost.`;
  if (W.s === 1) milestone(w, `${text} The far isle knows now that ${w.name} is watching.`);
  else log(w, text, 'good');
  foMood(w, -1, 'the night their dugout was shouted off the beach');
  return true;
}

// ---------- fences ----------
function learnFencing(w) {
  if (w.techs.includes('fencing') || !w.techs.includes('farming') || !w.techs.includes('woodcut')) return;
  w.techs.push('fencing');
  const who = elder(w);
  milestone(w, who
    ? `${who.name} drives a row of stakes along the trampled grain and weaves hazel rods between them. ${w.name} learns to fence its fields.`
    : `The islanders weave hazel between stakes to keep the boars from the grain. ${w.name} learns to fence its fields.`);
}
// fields within two tiles of the trees, where the boars come out; relisted whenever a tile changes
function exposed(w) {
  const c = cacheOf(w);
  if (c.exTv !== c.tv || c.exN !== w.fields.length) {
    c.exTv = c.tv; c.exN = w.fields.length; c.ex = [];
    for (const f of w.fields) if (byWoods(w, f)) c.ex.push(f);
  }
  return c.ex;
}
// Within one villagers' hour a field only stops needing a fence or a hedge (one is put up, or claimed),
// except when a g/q claim is given up (release() counts those in cache.rel) or a tile changes (exposed() is
// relisted). So once a search finds nothing, the next worker that hour gets the same answer without one.
function noneYet(w, cc, tag) {
  const k = cc[tag];
  return !!k && k.t === w.t && k.rel === cc.rel && k.ex === cc.ex;
}
function noneFound(w, cc, tag) { cc[tag] = { t: w.t, rel: cc.rel, ex: cc.ex }; }
function fenceTask(w, p, c) {
  if (c.season === 3 || w.timber < FENCE_COST + HOUSE_COST || !w.techs.includes('fencing')) return null;
  const ex = exposed(w), cc = cacheOf(w);
  if (noneYet(w, cc, 'fenceNone')) return null;
  const f = nearest(ex, p, (o) => !o.fence && !hedged(w, o) && w.res['g' + o.id] == null);
  if (!f) { noneFound(w, cc, 'fenceNone'); return null; }
  return { k: 'fence', key: 'g' + f.id, x: f.x, y: f.y, h: FENCE_WORK };
}

// ---------- hedges ----------
// w.hedge { n slips set ever (one field edge each), y set this year, k boars turned by grown thorn,
// nm who first thought of it, at tick, held first night a grown hedge held, th turned tonight };
// f.hg = tick the field's hedge was set. w.fauna.br counts fences broken before anyone thought of thorn.
export const hedged = (w, f) => f.hg != null && w.t - f.hg >= HEDGE_GROW;
function learnHedges(w, c) {
  const who = elder(w);
  w.hedge = { n: 0, y: 0, k: 0, nm: who ? who.name : null, at: w.t, gp: 0, gt: 0, gb: 0, gy: 0, gn: 0, gf: 0, ln: 0, ly: 0, lnm: null, lat: null };
  w.techs.push('hedges');
  const P = who ? pron(who) : 'they', Pc = P[0].toUpperCase() + P.slice(1);
  milestone(w, who
    ? `Five times since the fences went up a boar has shouldered through the wattle, and ${who.name} is tired of mending it. ${Pc} walks along the wood's edge and points at the thickets of hawthorn there: not one boar track goes through them. This ${c.season >= 2 ? 'winter' : 'autumn'}, ${P} says, slips of thorn will be dug from the woods and set along every field by the trees. For three summers they will be nothing but twigs, but then they will be a wall no boar can push through, and a hedge does not rot. ${w.name} learns to plant hedges.`
    : `The islanders dig slips of hawthorn from the wood's edge to grow a wall of thorn around the fields. ${w.name} learns to plant hedges.`);
}
function hedgeTask(w, p, c) {
  if (!w.hedge || c.season < 2) return null; // slips are set while the thorn sleeps, from the harvest to the end of winter
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'snow' || wx === 'storm' || wx === 'cold' || wx === 'fog') return null;
  const ex = exposed(w), cc = cacheOf(w);
  if (noneYet(w, cc, 'hedgeNone')) return null;
  const f = nearest(ex, p, (o) => o.hg == null && w.res['q' + o.id] == null);
  if (!f) { noneFound(w, cc, 'hedgeNone'); return null; }
  return { k: 'hedge', key: 'q' + f.id, x: f.x, y: f.y, h: HEDGE_WORK };
}
// Old hedges going gappy. f.gp = tick the hole at the foot was found (until someone learns to lay the hedge);
// w.hedge gains gp hedges found gappy ever, gt first one told, gb boars in through a hole ever, gy this year,
// gn tonight, gf first boar through told.
export const gappy = (f) => f.gp != null;
function hedgeWatcher(w) { // whoever set the first slips, if still about; otherwise the eldest
  const H = w.hedge, hn = H.nm ? w.people.find((p) => p.name === H.nm && ageY(w, p) >= 14) : null;
  return hn || elder(w);
}
function hedgeDay(w, c) {
  const H = w.hedge;
  if (H.lat == null && (H.gb || 0) >= HEDGE_LAY_LEARN && c.season >= 2 && w.fields.some(gappy)) learnLaying(w, c);
  if (c.doy !== HEDGE_LOOK) return;
  let n = 0, old = 0;
  for (const f of w.fields) {
    if (f.hg == null || f.gp != null || w.t - (f.ly != null ? f.ly : f.hg) < HEDGE_OLD) continue;
    old++;
    if (rnd(w) < HEDGE_GAP_ODDS) { f.gp = w.t; n++; }
  }
  if (!n) return;
  H.gp = (H.gp || 0) + n;
  const all = w.fields.filter(gappy).length;
  if (!H.gt) {
    H.gt = 1;
    const who = hedgeWatcher(w), first = who && who.name === H.nm;
    milestone(w, `The hawthorn comes into leaf, and ${who ? who.name : 'one of the farmers'} stops by the oldest hedge. ` +
      `${first ? 'It was set as a row of twigs twenty summers ago. ' : ''}It has grown up into a line of thin grey trunks with all the leaf at the top, and down at the foot the light comes straight through. ` +
      `${who ? pron(who)[0].toUpperCase() + pron(who).slice(1) : 'They'} can put an arm through in ${all === 1 ? 'one place' : all + ' places'} along the fields. Nobody knows what to do about it but say the boars will find the holes before long.`);
  } else log(w, `The hawthorn is in leaf, and ${plural(n, 'more old hedge has', 'more old hedges have')} gone thin and bare at the foot. ${all} of the hedges on ${w.name} have holes a boar could get through.`, 'bad');
}
// Laying an old hedge. f.ly = tick the field's hedge was last laid (it ages from then instead of from f.hg);
// w.hedge gains ln edges laid ever, ly this year, lnm who thought of it, lat tick.
function learnLaying(w, c) {
  const H = w.hedge, who = hedgeWatcher(w);
  H.lnm = who ? who.name : null; H.lat = w.t;
  if (!w.techs.includes('laying')) w.techs.push('laying');
  const P = who ? pron(who) : 'they', Pc = P[0].toUpperCase() + P.slice(1);
  milestone(w, who
    ? `The leaves are off the hawthorn and the holes stand out plain. ${who.name} has watched boars go through them ${H.gb} times now. ${Pc} takes the axe to one of the thin grey trunks, cuts it nearly through at the foot and pushes it over, and it bends down along the line on a hinge of bark, still alive. Then the next, and the next, laid one over another like thatch, with stakes driven between them. "It will leaf all along the stem," ${P} says. "A hedge has to be cut down to stay thick." ${w.name} learns to lay a hedge.`
    : `The islanders cut the old hawthorn nearly through at the foot and bend the stems down along the line, so the holes close and the hedge grows thick again. ${w.name} learns to lay a hedge.`);
}
function layTask(w, p, c) {
  const H = w.hedge;
  if (!H || H.lat == null || c.season < 2) return null; // while the thorn sleeps, as for planting
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'snow' || wx === 'storm' || wx === 'cold' || wx === 'fog') return null;
  let best = null, bd = 1e9;
  for (const f of w.fields) {
    if (f.gp == null || w.res['ql' + f.id] != null) continue;
    const d = Math.abs(f.x - p.x) + Math.abs(f.y - p.y);
    if (d < bd) { bd = d; best = f; }
  }
  return best ? { k: 'lay', key: 'ql' + best.id, x: best.x, y: best.y, h: HEDGE_LAY_WORK } : null;
}
function layDone(w, p, t, pop) {
  const H = w.hedge, f = H && w.fields.find((o) => 'ql' + o.id === t.key);
  if (!f || f.gp == null) return;
  f.gp = undefined; f.ly = w.t; H.ln++; H.ly++;
  pop('laid', 'food');
  if (H.ln === 1) milestone(w, `${p.name} drives the last stake and binds the tops with hazel. Where the boars went through there is now a low thick wall of bent thorn, raw and white at every cut. By spring it is in leaf from end to end. The first hedge is laid on ${w.name}.`);
  else log(w, `${p.name} lays the old hedge by a field at the wood's edge. The holes are closed.`, 'info');
}

// ---------- muck ----------
// w.muck { h heap, n fields mucked ever, y this year, g extra grain ever, yg this year, nm who saw it, at tick };
// f.mk = soil strength put back (>= 1) on a field mucked since its last harvest; w.muck.tn tick the tired ground was
// first seen; w.muck.fy/fn year and count of new fields broken (see SOIL_NEW). Only tired fields (f.sl) are mucked, nearest the pen first. The heap sits outside the pen; render draws it from h.
// Learned at the harvest of a field near the pen, once goats have been kept MUCK_YEARS.
function learnMuck(w, p, f) {
  const G = w.goats, h = aliveId(w, G.hid), who = h && ageY(w, h) >= 14 ? h : p; // a grown herder knows the pen best
  w.muck = { h: Math.min(MUCK_FIELD * MUCK_CAP, G.herd.length * 60), n: 0, y: 0, g: 0, yg: 0, nm: who.name, at: w.t };
  w.techs.push('muck');
  const P = pron(who), Pc = P[0].toUpperCase() + P.slice(1);
  milestone(w, `${p.name} straightens up from the sheaves and looks back along the rows. The grain on the side by the goat pen, where the dung has been forked out over the wattle for ${G.herd.length > 8 ? 'years' : 'two summers'}, stands a head taller than the rest, the ears fat and heavy. ${who === p ? Pc : who.name} says the muck should not be wasted on a corner. From now on it goes on a heap by the pen with the hearth ash and the scraps, and after the harvest it is carried out in baskets and forked over the bare fields. ${w.name} learns to muck its fields.`);
}
function muckDay(w) {
  const M = w.muck, n = w.goats ? w.goats.herd.length : 0;
  M.h = Math.min(MUCK_FIELD * MUCK_CAP, Math.round((M.h + n * MUCK_GOAT + w.people.length * MUCK_HOME) * 10) / 10);
}
// fields a year of muck can cover, counted as yield when the village decides whether it needs more fields
function muckCover(w) {
  if (!w.muck) return 0;
  const n = w.goats ? w.goats.herd.length : 0;
  return Math.min(w.fields.length, Math.floor(((n * MUCK_GOAT + w.people.length * MUCK_HOME) * DAYS_PER_YEAR) / MUCK_FIELD));
}
// a bare field slowly gets its strength back
function soilDay(w) {
  for (const f of w.fields) {
    if (f.sl == null || (f.stage !== 'fallow' && f.stage !== 'harvested')) continue;
    const s = f.sl + (100 - f.sl) * SOIL_REST; // tired ground mends; ash ground leaches back towards plain soil
    f.sl = s >= 99.95 && s <= 100.05 ? undefined : Math.round(s * 100) / 100;
  }
}
// what the soil of the village's fields can be expected to give in a year, in fields' worth at full strength
function soilWorth(w) {
  // kept for one hour only: soil and muck change during the day, and a world saved mid-day must reckon the same
  const cc = cacheOf(w), d = w.t;
  if (cc.soilD === d && cc.soilN === w.fields.length) return cc.soilV;
  let n = 0;
  for (const f of w.fields) n += soilOf(f);
  cc.soilD = d; cc.soilN = w.fields.length;
  return (cc.soilV = Math.min(w.fields.length, (n + muckCover(w) * SOIL_MUCK) / 100));
}
// the first time a harvest comes in thin on worn ground, someone sees why
function soilSeen(w, p, f, sl) {
  const M = w.muck, G = w.goats, far = G ? Math.round(Math.sqrt(d2(f.x + 0.5, f.y + 0.5, penMid(G).x, penMid(G).y))) : 0;
  M.tn = w.t;
  milestone(w, `${p.name} cuts a field ${far > 8 ? 'out at the far end of the land' : 'that has been sown year after year'} and the sheaves come up light, the ears thin and short. The ground is tired. Every crop takes something out of it, and only muck or a long rest puts it back. The heap by the pen will not stretch to every field, so from now on it goes only on worn ground, nearest the pen first, and the far fields must make do.`);
}
function muckTask(w, p) {
  const M = w.muck;
  if (!M || M.h < MUCK_FIELD || !w.goats) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'snow' || wx === 'storm') return null;
  const cc = cacheOf(w);
  if (cc.muckNone === w.t) return null; // nothing bare and unmucked this hour: don't search again
  const f = nearest(w.fields, penMid(w.goats), (o) => !o.mk && o.sl != null && o.sl <= 100 - SOIL_ASK && (o.stage === 'harvested' || o.stage === 'fallow') && o.fr == null && o.sa == null && w.res['m' + o.id] == null);
  if (!f) { cc.muckNone = w.t; return null; }
  M.h = Math.round((M.h - MUCK_FIELD) * 10) / 10; // the basket is filled at the heap; spilt if the work is broken off
  return { k: 'muck', key: 'm' + f.id, x: f.x, y: f.y, h: MUCK_WORK };
}
function muckDone(w, p, t, pop) {
  const f = w.fields.find((o) => 'm' + o.id === t.key);
  if (!f || f.mk || !w.muck) return;
  const s = soilOf(f), back = Math.min(SOIL_MUCK, 100 - s);
  f.mk = Math.max(1, Math.round(back)); // the strength put back, for the harvest tally
  f.sl = s + back >= 99.95 ? undefined : Math.round((s + back) * 100) / 100;
  w.muck.n++; w.muck.y++;
  pop('mucked', 'muted');
  if (w.muck.n === 1) log(w, `${p.name} forks the first basket of muck over a bare field by the pen. It steams in the cold air.`, 'good');
  else if (w.muck.n === 50 || w.muck.n === 250 || w.muck.n === 1000) log(w, `${w.muck.n} fields have been mucked from the heap by the pen.`, 'good');
}
// w.muck.wr { a baskets on the strand, x, y strand tile, n carried ever, y this year, c storms that cast it, nm, at };
// f.wk = 1 on a field whose f.mk came from the strand (drawn green-black, cleared at harvest).
// The strand is the shore tile nearest any field that can be walked to from the hearth, picked again at every storm.
function wrackStrand(w) {
  if (!w.shore || !w.shore.length || !w.fields.length) return null;
  const fx = w.fire.x + 0.5, fy = w.fire.y + 0.5;
  const far = WRACK_FAR * WRACK_FAR;
  let best = -1, bn = 0, bd = 1e9;
  for (const i of w.shore) {
    const x = i % MAP, y = (i - x) / MAP;
    let n = 0;
    for (const f of w.fields) if (d2(f.x, f.y, x, y) <= far) n++;
    if (!n || n < bn) continue;
    const dd = d2(x + 0.5, y + 0.5, fx, fy);
    if ((n > bn || dd < bd) && lineOfLand(w, fx, fy, x + 0.5, y + 0.5)) { bn = n; bd = dd; best = i; }
  }
  return best < 0 ? null : { x: best % MAP, y: (best - (best % MAP)) / MAP };
}
function wrackStorm(w, c, n) {
  const M = w.muck;
  if (!M || !M.tn) return; // nobody looks at weed as muck until the tired ground has been seen
  const s = wrackStrand(w);
  if (!s) return;
  const first = !M.wr;
  if (first) {
    const adults = w.people.filter((p) => !p.dead && ageY(w, p) >= 14);
    const who = adults.length ? adults[ri(w, adults.length)] : null;
    if (!who) return;
    M.wr = { a: 0, x: s.x, y: s.y, n: 0, y: 0, c: 0, nm: who.name, at: w.t };
    const side = sideOf(w, s.x, s.y);
    milestone(w, `After the storm ${who.name} walks the ${side} beach below the fields and finds the tide line heaped knee-deep with torn weed, brown and glistening. ${who.name} remembers the far fields coming in light, and says the sea has done the mucking the pen cannot: from now on, after every storm, the weed is carried up in baskets and forked over the worn ground nearest the shore.`);
  }
  const R = M.wr;
  R.x = s.x; R.y = s.y; R.c++;
  R.a = Math.min(WRACK_CAP, Math.round((R.a + WRACK_DAY * n) * 100) / 100);
}
function wrackDay(w) {
  const R = w.muck.wr;
  if (!R || R.a <= 0) return;
  R.a = R.a < 0.3 ? 0 : Math.round(R.a * (1 - WRACK_ROT) * 100) / 100;
}
function wrackTask(w, p, c) {
  const M = w.muck, R = M && M.wr;
  // a day's walk there and back: only set out in the morning, and only after the harvest, when hands are spare
  if (!R || R.a < 1 || c.season < 2 || c.hour < 7 || c.hour > 11) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'snow' || wx === 'storm') return null;
  const a = ageY(w, p);
  if (a < 12 || a > 60) return null;
  const cc = cacheOf(w);
  if (cc.wrackNone === w.t) return null;
  if (cc.wrackT !== w.t) { cc.wrackT = w.t; cc.wrackN = 0; for (const o of w.people) if (o.task && o.task.k === 'wrack') cc.wrackN++; }
  if (cc.wrackN >= WRACK_HANDS + Math.floor(w.people.length / 40)) return null;
  const s = { x: R.x, y: R.y }, far = WRACK_FAR * WRACK_FAR;
  const f = nearest(w.fields, s, (o) => !o.mk && o.sl != null && o.sl <= 100 - SOIL_ASK && (o.stage === 'harvested' || o.stage === 'fallow') && o.fr == null && o.sa == null &&
    d2(o.x, o.y, s.x, s.y) <= far && w.res['m' + o.id] == null);
  if (!f) { cc.wrackNone = w.t; return null; }
  R.a = Math.round((R.a - 1) * 100) / 100; // a basket filled on the strand; spilt if the work is broken off
  cc.wrackN++;
  return { k: 'wrack', key: 'm' + f.id, x: R.x, y: R.y, h: 1, f: f.id };
}
function wrackDone(w, p, t, pop) {
  const R = w.muck && w.muck.wr, f = w.fields.find((o) => o.id === t.f);
  if (!R || !f || f.mk) return;
  const s = soilOf(f), back = Math.min(WRACK_SOIL, 100 - s);
  f.mk = Math.max(1, Math.round(back)); f.wk = 1;
  f.sl = s + back >= 99.95 ? undefined : Math.round((s + back) * 100) / 100;
  R.n++; R.y++;
  pop('weed', 'muted');
  if (R.n === 1) log(w, `${p.name} tips the first dripping basket of weed out over a worn field above the beach and forks it in. The gulls follow the basket all the way up.`, 'good');
  else if (R.n === 100 || R.n === 500 || R.n === 2000) log(w, `${R.n} baskets of storm weed have been carried up from the strand to the fields.`, 'good');
}

// ---------- the hunt ----------
const oldestGrown = (w) => w.people.filter((p) => !p.dead && ageY(w, p) >= 14).sort((a, b) => a.born - b.born || a.id - b.id)[0];
// the eldest: whoever was chosen at the last choosing (w.amb.ch), else simply the oldest grown islander
const elder = (w) => { const ch = w.amb && w.amb.ch != null ? aliveId(w, w.amb.ch) : null; return ch || oldestGrown(w); };
function learnHunting(w) {
  if (w.techs.includes('hunting')) return;
  w.techs.push('hunting');
  w.hides = w.hides || 0;
  const who = elder(w);
  milestone(w, who
    ? `${who.name} lashes a flint point to a long ash pole. If the beasts come for ${w.name}, ${w.name} will go out after them. The islanders learn to hunt.`
    : `The islanders lash flint to ash poles and learn to hunt.`);
}
// what is worth tracking today: the pack in winter or after it has drawn blood, otherwise the boars
function quarry(w, c) {
  const F = w.fauna;
  let wolves = 0, boars = 0, deer = 0;
  for (const b of w.beasts) if (b.k === 'wolf') wolves++; else if (b.k === 'deer') deer++; else if (b.k === 'boar') boars++;
  const L = loneOut(w) && w.lone.cur;
  if (L && L.at && (L.g || L.b || L.k)) return 'lone'; // once it has drawn blood, every hunt goes after the lone wolf
  if (F.den && wolves >= HUNT_KEEP && (c.season === 3 || F.fear > w.t)) return 'wolf';
  if (F.lair && boars >= HUNT_KEEP) return 'boar';
  if (F.mead && deer >= DEER_KEEP && (c.season === 2 || (c.season === 3 && trailOf(w, 'deer'))) && !(F.dy && F.dy[0] === c.year && F.dy[1] >= DEER_YEAR)) return 'deer'; // the autumn deer hunt, when they are fat from summer grass
  return null;
}
// can a hunter setting out now reach the lair and finish before the village comes in for the evening?
function inDaylight(w, p, c, x, y) {
  const dusk = w.fauna.fear > w.t ? 16 : 18;
  return c.hour + Math.ceil(Math.sqrt(d2(x + 0.5, y + 0.5, p.x, p.y)) / SPEED) + HUNT_WORK < dusk;
}
// Tempers on the hunt: the timid will not go near a den, a wallow or the lone wolf's lie (deer they will stalk). A bold
// lead goes in closer than the rest: more beasts brought home, and more spears that end in a goring. When every hunter
// by trade is timid (born so, or shaken by a mauling), the bold of any trade take down the spear for the den instead.
// w.fauna gains su (hunts led by the bold in a timid hunter's place), sh (id of the timid hunter last noted), bk (beasts
// taken with a bold lead)
const HUNT_FIERCE = { wolf: 1, lone: 1, boar: 1 };
const HUNT_BOLD_ODDS = 1.2;  // a bold lead's chance at the kill, times
const HUNT_BOLD_HARM = 1.4;  // ... and of being hurt, times
const HUNT_STEP_AGE = 16;
// the healthy hunters by trade, if every one of them is timid (else null)
function shyOf(w) {
  let any = null;
  for (const q of w.people) {
    if (q.dead || q.sick || q.hurt || jobOf(w, q) !== 'hunt') continue;
    if (q.tm !== 't') return null;
    if (!any) any = q;
  }
  return any;
}
function shyHunters(w) { // once an hour, like jobFirst, so a reloaded world asks at the same moment
  const cc = cacheOf(w);
  if (cc.shyT !== w.t) { cc.shyT = w.t; cc.shy = shyOf(w); }
  return cc.shy;
}
// read-only, for the panel: the timid hunter nobody has stepped in for yet, or the one the bold go in place of
export function huntShaken(w) {
  const s = w.fauna && w.techs.includes('hunting') ? shyOf(w) : null;
  return s ? s.name : null;
}
const huntKeen = (w, p) => !!p.wi && (p.wi.k === 'b' || p.wi.k === 'r') && p.tm !== 't' && ageY(w, p) >= WISH_AGE;
function hunt(w, p, c) {
  if (!w.fauna || !w.techs.includes('hunting') || c.hour > 10 || ageY(w, p) > 55) return null;
  const F = w.fauna;
  const lead = w.res.h0 != null ? w.people.find((o) => o.id === w.res.h0) : null;
  if (lead) { // a hunter rarely goes alone: the next free hand follows the trail
    const t = lead.task;
    if (w.res.h1 != null || !t || t.k !== 'hunt' || !inDaylight(w, p, c, t.x, t.y) || !lineOfLand(w, p.x, p.y, t.x + 0.5, t.y + 0.5)) return null;
    if (p.tm === 't' && HUNT_FIERCE[t.q]) return null; // the timid will not follow anyone to the den
    return { k: 'hunt', key: 'h1', x: t.x, y: t.y, h: HUNT_WORK + 2, q: t.q };
  }
  if ((F.hunt || 0) > w.t || (w.wx && w.wx.k === 'fog')) return null; // no trail can be followed in fog
  let shy = null;
  const own = jobFirst(w, p, 'hunt'), keen = !own && huntKeen(w, p); // one who has sworn to bring home a boar, or to outdo a rival, leads too
  if (!own && !keen) { // the hunters lead, the rest may follow; the bold step in if the hunters are all timid
    if (p.tm !== 'b' || ageY(w, p) < HUNT_STEP_AGE) return null;
    shy = shyHunters(w);
    if (!shy) return null;
  }
  const q = quarry(w, c);
  if (!q) return null;
  if (keen && p.wi.k === 'b' && q !== 'boar') return null;
  if (HUNT_FIERCE[q] ? p.tm === 't' : shy) return null; // the timid hunter still goes after the deer
  const at = q === 'lone' ? w.lone.cur.at : q === 'wolf' ? F.den : q === 'deer' ? F.mead : F.lair;
  if (d2(at.x, at.y, w.fire.x, w.fire.y) > HUNT_REACH || !inDaylight(w, p, c, at.x, at.y) || !lineOfLand(w, p.x, p.y, at.x + 0.5, at.y + 0.5)) return null;
  F.hunt = w.t + HUNT_GAP * TICKS_PER_DAY;
  if (shy) stepUp(w, p, shy, q);
  return { k: 'hunt', key: 'h0', x: at.x, y: at.y, h: HUNT_WORK, q };
}
// a bold islander takes the spear down in place of a timid hunter
function stepUp(w, p, shy, q) {
  const F = w.fauna, first = !F.su;
  F.su = (F.su || 0) + 1;
  if (F.sh === shy.id) return;
  F.sh = shy.id;
  const place = q === 'boar' ? 'the wallow' : q === 'lone' ? `where ${(w.lone && w.lone.cur && w.lone.cur.nm) || 'the lone wolf'} lies up` : 'the den';
  const why = shy.tw && shy.tw[2] === 'l' ? `since ${pron(shy)} fell from the oak in year ${shy.tw[1]}` : shy.tw && shy.tw[2] === 'f' ? `since ${pron(shy)} was mauled in year ${shy.tw[1]}` : 'and has never had the stomach for it';
  const text = `${shy.name} is ${w.name}'s hunter, but will not go near ${place} ${why}. ${p.name}, who is afraid of nothing, takes the ash spear down from the rafters instead.`;
  if (first) milestone(w, `${text} From now on, when the one whose work it is cannot face the den, the boldest on ${w.name} goes in ${poss(shy)} place.`);
  else log(w, text, 'info');
}
// the leader's hours at the lair are up: the beast is taken, gets away, or fights back
function strike(w, p, t) {
  const F = w.fauna, q = t.q;
  if (q === 'lone') return loneHunt(w, p);
  const herd = w.beasts.filter((b) => b.k === q);
  if (herd.length < (q === 'deer' ? DEER_KEEP : HUNT_KEEP)) return;
  const mate = w.people.find((o) => o !== p && !o.dead && o.task && o.task.key === 'h1' && d2(o.x, o.y, p.x, p.y) < 9);
  const trail = trailOf(w, q); // fresh prints in the snow lead them straight to it
  const hs = jobSkill(w, p, 'hunt'); // a practised hunter gets closer, and keeps out of the way of tusks
  const bold = p.tm === 'b' && q !== 'deer'; // a bold lead goes right in on the beast
  const odds = (q === 'boar' ? 0.5 : q === 'deer' ? 0.45 : 0.35) * (mate ? 1 : 0.55) * (trail ? TRK_ODDS : 1) * (1 + hs / 250) * (bold ? HUNT_BOLD_ODDS : 1);
  const onTrail = trail ? ` ${mate ? 'They' : p.sex === 'f' ? 'She' : 'He'} followed the prints in the fresh snow straight to it.` : '';
  if (trail) w.trk.t++;
  const harm = (q === 'boar' ? 0.08 : q === 'deer' ? 0.02 : 0.1) * (mate ? 1 : 2) * (1 - hs / 250) * (bold ? HUNT_BOLD_HARM : 1);
  const r = rnd(w), who = mate ? `${p.name} and ${mate.name}` : p.name;
  if (q === 'deer') {
    if (r < odds) {
      const prey = herd[herd.length - 1];
      w.beasts = w.beasts.filter((b) => b !== prey);
      w.hides = (w.hides || 0) + 1;
      w.stats.yk = (w.stats.yk || 0) + 1;
      p.haul = q;
      F.sd = (F.sd || 0) + 1;
      const yr = clock(w.t).year;
      F.dy = F.dy && F.dy[0] === yr ? [yr, F.dy[1] + 1] : [yr, 1];
      if (trail) w.trk.k++;
      const text = `${who} ${mate ? 'creep' : 'creeps'} up ${trail ? 'through the snow' : 'through the long grass'} downwind and ${mate ? 'bring' : 'brings'} down a deer.${onTrail}`;
      if (F.sd === 1) milestone(w, `${text} The first venison on ${w.name}; the hide is pegged out to dry and the bones are kept for needles.`);
      else log(w, text, 'good');
      deed(w, p, 'd'); deed(w, mate, 'd');
    } else if (r < odds + harm) {
      p.hurt = w.t + WOUND_DAYS * TICKS_PER_DAY;
      log(w, `A stag lashes out at ${p.name} with its hooves and crashes away. ${p.sex === 'f' ? 'She' : 'He'} limps home empty-handed.`, 'bad');
    } else if (r < odds + harm + 0.3) log(w, `${who} ${mate ? 'stalk' : 'stalks'} the deer all morning, but a doe barks and the herd is gone into the trees.`, 'info');
    return;
  }
  if (r < odds) {
    const prey = herd.find((b) => !b.out) || herd[herd.length - 1];
    w.beasts = w.beasts.filter((b) => b !== prey);
    w.hides = (w.hides || 0) + 1;
    w.stats.yk = (w.stats.yk || 0) + 1;
    p.haul = q;
    const n = q === 'boar' ? (F.sb = (F.sb || 0) + 1) : (F.sw = (F.sw || 0) + 1);
    if (trail) w.trk.k++;
    const text = (q === 'boar'
      ? `${who} ${mate ? 'spear' : 'spears'} a boar in its wallow and ${mate ? 'carry' : 'drags'} it home.`
      : `${who} ${mate ? 'track' : 'tracks'} the pack to its den and ${mate ? 'kill' : 'kills'} a wolf. Its pelt will hang by the fire.`) + onTrail +
      (bold ? (F.bk = (F.bk || 0) + 1) % 2 ? ` ${p.name} went in closer than anyone else would.` : ` ${p.name} took it on the spear point face to face.` : '');
    if (n === 1) milestone(w, q === 'boar' ? `${text} The first boar taken on ${w.name}; there is roast pork at the fire tonight.` : `${text} The first wolf ever slain on ${w.name}.`);
    else log(w, text, 'good');
    const dk = q === 'boar' ? 'b' : 'w';
    deed(w, p, dk); deed(w, mate, dk);
  } else if (r < odds + harm) {
    const fatal = rnd(w) < (mate ? 0.1 : 0.3);
    const beast = q === 'boar' ? 'A boar' : 'A wolf';
    if (fatal) die(w, p, q === 'boar' ? 'was gored by a boar' : 'was killed hunting wolves');
    else p.hurt = w.t + WOUND_DAYS * TICKS_PER_DAY;
    log(w, fatal
      ? `${beast} turns on ${p.name} at the lair. ${mate ? mate.name + ' brings the body home.' : 'Nobody was there to help.'}`
      : `${beast} turns on ${p.name} at the lair. ${p.sex === 'f' ? 'She' : 'He'} comes home ${q === 'boar' ? 'gored' : 'bitten'}, empty-handed.`, 'bad');
    if (!fatal) shaken(w, p, `the ${q} turned on ${p.sex === 'f' ? 'her' : 'him'} at the lair`);
  } else if (q === 'wolf') log(w, `${who} ${mate ? 'follow' : 'follows'} wolf tracks to the den, but the pack slips away into the trees.`, 'info');
}

// ---------- fever ----------
// A fever that comes mostly in the cold months, when everyone is shut in together. It runs through a
// house first, then out into the village; it is the very young and the old that it takes. Those who
// get up again are spared it for a few years, so each outbreak burns itself out.
function fall(w, p, fx) {
  const F = w.fever;
  p.sick = w.t + (FEVER_DAYS + ri(w, 5)) * TICKS_PER_DAY;
  if (p.lh != null) { p.lh = undefined; if (w.lodge) w.lodge.c++; } // caught it anyway: carried home to its own bed
  F.n++; F.all = (F.all || 0) + 1;
  w.stats.yi = (w.stats.yi || 0) + 1;
  if (fx) fx.push({ x: p.x, y: p.y - 0.5, text: 'fever', color: 'sick' });
}
function feverBegins(w, p, how) {
  const F = w.fever;
  F.k++; F.who = p.name;
  if (F.k === 1) milestone(w, `A fever comes to ${w.name}. ${how} Nobody on ${w.name} has seen its like, and nobody knows what to do but keep the fire going and wait.`);
  else log(w, `The fever is back. ${how}`, 'bad');
}
function fever(w, c, fx) {
  const F = w.fever, pop = w.people.length;
  // fevers break, or kill
  let sick = 0;
  for (const p of w.people) {
    if (p.dead || p.eg === 1) continue; // down with the fire, not the fever (ergotDay)
    if (p.imm && p.imm <= w.t) p.imm = undefined;
    if (p.sick && p.sick <= w.t) { p.sick = undefined; p.imm = w.t + FEVER_IMMUNE * TICKS_PER_YEAR; continue; }
    if (!p.sick) continue;
    const a = ageY(w, p);
    let risk = 0.002;
    if (a < 3) risk += 0.02; else if (a < 6) risk += 0.008;
    if (a > 55) risk += 0.006 + (a - 55) * 0.001;
    if (p.hunger > 4) risk *= 2;
    if (w.stats.cold) risk *= 2;
    if (p.tend === c.day - 1) risk *= HERB_FEVER; // willow bark and broth, spooned in yesterday
    if (rnd(w) < risk) {
      F.d++; F.lost = (F.lost || 0) + 1;
      const home = a < LODGE_AGE && w.lodge === null && feverHouse(w, p); // caught it under its own roof
      die(w, p, 'died of the fever');
      if (home) learnLodge(w, p);
      continue;
    }
    sick++;
  }
  if (!sick && w.lodge) lodgeHome(w);
  if (!sick && F.n) { // the last one is up again: the outbreak is over
    const year = clock(w.t).year;
    let text = F.d
      ? `The fever leaves ${w.name}. It laid ${plural(F.n, 'islander', 'islanders')} low and took ${F.d} of them.`
      : `The fever leaves ${w.name}. ${F.n === 1 ? `${F.who} is up again` : F.n === 2 ? 'Both who fell ill are up again' : `All ${F.n} who fell ill are up again`}, and nobody was lost.`;
    if (F.t && w.heal && w.heal.nm) text += ` ${w.heal.nm} went from bed to bed with willow bark ${F.t === 1 ? 'once' : `${F.t} times`}.`;
    F.t = undefined;
    if (F.d >= 3) milestone(w, `${text} They will speak of the fever of year ${year} for a long time.`);
    else if (F.k === 1) milestone(w, text);
    else log(w, text, F.d ? 'bad' : 'good');
    F.n = F.d = 0; F.who = undefined;
  }
  if (sick) { // it passes through a house first, then out into the village
    const at = new Map();
    for (const p of w.people) if (p.sick && p.eg !== 1 && !p.dead && p.home != null) at.set(p.home, (at.get(p.home) || 0) + 1);
    if (w.lodge) lodgeDay(w, at);
    const k = c.season === 3 ? 1.4 : c.season === 1 ? 0.6 : 1;
    const town = (FEVER_TOWN * sick) / Math.max(1, pop);
    const caught = [];
    for (const p of w.people) {
      if (p.dead || p.sick || p.imm) continue;
      const hid = p.lh != null ? p.lh : p.home; // a child carried out sleeps under the other roof
      const h = hid != null ? at.get(hid) || 0 : 0;
      if (rnd(w) < Math.min(0.6, (h * FEVER_HOUSE + town) * k)) caught.push(p);
    }
    for (const p of caught) fall(w, p, fx);
    return;
  }
  // a fever takes hold more easily where people are packed in, and where there are more of them
  if (pop < 4) return;
  const homes = new Set();
  for (const p of w.people) if (!p.dead && p.home != null) homes.add(p.home);
  const crowd = pop / Math.max(1, homes.size) / 4;
  const vermin = w.rats ? 1 + RAT_FEVER * Math.min(1, w.rats.n / (RAT_SWARM * 1.5)) : 1;
  if (rnd(w) >= FEVER_SEED * crowd * (1 + pop / 50) * FEVER_SEASON[c.season] * vermin) return;
  const open = w.people.filter((p) => !p.dead && !p.imm);
  if (!open.length) return;
  const p = open[ri(w, open.length)], a = ageY(w, p);
  fall(w, p, fx);
  feverBegins(w, p, a < 14
    ? `${p.name} will not eat, burns hot to the touch and cries through the night.`
    : `${p.name} wakes burning hot, shivering, and cannot stand.`);
}

// ---------- the little ones carried out of a fever house ----------
// The fever passes from bed to bed under one roof (FEVER_HOUSE) far more than it is caught about the village, and it
// is the under-sixes it kills. Once a small child has died of it after it went through the child's own house, and
// there is a healer to say why, the islanders carry the little ones (1-5; a baby at the breast stays with its mother,
// and a child who has had it lately has nothing to fear) out of a house as soon as the fever is in it: to a
// grandparent's house if that one is clear, else to the nearest clear house with room. They sleep there (homeOf
// follows p.lh) until the outbreak is over; if the fever reaches the house they were carried to, they are moved on.
// A child who falls sick anyway is carried home to its own bed.
// w.lodge { at tick learned, nm by whom, on carried out now, n ever, k came home well ever, c caught it anyway ever,
//   y/yk this year } | null until learned
const LODGE_AGE = 6;                 // children under this (and past their first year) are carried out
const LODGE_ROOM = HOUSE_CAP + 2;    // a small child squeezes in at the foot of a bed
const LODGE_SHAPE = (L) => ({ at: L.at, nm: L.nm, on: L.on || 0, n: L.n || 0, k: L.k || 0, c: L.c || 0, y: L.y || 0, yk: L.yk || 0 });
// did the fever go through p's house: someone else under the roof is down with it, or got up from it this month
function feverHouse(w, p) {
  if (p.home == null) return false;
  const late = w.t + FEVER_IMMUNE * TICKS_PER_YEAR - 30 * TICKS_PER_DAY;
  return w.people.some((o) => o !== p && !o.dead && o.home === p.home && (o.sick || (o.imm && o.imm > late)));
}
function learnLodge(w, p) {
  const H = w.heal, hp = H && w.people.find((o) => o.id === H.id && !o.dead);
  if (!hp) return; // nobody to see why it happened; the next child that dies of it may teach it
  w.lodge = LODGE_SHAPE({ at: w.t, nm: hp.name });
  milestone(w, `${hp.name} stands by the grave while ${p.name} is laid in the earth, and says it plainly at the fire that night: the fever goes from bed to bed under one roof, and the little ones lie closest to it. From now on, when the fever comes into a house, the children who can walk are carried out to a grandmother or a neighbour and sleep there until it has gone. ${w.name} learns to keep the little ones out of a fever house.`);
}
// who a child is carried out to: a grandparent's house clear of the fever first, else the nearest clear house with room
function lodgeHost(w, p, at, room, B) {
  const own = B.get(p.home);
  for (const pid of [p.mother, p.father]) {
    const par = pid != null && w.people.find((o) => o.id === pid);
    if (!par) continue;
    for (const gid of [par.mother, par.father]) {
      const g = gid != null && w.people.find((o) => o.id === gid && !o.dead);
      if (g && g.home != null && g.home !== p.home && !at.has(g.home) && (room.get(g.home) || 0) < LODGE_ROOM) {
        const b = B.get(g.home);
        if (b && b.progress >= 1) return { id: g.home, g };
      }
    }
  }
  let best = null, bd = 1e9;
  for (const [id, n] of room) {
    if (id === p.home || at.has(id) || n >= LODGE_ROOM) continue;
    const b = B.get(id);
    if (!b || b.progress < 1) continue;
    const dd = own ? d2(b.x, b.y, own.x, own.y) : 0;
    if (dd < bd || (dd === bd && id < best)) { bd = dd; best = id; }
  }
  return best == null ? null : { id: best, g: null };
}
// for the follow card: whose house a child carried out of a fever house is sleeping at
export function lodgedWith(w, p) {
  if (p.lh == null) return null;
  const h = houseHead(w, p.lh);
  return h ? h.name : 'a neighbour';
}
// each fever day: the small ones in a house the fever is in are carried out, and those whose host house
// has caught it are moved on (or go home, if their own house is clear by now)
function lodgeDay(w, at) {
  const L = w.lodge, B = bldById(w);
  let room = null;
  const told = new Map(); // home id -> { kids, to, g } for one line per house
  for (const p of w.people) {
    if (p.dead) continue;
    let mv = false; // carried out before, and the fever has reached that house too
    if (p.lh != null) {
      const old = p.lh, hb = B.get(old);
      if (hb && hb.progress >= 1 && !at.has(old)) continue;
      p.lh = undefined; L.on--; mv = true;
      if (room && room.has(old)) room.set(old, room.get(old) - 1);
    }
    if (p.home == null || p.sick || p.imm || p.nk != null || !at.has(p.home)) continue;
    const a = ageY(w, p);
    if (a < 1 || a >= LODGE_AGE) continue;
    if (!room) {
      room = new Map();
      for (const o of w.people) if (!o.dead && o.home != null) { const id = o.lh != null ? o.lh : o.home; room.set(id, (room.get(id) || 0) + 1); }
    }
    const to = lodgeHost(w, p, at, room, B);
    if (!to) continue;
    p.lh = to.id; L.on++; L.n++; L.y++;
    room.set(to.id, (room.get(to.id) || 0) + 1);
    const key = mv ? -1 - p.home : p.home; // the moved-on get their own line
    const T = told.get(key) || { kids: [], k0: p, to: to.id, g: to.g, by: null, mv };
    if (T.to === to.id) T.kids.push(p.name);
    if (!T.by) {
      const m = w.people.find((o) => o.id === p.mother && !o.dead && !o.sick && o.home === p.home);
      const f = !m && w.people.find((o) => o.id === p.father && !o.dead && !o.sick && o.home === p.home);
      T.by = m || f || null;
    }
    told.set(key, T);
  }
  for (const [, T] of told) {
    if (!T.kids.length) continue;
    const head = T.g || houseHead(w, T.to);
    const host = !head ? 'a house the fever has not reached'
      : T.g ? `${T.kids.length > 1 ? 'their' : poss(T.k0)} ${T.g.sex === 'f' ? 'grandmother' : 'grandfather'} ${T.g.name}'s house`
      : `${head.name}'s house`;
    const kids = T.kids.length === 1 ? `little ${T.kids[0]}` : `${T.kids.slice(0, -1).join(', ')} and ${T.kids[T.kids.length - 1]}`;
    log(w, T.mv
      ? `The fever has reached the house where ${kids} ${T.kids.length > 1 ? 'were' : 'was'} carried, so ${T.kids.length > 1 ? 'they are' : `${pron(T.k0)} is`} carried on to ${host}.`
      : `The fever is in the house, so ${T.by ? T.by.name : 'a neighbour'} carries ${kids} across to ${host}, to sleep there until it has gone.`, 'info');
  }
}
// the outbreak is over: the little ones go home
function lodgeHome(w) {
  const L = w.lodge;
  if (!L.on) return;
  let n = 0;
  for (const p of w.people) if (p.lh != null) { p.lh = undefined; if (!p.dead) n++; }
  L.on = 0; L.k += n; L.yk += n;
  if (n) log(w, `The fever has gone, and ${n === 1 ? 'the child carried out of a fever house is' : `the ${n} children carried out of fever houses are`} brought home again${n === 1 ? ', well' : ', none of them sick'}.`, 'good');
}

// ---------- whooping cough ----------
// A children's cough. Every settler and newcomer had it as a child somewhere else, and nobody takes it twice
// (p.cgi), so it can only take hold once enough children have been born on the island who never had it. Then a
// child wakes coughing in the cold half of the year and within weeks nearly every one of them is whooping: it
// passes in the house and wherever the children play together. A coughing child is kept by the door (p.cg is the
// tick it ends); a parent stays home with a coughing child under COUGH_NURSE (w.cough.nu, set each morning).
// It is the babies it kills. Honey and thyme: once it has taken a child and the island has a healer, the healer
// thinks of it when the cough comes back. Every coughing child under six is dosed each day: a spoon of honey stirred
// into thyme for those past their first year (while there is honey in store), or a pot of thyme steaming by the bed
// for the babies and when the honey is gone (one herb bundle in COUGH_DOSES child-days). It eases the fits; it does
// not stop the spread.
// w.cough { k outbreaks, n cases this one, d dead this one, all, lost, y/yd this year, end tick the last ended, who, nu,
//   cu tick honey and thyme were thought of | null, cn by whom, sh/st spoons and steamings not yet paid for, hs honey and
//   ht herb bundles spent ever, yh/yt this year, td children dosed today }
const COUGH_HONEY = 0.45;   // a dosed child's risk with honey and thyme
const COUGH_THYME = 0.65;   // ... with the thyme steam alone
const COUGH_DOSES = 4;      // child-days one honey or one herb bundle lasts
const COUGH_DOSED = (C) => { C.cu = C.cu ?? null; C.cn = C.cn ?? null; for (const k of ['sh', 'st', 'hs', 'ht', 'yh', 'yt', 'td']) if (C[k] === undefined) C[k] = 0; return C; };
const COUGH_DAYS = 20;      // coughing for 20-34 days
const COUGH_OPEN = 7;       // children who never had it before it can take hold
const COUGH_SEED = 0.012;   // daily chance it takes hold then, autumn to spring
const COUGH_GAP = 4;        // years at least between outbreaks
const COUGH_FROM = 3;       // not before this year
const COUGH_HOUSE = 0.1;    // daily chance per coughing housemate
const COUGH_PLAY = 0.3;     // daily chance x share of the children coughing
const COUGH_GROWN = 0.3;    // an island-born grown-up who never had it catches it this much less often (and it never kills them)
const COUGH_RISK = [0.007, 0.003, 0.0014, 0.0007, 0.0003, 0.0002]; // daily risk of dying by age in years; 6-13: COUGH_RISK_BIG
const COUGH_RISK_BIG = 0.0001;
const COUGH_NURSE = 4;
export const coughOpen = (w, p, a) => !p.dead && !p.cg && !p.cgi && (a < 14 || p.mother != null);
export const coughKept = (w, p) => !!(p.cg && ageY(w, p) < 14) || !!(w.cough && w.cough.nu.length && w.cough.nu.includes(p.id));
function coughs(w, p, fx) {
  const C = w.cough;
  p.cg = w.t + (COUGH_DAYS + ri(w, 15)) * TICKS_PER_DAY;
  C.n++; C.all++; C.y++;
  if (fx) fx.push({ x: p.x, y: p.y - 0.5, text: 'cough', color: 'sick' });
}
function coughDay(w, c, fx) {
  let C = w.cough, sick = 0, small = 0, kids = 0;
  if (C) { C.nu = []; C.td = 0; }
  const H = C && C.cu != null ? w.heal : null, B = H ? w.bees : null;
  for (const p of w.people) {
    if (p.dead) continue;
    const a = ageY(w, p);
    if (a < 14) kids++;
    if (!p.cg) continue;
    if (p.cg <= w.t) { p.cg = undefined; p.cgi = 1; continue; }
    let risk = a < COUGH_RISK.length ? COUGH_RISK[Math.floor(a)] : a < 14 ? COUGH_RISK_BIG : 0;
    if (p.hunger > 4) risk *= 2;
    if (w.stats.cold) risk *= 1.5;
    if (H && a < COUGH_RISK.length) { // honey and thyme for the small ones
      if (a >= 1 && B && B.hy >= 1) {
        risk *= COUGH_HONEY; C.td++;
        if (++C.sh >= COUGH_DOSES) { C.sh = 0; B.hy--; C.hs++; C.yh++; if (fx) fx.push({ x: p.x, y: p.y - 0.5, text: 'honey', color: 'herb' }); }
      } else if (H.s >= 1) {
        risk *= COUGH_THYME; C.td++;
        if (++C.st >= COUGH_DOSES) { C.st = 0; H.s--; C.ht++; C.yt++; if (fx) fx.push({ x: p.x, y: p.y - 0.5, text: 'thyme', color: 'herb' }); }
      }
    }
    if (risk && rnd(w) < risk) { C.d++; C.lost++; C.yd++; die(w, p, 'died of the whooping cough'); continue; }
    sick++;
    if (a < 14) small++;
    if (a < COUGH_NURSE) { // the mother sits at home with it, or the father if she is gone
      const m = aliveId(w, p.mother), f = aliveId(w, p.father);
      const q = m && !m.sick && ageY(w, m) >= 14 ? m : f && !f.sick && ageY(w, f) >= 14 ? f : null;
      if (q && !C.nu.includes(q.id)) C.nu.push(q.id);
    }
  }
  if (C && !sick && C.n) { // the last child is breathing easy again
    const text = C.d
      ? `The whooping cough leaves ${w.name}. ${plural(C.n, 'islander', 'islanders')} coughed through it, and ${C.d === 1 ? 'one of the smallest' : `${C.d} of the smallest`} did not live.`
      : `The whooping cough leaves ${w.name}. ${plural(C.n, 'islander', 'islanders')} coughed through it, and every one of them is still here.`;
    if (C.k === 1 || C.d >= 2) milestone(w, text); else log(w, text, C.d ? 'bad' : 'good');
    C.n = C.d = 0; C.end = w.t; C.who = null; C.td = 0;
  }
  if (sick) { // it passes in the house, and wherever the children play together
    const at = new Map();
    for (const p of w.people) if (p.cg && !p.dead && p.home != null) at.set(p.home, (at.get(p.home) || 0) + 1);
    const k = c.season === 3 ? 1.3 : c.season === 1 ? 0.7 : 1;
    const play = (COUGH_PLAY * small) / Math.max(6, kids);
    const caught = [];
    for (const p of w.people) {
      const a = ageY(w, p);
      if (!coughOpen(w, p, a)) continue;
      const h = p.home != null ? at.get(p.home) || 0 : 0;
      if (rnd(w) < Math.min(0.5, (h * COUGH_HOUSE + play) * k * (a < 14 ? 1 : COUGH_GROWN))) caught.push(p);
    }
    for (const p of caught) coughs(w, p, fx);
    return;
  }
  // it takes hold in the cold months, once enough children have never had it
  if (c.year < COUGH_FROM || c.season === 1 || (C && C.end != null && w.t - C.end < COUGH_GAP * TICKS_PER_YEAR)) return;
  const open = w.people.filter((p) => ageY(w, p) < 14 && coughOpen(w, p, ageY(w, p)));
  if (open.length < COUGH_OPEN || rnd(w) >= COUGH_SEED) return;
  const p = open[ri(w, open.length)];
  const first = !C;
  if (first) { C = w.cough = COUGH_DOSED({ k: 0, n: 0, d: 0, all: 0, lost: 0, y: 0, yd: 0, end: null, who: null, nu: [] }); if (!w.techs.includes('cough')) w.techs.push('cough'); }
  C.k++; C.who = p.name;
  coughs(w, p, fx);
  const he = pron(p), his = poss(p);
  const healer = !first && C.cu == null && C.lost >= 1 && w.heal ? aliveId(w, w.heal.id) : null;
  if (healer) { // the healer remembers the last time, and goes out for thyme
    C.cu = w.t; C.cn = healer.name;
    const g = (w.graves || []).filter((q) => q.why === 'died of the whooping cough').pop();
    const sweet = w.bees && w.bees.hy >= 1;
    milestone(w, `The whooping cough is back on ${w.name}: ${p.name} wakes in the night whooping, and ${open.length} children here have never had it. ${healer.name} has not forgotten the last time${g ? `, or ${g.n}` : ''}. Before noon ${pron(healer)} is back from the dry slopes with an armful of wild thyme, and sets a pot of it steaming by every coughing bed${sweet ? `; for the ones past their first year ${pron(healer)} stirs a spoon of honey from the bee garden into the brew, and the fits come gentler after it` : ''}. It does not stop the cough going round, but the little ones breathe easier through the night. ${w.name} has a cure for the whooping cough, or the nearest thing to one.`);
    return;
  }
  if (first) milestone(w, `In the dark before dawn ${p.name} wakes coughing: a hard dry cough that comes in long fits until ${he} cannot get a breath, and then a great whooping gasp as the air goes back in. The grown-ups look at each other over ${his} head. Every one of the settlers had this as a child, far away over the sea, and remembers it; none of the ${open.length} children born on ${w.name} ever has. Nobody knows anything to do for it but keep the little ones warm and sit up with them through the night.`);
  else log(w, `The whooping cough is back on ${w.name}. ${p.name} wakes in the night whooping, and ${open.length} children here have never had it.`, 'bad');
}

// ---------- temper ----------
// Everyone is born with a temper: quick to anger, even-tempered, bold, timid, or none of these. Nearly half take after
// a parent (mother or father, if that parent had one); the rest draw their own. It is fixed from a hash of the id, so
// it costs the random stream nothing. Quick tempers start feuds, turn spats into blows and push away the bowl; an even
// temper keeps a spat from coming to blows and is the one the island sends for with the peace cup; at the standing
// stones the bold hold fast and the timid run. p.tm 'h' | 'c' | 'b' | 't' | null
// w.quarrel.cl tick a cool head first carried the bowl, ch feuds a quick temper started, cr bowls a quick temper pushed away
export const TEMPER = { h: 'quick to anger', c: 'even-tempered', b: 'bold', t: 'timid' };
const TEMPER_KIN = 0.45;     // chance of taking after a parent
const TEMPER_ODDS = [['h', 0.18], ['c', 0.2], ['b', 0.14], ['t', 0.14]]; // the rest: none to speak of
const TEMPER_PICK = 0.6;     // chance a new feud starts at a quick-tempered head's door, if there is one
const TEMPER_SEED = 0.2;     // a feud is this much likelier for each quick-tempered head (at most 3)
const TEMPER_BLOWS = 1.7;    // a spat comes to blows this much more often with a quick temper in it
const TEMPER_COOL = 0.5;     // ... and this much less often with an even temper in it
const TEMPER_BOWL = 0.15;    // more chance the bowl is drunk when an even-tempered hand carries it
const TEMPER_PROUD = 0.7;    // less when either head is quick to anger
const TEMPER_FEAR = { b: 0.4, t: 2 }; // the night at the stones
function temperBorn(w, id, mother, father) {
  if (hash(id, 7919, w.seed + 31) < TEMPER_KIN) {
    const pid = hash(id, 104729, w.seed + 37) < 0.5 ? mother : father, par = pid != null && w.people.find((o) => o.id === pid);
    if (par && par.tm) return par.tm;
  }
  let d = hash(id, 15485863, w.seed + 41);
  for (const [k, v] of TEMPER_ODDS) { if (d < v) return k; d -= v; }
  return null;
}
export const temperWord = (p) => (p && p.tm && TEMPER[p.tm]) || null;
// a parent alive with the same temper: "like her mother"
export function temperLike(w, p) {
  if (!p.tm) return null;
  for (const id of [p.mother, p.father]) { const o = id != null && w.people.find((q) => q.id === id); if (o && o.tm === p.tm) return o; }
  return null;
}
// A temper is where a life starts, not where it has to end. A mauling can leave the bold (or the steady) jumpy; the nerve
// can come back over the years. Grief over a partner or a child can sour the even-tempered. A name earned with a spear,
// in the fog or in the race makes the shy walk taller. And a quick temper cools beside an even-tempered partner, or with age.
// p.tw [old temper or 0, year, cause] keeps the last change; w.temper {n changes ever, y this year, k causes seen [..]}
const TEMPER_SHAKEN = { b: 0.25, null: 0.35 }; // chance a mauling leaves them timid, by the temper they had
const TEMPER_NERVE = 0.12;   // a year, chance the fright wears off (from the 2nd year on)
const TEMPER_GRIEF = 0.1;  // chance a death in the family sours a steady or plain temper
const TEMPER_NAMED = { t: 0.6, null: 0.3 }; // chance a hard-won byname makes them bold
const TEMPER_MELLOW = { c: 0.15, b: 0.04, t: 0.04, null: 0.04 }; // a year, quick temper beside a partner under one roof, by theirs
const TEMPER_OLD = 0.08;     // a year, quick temper past TEMPER_OLD_AGE
const TEMPER_OLD_AGE = 50;
const TEMPER_HEAL = 0.1;     // a year, chance a temper soured by grief comes back to what it was (from the 2nd year on)
const TEMPER_HEAL_KIN = 2.5; // x that with a partner under the same roof, or a child born since the loss
const TEMPER_WHY = { f: 'mauled by a beast', r: 'the fright wore off', g: 'soured by grief', n: 'earned a name', m: 'years beside a calmer partner', a: 'mellowed with age', e: 'the grief eased', l: 'a bad fall from a tree' };
function temperShift(w, p, to, why, text) {
  const T = w.temper || (w.temper = { n: 0, y: 0, k: [] });
  p.tw = [p.tm || 0, clock(w.t).year, why];
  p.tm = to;
  T.n++; T.y++;
  if (T.k.includes(why)) return log(w, text, 'info');
  T.k.push(why);
  milestone(w, text);
}
// after a wound from a beast: some never quite get over it
function shaken(w, p, what) {
  if (!p || p.dead || ageY(w, p) < 10) return;
  const odds = TEMPER_SHAKEN[p.tm];
  if (odds === undefined || rnd(w) >= odds) return;
  const He = Cap(pron(p));
  temperShift(w, p, 't', 'f', p.tm === 'b'
    ? `${p.name} was the boldest on ${w.name} before ${what}. ${He} keeps to the paths now, starts at a snapped twig, and will not go past the last house after dusk.`
    : `${p.name} has not been the same since ${what}. ${He} jumps at every noise in the trees, and goes out to the woodpile only when somebody goes too.`);
}
// at a death: the partner and the parents grieve
function grieve(w, dead) {
  const kin = [];
  if (dead.partner != null) kin.push(dead.partner);
  if (ageY(w, dead) < 16) kin.push(dead.mother, dead.father);
  for (const id of kin) {
    const o = id != null && aliveId(w, id);
    if (!o || o.dead || ageY(w, o) < 14 || (o.tm && o.tm !== 'c') || rnd(w) >= TEMPER_GRIEF) continue;
    const him = o.sex === 'f' ? 'her' : 'him', rel = id === dead.partner ? (dead.sex === 'f' ? 'wife' : 'husband') : ageY(w, dead) < 5 ? (dead.sex === 'f' ? 'little daughter' : 'little son') : dead.sex === 'f' ? 'daughter' : 'son';
    temperShift(w, o, 'h', 'g', `Since ${poss(o)} ${rel} ${dead.name} was laid in the earth, ${o.name}${o.tm === 'c' /* read before the shift: the text is built first */ ? `, once the calmest on ${w.name},` : ''} has had a short fuse. A dropped bowl or a goat in the garden is enough to set ${him} off.`);
  }
}
// a hard-won byname: hunter, wolf-slayer, finder in the fog, winner of the race
function heartened(w, p, full) {
  const odds = TEMPER_NAMED[p.tm];
  if (odds === undefined || rnd(w) >= odds) return;
  const him = p.sex === 'f' ? 'her' : 'him';
  temperShift(w, p, 'b', 'n', p.tm === 't'
    ? `${full} was the shy one once, who hid behind the door when strangers came. Nobody remembers that now; ${pron(p)} is first out when there is trouble.`
    : `Since they started calling ${him} ${full}, ${p.name} walks taller, and is first out of the door when the dogs bark in the night.`);
}
// once a year: quick tempers cool, frights wear off
function temperYear(w, c) {
  if (w.temper) w.temper.y = 0;
  for (const p of w.people) {
    if (p.dead) continue;
    const a = ageY(w, p), His = Cap(poss(p));
    if (p.tm === 't' && p.tw && (p.tw[2] === 'f' || p.tw[2] === 'l') && c.year - p.tw[1] >= 2 && rnd(w) < TEMPER_NERVE) {
      const was = p.tw[0] || null;
      temperShift(w, p, was, 'r', p.tw[2] === 'l'
        ? `${p.name} goes up the big oak at the edge of the woods again, slowly, testing every branch, for the first time since the fall in year ${p.tw[1]}. ${His} nerve has come back.`
        : `${p.name} walks out alone to the edge of the trees at dusk, for the first time since ${p.sex === 'f' ? 'she' : 'he'} was mauled in year ${p.tw[1]}. ${His} nerve has come back.`);
      continue;
    }
    if (p.tm === 'h' && p.tw && p.tw[2] === 'g' && c.year - p.tw[1] >= 2 && griefEases(w, p, c)) continue;
    if (p.tm !== 'h' || a < 20) continue;
    const q = p.partner != null && aliveId(w, p.partner);
    if (q && !q.dead && q.home === p.home && TEMPER_MELLOW[q.tm] && rnd(w) < TEMPER_MELLOW[q.tm])
      temperShift(w, p, null, 'm', `Years beside ${q.name}${q.tm === 'c' ? ', who never raises ' + poss(q) + ' voice,' : ''} have taken the edge off ${p.name}. ${Cap(pron(p))} still flares up, but it is over before the pot boils.`);
    else if (a >= TEMPER_OLD_AGE && rnd(w) < TEMPER_OLD)
      temperShift(w, p, null, 'a', `${p.name} has mellowed with the years. The children who once ran from ${poss(p)} temper now sit at ${p.sex === 'f' ? 'her' : 'his'} feet by the fire.`);
  }
}
// Grief does not last for ever. A temper soured by a death comes back to what it was, sooner with someone at home to
// come back to: a partner under the same roof (a new one, or the one who lost the child too), or a baby born since.
function griefEases(w, p, c) {
  const q = p.partner != null && aliveId(w, p.partner), home = q && !q.dead && q.home === p.home ? q : null;
  const lostAt = (p.tw[1] - 1) * TICKS_PER_YEAR; // the start of the year the temper soured
  let baby = null;
  for (const o of w.people) if (!o.dead && (o.mother === p.id || o.father === p.id) && o.born >= lostAt && (!baby || o.born > baby.born)) baby = o;
  if (rnd(w) >= TEMPER_HEAL * (home || baby ? TEMPER_HEAL_KIN : 1)) return false;
  const was = p.tw[0] || null, yrs = c.year - p.tw[1], He = Cap(pron(p));
  const calm = was === 'c' ? `the old calm is back in ${poss(p)} voice` : `${pron(p)} can laugh at a spilt pot again`;
  temperShift(w, p, was, 'e', baby && (!home || rnd(w) < 0.5)
    ? `${p.name} sits by the door with little ${baby.name} on ${poss(p)} knee, singing under ${poss(p)} breath. ${yrs} years after the grave was dug, ${calm}.`
    : home
      ? `${yrs} years on, ${p.name} has stopped flaring up at every little thing. ${home.name} has borne the worst of it without a word, and now ${calm}.`
      : `${He} still ${w.yard ? 'walks out to the burying ground' : 'stands looking at the sea'} now and then, but ${yrs} years on the edge has gone off ${p.name}: ${calm}.`);
  return true;
}
// for the card: what the temper used to be, and why it changed
export function temperWas(p) {
  if (!p || !p.tw) return null;
  return { was: TEMPER[p.tw[0]] || 'nothing to speak of', y: p.tw[1], why: TEMPER_WHY[p.tw[2]] || '' };
}

// ---------- quarrels ----------
// Once the village is big enough, two neighbouring households fall out over something small (goats in the grain,
// the race, missing comb, a dog, a woodpile) and stop speaking. While it lasts nobody from one house is married to
// anyone from the other, there are spats now and then, and sometimes blows: the one who comes off worse is laid up
// for a few days. It ends at a gathering (midsummer or the longest night) when the eldest makes the two heads drink
// from one bowl, or at a graveside when one of them dies. The first time the bowl works, the island keeps the custom
// (the peace cup), and later quarrels end sooner and come to blows less.
// w.quarrel { k quarrels, cur, end tick the last ended, y spats this year, yf fights this year, f fights ever,
//   m mended over the bowl, br [ids laid up after a fight], cup tick the peace cup was first shared or null }
// cur { a, b house ids, ai, bi, an, bn the two heads, d day it began, why, n spats, f fights }
const QUARREL_FROM = 6;      // not before this year
const QUARREL_POP = 18;      // people on the island before households have neighbours enough to fall out with
const QUARREL_GAP = 3;       // years at least between one quarrel ending and the next
const QUARREL_SEED = 0.003;  // daily chance, x houses / 8 (at most x3)
const QUARREL_SPAT = 0.04;   // daily chance of a spat while it lasts
const QUARREL_BLOWS = 0.3;   // chance a spat comes to blows (half that once the peace cup is kept)
const QUARREL_HURT = 3;      // days laid up after coming off worse (3-5)
const QUARREL_MIN = 45;      // days before anyone will try to end it
const QUARREL_MEND = 0.35;   // chance the eldest ends it at a gathering
const QUARREL_MEAD = 0.25;   // more with mead in the bowl
const QUARREL_CUP = 0.85;    // once the peace cup is the custom
const QUARREL_LONG = 2;      // years before both sides are sick of it and it ends at the next gathering
const SPATS = [
  (a, b) => `${a} and ${b} meet on the path to the fields and neither will step aside. They stand there glaring until the people behind them have to go round through the grain.`,
  (a, b) => `Somebody has kicked over ${b}'s woodpile in the night. Nobody asks ${a}'s house about it, but everybody thinks it.`,
  (a, b) => `At the hearth ${a} gets up and moves to the far side as soon as ${b} sits down.`,
  (a, b) => `The children of ${a}'s house throw clods at the children of ${b}'s, and nobody stops them.`,
  (a, b) => `${b} says something about ${a} at the spring, loud enough to be heard.`,
  (a, b) => `${a} will not lend ${b} an axe, though ${b}'s has a cracked haft.`,
];
const quarrelOf = (w) => (w.quarrel && w.quarrel.cur) || null;
export const quarrelHouses = (w) => { const C = quarrelOf(w); return C ? [C.a, C.b] : null; };
export const quarrelBruised = (w, p) => !!(p.hurt && w.quarrel && w.quarrel.br.includes(p.id));
// is this pair kept apart by the quarrel?
const apart = (w, f, o) => { const C = quarrelOf(w); return !!C && f.home != null && o.home != null && ((f.home === C.a && o.home === C.b) || (f.home === C.b && o.home === C.a)); };
function houseHead(w, id) {
  let best = null;
  for (const p of w.people) if (!p.dead && p.home === id && ageY(w, p) >= 18 && (!best || p.born < best.born || (p.born === best.born && p.id < best.id))) best = p;
  return best;
}
function quarrelDay(w, c, fx) {
  const Q = w.quarrel;
  if (Q && Q.br.length) Q.br = Q.br.filter((id) => { const p = aliveId(w, id); return p && p.hurt; });
  if (Q && Q.pr) lovePromise(w);
  const C = Q && Q.cur;
  if (C) {
    const a = aliveId(w, C.ai), b = aliveId(w, C.bi);
    if (!a || !b) return quarrelGrave(w, a || b, C);
    if (a.home !== C.a || b.home !== C.b) { quarrelOver(w); return log(w, `${C.an} and ${C.bn} no longer live next door to each other, and the quarrel between their houses goes cold.`, 'info'); }
    if (rnd(w) < QUARREL_SPAT) quarrelSpat(w, c, C, a, b, fx);
    loveDay(w, c, C, fx);
    return;
  }
  const homes = quarrelHomes(w, c);
  if (!homes) return;
  // old bad blood flares up by itself
  const R = w.amb && w.amb.rv.find((r) => r.h >= RV_FEUD);
  if (R && rnd(w) < RV_FEUD_DAY) {
    const A2 = homes.find((b) => b.id === R.a), B2 = homes.find((b) => b.id === R.b);
    if (A2 && B2) return quarrelBegin(w, c, [A2, B2], fx);
  }
  const heads = new Map(); // each house's head in one pass (as houseHead)
  for (const p of w.people) {
    if (p.dead || p.home == null || ageY(w, p) < 18) continue;
    const o = heads.get(p.home);
    if (!o || p.born < o.born || (p.born === o.born && p.id < o.id)) heads.set(p.home, p);
  }
  let hot = 0;
  for (const b of homes) if (heads.get(b.id).tm === 'h') hot++;
  if (rnd(w) >= QUARREL_SEED * Math.min(3, homes.length / 8) * (1 + TEMPER_SEED * Math.min(3, hot))) return;
  quarrelBegin(w, c, homes, fx);
}
// the households that could fall out now, or null if it is too soon (or too few) for a new quarrel
function quarrelHomes(w, c) {
  const Q = w.quarrel;
  if ((Q && Q.cur) || c.year < QUARREL_FROM || w.people.length < QUARREL_POP || (Q && Q.end != null && w.t - Q.end < QUARREL_GAP * TICKS_PER_YEAR)) return null;
  const homes = w.buildings.filter((b) => isHouse(b) && b.progress >= 1 && occupants(w, b.id) >= 2 && houseHead(w, b.id));
  return homes.length >= 3 ? homes : null;
}
function quarrelBegin(w, c, homes, fx, ale) {
  const lov = !ale && rnd(w) < LOVE_CAUSE ? loveCause(w, homes) : null; // a girl caught with a lad her father will not have
  const hotDoor = lov || ale ? [] : homes.filter((b) => houseHead(w, b.id).tm === 'h'); // a quick temper is the likeliest to start it
  let A = lov ? lov.A : hotDoor.length && rnd(w) < TEMPER_PICK ? hotDoor[ri(w, hotDoor.length)] : homes[ri(w, homes.length)], B = lov ? lov.B : null, bd = Infinity; // or they fall out with the people next door
  if (!B) for (const o of homes) if (o !== A) { const d = d2(A.x, A.y, o.x, o.y); if (d < bd) { bd = d; B = o; } }
  const a = houseHead(w, A.id), b = houseHead(w, B.id);
  const young = (id, not) => { let best = null; for (const p of w.people) if (!p.dead && p.home === id && p !== not && ageY(w, p) >= 6 && ageY(w, p) < 25 && (!best || p.id < best.id)) best = p; return best; };
  const ay = young(A.id, a), by = young(B.id, b);
  const RL = w.fest && w.fest.rl, racer = RL && RL.y >= c.year - 1 && w.people.find((p) => !p.dead && p.name === RL.nm && p.home === A.id);
  const why = [['word', `${a.name} and ${b.name} fall out over where one woodpile ends and the other begins, and then over everything else.`]];
  if (w.goats && w.goats.herd.length) why.push(['goats', `${ay ? ay.name : 'Somebody'} of ${a.name}'s house leaves a gap in the pen wattle, and by the time anyone sees, the goats have eaten a strip of young grain to the ground beside ${b.name}'s door. ${b.name} says it was done on purpose. ${a.name} says a goat is a goat.`]);
  if (racer && by && racer !== by) why.push(['race', `${by.name} of ${b.name}'s house still swears that ${racer.name} tripped ${by.sex === 'f' ? 'her' : 'him'} at the hazel stake. Words at the spring turn into shouting, and ${a.name} and ${b.name} each take their own child's side.`]);
  if (w.bees && ay) why.push(['honey', `Comb has gone from the bee log, and ${b.name} says ${ay.name} of ${a.name}'s house was seen with sticky hands. ${a.name} calls ${b.name} a liar in front of the whole hearth.`]);
  if (w.dogs && w.dogs.d.length && by) why.push(['dog', `A dog from ${a.name}'s doorway snaps at ${by.name}, and ${b.name} throws a stone at it and lames it. ${a.name} sees it done.`]);
  if (w.techs.includes('hunting') && ageY(w, a) < 55 && ageY(w, b) < 55) why.push(['spear', `${a.name} and ${b.name} both swear it was their spear that brought down the last boar, and neither will give up the hide.`]);
  const [k, text] = ale ? ['ale', `At the harvest home ${a.name} has had a jug too many, and says out loud by the fire what ${pron(a)} has always thought of ${b.name}'s house. ${b.name} stands up and knocks the jug out of ${poss(a)} hand, and the ale soaks into the ashes.`]
    : lov ? ['love', `${a.name} finds ${lov.f.name} after dark at the edge of the woods with ${lov.m.name} of ${b.name}'s house, and drags ${lov.f.sex === 'f' ? 'her' : 'him'} home by the arm. ${a.name} says before the whole hearth that no child of ${a.sex === 'f' ? 'hers' : 'his'} will go to ${b.name}'s house, and ${b.name} takes it as the insult it is.`]
    : why.length > 1 && rnd(w) < 0.85 ? why[1 + ri(w, why.length - 1)] : why[0];
  let Q = w.quarrel;
  const first = !Q;
  if (first) Q = w.quarrel = { k: 0, cur: null, end: null, y: 0, yf: 0, f: 0, m: 0, br: [], cup: null };
  Q.k++;
  const heat = a.tm === 'h' ? ` Nobody is surprised: ${a.name} was always quick to anger.` : b.tm === 'h' ? ` ${b.name} has never in ${poss(b)} life let a thing go.` : '';
  if (heat) Q.ch = (Q.ch || 0) + 1;
  Q.cur = { a: A.id, b: B.id, ai: a.id, bi: b.id, an: a.name, bn: b.name, d: c.day, why: k, n: 0, f: 0 };
  rvHeat(w, A.id, B.id, 4);
  if (lov) Q.cur.lv = { f: lov.f.id, m: lov.m.id, fn: lov.f.name, mn: lov.m.name, fh: a.name, mh: b.name, d: c.day, n: 0, on: null, x: 0, y: 0, at: 'beach', s: 1, k: c.day + LOVE_KEPT, go: 0 };
  if (first && !w.techs.includes('feud')) w.techs.push('feud');
  if (fx) fx.push({ x: A.x + 0.5, y: A.y - 0.5, text: 'a quarrel', color: 'sick' });
  const after = `From that day ${a.name}'s house and ${b.name}'s house do not speak. A thorn branch is laid across each doorstep, nobody from one will sit by anyone from the other at the fire, and no child of one will be married to a child of the other.`;
  if (first) milestone(w, `${text}${heat} ${after} It is the first feud on ${w.name}, and nobody knows how to end it.`);
  else log(w, `${text}${heat} ${after}${Q.cup != null ? ' Everyone waits for the next gathering and the bowl.' : ''}`, 'bad');
}
function quarrelSpat(w, c, C, a, b, fx, ale) {
  const Q = w.quarrel, flip = rnd(w) < 0.5, x = flip ? b : a, y = flip ? a : b;
  C.n++; Q.y++;
  rvHeat(w, C.a, C.b, 1);
  const fit = (id) => { let best = null; for (const p of w.people) { const ag = ageY(w, p); if (!p.dead && p.home === id && ag >= 16 && ag <= 45 && !p.sick && !p.hurt && (!best || Math.abs(ag - 24) < Math.abs(ageY(w, best) - 24))) best = p; } return best; };
  const p = fit(C.a), q = fit(C.b);
  const hot = p && q ? (p.tm === 'h' ? p : q.tm === 'h' ? q : null) : null, cool = p && q && (p.tm === 'c' || q.tm === 'c');
  if (!p || !q || rnd(w) >= (ale ? ALE_BLOWS : QUARREL_BLOWS) * (Q.cup != null ? 0.5 : 1) * (hot ? TEMPER_BLOWS : 1) * (cool ? TEMPER_COOL : 1)) return log(w, ale ? `At the harvest home ${x.name} and ${y.name} sit on opposite sides of the hearth all night, and every time the jug comes round one of them says something the other pretends not to hear.` : SPATS[ri(w, SPATS.length)](x.name, y.name), 'bad');
  const lose = rnd(w) < 0.5 ? p : q, win = lose === p ? q : p, days = QUARREL_HURT + ri(w, 3);
  lose.hurt = Math.max(lose.hurt || 0, w.t + days * TICKS_PER_DAY);
  if (!Q.br.includes(lose.id)) Q.br.push(lose.id);
  C.f++; Q.f++; Q.yf++;
  rvHeat(w, C.a, C.b, 1);
  if (fx) fx.push({ x: lose.x, y: lose.y - 0.5, text: 'blows', color: 'sick' });
  const where = ale ? 'by the hearth at the harvest home, over the ale, with the whole village pulling them apart' : ['behind the granary', 'down at the landing', 'at the edge of the fields', 'by the spring', 'in the middle of the path'][ri(w, 5)];
  log(w, `Words turn to blows between ${win.name} and ${lose.name} ${where}.${hot ? ` ${hot.name}, quick to anger as ever, swings first.` : ''} ${lose.name} comes home with a split lip and an eye swelling shut, and is no use for ${days} days.${C.f === 1 && Q.f === 1 ? ` Nobody on ${w.name} has struck anyone before.` : ''}`, 'bad');
}
// one head is dead: the other comes to the graveside, and the quarrel is buried with them
function quarrelGrave(w, alive, C) {
  const dead = alive && alive.id === C.ai ? C.bn : C.an;
  quarrelOver(w);
  rvHeat(w, C.a, C.b, -2);
  const wed = loveWed(w, C, (f, m) => ` Before the month is out ${f} and ${m}, who have been slipping out to meet all along, are joined at the fire, and nobody says a word against it.`);
  if (!alive) return log(w, `${C.an} and ${C.bn} are both in the burying ground now, and their houses have forgotten what the quarrel was about.${wed}`, 'info');
  log(w, `${dead} is laid in the earth, and ${alive.name} comes to the graveside and stands with ${dead}'s house. Whatever the quarrel was, it goes into the ground too. The thorn branches are taken off the doorsteps.${wed}`, 'good');
}
function quarrelOver(w) {
  const Q = w.quarrel;
  Q.cur = null; Q.end = w.t;
}
// at a gathering: will the eldest bring the two heads to the fire and make them drink from one bowl?
function quarrelMend(w, c, at, mead) {
  const Q = w.quarrel, C = Q && Q.cur;
  if (!C || c.day - C.d < QUARREL_MIN) return;
  const a = aliveId(w, C.ai), b = aliveId(w, C.bi);
  if (!a || !b || a.sick || b.sick) return;
  const days = c.day - C.d, long = days >= QUARREL_LONG * DAYS_PER_YEAR;
  const L = loveOf(w, C), known = !!(L && L.s);
  // the bowl goes to the eldest, or, once the peace cup is the custom, to the eldest who keeps a cool head
  let who = null, cool = null;
  for (const p of w.people) {
    if (p.dead || p.sick || p.home === C.a || p.home === C.b || ageY(w, p) < 30) continue;
    if (!who || p.born < who.born || (p.born === who.born && p.id < who.id)) who = p;
    if (p.tm === 'c' && (!cool || p.born < cool.born || (p.born === cool.born && p.id < cool.id))) cool = p;
  }
  const eldest = who;
  if (Q.cup != null && cool) who = cool;
  const calm = !!who && who.tm === 'c', proud = a.tm === 'h' ? a : b.tm === 'h' ? b : null;
  const odds = Math.min(0.95, (Q.cup != null ? QUARREL_CUP : QUARREL_MEND + (mead ? QUARREL_MEAD : 0)) + (calm ? TEMPER_BOWL : 0)) * (known ? LOVE_STUBBORN : 1) * (proud ? TEMPER_PROUD : 1);
  const night = at === 'fest' ? 'midsummer night' : hallBuilt(w) ? 'the longest night, in the hall,' : 'the longest night';
  if (!long && rnd(w) >= odds) {
    const push = proud ? ` ${who ? who.name : 'The eldest'} brings the bowl over, and ${proud.name} pushes it away so hard it spills.` : '';
    if (proud) Q.cr = (Q.cr || 0) + 1;
    if (known && !L.go) { // the bowl was not shared, and the two of them give up waiting for it
      L.go = 1;
      return log(w, `On ${night} ${C.an} and ${C.bn} sit on opposite sides of the fire and do not look at each other.${push} ${L.fn} and ${L.mn} do not look at anyone else. Somebody hears ${L.fn} say that the far isle is not so far.`, 'bad');
    }
    return log(w, `On ${night} ${C.an} and ${C.bn} sit on opposite sides of the fire and do not look at each other.${push}`, proud ? 'bad' : 'info');
  }
  const firstCool = calm && who !== eldest && Q.cl == null;
  if (calm && who !== eldest && Q.cl == null) Q.cl = w.t;
  const by = who ? `${who.name}${calm ? `, who has never been heard to raise ${poss(who)} voice,` : ''}` : 'the eldest', bowl = mead ? 'with mead' : 'from the spring';
  const first = Q.cup == null;
  quarrelOver(w);
  rvHeat(w, C.a, C.b, -4);
  Q.m++;
  // and to seal it, a match across the two doorsteps if there is one to be had: the secret lovers first
  let seal = loveWed(w, C, (f, m) => known
    ? ` Then ${by} calls ${f} and ${m} into the light too, and everyone knows why. They are pledged before the bowl is cold, and that settles it.`
    : ` Before the night is out ${f} of one house is pledged to ${m} of the other, and only then does it come out that they have been meeting in secret for months.`);
  if (!seal) for (const f of w.people) {
    if (f.dead || f.sex !== 'f' || f.partner != null || ageY(w, f) < 17 || (f.home !== C.a && f.home !== C.b)) continue;
    const m = w.people.find((o) => o.home === (f.home === C.a ? C.b : C.a) && matches(w, f, o));
    if (!m) continue;
    f.partner = m.id; m.partner = f.id; f.wants = true;
    seal = ` Before the night is out ${f.name} of one house is pledged to ${m.name} of the other, and that settles it.`;
    break;
  }
  const len = days >= DAYS_PER_YEAR ? 'More than a year' : `${Math.round(days / 30)} months`;
  if (first) {
    Q.cup = w.t;
    if (!w.techs.includes('peacecup')) w.techs.push('peacecup');
    milestone(w, `On ${night} ${by} stands up by the fire and will not sit down again until ${C.an} and ${C.bn} come into the light. ${Cap(by)} fills one bowl ${bowl}, puts it in ${C.an}'s hands and then in ${C.bn}'s, and they drink from it in front of everyone. ${len} of not speaking are over, and the thorn branches come off the doorsteps.${seal} From now on any quarrel on ${w.name} is brought to the fire and ended over one shared bowl. ${w.name} keeps the peace cup.`);
  } else if (firstCool) {
    milestone(w, `On ${night} it is not ${eldest ? eldest.name : 'the eldest'} who carries the peace cup but ${by} and nobody minds: ${C.an} and ${C.bn} would not drink for a sharp word, and from ${who.name} there are none. They drink from it in front of everyone. ${len} of not speaking are over.${seal} From now on the bowl goes to whoever keeps the coolest head.`);
  } else log(w, `On ${night} ${by} brings ${C.an} and ${C.bn} to the fire, and they drink from the peace cup in front of everyone. ${len} of not speaking are over.${seal}`, 'good');
}

// ---------- wishes, bad blood and the choosing of the eldest ----------
// A grown islander may take a wish (p.wi { k, y year taken, t target id, s [mine, theirs] deed scores at the start,
// r roofs and b boars at the start }) that steers what they pick and comes true or fails in the chronicle:
//   b  to bring home a boar: may take the spear down and lead a boar hunt, and goes to any hunt before other work
//   h  to raise a roof for a match: works on every building going up, and once a roof is up is the first to be paired
//   i  to see the far isle: the first to go with the midsummer guests, even on a small island; gives it up on marrying
//   r  to outdo someone of a house the family has bad blood with: out with the hunters; a lead of deeds decides it
//   e  to be chosen eldest: stands at the next choosing, with more weight behind them
// When it ends, p.wd [k, year, 1 came true | 0 failed | 2 let go] is kept for the follow card.
// Houses build up bad blood (w.amb.rv [{ a, b house ids, h heat, y year it began, m most heat }]) through feuds, blows
// and close choosings; it cools a point a year, the peace cup takes most of it away, and hot enough it starts a feud.
// The eldest is chosen: w.amb { ch id, cn name, cy year chosen (null: simply the oldest), cv [names stood against],
//   hv [hands for each, winner first], ct { d day of the choosing, was name } pending, cs choosings held,
//   n wishes ever, k came true, f failed }.
// When the eldest dies or sails away, three nights later the oldest grown islanders (and one who wishes it) stand by
// the fire and everyone grown raises a hand for one of them: standing (age, deeds, byname, kin, trade, temper) plus
// kinship with the one raising the hand, less any bad blood between their houses.
const WISH_AGE = 16;         // grown enough to want something out loud
const WISH_DAY = 0.0012;     // daily chance for each grown islander without a wish (about one in two years)
const WISH_SHARE = 4;        // at most one wish held for every this many grown islanders
const WISH_REST = 2;         // years after a wish ends before the same islander takes another
const WISH_YEARS = { b: 6, h: 8, i: 8, r: 6, e: 25 };
const WISH_BOARS = 2;        // at most this many sworn to bring home a boar at once (one or two boars are taken a year)
const RIVAL_WIN = 4;         // lead of deed score (since the wish) that settles a rivalry
const ISLE_WISH = 0.6;       // chance one who wishes to see the far isle goes with the guests
const ISLE_WISH_POP = 20;    // people on the island before even a wisher would leave it
const CHOOSE_DAYS = 3;       // nights between the eldest's death and the choosing
const CHOOSE_AGE = 30;       // old enough to stand
const CHOOSE_KIN = 10;       // a hand goes to kin
const CHOOSE_BAD = 12;       // and not to a house with bad blood
const CHOOSE_WHIM = 22;      // the rest is liking, and what was said at the spring that morning
const RV_HOT = 3;            // bad blood enough for a rival wish, and to sway a hand
const RV_FEUD = 7;           // hot enough to start a feud by itself
const RV_FEUD_DAY = 0.004;   // daily chance it does, once it is that hot
const RV_TOP = 12, RV_MAX = 2;
const ambShape = () => ({ ch: null, cn: null, cy: null, cv: [], hv: null, ct: null, cs: 0, n: 0, k: 0, f: 0, rv: [] });
const deedScore = (p) => { const d = p.dd || {}; return 3 * ((d.b || 0) + (d.d || 0) + (d.w || 0)) + 4 * (d.r || 0) + 2 * (d.h || 0) + 3 * (d.l || 0) + Math.floor((d.f || 0) / 300) + Math.floor((d.g || 0) / 3000); };
const houseName = (w, id) => { const h = houseHead(w, id); return h ? `${h.name}'s house` : 'an empty house'; };
function rvOf(w, a, b) {
  const A = w.amb;
  if (!A || a == null || b == null || a === b) return null;
  return A.rv.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)) || null;
}
const badBlood = (w, a, b) => { const r = rvOf(w, a, b); return !!r && r.h >= RV_HOT; };
function rvHeat(w, a, b, n) {
  const A = w.amb;
  if (!A || a == null || b == null || a === b) return;
  let r = rvOf(w, a, b);
  if (!r) {
    if (n <= 0) return;
    if (A.rv.length >= RV_MAX) { A.rv.sort((x, y) => x.h - y.h || x.y - y.y); if (A.rv[0].h > n) return; A.rv.shift(); }
    r = { a, b, h: 0, y: clock(w.t).year, m: 0 };
    A.rv.push(r);
  }
  r.h = Math.max(0, Math.min(RV_TOP, r.h + n));
  if (r.h > r.m) r.m = r.h;
}
function rivalYear(w) {
  const A = w.amb;
  for (const r of A.rv.slice()) {
    const ha = houseHead(w, r.a), hb = houseHead(w, r.b);
    r.h = Math.max(0, r.h - (ha && hb ? 1 : 3));
    if (r.h > 0) continue;
    A.rv = A.rv.filter((o) => o !== r);
    if (r.m >= RV_HOT && ha && hb) log(w, `Nobody can quite say any more what ${ha.name}'s house and ${hb.name}'s house had against each other. The bad blood of year ${r.y} has gone cold.`, 'info');
  }
}
// who stands at the choosing: the three oldest grown islanders of 30 or more, one of them in favour of one who wishes it
export function choosingWho(w) {
  const old = w.people.filter((p) => !p.dead && ageY(w, p) >= CHOOSE_AGE).sort((a, b) => a.born - b.born || a.id - b.id);
  const cand = old.slice(0, 3), wisher = old.find((p) => p.wi && p.wi.k === 'e' && !cand.includes(p));
  if (wisher) cand[Math.min(cand.length, 2)] = wisher;
  return cand;
}
function standing(w, p) {
  const d = p.dd || {};
  let s = Math.floor(ageY(w, p));
  if (d.by) s += 8;
  s += Math.min(8, (d.b || 0) + (d.d || 0) + (d.w || 0)) + Math.min(6, 2 * (d.r || 0)) + Math.min(6, d.h || 0) + Math.min(4, 2 * (d.l || 0));
  const kids = new Set();
  for (const o of w.people) if (!o.dead && (o.mother === p.id || o.father === p.id)) kids.add(o.id);
  let kin = kids.size;
  for (const o of w.people) if (!o.dead && (kids.has(o.mother) || kids.has(o.father))) kin++;
  s += Math.min(12, 2 * kin);
  const tr = tradeOf(w, p);
  if (tr && tr.sk != null) s += Math.min(8, Math.floor(tr.sk / 10));
  if (w.heal && w.heal.id === p.id) s += 6;
  s += { c: 6, b: 2, t: -2, h: -5 }[p.tm] || 0;
  if (p.wi && p.wi.k === 'e') s += 5;
  return s;
}
const kinTo = (v, q) => v.partner === q.id || v.mother === q.id || v.father === q.id || q.mother === v.id || q.father === v.id || sibling(v, q) || (v.home != null && v.home === q.home);
function choose(w, c, fx) {
  const A = w.amb, was = A.ct.was;
  A.ct = null;
  const grown = w.people.filter((p) => !p.dead && ageY(w, p) >= WISH_AGE);
  if (!grown.length) return;
  const cand = choosingWho(w);
  if (cand.length < 2) {
    const p = cand[0] || oldestGrown(w);
    if (!p) return;
    A.ch = p.id; A.cn = p.name; A.cy = c.year; A.cv = []; A.hv = null;
    return log(w, `${p.name} takes the eldest's place by the hearth that ${was || 'the dead'} kept. There is nobody old enough to stand against ${p.sex === 'f' ? 'her' : 'him'}.`, 'info');
  }
  const st = cand.map((p) => Math.floor(standing(w, p) / 2)), hands = cand.map(() => 0); // halved: no one is that far above the rest
  for (const v of grown) {
    let bi = 0, bs = -1e9;
    for (let i = 0; i < cand.length; i++) {
      const q = cand[i];
      const s = v === q ? 1e6 : st[i] + (kinTo(v, q) ? CHOOSE_KIN : 0) - (badBlood(w, v.home, q.home) ? CHOOSE_BAD : 0) + ri(w, CHOOSE_WHIM);
      if (s > bs) { bs = s; bi = i; }
    }
    hands[bi]++;
  }
  let wi = 0;
  for (let i = 1; i < cand.length; i++) if (hands[i] > hands[wi] || (hands[i] === hands[wi] && st[i] > st[wi])) wi = i;
  const win = cand[wi], him = win.sex === 'f' ? 'her' : 'him', first = !A.cs, total = grown.length;
  const order = cand.map((p, i) => i).sort((a, b) => hands[b] - hands[a] || a - b);
  const counts = order.map((i) => `${plural(hands[i], 'hand', 'hands')} for ${cand[i].name}`);
  const kinHands = grown.filter((v) => v !== win && kinTo(v, win)).length;
  const why = win.dd && win.dd.by ? `${pron(win)} is ${win.name} ${byname(win)}, and nobody has forgotten why`
    : win.tm === 'c' ? `nobody has ever heard ${win.name} raise ${poss(win)} voice`
    : kinHands * 2 >= hands[wi] ? `half the hands that went up for ${him} are ${poss(win)} own kin`
    : win === cand[0] ? `${win.name} has seen the most winters` : `${win.name} is the one people already go to`;
  const eldest = cand[0], gap = Math.floor(ageY(w, eldest) - ageY(w, win));
  const sour = win === eldest ? '' : eldest.tm === 'h' ? ` ${eldest.name}, the oldest of them, gets up and walks out into the dark.`
    : ` ${eldest.name}, ${gap >= 2 ? `older by ${gap} years` : 'the oldest of them by a few months'}, nods and moves along the bench.`;
  A.ch = win.id; A.cn = win.name; A.cy = c.year; A.cv = cand.filter((p) => p !== win).map((p) => p.name); A.hv = order.map((i) => hands[i]); A.cs++;
  const text = `Three nights after ${was || 'the eldest'} is laid in the earth, the grown islanders gather at the hearth to say who will sit in the eldest's place. ${andJoin(cand.map((p) => p.name).join('; '))} stand up by the fire, and one by one the hands go up: ${andJoin(counts.join('; '))}. ${win.name} takes the seat, because ${why}.${sour}`;
  if (first) milestone(w, `${text} Until now the eldest was simply whoever had seen the most winters. From now on ${w.name} chooses.`);
  else log(w, text, 'good');
  if (fx) fx.push({ x: w.fire.x + 0.5, y: w.fire.y - 1, text: 'the choosing', color: 'food' });
  // a close choosing leaves bad blood between the houses; a wish to be eldest comes true or is lost
  for (let i = 0; i < cand.length; i++) {
    const p = cand[i];
    if (p !== win && hands[i] * 3 >= total) rvHeat(w, win.home, p.home, 3);
    if (!p.wi || p.wi.k !== 'e') continue;
    if (p === win) wishEnd(w, p, c, 1, null);
    else wishEnd(w, p, c, 0, `${p.name} wanted the eldest's place for ${c.year - p.wi.y > 1 ? 'years' : 'a long time'} and has not got it. ${Cap(pron(p))} does not sit near the hearth for a while.`);
  }
}
function wishEnd(w, p, c, ok, text) {
  const A = w.amb;
  p.wd = [p.wi.k, c.year, ok];
  p.wi = undefined;
  if (ok === 1) A.k++; else A.f++;
  if (text) log(w, text, ok === 1 ? 'good' : 'info');
}
const WISH_SET = {
  b: (w, p) => `${p.name} has never brought down a boar, and says at the fire that ${pron(p)} will before the leaves turn twice.`,
  h: (w, p) => `${p.name} says ${pron(p)} will not be joined to anyone until ${pron(p)} has raised a roof with ${poss(p)} own hands.`,
  i: (w, p) => `${p.name} sits on the rocks below the hearth most evenings, looking at the grey line of the far isle, and says ${pron(p)} will stand on it one day.`,
  r: (w, p, t) => `${p.name}${houseHead(w, p.home) === p ? '' : ` of ${houseName(w, p.home)}`} cannot hear ${t.name}'s name without spitting, and means to outdo ${t.sex === 'f' ? 'her' : 'him'} in front of the whole island.`,
  e: (w, p) => `${p.name} has started sitting nearer the eldest's place at the hearth and giving advice nobody asked for. Everyone can see ${pron(p)} means to be chosen eldest one day.`,
};
function pickWish(w, c, p) {
  const a = ageY(w, p), A = w.amb, opts = [];
  const again = (k) => !!p.wd && p.wd[0] === k && p.wd[2] !== 1; // nobody swears the same thing twice after it came to nothing
  const held = (k) => { let n = 0; for (const o of w.people) if (!o.dead && o.wi && o.wi.k === k) n++; return n; };
  if (w.fauna && w.fauna.lair && w.techs.includes('hunting') && a <= 35 && !(p.dd && p.dd.b) && p.tm !== 't' && jobOf(w, p) !== 'hunt' && !again('b') && held('b') < WISH_BOARS) opts.push(['b', p.tm === 'b' ? 3 : 2]);
  if (a >= 17 && a <= 30 && p.partner == null && !inLove(w, p) && !again('h')) opts.push(['h', 3]);
  if (w.isle && w.techs.includes('farisle') && a >= 17 && a <= 30 && p.partner == null && !p.fi && !inLove(w, p) && !again('i')) opts.push(['i', p.tm === 'b' ? 5 : 3]);
  let t = null;
  if (a <= 45 && p.home != null) for (const r of A.rv) {
    if (r.h < RV_HOT || (r.a !== p.home && r.b !== p.home)) continue;
    const other = r.a === p.home ? r.b : r.a;
    for (const o of w.people) if (!o.dead && o.home === other && ageY(w, o) >= WISH_AGE && Math.abs(ageY(w, o) - a) <= 12 && (!t || Math.abs(ageY(w, o) - a) < Math.abs(ageY(w, t) - a))) t = o;
  }
  if (t) opts.push(['r', p.tm === 'h' ? 8 : 5]);
  if (a >= 35 && A.ch !== p.id && !again('e') && !held('e') && (p.dd && p.dd.by || p.tm === 'b' || p.tm === 'h' || (tradeOf(w, p) && tradeOf(w, p).sk >= 40))) opts.push(['e', 2]);
  if (!opts.length) return false;
  let n = ri(w, opts.reduce((s, o) => s + o[1], 0)), k = opts[0][0];
  for (const o of opts) { if (n < o[1]) { k = o[0]; break; } n -= o[1]; }
  const d = p.dd || {};
  p.wi = { k, y: c.year, r: d.h || 0, b: d.b || 0 };
  if (k === 'r') { p.wi.t = t.id; p.wi.s = [deedScore(p), deedScore(t)]; }
  A.n++;
  const text = WISH_SET[k](w, p, t);
  if (A.n === 1) log(w, `${text} On ${w.name} the grown have begun to say out loud what they want from their lives, and the others hold them to it.`, 'good');
  else log(w, text, 'info');
  return true;
}
function wishCheck(w, c, p) {
  const W = p.wi, d = p.dd || {}, yrs = c.year - W.y, a = ageY(w, p), he = pron(p), He = Cap(he);
  const pt = p.partner != null ? aliveId(w, p.partner) : null;
  if (W.k === 'b') {
    if ((d.b || 0) > W.b) return wishEnd(w, p, c, 1, `${p.name} said ${he} would bring down a boar, and ${he} has: the tusks go up over ${poss(p)} door, and the children come to touch them.`);
    if (yrs >= WISH_YEARS.b || a > 45) return wishEnd(w, p, c, 0, `${p.name} has given up on the boar. ${He} said ${he} would bring one down, but ${yrs} years have gone by and the wallow is still theirs.`);
  } else if (W.k === 'h') {
    if ((d.h || 0) > W.r && pt) return wishEnd(w, p, c, 1, `${p.name} said ${he} would raise a roof before ${he} took anyone to the fire, and ${he} did: ${poss(p)} hands are in the beams, and ${pt.name} is ${poss(p)} match.`);
    if (yrs >= WISH_YEARS.h) return wishEnd(w, p, c, 0, (d.h || 0) > W.r ? `${p.name} raised a roof as ${he} said ${he} would, but nobody has come to share one with ${p.sex === 'f' ? 'her' : 'him'}.` : `${p.name} has not raised a roof in ${yrs} years of saying ${he} would, and has stopped saying it.`);
  } else if (W.k === 'i') {
    if (pt) return wishEnd(w, p, c, 0, `${p.name} used to watch the far isle from the rocks every evening. Now ${he} is joined to ${pt.name}, and does not go down to the rocks any more.`);
    if (yrs >= WISH_YEARS.i || a > 34) return wishEnd(w, p, c, 0, `${p.name} has stopped looking out at the far isle. It will stay a grey line on the sea.`);
  } else if (W.k === 'r') {
    const t = aliveId(w, W.t);
    if (!t) return wishEnd(w, p, c, 2, null);
    const mine = deedScore(p) - W.s[0], theirs = deedScore(t) - W.s[1];
    if (mine - theirs >= RIVAL_WIN) {
      rvHeat(w, p.home, t.home, 2);
      return wishEnd(w, p, c, 1, `${p.name} has outdone ${t.name} at last, and the whole island has seen it. ${houseName(w, p.home)[0].toUpperCase() + houseName(w, p.home).slice(1)} holds its head high; ${houseName(w, t.home)} will not forget it.`);
    }
    if (theirs - mine >= RIVAL_WIN) { rvHeat(w, p.home, t.home, 1); return wishEnd(w, p, c, 0, `${t.name} has done more than ${p.name} again and again, and everyone has seen it. ${p.name} no longer says ${t.name}'s name at all.`); }
    if (yrs >= WISH_YEARS.r || !badBlood(w, p.home, t.home)) return wishEnd(w, p, c, 2, `${p.name} and ${t.name} have stopped trying to outdo each other. Neither of them could say who won.`);
  } else if (W.k === 'e') {
    if (w.amb.ch === p.id) return wishEnd(w, p, c, 1, null);
    if (yrs >= WISH_YEARS.e) return wishEnd(w, p, c, 2, null);
  }
}
function wishDay(w, c, fx) {
  const A = w.amb || (w.amb = ambShape());
  if (A.ch == null && !A.ct) { const o = oldestGrown(w); if (o) { A.ch = o.id; A.cn = o.name; } }
  else if (A.ch != null && !aliveId(w, A.ch)) { A.ct = { d: c.day + CHOOSE_DAYS, was: A.cn }; A.ch = null; }
  if (A.ct && c.day >= A.ct.d) choose(w, c, fx);
  if (c.doy === 0) rivalYear(w);
  let grown = 0, held = 0;
  for (const p of w.people) {
    if (p.dead) continue;
    if (ageY(w, p) >= WISH_AGE) grown++;
    if (p.wi) { wishCheck(w, c, p); if (p.wi) held++; }
  }
  const cap = Math.ceil(grown / WISH_SHARE);
  if (held >= cap) return;
  for (const p of w.people) {
    if (p.dead || p.wi || (p.wd && c.year - p.wd[1] < WISH_REST)) continue;
    const a = ageY(w, p);
    if (a < WISH_AGE || a > 60 || p.sick || rnd(w) >= WISH_DAY) continue;
    if (pickWish(w, c, p) && ++held >= cap) break;
  }
}
// read-only, for the follow card and the panel
const WISH_PAST = { b: 'wished to bring home a boar', h: 'wished to raise a roof for a match', i: 'wished to see the far isle', r: 'wished to outdo a rival', e: 'wished to be chosen eldest' };
export function wishWords(w, p) {
  const W = p && p.wi;
  if (!W) return null;
  const t = W.t != null ? aliveId(w, W.t) : null;
  return { b: 'to bring home a boar', h: 'to raise a roof for a match', i: 'to see the far isle', r: `to outdo ${t ? t.name : 'a rival'}${t && t.home != null ? ` of ${houseName(w, t.home)}` : ''}`, e: 'to be chosen eldest' }[W.k] + ` (since year ${W.y})`;
}
export function wishWas(p) {
  const d = p && p.wd;
  if (!d) return null;
  return { text: `${WISH_PAST[d[0]]}: ${d[2] === 1 ? 'it came true' : d[2] === 2 ? 'let it go' : 'it never came'} in year ${d[1]}`, ok: d[2] === 1 };
}
export function eldestWords(w, p) {
  const A = w.amb;
  if (!A || !p) return null;
  if (A.ct && choosingWho(w).includes(p)) return { now: true, text: 'stands at the choosing of the eldest' };
  if (A.ch !== p.id) return null;
  if (A.cy == null) return { text: `the eldest on ${w.name}, as the oldest` };
  return { text: `the eldest on ${w.name}, chosen in year ${A.cy}${A.cv.length ? ` over ${andJoin(A.cv.join('; '))}` : ''}${A.hv ? ` with ${A.hv[0]} of ${A.hv.reduce((s, n) => s + n, 0)} hands` : ''}` };
}
export function badBloodNow(w) {
  if (!w.amb) return [];
  const out = [];
  for (const r of w.amb.rv) { const a = houseHead(w, r.a), b = houseHead(w, r.b); if (r.h >= RV_HOT && a && b) out.push(`${a.name}'s and ${b.name}'s houses`); }
  return out;
}

// ---------- lovers across the thorn branch ----------
// Half the feuds start over a girl still at home who is found after dark with a lad of another house her father will
// not have (loveCause); in any feud a pair from the two houses may also fall for each other later (loveDay). They
// meet in secret after dark, among the standing stones or down on the beach. Each night out they may be seen; then
// the lad may take a beating, and both are kept in for a while. Once it is known, the girl's father is slower to drink
// from the bowl; when the bowl ends it, or a head dies, the two are pledged (or promised, if under 17). If the bowl
// is refused once, they mean to leave: at the next midsummer with far-isle guests they go with the boat, the shame of
// it ends the feud, and from the second summer after, they may come home in the guests' boat with a child.
// cur.lv { f, m ids, fn, mn, fh, mh their heads' names, d day it began, n nights out, on day of the last night out,
//   x, y where they meet, at 'stones'|'beach', s times seen, k kept in until this day, go 1 once they mean to leave }
// w.quarrel.el { f, m: {nm, sex, b born, mo, fa, cg}, y, an, bn, w word sent } once a pair has run off; ran pairs ever
const LOVE_AFTER = 20;       // days into a feud before anyone notices anyone across the thorn branch
const LOVE_SEED = 0.02;      // daily chance, once there is a pair to fall for each other
const LOVE_AGE = 15;         // youngest to slip out at night
const LOVE_CAUSE = 0.5;     // chance a new feud is over a girl and a lad, if there is a pair in two houses to start it
const LOVE_NIGHT = 0.1;    // chance of a night out (none in a storm, snow or a hard cold)
const LOVE_FROM = 21;        // hours they are out: 21:00 to midnight
const LOVE_SEEN = 0.05;     // chance a night out is seen (x2 under a bright moon, half in fog)
const LOVE_KEPT = 20;        // days both are kept in after being seen
const LOVE_STUBBORN = 0.6;   // x the odds of the bowl at a gathering once everyone knows: the girl's father will not drink
const LOVE_BACK = 0.5;       // chance they are in the boat, each far-isle visit from the second summer after they left
const loveOf = (w, C) => {
  const L = C && C.lv;
  if (!L) return null;
  const f = aliveId(w, L.f), m = aliveId(w, L.m);
  return f && m && f.partner == null && m.partner == null ? L : null;
};
const inLove = (w, p) => {
  const Q = w.quarrel;
  if (!Q) return false;
  const L = Q.cur && Q.cur.lv;
  return (!!L && (p.id === L.f || p.id === L.m)) || (!!Q.pr && (p.id === Q.pr[0] || p.id === Q.pr[1]));
};
// for the map: the pair out tonight, and where
export const loveNight = (w) => { const C = quarrelOf(w); return C && C.lv && C.lv.on != null ? C.lv : null; };
export const loveKnown = (w) => { const C = quarrelOf(w); return C && C.lv && C.lv.s ? `${C.lv.fn} and ${C.lv.mn}` : null; };
// a feud about to start: is there a girl still at home (16-24) and an unpledged lad (16-30) under another roof?
function loveCause(w, homes) {
  const H = new Map(homes.map((b) => [b.id, b]));
  for (const f of w.people) {
    if (f.dead || f.sex !== 'f' || f.partner != null || f.sick || !H.has(f.home) || ageY(w, f) < LOVE_AGE || ageY(w, f) > 24) continue;
    const a = houseHead(w, f.home);
    if (!a || a === f) continue;
    for (const m of w.people) {
      if (m.dead || m.sex !== 'm' || m.partner != null || m.sick || m.home === f.home || !H.has(m.home) || ageY(w, m) < LOVE_AGE || ageY(w, m) > 30 ||
        Math.abs(ageY(w, m) - ageY(w, f)) >= 10 || sibling(f, m)) continue;
      const b = houseHead(w, m.home);
      if (!b || b === m || b.partner === a.id) continue;
      return { A: H.get(f.home), B: H.get(m.home), f, m };
    }
  }
  return null;
}
function loveDay(w, c, C, fx) {
  const L = C.lv;
  if (!L) {
    if (c.day - C.d < LOVE_AFTER || rnd(w) >= LOVE_SEED) return;
    // of the house: living under its roof, or a son or daughter of it who has moved out
    const kin = (p, h) => { if (p.home === h) return true; const mo = p.mother != null && aliveId(w, p.mother), fa = p.father != null && aliveId(w, p.father); return !!((mo && mo.home === h) || (fa && fa.home === h)); };
    const ok = (p, sex, h) => !p.dead && p.sex === sex && p.partner == null && !p.sick && ageY(w, p) >= LOVE_AGE && ageY(w, p) <= 35 && kin(p, h);
    for (const [ha, hb] of [[C.a, C.b], [C.b, C.a]]) for (const f of w.people) {
      if (!ok(f, 'f', ha) || kin(f, hb)) continue;
      const m = w.people.find((o) => ok(o, 'm', hb) && !kin(o, ha) && Math.abs(ageY(w, o) - ageY(w, f)) < 10 && !sibling(f, o));
      if (!m) continue;
      const fh = ha === C.a ? C.an : C.bn, mh = ha === C.a ? C.bn : C.an;
      C.lv = { f: f.id, m: m.id, fn: f.name, mn: m.name, fh, mh, d: c.day, n: 0, on: null, x: 0, y: 0, at: 'beach', s: 0, k: 0, go: 0 };
      return log(w, `At the spring ${f.name} of ${fh}'s house and ${m.name} of ${mh}'s house are the only two who do not look away from each other.`, 'love');
    }
    return;
  }
  const f = aliveId(w, L.f), m = aliveId(w, L.m);
  if (!f || !m || f.partner != null || m.partner != null) { C.lv = null; return; }
  const wx = w.wx ? w.wx.k : 'clear';
  if (L.on === c.day - 1) { // last night they were out: was anyone else?
    const lit = (wx === 'clear' || wx === 'heat' || wx === 'cold') && moonLight(c.day - 1) >= 10;
    if (rnd(w) < LOVE_SEEN * (lit ? 2 : wx === 'fog' ? 0.5 : 1)) loveSeen(w, c, C, L, f, m, lit, fx);
  }
  L.on = null;
  if (c.day < L.k || f.sick || m.sick || f.hurt || m.hurt || wx === 'storm' || wx === 'snow' || wx === 'cold' || rnd(w) >= LOVE_NIGHT) return;
  const R = w.stones && w.stones.s.length && !(w.vigil && w.vigil.cur) ? w.stones : null, B = !R && landing(w); // not among the stones on a night someone sits there
  if (!R && !B) return;
  L.on = c.day; L.n++;
  L.at = R ? 'stones' : 'beach';
  L.x = R ? R.cx + 0.5 : B.bx + 0.5; L.y = R ? R.cy + 0.9 : B.by + 0.5;
  if (L.n === 1) log(w, `After dark ${f.name} slips out of ${L.fh}'s house, and ${m.name} out of ${L.mh}'s. They meet ${R ? 'among the standing stones, where nobody goes at night' : 'down on the beach, where the waves cover their voices'}.`, 'love');
}
function loveSeen(w, c, C, L, f, m, lit, fx) {
  const Q = w.quarrel;
  L.s++; L.k = c.day + LOVE_KEPT;
  C.n++; Q.y++;
  const out = w.people.filter((p) => !p.dead && p !== f && p !== m && ageY(w, p) >= 12);
  const by = out.length ? out[ri(w, out.length)] : null;
  const where = L.at === 'stones' ? 'among the standing stones' : 'down on the beach';
  const fit = (h) => { let best = null; for (const p of w.people) { const ag = ageY(w, p); if (!p.dead && p.home === h && p !== f && ag >= 16 && ag <= 50 && !p.sick && !p.hurt && (!best || p.born < best.born)) best = p; } return best; };
  const hit = fit(f.home), days = QUARREL_HURT + ri(w, 3);
  let text = L.s === 1
    ? `${by ? by.name : 'Somebody'} comes home late${lit ? ' under a bright moon' : ''} and sees two people sitting close ${where} under one cloak: ${f.name} of ${L.fh}'s house and ${m.name} of ${L.mh}'s. By morning both houses know. ${f.name} and ${m.name} are kept in, and the thorn branches seem to grow longer.`
    : `${f.name} and ${m.name} are caught ${where} again. Both houses are kept in for weeks, and everyone else on ${w.name} takes a side.`;
  if (hit && rnd(w) < QUARREL_BLOWS * 1.5) {
    m.hurt = Math.max(m.hurt || 0, w.t + days * TICKS_PER_DAY);
    if (!Q.br.includes(m.id)) Q.br.push(m.id);
    C.f++; Q.f++; Q.yf++;
    text += ` ${hit.name} goes to ${L.mh}'s door and knocks ${m.name} down in the doorway; ${pron(m)} is no use for ${days} days.`;
    if (fx) fx.push({ x: m.x, y: m.y - 0.5, text: 'blows', color: 'sick' });
  }
  if (fx) fx.push({ x: f.x, y: f.y - 0.5, text: 'seen!', color: 'sick' });
  log(w, text, 'bad');
}
// a gathering ends the feud, or a head dies: the two of them are free, and pledged at once
function loveWed(w, C, say) {
  const L = loveOf(w, C);
  if (!L) return '';
  const f = aliveId(w, L.f), m = aliveId(w, L.m);
  C.lv = null;
  if (ageY(w, f) < 17 || ageY(w, m) < 17) { // too young yet: promised, and joined when both are grown
    w.quarrel.pr = [f.id, m.id];
    return ` ${f.name} and ${m.name} are promised to each other, to be joined when they are both grown.`;
  }
  f.partner = m.id; m.partner = f.id; f.wants = true;
  return say(f.name, m.name);
}
// a promise made over the bowl, kept once both are 17
function lovePromise(w) {
  const Q = w.quarrel, f = aliveId(w, Q.pr[0]), m = aliveId(w, Q.pr[1]);
  if (!f || !m || f.partner != null || m.partner != null) { Q.pr = null; return; }
  if (ageY(w, f) < 17 || ageY(w, m) < 17) return;
  Q.pr = null;
  f.partner = m.id; m.partner = f.id; f.wants = true;
  log(w, `${f.name} and ${m.name}, promised over the peace bowl, are joined at the fire. Both their houses are there.`, 'love');
}
// midsummer, late in the dance: two who mean to leave slip down to the guests' boat
function loveBoat(w) {
  const C = quarrelOf(w), L = loveOf(w, C), B = w.isle && w.isle.boat;
  if (!L || !L.go || !B || B.st !== 'ashore' || B.el) return;
  const f = aliveId(w, L.f), m = aliveId(w, L.m);
  if (f.sick || m.sick || ageY(w, f) < 17 || ageY(w, m) < 17) return;
  B.el = [f.id, m.id];
}
// first light: they are in the boat, and the feud that drove them out is over
function loveGone(w, B) {
  const Q = w.quarrel, C = quarrelOf(w), ids = B.el;
  delete B.el;
  const f = aliveId(w, ids[0]), m = aliveId(w, ids[1]);
  if (!f || !m || !C) return;
  const y = clock(w.t).year, keep = (p) => ({ nm: p.name, sex: p.sex, b: p.born, mo: p.mother, fa: p.father, cg: p.cgi ? 1 : 0 });
  Q.el = { f: keep(f), m: keep(m), y, an: C.lv.fh, bn: C.lv.mh, w: 0 };
  Q.ran = (Q.ran || 0) + 1;
  for (const [p, o] of [[f, m], [m, f]]) {
    rollCall(w, { id: p.id, n: p.name, x: p.sex, b: p.born, d: w.t, why: `ran away to the far isle with ${o.name}`, m: p.mother, f: p.father, pt: null, by: byname(p) });
    B.gs.push({ nm: p.name, sex: p.sex, a: Math.floor(ageY(w, p)), x: B.x, y: B.y, px: p.x, py: p.y, k: 'boat', isl: 1 });
    release(w, p); p.dead = true; unname(w, p);
  }
  quarrelOver(w);
  log(w, `At first light the guests push off for the far isle, and ${f.name} and ${m.name} are in the boat with them. Nobody stopped them; nobody saw them go down to the beach. ${Q.el.an} and ${Q.el.bn} stand at the water's edge side by side and watch the boat until it is gone into the haze. That evening the thorn branches are taken off both doorsteps, and nobody puts them back.`, 'bad');
}
// a later midsummer: word of them from the guests, or the two of them in the boat with a child
function loveBack(w, B) {
  const Q = w.quarrel, E = Q && Q.el;
  if (!E) return;
  const y = clock(w.t).year;
  if (y - E.y < 2 || rnd(w) >= LOVE_BACK) {
    if (!E.w && y > E.y) { E.w = 1; log(w, `The guests from the far isle bring word of ${E.f.nm} and ${E.m.nm}: they have a house of their own over there now, against the wind.`, 'info'); }
    return;
  }
  const f = addPerson(w, 'f', 0, E.f.mo, E.f.fa, null), m = addPerson(w, 'm', 0, E.m.mo, E.m.fa, null);
  for (const [p, e] of [[f, E.f], [m, E.m]]) { p.name = e.nm; p.born = e.b; p.x = p.px = B.bx + 0.5; p.y = p.py = B.by + 0.5; if (e.cg) p.cgi = 1; }
  f.partner = m.id; m.partner = f.id; f.wants = true;
  const k = addPerson(w, rnd(w) < 0.5 ? 'f' : 'm', Math.min(y - E.y - 1, 3), f.id, m.id, null);
  k.x = k.px = B.bx + 0.5; k.y = k.py = B.by + 0.5;
  Q.el = null; Q.back = (Q.back || 0) + 1;
  log(w, `There are two more in the dugout from the far isle than anyone expected: ${f.name} and ${m.name} have come home, and ${f.name} carries a child, ${k.name}, on ${poss(f)} hip. ${E.an} and ${E.bn} both walk down to the beach to meet them. The child is passed from one to the other, and nobody speaks of thorn branches.`, 'love');
}

// ---------- rats ----------
// Once the stores grow fat, rats find them (w.rats: n colony, y eaten this year, all eaten ever,
// top largest colony, k times they have come, sw swarm noticed). They breed fast while grain lies in
// heaps in the open, slower when it is all under a roof, and die back in a winter with nothing left
// out. The island can only feed so many: a few for every granary they nest under, and never more
// than the stores will carry. Every rat eats and fouls a little grain each day, and where they
// swarm a fever takes hold more easily. Nobody on the island has an answer to them yet.
function rats(w, c) {
  const open = w.food - storeCap(w);
  const R = w.rats;
  if (!R || R.n <= 0) {
    if (c.year < 2 || !w.techs.includes('granary') || (open < RAT_HEAP && w.food < RAT_RICH) || rnd(w) >= RAT_COME) return;
    if (!R) {
      w.rats = { n: RAT_FIRST, y: 0, all: 0, top: RAT_FIRST, k: 1, sw: 0 };
      const who = elder(w);
      milestone(w, `Something has been at the grain: husks strewn over the granary floor, droppings in the chaff, a little trail worn into the grass. At dusk ${who ? who.name : 'someone'} sees a grey shape run along the granary beam and drop into the heap. Rats have come to ${w.name}, and nobody knows how they came ashore.`);
    } else {
      R.n = RAT_FIRST; R.k++; R.sw = 0;
      log(w, 'The rats are back. Fresh droppings in the granary, and the heap is tunnelled through.', 'bad');
    }
    return;
  }
  let g;
  if (c.season < 3) g = open > 0 ? RAT_BREED : RAT_BREED_DRY;
  else g = open > 0 ? RAT_BREED_DRY : RAT_WINTER;
  if (c.season === 3 && (w.wx.k === 'cold' || w.wx.k === 'snow')) g = Math.min(g, RAT_FROST);
  const d = R.n * g, whole = Math.floor(d);
  R.n += whole + (rnd(w) < d - whole ? 1 : 0);
  let gran = 0;
  for (const b of w.buildings) if (b.kind === 'granary' && b.progress >= 1) gran++;
  const loose = w.food - sealed(w); // grain sealed in jars is out of their reach
  const cap = Math.min(RAT_MAX, RAT_BASE + RAT_PER_GRANARY * gran, Math.floor(loose / RAT_FOOD));
  if (R.n > cap) R.n -= Math.ceil((R.n - cap) * 0.25); // the hungry ones fight, starve or wander off
  if (R.n <= 0) {
    R.n = 0;
    log(w, `The last of the rats ${c.season === 3 ? 'die in the frost' : 'starve in the empty stores'}. For now the granary is quiet.`, 'good');
    return;
  }
  if (R.n > R.top) R.top = R.n;
  const eat = Math.max(0, Math.min(loose, Math.round(R.n * RAT_EAT * 100) / 100));
  w.food = Math.round((w.food - eat) * 100) / 100; gl(w, 't', eat);
  R.y = Math.round((R.y + eat) * 100) / 100;
  R.all = Math.round((R.all + eat) * 100) / 100;
  if (R.n >= RAT_SWARM && !R.sw) {
    R.sw = 1;
    const k = w.people.find((p) => !p.dead && ageY(w, p) < 14 && p.home != null);
    if (!R.told) { R.told = 1; milestone(w, `The rats have multiplied past counting. At night the granary floor seethes, they run along the rafters and squeal in the thatch${k ? `, and ${k.name} wakes screaming with one on the blanket` : ''}. Whatever grain they do not eat, they foul.`); }
    else log(w, 'The rats swarm in the stores again. The thatch squeaks all night.', 'bad');
  }
  if (R.n < RAT_SWARM / 4) R.sw = 0;
}

// ---------- pottery ----------
// Once the rats have eaten enough of the stores, someone digs clay from the bank above the beach and
// coils it into jars. From then on there is one potter (w.pot: id, nm, k potters so far, kx/ky the kiln,
// cx/cy the clay bank, c lumps of clay, wet jars shaped but not fired, sd day of the last jar, j whole
// jars in use, made, broke, f firings, lf tick of the last firing). In dry weather from spring to autumn
// the potter digs clay and shapes one jar a day; with a batch ready, a morning's firing in the kiln burns
// timber and cracks some of them. Grain sealed in jars is out of the rats' reach. Jars break with use.
export const sealed = (w) => (w.pot ? Math.min(w.food, w.pot.j * JAR_HOLD) : 0);
function findKilnSite(w) {
  let best = null, bs = 1e9;
  const { x: fx, y: fy } = w.fire;
  for (let y = 2; y < MAP - 3; y++) for (let x = 2; x < MAP - 2; x++) {
    const tt = tile(w, x, y), below = tile(w, x, y + 1);
    if ((tt !== T.GRASS && tt !== T.FOREST) || (below !== T.GRASS && below !== T.FOREST && below !== T.FIELD && below !== T.SAND)) continue;
    const dd = d2(x, y, fx, fy);
    if (dd < 16 || dd > 81 || nearBuild(w, x, y, 1)) continue;
    const sc = Math.abs(Math.sqrt(dd) - 6) + (tt === T.FOREST ? 1 : 0) + hash(x, y, w.seed + 29) * 2;
    if (sc >= bs || !lineOfLand(w, fx + 0.5, fy + 0.5, x + 0.5, y + 0.5)) continue;
    bs = sc; best = { x, y };
  }
  return best;
}
function clayBank(w, k) {
  let best = null, bd = 1e9;
  for (const i of w.shore || []) {
    const x = i % MAP, y = (i - x) / MAP, dd = d2(x, y, k.x, k.y);
    if (dd < bd && lineOfLand(w, x + 0.5, y + 0.5, k.x + 0.5, k.y + 1.5)) { bd = dd; best = { x, y }; }
  }
  return best;
}
// the potter: a grown child or housemate of the last one first, then whoever is nearest 24; never the
// healer, the goatherd or the keeper of the horn, who have their own work
function pickPotter(w, old) {
  let best = null, bs = 1e9;
  const busy = [w.heal && w.heal.id, w.goats && w.goats.hid, w.horn && w.horn.hid];
  for (const p of w.people) {
    const a = ageY(w, p);
    if (p.dead || p === old || a < 16 || a > 45 || p.sick || busy.includes(p.id)) continue;
    const tier = old && (p.mother === old.id || p.father === old.id) ? 0 : old && old.home != null && p.home === old.home ? 1 : 2;
    const sc = tier * 100 + Math.abs(a - 24) - tradeEdge(w, TRADES[0], p);
    if (sc < bs) { bs = sc; best = p; }
  }
  return best;
}
function learnPottery(w, c) {
  if (c.season === 3 || !w.rats || w.rats.all < POT_LEARN || !w.techs.includes('granary') || rnd(w) >= POT_SPARK) return;
  const who = pickPotter(w, null), k = findKilnSite(w), cb = k && clayBank(w, k);
  if (!who || !k || !cb) return;
  const i = idx(k.x, k.y);
  logsIn(w, w.wood[i]); w.wood[i] = 0;
  setTile(w, i, T.BUILD);
  w.pot = { id: who.id, nm: who.name, k: 1, kx: k.x, ky: k.y, cx: cb.x, cy: cb.y, c: 0, wet: 0, sd: -1, j: 0, made: 0, broke: 0, f: 0, lf: -1 };
  w.techs.push('pottery');
  const P = pron(who), Pc = P[0].toUpperCase() + P.slice(1);
  milestone(w, `Sick of sweeping rat droppings out of the grain, ${who.name} digs sticky grey clay from the bank above the beach, rolls it into ropes and coils them into a jar with a fat belly and a narrow neck. ${Pc} heaps turf and clay into a dome beside the village to fire it in. Grain sealed in a jar under a clay lid is out of the rats' reach. ${w.name} learns to make pots.`);
}
function potDay(w, c) {
  if (w.pot === null) { learnPottery(w, c); return; }
  const P = w.pot;
  if (c.doy === 0 && P.j > 0) { // jars knocked over, chipped, dropped on the granary floor
    let b = 0;
    for (let k = 0; k < P.j; k++) if (rnd(w) < POT_BREAK) b++;
    if (b) { P.j -= b; P.broke += b; log(w, `${plural(b, 'jar was', 'jars were')} broken over the year. ${P.j} still stand in the stores.`, 'info'); }
  }
  const cur = aliveId(w, P.id);
  const busy = cur && ((w.heal && w.heal.id === cur.id) || (w.goats && w.goats.hid === cur.id) || (w.horn && w.horn.hid === cur.id));
  if (cur && !busy && ageY(w, cur) < POT_OLD) return;
  const next = pickPotter(w, cur || (P.id != null ? { id: P.id, home: null } : null)); // the dead potter's children still come first
  if (!next) { if (!cur) P.id = null; return; }
  const before = P.nm;
  P.id = next.id; P.nm = next.name; P.k++;
  if (cur && busy) log(w, `${cur.name} has no time for the clay now, and ${next.name} takes over the kiln.`, 'info');
  else if (cur) log(w, `${cur.name}'s fingers are too stiff for the coils. ${next.name} takes over the kiln.`, 'info');
  else log(w, `With ${before} gone, ${next.name} takes up the clay. ${w.name} has its ${ORD[P.k] || `${P.k}th`} potter.`, 'info');
}
// the potter's own work, on dry days from spring to autumn
function potTask(w, p, c) {
  const P = w.pot;
  if (!P || P.id !== p.id || c.season === 3 || c.hour > 13) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'rain' || wx === 'storm' || wx === 'fog' || wx === 'snow') return null;
  const late = c.doy >= DAYS_PER_SEASON * 3 - 10; // fire what is left before the winter damp gets into it
  if ((P.wet >= POT_BATCH || (late && P.wet >= 3)) && c.hour <= 10 && wx !== 'cold' && fuelOf(w) >= POT_WOOD * 2) return { k: 'fire', x: P.kx, y: P.ky + 1, h: 6 };
  const want = Math.min(POT_MAX, Math.ceil(w.food / JAR_HOLD)) + crocksWanted(w) + (landBuilt(w) ? LAND_JARS : 0); // and a crock for every house without one, and a few for the boat
  if (P.j + P.wet >= want || P.wet >= POT_BATCH * 2 || c.day - P.sd < POT_GAP || late) return null;
  const sh = potShed(w); // at the shed against the house wall, once there is one
  if (P.c >= 1) return { k: 'shape', x: sh ? sh.x : P.kx, y: sh ? sh.y : P.ky + 1, h: 4 };
  return { k: 'clay', x: P.cx, y: P.cy, h: 3 };
}
function fireKiln(w, p) {
  const P = w.pot, n = P.wet;
  if (!n || fuelOf(w) < POT_WOOD) return 0;
  let ok = 0;
  const crack = POT_CRACK * (1 - POT_CRACK_SKILL * skillOf(p, 'pot') / 100);
  for (let k = 0; k < n; k++) if (rnd(w) >= crack) ok++;
  practise(w, p, 'pot', SKILL_GAIN.fire, true);
  burnFuel(w, POT_WOOD);
  P.wet = 0; P.j += ok; P.made += ok; P.broke += n - ok; P.f++; P.lf = w.t;
  if (P.f === 1) milestone(w, `${p.name} rakes the embers off the kiln and lifts out the first jars, still warm: ${ok} of ${n} come out whole and ring like stone when tapped. The grain is poured in and the lids are sealed with wet clay. For the first time the rats run over the jars and cannot get in.`);
  else if (!ok) log(w, `${p.name} opens the kiln to a heap of sherds: all ${n} jars cracked in the fire.`, 'bad');
  else log(w, `${p.name} opens the kiln: ${ok} of ${n} jars come out whole${n - ok ? `, ${n - ok} cracked in the fire` : ''}.`, 'good');
  return ok;
}

// ---------- bees ----------
// One warm summer day a woodcutter hears a hum in a hollow tree. The log with the swarm in it is sawn
// off and stood up by the houses. From then on there is a bee garden (w.bees: h hives [{x, y, c comb,
// a alive, s year it last swarmed}], nm finder, at tick found, hy honey kept, g honey ever taken, y this
// year, sw swarms caught, sl swarms lost, d hives died, st stings, m midsummers with mead, mw wounds
// dressed with honey, ml tick of the last mead, kp extra comb left after winter losses). On flower days each hive fills comb; on every other day it
// eats it. A crowded hive swarms in late spring, and the swarm is shaken into a new log if there is room
// and someone is quick. In late summer idle hands take the honey, leaving each log enough for the winter.
// A hive that runs out of comb dies, and the empty log waits for a swarm.
const beeCap = (w) => Math.min(BEE_MAX, 2 + Math.floor(w.people.length / 8));
const beesAlive = (w) => (w.bees ? w.bees.h.filter((h) => h.a).length : 0);
function findHiveSite(w) {
  const B = w.bees, hs = B ? B.h : [];
  let best = null, bs = 1e9;
  const { x: fx, y: fy } = w.fire;
  for (let y = 2; y < MAP - 3; y++) for (let x = 2; x < MAP - 2; x++) {
    const tt = tile(w, x, y);
    if ((tt !== T.GRASS && tt !== T.FOREST) || tile(w, x, y + 1) === T.WATER || (w.wear && w.wear[idx(x, y)] >= PATH_AT) || isStool(w, idx(x, y))) continue;
    const dd = d2(x, y, fx, fy);
    if (dd < 16 || dd > (hs.length ? 196 : 100)) continue;
    let sc;
    if (!hs.length) {
      if (nearBuild(w, x, y, 1)) continue;
      sc = Math.abs(Math.sqrt(dd) - 7) + hash(x, y, w.seed + 41) * 2;
    } else { // the next log goes beside the others, never against a house, the kiln or the granary
      const h0 = hs[0], dh = d2(x, y, h0.x, h0.y);
      if (dh > 25) continue;
      let clash = false;
      for (let yy = y - 1; yy <= y + 1 && !clash; yy++) for (let xx = x - 1; xx <= x + 1; xx++) if (tile(w, xx, yy) === T.BUILD && !hs.some((h) => h.x === xx && h.y === yy)) { clash = true; break; }
      if (clash) continue;
      sc = dh + hash(x, y, w.seed + 43);
    }
    if (tt === T.FOREST) sc += 3; // a clear spot first; a tree is felled for the log only if there is none
    if (sc >= bs || !lineOfLand(w, fx + 0.5, fy + 0.5, x + 0.5, y + 0.5)) continue;
    bs = sc; best = { x, y };
  }
  return best;
}
function beeHand(w, not) { // whoever is grown, steady and at hand: the healer, the herder and the horn keeper have their own work
  const busy = [w.heal && w.heal.id, w.goats && w.goats.hid, w.horn && w.horn.hid, not];
  let best = null, bs = 1e9;
  for (const p of w.people) {
    const a = ageY(w, p);
    if (p.dead || p.sick || p.hurt || a < 14 || a > 60 || busy.includes(p.id)) continue;
    const sc = Math.abs(a - 30) + hash(p.id, w.t % 997, 47) * 20;
    if (sc < bs) { bs = sc; best = p; }
  }
  return best;
}
function newHive(w, c0) {
  const s = findHiveSite(w);
  if (!s) return null;
  const i = idx(s.x, s.y);
  logsIn(w, w.wood[i]); w.wood[i] = 0;
  setTile(w, i, T.BUILD);
  const h = { x: s.x, y: s.y, c: c0, a: 1, s: 0 };
  w.bees.h.push(h);
  return h;
}
function learnBees(w, c) {
  const wx = w.wx ? w.wx.k : 'clear';
  if (c.year < BEE_YEAR || c.season !== 1 || (wx !== 'clear' && wx !== 'heat') || !w.techs.includes('woodcut') || rnd(w) >= BEE_FIND) return;
  const who = beeHand(w, null);
  if (!who) return;
  w.bees = { h: [], nm: who.name, at: w.t, hy: 0, g: 0, y: 0, sw: 0, sl: 0, d: 0, st: 0, m: 0, mw: 0, ml: -1, kp: 0 };
  if (!newHive(w, 14)) { w.bees = null; return; }
  w.techs.push('bees');
  const P = pron(who), Pc = Cap(P);
  milestone(w, `${who.name} is splitting a dead oak at the edge of the woods when the axe goes into a hollow and the whole trunk starts to hum. ${Pc} runs, stung on the neck and the hands. That evening ${P} comes back with a smoking brand, saws the hollow length off above and below, plugs the ends with turf and rolls it home with the bees still inside. ` +
    `The log is stood on end beside the village with a flat stone on top, and by morning the bees are going in and out of the split as if nothing had happened. ${w.name} keeps bees.`);
}
function beeDay(w, c) {
  if (w.bees === null) { learnBees(w, c); return; }
  const B = w.bees, wx = w.wx ? w.wx.k : 'clear';
  if (c.doy === 0) B.y = 0;
  const flowers = c.doy >= BEE_FROM && c.doy <= BEE_TO;
  let died = 0;
  for (const h of B.h) {
    if (!h.a) continue;
    if (flowers && BEE_FLY[wx] > 0) h.c = Math.min(BEE_COMB, Math.round((h.c + BEE_FLY[wx] * BEE_SEASON[c.season]) * 100) / 100);
    else h.c = Math.round((h.c - BEE_EAT * (wx === 'cold' || wx === 'snow' ? 2 : 1)) * 100) / 100;
    if (h.c <= 0) { h.a = 0; h.c = 0; died++; }
  }
  if (died) {
    B.d += died;
    const left = beesAlive(w), winter = c.season === 3 || c.doy < BEE_FROM;
    let why = winter ? 'The winter was too long for the comb they had.' : 'The flowers failed them.';
    if (winter && (B.kp || 0) < BEE_KEEP_MORE) { B.kp = Math.min(BEE_KEEP_MORE, (B.kp || 0) + 4); why += ' From now on more comb is left in the logs at the honey taking.'; }
    if (B.d === died) milestone(w, `The log by the houses has gone quiet. When the stone is lifted the comb is empty and the bees lie in a dry heap at the bottom. ${why} ${left ? `${plural(left, 'hive still hums', 'hives still hum')} beside it.` : `There are no bees left on ${w.name} but the wild ones in the woods.`}`);
    else log(w, `${plural(died, 'hive has', 'hives have')} died in the log${died > 1 ? 's' : ''}. ${why}${left ? '' : ' The bee garden is silent.'}`, 'bad');
  }
  // late spring: a crowded hive sends out half its bees with the old queen
  if (c.season === 0 && c.doy >= 40 && (wx === 'clear' || wx === 'heat')) {
    for (const h of B.h.slice()) {
      if (!h.a || h.s >= c.year || h.c < BEE_SWARM_AT || rnd(w) >= BEE_SWARM) continue;
      h.s = c.year; h.c = Math.round(h.c * 0.6 * 100) / 100;
      const room = beesAlive(w) < beeCap(w), who = beeHand(w, null);
      const empty = B.h.find((o) => !o.a);
      if (room && who && rnd(w) < BEE_CATCH && (empty || B.h.length < BEE_MAX)) {
        const nh = empty || newHive(w, 0);
        if (!nh) { B.sl++; log(w, 'A hive swarms, and there is nowhere left by the houses to stand another log. The swarm goes off into the woods.', 'info'); continue; }
        nh.a = 1; nh.c = 6; nh.s = c.year;
        B.sw++;
        if (B.sw === 1) milestone(w, `A roar goes up from the bee log and a cloud of bees pours out into the sun, whirls over the houses and settles in a hanging clump on a hazel bough. ${who.name} holds ${empty ? 'the empty log' : 'a fresh hollow log'} under it and gives the bough one hard shake. Most of the bees fall in, and the rest follow them by dusk. ${beesAlive(w) === 2 ? `${w.name} has two hives` : `There are ${beesAlive(w)} hives by the houses now`}.`);
        else log(w, `A hive swarms. ${who.name} shakes the clump off a branch into ${empty ? 'an empty log' : 'a new log'}. ${plural(beesAlive(w), 'hive', 'hives')} in the bee garden now.`, 'good');
      } else {
        B.sl++; // with every log full the swarms just go back to the woods, unremarked
        if (room) log(w, 'A hive swarms, and the swarm is up and over the trees before anyone can reach it. It goes off into the woods.', 'info');
      }
    }
  }
  // a summer day with no hive left: another wild swarm may yet be found
  if (!beesAlive(w) && c.season === 1 && (wx === 'clear' || wx === 'heat') && rnd(w) < BEE_FIND / 2) {
    const who = beeHand(w, null), h = B.h[0];
    if (who && h) {
      h.a = 1; h.c = 12; h.s = c.year;
      log(w, `${who.name} finds a wild swarm in a hollow ash and brings it home in a sack. The old log by the houses hums again.`, 'good');
    }
  }
}
// late summer: an idle grown-up takes the honey from a full log with a smoking brand
function beeTask(w, p, c) {
  const B = w.bees;
  if (!B || c.doy < BEE_TAKE || c.doy > BEE_LAST || c.hour < 9 || c.hour > 15 || B.hy >= BEE_STORE) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx !== 'clear' && wx !== 'heat') return null;
  const a = ageY(w, p);
  if (a < 14 || a > 60) return null;
  for (let k = 0; k < B.h.length; k++) {
    const h = B.h[k];
    if (!h.a || h.c < BEE_KEEP + B.kp + 6 || w.res['e' + k] != null) continue;
    return { k: 'honey', key: 'e' + k, x: h.x, y: h.y, h: 2, o: k };
  }
  return null;
}
function honeyDone(w, p, t, pop) {
  const B = w.bees, h = B && B.h[t.o];
  if (!h || !h.a || h.c < BEE_KEEP + B.kp + 6) return;
  const got = Math.min(Math.floor(h.c - BEE_KEEP - B.kp), BEE_STORE - B.hy);
  if (got <= 0) return;
  h.c = Math.round((h.c - got) * 100) / 100;
  B.hy += got; B.g += got; B.y += got;
  pop('+' + got + ' honey', 'food');
  const first = B.g === got;
  if (first) milestone(w, `${p.name} lifts the stone off the bee log, wafts in smoke from a smouldering brand and cuts out the heavy comb from the top, leaving the bottom for the bees to winter on. The comb is squeezed through a cloth into ${w.pot ? 'a clay jar' : 'a wooden bowl'}: ${got} measures of dark honey. The children lick the cloth clean.`);
  else if (rnd(w) < BEE_STUNG) { B.st++; log(w, `${p.name} takes ${got} honey from the bee log and comes home stung, ${poss(p)} face swelling.`, 'info'); }
}
// at midsummer the honey kept from last year goes into the mead
function meadPoured(w, pop) {
  const B = w.bees;
  if (!B || B.hy < Math.ceil(pop / 2)) return 0;
  const m = Math.min(B.hy, pop);
  B.hy -= m; B.m++; B.ml = w.t;
  return m;
}

// ---------- herb lore ----------
// After the fever has taken someone (or worn the village out nursing it), one islander goes looking for
// a cure at the wood's edge. From then on there is always one healer on the island (w.heal: id, nm name,
// s bundles of dried herbs, n tendings ever, k healers so far). The healer gathers willow bark and
// bitter leaves from spring to autumn and spends a bundle a day on each person lying sick or bitten:
// a tended fever is half as deadly, a tended wound closes days sooner. In a long winter outbreak the
// bundles can run out. When the healer dies or grows too old, the basket passes to a daughter, a
// housemate, or the woman best placed to carry it on.
// The list of people is only ever replaced (the dead filtered out) or pushed onto, so a map by id rebuilt whenever
// the array or its length changes finds the same person a search of the list would.
function aliveId(w, id) {
  if (id == null) return null;
  const c = cacheOf(w), P = w.people;
  if (c.pplA !== P || c.pplN !== P.length) {
    c.pplA = P; c.pplN = P.length; c.pplId = new Map();
    for (const p of P) if (!c.pplId.has(p.id)) c.pplId.set(p.id, p);
  }
  const p = c.pplId.get(id);
  if (!p) return null;
  return p.dead ? P.find((q) => q.id === id && !q.dead) || null : p;
}
function heir(w, old) {
  let best = null, bs = 1e9;
  for (const p of w.people) {
    const a = ageY(w, p);
    if (p.dead || p === old || a < 16 || a > 50 || p.sick) continue;
    const tier = old && (p.mother === old.id || p.father === old.id) ? 0 : old && old.home != null && p.home === old.home ? 1 : p.sex === 'f' ? 2 : 3;
    const sc = tier * 100 + Math.abs(a - 28);
    if (sc < bs) { bs = sc; best = p; }
  }
  return best;
}
const pron = (p) => (p.sex === 'f' ? 'she' : 'he'), poss = (p) => (p.sex === 'f' ? 'her' : 'his');
function learnHerbs(w) {
  const F = w.fever, who = heir(w, null);
  if (!who) return;
  w.techs.push('herbs');
  w.heal = { id: who.id, nm: who.name, s: 6, n: 0, k: 1, mw: null, mh: 0, ap: null, an: 0, mk: 0, pt: 0 };
  const lost = (w.graves || []).filter((g) => g.why === 'died of the fever').pop();
  milestone(w, `${lost ? `After ${lost.n} is laid in the earth, ${who.name}` : `Worn out by nursing the fever, ${who.name}`} walks to the edge of the woods and comes back with willow bark and bitter leaves. ${who.sex === 'f' ? 'She' : 'He'} steeps them by the fire and spoons the brew into the sick. ${w.name} learns the herb lore, and has a healer.`);
  if (F) F.t = 0;
}
function herbs(w, c) {
  if (!w.techs.includes('herbs')) {
    if (w.fever && ((w.fever.lost || 0) >= 1 || (w.fever.all || 0) >= HERB_LEARN)) learnHerbs(w);
    return;
  }
  const H = w.heal;
  if (c.doy === 0) H.s = Math.floor(H.s * HERB_KEEP); // last year's leaves crumble to dust
  const cur = aliveId(w, H.id);
  if (cur && ageY(w, cur) < HEAL_OLD) return;
  const ap = H.ap != null ? aliveId(w, H.ap) : null, taught = ap && ap !== cur && !ap.sick && ageY(w, ap) >= 16 && ageY(w, ap) < HEAL_OLD;
  if (cur && ap && ap !== cur && ap.sick && ageY(w, ap) < HEAL_OLD) return; // the old healer keeps the basket until the pupil is up again
  const next = taught ? ap : heir(w, cur || (H.id != null ? { id: H.id, home: null } : null)); // the pupil first, then the dead healer's children
  if (!next) { if (!cur) H.id = null; return; }
  const before = H.nm;
  H.id = next.id; H.nm = next.name; H.k++;
  const seen = taught ? H.an || 0 : 0;
  const hands = !H.mw ? '' : seen >= 10 ? ` ${next.name} has held the lamp at ${seen} births at ${before}'s side, and knows the work.` : seen ? ` ${next.name} has watched at only ${plural(seen, 'birth', 'births')}, and the rest must be learnt as ${pron(next)} goes.` : ` ${next.name} has never seen a birth through, and will have to learn it at the bedside.`;
  H.mh = seen; H.mk = seen >= MW_HANDS ? 1 : 0; H.ap = null; H.an = 0;
  if (cur) milestone(w, `${cur.name} is too stiff now to walk to the woods. ${pron(cur)[0].toUpperCase() + pron(cur).slice(1)} hands ${poss(cur)} herb basket to ${next.name}, and the names of every leaf with it.${hands}`);
  else milestone(w, `With ${before} gone, ${next.name} takes down the herb basket from its peg. ${w.name} has its ${['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][H.k] || `${H.k}th`} healer.${hands}`);
}
// for the follow card and the stats: the healer's hands at births, and who is learning them
export function midwifeOf(w) {
  const H = w.heal;
  if (!H || !H.mw) return null;
  const ap = H.ap != null ? aliveId(w, H.ap) : null;
  return { mh: H.mh || 0, word: handsWord(H.mh || 0), ap: ap ? ap.name : null, apId: ap ? ap.id : null, an: ap ? H.an || 0 : 0 };
}
// the healer's own work: the sick first, then the woods when the bundles run low
function healerTend(w, p, c) {
  const H = w.heal;
  if (!H || H.id !== p.id) return null;
  if (H.s < 1) return midwifeTask(w, p, c);
  let best = null, bd = 1e9;
  for (const o of w.people) {
    if (o === p || o.dead || !(o.sick || o.hurt) || o.tend === c.day || w.res['n' + o.id] != null) continue;
    const h = homeOf(w, o), dd = d2(h.x, h.y, p.x, p.y);
    if (dd < bd) { bd = dd; best = { o, h }; }
  }
  return best ? { k: 'tend', key: 'n' + best.o.id, x: best.h.x, y: best.h.y + 1, h: 1, o: best.o.id } : midwifeTask(w, p, c);
}
// ---------- the midwife ----------
// Most babies who die on the island die in their first weeks. Once the healer has seen enough of them
// buried, she is there at every birth and looks in on the child each morning until it is forty days old:
// a newborn seen yesterday is far less likely to slip away in the night.
export const MW_DAYS = 40;          // days a newborn is looked in on
export const NEWBORN_RISK = 0.0025; // daily, in the first forty days
export const INFANT_RISK = 0.0001;  // daily, from then until two
export const MW_LEARN = 2;          // babies in the burying ground before the healer takes it on
// The midwife's hands: a healer new to births watches less well and turns fewer hard labours than one who has seen
// many through (w.heal.mh births at this healer's own hands). From MW_PUPIL_AGE the healer brings the one she means to
// hand the basket to (w.heal.ap) to every birth to hold the lamp and watch (w.heal.an births seen), and that one starts
// with those births in her hands when the basket passes. A healer who dies before she has taught anyone leaves
// a beginner. w.heal.mk: the healer's hands have been told as sure.
export const MW_HANDS = 20;         // births before the hands are sure
const MW_GUARD_NEW = 0.5, MW_GUARD_SURE = 0.25; // newborn risk carried after a visit, beginner and sure hands
const CB_MW_NEW = 0.85, CB_MW_SURE = 0.6;      // share of hard births still hard with a midwife there
const MW_PUPIL_AGE = 48;            // the healer starts to teach from this age
const handsShare = (H) => Math.min(MW_HANDS, (H && H.mh) || 0) / MW_HANDS;
export const mwGuard = (H) => MW_GUARD_NEW - (MW_GUARD_NEW - MW_GUARD_SURE) * handsShare(H);
const cbMw = (H) => CB_MW_NEW - (CB_MW_NEW - CB_MW_SURE) * handsShare(H);
export const handsWord = (n) => n < 3 ? 'new to births' : n < 10 ? 'still learning' : n < MW_HANDS ? 'steady' : n < 60 ? 'sure-handed' : 'the surest hands on the island';
function pupilOk(w, o, hl) {
  if (!o || o.dead || o === hl || o.sick) return false;
  const a = ageY(w, o);
  return a >= 16 && a < MW_PUPIL_AGE;
}
// the healer at a birth brings her pupil along, choosing one the first time she is old enough to think of it
function mwPupil(w, H, hl, mom, k) {
  if (ageY(w, hl) < MW_PUPIL_AGE) return;
  let ap = H.ap != null ? aliveId(w, H.ap) : null;
  if (ap && ap !== hl && ageY(w, ap) < MW_PUPIL_AGE && (ap.sick || ap === mom)) return; // abed, or the one in labour: she misses this one
  if (!pupilOk(w, ap, hl)) {
    const was = ap;
    ap = heir(w, hl);
    if (!pupilOk(w, ap, hl)) return;
    H.ap = ap.id; H.an = 0;
    const kin = ap.mother === hl.id || ap.father === hl.id ? `${poss(hl)} own ${ap.sex === 'f' ? 'daughter' : 'son'}` : ap.home === hl.home ? `who shares ${poss(hl)} roof` : null;
    if (!H.pt) {
      H.pt = 1;
      milestone(w, `${hl.name} is past ${Math.floor(ageY(w, hl))} now, and ${poss(hl)} eyes are not what they were by firelight. When ${mom.name}'s time comes, ${pron(hl)} sends for ${ap.name}${kin ? `, ${kin},` : ''} to hold the lamp and watch ${poss(hl)} hands. ${Cap(pron(hl))} says nobody learns this from being told: from now on ${ap.name} comes to every birth on ${w.name} until the work is in ${poss(ap)} own hands.`);
    } else log(w, `${was ? `${was.name} can no longer come to the births. ` : ''}${hl.name} takes ${ap.name} along to ${mom.name}'s lying-in to hold the lamp and learn the work.`, 'info');
  }
  if (ap === mom) return;
  H.an = (H.an || 0) + 1;
  if (H.an === MW_HANDS) log(w, `${ap.name} has held the lamp at ${MW_HANDS} births now, and at ${k.name}'s it is ${poss(ap)} hands that bring the baby, with ${hl.name} watching.`, 'good');
}
export const newborn = (w, p) => w.t - p.born < MW_DAYS * TICKS_PER_DAY;
const babyGraves = (w) => (w.graves || []).filter((g) => g.d - g.b < 2 * TICKS_PER_YEAR).length;
function midwifeTask(w, p, c) {
  const M = w.heal && w.heal.mw;
  if (!M || c.hour < 7 || c.hour > 18) return null;
  let best = null, bd = 1e9;
  for (const o of w.people) {
    if (o.dead || o.home == null || !newborn(w, o) || (o.mw != null && o.mw >= c.day) || w.res['mw' + o.id] != null) continue;
    const h = homeOf(w, o), dd = d2(h.x, h.y, p.x, p.y);
    if (dd < bd) { bd = dd; best = { o, h }; }
  }
  return best && { k: 'tend', key: 'mw' + best.o.id, x: best.h.x, y: best.h.y + 1, h: 1, o: best.o.id, mw: 1 };
}
// a child is born: the healer comes if she can, and the first time she takes it on as her own work
function midwifeBirth(w, mom, dad, k, c) {
  const H = w.heal, hl = H && aliveId(w, H.id);
  if (!hl || hl === mom || hl.sick || !w.techs.includes('herbs')) return false;
  if (!H.mw) {
    const n = babyGraves(w);
    if (n < MW_LEARN) return false;
    H.mw = { n: 0, v: 0, y: 0, l: 0 };
    const she = pron(hl), She = she[0].toUpperCase() + she.slice(1);
    milestone(w, `${mom.name}'s time comes in the night, and ${hl.name} sits up with her by the fire until the baby comes: ${k.sex === 'f' ? 'a daughter' : 'a son'}, ${k.name}, small and loud. ${hl.name} has stood at the graveside of ${n} babies on ${w.name}, and has not forgotten one of them. ${She} says the first weeks are the worst, when a child can slip away in the night without a sound. From now on ${she} will be there whenever a child is born, and every morning until it is forty days old ${she} will look in at the door, feel its forehead and see that it is feeding. ${w.name} has a midwife.`);
  }
  H.mw.n++; H.mh = (H.mh || 0) + 1;
  if (H.mh === MW_HANDS && !H.mk) {
    H.mk = 1;
    log(w, `${hl.name} has brought ${MW_HANDS} babies into the world with ${poss(hl)} own hands now. ${Cap(pron(hl))} can tell by touch how a child lies, and fewer births go hard when ${pron(hl)} is there.`, 'good');
  }
  mwPupil(w, H, hl, mom, k);
  k.mw = c.day - 1; // still to be looked in on today
  return true;
}
// ---------- childbed ----------
// Not every birth goes well. A hard labour leaves the mother abed for a fortnight, and in those days the bleeding or
// the childbed fever can take her: the healer sitting with her each day halves that. A baby whose mother dies before
// it is weaned is put to the breast of another woman nursing her own; with none, it is fed goat's milk off a rag, and
// with no goats a thin pap of grain and water, and either way it may not live to its first summer.
// w.cb { n hard births, d mothers lost, y / yd this year, wn babies put to a wet nurse, g goat-fed, p pap-fed,
// k motherless babies lost, nm / at the first mother lost, told }; p.cb tick the danger ends, p.nk who feeds a
// motherless baby (a nurse's id, CB_GOAT or CB_PAP)
const CB_HARD = 0.12;               // chance a birth is a hard one
const CB_FIRST = 1.6, CB_OLD = 1.8, CB_YOUNG = 1.3; // first child, mother 37 or over, mother under 20
const CB_DAYS = 14;                 // days abed after a hard birth
const CB_RISK = 0.02;             // daily, in those days
const CB_TENDED = 0.5;              // ... when the healer sat with her today or yesterday
export const CB_GOAT = -1, CB_PAP = -2;
const CB_GOAT_RISK = 0.0012, CB_PAP_RISK = 0.003; // daily, for a motherless baby under one
const cbShape = (o = {}) => ({ n: o.n || 0, d: o.d || 0, y: o.y || 0, yd: o.yd || 0, wn: o.wn || 0, g: o.g || 0, p: o.p || 0, k: o.k || 0, nm: o.nm == null ? null : o.nm, at: o.at == null ? null : o.at, told: o.told || 0 });
export const childbedNow = (w, p) => p.cb != null && p.cb > w.t;
function hardBirth(w, mom, k, mw, first) {
  const a = ageY(w, mom);
  let q = CB_HARD * (first ? CB_FIRST : 1) * (a >= 37 ? CB_OLD : a < 20 ? CB_YOUNG : 1) * (mw ? cbMw(w.heal) : 1); // the midwife's hands turn some hard ones
  if (rnd(w) >= q) return false;
  const C = w.cb || (w.cb = cbShape());
  C.n++; C.y++;
  mom.cb = w.t + CB_DAYS * TICKS_PER_DAY;
  mom.hurt = Math.max(mom.hurt || 0, mom.cb);
  release(w, mom);
  const H = w.heal, hl = H && aliveId(w, H.id);
  const him = k.sex === 'f' ? 'her' : 'him', turn = mw ? `with ${hl ? hl.name : 'the healer'}'s hands to turn ${him}` : 'feet first', v = (mom.id + k.id) % 3;
  log(w, (v === 0 ? `${mom.name}'s labour goes on all night and into the next day, and ${k.name} comes at last ${turn}.`
    : v === 1 ? `${mom.name} labours from dusk to dusk. ${k.name} is born at last ${turn}, and the bleeding is slow to stop.`
      : `The baby lies wrong, and ${mom.name} labours two days with ${him}. ${k.name} comes at last ${turn}.`) + ` ${mom.name} is white as ash and will be abed for a fortnight.`, 'bad');
  return true;
}
// someone to feed a baby whose mother is gone: a woman nursing a child of her own under one, the nearest house first
function wetNurse(w, k) {
  let best = null, bd = 1e9;
  const h0 = homeOf(w, k);
  for (const o of w.people) {
    if (o.dead || o.sex !== 'f' || o.id === k.mother || w.t - o.lastBirth >= TICKS_PER_YEAR || childbedNow(w, o)) continue;
    if (!w.people.some((b) => b.mother === o.id && !b.dead && b !== k && w.t - b.born < TICKS_PER_YEAR)) continue; // her milk is for a living child
    let n = 0; for (const b of w.people) if (!b.dead && b.nk === o.id) n++;
    if (n) continue; // one extra mouth at the breast is all she can give
    const h = homeOf(w, o), dd = (o.home === k.home ? 0 : d2(h.x, h.y, h0.x, h0.y)) + 1;
    if (dd < bd) { bd = dd; best = o; }
  }
  return best;
}
const milkGoats = (w) => w.techs.includes('goats') && w.goats && w.goats.herd.length > 0;
// a mother has died: her babies still at the breast are given to another
function motherless(w, mom) {
  for (const k of w.people) {
    if (k.dead || k.mother !== mom.id || w.t - k.born >= TICKS_PER_YEAR) continue;
    feedOrphan(w, k, mom, true);
  }
}
function feedOrphan(w, k, mom, tell, was = null) {
  const C = w.cb || (w.cb = cbShape()), o = wetNurse(w, k);
  if (o) {
    k.nk = o.id; C.wn++;
    log(w, tell ? `${o.name} takes ${mom ? mom.name + "'s" : 'the'} baby ${k.name} to the breast beside her own. ${k.name} will not go hungry.`
      : was ? `${was.name}'s milk is drying up, and ${o.name} takes the motherless baby ${k.name} to the breast in her place.`
        : `${o.name} has milk now, and takes the motherless baby ${k.name} to the breast beside her own.`, 'good');
  } else if (k.nk == null || k.nk >= 0) {
    const g = milkGoats(w);
    k.nk = g ? CB_GOAT : CB_PAP;
    if (g) C.g++; else C.p++;
    log(w, `There is no woman on ${w.name} with milk to spare for ${k.name}. ${g ? 'A rag is dipped in warm goat\'s milk and the baby sucks at it, and spits half of it up.' : 'The baby is fed a thin pap of grain and water off a finger, and cries for more.'}`, 'bad');
  }
}
// once a day: a motherless baby whose nurse has gone looks for another, and one on goat's milk or pap is put
// to the breast as soon as a woman has milk; weaned at one
function orphanDay(w, k, a) {
  if (a >= 1) { k.nk = undefined; return 0; }
  if (k.nk >= 0) {
    const o = aliveId(w, k.nk);
    if (o && w.t - o.lastBirth < TICKS_PER_YEAR) return 0;
    k.nk = undefined; feedOrphan(w, k, null, false, o); // her milk is gone (or she is): try another first
    return 0;
  }
  if (clock(w.t).day % 3 === k.id % 3 && wetNurse(w, k)) { feedOrphan(w, k, null, false); return 0; }
  if (k.nk === CB_GOAT && !milkGoats(w)) k.nk = CB_PAP;
  return k.nk === CB_GOAT ? CB_GOAT_RISK : CB_PAP_RISK;
}
function childbedDeath(w, p, c) {
  const C = w.cb, kid = w.people.filter((o) => o.mother === p.id && !o.dead).pop();
  C.d++; C.yd++;
  const v = p.id + c.day, kn = kid ? kid.name : 'the baby';
  const why = [`bled in childbed after ${kn} was born`, `took the childbed fever after ${kn} was born`, `never rose from childbed after ${kn} was born`][v % 3];
  let note = null;
  if (!C.told) {
    C.told = 1; C.nm = p.name; C.at = w.t;
    const H = w.heal, hl = H && aliveId(w, H.id);
    note = `The women of ${w.name} have lost babies before, but never one of their own in the bearing of one. ${hl && hl !== p ? `${hl.name} sat with her to the end and could not stop it. ` : ''}From now on, when a birth goes hard, the whole village knows what may come of it.`;
  }
  return { why, note };
}
function healerGather(w, p, c) {
  const H = w.heal;
  if (!H || H.id !== p.id || c.season === 3 || c.hour > 13 || H.s >= HERB_CAP || (w.wx && w.wx.k === 'fog')) return null;
  if (H.s >= HERB_LOW && w.people.some((o) => o.sick || o.hurt)) return null;
  for (let tries = 0; tries < 10; tries++) { // willow and feverfew grow where the trees meet the open
    const x = w.fire.x + ri(w, HERB_REACH * 2 + 1) - HERB_REACH, y = w.fire.y + ri(w, HERB_REACH * 2 + 1) - HERB_REACH;
    if (tile(w, x, y) !== T.FOREST) continue;
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const t = tile(w, x + a, y + b); return t === T.GRASS || t === T.SAND || t === T.FIELD; })) continue;
    if (lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5)) return { k: 'herb', x, y, h: 3 };
  }
  return null;
}

// ---------- pigs ----------
// Once the island throws out sour grain by the thousand, a hunter brings home a litter of striped piglets from the
// boar wallow. They live in a wattle sty by the goat pen and eat what the people will not: the grain that rots in
// the stores each day goes into their trough (it is lost either way), and they root for what else they need, best
// in autumn under the oaks. In spring the sows farrow; on the first day of winter the fat young go to the knife and
// the pork comes into the stores, one young sow kept back for every few thousand grain the stores lose a year. A
// hungry pig in spring or summer pushes out under the wattle and roots up the nearest open field; a fence or a grown
// hedge keeps it off. w.pigs { x, sy sty tile, s [birth tick of each sow], y young, f their fatness 0-100, fd fed
// today 0-1, n killed ever, m pork ever, ym this year, e swill ever, ye this year, r fields rooted ever, yr this year,
// o { f, x, y, t } a pig loose on a field until tick t, k killing days, nm / at who found them and when, fr first farrow }
const PIG_EAT = 2;                  // grain a day a pig would eat if it could
const PIG_FORAGE = [0.3, 0.4, 1, 0.1]; // share of a pig's want it roots for itself, by season (acorns in autumn)
const PIG_FAT = 0.45;               // fatness a young pig puts on a day on a full trough
const PIG_KILL = 40;                // fatness a young pig needs before the killing day
const PIG_MEAT = 1.2;               // pork per point of fatness
const PIG_SOW_MEAT = 60;            // pork from an old sow
const PIG_SOW_OLD = 6;              // years a sow is kept
const PIG_SOWS = 3;                 // sows kept at most
const PIG_SOW_ROT = 3000;           // grain rotted in a year for every sow kept over the winter
const PIG_YOUNG = 16;               // young pigs at most
const PIG_ROT = 1500;               // grain rotted in a year before anyone thinks of feeding it to something
const PIG_POP = 20, PIG_YEARS = 3; // people, and years of goats, before a litter is brought home
const PIG_FIND = 0.02;             // daily chance in spring that a hunter finds a litter at the wallow
const PIG_FARROW = 20;              // day of the year the sows farrow
export const PIG_KILL_DOY = 3 * DAYS_PER_SEASON; // the first day of winter
const PIG_OUT = 0.006;             // daily chance a pig gets out, per pig, times how hungry they are
const PIG_ROOT = 12;                // how far from the sty a loose pig goes
function styOf(w) {
  const G = w.goats, x0 = G.pen.x - 2, y0 = G.pen.y - 2, x1 = G.pen.x + PEN_W + 1, y1 = G.pen.y + PEN_H + 1;
  let best = null, bd = -1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (x !== x0 && x !== x1 && y !== y0 && y !== y1) continue; // the ring two tiles out, like the haystack, but downwind of the hearth
    if (!inMap(x, y) || tile(w, x, y) !== T.GRASS || isStool(w, idx(x, y)) || (w.wear && w.wear[idx(x, y)] >= PATH_AT)) continue;
    const dd = d2(x + 0.5, y + 0.5, w.fire.x + 0.5, w.fire.y + 0.5) + hash(x, y, w.seed + 67) * 4;
    if (dd > bd) { bd = dd; best = { x, y }; }
  }
  if (best) return best;
  let bn = Infinity; // the ring round the pen has filled up: take the nearest open grass
  const cx = G.pen.x + PEN_W / 2, cy = G.pen.y + PEN_H / 2;
  for (let y = G.pen.y - 8; y <= G.pen.y + PEN_H + 8; y++) for (let x = G.pen.x - 8; x <= G.pen.x + PEN_W + 8; x++) {
    if (!inMap(x, y) || tile(w, x, y) !== T.GRASS || isStool(w, idx(x, y)) || (w.wear && w.wear[idx(x, y)] >= PATH_AT)) continue;
    const dd = d2(x + 0.5, y + 0.5, cx, cy) + hash(x, y, w.seed + 67) * 0.5;
    if (dd < bn) { bn = dd; best = { x, y }; }
  }
  return best;
}
const pigRot = (w) => (w.damp ? Math.max(w.damp.ly, w.damp.y) : 0);
function pigsCome(w, c) {
  if (c.season !== 0 || !w.goats || !w.goats.pen || !w.techs.includes('hunting') || !w.techs.includes('goats') || pigRot(w) < PIG_ROT) return;
  if (w.people.length < PIG_POP || !w.learned || w.learned.goats == null || w.t - w.learned.goats < PIG_YEARS * TICKS_PER_YEAR) return; // a settled village with a herd it knows how to keep
  if (rnd(w) >= PIG_FIND || !w.beasts || !w.beasts.some((b) => b.k === 'boar')) return;
  let who = null;
  for (const p of w.people) if (!p.dead && p.tr === 'hunt' && ageY(w, p) >= 14 && (!who || skillOf(p, 'hunt') > skillOf(who, 'hunt'))) who = p;
  const eld = elder(w);
  who = who || eld;
  if (!who) return;
  const s = styOf(w), at = s || { x: w.goats.pen.x, y: w.goats.pen.y + PEN_H - 1 };
  if (s) setTile(w, idx(s.x, s.y), T.BUILD);
  const k = 3 + ri(w, 3), rot = Math.round(pigRot(w) / 100) * 100;
  w.pigs = { x: at.x, sy: at.y, s: [], y: k, f: 5, fd: 0, n: 0, m: 0, ym: 0, e: 0, ye: 0, r: 0, yr: 0, o: null, k: 0, nm: who.name, at: w.t, fr: 0, ...PIG_WILD_FRESH() };
  w.techs.push('pigs');
  milestone(w, `In the bracken by the boar wallow ${who.name} hears squealing and finds a nest of trodden grass with ${k} striped piglets in it, and no sow anywhere. ` +
    `${Cap(pron(who))} carries them home in ${poss(who)} cape. ${eld && eld !== who ? `${eld.name}, the eldest,` : 'The eldest'} looks from the piglets to the grey, sour grain swept off the granary floors, ` +
    `${thou(rot)} of it thrown out in a year, and says a pig will eat what people will not. A wattle sty goes up beside the goat pen with a hollowed log for a trough, the spoilt grain goes into it, and at the first frost the fattest go to the knife. ${w.name} keeps pigs.`);
}
function pigDay(w, c, rot) {
  if (!w.pigs) { pigsCome(w, c); return; }
  const P = w.pigs;
  if (c.doy === 0) { P.ym = 0; P.ye = 0; P.yr = 0; }
  if (P.o && w.t >= P.o.t) P.o = null;
  const n = P.s.length + P.y;
  if (!n) { P.fd = 0; return; }
  const need = n * PIG_EAT, forage = PIG_FORAGE[c.season];
  const swill = Math.round(Math.min(Math.max(0, rot), need * (1 - forage)) * 100) / 100; // the day's spoilt grain into the trough
  P.fd = Math.round(Math.min(1, forage + swill / need) * 100) / 100;
  P.ye = Math.round((P.ye + swill) * 100) / 100; P.e = Math.round((P.e + swill) * 100) / 100;
  const wf = P.y ? Math.min(1, P.w / P.y) : 0; // boar-blooded young stay lean and rangy
  if (P.y) P.f = Math.min(100, Math.round((P.f + PIG_FAT * P.fd * (1 - PIG_WILD_LEAN * wf)) * 100) / 100);
  if (c.doy === PIG_FARROW) pigFarrow(w, P);
  if (c.doy === PIG_KILL_DOY) pigKill(w, P);
  if (c.season === 2) pigBoar(w, P, c);
  if ((c.season < 2 && P.fd < 0.6) || (c.season < 3 && P.w + P.ws > 0)) pigOut(w, P, n, c);
}
// ---------- the wild boar at the sty ----------
// In the autumn rut a boar from the woods smells the sows. Some night it comes out of the trees, puts its tusks
// under the wattle and is in among them. Grown dogs may hear it first and drive it off; otherwise whoever runs out
// with a brand may be gored, a sow may go off into the trees with it, and next spring's litters are boar-blooded:
// bigger, but lean, rangy and forever finding a way out of the sty, in any season the grain is up. A boar-blooded
// gilt kept back passes it on. Hunters can follow its trail home only if the woods hold enough boars to spare one.
// w.pigs gains w boar-blooded young, ws boar-blooded sows (the newest ws in s), sv sows served this rut,
// bv visits ever, bd driven off by dogs, bl sows lost to the woods, bh people gored, bk boars speared on its trail,
// by year of the last visit, bn tick the boar is drawn at the sty until, wo boar-blooded escapes ever
const PIG_WILD_FRESH = () => ({ w: 0, ws: 0, sv: 0, bv: 0, bd: 0, bl: 0, bh: 0, bk: 0, by: -1, bn: 0, wo: 0 });
const PIG_BOAR = 0.015;   // nightly chance in autumn that a boar comes to the sty, once a year at most (about three autumns in four)
const PIG_BOAR_DOGS = 0.35; // chance grown dogs hear it in time and drive it off
const PIG_BOAR_GORE = 0.25; // chance the one who runs out with a brand is gored
const PIG_BOAR_SOW = 0.25;  // chance a sow goes off into the woods with it
const PIG_BOAR_TRAIL = 0.35; // chance the hunters follow it home and spear it (needs HUNT_KEEP boars)
const PIG_WILD_LEAN = 0.35; // fattening lost by a boar-blooded litter
const PIG_WILD_OUT = 0.003;// daily chance per boar-blooded pig of breaking out, fed or not
function pigBoar(w, P, c) {
  if (P.by === c.year || !P.s.length || !w.beasts || rnd(w) >= PIG_BOAR) return;
  const boars = w.beasts.filter((b) => b.k === 'boar');
  if (!boars.length) return;
  P.by = c.year; P.bv++;
  P.bn = w.t + Math.round(TICKS_PER_DAY * 5 / 24);
  const first = P.bv === 1;
  const dog = w.dogs && w.dogs.d.find((d) => dogGrown(w, d));
  if (dog && rnd(w) < PIG_BOAR_DOGS) {
    P.bd++;
    const text = `In the black of the night ${dog.nm} starts up barking at the sty, and the other dogs with ${dog.sex === 'f' ? 'her' : 'him'}. A wild boar stands at the wattle with its tusks under the bottom rod, the sows squealing inside. The dogs run at it and it wheels and crashes off into the trees.`;
    if (first) milestone(w, `${text} In the morning the prints are as big as a hand, and the sows will not settle all day. It is the rut, and the boars in the woods can smell them.`);
    else log(w, text, 'info');
    return;
  }
  let who = null;
  for (const p of w.people) if (!p.dead && !p.sick && !p.hurt && !isLost(w, p) && ageY(w, p) >= 16 && ageY(w, p) <= 55 && (!who || skillOf(p, 'hunt') > skillOf(who, 'hunt'))) who = p;
  P.sv = 1;
  let lost = false, gored = false, speared = false;
  if (P.s.length > 1 && rnd(w) < PIG_BOAR_SOW) {
    const i = ri(w, P.s.length);
    if (i >= P.s.length - P.ws) P.ws--;
    P.s.splice(i, 1); P.bl++; lost = true;
  }
  if (who && rnd(w) < PIG_BOAR_GORE) { who.hurt = Math.max(who.hurt || 0, w.t + WOUND_DAYS * TICKS_PER_DAY); P.bh++; gored = true; }
  if (who && boars.length >= HUNT_KEEP && w.techs.includes('hunting') && rnd(w) < PIG_BOAR_TRAIL) {
    const b = boars[boars.length - 1];
    w.beasts = w.beasts.filter((o) => o !== b);
    const F = w.fauna; if (F) F.sb = (F.sb || 0) + 1;
    w.hides = (w.hides || 0) + 1;
    w.food = Math.round((w.food + 60) * 100) / 100; gl(w, 'm', 60);
    P.bk++; speared = true;
    if (!gored) deed(w, who, 'b');
  }
  const name = who ? who.name : 'Somebody';
  const text = `In the black of the night the sows scream. A wild boar from the woods has rooted under the wattle of the sty and is in among them. ${name} runs out with a burning brand and drives it off` +
    (gored ? `, and is gored in the thigh as it turns.` : '.') +
    (lost ? ` In the morning one sow is gone, her prints running beside its into the trees.` : '') +
    (speared ? ` At first light the hunters follow the trail into the woods and spear it in its wallow.` : '');
  if (first) milestone(w, `${text} The hole is stopped with fresh rods, but the old hunters shake their heads: it is the rut, and the sows went to the boar as much as it came to them. Next spring's litters will be half wild, with the woods in their blood.`);
  else log(w, text, 'bad');
}
function pigFarrow(w, P) {
  let born = 0, sows = 0, wild = 0;
  for (let i = 0; i < P.s.length; i++) {
    if (w.t - P.s[i] < 300 * TICKS_PER_DAY) continue; // a gilt farrows from her second spring
    const wb = P.sv || i >= P.s.length - P.ws; // served by the wild boar last rut, or boar-blooded herself
    const k = Math.min(PIG_YOUNG - P.y - born, 3 + ri(w, 4) + (wb ? 1 : 0));
    if (k <= 0) break;
    born += k; sows++;
    if (wb) wild += k;
  }
  P.sv = 0;
  if (!born) return;
  P.f = Math.round((P.f * P.y) / (P.y + born) * 100) / 100; // last year's lean ones mix in with the new litters
  P.y += born; P.w += wild;
  const herd = aliveId(w, w.goats && w.goats.hid);
  if (!P.fr) {
    P.fr = w.t;
    log(w, `${sows === 1 ? 'The sow' : `${sows} sows`} in the sty ${sows === 1 ? 'farrows' : 'farrow'} in the night: ${born} piglets, striped like their wild kin, in a squirming heap in the straw. ${herd ? `${herd.name} sits on the wattle half the morning counting them.` : ''}`, 'good');
  } else if (wild) log(w, `${plural(born, 'piglet is', 'piglets are')} born in the sty by the goat pen, ${wild === born ? 'all' : wild} of them boar-blooded: long in the snout, dark-striped and quick, and already squeezing at the gaps in the wattle.`, 'info');
  else log(w, `${plural(born, 'piglet is', 'piglets are')} born in the sty by the goat pen.`, 'info');
}
function pigKill(w, P) {
  const cap = Math.min(PIG_SOWS, 1 + Math.floor(pigRot(w) / PIG_SOW_ROT));
  let sows = 0;
  P.s = P.s.filter((b) => { const keep = w.t - b < PIG_SOW_OLD * TICKS_PER_YEAR; if (!keep) sows++; return keep; });
  while (P.s.length > cap) { P.s.sort((a, b) => a - b); P.s.shift(); sows++; } // less spoilt grain than before: fewer mouths kept over the winter
  P.ws = Math.min(P.ws, P.s.length); // the boar-blooded are the newest sows, so the old ones go first
  const gilt = P.s.length < cap && P.y > 0 && P.f >= PIG_KILL / 2;
  if (gilt) {
    P.s.push(w.t - 250 * TICKS_PER_DAY);
    if (P.w > 0 && rnd(w) < P.w / P.y) { P.ws++; P.w--; }
    P.y--;
  }
  const fat = P.f >= PIG_KILL ? P.y : 0;
  const pork = Math.round(fat * P.f * PIG_MEAT + sows * PIG_SOW_MEAT);
  const lean = P.y - fat;
  if (fat) { P.y = 0; P.f = 5; }
  P.w = Math.min(P.w, P.y);
  if (!pork) {
    if (lean) log(w, `The pigs in the sty are still lean at the first frost, and they are kept over the winter for another year's fattening.`, 'info');
    return;
  }
  const killed = fat + sows;
  w.food = Math.round((w.food + pork) * 100) / 100; gl(w, 'm', pork);
  P.n += killed; P.m += pork; P.ym += pork; P.k++;
  const eld = elder(w);
  if (P.k === 1) milestone(w, `On the first cold morning of the winter the fire is built up by the sty and a cauldron of water is set to boil. ${plural(killed, 'pig goes', 'pigs go')} to the knife. ` +
    `The blood is stirred with oatmeal into puddings, the bristles are scalded off, the sides are rubbed with salt and hung high in the hearth smoke, and the children kick the blown-up bladder about the green until dark. ` +
    `${thou(pork)} measures of pork come into the stores from grain that would have gone on the muck heap.${gilt ? ' One young sow is kept back to farrow in the spring.' : ''}${eld ? ` ${eld.name} calls it the killing day, and it comes every winter now.` : ''}`);
  else log(w, `Killing day at the sty: ${plural(killed, 'pig', 'pigs')} ${fat && P.f >= 80 ? 'fat as butter ' : ''}${killed === 1 ? 'goes' : 'go'} to the knife, and ${thou(pork)} pork is salted and hung in the smoke.${gilt ? ' A young sow is kept back.' : ''}${lean ? ` ${lean} lean ones are kept over.` : ''}`, 'good');
}
function pigOut(w, P, n, c) {
  const tame = c.season < 2 && P.fd < 0.6 ? PIG_OUT * n * (1 - P.fd) : 0, wild = PIG_WILD_OUT * (P.w + P.ws);
  if (P.o) return;
  const r = rnd(w);
  if (r >= tame + wild) return;
  const byWild = r >= tame; // a boar-blooded one, through the wattle on a full belly
  let best = null, bd = PIG_ROOT * PIG_ROOT;
  for (const f of w.fields) {
    if ((f.stage !== 'planted' && f.stage !== 'ripe') || f.fence || (hedged(w, f) && f.gp == null)) continue; // a pig finds the hole in an old hedge
    const dd = d2(f.x, f.y, P.x, P.sy);
    if (dd < bd) { bd = dd; best = f; }
  }
  if (!best) return;
  const f = best;
  if (f.stage === 'planted') f.growth = Math.max(0, Math.round((f.growth - 0.2) * 10000) / 10000);
  else f.lost = Math.min(0.8, Math.round(((f.lost || 0) + 0.25) * 100) / 100);
  f.root = 1;
  P.o = { f: f.id, x: f.x, y: f.y, t: w.t + Math.max(2, 19 - c.hour) };
  if (byWild) P.o.w = 1;
  P.r++; P.yr++;
  const herd = aliveId(w, w.goats && w.goats.hid), who = herd ? herd.name : 'Somebody';
  if (byWild) {
    P.wo++;
    if (P.wo === 1) milestone(w, `The trough is full, and still a lean, dark-striped young pig, one of the boar's get, is through the wattle before dawn and out in the ${f.stage === 'ripe' ? 'ripe grain' : 'young grain'}, tearing up the rows like its wild father. ` +
      `${who} chases it half the morning. The tame ones stayed in; the wild blood will not be kept by a few hazel rods.`);
    else log(w, `A boar-blooded pig is through the wattle again and rooting in the ${f.stage === 'ripe' ? 'ripe grain' : 'young grain'}. ${who} goes after it with a stick.`, 'bad');
    return;
  }
  if (P.r === 1) milestone(w, `The trough has been dry for days. In the morning there is a hole under the wattle of the sty, and a half-grown pig stands in the ${f.stage === 'ripe' ? 'ripe grain' : 'young grain'} on the open field nearest the pen with its snout black with earth, ` +
    `a whole row torn up behind it. ${who} drives it home with a stick and a lot of shouting. A hungry pig will always find the weak place in a wattle; only a fence or a grown hedge round a field keeps one out.`);
  else log(w, `A hungry pig is out of the sty and rooting in the ${f.stage === 'ripe' ? 'ripe grain' : 'young grain'}. ${who} runs to drive it home.`, 'bad');
}

// ---------- goats ----------
// A raft drifts ashore with three goats on it. They get a wattle pen beside the village and a herder,
// a child if one is old enough. By day the herd grazes the open grass near the pen and eats the
// saplings back; at four it is brought in, before the wolves stir. Milk in spring and summer, spare
// grain in winter, the surplus and the old to the pot in autumn. Goats nobody minds wander into the
// young grain, and in fog a wolf may take one that has strayed.
function findPenSite(w) {
  let best = null, bs = 1e9;
  const { x: fx, y: fy } = w.fire;
  for (let y = 2; y < MAP - PEN_H - 2; y++) for (let x = 2; x < MAP - PEN_W - 2; x++) {
    const cx = x + PEN_W / 2, cy = y + PEN_H / 2;
    const dd = d2(cx, cy, fx + 0.5, fy + 0.5);
    if (dd < 25 || dd > 144) continue;
    let ok = true, trees = 0;
    for (let yy = y - 1; yy <= y + PEN_H && ok; yy++) for (let xx = x - 1; xx <= x + PEN_W; xx++) {
      const t = tile(w, xx, yy), inside = yy >= y && yy < y + PEN_H && xx >= x && xx < x + PEN_W;
      if (t === T.BUILD || (inside && t !== T.GRASS && t !== T.FOREST)) { ok = false; break; }
      if (inside && t === T.FOREST) trees++;
    }
    if (!ok) continue;
    let grass = 0;
    for (let yy = y - 5; yy <= y + 6; yy++) for (let xx = x - 5; xx <= x + 6; xx++) if (tile(w, xx, yy) === T.GRASS) grass++;
    const sc = Math.abs(Math.sqrt(dd) - 7) - grass * 0.08 + trees * 0.7 + hash(x, y, w.seed + 17);
    if (sc >= bs || !lineOfLand(w, fx + 0.5, fy + 0.5, cx, cy)) continue;
    bs = sc; best = { x, y };
  }
  return best;
}
const penMid = (G) => ({ x: G.pen.x + PEN_W / 2, y: G.pen.y + PEN_H / 2 });
function addGoat(w, x, y, ageY) {
  const g = goatShape({ id: w.nextId++, x, y, px: x, py: y, b: w.t - Math.floor(ageY * TICKS_PER_YEAR), tx: null, ty: null, h: 0, out: 1 });
  w.goats.herd.push(g); w.goats.n++;
  return g;
}
function goatsCome(w, c) {
  if (c.season > 1 || c.year < 2 || !w.techs.includes('fencing') || w.people.length < 8 || rnd(w) >= GOAT_COME) return;
  const s = findPenSite(w);
  if (!s) return;
  const mid = { x: s.x + PEN_W / 2, y: s.y + PEN_H / 2 };
  let land = null, bd = 1e9;
  for (const i of w.shore || []) {
    const x = i % MAP, y = (i - x) / MAP, dd = d2(x + 0.5, y + 0.5, mid.x, mid.y);
    if (dd < bd && lineOfLand(w, x + 0.5, y + 0.5, mid.x, mid.y)) { bd = dd; land = { x, y }; }
  }
  if (!land) land = { x: w.fire.x, y: w.fire.y + 2 };
  for (let y = s.y; y < s.y + PEN_H; y++) for (let x = s.x; x < s.x + PEN_W; x++) {
    const i = idx(x, y);
    logsIn(w, w.wood[i]); w.wood[i] = 0;
    setTile(w, i, T.BUILD);
  }
  w.goats = { pen: { x: s.x, y: s.y }, herd: [], hid: null, at: null, ah: 0, n: 0, lost: 0, eaten: 0, milk: 0, ym: 0, yf: 0, yl: 0, ate: 0, nib: 0, pr: 0, pk: 0, yp: 0, gap: 0, ...DOG_HERD_SHAPE() };
  for (let k = 0; k < GOAT_FIRST; k++) addGoat(w, land.x + 0.3 + k * 0.3, land.y + 0.5, 2 + ri(w, 3));
  w.techs.push('goats');
  const who = elder(w);
  pickHerder(w, true);
  const kid = aliveId(w, w.goats.hid);
  milestone(w, `A raft of lashed logs drifts onto the beach with nobody aboard but three goats, thin and bleating. ${who ? who.name : 'Someone'} wades out and leads them ashore, and by nightfall a wattle pen stands beside the village.` +
    (kid && kid === who ? ` ${who.name} takes a crook and goes out with them each morning.` : kid ? ` ${kid.name} is given a crook and sent out with them each morning.` : '') + ` ${w.name} keeps goats.`);
}
// a child of 7 to 13 minds the goats; with no child old enough, the eldest grown islander does
function pickHerder(w, quiet) {
  const G = w.goats, cur = aliveId(w, G.hid);
  const healer = w.heal && w.heal.id;
  let kid = null, old = null;
  for (const p of w.people) {
    if (p.dead || p.sick || p.id === healer) continue;
    const a = ageY(w, p);
    if (a >= 7 && a < 14) { if (!kid || p.born > kid.born || (p.born === kid.born && p.id < kid.id)) kid = p; } // the youngest old enough, so the crook stays a while
    else if (a >= 14 && a < 70 && (!old || p.born < old.born || (p.born === old.born && p.id < old.id))) old = p;
  }
  if (cur && ageY(w, cur) < 14) return; // a child keeps the crook until grown
  if (cur && !kid && ageY(w, cur) < 70) return;
  const next = kid || old;
  if (!next || (cur && next.id === cur.id)) { if (!next) G.hid = null; return; }
  G.hid = next.id;
  if (quiet) return;
  const ca = cur ? ageY(w, cur) : 0;
  if (cur && next === kid && ca < 15) log(w, `${cur.name} is grown now and hands the goat crook to ${next.name}.`, 'info');
  else if (cur && next === kid && ca < 70) log(w, `${next.name} is old enough now to mind the goats, and ${cur.name} goes back to the fields.`, 'info');
  else log(w, `${next.name} takes up the crook and goes out with the goats.`, 'info');
}
// what the land by the pen can carry through the year: the open grass, and once the herd grazes the lea, the clover
// on the resting fields in reach (each worth LEA_CARRY tiles of grass). Returns { cap, lea: goats the clover adds }
function goatGraze(w) {
  const m = penMid(w.goats);
  let grass = 0, clover = 0;
  for (let y = Math.floor(m.y) - 8; y <= Math.floor(m.y) + 8; y++) for (let x = Math.floor(m.x) - 8; x <= Math.floor(m.x) + 8; x++) if (tile(w, x, y) === T.GRASS) grass++;
  if (w.lea && w.lea.gz != null && w.lea.y > 0) {
    for (const o of w.fields) if (o.rs != null && o.stage === 'fallow' && d2(o.x + 0.5, o.y + 0.5, m.x, m.y) <= LEA_REACH * LEA_REACH && lineOfLand(w, m.x, m.y, o.x + 0.5, o.y + 0.5)) clover += LEA_CARRY;
  }
  const bare = Math.max(3, Math.min(GOAT_MAX, Math.round(grass / GOAT_PER)));
  const cap = Math.max(3, Math.min(GOAT_MAX, Math.round((grass + clover) / GOAT_PER)));
  return { cap, lea: cap - bare };
}
const goatCap = (w) => goatGraze(w).cap;
function killGoats(w, list) {
  const G = w.goats;
  G.herd = G.herd.filter((g) => !list.includes(g));
  G.eaten += list.length;
  w.food += GOAT_MEAT * list.length; gl(w, 'm', GOAT_MEAT * list.length);
  w.hides = (w.hides || 0) + list.length;
}
function goatDay(w, c) {
  if (w.goats === null) { goatsCome(w, c); return; }
  const G = w.goats;
  if (c.doy === 0) { G.ym = 0; G.yf = 0; G.yl = 0; G.yp = 0; G.yd = 0; }
  if (G.gap && w.timber >= PEN_MEND) { w.timber -= PEN_MEND; G.gap = 0; } // the torn wattle is woven back
  thornDay(w, c);
  pickHerder(w);
  const n = G.herd.length, m = penMid(G);
  // they strip the saplings creeping out onto their grazing
  for (let k = 0; k < n; k++) {
    const x = Math.floor(m.x) + ri(w, GOAT_REACH * 2 + 1) - GOAT_REACH, y = Math.floor(m.y) + ri(w, GOAT_REACH * 2 + 1) - GOAT_REACH;
    if (!inMap(x, y)) continue;
    const i = idx(x, y);
    if (w.tiles[i] === T.FOREST && w.wood[i] <= GOAT_BROWSE && !isStool(w, i)) { setTile(w, i, T.GRASS); w.wood[i] = 0; }
  }
  let grown = 0;
  for (const g of G.herd) if (w.t - g.b >= TICKS_PER_YEAR && g.lm == null) grown++; // a lame goat gives no milk and does not kid
  const LA = w.lea && w.lea.gz != null ? w.lea : null;
  let clover = 0; // yesterday's share of the herd's day spent cropping clover
  if (LA) { clover = grown ? Math.min(1, LA.ch / (grown * (GOAT_HOME - GOAT_OUT) * LEA_ON)) : 0; LA.ch = 0; }
  if (c.season < 2 && grown) {
    const base = grown * GOAT_MILK * (1 - thirst(w) * SPRING_MILK), more = base * LEA_MILK * clover;
    if (more) LA.gk = Math.round((LA.gk + more) * 10) / 10;
    const milk = Math.round((base + more) * 10) / 10, kept = w.cheese ? cheeseMilk(w, milk) : 0;
    w.food = Math.round((w.food + milk - kept) * 100) / 100; gl(w, 'k', milk - kept); G.ym = Math.round((G.ym + milk) * 10) / 10; G.milk = Math.round((G.milk + milk) * 10) / 10;
  }
  if (c.season === 3 && n) { // winter: hay off the stack first, then grain from the stores, if there is grain to spare
    const eat = w.hay ? hayEat(w, n) : 0;
    const need = (n - eat) * GOAT_FODDER;
    if (need <= 0) { /* the stack carries the whole herd today */ }
    else if (w.food >= w.people.length * 60 + need) { w.food = Math.round((w.food - need) * 100) / 100; gl(w, 'd', need); G.yf += need; }
    else if (rnd(w) < 0.08) {
      killGoats(w, [G.herd.reduce((a, g) => (g.b < a.b ? g : a))]);
      log(w, 'The stores are too thin to feed the goats. One is killed for the pot.', 'bad');
    }
  }
  if (G.ate) { // told once in a while, not every day they do it
    G.nib++;
    const text = 'With nobody minding them, the goats get in among the young grain.';
    if (G.nib === 1) { milestone(w, `${text} By the time they are driven out, the shoots are bitten to the ground.`); G.nd = c.day; }
    else if (c.day - (G.nd || 0) >= 20) { log(w, text, 'bad'); G.nd = c.day; }
    G.ate = 0;
  }
  if (c.doy === 45 && grown >= 2) { // kidding
    let k = 0;
    for (let i = 0; i < grown && n + k < GOAT_MAX + 4; i++) if (rnd(w) < 0.7) k++;
    for (let i = 0; i < k; i++) addGoat(w, G.pen.x + 0.5 + i * 0.3, G.pen.y + 1, 0);
    if (k) log(w, k === 1 ? 'A kid is born in the goat pen, all legs.' : `${plural(k, 'kid', 'kids')} are born in the goat pen and are soon butting heads.`, 'good');
  }
  if (c.doy === 280 && n) { // autumn: the old, and whatever the grass cannot carry through the year, go to the pot
    const g0 = goatGraze(w), lea = g0.lea, lean = spellKnown(w) && (w.clim.k === 'hard' || w.clim.k === 'dry');
    const cap = lean ? Math.max(3, g0.cap - Math.ceil(g0.cap / SPELL_GOATS)) : g0.cap; // in a hard or dry spell the hay will not stretch so far
    const byAge = [...G.herd].sort((a, b) => a.b - b.b || a.id - b.id);
    const kill = byAge.filter((g) => w.t - g.b >= GOAT_OLD * TICKS_PER_YEAR);
    const young = byAge.length - kill.length;
    for (const g of byAge) if (byAge.length - kill.length > cap && !kill.includes(g)) kill.push(g);
    const spared = Math.min(young, cap) - Math.min(young, cap - lea); // kept only because of the clover
    if (kill.length) {
      killGoats(w, kill);
      log(w, `${plural(kill.length, 'goat is', 'goats are')} killed before winter${lean && byAge.length > cap ? `, more than in other years: in ${SPELLS[w.clim.k].name} the herd is kept small` : ''}. Meat for the smoke, ${kill.length === 1 ? 'a hide' : 'hides'} for the doorways.`, 'info');
    }
    if (spared) leaSpare(w, spared, c);
  }
  cheeseDay(w, c, grown);
  hayDay(w, c);
  rotDay(w, c);
}
// ---------- hay ----------
// The goats ate grain from the stores every winter day while the summer grass by the pen stood knee-high and went to
// seed. Once hay is known, on dry summer days the herders (and a few spare hands) mow the grass near the pen with
// flint sickles, a tile at a time, turn it in the sun and fork it onto a stack beside the pen. In winter the goats
// eat off the stack first, and only what it cannot cover comes out of the grain. Rain soaks into an open stack and a
// storm tears at it. Grass mown this year does not seed saplings, so the meadow by the pen stays open.
// w.hay { s stack tile {x,y}, h on the stack (goat-days), n cut ever, y cut this year, f eaten ever, yf eaten this year,
//   g grain spared ever, m [tile indices mown this year], e day the stack ran out (-1), nm who found it, at tick,
//   tf first stack told, tt first full stack told,
//   w [swaths lying out to dry: {i tile, v goat-days, d dry days, s times soaked}], ws soaked away ever, ys this year,
//   st season the soaking was last told (year*4+season), wt damp hay in the stack, hd days it has heated, ru rushes ever,
//   fn stack fires, fb burnt ever, yb burnt this year, ft tick of the last fire (-1),
//   tn swaths turned by the children ever, ty this year, tk the first child who turned one,
//   sl tick salting the damp hay was learned (0 = not yet), sk who told of it, sw salted share of the damp hay in the stack now,
//   sn goat-days of hay salted ever, sb baskets of salt strewn ever, sy this year, sc salted stacks that cooled without catching }
// A swath s also carries t: 1 once a child has turned it since its last day was counted.
// Mown grass lies in the swath until it has had two dry days (a hot day counts two), then it is forked onto the stack.
// Rain leaches a lying swath and a storm scatters it. On an evening before rain, once the sky can be read, the herders
// fork the half-made hay onto the stack rather than lose it; hay stacked damp heats inside, and a heating stack can
// burst into flame in the night. After HAY_CURE days it has cooled and is safe, a little musty.
export const HAY_TILE = 30;         // goat-days of hay from mowing one tile of grass
const HAY_FRESH = () => ({ w: [], ws: 0, ys: 0, st: -1, wt: 0, hd: 0, ru: 0, fn: 0, fb: 0, yb: 0, ft: -1, tn: 0, ty: 0, tk: null,
  sl: 0, sk: null, sw: 0, sn: 0, sb: 0, sy: 0, sc: 0, mt: [], m2: [], af: 0, ak: null, an: 0, ay: 0, nb: -1 });
// The aftermath: grass mown early in the summer grows back, and a month later it can be cut again for a lighter
// second crop. Nobody thinks of it until the summer the meadow in reach is all mown and the stack is still short;
// then the herder (or the eldest) sees the first-cut ground already green again and sends the sickles back over it.
// w.hay gains mt [tick each tile in m was first cut, same order as m], m2 [tiles cut a second time this year],
//   af tick the second cut was learned (0 = not yet), ak who saw it, an aftermath goat-days cut ever, ay this year,
//   nb day the sickles last found nothing left to cut while the stack was short (-1)
export const AFTER_TICKS = 30 * TICKS_PER_DAY; // days the mown ground takes to grow back far enough to cut again
const AFTER_SHARE = 0.5;                        // the second cut is lighter: half the hay of the first
const AFTER_FIND = 0.25;                        // daily chance, once the meadow has run out, that somebody notices
const AFTER_SEEN = 4;                           // regrown tiles there must be for anyone to notice them
// Salting the hay: after a stack has burnt, the next time damp hay is rushed onto it a handful of salt from the far-isle
// boats is strewn between the layers. Salt draws the wet out and keeps the middle from heating; it costs baskets the
// meat and fish would otherwise get, so the trader keeps a few more on hand once it is known.
const HAY_SALT_PER = 40;            // goat-days of damp hay one basket of salt covers
const HAY_SALT_HEAT = 0.2;          // how much of its heat salted damp hay still gives off
const HAY_SALT_KEEP = 3;            // extra baskets the trader wants on hand once the hay is salted
const HAY_SALT_BACK = 2;            // baskets the meat may not touch in spring and summer, kept for the hay
const HAY_DRY = 2;                  // dry days a swath needs before it is stacked (a hot day counts two)
const HAY_SOAK = 0.25, HAY_SCATTER = 0.5; // share of a lying swath leached by a rain day, scattered by a storm
const HAY_RUSH = 0.6;               // chance, on an evening before rain, that the herders see it coming and fork in the half-made hay
const HAY_HEAT = 0.25;             // daily chance a heating stack catches, times the share of it put up damp
const HAY_WARM = 3, HAY_CURE = 14;  // days before damp hay starts to heat; days until it has cooled and is safe
const HAY_MUST = 0.1;               // share of the damp hay that goes musty while it heats, even when it does not catch
const HAY_SWATHS = 12;              // no more swaths lying out than can be turned and carried
const haySwaths = (H) => { let v = 0; for (const s of H.w) v += s.v; return v; };
const HAY_WORK = 4;                 // hours to mow a tile
const HAY_REACH = 8;                // how far from the pen they mow
const HAY_DAYS = 100;               // winter days of fodder the stack is filled for, a head
const HAY_YEARS = 4, HAY_FIND = 0.04; // years of goats before it is thought of; daily chance on a dry summer day
const HAY_RAIN = 0.002, HAY_STORM = 0.01; // share of the stack spoiled on a rain day, torn off in a storm
export const hayWant = (w) => (w.hay && w.goats ? w.goats.herd.length * HAY_DAYS : 0);
function hayStackSite(w) {
  const G = w.goats, x0 = G.pen.x - 2, y0 = G.pen.y - 2, x1 = G.pen.x + PEN_W + 1, y1 = G.pen.y + PEN_H + 1;
  let best = null, bd = 1e9;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (x !== x0 && x !== x1 && y !== y0 && y !== y1) continue; // the ring two tiles out, clear of the thorn and the rack
    if (!inMap(x, y) || tile(w, x, y) !== T.GRASS || isStool(w, idx(x, y)) || (w.wear && w.wear[idx(x, y)] >= PATH_AT)) continue;
    const dd = d2(x + 0.5, y + 0.5, w.fire.x + 0.5, w.fire.y + 0.5) + hash(x, y, w.seed + 61) * 4;
    if (dd < bd) { bd = dd; best = { x, y }; }
  }
  return best;
}
function learnHay(w, c) {
  const G = w.goats, wx = w.wx ? w.wx.k : 'clear';
  if (c.season !== 1 || (wx !== 'clear' && wx !== 'heat') || G.herd.length < 4 || !w.learned || w.learned.goats == null ||
    w.t - w.learned.goats < HAY_YEARS * TICKS_PER_YEAR || rnd(w) >= HAY_FIND) return;
  const h = aliveId(w, G.hid), who = h && ageY(w, h) >= 14 ? h : elder(w);
  if (!who) return;
  const s = hayStackSite(w);
  if (s) setTile(w, idx(s.x, s.y), T.BUILD);
  w.hay = { s, h: 0, n: 0, y: 0, f: 0, yf: 0, g: 0, m: [], e: -1, nm: who.name, at: w.t, tf: 0, tt: 0, ...HAY_FRESH() };
  w.techs.push('hay');
  const fed = Math.round(G.herd.length * GOAT_FODDER * DAYS_PER_SEASON);
  milestone(w, `${who.name} stands at the edge of the grazing with the goats spread out across it. The grass there is up to the knee and going to seed, far more than ${G.herd.length} goats can eat in a summer, ` +
    `and all last winter the same goats ate grain out of the stores, near ${thou(Math.round(fed / 10) * 10)} of it. ${Cap(pron(who))} goes back for a sickle, cuts an armful, spreads it in the sun and turns it with a stick until it rustles, and ${G.herd.length > 1 ? 'the goats' : 'the goat'} push in to eat it off the ground. ` +
    `From now on, on dry summer days, the grass by the pen is mown and stacked on a bed of brushwood ${s ? 'beside the pen' : 'in a corner of the pen'}, and in winter the goats eat off the stack first. ${w.name} learns to make hay.`);
}
// on a winter day the herd eats off the stack: returns how many goats it fed
function hayEat(w, n) {
  const H = w.hay, eat = Math.min(n, Math.floor(H.h));
  if (eat <= 0) return 0;
  H.h = Math.round((H.h - eat) * 10) / 10; H.f += eat; H.yf += eat;
  H.g = Math.round((H.g + eat * GOAT_FODDER) * 10) / 10;
  if (H.h < 1 && H.e < 0) {
    H.e = clock(w.t).day;
    const left = DAYS_PER_YEAR - 1 - clock(w.t).doy;
    log(w, left > 2 ? `The haystack by the pen is down to the last forkful, ${plural(left, 'day', 'days')} short of spring. The goats go back on the grain.` : 'The last of the hay goes to the goats just as the winter ends.', left > 20 ? 'bad' : 'info');
  }
  return eat;
}
function hayDay(w, c) {
  if (!w.hay) { learnHay(w, c); return; }
  const H = w.hay, wx = w.wx ? w.wx.k : 'clear';
  if (c.doy === 0) { H.y = 0; H.yf = 0; H.m = []; H.mt = []; H.m2 = []; H.ay = 0; H.ys = 0; H.yb = 0; H.ty = 0; H.sy = 0; } // spring: the meadow grows back
  if (!H.af && c.season === 1 && H.nb === c.day - 1) learnAfter(w, H, wx);
  if (c.doy === DAYS_PER_SEASON * 3) H.e = -1; // first day of winter: the stack is opened
  if (H.h > 0 && (wx === 'rain' || wx === 'storm')) {
    const lost = H.h * (wx === 'storm' ? HAY_STORM : HAY_RAIN);
    H.h = Math.max(0, Math.round((H.h - lost) * 10) / 10);
  }
  if (H.w.length) swathDay(w, H, wx, c);
  if (H.wt > 0) stackHeat(w, H, c);
  if (c.doy === DAYS_PER_SEASON * 2 && H.y > 0) { // the last of the summer: how the stack stands going into autumn
    const want = hayWant(w), share = want ? H.h / want : 1;
    if (share < 0.95) log(w, `The summer is over and the haystack stands ${share >= 0.5 ? 'more than half' : 'less than half'} as high as it should. The goats will be on the grain again before spring.`, 'info');
    else if (!H.tt) { H.tt = 1; log(w, `The haystack by the pen is finished and thatched over with rushes: hay for every goat through the winter.`, 'good'); }
  }
}
// the swaths lying out: dried by the sun, leached by rain, scattered by a storm; made hay goes onto the stack
function swathDay(w, H, wx, c) {
  const wet = wx === 'rain' || wx === 'storm' || wx === 'snow';
  let lost = 0;
  for (let k = H.w.length - 1; k >= 0; k--) {
    const s = H.w[k];
    if (wet) {
      const l = Math.round(s.v * (wx === 'storm' ? HAY_SCATTER : HAY_SOAK) * 10) / 10;
      s.v = Math.round((s.v - l) * 10) / 10; lost += l; s.d = 0; s.s++;
    } else if (wx === 'clear' || wx === 'heat') s.d += (wx === 'heat' ? 2 : 1) + (s.t ? TURN_DRY : 0); // turned over, the wet underside gets the sun too
    s.t = 0;
    if (s.d >= HAY_DRY && s.v >= 1) { H.h = Math.round((H.h + s.v) * 10) / 10; H.w.splice(k, 1); }
    else if (s.v < 3 || c.season === 3) { lost += s.v; H.w.splice(k, 1); } // black and rotten, or still lying out when winter comes
  }
  if (lost <= 0) return;
  lost = Math.round(lost * 10) / 10;
  H.ws = Math.round((H.ws + lost) * 10) / 10; H.ys = Math.round((H.ys + lost) * 10) / 10;
  const tk = c.year * 4 + c.season;
  if (wet && H.st !== tk && lost >= 10) { // told once a season
    H.st = tk;
    log(w, wx === 'storm' ? `The storm lifts the drying swaths off the grazing and strews them over the island: hay for ${plural(Math.round(lost), 'goat-day', 'goat-days')} is gone.`
      : `Rain falls on the mown grass lying out in the swath. It goes dark and limp, and the goodness washes out of it: hay for ${plural(Math.round(lost), 'goat-day', 'goat-days')} is lost.`, 'bad');
  }
}
// the evening before rain: the half-made hay is forked onto the stack rather than left out to soak
function hayRush(w, c) {
  const H = w.hay, L = w.lore, nx = w.wx.nx;
  if (!nx || w.wx.k === 'rain' || w.wx.k === 'storm') return;
  const called = L.on === c.day + 1;
  if (!called && !((nx === 'rain' || nx === 'storm') && rnd(w) < HAY_RUSH)) return;
  let v = 0;
  for (let k = H.w.length - 1; k >= 0; k--) {
    const s = H.w[k];
    if (s.d < 1) continue; // cut today: too green and heavy to stack, it would only rot in there
    v += s.v; H.w.splice(k, 1);
  }
  if (v < 1) return;
  v = Math.round(v * 10) / 10;
  H.h = Math.round((H.h + v) * 10) / 10; H.wt = Math.round((H.wt + v) * 10) / 10; H.hd = 0; H.ru++;
  const who = aliveId(w, w.goats.hid) || elder(w), nm = who ? who.name : 'The herder';
  const why = called ? `${L.rd} has called a storm for the morning` : `${nm} smells rain on the wind`;
  const was = H.sl, salted = haySalt(w, H, v);
  if (H.ru === 1) milestone(w, `${Cap(why)}, and the hay lying out by the pen is only half made. Rather than leave it to the wet, every spare hand forks it onto the stack by firelight, still soft and green at the bottom. ` +
    `${who ? `${nm} pushes an arm deep into the stack and shakes ${poss(who)} head` : 'Somebody pushes an arm deep into the stack'}: "Hay stacked damp sweats. Watch it."`);
  else if (salted && !was) {
    const t = traderOf(w) || elder(w), tn = t ? t.name : 'Somebody';
    milestone(w, `${Cap(why)}, and once more the hay by the pen goes up onto the stack half made. This time ${tn} comes up from the jetty with a basket of salt on ${t ? poss(t) : 'one'} hip and strews a fistful over every forkful. ` +
      `When the stack burnt, the far-isle traders only laughed: over there, ${t ? `${pron(t)} says` : 'they say'}, damp hay always goes up salted, and the salt drinks the wet out of it before the middle can heat. From now on, when hay goes onto the stack damp, salt goes on with it.`);
  } else log(w, `${Cap(why)}: hay for ${plural(Math.round(v), 'goat-day', 'goat-days')} is forked onto the stack half made${salted ? (salted >= v ? ', with salt strewn between the layers' : `, and the salt runs out after ${plural(Math.round(salted), 'goat-day', 'goat-days')} of it`) : H.sl ? ', but there is no salt left to strew on it' : ''}.`, 'info');
}
// damp hay going onto the stack is salted, once a stack has burnt and there is salt from the boats: returns goat-days salted
function haySalt(w, H, v) {
  const L = w.land;
  if (!L || L.s <= 0 || (!H.sl && (!H.fn || L.s < 1))) return 0;
  if (!H.sl) { const t = traderOf(w) || elder(w); H.sl = w.t; H.sk = t ? t.name : null; }
  const use = Math.round(Math.min(L.s, v / HAY_SALT_PER) * 1000) / 1000;
  const cov = Math.min(v, Math.round(use * HAY_SALT_PER * 10) / 10);
  L.s = Math.max(0, Math.round((L.s - use) * 1000) / 1000);
  H.sw = Math.round((H.sw + cov) * 10) / 10; H.sn = Math.round((H.sn + cov) * 10) / 10;
  H.sb = Math.round((H.sb + use) * 1000) / 1000; H.sy = Math.round((H.sy + use) * 1000) / 1000;
  return cov;
}
// a stack put up damp heats from the inside: most of them cool down again, a few catch in the night
function stackHeat(w, H, c) {
  if (H.h < 1) { H.wt = 0; H.sw = 0; H.hd = 0; return; }
  H.wt = Math.min(H.wt, H.h); H.sw = Math.min(H.sw, H.wt); H.hd++;
  const hot = H.wt - H.sw + H.sw * HAY_SALT_HEAT; // salted damp hay hardly heats
  if (H.hd >= HAY_WARM && rnd(w) < HAY_HEAT * (hot / H.h)) {
    const burn = Math.round(H.h * (0.6 + 0.4 * rnd(w)) * 10) / 10, left = Math.round((H.h - burn) * 10) / 10;
    H.h = left < 1 ? 0 : left; H.fn++; H.fb = Math.round((H.fb + burn) * 10) / 10; H.yb = Math.round((H.yb + burn) * 10) / 10;
    H.ft = w.t; H.wt = 0; H.sw = 0; H.hd = 0; H.tt = 0;
    const sum = `hay for ${plural(Math.round(burn), 'goat-day', 'goat-days')} is ash${H.h ? ' and only the bottom of the stack is saved' : ''}`;
    if (H.fn === 1) milestone(w, `In the middle of the night the goats start bleating and butting at the wattle. The haystack is glowing from the inside like a banked hearth, and as the herders drag it apart the air gets in and it goes up with a roar. ` +
      `By morning ${sum}. The damp hay forked on in a hurry heated in the middle until it caught. ${c.season < 2 ? 'There is still summer left to mow again.' : 'There is no grass left to mow before the winter.'}`);
    else log(w, `The haystack by the pen catches in the night where the damp hay was heating: ${sum}.`, 'bad');
    return;
  }
  const salty = H.sw * 2 >= H.wt; // most of the damp hay went up salted
  if (H.hd === HAY_WARM) log(w, salty ? 'A little steam lifts off the haystack in the cool of the morning, but an arm pushed into the salted middle comes out only warm.'
    : 'Steam curls off the haystack in the cool of the morning, and it is warm to the touch: the damp hay in the middle is heating.', 'info');
  if (H.hd >= HAY_CURE) {
    const must = Math.round((H.wt - H.sw + H.sw * HAY_SALT_HEAT) * HAY_MUST * 10) / 10;
    H.h = Math.max(0, Math.round((H.h - must) * 10) / 10); H.wt = 0; H.sw = 0; H.hd = 0;
    if (salty) H.sc++;
    log(w, salty ? (H.sc === 1 ? `The salted haystack by the pen has cooled and never caught. Cut into, the middle is green-brown and smells sweet, and the goats push in to lick the salt off it. ${H.sk || 'The trader'} was right.`
      : 'The salted haystack by the pen has cooled without catching. The goats lick the salt off the middle.')
      : 'The haystack by the pen has cooled. Cut into, the middle is brown and musty, but the goats will eat it.', salty && H.sc === 1 ? 'good' : 'info');
  }
}
// a dry summer day: mow a tile of grass near the pen, while the stack is short of the winter's want
function hayTask(w, p, c) {
  const H = w.hay;
  if (!H || c.season !== 1 || c.hour < 8 || c.hour > 16 || p.haul) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx !== 'clear' && wx !== 'heat') return null; // cut grass left lying in the wet only rots
  if (H.h >= hayWant(w) || H.w.length >= HAY_SWATHS) return null;
  let out = 0;
  for (const q of w.people) if (q.task && q.task.k === 'hay') out++;
  if (H.h + haySwaths(H) + out * HAY_TILE >= hayWant(w) || out >= 2 + Math.floor(w.people.length / 20)) return null;
  const G = w.goats, m = penMid(G), mx = Math.floor(m.x), my = Math.floor(m.y);
  let best = null, bd = 1e9;
  for (let y = my - HAY_REACH; y <= my + HAY_REACH; y++) for (let x = mx - HAY_REACH; x <= mx + HAY_REACH; x++) {
    if (!inMap(x, y) || w.tiles[idx(x, y)] !== T.GRASS) continue;
    const i = idx(x, y);
    if ((w.wear && w.wear[i] >= PATH_AT) || H.m.includes(i) || w.res['hy' + i] != null) continue;
    const dd = d2(x, y, mx, my) + hash(x, y, w.seed + 62) * 6;
    if (dd < bd) { bd = dd; best = { x, y, i }; }
  }
  if (best) return { k: 'hay', key: 'hy' + best.i, x: best.x, y: best.y, h: HAY_WORK };
  if (!H.af) { H.nb = c.day; return null; } // the meadow in reach is all cut and the stack is still short
  const i = afterTile(w, H, mx, my);
  return i < 0 ? null : { k: 'hay', key: 'hy' + i, x: i % MAP, y: (i - (i % MAP)) / MAP, h: HAY_WORK, a: 1 };
}
// a first-cut tile grown back far enough for the second cut, nearest the pen (-1 if none)
function afterTile(w, H, mx, my) {
  let best = -1, bd = 1e9;
  for (let k = 0; k < H.m.length; k++) {
    const i = H.m[k];
    if (w.t - H.mt[k] < AFTER_TICKS || H.m2.includes(i) || w.tiles[i] !== T.GRASS || w.res['hy' + i] != null || (w.wear && w.wear[i] >= PATH_AT)) continue;
    const x = i % MAP, y = (i - x) / MAP, dd = d2(x, y, mx, my);
    if (dd < bd) { bd = dd; best = i; }
  }
  return best;
}
function afterReady(w, H) {
  let n = 0;
  for (let k = 0; k < H.m.length; k++) if (w.t - H.mt[k] >= AFTER_TICKS && w.tiles[H.m[k]] === T.GRASS) n++;
  return n;
}
function learnAfter(w, H, wx) {
  if ((wx !== 'clear' && wx !== 'heat') || afterReady(w, H) < AFTER_SEEN || rnd(w) >= AFTER_FIND) return;
  const h = aliveId(w, w.goats && w.goats.hid), who = h && ageY(w, h) >= 14 ? h : elder(w);
  if (!who) return;
  H.af = w.t; H.ak = who.name;
  const short = Math.max(0, Math.round((hayWant(w) - H.h - haySwaths(H)) / 10) * 10);
  milestone(w, `The sickles have been over every patch of grass within reach of the pen, and the stack is still ${short ? `short by hay for ${thou(short)} goat-days` : 'short'}. ` +
    `${who.name} walks out over the first ground mown this summer and finds it green again and up past the ankle, thinner than before but sweet. "It has grown a second time while we were looking the other way." ` +
    `From now on, a month after a patch is mown, the sickles go back over it for the aftermath: half the hay of the first cut, but it is hay the goats would not otherwise have.`);
}
function hayDone(w, p, t, pop) {
  const H = w.hay, i = idx(t.x, t.y);
  if (!H || w.tiles[i] !== T.GRASS) return;
  if (t.a) { // the aftermath: the regrown grass cut a second time
    if (!H.m.includes(i) || H.m2.includes(i)) return;
    const v = HAY_TILE * AFTER_SHARE;
    H.m2.push(i);
    H.w.push({ i, v, d: 0, s: 0, t: 0 }); H.n += v; H.y += v; H.an += v; H.ay += v;
    pop('+hay', 'food');
    if (H.an === v) log(w, `${p.name} swings the sickle through the regrown grass by the pen. The second cut lies thinner in the swath than the first, finer and greener.`, 'good');
    return;
  }
  if (H.m.includes(i)) return;
  H.m.push(i); H.mt.push(w.t);
  H.w.push({ i, v: HAY_TILE, d: 0, s: 0, t: 0 }); H.n += HAY_TILE; H.y += HAY_TILE; // left lying in the swath to make
  pop('+hay', 'food');
  if (H.n === HAY_TILE * 10 && !H.tf) { H.tf = 1; log(w, `The first haystack stands beside the pen, as tall as ${p.name}, sweet-smelling and humming with flies.`, 'good'); }
}
// ---------- turning the hay ----------
// On dry summer days the children (TURN_AGE-13) are sent out with forked hazel sticks to the swaths lying by the pen.
// They toss each row over so the wet underside gets the sun, and a swath turned that day dries a day faster: most
// turned hay is on the stack after one good day instead of two, so less of it is lying out when the rain comes.
// One child to a swath; about two in three of the idle children go on a given day, the rest play.
const TURN_AGE = 7;          // youngest sent out with a fork
const TURN_DRY = 1;          // extra dry days a turned swath gets from a dry day
const TURN_WORK = 2;         // hours to work along both rows of one tile
const TURN_FROM = 9, TURN_TO = 17; // once the dew is off, until the hay is gathered up in the evening
function turnTask(w, p, c) {
  const H = w.hay;
  if (c.season !== 1 || c.hour < TURN_FROM || c.hour >= TURN_TO) return null;
  const wx = w.wx.k;
  if (wx !== 'clear' && wx !== 'heat') return null; // turned onto wet ground it only soaks up more
  let best = null, bd = 1e9;
  for (const s of H.w) {
    if (s.t || w.res['ht' + s.i] != null) continue;
    const x = s.i % MAP, y = (s.i - x) / MAP, dd = d2(x + 0.5, y + 0.5, p.x, p.y);
    if (dd < bd) { bd = dd; best = { x, y, i: s.i }; }
  }
  if (!best || !lineOfLand(w, p.x, p.y, best.x + 0.5, best.y + 0.5)) return null;
  return { k: 'turn', key: 'ht' + best.i, x: best.x, y: best.y, h: TURN_WORK };
}
function turnDone(w, p, t, pop) {
  const H = w.hay, s = H && H.w.find((o) => o.i === t.y * MAP + t.x);
  if (!s || s.t) return;
  s.t = 1; H.tn++; H.ty++;
  pop('turned', 'muted');
  if (!H.tk) {
    H.tk = p.name;
    const by = aliveId(w, w.goats && w.goats.hid), who = by && by.id !== p.id ? by.name : 'the herder';
    milestone(w, `The hay by the pen lies in long rows, sun-dried on top and still green and clammy underneath. ${Cap(who)} cuts a forked hazel stick, hands it to ${p.name}, ${Math.floor(ageY(w, p))}, and shows how to slide it under the row and toss it over so the wet side faces the sky. ` +
      `By noon there are children all along the swaths, flinging hay at each other as much as turning it, and the rows they turned are dry enough to stack by the next evening. From now on the children turn the hay on every dry summer day.`);
  }
}
export const hayTurners = (w) => {
  let n = 0;
  for (const q of w.people) if (q.task && q.task.k === 'turn') n++;
  return n;
};
export const hayNow = (w) => {
  const H = w.hay;
  if (!H) return null;
  let mowing = 0;
  for (const q of w.people) if (q.task && q.task.k === 'hay' && q.x === q.px && q.y === q.py) mowing++;
  return { h: Math.floor(H.h), want: hayWant(w), y: H.y, f: H.f, g: Math.round(H.g), mowing, out: H.e >= 0 };
};
export const hayFire = (w) => !!(w.hay && w.hay.ft >= 0 && w.t - w.hay.ft < 7); // the stack burns through the small hours
export const hayHeating = (w) => !!(w.hay && w.hay.wt > 0 && w.hay.hd >= HAY_WARM);
// ---------- cheese ----------
// w.cheese { r rack tile or null, p milk in the pails, c rounds on the rack, n made ever, y this year, e eaten ever,
// ye this year, d bitter days it was eaten, f last day it was eaten, nm who saw it, mk who pressed the first, at tick, told }.
// The rack stands against the pen wall nearest the village (not the gate, muck heap or fold side);
// with no room it goes in a corner of the pen.
function rackSite(w) {
  const G = w.goats, m = penMid(G);
  const dx = m.x - (w.fire.x + 0.5), dy = m.y - (w.fire.y + 0.5);
  const gate = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'w' : 'e') : dy > 0 ? 'n' : 's';
  const heap = Math.abs(dx) <= Math.abs(dy) ? 'e' : 's';
  const cand = [];
  for (let k = 0; k < PEN_W; k++) { cand.push(['n', G.pen.x + k, G.pen.y - 1]); cand.push(['s', G.pen.x + k, G.pen.y + PEN_H]); }
  for (let k = 0; k < PEN_H; k++) { cand.push(['w', G.pen.x - 1, G.pen.y + k]); cand.push(['e', G.pen.x + PEN_W, G.pen.y + k]); }
  let best = null, bd = 1e9;
  for (const [s, x, y] of cand) {
    if (s === gate || s === heap || !inMap(x, y)) continue;
    const t = tile(w, x, y), i = idx(x, y);
    if ((t !== T.GRASS && t !== T.FOREST) || isStool(w, i)) continue;
    const dd = d2(x + 0.5, y + 0.5, w.fire.x + 0.5, w.fire.y + 0.5);
    if (dd < bd) { bd = dd; best = { x, y }; }
  }
  return best;
}
function learnCheese(w, c, grown) {
  const G = w.goats, wx = w.wx ? w.wx.k : 'clear';
  if (c.season !== 1 || (wx !== 'clear' && wx !== 'heat') || grown < 4 || !w.learned || w.learned.goats == null ||
    w.t - w.learned.goats < CHEESE_YEARS * TICKS_PER_YEAR || rnd(w) >= CHEESE_FIND) return;
  const h = aliveId(w, G.hid), old = elder(w), who = h || old;
  if (!who) return;
  const mk = ageY(w, who) >= 14 ? who : old;
  const r = rackSite(w);
  if (r) { const i = idx(r.x, r.y); logsIn(w, w.wood[i]); w.wood[i] = 0; setTile(w, i, T.BUILD); }
  w.cheese = { r, p: 0, c: 0, n: 0, y: 0, e: 0, ye: 0, d: 0, f: -1, nm: who.name, mk: mk ? mk.name : who.name, at: w.t, told: 0 };
  w.techs.push('cheese');
  const M = mk && mk !== who ? mk.name : Cap(pron(who));
  milestone(w, `${who.name} takes the morning milk out to the grazing in a bag sewn from the stomach of a kid killed last autumn, and leaves it hanging on a thorn in the sun. By noon it has gone to soft white curd in thin green whey. ` +
    `${M} tastes it and does not spit it out. The curd is tipped into a wicker basket with a flat stone on top, the whey runs out through the weave, and in a few days there is a firm pale round with a rind on it. A rack of hazel rods goes up ${r ? 'against the pen wall' : 'in a corner of the pen'}, out of the rain, to dry the rounds. Half the summer milk goes to the press now, to be eaten when the frost comes. ${w.name} learns to make cheese.`);
}
// ---------- the spring ----------
// w.spring { x, y spring tile, l level (0..SPRING_FULL), dry 0/1, px, py pool in the woods (null until first needed),
//   nd carries needed today, c carried today, o out now, sh share of yesterday's water that never came (0..1),
//   n carries ever, f times it failed, k days of this dry spell, dd dry days ever, th thirsty days ever, d died of thirst,
//   yd, yt, yc dry days, thirsty days and carries this year, at first failed, nm who found the pool, tk thirst told this spell }
const thirst = (w) => (w.spring ? w.spring.sh : 0);
const springDry = (w) => !!(w.spring && w.spring.dry);
function springSite(w) {
  const { x: fx, y: fy } = w.fire;
  for (const any of [false, true]) {
    let best = null, bd = 1e9;
    for (let y = fy - 7; y <= fy + 7; y++) for (let x = fx - 7; x <= fx + 7; x++) {
      if (!inMap(x, y)) continue;
      const tt = tile(w, x, y), dd = d2(x, y, fx, fy);
      if (dd < 6 || dd > 49 || (tt !== T.GRASS && !(any && tt === T.FOREST)) || isStool(w, idx(x, y)) || (!any && nearBuild(w, x, y, 1))) continue;
      const sc = dd + hash(x, y, w.seed + 13) * 3;
      if (sc < bd) { bd = sc; best = { x, y }; }
    }
    if (best) return best;
  }
  return null;
}
function poolSite(w) {
  const { x: fx, y: fy } = w.fire, R = 18;
  let best = null, bd = 1e9;
  for (let y = fy - R; y <= fy + R; y++) for (let x = fx - R; x <= fx + R; x++) {
    if (!inMap(x, y) || x < 1 || y < 1 || x >= MAP - 1 || y >= MAP - 1) continue;
    const tt = tile(w, x, y), dd = d2(x, y, fx, fy);
    if (dd < 64 || dd > R * R || (tt !== T.FOREST && tt !== T.GRASS) || isStool(w, idx(x, y)) || nearBuild(w, x, y, 1)) continue;
    const sc = Math.abs(dd - 121) + (tt === T.FOREST ? 0 : 60) + hash(x, y, w.seed + 17) * 20; // about 11 tiles out, under the trees
    if (sc >= bd || !lineOfLand(w, fx + 0.5, fy + 0.5, x + 0.5, y + 0.5)) continue;
    bd = sc; best = { x, y };
  }
  return best;
}
function placeSpring(w) {
  const s = springSite(w);
  if (!s) return;
  const i = idx(s.x, s.y);
  logsIn(w, w.wood[i]); w.wood[i] = 0; setTile(w, i, T.BUILD);
  w.spring = { x: s.x, y: s.y, l: SPRING_FULL, dry: 0, px: null, py: null, nd: 0, c: 0, o: 0, sh: 0, n: 0, f: 0, k: 0, dd: 0, th: 0, d: 0, yd: 0, yt: 0, yc: 0, at: null, nm: null, tk: 0 };
}
const carryFor = (w) => (w.techs.includes('pottery') ? SPRING_JAR : SPRING_SKIN);
function springDay(w, c, wx) {
  if (!w.spring) { placeSpring(w); return; }
  const S = w.spring, pop = w.people.length;
  // yesterday's reckoning: how much of the water the village needed came up from the pool
  if (S.dry && S.nd) {
    S.sh = S.c >= S.nd ? 0 : Math.round(((S.nd - S.c) / S.nd) * 100) / 100;
    if (S.sh > 0) {
      S.th++; S.yt++;
      if (!S.tk && S.sh >= 0.25) {
        S.tk = 1;
        log(w, S.th === 1
          ? `Not enough water came up from the pool yesterday. The babies cry with dry mouths, the old lie still in the doorways, and the goats stand bleating at the empty trough.`
          : `Too few carries came up from the pool again. Cups are rationed, and the small and the old go thirsty.`, 'bad');
      }
    }
  } else S.sh = 0;
  // the spring fills with the rain and falls in the sun, faster with more mouths and in a dry year
  let g = wx === 'clear' ? (c.season === 1 ? SPRING_SUN : SPRING_CLEAR) : 0;
  for (const [k, v] of SPRING_GAIN) if (k === wx) g = v;
  if (c.season < 2) g -= Math.min(SPRING_DRAW_MAX, Math.floor(pop / SPRING_DRAW)) + (w.harvest < 0.8 ? -SPRING_DRYYEAR : 0);
  const floor = -wellDeep(w) * WELL_RING, was = S.l;
  S.l = Math.max(floor, Math.min(SPRING_FULL, S.l + g));
  if (!S.dry && S.l <= floor) springFails(w, c, wx);
  else if (!S.dry && floor < 0 && S.l < 0 && was >= 0 && w.well.bl++ < 3) log(w, `The spring has sunk below its old stones, but the well under it still holds water. The ${w.techs.includes('pottery') ? 'jars go' : 'skins go'} down on a rope, and nobody has to walk to the woods.`, 'good');
  else if (S.dry && S.l >= floor + SPRING_BACK) {
    S.dry = 0;
    log(w, `${floor < 0 ? 'Water rises in the well again' : 'Water wells up between the stones of the spring again'} after ${plural(S.k, 'dry day', 'dry days')}. The skins and jars are hung up${S.yt ? '. Nobody has to go thirsty now' : ''}.`, 'good');
    S.k = 0; S.tk = 0;
  } else if (!S.dry && S.l <= SPRING_BACK && S.l - g > SPRING_BACK && c.season === 1) log(w, 'The spring by the village runs low. The water comes up muddy and slow.', 'info');
  S.c = 0; S.o = 0;
  if (S.dry) { S.k++; S.dd++; S.yd++; S.nd = S.px != null ? Math.ceil((pop - aleWater(w, S, pop)) / carryFor(w)) : 0; }
  else S.nd = 0;
}
function springFails(w, c, wx) {
  const S = w.spring;
  S.dry = 1; S.f++; S.k = 0;
  if (S.px == null) {
    const p = poolSite(w);
    if (p) { const i = idx(p.x, p.y); logsIn(w, w.wood[i]); w.wood[i] = 0; setTile(w, i, T.BUILD); S.px = p.x; S.py = p.y; }
  }
  if (S.f === 1) {
    const old = elder(w), who = old ? old.name : 'The eldest';
    S.at = w.t; S.nm = old ? old.name : null;
    if (!w.techs.includes('drought')) w.techs.push('drought');
    milestone(w, `In the grey of the morning the first one down to the spring with a skin comes back with it empty. Between the stones there is only a skin of cracked mud, and the cress on the bank has gone brown. ${wx === 'heat' ? 'The sun has beaten down for days, and n' : 'N'}obody on ${w.name} has seen it fail before. ` +
      (S.px != null ? `${who} remembers a deep pool in the woods where the deer go to drink, a long walk under the trees, and by noon a line of islanders is going out to it with skins and ${w.techs.includes('pottery') ? 'jars' : 'gourds'} and coming back bent under the weight. Until the rain comes, every cup on ${w.name} is carried in from the woods.` : `Nobody knows where else to find water.`));
  } else if (wellDeep(w)) log(w, `The bucket comes up from the bottom of the well with a scrape of mud in it. Even the well under the spring is dry, ${WELL_DEPTHS[wellDeep(w)]}, and the long walks to the pool in the woods begin again.`, 'bad');
  else log(w, `The spring has failed again. The skins and ${w.techs.includes('pottery') ? 'jars' : 'gourds'} come down from the rafters, and the long walks to the pool in the woods begin.`, 'bad');
}
function waterTask(w, p, c) {
  const S = w.spring;
  if (!S || !S.dry || S.px == null || c.hour > SPRING_LATE || S.c + S.o >= S.nd) return null;
  S.o++;
  return { k: 'water', x: S.px, y: S.py, h: 1 };
}
function waterDone(w, p, t, pop) {
  const S = w.spring;
  if (!S || !t.b) return;
  t.b = 2; S.c++; S.n++; S.yc++;
  pop('water', 'muted');
  if (S.n === 1) log(w, `${p.name} sets the first ${w.techs.includes('pottery') ? 'jar' : 'skin'} of pool water down by the dry spring, and the children crowd round it with their cups.`, 'good');
  else if (S.n === 500 || S.n === 2000 || S.n === 10000) log(w, `${S.n} loads of water have been carried in from the pool in the woods.`, 'info');
}
// ---------- the well ----------
// Once the spring has failed and come back, the islanders dig it down: a shaft under the old spring stones, lined
// ring by ring with stones from the beach. Each ring lets the level fall WELL_RING further before the bottom is mud,
// so a dry summer drains it later; but more mouths draw it faster, and the deepest well can still go dry.
// w.well { d rings lined, h hours into the ring now being dug, yr year the last ring was finished, nm who cut the
//   first sod, at when, n spells dug ever, c cave-ins, hit times the diggers struck water in a dry spell, sp sweep up (0/1),
//   bl times the level has sunk below the old spring stones (told the first 3) }
export const WELL_RING = 40;  // spring level points per ring (the spring holds SPRING_FULL above the old stones)
export const WELL_MAX = 4;    // the bedrock: no deeper than this
const WELL_WORK = 24;         // digger-hours for the first ring; each deeper ring takes WELL_DEEPER more
const WELL_DEEPER = 8;
const WELL_SPELL = 4;         // hours in one spell in the shaft
const WELL_LOW = 40;          // they dig only while the water is within this of the bottom (or gone): a ring is dug when it was needed
const WELL_CAVE = 0.025;     // chance per spell that a side gives way on the digger (more in rain)
const WELL_HURT = 8;          // days laid up after a cave-in
const WELL_SWEEP = 2;         // rings before the water is too far down to dip: a sweep pole goes up beside it
export const WELL_DEPTHS = ['', 'knee deep', 'waist deep', 'deeper than the tallest islander', 'twice the height of the tallest islander', 'three times the height of the tallest islander'];
export const wellDeep = (w) => (w.well ? w.well.d : 0);
export const wellWork = (d) => WELL_WORK + WELL_DEEPER * d;
const wellOn = (w, c) => {
  const W = w.well, S = w.spring;
  return !!(W && S && W.d < WELL_MAX && W.yr !== c.year && c.season < 3 && (S.dry || S.l < WELL_LOW - W.d * WELL_RING || (W.h > 0 && S.l < WELL_LOW - (W.d - 1) * WELL_RING)));
};
// the eldest says to dig, the first summer the spring runs low after it has once failed
function wellDay(w, c) {
  const S = w.spring;
  if (w.well || !S || S.f < 1 || S.dry || c.season > 1 || S.l >= WELL_LOW) return;
  const old = elder(w);
  w.well = { d: 0, h: 0, yr: -1, nm: old ? old.name : null, at: w.t, n: 0, c: 0, hit: 0, sp: 0, bl: 0 };
  log(w, `The spring is falling again. ${old ? old.name : 'The eldest'} stands over it with a digging stick and says the water does not come from the stones, it comes up from under them, and will be there still when the cress goes brown. While it is low, the spring is to be dug down.`, 'info');
}
// a spell in the shaft, two grown hands at a time (one digs, one hauls up the spoil), by day
function wellTask(w, p, c) {
  if (c.hour < 7 || c.hour > 15 || !wellOn(w, c)) return null;
  const a = ageY(w, p);
  if (a < 16 || a > 50) return null;
  const key = w.res.wl0 == null ? 'wl0' : w.res.wl1 == null ? 'wl1' : null;
  if (!key) return null;
  const S = w.spring;
  const side = key === 'wl1' && tile(w, S.x + 1, S.y) === T.GRASS ? 1 : 0; // the hauler at the lip
  return { k: 'well', key, x: S.x + side, y: S.y, h: WELL_SPELL };
}
function wellDone(w, p, t, pop) {
  const W = w.well, S = w.spring, c = clock(w.t);
  if (!W || !S || !wellOn(w, c)) return;
  W.n++;
  if (t.key === 'wl0' && rnd(w) < WELL_CAVE * (w.wx && (w.wx.k === 'rain' || w.wx.k === 'storm') ? 3 : 1)) { // the side gives way
    W.c++;
    p.hurt = Math.max(p.hurt || 0, w.t + WELL_HURT * TICKS_PER_DAY);
    W.h = Math.max(0, W.h - WELL_SPELL * 2);
    log(w, W.c === 1
      ? `A side of the shaft at the spring slumps in on ${p.name} with a wet sigh, up to ${poss(p)} chest. ${Cap(pron(p))} is dug out with bare hands, grey with clay and bruised all down one side. Stones go in to hold the wall before anyone goes down again.`
      : `Part of the well side gives way under ${p.name}. ${Cap(pron(p))} is hauled out by the arms, bruised, and the fallen clay must be lifted out again.`, 'bad');
    pop('cave-in', 'bad');
    return;
  }
  W.h += WELL_SPELL;
  pop('digging', 'wood');
  if (W.h < wellWork(W.d)) return;
  W.h = 0; W.d++; W.yr = c.year;
  const ids = [w.res.wl0, w.res.wl1].filter((id) => id != null);
  if (!ids.includes(p.id)) ids.push(p.id);
  for (const id of ids) deed(w, aliveId(w, id), 'e');
  const wet = S.dry; // dug down through the mud in a dry spell: water seeps in at the new bottom
  if (wet) { S.dry = 0; S.l = -(W.d - 1) * WELL_RING; S.k = 0; S.tk = 0; W.hit++; }
  if (W.d >= WELL_SWEEP && !W.sp) W.sp = 1;
  const deep = WELL_DEPTHS[W.d];
  if (W.d === 1) {
    if (!w.techs.includes('well')) w.techs.push('well');
    milestone(w, `${p.name} climbs out of the hole under the spring stones and hands the last basket of clay up to the light. ` +
      `${wet ? 'At the bottom, in the cracked mud, dark water is already seeping in round the digging stick. ' : 'At the bottom the clay is wet and cold, and the water fills it slowly from below. '}` +
      `The sides are lined with round stones carried up from the beach, one ring laid on the next, and the shaft is ${deep} below the old spring. When the summer draws the spring down now, there is water under it still. ${w.name} has a well.`);
  } else log(w, `The well under the spring is dug down another ring and lined with beach stones; it is ${deep} now.` +
    (wet ? ' The diggers strike water at the bottom, and the skins go down on a rope instead of out to the woods.' : '') +
    (W.d === WELL_SWEEP ? ' The water is too far down to dip a jar by hand, so a long pole is set on a forked post beside it, a stone tied on one end and a bucket on the other.' : '') +
    (W.d === WELL_MAX ? ' Under the last ring the digging stick hits rock. It will go no deeper.' : ''), 'good');
}
// half of each day's milk goes into the pails, as far as they hold; returns what was kept back
function cheeseMilk(w, milk) {
  const C = w.cheese, k = Math.max(0, Math.min(CHEESE_PAIL - C.p, Math.round(milk * CHEESE_SHARE * 10) / 10));
  C.p = Math.round((C.p + k) * 10) / 10;
  return k;
}
const dayNo = (w) => Math.floor(w.t / TICKS_PER_DAY);
function cheeseFed(w) { return !!(w.cheese && w.cheese.f === dayNo(w)); }
// on a bitter winter day, or with the woodpile bare, rounds come down off the rack for the small children and the old
function cheeseDay(w, c, grown) {
  if (!w.cheese) { learnCheese(w, c, grown); return; }
  const C = w.cheese, wx = w.wx ? w.wx.k : 'clear';
  if (!(w.stats.cold || (wx === 'cold' && c.season === 3)) || C.c <= 0) return;
  let frail = 0;
  for (const p of w.people) { const a = ageY(w, p); if (!p.dead && (a < 6 || a > 55)) frail++; }
  if (!frail) return;
  const eat = Math.min(C.c, Math.ceil(frail / CHEESE_FRAIL));
  C.c -= eat; C.e += eat; C.ye += eat; C.d++; C.f = dayNo(w);
  if (!C.told) {
    C.told = 1;
    milestone(w, `The frost bites hard and the smoke hangs low over the roofs. ${plural(eat, 'round comes', 'rounds come')} down off the rack by the goat pen and ${eat === 1 ? 'is' : 'are'} cut into wedges by the fire, one for each of the little ones and the old. The summer milk has kept, and it keeps them going. ${plural(C.c, 'round is', 'rounds are')} left on the rack.`);
  } else if (!C.c) log(w, 'The last round of cheese comes down off the rack by the goat pen.', 'info');
}
function cheeseTask(w) {
  const C = w.cheese;
  if (!C || !w.goats || C.p < CHEESE_MILK || C.c >= CHEESE_RACK || w.res.zc != null) return null;
  C.p = Math.round((C.p - CHEESE_MILK) * 10) / 10; // the pail is poured into the pot; spilt if the work is broken off
  const at = C.r || w.goats.pen;
  return { k: 'cheese', key: 'zc', x: at.x, y: at.y, h: CHEESE_WORK };
}
function cheeseDone(w, p, pop) {
  const C = w.cheese;
  if (!C || C.c >= CHEESE_RACK) return;
  C.c++; C.n++; C.y++;
  pop('cheese', 'muted');
  if (C.n === 1) log(w, `${p.name} turns the first round of cheese out of the basket and sets it on the rack to dry.`, 'good');
  else if (C.c === CHEESE_RACK) log(w, `The cheese rack by the goat pen is full: ${CHEESE_RACK} rounds drying on the rods. The rest of the milk is drunk.`, 'good');
  else if (C.n === 100 || C.n === 500 || C.n === 2000) log(w, `${C.n} rounds of cheese have been pressed by the goat pen.`, 'good');
}
// ---------- the loom ----------
// One bitter winter, with the goats long settled, the eldest pulls tufts of moulted hair off the pen wattle and
// twists them into a thread between finger and thumb. From then on: each spring, once the kids are born, the
// herder combs out the winter coats (hair); through the year the children and the old spin it on drop spindles
// in idle moments (yarn); and one weaver sets up an upright loom against the wall of their house, its warp held
// taut by hanging weights, and weaves on winter days and wet days. A blanket on every bed keeps a house warm on
// less wood, and keeps the cold off the small and the old. Blankets wear through over the years.
// w.loom { id weaver, nm, k weavers so far, at tick, by who found it, h hair, y yarn, wv sittings on the web now,
//   b blankets in use, n woven ever, yb this year, wo worn out ever, cv cover (0..1, blankets per bed, set daily) }
const LOOM_YEARS = 3;        // years after the goats came before anyone thinks of the hair on the wattle
const LOOM_HERD = 8;         // goats in the pen before there is enough hair to bother with
const LOOM_FIND = 0.06;      // daily chance on a bitter winter day
const COMB_DAY = 50;         // the spring moult: combed out a few days after the kidding
const HAIR_GOAT = 1.5;       // hair combed from each grown goat
const HAIR_MAX = 80;
const SPIN_HAND = 0.04;      // yarn spun a day by each child (7-13) and each of the old (55+)
const YARN_MAX = 24;         // balls of yarn put by before the spindles are set aside
const BLANKET_YARN = 3;      // yarn in one blanket
const BLANKET_WORK = 3;      // four-hour sittings at the loom for one blanket
const BLANKET_HOUSE = 2;     // blankets a lived-in house needs before every bed has one
const BLANKET_WEAR = 0.15;   // chance each year that a blanket is worn through
const BLANKET_WARM = 0.15;   // winter firewood saved at full cover, on top of the hides
const BLANKET_GUARD = 0.35;  // at full cover the cold reaches the frail this much less
const LOOM_OLD = 70;
export const spinning = (w) => !!(w.loom && w.loom.h > 0 && w.loom.y < YARN_MAX);
export const loomCover = (w) => (w.loom ? w.loom.cv || 0 : 0);
const livedIn = (w) => { let n = 0; for (const b of w.buildings) if (isHouse(b) && b.progress >= 1 && w.people.some((p) => p.home === b.id)) n++; return n; };
// where the loom leans: against the weaver's house, on whichever side is open (right, left, then in front)
export function loomAt(w) {
  const L = w.loom, p = L && aliveId(w, L.id);
  const b = p && p.home != null && w.buildings.find((o) => o.id === p.home);
  if (!b || b.progress < 1) return null;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1]]) {
    const x = b.x + dx, y = b.y + dy, t = inMap(x, y) ? tile(w, x, y) : T.WATER;
    if (t !== T.BUILD && t !== T.WATER) return { x, y, b: b.id, s: dx };
  }
  return { x: b.x, y: b.y + 1, b: b.id, s: 0 };
}
// the weaver: a grown child or housemate of the last one first, then whoever with a roof of their own is nearest 40;
// never the healer, the goatherd, the potter or the keeper of the horn
function pickWeaver(w, old) {
  let best = null, bs = 1e9;
  const busy = [w.heal && w.heal.id, w.goats && w.goats.hid, w.horn && w.horn.hid, w.pot && w.pot.id];
  for (const p of w.people) {
    const a = ageY(w, p);
    if (p.dead || p === old || a < 16 || a >= LOOM_OLD - 5 || p.sick || p.home == null || busy.includes(p.id)) continue;
    const tier = old && (p.mother === old.id || p.father === old.id) ? 0 : old && old.home != null && p.home === old.home ? 1 : 2;
    const sc = tier * 100 + Math.abs(a - 40) - tradeEdge(w, TRADES[1], p);
    if (sc < bs) { bs = sc; best = p; }
  }
  return best;
}
function learnLoom(w, c, wx) {
  const G = w.goats;
  if (c.season !== 3 || (wx !== 'cold' && wx !== 'snow') || !G || G.herd.length < LOOM_HERD || !w.learned || w.learned.goats == null ||
    w.t - w.learned.goats < LOOM_YEARS * TICKS_PER_YEAR || rnd(w) >= LOOM_FIND) return;
  const old = elder(w), wv = pickWeaver(w, null);
  if (!old || !wv) return;
  const hair = Math.min(HAIR_MAX, Math.round(G.herd.length * HAIR_GOAT));
  w.loom = { id: wv.id, nm: wv.name, k: 1, at: w.t, by: old.name, h: hair, y: 0, wv: 0, b: 0, n: 0, yb: 0, wo: 0, cv: 0 };
  w.techs.push('loom');
  const O = Cap(pron(old)), W = wv === old ? Cap(pron(wv)) : wv.name;
  milestone(w, `The frost has the island by the throat and the children cry with the cold at night. ${old.name} walks round the goat pen and pulls the tufts of moulted hair off the wattle, a whole fistful of it, and sits by the fire twisting it between finger and thumb into a thread. ${O} hangs a stone off the end and sets it spinning, and the thread draws itself out long and even. ` +
    `${W} lashes two poles against the wall of ${poss(wv)} house with a beam across the top, hangs the threads from it in a row and ties ${w.pot ? 'clay weights from the kiln' : 'pebbles with holes worn through them'} on the ends to pull them straight. Thread goes over and under, and a hand's breadth of rough grey cloth grows on the frame. ${w.name} learns to spin and weave.`);
}
function loomDay(w, c, wx) {
  if (w.loom === null) { learnLoom(w, c, wx); return; }
  const L = w.loom, G = w.goats;
  if (c.doy === 0) {
    L.yb = 0;
    let worn = 0;
    if (w.swap) { // worn through on the beds of each house
      for (const b of w.buildings) if (b.gd && b.gd.c) for (let k = b.gd.c; k > 0; k--) if (rnd(w) < BLANKET_WEAR) { b.gd.c--; worn++; }
    } else for (let k = 0; k < L.b; k++) if (rnd(w) < BLANKET_WEAR) worn++;
    L.b -= worn; L.wo += worn;
    if (worn && L.b < livedIn(w) * BLANKET_HOUSE) log(w,`${plural(worn, 'blanket has', 'blankets have')} worn through over the year and gone for rags. ${L.b} still lie on the beds.`, 'info');
  }
  // the spring moult: the herder combs the loose winter coats out of the goats
  if (c.doy === COMB_DAY && G && G.herd.length) {
    let grown = 0;
    for (const g of G.herd) if (w.t - g.b >= TICKS_PER_YEAR) grown++;
    const got = Math.min(HAIR_MAX - L.h, Math.round(grown * HAIR_GOAT));
    if (got > 0) {
      L.h += got;
      const hd = aliveId(w, G.hid);
      log(w, `The goats are moulting. ${hd ? hd.name : 'Someone'} combs the loose winter coats out of the herd with a bone comb: ${Math.max(1, Math.round(got))} ${Math.round(got) <= 1 ? 'handful' : 'handfuls'} of hair for the spindles.`, 'good');
    }
  }
  // spinning, in odd moments: children and the old with a spindle on a thread
  if (L.h > 0 && L.y < YARN_MAX) {
    let n = 0;
    for (const p of w.people) { if (p.dead || p.sick || p.cg) continue; const a = ageY(w, p); if ((a >= 7 && a < 14) || a >= 55) n++; }
    const s = Math.min(L.h, Math.round(n * SPIN_HAND * 100) / 100);
    L.h = Math.round((L.h - s) * 100) / 100; L.y = Math.round((L.y + s) * 100) / 100;
  }
  if (w.swap) { // only the blankets on a house's own beds keep it warm; the weaver's spares wait to be fetched
    let beds = 0, n = 0;
    for (const b of livedHouses(w)) { n++; if (b.gd) beds += Math.min(BLANKET_HOUSE, b.gd.c); }
    L.cv = Math.round(Math.min(1, beds / Math.max(1, n * BLANKET_HOUSE)) * 100) / 100;
  } else L.cv = Math.round(Math.min(1, L.b / Math.max(1, livedIn(w) * BLANKET_HOUSE)) * 100) / 100;
  // a new weaver when the old one dies, grows too stiff, or takes on other work
  const cur = aliveId(w, L.id);
  const busy = cur && ((w.heal && w.heal.id === cur.id) || (w.goats && w.goats.hid === cur.id) || (w.horn && w.horn.hid === cur.id) || (w.pot && w.pot.id === cur.id));
  if (cur && !busy && ageY(w, cur) < LOOM_OLD && cur.home != null) return;
  const next = pickWeaver(w, cur || (L.id != null ? { id: L.id, home: null } : null));
  if (!next) { if (!cur) L.id = null; return; }
  const before = L.nm;
  L.id = next.id; L.nm = next.name; L.k++; L.wv = 0;
  if (cur && busy) log(w, `${cur.name} has no time for the loom now. ${next.name} carries the poles and the weights over to ${next.sex === 'f' ? 'her' : 'his'} own wall.`, 'info');
  else if (cur) log(w, `${cur.name}'s eyes are too dim for the threads. ${next.name} takes the loom.`, 'info');
  else log(w, `With ${before} gone, the half-woven web is cut down and ${next.name} sets the loom up again against ${next.sex === 'f' ? 'her' : 'his'} own wall.`, 'info');
}
// the weaver at the loom: on winter days and wet days, in daylight, while there is yarn and beds without a blanket
function loomTask(w, p, c) {
  const L = w.loom;
  if (!L || L.id !== p.id || c.hour < 8 || c.hour > 14 || w.res.lw != null) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (c.season !== 3 && wx !== 'rain' && wx !== 'fog' && wx !== 'storm' && wx !== 'cold') return null;
  if (!L.wv && (L.y < BLANKET_YARN || L.b >= livedIn(w) * BLANKET_HOUSE + 2)) return null;
  const at = loomAt(w);
  return at ? { k: 'weave', key: 'lw', x: at.x, y: at.y, h: 4 } : null;
}
function loomDone(w, p, pop) {
  const L = w.loom;
  if (!L || L.id !== p.id) return;
  if (!L.wv) { if (L.y < BLANKET_YARN) return; L.y = Math.round((L.y - BLANKET_YARN) * 100) / 100; }
  L.wv++;
  practise(w, p, 'loom', SKILL_GAIN.weave, true);
  if (L.wv < BLANKET_WORK - (skillOf(p, 'loom') >= LOOM_QUICK ? 1 : 0)) { pop('weaving', 'muted'); return; }
  L.wv = 0; L.b++; L.n++; L.yb++;
  const hb = w.swap && houseOf(w, p);
  if (hb) goodsOf(hb).c++; // on the weaver's own beds, or on the pile by the loom until a house comes for it
  pop('a blanket', 'muted');
  if (L.n === 1) milestone(w, `${p.name} cuts the first blanket down off the loom: goat hair, grey and brown, rough as a dog's back and as warm. It goes on the bed where the youngest sleep. Nobody on ${w.name} has slept under cloth before.`);
  else if (L.n === 50 || L.n === 200 || L.n === 1000) log(w, `${L.n} blankets have come off the loom.`, 'good');
}
// ---------- ale and the harvest home ----------
// Once the stores run deep, a jar of grain left open in the wet sprouts. The potter (or the eldest) dries it by the
// fire, cracks it on a flat stone and steeps it in hot water, and a few days later it froths: ale. From then on one
// brewer keeps a wooden vat against the wall of their house and mashes a sack of spare grain whenever the jugs run
// low (never while the stores are thin). Ale is poured at midsummer and at the harvest home, the night after the last
// sheaf is in, when the whole village sits up late round the hearth: couples pair off, and a feud in the village may
// come to blows over the jug, or a new one start. When the spring fails, small ale stands in for some of the water
// carried in from the pool. In the summer heat a little of it sours every day.
// w.ale { id brewer, nm, k brewers so far, at tick found, by who found it, a jugs in store, v day the vat is ready (0 empty),
//   n brews ever, g grain brewed ever, yg this year, yd jugs drunk this year, d drunk ever, s soured ever,
//   hh harvest homes kept, hd day of this year's harvest home, hy year of the last, wa jugs drunk for water, ws dry spell told }
const ALE_RICH = 300;        // grain in store per islander before anyone has grain to spare for brewing
const ALE_FIND = 0.08;       // daily chance on a wet day after the harvest
const BREW_GRAIN = 120;      // grain mashed in one brew
const ALE_BREW = 20;         // jugs of ale it makes
const ALE_DAYS = 4;          // days in the vat before it is ready
const ALE_KEEP = 250;        // grain per islander kept back: below this the brewer does not brew
const ALE_PER = 1.5;         // jugs kept on hand per islander (plus ALE_BASE)
const ALE_BASE = 12;
const ALE_SOUR = 0.005;     // share of the jugs that turn sour each summer day
const ALE_POUR = 20;         // hour the jugs come out at the harvest home
export const ALE_LATE = 23;  // nobody goes to bed before this on the night of the harvest home
const ALE_CUP = 0.6;         // jugs poured per islander at the harvest home
const ALE_FEST = 0.4;        // and at midsummer, with the feast
const ALE_SMALL = 0.5;       // islanders a day who drink small ale instead of pool water when the spring fails
const ALE_PAIR = 0.15;       // chance a single woman is paired off at the harvest home
const ALE_ROW = 0.5;         // chance a running feud flares up over the jug
const ALE_BLOWS = 0.6;       // and that it comes to blows (half that with the peace cup)
const ALE_FEUD = 0.12;       // chance a new feud starts at the harvest home, when one could
const ALE_OLD = 70;
const aleCap = (w) => ALE_BASE + Math.round(w.people.length * ALE_PER);
export const aleNight = (w, c) => !!(w.ale && w.ale.hd === c.day && c.hour >= ALE_POUR && c.hour < ALE_LATE);
export const brewing = (w) => !!(w.ale && w.ale.v);
// the vat: against the brewer's house wall, on an open side, never where the loom stands
export function aleAt(w) {
  const L = w.ale, p = L && aliveId(w, L.id);
  const b = p && p.home != null && w.buildings.find((o) => o.id === p.home);
  if (!b || b.progress < 1) return null;
  const lm = w.loom ? loomAt(w) : null;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) {
    const x = b.x + dx, y = b.y + dy, t = inMap(x, y) ? tile(w, x, y) : T.WATER;
    if (t !== T.BUILD && t !== T.WATER && !(lm && lm.x === x && lm.y === y)) return { x, y, b: b.id, s: dx };
  }
  return null;
}
// the brewer: a grown child or housemate of the last one first, then whoever with a roof of their own is nearest 35;
// never the healer, the goatherd, the potter, the weaver or the keeper of the horn
function pickBrewer(w, old) {
  let best = null, bs = 1e9;
  const busy = [w.heal && w.heal.id, w.goats && w.goats.hid, w.horn && w.horn.hid, w.pot && w.pot.id, w.loom && w.loom.id];
  for (const p of w.people) {
    const a = ageY(w, p);
    if (p.dead || p === old || a < 18 || a >= ALE_OLD - 5 || p.sick || p.home == null || busy.includes(p.id)) continue;
    const tier = old && (p.mother === old.id || p.father === old.id) ? 0 : old && old.home != null && p.home === old.home ? 1 : 2;
    const sc = tier * 100 + Math.abs(a - 35) + (p.sex === 'f' ? 0 : 4) - tradeEdge(w, TRADES[2], p);
    if (sc < bs) { bs = sc; best = p; }
  }
  return best;
}
function learnAle(w, c, wx) {
  const pop = w.people.length;
  if (c.season < 1 || c.season > 2 || (wx !== 'rain' && wx !== 'storm') || !w.pot || pop < 10 || w.food < pop * ALE_RICH ||
    !w.stats.yh || w.fields.some(growing) || rnd(w) >= ALE_FIND) return;
  const po = aliveId(w, w.pot.id), old = po || elder(w), br = pickBrewer(w, null);
  if (!old || !br) return;
  w.ale = { id: br.id, nm: br.name, k: 1, at: w.t, by: old.name, a: 0, v: 0, n: 0, g: 0, yg: 0, yd: 0, d: 0, s: 0, hh: 0, hd: null, hy: c.year, wa: 0, ws: 0 };
  w.techs.push('ale');
  const B = br === old ? Cap(pron(br)) : br.name;
  milestone(w, `The rain has got in under the lid of a jar of the new grain, and when ${old.name} tips it out the seed has sprouted, a pale beard on every grain. ${Cap(pron(old))} cannot bear to throw it to the goats, so ${pron(old)} dries it on a hide by the fire, cracks it on a flat stone and steeps it in a pot of hot water. It turns sweet as honey. ` +
    `Three days later the pot is frothing and sour-smelling, and the first cup of it goes round the hearth to a great deal of coughing and laughing. ${B} hollows out a log for a vat and sets it against the wall of ${poss(br)} house. ${w.name} learns to brew ale.`);
}
function aleDay(w, c, wx) {
  if (w.ale === null) { learnAle(w, c, wx); return; }
  const L = w.ale;
  if (L.v && dayNo(w) >= L.v) { // the vat has worked: into the jugs
    L.v = 0; L.a += L.vj || ALE_BREW; L.vj = 0;
    if (L.n === 1) log(w, `${L.nm}'s vat has stopped frothing. The ale is ladled out into ${plural(ALE_BREW, 'jug', 'jugs')} and stoppered with clay. It will keep until the harvest is in.`, 'good');
  }
  if (c.season === 1 && L.a > 0) { // the summer heat sours it a little every day
    const s = Math.round(L.a * ALE_SOUR * (1 - skillOf(aliveId(w, L.id), 'ale') / 200) * 100) / 100; // a good brewer's ale keeps
    L.a = Math.round((L.a - s) * 100) / 100; L.s = Math.round((L.s + s) * 100) / 100;
  }
  // the day after the last sheaf is in: the harvest home, if there is ale for it
  if (L.hy !== c.year && c.season >= 1 && c.season <= 2 && w.stats.yh > 0 && L.a >= 1 && wx !== 'storm' && !w.fields.some(growing) &&
    !(w.fest && w.fest.on === c.day) && !(w.tale && w.tale.on === c.day)) { L.hd = c.day; L.hy = c.year; }
  // a new brewer when the old one dies, grows too old, or takes on other work
  const cur = aliveId(w, L.id);
  const busy = cur && ((w.heal && w.heal.id === cur.id) || (w.goats && w.goats.hid === cur.id) || (w.horn && w.horn.hid === cur.id) || (w.pot && w.pot.id === cur.id) || (w.loom && w.loom.id === cur.id));
  if (cur && !busy && ageY(w, cur) < ALE_OLD && cur.home != null) return;
  const next = pickBrewer(w, cur || (L.id != null ? { id: L.id, home: null } : null));
  if (!next) { if (!cur) L.id = null; return; }
  const before = L.nm;
  L.id = next.id; L.nm = next.name; L.k++;
  if (cur && busy) log(w, `${cur.name} has no time for brewing now. ${next.name} rolls the ale vat over to ${poss(next)} own wall.`, 'info');
  else if (cur) log(w, `${cur.name} is too old to lift the mash. ${next.name} takes over the ale vat.`, 'info');
  else log(w, `With ${before} gone, ${next.name} scrubs out the ale vat and sets it against ${poss(next)} own wall.`, 'info');
}
// jugs poured at a gathering, if there are any: a share per islander
function alePoured(w, pop, share) {
  const L = w.ale;
  if (!L || L.a < 1) return 0;
  const n = Math.min(Math.floor(L.a), Math.ceil(pop * share));
  L.a = Math.round((L.a - n) * 100) / 100; L.yd += n; L.d += n;
  return n;
}
// the spring has failed: the children and the old drink small ale, and that many fewer cups come in from the pool
function aleWater(w, S, pop) {
  const L = w.ale;
  if (!L || L.a < 1) return 0;
  const n = Math.min(Math.floor(L.a), Math.ceil(pop * ALE_SMALL));
  L.a = Math.round((L.a - n) * 100) / 100; L.yd += n; L.d += n; L.wa += n;
  if (L.ws !== S.f) {
    L.ws = S.f;
    log(w, `With the spring dry, the ale jugs come down from the rafters. The small children are given small ale with their bread, and ${plural(n, 'cup', 'cups')} a day fewer have to be carried in from the pool.`, 'good');
  }
  return n;
}
function harvestHome(w, c, fx) {
  const L = w.ale, pop = w.people.length;
  const n = alePoured(w, pop, ALE_CUP);
  if (!n) return;
  L.hh++;
  const pairs = [];
  for (const f of w.people) {
    if (f.dead || f.sex !== 'f' || f.partner != null || ageY(w, f) < 17 || rnd(w) >= ALE_PAIR) continue;
    const m = mate(w, f);
    if (!m) continue;
    f.partner = m.id; m.partner = f.id; f.wants = true;
    pairs.push(`${f.name} and ${m.name}`);
  }
  if (fx) fx.push({ x: w.fire.x + 0.5, y: w.fire.y - 1, text: 'harvest home', color: 'food' });
  const wed = pairs.length === 1 ? ` By the end of the night ${pairs[0]} are sitting under one cloak.` : pairs.length > 1 ? ` By the end of the night ${plural(pairs.length, 'couple is', 'couples are')} paired off: ${pairs.slice(0, 3).join(', ')}${pairs.length > 3 ? ' and more' : ''}.` : '';
  if (L.hh === 1) {
    const by = aliveId(w, L.id);
    milestone(w, `The last sheaf on ${w.name} is cut and carried in, and ${by ? by.name : 'the brewer'} twists a handful of its straw into a little figure with arms and hangs it over the hearth. That night nobody goes to bed. ${plural(n, 'jug', 'jugs')} of ale go round the fire, the old sing songs nobody has sung since they left the far shore, and the children fall asleep where they sit.${wed} From now on the end of the harvest is kept with ale: ${w.name} has a harvest home.`);
  } else log(w, `Harvest home: the last sheaf is in and a new straw figure hangs over the hearth. ${plural(n, 'jug', 'jugs')} of ale go round, and the singing goes on until nearly midnight.${wed}`, pairs.length ? 'love' : 'good');
  // a jug too many: a feud flares up, or a new one begins
  const C = quarrelOf(w);
  if (C) {
    const a = aliveId(w, C.ai), b = aliveId(w, C.bi);
    if (a && b && rnd(w) < ALE_ROW) quarrelSpat(w, c, C, a, b, fx, true);
  } else {
    const homes = quarrelHomes(w, c);
    if (homes && rnd(w) < ALE_FEUD) quarrelBegin(w, c, homes, fx, true);
  }
}
// the brewer at the vat: in daylight, while the jugs are low and the stores can spare a sack
function brewTask(w, p, c) {
  const L = w.ale;
  if (!L || L.id !== p.id || L.v || c.hour < 8 || c.hour > 14 || w.res.ab != null) return null;
  if (L.a + ALE_BREW > aleCap(w) + (landBuilt(w) ? LAND_JUGS : 0) || w.food < w.people.length * ALE_KEEP * spellKeep(w) + BREW_GRAIN) return null;
  const at = aleAt(w);
  return at ? { k: 'brew', key: 'ab', x: at.x, y: at.y, h: 3 } : null;
}
function brewDone(w, p, pop) {
  const L = w.ale;
  if (!L || L.id !== p.id || L.v || w.food < BREW_GRAIN) return;
  w.food = Math.round((w.food - BREW_GRAIN) * 100) / 100; gl(w, 'a', BREW_GRAIN);
  L.v = dayNo(w) + ALE_DAYS; L.n++; L.g += BREW_GRAIN; L.yg += BREW_GRAIN;
  L.vj = ALE_BREW + Math.floor(skillOf(p, 'ale') / ALE_SKILL_JUGS); // jugs this brew will fill
  practise(w, p, 'ale', SKILL_GAIN.brew, true);
  pop('mashing', 'muted');
  if (L.n === 1) log(w, `${p.name} heats stones in the fire and drops them hissing into the vat, stirring a sack of sprouted grain into the water with a paddle. A sweet steam hangs round ${poss(p)} doorway all afternoon.`, 'info');
  else if (L.n === 50 || L.n === 200 || L.n === 1000) log(w, `${L.n} brews have been mashed in the ale vat.`, 'info');
}
// ---------- trades: skill, apprentices and the houses known by them ----------
// The potter, the weaver and the brewer each work from their own house: the loom and the vat lean on its walls, and
// the potter keeps a lean-to shed there for shaping, with the kiln built beside it (moved when the trade goes to a
// new house). Skill (p.sk { pot, loom, ale }, 0..100) grows with every jar, sitting and brew, slower near the top: a
// practised potter cracks fewer jars, a practised weaver gets a blanket off the loom in fewer sittings, a practised
// brewer gets more jugs from a sack and lets fewer go sour. Each trade keeps one apprentice (T.ap), a child of 8 or more
// from the master's own house, own children first: while the master is at the work the apprentice stands beside them
// and learns at half pace. When the master gives it up, the apprentice who is old enough comes first, skill and all.
// A trade that passes to the apprentice or a child stays in the family (T.gn masters in the line), and the house it
// is worked from is known by it (b.tr { pot, loom, ale }: the line's count while it was worked there).
// T.hm id and T.hn name of the master last seen (to notice a change of hands); p.skb { pot, ... } who taught them.
export const TRADES = [
  { k: 'pot', of: (w) => w.pot, who: 'potter', house: 'potters', at: 'the kiln' },
  { k: 'loom', of: (w) => w.loom, who: 'weaver', house: 'weavers', at: 'the loom' },
  { k: 'ale', of: (w) => w.ale, who: 'brewer', house: 'brewers', at: 'the vat' },
];
const TRADE_WORK = { shape: 'pot', fire: 'pot', weave: 'loom', brew: 'ale' }; // the master's tasks, by trade
const SKILL_GAIN = { shape: 0.8, fire: 1, weave: 1, brew: 3 }; // skill a master gains from each
const APP_AGE = 8;           // youngest an apprentice can be
const APP_PICK = 20;         // the oldest who is taken on as one
const APP_TOP = 45;          // an apprentice still waiting at this age gives up on the trade
const APP_SHARE = 0.6;     // an apprentice gains this share of the master's gain for each two hours beside them
const POT_CRACK_SKILL = 0.7; // a master potter cracks this much fewer jars in the fire
const LOOM_QUICK = 60;       // at this skill a blanket takes one sitting fewer
const ALE_SKILL_JUGS = 10;   // a jug more from each brew for every 10 skill
export const skillOf = (p, k) => (p && p.sk && p.sk[k]) || 0;
export const skillWord = (s) => (s < 15 ? 'new to it' : s < 40 ? 'still learning' : s < 70 ? 'practised' : s < 90 ? 'skilled' : 'a master');
const SKILL_MARKS = [
  [50, { pot: (p) => `${p.name}'s coils have grown even and thin-walled, and fewer of ${poss(p)} jars crack in the fire now.`,
    loom: (p) => `${p.name}'s hands fly over the threads now. A blanket comes off the loom a whole sitting sooner than it did.`,
    ale: (p) => `${p.name} can tell by the smell of the mash when the vat is ready. More jugs come out of every sack than before.` }],
  [85, { pot: (p) => `People come to watch ${p.name} at the wheel of coils. Hardly a jar of ${poss(p)} cracks in the kiln any more.`,
    loom: (p) => `${p.name}'s cloth is so close and even that the far-isle folk at midsummer finger it and ask who made it.`,
    ale: (p) => `${p.name}'s ale is talked of round every hearth: clear, strong, and it keeps through the summer.` }],
];
function practise(w, p, k, g, master) {
  if (master && w.swap) { const b = houseOf(w, p); if (b && b.gp >= PANTRY_KEEP) g *= PANTRY_LEARN; } // grain put by: whole days for the work
  const s = skillOf(p, k), n = Math.min(100, Math.round((s + g * (1 - s / 110)) * 100) / 100);
  (p.sk || (p.sk = {}))[k] = n;
  if (!master) return;
  for (const [m, t] of SKILL_MARKS) if (s < m && n >= m) log(w, t[k](p), 'good');
}
// (the potter, weaver and brewer of TRADES, written out: asked for every villager many times an hour)
const tradeBusy = (w, p) => { const id = p.id; return !!((w.pot && w.pot.id === id) || (w.loom && w.loom.id === id) || (w.ale && w.ale.id === id) ||
  (w.heal && w.heal.id === id) || (w.goats && w.goats.hid === id) || (w.horn && w.horn.hid === id)); };
const apOf = (w, p) => TRADES.find((T) => { const o = T.of(w); return o && o.ap === p.id; });
// score bonus in the pickers: the apprentice first, then whoever has the most skill
const tradeEdge = (w, T, p) => { const o = T.of(w); return (o && o.ap === p.id ? 300 : 0) + skillOf(p, T.k); };
const houseOf = (w, p) => { if (!p || p.home == null) return null; const b = bldById(w).get(p.home); return b && b.progress >= 1 ? b : undefined; };
// what a house is known as: the trade it holds now, or one it held for two masters or more
export function houseTrade(w, b) {
  if (!b || !b.tr) return null;
  for (const T of TRADES) {
    const o = T.of(w), m = o && aliveId(w, o.id);
    if (m && m.home === b.id && b.tr[T.k]) return { T, now: true, n: b.tr[T.k] };
  }
  for (const T of TRADES) if (b.tr[T.k] >= 2) return { T, now: false, n: b.tr[T.k] };
  return null;
}
// the potter's shed: against the potter's house wall, on a side the loom and the vat leave open
export function potShed(w) {
  const P = w.pot, p = P && aliveId(w, P.id), b = houseOf(w, p);
  if (!b) return null;
  const lm = w.loom ? loomAt(w) : null, vt = w.ale ? aleAt(w) : null;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = b.x + dx, y = b.y + dy, t = inMap(x, y) ? tile(w, x, y) : T.WATER;
    if (t === T.BUILD || t === T.WATER || (lm && lm.x === x && lm.y === y) || (vt && vt.x === x && vt.y === y)) continue;
    return { x, y, b: b.id, s: dx };
  }
  return null;
}
// a new kiln beside the shed, on open grass within two steps of the house
function moveKiln(w, p, b, sh) {
  const P = w.pot, lm = w.loom ? loomAt(w) : null, vt = w.ale ? aleAt(w) : null;
  let best = null, bs = 1e9;
  for (let y = b.y - 2; y <= b.y + 2; y++) for (let x = b.x - 2; x <= b.x + 2; x++) {
    if (!inMap(x, y + 1) || tile(w, x, y + 1) === T.WATER || tile(w, x, y + 1) === T.BUILD) continue;
    const tt = tile(w, x, y);
    if (tt !== T.GRASS && !(tt === T.FOREST && !isStool(w, idx(x, y)))) continue;
    if ((x === sh.x && y === sh.y) || (lm && lm.x === x && lm.y === y) || (vt && vt.x === x && vt.y === y)) continue;
    if (w.spring && d2(x, y, w.spring.x, w.spring.y) < 4) continue;
    const ds = d2(x, y, sh.x, sh.y);
    const sc = ds + d2(x, y, b.x, b.y) * 0.5 + hash(x, y, w.seed + 97) + (tt === T.FOREST ? 3 : 0); // beside the shed if it can be
    if (sc < bs) { bs = sc; best = { x, y }; }
  }
  if (!best) return false;
  const cb = clayBank(w, best);
  if (!cb) return false;
  if (tile(w, P.kx, P.ky) === T.BUILD && !w.buildings.some((o) => o.x === P.kx && o.y === P.ky)) setTile(w, idx(P.kx, P.ky), T.GRASS);
  const i = idx(best.x, best.y);
  logsIn(w, w.wood[i]); w.wood[i] = 0;
  setTile(w, i, T.BUILD);
  P.kx = best.x; P.ky = best.y; P.cx = cb.x; P.cy = cb.y;
  log(w, `${p.name} knocks down the old kiln and heaps a new dome of turf and clay beside ${poss(p)} own house, with a lean-to against the wall where the wet jars stand to stiffen. The clay goes to the door now, not the door to the clay.`, 'good');
  return true;
}
function pickApprentice(w, m, T) {
  let best = null, bs = 1e9;
  for (const q of w.people) {
    if (q.dead || q === m || q.home !== m.home || tradeBusy(w, q)) continue;
    const a = ageY(w, q), o = apOf(w, q);
    if (a < APP_AGE || a >= APP_PICK || (o && o !== T)) continue;
    const sc = (q.mother === m.id || q.father === m.id ? 0 : 50) - a - skillOf(q, T.k) * 0.5;
    if (sc < bs) { bs = sc; best = q; }
  }
  return best;
}
function tradesDay(w) {
  for (const T of TRADES) {
    const o = T.of(w);
    if (!o) continue;
    const m = aliveId(w, o.id);
    if (o.ap === undefined) o.ap = null;
    if (!m) continue;
    const b = houseOf(w, m);
    if (o.hm !== m.id) { // the trade has changed hands: it stays in the line if it went to the apprentice or a child
      const was = o.hn, ap = o.ap === m.id, kin = o.hm != null && (m.mother === o.hm || m.father === o.hm);
      o.gn = o.hm != null && (ap || kin) ? (o.gn || 1) + 1 : 1;
      const by = m.skb && m.skb[T.k];
      const line = o.gn === 2 ? `The ${T.who}'s trade stays in the family: people have started calling them the ${T.house}.` : o.gn > 2 ? `${m.name} is the ${ORD[o.gn] || `${o.gn}th`} of the ${T.house} in a row.` : '';
      if (o.hm != null && was && by && skillOf(m, T.k) >= 15) log(w, `${m.name} learned the work as a child at ${by}'s elbow, and takes it up where ${was} left off.${line ? ' ' + line : ''}`, 'good');
      else if (o.gn >= 2) log(w, `The ${T.who}'s trade passes from ${was} to ${m.name}. ${line}`, 'good');
      o.hm = m.id; o.hn = m.name;
      if (ap) o.ap = null;
    }
    if (b) { const tr = b.tr || (b.tr = {}); if (tr[T.k] !== (o.gn || 1)) tr[T.k] = o.gn || 1; } // the house the trade is worked from
    const ap = o.ap != null ? aliveId(w, o.ap) : null;
    if (ap && (ageY(w, ap) >= APP_TOP || tradeBusy(w, ap))) o.ap = null; // once taken on, an apprentice stays one after leaving home
    if (o.ap == null || !ap) {
      const n = pickApprentice(w, m, T);
      o.ap = n ? n.id : null;
      if (n) log(w, `${n.name} starts going to ${T.at} with ${m.name}, to learn the ${T.who}'s trade.`, 'info');
    }
    if (T.k === 'pot' && b) { // the kiln goes to the potter's house
      const sh = potShed(w);
      if (sh && Math.max(Math.abs(o.kx - b.x), Math.abs(o.ky - b.y)) > 2 && w.pot.wet === 0) moveKiln(w, m, b, sh);
    }
  }
}
// the apprentice: beside the master while the master is at the work
function learnTask(w, p) {
  const T = apOf(w, p);
  if (!T) return null;
  const o = T.of(w), m = aliveId(w, o.id), t = m && m.task;
  if (!t || TRADE_WORK[t.k] !== T.k || Math.abs(m.x - t.x - 0.5) > 0.3 || Math.abs(m.y - t.y - 0.5) > 0.3) return null;
  return { k: 'learn', x: Math.round((t.x + 0.55) * 100) / 100, y: Math.round((t.y + 0.2) * 100) / 100, h: 2, q: T.k, g: SKILL_GAIN[t.k] };
}
// each trade now: its master's skill and the apprentice's (for the stats panel and the tooltips)
export function craftsNow(w) {
  const out = {};
  for (const T of TRADES) {
    const o = T.of(w), m = o && aliveId(w, o.id), a = o && o.ap != null ? aliveId(w, o.ap) : null;
    if (!m) continue;
    const b = houseOf(w, m), h = houseTrade(w, b);
    out[T.k] = { nm: m.name, sk: Math.floor(skillOf(m, T.k)), word: skillWord(skillOf(m, T.k)), ap: a ? a.name : null, apSk: a ? Math.floor(skillOf(a, T.k)) : 0,
      gen: h && h.T === T ? h.n : 1 };
  }
  return out;
}
function learnDone(w, p, t, pop) {
  const T = apOf(w, p);
  if (!T || T.k !== t.q) return;
  practise(w, p, T.k, (t.g || 1) * APP_SHARE, false);
  const o = T.of(w);
  if (o && o.nm) (p.skb || (p.skb = {}))[T.k] = o.nm; // who taught them
  pop('learning', 'muted');
}
// ---------- trades for everyone: farmer, woodcutter, builder, fisher, hunter, herder ----------
// Beside the three crafts (and the healer, who has the herbs), every grown islander has a main trade. They do its work
// first and fall back to whatever the village needs when there is none; everyone still turns out for the harvest.
// After the night at the stones (or at 14 before there are stones, or on coming over the sea) a young islander takes
// a trade: the one a parent works, or a grown housemate's, or the one the village is short of. Skill in it (p.sk[k],
// 0..100, the same scale as the crafts) grows with every piece of its work, fast when young and slower with age.
// Practised hands (50+) get a job done an hour sooner (a master's two on the longest jobs); a skilled fisher lands
// more, a skilled hunter brings down more and is hurt less. Each spring, if one trade has far too few hands and another
// far too many, the least practised of the crowded trade changes over.
// w.jobs { n trades taken ever, sw changed over ever, d day set up, nm eldest who set it up };
// p.tr trade key, p.ty year taken, p.skb[k] the parent or housemate they followed into it
export const JOBS = {
  farm: { who: 'farmer', many: 'farmers', w: 3, into: 'into the fields', mark: (p) => `${p.name} can tell by the feel of the soil in ${poss(p)} fist when a field is ready to sow. The others wait for ${poss(p)} word in spring.` },
  wood: { who: 'woodcutter', many: 'woodcutters', w: 2, into: 'to the woods with an axe', mark: (p) => `${p.name} drops a tree exactly where ${pron(p)} means it to fall now, and the woodpile grows faster for it.` },
  build: { who: 'builder', many: 'builders', w: 1.5, into: 'to the building', mark: (p) => `${p.name}'s joints sit tight without pegs now. A wall goes up an hour sooner when ${pron(p)} is on it.` },
  fish: { who: 'fisher', many: 'fishers', w: 1.5, into: 'down to the shore', need: (w) => w.techs.includes('fishing'), mark: (p) => `${p.name} reads the water like a face: where the fish lie in the cold, where they rise at dusk. ${Cap(pron(p))} comes home with more than anyone.` },
  hunt: { who: 'hunter', many: 'hunters', w: 1, into: 'out on the trails', need: (w) => w.techs.includes('hunting'), mark: (p) => `${p.name} can follow a trail over bare rock now, and the spear goes where ${pron(p)} looks.` },
  herd: { who: 'herder', many: 'herders', w: 1, into: 'to the goats', need: (w) => !!w.goats, mark: (p) => `The goats come to ${p.name}'s whistle now, and ${pron(p)} can tell a sick one across the pen.` },
};
const JOB_KEYS = Object.keys(JOBS);
export const JOB_OF = { harvest: 'farm', plant: 'farm', clear: 'farm', muck: 'farm', wrack: 'farm', hedge: 'farm', lay: 'farm', crowman: 'farm', rogue: 'farm',
  chop: 'wood', dig: 'wood', split: 'wood', logs: 'wood', shed: 'build', build: 'build', thatch: 'build', fence: 'build', street: 'build', hall: 'build', jetty: 'build', well: 'build', pit: 'build',
  fish: 'fish', paddle: 'fish', seal: 'fish', hunt: 'hunt', haul: 'hunt', pare: 'herd', cheese: 'herd', thorn: 'herd' };
const JOB_QUICK = new Set(['harvest', 'plant', 'clear', 'muck', 'hedge', 'lay','chop', 'split', 'shed', 'dig', 'build', 'thatch', 'fence', 'street', 'hall', 'jetty', 'cheese', 'pare', 'thorn']);
// skill from each piece of the trade's work, at full pace: the fisher casts all day, the hunter goes out a few times a season
const JOB_GAIN = { fish: 0.03, farm: 0.5, wood: 0.4, build: 0.5, hunt: 1.2, herd: 0.6 };
const JOB_WOOD = 1.5;        // the woodcutters keep the pile this far over what the village asks for
const JOB_SKILLED = 50;      // an hour sooner from here
const JOB_MASTER = 90;       // and two on the longest jobs
const JOB_START = 3, JOB_KIN = 8; // skill on the first day: picked up at a parent's elbow, or not
const jobAge = (a) => (a < 25 ? 1.2 : a < 40 ? 1 : a < 55 ? 0.6 : 0.3);
// what an islander is known for: a craft or the herbs first, then their trade
export function tradeOf(w, p) {
  if (!p || p.dead) return null;
  for (const T of TRADES) { const o = T.of(w); if (o && o.id === p.id) return { k: T.k, who: T.who, sk: skillOf(p, T.k), craft: true }; }
  if (w.heal && w.heal.id === p.id) return { k: 'heal', who: p.sex === 'f' ? 'herb-woman' : 'herb-man', sk: null, craft: true };
  if (!p.tr || !JOBS[p.tr]) return null;
  return { k: p.tr, who: JOBS[p.tr].who, sk: skillOf(p, p.tr), craft: false };
}
// the trade they work at: none for a craft master, the healer, a child or the old
function jobOf(w, p) {
  if (!p.tr || tradeBusy(w, p)) return null;
  const a = ageY(w, p);
  return a >= 14 && a < 65 ? p.tr : null;
}
function jobCounts(w) {
  const have = {}, want = {};
  let n = 0, tw = 0;
  for (const k of JOB_KEYS) { have[k] = 0; if (!JOBS[k].need || JOBS[k].need(w)) tw += JOBS[k].w; }
  for (const q of w.people) { const k = jobOf(w, q); if (k) { have[k]++; n++; } }
  for (const k of JOB_KEYS) want[k] = !JOBS[k].need || JOBS[k].need(w) ? (n + 1) * JOBS[k].w / tw : 0;
  return { have, want };
}
function takeTrade(w, p, first) {
  const { have, want } = jobCounts(w), a = ageY(w, p);
  const par = [p.sex === 'f' ? p.mother : p.father, p.sex === 'f' ? p.father : p.mother].map((id) => (id != null ? aliveId(w, id) : null)).filter((q) => q && jobOf(w, q));
  const mates = p.home != null ? w.people.filter((q) => q !== p && q.home === p.home && !par.includes(q) && jobOf(w, q) && ageY(w, q) >= 18) : [];
  const dd = p.dd || {};
  let best = null, bs = -1e9, why = 'short', by = null;
  for (const k of JOB_KEYS) {
    if (!want[k]) continue;
    let s = want[k] - have[k] + rnd(w) * 0.9, wy = 'short', wb = null;
    const pq = par.find((q) => q.tr === k), mq = mates.find((q) => q.tr === k);
    if (pq) { s += 1.2; wy = 'kin'; wb = pq; } else if (mq) { s += 0.6; wy = 'mate'; wb = mq; }
    if (first) { // already grown: the work they are known for
      if ((k === 'fish' && dd.f >= 300) || (k === 'farm' && dd.g >= 3000) || (k === 'build' && dd.h >= 3) || (k === 'hunt' && (dd.w || 0) + (dd.b || 0) + (dd.d || 0) >= 2)) { s += 1.5; wy = 'known'; }
    }
    if (s > bs) { bs = s; best = k; why = wy; by = wb; }
  }
  if (!best) return null;
  p.tr = best; p.ty = clock(w.t).year;
  const sk = first ? Math.min(55, Math.max(JOB_START, (a - 14) * 2.5) + (why === 'known' ? 10 : 0)) : why === 'kin' ? JOB_KIN : JOB_START;
  (p.sk || (p.sk = {}))[best] = Math.max(skillOf(p, best), Math.round(sk * 100) / 100);
  if (by) (p.skb || (p.skb = {}))[best] = by.name;
  w.jobs.n++;
  if (first) return best;
  const J = JOBS[best], par1 = by && (by.id === p.mother || by.id === p.father) ? (by.sex === 'f' ? 'mother' : 'father') : null;
  const text = why === 'kin' ? `${p.name} follows ${poss(p)} ${par1} ${J.into}. From now on ${pron(p)} is a ${J.who}, like ${by.name}.`
    : why === 'mate' ? `${p.name} goes ${J.into} with ${by.name}, who shares ${poss(p)} roof, and takes up the ${J.who}'s work.`
    : p.fi || p.cw ? `${p.name}, who came over the sea, is given a trade: ${w.name} is short of ${J.many}, and ${pron(p)} goes ${J.into}.`
    : `${p.name} is grown now, and ${w.name} is short of ${J.many}. ${Cap(pron(p))} goes ${J.into}.`;
  log(w, text, 'info');
  return best;
}
function jobsDay(w, c) {
  if (!w.jobs) { // the eldest gives every grown islander a trade
    const grown = w.people.filter((q) => !q.dead && ageY(w, q) >= 14);
    if (c.year < 3 || grown.length < 8) return;
    const ld = elder(w);
    w.jobs = { n: 0, sw: 0, d: c.day, nm: ld ? ld.name : null };
    grown.sort((a, b) => a.born - b.born || a.id - b.id);
    for (const q of grown) if (!q.tr && !tradeBusy(w, q)) takeTrade(w, q, true);
    const { have } = jobCounts(w), list = JOB_KEYS.filter((k) => have[k]).map((k) => `${have[k]} ${have[k] === 1 ? JOBS[k].who : JOBS[k].many}`);
    milestone(w, `${ld ? ld.name : 'The eldest'} says that on an island this size nobody can do a little of everything any more, and goes round the fire naming each grown islander for the work they do best: ${andJoin(list.join('; '))}. ` +
      `Each does that first and lends a hand elsewhere when the village needs it; everyone still turns out for the harvest. From now on, a child who comes home from the stones takes up a trade.`);
    return;
  }
  for (const q of w.people) {
    if (q.dead || q.tr || tradeBusy(w, q)) continue; // a craft master or the healer has their trade
    const a = ageY(w, q);
    if (a < 14 || (w.vigil && !q.vg && a < 18 && !q.fi && !q.cw)) continue; // the stones first, unless they came from over the sea
    takeTrade(w, q, false);
  }
  if (c.doy !== 1) return;
  const { have, want } = jobCounts(w); // spring: one change of trade, from the most crowded to the most short
  let lo = null, hi = null;
  for (const k of JOB_KEYS) {
    if (want[k] && (!lo || want[k] - have[k] > want[lo] - have[lo])) lo = k;
    if (!hi || have[k] - want[k] > have[hi] - want[hi]) hi = k;
  }
  if (!lo || !hi || lo === hi || want[lo] - have[lo] < 1.5 || have[hi] - want[hi] < 1.5) return;
  let mv = null;
  for (const q of w.people) if (jobOf(w, q) === hi && (!mv || skillOf(q, hi) < skillOf(mv, hi) || (skillOf(q, hi) === skillOf(mv, hi) && q.id < mv.id))) mv = q;
  if (!mv) return;
  mv.tr = lo; mv.ty = c.year; w.jobs.sw++;
  (mv.sk || (mv.sk = {}))[lo] = Math.max(skillOf(mv, lo), JOB_START);
  log(w, `There are too many ${JOBS[hi].many} and too few ${JOBS[lo].many}. ${mv.name} puts down the ${JOBS[hi].who}'s work and goes ${JOBS[lo].into}.`, 'info');
}
// the trade's own work, before the general list
function jobTask(w, p, c) {
  const k = jobOf(w, p);
  if (!k) return null;
  if (k === 'farm') {
    if (c.season <= 1 && needFields(w)) {
      const s = findFieldSite(w);
      if (s) { const key = 'c' + idx(s.x, s.y); if (w.res[key] == null) return { k: 'clear', key, x: s.x, y: s.y, h: tile(w, s.x, s.y) === T.FOREST ? 9 : 6 }; }
    }
    return muckTask(w, p) || wrackTask(w, p, c) || layTask(w, p, c) || hedgeTask(w, p, c) || scareTask(w, c);
  }
  if (k === 'wood') {
    if (w.wy && w.wy.lg >= SPLIT_LOGS * 2) { const sk = splitTask(w, p); if (sk) return sk; } // logs piling up: to the block first
    if (!woodShort(w, JOB_WOOD)) return w.wy ? splitTask(w, p) : null;
    const bt = nearestTimber(w, p);
    return bt ? (w.land && w.land.x >= AXE_WEAR ? { k: 'chop', key: 't' + bt.i, x: bt.x, y: bt.y, h: 2, ax: 1 } : { k: 'chop', key: 't' + bt.i, x: bt.x, y: bt.y, h: 3 }) : null;
  }
  if (k === 'build') {
    const L = workLists(w), b = nearest(L.raw, p, (o) => o.progress < 1 && w.res['b' + o.id] == null);
    if (b) return { k: 'build', key: 'b' + b.id, x: b.x, y: b.y, h: 4 };
    return shedTask(w, c) || (w.street ? streetTask(w, p, c) : null) || (w.land ? jettyTask(w, p, c) : null) || fenceTask(w, p, c) || thatchTask(w, p, c);
  }
  if (k === 'fish') return canoeTask(w, p, c) || sealTask(w, p, c) || fish(w, p);
  if (k === 'hunt') return hunt(w, p, c) || sealTask(w, p, c);
  if (k === 'herd') return pareTask(w, p) || cheeseTask(w) || (w.hay ? hayTask(w, p, c) : null) || thornTask(w, p, c) || muckTask(w, p);
  return null;
}
// the builders' slack season: every roof is stripped of its old thatch and pegged with new every few years, in two
// sittings, from late summer to the end of autumn. b.th year it was last done, b.tp sittings into the next.
// A roof done in the last two years holds in a storm more often.
const THATCH_YEARS = 3, THATCH_WORK = 2;
export const THATCH_HOLD = 0.5;
export const thatchFresh = (w, b) => b.th != null && clock(w.t).year - b.th <= 1;
function thatchTask(w, p, c) {
  if (c.doy < DAYS_PER_SEASON * 1.5 || c.season > 2 || c.hour < 8 || c.hour > 15) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx !== 'clear' && wx !== 'heat' && wx !== 'cold') return null; // not with the roof open to the rain
  let best = null;
  for (const b of w.buildings) {
    if (b.progress < 1 || b.dmg || (b.th != null && c.year - b.th < THATCH_YEARS) || w.res['rt' + b.id] != null) continue;
    if (!best || (b.th ?? -1) < (best.th ?? -1)) best = b; // the oldest roof first, then the first raised
  }
  return best ? { k: 'thatch', key: 'rt' + best.id, x: best.x, y: best.y, h: 4 } : null;
}
function thatchDone(w, p, t, c, pop) {
  const b = w.buildings.find((o) => 'rt' + o.id === t.key);
  if (!b || b.progress < 1 || b.dmg) return;
  b.tp = (b.tp || 0) + 1;
  if (b.tp < THATCH_WORK) { pop('old thatch off', 'build'); return; }
  b.tp = undefined; b.th = c.year;
  pop('new thatch', 'build');
  if (!w.jobs.th) { w.jobs.th = 1; log(w, `${p.name} pegs the last bundle of new reed on a roof that had gone grey and soft, and throws the old thatch on the muck heap. From now on the builders go round every roof on ${w.name} once in three years, in the dry weeks after midsummer.`, 'good'); }
}
// practised hands: the trade's own work done an hour sooner
function jobHands(w, p, t) {
  if (!t || !p.tr || JOB_OF[t.k] !== p.tr || !JOB_QUICK.has(t.k) || t.h < 3 || tradeBusy(w, p)) return t;
  const s = skillOf(p, p.tr);
  if (s >= JOB_MASTER && t.h >= 5) t.h -= 2;
  else if (s >= JOB_SKILLED) t.h -= 1;
  return t;
}
function jobPractise(w, p, kind) {
  const k = JOB_OF[kind];
  if (!k || p.tr !== k || tradeBusy(w, p)) return;
  const s = skillOf(p, k), g = JOB_GAIN[k] * jobAge(ageY(w, p)), n = Math.min(100, Math.round((s + g * (1 - s / 110)) * 100) / 100);
  (p.sk || (p.sk = {}))[k] = n;
  if (s < 70 && n >= 70) log(w, JOBS[k].mark(p), 'good');
}
// the trade's own work waits for its own hands: true if p may take it, being of the trade or with nobody fit in it today
function jobFirst(w, p, k) {
  if (!w.jobs || jobOf(w, p) === k) return true;
  const c = cacheOf(w);
  if (c.jfT !== w.t) { // once an hour, so a reloaded world asks the same question at the same moment
    c.jfT = w.t; c.jf = {};
    for (const q of w.people) { const j = !q.dead && !q.sick && !q.hurt && jobOf(w, q); if (j) c.jf[j] = 1; }
  }
  return !c.jf[k];
}
const jobSkill = (w, p, k) => (p && p.tr === k && !tradeBusy(w, p) ? skillOf(p, k) : 0);
export function jobsNow(w) {
  if (!w.jobs) return null;
  const { have } = jobCounts(w);
  let skilled = 0;
  for (const q of w.people) { const k = jobOf(w, q); if (k && skillOf(q, k) >= 70) skilled++; }
  return { have, skilled, sw: w.jobs.sw };
}
// ---------- swaps between the houses ----------
// What the trades make no longer goes straight into one heap for all. A new blanket stays in the weaver's house until
// a house short of one sends someone over for it; the potter keeps a few jars beyond what the stores need, and every
// house wants one crock of its own by the door; in autumn and winter a house fetches a jug of ale from the brewer's
// for a bitter night. Whoever goes carries the price over: a basket of grain, or a round off the cheese rack when
// grain is short and the rack is full, or (when the trade house's own store is full) only a promise of help.
// The grain goes into the trade house's own store (b.gp): it eats from it once the store is over PANTRY_KEEP,
// and keeps the rest put by for a hungry spring, when it still eats while the common bowls are half empty.
// A master whose house has grain put by can give whole days to the work and learns faster.
// b.gd { j crock, c blankets on the beds, a jugs } what a house holds; b.gp grain put by, b.gq cheese rounds put by,
// b.sd day it last sent anyone out, b.dk day it last drank its jug or ate its cheese on a bitter night.
// w.swap { n swaps ever, y this year, yk { j, c, a } this year, yg grain paid this year, g ever, q cheese ever,
//   f favours ever, h day a trade house was seen eating its own store while the village went short, last { a, s, k, p, t } }
const SWAP_PRICE = { j: 15, c: 40, a: 6 }; // grain a jar, a blanket and a jug of ale fetch
const SWAP_KEEP = 150;       // grain per islander in the common store before anyone has grain to pay with
const SWAP_CHEESE = 20;      // rounds on the rack before one goes over instead of grain
const SWAP_HANDS = 1;        // out on a swap at once, plus one per 30 islanders
const PANTRY_KEEP = 40;      // grain a trade house keeps put by; over this it eats from its own store
const PANTRY_CAP = 120;      // most it keeps
const PANTRY_LEARN = 1.25;   // a master with grain put by learns this much faster
const HOUSE_JARS = 1;        // a crock by the door
const JUG_GUARD = 0.85;      // on a bitter night a jug by the fire keeps the cold off the frail this much
const newSwap = () => ({ n: 0, y: 0, yk: { j: 0, c: 0, a: 0 }, yg: 0, g: 0, q: 0, f: 0, h: -9, last: null, ks: {} });
const SWAP_GOODS = { j: 'a jar', c: 'a blanket', a: 'a jug of ale' };
const goodsOf = (b) => b.gd || (b.gd = { j: 0, c: 0, a: 0 });
const livedHouses = (w) => w.buildings.filter((b) => isHouse(b) && b.progress >= 1 && w.people.some((p) => p.home === b.id));
const storeJars = (w) => Math.min(POT_MAX, Math.ceil(w.food / JAR_HOLD));
const aleKeep = (w) => Math.ceil(w.people.length * ALE_CUP) + 2;
// houses still waiting for a crock (the potter's own house takes one off the stack)
function crocksWanted(w) {
  if (!w.swap || !w.pot) return 0;
  let n = 0;
  for (const b of livedHouses(w)) if ((b.gd ? b.gd.j : 0) < HOUSE_JARS) n++;
  return n;
}
// the house each trade works from and whether it has anything to spare
function swapSellers(w) {
  const cc = cacheOf(w);
  if (cc.swapSt === w.t) return cc.swapS;
  const s = {}, c = clock(w.t);
  const P = w.pot, pm = P && aliveId(w, P.id), pb = houseOf(w, pm);
  if (pb && P.j >= 1 && P.j > storeJars(w)) s.j = pb;
  const L = w.loom, lm = L && aliveId(w, L.id), lb = houseOf(w, lm);
  if (lb && goodsOf(lb).c > BLANKET_HOUSE) s.c = lb;
  const A = w.ale, am = A && aliveId(w, A.id), ab = houseOf(w, am);
  if (ab && c.season >= 2 && A.a >= aleKeep(w) + 1) s.a = ab;
  cc.swapSt = w.t; cc.swapS = s;
  return s;
}
function swapTask(w, p, c) {
  const S = w.swap;
  if (!S || c.hour < 9 || c.hour > 16) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'snow' || wx === 'storm') return null;
  const a = ageY(w, p);
  if (a < 14 || a > 60) return null;
  const hb = houseOf(w, p), day = dayNo(w);
  if (!hb || hb.sd === day || w.res['sw' + hb.id] != null) return null;
  const cc = cacheOf(w);
  if (cc.swapNone === w.t) return null;
  if (cc.swapT !== w.t) { cc.swapT = w.t; cc.swapN = 0; for (const o of w.people) if (o.task && o.task.k === 'swap') cc.swapN++; }
  if (cc.swapN >= SWAP_HANDS + Math.floor(w.people.length / 30)) return null;
  const sel = swapSellers(w);
  if (!sel.j && !sel.c && !sel.a) { cc.swapNone = w.t; return null; }
  const g = goodsOf(hb);
  let k = null;
  if (sel.c && sel.c !== hb && g.c < BLANKET_HOUSE) k = 'c';
  else if (sel.j && sel.j !== hb && g.j < HOUSE_JARS) k = 'j';
  else if (sel.a && sel.a !== hb && g.a < 1) k = 'a';
  if (!k) return null;
  if (w.mkt) { // it is cheaper on the green: a house waits for market day unless the cold is already in the beds
    const dd = (MKT_MOON - moonAge(c.day) + MOON_DAYS) % MOON_DAYS;
    if (dd > 0 && dd <= MKT_WAIT && !(k === 'c' && c.season === 3)) return null;
  }
  const sb = sel[k], m = { j: w.pot, c: w.loom, a: w.ale }[k];
  cc.swapN++;
  return { k: 'swap', key: 'sw' + hb.id, x: sb.x, y: sb.y + 1, h: 1, q: k, s: sb.id, hb: hb.id, sn: m.nm };
}
// at the trade house door: the price is handed over and the good taken
function swapTrade(w, p, t) {
  const S = w.swap, sb = w.buildings.find((o) => o.id === t.s), hb = w.buildings.find((o) => o.id === t.hb);
  if (!S || !sb || !hb) return false;
  const k = t.q;
  if (k === 'c') { const g = goodsOf(sb); if (g.c <= BLANKET_HOUSE) return false; g.c--; }
  else if (k === 'j') { if (!w.pot || w.pot.j < 1) return false; w.pot.j--; }
  else if (k === 'a') { if (!w.ale || w.ale.a < 1) return false; w.ale.a = Math.round((w.ale.a - 1) * 100) / 100; }
  const price = t.mk ? Math.round(SWAP_PRICE[k] * MKT_PRICE) : SWAP_PRICE[k], room = PANTRY_CAP - (sb.gp || 0), C = w.cheese;
  let pk = 'favour';
  if (room >= price && w.food >= w.people.length * SWAP_KEEP + price) {
    w.food = Math.round((w.food - price) * 100) / 100; gl(w, 's', price); sb.gp = Math.round(((sb.gp || 0) + price) * 100) / 100;
    S.yg += price; S.g += price; pk = 'grain';
    if (t.mk && w.mkt) w.mkt.yg += price;
  } else if (C && C.c > SWAP_CHEESE) { C.c--; sb.gq = (sb.gq || 0) + 1; S.q++; pk = 'cheese'; }
  else S.f++;
  hb.sd = dayNo(w);
  S.n++; S.y++; S.yk[k]++;
  if (t.mk && w.mkt) { w.mkt.ys++; if (w.mkt.tk) w.mkt.tk[k]++; }
  t.pk = pk;
  S.last = { a: p.name, s: t.sn, k, p: pk, t: w.t };
  const first = (S.ks || (S.ks = {}));
  if (!first[k]) {
    first[k] = 1;
    const pay = pk === 'grain' ? `a basket of grain` : pk === 'cheese' ? 'a round of cheese' : 'a promise of a day at the harvest';
    const what = { j: `one of ${t.sn}'s jars, for a crock by the door of ${poss(p)} own house`, c: `a blanket off ${t.sn}'s loom for the beds at home`, a: `a stoppered jug of ${t.sn}'s ale for the cold nights` }[k];
    log(w, S.n === 1
      ? `${p.name} walks over to ${t.sn}'s house with ${pay} on ${poss(p)} hip, and walks home with ${what}. It is the first swap between two houses on ${w.name}: what one house makes past its own needs goes to the others, and something comes back for it.`
      : `${p.name} takes ${pay} to ${t.sn}'s door and comes back with ${what}.`, 'good');
  }
  return true;
}
function swapDone(w, t) {
  const hb = w.buildings.find((o) => o.id === t.hb);
  if (hb) goodsOf(hb)[t.q]++;
}
// once a day: blankets counted, crocks, jugs and cheese for the bitter nights, empty houses' stores back to the heap
function swapDay(w, c) {
  const S = w.swap, day = dayNo(w), wx = w.wx ? w.wx.k : 'clear';
  if (!S) return;
  const bitter = (wx === 'cold' && c.season === 3) || w.stats.cold;
  if (c.doy === 0) {
    if (S.y) log(w, `Over the year ${plural(S.y, 'swap', 'swaps')} went between the houses: ${[S.yk.c && plural(S.yk.c, 'blanket', 'blankets'), S.yk.j && plural(S.yk.j, 'jar', 'jars'), S.yk.a && plural(S.yk.a, 'jug', 'jugs') + ' of ale'].filter(Boolean).join(', ')}, for ${S.yg} grain.`, 'info');
    S.y = 0; S.yg = 0; S.yk = { j: 0, c: 0, a: 0 };
  }
  const P = w.pot, pb = P && houseOf(w, aliveId(w, P.id));
  const A = w.ale, ab = A && houseOf(w, aliveId(w, A.id));
  let blank = 0;
  for (const b of w.buildings) {
    if (!isHouse(b) || b.progress < 1) continue;
    const g = b.gd;
    if (g) blank += g.c;
    if (b === pb && P.j >= 1 && (!g || g.j < HOUSE_JARS)) { P.j--; goodsOf(b).j++; } // the potter's own crock
    const home = w.people.some((p) => p.home === b.id);
    if (!home) { // nobody left: what was put by goes back to the common store
      if (b.gp) { w.food = Math.round((w.food + b.gp) * 100) / 100; gl(w, 's', -b.gp); b.gp = 0; }
      if (b.gq && w.cheese) { w.cheese.c = Math.min(CHEESE_RACK, w.cheese.c + b.gq); b.gq = 0; }
      continue;
    }
    if (c.doy === 0 && g && g.j > 0) for (let k = g.j; k > 0; k--) if (rnd(w) < POT_BREAK) { g.j--; if (P) P.broke++; }
    if (bitter && b.dk !== day) { // a bitter night: the jug comes down off the shelf, the cheese out of the crock
      if (b === ab && A.a >= 1) b.dk = day; // the brewer's house drinks from the vat
      else if (g && g.a > 0) { g.a--; b.dk = day; if (A) { A.yd++; A.d++; } }
      if (b.gq > 0) { b.gq--; b.dk = day; }
    }
  }
  if (w.loom) w.loom.b = blank;
}
// supper from a house's own store: once it is over what they keep put by, or when the common bowls are short
function pantrySupper(w, short) {
  if (!w.swap) return null;
  let fed = null;
  for (const b of w.buildings) {
    if (!b.gp || b.gp < 1) continue;
    if (!short && b.gp <= PANTRY_KEEP) continue;
    const ps = w.people.filter((p) => p.home === b.id);
    const n = Math.min(ps.length, Math.floor(short ? b.gp : b.gp - PANTRY_KEEP));
    if (n <= 0) continue;
    b.gp = Math.round((b.gp - n) * 100) / 100;
    fed ||= new Set();
    for (let k = 0; k < n; k++) fed.add(ps[k].id);
    if (short && w.swap.h !== dayNo(w) - 1 && w.swap.h !== dayNo(w)) {
      const ht = houseTrade(w, b);
      if (ht) log(w, `The bowls are short at every hearth, but the ${ht.n >= 2 ? ht.T.house : ht.T.who + "'s household"} still eat${ht.n >= 2 ? '' : 's'} their fill: the grain the other houses paid for their ${{ pot: 'jars', loom: 'blankets', ale: 'ale' }[ht.T.k]} is put by under their own roof.`, 'info');
    }
    if (short) w.swap.h = dayNo(w);
  }
  return fed;
}
// how well a house keeps the cold off its frail: blankets on its own beds, and its jug or its cheese on a bitter night
export function houseGuard(w, b) {
  if (!w.swap || !b) return 1;
  const g = b.gd, cv = g ? Math.min(1, g.c / BLANKET_HOUSE) : 0;
  return (1 - cv * BLANKET_GUARD) * (b.dk === dayNo(w) ? JUG_GUARD : 1);
}
export function swapsNow(w) {
  const S = w.swap;
  if (!S) return null;
  let gp = 0, crocks = 0, homes = 0, beds = 0;
  for (const b of livedHouses(w)) { gp += b.gp || 0; homes++; if (b.gd) { if (b.gd.j) crocks++; beds += Math.min(BLANKET_HOUSE, b.gd.c); } }
  return { n: S.n, y: S.y, yk: S.yk, yg: S.yg, g: S.g, q: S.q, f: S.f, out: w.people.filter((p) => p.task && p.task.k === 'swap').length,
    put: Math.floor(gp), crocks, homes, beds: homes ? Math.round(beds / (homes * BLANKET_HOUSE) * 100) / 100 : 0, last: S.last };
}
// ---------- foot rot ----------
// A long wet spell turns a full pen into a wallow of mud and dung, and the hooves go soft in it. One goat
// starts to limp; others follow, fastest while the wet holds. Lame goats bed down in the straw: no grazing,
// no milk, no kids, and now and then one dies. When the ground dries they walk sound again and stay sound a while.
function rotDay(w, c) {
  const G = w.goats, n = G.herd.length;
  if (w.rot && c.doy === 0) { w.rot.y = 0; w.rot.yd = 0; }
  const wx = w.wx ? w.wx.k : 'clear', wet = wx === 'rain' || wx === 'fog' || wx === 'storm';
  const R = w.rot, C = R && R.cur;
  if (!C) {
    if (n < ROT_HERD || c.season > 2 || !wet || w.wx.n < ROT_WET || (R && R.yr === c.year)) return;
    if (rnd(w) >= ROT_START * Math.min(1, n / GOAT_MAX)) return;
    const sound = G.herd.filter((g) => w.t - g.b >= TICKS_PER_YEAR && !(g.im > w.t));
    if (!sound.length) return;
    rotBegins(w, c, sound[ri(w, sound.length)]);
    return;
  }
  let lame = 0;
  for (const g of G.herd) if (g.lm != null && !folded(g)) lame++; // the folded stand on dry straw and pass it to nobody
  // spread through the mud, hoof to hoof
  if (lame && lame < n) {
    const odds = (wet ? ROT_SPREAD : ROT_SPREAD_DRY) * lame / n * Math.min(1, n / 10); // a small herd has room to keep its feet out of the mud
    for (const g of G.herd) if (g.lm == null && !(g.im > w.t) && rnd(w) < odds) { g.lm = w.t; C.n++; R.k++; R.y++; }
  }
  // the lame mend or die
  const dead = [];
  for (const g of G.herd) {
    if (g.lm == null || g.lm === w.t) continue;
    const kid = w.t - g.b < TICKS_PER_YEAR, fd = folded(g);
    if (rnd(w) < ROT_DIE * (kid ? 2 : 1) * (fd ? PARE_DIE : 1)) { dead.push(g); continue; }
    if (fd ? w.t - g.pf >= PARE_MIN * TICKS_PER_DAY && rnd(w) < PARE_HEAL
      : w.t - g.lm >= ROT_MIN * TICKS_PER_DAY && rnd(w) < (wet ? ROT_HEAL_WET : ROT_HEAL)) { g.lm = null; g.im = w.t + ROT_IMM * TICKS_PER_DAY; }
  }
  if (dead.length) {
    G.herd = G.herd.filter((g) => !dead.includes(g));
    C.d += dead.length; R.d += dead.length; R.yd += dead.length;
    w.hides = (w.hides || 0) + dead.length; // the hide is still worth taking; the meat is not
    log(w, dead.length === 1 ? 'A lame goat that has not stood up for days dies in the straw. Its hide is kept; the carcass is dragged off and burnt.'
      : `${dead.length} lame goats die in the straw. Their hides are kept; the carcasses are dragged off and burnt.`, 'bad');
  }
  if (!G.herd.some((g) => g.lm != null)) rotEnds(w);
  for (const g of G.herd) if (g.lm == null && g.pf != null) g.pf = undefined; // walked sound out of the sick fold
}
// ---------- hoof paring and the sick fold ----------
// After foot rot has killed PARE_LEARN goats, the herder (or the healer) sees that the lame ones on dry ground mend
// and the ones left in the mud pass it on. A hurdle fold with a dry floor is put up against the pen wall, and once a
// goat has limped for PARE_SEEN, an idle adult catches it, pares the rotten horn back with a flint, washes the hoof
// (in willow-bark brew if there is a healer) and puts it in the fold. A folded goat passes it to nobody, heals at
// PARE_HEAL a day wet or dry and dies half as often. g.pf tick folded (cleared when it walks sound).
// w.pare { n pared ever, y this year, s outbreaks held to 3 or fewer, nm who saw it, at, f fold tile {x, y} | null
// (a hurdle across a corner inside the pen), wash 1 if the healer's brew is used }.
const PARE_LEARN = 2;       // goats dead of foot rot before anyone thinks of it
export const PARE_SEEN = 2 * TICKS_PER_DAY; // a goat limps this long before it is noticed
const PARE_WORK = 2;        // hours to catch, pare and wash one goat
const PARE_HEAL = 0.12;     // daily chance a folded goat walks sound (after PARE_MIN days)
const PARE_MIN = 4;
const PARE_DIE = 0.5;       // folded goats die this much as often
const PARE_TIMBER = 2;      // hurdles for the fold
function foldSite(w) {
  const G = w.goats, m = penMid(G);
  const dx = m.x - (w.fire.x + 0.5), dy = m.y - (w.fire.y + 0.5);
  const gate = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'w' : 'e') : dy > 0 ? 'n' : 's';
  const heap = Math.abs(dx) <= Math.abs(dy) ? 'e' : 's'; // where render.js stands the muck heap
  const cand = [];
  for (let k = 0; k < PEN_W; k++) { cand.push(['n', G.pen.x + k, G.pen.y - 1]); cand.push(['s', G.pen.x + k, G.pen.y + PEN_H]); }
  for (let k = 0; k < PEN_H; k++) { cand.push(['w', G.pen.x - 1, G.pen.y + k]); cand.push(['e', G.pen.x + PEN_W, G.pen.y + k]); }
  let best = null, bd = -1;
  for (const [s, x, y] of cand) {
    if (s === gate || s === heap || !inMap(x, y)) continue;
    const t = tile(w, x, y), i = idx(x, y);
    if ((t !== T.GRASS && t !== T.FOREST) || isStool(w, i)) continue;
    const dd = d2(x + 0.5, y + 0.5, w.fire.x + 0.5, w.fire.y + 0.5); // the far side, out of the way
    if (dd > bd) { bd = dd; best = { x, y }; }
  }
  return best;
}
function learnPare(w) {
  const G = w.goats, h = aliveId(w, G.hid), healer = w.heal && aliveId(w, w.heal.id);
  const herder = h && ageY(w, h) >= 14 ? h : null, who = herder || healer || elder(w);
  const f = foldSite(w);
  if (f) {
    const i = idx(f.x, f.y);
    logsIn(w, w.wood[i]); w.wood[i] = 0;
    setTile(w, i, T.BUILD);
  }
  w.timber = Math.max(0, w.timber - PARE_TIMBER);
  w.pare = { n: 0, y: 0, s: 0, nm: who ? who.name : null, at: w.t, f, wash: healer ? 1 : 0 };
  if (!w.techs.includes('paring')) w.techs.push('paring');
  const N = who ? who.name : 'The herder';
  milestone(w, `${N} has buried ${plural(w.rot.d, 'goat', 'goats')} that the foot rot took, and has watched the rest. The lame ones that limped up onto the dry bank mended; the ones left lying in the mud gave it to the others. ` +
    `${N} weaves hurdles into a little fold ${f ? 'against the pen wall' : 'across a corner of the pen'} and lays it with dry straw. Next time a goat limps it will be caught, the rotten horn pared back to clean hoof with a flint, the foot washed${healer ? ` in ${healer === who ? '' : healer.name + '\'s '}willow-bark brew` : ' in sea water'}, and the goat put in the fold until it walks sound. ${w.name} learns to pare hooves.`);
}
function pareTask(w, p) {
  if (!w.pare || !w.goats || !w.rot || !w.rot.cur) return null;
  const G = w.goats;
  let best = null;
  for (const g of G.herd) if (g.lm != null && g.pf == null && w.t - g.lm >= PARE_SEEN && w.res['v' + g.id] == null && (!best || g.lm < best.lm)) best = g;
  if (!best) return null;
  return { k: 'pare', key: 'v' + best.id, x: Math.floor(penMid(G).x), y: G.pen.y + PEN_H, h: PARE_WORK };
}
function pareDone(w, p, t, pop) {
  const G = w.goats, P = w.pare;
  const g = G && G.herd.find((o) => 'v' + o.id === t.key);
  if (!g || g.lm == null || g.pf != null || !P) return;
  g.pf = w.t; P.n++; P.y++;
  if (w.rot.cur) w.rot.cur.f = (w.rot.cur.f || 0) + 1;
  pop('pared', 'muted');
  if (P.n === 1) milestone(w, `${p.name} catches the limping goat by the horns, sits on it in the straw and pares the soft grey horn away with a flint until the hoof shows pink and clean. ` +
    `The foot is washed${P.wash ? ' in willow-bark brew' : ''}, the goat is lifted over the hurdles into the dry fold, and it stands there on three legs, bleating at the others. The first hoof is pared on ${w.name}.`);
}
const folded = (g) => g.pf != null && g.lm != null;
function rotBegins(w, c, g) {
  const first = !w.rot;
  if (first) w.rot = { n: 0, k: 0, d: 0, y: 0, yd: 0, yr: 0, last: 0, cur: null };
  const R = w.rot, G = w.goats;
  g.lm = w.t;
  R.n++; R.k++; R.y++; R.yr = c.year; R.last = w.t;
  R.cur = { at: w.t, n: 1, d: 0 };
  const h = aliveId(w, G.hid), who = h || elder(w), wet = w.wx.k === 'fog' ? 'fog' : 'rain';
  if (first) {
    if (!w.techs.includes('footrot')) w.techs.push('footrot');
    milestone(w, `After ${spellLen(w.wx.n).toLowerCase()} of ${wet} the goat pen is a wallow of mud and dung, churned knee-deep by the gate. ${who ? who.name : 'The herder'} finds one of the goats holding up a foreleg and hobbling on three; between the claws the hoof is soft, grey and stinking. The lame ones lie down in the straw and will not go out to graze, and their milk dries up. Nobody on ${w.name} has seen it before, and nobody knows what to do for it but wait for the ground to dry.`);
  } else log(w, `After ${spellLen(w.wx.n).toLowerCase()} of ${wet} a goat is limping again. The foot rot is back in the muddy pen.`, 'bad');
}
function rotEnds(w) {
  const R = w.rot, C = R.cur;
  R.cur = null;
  const text = `The pen dries out and the last lame goat walks sound again. The foot rot laid ${plural(C.n, 'goat', 'goats')} lame${C.d ? ` and killed ${C.d}` : ', and every one came through'}.`;
  const P = w.pare;
  if (P && C.f) {
    if (C.n <= 3) P.s++;
    const t2 = `The last goat is let out of the sick fold. The foot rot laid ${plural(C.n, 'goat', 'goats')} lame${C.d ? ` and killed ${C.d}` : ''}; ${plural(C.f, 'hoof was', 'hooves were')} pared.`;
    if (C.n <= 3 && P.s === 1) milestone(w, `${t2} ${P.nm || 'The herder'} was right: caught early and kept out of the mud, it went no further.`);
    else log(w, t2, C.d ? 'bad' : 'good');
  } else if (R.n === 1) milestone(w, text); else log(w, text, C.d ? 'bad' : 'info');
  if (!P && R.d >= PARE_LEARN && w.goats.herd.length) learnPare(w);
}
// someone close enough to shout, wave a stick and bring the herd together
function goatGuard(w, g) {
  const grown = w.t - 7 * TICKS_PER_YEAR;
  for (const p of w.people) if (!p.dead && !p.asleep && p.born <= grown && d2(p.x, p.y, g.x, g.y) < 9) return p;
  return null;
}
// out on the open grass, far enough from the hearth and the houses that a wolf will come for it
const goatOpen = (w, g) => g.out && d2(g.x, g.y, w.fire.x + 0.5, w.fire.y + 0.5) >= WOLF_SAFE && !nearBuild(w, Math.floor(g.x), Math.floor(g.y), 2);
function strayGoat(w, b) {
  let best = null, bd = 64;
  for (const g of w.goats.herd) {
    const dd = d2(g.x, g.y, b.x, b.y);
    if (dd < bd && goatOpen(w, g) && !goatGuard(w, g) && !dogNear(w, g.x, g.y)) { bd = dd; best = g; }
  }
  return best;
}
function takeGoat(w, b, g) {
  const G = w.goats;
  b.goat = null;
  const guard = goatGuard(w, g);
  if (guard) {
    b.rest = w.t + 24;
    log(w, `A wolf rushes the goats. ${guard.name} yells and swings ${ageY(w, guard) < 14 ? 'the crook' : 'a stick'}, and it slinks back into the trees.`, 'info');
    return;
  }
  const dog = dogNear(w, g.x, g.y);
  if (dog) {
    b.rest = w.t + 24; w.dogs.k++;
    log(w, `A wolf rushes a straying goat, but ${dog.nm} is there first, hackles up and barking, and it slinks back into the trees.`, 'info');
    return;
  }
  G.herd = G.herd.filter((o) => o !== g);
  G.lost++; G.yl++;
  if (w.wx && w.wx.k === 'fog') w.wx.gl = (w.wx.gl || 0) + 1;
  b.rest = w.t + 48;
  const L = b.k === 'lone' && w.lone.cur;
  if (L) {
    b.rest = w.t + LONE_REST * TICKS_PER_DAY; L.g++; w.lone.yh = (w.lone.yh || 0) + 1;
    const t2 = `${L.nm} trots out of the trees in the middle of the day, takes a goat by the neck and is gone before anyone can shout.`;
    if (L.g === 1) milestone(w, `${t2} It does not even run.`); else log(w, t2, 'bad');
    return;
  }
  const text = w.wx && w.wx.k === 'fog'
    ? 'A wolf comes out of the fog and carries off a goat. Its bleating stops somewhere in the grey.'
    : 'A wolf darts out of the trees and drags off a goat that wandered from the herd.';
  if (G.lost === 1) milestone(w, `${text} Now the herd has to be watched as closely as the children.`);
  else log(w, text, 'bad');
}
// ---------- wolves at the pen ----------
// In winter the woods go empty. On a hungry night one wolf of the pack stops waiting at the treeline and
// goes straight for the goat pen, hearth or no hearth, and works at the back wall where the village can't
// see. The wattle may hold; someone sleeping close by may wake to the goats screaming and run out with a
// brand; or in the morning there is a hole in the wattle and one goat fewer.
function penNight(w, c, wx) {
  const G = w.goats, F = w.fauna;
  if (c.season !== 3 || G.herd.length < 3 || !F.den || wx === 'storm') return;
  const pack = w.beasts.filter((b) => b.k === 'wolf');
  if (pack.length < 2) return;
  let deer = 0;
  for (const b of w.beasts) if (b.k === 'deer') deer++;
  const odds = PEN_ODDS * (wx === 'cold' || wx === 'snow' ? PEN_COLD : 1) * (deer > 3 ? PEN_DEER : 1);
  if (rnd(w) >= odds) return;
  const b = pack.find((o) => (o.rest || 0) <= w.t && o.prey == null && o.goat == null);
  if (b) b.pen = 1;
}
// just outside the back wall of the pen, the side away from the hearth
function penBack(w) {
  const G = w.goats, m = penMid(G);
  const dx = m.x - (w.fire.x + 0.5), dy = m.y - (w.fire.y + 0.5);
  if (Math.abs(dx) > Math.abs(dy)) return { x: dx > 0 ? G.pen.x + PEN_W + 0.4 : G.pen.x - 0.4, y: m.y };
  return { x: m.x, y: dy > 0 ? G.pen.y + PEN_H + 0.4 : G.pen.y - 0.4 };
}
// someone grown and able who sleeps in a house within earshot of the pen
function penWaker(w) {
  const m = penMid(w.goats);
  return waker(w, m.x, m.y, PEN_NEAR);
}
function waker(w, mx, my, near, skip) {
  let best = null, bd = near;
  for (const p of w.people) {
    if (p.dead || p.sick || p.hurt || p.home == null || isLost(w, p) || (skip && skip.includes(p.id)) || (w.watch && w.watch.hid === p.id)) continue;
    const a = ageY(w, p);
    if (a < 14 || a >= 65) continue;
    const h = w.buildings.find((b) => b.id === p.home);
    if (!h) continue;
    const dd = d2(h.x + 0.5, h.y + 0.5, mx, my);
    if (dd < bd || (dd === bd && best && p.id < best.id)) { bd = dd; best = p; }
  }
  return best;
}
function penRaid(w, b) {
  const G = w.goats, F = w.fauna;
  b.pen = 0; b.rest = w.t + 72; edge(w, b);
  if (!G.herd.length) return;
  G.pr = (G.pr || 0) + 1; G.yp = (G.yp || 0) + 1;
  const first = G.pr === 1, snow = w.wx && w.wx.k === 'snow';
  const tail = first ? ' The winter woods are empty, and the wolves have found the goat pen.' : '';
  const r = rnd(w);
  if (r < PEN_HOLD) {
    const text = 'A wolf comes out of the dark to the goat pen and digs and scrabbles at the wattle half the night. It never gets in, but in the morning the goats will not come out of the lean-to.';
    if (first) milestone(w, text + tail); else log(w, text, 'info');
    if (w.thorn) w.thorn.b = Math.max(0, Math.round((w.thorn.b - THORN_SPENT) * 100) / 100);
    return;
  }
  if (r < thornHold(w)) { thornTurned(w, snow); return; }
  if (w.thorn) w.thorn.b = Math.max(0, Math.round((w.thorn.b - THORN_TORN) * 100) / 100);
  G.gap = 1;
  const p = penWaker(w), m = penMid(G), bark = dogNear(w, m.x, m.y, PEN_NEAR);
  if (p && rnd(w) < (bark ? DOG_WAKE : PEN_WAKE)) {
    if (bark) w.dogs.p++;
    let text = `${bark ? `In the dead of night ${bark.nm} starts up barking at the goat pen and will not stop.` : 'In the dead of night the goats scream.'} ${p.name} runs out with a burning brand from the hearth, and the wolf, already halfway through the wattle, turns and runs.`;
    deed(w, p, 'p');
    if (rnd(w) < PEN_BITE) {
      p.hurt = w.t + WOUND_DAYS * TICKS_PER_DAY;
      F.att++;
      text += ` It snaps at ${p.name} on the way past; the bite is deep.`;
    }
    if (first) milestone(w, text + tail); else log(w, text, 'bad');
    return;
  }
  const g = G.herd.reduce((a, o) => (o.b > a.b || (o.b === a.b && o.id > a.id) ? o : a)); // the smallest is the easiest to drag
  const kid = w.t - g.b < TICKS_PER_YEAR;
  G.herd = G.herd.filter((o) => o !== g);
  G.lost++; G.yl++; G.pk = (G.pk || 0) + 1;
  const text = `A wolf tears through the back of the goat pen in the night and drags off ${kid ? 'a kid' : 'a goat'}. Nobody wakes until it is over; in the morning there is a hole in the wattle and a red trail ${snow ? 'across the snow' : 'into the trees'}.`;
  if (first) milestone(w, text + tail); else log(w, text, 'bad');
}
// ---------- the thorn fold ----------
// Hawthorn hedges keep the boars out of the grain, so once wolves have taken goats out through the back
// wall of the pen, someone thinks of thorn there too: cut blackthorn brush heaped against the wattle where
// the village can't see. It does not grow; it rots, settles and blows about, and a wolf that forces its
// way through drags half of it out, so every autumn and winter it is cut again and heaped back up.
const thornShare = (w) => (w.thorn ? Math.min(1, w.thorn.b / THORN_FULL) : 0);
const thornHold = (w) => PEN_HOLD + (THORN_HOLD - PEN_HOLD) * thornShare(w);
function learnThorn(w, c) {
  const H = w.hedge, hn = H && H.nm && w.people.find((p) => p.name === H.nm && ageY(w, p) >= 14);
  const who = hn || elder(w);
  w.thorn = { b: 0, n: 0, k: 0, y: 0, nm: who ? who.name : null, at: w.t };
  w.techs.push('thornfold');
  const G = w.goats, P = who ? pron(who) : 'they', Pc = P[0].toUpperCase() + P.slice(1);
  milestone(w, who
    ? `${G.pk} goats have gone out through the back of the pen in the night, and every time the hole is in the same place, the side away from the houses. ${who.name} stands looking at it with a torn hand from the hawthorn. The thorn keeps the boars out of the grain, ${P} says; let thorn keep the wolves out of the goats. ${Pc} cuts a great armful of blackthorn at the wood's edge, drags it back by the butts and heaps it against the wattle, spines outward. No wolf will put its face into that. ${w.name} builds a thorn fold.`
    : `The islanders cut blackthorn at the wood's edge and heap it against the back of the goat pen, spines outward, where the wolves break in. ${w.name} builds a thorn fold.`);
}
function thornDay(w, c) {
  const G = w.goats;
  if (!w.thorn) {
    if (w.hedge && w.hedge.n >= 1 && (G.pk || 0) >= 2 && c.season >= 2 && G.herd.length && w.wx && w.wx.k !== 'storm' && w.wx.k !== 'snow') learnThorn(w, c);
    return;
  }
  const T0 = w.thorn;
  if (c.doy === 0) T0.y = 0;
  const lost = THORN_ROT + (w.wx && w.wx.k === 'storm' ? THORN_STORM : 0);
  T0.b = Math.max(0, Math.round((T0.b - lost) * 100) / 100);
}
// a load of brush, for two grown hands at a time, by day in autumn and winter while the fold is low
function thornTask(w, p, c) {
  const T0 = w.thorn, G = w.goats;
  if (!T0 || !G || !G.herd.length || c.season < 2 || c.hour < 8 || c.hour > 15 || T0.b >= THORN_TOP) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'storm' || wx === 'snow' || wx === 'fog') return null;
  const a = ageY(w, p);
  if (a < 15 || a > 55) return null;
  const key = w.res.tf0 == null ? 'tf0' : w.res.tf1 == null ? 'tf1' : null;
  if (!key) return null;
  const B = penBack(w), x = Math.floor(B.x), y = Math.floor(B.y);
  return { k: 'thorn', key, x: tile(w, x, y) === T.WATER ? G.pen.x : x, y: tile(w, x, y) === T.WATER ? G.pen.y : y, h: THORN_WORK };
}
function thornDone(w, p, t, pop) {
  const T0 = w.thorn;
  if (!T0) return;
  const was = T0.b;
  T0.b = Math.min(THORN_FULL, Math.round((T0.b + 1) * 100) / 100); T0.n++;
  pop('+thorn', 'wood');
  if (T0.n === 1) log(w, `${p.name} drags the first load of blackthorn round the back of the goat pen, swearing at the spines, and heaps it against the wattle.`, 'good');
  else if (was < THORN_TOP && T0.b >= THORN_TOP && T0.n <= THORN_FULL) log(w, 'The thorn is heaped high along the back of the goat pen now, a grey tangle of spines no wolf could push its face into.', 'good');
}
function thornTurned(w, snow) {
  const T0 = w.thorn;
  T0.k++; T0.y++;
  T0.b = Math.max(0, Math.round((T0.b - THORN_SPENT) * 100) / 100);
  const text = `A wolf comes to the back of the goat pen in the night and finds the blackthorn heaped there. It circles and circles, and once it tries to push in. In the morning there is grey fur caught on the spines and ${snow ? 'a ring of prints trodden round the pen in the snow' : 'its prints all round the pen'}, and not one goat is missing.`;
  if (T0.k === 1) milestone(w, `${text} The thorn fold has turned its first wolf.`);
  else log(w, text, 'good');
}
function goatHour(w, c) {
  const G = w.goats, h = c.hour, wx = w.wx ? w.wx.k : 'clear';
  const fest = w.fest && w.fest.on === c.day && h >= FEST_FROM;
  const kept = wx === 'fog' && fogKept(w);
  if (kept && h === GOAT_OUT && G.herd.length) w.lore.fk++;
  const out = G.herd.length > 0 && h >= GOAT_OUT && h < GOAT_HOME && wx !== 'storm' && wx !== 'snow' && !(c.season === 3 && wx === 'cold') && !fest && !kept;
  const herder = G.hid != null ? aliveId(w, G.hid) : null;
  const minded = !!(herder && !herder.sick && !herder.hurt && (h === GOAT_OUT || (herder.task && herder.task.k === 'herd')));
  if (out && minded && herder.task && herder.task.k === 'herd' && w.dogs) { const d = dogBy(w, herder); if (d && d.hd < DOG_HERD) d.hd++; } // the dog at heel learns the work
  G.dg = null;
  const dg = out && !minded && w.dogs ? herdDog(w, G) : null;
  if (dg) { G.dg = dg.id; G.dh++; G.yd++; dogHerdTold(w, G, dg, herder, c); }
  const guard = minded || !!(dg && rnd(w) < DOG_HOLD); // kept off the grain this hour, by the herder or the dog
  const m = penMid(G);
  let lf = null; // the resting field the herd is cropping, while it is still resting
  if (G.at && G.at.l) { lf = w.fields.find((o) => o.id === G.at.f && o.rs != null) || null; if (!lf) G.at = null; }
  if (!out) G.at = null;
  else if (!G.at || --G.ah <= 0) { // the herd drifts to a fresh patch of grass every few hours
    G.at = null; lf = null;
    if (minded && c.season < 3 && w.lea && w.lea.gz != null && w.lea.y > 0 && rnd(w) < LEA_GO) { // or the herder takes it out onto the clover
      const ls = w.fields.filter((o) => o.rs != null && o.stage === 'fallow' && d2(o.x + 0.5, o.y + 0.5, m.x, m.y) <= LEA_REACH * LEA_REACH && lineOfLand(w, m.x, m.y, o.x + 0.5, o.y + 0.5));
      if (ls.length) {
        lf = ls[ri(w, ls.length)];
        G.at = { x: lf.x, y: lf.y, l: 1, f: lf.id }; G.ah = 3 + ri(w, 3);
        leaGrazeFirst(w, herder, c);
      }
    }
  }
  if (out && !G.at) {
    G.at = { x: Math.floor(m.x), y: G.pen.y + PEN_H };
    for (let k = 0; k < 8; k++) {
      const x = Math.floor(m.x) + ri(w, GOAT_REACH * 2 + 1) - GOAT_REACH, y = Math.floor(m.y) + ri(w, GOAT_REACH * 2 + 1) - GOAT_REACH;
      if (tile(w, x, y) === T.GRASS && lineOfLand(w, m.x, m.y, x + 0.5, y + 0.5)) { G.at = { x, y }; break; }
    }
    G.ah = 3 + ri(w, 3);
  }
  for (let k = 0; k < G.herd.length; k++) {
    const g = G.herd[k];
    g.px = g.x; g.py = g.y;
    if (!out || g.lm != null) { // back into the pen, each to its corner of the straw; the lame stay bedded down
      g.tx = null;
      const F = w.pare && g.pf != null && g.lm != null && (w.pare.f || { x: G.pen.x, y: G.pen.y }), fk = g.id % 4;
      const sx = F ? F.x + 0.25 + (fk % 2) * 0.45 : G.pen.x + 0.35 + (k % 4) * 0.42, sy = F ? F.y + 0.4 + (fk >> 1) * 0.4 : G.pen.y + 0.45 + (Math.floor(k / 4) % 4) * 0.4;
      if (moveToward(g, sx, sy, g.lm != null ? GOAT_SPEED / 2 : SPEED)) g.out = 0;
      continue;
    }
    g.out = 1;
    if (guard && g.tx != null && tile(w, g.tx, g.ty) === T.FIELD && !(lf && g.tx === lf.x && g.ty === lf.y)) g.tx = null; // the herder (or the dog) turns it back
    if (g.tx == null) {
      let tx = G.at.x, ty = G.at.y;
      const crop = !!(lf && minded && rnd(w) < LEA_ON); // heads down in the clover; the rest pick along the verge
      for (let tries = 0; tries < 4 && !crop; tries++) {
        const x = guard ? G.at.x + ri(w, 5) - 2 : Math.floor(m.x) + ri(w, GOAT_REACH * 2 + 1) - GOAT_REACH;
        const y = guard ? G.at.y + ri(w, 5) - 2 : Math.floor(m.y) + ri(w, GOAT_REACH * 2 + 1) - GOAT_REACH;
        const t = tile(w, x, y);
        if ((t === T.GRASS || (!guard && t === T.FIELD)) && lineOfLand(w, g.x, g.y, x + 0.5, y + 0.5)) { tx = x; ty = y; break; }
      }
      g.tx = tx; g.ty = ty; g.h = 1 + ri(w, 3);
    }
    const far = d2(g.x, g.y, g.tx + 0.5, g.ty + 0.5) > 9;
    if (!moveToward(g, g.tx + 0.2 + (g.id % 3) * 0.3, g.ty + 0.2 + (g.id % 2) * 0.5, far ? SPEED : GOAT_SPEED)) continue;
    if (lf && g.tx === lf.x && g.ty === lf.y) { // an hour on the clover: dung on the ground, milk in the udder
      lf.lg = (lf.lg || 0) + 1; const L = w.lea; L.gz++; L.gy++; L.ch++;
    }
    if (!guard) { // nobody to stop them: a mouthful of the young grain
      const fx = Math.floor(g.x), fy = Math.floor(g.y);
      if (tile(w, fx, fy) === T.FIELD) {
        const f = w.fields.find((o) => o.x === fx && o.y === fy);
        if (f && !f.fence && !hedged(w, f) && f.stage === 'planted') { f.growth = Math.max(0, Math.round((f.growth - GOAT_NIBBLE) * 10000) / 10000); G.ate++; }
        else if (f && !f.fence && !hedged(w, f) && f.stage === 'ripe') { f.lost = Math.min(0.8, Math.round(((f.lost || 0) + 0.02) * 100) / 100); G.ate++; }
      }
    }
    if (--g.h <= 0) g.tx = null;
  }
}
// the first time the herd is taken onto the clover, and the first time each year after
function leaGrazeFirst(w, herder, c) {
  const L = w.lea;
  if (L.gt === c.year) return;
  L.gt = c.year;
  const nm = herder ? herder.name : 'The herder';
  if (L.gf == null) {
    L.gf = w.t;
    milestone(w, `The grass by the goat pen is cropped to the roots, and out past it the rested fields stand ankle-deep in clover with nothing eating it. ${nm} opens the wattle and drives the herd out along the field edges onto the green. ` +
      `The goats put their heads down and do not lift them all morning. That evening the milk comes foaming over the rim of the pail, and the clover is left trodden and spattered with droppings that will go under with it at the digging. ${w.name} grazes its resting fields.`);
  } else log(w, `${nm} takes the goats out onto the clover on the resting fields again.`, 'good');
}
// at the autumn cull: goats kept back from the knife because the clover on the resting fields can feed them
function leaSpare(w, n, c) {
  const L = w.lea;
  L.gc += n; L.gs = n; L.gsy = c.year;
  const G = w.goats, herder = G.hid != null ? aliveId(w, G.hid) : null, nm = herder ? herder.name : 'The herder';
  if (!L.gn) {
    L.gn = w.t;
    milestone(w, `On the killing day ${nm} stands at the pen gate with the elders and will not let ${n === 1 ? 'the last young goat' : `the last ${n} young goats`} go. The grass by the wattle is thin, ${nm} says, but the clover on the resting fields has fed the herd all summer and stands thick still. ${n === 1 ? 'It goes' : 'They go'} back into the pen. From now on, in a year when fields rest within reach, ${w.name} keeps more goats through the winter.`);
  } else log(w, `The clover on the resting fields keeps ${plural(n, 'more goat', 'more goats')} from the knife this autumn.`, 'good');
}
function herdTask(w, p) {
  const G = w.goats;
  if (!G || G.hid !== p.id || !G.at || !G.herd.some((g) => g.lm == null) || p.hurt || p.haul) return null;
  return newTask('herd', G.at.x, G.at.y, 99);
}
// ---------- the herd dog ----------
// A dog that has trotted out with the herd at the goatherd's heel for DOG_HERD hours has learned the work. On a day the
// goatherd cannot go out (sick, bitten, mourning, called away, or nobody has the crook yet) it goes out with the goats
// anyway, circles them on the grazing and runs them back off the young grain, most hours. It does not take them onto the
// clover: that is the herder's call. w.goats gains dg (dog with the herd this hour, or null), dh hours kept alone ever,
// yd this year, df tick it was first seen (null), dt day last told; each dog gains hd hours learned.
function DOG_HERD_SHAPE(G = {}) {
  return { dg: G.dg ?? null, dh: G.dh || 0, yd: G.yd || 0, df: G.df ?? null, dt: G.dt || 0 };
}
// the dog that knows the herd: the goatherd's own, or one whose owner is gone
function herdDog(w, G) {
  let best = null;
  for (const d of w.dogs.d) {
    if (d.hd < DOG_HERD || !dogGrown(w, d)) continue;
    if (d.own !== G.hid && d.own != null && aliveId(w, d.own)) continue;
    if (!best || d.hd > best.hd || (d.hd === best.hd && d.id < best.id)) best = d;
  }
  return best;
}
function dogHerdTold(w, G, d, herder, c) {
  if (G.df != null && c.day - G.dt < 30) return;
  G.dt = c.day;
  const he = d.sex === 'f' ? 'she' : 'he';
  const why = !herder ? 'nobody has taken up the goat crook'
    : herder.sick ? `${herder.name} lies sick`
    : herder.hurt ? `${herder.name} is laid up`
    : herder.mourn ? `${herder.name} is at a graveside`
    : `${herder.name} is busy elsewhere`;
  if (G.df == null) {
    G.df = w.t;
    milestone(w, `${Cap(why)}, and nobody opens the goat pen. ${d.nm} noses the hurdle aside and takes the herd out alone. All day ${he} circles them on the grazing, and whenever a goat drifts toward the young grain ${he} drops low and runs it back, the way the goatherd's crook taught ${d.sex === 'f' ? 'her' : 'him'}. At dusk ${he} brings them home. From now on, when the goatherd cannot go out, ${d.nm} goes.`);
  } else log(w, `${Cap(why)}, so ${d.nm} takes the goats out alone and keeps them off the grain.`, 'good');
}

// ---------- dogs ----------
// One spring a child comes in from the edge of the woods with a wolf cub that crept out of the den alone.
// It stays, grows up thinking the village is its pack, and the next cub found is let in beside it; after
// that there is a litter most springs, as many as the scraps can feed (w.dogs {d [{id, nm, sex, b, own,
// x, y, lie}], n ever, k wolves turned, f lost ones scented, p pen alarms, r rats, dead killed by wolves}).
// Each grown dog keeps at the heels of one islander (the goatherd first) and sleeps across their doorway.
const dogGrown = (w, d) => w.t - d.b >= DOG_GROWN * TICKS_PER_YEAR;
function dogNear(w, x, y, r = DOG_NEAR) {
  if (!w.dogs) return null;
  let best = null, bd = r;
  for (const d of w.dogs.d) {
    if (!dogGrown(w, d)) continue;
    const dd = d2(d.x, d.y, x, y);
    if (dd < bd) { bd = dd; best = d; }
  }
  return best;
}
// the grown dog at someone's side, if they have one
function dogBy(w, p) {
  if (!w.dogs) return null;
  for (const d of w.dogs.d) if (d.own === p.id && dogGrown(w, d) && d2(d.x, d.y, p.x, p.y) < DOG_NEAR) return d;
  return null;
}
function dogName(w) {
  const used = new Set(w.dogs.d.map((d) => d.nm));
  for (let k = 0; k < 6; k++) { const nm = DOG_NAMES[ri(w, DOG_NAMES.length)]; if (!used.has(nm)) return nm; }
  return DOG_NAMES.find((n) => !used.has(n)) || DOG_NAMES[ri(w, DOG_NAMES.length)];
}
function addDog(w, sex, ageY, own, x, y) {
  const d = { id: w.nextId++, nm: dogName(w), sex, b: w.t - Math.floor(ageY * TICKS_PER_YEAR), own, x, y, px: x, py: y, lie: 0, hd: 0 };
  w.dogs.d.push(d); w.dogs.n++;
  return d;
}
function cubFound(w) {
  let kids = w.people.filter((p) => !p.dead && !p.sick && !p.asleep && ageY(w, p) >= 6 && ageY(w, p) < 14);
  if (!kids.length) kids = w.people.filter((p) => !p.dead && !p.sick && !p.asleep && ageY(w, p) >= 14 && ageY(w, p) < 60);
  if (!kids.length) return;
  const who = kids[ri(w, kids.length)];
  const first = !w.dogs;
  if (first) w.dogs = { d: [], n: 0, k: 0, f: 0, p: 0, r: 0, dead: 0 };
  const D = w.dogs;
  const sex = D.d.length ? (D.d.some((d) => d.sex === 'f') ? 'm' : 'f') : rnd(w) < 0.5 ? 'f' : 'm';
  const d = addDog(w, sex, 0.15, who.id, who.x, who.y);
  const it = sex === 'f' ? 'her' : 'him';
  if (first) {
    w.techs.push('dogs');
    milestone(w, `${who.name} comes in from the edge of the woods with a wolf cub in ${poss(who)} arms, thin and shivering; it had crept out of the den alone. The grown-ups argue half the night about knocking it on the head. In the end it stays: ${who.name} calls ${it} ${d.nm}, feeds ${it} fish heads and lets ${it} sleep across the doorway. ${d.nm} grows up thinking the village is ${sex === 'f' ? 'her' : 'his'} pack. ${w.name} has a dog.`);
  } else {
    const old = D.d.find((o) => o !== d);
    log(w, `${who.name} brings home another cub from the woods, ${sex === 'f' ? 'a she-cub' : 'a dog-cub'}.${old ? ` ${old.nm} sniffs ${it} all over and lets ${it} sleep against ${old.sex === 'f' ? 'her' : 'his'} side.` : ''} They call ${it} ${d.nm}.`, 'good');
  }
}
// one grown dog to an islander; the eldest dogs keep theirs, the goatherd gets the first one free
function dogOwners(w) {
  const D = w.dogs, taken = new Set();
  const order = [...D.d].sort((a, b) => a.b - b.b || a.id - b.id);
  const keep = new Set();
  for (const d of order) { // grown dogs keep the owner they have, eldest first
    const o = dogGrown(w, d) && aliveId(w, d.own);
    if (o && !taken.has(o.id)) { taken.add(o.id); keep.add(d); }
  }
  for (const d of order) {
    if (keep.has(d)) continue;
    const o = aliveId(w, d.own), grown = dogGrown(w, d);
    if (o && !grown) continue;
    if (!grown) { const m = order.find((q) => q.sex === 'f' && q !== d && aliveId(w, q.own)); d.own = m ? m.own : null; continue; }
    const herder = w.goats && aliveId(w, w.goats.hid);
    let next = herder && !taken.has(herder.id) && !herder.sick ? herder : null;
    if (!next) {
      let bs = -1;
      for (const p of w.people) {
        if (p.dead || taken.has(p.id)) continue;
        const a = ageY(w, p);
        if (a < 14 || a >= 60) continue;
        const dd = p.dd || {}, sc = ((dd.w || 0) + (dd.b || 0) + (dd.d || 0)) * 10 + (dd.l || 0) * 5 + (dd.p || 0) * 5;
        if (sc > bs || (sc === bs && p.id < next.id)) { bs = sc; next = p; }
      }
    }
    d.own = next ? next.id : null;
    if (!next) continue;
    taken.add(next.id);
    log(w, o ? `${d.nm} is grown now, and leaves ${o.name}'s heels to follow ${next.name} everywhere.` : `${d.nm} lies by the hearth for days, then takes to following ${next.name}.`, 'info');
  }
}
function dogDay(w, c) {
  const F = w.fauna;
  let pack = 0;
  for (const b of w.beasts || []) if (b.k === 'wolf') pack++;
  const D0 = w.dogs, pair = !!(D0 && D0.d.some((d) => d.sex === 'f') && D0.d.some((d) => d.sex === 'm'));
  if (!pair && c.year >= 3 && c.season < 2 && F && F.den && pack >= 3 && w.techs.includes('hunting') && rnd(w) < (D0 ? DOG_CUB / 2 : DOG_CUB)) cubFound(w);
  const D = w.dogs;
  if (!D) return;
  if (D.d.length) { const f0 = w.food; w.food = Math.max(0, Math.round((w.food - D.d.length * DOG_EAT) * 100) / 100); gl(w, 'd', f0 - w.food); }
  for (const d of D.d) {
    if (w.t - d.b < (DOG_OLD + (d.id % 5)) * TICKS_PER_YEAR) continue;
    const o = aliveId(w, d.own);
    d.gone = 1;
    log(w, `${o ? `${o.name}'s` : 'The'} old dog ${d.nm} lies down by the hearth one evening and does not get up.`, 'death');
  }
  if (D.d.some((d) => d.gone)) D.d = D.d.filter((d) => !d.gone);
  dogOwners(w);
  if (w.rats && w.rats.n > 0) for (const d of D.d) {
    if (!dogGrown(w, d) || w.rats.n <= 0 || rnd(w) >= DOG_RAT) continue;
    w.rats.n--; D.r++;
    if (D.r === 1) log(w, `${d.nm} pounces in the granary chaff and comes out with a rat in ${d.sex === 'f' ? 'her' : 'his'} jaws, shaking it. After that ${d.nm} goes rat-hunting every evening.`, 'good');
  }
  if (c.doy === 40) { // a litter in the straw
    const cap = Math.min(DOG_MAX, Math.max(2, Math.floor(w.people.length / DOG_PER)));
    const room = cap - D.d.length;
    const ma = D.d.find((d) => d.sex === 'f' && dogGrown(w, d) && w.t - d.b < 8 * TICKS_PER_YEAR);
    if (room > 0 && ma && D.d.some((d) => d.sex === 'm' && dogGrown(w, d)) && rnd(w) < 0.7) {
      const n = Math.min(room, 1 + ri(w, 3));
      for (let k = 0; k < n; k++) addDog(w, rnd(w) < 0.5 ? 'f' : 'm', 0, ma.own, ma.x, ma.y);
      const o = aliveId(w, ma.own);
      log(w, `${ma.nm} whelps ${n === 1 ? 'a pup' : `${n} pups`} in the straw ${o ? `behind ${o.name}'s house` : 'by the hearth'}. The children fight over who gets to name ${n === 1 ? 'it' : 'them'}.`, 'birth');
    }
  }
}
// every hour: at heel while the owner is up and about, across the doorway while they sleep
function dogHour(w, c) {
  const C = cacheOf(w);
  for (const d of w.dogs.d) {
    d.px = d.x; d.py = d.y;
    const o = aliveId(w, d.own), k = (d.id % 5) * 0.25 - 0.5;
    let tx, ty;
    const G = w.goats;
    if (G && G.dg === d.id && G.at) { tx = G.at.x + 0.5 + k * 1.6; ty = G.at.y + 0.5 + ((d.id >> 1) % 3 - 1) * 0.8; d.lie = 0; } // out with the herd on its own
    else if (!o) { tx = w.fire.x + 0.5 + k; ty = w.fire.y + 1.6; d.lie = 1; }
    else if (o.task && o.task.sea && w.canoe) { tx = w.canoe.bx + 0.5 + k * 0.6; ty = w.canoe.by + 0.4; d.lie = 1; } // waits on the sand for the dugout to come in
    else if (o.asleep) {
      if (C.hb !== w.buildings.length) { C.hb = w.buildings.length; C.byId = new Map(); for (const b of w.buildings) C.byId.set(b.id, b); }
      const h = (o.home != null && C.byId.get(o.home)) || { x: w.fire.x, y: w.fire.y };
      tx = h.x + 0.5 + k * 0.6; ty = h.y + 1.2; d.lie = 1;
    } else { tx = o.x + ((d.id & 1) ? 0.7 : -0.7); ty = o.y + 0.3 + k * 0.4; d.lie = 0; }
    moveToward(d, tx, ty, DOG_SPEED);
  }
}

// ---------- lost in the fog ----------
// On a fog day a small child (or a very old islander) can drift away from the others and lose the village
// in the grey. When they are missed, every grown islander who can walk goes out calling, in a circle that
// closes in on where the voice last answered; at night they carry torches. Out alone, the lost one is fair
// game for a wolf, and a winter night in the open can kill. When the fog lifts they see the hearth smoke.
const isLost = (w, p) => !!(w.lost && w.lost.cur && w.lost.cur.id === p.id);
function lostWander(w, p, L) {
  p.asleep = false;
  if (!p.task || p.task.k !== 'lost') { release(w, p); p.task = { k: 'lost', x: L.x, y: L.y, h: 99 }; }
  if (L.hh && hornOn(w)) { // stumbling toward the sound of the horn; the searchers' ring follows
    moveToward(p, w.fire.x + 0.5, w.fire.y + 0.5, HORN_WALK);
    L.x = Math.floor(p.x); L.y = Math.floor(p.y);
    return;
  }
  moveToward(p, L.x + 0.5, L.y + 0.5, LOST_WALK);
}
function searchSpot(w, p, L) {
  const R = Math.max(2, 10 - (L.h >> 1)); // the ring of searchers draws in as the hours pass
  for (let k = 0; k < 6; k++) {
    const x = L.x + ri(w, R * 2 + 1) - R, y = L.y + ri(w, R * 2 + 1) - R;
    if (tile(w, x, y) !== T.WATER && lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5)) return { k: 'search', x, y, h: 99 };
  }
  return { k: 'search', x: L.x, y: L.y, h: 99 };
}
function search(w, p, L) {
  p.asleep = false;
  if (!p.task || p.task.k !== 'search') { release(w, p); p.task = searchSpot(w, p, L); }
  if (walk(w, p, p.task.x + 0.5, p.task.y + 0.5)) p.task = searchSpot(w, p, L);
}
function strays(w) {
  const list = w.people.filter((p) => {
    if (p.dead || p.asleep || p.sick || p.hurt || (p.task && (p.task.k === 'fest' || p.task.k === 'tale')) || (w.horn && w.horn.hid === p.id)) return false;
    const a = ageY(w, p);
    if (a < 11 && w.tale && w.tale.lore && hash(p.id, w.t, 83) < TALE_HEED) return false; // they remember the tale
    return (a >= 3 && a < 11) || a >= 72;
  });
  if (!list.length) return;
  const p = list[ri(w, list.length)];
  for (let k = 0; k < 12; k++) {
    const x = w.fire.x + ri(w, 31) - 15, y = w.fire.y + ri(w, 31) - 15, dd = d2(x, y, w.fire.x, w.fire.y), t = tile(w, x, y);
    if (dd < 64 || dd > 225 || (t !== T.GRASS && t !== T.FOREST) || !lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5)) continue;
    release(w, p);
    const S = w.lost;
    S.cur = { id: p.id, x, y, t: w.t, seen: 0, h: 0, o: 0 };
    S.n++; S.y++;
    return;
  }
}
function lostHour(w, c) {
  const S = w.lost, L = S.cur, h = c.hour, fog = !!(w.wx && w.wx.k === 'fog');
  if (!L) {
    if (fog && h >= 9 && h <= 15 && rnd(w) < LOST_ODDS) {
      if (fogKept(w) && rnd(w) < FOG_HEED) w.lore.fc++; // kept by the houses, as the eldest said
      else strays(w);
    }
    return;
  }
  const p = aliveId(w, L.id);
  if (!p) { S.cur = null; for (const o of w.people) if (o.task && o.task.k === 'search') release(w, o); return; } // the wolves found them first; the chronicle has it
  const first = S.n === 1, hn = w.t - L.t, hrs = plural(hn, 'hour', 'hours');
  const night = h >= 20 || h < 6, obj = p.sex === 'f' ? 'her' : 'him', old = ageY(w, p) >= 14;
  const who = old ? `Old ${p.name}` : `${p.name}, ${Math.floor(ageY(w, p))},`;
  if (night && L.seen) L.o = 1;
  const end = (text, big, k = 'good') => {
    S.cur = null; release(w, p);
    for (const o of w.people) if (o.task && o.task.k === 'search') release(w, o);
    if (big) milestone(w, text); else log(w, text, k);
  };
  if (p.hurt) return end(`${p.name} stumbles home out of the grey, bleeding, ${hrs} after ${pron(p)} wandered off.`, false, 'bad');
  if (!L.seen && hn >= LOST_NOTICE) {
    L.seen = 1;
    const text = `${who} has wandered off into the fog and does not answer. All of ${w.name} goes out into the grey, calling ${poss(p)} name.`;
    if (first) milestone(w, text); else log(w, text, 'bad');
  }
  if (L.seen) L.h++;
  if (!L.hh && hornOn(w) && rnd(w) < HORN_FOLLOW) L.hh = 1;
  const reach = fog ? LOST_HEAR : LOST_SEE;
  const finder = w.people.find((o) => o !== p && !o.dead && !o.asleep && ageY(w, o) >= 14 && d2(o.x, o.y, p.x, p.y) < reach);
  const t = tile(w, Math.floor(p.x), Math.floor(p.y));
  const where = t === T.FOREST ? 'curled up under a tree at the edge of the woods' : old ? 'sitting on a stone, quite lost' : 'huddled in the wet grass';
  if (!finder && L.seen && w.dogs) for (const d of w.dogs.d) { // a dog out with the searchers picks up the scent
    const o = dogGrown(w, d) && aliveId(w, d.own);
    if (!o || o === p || !o.task || o.task.k !== 'search' || d2(d.x, d.y, p.x, p.y) >= DOG_NOSE) continue;
    S.f++; w.dogs.f++;
    deed(w, o, 'l');
    const text = `${d.nm} puts ${d.sex === 'f' ? 'her' : 'his'} nose to the wet grass and drags ${o.name} off through the ${fog ? 'fog' : 'dark'}, straight to ${p.name} ${where}, ${hrs} after ${pron(p)} wandered off.`;
    return end(w.dogs.f === 1 ? `${text} From then on, when anyone is missing, the dogs go out first.` : text, first || L.o || w.dogs.f === 1);
  }
  if (finder) {
    S.f++;
    if (L.seen) deed(w, finder, 'l');
    if (!L.seen) return end(`${finder.name} comes across ${p.name} ${where}, far from the village, and walks ${obj} home before anyone has missed ${obj}.`, false);
    return end(`${finder.name} finds ${p.name} ${where}${night ? ' by torchlight' : ''}, ${hrs} after ${pron(p)} wandered off, and brings ${obj} home.` +
      (L.o ? ` Nobody on ${w.name} slept that night.` : ''), first || L.o);
  }
  if (L.hh && hornOn(w) && d2(p.x, p.y, w.fire.x + 0.5, w.fire.y + 0.5) < HORN_HOME) {
    S.f++;
    const H = w.horn, blower = aliveId(w, H.hid);
    H.f++;
    const by = blower ? `${blower.name}'s horn` : 'the horn';
    if (!L.seen) return end(`${p.name} comes out of the grey to the hearth, following ${by}, before anyone has missed ${obj}.`, false);
    const text = `${p.name} walks in out of the fog to the hearth, following the sound of ${by}, ${hrs} after ${pron(p)} wandered off.`;
    if (H.f === 1) return end(`${text} The searchers come in one by one, and the old shell gets a peg of its own by the hearth.`, true);
    return end(text, first || L.o);
  }
  if (c.season === 3 && night && rnd(w) < LOST_COLD) {
    S.d++;
    die(w, p, 'died of cold, lost in the fog');
    end(`The searchers find ${p.name} ${where}, cold and still. The fog came down too thick, and the night was too long.`, true);
    return;
  }
  if ((!fog && !night) || hn >= LOST_MAX) {
    S.f++;
    end(`${fog ? 'Through a thin place in the fog' : 'The fog lifts, and'} ${p.name} sees the smoke of the hearth and walks home alone, ${hrs} after ${pron(p)} wandered off.`, first || L.o);
  }
}

// ---------- the fog horn ----------
// Once the fog has cost the village (a wolf out of the grey, or a child lost in it), someone brings up a great
// whelk shell from the beach and knocks off its tip. On fog days the oldest islander who can stand keeps by the
// hearth and blows it. Within earshot, nobody is alone; and someone lost can follow the sound home.
export const hornOn = (w) => !!(w.horn && w.horn.hid != null);
const heard = (w, p) => hornOn(w) && w.wx && w.wx.k === 'fog' && d2(p.x, p.y, w.fire.x + 0.5, w.fire.y + 0.5) < HORN_EAR;
function hornKeeper(w) {
  let best = null;
  for (const p of w.people) {
    if (p.dead || p.sick || p.hurt || isLost(w, p) || ageY(w, p) < 14) continue;
    if (w.goats && w.goats.hid === p.id) continue;
    if (p.haul || (p.task && (p.task.k === 'hunt' || p.task.k === 'haul'))) continue;
    if (!best || p.born < best.born || (p.born === best.born && p.id < best.id)) best = p;
  }
  return best;
}
function learnHorn(w) {
  const who = hornKeeper(w);
  if (!who) return;
  w.techs.push('foghorn');
  w.horn = { hid: null, f: 0, d: 0 };
  const why = w.lost && w.lost.n ? 'Nobody wants to go calling through the grey for a lost child again.' : 'The wolves come out of the fog, and nobody hears them until it is too late.';
  milestone(w, `${why} ${who.name} brings up a great whelk shell from the beach, knocks off its tip and blows: a low moan rolls out over the fields and into the trees. ` +
    `On fog days now someone keeps by the hearth and blows the horn, and whoever can hear it can call back. ${w.name} has a fog horn.`);
}
function hornHour(w, c) {
  const fog = !!(w.wx && w.wx.k === 'fog'), h = c.hour;
  if (!w.techs.includes('foghorn')) {
    if (fog && h === 7 && (((w.fauna && w.fauna.fa) || 0) >= 1 || (w.lost && w.lost.n >= 1 && !w.lost.cur))) learnHorn(w);
    if (!w.horn) return;
  }
  const H = w.horn, L = w.lost && w.lost.cur;
  const want = (fog && h >= 6 && h < 21) || !!(L && L.seen);
  const cur = aliveId(w, H.hid);
  let next = null;
  if (want) {
    next = cur && !cur.sick && !cur.hurt && !isLost(w, cur) ? cur : hornKeeper(w);
  }
  if (next && fog && h === 6) H.d++; // fog days the horn has been blown
  if (cur && cur !== next && cur.task && cur.task.k === 'horn') release(w, cur);
  H.hid = next ? next.id : null;
}

// ---------- the burying ground ----------
// At the first death the village walls off a quiet patch of ground nearby. Every grave has a place in
// rows inside the wall; the morning after a death the family stands at the graveside. When the rows
// are full the oldest stone has long sunk into the grass, and the newest grave is dug in its place.
function findYardSite(w) {
  let best = null, bs = 1e9;
  const { x: fx, y: fy } = w.fire;
  for (let y = 2; y < MAP - YARD_H - 2; y++) for (let x = 2; x < MAP - YARD_W - 2; x++) {
    const cx = x + YARD_W / 2, cy = y + YARD_H / 2;
    const dd = d2(cx, cy, fx + 0.5, fy + 0.5);
    if (dd < 36 || dd > 196) continue;
    let ok = true, trees = 0;
    for (let yy = y - 1; yy <= y + YARD_H && ok; yy++) for (let xx = x - 1; xx <= x + YARD_W; xx++) {
      const t = tile(w, xx, yy), inside = yy >= y && yy < y + YARD_H && xx >= x && xx < x + YARD_W;
      if (t === T.BUILD || (inside && t !== T.GRASS && t !== T.FOREST)) { ok = false; break; }
      if (inside && t === T.FOREST) trees++;
    }
    if (!ok) continue;
    const sc = Math.abs(Math.sqrt(dd) - 8) + trees * 0.7 + hash(x, y, w.seed + 13);
    if (sc >= bs || !lineOfLand(w, fx + 0.5, fy + 0.5, cx, cy)) continue;
    bs = sc; best = { x, y };
  }
  return best;
}
// the middle of grave s, in tile units
export function gravePos(yard, s) {
  return { x: yard.x + (2 + (s % GRAVE_COLS) * 3) / 8, y: yard.y + (4 + Math.floor(s / GRAVE_COLS) * 4) / 8 };
}
// the roll of names: everyone whose grave has sunk into the turf, or who sailed away, so the family
// tree keeps them. Only the Families view reads it; nothing in the step path looks at it.
function rollCall(w, g) {
  if (!w.roll) w.roll = [];
  const r = { id: g.id, n: g.n, x: g.x, b: g.b, d: g.d, why: g.why, m: g.m, f: g.f };
  if (g.pt != null) r.pt = g.pt;
  if (g.by) r.by = g.by;
  w.roll.push(r);
}
function bury(w, p, why) {
  if (!w.graves) return;
  let first = false;
  if (!w.yard) {
    const s = findYardSite(w);
    if (!s) return; // nowhere fit yet: the body is given to the sea, and the next death tries again
    for (let y = s.y; y < s.y + YARD_H; y++) for (let x = s.x; x < s.x + YARD_W; x++) {
      const i = idx(x, y);
      logsIn(w, w.wood[i]); w.wood[i] = 0;
      setTile(w, i, T.BUILD);
    }
    w.yard = { x: s.x, y: s.y, n: 0, sunk: 0 };
    first = true;
  }
  const Y = w.yard;
  const used = new Array(GRAVE_CAP).fill(false);
  for (const g of w.graves) used[g.s] = true;
  let s = used.indexOf(false), old = null;
  if (s < 0) { old = w.graves.shift(); s = old.s; Y.sunk++; rollCall(w, old); }
  const g = { id: p.id, n: p.name, x: p.sex, b: p.born, d: w.t, why, m: p.mother, f: p.father, s };
  if (p.partner != null) g.pt = p.partner;
  if (p.dd && p.dd.by) { g.by = byname(p); g.dd = deedsText(p.dd); }
  if (p.cl) g.cl = p.cl.nm; // nobody to hand the wolf-skin cloak to: buried in it
  w.graves.push(g);
  Y.n++;
  // the morning after, the family stands at the graveside
  const day = clock(w.t).day + 1;
  let kin = 0;
  const kinIds = new Set();
  for (const o of w.people) {
    if (o.dead || o === p) continue;
    if (o.id === p.partner || o.mother === p.id || o.father === p.id || p.mother === o.id || p.father === o.id ||
      sibling(o, p) || (p.home != null && o.home === p.home)) { o.mourn = [day, s]; kin++; kinIds.add(o.id); }
  }
  if (w.street) wakeCall(w, p, why, kinIds);
  if (first) {
    w.techs.push('burial');
    const dx = Y.x + YARD_W / 2 - w.fire.x, dy = Y.y + YARD_H / 2 - w.fire.y;
    const side = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : dy > 0 ? 'south' : 'north';
    const who = elder(w);
    milestone(w, `${who && who !== p ? `${who.name} walks out to a quiet patch of ground ${side} of the village and sets a ring of stones there.` : `The islanders set a ring of stones on a quiet patch of ground ${side} of the village.`} ${p.name} is laid in the earth inside it${kin ? `, and ${kin === 1 ? 'one mourner stands' : `${kin} mourners stand`} at the graveside next morning` : ''}. ${w.name} has a burying ground.`);
  } else if (old) log(w, `The oldest stone in the burying ground, ${old.n}'s, has sunk into the grass. ${p.name} is laid in the same earth.`, 'death');
  else if (Y.n === GRAVE_CAP) log(w, `The last row in the burying ground is filled. ${GRAVE_CAP} lie there now.`, 'info');
}
function mournSpot(w, p, s) {
  const g = gravePos(w.yard, s), k = p.id % 6;
  // a half ring below the grave, nearest kin in front
  return { k: 'mourn', x: Math.round((g.x - 0.5 + [0, -0.4, 0.4, -0.75, 0.75, 0][k]) * 1000) / 1000, y: Math.round((g.y - 0.5 + [0.45, 0.4, 0.4, 0.2, 0.2, 0.75][k]) * 1000) / 1000, h: 99 };
}

// ---------- deeds ----------
// Every islander keeps a tally of what they have done (p.dd: b boars, w wolves, d deer taken, f fish landed,
// g grain reaped, h roofs helped raise, l lost ones found, p wolves driven from the pen, n sick tended).
// Pass a mark and the island gives them a byname that sticks for life (p.dd.by = the DEEDS key).
const DEEDS = [
  { k: 'w', mark: 3, by: 'the Wolf-slayer' },
  { k: 'k', mark: 10, by: 'the Hunter' },     // b + d + w
  { k: 'l', mark: 2, by: 'the Finder' },
  { k: 'h', mark: 10, by: 'the Builder' },
  { k: 'f', mark: 3000, by: 'the Fisher' },
  { k: 'g', mark: 30000, by: 'the Reaper' },
  { k: 'r', mark: 3, by: 'the Swift' },       // midsummer races won
];
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
const thou = (n) => (n >= 1000 ? `${Math.floor(n / 1000)},${String(n % 1000).padStart(3, '0')}` : String(n));
export function byname(p) {
  const e = p && p.dd && p.dd.by && DEEDS.find((o) => o.k === p.dd.by);
  return e ? e.by : '';
}
export function deedsText(d) {
  if (!d) return '';
  const out = [], kill = [];
  const n = (v, one, many) => `${thou(v)} ${v === 1 ? one : many}`;
  if (d.w) kill.push(n(d.w, 'wolf', 'wolves'));
  if (d.b) kill.push(n(d.b, 'boar', 'boars'));
  if (d.d) kill.push(n(d.d, 'deer', 'deer'));
  if (kill.length) out.push('took ' + (kill.length > 1 ? kill.slice(0, -1).join(', ') + ' and ' + kill[kill.length - 1] : kill[0]));
  if (d.f) out.push('landed ' + n(d.f, 'fish', 'fish'));
  if (d.g) out.push(`reaped ${thou(d.g)} grain`);
  if (d.h) out.push('helped raise ' + n(d.h, 'roof', 'roofs'));
  if (d.l) out.push('found ' + n(d.l, 'lost one', 'lost ones') + ' in the fog');
  if (d.p) out.push('drove ' + n(d.p, 'wolf', 'wolves') + ' from the goat pen');
  if (d.u) out.push('drove the bear off with a brand ' + n(d.u, 'time', 'times'));
  if (d.n) out.push('tended the sick ' + n(d.n, 'time', 'times'));
  if (d.r) out.push('won the midsummer race ' + n(d.r, 'time', 'times'));
  if (d.s) out.push('hauled ' + n(d.s, 'stone', 'stones') + ' up to the ring');
  if (d.e) out.push('dug and lined ' + n(d.e, 'ring', 'rings') + ' of the well');
  if (d.c) out.push('carried ' + n(d.c, 'castaway', 'castaways') + ' up off the beach');
  return out.join('; ');
}
function deed(w, p, k, v = 1) {
  if (!p || p.dead || !v) return;
  const d = p.dd || (p.dd = {});
  d[k] = (d[k] || 0) + v;
  if (d.by) return;
  const kk = k === 'b' || k === 'd' ? 'k' : k, held = w.by || (w.by = {});
  for (const e of DEEDS) {
    if (e.k !== kk && !(k === 'w' && e.k === 'k')) continue;
    const have = e.k === 'k' ? (d.b || 0) + (d.d || 0) + (d.w || 0) : d[e.k] || 0;
    if (have < e.mark || held[e.k] != null) continue; // one living Fisher at a time; the name passes on at death
    d.by = e.k; held[e.k] = p.id;
    nameThem(w, p, e, have);
    return;
  }
}
// the byname is free again once its holder is dead or gone over the sea
function unname(w, p) {
  if (w.by && p.dd && p.dd.by && w.by[p.dd.by] === p.id) delete w.by[p.dd.by];
}
function nameThem(w, p, e, n) {
  const he = pron(p), him = p.sex === 'f' ? 'her' : 'him', His = poss(p)[0].toUpperCase() + poss(p).slice(1), full = `${p.name} ${e.by}`;
  const text = {
    w: `${p.name} pegs out a ${ORD[n] || `${n}th`} wolf pelt beside the others. Around the fire they have started calling ${him} ${full}, and the children hush when ${he} walks by.`,
    k: `${p.name} carries home ${poss(p)} ${ORD[n] || `${n}th`} kill. The children play at being ${full} now, with sticks for spears.`,
    l: `${p.name} has brought a second lost one home out of the fog. ${His} ears are sharper than the horn, they say. From now on it is ${full}.`,
    h: `${p.name} has had a hand in raising ${n} roofs on ${w.name}. People call ${him} ${full}, and come to ${him} first when a beam will not sit.`,
    f: `${p.name} has pulled ${thou(n)} fish out of the shallows. The others call ${him} ${full} and watch where ${he} casts.`,
    g: `${p.name} has cut and carried ${thou(n)} measures of grain in ${poss(p)} life. At harvest the others fall in behind ${full}.`,
    r: `${p.name} slaps the hazel stake and is back at the bonfire first for the ${ORD[n] || `${n}th`} midsummer, and the oak wreath goes on ${poss(p)} head before ${he} has caught ${poss(p)} breath. From now on the children call ${him} ${full}, and race each other along the paths to be next.`,
  }[e.k];
  milestone(w, text);
  if (e.k === 'w' || e.k === 'k' || e.k === 'l' || e.k === 'r') heartened(w, p, full);
}

function die(w, p, why, note = null) {
  p.dead = true;
  release(w, p);
  w.stats.deaths++; w.stats.yd++;
  if (ageY(w, p) < 2) w.stats.ybd = (w.stats.ybd || 0) + 1;
  const by = byname(p);
  unname(w, p);
  if (by) {
    const tale = deedsText(p.dd);
    milestone(w, `${p.name} ${by} ${why}, aged ${Math.floor(ageY(w, p))}. In ${poss(p)} life ${pron(p)} ${tale.replace(/; ([^;]*)$/, ' and $1').replace(/; /g, ', ')}. ${w.name} will tell of ${p.sex === 'f' ? 'her' : 'him'} at the fire.${note ? ' ' + note : ''}`);
  } else if (note) milestone(w, `${p.name} ${why}, aged ${Math.floor(ageY(w, p))}. ${note}`);
  else log(w, `${p.name} ${why}, aged ${Math.floor(ageY(w, p))}.`, 'death');
  cloakPass(w, p);
  bury(w, p, why);
  grieve(w, p);
  if (p.sex === 'f' && w.t - p.lastBirth < TICKS_PER_YEAR) motherless(w, p);
  for (const o of w.people) if (o.partner === p.id) o.partner = null;
}

// ---------- how a quiet death is told ----------
// Deaths not taken by hunger, cold, thirst or heat used to be "passed away". The cause is now read from what
// carried the risk that day: the first weeks of life, an infant's first winters, a mother's lying-in, age, or
// a mishap at the person's own trade. Variants pick by id and day, so no extra draws are made.
export const OLD_FROM = 50;          // the years start to tell after this age (was 45)
export const OLD_AGE = 60;           // dying past this counts as dying old
const LYING_IN = 30 * TICKS_PER_DAY; // a mother this soon after a birth is still lying in
const AT_WORK = {
  harvest: 'at the end of a row of sheaves', plant: 'at the end of a furrow', chop: 'under a tree at the edge of the woods',
  split: 'on the chopping block in the woodyard', build: 'against a half-raised wall', thatch: 'at the foot of a ladder',
  shore: 'on the rocks with a line in hand', herd: 'among the goats', weave: 'at the loom', pot: 'beside the kiln',
  muck: 'by the muck heap', idle: 'on the bench by the door', tale: 'by the hearth', mourn: 'at the graveside',
};
const MISHAP = {
  wood: ['was struck by a falling tree', 'was crushed under a rolling log'],
  build: ['fell from a roof beam', 'was caught under a falling post'],
  fish: ['was swept off the rocks by a big wave', 'slipped on the weed below the landing and struck the rocks'],
  hunt: ['fell into a gully tracking a deer', 'was found at the foot of a bank, a spear still in hand'],
  farm: ['cut a leg on the sickle, and the wound went bad', 'took a chill after a day in the wet fields and did not shake it'],
  herd: ['fell from the rocks after a straying goat', 'took a chill out on the grazing and did not shake it'],
};
function quietDeath(w, p, a, nb, c) {
  const v = p.id + c.day, his = poss(p);
  if (nb) {
    if (p.mw != null) return 'slipped away in the first weeks, though the healer looked in every morning';
    return ['never thrived, and slipped away in the first weeks', 'stopped feeding, and was gone in two days', 'was born too small, and did not see out the first month'][v % 3];
  }
  if (a < 2) return c.season === 3 ? 'was taken by a cough in the first winter' : c.season === 1 ? 'was taken by the summer flux' : 'fell into a fever one night and did not wake';
  if (p.sex === 'f' && p.lastBirth > p.born && w.t - p.lastBirth < LYING_IN) {
    const k = w.people.filter((o) => o.mother === p.id && !o.dead).pop();
    return `never got ${his} strength back after ${k ? `${k.name} was born` : 'the birth'}`;
  }
  if (a >= OLD_FROM) {
    const t = p.task && AT_WORK[p.task.k];
    if (p.asleep) return a >= OLD_AGE ? `died in ${his} sleep, old and full of years` : 'did not wake one morning';
    if (t) return `sat down ${t} and did not get up again`;
    return ['took to bed with a pain in the chest and was gone by morning', `felt ${his} heart give out at the end of a long day`, `went to lie down at midday and did not get up again`][v % 3];
  }
  if (a < 6) return ['took a fever and was gone in three days', 'was taken by a sudden sickness of the belly', 'wandered down to the spring pool alone and was found in the water'][v % 3];
  if (a < 14) return ['took a fever and was gone in three days', 'stepped on a thorn, and the foot swelled and went bad', 'was taken by a sudden sickness of the belly'][v % 3];
  const m = p.tr && MISHAP[p.tr];
  if (m && v % 2 === 0) return m[(v >> 1) % m.length];
  return ['was taken by a sudden fever', 'fell sick with a swelling of the throat and did not get better', 'took a wasting sickness over the season'][v % 3];
}
// the graves dug before causes were told: the islanders remember them by age at death
function retellGrave(g) {
  if (g.why !== 'passed away') return;
  const a = (g.d - g.b) / TICKS_PER_YEAR, v = g.id, his = g.x === 'f' ? 'her' : 'his';
  g.why = a < 0.12 ? 'slipped away in the first weeks' : a < 2 ? 'was taken by a fever as a baby' : a < 14 ? 'took a fever and was gone in three days'
    : a >= OLD_AGE ? `died in ${his} sleep, old and full of years` : a >= OLD_FROM ? `felt ${his} heart give out at the end of a long day`
    : ['was taken by a sudden fever', 'took a wasting sickness over the season', 'fell sick with a swelling of the throat and did not get better'][v % 3];
}

// The food a household weighs before another child: enough grain in store to see everyone through to the next
// harvest, and a cushion after it in case that harvest fails. Was a flat 250 days a head all year, which held back
// most spring births even when the harvest was weeks away and the stores would easily last. A dry spring (the
// elders fear a thin harvest) makes them want a bigger cushion. Never stricter than the old 250 days.
export const HARVEST_DOY = 80;       // the grain is usually coming in by now
const HARVEST_RUN = 20;              // days the harvest takes to bring in
const BIRTH_CUSHION = 90;            // days a head to keep past the harvest
const BIRTH_CUSHION_DRY = 160;       // ... when the spring was dry
const BIRTH_FOOD = 250;              // the most anyone asks for
export const harvestIn = (doy) => doy < HARVEST_DOY ? HARVEST_DOY - doy : doy < HARVEST_DOY + HARVEST_RUN ? 0 : HARVEST_DOY + DAYS_PER_YEAR - doy;
export function birthBar(w, doy) {
  return Math.min(BIRTH_FOOD, harvestIn(doy) + (w.harvest < 0.8 ? BIRTH_CUSHION_DRY : BIRTH_CUSHION));
}
const birthFed = (w, doy) => w.food >= w.people.length * birthBar(w, doy);
// a wife who could have a child now but for the stores (for the follow card)
export function birthWait(w, p) {
  if (p.sex !== 'f' || p.partner == null || p.wants || p.home == null) return false;
  const a = ageY(w, p);
  if (a < 18 || a > 42 || w.t - p.lastBirth < 2 * TICKS_PER_YEAR) return false;
  const dad = w.people.find((o) => o.id === p.partner);
  return !!dad && dad.home === p.home && !birthFed(w, clock(w.t).doy);
}

function lifeAndDeath(w, c) {
  const pop = w.people.length;
  const fedKids = birthFed(w, c.doy);
  const wx = w.wx ? w.wx.k : 'clear';
  const bitter = wx === 'cold' && c.season === 3; // a deep frost reaches the frail even by the fire
  const fed0 = (cheeseFed(w) ? CHEESE_GUARD : 1), fed1 = fed0 * (1 - loomCover(w) * BLANKET_GUARD); // a wedge of cheese by the fire on the bitter days, a blanket on the bed
  const guard = w.swap && (w.stats.cold || bitter) ? new Map() : null; // once blankets are swapped, each house's own beds count
  const dry = thirst(w) * SPRING_THIRST * (wx === 'heat' ? 2 : 1); // too little water carried up from the pool yesterday
  const benched = benchTonight(w, c) ? w.bench.ids : null; // who slept the night out by the long fire in the hall
  for (const p of w.people) {
    if (p.dead) continue;
    const a = ageY(w, p);
    const frail = a < 6 || a > 55;
    let risk = a >= 6 && a < 14 ? KID_RISK : 0.00003; // the falls out of the trees are counted where they happen (climbDone)
    if (dry && frail) risk += dry;
    if (a > OLD_FROM) { const k = (a - OLD_FROM) / 30; risk += k * k * k * 0.012; }
    const nb = a < 2 && newborn(w, p);
    if (nb) risk += NEWBORN_RISK * (p.mw != null && c.day - p.mw <= 1 ? mwGuard(w.heal) : 1);
    else if (a < 2) risk += INFANT_RISK;
    let fed = fed1;
    if (guard && frail && p.home != null) {
      if (!guard.has(p.home)) guard.set(p.home, houseGuard(w, w.buildings.find((b) => b.id === p.home)));
      fed = fed0 * guard.get(p.home);
    }
    if (benched && frail && benched.includes(p.id)) fed *= BENCH_GUARD;
    if (w.stats.cold && frail) risk += 0.006 * fed;
    if (bitter && frail) risk += 0.0008 * fed;
    if (wx === 'heat' && a > 65) risk += 0.0006;
    if (p.hunger > 12) risk += 0.0015 * (p.hunger - 12) * (a < 6 || a > 60 ? 2 : 1);
    let cbr = 0, orr = 0;
    if (p.cb != null) {
      if (p.cb > w.t) cbr = CB_RISK * (p.tend != null && c.day - p.tend <= 1 ? CB_TENDED : 1);
      else p.cb = undefined;
    }
    if (p.nk != null) orr = orphanDay(w, p, a);
    risk += cbr + orr;
    if (rnd(w) < risk) {
      if (cbr && cbr * 2 >= risk) { const D = childbedDeath(w, p, c); die(w, p, D.why, D.note); continue; }
      if (orr && orr * 2 >= risk) { w.cb.k++; die(w, p, p.nk === CB_GOAT ? 'could not be kept alive on goat\'s milk' : 'pined without a mother\'s milk'); continue; }
      const why = p.hunger > 12 ? 'starved' : (w.stats.cold || bitter) && frail ? 'died of the cold' : dry && frail && dry * 2 >= risk ? 'died of thirst' : wx === 'heat' && a > 65 ? 'died in the heat' : null;
      if (why === 'starved') w.stats.ysv = (w.stats.ysv || 0) + 1;
      if (why === 'died of thirst') { w.spring.d++; }
      else if (why && w.wx) w.wx.d++;
      if (nb && w.heal && w.heal.mw) w.heal.mw.l++;
      if (why) { die(w, p, why); continue; }
      const old = a >= OLD_AGE, S = w.stats;
      if (old) S.yold = (S.yold || 0) + 1;
      else if (a >= 14 && a < OLD_FROM) S.ymis = (S.ymis || 0) + 1;
      const firstOld = old && !S.olds;
      if (old) S.olds = (S.olds || 0) + 1;
      die(w, p, quietDeath(w, p, a, nb, c), firstOld ? `Nobody on ${w.name} has lived so long before. ${p.name} saw ${Math.floor(a)} winters, and the children come to look at the old ${p.sex === 'f' ? 'woman' : 'man'} laid out by the fire as if at a marvel.` : null);
    }
  }
  // births
  for (const p of w.people) {
    if (p.dead || p.sex !== 'f' || p.partner == null || p.wants || p.home == null) continue;
    const a = ageY(w, p);
    if (a < 18 || a > 42 || w.t - p.lastBirth < 2 * TICKS_PER_YEAR) continue;
    const dad = w.people.find((o) => o.id === p.partner);
    if (!dad || dad.home !== p.home) continue;
    if (w.people.filter((o) => o.home === p.home).length >= HOUSE_CAP) continue;
    if (!fedKids) continue;
    if (rnd(w) < 0.0035) {
      const k = addPerson(w, rnd(w) < 0.5 ? 'f' : 'm', 0, p.id, dad.id, p.home);
      k.x = k.px = p.x; k.y = k.py = p.y;
      const firstKid = p.lastBirth < p.born;
      p.lastBirth = w.t;
      w.stats.births++; w.stats.yb++;
      const first = w.heal && w.heal.mw ? 0 : 1, mw = midwifeBirth(w, p, dad, k, c);
      if (w.stats.births === 1) milestone(w, `${k.name}, the first child born on ${w.name}, arrives to ${p.name} and ${dad.name}.`);
      else if (hardBirth(w, p, k, mw, firstKid)) { /* told there */ }
      else if (!(mw && first)) log(w, `${p.name} and ${dad.name} welcome ${k.sex === 'f' ? 'a daughter' : 'a son'}, ${k.name}.${mw ? ` ${w.heal.nm} was with ${p.name} for the birth.` : ''}`, 'birth');
    }
  }
  w.people = w.people.filter((p) => !p.dead);
}

const sibling = (a, b) => (a.mother != null && a.mother === b.mother) || (a.father != null && a.father === b.father);
const matches = (w, f, o) => !o.dead && o.sex === 'm' && o.partner == null && ageY(w, o) >= 17 &&
  Math.abs(ageY(w, o) - ageY(w, f)) < 14 && !sibling(f, o) && f.mother !== o.id && o.mother !== f.id && !apart(w, f, o) && !inLove(w, f) && !inLove(w, o) && !vigilShy(f) && !vigilShy(o);
// one who swore to raise a roof before taking a match, and has
const roofRaised = (p) => !!p.wi && p.wi.k === 'h' && ((p.dd && p.dd.h) || 0) > p.wi.r;
function mate(w, f) {
  return w.people.find((o) => roofRaised(o) && matches(w, f, o)) || w.people.find((o) => matches(w, f, o));
}
function pairing(w) {
  for (const f of w.people) {
    if (f.dead || f.sex !== 'f' || f.partner != null || ageY(w, f) < 17) continue;
    if (rnd(w) >= (roofRaised(f) ? 0.036 : 0.012)) continue;
    const m = mate(w, f);
    if (!m) continue;
    f.partner = m.id; m.partner = f.id; f.wants = true;
    log(w, `${f.name} and ${m.name} are joined at the fire.${amberBride(w, f)}`, 'love');
  }
}

function occupants(w, id) { let n = 0; for (const p of w.people) if (!p.dead && p.home === id) n++; return n; }
function housing(w) {
  const houses = w.buildings.filter((b) => b.progress >= 1 && isHouse(b));
  // children follow their mother
  for (const p of w.people) {
    if (p.dead || p.home != null || ageY(w, p) >= 14) continue;
    const mum = w.people.find((o) => o.id === p.mother && !o.dead);
    if (mum && mum.home != null) p.home = mum.home;
  }
  // couples who want their own home take an empty one
  for (const f of w.people) {
    if (f.dead || !(f.wants || (f.home == null && f.partner != null))) continue;
    const h = houses.find((b) => occupants(w, b.id) === 0);
    if (!h) continue;
    const m = w.people.find((o) => o.id === f.partner);
    if (f.home != null) for (const k of w.people) if (!k.dead && k.mother === f.id && k.home === f.home && ageY(w, k) < 14) k.home = h.id; // the little ones come too
    f.home = h.id; f.wants = false;
    if (m) { m.home = h.id; m.wants = false; }
    log(w, `${f.name}${m ? ' and ' + m.name + ' move' : ' moves'} into a home of their own.`, 'info');
  }
  // anyone else without a roof squeezes in where there's room
  for (const p of w.people) {
    if (p.dead || p.home != null) continue;
    const h = houses.find((b) => occupants(w, b.id) < HOUSE_CAP - 1);
    if (h) p.home = h.id;
  }
}

// Making room. A wife and husband found sleeping under two roofs come together under one (his bedding goes to her
// house if there is space, hers and the little ones' to his, or they ask for a house of their own). A house full to
// the door with a young couple in it, who could have a child but have no space to lay one, sends one grown, unpaired
// housemate across to a house with room; if no house has room, that one asks the builders for a roof. One move a day.
export const LEAVE_AGE = 16; // old enough to sleep at another fire
const LEAVE_OLD = 50;        // the old stay by their own hearth
function homesDay(w, c) {
  const houses = w.buildings.filter((b) => b.progress >= 1 && isHouse(b));
  if (!houses.length) return;
  const n = new Map();
  for (const b of houses) n.set(b.id, 0);
  for (const p of w.people) if (!p.dead && p.home != null && n.has(p.home)) n.set(p.home, n.get(p.home) + 1);
  const head = (id) => { // the eldest grown islander under that roof
    let h = null;
    for (const o of w.people) if (!o.dead && o.home === id && ageY(w, o) >= 14 && (!h || o.born < h.born)) h = o;
    return h;
  };
  for (const f of w.people) {
    if (f.dead || f.sex !== 'f' || f.partner == null || f.home == null || f.wants || !n.has(f.home)) continue;
    const m = aliveId(w, f.partner);
    if (!m || m.wants || m.home == null || m.home === f.home || !n.has(m.home)) continue;
    const kids = w.people.filter((o) => !o.dead && o.mother === f.id && o.home === f.home && ageY(w, o) < 14);
    if (n.get(f.home) < HOUSE_CAP) {
      n.set(m.home, n.get(m.home) - 1); n.set(f.home, n.get(f.home) + 1);
      m.home = f.home;
      log(w, `${m.name} carries ${poss(m)} bedding across to ${f.name}'s house. Husband and wife sleep under one roof now.`, 'love');
    } else if (n.get(m.home) + 1 + kids.length <= HOUSE_CAP) {
      n.set(f.home, n.get(f.home) - 1 - kids.length); n.set(m.home, n.get(m.home) + 1 + kids.length);
      for (const k of kids) k.home = m.home;
      f.home = m.home;
      log(w, `${f.name} moves across to ${m.name}'s house${kids.length ? ' with the little ones' : ''}. Husband and wife sleep under one roof now.`, 'love');
    } else {
      f.wants = true;
      log(w, `${f.name} and ${m.name} live under two roofs, and both are full. They ask the builders for a house of their own.`, 'info');
    }
    w.stats.yjn = (w.stats.yjn || 0) + 1;
    return;
  }
  if (childrenHome(w, c, houses, n, head)) return;
  for (const f of w.people) {
    if (f.dead || f.sex !== 'f' || f.partner == null || f.home == null || f.wants || n.get(f.home) !== HOUSE_CAP) continue;
    const a = ageY(w, f);
    if (a < 18 || a > 40 || w.t - f.lastBirth < TICKS_PER_YEAR) continue;
    const m = aliveId(w, f.partner);
    if (!m || m.home !== f.home) continue;
    // their own grown children go first, then the eldest of the other grown housemates
    let o = null, ok = null;
    for (const q of w.people) {
      if (q.dead || q.home !== f.home || q === f || q === m || q.partner != null || q.wants) continue;
      const qa = ageY(w, q);
      if (qa < LEAVE_AGE || qa > LEAVE_OLD) continue;
      if (w.people.some((k) => !k.dead && k.mother === q.id && k.home === q.home && ageY(w, k) < FOSTER_AGE)) continue; // a mother does not leave her little ones
      const own = q.mother === f.id || q.father === m.id;
      if (!o || (own && !ok) || (own === !!ok && q.born < o.born)) { o = q; ok = own; }
    }
    if (!o) continue;
    let to = null;
    // the least crowded house with room, but an empty one only if there is nothing else: a new couple will want it
    const fill = (b) => (n.get(b.id) === 0 ? HOUSE_CAP : n.get(b.id));
    for (const b of houses) if (b.id !== f.home && n.get(b.id) < HOUSE_CAP - 1 && (!to || fill(b) < fill(to))) to = b;
    const was = ok ? `${o.mother === f.id ? 'mother' : 'father'}'s` : `${f.name}'s`;
    if (to) {
      const h = head(to.id);
      o.home = to.id;
      log(w, `${o.name} rolls up ${poss(o)} bedding and moves across to ${h ? `${h.name}'s house` : 'an empty house'}: there are ${HOUSE_CAP} under ${was} roof, and no room left for a cradle.`, 'info');
    } else {
      o.wants = true;
      log(w, `There are ${HOUSE_CAP} under ${was} roof and no room in any house on ${w.name}. ${o.name} is grown, and asks the builders for a roof of ${poss(o)} own.`, 'info');
    }
    o.lv = c.year;
    w.stats.ylv = (w.stats.ylv || 0) + 1;
    return;
  }
}

// Children. A little one sleeping apart from a living mother goes back to her fire if there is room under her roof.
// A house where nobody grown (LEAVE_AGE or over) sleeps any more, with little ones in it, gives them up to be fostered:
// all its children together if they fit, else the little ones, else the youngest alone; to kin first (father, a grown
// brother or sister, a grandparent), then to the house with a grown-up and room that has the fewest under its roof.
// Teenagers left on their own keep the house. One move a day; p.fo who took them in, p.fy the year.
const FOSTER_AGE = 14;       // under this a child cannot keep a house alone
function childrenHome(w, c, houses, n, head) {
  for (const k of w.people) {
    if (k.dead || k.home == null || !n.has(k.home) || ageY(w, k) >= FOSTER_AGE) continue;
    const mum = aliveId(w, k.mother);
    if (!mum || mum.home == null || mum.home === k.home || !n.has(mum.home) || n.get(mum.home) >= HOUSE_CAP || ageY(w, mum) < LEAVE_AGE) continue;
    n.set(k.home, n.get(k.home) - 1); n.set(mum.home, n.get(mum.home) + 1);
    k.home = mum.home; k.fo = k.fy = undefined;
    log(w, `${k.name} goes back across to ${poss(k)} mother ${mum.name}'s house, and sleeps by ${poss(mum)} fire again.`, 'love');
    return true;
  }
  const grownIn = new Set();
  for (const o of w.people) if (!o.dead && o.home != null && ageY(w, o) >= LEAVE_AGE) grownIn.add(o.home);
  for (const b of houses) {
    if (!n.get(b.id) || grownIn.has(b.id)) continue;
    const kids = w.people.filter((o) => !o.dead && o.home === b.id).sort((x, y) => y.born - x.born || x.id - y.id); // youngest first
    const little = kids.filter((o) => ageY(w, o) < FOSTER_AGE);
    if (!little.length) continue;
    // kin: what the grown islander is to these children (0 father, 1 brother or sister, 2 grandparent), or -1
    const grave = (id) => (id == null ? null : (w.graves || []).find((g) => g.id === id) || null);
    const parentsOf = (id) => { const o = aliveId(w, id), g = o ? null : grave(id); return o ? [o.mother, o.father] : g ? [g.m, g.f] : []; };
    const rel = (o) => {
      let r = -1;
      for (const k of kids) {
        if ((k.father != null && o.id === k.father) || (k.mother != null && o.id === k.mother)) return 0;
        if ((k.mother != null && o.mother === k.mother) || (k.father != null && o.father === k.father)) r = 1;
        else if (r < 0 && (parentsOf(k.mother).includes(o.id) || parentsOf(k.father).includes(o.id))) r = 2;
      }
      return r;
    };
    let pick = null;
    for (const group of [kids, little, little.slice(0, 1)]) {
      let best = null, bs = 1e9;
      for (const o of w.people) { // kin with a roof and room
        if (o.dead || o.home == null || o.home === b.id || !n.has(o.home) || ageY(w, o) < LEAVE_AGE || n.get(o.home) + group.length > HOUSE_CAP) continue;
        const r = rel(o);
        if (r < 0) continue;
        const s = r * 10 + n.get(o.home);
        if (s < bs) { bs = s; best = { to: o.home, by: o, r }; }
      }
      if (!best) { // anyone grown with room by the fire
        let to = null;
        for (const h of houses) if (h.id !== b.id && grownIn.has(h.id) && n.get(h.id) + group.length <= HOUSE_CAP && (!to || n.get(h.id) < n.get(to.id))) to = h;
        if (to) best = { to: to.id, by: head(to.id), r: -1 };
      }
      if (best && best.by) { pick = { ...best, group }; break; }
    }
    if (!pick) continue;
    const { to, by, r, group } = pick, one = group.length === 1, k0 = group[0];
    const names = one ? k0.name : group.slice(0, -1).map((o) => o.name).join(', ') + ' and ' + group[group.length - 1].name;
    const them = one ? (k0.sex === 'f' ? 'her' : 'him') : 'them', their = one ? poss(k0) : 'their';
    const mg = grave(k0.mother), lost = mg ? ` since ${their} mother ${mg.n} died` : '';
    const word = r === 0 ? (by.sex === 'f' ? 'mother' : 'father') : r === 1 ? (by.sex === 'f' ? 'sister' : 'brother') : r === 2 ? (by.sex === 'f' ? 'grandmother' : 'grandfather') : null;
    for (const o of group) { n.set(b.id, n.get(b.id) - 1); n.set(to, n.get(to) + 1); o.home = to; o.fo = by.id; o.fy = c.year; }
    w.stats.yfo = (w.stats.yfo || 0) + group.length;
    const first = !w.stats.fos;
    w.stats.fos = (w.stats.fos || 0) + group.length;
    const said = `${names} ${one ? 'has' : 'have'} slept with nobody grown under ${their} roof${lost}.`;
    const own = w.people.some((o) => !o.dead && o.home === to && (o.mother === by.id || o.father === by.id) && ageY(w, o) < LEAVE_AGE);
    const el = elder(w), self = first && el === by;
    const took = (self ? `${pron(by)[0].toUpperCase()}${pron(by).slice(1)}` : word ? `${by.name}, ${their} ${word},` : `${by.name} has room by the fire and`) +
      (word || self ? ` takes ${them} home to ${poss(by)} own fire.` : ` takes ${them} in${own ? `, to be raised with ${poss(by)} own` : ''}.`);
    const left = n.get(b.id) ? '' : ' The house stands empty.';
    if (first && el) milestone(w, `${said} ${el.name}${self && word ? `, ${their} ${word},` : ''} will not have it: no child of ${w.name} is to sleep by a cold hearth. ${took} From now on a child left with nobody grown at home is taken in by kin, or by whoever has room.${left}`);
    else log(w, `${said} ${took}${left}`, 'love');
    return true;
  }
  return false;
}

// Homes are only ever handed out and couples only start wanting one at the daily reckoning, so once
// nobody needs a house this hour, nobody will until the next.
function needHouse(w) {
  const c = cacheOf(w);
  if (c.nhT === w.t && !c.nh) return false;
  c.nhT = w.t;
  c.nh = w.people.some((p) => !p.dead && (p.home == null || p.wants));
  return c.nh;
}
// This hour's ripe fields, fallow fields and unfinished buildings, in their usual order. During the
// villagers' hour fields only leave these states (or are added, which rebuilds the lists), so callers
// re-check the state and get the same answer a sweep of every field would give.
function workLists(w) {
  const c = cacheOf(w);
  if (c.wt !== w.t || c.wf !== w.fields.length || c.wb !== w.buildings.length) {
    c.wt = w.t; c.wf = w.fields.length; c.wb = w.buildings.length;
    c.ripe = []; c.fallow = []; c.raw = [];
    const frozen = w.wx && w.wx.k === 'cold'; // nobody sows the frost-black rows again while the cold holds
    for (const f of w.fields) if (f.stage === 'ripe') c.ripe.push(f); else if (f.stage === 'fallow' && f.sa == null && f.rs == null && !(frozen && f.fr != null)) c.fallow.push(f);
    for (const b of w.buildings) if (b.progress < 1) c.raw.push(b);
  }
  return c;
}
const isHouse = (b) => b.kind !== 'granary';
// how much food can be kept dry: a little in every house, a lot in each granary
export function storeCap(w) {
  let n = 0;
  for (const b of w.buildings) if (b.progress >= 1) n += b.kind === 'granary' ? GRANARY_CAP : HOME_STORE;
  return n;
}
function needGranary(w) {
  if (!w.techs.includes('granary')) return false;
  const c = cacheOf(w);
  if (c.gb !== w.buildings.length) { c.gb = w.buildings.length; c.g = 0; for (const b of w.buildings) if (b.kind === 'granary') c.g++; }
  return c.g < 1 + Math.floor(w.people.length / 12) && w.food >= storeCap(w) * 0.85;
}
// grain left out in the open heap: another granary goes up whenever a granary's worth lies out, until the stores
// can keep a year of bread dry for everyone.
// w.heap { n granaries raised for the heap, m tick first, nm who said so }; null until the first.
function heapGranary(w) {
  if (!w.techs.includes('granary')) return false;
  const cap = storeCap(w);
  return w.food - cap >= GRANARY_CAP && cap < w.people.length * DAYS_PER_YEAR;
}
function heapTold(w, p) {
  const open = Math.round(w.food - storeCap(w));
  if (!w.heap) {
    w.heap = { n: 1, m: w.t, nm: p.name };
    milestone(w, `${p.name} pulls the sacking off the heap behind the granaries. A hand's depth down the grain is grey and warm and smells of mould, ` +
      `and mice run out of it: ${open.toLocaleString()} grain lying out under the sky. ${p.name} says a harvest the stores cannot hold is a harvest half lost, ` +
      `and sinks posts for another granary that same day. From now on, whenever a granary's worth of grain lies out in the open, ${w.name} builds another to hold it.`);
  } else {
    w.heap.n++;
    log(w, `${open.toLocaleString()} grain lies rotting in the open heap. ${p.name} sinks posts for another granary.`, 'info');
  }
}
function woodTarget(w) { return HOUSE_COST * 2 + w.buildings.length * 25; }

// ---------- the woodyard ----------
// w.wy { x, y left end of three tiles in a row, lg logs carried in and not yet split, fw split firewood,
//   gr green timber stacks [[day stacked, amount], ...] oldest first, in logs carried ever, sp split ever, ss timber
//   seasoned ever, wet wood spoiled by rain ever, yw this year, ys split this year, sh woodshed (null none planned,
//   0..1 going up, 1 standing), bt seasoned timber burnt on the hearths ever, bw year that was last told, wt year
//   the rain was last told }. Null until the yard is staked out at a daily reckoning.
// Felled trees come home on the shoulder (p.lg), a few cuts at a time. At the yard idle hands, the woodcutters
// first, split them at the block into firewood for the hearths or timber for building. Timber is stacked green and
// seasons a year before the builders may take it. Wood from land cleared for fields and buildings is dragged in by
// the village. Rain on the open stacks spoils a little of them until the builders roof the yard over.
export const WY_W = 4;      // tiles along the yard: the block and logs, firewood, green timber, seasoned timber
const LOG_LOAD = 8;         // logs one islander carries home at a time
const SPLIT_LOGS = 6;       // logs split at one sitting
const SPLIT_H = 2;          // hours at the block
export const SEASON_DAYS = DAYS_PER_YEAR;
const STACK_DAYS = 30;      // timber split within this many days goes on the same stack
const WY_WET = 0.0015;      // share of open firewood and green timber spoiled on a wet day (half that in snow)
const TIMBER_HOLD = 4;      // x the builders' want: past this, spare logs go to the firewood
const FUEL_DAYS = 100;      // the yard keeps firewood for this many winter days in every house
const FUEL_SPARE = 40;      // and this much more for the bonfire, the kiln, the wakes and the watch
const SHED_AT = 80;   // wood lost to the rain before the village roofs the yard
const SHED_COST = 12;       // seasoned timber in the posts and roof
const SHED_WORK = 24;       // hours
const r2 = (x) => Math.round(x * 100) / 100;
export const wyGreen = (Y) => { let s = 0; for (const g of Y.gr) s += g[1]; return r2(s); };
const housesUp = (w) => { let n = 0; for (const b of w.buildings) if (isHouse(b) && b.progress >= 1) n++; return n; };
export const fuelTarget = (w) => Math.round((housesUp(w) * FUEL_PER_HOUSE * FUEL_DAYS + FUEL_SPARE) * (spellKnown(w) && w.clim.k === 'hard' ? SPELL_FUEL : 1));
export const timberTarget = (w) => HOUSE_COST * 4 + w.buildings.length * 6;
// wood felled or dragged in; before there is a yard it goes straight on the pile
function logsIn(w, n) {
  if (!n) return;
  if (w.wy) { w.wy.lg = r2(w.wy.lg + n); w.wy.in = r2(w.wy.in + n); } else w.timber = r2(w.timber + n);
}
// blubber and the like, ready to burn
function fuelIn(w, n) {
  if (w.wy) w.wy.fw = r2(w.wy.fw + n); else w.timber = r2(w.timber + n);
}
// what the fires may take: the split firewood and any logs still waiting at the block
export const fuelOf = (w) => (w.wy ? w.wy.fw + w.wy.lg : w.timber);
function burnFuel(w, n) {
  if (!w.wy) { w.timber = Math.max(0, r2(w.timber - n)); return; }
  const Y = w.wy, a = Math.min(Y.fw, n);
  Y.fw = r2(Y.fw - a);
  Y.lg = Math.max(0, r2(Y.lg - (n - a)));
}
// the winter hearths: firewood, then logs, and when both are gone the seasoned timber meant for building
function hearths(w, need, c) {
  if (!w.wy) {
    if (w.timber >= need) { w.timber = r2(w.timber - need); return true; }
    w.timber = 0; return false;
  }
  const Y = w.wy;
  let left = need;
  const a = Math.min(Y.fw, left); Y.fw = r2(Y.fw - a); left = r2(left - a);
  const b = Math.min(Y.lg, left); Y.lg = r2(Y.lg - b); left = r2(left - b);
  if (left > 0 && w.timber > 0) {
    const t = Math.min(w.timber, left);
    w.timber = r2(w.timber - t); left = r2(left - t); Y.bt = r2(Y.bt + t);
    if (Y.bw !== c.year) { Y.bw = c.year; log(w, 'The firewood stack is gone. The seasoned timber meant for building goes on the hearths, a beam at a time.', 'bad'); }
  }
  return left <= 0;
}
// short of wood: the firewood (with the logs) under what the hearths want, or the timber (with the green stacks)
// under what the builders want
function woodShort(w, k) {
  const Y = w.wy;
  if (!Y) return w.timber < woodTarget(w) * k;
  return Y.fw + Y.lg < fuelTarget(w) * k || w.timber + wyGreen(Y) < timberTarget(w) * k;
}
function wySite(w) {
  let best = null, bs = 1e9;
  const { x: fx, y: fy } = w.fire;
  for (let y = 2; y < MAP - 2; y++) for (let x = 2; x < MAP - 2 - WY_W; x++) {
    const dd = d2(x + 1, y, fx, fy);
    if (dd < 16 || dd > 100) continue;
    let ok = true, wood = 0;
    for (let k = 0; k < WY_W && ok; k++) {
      const tt = tile(w, x + k, y), i = idx(x + k, y);
      if ((tt !== T.GRASS && tt !== T.FOREST) || isStool(w, i) || nearBuild(w, x + k, y, 1) || onStreet(w, x + k, y)) ok = false;
      if (tt === T.FOREST) wood++;
    }
    if (!ok) continue;
    const sc = Math.abs(Math.sqrt(dd) - 6) + wood + hash(x, y, w.seed + 41) * 2;
    if (sc >= bs || !lineOfLand(w, fx + 0.5, fy + 0.5, x + 1.5, y + 0.5)) continue;
    bs = sc; best = { x, y };
  }
  return best;
}
function wyFound(w, c) {
  const s = wySite(w);
  if (!s) return;
  for (let k = 0; k < WY_W; k++) { const i = idx(s.x + k, s.y); w.timber = r2(w.timber + w.wood[i]); w.wood[i] = 0; setTile(w, i, T.BUILD); }
  w.wy = { x: s.x, y: s.y, lg: 0, fw: 0, gr: [], in: 0, sp: 0, ss: 0, wet: 0, yw: 0, ys: 0, sh: null, bt: 0, bw: -1, wt: -1, sk: null, fi: null, fn: 0, fx: 0, fb: 0, fl: -1 };
  const ld = elder(w);
  log(w, `${ld ? ld.name : 'The eldest'} paces out a woodyard ${sideOf(w, s.x + 1, s.y)} of the hearth, with a chopping block of oak at one end. From now on felled trees are carried in on the shoulder and split there: firewood for the hearths, and timber stacked to season a year before it is built with. The old woodpile is all dry; it goes to the builders.`, 'good');
}
function splitTask(w, p) {
  const Y = w.wy;
  if (!Y || Y.lg < 2) return null;
  const slots = Math.min(WY_W, Math.max(1, Math.floor(Y.lg / SPLIT_LOGS)));
  for (let k = 0; k < slots; k++) if (w.res['wy' + k] == null) return { k: 'split', key: 'wy' + k, x: Y.x + k, y: Y.y, h: SPLIT_H };
  return null;
}
function shedTask(w, c) {
  const Y = w.wy;
  if (!Y || Y.sh == null || Y.sh >= 1 || w.res.wysh != null) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'storm' || wx === 'snow') return null;
  return { k: 'shed', key: 'wysh', x: Y.x + 1, y: Y.y, h: 4 };
}
function wyDone(w, p, t, c, pop) {
  const Y = w.wy;
  if (!Y) return;
  if (t.k === 'logs') {
    const n = p.lg || 0;
    p.lg = undefined;
    if (!n) return;
    Y.lg = r2(Y.lg + n); Y.in = r2(Y.in + n);
    pop('+' + n + ' logs', 'wood');
  } else if (t.k === 'split') {
    const n = Math.min(Y.lg, SPLIT_LOGS);
    if (n <= 0) return;
    Y.lg = r2(Y.lg - n); Y.sp = r2(Y.sp + n); Y.ys = r2(Y.ys + n);
    const fuel = Y.fw, ft = fuelTarget(w), timb = w.timber + wyGreen(Y), tt = timberTarget(w);
    // the hearths first in winter or when the stack is low; then timber while the builders are short; then the
    // hearths up to what they want; past that, timber to season, until there is four years of building in hand
    const toFire = c.season === 3 || fuel < ft / 2 ? true : timb < tt ? false : fuel < ft ? true : timb >= tt * TIMBER_HOLD;
    if (toFire) { Y.fw = r2(Y.fw + n); pop('+' + n + ' firewood', 'wood'); return; }
    const last = Y.gr[Y.gr.length - 1];
    if (last && c.day - last[0] < STACK_DAYS) last[1] = r2(last[1] + n);
    else Y.gr.push([c.day, n]);
    pop('+' + n + ' green', 'wood');
  } else if (t.k === 'shed') {
    if (Y.sh == null || Y.sh >= 1) return;
    Y.sh = Math.min(1, Math.round((Y.sh + 4 / SHED_WORK) * 1000) / 1000);
    pop('+' + Math.round(Y.sh * 100) + '%', 'build');
    if (Y.sh < 1) return;
    if (w.techs.includes('woodshed')) { log(w, `${p.name} pegs down the last of the new thatch. The woodshed is roofed again over the stacks.`, 'good'); return; }
    w.techs.push('woodshed');
    milestone(w, `${p.name} pegs the last bundle of thatch onto the long low roof over the woodyard. The firewood and the green timber are stacked under it out of the rain, open at the sides for the wind to go through. Nothing more rots at the bottom of the stacks. ${w.name} has a woodshed.`);
  }
}
function wyDay(w, c) {
  if (w.wy === null) { wyFound(w, c); return; }
  const Y = w.wy;
  if (c.doy === 0) { Y.yw = 0; Y.ys = 0; }
  // a stack split a year ago is seasoned: the builders may have it
  while (Y.gr.length && c.day - Y.gr[0][0] >= SEASON_DAYS) {
    const [d, n] = Y.gr.shift();
    w.timber = r2(w.timber + n); Y.ss = r2(Y.ss + n);
    if (n >= 10) log(w, `The timber stacked last ${SEASONS[Math.floor((d % DAYS_PER_YEAR) / DAYS_PER_SEASON)].toLowerCase()} has seasoned. ${Math.round(n)} goes to the builders, dry and light.`, 'info');
  }
  // rain on the open stacks
  const wx = w.wx ? w.wx.k : 'clear';
  if (!(Y.sh >= 1) && (wx === 'rain' || wx === 'storm' || wx === 'snow')) {
    const f = wx === 'snow' ? WY_WET / 2 : WY_WET;
    let lost = Y.fw * f;
    Y.fw = r2(Y.fw - Y.fw * f);
    for (const g of Y.gr) { lost += g[1] * f; g[1] = r2(g[1] - g[1] * f); }
    lost = r2(lost);
    Y.wet = r2(Y.wet + lost); Y.yw = r2(Y.yw + lost);
    if (Y.wet >= SHED_AT / 3 && Y.wt < 0) { Y.wt = c.year; log(w, 'Water has got into the woodyard. The bottom of every stack is black and soft, and the green timber has a grey bloom on it.', 'bad'); }
  }
  // the builders are told to roof it over
  if (Y.sh == null && Y.wet >= SHED_AT && w.timber >= SHED_COST + HOUSE_COST && c.season <= 2) {
    w.timber = r2(w.timber - SHED_COST); Y.sh = 0;
    log(w, `${Math.round(Y.wet)} wood has rotted in the open stacks. Posts are sunk at the woodyard for a roof.`, 'info');
  }
  // a hot summer: a spark off the hearths may settle in the dry bark at the foot of the stacks some afternoon
  if (!Y.fi && Y.sk == null && c.year >= BLAZE_YEAR && c.season === 1 && wx === 'heat' && w.wx.n >= 2 && Y.fw + wyGreen(Y) >= 40 &&
    rnd(w) < YARD_SPARK * (w.wx.n >= 4 ? 2 : 1) * (Y.fb ? YARD_TROUGH_SPARK : 1)) Y.sk = w.t + 12 + ri(w, 8);
}

// ---------- fire in the woodyard ----------
// Split wood stacked high and bone dry is the driest thing on the island. In a heatwave a spark off a hearth can
// settle in the bark at the foot of the stacks, and a wildfire that reaches the yard sets it going too. It burns a
// share of every stack each hour; the shed roof can catch, and sparks blow into the grass and trees by it. Anyone
// able runs with water and green branches (night or day: it is in the village), and rain puts it out. After the
// first fire a water trough stands at the yard: fewer sparks catch, and the beaters have water to hand.
// Y.sk the hour a spark catches, Y.fi { at, h hours, seen, src 0 spark | 1 wildfire, fw/gr/tm/lg burnt, sh roof
// lost, hands [ids] }, Y.fn fires ever, Y.fx wood burnt ever, Y.fb trough (0 none, 1 standing), Y.fl last fire out.
const YARD_SPARK = 0.008;     // chance per heatwave day from the 2nd (twice from the 4th) that a spark catches
const YARD_TROUGH_SPARK = 0.3; // x this once the trough stands and the stacks are pulled apart
const YARD_BURN = 0.05;       // share of each stack burnt an hour
const YARD_TIMBER = 3;        // hours before the seasoned timber at the end of the row catches
const YARD_ROOF = 0.08;       // chance an hour the shed thatch catches
const YARD_LEAP = 0.015;     // chance an hour sparks light the grass or trees beside the yard
const YARD_CATCH = 0.12;      // chance an hour a wildfire beside the yard sets the stacks alight
const YARD_BEAT = 0.07;       // chance an hour each beater at the yard puts it out
const YARD_HANDS = 8;         // more than this only get in each other's way
const YARD_HOURS = 30;        // it burns itself out
const YARD_SCALD = 0.002;
export const yardFire = (w) => !!(w.wy && w.wy.fi);
function yardLight(w, src) {
  const Y = w.wy;
  Y.sk = null;
  Y.fi = { at: w.t, h: 0, seen: 0, src, fw: 0, gr: 0, tm: 0, lg: 0, sh: 0, hands: [] };
  Y.fn = (Y.fn || 0) + 1;
}
function yardFireHour(w, c) {
  const Y = w.wy, F = Y.fi, wx = w.wx ? w.wx.k : 'clear';
  const night = c.hour >= 22 || c.hour < 6;
  F.h++;
  if (!F.seen && F.h >= (night ? 2 : 1)) {
    F.seen = 1;
    const who = elder(w), first = Y.fn === 1;
    const how = F.src ? 'The wildfire has reached the woodyard. The firewood stack is alight'
      : night ? `${who ? who.name : 'Someone'} wakes to a red light on the thatch and the crack of burning wood. The woodyard is alight`
        : 'Smoke is pouring off the woodyard. A spark has caught in the dry bark at the foot of the firewood stack, and the stack is alight';
    const text = `${how}. ${first ? `Nobody on ${w.name} has seen a fire they did not light themselves this close to the houses. ` : ''}Everyone runs for water and green branches.`;
    if (first) milestone(w, text); else log(w, text, 'bad');
  }
  // the hour's burning
  const f = YARD_BURN * (wx === 'heat' ? 1.3 : BLAZE_DOUSE[wx] ? 0.5 : 1);
  const a = r2(Y.fw * f), l = r2(Y.lg * f);
  Y.fw = r2(Y.fw - a); Y.lg = r2(Y.lg - l); F.fw = r2(F.fw + a); F.lg = r2(F.lg + l);
  let g = 0;
  for (const s of Y.gr) { const b = r2(s[1] * f); s[1] = r2(s[1] - b); g += b; }
  F.gr = r2(F.gr + g);
  if (F.h >= YARD_TIMBER && w.timber > 0) { const b = r2(w.timber * f * 0.6); w.timber = r2(w.timber - b); F.tm = r2(F.tm + b); }
  Y.fx = r2((Y.fx || 0) + a + l + g);
  if (Y.sh >= 1 && rnd(w) < YARD_ROOF) {
    Y.sh = 0.4; F.sh = 1;
    log(w, 'The flames run up the posts into the woodshed thatch. The roof goes up in a roar of sparks and falls in on the stacks.', 'bad');
  }
  // sparks on the wind
  if (rnd(w) < YARD_LEAP * (BLAZE_WX[wx] ?? 1)) {
    const ring = [];
    for (let dx = -1; dx <= WY_W; dx++) for (const dy of [-1, 0, 1]) {
      const x = Y.x + dx, y = Y.y + dy;
      if (!inMap(x, y) || (dy === 0 && dx >= 0 && dx < WY_W)) continue;
      const i = idx(x, y), tt = w.tiles[i];
      if (tt === T.FOREST || tt === T.GRASS) ring.push(i);
    }
    if (ring.length) yardLeap(w, ring[ri(w, ring.length)]);
  }
  // put out: by the rain, by the beaters at the yard last hour, or there is nothing left to burn
  const n = F.gd || 0;
  F.gd = 0;
  const douse = BLAZE_DOUSE[wx] || 0;
  if (douse && rnd(w) < douse) return yardOut(w, 'rain');
  const beat = YARD_BEAT * (Y.fb ? 2 : 1);
  for (let k = 0; k < n; k++) if (rnd(w) < beat) return yardOut(w, 'beaten');
  if (F.h >= YARD_HOURS || Y.fw + Y.lg + wyGreen(Y) < 3) return yardOut(w, 'burnt');
}
// sparks from the yard light a tile beside it: into the wildfire if one is burning, or a new one
function yardLeap(w, i) {
  const B = w.blaze;
  if (B && B.cur) {
    if (!B.cur.b.some((e) => e[0] === i)) B.cur.b.push([i, blazeHours(w, i)]);
    return;
  }
  blazeStart(w, i, false, 0, true);
}
function yardOut(w, how) {
  const Y = w.wy, F = Y.fi;
  Y.fi = null; Y.fl = w.t;
  const hrs = F.h, first = Y.fn === 1;
  const head = how === 'rain' ? `Rain puts out the fire in the woodyard after ${plural(hrs, 'hour', 'hours')}.`
    : how === 'beaten' ? `The fire in the woodyard is beaten out after ${plural(hrs, 'hour', 'hours')}.`
      : `The fire in the woodyard burns itself out after ${plural(hrs, 'hour', 'hours')}.`;
  const lost = [];
  if (F.fw + F.lg >= 1) lost.push(`${Math.round(F.fw + F.lg)} firewood`);
  if (F.gr >= 1) lost.push(`${Math.round(F.gr)} green timber`);
  if (F.tm >= 1) lost.push(`${Math.round(F.tm)} seasoned timber`);
  let text = head + (lost.length ? ` ${Cap(andJoin(lost.join('; ')))} went up in smoke${F.sh ? ', and the woodshed roof with it' : ''}.` : '');
  const names = F.hands.map((id) => aliveId(w, id)).filter(Boolean);
  if (names.length) {
    const top = names.slice(0, 3).map((p) => p.name), more = names.length - top.length;
    text += ` ${andJoin((more ? top.concat([`${more} more`]) : top).join('; '))} threw water and beat at the stacks until it was out.`;
  }
  if (first || F.sh || F.fw + F.lg + F.gr + F.tm >= 150) milestone(w, text); else log(w, text, 'bad');
  if (!Y.fb) {
    Y.fb = 1;
    const who = elder(w);
    milestone(w, `${who ? who.name : 'The eldest'} walks round the black stumps of the stacks and says it will not happen twice. A log is hollowed into a long trough and set at the end of the woodyard, and the children fill it from the spring every hot evening. ` +
      `The stacks are pulled a stride apart, and nobody tips the hearth ashes out on the side of the yard any more.`);
  }
}
// someone able runs to the burning yard with water and a green branch; a few at a time, the rest keep clear
function yardFight(w, p) {
  const Y = w.wy, F = Y.fi;
  const cc = cacheOf(w);
  if (!cc.yardAt || cc.yardAt.t !== w.t) cc.yardAt = { t: w.t, n: 0 };
  const G = cc.yardAt;
  const mine = p.task && p.task.k === 'yfire';
  if (!mine && G.n >= YARD_HANDS) return false;
  G.n++;
  if (!mine) {
    release(w, p);
    const k = G.n - 1, side = k & 1 ? -0.6 : 1.1;
    p.task = { k: 'yfire', x: Math.round((Y.x + ((k >> 1) % WY_W) - 0.5 + 0.5) * 100) / 100, y: Math.round((Y.y + side - 0.5) * 100) / 100, h: 99 };
  }
  p.asleep = false;
  if (!walk(w, p, p.task.x + 0.5, p.task.y + 0.5)) return true;
  F.gd = (F.gd || 0) + 1;
  if (!F.hands.includes(p.id)) F.hands.push(p.id);
  if (rnd(w) < YARD_SCALD) {
    p.hurt = w.t + 4 * TICKS_PER_DAY;
    log(w, `${p.name} gets too close to the burning stack and staggers back with ${poss(p)} hands burnt.`, 'bad');
    release(w, p);
  }
  return true;
}
function needFields(w) {
  const expect = soilWorth(w) * FIELD_YIELD * 0.9;
  const pop = w.people.length;
  if (w.lea && w.lea.y > 0) return false; // fields lie resting this year: nobody breaks new ground beside them
  if (w.muck && w.food >= pop * DAYS_PER_YEAR * SOIL_STORES) return false; // the stores are deep enough: no new ground broken
  if (w.muck && w.muck.fy === clock(w.t).year && w.muck.fn >= SOIL_NEW + Math.floor(pop / 10)) return false; // enough new ground for one year
  return expect < pop * DAYS_PER_YEAR * 1.3 || (w.food < pop * 120 && w.fields.length < pop * 2.5);
}

function release(w, p) {
  if (p.task && p.task.sea && w.canoe) { // called in off the water: back on the beach at once
    p.x = w.canoe.bx + 0.5; p.y = w.canoe.by + 0.5; w.canoe.at = null;
  }
  if (p.task && p.task.k === 'wrack' && p.task.b === 1) wrackDone(w, p, p.task, () => {}); // called in with a full basket: it is tipped on the field on the way home
  if (p.task && p.task.k === 'swap' && p.task.b === 1) swapDone(w, p.task); // called in on the way home: the good still goes home with them
  if (p.task && p.task.k === 'water' && w.spring) { // back with the water, or the carry is given up
    if (w.spring.o > 0) w.spring.o--;
    if (p.task.b === 1) { w.spring.c++; w.spring.n++; w.spring.yc++; } // called in on the way home: the water still comes in with them
  }
  if (p.task && p.task.key) {
    delete w.res[p.task.key];
    const k0 = p.task.key.charCodeAt(0);
    if (k0 === 103 || k0 === 113) { const cc = cacheOf(w); cc.rel = (cc.rel || 0) + 1; } // a fence (g) or hedge (q) claim is given up: look again
    if (p.task.h > 0 && p.task.k === 'clear') w.prog[p.task.key] = p.task.h;
  }
  p.task = null;
}
// The commonest tasks (a wander, the evening at the fire, a haul home, the herd) are built in one shape, and so are
// a loaded world's, so the hourly reads of p.task in act() mostly see one hidden class instead of dozens. Unset keys
// are undefined, which JSON leaves out. Only speed depends on this.
const newTask = (k, x, y, h, q) => ({ k, key: undefined, x, y, h, sea: undefined, b: undefined, q });
function taskShape(t) {
  const n = { k: t.k, key: t.key, x: t.x, y: t.y, h: t.h, sea: t.sea, b: t.b, q: t.q };
  for (const k in t) if (n[k] === undefined && t[k] !== undefined) n[k] = t[k];
  return n;
}
function reserve(w, p, task) {
  if (task.key) {
    w.res[task.key] = p.id;
    if (w.prog[task.key] != null) { task.h = w.prog[task.key]; delete w.prog[task.key]; }
  }
  p.task = task;
}

// ok() is only asked about a candidate that would be the new nearest; every ok() is a pure test, so
// this picks the same one as testing them all
function nearest(list, p, ok) {
  let best = null, bd = 1e9;
  const px = p.x, py = p.y;
  for (let k = 0; k < list.length; k++) {
    const o = list[k], dx = o.x + 0.5 - px, dy = o.y + 0.5 - py, dd = dx * dx + dy * dy;
    if (dd < bd && ok(o)) { bd = dd; best = o; }
  }
  return best;
}
// the nearest field in a given stage that nobody has claimed; the claim is only looked up for a field
// that would be the new nearest, which picks the same field as checking every one
function nearestFree(w, list, p, stage, pre) {
  let best = null, bd = 1e9;
  for (const o of list) {
    if (o.stage !== stage) continue;
    const dd = d2(o.x + 0.5, o.y + 0.5, p.x, p.y);
    if (dd < bd && w.res[pre + o.id] == null) { bd = dd; best = o; }
  }
  return best;
}

function pickTask(w, p, c) {
  const free = (k) => w.res[k] == null;
  const L = workLists(w);
  // the healer looks in on the sick and the bitten before anything else
  if (w.heal && w.heal.id === p.id) {
    const nk = healerTend(w, p, c);
    if (nk) return nk;
  }
  // market day: the masters behind their trestles on the green, and someone over from every house
  if (w.mkt) {
    const mk = stallTask(w, p, c) || mktVisit(w, p, c);
    if (mk) return mk;
  }
  // harvest
  let f = nearestFree(w, L.ripe, p, 'ripe', 'f');
  if (f) return { k: 'harvest', key: 'f' + f.id, x: f.x, y: f.y, h: f.flat ? LAID_HOURS : 4 };
  // planting
  if (c.season === 0) {
    f = nearestFree(w, L.fallow, p, 'fallow', 'f');
    if (f) return { k: 'plant', key: 'f' + f.id, x: f.x, y: f.y, h: 3 };
  }
  // the spring has failed: to the pool in the woods for water
  const ak = waterTask(w, p, c);
  if (ak) return ak;
  // rust in the grain: pull the spotted plants before it travels
  const rk = rogueTask(w, p);
  if (rk) return rk;
  // a limping goat: catch it, pare the hoof and put it in the fold
  const vk = jobFirst(w, p, 'herd') ? pareTask(w, p) : null;
  if (vk) return vk;
  // a whale on the beach: knives out before it turns
  const wk = whaleTask(w, p);
  if (wk) return wk;
  // a trading boat at the landing, its goods laid out under the lean-to
  const lbk = w.land ? barterTask(w, p, c) : null;
  if (lbk) return lbk;
  // lean times: everyone who can, forages
  if (c.season < 3 && w.food < w.people.length * 20 && w.wild >= 3) {
    const tk = forage(w, p);
    if (tk) return tk;
  }
  if (w.food < w.people.length * 20) {
    const tk = fish(w, p);
    if (tk) return tk;
  }
  // their own trade's work first: the woodcutter to the trees, the fisher to the shore
  if (p.tr && w.jobs) {
    const jk = jobTask(w, p, c);
    if (jk) return jk;
  }
  // one who has sworn to bring home a boar, or to outdo a rival, is first to the hunt
  if (p.wi && huntKeen(w, p)) {
    const hk = hunt(w, p, c);
    if (hk) return hk;
  }
  // then out to the wood's edge if the bundles are running low
  if (w.heal && w.heal.id === p.id) {
    const hk = healerGather(w, p, c);
    if (hk) return hk;
  }
  // the potter at the clay bank and the kiln
  if (w.pot && w.pot.id === p.id) {
    const pk = potTask(w, p, c);
    if (pk) return pk;
  }
  // the weaver at the loom against the house wall
  if (w.loom && w.loom.id === p.id) {
    const lk = loomTask(w, p, c);
    if (lk) return lk;
  }
  // the brewer at the vat, when the jugs run low and the stores can spare a sack
  if (w.ale && w.ale.id === p.id) {
    const bk = brewTask(w, p, c);
    if (bk) return bk;
  }
  // an apprentice, beside the master at the work
  const apk = learnTask(w, p);
  if (apk) return apk;
  // the honey, from the logs that hold more than the bees need for the winter
  const ek = beeTask(w, p, c);
  if (ek) return ek;
  // construction
  const bAll = jobFirst(w, p, 'build') || needHouse(w) || (!!p.wi && p.wi.k === 'h'); // a roof somebody is waiting for: all hands; otherwise the builders' (and whoever has sworn to raise one)
  let b = nearest(L.raw, p, (o) => o.progress < 1 && free('b' + o.id) && (bAll || !!o.dmg));
  if (b) return { k: 'build', key: 'b' + b.id, x: b.x, y: b.y, h: 4 };
  const building = L.raw.some((o) => o.progress < 1);
  if (w.timber >= HOUSE_COST && !building && needHouse(w)) {
    const id = addBuilding(w, 0);
    if (id != null) {
      w.timber -= HOUSE_COST;
      b = w.buildings[w.buildings.length - 1];
      log(w, 'Timber is stacked for a new house.', 'info');
      return { k: 'build', key: 'b' + b.id, x: b.x, y: b.y, h: 4 };
    }
  }
  if (w.timber >= GRANARY_COST + HOUSE_COST && !building && !needHouse(w) && (needGranary(w) || heapGranary(w))) {
    const gNeed = needGranary(w);
    const id = addBuilding(w, 0, 'granary');
    if (id != null) {
      w.timber -= GRANARY_COST;
      b = w.buildings[w.buildings.length - 1];
      if (gNeed) log(w, 'Posts are sunk for a granary.', 'info');
      else heapTold(w, p);
      return { k: 'build', key: 'b' + b.id, x: b.x, y: b.y, h: 4 };
    }
  }
  // a roof over the woodyard, once the rain has spoiled enough of the stacks
  const shk = shedTask(w, c);
  if (shk) return shk;
  // the bear pit by the bee logs, dug in the year after a bear has been at them
  const bpk = pitTask(w, p, c);
  if (bpk) return bpk;
  // the spring dug down into a well while the water is low
  const wlk = wellTask(w, p, c);
  if (wlk) return wlk;
  // the hunt
  const hk = hunt(w, p, c);
  if (hk) return hk;
  // in early winter, down to the seals on the sand with a club
  const sk = sealTask(w, p, c);
  if (sk) return sk;
  // fences around the grain by the woods
  const gk = fenceTask(w, p, c);
  if (gk) return gk;
  // blackthorn brush heaped against the back of the goat pen, before the winter wolves come
  const tfk = thornTask(w, p, c);
  if (tfk) return tfk;
  // posts and planks for the landing
  const ljk = w.land ? jettyTask(w, p, c) : null;
  if (ljk) return ljk;
  // the salt pan by the jetty: dug and clay-lined, and the crust raked up before rain can melt it
  const spk = w.pan ? panTask(w, p, c) : null;
  if (spk) return spk;
  // the street cut on a stretch at a time, and the hall raised beside it
  const stk = w.street ? streetTask(w, p, c) : null;
  if (stk) return stk;
  // the logs at the woodyard split and stacked; then timber
  const yk = w.wy ? splitTask(w, p) : null;
  if (yk) return yk;
  if (woodShort(w, 1)) {
    const bt = nearestTimber(w, p);
    if (bt) return w.land && w.land.x >= AXE_WEAR ? { k: 'chop', key: 't' + bt.i, x: bt.x, y: bt.y, h: 2, ax: 1 } : { k: 'chop', key: 't' + bt.i, x: bt.x, y: bt.y, h: 3 };
  }
  // hawthorn slips along the fields by the woods, in autumn and winter
  const qk = layTask(w, p, c) || hedgeTask(w, p, c);
  if (qk) return qk;
  // the summer milk in the pails: curdled, pressed and set out on the rack
  const zk = jobFirst(w, p, 'herd') ? cheeseTask(w) : null;
  if (zk) return zk;
  // the grass by the pen mown and stacked for the goats' winter, on dry summer days
  const hyk = w.hay ? hayTask(w, p, c) : null;
  if (hyk) return hyk;
  // over to a trade house with a basket of grain, for a blanket, a crock or a jug of ale
  const swk = swapTask(w, p, c);
  if (swk) return swk;
  // a scarecrow for the fields, or a found-out one moved where the rooks have not seen it
  const sck = scareTask(w, c);
  if (sck) return sck;
  // muck from the heap by the pen, forked over the bare fields after the harvest
  // and storm weed from the strand, before it rots, over the worn fields nearest the beach
  const wrk = wrackTask(w, p, c);
  if (wrk) return wrk;
  const mk = muckTask(w, p);
  if (mk) return mk;
  // the dugout: hollowing a new one, or out to the deep water, once the woodpile is seen to
  const uk = canoeTask(w, p, c);
  if (uk) return uk;
  // new fields
  if (c.season <= 1 && needFields(w)) {
    const s = findFieldSite(w);
    if (s) {
      const key = 'c' + idx(s.x, s.y);
      if (free(key)) return { k: 'clear', key, x: s.x, y: s.y, h: tile(w, s.x, s.y) === T.FOREST ? 9 : 6 };
    }
  }
  // foraging
  if (c.season < 3 && w.wild >= 3) {
    const tk = forage(w, p);
    if (tk) return tk;
  }
  // the shore: in winter, or when the woods are picked bare
  const tk = fish(w, p);
  if (tk) return tk;
  return wander(w, p, w.fire.x, w.fire.y, 3, 2);
}

// The nearest standing timber within 20 tiles of the hearth that the worker can walk straight to.
// Searched in square rings out from the worker, stopping once no farther ring can hold anything closer;
// ties go to the tile first in map order, exactly as a full sweep of the square would choose.
// Trees only grow at the daily reckoning; during the day they are only cut down. So the list of tall
// trees near the hearth, taken once a day in map order, holds every tree that can still be chosen.
function nearestTimber(w, p) {
  const R = 20, fx = w.fire.x, fy = w.fire.y;
  const x0 = Math.max(0, fx - R), x1 = Math.min(MAP - 1, fx + R), y0 = Math.max(0, fy - R), y1 = Math.min(MAP - 1, fy + R);
  const c = cacheOf(w), day = Math.floor(w.t / TICKS_PER_DAY);
  if (c.treesDay !== day) {
    c.treesDay = day; c.trees = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = idx(x, y); if (w.tiles[i] === T.FOREST && w.wood[i] >= 6) c.trees.push(i); }
  }
  let best = null, bd = 1e9, bi = 0;
  if (c.trees.length < 400) { // few trees left: just look at each of them
    for (const i of c.trees) {
      if (w.tiles[i] !== T.FOREST || w.wood[i] < 6) continue;
      const x = i % MAP, y = (i - x) / MAP, dd = d2(x + 0.5, y + 0.5, p.x, p.y);
      if (dd < bd && w.res['t' + i] == null && lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5)) { bd = dd; best = { x, y, i }; }
    }
    return best;
  }
  const cx = Math.floor(p.x), cy = Math.floor(p.y);
  const far = Math.max(Math.abs(cx - x0), Math.abs(cx - x1), Math.abs(cy - y0), Math.abs(cy - y1));
  for (let r = 0; r <= far; r++) {
    if (r > 0 && (r - 0.5) * (r - 0.5) > bd + 1e-6) break; // every tile on ring r is at least r - 0.5 away
    for (let y = cy - r; y <= cy + r; y++) {
      if (y < y0 || y > y1) continue;
      const step = r === 0 || y === cy - r || y === cy + r ? 1 : 2 * r; // whole top and bottom rows, ends of the rest
      for (let x = cx - r; x <= cx + r; x += step) {
        if (x < x0 || x > x1) continue;
        const i = idx(x, y);
        if (w.tiles[i] !== T.FOREST || w.wood[i] < 6) continue;
        const dd = d2(x + 0.5, y + 0.5, p.x, p.y);
        if (dd > bd || (dd === bd && i > bi)) continue;
        if (w.res['t' + i] != null || !lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5)) continue;
        bd = dd; bi = i; best = { x, y, i };
      }
    }
  }
  return best;
}

// Fishing spots within reach of the hearth, sorted into 8x8 blocks of the map. The beach never moves,
// so this is built once per world. Each block keeps its spots as flat arrays (tile index, place along the beach,
// reservation key), which keeps the search below in fast code.
function shoreBlocks(w) {
  const c = cacheOf(w);
  if (c.shoreOf === w.shore) return c.shore;
  const R2 = 22 * 22, fx = w.fire.x, fy = w.fire.y, blocks = [];
  const at = new Array(64).fill(null), tmp = [];
  for (let k = 0; k < w.shore.length; k++) {
    const i = w.shore[k], x = i % MAP, y = (i - x) / MAP;
    if ((x - fx) * (x - fx) + (y - fy) * (y - fy) > R2) continue;
    const b = (y >> 3) * 8 + (x >> 3);
    if (!at[b]) { at[b] = { x0: x & ~7, y0: y & ~7, md: 0, n: 0, si: null, sk: null, key: [] }; blocks.push(at[b]); tmp.push([]); }
    tmp[blocks.indexOf(at[b])].push([i, k]);
  }
  for (let j = 0; j < blocks.length; j++) {
    const b = blocks[j], l = tmp[j];
    b.n = l.length; b.si = new Int32Array(l.length); b.sk = new Int32Array(l.length);
    for (let m = 0; m < l.length; m++) { b.si[m] = l[m][0]; b.sk[m] = l[m][1]; b.key.push('s' + l[m][0]); }
  }
  c.shoreOf = w.shore; c.shore = blocks;
  return blocks;
}

function fish(w, p) {
  if (!w.shore || w.fish < 3 || !w.techs.includes('fishing')) return null;
  if (w.wx && w.wx.k === 'fog') return null; // nobody can see a fish in grey water
  // the nearest free spot; ties go to the spot listed first, as a sweep along the beach would choose
  // the pick is the least (distance, place along the beach) among free spots, so the blocks can be taken in any
  // order: the nearest block first (found without sorting), then the rest, skipping any that cannot hold a nearer one
  let best = -1, bd = 1e9, bk = 0;
  const px = p.x - 0.5, py = p.y - 0.5, blocks = shoreBlocks(w), n = blocks.length, res = w.res;
  let first = -1, fd = 1e9;
  for (let j = 0; j < n; j++) {
    const b = blocks[j];
    const dx = px < b.x0 ? b.x0 - px : px > b.x0 + 7 ? px - (b.x0 + 7) : 0;
    const dy = py < b.y0 ? b.y0 - py : py > b.y0 + 7 ? py - (b.y0 + 7) : 0;
    b.md = dx * dx + dy * dy;
    if (b.md < fd) { fd = b.md; first = j; }
  }
  for (let j = -1; j < n; j++) {
    if (j === first) continue;
    const b = blocks[j < 0 ? first : j];
    if (!b || b.md > bd) continue; // no spot in this block can be nearer
    const si = b.si, sk = b.sk, keys = b.key;
    for (let m = 0; m < b.n; m++) {
      const i = si[m], x = i % MAP, y = (i - x) / MAP, dd = (x - px) * (x - px) + (y - py) * (y - py);
      if (dd > bd || (dd === bd && sk[m] > bk) || res[keys[m]] != null) continue;
      bd = dd; bk = sk[m]; best = i;
    }
  }
  // only the nearest free spot is checked for a dry path; if the way is blocked, try another day
  if (best < 0) return null;
  const x = best % MAP, y = (best - x) / MAP;
  if (!lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5)) return null;
  return { k: 'fish', key: 's' + best, x, y, h: 4 };
}

// ---------- the dugout ----------
// ---------- coppice ----------
// A hazel cut low does not die: by the next spring a ring of straight poles has sprung from the stump. Once
// the island sees it, a tree felled to the stump near the village is left as a stool instead of grubbed out.
// Fields and houses leave the stools be, the deer and goats are kept off them, and they grow back far
// faster than wild wood, so the woodpile still has trees in reach once the fields have eaten the woods.
// w.copse { s: [tile indices of the stools], n poles cut from them ever, y timber from them this year,
//   nm who first kept one, at tick learned }
const COPSE_YEAR = 8;        // from this year on
const COPSE_SPARK = 0.05;    // daily chance in spring that someone notices the shoots
const COPSE_R2 = 14 * 14;    // stools are kept within 14 tiles of the hearth (squared)
const COPSE_BASE = 10;       // stools kept at most: this many,
const COPSE_PER_HOUSE = 1.5; // and this many more for each house
const COPSE_MAX = 150;
const COPSE_GROW = 0.1;      // daily chance from spring to autumn that a stool puts on another measure of poles
const COPSE_FIRST = 6;       // trees cut to the stool on the day it is learned
function copseCap(w) {
  let h = 0;
  for (const b of w.buildings) if (isHouse(b)) h++;
  return Math.min(COPSE_MAX, COPSE_BASE + Math.floor(h * COPSE_PER_HOUSE));
}
// a mask of stool tiles, rebuilt whenever the list changes (it is only ever pushed to or replaced)
export function isStool(w, i) {
  const K = w.copse;
  if (!K) return false;
  const c = cacheOf(w);
  if (c.copS !== K.s || c.copL !== K.s.length) {
    c.copS = K.s; c.copL = K.s.length; c.cop = new Uint8Array(MAP * MAP);
    for (const j of K.s) c.cop[j] = 1;
  }
  return c.cop[i] === 1;
}
// a tree near the hearth felled to the stump: kept as a stool if there is room for one more
function keepStool(w, x, y, i) {
  const K = w.copse;
  if (!K || isStool(w, i) || K.s.length >= copseCap(w) || d2(x, y, w.fire.x, w.fire.y) > COPSE_R2) return false;
  K.s.push(i);
  setTile(w, i, T.FOREST); // the map has changed for the field and house searches
  return true;
}
function learnCopse(w, c) {
  if (c.season !== 0 || c.year < COPSE_YEAR || !w.techs.includes('woodcut') || rnd(w) >= COPSE_SPARK) return;
  let who = null;
  for (const p of w.people) { const a = ageY(w, p); if (!p.dead && !p.sick && a >= 16 && a < 60 && (!who || p.born < who.born)) who = p; }
  if (!who) return;
  w.copse = { s: [], n: 0, y: 0, nm: who.name, at: w.t };
  w.techs.push('coppice');
  // the trees nearest the hearth are cut to the stool at once
  const near = [];
  for (let y = 0; y < MAP; y++) for (let x = 0; x < MAP; x++) {
    const i = idx(x, y), dd = d2(x, y, w.fire.x, w.fire.y);
    if (w.tiles[i] === T.FOREST && w.wood[i] >= 6 && dd <= COPSE_R2 && w.res['t' + i] == null) near.push([dd, i]);
  }
  near.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let got = 0;
  for (const [, i] of near.slice(0, COPSE_FIRST)) { got += w.wood[i]; w.wood[i] = 0; keepStool(w, i % MAP, (i - (i % MAP)) / MAP, i); }
  logsIn(w, got);
  const P = pron(who), Pc = P[0].toUpperCase() + P.slice(1);
  milestone(w, `Out at the edge of the woods ${who.name} stops by a hazel ${P} cut down two winters ago. The stump has not died: a ring of straight green poles has sprung up from it, taller than a child. ${Pc} says a tree cut low grows back faster than a seedling ever could, and that the stumps nearest the village must be left in the ground and fenced from the goats. That day ${plural(near.slice(0, COPSE_FIRST).length, 'tree is', 'trees are')} cut to the stool. ${w.name} learns to coppice.`);
}
function copseDay(w, c) {
  const K = w.copse;
  if (!K) { learnCopse(w, c); return; }
  if (c.doy === 0) K.y = 0; // last year's poles are already in the history
  // a stool that has been burnt out, built on or ploughed is gone
  if (K.s.some((i) => w.tiles[i] !== T.FOREST)) K.s = K.s.filter((i) => w.tiles[i] === T.FOREST);
  if (c.season === 3) return;
  for (const i of K.s) if (w.wood[i] < TREE_MAX && rnd(w) < COPSE_GROW) w.wood[i]++;
}

// After watching the far isle's dugout come in a few summers, the island's best fisher fells an oak above
// the landing beach and burns and scrapes it hollow, one spell of work a dry day. Once afloat, one islander
// at a time paddles it out past the surf on calm mornings from spring to autumn, fishes the deep water and
// is back on the sand by mid-afternoon. The deep water is a stock of its own, apart from the shallows.
// A storm can drag the boat off the beach and smash it, and the sun splits it in time; then, once there is
// timber to spare, another oak is felled.
// w.canoe { hid maker id, nm maker name, bx, by beach, lx, ly water off it, wk hours of hollowing done (-1: no boat
//   being made), dd last day dug, ok afloat, n boats made, lost boats lost, d fish in the deep, t trips, f fish ever,
//   y fish this year, at id of whoever is out in it, sp tick the last boat was finished,
//   fd fish on the far ground, ft far trips, ff far fish ever, fy far fish this year, fn first to go there, fw names who have been }
// Tempers at sea: the timid will not take the dugout past the surf at all. The bold paddle on past where the others
// stop, to a far ground only they fish, and come back with bigger catches; but out there a squall comes down twice
// as often and the swim home is longer.
const CANOE_SEEN = 2;        // far-isle visits before anyone thinks to copy their boat
const CANOE_SPARK = 0.04;    // daily chance in spring and summer, once seen and timber to spare
const CANOE_WOOD = 24;       // timber: the oak itself
const CANOE_WORK = 40;       // hours of burning and scraping, at most one 4-hour spell a day
const CANOE_OUT = 7;         // tiles out past the surf to the fishing grounds, at most
const CANOE_HOURS = 7;       // hours from pushing off to landing again
const CANOE_BACK = 3;        // turn for home with this many hours left
const CANOE_ROW = 3;         // tiles per hour at the paddle
const DEEP_CAP = 220;        // fish in the deep water off the landing
const DEEP_REGEN = 4;        // per day, spring to autumn (1 in winter)
const FAR_CAP = 140;         // fish on the far ground, past where anyone but the bold will go
const FAR_REGEN = 1;         // per day, spring to autumn (none in winter)
const FAR_OUT = 3;           // tiles past the ordinary grounds, at most
const FAR_SQUALL = 2;        // a squall comes down this much more often out there
// Resting the far ground: a thin shoal breeds slowly (1 fish a day) and a thick one fast (2 a day from FAR_BREED up).
// After FAR_POOR_RUN poor trips in a row the bold agree to leave it alone and fish the near water with the others
// until the gulls are thick over it again (FAR_REST_TO).
const FAR_BREED = 40;        // from here up the far ground refills twice as fast
const FAR_POOR = 16;         // a far catch under this is a poor trip
const FAR_POOR_RUN = 3;      // poor trips in a row before the bold leave it to rest
const FAR_REST_TO = 100;     // the bold go back once it holds this many
const FAR_FRESH = () => ({ fd: FAR_CAP, ft: 0, ff: 0, fy: 0, fn: null, fw: [], fp: 0, fr: -1, rn: 0, rb: null, ry: 0 });
const CANOE_STORM = 0.008;  // chance per storm day that the boat is dragged off the sand and smashed
const CANOE_SPLIT = 0.05;    // chance each new year that the old wood has split past mending
function canoeMaker(w) { // the best fisher who has the years and the time for it
  let best = null, bs = -1;
  const busy = [w.heal && w.heal.id, w.goats && w.goats.hid, w.horn && w.horn.hid, w.pot && w.pot.id];
  for (const p of w.people) {
    const a = ageY(w, p);
    if (p.dead || a < 16 || a > 50 || p.sick || p.hurt || busy.includes(p.id)) continue;
    const sc = (p.dd && p.dd.f) || 0;
    if (sc > bs) { bs = sc; best = p; }
  }
  return best;
}
function learnCanoe(w, c) {
  if (c.season > 1 || !w.isle || w.isle.n < CANOE_SEEN || !w.techs.includes('farisle') || w.timber < CANOE_WOOD + HOUSE_COST || rnd(w) >= CANOE_SPARK) return;
  const L = landAt(w, w.fire.x, w.fire.y, 0), who = canoeMaker(w);
  if (!L || !who) return;
  w.timber = Math.round((w.timber - CANOE_WOOD) * 100) / 100;
  w.canoe = { hid: who.id, nm: who.name, bx: L.bx, by: L.by, lx: L.lx, ly: L.ly, wk: 0, dd: -1, ok: 0, n: 0, lost: 0, d: DEEP_CAP, t: 0, f: 0, y: 0, at: null, sp: -1, ...FAR_FRESH() };
  w.techs.push('canoe');
  const P = pron(who), Pc = P[0].toUpperCase() + P.slice(1);
  const n = w.isle.n, nw = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || n;
  milestone(w, `${who.name} has stood on the beach ${nw} summers now and watched the far isle's dugout come in over the swell. This spring ${P} fells a tall straight oak above the landing, lights small fires along its back and scrapes out the charcoal with a shell, a little every dry day. ${Pc} means to fish where the big ones are, out past the surf. ${w.name} learns to hollow a dugout.`);
}
function canoeDay(w, c) {
  const K = w.canoe;
  if (!K) { learnCanoe(w, c); return; }
  if (c.doy === 0) { K.y = 0; K.fy = 0; K.ry = 0; if (w.squall) w.squall.y = 0; } // last year's catch is already in the history
  if (w.squall && w.squall.cur) squallGone(w);
  K.d = Math.min(DEEP_CAP, K.d + (c.season < 3 ? DEEP_REGEN : 1));
  if (c.season < 3) K.fd = Math.min(FAR_CAP, K.fd + FAR_REGEN * (K.fd >= FAR_BREED ? 2 : 1));
  if (K.fr >= 0 && K.fd >= FAR_REST_TO) farRested(w, K);
  if (K.ok && K.at == null) {
    const storm = w.wx && w.wx.k === 'storm' && rnd(w) < CANOE_STORM;
    const split = !storm && c.doy === 0 && w.t - K.sp > TICKS_PER_YEAR && rnd(w) < CANOE_SPLIT;
    if (storm || split) {
      K.ok = 0; K.wk = -1; K.lost++;
      const yrs = Math.max(1, Math.floor((w.t - K.sp) / TICKS_PER_YEAR));
      if (split) logsIn(w, 4);
      log(w, storm
        ? `In the night the storm drags the dugout off the sand. In the morning its halves lie on the rocks below the landing.`
        : `The dugout has split along the grain after ${plural(yrs, 'year', 'years')} of sun and salt, too far to mend. It is broken up for the fire.`, 'bad');
    }
  }
  if (!K.ok && K.wk < 0 && c.season <= 1 && w.timber >= CANOE_WOOD + HOUSE_COST * 2 && !needHouse(w)) {
    w.timber = Math.round((w.timber - CANOE_WOOD) * 100) / 100;
    K.wk = 0;
    log(w, 'An oak is felled above the landing beach for a new dugout.', 'info');
  }
}
// a spot on the deep water for the day, reached in a straight line from the landing over open sea
function canoeGround(w, K, far) {
  const ox = K.lx - K.bx, oy = K.ly - K.by;
  for (let k = 0; k < 6; k++) {
    const r = far ? CANOE_OUT + 1 + ri(w, FAR_OUT) : 2 + ri(w, CANOE_OUT - 1), s = ri(w, 7) - 3;
    const x = K.lx + ox * r + oy * s, y = K.ly + oy * r + ox * s;
    if (inMap(x, y) && seaLine(w, K.lx + 0.5, K.ly + 0.5, x + 0.5, y + 0.5)) return { x, y };
  }
  return far ? null : { x: K.lx, y: K.ly };
}
function seaLine(w, x0, y0, x1, y1) {
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2);
  for (let i = 0; i <= n; i++) if (tile(w, Math.floor(x0 + ((x1 - x0) * i) / n), Math.floor(y0 + ((y1 - y0) * i) / n)) !== T.WATER) return false;
  return true;
}
function canoeTask(w, p, c) {
  const K = w.canoe;
  if (!K || c.season === 3 || w.res.u != null || p.hurt) return null;
  const wx = w.wx ? w.wx.k : 'clear';
  if (wx === 'fog' || wx === 'storm' || wx === 'snow') return null;
  if (!K.ok) {
    if (K.wk < 0 || K.dd === c.day || c.hour > 13 || wx === 'rain') return null; // the fires along its back will not burn in the wet
    if (!lineOfLand(w, p.x, p.y, K.bx + 0.5, K.by + 0.5)) return null;
    return { k: 'dig', key: 'u', x: K.bx, y: K.by, h: 4 };
  }
  if (p.tm === 't') return null; // the timid will not go past the surf
  const bold = p.tm === 'b' && K.fd >= 12 && K.fr < 0; // nobody goes out while the far ground is left to rest
  if (c.hour > 8 || (K.d < 12 && !bold) || (w.fauna && w.fauna.fear > w.t) || (w.fest && w.fest.on === c.day)) return null;
  if (!lineOfLand(w, p.x, p.y, K.bx + 0.5, K.by + 0.5)) return null;
  const fg = bold ? canoeGround(w, K, true) : null;
  if (!fg && K.d < 12) return null;
  const g = fg || canoeGround(w, K);
  return { k: 'paddle', key: 'u', x: K.bx, y: K.by, h: CANOE_HOURS, gx: g.x, gy: g.y, sw: 0, ...(fg ? { far: 1 } : {}) };
}
function canoeDig(w, p, c) {
  const K = w.canoe;
  if (!K || K.ok || K.wk < 0) return null;
  K.wk = Math.min(CANOE_WORK, K.wk + 4); K.dd = c.day;
  if (K.wk < CANOE_WORK) return Math.round((K.wk / CANOE_WORK) * 100) + '%';
  K.ok = 1; K.n++; K.sp = w.t;
  if (K.n === 1) milestone(w, `${p.name === K.nm ? `${K.nm} and a crowd of helpers` : `${p.name} and ${K.nm}`} roll the hollowed oak down the sand on logs and push it out into the surf. It wallows, rights itself and floats. ${w.name} has a boat of its own, and the deep water past the breakers is no longer out of reach.`);
  else log(w, `A new dugout is rolled down the sand and floats. ${w.name} can fish the deep water again.`, 'good');
  return 'afloat';
}
// the trip: out to the day's ground, fish there, turn for home with CANOE_BACK hours left
function paddle(w, p, t, c, fx) {
  const K = w.canoe;
  p.asleep = false;
  if (K && w.squall !== undefined && (K.ok || t.sw) && squallHour(w, p, t, c, fx)) return;
  if (!K || !K.ok) { release(w, p); return; }
  t.h--;
  if (t.h > CANOE_BACK) { moveToward(p, t.gx + 0.5, t.gy + 0.5, CANOE_ROW); return; }
  if (!moveToward(p, K.bx + 0.5, K.by + 0.5, CANOE_ROW)) return;
  if (t.far) { farLanded(w, p, t, fx); return; }
  const got = Math.min(K.d, 12 + ri(w, 10));
  K.d -= got; K.f += got; K.y += got; K.t++;
  w.food += got; gl(w, 'f', got);
  deed(w, p, 'f', got);
  if (fx && got) fx.push({ x: K.bx + 0.5, y: K.by, text: '+' + got, color: 'fish' });
  t.sea = 0; K.at = null;
  release(w, p);
  if (K.t === 1) milestone(w, `${p.name} comes in through the surf in the dugout with ${got} fish in the bottom of it, fat ones the size of a forearm that never come near the beach. The children run down the sand to see.`);
}

// a bold paddler in from the far ground: bigger fish, and the first time, a tale for the beach
function farLanded(w, p, t, fx) {
  const K = w.canoe;
  const got = Math.min(K.fd, 14 + ri(w, 12));
  K.fd -= got; K.f += got; K.y += got; K.t++; K.ft++; K.ff += got; K.fy += got;
  w.food += got; gl(w, 'f', got);
  deed(w, p, 'f', got);
  if (fx && got) fx.push({ x: K.bx + 0.5, y: K.by, text: '+' + got, color: 'fish' });
  t.sea = 0; K.at = null;
  release(w, p);
  const fresh = !K.fw.includes(p.name);
  if (fresh) { K.fw.push(p.name); if (K.fw.length > 12) K.fw.shift(); }
  if (K.fn == null) {
    K.fn = p.name;
    milestone(w, `Where the others stop and drop their lines, ${p.name} keeps paddling, on past the last of the gulls until ${w.name} is a low smudge behind ${himHer(p)}. ${Cap(pron(p))} comes in through the surf late in the day with ${got} fish in the dugout, longer than an arm, of a kind the shore fishers have never seen. "There is a ground out there," ${pron(p)} says, "for anyone with the stomach for it." The timid shake their heads; the bold start talking of going.`);
  } else if (fresh) log(w, `${p.name} takes the dugout out to the far ground for the first time, where only the bold go, and comes back with ${got} big fish.`, 'good');
  K.fp = got < FAR_POOR && K.fd < 12 ? K.fp + 1 : 0; // thin, and the catch took all there was
  if (K.fp >= FAR_POOR_RUN && K.fr < 0) farRest(w, K, p, got);
}
// three poor trips in a row: the bold leave the far ground alone until the gulls are thick over it again
function farRest(w, K, p, got) {
  K.fr = w.t; K.fp = 0; K.rn++; K.ry++;
  if (K.rn === 1) {
    K.rb = p.name;
    milestone(w, `${p.name} drags the dugout up the sand with only ${got} fish in it, the third thin catch in a row from the far ground. That night the bold sit late at the landing fire and talk it over. The shoal out there is thin because they take it the moment it comes back; a thin shoal breeds slowly and a thick one fast. They agree to leave the far ground alone until the gulls are thick over it again, and to fish the near water with the others until then.`);
  } else log(w, `The far ground has given ${FAR_POOR_RUN} thin catches in a row. The bold leave it to rest and fish the near water until the gulls come back.`, 'info');
}
function farRested(w, K) {
  const days = Math.max(1, Math.round((w.t - K.fr) / TICKS_PER_DAY));
  K.fr = -1; K.fp = 0;
  if (K.rn === 1) milestone(w, `After ${days} days left alone, the gulls hang thick over the far ground and the water there turns silver at dawn. ${K.rb || 'The bold'} was right to wait: the fish have come back faster than anyone guessed. The bold take the dugout out past the grounds again, and from now on they rest the far ground whenever it runs thin.`);
  else log(w, `After ${days} days left alone the gulls are thick over the far ground again. The bold go back out to it.`, 'good');
}
// where the far ground lies, for the map: straight out from the landing, in the middle of the band the bold fish.
// Read-only; null until someone has found it. fd/cap say how thick the fish are out there now.
export function farGround(w) {
  const K = w.canoe;
  if (!K || K.fn == null) return null;
  const ox = K.lx - K.bx, oy = K.ly - K.by;
  for (let r = CANOE_OUT + 2; r > CANOE_OUT; r--) {
    const x = K.lx + ox * r, y = K.ly + oy * r;
    if (inMap(x, y) && tile(w, x, y) === T.WATER) return { x, y, fd: K.fd, cap: FAR_CAP, ft: K.ft, ff: K.ff, fy: K.fy, fn: K.fn, fw: K.fw.length, rest: K.fr >= 0 ? K.fr : null, to: FAR_REST_TO, rn: K.rn || 0 };
  }
  return null;
}

// ---------- squalls ----------
// Out past the surf the sky can turn in minutes. On a hot afternoon, in autumn, or the day before a storm, a squall may
// come down on the deep water while the dugout is out. The paddler turns for home at half speed, and each hour it blows
// the boat may roll over; then they swim for the landing, where the village stands watching. The sea keeps a few.
// w.squall { n squalls, y this year, h came in through it, s swam ashore, d drowned, b boats lost,
//   cur { id, nm, h hours it still blows, x, y where it came down, sw in the water, w boat comes in whole, m, f, pt kin, n onlookers } | null,
//   last { nm, how ('in' | 'swam' | 'drowned' | 'rode'), y } }
const SQUALL_TRIPS = 5;      // trips made before the first one
const SQUALL_FROM = 10, SQUALL_TO = 14; // the afternoon hours it can come down in
const SQUALL_ODDS = 0.002;   // chance per hour at sea in those hours on a mild spring or summer day; x2 in heat, x2 in autumn, x3 before a storm
const SQUALL_LONG = 2;       // hours it blows, plus up to 2 more
const SQUALL_ROW = 1.5;      // tiles per hour at the paddle, into the wind
const SQUALL_TIP = 0.2;      // chance per hour it blows that the dugout rolls over
const SQUALL_SWIM = 2;       // tiles per hour, swimming
const SQUALL_SINK = 0.07;    // chance per hour in the water that the sea keeps them (twice that for the old and the young)
const SQUALL_WHOLE = 0.4;    // chance the rolled dugout comes in on the tide whole
const SQUALL_HURT = 5;       // days a swimmer lies up afterwards
const SQUALL_CROWD = 12;     // onlookers on the sand besides the kin
const himHer = (p) => (p.sex === 'f' ? 'her' : 'him');
function squallHour(w, p, t, c, fx) {
  const K = w.canoe;
  let Q = w.squall && w.squall.cur;
  if (Q && Q.id !== p.id) { w.squall.cur = Q = null; }
  if (!Q) {
    if (t.sw || c.hour < SQUALL_FROM || c.hour > SQUALL_TO || K.t < SQUALL_TRIPS) return false;
    const wx = w.wx ? w.wx.k : 'clear';
    const odds = SQUALL_ODDS * (wx === 'heat' ? 2 : 1) * (c.season === 2 ? 2 : 1) * (w.wx && w.wx.nx === 'storm' ? 3 : 1) * (t.far ? FAR_SQUALL : 1);
    if (rnd(w) >= odds) return false;
    Q = squallBegins(w, p, c);
  }
  const S = w.squall, bx = K.bx + 0.5, by = K.by + 0.5;
  if (Q.h > 0) Q.h--;
  if (Q.sw) { // in the water, swimming for the landing
    const a = ageY(w, p), fl = !!(w.seal && w.seal.fl != null);
    if (rnd(w) < SQUALL_SINK * (a > 50 || a < 16 ? 2 : 1) * (Q.h > 0 ? 1 : 0.5) * (fl ? FLOAT_SINK : 1)) {
      S.d++;
      if (fl) w.seal.fl = null; // the float went with them
      squallEnds(w, p, Q, 'drowned', c);
      die(w, p, 'drowned off the landing when a squall rolled the dugout over');
      log(w, Q.w ? 'The dugout comes in on the evening tide, upside down and empty.' : 'For days after, pieces of the dugout wash up along the beach.', 'bad');
      return true;
    }
    if (!moveToward(p, bx, by, SQUALL_SWIM)) return true;
    S.s++;
    const o = w.people.find((q) => !q.dead && q.task && q.task.k === 'shore' && ageY(w, q) >= 14);
    p.hurt = Math.max(p.hurt || 0, w.t + SQUALL_HURT * TICKS_PER_DAY);
    squallEnds(w, p, Q, 'swam', c);
    if (fl) w.seal.fs++;
    log(w, `${o ? `${o.name} wades out into the surf and drags ${p.name} up the sand` : `${p.name} crawls up the sand on ${poss(p)} hands and knees`}, half drowned and coughing up sea water${fl ? ', still hugging the sealskin float' : ''}. ${Q.w ? 'The dugout washes in after, upside down but whole.' : 'The dugout is gone; only the paddle comes in.'}`, 'good');
    release(w, p);
    return true;
  }
  t.h = Math.min(t.h - 1, CANOE_BACK); // turn for home
  if (Q.h > 0 && rnd(w) < SQUALL_TIP) {
    Q.sw = 1; t.sw = 1; Q.w = rnd(w) < SQUALL_WHOLE ? 1 : 0;
    const far = Math.round(Math.sqrt((p.x - bx) * (p.x - bx) + (p.y - by) * (p.y - by)));
    log(w, `A wave comes green over the side and the dugout rolls. ${p.name} is in the water, ${far <= 2 ? 'close in under the surf' : `a long swim from the landing`}.`, 'bad');
    return true;
  }
  if (moveToward(p, bx, by, Q.h > 0 ? SQUALL_ROW : CANOE_ROW)) { // in through the surf
    const got = Math.min(K.d, ri(w, 6));
    K.d -= got; K.f += got; K.y += got; K.t++;
    w.food += got; gl(w, 'f', got);
    if (fx && got) fx.push({ x: K.bx + 0.5, y: K.by, text: '+' + got, color: 'fish' });
    S.h++;
    squallEnds(w, p, Q, 'in', c);
    log(w, `${p.name} comes in through the surf half swamped, bailing with both hands. The catch went over the side to keep the dugout up${got ? `, all but ${got} fish` : ''}.`, 'good');
    t.sea = 0; K.at = null;
    release(w, p);
    return true;
  }
  if (Q.h === 0) { // it blows over before they are in
    squallEnds(w, p, Q, 'rode', c);
    log(w, `The squall blows over as fast as it came. ${p.name} is still afloat, bailing, and paddles on for the landing.`, 'good');
  }
  return true;
}
function squallBegins(w, p, c) {
  if (!w.squall) w.squall = { n: 0, y: 0, h: 0, s: 0, d: 0, b: 0, cur: null, last: null };
  const S = w.squall;
  S.n++; S.y++;
  const Q = S.cur = { id: p.id, nm: p.name, h: SQUALL_LONG + ri(w, 3), x: p.x, y: p.y, sw: 0, w: 0, m: p.mother, f: p.father, pt: p.partner, n: 0 };
  if (!w.techs.includes('squall')) w.techs.push('squall');
  if (S.n === 1) milestone(w, `Out on the deep water ${p.name} looks up from the line. The sky over the sea has gone black in the time it takes to haul a fish, and a wall of rain is walking across the water toward the dugout. On the beach the shore fishers shout and point, and soon all of ${w.name} is running down to the landing to watch ${himHer(p)} fight the paddle home. Nobody knew the weather out there could turn so fast.`);
  else log(w, p.task && p.task.far
    ? `A squall comes down on the far ground with ${p.name} out past where anyone else will go. From the landing the dugout is a speck, then nothing. Half of ${w.name} runs down to the sand to watch.`
    : `A squall comes down on the deep water with ${p.name} out in the dugout. Half of ${w.name} runs down to the landing to watch.`, 'bad');
  return Q;
}
function squallEnds(w, p, Q, how, c) {
  const S = w.squall, K = w.canoe;
  S.cur = null;
  S.last = { nm: p.name, how, y: c.year };
  if ((how === 'swam' || how === 'drowned') && !Q.w && K) { K.ok = 0; K.wk = -1; K.lost++; S.b++; }
}
// the paddler is no longer out there (died at sea of something else, or called in): nobody waits on the sand
function squallGone(w) {
  const Q = w.squall.cur, o = aliveId(w, Q.id);
  if (!o || !o.task || !o.task.sea) w.squall.cur = null;
}
// while it blows, the paddler's kin and anyone with nothing pressing stand on the landing beach and watch the sea
function shoreWatch(w, p, a) {
  squallGone(w);
  const Q = w.squall.cur, K = w.canoe;
  if (!Q || !K) return false;
  if (!p.task || p.task.k !== 'shore') {
    if (a < 6 || p.sick || p.hurt) return false;
    const kin = Q.pt === p.id || Q.m === p.id || Q.f === p.id || p.mother === Q.id || p.father === Q.id;
    const k = p.task ? p.task.k : 'idle';
    if (!kin && (a < 14 || Q.n >= SQUALL_CROWD || (k !== 'idle' && k !== 'forage' && k !== 'fish'))) return false;
    if (!kin) Q.n++;
    release(w, p);
    const dx = K.bx - K.lx, dy = K.by - K.ly, back = ((p.id * 7) % 5) * 0.2, side = ((p.id * 13) % 9) * 0.1 - 0.4;
    p.task = { k: 'shore', x: K.bx, y: K.by, h: 99, ox: dx * back + dy * side, oy: dy * back + dx * side };
  }
  p.asleep = false;
  walk(w, p, K.bx + 0.5 + p.task.ox, K.by + 0.5 + p.task.oy);
  return true;
}

// ---------- seals ----------
// Once the dugout has been out on the deep water for a while, grey seals follow the fish in and take to a quiet
// beach out of sight of the village to haul out. They eat from the same deep water as the dugout, and every
// winter they pup on the sand, so the herd grows and the catch shrinks. Once the paddlers have seen what the
// seals cost them, the hunters go down in the winter with clubs: meat for the pot, blubber for the fire and a
// skin. A sealskin sewn up and blown full like a bladder rides in the dugout; whoever a squall rolls into the
// sea hangs on to it, and the sea keeps far fewer.
// w.seal { x, y haul-out (a sand tile), dx, dy toward the sea, n herd, p pups this winter, e fish eaten ever,
//   ye this year, k taken ever, yk taken this winter, d day last tried, s skins kept, fl tick the float was sewn
//   (null: none in the boat), fn floats sewn, fs swimmers it kept up, b bites, nm who first saw them, at tick,
//   h tick the hunters first went down (null: not yet), hn who led them }
const SEAL_TRIPS = 40;       // trips out before the seals have followed the dugout in
const SEAL_SPARK = 0.03;     // daily chance in spring and summer after that
const SEAL_FIRST = 5;        // in the first herd
const SEAL_MAX = 16;         // the beach holds no more
const SEAL_EAT = 5;          // seals that eat one fish a day between them from the deep water
const SEAL_PUP = 285;        // the day of the year the pups are born on the sand (early winter)
const SEAL_WHITE = 330;      // and the day their white coats are gone
const SEAL_NOTICE = 500;     // fish eaten before the paddlers see what the seals cost them
const SEAL_KEEP = 8;         // the hunters never take the herd below this, or it would not come back
const SEAL_TAKE = 0.4;       // chance the hunter gets one before they all flop into the sea
const SEAL_WARY = 9;         // days the herd keeps to the water after anyone has come at it with a club
const SEAL_BITE = 0.07;     // chance an old bull rears and bites
const SEAL_HURT = 6;         // days a bite takes to mend
const SEAL_OIL = 4;          // timber's worth of blubber for the fires
const SEAL_SKINS = 2;        // skins kept for floats; the rest go to the drying rack as hides
const FLOAT_SINK = 0.35;     // share of the sea's pull on a swimmer who hangs on to a float
const FLOAT_YEARS = 5;       // years before a float perishes and must be sewn again
const SEAL_SITE_R2 = 26 * 26;
function sealSite(w) {
  const K = w.canoe, fx = w.fire.x + 0.5, fy = w.fire.y + 0.5;
  let best = null, bd = -1;
  for (const i of w.shore || []) {
    const x = i % MAP, y = (i - x) / MAP;
    if (w.tiles[i] !== T.SAND) continue;
    const dd = d2(x + 0.5, y + 0.5, fx, fy);
    if (dd > SEAL_SITE_R2 || dd < 100 || d2(x, y, K.bx, K.by) < 64 || dd <= bd) continue;
    if (!DIRS4.some(([a, b]) => tile(w, x + a, y + b) === T.WATER) || !lineOfLand(w, fx, fy, x + 0.5, y + 0.5)) continue;
    bd = dd; best = { x, y };
  }
  return best;
}
function sealsCome(w, c) {
  const K = w.canoe;
  if (!K || K.t < SEAL_TRIPS || c.season > 1 || rnd(w) >= SEAL_SPARK) return;
  const at = sealSite(w);
  if (!at) return;
  const [dx, dy] = DIRS4.find(([a, b]) => tile(w, at.x + a, at.y + b) === T.WATER);
  const who = aliveId(w, K.hid) || elder(w);
  w.seal = { x: at.x, y: at.y, dx, dy, n: SEAL_FIRST, p: 0, e: 0, ye: 0, k: 0, yk: 0, d: -1, s: 0, fl: null, fn: 0, fs: 0, b: 0, nm: who ? who.name : null, at: w.t, h: null, hn: null };
  w.techs.push('seals');
  const side = sideOf(w, at.x, at.y);
  milestone(w, `For days now round dark heads have come up in the swell behind the dugout, watching with big wet eyes, and sinking without a ripple when anyone looks back. This evening ${who ? who.name : 'someone'} walks the ${side} beach and finds them: ${SEAL_FIRST} grey seals hauled up on the sand, fat as sacks of grain, groaning to each other. They have followed the fish in. ${w.name} has seals.`);
}
function learnSealing(w, c) {
  const W = w.seal;
  if (W.h != null || W.e < SEAL_NOTICE || c.doy < SEAL_PUP || !w.techs.includes('hunting') || rnd(w) >= 0.25) return;
  let who = null, bs = -1;
  for (const p of w.people) {
    const a = ageY(w, p);
    if (p.dead || a < 16 || a > 55 || p.sick || p.hurt) continue;
    const sc = ((p.dd && p.dd.f) || 0) + ((p.dd && p.dd.b) || 0) * 50;
    if (sc > bs) { bs = sc; who = p; }
  }
  if (!who) return;
  W.h = w.t; W.hn = who.name;
  w.techs.push('sealing');
  const K = w.canoe, P = pron(who), Pc = P[0].toUpperCase() + P.slice(1);
  milestone(w, `${who.name} has watched the seals take ${W.e.toLocaleString()} fish out of the deep water in front of the dugout, and the catch grow thin. Now there are pups on the sand, white as snow, and the herd is ${W.n}. ${Pc} cuts a short club of blackthorn and walks out to the ${sideOf(w, W.x, W.y)} beach at low tide, keeping between the seals and the sea. From now on, when the pups are on the sand, the hunters go down to the seals: meat for the pot, blubber for the fires, and skins${K ? ' for whatever the dugout needs' : ''}. ${w.name} learns to take seals.`);
}
function sealDay(w, c) {
  const W = w.seal;
  if (!W) { sealsCome(w, c); return; }
  if (c.doy === 0) { W.yk = 0; W.ye = 0; if (W.fl != null && w.t - W.fl > FLOAT_YEARS * TICKS_PER_YEAR) { W.fl = null; log(w, 'The sealskin float in the dugout has gone stiff and split at the seams. It will hold no more air.', 'info'); } }
  const K = w.canoe;
  if (K) { // the herd eats from the deep water, all year
    const eat = Math.min(K.d, Math.floor((W.n + (c.day % SEAL_EAT)) / SEAL_EAT));
    K.d -= eat; W.e += eat; W.ye += eat;
  }
  if (c.doy === SEAL_PUP && W.n >= 2) {
    W.p = Math.min(SEAL_MAX - W.n, Math.max(1, Math.floor(W.n / 3)));
    W.n += W.p;
    if (W.p > 0) log(w, `${plural(W.p, 'white pup lies', 'white pups lie')} on the sand among the seals on the ${sideOf(w, W.x, W.y)} beach. The herd is ${W.n} now.`, 'info');
  }
  if (c.doy === SEAL_WHITE) W.p = 0;
  if (W.h == null) learnSealing(w, c);
  sealFloat(w);
}
// a skin in store and a squall remembered: it is sewn up and blown full, and goes in the dugout
function sealFloat(w) {
  const W = w.seal;
  if (W.fl != null || W.s < 1 || !w.squall || !w.squall.n || !w.canoe) return;
  W.s--; W.fl = w.t; W.fn++;
  if (W.fn > 1) { log(w, 'A new sealskin float is sewn up, blown full and tied into the dugout.', 'good'); return; }
  const S = w.squall, Lt = S.last, who = aliveId(w, w.canoe.hid) || elder(w);
  milestone(w, `${who ? who.name : 'The paddler'} turns the first sealskin over by the fire and thinks of ${!Lt ? 'the squalls out on the deep water' : who && Lt.nm === who.name ? `${poss(who)} own fight with the squall in year ${Lt.y}` : `${Lt.nm} in the squall of year ${Lt.y}`}. The skin is sewn up tight with sinew, all but one leg, which is blown into until the whole thing is round and hard as a drum, and tied off. It goes in the bottom of the dugout on a thong. Whoever the sea rolls out of the boat now has something to hang on to.`);
}
const sealCap = (W) => 1 + Math.floor(W.n / 3);
function sealTask(w, p, c) {
  const W = w.seal;
  if (!W || W.h == null || c.doy < SEAL_PUP || c.hour > 11 || c.day < W.d || W.n <= SEAL_KEEP || W.yk >= sealCap(W) || w.res.zs != null || p.hurt || p.haul) return null;
  const a = ageY(w, p), wx = w.wx ? w.wx.k : 'clear';
  if (a < 16 || a > 55 || wx === 'storm' || wx === 'fog') return null;
  if (!lineOfLand(w, p.x, p.y, W.x + 0.5, W.y + 0.5)) return null;
  return { k: 'seal', key: 'zs', x: W.x, y: W.y, h: 2 };
}
function sealDone(w, p, c, pop) {
  const W = w.seal;
  if (!W || W.n <= SEAL_KEEP || c.day < W.d) return;
  W.d = c.day + SEAL_WARY;
  if (rnd(w) < SEAL_BITE) {
    W.b++;
    p.hurt = Math.max(p.hurt || 0, w.t + SEAL_HURT * TICKS_PER_DAY);
    log(w, `An old bull seal rears up off the sand as ${p.name} comes in with the club, and bites ${himHer(p)} through the leg before the herd goes into the sea.`, 'bad');
    pop('bitten', 'meat');
    return;
  }
  if (rnd(w) >= SEAL_TAKE) { pop('into the sea', 'muted'); return; }
  W.n--; W.k++; W.yk++;
  if (W.p > 0) W.p--;
  p.haul = 'seal';
  fuelIn(w, SEAL_OIL);
  if (W.s < SEAL_SKINS) W.s++; else w.hides = (w.hides || 0) + 1;
  pop('a seal', 'meat');
  if (W.k === 1) log(w, `${p.name} comes up from the ${sideOf(w, W.x, W.y)} beach bent under the first seal: meat for the pot, a slab of blubber for the fire, and a thick grey skin pegged out to dry.`, 'good');
  sealFloat(w);
}

function forage(w, p) {
  for (let tries = 0; tries < 6; tries++) {
    const x = w.fire.x + ri(w, 25) - 12, y = w.fire.y + ri(w, 25) - 12;
    const tt = tile(w, x, y);
    if ((tt === T.GRASS || tt === T.FOREST) && lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5)) return { k: 'forage', x, y, h: 3 };
  }
  return null;
}

function wander(w, p, cx, cy, r, h) {
  for (let tries = 0; tries < 5; tries++) {
    const x = cx + ri(w, r * 2 + 1) - r, y = cy + ri(w, r * 2 + 1) - r;
    if (tile(w, x, y) !== T.WATER && lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5)) return newTask('idle', x, y, h);
  }
  return newTask('idle', cx, cy, h);
}

// buildings by id (they are only ever added, so the count says when to look again)
function bldById(w) {
  const c = cacheOf(w);
  if (c.hb !== w.buildings.length || c.hbA !== w.buildings) { c.hb = w.buildings.length; c.hbA = w.buildings; c.byId = new Map(); for (const o of w.buildings) if (!c.byId.has(o.id)) c.byId.set(o.id, o); }
  return c.byId;
}
function homeOf(w, p) {
  const id = p.lh != null ? p.lh : p.home; // a small child carried out of a fever house sleeps at the other one
  const b = id != null ? bldById(w).get(id) : null;
  return b && b.progress >= 1 ? b : { x: w.fire.x, y: w.fire.y + 1 };
}

function moveToward(p, tx, ty, sp = SPEED) {
  const dx = tx - p.x, dy = ty - p.y, dd = Math.sqrt(dx * dx + dy * dy);
  if (dd <= sp) { p.x = tx; p.y = ty; return true; }
  p.x = Math.round((p.x + (dx / dd) * sp) * 1000) / 1000;
  p.y = Math.round((p.y + (dy / dd) * sp) * 1000) / 1000;
  return false;
}

// night, gathering and alarm tasks dropped (without a reservation) when the day's work resumes
const DAY_DROP = new Set(['shore', 'gather', 'home', 'fest', 'race', 'tale', 'wake', 'mourn', 'search', 'lost', 'horn', 'watch', 'smudge', 'blaze', 'yfire', 'stone', 'vigil', 'wreck']);
function act(w, p, c, fx) {
  const a = ageY(w, p), h = c.hour;
  if (p.task && p.task.sea) { paddle(w, p, p.task, c, fx); return; } // out past the surf, nothing on land can call them
  if (w.lost && w.lost.cur && lostAct(w, p, a)) return; // someone is out in the fog: they wander, and everyone able goes looking
  if (w.horn && w.horn.hid === p.id) { // keeping the fog horn at the hearth
    p.asleep = false;
    if (!p.task || p.task.k !== 'horn') { release(w, p); p.task = { k: 'horn', x: w.fire.x + 1, y: w.fire.y - 1, h: 99 }; }
    walk(w, p, p.task.x + 0.5, p.task.y + 0.5);
    return;
  }
  if (w.watch && w.watch.hid === p.id && !taleNow(w, c)) { // sitting up by the fire on the beach
    p.asleep = false;
    if (!p.task || p.task.k !== 'watch') { release(w, p); p.task = { k: 'watch', x: w.watch.x, y: w.watch.y, h: 99 }; }
    walk(w, p, p.task.x + 0.5, p.task.y + 0.5);
    return;
  }
  if (w.vigil && w.vigil.cur && vigilAct(w, p, c)) return; // sitting the night out at the standing stones
  if (w.smudge && w.smudge.on.length && smudgeAct(w, p)) return; // out among the young grain, keeping a smoky fire going till dawn
  // the woodyard is burning: the first hands to hear run with water, at any hour
  if (w.wy && w.wy.fi && w.wy.fi.seen && a >= 14 && a < 65 && !p.sick && !p.hurt && yardFight(w, p)) return;
  // wildfire: everyone able goes out with green branches, dawn to late evening
  if (w.blaze && w.blaze.cur && w.t - w.blaze.cur.at >= BLAZE_SEEN && a >= 14 && a < 65 && !p.sick && !p.hurt && h >= 5 && h < 23 && blazeFight(w, p, c)) return; // even in a storm
  if (w.wreck && w.wreck.cur && wreckAct(w, p)) return; // down on the beach for a castaway, or carrying one up, by night if need be
  // after a wolf attack the village keeps in from dusk to full daylight
  const afraid = w.fauna && w.fauna.fear > w.t;
  const warned = !!(w.lore && w.lore.on === c.day + 1) && h >= LORE_READ && h < LORE_LATE && a >= 14 && a < 65 && !p.hurt && !p.sick; // a storm is called: work on by firelight
  const late = w.ale && w.ale.hd === c.day ? ALE_LATE : 21; // the harvest home: everyone sits up round the hearth
  const night = (h >= late && !warned) || h < (afraid ? 7 : 6) || (w.watch && w.watch.last === p.id && h < WATCH_REST) || (w.smudge && h < SMUDGE_REST && w.smudge.last.includes(p.id)); // the night's watcher sleeps late, and so do the smudgers
  const evening = h >= (afraid ? 16 : 18) && h < late;
  const storm = w.wx && w.wx.k === 'storm';
  if (((w.fest && w.fest.on === c.day) || (w.tale && w.tale.on === c.day) || (w.street && w.street.wk)) && gatherAct(w, p, c, h)) return;
  const kept = w.cough != null && coughKept(w, p); // a whooping child, or the parent sitting with a small one
  if (night || storm || p.sick || kept) { // in a storm nobody works outdoors: they wait it out at home. The sick keep to their beds
    if (p.task && p.task.k !== 'home') release(w, p);
    const home = (night && w.bench && w.bench.d >= c.day - 1 && benchBed(w, p, c)) || homeOf(w, p); // a bitter night: on the benches in the hall
    const off = (p.id % 3) * 0.25 - 0.25;
    if (!night && !storm) { // by day the sick lie wrapped up in the doorway, out of the smoke (and the coughers sit there)
      p.asleep = false;
      moveToward(p, home.x + 0.5 + off, home.y + 1.25);
      return;
    }
    if (walk(w, p, home.x + 0.5 + off, home.y + 0.5)) p.asleep = p.home != null;
    return;
  }
  p.asleep = false;
  if (w.mkt && w.mkt.d === c.day && !(p.task && (p.task.k === 'stall' || p.task.sea))) { // market day: the master leaves the work to stand at the trestle
    const st = stallTask(w, p, c);
    if (st) { release(w, p); reserve(w, p, st); }
  }
  if (w.land && w.land.tr === p.id && w.land.cur && !p.hurt && !(p.task && (p.task.k === 'barter' || p.task.k === 'stall' || p.task.sea))) { // a boat in: the trader leaves the work and goes down
    const bt = barterTask(w, p, c);
    if (bt) { release(w, p); reserve(w, p, bt); }
  }
  if (warned && warnedAct(w, p, c, fx, h)) return;
  if (evening) {
    if (p.task && p.task.k !== 'gather') release(w, p);
    if (!p.task) {
      const ang = (p.id * 2654435761) >>> 0;
      p.task = newTask('gather', w.fire.x + ((ang % 5) - 2), w.fire.y + (((ang >>> 8) % 3) - 1) + ((ang >>> 4) & 1 ? 1 : -1), 99);
    }
    walk(w, p, p.task.x + 0.5, p.task.y + 0.5);
    return;
  }
  if (p.mourn && mournAct(w, p, c, h)) return;
  if (w.squall && w.squall.cur && shoreWatch(w, p, a)) return; // the dugout is out in a squall: down to the landing to watch
  if (p.task) { const tk = p.task.k; if (DAY_DROP.has(tk) || (tk === 'herd' && !(w.goats && w.goats.hid === p.id))) p.task = null; }
  if (w.stones && w.stones.cur && stoneRope(w, p, c)) return; // on the ropes, dragging this summer's stone up to the ring
  // daytime
  if (w.goats && w.goats.hid === p.id) { // the herder goes where the goats are grazing
    const ht = herdTask(w, p);
    if (ht) {
      if (p.task && p.task.k !== 'herd') release(w, p);
      p.task = ht;
      walk(w, p, ht.x + 0.5, ht.y + 1);
      return;
    }
    if (p.task && p.task.k === 'herd') p.task = null;
  }
  if (!p.task && p.haul && !p.hurt) p.task = newTask('haul', w.fire.x, w.fire.y - 1, 1, p.haul);
  if (!p.task && p.lg && w.wy && !p.hurt) p.task = newTask('logs', w.wy.x + (p.id % WY_W), w.wy.y, 1); // the logs on the shoulder, to the woodyard
  if (!p.task) {
    if (a < 14 || a >= 65 || p.hurt) idleTask(w, p, c, h, a);
    else reserve(w, p, w.jobs ? jobHands(w, p, pickTask(w, p, c)) : pickTask(w, p, c));
  }
  const t = p.task;
  if (!walk(w, p, t.x + 0.5, t.y + 0.5)) return;
  if (t.k === 'paddle') { t.sea = 1; w.canoe.at = p.id; return; } // down at the boat: push off
  if (t.k === 'barter' && !barterReady(w)) return; // at the jetty before the goods are laid out: wait for them
  t.h--;
  if (t.h > 0) return;
  arrive(w, p, t, c, fx);
}

// act() is split into small pieces so the engine compiles each on its own: a rare branch taken for the first time
// (a midsummer, a storm warning, a mourner) rebuilds only its own small function, not the whole hourly walk.
function lostAct(w, p, a) {
  const L = w.lost.cur;
  if (p.id === L.id) { lostWander(w, p, L); return true; }
  if (L.seen && a >= 14 && a < 65 && !p.sick && !p.hurt && !(w.horn && w.horn.hid === p.id)) { search(w, p, L); return true; }
  return false;
}
function smudgeAct(w, p) {
  const o = w.smudge.on.find((q) => q.id === p.id);
  if (!o) return false;
  p.asleep = false;
  if (!p.task || p.task.k !== 'smudge') { release(w, p); p.task = { k: 'smudge', x: o.x, y: o.y, h: 99 }; }
  walk(w, p, o.x + 0.5, o.y + 0.5);
  return true;
}
// midsummer, the longest night and a wake: everyone it calls goes to their place. true if p is spoken for
function gatherAct(w, p, c, h) {
  if (w.fest && w.fest.on === c.day && h >= FEST_FROM && h < FEST_TO && !p.sick) { // midsummer: everyone (who can stand) to the bonfire
    const R = raceNow(w, c) ? w.fest.race : null, ri = R ? R.rs.findIndex((q) => q[0] === p.id) : -1;
    if (ri >= 0) { // on the line, out to the stake, home to the fire
      if (!p.task || p.task.k !== 'race') { // keep the place in the ring for afterwards
        const ring = p.task && p.task.k === 'fest' ? p.task : null;
        if (!ring) release(w, p);
        p.task = { k: 'race', x: Math.floor(R.ex), y: Math.floor(R.ey), h: 99, f: ring };
      }
      p.asleep = false;
      [p.x, p.y] = racePos(R, ri, h);
      return true;
    }
    if (p.task && p.task.k === 'race') p.task = p.task.f; // back to the same place in the ring
    if (p.task && p.task.k !== 'fest') release(w, p);
    if (!p.task) p.task = festSpot(w);
    p.asleep = false;
    walk(w, p, p.task.x + 0.5, p.task.y + 0.5);
    return true;
  }
  if (taleNow(w, c) && !p.sick) { // the longest night: everyone round the hearth to hear the tale
    if (p.task && p.task.k !== 'tale') release(w, p);
    if (!p.task) p.task = taleSpot(w, p);
    p.asleep = false;
    walk(w, p, p.task.x + 0.5, p.task.y + 0.5);
    return true;
  }
  if (wakeNow(w, c) && !p.sick && !p.hurt && w.street.wk.ids.includes(p.id)) { // sitting up in the hall with the dead
    if (p.task && p.task.k !== 'wake') release(w, p);
    if (!p.task) p.task = wakeSpot(w, p);
    p.asleep = false;
    walk(w, p, p.task.x + 0.5, p.task.y + 0.5);
    return true;
  }
  return false;
}
// a storm is called: the evening's work by firelight. true if p is spoken for
function warnedAct(w, p, c, fx, h) {
  if (p.task && p.task.k !== 'tie' && !p.task.eve) release(w, p);
  if (!p.task) { const t = prepTask(w, p); if (t) reserve(w, p, t); }
  const t = p.task;
  if (t) {
    if (!walk(w, p, t.x + 0.5, t.y + 0.5)) return true;
    if (--t.h > 0) return true;
    finish(w, p, t, c, fx);
    release(w, p);
    return true;
  }
  if (h >= 21) { // nothing left to do: to bed
    const home = homeOf(w, p);
    if (walk(w, p, home.x + 0.5 + (p.id % 3) * 0.25 - 0.25, home.y + 0.5)) p.asleep = p.home != null;
    return true;
  }
  return false;
}
// the morning after a death in the family: to the graveside. true if p is spoken for
function mournAct(w, p, c, h) {
  const [d, s] = p.mourn;
  if (c.day > d || (c.day === d && h >= MOURN_TO) || !w.yard) p.mourn = undefined;
  else if (c.day === d && h >= MOURN_FROM && !(p.task && (p.task.k === 'hunt' || p.task.k === 'haul'))) {
    if (!p.task || p.task.k !== 'mourn') { release(w, p); p.task = mournSpot(w, p, s); }
    walk(w, p, p.task.x + 0.5, p.task.y + 0.5);
    return true;
  }
  return false;
}
// children, the old and the hurt: play, chores and pottering about (only for a < 14, a >= 65 or hurt)
function idleTask(w, p, c, h, a) {
  let tt;
  if (a < 5) p.task = wander(w, p, homeOf(w, p).x, homeOf(w, p).y, 2, 3);
  else if (a >= 5 && a < 14 && w.wx.bow && w.wx.bow.x != null && bowOn(w, c) && (p.id + c.day) % 3 < BOW_CHASE) p.task = bowTask(w, p) || wander(w, p, w.fire.x, w.fire.y, 6, 2);
  else if (a < 14 && w.snow && snowOk(w, c) && (p.id + c.day) % 3 < SNOW_PLAY) p.task = snowTask(w, p, c) || wander(w, p, w.fire.x, w.fire.y, 6, 2);
  else if (a < 14 && a >= WADE_AGE && w.wade && wadeOk(w, c, h) && (p.id + c.day) % 3 < (w.wx.k === 'heat' ? 2 : 1)) p.task = wadeTask(w, p) || wander(w, p, w.fire.x, w.fire.y, 6, 2);
  else if (a < 14 && a >= TURN_AGE && w.hay && w.hay.w.length && (p.id + c.day) % 3 < 2 && (tt = turnTask(w, p, c))) reserve(w, p, tt);
  else if (((a >= PICK_AGE && a < 14) || (a >= 65 && !p.hurt)) && w.ergot && w.ergot.p >= 1 && (tt = spurTask(w, p, c))) reserve(w, p, tt);
  else if (a < 14) p.task = (a >= APP_AGE && learnTask(w, p)) || (climbOk(w, c, h) && climbToday(w, p, c, a) && climbTask(w, p)) || wander(w, p, w.fire.x, w.fire.y, 6, 2);
  else if (a >= 65 && !p.hurt && mktOn(w, c)) p.task = wander(w, p, w.fire.x, w.fire.y, 2, 3); // the old come out to watch the market
  else p.task = wander(w, p, homeOf(w, p).x, homeOf(w, p).y, 2, 4);
}
// the hours of a task are done at its spot: carry on to the next leg, or finish and let it go
function arrive(w, p, t, c, fx) {
  if (t.k === 'chop' && w.wy) { // another cut at the same tree while the shoulder can take more
    finish(w, p, t, c, fx);
    const i = idx(t.x, t.y);
    if ((p.lg || 0) < LOG_LOAD && w.tiles[i] === T.FOREST && w.wood[i] > 0) { t.h = t.ax ? 2 : 3; return; }
    release(w, p);
    return;
  }
  if (t.k === 'water' && !t.b && w.spring) { t.b = 1; t.x = w.spring.x; t.y = w.spring.y; t.h = 1; return; } // filled at the pool: the long walk home
  if (t.k === 'swap' && !t.b && t.q !== 'b') { // at the trade house door: the price handed over, and home with the good
    const hb = swapTrade(w, p, t) && w.buildings.find((o) => o.id === t.hb);
    if (hb) { t.b = 1; t.x = hb.x; t.y = hb.y + 1; t.h = 1; return; }
  }
  if (t.k === 'wrack' && !t.b) { // the basket is full of weed: up the beach to the field
    const f = w.fields.find((o) => o.id === t.f);
    if (f && !f.mk) { t.b = 1; t.x = f.x; t.y = f.y; t.h = MUCK_WORK; return; }
  }
  finish(w, p, t, c, fx);
  release(w, p);
}

function finish(w, p, t, c, fx) {
  if (t.k === 'idle') return; // the commonest by far: a wander ends with nothing to show (and no trade practised)
  if (p.tr && w.jobs) jobPractise(w, p, t.k);
  const pop = (text, color) => fx && fx.push({ x: t.x + 0.5, y: t.y, text, color });
  // the longer ones live in their own functions (compiled on their own, like act's pieces)
  if (t.k === 'harvest') harvestDone(w, p, t, pop);
  else if (t.k === 'plant') {
    const f = w.fields.find((o) => 'f' + o.id === t.key);
    if (f && f.stage === 'fallow' && f.sa == null && f.rs == null) {
      const fr = f.fr != null;
      f.stage = 'planted'; f.growth = 0; f.sn = w.t; f.flat = f.root = f.fr = f.ru = f.rl = f.rg = f.lost = f.eg = undefined; pop(fr ? 'sown again' : 'sown', 'muted');
      if (fr && w.wx.k !== 'cold' && !w.fields.some((o) => o.fr != null)) log(w, 'The last of the frost-black fields is dug over and sown again.', 'good');
    }
  } else if (t.k === 'build') buildDone(w, p, t, pop);
  else if (t.k === 'chop') chopDone(w, p, t, pop);
  else if (t.k === 'logs' || t.k === 'split' || t.k === 'shed') wyDone(w, p, t, c, pop);
  else if (t.k === 'clear') clearDone(w, t, pop);
  else if (t.k === 'fence') fenceDone(w, p, t, pop);
  else finishMore(w, p, t, c, pop);
}
function harvestDone(w, p, t, pop) {
  {
    const f = w.fields.find((o) => 'f' + o.id === t.key);
    if (!f || f.stage !== 'ripe') return;
    const base = FIELD_YIELD * w.harvest * (1 - (f.lost || 0)), sl = soilOf(f);
    const y = Math.round(base * sl / 100);
    if (f.mk && w.muck) { const more = Math.min(y, Math.round(base * f.mk / 100)); w.muck.g += more; w.muck.yg += more; }
    w.food += y; w.stats.yh += y; gl(w, 'h', y); f.stage = 'harvested'; f.growth = 0; rustCut(w, f, y); ergotCut(w, p, f, y); f.lost = f.mk = f.wk = undefined;
    if (f.flat) { f.flat = undefined; if (w.laid) { w.laid.n++; w.laid.g += y; w.laid.yg += y; } }
    f.sl = Math.round(sl * (1 - SOIL_TIRE) * 100) / 100; // the crop takes its strength out of the ground
    if (w.muck && !w.muck.tn && sl < SOIL_TIRED) soilSeen(w, p, f, sl);
    if (sl > 100 && w.blaze) ashCut(w, p, f, y - Math.round(base), sl);
    if (!w.muck && w.goats && w.learned && w.learned.goats != null && w.t - w.learned.goats >= MUCK_YEARS * TICKS_PER_YEAR &&
      d2(f.x + 0.5, f.y + 0.5, penMid(w.goats).x, penMid(w.goats).y) <= MUCK_NEAR * MUCK_NEAR) learnMuck(w, p, f);
    deed(w, p, 'g', y);
    if (t.eve && w.lore) w.lore.g++;
    pop('+' + y, 'food');
  }
}
function buildDone(w, p, t, pop) {
  {
    const b = w.buildings.find((o) => 'b' + o.id === t.key);
    if (!b || b.progress >= 1) return;
    if (!b.dmg) { const hs = b.hands || (b.hands = []); if (!hs.includes(p.id)) hs.push(p.id); }
    b.progress = Math.min(1, Math.round((b.progress + 4 / (b.kind === 'granary' ? GRANARY_WORK : HOUSE_WORK)) * 1000) / 1000);
    pop('+' + Math.round(b.progress * 100) + '%', 'build');
    if (b.progress >= 1 && b.hands) {
      for (const id of b.hands) deed(w, aliveId(w, id), 'h');
      b.hands = undefined;
    }
    if (b.progress >= 1 && b.dmg) {
      log(w, b.kind === 'granary' ? 'The granary roof is thatched again.' : b.burnt ? 'A burnt roof is thatched again.' : 'A storm-torn roof is mended.', 'good');
      b.dmg = b.burnt = undefined;
    } else if (b.progress >= 1 && b.kind === 'granary') {
      const n = w.buildings.filter((o) => o.kind === 'granary' && o.progress >= 1).length;
      if (n === 1) milestone(w, `The first granary stands on ${w.name}, its floor raised above the damp.`);
      else log(w, `A granary is finished. ${n} now guard the harvest.`, 'good');
    } else if (b.progress >= 1) {
      const n = w.buildings.filter((o) => o.progress >= 1 && isHouse(o)).length;
      if (n === 10 || n === 25 || n === 50) milestone(w, `The ${n}th house is raised on ${w.name}.`);
      else log(w, 'A new house is finished.', 'good');
      housing(w);
    }
  }
}
function chopDone(w, p, t, pop) {
  {
    const i = idx(t.x, t.y);
    if (w.tiles[i] !== T.FOREST) return;
    // a stool's poles are all cut at once, down to the stump; a tree near the village left too small to
    // fell again is cut to the stool and kept, once the island coppices
    const stool = !!w.copse && isStool(w, i);
    let got = stool ? w.wood[i] : Math.min(CHOP, w.wood[i]);
    if (!stool && w.copse && w.wood[i] - got < 6 && keepStool(w, t.x, t.y, i)) got = w.wood[i];
    w.wood[i] -= got;
    if (w.wy) p.lg = Math.round(((p.lg || 0) + got) * 100) / 100; // on the shoulder, for the woodyard
    else w.timber += got;
    if (t.ax && w.land) w.land.x = Math.max(0, Math.round((w.land.x - AXE_WEAR) * 1000) / 1000); // the good stone axe wears down
    if (stool) { w.copse.n++; w.copse.y += got; }
    if (w.wood[i] <= 0) { w.wood[i] = 0; if (!isStool(w, i)) setTile(w, i, T.GRASS); }
    pop('+' + got, 'wood');
  }
}
function clearDone(w, t, pop) {
  {
    const tt = tile(w, t.x, t.y);
    if ((tt !== T.GRASS && tt !== T.FOREST) || !needFields(w)) return;
    if (tt === T.FOREST) { const got = w.wood[idx(t.x, t.y)]; logsIn(w, got); w.wood[idx(t.x, t.y)] = 0; if (got) pop('+' + got, 'wood'); }
    const f = addField(w, { x: t.x, y: t.y });
    if (f && w.muck) { const yr = clock(w.t).year; if (w.muck.fy !== yr) { w.muck.fy = yr; w.muck.fn = 0; } w.muck.fn++; }
    if (f && w.fields.length % 10 === 0) log(w, `${w.fields.length} fields now ring the village.`, 'good');
  }
}
function fenceDone(w, p, t, pop) {
  {
    const f = w.fields.find((o) => 'g' + o.id === t.key);
    if (!f || f.fence || w.timber < FENCE_COST) return;
    w.timber -= FENCE_COST; f.fence = 1;
    w.fauna.fences = (w.fauna.fences || 0) + 1;
    pop('fenced', 'wood');
    if (w.fauna.fences === 1) milestone(w, `${p.name} ties off the last hazel rod. The first fence on ${w.name} stands between the grain and the woods.`);
  }
}
// the rest of the tasks, each short or handed on to its own system
function finishMore(w, p, t, c, pop) {
  if (t.k === 'fish' || t.k === 'forage') { shoreDone(w, p, t, pop); return; } // the commonest work that ends here, before the long list
  if (t.k === 'thatch') {
    thatchDone(w, p, t, c, pop);
  } else if (t.k === 'rogue') {
    rogueDone(w, p, t, pop);
  } else if (t.k === 'pare') {
    pareDone(w, p, t, pop);
  } else if (t.k === 'muck') {
    muckDone(w, p, t, pop);
  } else if (t.k === 'wrack') {
    if (t.b) wrackDone(w, p, t, pop);
  } else if (t.k === 'swap') {
    if (t.b) { swapDone(w, t); pop(SWAP_GOODS[t.q], 'muted'); }
    else if (t.q === 'b') mktBrowse(w, p, t, pop);
  } else if (t.k === 'cheese') {
    cheeseDone(w, p, pop);
  } else if (t.k === 'hay') {
    hayDone(w, p, t, pop);
  } else if (t.k === 'turn') {
    turnDone(w, p, t, pop);
  } else if (t.k === 'spur') {
    pickDone(w, p, pop);
  } else if (t.k === 'weave') {
    loomDone(w, p, pop);
  } else if (t.k === 'brew') {
    brewDone(w, p, pop);
  } else if (t.k === 'learn') {
    learnDone(w, p, t, pop);
  } else if (t.k === 'crowman') {
    scareDone(w, p, t, pop);
  } else if (t.k === 'pit') {
    pitDone(w, p, t, pop);
  } else if (t.k === 'well') {
    wellDone(w, p, t, pop);
  } else if (t.k === 'thorn') {
    thornDone(w, p, t, pop);
  } else if (t.k === 'jetty') {
    jettyDone(w, p, t, pop);
  } else if (t.k === 'pan') {
    panDone(w, p, t, pop);
  } else if (t.k === 'street') {
    streetDone(w, p, t, pop);
  } else if (t.k === 'hall') {
    hallDone(w, p, t, pop);
  } else if (t.k === 'barter') {
    barterDone(w, p, t, pop);
  } else if (t.k === 'water') {
    waterDone(w, p, t, pop);
  } else if (t.k === 'lay') {
    layDone(w, p, t, pop);
  } else if (t.k === 'hedge') {
    const f = w.fields.find((o) => 'q' + o.id === t.key);
    if (!f || f.hg != null || !w.hedge) return;
    f.hg = w.t; w.hedge.n++; w.hedge.y++;
    pop('hedge', 'food');
    if (w.hedge.n === 1) milestone(w, `${p.name} comes back from the woods with a basket of thorny slips and torn hands, and heels them into a trench along the field by the trees, a hand apart. They look like nothing at all. The first hedge is planted on ${w.name}.`);
  } else if (t.k === 'tend' && t.mw) {
    const o = w.people.find((q) => q.id === t.o), M = w.heal && w.heal.mw;
    if (!o || o.dead || !M) return;
    o.mw = c.day; M.v++; M.y++;
    pop('looked in', 'herb');
  } else if (t.k === 'tend') {
    const o = w.people.find((q) => q.id === t.o), H = w.heal;
    if (!o || o.dead || !(o.sick || o.hurt) || !H || H.s < 1) return;
    H.s--; H.n++; o.tend = c.day;
    deed(w, p, 'n');
    if (o.sick && o.eg === 1 && w.ergot) w.ergot.h++;
    else if (o.sick && w.fever) w.fever.t = (w.fever.t || 0) + 1;
    let honey = 0;
    if (o.hurt && w.bees && w.bees.hy >= 1) { w.bees.hy--; w.bees.mw++; honey = HONEY_WOUND; } // honey on the dressing keeps the bite clean
    if (o.hurt) o.hurt = Math.max(w.t + 1, o.hurt - (HERB_WOUND + honey) * TICKS_PER_DAY);
    pop(honey ? 'honey dressing' : 'tended', 'herb');
  } else if (t.k === 'herb') {
    const H = w.heal;
    if (!H) return;
    const got = Math.min(HERB_CAP - H.s, 4 + ri(w, 3));
    H.s += got;
    if (got > 0) pop('+' + got + ' herbs', 'herb');
  } else if (t.k === 'honey') {
    honeyDone(w, p, t, pop);
  } else if (t.k === 'clay') {
    if (!w.pot) return;
    w.pot.c += POT_CLAY;
    pop('+clay', 'muted');
  } else if (t.k === 'shape') {
    const P = w.pot;
    if (!P || P.c < 1) return;
    P.c--; P.wet++; P.sd = c.day;
    practise(w, p, 'pot', SKILL_GAIN.shape, true);
    pop('a jar', 'pot');
  } else if (t.k === 'fire') {
    if (!w.pot) return;
    const ok = fireKiln(w, p);
    if (ok) pop('+' + ok + ' jars', 'pot');
  } else if (t.k === 'snow') {
    snowDone(w, p, t);
  } else if (t.k === 'tie') {
    const b = w.buildings.find((o) => 'y' + o.id === t.key);
    if (b && b.progress >= 1 && !b.dmg) { b.tie = 1; pop('roped', 'muted'); }
  } else if (t.k === 'bow') {
    bowDone(w, p);
  } else if (t.k === 'wade') {
    wadeDone(w, p, c, pop);
  } else if (t.k === 'climb') {
    climbDone(w, p, c, pop);
  } else if (t.k === 'whale') {
    whaleCut(w, p, pop);
  } else if (t.k === 'seal') {
    sealDone(w, p, c, pop);
  } else if (t.k === 'dig') {
    const got = canoeDig(w, p, c);
    if (got) pop(got, 'build');
  } else if (t.k === 'hunt') {
    if (t.key === 'h0') strike(w, p, t);
  } else if (t.k === 'haul') {
    const n = MEAT[t.q] || 0;
    w.food += n; gl(w, 'm', n); p.haul = undefined;
    pop('+' + n, 'meat');
  }
}
// a basket of wild food from the woods, or a string of fish off the shore
function shoreDone(w, p, t, pop) {
  if (t.k === 'forage') {
    const got = Math.min(w.wild, 3 + ri(w, 3));
    w.wild -= got; w.food += got; gl(w, 'w', got);
    if (got > 0) pop('+' + got, 'food');
    return;
  }
  const got = Math.min(w.fish, 3 + ri(w, 4) + Math.floor(jobSkill(w, p, 'fish') / 35)); // a skilled fisher knows where they lie
  w.fish -= got; w.food += got; gl(w, 'f', got);
  deed(w, p, 'f', got);
  if (got > 0) pop('+' + got, 'fish');
}

// ---------- snowmen ----------
// In winter the children play in the snow on the green near the hearth. They roll a snowman (three balls,
// one per spell of rolling), name it, and once three stand the rest of the play goes in snowball fights.
// Snowmen last all winter and melt in spring. Children do no other work, so this is for the eye only.
// w.snow { k next id, n built ever, y built this year, men [{ id, x, y, s balls 1..3, m melting, nm name, by builder }] }.
const SNOW_MAX = 3;          // standing at once
const SNOW_PLAY = 2;         // of every 3 children, this many go out on a winter day
const SNOW_MELT = { clear: 0.45, rain: 0.7, heat: 1, fog: 0.3, storm: 0.6, cold: 0.05, snow: 0 }; // daily chance a melting snowman loses a ball
const SNOW_PROP = [ // what the children give a snowman named after someone, by byname
  ['Wolf-slayer', 'with a wolf pelt of dead bracken over its shoulders'], ['Hunter', 'with an ash stick for a spear'],
  ['Finder', 'with a burnt stick held up like a torch'], ['Builder', 'with a stone axe stuck in its belly'],
  ['Fisher', 'with a dried fish for a nose'], ['Reaper', 'with a crown of straw'], ['Swift', 'with a wreath of holly where the oak leaves should be'], ['','with a beard of dry grass'],
];
const snowOk = (w, c) => c.season === 3 && w.wx && w.wx.k !== 'storm' && w.wx.k !== 'fog' && (!w.lie || w.lie.d >= LIE_PLAY);

// ---------- lying snow ----------
// Snow settles and builds up over a snowy spell, holds through a cold snap and goes in a thaw: grey and patchy
// first, then mud. Early winter is bare brown ground until the first fall; the last of it goes in spring.
// The children only go out to the snowmen while there is snow on the ground, and a thaw slumps the snowmen.
// w.lie { d depth (0..LIE_MAX), t deepest since the ground was last bare, f year of the first lying snow }
export const LIE_MAX = 12;   // deepest it gets
export const LIE_FULL = 6;   // at this depth the whole island is white; below it the ground shows through
const LIE_PLAY = 3;          // enough to roll a snowman
const LIE_FALL = 3;          // added each day of snow
const LIE_THAW = { clear: 2, fog: 1, cold: 0, storm: 3, rain: 4, heat: 6, snow: 0 }; // lost each day, in winter
const LIE_SPRING = 2;        // and this much more each day once winter is over
function lieDay(w, c) {
  const L = w.lie, k = w.wx.k, was = L.d;
  if (k === 'snow') L.d = Math.min(LIE_MAX, L.d + LIE_FALL);
  else L.d = Math.max(0, L.d - (LIE_THAW[k] ?? 2) - (c.season !== 3 && L.d ? LIE_SPRING : 0));
  if (L.d > L.t) L.t = L.d;
  if (was < LIE_PLAY && L.d >= LIE_PLAY && c.season === 3 && L.f !== c.year) {
    L.f = c.year;
    log(w, `The first snow of the winter settles on ${w.name}. By noon the green is white and the paths are trodden black.`, 'info');
  }
  if (!L.d && was) {
    if (L.t >= LIE_FULL) log(w, c.season === 3
      ? 'A thaw. The snow goes grey and then to mud, and only the drifts in the lee of the houses are left.'
      : `The last of the snow is gone from the hollows. The ground on ${w.name} is bare and wet.`, 'info');
    L.t = 0;
  }
}
function learnSnow(w, c) {
  if (w.snow || c.season !== 3 || !w.wx || w.wx.k !== 'snow' || !w.techs.includes('fire')) return;
  const kids = w.people.filter((p) => !p.dead && ageY(w, p) >= 4 && ageY(w, p) < 14);
  if (kids.length < 2) return;
  w.snow = { k: 0, n: 0, y: 0, men: [] };
  w.techs.push('snowmen');
  const a = kids[0], b = kids[1];
  milestone(w, `The snow lies knee-deep and the houses are full of smoke and squabbling, so the children are sent out to the green. ` +
    `${a.name} and ${b.name} pack a snowball, roll it until it will not move, and heave a second one on top. By dusk a white figure stands by the hearth with pebble eyes and a stick for a nose, and the children of ${w.name} build snowmen every winter from now on.`);
}

// ---------- tracks in the snow ----------
// Snow that has stopped falling keeps every step. While it lies, each beast that moves leaves a line of prints
// that can be read for a day and a half, until the next fall covers it or a thaw takes it. At first light the
// best hunter out reads them: wolf prints close by the houses or the goat pen mean the pack came in during the
// night, and the village keeps close from mid-afternoon; a hunt while the prints are fresh follows them
// straight to the beast. w.trk { pr [[beast id, x0, y0, x1, y1 (quarter tiles), kind, tick]] oldest first,
// n wolf warnings, t hunts on a trail, k beasts taken on one, wl tick of the last warning, ww where it was }
const TRK_AGE = 36;          // hours a print stays readable
const TRK_MAX = 240;         // stretches of trail kept at once
const TRK_KIND = { wolf: 0, boar: 1, deer: 2, lone: 3, bear: 4 };
const TRK_READ = 7;          // the hour they are read
const TRK_NIGHT = 11;        // wolf prints made in the dark, from this many hours before the reading
const TRK_NEAR = 3 * 3;      // wolf prints this close (squared) to a house or the pen are a warning
const TRK_GAP = 20;          // days between warnings (two or so a winter: the pack is always about, it is news when it comes right in)
const TRK_FEAR = 17;         // hours the village keeps close after a warning (till midnight)
const TRK_ODDS = 1.4;        // a hunt on a fresh trail
export const trkFresh = (w) => !!(w.lie && w.lie.d >= LIE_PLAY && w.wx && w.wx.k !== 'snow');
function trackHour(w, c) {
  const K = w.trk;
  if (!trkFresh(w)) { if (K.pr.length) K.pr = []; return; } // falling snow fills them in; a thaw takes them
  while (K.pr.length && K.pr[0][6] < w.t - TRK_AGE) K.pr.shift();
  for (const b of w.beasts) {
    const k = TRK_KIND[b.k];
    if (k === undefined || (b.x === b.px && b.y === b.py) || tile(w, Math.floor(b.x), Math.floor(b.y)) === T.WATER) continue;
    K.pr.push([b.id, Math.round(b.px * 4), Math.round(b.py * 4), Math.round(b.x * 4), Math.round(b.y * 4), k, w.t]);
  }
  while (K.pr.length > TRK_MAX) K.pr.shift();
  if (c.hour === TRK_READ) trackRead(w);
}
// the one who reads them: whoever has taken the most beasts, the eldest of them if none has
function trackReader(w) {
  let best = null, bs = -1;
  for (const p of w.people) {
    if (p.dead || p.sick || p.hurt) continue;
    const a = ageY(w, p);
    if (a < 14 || a >= 65) continue;
    const s = p.dd ? (p.dd.w || 0) + (p.dd.b || 0) + (p.dd.d || 0) : 0;
    if (s > bs || (s === bs && p.born < best.born)) { best = p; bs = s; }
  }
  return best;
}
function trackRead(w) {
  const K = w.trk, F = w.fauna;
  if (!K.pr.length || !w.techs.includes('hunting')) return;
  const R = trackReader(w);
  if (!R) return;
  const she = R.sex === 'f' ? 'She' : 'He';
  // last night's wolf prints near the houses or the pen
  const spots = [];
  if (w.goats && w.goats.pen) spots.push({ x: w.goats.pen.x + 1, y: w.goats.pen.y + 1, what: 'the goat pen' });
  for (const b of w.buildings) if (isHouse(b) && b.progress >= 1) spots.push({ x: b.x + 0.5, y: b.y + 0.5, what: 'the doors' });
  let near = null;
  for (const e of K.pr) {
    if ((e[5] !== 0 && e[5] !== 3) || e[6] < w.t - TRK_NIGHT || e[6] > w.t - 2) continue; // 20:00 to 05:00
    near = spots.find((s) => d2(e[3] / 4, e[4] / 4, s.x, s.y) < TRK_NEAR);
    if (near) break;
  }
  if (!w.techs.includes('tracks')) {
    w.techs.push('tracks');
    const seen = [];
    if (K.pr.some((e) => e[5] === 2)) seen.push('the paired slots of deer along the meadow edge');
    if (K.pr.some((e) => e[5] === 0 || e[5] === 3)) seen.push(`the round four-toed pads of wolves in a line out of the trees${near ? ` and right up to ${near.what}` : ''}`);
    if (K.pr.some((e) => e[5] === 1)) seen.push('the deep scuffed trough a boar leaves');
    if (K.pr.some((e) => e[5] === 4)) seen.push('a bear\'s broad prints, each as long as a forearm');
    milestone(w, `The snow stopped before dawn. ${R.name} is first out of doors and finds ${w.name} written over in the night: ` +
      `${seen.length > 1 ? seen.slice(0, -1).join(', ') + ' and ' + seen[seen.length - 1] : seen[0]}. ` +
      `${she} follows one line until the prints are so fresh the snow is still crumbling at their edges. ${w.name} learns to read tracks in the snow.`);
  }
  if (!near || (K.wl != null && w.t - K.wl < TRK_GAP * TICKS_PER_DAY)) return;
  K.wl = w.t; K.n++; K.ww = { x: Math.floor(near.x), y: Math.floor(near.y) };
  F.fear = Math.max(F.fear, w.t + TRK_FEAR);
  log(w, K.n === 1
    ? `Wolf prints in the new snow, right up to ${near.what} and away again. ${R.name} crouches over them at first light: the pack came in close while everyone slept. Nobody goes far from the houses today, and everyone is in by mid-afternoon with the doors barred.`
    : `Wolf prints again by ${near.what} in the morning snow. ${R.name} reads them and the village keeps close till dark.`, 'bad');
}
// is there a fresh trail of this beast to follow?
const trailOf = (w, q) => !!(w.trk && trkFresh(w) && w.techs.includes('tracks') && w.trk.pr.some((e) => e[5] === TRK_KIND[q] && e[6] >= w.t - 24));
function snowSite(w) {
  const S = w.snow;
  for (let tries = 0; tries < 14; tries++) {
    const x = w.fire.x + ri(w, 13) - 6, y = w.fire.y + ri(w, 13) - 6;
    const tt = tile(w, x, y);
    if (tt !== T.GRASS && tt !== T.SAND) continue;
    if (d2(x, y, w.fire.x, w.fire.y) < 5) continue;
    if (S.men.some((m) => d2(m.x, m.y, x, y) < 5)) continue;
    if (tile(w, x, y + 1) === T.BUILD || tile(w, x, y - 1) === T.BUILD) continue;
    return [x, y];
  }
  return null;
}
// the snowman's name: someone with a byname first, otherwise the eldest, otherwise none
function snowName(w) {
  if (rnd(w) < 0.4) return null;
  const named = w.people.filter((p) => !p.dead && byname(p) && ageY(w, p) >= 14);
  if (named.length && rnd(w) < 0.7) { const p = named[ri(w, named.length)]; return `${p.name} ${byname(p)}`; }
  const g = (w.graves || []).filter((o) => o.by);
  if (g.length && rnd(w) < 0.5) { const o = g[ri(w, g.length)]; return `${o.n} ${o.by}`; }
  const e = elder(w);
  return e ? e.name : null;
}
function snowTask(w, p, c) {
  const S = w.snow, side = (p.id & 1) ? 1 : -1;
  let m = S.men.find((o) => o.s < SNOW_MAX && !o.m);
  if (!m && S.men.length < SNOW_MAX) {
    const at = snowSite(w);
    if (at) { m = { id: S.k++, x: at[0], y: at[1], s: 0, m: 0, nm: null, by: p.id }; S.men.push(m); }
  }
  if (m && m.s < 3) return { k: 'snow', x: m.x + side, y: m.y, h: 2 + ri(w, 2), o: m.id };
  const x = w.fire.x + ri(w, 11) - 5, y = w.fire.y + ri(w, 11) - 5; // a snowball fight on the green
  return tile(w, x, y) !== T.WATER && lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5) ? { k: 'snow', x, y, h: 3 + ri(w, 2) } : null;
}
function snowDone(w, p, t) {
  const S = w.snow, m = S && t.o != null && S.men.find((o) => o.id === t.o);
  if (!m || m.m || m.s >= 3) return;
  m.s++;
  if (m.s < 3) return;
  S.n++; S.y++;
  m.nm = snowName(w);
  const who = aliveId(w, m.by), two = who && who !== p, by = two ? `${who.name} and ${p.name} finish` : `${p.name} finishes`;
  if (S.y === 1 || m.nm) log(w, m.nm
    ? `${by} a snowman by the hearth ${SNOW_PROP.find(([k]) => m.nm.endsWith(k))[1]}. The children call it ${m.nm}.`
    : `${by} ${S.y === 1 ? 'the first snowman of the winter' : 'a snowman'} by the hearth, with pebble eyes and a stick nose.`, 'good');
}
function snowDay(w, c) {
  if (!w.snow) { learnSnow(w, c); return; }
  const S = w.snow;
  if (c.doy === 0) S.y = 0;
  for (const m of S.men) {
    const tt = tile(w, m.x, m.y);
    if (tt !== T.GRASS && tt !== T.SAND) { m.s = 0; m.m = 1; }
    else if ((c.season !== 3 || (w.lie && !w.lie.d)) && m.s > 0) { // spring or a thaw: they slump, lean and shrink into the mud
      if (!m.m) m.m = 1;
      if (rnd(w) < (SNOW_MELT[w.wx.k] ?? 0.4)) m.s--;
    }
  }
  const had = S.men.length;
  S.men = S.men.filter((m) => m.s > 0 || (c.season === 3 && !m.m));
  if (had && !S.men.length && c.season !== 3) log(w, `The last snowman by the hearth slumps into the mud. Spring has come to ${w.name}.`, 'info');
}

// ---------- the standing stones ----------
// Once the stores are full and there are hands to spare after the harvest, the eldest marks out a ring on open
// grass away from the houses, and every summer after that a crew drags one boulder up from the shore on log
// rollers and stands it in the ring: levered onto the logs, a few tiles an hour on the ropes, then a pit dug and
// the stone hauled upright, and a feast. Each stone is raised for one of the dead. Eight close the ring.
// w.stones { cx, cy centre tile, sx, sy the boulders on the shore, s [{ k slot, y year, n on the ropes, nm raised
//   for, g their id, t tick }], cur null | { x, y, px, py the stone (tile coords), k slot, ids today's crew, w hours
//   levering, h hours on the ropes, up hours raising, d day begun, nm raised for, g their id, ld who led it },
//   n stones up, y year of the last, hurt feet crushed, at tick learned, nm who marked the ring, done tick closed }
export const STONE_RING = [[0, -3], [2, -2], [3, 0], [2, 2], [0, 3], [-2, 2], [-3, 0], [-2, -2]]; // slots round the centre
const STONE_ORDER = [0, 4, 2, 6, 1, 5, 3, 7]; // north and south first, then east and west, then between
const STONE_R2 = 10;          // the ground kept clear round the centre (squared tiles)
const STONE_POP = 20, STONE_ADULTS = 10; // islanders, and grown ones, before anyone thinks of it
const STONE_RICH = 200;       // food per head in the stores before the ring is marked out
const STONE_SPARE = 120;      // food per head before a summer's haul begins
const STONE_FROM = 140, STONE_TO = 215; // days of the year a haul may begin: after midsummer, into early autumn
const STONE_GO = 0.3;         // chance a fair morning in that window is the morning
const STONE_H0 = 6, STONE_H1 = 18; // hours on the ropes
const STONE_MIN = 6, STONE_MAX = 10; // a crew
const STONE_PULL = 0.06;      // tiles an hour for each one on the ropes
const STONE_TOP = 0.6;        // and never faster than this
export const STONE_LEVER = 3; // hours to lever it out of the sand and onto the rollers
export const STONE_UP = 4;    // hours to dig the pit and haul it upright
const STONE_SLIP = 0.004;     // chance an hour on the ropes that it slews off the logs onto a foot
const STONE_HURT = 8;         // days the foot keeps them in
const STONE_FEAST = 3;        // extra food each islander eats the night a stone goes up
export const stoneOn = (w, c) => !!(w.stones && w.stones.cur && w.stones.cur.ids.length && (c.season === 1 || c.season === 2) &&
  c.hour >= STONE_H0 && c.hour < STONE_H1 && w.wx && w.wx.k !== 'storm' && w.wx.k !== 'snow');
export const stoneSlot = (S, k) => [S.cx + STONE_RING[k][0] + 0.5, S.cy + STONE_RING[k][1] + 0.5];
function stoneHand(w, p) {
  if (p.dead || p.sick || p.hurt || p.cg) return false;
  const a = ageY(w, p);
  if (a < 16 || a >= 50) return false;
  if ((w.horn && w.horn.hid === p.id) || (w.watch && w.watch.hid === p.id) || (w.goats && w.goats.hid === p.id) ||
    (w.heal && w.heal.id === p.id) || (w.pot && w.pot.id === p.id) || (w.canoe && w.canoe.at === p.id)) return false;
  return !(w.cough && coughKept(w, p));
}
// open ground 8 to 18 tiles from the hearth, no water within 6, nothing built within 4, grass or woods (no stools) inside the ring
function stoneSite(w) {
  let best = null, bs = 1e9;
  const { x: fx, y: fy } = w.fire;
  for (let y = 6; y < MAP - 6; y++) for (let x = 6; x < MAP - 6; x++) {
    const dd = d2(x, y, fx, fy);
    if (dd < 64 || dd > 324) continue;
    let sc = Math.abs(dd - 120) / 12 + hash(x, y, w.seed + 61) * 3;
    if (sc >= bs) continue;
    let ok = true, nf = 0;
    for (let yy = y - 6; yy <= y + 6 && ok; yy++) for (let xx = x - 6; xx <= x + 6; xx++) {
      const q = d2(xx, yy, x, y);
      if (q > 36) continue;
      const t = tile(w, xx, yy);
      if (t === T.WATER || (q <= 16 && t === T.BUILD)) { ok = false; break; }
      if (q > STONE_R2) continue;
      if (t === T.FOREST && !isStool(w, idx(xx, yy))) nf++;
      else if (t !== T.GRASS) { ok = false; break; }
    }
    sc += nf * 0.4;
    if (!ok || sc >= bs || !lineOfLand(w, fx + 0.5, fy + 0.5, x + 0.5, y + 0.5)) continue;
    bs = sc; best = { x, y };
  }
  return best;
}
// grey boulders on a beach 9 to 20 tiles off, in a straight run of land to the ring
function stoneShore(w, cx, cy) {
  let best = null, bs = 1e9;
  for (let y = 0; y < MAP; y++) for (let x = 0; x < MAP; x++) {
    if (w.tiles[idx(x, y)] !== T.SAND) continue;
    const dd = d2(x, y, cx, cy);
    if (dd < 81 || dd > 400) continue;
    const sc = Math.abs(dd - 144) / 12 + hash(x, y, w.seed + 67) * 4;
    if (sc >= bs) continue;
    let ok = true;
    for (const [ox, oy] of STONE_RING) if (!lineOfLand(w, x + 0.5, y + 0.5, cx + ox + 0.5, cy + oy + 0.5)) { ok = false; break; }
    if (!ok) continue;
    bs = sc; best = { x, y };
  }
  return best;
}
function learnStones(w, c) {
  if (c.season !== 1 || c.doy < STONE_FROM || c.doy > STONE_TO || !w.yard || !w.techs.includes('midsummer')) return;
  const n = w.people.length;
  if (n < STONE_POP || w.food < n * STONE_RICH || !w.wx || (w.wx.k !== 'clear' && w.wx.k !== 'heat')) return;
  if (w.people.filter((p) => ageY(w, p) >= 14).length < STONE_ADULTS || rnd(w) >= 0.2) return;
  const who = elder(w), at = who && stoneSite(w), sh = at && stoneShore(w, at.x, at.y);
  if (!sh) return;
  for (let y = at.y - 3; y <= at.y + 3; y++) for (let x = at.x - 3; x <= at.x + 3; x++) {
    if (d2(x, y, at.x, at.y) > STONE_R2) continue;
    const i = idx(x, y);
    logsIn(w, w.wood[i]); w.wood[i] = 0;
    setTile(w, i, T.BUILD);
  }
  w.stones = { cx: at.x, cy: at.y, sx: sh.x, sy: sh.y, s: [], cur: null, n: 0, y: 0, hurt: 0, at: w.t, nm: who.name, done: null };
  w.techs.push('stones');
  const he = pron(who), He = Cap(he);
  milestone(w, `${who.name} stands a long time by the burying ground, where the ring of small stones round the dead is half grown over with grass. ` +
    `The stores are fuller than they have ever been, ${he} says, the grain is in and there are hands to spare: ${w.name} should raise something that will still be standing when everyone at the fire tonight is in the ground. ` +
    `On the open grass ${sideOf(w, at.x, at.y)} of the village ${he} walks a circle round a peg on a cord and drives in eight stakes. Down on the ${sideOf(w, sh.x, sh.y)} shore lie grey boulders as long as a man. ` +
    `${He} says one will be dragged up on rollers every summer after the harvest, and stood in the ring for one of the dead. ${w.name} begins a ring of standing stones.`);
}
// the one this summer's stone is raised for: the longest dead who has none yet, else the one who marked the ring
function stoneFor(w) {
  const S = w.stones, used = new Set(S.s.map((o) => o.g));
  const g = (w.graves || []).find((o) => !used.has(o.id));
  return g ? { nm: g.n, g: g.id } : { nm: S.nm, g: null };
}
function stoneDay(w, c) {
  if (!w.stones) { learnStones(w, c); return; }
  const S = w.stones;
  if (S.cur || S.s.length >= STONE_RING.length || S.y >= c.year) return;
  if ((c.season !== 1 && c.season !== 2) || c.doy < STONE_FROM || c.doy > STONE_TO) return;
  if (!w.wx || (w.wx.k !== 'clear' && w.wx.k !== 'heat') || (w.fest && w.fest.on === c.day)) return;
  if (w.food < w.people.length * STONE_SPARE || workLists(w).ripe.length) return;
  if (w.people.filter((p) => stoneHand(w, p)).length < STONE_MIN || rnd(w) >= STONE_GO) return;
  const f = stoneFor(w), x = S.sx + 0.5, y = S.sy + 0.5;
  S.cur = { x, y, px: x, py: y, k: STONE_ORDER[S.s.length], ids: [], d: c.day, w: 0, h: 0, up: 0, nm: f.nm, g: f.g, ld: null };
}
// each morning of the haul: the strongest who are free, those who have hauled before first
function stoneCrew(w, c) {
  const S = w.stones, C = S.cur;
  C.ids = [];
  if ((c.season !== 1 && c.season !== 2) || !w.wx || w.wx.k === 'storm' || w.wx.k === 'snow' || workLists(w).ripe.length) return;
  const hands = w.people.filter((p) => stoneHand(w, p));
  if (hands.length < STONE_MIN) return;
  hands.sort((a, b) => ((b.dd && b.dd.s) || 0) - ((a.dd && a.dd.s) || 0) || a.born - b.born || a.id - b.id);
  C.ids = hands.slice(0, STONE_MAX).map((p) => p.id);
  if (C.ld != null) return;
  C.ld = hands[0].name;
  log(w, `At first light ${hands[0].name} leads ${C.ids.length - 1} others down to the boulders on the ${sideOf(w, S.sx, S.sy)} shore with ropes of plaited hide and an armful of logs. This summer's stone is for ${C.nm}.`, 'good');
}
function stoneHour(w, c, fx) {
  const S = w.stones, C = S.cur;
  C.px = C.x; C.py = C.y;
  if (c.hour === STONE_H0) stoneCrew(w, c);
  if (!stoneOn(w, c)) return;
  const on = [];
  for (const id of C.ids) { const p = aliveId(w, id); if (p && !p.hurt && d2(p.x, p.y, C.x, C.y) <= 16) on.push(p); }
  if (on.length * 2 < STONE_MIN) return; // still walking out to it
  if (C.w < STONE_LEVER) { C.w++; return; } // levering it up out of the sand and onto the logs
  const [tx, ty] = stoneSlot(S, C.k), dx = tx - C.x, dy = ty - C.y, dd = Math.sqrt(dx * dx + dy * dy);
  if (dd > 0.001) {
    const sp = Math.min(STONE_TOP, STONE_PULL * on.length) * (w.wx.k === 'rain' || w.wx.k === 'fog' ? 0.5 : 1); // mud and wet ropes
    C.h++;
    if (dd <= sp) { C.x = tx; C.y = ty; } else { C.x = Math.round((C.x + (dx / dd) * sp) * 1000) / 1000; C.y = Math.round((C.y + (dy / dd) * sp) * 1000) / 1000; }
    if (rnd(w) < STONE_SLIP) {
      const p = on[ri(w, on.length)];
      p.hurt = Math.max(p.hurt || 0, w.t + STONE_HURT * TICKS_PER_DAY);
      release(w, p);
      C.ids = C.ids.filter((id) => id !== p.id);
      S.hurt++;
      log(w, `The stone slews off the rollers on a slope and comes down on ${p.name}'s foot. ${Cap(pron(p))} is carried home white in the face, and the others lever it back onto the logs.`, 'bad');
      if (fx) fx.push({ x: p.x, y: p.y - 0.5, text: 'crushed foot', color: 'sick' });
    }
    return;
  }
  if (++C.up < STONE_UP) return; // the pit dug, the stone tipped in and hauled upright with ropes and props
  stoneUp(w, c, fx, on.length);
}
function stoneUp(w, c, fx, n) {
  const S = w.stones, C = S.cur, [tx, ty] = stoneSlot(S, C.k);
  S.s.push({ k: C.k, y: c.year, n, nm: C.nm, g: C.g, t: w.t });
  S.n++; S.y = c.year; S.cur = null;
  for (const id of C.ids) { const p = aliveId(w, id); if (p) { deed(w, p, 's'); if (p.task && p.task.k === 'stone') p.task = null; } }
  const eat = Math.min(Math.floor(w.food * 0.05), w.people.length * STONE_FEAST);
  w.food = Math.round((w.food - eat) * 100) / 100; gl(w, 'x', eat);
  if (fx) fx.push({ x: tx, y: ty - 1, text: 'a stone stands', color: 'food' });
  const left = STONE_RING.length - S.s.length;
  if (S.n === 1) milestone(w, `${n} islanders lean back on the ropes, the stone tips over the lip of the pit and drops in with a thud the children feel through their feet. ` +
    `Packed round with rubble and stamped down, it stands taller than any of them: the first standing stone on ${w.name}, raised for ${C.nm}. That night the stores are opened and there is a feast in the ring.`);
  else if (!left) {
    S.done = w.t;
    const yrs = c.year - clock(S.at).year + 1;
    milestone(w, `The eighth stone drops into its pit and the ring is closed, ${yrs} summers after ${S.nm} drove in the stakes. ` +
      `That evening everyone on ${w.name} walks out and stands inside it, among stones raised for ${S.s.slice(0, 3).map((o) => o.nm).join(', ')} and the rest, and for once nobody has much to say.`);
  } else log(w, `Another stone goes up in the ring, raised for ${C.nm}: ${S.s.length} of ${STONE_RING.length} stand now. ${n} hands were on the ropes, and there is a feast in the ring tonight.`, 'good');
}
// on the ropes: strung out ahead of the stone while it is hauled, round it while it is levered or raised
function stoneRope(w, p, c) {
  const S = w.stones, C = S.cur, i = C.ids.indexOf(p.id);
  if (i < 0 || p.hurt || !stoneOn(w, c)) return false;
  if (p.task && p.task.k !== 'stone') release(w, p);
  const [tx, ty] = stoneSlot(S, C.k), dx = tx - C.x, dy = ty - C.y, dd = Math.sqrt(dx * dx + dy * dy);
  const pull = C.w >= STONE_LEVER && dd > 0.001;
  let sx, sy;
  if (pull) {
    const ux = dx / dd, uy = dy / dd, along = 1.2 + (i >> 1) * 0.55, side = i & 1 ? 0.4 : -0.4;
    sx = C.x + ux * along - uy * side; sy = C.y + uy * along + ux * side;
  } else { const [rx, ry] = RING[(i * 5) % 24]; sx = C.x + rx * 1.1; sy = C.y + ry * 1.1; }
  if (tile(w, Math.floor(sx), Math.floor(sy)) === T.WATER) { sx = C.x; sy = C.y; }
  sx = Math.round(sx * 1000) / 1000; sy = Math.round(sy * 1000) / 1000;
  p.task = { k: 'stone', x: Math.floor(sx), y: Math.floor(sy), h: 99, pull: pull ? 1 : 0 };
  walk(w, p, sx, sy);
  return true;
}

// ---------- the night at the stones ----------
// Once stones stand in the ring, a child does not become grown just by getting tall. On a clear night near the
// full moon in autumn, every islander of 13 to 17 who has not done it walks out after supper, the eldest with
// them as far as the ring, and sits alone till first light by a stone raised for one of the dead, with a small
// fire in the middle. Whoever is still there at dawn is counted among the grown. A howl in the woods or a noise
// in the dark sends some running home; they must sit it again, and nobody is pledged to one who ran until they
// have. A storm or snow in the night sends them all home, and the night does not count either way.
// w.vigil { n sat it out ever, r ran ever, k nights ever, d day of the last, y its year, nm first to sit it,
//   at tick learned, cur null | { d day it began, on [{ id, x, y, nm stone for }], ld eldest id, ln eldest name,
//   ran [names] } }; p.vg year they sat it out, p.vr times they ran home
const VIGIL_AGE = 13, VIGIL_TO = 18; // ages who sit it the first time
const VIGIL_LATE = 30;       // one who ran home keeps trying until this age
const VIGIL_MOON = 13;       // moonlight it needs (15 = full)
const VIGIL_GO = 0.5;        // chance a fit night is the night
const VIGIL_GAP = 20;        // days between nights at the stones (one each moon at most)
const VIGIL_OUT = 19;        // after supper they walk out; the eldest turns home at 21
export const VIGIL_HOME = 6; // first light: home to the hearth
const VIGIL_FEAR = 0.012;   // chance an hour (22:00 to 05:00) that a noise in the dark sends one running
const VIGIL_SOUNDS = ['an owl shrieks right over the ring', 'the fire spits and sinks, and the stones stand up black all round', 'something moves out in the long grass and stops when they stop breathing',
  'a stone seems to lean in when the fire flickers', 'the wind gets up and moans round the stones like a voice'];
export const vigilOn = (w) => !!(w.vigil && w.vigil.cur && w.vigil.cur.on.length);
export const vigilFire = (w, c) => { // the small fire in the middle of the ring, lit from the walk out till dawn
  const C = vigilOn(w) && w.vigil.cur;
  if (!C || !w.stones) return null;
  return (c.day === C.d && c.hour >= VIGIL_OUT + 1) || (c.day === C.d + 1 && c.hour < VIGIL_HOME) ? { x: w.stones.cx + 0.5, y: w.stones.cy + 0.5 } : null;
};
export const vigilWas = (p) => (p.vg ? `sat the night out at the standing stones in year ${p.vg}` : p.vr ? `ran home from the stones in the dark${p.vr > 1 ? ` ${p.vr} times` : ''}; must sit it again` : null);
const vigilShy = (p) => !!p.vr && !p.vg; // ran from the stones, and not sat it out since: nobody is pledged to them
function vigilFit(w, p) {
  if (p.dead || p.vg || p.sick || p.hurt || p.cg || p.home == null || isLost(w, p)) return false;
  const a = ageY(w, p);
  if (a < VIGIL_AGE || a >= (p.vr ? VIGIL_LATE : VIGIL_TO)) return false;
  return !((w.watch && w.watch.hid === p.id) || (w.heal && w.heal.id === p.id));
}
function vigilDay(w, c) {
  const V = w.vigil, R = w.stones;
  if (V && V.cur) { // a night already under way: did the weather turn at midnight?
    if (w.wx.k === 'storm' || w.wx.k === 'snow') vigilBroken(w);
    return;
  }
  if (!R || !R.s.length || c.season !== 2 || moonLight(c.day) < VIGIL_MOON) return;
  if (!w.wx || (w.wx.k !== 'clear' && w.wx.k !== 'cold') || (V && c.day - V.d < VIGIL_GAP)) return;
  if ((w.lost && w.lost.cur) || (w.blaze && w.blaze.cur) || (w.ale && w.ale.hd === c.day)) return;
  const can = w.people.filter((p) => vigilFit(w, p));
  if (!can.length || rnd(w) >= VIGIL_GO) return;
  can.sort((a, b) => a.born - b.born || a.id - b.id);
  const ld = elder(w), take = can.slice(0, R.s.length); // one to a stone
  const on = take.map((p, i) => {
    const o = R.s[i], [ox, oy] = STONE_RING[o.k];
    return { id: p.id, x: Math.round((R.cx + 0.5 + ox * 0.62) * 1000) / 1000, y: Math.round((R.cy + 0.5 + oy * 0.62 + 0.3) * 1000) / 1000, nm: o.nm };
  });
  if (!V) {
    w.vigil = { n: 0, r: 0, k: 0, d: c.day, y: c.year, nm: take[0].name, at: w.t, cur: null };
    w.techs.push('vigil');
    const p = take[0], he = ld ? pron(ld) : 'they', His = p.sex === 'f' ? 'Her' : 'His';
    milestone(w, `${ld ? ld.name : 'The eldest'} watches ${p.name} carry a full skin of water up from the spring without stopping, and says ${he} has seen ${p.sex === 'f' ? 'her' : 'him'} grow a hand taller since the spring. ` +
      `But nobody on ${w.name} should become grown just by getting tall. Tonight the moon is full, and ${p.name} will walk out to the standing stones, sit alone till first light by the stone raised for ${on[0].nm}, with a small fire and ${poss(p)} back to the village, and walk home at dawn. ` +
      `${His} mother packs ${poss(p)} cloak with a heel of bread. From now on every child of ${w.name} sits a night at the stones in the first autumn after turning thirteen.`);
  }
  const W = w.vigil;
  W.d = c.day; W.y = c.year; W.k++;
  W.cur = { d: c.day, on, ld: ld && !take.includes(ld) ? ld.id : null, ln: ld ? ld.name : null, ran: [] };
}
const vigilNames = (w, ids) => { const n = ids.map((id) => { const p = aliveId(w, id); return p ? p.name : null; }).filter(Boolean); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0] || ''; };
function vigilBroken(w) {
  const C = w.vigil.cur, ids = C.on.map((o) => o.id);
  for (const id of ids) { const p = aliveId(w, id); if (p && p.task && p.task.k === 'vigil') release(w, p); }
  w.vigil.cur = null;
  if (ids.length) log(w, `${w.wx.k === 'snow' ? 'Snow comes on' : 'A storm gets up'} in the middle of the night, and ${vigilNames(w, ids)} ${ids.length === 1 ? 'is' : 'are'} fetched home from the stones by torchlight. It does not count either way; there will be another moon.`, 'info');
}
function vigilHour(w, c, fx) {
  const V = w.vigil, C = V.cur, h = c.hour;
  C.on = C.on.filter((o) => { const p = aliveId(w, o.id); return p && !p.sick && !p.hurt && !p.cg && !isLost(w, p); });
  if (!C.on.length) { V.cur = null; return; }
  if (c.day === C.d && h === VIGIL_OUT) {
    const n = C.on.length, ids = C.on.map((o) => o.id), lead = C.ld != null && aliveId(w, C.ld);
    if (V.k > 1) log(w, `After supper ${vigilNames(w, ids)} ${n === 1 ? 'walks' : 'walk'} out to the standing stones${lead ? ` with ${lead.name}` : ''} under a ${moonLight(c.day) >= 15 ? 'full' : 'fat'} moon, ${n === 1 ? 'a cloak' : 'cloaks'} over ${n === 1 ? 'one arm' : 'their arms'}, to sit the night out by ${n === 1 ? `the stone for ${C.on[0].nm}` : 'the stones of the dead'}.`, 'info');
    return;
  }
  if (c.day === C.d + 1 && h === VIGIL_HOME) { vigilDawn(w, c, fx); return; }
  if (!(c.day === C.d && h >= 22) && !(c.day === C.d + 1 && h < VIGIL_HOME - 1)) return;
  const wolves = !!(w.beasts && w.beasts.some((b) => b.k === 'wolf')), big = !!((w.lone && w.lone.cur) || (w.bear && w.bear.cur));
  const odds = VIGIL_FEAR * (wolves ? 1.6 : 1) * (big ? 2 : 1) * (w.wx && w.wx.k === 'cold' ? 1.3 : 1);
  for (const o of [...C.on]) {
    const p = aliveId(w, o.id);
    if (d2(p.x, p.y, o.x, o.y) > 1 || rnd(w) >= odds * (ageY(w, p) < 15 ? 1.5 : 1) * (TEMPER_FEAR[p.tm] || 1)) continue; // still walking out, or holding fast
    const sound = big && w.bear && w.bear.cur ? 'something big crashes through the bracken at the edge of the trees' : big ? `${w.lone.cur.nm || 'the lone wolf'} howls close by, out past the ring` :
      wolves && rnd(w) < 0.5 ? 'a wolf howls in the woods behind the ring' : VIGIL_SOUNDS[(c.day + o.id) % VIGIL_SOUNDS.length];
    C.on = C.on.filter((q) => q !== o);
    C.ran.push(p.name);
    p.vr = (p.vr || 0) + 1; V.r++;
    release(w, p);
    if (fx) fx.push({ x: p.x, y: p.y - 0.5, text: 'runs home', color: 'sick' });
    log(w, `In the dead of the night ${sound}, and ${p.name} runs all the way home through the dark${p.vr > 1 ? ' again' : ''}.${p.tm === 't' ? ` ${Cap(pron(p))} was always the first to jump at a noise.` : p.tm === 'b' ? ` Nobody thought anything could shift ${p.sex === 'f' ? 'her' : 'him'}.` : ''} ${Cap(pron(p))} will have to sit it again; until then nobody will be pledged to ${p.sex === 'f' ? 'her' : 'him'}.`, 'bad');
    if (!C.on.length) { V.cur = null; return; }
  }
}
function vigilDawn(w, c, fx) {
  const V = w.vigil, C = V.cur, ids = C.on.map((o) => o.id), n = ids.length, ld = elder(w);
  for (const id of ids) {
    const p = aliveId(w, id);
    p.vg = c.year; V.n++;
    if (p.task && p.task.k === 'vigil') p.task = null;
    if (fx) fx.push({ x: p.x, y: p.y - 0.5, text: 'grown', color: 'food' });
  }
  V.cur = null;
  const names = vigilNames(w, ids), again = ids.filter((id) => { const p = aliveId(w, id); return p && p.vr; });
  const text = `At first light ${names} ${n === 1 ? 'walks' : 'walk'} home from the standing stones, stiff with cold and grey with ash, and ${ld ? ld.name : 'the eldest'} hands ${n === 1 ? (aliveId(w, ids[0]).sex === 'f' ? 'her' : 'him') : 'them'} the first bowl at the hearth. ` +
    `${n === 1 ? `${names} is` : 'They are'} counted among the grown now${again.length ? `, and nobody says a word about the night ${vigilNames(w, again)} ran` : ''}.` +
    (C.ran.length ? ` ${C.ran.join(' and ')} ${C.ran.length === 1 ? 'keeps' : 'keep'} to the house all day.` : '');
  if (V.n === n) milestone(w, text);
  else log(w, text, 'good');
  if (w.jobs) for (const id of ids) { const p = aliveId(w, id); if (p && !p.tr && ageY(w, p) >= 14) takeTrade(w, p, false); } // and with the first bowl, a trade
}
// sitting the night out: by a stone, cloak round the shoulders. The eldest walks them out and turns home at 21:00
function vigilAct(w, p, c) {
  const C = w.vigil.cur, h = c.hour, R = w.stones;
  if (!((c.day === C.d && h >= VIGIL_OUT) || (c.day === C.d + 1 && h < VIGIL_HOME))) return false;
  const o = C.on.find((q) => q.id === p.id);
  if (!o) {
    if (p.id !== C.ld || c.day !== C.d || h >= VIGIL_OUT + 2 || p.sick || p.hurt) return false;
    if (!p.task || p.task.k !== 'vigil') { release(w, p); p.task = { k: 'vigil', x: R.cx, y: R.cy + 1, h: 99, ld: 1 }; }
    p.asleep = false;
    walk(w, p, R.cx + 0.5, R.cy + 1.6);
    return true;
  }
  if (!p.task || p.task.k !== 'vigil') { release(w, p); p.task = { k: 'vigil', x: Math.floor(o.x), y: Math.floor(o.y), h: 99 }; }
  p.asleep = false;
  walk(w, p, o.x, o.y);
  return true;
}

// ---------- the shallows ----------
// On hot summer afternoons the children go down to the beach nearest the village to paddle. They stand in
// the surf, splash, and feel for cockles with their toes (a handful of food, not much). The bed thins as it
// is dug and fills again slowly. Once a summer at most, the sea pulls a child out and the nearest grown
// islander goes in after them; nobody drowns. w.wade { b bathing tile (sand), n spells ever, c cockles in
// the bed, g cockles ever, y this year, nm first child, at tick learned, s scares ever, sy year of the last
// scare, sn who went in }
const WADE_AGE = 5;          // from this age
const WADE_R2 = 24 * 24;    // the bathing beach is within this of the hearth (squared)
const WADE_SPREAD = 4 * 4;   // the children spread along this much of it (squared)
const WADE_FROM = 10, WADE_TO = 18; // hours
const WADE_BED = 60;         // cockles the bed holds
const WADE_REFILL = 2;       // a day, spring to autumn
const WADE_DIG = 0.5;        // chance a spell turns any up
const WADE_GAP = 3;          // summers at least between two of them
const WADE_SCARE = 0.006;  // chance per spell that the sea takes a child out (once a summer at most)
const wadeOk = (w, c, h) => c.season === 1 && h >= WADE_FROM && h < WADE_TO && !!w.wx && (w.wx.k === 'heat' || w.wx.k === 'clear');
function wadeBeach(w) {
  let best = -1, bd = WADE_R2 + 1;
  for (const i of w.shore || []) {
    const x = i % MAP, y = (i - x) / MAP, dd = d2(x, y, w.fire.x, w.fire.y);
    if (dd < bd && lineOfLand(w, w.fire.x + 0.5, w.fire.y + 0.5, x + 0.5, y + 0.5)) { bd = dd; best = i; }
  }
  return best;
}
function seaSide(w, x, y) {
  for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (tile(w, x + a, y + b) === T.WATER) return [a, b];
  return null;
}
function learnWade(w, c) {
  if (c.season !== 1 || !w.wx || w.wx.k !== 'heat' || !w.techs.includes('fishing')) return;
  const kids = w.people.filter((p) => !p.dead && ageY(w, p) >= WADE_AGE && ageY(w, p) < 14);
  if (kids.length < 2) return;
  const b = wadeBeach(w);
  if (b < 0) return;
  const a = kids[0], k = kids[kids.length - 1];
  w.wade = { b, n: 0, c: WADE_BED, g: 0, y: 0, nm: a.name, at: w.t, s: 0, sy: -99, sn: null };
  w.techs.push('wading');
  milestone(w, `The heat lies on ${w.name} like a blanket and the children are good for nothing, so ${a.name} leads them down to the beach below the village. ` +
    `They wade in to the knee and shriek at the cold, and ${k.name} feels something hard under a toe: a cockle. By evening they come home wet through with their shirts full of shells, and from now on the children go down to the shallows on hot afternoons.`);
}
function wadeTask(w, p) {
  const Wd = w.wade, bx = Wd.b % MAP, by = (Wd.b - bx) / MAP, spots = [];
  for (const i of w.shore) { const x = i % MAP, y = (i - x) / MAP; if (d2(x, y, bx, by) <= WADE_SPREAD) spots.push(i); }
  if (!spots.length) return null;
  const i = spots[ri(w, spots.length)], x = i % MAP, y = (i - x) / MAP, sd = seaSide(w, x, y);
  if (!sd || !lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5)) return null;
  return { k: 'wade', x, y, dx: sd[0], dy: sd[1], h: 2 + ri(w, 2) };
}
function wadeDone(w, p, c, pop) {
  const Wd = w.wade;
  if (!Wd) return;
  Wd.n++;
  if (Wd.c >= 1 && rnd(w) < WADE_DIG) {
    const got = Math.min(Wd.c, 1 + ri(w, 3));
    Wd.c -= got; Wd.g += got; Wd.y += got; w.food += got; gl(w, 'w', got);
    pop('+' + got + ' cockles', 'fish');
  }
  if (c.year - Wd.sy < WADE_GAP || rnd(w) >= WADE_SCARE) return;
  // the sea takes a child out: the nearest grown islander who is up and about goes in after them
  let who = null, bd = 1e9;
  for (const o of w.people) {
    if (o.dead || o.asleep || o.sick || o.hurt || (o.task && o.task.sea)) continue;
    const a = ageY(w, o);
    if (a < 14 || a >= 65) continue;
    const dd = d2(o.x, o.y, p.x, p.y);
    if (dd < bd) { bd = dd; who = o; }
  }
  Wd.sy = c.year; Wd.s++; Wd.sn = who ? who.id : null;
  const them = p.sex === 'f' ? 'her' : 'him';
  const kin = who && (who.id === p.mother || who.id === p.father) ? `, ${p.name}'s ${who.sex === 'f' ? 'mother' : 'father'},` : '';
  const how = [
    `wades out after a cockle, steps off the edge of the sand bar and is pulled away by the sea`,
    `is knocked flat by a big wave and dragged out with the backwash`,
    `swims out on a dare to the dark water past the breakers and cannot get back`,
  ][Wd.s === 1 ? 0 : ri(w, 3)];
  const after = Wd.s === 1 ? ' Nobody goes past the knee for the rest of the summer.' : [' The children are kept on the sand for a week.', ' That night the children are told the sea is not their friend.', ''][ri(w, 3)];
  const text = who
    ? `${p.name} ${how}. The other children scream from the beach. ${who.name}${kin} comes running, goes in to the chest, gets hold of ${them} by the hair and drags ${them} back, coughing and blue.${after}`
    : `${p.name} ${how}. The other children scream, but there is nobody grown on the beach; at last ${p.name} kicks free of the current and crawls back up the sand, coughing and blue.`;
  if (Wd.s === 1) milestone(w, text); else log(w, text, 'bad');
}
// Up the trees at the edge of the woods: on fine afternoons from spring to autumn some of the children climb. The bold go
// up most days and higher; the timid stay on the ground and watch. Now and then one falls: mostly a bruise or a twisted
// ankle, sometimes a broken arm that keeps them in for a fortnight (and can leave a bold child timid), rarely worse.
// A child who has fallen stays out of the trees for the rest of the year.
// w.climb { n spells ever, f falls ever, b broken arms ever, d killed ever, yf falls this year, yb, yd, y year of the
// counts, sh [ids who fell this year], ln last fallen name, lt tick, lk 0 bruise | 1 broken | 2 killed }
const KID_RISK = 0.00002;    // a day, the base risk for a child of 6 to 13 (the rest of the old 0.00003 was falls from trees)
const CLIMB_AGE = 7;         // from this age
const CLIMB_R = 14;          // tiles from the hearth the children go to climb
const CLIMB_FROM = 13, CLIMB_TO = 19; // hours
const CLIMB_SHARE = { b: 4, t: 0 }; // days out of 6 a child goes up, by temper (the rest: 2)
const CLIMB_FALL = 0.005;    // chance a spell ends in a fall
const CLIMB_FALL_BOLD = 1.5; // the bold go higher
const CLIMB_BREAK = 0.25;    // of the falls: a broken arm
const CLIMB_DEAD = 0.07;    // of the falls: the child does not get up
const CLIMB_HURT = 4, CLIMB_BROKEN = 14; // days kept in
const CLIMB_SHAKE = 0.35;    // chance a broken arm leaves a bold child timid
export const climbShape = (o) => ({ n: 0, f: 0, b: 0, d: 0, yf: 0, yb: 0, yd: 0, y: 0, sh: [], ln: null, lt: -1, lk: 0, ...(o || {}) });
const climbOk = (w, c, h) => c.season < 3 && h >= CLIMB_FROM && h < CLIMB_TO && !!w.wx && (w.wx.k === 'clear' || w.wx.k === 'heat');
function climbToday(w, p, c, a) {
  if (a < CLIMB_AGE || p.hurt || p.sick || !w.climb) return false;
  const s = CLIMB_SHARE[p.tm] ?? 2;
  if (!s || (p.id + c.day) % 6 >= s) return false;
  return !(w.climb.y === c.year && w.climb.sh.includes(p.id));
}
// a tree on the edge of the woods near the hearth, and the open ground at its foot
function climbTask(w, p) {
  const fx = w.fire.x, fy = w.fire.y, R = CLIMB_R, R2 = R * R, spots = [];
  for (let y = fy - R; y <= fy + R; y++) for (let x = fx - R; x <= fx + R; x++) {
    if (d2(x, y, fx, fy) > R2 || tile(w, x, y) !== T.FOREST) continue;
    for (let k = 0; k < 4; k++) {
      const dx = k === 0 ? 1 : k === 1 ? -1 : 0, dy = k === 2 ? 1 : k === 3 ? -1 : 0, g = tile(w, x - dx, y - dy);
      if (g === T.GRASS || g === T.SAND || g === T.ROAD) { spots.push(x - dx, y - dy, dx, dy); break; }
    }
  }
  if (!spots.length) return null;
  const i = ri(w, spots.length >> 2) << 2, x = spots[i], y = spots[i + 1];
  if (!lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5)) return null;
  return { k: 'climb', x, y, dx: spots[i + 2], dy: spots[i + 3], h: 2 + ri(w, 2) };
}
function climbDone(w, p, c, pop) {
  const C = w.climb || (w.climb = climbShape());
  if (C.y !== c.year) { C.y = c.year; C.yf = 0; C.yb = 0; C.yd = 0; C.sh = []; }
  C.n++;
  if (rnd(w) >= CLIMB_FALL * (p.tm === 'b' ? CLIMB_FALL_BOLD : 1)) return;
  C.f++; C.yf++; C.sh.push(p.id); C.ln = p.name; C.lt = w.t;
  const r = rnd(w), His = Cap(poss(p)), his = poss(p), them = p.sex === 'f' ? 'her' : 'him';
  const ma = w.people.find((o) => !o.dead && (o.id === p.mother || o.id === p.father) && !o.asleep);
  if (r < CLIMB_DEAD) {
    C.d++; C.yd++; C.lk = 2;
    die(w, p, 'fell from the top of a tree at the edge of the woods');
    return;
  }
  if (r < CLIMB_DEAD + CLIMB_BREAK) {
    C.b++; C.yb++; C.lk = 1;
    p.hurt = Math.max(p.hurt || 0, w.t + CLIMB_BROKEN * TICKS_PER_DAY);
    pop('fell', 'bad');
    log(w, `A branch gives under ${p.name} high up in a tree at the edge of the woods. ${His} arm is broken in the fall, and ${ma ? `${ma.name} carries ${them} home and binds it` : `the other children carry ${them} home between them, and it is bound`} between two straight sticks. No more climbing this year.`, 'bad');
    if (p.tm === 'b' && rnd(w) < CLIMB_SHAKE) temperShift(w, p, 't', 'l', `${p.name} was always the first up the trees and the highest. Since the fall ${pron(p)} will not go past the lowest branch, and stands at the foot calling the others down.`);
    return;
  }
  C.lk = 0;
  p.hurt = Math.max(p.hurt || 0, w.t + CLIMB_HURT * TICKS_PER_DAY);
  pop('fell', 'bad');
  log(w, `${p.name} slips from a branch at the edge of the woods and lands hard. ${['Nothing is broken, but', `${His} ankle swells up, and`, `${His} back is one big bruise, and`][ri(w, 3)]} ${his} climbing is done for the year.`, 'info');
}
function wadeDay(w, c) {
  if (!w.wade) { learnWade(w, c); return; }
  if (c.season < 3) w.wade.c = Math.min(WADE_BED, w.wade.c + WADE_REFILL);
}

// ---------- the whale ----------
// Now and then a long storm drives a whale onto the sand. The morning after, whoever can be spared goes
// down with flint knives and cuts it up: strips of meat for the stores and blubber for the fires. After a
// few days it starts to rot and the gulls take the rest; the ribs are left standing on the beach for good.
// w.whale { n strandings ever, g meat ever, last tick, cur { x, y sand tile, dx, dy toward the sea, at, d day ashore,
//   m meat left, m0 at the start, g meat cut, hands [ids], nm finder, rot told }, bones [{ x, y, dx, dy, t, g, n hands }] }
const WHALE_YEAR = 2;        // nobody walks the far beaches in the first year
const WHALE_ODDS = 0.02;     // chance per storm day of a spell that ends, that it leaves a whale behind
const WHALE_MAX = 0.1;       // however long the storm
const WHALE_GAP = 3 * TICKS_PER_YEAR; // at most one every few years
const WHALE_MEAT = 1200;     // meat and blubber on a whale
const WHALE_CUT = 18;        // meat a cutter carries up for each spell of work (+0..9)
const WHALE_OIL = 0.08;      // timber's worth of blubber for the fires per meat
const WHALE_HANDS = 8;       // knives at the carcass at once
const WHALE_FRESH = 3;       // days before it turns
const WHALE_ROT = 0.7;       // share left each day after that
const WHALE_GONE = 30;       // meat left that is not worth the stink
const WHALE_BONES = 6;       // skeletons kept on the beaches
const WHALE_SPOTS = [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4], [0, -0.7], [0, 0.7], [-0.9, 0], [0.9, 0]];
function whaleStorm(w, c, n) {
  if (w.whale === undefined || c.year < WHALE_YEAR || !w.shore || !w.shore.length) return;
  const W = w.whale;
  if (W && (W.cur || w.t - W.last < WHALE_GAP)) return;
  if (rnd(w) >= Math.min(WHALE_MAX, WHALE_ODDS * n)) return;
  const R2 = 26 * 26, fx = w.fire.x + 0.5, fy = w.fire.y + 0.5, spots = [];
  for (const i of w.shore) {
    const x = i % MAP, y = (i - x) / MAP, dd = d2(x + 0.5, y + 0.5, fx, fy);
    if (dd < 36 || dd > R2 || (W && W.bones.some((b) => d2(b.x, b.y, x, y) < 9))) continue;
    if (lineOfLand(w, fx, fy, x + 0.5, y + 0.5)) spots.push(i);
  }
  if (!spots.length) return;
  const i = spots[ri(w, spots.length)], x = i % MAP, y = (i - x) / MAP;
  const [dx, dy] = DIRS4.find(([a, b]) => tile(w, x + a, y + b) === T.WATER);
  const adults = w.people.filter((p) => !p.dead && ageY(w, p) >= 14);
  const who = adults.length ? adults[ri(w, adults.length)] : null;
  const first = !W;
  if (first) { w.whale = { n: 0, g: 0, last: 0, cur: null, bones: [] }; w.techs.push('whale'); }
  const V = w.whale;
  V.n++; V.last = w.t;
  V.cur = { x, y, dx, dy, at: w.t, d: c.day, m: WHALE_MEAT, m0: WHALE_MEAT, g: 0, hands: [], nm: who ? who.name : null, rot: 0 };
  const side = sideOf(w, x, y), len = n === 1 ? 'the storm' : `${spellLen(n).toLowerCase()} of storm`;
  if (first) milestone(w, `After ${len} ${who ? who.name : 'someone'} walks the ${side} beach to see what the sea has thrown up, and finds a whale: a grey hill of a beast longer than any house, lying in the surf with gulls already on its back. ` +
    `It is dead. By noon every islander who can carry a knife is down there, cutting. ${w.name} learns that the sea sometimes gives as well as takes.`);
  else log(w, `${len.charAt(0).toUpperCase() + len.slice(1)} ${n === 1 ? 'leaves' : 'leave'} a whale stranded on the ${side} beach. ${who ? who.name : 'Someone'} runs up to the village with the news, and the knives come out.`, 'good');
}
function whaleTask(w, p) {
  const C = w.whale && w.whale.cur;
  if (!C || C.m <= 0) return null;
  for (let s = 0; s < WHALE_HANDS; s++) {
    const key = 'w' + s;
    if (w.res[key] != null) continue;
    const [ox, oy] = WHALE_SPOTS[s];
    const x = C.x + ox - C.dx * 0.3, y = C.y + oy - C.dy * 0.3; // on the landward side of the carcass
    if (tile(w, Math.floor(x + 0.5), Math.floor(y + 0.5)) === T.WATER) continue;
    if (!lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5)) return null;
    return { k: 'whale', key, x, y, h: 3 };
  }
  return null;
}
function whaleCut(w, p, pop) {
  const C = w.whale && w.whale.cur;
  if (!C || C.m <= 0) return;
  const got = Math.min(C.m, WHALE_CUT + ri(w, 10));
  C.m -= got; C.g += got; w.whale.g += got;
  w.food += got; gl(w, 'm', got);
  fuelIn(w, got * WHALE_OIL);
  if (!C.hands.includes(p.id)) C.hands.push(p.id);
  pop('+' + got, 'meat');
  if (C.m <= 0) whaleDone(w, 'cut');
}
function whaleDone(w, how) {
  const W = w.whale, C = W.cur;
  W.bones.push({ x: C.x, y: C.y, dx: C.dx, dy: C.dy, t: w.t, g: C.g, n: C.hands.length });
  if (W.bones.length > WHALE_BONES) W.bones.shift();
  W.cur = null;
  const hands = plural(C.hands.length, 'pair of hands', 'pairs of hands');
  log(w, how === 'cut'
    ? `The whale is cut to the bone: ${C.g} meat and blubber carried up from the beach by ${hands}. The ribs stand on the sand like the frame of a house.`
    : `The gulls and the tide have the rest of the whale. ${C.g} meat was carried up before it turned; the ribs are left bleaching on the sand.`, 'good');
}
function whaleDay(w, c) {
  const C = w.whale && w.whale.cur;
  if (!C) return;
  const days = c.day - C.d;
  if (days < WHALE_FRESH) return;
  C.m = Math.floor(C.m * WHALE_ROT);
  if (!C.rot && C.m >= 200) { C.rot = 1; log(w, 'The whale on the beach has begun to stink. The cutters hurry to strip what is still good before the gulls and the tide take it.', 'info'); }
  if (C.m < WHALE_GONE) { C.m = 0; whaleDone(w, 'rot'); }
}

// ---------- castaways ----------
// Some autumn and winter gales out of the open sea leave a wreck on a far beach: the broken planks of a boat from no
// shore anyone knows, and among them, sometimes, someone still breathing. The morning after, whoever walks the beach
// first finds it and shouts for the nearest pair of hands; the two of them carry the stranger up between them to the
// healer's fire. Out on the sand the cold kills in hours (fewer in winter), so a long walk can come too late, and the
// drowned are buried with the island's own. Those who live stay: laid up a while, with nothing but their own name, and
// after a year the words to say where they came from. The planks are dragged up for timber; the ribs stay on the sand.
// w.wreck { n wrecks, s saved, dr dead, last tick, cur, hulks [{ x, y, dx, dy, t, nm }], tl [castaway ids yet to tell], lo { nm, k, y } }
// cur { x, y sand tile, dx, dy toward the sea, at, d day, n storm days, nm, sex, a, live, life tick the cold takes them, st 'lie'|'carry'|'done',
//   by [carrier ids], fnd finder's name, id the castaway once reached, cx, cy where they lie or are carried, ux, uy carry heading,
//   tx, ty, hm home id they are carried to, k 'saved'|'cold'|'drowned'|'sea', side, wood }
// p.cw is the tick a castaway was carried in, p.cf which tale of where they came from (once told).
const WRECK_YEAR = 6;         // nobody walks the far beaches looking before this
const WRECK_ODDS = 0.05;      // chance per storm day of an autumn or winter spell that ends
const WRECK_MAX = 0.25;
const WRECK_GAP = 4 * TICKS_PER_YEAR;
const WRECK_LIVE = 0.7;       // someone is still alive among the planks
const WRECK_SEEN = 7;         // hour the first one out on the beach finds it
const WRECK_CARRY = 2;        // tiles an hour with someone carried between two (half with one)
const WRECK_HURT = 14;        // days laid up by the healer's fire
const WRECK_DAYS = 3;         // days before the planks are dragged up
const WRECK_WOOD = 14;        // timber in the planks (+0..10)
const WRECK_HULKS = 4;        // old wrecks kept on the beaches
const WRECK_SYL = ['tor', 'vak', 'ung', 'skal', 'dra', 'eik', 'gun', 'hjal', 'brak', 'orm', 'sve', 'ald', 'ryk', 'thu', 'oda', 'kel'];
const WRECK_FROM = [
  ['a long coast to the south', (p) => `a long coast far to the south, where the cliffs are black and the people burn whale oil in stone lamps. ${Cap(pron(p))} draws its shape in the ash with a stick`],
  ['a big island toward the sunrise', (p) => `an island far bigger than this one, three days toward the sunrise, where the boats carry a square sail of stitched hides and need no paddles. ${Cap(pron(p))} draws one in the sand for the children`],
  ['a crowded shore', (p) => `a crowded shore where every field is taken, and the young are sent off in boats each spring to find their own ground. The gale found ${p.sex === 'f' ? 'hers' : 'his'} first`],
  ['a fishing boat of six', (p) => `a fishing boat of six from a shore beyond sight of the far isle, driven out of sight of land by the gale. ${Cap(pron(p))} is the only one the sea gave back`],
];
export const wreckFrom = (p) => (p && p.cf != null && WRECK_FROM[p.cf] ? WRECK_FROM[p.cf][0] : null);
export const wreckNow = (w) => (w.wreck && w.wreck.cur) || null;
function wreckStorm(w, c, n) {
  if (w.wreck === undefined || c.year < WRECK_YEAR || c.season < 2 || !w.shore || !w.shore.length) return;
  const W = w.wreck;
  if (W && (W.cur || w.t - W.last < WRECK_GAP)) return;
  if (rnd(w) >= Math.min(WRECK_MAX, WRECK_ODDS * n)) return;
  const R2 = 26 * 26, fx = w.fire.x + 0.5, fy = w.fire.y + 0.5, spots = [], wh = w.whale;
  for (const i of w.shore) {
    const x = i % MAP, y = (i - x) / MAP, dd = d2(x + 0.5, y + 0.5, fx, fy);
    if (dd < 64 || dd > R2) continue;
    if (wh && (wh.bones.some((b) => d2(b.x, b.y, x, y) < 9) || (wh.cur && d2(wh.cur.x, wh.cur.y, x, y) < 9))) continue;
    if (W && W.hulks.some((b) => d2(b.x, b.y, x, y) < 9)) continue;
    if (w.seal && w.seal.x != null && d2(w.seal.x, w.seal.y, x, y) < 9) continue;
    if (lineOfLand(w, fx, fy, x + 0.5, y + 0.5)) spots.push(i);
  }
  if (!spots.length) return;
  const i = spots[ri(w, spots.length)], x = i % MAP, y = (i - x) / MAP;
  const [dx, dy] = DIRS4.find(([a, b]) => tile(w, x + a, y + b) === T.WATER);
  if (!W) w.wreck = { n: 0, s: 0, dr: 0, last: 0, cur: null, hulks: [], tl: [], lo: null };
  const V = w.wreck;
  V.n++; V.last = w.t;
  const sex = rnd(w) < 0.5 ? 'f' : 'm', a = 16 + ri(w, 24);
  const s1 = ri(w, WRECK_SYL.length), nm = Cap(WRECK_SYL[s1] + WRECK_SYL[(s1 + 1 + ri(w, WRECK_SYL.length - 1)) % WRECK_SYL.length]);
  const live = rnd(w) < WRECK_LIVE ? 1 : 0;
  const life = w.t + (c.season === 3 ? 12 + ri(w, 12) : 18 + ri(w, 14));
  V.cur = { x, y, dx, dy, at: w.t, d: c.day, n, nm, sex, a, live, life, st: 'lie', by: [], fnd: null, id: null,
    cx: Math.round((x + 0.5 + dx * 0.1) * 1000) / 1000, cy: Math.round((y + 0.5 + dy * 0.1) * 1000) / 1000, ux: 0, uy: 0,
    tx: 0, ty: 0, hm: null, k: null, side: sideOf(w, x, y), wood: WRECK_WOOD + ri(w, 11) };
}
function wreckFit(w, p) {
  if (p.dead || p.sick || p.hurt || isLost(w, p) || (p.task && p.task.sea)) return false;
  const a = ageY(w, p);
  return a >= 16 && a <= 55 && !(w.horn && w.horn.hid === p.id) && !(w.watch && w.watch.hid === p.id) && !(w.heal && w.heal.id === p.id);
}
// the morning after: the first one out on that beach sees it, and shouts for whoever is nearest
function wreckSeen(w, c, C) {
  const able = w.people.filter((p) => wreckFit(w, p));
  if (!able.length) return;
  const f = C.fnd == null ? able[ri(w, able.length)] : nearest(able, { x: C.x + 0.5, y: C.y + 0.5 }, () => true);
  let h = null, bd = 1e9;
  for (const p of able) { if (p === f) continue; const dd = d2(p.x, p.y, f.x, f.y); if (dd < bd) { bd = dd; h = p; } }
  C.by = h ? [f.id, h.id] : [f.id];
  if (C.fnd != null) return; // the first pair gave out; others go down in their place
  C.fnd = f.name;
  const len = C.n === 1 ? 'the storm' : `${spellLen(C.n).toLowerCase()} of storm`, one = C.sex === 'f' ? 'a woman' : 'a man';
  if (!w.techs.includes('wreck')) {
    w.techs.push('wreck');
    milestone(w, `After ${len} ${f.name} walks the ${C.side} beach to see what the sea has thrown up, and finds planks: the broken ribs and sides of a boat bigger than any dugout, pegged together by hands nobody on ${w.name} knows. ` +
      `Among them, face down at the edge of the surf, lies ${one}. ${f.name} shouts${h ? ` for ${h.name}` : ''} and runs. There are other shores out there than the far isle.`);
  } else log(w, `After ${len} ${f.name} finds a wreck on the ${C.side} beach, and ${one} lying among the planks. ${h ? `${f.name} and ${h.name} run` : `${f.name} runs`} down to the surf.`, 'bad');
}
function wreckSpot(C, i) { // kneeling on the landward side, one at the head and one at the feet
  const bx = C.x + 0.5 - C.dx * 0.35, by = C.y + 0.5 - C.dy * 0.35, s = i ? -0.4 : 0.4;
  return [Math.round((bx + C.dy * s) * 1000) / 1000, Math.round((by + C.dx * s) * 1000) / 1000];
}
function wreckHour(w, c) {
  const W = w.wreck, C = W.cur;
  if (C.st === 'done') return;
  if (C.live && C.id == null && w.t >= C.life) { C.live = 0; C.cold = 1; } // the cold gets there before anyone does
  if (C.by.length) C.by = C.by.filter((id) => { const p = aliveId(w, id); return p && !p.sick && !p.hurt && !isLost(w, p); });
  if (C.st === 'lie') {
    if (!C.by.length) { if (c.hour >= WRECK_SEEN && c.hour < 18) wreckSeen(w, c, C); return; }
    const at = C.by.map((id, i) => { const p = aliveId(w, id), [sx, sy] = wreckSpot(C, i); return p.x === sx && p.y === sy; });
    if (C.id == null && at.some(Boolean)) { wreckReach(w, c, C); if (C.st === 'done') return; }
    if (C.id != null && at.every(Boolean)) wreckLift(w, C);
    return;
  }
  // carrying: up the beach and in to the fire, slowly, by torchlight if it comes to that
  const q = aliveId(w, C.id);
  if (!q || !C.by.length) { C.st = 'done'; for (const id of C.by) { const p = aliveId(w, id); if (p) release(w, p); } C.by = []; return; }
  const o = { x: C.cx, y: C.cy }, there = moveToward(o, C.tx, C.ty, C.by.length >= 2 ? WRECK_CARRY : WRECK_CARRY / 2);
  const dx = o.x - C.cx, dy = o.y - C.cy, dd = Math.sqrt(dx * dx + dy * dy);
  if (dd > 0) { C.ux = Math.round((dx / dd) * 1000) / 1000; C.uy = Math.round((dy / dd) * 1000) / 1000; }
  C.cx = o.x; C.cy = o.y;
  if (there) wreckHome(w, c, C, q);
}
// the first of them gets there: alive, or not
function wreckReach(w, c, C) {
  const W = w.wreck, f = aliveId(w, C.by[0]) || aliveId(w, C.by[1]);
  const q = addPerson(w, C.sex, C.a, null, null, null);
  q.x = q.px = C.cx; q.y = q.py = C.cy; q.cgi = 1;
  const him = C.sex === 'f' ? 'her' : 'him', he = C.sex === 'f' ? 'she' : 'he';
  if (!C.live) {
    q.name = 'Nameless';
    C.k = C.cold ? 'cold' : 'drowned';
    W.dr++; W.lo = { nm: null, k: C.k, y: c.year };
    for (const id of C.by) deed(w, aliveId(w, id), 'c');
    log(w, C.k === 'cold' ? `${f ? f.name : 'The finder'} gets to the stranger too late: the sea let ${him} go alive, but the cold on the sand came first. ${w.name} buries ${him} with its own, and nobody knows what name to cut.` : `${f ? f.name : 'The finder'} turns the stranger over: the sea had ${him} long before the storm let go. ${w.name} buries ${him} with its own, and nobody knows what name to cut.`, 'death');
    die(w, q, C.k === 'cold' ? `was found cold and still among the planks of a wreck on the ${C.side} beach` : `was found drowned among the planks of a wreck on the ${C.side} beach`);
    for (const id of C.by) { const p = aliveId(w, id); if (p) release(w, p); }
    C.by = []; C.st = 'done';
    return;
  }
  q.name = C.nm; q.cw = w.t; q.hurt = w.t + WRECK_HURT * TICKS_PER_DAY;
  C.id = q.id; C.k = 'saved';
  log(w, `${f ? f.name : 'Someone'} turns the ${C.sex === 'f' ? 'woman' : 'man'} in the surf over: blue with cold, but breathing. ${Cap(he)} opens ${C.sex === 'f' ? 'her' : 'his'} eyes and says something in a tongue nobody on ${w.name} has heard.`, 'good');
}
// both carriers there: lift, and make for the healer's fire (or the finder's own)
function wreckLift(w, C) {
  const hl = w.heal && aliveId(w, w.heal.id), f = aliveId(w, C.by[0]), to = hl || f;
  const hb = homeOf(w, to);
  C.hm = to && to.home != null && hb.id != null ? to.home : null;
  C.tx = hb.x + 0.5; C.ty = Math.round((hb.y + 1.2) * 1000) / 1000;
  C.st = 'carry';
}
function wreckHome(w, c, C, q) {
  const W = w.wreck, hl = w.heal && aliveId(w, w.heal.id);
  const names = C.by.map((id) => aliveId(w, id)).filter(Boolean);
  for (const p of names) { deed(w, p, 'c'); release(w, p); }
  q.x = C.tx; q.y = C.ty;
  if (C.hm != null && w.buildings.some((b) => b.id === C.hm)) q.home = C.hm;
  W.s++; W.tl.push(q.id); W.lo = { nm: q.name, k: 'saved', y: c.year };
  C.by = []; C.st = 'done';
  const who = names.length ? names.map((p) => p.name).join(' and ') : 'They', his = q.sex === 'f' ? 'her' : 'his', He = q.sex === 'f' ? 'She' : 'He';
  const where = hl && C.hm === hl.home ? `${hl.name}'s fire` : 'a fire';
  const text = `${who} carry the stranger up from the ${C.side} beach to ${where}, and ${hl ? `${hl.name} rubs ${q.sex === 'f' ? 'her' : 'him'} warm with goose fat and herbs` : `they rub ${q.sex === 'f' ? 'her' : 'him'} warm`}. ${He} has one word for them, over and over, a hand on ${his} chest: ${q.name}.`;
  if (W.s === 1) milestone(w, `${text} ${w.name} has taken in someone the sea brought.`);
  else log(w, text, 'good');
}
function wreckDay(w, c) {
  const W = w.wreck, C = W.cur;
  if (C && c.day >= C.d + WRECK_DAYS && C.st !== 'carry' && !(C.st === 'lie' && C.by.length)) {
    if (C.st === 'lie' && C.id == null) { // nobody ever got down to it
      W.dr++; W.lo = { nm: null, k: 'sea', y: c.year };
      log(w, `The tide comes back for the stranger on the ${C.side} beach before anyone could get down to ${C.sex === 'f' ? 'her' : 'him'}.`, 'death');
    }
    logsIn(w, C.wood);
    W.hulks.push({ x: C.x, y: C.y, dx: C.dx, dy: C.dy, t: C.at, nm: C.k === 'saved' ? C.nm : null });
    if (W.hulks.length > WRECK_HULKS) W.hulks.shift();
    log(w, `The planks of the wreck on the ${C.side} beach are dragged up above the tide line: ${C.wood} timber of good split oak. Its ribs are left in the sand.`, 'info');
    W.cur = null;
  }
  // a year on, a castaway has the words to say where they came from
  for (let k = W.tl.length - 1; k >= 0; k--) {
    const p = aliveId(w, W.tl[k]);
    if (!p) { W.tl.splice(k, 1); continue; }
    if (w.t - p.cw < TICKS_PER_YEAR) continue;
    W.tl.splice(k, 1);
    p.cf = ri(w, WRECK_FROM.length);
    log(w, `A year after the sea gave ${p.name} to ${w.name}, ${pron(p)} has the words at last to tell where ${pron(p)} came from: ${WRECK_FROM[p.cf][1](p)}.`, 'good');
  }
}
// the carriers, and the castaway between them
function wreckAct(w, p) {
  const C = w.wreck.cur;
  if (C.st === 'done') return false;
  if (C.id === p.id) { p.asleep = false; if (p.task) release(w, p); p.x = C.cx; p.y = C.cy; return true; }
  const i = C.by.indexOf(p.id);
  if (i < 0) return false;
  p.asleep = false;
  if (!p.task || p.task.k !== 'wreck') { release(w, p); p.task = { k: 'wreck', x: C.x, y: C.y, h: 99 }; }
  if (C.st === 'carry') {
    const s = i ? -0.45 : 0.45;
    p.x = Math.round((C.cx + C.ux * s) * 1000) / 1000; p.y = Math.round((C.cy + C.uy * s) * 1000) / 1000;
    return true;
  }
  const [sx, sy] = wreckSpot(C, i);
  walk(w, p, sx, sy);
  return true;
}

// ---------- wildfire ----------
// After a run of summer heat the woods are tinder. Dry thunder, or a storm that brings lightning but no
// rain at first, can set a tall tree alight; the fire creeps from tree to tree with the wind, through
// dry grass and into the standing grain, and can catch a roof. Every islander who can stand goes out
// with green branches to beat at the edge nearest the houses; rain puts it out. Burnt woods lie black
// for a season, then open grass, and in a few years birch saplings creep back.
// w.blaze { n fires ever, burnt tiles ever, y tiles this year, last tick, ash [[tile, tick, k 0 grass|1 trees|2 scorched]],
//   cur { at, x, y origin, wd wind 0..3, b [[tile, hours left]], t tiles burnt, s scorched, f fields, r roofs, g grain, hands [ids], first,
//   gt/gd the hour and the spots where beaters stood } }
const BLAZE_YEAR = 2;        // the first summer is too green
const BLAZE_HEAT = 0.02;   // chance per heatwave day from the 4th that dry thunder strikes the woods
const BLAZE_BOLT = 0.25;     // chance a summer storm that breaks a heat spell of 3+ days sets a tree alight first
const BLAZE_SPREAD = 0.2;// chance per hour that a burning tree sets a full-grown neighbour alight
const BLAZE_GRASS = 0.025;   // dry grass
const BLAZE_CROP = 0.07;     // standing or ripe grain, or the stubble
const BLAZE_ROOF = 0.04;     // a thatch next to the flames
const BLAZE_GUARD = 0.25;    // x this with someone beating at the flames beside it
const BLAZE_WIND = [1.8, 1, 0.4, 1]; // downwind, across, upwind, across
const BLAZE_WX = { heat: 1.4, clear: 0.7, cold: 0.6, fog: 0.4, storm: 0.6, rain: 0.2, snow: 0 };
const BLAZE_DOUSE = { rain: 0.35, storm: 0.25, fog: 0.06, snow: 1 }; // chance per hour each burning tile is put out
const BLAZE_NIGHT = 0.5;     // the dew damps it down from dusk to dawn
const BLAZE_BEAT = 0.15;     // chance per hour a beater puts out the tile in front of them
const BLAZE_SEEN = 3;        // hours before the smoke is seen and the alarm goes round
const BLAZE_REACH = 22 * 22; // flames farther than this from the hearth are left to burn
const BLAZE_SCALD = 0.003;   // chance per hour a beater is burnt
const BLAZE_GRAIN = 400;     // grain a burning granary loses at most
const ASH_SPROUT = 360;      // days before saplings come up through the ash
const ASH_TREE = 0.001;     // daily chance after that, for each burnt tile still open
const ASH_KEEP = 1080;       // days the ground still shows the burn
// Ash feeds the ground: a field broken on burnt land (grass or woods, not scorched trees) starts above full strength,
// 100 + ASH_RICH on fresh ash down to 100 + ASH_RICH/2 on a burn about to grow over, and the first two or three
// harvests take it back down to 100 (f.sl > 100). Once someone sees the grain stand taller there (w.blaze.ak), new fields go onto the burn first.
// w.blaze gains af fields broken on ash, ag/ay grain the ash gave ever/this year, ak who saw it, at when, al year of the last log.
const ASH_RICH = 60;         // extra strength a field broken on fresh ash starts with
const ASH_PULL = 4;          // once known, a burnt tile scores like one this many tiles nearer the hearth
const ASH_SEEN = 115;        // a harvest from soil at least this strong is the one that gets noticed
const ASH_FRESH = () => ({ af: 0, ag: 0, ay: 0, ak: null, at: -1, al: -1 });
function ashTouch(w) { const c = CACHE.get(w); if (c) c.tv++; } // the field-site search reads the ash list too
// strength a new field on tile i starts with, or 0 if the tile is not on fresh ash
function ashSoil(w, i) {
  const B = w.blaze;
  if (!B || !B.ash.length) return 0;
  for (const a of B.ash) {
    if (a[0] !== i || a[2] === 2) continue;
    const age = Math.floor((w.t - a[1]) / TICKS_PER_DAY);
    return age < ASH_KEEP ? 100 + ASH_RICH - Math.round((ASH_RICH * age) / (2 * ASH_KEEP)) : 0;
  }
  return 0;
}
// the grain off a field on ash: counted, and the first time it stands out somebody sees why
function ashCut(w, p, f, more, sl) {
  const B = w.blaze;
  if (more > 0) { B.ag += more; B.ay += more; }
  if (B.ak || sl < ASH_SEEN) return;
  B.ak = p.name; B.at = w.t;
  ashTouch(w);
  const old = elder(w), by = old && old !== p ? old.name : null;
  milestone(w, `${p.name} cuts the grain on the field broken from the burnt ground ${sideOf(w, f.x, f.y)} of the village and stops to look: the ears are fat, and the straw stands a hand taller than anywhere else on ${w.name}. ` +
    `${by ? `${by} crumbles the black earth between ${poss(old)} fingers and says the fire has fed it` : `${p.name} crumbles the black earth and sees that the fire has fed it`}${w.muck ? ', the way the hearth ash feeds the muck heap' : ''}. From now on, when ${w.name} needs a new field, it breaks the burnt ground first.`);
}
const DIRS4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const WIND_NAME = ['west', 'north', 'east', 'south']; // the wind blows from here (it drives the fire the other way)
function sideOf(w, x, y) {
  const dx = x - w.fire.x, dy = y - w.fire.y, ns = dy < 0 ? 'north' : 'south', ew = dx < 0 ? 'west' : 'east';
  return Math.abs(dy) * 2 < Math.abs(dx) ? ew : Math.abs(dx) * 2 < Math.abs(dy) ? ns : `${ns}-${ew}`;
}
export const blazeOn = (w) => !!(w.blaze && w.blaze.cur);
function blazeDay(w, c, was, wasN) {
  const B = w.blaze;
  if (B) {
    if (c.doy === 0) B.y = 0;
    if (c.doy === 0) B.ay = 0;
    if (B.ash.length) { const n = B.ash.length; B.ash = B.ash.filter((a) => ashDay(w, a)); if (B.ash.length !== n) ashTouch(w); }
  }
  if (B && B.cur) return;
  if (c.year < BLAZE_YEAR || c.season !== 1 || !w.wx) return;
  const k = w.wx.k;
  let odds = 0, bolt = false;
  if (k === 'heat' && w.wx.n >= 3) odds = BLAZE_HEAT * (w.harvest < 0.8 ? 2 : 1); // worse in a dry year
  else if (k === 'storm' && w.wx.n === 1 && was === 'heat' && wasN >= 3) { odds = BLAZE_BOLT; bolt = true; }
  if (!odds || rnd(w) >= odds) return;
  let at = -1;
  for (let tries = 0; tries < 300 && at < 0; tries++) {
    const x = 1 + ri(w, MAP - 2), y = 1 + ri(w, MAP - 2), i = idx(x, y);
    if (w.tiles[i] === T.FOREST && w.wood[i] >= 8 && d2(x, y, w.fire.x, w.fire.y) >= 36) at = i;
  }
  if (at < 0) return;
  blazeStart(w, at, bolt, k === 'heat' ? w.wx.n : wasN);
}
// once a day each burnt tile ages: black, then grass, then saplings; dropped once it is built on, ploughed or grown over
function ashDay(w, a) {
  const [i, t, k] = a, age = (w.t - t) / TICKS_PER_DAY, tt = w.tiles[i];
  if (age >= ASH_KEEP || (k === 2 ? tt !== T.FOREST : tt !== T.GRASS)) return false;
  if (k === 2 || age < ASH_SPROUT || rnd(w) >= (w.terra ? ASH_SCRUB : ASH_TREE)) return true;
  const x = i % MAP, y = (i - x) / MAP;
  if ((w.wear && w.wear[i] >= PATH_AT) || nearBuild(w, x, y, 1) || DIRS4.some(([ax, ay]) => tile(w, x + ax, y + ay) === T.FIELD)) return true;
  if (w.terra) { scrubStart(w, i, 1); return true; } // brambles and fireweed, then thorn, then young wood; the ash still feeds a field broken here
  setTile(w, i, T.FOREST); w.wood[i] = 1;
  return false;
}
function blazeStart(w, at, bolt, n, yard) {
  if (!w.blaze) w.blaze = { n: 0, burnt: 0, y: 0, last: -1, ash: [], cur: null, ...ASH_FRESH() };
  const B = w.blaze, x = at % MAP, y = (at - x) / MAP, wd = ri(w, 4);
  B.n++; B.last = w.t;
  B.cur = { at: w.t, x, y, wd, b: [[at, blazeHours(w, at)]], t: 0, s: 0, f: 0, r: 0, g: 0, hands: [], first: B.n === 1 ? 1 : 0 };
  const where = sideOf(w, x, y), wind = WIND_NAME[wd], far = d2(x, y, w.fire.x, w.fire.y) > BLAZE_REACH, who = elder(w);
  if (yard) {
    log(w, `Sparks from the burning woodyard blow into the ${w.tiles[at] === T.FOREST ? 'trees' : 'dry grass'} beside it, and that is alight too. Smoke rolls over ${w.name} on ${wind === 'east' ? 'an' : 'a'} ${wind} wind.`, 'bad');
    return;
  }
  const how = bolt ? 'A storm walks in off the sea with no rain in it yet, and lightning' : 'Dry thunder rolls over the island at noon, and a bolt';
  if (B.n === 1) {
    milestone(w, `${spellLen(n)} of heat have dried the woods of ${w.name} to tinder. ${how} strikes a tall tree in the ${where} woods. ` +
      `By the time ${who ? who.name : 'anyone'} sees the smoke the treetops are alight, and ${wind === 'east' ? 'an' : 'a'} ${wind} wind is driving the flames on. Nobody on ${w.name} has fought a fire before. ` +
      (far ? 'It is too far off to reach; the village can only watch it burn.' : `${who ? who.name : 'The eldest'} sends everyone who can stand to cut green branches and beat at the edge nearest the houses.`));
  } else log(w, `${bolt ? 'Lightning' : 'Dry thunder'} sets the ${where} woods alight. Smoke rolls over ${w.name} on ${wind === 'east' ? 'an' : 'a'} ${wind} wind` + (far ? ', too far off to reach.' : ', and everyone runs for green branches.'), 'bad');
}
function blazeHours(w, i) {
  const tt = w.tiles[i];
  return tt === T.FOREST ? 3 + (w.wood[i] >> 2) : tt === T.FIELD ? 2 : 1;
}
// the hour's burning: each tile alight can set its neighbours going, then burns down a little
function blazeHour(w, c) {
  const B = w.blaze, C = B.cur, wx = w.wx ? w.wx.k : 'clear';
  const busy = new Set();
  for (const e of C.b) busy.add(e[0]);
  for (let k = B.ash.length - 1; k >= 0 && B.ash[k][1] >= C.at; k--) busy.add(B.ash[k][0]);
  const dry = wx === 'storm' && w.wx.n === 1 && C.at > w.t - 24; // the storm that brought the lightning has no rain in it at first
  const f0 = (dry ? 1 : BLAZE_WX[wx] ?? 1) * (c.hour >= 21 || c.hour < 6 ? BLAZE_NIGHT : 1), douse = dry ? 0.02 : BLAZE_DOUSE[wx] || 0;
  const gd = C.gt === w.t - 1 ? C.gd : []; // where the beaters stood last hour
  const guarded = (x, y) => gd.some(([gx, gy]) => d2(gx, gy, x + 0.5, y + 0.5) <= 4);
  const keep = [], lit = [];
  for (const e of C.b) {
    const i = e[0], x = i % MAP, y = (i - x) / MAP;
    if (douse && rnd(w) < douse) { blazeOut(w, i, true); continue; }
    for (let d = 0; d < 4; d++) {
      const nx = x + DIRS4[d][0], ny = y + DIRS4[d][1];
      if (!inMap(nx, ny)) continue;
      const n = idx(nx, ny);
      if (busy.has(n)) continue;
      const tt = w.tiles[n], fw = BLAZE_WIND[(d - C.wd + 4) % 4] * f0;
      if (tt === T.FOREST) {
        if (rnd(w) < BLAZE_SPREAD * (0.3 + (0.7 * w.wood[n]) / TREE_MAX) * fw) { busy.add(n); lit.push([n, blazeHours(w, n)]); }
      } else if (tt === T.GRASS) {
        if (rnd(w) < BLAZE_GRASS * (wx === 'heat' ? 2 : 1) * fw) { busy.add(n); lit.push([n, 1]); }
      } else if (tt === T.FIELD) {
        const f = fieldAt(w, nx, ny);
        if (!f || !(f.stage === 'ripe' || f.stage === 'harvested' || (f.stage === 'planted' && f.growth >= 0.4))) continue;
        if (rnd(w) < BLAZE_CROP * fw * (guarded(nx, ny) ? BLAZE_GUARD : 1)) {
          busy.add(n); lit.push([n, 2]);
          if (f.stage !== 'harvested') C.f++;
          f.stage = 'fallow'; f.growth = 0; f.burnt = 1; f.lost = f.fence = f.hg = f.gp = undefined;
        }
      } else if (tt === T.BUILD) {
        const Y = w.wy;
        if (Y && ny === Y.y && nx >= Y.x && nx < Y.x + WY_W) { // the woodyard: stacks of dry wood
          if (!Y.fi && Y.fw + Y.lg + wyGreen(Y) >= 3 && rnd(w) < YARD_CATCH * fw * (guarded(nx, ny) ? BLAZE_GUARD : 1)) { Y.sk = null; yardLight(w, 1); }
          continue;
        }
        const b = w.buildings.find((o) => o.x === nx && o.y === ny);
        if (!b || b.progress < 1 || b.dmg) continue;
        if (rnd(w) < BLAZE_ROOF * fw * (guarded(nx, ny) ? BLAZE_GUARD : 1)) {
          busy.add(n);
          b.progress = 0.75; b.dmg = 1; b.burnt = 1; C.r++;
          let lost = 0;
          if (b.kind === 'granary') {
            const gs = w.buildings.filter((o) => o.kind === 'granary' && o.progress >= 0.75).length || 1;
            lost = Math.round(Math.min(BLAZE_GRAIN, Math.max(0, w.food - sealed(w)) / gs));
            w.food = Math.round((w.food - lost) * 100) / 100; gl(w, 'b', lost); C.g += lost;
          }
          log(w, b.kind === 'granary' ? `Sparks catch the granary thatch. The roof burns off${lost ? ` and ${lost} grain is scorched` : ''} before the fire can be beaten out.`
            : 'Sparks catch a thatch by the woods. The roof burns off over the hearth inside; the family drag out what they can.', 'bad');
        }
      }
    }
    if (--e[1] <= 0) blazeOut(w, i, false);
    else keep.push(e);
  }
  C.b = keep.concat(lit);
  if (!C.b.length) blazeOver(w, wx);
}
function fieldAt(w, x, y) {
  for (const f of w.fields) if (f.x === x && f.y === y) return f;
  return null;
}
// a tile stops burning: put out (the trees stand scorched) or burnt down (ash)
function blazeOut(w, i, saved) {
  const B = w.blaze, C = B.cur, tt = w.tiles[i];
  if (tt === T.FOREST && saved) { w.wood[i] = Math.max(1, w.wood[i] >> 1); B.ash.push([i, w.t, 2]); C.s++; return; }
  if (tt === T.FOREST) { w.wood[i] = 0; setTile(w, i, T.GRASS); B.ash.push([i, w.t, 1]); C.t++; B.burnt++; B.y++; return; }
  if (tt === T.GRASS) { B.ash.push([i, w.t, 0]); C.t++; B.burnt++; B.y++; ashTouch(w); }
}
function blazeOver(w, wx) {
  const B = w.blaze, C = B.cur, hrs = w.t + 1 - C.at;
  B.cur = null;
  const where = `the ${sideOf(w, C.x, C.y)} woods`;
  const long = hrs <= 30 ? 'a day' : spellLen(Math.max(2, Math.round(hrs / 24))).toLowerCase();
  const head = BLAZE_DOUSE[wx] ? `Rain puts out the fire in ${where} after ${long}.`
    : C.hands.length ? `The last flames in ${where} are beaten out after ${long}.` : `The fire in ${where} burns itself out after ${long}.`;
  const hurt = [];
  if (C.t) hurt.push(`${plural(C.t, 'acre', 'acres')} of wood and grass ${C.t === 1 ? 'is' : 'are'} black ash`);
  if (C.s) hurt.push(`${plural(C.s, 'stand', 'stands')} of trees ${C.s === 1 ? 'was' : 'were'} saved, scorched`);
  if (C.f) hurt.push(`${plural(C.f, 'field', 'fields')} of grain burnt`);
  if (C.r) hurt.push(`${plural(C.r, 'roof', 'roofs')} lost${C.g ? ` and ${C.g} grain with it` : ''}`);
  let text = head + (hurt.length ? ' ' + Cap(andJoin(hurt.join('; '))) + '.' : '');
  const names = C.hands.map((id) => aliveId(w, id)).filter(Boolean);
  if (names.length) {
    const top = names.slice(0, 3).map((p) => p.name), more = names.length - top.length;
    text += ` ${andJoin((more ? top.concat([`${more} more`]) : top).join('; '))} beat at the flames with green branches until their arms gave out.`;
  }
  if (C.first) text += ' Where the woods burnt, the grass will come up first.';
  if (C.first || C.t >= 30 || C.r) milestone(w, text); else log(w, text, 'bad');
}
// someone able goes to beat at the flames nearest the houses, so long as they are within reach
function blazeFight(w, p, c) {
  const C = w.blaze.cur, fx = w.fire.x, fy = w.fire.y;
  const cc = cacheOf(w);
  if (!cc.blazeAt || cc.blazeAt.t !== w.t || cc.blazeAt.c !== C) cc.blazeAt = { t: w.t, c: C, n: new Map() }; // beaters already sent to each tile this hour
  const G = cc.blazeAt;
  if (C.gt !== w.t) { C.gt = w.t; C.gd = []; }
  let t = p.task && p.task.k === 'blaze' && C.b.some((e) => e[0] === p.task.o) ? p.task.o : -1;
  if (t < 0) {
    let bs = 1e9;
    for (const [i] of C.b) {
      const x = i % MAP, y = (i - x) / MAP, dh = d2(x, y, fx, fy);
      if (dh > BLAZE_REACH) continue;
      const s = dh + d2(x + 0.5, y + 0.5, p.x, p.y) + 30 * (G.n.get(i) || 0);
      if (s < bs && lineOfLand(w, p.x, p.y, x + 0.5, y + 0.5)) { bs = s; t = i; }
    }
    if (t < 0) return false;
  }
  G.n.set(t, (G.n.get(t) || 0) + 1);
  const x = t % MAP, y = (t - x) / MAP, cx = x + 0.5, cy = y + 0.5;
  if (!p.task || p.task.k !== 'blaze' || p.task.o !== t) {
    release(w, p);
    const dx = p.x - cx, dy = p.y - cy, dd = Math.sqrt(dx * dx + dy * dy) || 1;
    p.task = { k: 'blaze', o: t, x: Math.round((cx + (dx / dd) * 0.9 - 0.5) * 100) / 100, y: Math.round((cy + (dy / dd) * 0.9 - 0.5) * 100) / 100, h: 99 };
  }
  p.asleep = false;
  if (!walk(w, p, p.task.x + 0.5, p.task.y + 0.5)) return true;
  C.gd.push([p.x, p.y]);
  if (rnd(w) < BLAZE_SCALD) {
    p.hurt = w.t + 6 * TICKS_PER_DAY;
    log(w, `${p.name} is caught by a gust of flame and staggers back with ${poss(p)} arms burnt.`, 'bad');
    release(w, p);
    return true;
  }
  if (rnd(w) < BLAZE_BEAT) {
    C.b = C.b.filter((e) => e[0] !== t);
    blazeOut(w, t, true);
    if (!C.hands.includes(p.id)) C.hands.push(p.id);
    if (!C.b.length) blazeOver(w, w.wx ? w.wx.k : 'clear');
  }
  return true;
}

// ---------- upgrades ----------
// Every rules change that alters the saved shape bumps SIM_VERSION and adds a step here.
// The live world must always load and carry on: never reset it, never drop people.
const MIGRATIONS = {
  // v1 -> v2: fishing. Mark the beaches, stock the shallows, and let someone find out.
  1: (w) => {
    w.shore = findShore(w);
    w.fish = FISH_CAP;
    if (!w.techs.includes('fishing')) {
      w.techs.push('fishing');
      const who = w.people.find((p) => ageY(w, p) >= 14);
      milestone(w, who
        ? `${who.name} wades into the shallows with a sharpened stick and comes back with fish. ${w.name} learns to fish.`
        : `The islanders learn to spear fish in the shallows.`);
    }
  },
  // v2 -> v3: granaries. Old buildings are houses; food left in the open now rots faster.
  2: (w) => {
    for (const b of w.buildings) if (!b.kind) b.kind = 'house';
    if (!w.techs.includes('granary')) {
      w.techs.push('granary');
      const who = w.people.filter((p) => ageY(w, p) >= 14).sort((a, b) => a.born - b.born || a.id - b.id)[0];
      milestone(w, who
        ? `${who.name} lays a timber floor on four posts and heaps the grain on it, out of the damp. ${w.name} learns to build granaries.`
        : `The islanders learn to keep grain dry in raised granaries.`);
    }
  },
  // v3 -> v4: weather. The sky gets moods; storms, frosts and heat now come in spells.
  3: (w) => {
    w.wx = { k: 'clear', n: 1, f: 0, r: 0, d: 0 };
    w.stats.ys = 0; w.stats.yf = 0;
    const who = w.people.filter((p) => ageY(w, p) >= 14).sort((a, b) => a.born - b.born || a.id - b.id)[0];
    milestone(w, who
      ? `${who.name} watches the clouds pile up over the sea and says the gentle days are over. From now on the sky brings rain, storms, heat and hard frost.`
      : `Clouds pile up over the sea. From now on the sky brings rain, storms, heat and hard frost.`);
  },
  // v4 -> v5: creatures. A wolf pack and a sounder of boars wake in the deep woods.
  4: (w) => {
    stockWilds(w);
    w.stats.yw = 0; w.stats.yr = 0;
    const who = w.people.filter((p) => ageY(w, p) >= 14).sort((a, b) => a.born - b.born || a.id - b.id)[0];
    milestone(w, who
      ? `${who.name} finds great paw prints in the mud and hears howling from the deep woods. Wolves live on ${w.name}, and boars root among the trees.`
      : `Howls drift from the deep woods. Wolves live on ${w.name}, and boars root among the trees.`);
  },
  // v5 -> v6: hunting. Spears for the boars and the pack; meat for the pot, hides for the doorways.
  5: (w) => {
    w.hides = w.hides || 0;
    w.stats.yk = 0;
    if (w.fauna) { w.fauna.hunt = w.fauna.hunt || 0; w.fauna.sb = w.fauna.sb || 0; w.fauna.sw = w.fauna.sw || 0; }
    learnHunting(w);
  },
  // v6 -> v7: fences. Fields by the woods can be fenced once the boars have raided often enough.
  6: (w) => {
    if (w.fauna) { w.fauna.fences = w.fauna.fences || 0; if (w.fauna.raids >= FENCE_LEARN) learnFencing(w); }
  },
  // v7 -> v8: midsummer. The longest day is kept with a bonfire, a feast and a dance.
  7: (w) => {
    w.fest = w.fest || { y: 0, on: -1, n: 0, k: 0 };
    learnMidsummer(w);
  },
  // v8 -> v9: fever. Sickness can now take hold in crowded houses and spread through the village.
  8: (w) => {
    w.fever = w.fever || { k: 0, n: 0, d: 0, all: 0 };
    w.stats.yi = w.stats.yi || 0;
  },
  // v9 -> v10: footpaths. Feet now wear the grass; the first worn track is noticed in-world.
  9: (w) => {
    if (!Array.isArray(w.wear) || w.wear.length !== MAP * MAP) w.wear = new Array(MAP * MAP).fill(0);
    w.paths = w.paths || 0;
  },
  // v10 -> v11: the burying ground. Nothing to dig yet; the first death after this founds it.
  10: (w) => {
    w.graves = w.graves || [];
    if (w.yard === undefined) w.yard = null;
  },
  // v11 -> v12: deer. A small herd comes out of the trees to graze the open meadow.
  11: (w) => {
    if (!w.fauna || !w.beasts) return;
    findMeadow(w);
    if (w.beasts.some((b) => b.k === 'deer')) return;
    for (let i = 0; i < 4; i++) addBeast(w, 'deer');
    const who = elder(w), m = w.fauna.mead;
    let where = 'far';
    if (m) {
      const dx = m.x - w.fire.x, dy = m.y - w.fire.y, ns = dy < 0 ? 'north' : 'south', ew = dx < 0 ? 'west' : 'east';
      where = Math.abs(dy) * 2 < Math.abs(dx) ? ew : Math.abs(dx) * 2 < Math.abs(dy) ? ns : `${ns}-${ew}`;
    }
    milestone(w, who
      ? `At first light ${who.name} sees four deer grazing on the open grass ${where} of the village. They lift their heads, stare, and are gone into the trees. Not everything in the woods of ${w.name} has teeth.`
      : `Deer are seen grazing on the open grass at first light.`);
  },
  // v12 -> v13: sea fog joins the weather. The first fog bank is noticed in-world when it comes.
  12: (w) => {
    w.stats.fogs = w.stats.fogs || 0;
    w.stats.yg = w.stats.yg || 0;
  },
  // v13 -> v14: herb lore. Nothing to change yet; the first fever death (or a long nursing) teaches it.
  13: (w) => {
    if (w.heal === undefined) w.heal = null;
  },
  // v14 -> v15: remember when each discovery was made. Older ones are read back from the chronicle.
  14: (w) => {
    const seen = { fishing: /learns to fish/, granary: /learns to build granaries/, hunting: /learn to hunt/, midsummer: /longest day/,
      fencing: /fence/i, paths: /path/i, burial: /bur(y|ial)/i, herbs: /herb|healer/i };
    w.learned = { fire: 0, shelter: 0, gather: 0, farming: 0, woodcut: 0 };
    for (const id of w.techs) if (!(id in w.learned)) {
      const e = seen[id] && (w.log || []).find((l) => l.k === 'major' && seen[id].test(l.text));
      w.learned[id] = e ? e.t : w.t;
    }
    w.nLearned = w.techs.length;
  },
  // v15 -> v16: rats. None yet; they come on their own once the heaps grow large.
  15: (w) => {
    if (w.rats === undefined) w.rats = null;
  },
  // v16 -> v17: goats. None yet; a raft brings the first three ashore some spring or summer day.
  16: (w) => {
    if (w.goats === undefined) w.goats = null;
  },
  // v17 -> v18: lost in the fog. Nobody has strayed yet; the first fog day that takes someone is told in the chronicle.
  17: (w) => {
    if (!w.lost) w.lost = { n: 0, y: 0, f: 0, d: 0, cur: null };
  },
  // v18 -> v19: the fog horn. Count the wolf attacks that came out of the fog so far; the next fog morning after one teaches it.
  18: (w) => {
    if (w.horn === undefined) w.horn = null;
    if (w.fauna && w.fauna.fa === undefined) {
      const seen = new Set();
      for (const l of [...(w.chronicle || []), ...(w.log || [])]) if (/wol/i.test(l.text) && /(out of the fog|in the fog)/.test(l.text) && !/wandered off/.test(l.text)) seen.add(l.t + ' ' + l.text);
      w.fauna.fa = seen.size;
    }
  },
  // v19 -> v20: the far isle. Nobody has come yet; a towering midsummer fire may bring the first boat.
  19: (w) => {
    if (w.isle === undefined) w.isle = null;
  },
  // v20 -> v21: wolves at the goat pen. No winter raid yet; the pen gets counters and a wattle that can be torn.
  20: (w) => {
    if (w.goats) for (const k of ['pr', 'pk', 'yp', 'gap']) if (w.goats[k] === undefined) w.goats[k] = 0;
  },
  // v21 -> v22: deeds. Every islander starts a tally (p.dd); the hunts and finds the island still speaks of are counted in.
  // Nobody gets a byname here: the first is given in-world, when someone passes a mark.
  21: (w) => {
    if (!w.by) w.by = {};
    const byName = new Map(w.people.filter((p) => !p.dead).map((p) => [p.name, p]));
    const seen = new Set();
    const add = (nm, k) => {
      const p = byName.get(nm);
      if (p) { const d = p.dd || (p.dd = {}); d[k] = (d[k] || 0) + 1; }
    };
    for (const l of [...(w.chronicle || []), ...(w.log || [])]) {
      const key = l.t + ' ' + l.text;
      if (seen.has(key)) continue;
      seen.add(key);
      const m = /^(\S+)(?: and (\S+))? (spears? a boar|tracks? the pack to its den|creeps? up through the long grass)/.exec(l.text);
      if (m) {
        const k = m[3][0] === 's' ? 'b' : m[3][0] === 't' ? 'w' : 'd';
        add(m[1], k); if (m[2]) add(m[2], k);
        continue;
      }
      const f = /^(\S+) finds \S+ .*brings (?:him|her) home/.exec(l.text);
      if (f) add(f[1], 'l');
    }
  },
  // v22 -> v23: dogs. None yet; a cub may be found at the edge of the woods from this spring on.
  22: (w) => {
    if (w.dogs === undefined) w.dogs = null;
  },
  // v23 -> v24: the longest night. No tale told yet; the first is told at the hearth this winter.
  23: (w) => {
    if (w.tale === undefined) w.tale = null;
  },
  // v24 -> v25: raiders. Nothing yet; once the far isle has seen the granaries, a thin year there may bring them by night.
  24: (w) => {
    if (w.raid === undefined) w.raid = null;
  },
  // v25 -> v26: pottery. No jars yet; once the rats have eaten enough grain, someone thinks of sealing it away.
  25: (w) => {
    if (w.pot === undefined) w.pot = null;
  },
  // v26 -> v27: the beach watch. Not set yet; once twice raided, it is learned when the raiding season opens.
  26: (w) => {
    if (w.watch === undefined) w.watch = null;
  },
  // v27 -> v28: peace gifts. Not learned yet; the first thin-year guests after a raid go home with grain.
  27: (w) => {
    if (w.raid) { w.raid.peace ||= 0; w.raid.pg ||= 0; w.raid.yv ||= 0; w.raid.gift ||= 0; }
  },
  // v28 -> v29: snowmen. None yet; the first winter day of deep snow sends the children out to the green.
  28: (w) => {
    if (w.snow === undefined) w.snow = null;
  },
  // v29 -> v30: wildfire. Nothing has burnt yet; a summer heat spell can bring the first dry thunder.
  29: (w) => {
    if (w.blaze === undefined) w.blaze = null;
  },
  // v30 -> v31: the dugout. No boat yet; once the far isle's has been seen often enough, the best fisher fells an oak for one.
  30: (w) => {
    if (w.canoe === undefined) w.canoe = null;
  },
  // v31 -> v32: coppice. No stools yet; from year 8 someone notices the shoots on an old stump one spring.
  31: (w) => {
    if (w.copse === undefined) w.copse = null;
  },
  // v33: the roll of names behind the Families view. The living and the graves are already known;
  // only those whose graves sink or who sail away from now on are added.
  32: (w) => {
    if (!w.roll) w.roll = [];
  },
  // v33 -> v34: hedges. Nobody has thought of thorn yet; fences broken from now on are counted toward it.
  33: (w) => {
    if (w.hedge === undefined) w.hedge = null;
    if (w.fauna && w.fauna.br === undefined) w.fauna.br = 0;
  },
  // v34 -> v35: whales. None stranded yet; the next long storm may leave one on the sand.
  34: (w) => {
    if (w.whale === undefined) w.whale = null;
  },
  // v35 -> v36: late frost. No spring has turned yet; the next cold snap after the sowing can kill the young grain.
  35: (w) => {
    if (w.frost === undefined) w.frost = null;
  },
  // v36 -> v37: the shallows. Nobody has gone wading yet; the first heatwave of a summer sends the children to the beach.
  36: (w) => {
    if (w.wade === undefined) w.wade = null;
  },
  // v37 -> v38: smudge fires. Learned once a second late frost has killed young grain.
  37: (w) => {
    if (w.smudge === undefined) w.smudge = null;
  },
  // v38 -> v39: the moon. Raiders row in only on dark-moon or foggy nights; the watchers learn it at a full moon.
  38: (w) => {
    if (w.moon === undefined) w.moon = null;
  },
  // v39 -> v40: grain rust. A wet spell in late spring or summer can bring rust to the growing grain.
  39: (w) => {
    if (w.rust === undefined) w.rust = null;
  },
  // v40 -> v41: rogueing. Learned after a rust outbreak reaches 6 fields; pulled fields carry f.rg.
  40: (w) => {
    if (w.rogue === undefined) w.rogue = null;
  },
  // v41 -> v42: bees. None kept yet; from year 3 a woodcutter may find a wild swarm in a hollow tree on a warm summer day.
  41: (w) => {
    if (w.bees === undefined) w.bees = null;
  },
  // v42 -> v43: the lone wolf. None yet; one may come in spring once the hunters have taken 3 wolves and the pack is held at two.
  42: (w) => {
    if (w.lone === undefined) w.lone = null;
  },
  // v43 -> v44: rainbows. None seen yet; one may stand over the island when a spell of rain breaks into a clear day.
  43: (w) => {
    if (w.bow === undefined) w.bow = null;
  },
  // v44 -> v45: sky lore. Not learned yet; the eldest may put the signs together after a storm that tears a roof.
  44: (w) => {
    if (w.lore === undefined) w.lore = null;
  },
  // v45 -> v46: muck. Not learned yet; a harvest by the goat pen, once goats have been kept two years, shows it.
  45: (w) => {
    if (w.muck === undefined) w.muck = null;
  },
  // v46 -> v47: foot rot. None yet; a long wet spell with a full pen may lame the goats (g.lm, g.im).
  46: (w) => {
    if (w.rot === undefined) w.rot = null;
  },
  // v47 -> v48: hoof paring. Not learned yet; once foot rot has killed 2 goats, the end of that outbreak teaches it (g.pf, w.pare).
  47: (w) => {
    if (w.pare === undefined) w.pare = null;
  },
  // v48 -> v49: the wolf-skin cloak (p.cl, w.cloak). None yet; the one who kills the next lone wolf will wear its pelt.
  48: (w) => {
    if (w.cloak === undefined) w.cloak = null;
  },
  // v49 -> v50: squalls at sea (w.squall). None yet; an afternoon out in the dugout may be caught by one.
  49: (w) => {
    if (w.squall === undefined) w.squall = null;
  },
  // v50 -> v51: cheese (w.cheese). Not learned yet; a warm summer day, once goats have been kept three years, turns the milk.
  50: (w) => {
    if (w.cheese === undefined) w.cheese = null;
  },
  // v51 -> v52: rooks (w.crow). None yet; once there are 10 fields a flock comes down on the seed or the ripe grain.
  51: (w) => {
    if (w.crow === undefined) w.crow = null;
  },
  // v52 -> v53: fog signs. Not learned yet; a sky reader who has seen the fog cost the village learns them when a long fog lifts.
  52: (w) => {
    if (w.lore) for (const [k, v] of Object.entries(FOG_FRESH())) if (w.lore[k] === undefined) w.lore[k] = v;
  },
  // v53 -> v54: the spring (w.spring). Set by the village at the next daily reckoning, brim-full; a dry summer can make it fail.
  53: (w) => {
    if (w.spring === undefined) w.spring = null;
  },
  // v54 -> v55: the bear (w.bear). None yet; a late summer with honey or cheese in the village may bring one over the bar.
  54: (w) => {
    if (w.bear === undefined) w.bear = null;
  },
  // v55 -> v56: seals (w.seal). None yet; once the dugout has made enough trips they follow the fish in to a quiet beach.
  55: (w) => {
    if (w.seal === undefined) w.seal = null;
  },
  // v56 -> v57: the midsummer race (w.fest.race, rn, rl). Not run yet; the children start it at the next midsummer.
  56: (w) => {
    if (w.fest) { if (w.fest.race === undefined) w.fest.race = null; if (w.fest.rn === undefined) w.fest.rn = 0; if (w.fest.rl === undefined) w.fest.rl = null; }
  },
  // v57 -> v58: scarecrows (w.crow.m and its counts). None stand yet; the eldest thinks of one once the children have driven the flock off often enough.
  57: (w) => {
    if (w.crow) for (const [k, v] of Object.entries(SCARE_FRESH())) if (w.crow[k] === undefined) w.crow[k] = v;
  },
  // v58 -> v59: the whooping cough (w.cough, p.cg, p.cgi). Not come yet; it waits for enough island-born children who never had it.
  58: (w) => {
    if (w.cough === undefined) w.cough = null;
  },
  // v59 -> v60: the standing stones (w.stones). Not begun; a rich late summer with hands to spare sets the eldest marking out a ring.
  59: (w) => {
    if (w.stones === undefined) w.stones = null;
  },
  // v60 -> v61: quarrels between households (w.quarrel). None yet; two neighbouring houses fall out once the village is big enough.
  60: (w) => {
    if (w.quarrel === undefined) w.quarrel = null;
  },
  // v61 -> v62: incomers from the far isle (w.inc, p.fi). None yet; a household may cross over some spring once the far isle knows the island.
  61: (w) => {
    if (w.inc === undefined) w.inc = null;
  },
  // v62 -> v63: the bear pit (w.bear.pd, pit, kl, skin). A village a bear has raided often enough sets the hunters digging next spring.
  62: (w) => {
    const B = w.bear;
    if (!B) return;
    if (B.pit === undefined) B.pit = null;
    if (!B.pit && !B.cur && w.techs.includes('hunting') && (B.r >= PIT_NIGHTS || B.k)) B.pd = 1;
  },
  // v63 -> v64: spinning and the loom (w.loom). Not found yet; a bitter winter day once the goat herd is big enough.
  63: (w) => {
    if (w.loom === undefined) w.loom = null;
  },
  // v64 -> v65: lovers across the thorn branch (w.quarrel.cur.lv, w.quarrel.el/ran/back). No feud is running yet.
  64: (w) => {
    if (w.quarrel && w.quarrel.cur && w.quarrel.cur.lv === undefined) w.quarrel.cur.lv = null;
  },
  // v65 -> v66: storm tides (w.surge, f.sa/f.sw). None yet; a storm at a new or full moon can bring the sea over the low fields.
  65: (w) => {
    if (w.surge === undefined) w.surge = null;
  },
  // v66 -> v67: ale and the harvest home (w.ale). Not found yet; a wet day after the harvest once the stores are deep.
  66: (w) => {
    if (w.ale === undefined) w.ale = null;
  },
  // v67 -> v68: the night at the stones (w.vigil; p.vg, p.vr). Not begun; the first clear autumn night near the full moon
  // with a stone in the ring and an islander of 13 to 17 begins it. Nobody alive has run from it, so nobody is barred from a match.
  67: (w) => {
    if (w.vigil === undefined) w.vigil = null;
  },
  // v68 -> v69: the well (w.well). Not begun; the first spring or summer the spring runs low after it has once failed,
  // the eldest says to dig it down. The spring level may now fall below 0, down to the bottom of the well.
  68: (w) => {
    if (w.well === undefined) w.well = null;
  },
  // v69 -> v70: castaways (w.wreck; p.cw). Nothing washed up yet; an autumn or winter storm from year 6 may leave a wreck.
  69: (w) => {
    if (w.wreck === undefined) w.wreck = null;
  },
  // v70 -> v71: lying snow (w.lie). A world mid-winter starts under the snow it already has (deep if it is snowing now),
  // so the map does not go bare at once; at any other time of year the ground is bare.
  70: (w) => {
    if (w.lie !== undefined) return;
    const c = clock(w.t), k = w.wx ? w.wx.k : 'clear', d = c.season !== 3 ? 0 : k === 'snow' ? Math.min(LIE_MAX, LIE_FULL + LIE_FALL * (w.wx.n || 1)) : LIE_FULL;
    w.lie = { d, t: d, f: d ? c.year : -1 };
  },
  // v71 -> v72: tracks in the snow (w.trk). The snow lying now carries no prints yet; they start with the next hour.
  71: (w) => {
    if (w.trk === undefined) w.trk = { pr: [], n: 0, t: 0, k: 0, wl: null, ww: null };
  },
  // v72 -> v73: the thorn fold (w.thorn). Not thought of yet; with hedges known and 2+ goats taken from the pen,
  // the next autumn or winter day someone heaps blackthorn against the back wall.
  72: (w) => {
    if (w.thorn === undefined) w.thorn = null;
  },
  // v73 -> v74: tired soil (f.sl). Every field starts at full strength; each harvest from now on wears it down.
  73: (w) => {
    for (const f of w.fields) f.sl = undefined;
  },
  // v74 -> v75: storm weed (w.muck.wr, f.wk). Nothing on the strand yet; the next storm casts the first of it up.
  74: (w) => {
    if (w.muck && w.muck.wr === undefined) w.muck.wr = null;
  },
  // v75 -> v76: trades (p.sk, b.tr, T.ap/hm/hn, w.ale.vj). The masters at work now get the skill their work so far has
  // taught them (shared out over however many have held the trade); no apprentices yet, they are chosen the next day.
  75: (w) => {
    const work = { pot: (o) => [o.f * POT_BATCH, SKILL_GAIN.shape, o.f, SKILL_GAIN.fire], loom: (o) => [o.n * BLANKET_WORK, SKILL_GAIN.weave, 0, 0], ale: (o) => [o.n, SKILL_GAIN.brew, 0, 0] };
    for (const T of TRADES) {
      const o = T.of(w);
      if (!o) continue;
      o.ap = null; o.hm = o.id; o.hn = o.nm; o.gn = 1;
      const m = o.id != null && w.people.find((p) => p.id === o.id);
      if (!m) continue;
      const [n1, g1, n2, g2] = work[T.k](o), k = Math.max(1, o.k || 1);
      const p = { sk: {} };
      for (let i = 0; i < Math.round(n1 / k); i++) practise(w, p, T.k, g1, false);
      for (let i = 0; i < Math.round(n2 / k); i++) practise(w, p, T.k, g2, false);
      (m.sk || (m.sk = {}))[T.k] = p.sk[T.k] || 0;
      const b = m.home != null && w.buildings.find((x) => x.id === m.home && x.progress >= 1);
      if (b) (b.tr || (b.tr = {}))[T.k] = 1;
    }
  },
  // v76 -> v77: swaps between the houses (w.swap, b.gd/gp/gq/sd/dk). The blankets already woven are shared out over the
  // lived-in houses, two to a house, the weaver's own first; any over that stay in the weaver's house to be fetched.
  // Nobody has a crock or a jug at home yet, and no trade house has grain put by.
  76: (w) => {
    w.swap = w.pot || w.loom || w.ale ? newSwap() : null;
    if (!w.swap || !w.loom || !w.loom.b) return;
    const L = w.loom, m = L.id != null && w.people.find((p) => p.id === L.id);
    const wb = m && m.home != null ? w.buildings.find((b) => b.id === m.home && b.progress >= 1) : null;
    const homes = livedHouses(w).sort((a, b) => (a === wb ? -1 : b === wb ? 1 : a.id - b.id));
    let left = L.b;
    for (const b of homes) { const n = Math.min(BLANKET_HOUSE, left); goodsOf(b).c = n; left -= n; if (!left) break; }
    if (left && (wb || homes[0])) goodsOf(wb || homes[0]).c += left;
    else if (left) L.b -= left;
  },
  // v77 -> v78: the landing (w.land, p.am). Not built yet: once the far isle has been to midsummer twice, a calm summer
  // day brings the idea, and the trading boats come once the jetty is finished.
  77: (w) => {
    w.land = null;
  },
  // v78 -> v79: market day (w.mkt). Not held yet: the first full moon after the jetty has had a boat and the houses
  // have swapped ten times, the trestles go up on the green.
  78: (w) => {
    w.mkt = null;
  },
  // v79 -> v80: the street and the hall (w.street, tile T.ROAD). Not laid out yet: once a market has been held
  // and ten houses stand, a fair spring or summer day brings it. Every house and field stays where it is.
  79: (w) => {
    w.street = null;
  },
  // v80 -> v81: the wake (w.street.wk, nw, wl). Once the hall stands, the night after a death is kept in it.
  80: (w) => {
    if (w.street) { w.street.wk = null; w.street.nw = 0; w.street.wl = null; }
  },
  // v81 -> v82: the midwife (w.heal.mw {n births, v visits, y this year, l newborns lost}, p.mw last day looked in on).
  // Not yet: the healer takes it on at the next birth once enough babies lie in the burying ground.
  81: (w) => {
    if (w.heal) w.heal.mw = null;
    w.stats.ybd = 0;
  },
  // v82 -> v83: trades for everyone (w.jobs, p.tr, p.ty, p.sk[farm|wood|build|fish|hunt|herd]). At the next daily
  // reckoning the eldest names every grown islander for a trade; every person, house and field stays as it is.
  82: (w) => {
    w.jobs = null;
  },
  // v83 -> v84: the woodyard (w.wy, p.lg). It is staked out at the next daily reckoning; the woodpile as it stands is
  // all seasoned timber, and the firewood stack starts empty (the hearths take seasoned timber until it fills).
  83: (w) => {
    w.wy = null;
  },
  // v84 -> v85: making room (homesDay; p.lv year a grown islander left a full house, w.stats.ylv/yjn this year).
  // A couple found under two roofs is brought together at the next daily reckoning; nobody else moves yet.
  84: (w) => {
    w.stats.ylv = 0; w.stats.yjn = 0;
  },
  // v85 -> v86: word over the water (w.land.ask, wy, wd; a jetty guest may carry wb, the islander they came to meet)
  85: (w) => {
    if (w.land) { w.land.ask = null; w.land.wy = -1; w.land.wd = 0; }
  },
  // v86 -> v87: fostering (childrenHome; p.fo who took a child in, p.fy the year; w.stats.yfo this year, fos ever).
  // Little ones living apart from their mother, or in a house with nobody grown, are moved one a day from the next reckoning.
  86: (w) => {
    w.stats.yfo = 0; w.stats.fos = 0;
  },
  // v87 -> v88: fire in the woodyard (w.wy.sk spark hour, fi the fire, fn fires, fx wood burnt, fb trough, fl last out;
  // task 'yfire'). Nothing burns until the next hot summer.
  87: (w) => {
    if (w.wy) Object.assign(w.wy, { sk: null, fi: null, fn: 0, fx: 0, fb: 0, fl: -1 });
  },
  // v88 -> v89: how a quiet death is told (quietDeath; w.stats.yold/ymis this year, olds ever died old). Graves cut
  // as "passed away" are retold by the age at death; the years start to tell at 50 instead of 45.
  88: (w) => {
    for (const g of w.graves || []) retellGrave(g);
    w.stats.yold = 0; w.stats.ymis = 0;
    w.stats.olds = (w.graves || []).filter((g) => g.d - g.b >= OLD_AGE * TICKS_PER_YEAR).length;
  },
  89: (w) => {
    // the food ledger starts mid-year: this year's is only part of one, so it is not written into the history
    w.stats.gl = { o: w.food, p: 1 };
  },
  // v90 -> v91: hay (w.hay, null until a dry summer day once the goats have been kept four years; task 'hay')
  90: (w) => {
    if (w.hay === undefined) w.hay = null;
  },
  // v91 -> v92: damp in the stores (w.damp, null until grain first rots; loose grain spoils by the weather, jars keep it dry)
  91: (w) => {
    if (w.damp === undefined) w.damp = null;
  },
  // v92 -> v93: hay is made in the swath before it is stacked (w.hay gains w, ws, ys, st, wt, hd, ru, fn, fb, yb, ft)
  92: (w) => {
    if (w.hay) for (const [k, v] of Object.entries(HAY_FRESH())) if (w.hay[k] === undefined) w.hay[k] = v;
  },
  // v93 -> v94: rationing in a thin year (w.ration, null until the bowls are first measured; w.stats.ysv starved this year)
  93: (w) => {
    if (w.ration === undefined) w.ration = null;
    w.stats.ysv = 0;
  },
  // v94 -> v95: the children turn the hay (w.hay gains tn, ty, tk; each swath gains t; task 'turn')
  94: (w) => {
    if (!w.hay) return;
    for (const [k, v] of Object.entries(HAY_FRESH())) if (w.hay[k] === undefined) w.hay[k] = v;
    for (const s of w.hay.w) if (s.t === undefined) s.t = 0;
  },
  // v95 -> v96: granaries follow the open heap (w.heap, null until the first is raised for it)
  95: (w) => {
    if (w.heap === undefined) w.heap = null;
  },
  // v96 -> v97: ash feeds the ground (w.blaze gains af, ag, ay, ak, at, al; fields broken on the burn start with f.sl > 100)
  96: (w) => {
    if (!w.blaze) return;
    for (const [k, v] of Object.entries(ASH_FRESH())) if (w.blaze[k] === undefined) w.blaze[k] = v;
  },
  // v97 -> v98: worn fields rest under clover in a year of deep stores (w.lea, null until the first; f.rs the year a field rests)
  97: (w) => {
    if (w.lea === undefined) w.lea = null;
  },
  // v98 -> v99: pigs fattened on the spoilt grain (w.pigs, null until a hunter brings home a litter)
  98: (w) => {
    if (w.pigs === undefined) w.pigs = null;
  },
  // v99 -> v100: sky reading is a skill (p.sk.sky) with an apprentice (w.lore gains ri, rk, ap, ay, rn). The reader of
  // these last years has read every evening since: they start at 75, which keeps the old 80% storm and 70% fog odds
  99: (w) => {
    const L = w.lore;
    if (!L) return;
    for (const [k, v] of Object.entries(SKY_FRESH())) if (L[k] === undefined) L[k] = v;
    const r = w.people.find((p) => !p.dead && p.name === L.rd) || elder(w);
    if (!r) return;
    L.ri = r.id; L.rd = r.name;
    if (skillOf(r, 'sky') < 75) (r.sk || (r.sk = {})).sky = 75;
  },
  // v100 -> v101: the goats graze the resting fields (w.lea gains gz, gy, gd, gk, ch, gf, gt; f.lg goat-hours on a lea)
  100: (w) => {
    const L = w.lea;
    if (!L) return;
    for (const [k, v] of Object.entries(LEA_FRESH())) if (L[k] === undefined) L[k] = v;
  },
  // v101 -> v102: a wild boar can come to the sty in the autumn rut (w.pigs gains w, ws, sv, bv, bd, bl, bh, bk, by, bn, wo)
  101: (w) => {
    const P = w.pigs;
    if (!P) return;
    for (const [k, v] of Object.entries(PIG_WILD_FRESH())) if (P[k] === undefined) P[k] = v;
  },
  // v102 -> v103: one islander does the trading at the jetty (w.land gains tr, tn, tk, sv, ys; p.sk.trade). Nobody has
  // haggled as the trader yet: the first to go down to a boat after this, or the most practised, is given it
  102: (w) => {
    const L = w.land;
    if (!L) return;
    for (const [k, v] of Object.entries(TRADE_FRESH())) if (L[k] === undefined) L[k] = v;
  },
  // v103 -> v104: the clover on resting fields counts at the autumn goat cull (w.lea gains gc, gs, gsy, gn)
  103: (w) => {
    const L = w.lea;
    if (!L || L.gz == null) return;
    for (const [k, v] of Object.entries(LEA_KEEP_FRESH())) if (L[k] === undefined) L[k] = v;
  },
  // v104 -> v105: everyone has a temper (p.tm), eldest first so the young can take after a parent
  104: (w) => {
    const all = [...w.people].sort((a, b) => a.born - b.born || a.id - b.id);
    for (const p of all) if (p.tm === undefined) p.tm = temperBorn(w, p.id, p.mother, p.father);
  },
  // v105 -> v106: the bold fish a far ground past the ordinary ones (w.canoe gains fd, ft, ff, fy, fn, fw)
  105: (w) => {
    const K = w.canoe;
    if (!K) return;
    for (const [k, v] of Object.entries(FAR_FRESH())) if (K[k] === undefined) K[k] = v;
  },
  // v106 -> v107: wet ears grow ergot (f.eg days counted from now on); w.ergot stays null until the first spurred harvest
  106: (w) => {
    if (w.ergot === undefined) w.ergot = null;
  },
  // v107 -> v108: the spurs can be blamed and picked out (w.ergot gains pk, pn, p, pg, py, pw, ps, pf; task 'spur')
  107: (w) => {
    const E = w.ergot;
    if (!E) return;
    for (const [k, v] of Object.entries(ERGOT_FRESH())) if (E[k] === undefined) E[k] = v;
  },
  // v108 -> v109: the far ground can be left to rest (w.canoe gains fp, fr, rn, rb, ry)
  108: (w) => {
    const K = w.canoe;
    if (!K) return;
    for (const [k, v] of Object.entries(FAR_FRESH())) if (K[k] === undefined) K[k] = v;
  },
  // v109 -> v110: tempers change over a life (w.temper; p.tw keeps the last change)
  109: (w) => {
    if (w.temper === undefined) w.temper = { n: 0, y: 0, k: [] };
  },
  // v110 -> v111: tempers on the hunt (w.fauna gains su hunts the bold led for a timid hunter, sh last noted, bk bold kills)
  110: (w) => {
    if (w.fauna) {
      if (w.fauna.su === undefined) w.fauna.su = 0;
      if (w.fauna.sh === undefined) w.fauna.sh = null;
      if (w.fauna.bk === undefined) w.fauna.bk = 0;
    }
  },
  // v111 -> v112: the open heap goes to the boats first (w.land gains hp grain off the heap ever, yh this year)
  111: (w) => {
    if (w.land) {
      if (w.land.hp === undefined) w.land.hp = 0;
      if (w.land.yh === undefined) w.land.yh = 0;
    }
  },
  // v112 -> v113: old hedges go gappy (f.gp; w.hedge gains gp, gt, gb, gy, gn, gf). Holes are only found from
  // the next spring on, so every hedge on a live island starts whole.
  112: (w) => {
    if (w.hedge) for (const k of ['gp', 'gt', 'gb', 'gy', 'gn', 'gf']) if (w.hedge[k] === undefined) w.hedge[k] = 0;
  },
  // v113 -> v114: hedge laying (f.ly; w.hedge gains ln, ly, lnm, lat). Not thought of until boars have come
  // through the holes HEDGE_LAY_LEARN times.
  113: (w) => {
    if (w.hedge) {
      if (w.hedge.ln === undefined) w.hedge.ln = 0;
      if (w.hedge.ly === undefined) w.hedge.ly = 0;
      if (w.hedge.lnm === undefined) w.hedge.lnm = null;
      if (w.hedge.lat === undefined) w.hedge.lat = null;
    }
  },
  // v114 -> v115: frost signs (w.lore gains zl, znm, zt, zn, zh, zw, zs; w.smudge gains wz). Wasted smudge nights
  // are counted from now on, so a live island learns the signs only after FROST_LORE_WASTE more of them.
  114: (w) => {
    if (w.lore) for (const [k, v] of Object.entries(FROST_FRESH())) if (w.lore[k] === undefined) w.lore[k] = v;
    if (w.smudge && w.smudge.wz === undefined) w.smudge.wz = 0;
  },
  // v115 -> v116: the year's dead are named on the longest night (w.tale gains at, nd). A live island counts from
  // the evening of the last tale told, so nobody who died since then is missed.
  115: (w) => {
    if (w.tale) {
      if (w.tale.at === undefined) w.tale.at = w.tale.n && w.tale.on >= 0 ? w.tale.on * TICKS_PER_DAY + TALE_TELL : null;
      if (w.tale.nd === undefined) w.tale.nd = 0;
    }
  },
  // v116 -> v117: honey and thyme for the whooping cough (w.cough gains cu, cn, sh, st, hs, ht, yh, yt, td). Thought of
  // the next time the cough comes, if it has taken a child before and there is a healer.
  116: (w) => { if (w.cough) COUGH_DOSED(w.cough); },
  117: (w) => { w.climb = climbShape(w.climb); },
  // v118 -> v119: the herd dog (w.goats gains dg/dh/yd/df/dt, each dog gains hd). A dog that already follows the goatherd
  // has been out with the herd for years, so it starts out knowing the work.
  118: (w) => {
    if (w.goats) Object.assign(w.goats, DOG_HERD_SHAPE(w.goats));
    if (w.dogs) for (const d of w.dogs.d) if (d.hd === undefined) d.hd = w.goats && d.own === w.goats.hid && dogGrown(w, d) ? DOG_HERD : 0;
  },
  // v119 -> v120: laid grain (w.laid). Nobody has tried cutting a flattened field yet; the next storm that lays one teaches it.
  119: (w) => { if (w.laid === undefined) w.laid = null; },
  // v120 -> v121: childbed (w.cb; p.cb, p.nk). Births before now all went well; the danger starts with the next one.
  120: (w) => { w.cb = cbShape(w.cb || undefined); },
  // v121 -> v122: the midwife's hands (w.heal gains mh, ap, an, mk, pt). The births counted so far are given to the
  // healer there now; nobody is learning at her side yet.
  121: (w) => {
    const H = w.heal;
    if (!H) return;
    const n = (H.mw && H.mw.n) || 0;
    Object.assign(H, { mh: H.mh != null ? H.mh : n, ap: H.ap != null ? H.ap : null, an: H.an || 0, mk: H.mk != null ? H.mk : n >= MW_HANDS ? 1 : 0, pt: H.pt || 0 });
  },
  // v122 -> v123: small children carried out of a fever house (w.lodge; p.lh). Nobody has thought of it yet: the next
  // small child the fever takes after it went through the child's own house teaches it, if there is a healer.
  122: (w) => { if (w.lodge === undefined) w.lodge = null; },
  // v123 -> v124: salting the damp hay (w.hay gains sl, sk, sw, sn, sb, sy, sc). Nobody salts it yet: the next time damp hay
  // is rushed onto a stack after a stack fire, with salt in the jetty store, the trader thinks of it.
  123: (w) => { if (w.hay) for (const [k, v] of Object.entries(HAY_FRESH())) if (w.hay[k] === undefined) w.hay[k] = v; },
  // v124 -> v125: the salt pan by the jetty (w.pan; task kind 'pan', key sp). Nobody has thought of it yet: the first
  // clear spring day with the far isle's salt used up, the trader finds a dried rock pool and the pan is dug.
  124: (w) => { if (w.pan === undefined) w.pan = null; },
  // v125 -> v126: bitter nights in the hall (w.bench). Nobody has thought of it yet: on the next bitter winter evening
  // with the hall built and a death from the cold on record, the healer (or the eldest) sends the frail to the long fire.
  125: (w) => { w.bench = w.bench ? benchShape(w.bench) : null; },
  // v126 -> v127: the aftermath (w.hay gains mt, m2, af, ak, an, ay, nb). Tiles already mown this year count as cut
  // now; nobody knows of the second cut until a summer when the meadow runs out with the stack still short.
  126: (w) => {
    if (!w.hay) return;
    for (const [k, v] of Object.entries(HAY_FRESH())) if (w.hay[k] === undefined) w.hay[k] = v;
    if (w.hay.mt.length !== w.hay.m.length) w.hay.mt = w.hay.m.map(() => w.t);
  },
  // v127 -> v128: the sty's row was written under the same key as the young pigs and lost, so the sty stood in the
  // sea at the top of the map. Keep the row as sy and put the sty back beside the goat pen.
  127: (w) => {
    if (!w.pigs || w.pigs.sy != null || !w.goats || !w.goats.pen) return;
    const s = styOf(w);
    if (s) setTile(w, idx(s.x, s.y), T.BUILD);
    const at = s || { x: w.goats.pen.x, y: w.goats.pen.y + PEN_H - 1 };
    w.pigs.x = at.x; w.pigs.sy = at.y;
  },
  // v128 -> v129: spells of years (w.clim). The years so far count as ordinary ones; the first spell can begin at the
  // coming New Year.
  128: (w) => { if (!w.clim) w.clim = { ...climShape(), y: clock(w.t).year, n: 1 }; },
  // v129 -> v130: the far isle's fortunes (w.isle.fo). Its stores start fair and its mood at what kin on both shores
  // make it; this year's harvest is the one the traders already told of, and a feud already running stays as it is.
  129: (w) => {
    if (!w.isle || w.isle.fo) return;
    const y = clock(w.t).year, R = w.raid, L = w.land;
    w.isle.fo = foShape(w, L && L.fy === y ? L.fq : R && R.lean === y ? 0 : 2);
    w.isle.fo.y = y;
    if (R && R.lean === y) { w.isle.fo.g = 0; w.isle.fo.lean = y; }
  },
  // v130 -> v131: the changing land (w.terra, f.sn). Today's map is the first one kept; every field counts as sown today,
  // so none can go wild for WILD_YEARS. No scrub stands yet: it starts with the next tile the woods creep over.
  130: (w) => {
    if (!w.terra) w.terra = terraShape(w);
    for (const f of w.fields) if (f.sn == null) f.sn = w.t;
    // the rough edges already there: some of the unused turf along the woods is bramble and thorn by now
    const S = w.terra, mown = w.hay && w.hay.m ? w.hay.m : [];
    for (let y = 1; y < MAP - 1; y++) for (let x = 1; x < MAP - 1; x++) {
      const i = idx(x, y), h = hash(x, y, w.seed + 131);
      if (w.tiles[i] !== T.GRASS || h >= 0.3 || (w.wear && w.wear[i] >= WEAR_SEEN) || mown.includes(i) || nearBuild(w, x, y, 1)) continue;
      if (!DIRS4.some(([a, b]) => w.tiles[idx(x + a, y + b)] === T.FOREST) || DIRS4.some(([a, b]) => w.tiles[idx(x + a, y + b)] === T.FIELD)) continue;
      if (S.sc.length < SCRUB_MAX) S.sc.push([i, 1 + (Math.floor(h * 100) % 3), w.t]);
    }
  },
  // v131 -> v132: wishes, bad blood and the choosing (w.amb, p.wi, p.wd). The oldest grown islander keeps the eldest's
  // place until the first choosing; nobody holds a wish yet. A feud going on now leaves its houses with bad blood.
  131: (w) => {
    if (!w.amb) w.amb = ambShape();
    const o = oldestGrown(w);
    if (w.amb.ch == null && o) { w.amb.ch = o.id; w.amb.cn = o.name; }
    const C = w.quarrel && w.quarrel.cur;
    if (C) rvHeat(w, C.a, C.b, 4 + Math.min(4, C.n || 0));
  },
};
export function migrate(w) {
  while (w.v < SIM_VERSION) {
    const m = MIGRATIONS[w.v];
    if (m) m(w);
    w.v++;
  }
  // every load: one shared shape for villagers, fields and buildings (see personShape)
  w.people = reshape(w.people, personShape);
  w.fields = reshape(w.fields, fieldShape);
  w.buildings = reshape(w.buildings, buildingShape);
  if (w.wx) w.wx = reshape([w.wx], wxShape)[0];
  w.beasts = reshape(w.beasts, beastShape);
  if (w.goats) w.goats.herd = reshape(w.goats.herd, goatShape);
  for (const p of w.people) if (p.task) p.task = taskShape(p.task);
  loosen(w, 5);
  return w;
}

// ---------- summaries ----------
export function summary(w) {
  const c = clock(w.t);
  const adults = w.people.filter((p) => ageY(w, p) >= 14).length;
  return {
    name: w.name, year: c.year, season: SEASONS[c.season], day: c.dos, hour: c.hour,
    pop: w.people.length, adults, children: w.people.length - adults,
    food: Math.floor(w.food), timber: Math.floor(w.timber),
    yard: w.wy ? { logs: Math.round(w.wy.lg), firewood: Math.round(w.wy.fw), fuelWant: fuelTarget(w), green: Math.round(wyGreen(w.wy)), stacks: w.wy.gr.length,
      timberWant: timberTarget(w), carried: Math.round(w.wy.in), split: Math.round(w.wy.sp), seasoned: Math.round(w.wy.ss), rotted: Math.round(w.wy.wet),
      rottedYear: Math.round(w.wy.yw), shed: w.wy.sh == null ? null : Math.round(w.wy.sh * 100), timberBurnt: Math.round(w.wy.bt),
      fire: w.wy.fi ? { hours: w.wy.fi.h, src: w.wy.fi.src ? 'wildfire' : 'spark', lost: Math.round(w.wy.fi.fw + w.wy.fi.lg + w.wy.fi.gr + w.wy.fi.tm),
        beating: w.people.filter((p) => p.task && p.task.k === 'yfire' && p.x === p.px && p.y === p.py).length } : null,
      fires: w.wy.fn || 0, fireBurnt: Math.round(w.wy.fx || 0), trough: !!w.wy.fb, lastFire: w.wy.fl == null ? -1 : w.wy.fl,
      carrying: w.people.filter((p) => p.lg > 0 && p.task && p.task.k === 'logs').length, splitting: w.people.filter((p) => p.task && p.task.k === 'split' && p.x === p.px && p.y === p.py).length } : null,
    houses: w.buildings.filter((b) => b.progress >= 1 && isHouse(b)).length, fields: w.fields.length,
    terra: w.terra ? { scrub: w.terra.sc.length, stages: [1, 2, 3].map((k) => w.terra.sc.filter((e) => e[1] === k).length), newWood: w.terra.n, dunes: w.terra.d, marram: w.terra.m, wilded: w.terra.f, maps: w.terra.ago.map((a) => a.y) } : null,
    granaries: w.buildings.filter((b) => b.progress >= 1 && b.kind === 'granary').length, safe: storeCap(w),
    heapGranaries: w.heap ? w.heap.n : 0, heapBy: w.heap ? w.heap.nm : null, heapAt: w.heap ? w.heap.m : null,
    births: w.stats.births, deaths: w.stats.deaths, peak: w.stats.peak,
    weather: w.wx ? WEATHER[w.wx.k].name : 'clear', weatherDays: w.wx ? w.wx.n : 1, spell: spellNow(w), spellsPast: w.clim ? w.clim.past.length : 0, snowLie: w.lie ? w.lie.d : 0,
    tracks: w.techs.includes('tracks'), trackPrints: w.trk && trkFresh(w) ? w.trk.pr.length : 0, trackWarns: w.trk ? w.trk.n : 0,
    trackHunts: w.trk ? w.trk.t : 0, trackTaken: w.trk ? w.trk.k : 0,
    trackWarnNow: !!(w.trk && w.trk.wl != null && w.t - w.trk.wl < TRK_FEAR && w.fauna && w.fauna.fear > w.t),
    roofsDown: w.buildings.filter((b) => b.dmg && isHouse(b)).length,
    wolves: (w.beasts || []).filter((b) => b.k === 'wolf').length, boars: (w.beasts || []).filter((b) => b.k === 'boar').length,
    afraid: !!(w.fauna && w.fauna.fear > w.t), hurt: w.people.filter((p) => p.hurt).length,
    hunting: w.techs.includes('hunting'), hides: w.hides || 0,
    fencing: w.techs.includes('fencing'), fenced: w.fields.filter((f) => f.fence).length,
    hedging: !!w.hedge, hedges: w.fields.filter((f) => f.hg != null).length, hedgesGrown: w.fields.filter((f) => hedged(w, f)).length, hedgeTurned: (w.hedge && w.hedge.k) || 0,
    hedgesGappy: w.fields.filter(gappy).length, hedgeGapRaids: (w.hedge && w.hedge.gb) || 0, hedgeGapYear: (w.hedge && w.hedge.gy) || 0,
    laidNow: laidNow(w), laidCut: w.laid ? w.laid.g : 0, laidFields: w.laid ? w.laid.n : 0, laidYear: w.laid ? w.laid.yg : 0, laidRotted: w.laid ? w.laid.r : 0,
    laying: !!(w.hedge && w.hedge.lat != null), hedgesLaid: (w.hedge && w.hedge.ln) || 0, hedgesLaidYear: (w.hedge && w.hedge.ly) || 0, layingNow: w.people.filter((p) => p.task && p.task.k === 'lay').length,
    boarsTaken: (w.fauna && w.fauna.sb) || 0, wolvesTaken: (w.fauna && w.fauna.sw) || 0,
    huntShaken: huntShaken(w), huntStepped: (w.fauna && w.fauna.su) || 0, huntBold: (w.fauna && w.fauna.bk) || 0,
    deer: (w.beasts || []).filter((b) => b.k === 'deer').length, deerTaken: (w.fauna && w.fauna.sd) || 0,
    festival: !!(w.fest && w.fest.on === c.day && c.hour >= FEST_FROM && c.hour < FEST_TO), midsummers: (w.fest && w.fest.n) || 0,
    race: !!(w.fest && w.fest.rn), racing: raceNow(w, c) ? w.fest.race.rs.length : 0, raceWin: (raceOn(w, c) && w.fest.race.nm) || null,
    races: (w.fest && w.fest.rn) || 0, raceLast: (w.fest && w.fest.rl) || null,
    coughing: w.people.filter((p) => p.cg).length, nursing: w.cough ? w.cough.nu.length : 0, coughEased: w.cough ? w.cough.td || 0 : 0, coughs: (w.cough && w.cough.k) || 0, coughLost: (w.cough && w.cough.lost) || 0, coughHad: w.people.filter((p) => p.cgi).length,
    quarrel: quarrelOf(w) ? `${w.quarrel.cur.an}'s and ${w.quarrel.cur.bn}'s houses` : null, quarrels: (w.quarrel && w.quarrel.k) || 0,
    eldest: (elder(w) || {}).name || null, eldestChosen: (w.amb && w.amb.cy) || null, choosings: (w.amb && w.amb.cs) || 0,
    choosing: w.amb && w.amb.ct ? choosingWho(w).map((p) => p.name) : null, badBlood: badBloodNow(w),
    wishes: w.people.filter((p) => p.wi).length, wishList: w.people.filter((p) => p.wi).map((p) => `${p.name}: ${wishWords(w, p)}`),
    wishesTrue: (w.amb && w.amb.k) || 0, wishesFailed: (w.amb && w.amb.f) || 0,
    quarrelFights: (w.quarrel && w.quarrel.f) || 0, quarrelsMended: (w.quarrel && w.quarrel.m) || 0, peaceCup: !!(w.quarrel && w.quarrel.cup != null),
    bruised: w.quarrel ? w.people.filter((p) => quarrelBruised(w, p)).length : 0,
    tempers: (() => { const n = { h: 0, c: 0, b: 0, t: 0 }; for (const p of w.people) if (p.tm) n[p.tm]++; return n; })(),
    temperShifts: (w.temper && w.temper.n) || 0, temperChanged: w.people.filter((p) => p.tw).length,
    hotFeuds: (w.quarrel && w.quarrel.ch) || 0, bowlsPushed: (w.quarrel && w.quarrel.cr) || 0, coolBowl: !!(w.quarrel && w.quarrel.cl != null),
    quarrelHot: (() => { const C = quarrelOf(w); if (!C) return null; const a = aliveId(w, C.ai), b = aliveId(w, C.bi); return [a, b].filter((p) => p && p.tm === 'h').map((p) => p.name); })(),
    lovers: loveKnown(w), loversOut: !!(loveNight(w) && loveNight(w).on === c.day && c.hour >= LOVE_FROM),
    ranAway: (w.quarrel && w.quarrel.ran) || 0, cameBack: (w.quarrel && w.quarrel.back) || 0, awayNow: (w.quarrel && w.quarrel.el) ? `${w.quarrel.el.f.nm} and ${w.quarrel.el.m.nm}` : null,
    sick: w.people.filter((p) => p.sick && p.eg !== 1).length, lodged: w.lodge ? w.people.filter((p) => p.lh != null && !p.dead).length : 0, burning: w.people.filter((p) => p.sick && p.eg === 1).length,
    fires: (w.ergot && w.ergot.k) || 0, fireLost: (w.ergot && w.ergot.lost) || 0, fireHad: (w.ergot && w.ergot.all) || 0,
    spurred: w.ergot ? Math.round(w.ergot.t) : 0, spurKnown: !!(w.ergot && w.ergot.pk), spurBy: (w.ergot && w.ergot.pn) || null, spurHeap: w.ergot ? Math.round(w.ergot.p || 0) : 0,
    spurPicked: w.ergot ? Math.round(w.ergot.pg || 0) : 0, spurPickedYear: w.ergot ? Math.round(w.ergot.py || 0) : 0, spurBurnt: w.ergot ? Math.round(w.ergot.pw || 0) : 0, spurMissed: w.ergot ? Math.round(w.ergot.ps || 0) : 0, spurPicking: spurPickers(w),spurFields: w.fields.filter((f) => ergotShare(f) > 0 && (f.stage === 'planted' || f.stage === 'ripe')).length, fevers: (w.fever && w.fever.k) || 0, feverLost: (w.fever && w.fever.lost) || 0,
    paths: w.paths || 0,
    graves: (w.yard && w.yard.n) || 0, lying: (w.graves || []).length,
    herbs: w.heal ? w.heal.s : 0, healer: (w.heal && w.heal.id != null && w.heal.nm) || null, tended: (w.heal && w.heal.n) || 0,
    midwife: !!(w.heal && w.heal.mw), mwHands: midwifeOf(w), mwBirths: (w.heal && w.heal.mw && w.heal.mw.n) || 0, mwVisits: (w.heal && w.heal.mw && w.heal.mw.v) || 0, mwLost: (w.heal && w.heal.mw && w.heal.mw.l) || 0,
    newborns: w.heal && w.heal.mw ? w.people.filter((p) => newborn(w, p)).map((p) => p.name) : [],
    cbHard: w.cb ? w.cb.n : 0, cbLost: w.cb ? w.cb.d : 0, cbAbed: w.people.filter((p) => childbedNow(w, p)).map((p) => p.name),
    nursed: w.people.filter((p) => p.nk != null).map((p) => ({ nm: p.name, by: p.nk >= 0 ? (aliveId(w, p.nk) || {}).name || null : p.nk === CB_GOAT ? 'goat' : 'pap' })),
    rats: w.rats ? w.rats.n : 0, ratsAte: w.rats ? Math.round(w.rats.y) : 0, ratsCame: !!w.rats,
    goats: w.goats ? w.goats.herd.length : 0, goatsCame: !!w.goats, ...(() => { const g = w.goats ? goatGraze(w) : null; return { goatCap: g ? g.cap : 0, goatClover: g ? g.lea : 0 }; })(), goatsSpared: w.lea && w.lea.gc ? w.lea.gc : 0, goatsLost: w.goats ? w.goats.lost : 0, penRaids: w.goats ? w.goats.pr || 0 : 0, penTaken: w.goats ? w.goats.pk || 0 : 0, penYear: w.goats ? w.goats.yp || 0 : 0,
    horn: (hornOn(w) && (aliveId(w, w.horn.hid) || {}).name) || null, hornFound: w.horn ? w.horn.f : 0,
    lost: (w.lost && w.lost.cur && (aliveId(w, w.lost.cur.id) || {}).name) || null, lostEver: w.lost ? w.lost.n : 0,
    isleVisits: w.isle ? w.isle.n : 0, isleWed: w.isle ? w.isle.wed : 0, wordWed: w.land ? w.land.wd || 0 : 0,
    wordFor: (() => { const id = wordFor(w), p = id != null && w.people.find((o) => o.id === id); return p ? p.name : null; })(), isleGone: w.isle ? w.isle.gone : 0,
    guests: w.isle && w.isle.boat ? w.isle.boat.gs.filter((g) => !g.isl).length : 0,
    dogs: w.dogs ? w.dogs.d.length : 0, dogsCame: !!w.dogs, dogsTurned: w.dogs ? w.dogs.k : 0, dogsFound: w.dogs ? w.dogs.f : 0, dogsRats: w.dogs ? w.dogs.r : 0,
    tales: (w.tale && w.tale.n) || 0, teller: (taleNow(w, c) && (aliveId(w, w.tale.id) || {}).name) || null,
    raids: w.raid ? w.raid.n : 0, raidGrain: w.raid ? w.raid.g : 0, raidsDriven: w.raid ? w.raid.d : 0, raidLean: !!(w.raid && w.raid.lean === c.year),
    watch: !!w.watch, watcher: (watchOn(w) && (aliveId(w, w.watch.hid) || {}).name) || null, watchNights: w.watch ? w.watch.n : 0, watchTurned: w.watch ? w.watch.s : 0,
    moon: moonName(c.day), moonLight: moonLight(c.day), moonLore: !!w.moon, moonRested: w.moon ? w.moon.s : 0,
    damp: !!w.damp, dampNow: dampWet(w) && w.wx.n >= DAMP_SPELL && w.food - sealed(w) >= DAMP_TELL, rotYear: w.damp ? Math.round(w.damp.y) : 0,
    ration: w.ration && w.ration.s < 1 ? w.ration.s : 1, rationDays: w.ration ? w.ration.d : 0, rationEver: w.ration ? w.ration.n : 0,
    rotLast: w.damp ? w.damp.ly : 0, keptDry: w.damp ? Math.round(w.damp.ys) : 0, keptDryLast: w.damp ? w.damp.lys : 0,
    gifts: (w.raid && w.raid.peace) || 0, giftGrain: (w.raid && w.raid.pg) || 0, gifted: !!(w.raid && w.raid.gift === c.year),
    incomers: w.inc ? w.inc.p : 0, incHouses: w.inc ? w.inc.n : 0, incBoat: w.inc && w.inc.cur ? w.inc.cur.st : null, incDue: !!(w.inc && w.inc.on != null),
    raiders: w.raid && w.raid.cur ? w.raid.cur.st : null, feud: !!(w.isle && w.isle.feud >= c.year),
    isleFo: w.isle && w.isle.fo ? (({ q, p, g, m, sh, lean, pf, run }) => ({ q, p, g, m, shut: sh >= c.year ? sh + 1 : 0, lean: lean === c.year, peace: pf === c.year, run }))(w.isle.fo) : null,
    crafts: craftsNow(w), jobs: jobsNow(w), thatching: w.people.filter((p) => p.task && p.task.k === 'thatch' && p.x === p.px && p.y === p.py).length, learning: w.people.filter((p) => p.task && p.task.k === 'learn').length,
    jars: w.pot ? w.pot.j : 0, jarsWet: w.pot ? w.pot.wet : 0, jarsSealed: Math.round(sealed(w)), potter: (w.pot && w.pot.id != null && w.pot.nm) || null, firings: w.pot ? w.pot.f : 0,
    snowmen: w.snow ? w.snow.men.filter((m) => m.s >= 3).length : 0, snowmenEver: w.snow ? w.snow.n : 0,
    blaze: blazeOn(w), blazeAlight: blazeOn(w) ? w.blaze.cur.b.length : 0, blazeFires: w.blaze ? w.blaze.n : 0, blazeBurnt: w.blaze ? w.blaze.burnt : 0,
    ashKnown: !!(w.blaze && w.blaze.ak), ashBy: w.blaze ? w.blaze.ak : null, ashFields: w.fields.filter((f) => f.sl > 100).length,
    ashBroken: w.blaze ? w.blaze.af || 0 : 0, ashGrain: w.blaze ? Math.round(w.blaze.ag || 0) : 0, ashGrainYear: w.blaze ? Math.round(w.blaze.ay || 0) : 0,
    blazeFighting: blazeOn(w) ? w.people.filter((p) => p.task && p.task.k === 'blaze').length : 0,
    canoe: !!w.canoe, canoeOk: !!(w.canoe && w.canoe.ok), canoeDug: w.canoe && !w.canoe.ok && w.canoe.wk >= 0 ? Math.round((w.canoe.wk / CANOE_WORK) * 100) : null,
    canoeOut: (w.canoe && w.canoe.at != null && (aliveId(w, w.canoe.at) || {}).name) || null, canoeTrips: w.canoe ? w.canoe.t : 0,
    canoeFar: !!(w.canoe && w.canoe.at != null && ((aliveId(w, w.canoe.at) || {}).task || {}).far), farLeft: w.canoe && w.canoe.fn != null ? Math.round(w.canoe.fd) : null, farFish: w.canoe ? w.canoe.ff || 0 : 0, farYear: w.canoe ? w.canoe.fy || 0 : 0, farTrips: w.canoe ? w.canoe.ft || 0 : 0, farFirst: (w.canoe && w.canoe.fn) || null, farRest: w.canoe && w.canoe.fr >= 0 ? Math.max(0, Math.floor((w.t - w.canoe.fr) / TICKS_PER_DAY)) : null, farRests: (w.canoe && w.canoe.rn) || 0,
    canoeFish: w.canoe ? w.canoe.f : 0, canoeYear: w.canoe ? w.canoe.y : 0, canoeDeep: w.canoe ? w.canoe.d : 0, canoeLost: w.canoe ? w.canoe.lost : 0,
    squall: (w.squall && w.squall.cur && w.squall.cur.nm) || null, squallSwim: !!(w.squall && w.squall.cur && w.squall.cur.sw),
    squallWatch: w.squall && w.squall.cur ? w.people.filter((p) => !p.dead && p.task && p.task.k === 'shore').length : 0,
    squalls: w.squall ? w.squall.n : 0, squallYear: w.squall ? w.squall.y : 0, squallIn: w.squall ? w.squall.h : 0,
    squallSwam: w.squall ? w.squall.s : 0, squallDrowned: w.squall ? w.squall.d : 0, squallBoats: w.squall ? w.squall.b : 0,
    squallLast: (w.squall && w.squall.last) || null,
    copse: !!w.copse, copseStools: w.copse ? w.copse.s.length : 0, copseReady: w.copse ? w.copse.s.filter((i) => w.wood[i] >= 6).length : 0,
    copseYear: w.copse ? Math.round(w.copse.y) : 0, copseCut: w.copse ? w.copse.n : 0, copseCap: w.copse ? copseCap(w) : 0,
    whales: w.whale ? w.whale.n : 0, whaleMeat: w.whale ? w.whale.g : 0, whaleLeft: w.whale && w.whale.cur ? w.whale.cur.m : null,
    whaleCutting: w.whale && w.whale.cur ? w.people.filter((p) => p.task && p.task.k === 'whale').length : 0,
    wrecks: w.wreck ? w.wreck.n : 0, wreckSaved: w.wreck ? w.wreck.s : 0, wreckDrowned: w.wreck ? w.wreck.dr : 0,
    wreckNow: w.wreck && w.wreck.cur ? w.wreck.cur.st : null, wreckWho: w.wreck && w.wreck.cur ? (w.wreck.cur.st === 'carry' || w.wreck.cur.k === 'saved' ? w.wreck.cur.nm : null) : null,
    wreckLast: (w.wreck && w.wreck.last) || null,
    swaps: swapsNow(w),
    frosts: w.frost ? w.frost.n : 0, frostKilled: w.frost ? w.frost.k : 0, frostYear: w.frost ? w.frost.y : 0,
    frostBlack: w.fields.filter((f) => f.fr != null).length,
    surges: w.surge ? w.surge.n : 0, saltNow: w.surge && w.surge.s ? w.fields.filter((f) => f.sa != null).length : 0,
    saltEver: w.surge ? w.surge.k : 0, saltYear: w.surge ? w.surge.y : 0, surgeWood: w.surge ? w.surge.g : 0,
    surgeBoats: w.surge ? w.surge.b : 0, surgeNow: surgeWet(w),
    climbs: w.climb ? w.climb.n : 0, climbing: w.people.filter((p) => p.task && p.task.k === 'climb' && p.x === p.px && p.y === p.py).length,
    climbFalls: w.climb ? w.climb.f : 0, climbBroken: w.climb ? w.climb.b : 0, climbLost: w.climb ? w.climb.d : 0,
    climbYear: w.climb && w.climb.y === clock(w.t).year ? w.climb.yf : 0,
    climbLast: w.climb && w.climb.ln ? { nm: w.climb.ln, k: w.climb.lk, t: w.climb.lt } : null,
    wading: !!w.wade, waders: w.wade ? w.people.filter((p) => p.task && p.task.k === 'wade').length : 0,
    cockles: w.wade ? w.wade.g : 0, cocklesYear: w.wade ? w.wade.y : 0, cockleBed: w.wade ? w.wade.c : 0, wadeScares: w.wade ? w.wade.s : 0,
    smudge: !!w.smudge, smudgeFires: w.smudge ? w.smudge.on.length : 0, smudgeNights: w.smudge ? w.smudge.n : 0,
    smudgeWasted: w.smudge ? w.smudge.wz || 0 : 0, frostLore: !!(w.lore && w.lore.zl != null), frostSpared: w.lore ? w.lore.zs || 0 : 0,
    frostRight: w.lore ? w.lore.zh || 0 : 0, frostWrong: w.lore ? w.lore.zw || 0 : 0,
    coldBreaks: !!(w.lore && w.lore.zt === c.day + 1 && c.hour >= LORE_READ),
    smudgeSaved: w.smudge ? w.smudge.s : 0, smudgeYear: w.smudge ? w.smudge.y : 0,
    rusts: w.rust ? w.rust.n : 0, rustOn: !!(w.rust && w.rust.cur), rusted: w.fields.filter((f) => f.ru != null && f.rg == null && growing(f)).length,
    rustEver: w.rust ? w.rust.k : 0, rustYear: w.rust ? w.rust.y : 0, rustGrain: w.rust ? w.rust.g : 0,
    rogue: !!w.rogue, rogueEver: w.rogue ? w.rogue.n : 0, rogueStopped: w.rogue ? w.rogue.k : 0,
    rogued: w.fields.filter((f) => f.rg != null && growing(f)).length,
    rogueing: w.rogue && w.rust && w.rust.cur ? w.people.filter((p) => p.task && p.task.k === 'rogue').length : 0,
    bees: !!w.bees, hives: beesAlive(w), hiveLogs: w.bees ? w.bees.h.length : 0, honey: w.bees ? w.bees.hy : 0, honeyYear: w.bees ? w.bees.y : 0,
    honeyEver: w.bees ? w.bees.g : 0, swarms: w.bees ? w.bees.sw : 0, swarmsLost: w.bees ? w.bees.sl : 0, hivesDied: w.bees ? w.bees.d : 0,
    meads: w.bees ? w.bees.m : 0, honeyWounds: w.bees ? w.bees.mw : 0, honeyTaking: w.bees ? w.people.filter((p) => p.task && p.task.k === 'honey').length : 0,
    lone: (w.lone && w.lone.cur && w.lone.cur.nm) || null, loneCame: w.lone ? w.lone.n : 0, loneGoats: (w.lone && w.lone.cur && w.lone.cur.g) || 0,
    loneBit: (w.lone && w.lone.cur && w.lone.cur.b) || 0, loneHunts: (w.lone && w.lone.cur && w.lone.cur.h) || 0,
    loneKilled: w.lone ? w.lone.dead : 0, loneLast: (w.lone && w.lone.last) || null,
    bear: w.bear && w.bear.cur ? w.bear.cur.nm : null, bearRaid: (w.bear && w.bear.cur && (w.beasts.find((b) => b.id === w.bear.cur.id) || {}).raid) || null,
    bearVisits: w.bear ? w.bear.n : 0, bearNights: w.bear ? w.bear.r : 0, bearYear: w.bear ? w.bear.yr || 0 : 0, bearComb: w.bear ? w.bear.hc : 0,
    bearCheese: w.bear ? w.bear.cc : 0, bearSplit: w.bear ? w.bear.k : 0, bearDriven: w.bear ? w.bear.dv : 0, bearSwipes: w.bear ? w.bear.m : 0,
    bearPit: !w.bear ? null : w.bear.pit ? ['digging', 'open', 'covered', 'bear in it'][w.bear.pit.s] : w.bear.pd ? 'planned' : null,
    pitDug: w.bear && w.bear.pit && !w.bear.pit.s ? Math.round(w.bear.pit.d / PIT_DIG * 100) : 0,
    pitDigging: w.bear && w.bear.pit && !w.bear.pit.s ? w.people.filter((p) => !p.dead && p.task && p.task.k === 'pit').length : 0,
    pitRound: w.bear && w.bear.pit ? w.bear.pit.sk : 0, pitChildren: w.bear && w.bear.pit ? w.bear.pit.ch : 0,
    bearsTaken: (w.bear && w.bear.kl) || 0, bearSkin: (w.bear && w.bear.skin) || null,
    cloaks: w.people.filter((p) => !p.dead && p.cl).map((p) => `${p.name} (${p.cl.nm})`), cloaksMade: w.cloak ? w.cloak.n : 0,
    rainbows: w.bow ? w.bow.n : 0, rainbowYear: w.bow ? w.bow.y : 0, rainbow: bowOn(w, c), rainbowReached: w.bow ? w.bow.k : 0,
    rainbowChasers: bowOn(w, c) ? w.people.filter((p) => p.task && p.task.k === 'bow').length : 0,
    lore: !!w.lore, skyReader: w.lore ? w.lore.rd : null, skySkill: w.lore ? Math.floor(skillOf(aliveId(w, w.lore.ri), 'sky')) : 0,
    skyAp: w.lore && w.lore.ap != null ? ((aliveId(w, w.lore.ap) || {}).name || null) : null, skyApSkill: w.lore && w.lore.ap != null ? Math.floor(skillOf(aliveId(w, w.lore.ap), 'sky')) : 0,
    skyReaders: w.lore ? w.lore.rk : 0, stormCalled: !!(w.lore && w.lore.on === c.day + 1 && c.hour >= LORE_READ),
    loreCalls: w.lore ? w.lore.n : 0, loreRight: w.lore ? w.lore.h : 0, loreMissed: w.lore ? w.lore.m : 0, loreFalse: w.lore ? w.lore.f : 0,
    loreHeld: w.lore ? w.lore.s : 0, loreHeldYear: w.lore ? w.lore.y : 0, loreReaped: w.lore ? w.lore.g : 0,
    fogLore: !!(w.lore && w.lore.fl != null), fogCalled: !!(w.lore && w.lore.fl != null && w.lore.fg === c.day + 1 && c.hour >= LORE_READ), fogKept: fogKept(w),
    fogCalls: w.lore ? w.lore.fn || 0 : 0, fogRight: w.lore ? w.lore.fh || 0 : 0, fogMissed: w.lore ? w.lore.fm || 0 : 0, fogFalse: w.lore ? w.lore.ff || 0 : 0,
    fogPenned: w.lore ? w.lore.fk || 0 : 0, fogStayed: w.lore ? w.lore.fc || 0 : 0,
    roofsTied: w.buildings.filter((b) => b.tie).length, roping: w.people.filter((p) => p.task && (p.task.k === 'tie' || p.task.eve)).length,
    muck: !!w.muck, muckHeap: w.muck ? Math.floor(w.muck.h / MUCK_FIELD) : 0, mucked: w.fields.filter((f) => f.mk).length,
    muckYear: w.muck ? w.muck.y : 0, muckEver: w.muck ? w.muck.n : 0, muckGrain: w.muck ? w.muck.g : 0, muckGrainYear: w.muck ? w.muck.yg : 0,
    mucking: w.muck ? w.people.filter((p) => p.task && p.task.k === 'muck').length : 0,
    hay: !!w.hay, hayStack: w.hay ? Math.floor(w.hay.h) : 0, hayWant: hayWant(w), hayYear: w.hay ? w.hay.y : 0, hayFed: w.hay ? w.hay.f : 0,
    hayGrain: w.hay ? Math.round(w.hay.g) : 0, hayOut: !!(w.hay && w.hay.e >= 0), haySwath: w.hay ? w.hay.w.length : 0, hayHeat: hayHeating(w), hayFire: hayFire(w), hayFires: w.hay ? w.hay.fn : 0, hayBurnt: w.hay ? Math.round(w.hay.fb) : 0, haySoaked: w.hay ? Math.round(w.hay.ws) : 0, haying: w.hay ? w.people.filter((p) => p.task && p.task.k === 'hay').length : 0, hayTurning: w.hay ? hayTurners(w) : 0, hayTurned: w.hay ? w.hay.ty : 0, hayTurnedEver: w.hay ? w.hay.tn : 0, haySalted: !!(w.hay && w.hay.sw > 0 && w.hay.wt > 0), haySaltEver: w.hay ? Math.round(w.hay.sb * 10) / 10 : 0, haySaltCooled: w.hay ? w.hay.sc : 0, hayAfterKnown: !!(w.hay && w.hay.af), hayAfter: w.hay ? w.hay.ay : 0, hayAfterEver: w.hay ? w.hay.an : 0,
    wrack: !!(w.muck && w.muck.wr), wrackOn: w.muck && w.muck.wr ? Math.floor(w.muck.wr.a) : 0, wrackEver: w.muck && w.muck.wr ? w.muck.wr.n : 0,
    wrackYear: w.muck && w.muck.wr ? w.muck.wr.y : 0, wracking: w.muck && w.muck.wr ? w.people.filter((p) => p.task && p.task.k === 'wrack').length : 0,
    weeded: w.fields.filter((f) => f.wk).length,
    soil: w.fields.length ? Math.round(w.fields.reduce((n, f) => n + soilOf(f), 0) / w.fields.length) : 100,
    soilTired: w.fields.filter((f) => soilOf(f) < SOIL_TIRED).length,
    pigs: !!w.pigs, pigSows: w.pigs ? w.pigs.s.length : 0, pigYoung: w.pigs ? w.pigs.y : 0, pigFat: w.pigs ? Math.round(w.pigs.f) : 0,
    pigFed: w.pigs ? Math.round(w.pigs.fd * 100) : 0, pigPork: w.pigs ? Math.round(w.pigs.m) : 0, pigPorkYear: w.pigs ? Math.round(w.pigs.ym) : 0,
    pigSwill: w.pigs ? Math.round(w.pigs.ye) : 0, pigRooted: w.pigs ? w.pigs.yr : 0, pigOut: !!(w.pigs && w.pigs.o), pigKills: w.pigs ? w.pigs.k : 0,
    pigWild: w.pigs ? (w.pigs.w || 0) + (w.pigs.ws || 0) : 0, pigWildSows: w.pigs ? w.pigs.ws || 0 : 0, pigServed: !!(w.pigs && w.pigs.sv),
    pigBoarNow: !!(w.pigs && w.pigs.bn > w.t), pigBoarVisits: w.pigs ? w.pigs.bv || 0 : 0, pigBoarDriven: w.pigs ? w.pigs.bd || 0 : 0,
    pigSowsLost: w.pigs ? w.pigs.bl || 0 : 0, pigGored: w.pigs ? w.pigs.bh || 0 : 0, pigBoarSpeared: w.pigs ? w.pigs.bk || 0 : 0, pigWildOut: w.pigs ? w.pigs.wo || 0 : 0,
    pigKillIn: w.pigs ? (PIG_KILL_DOY - clock(w.t).doy + DAYS_PER_YEAR) % DAYS_PER_YEAR : 0,
    lea: !!w.lea, leaNow: w.fields.filter((f) => f.rs != null).length, leaEver: w.lea ? w.lea.n : 0, leaBack: w.lea ? Math.round(w.lea.g) : 0,
    leaGrazing: !!(w.goats && w.goats.at && w.goats.at.l && w.goats.herd.some((g) => g.out && g.tx === w.goats.at.x && g.ty === w.goats.at.y)),
    leaGrazed: w.lea && w.lea.gf != null ? Math.round(w.lea.gz / (GOAT_HOME - GOAT_OUT)) : 0, leaGrazedYear: w.lea && w.lea.gf != null ? Math.round(w.lea.gy / (GOAT_HOME - GOAT_OUT)) : 0,
    leaDung: w.lea && w.lea.gd ? Math.round(w.lea.gd) : 0, leaMilk: w.lea && w.lea.gk ? Math.round(w.lea.gk) : 0,
    lame: w.goats ? w.goats.herd.filter((g) => g.lm != null).length : 0, rots: w.rot ? w.rot.n : 0, rotLame: w.rot ? w.rot.k : 0, rotDied: w.rot ? w.rot.d : 0,
    paring: !!w.pare, pared: w.pare ? w.pare.n : 0, paredYear: w.pare ? w.pare.y : 0, rotHeld: w.pare ? w.pare.s : 0,
    folded: w.goats ? w.goats.herd.filter((g) => g.lm != null && g.pf != null).length : 0,
    paringNow: w.pare ? w.people.filter((p) => p.task && p.task.k === 'pare').length : 0,
    cheese: !!w.cheese, cheeseRack: w.cheese ? w.cheese.c : 0, cheesePail: w.cheese ? Math.floor(w.cheese.p) : 0, cheeseMade: w.cheese ? w.cheese.n : 0,
    cheeseYear: w.cheese ? w.cheese.y : 0, cheeseEaten: w.cheese ? w.cheese.e : 0, cheeseDays: w.cheese ? w.cheese.d : 0, cheeseFed: cheeseFed(w),
    cheeseMaking: w.cheese ? w.people.filter((p) => p.task && p.task.k === 'cheese').length : 0,
    loom: !!w.loom, weaver: w.loom ? w.loom.nm : null, weaverAlive: !!(w.loom && aliveId(w, w.loom.id)), blankets: w.loom ? w.loom.b : 0, blanketCover: loomCover(w),
    hair: w.loom ? Math.round(w.loom.h) : 0, yarn: w.loom ? Math.floor(w.loom.y) : 0, onLoom: w.loom ? w.loom.wv : 0, woven: w.loom ? w.loom.n : 0, wovenYear: w.loom ? w.loom.yb : 0,
    weaving: w.loom ? w.people.filter((p) => p.task && p.task.k === 'weave').length : 0,
    ale: !!w.ale, brewer: w.ale ? w.ale.nm : null, brewerAlive: !!(w.ale && aliveId(w, w.ale.id)), aleJugs: w.ale ? Math.floor(w.ale.a) : 0, aleCap: w.ale ? aleCap(w) : 0,
    aleVat: brewing(w), brews: w.ale ? w.ale.n : 0, aleGrain: w.ale ? w.ale.g : 0, aleGrainYear: w.ale ? w.ale.yg : 0, aleDrunk: w.ale ? w.ale.d : 0,
    aleSour: w.ale ? Math.round(w.ale.s) : 0, aleWater: w.ale ? w.ale.wa : 0, harvestHomes: w.ale ? w.ale.hh : 0, harvestHomeNow: !!(w.ale && aleNight(w, clock(w.t))),
    brewingNow: w.ale ? w.people.filter((p) => p.task && p.task.k === 'brew').length : 0,
    well: !!w.well, wellRings: wellDeep(w), wellDug: w.well ? Math.round((w.well.h / wellWork(w.well.d)) * 100) : 0,
    wellCaves: w.well ? w.well.c : 0, wellHit: w.well ? w.well.hit : 0, wellBy: w.well ? w.well.nm : null,
    wellDigging: w.well ? w.people.filter((p) => p.task && p.task.k === 'well').length : 0,
    crows: !!w.crow, crowFlock: w.crow ? w.crow.b : 0, crowDown: crowsDown(w), crowLandings: w.crow ? w.crow.n : 0,
    crowYear: w.crow ? Math.round(w.crow.y) : 0, crowEver: w.crow ? Math.round(w.crow.g) : 0, crowStripped: w.crow ? w.crow.st : 0,
    scaring: !!(w.crow && w.crow.sc), scared: w.crow ? w.crow.s : 0, scaredYear: w.crow ? w.crow.ys : 0,
    scarers: w.crow && w.crow.cur ? w.people.filter((p) => !p.dead && p.task && p.task.k === 'scare').length : 0,
    scarecrows: w.crow && w.crow.m ? w.crow.m.length : 0, scareFound: w.crow && w.crow.m ? w.crow.m.filter((o) => o.d <= 0).length : 0,
    scareTurned: w.crow ? w.crow.mt || 0 : 0, scareYear: w.crow ? w.crow.my || 0 : 0, scareMoved: w.crow ? w.crow.mv || 0 : 0,
    scareMaking: w.crow && w.crow.m ? w.people.filter((p) => !p.dead && p.task && p.task.k === 'crowman').length : 0,
    spring: !!w.spring, springLevel: w.spring ? Math.round((w.spring.l / SPRING_FULL) * 100) : 0, springDry: springDry(w),
    springNeed: w.spring ? w.spring.nd : 0, springCarried: w.spring ? w.spring.c : 0, springThirst: thirst(w),
    springDays: w.spring ? w.spring.k : 0, springFailed: w.spring ? w.spring.f : 0, springDryYear: w.spring ? w.spring.yd : 0,
    springThirstYear: w.spring ? w.spring.yt : 0, springThirstEver: w.spring ? w.spring.th : 0, springDied: w.spring ? w.spring.d : 0,
    springLoads: w.spring ? w.spring.n : 0, springCarrying: w.spring && w.spring.dry ? w.people.filter((p) => p.task && p.task.k === 'water').length : 0,
    seals: w.seal ? w.seal.n : 0, sealsCame: !!w.seal, sealPups: w.seal ? w.seal.p : 0, sealFish: w.seal ? w.seal.e : 0, sealFishYear: w.seal ? w.seal.ye : 0,
    sealing: !!(w.seal && w.seal.h != null), sealsTaken: w.seal ? w.seal.k : 0, sealsYear: w.seal ? w.seal.yk : 0, sealSkins: w.seal ? w.seal.s : 0,
    sealBites: w.seal ? w.seal.b : 0, sealFloat: !!(w.seal && w.seal.fl != null), floatSaves: w.seal ? w.seal.fs : 0,
    sealer: (w.seal && (w.people.find((p) => !p.dead && p.task && p.task.k === 'seal') || {}).name) || null,
    stones: !!w.stones, stonesUp: w.stones ? w.stones.s.length : 0, stoneHaul: w.stones && w.stones.cur ? w.stones.cur.nm : null,
    stoneHauling: stoneOn(w, c) ? w.people.filter((p) => !p.dead && p.task && p.task.k === 'stone').length : 0, stoneFeet: w.stones ? w.stones.hurt : 0,
    vigil: !!w.vigil, vigilSat: w.vigil ? w.vigil.n : 0, vigilRan: w.vigil ? w.vigil.r : 0, vigilNights: w.vigil ? w.vigil.k : 0,
    vigilNow: vigilFire(w, c) ? vigilNames(w, w.vigil.cur.on.map((o) => o.id)) : null,
    vigilShy: w.people.filter((p) => vigilShy(p)).map((p) => p.name),
    thorn: !!w.thorn, thornFull: w.thorn ? Math.round(thornShare(w) * 100) : 0, thornTurned: w.thorn ? w.thorn.k : 0, thornYear: w.thorn ? w.thorn.y : 0,
    thornLoads: w.thorn ? w.thorn.n : 0, thornCutting: w.thorn ? w.people.filter((p) => !p.dead && p.task && p.task.k === 'thorn').length : 0,
    land: w.land ? landSummary(w) : null,
    market: w.mkt ? mktSummary(w) : null,
    street: w.street ? streetSummary(w) : null,
    goatMilk: w.goats ? Math.round(w.goats.ym) : 0, herder: (w.goats && w.goats.hid != null && (w.people.find((p) => p.id === w.goats.hid) || {}).name) || null,
    herdDog: (w.goats && w.goats.dg != null && w.dogs && (w.dogs.d.find((d) => d.id === w.goats.dg) || {}).nm) || null, dogHerdYear: w.goats ? w.goats.yd || 0 : 0,
  };
}

// Keys are hashed in sorted order: a world reloaded from JSON holds the same values as the one that ran on,
// but a key that was cleared to undefined and set again may sit in a different place in the object.
const sortedKeys = (k, v) => {
  if (!v || typeof v !== 'object' || Array.isArray(v) || ArrayBuffer.isView(v)) return v;
  const o = {};
  for (const key of Object.keys(v).sort()) o[key] = v[key];
  return o;
};
export function fingerprint(w) {
  const s = JSON.stringify(w, sortedKeys);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}
