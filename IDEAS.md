# Ideas backlog

## Owner requests (do these next, one per visit)


Loose, unordered. Take whatever the island needs most; add new ideas at the bottom.

- Fishing: shore tiles, boats later; steady food that doesn't depend on harvest.
- Granaries / pottery: lower spoilage of stored grain.
- Better crops (crop rotation, irrigation from the coast): higher field yield, fewer dry-year losses.
- Forestry: replanting so the woods don't vanish as the village grows.
- Stone and quarries: stone houses that hold more people and last.
- Paths and roads drawn between houses, fields and the hearth (faster walking).
- Sickness and herbal medicine: outbreaks that sweep through crowded houses.
- Festivals at midsummer: everyone gathers at the fire, couples pair up.
- Boats and a second settlement on the far shore.
- Elders tell stories: richer chronicle entries, named generations, family trees.
- Visual: weather (rain, snowfall particles), smoke from chimneys in winter, birds, waves.
- UI: click a villager to follow them; family tree view; timelapse of the past year.
- Performance: spatial indexes so 1000+ villagers stay fast.
- Boats: fishing is done (shore only). Dugout canoes could fish deeper water, raise the fish cap, and later
  carry settlers to nearby isles.
- Smoking/drying fish: preserved catch for winter; fish spoils faster than grain once spoilage matters.
- Food is far above need in long runs (stores reach 1-2 years of supply). Spoilage, feasts or trade
  could give the surplus a purpose; births could depend on diet variety (grain + fish + wild food).
- Grass vanishes: forest reclaims nearly all open land by year 25, so every new field is cleared woodland.
  Grazing animals or coppicing could keep meadows open.
- Granaries are done. Field sprawl is now the big long-run problem: needFields keeps ~2 fields per person
  and they eat the woods. On seed 20261114 forest fell to ~210 tiles by Y85, timber hit 0, winters went
  cold and pop dropped 334 -> 281. Crop rotation / manuring (more yield per field, fewer fields) or
  forestry (replanting, coppice) would fix it; also stop building houses when the woodpile can't heat them.
- Granary discovery triggers in year 1 on new worlds (open heap >= 1000). Could tie it to a first
  visible loss instead (a "rats in the grain" event) so it feels earned.
- Weather is done (w.wx: k, n days, f fields flattened, r roofs, d deaths). Answers it invites:
  weather lore (elders read the sky: harvest ripe fields before a storm, stack wood before a frost),
  stone or thatch-pegged roofs that resist storms, irrigation ditches against heatwaves, a storm cellar.
- Storms could wreck fishers caught on the shore, or wash up driftwood / a castaway boat.
- Snow could slow walking and pile up on the map (white tiles that melt in spring); rainbows after rain.
- Spring cold snaps can run 15-20 days; a late frost could kill young shoots outright for real drama.
- Yearly history now records `storms` (storm days) and `flattened` (fields); a weather row in the
  graph panel would show bad years at a glance.
- Creatures are done (w.beasts, w.fauna: den, lair, fear, att, kills, raids; p.hurt; f.root/f.lost;
  yearly `wolves` attacks and `raids` nights). Answers they invite:
  - Hunting: spears, a hunter role that tracks boars into the lair (meat, hides) and thins the wolf
    pack (remove a beast; herd regrows in spring at doy 45 if >= 2 remain).
  - Fences / hedges around fields next to the woods (f.root never set behind a fence).
  - Guard dogs (tamed wolf cubs?): a dog with a lone worker counts as a helper in bite().
  - A palisade or watch fire at the treeline: wolves' edge() picks tiles farther out.
  - Herbal medicine shortens WOUND_DAYS; a bad bite could fester.
  - Boars only raid spring/summer here because grain is harvested by ~day 100; a second (autumn) crop
    or orchards/nuts would give them autumn targets.
- Speed pass done (results identical, fingerprints match the old code for 100 years): seed 4242 went
  from 2773 to 631 ms/yr on average and ~1.5 s at 331 people. Lookup caches live in a WeakMap in
  sim.js (never saved); tiles must change through setTile() in the step path or the field-site cache
  goes stale. What's left at 300+: the per-person cost of act() itself, garbage from task objects and
  'f'+id / 't'+i key strings, and idle adults calling pickTask every 2 h (~110k calls/yr). Giving idle
  workers longer rests, or numeric reservation keys, would be the next step (behaviour changes slightly).
- Goats are done (w.goats: pen, herd[], hid herder, at grazing spot, lost/eaten/milk, ym/yf/yl yearly). Answers
  they invite: cheese (milk kept for winter instead of drunk at once), a guard dog with the herder, wool or goat-hair
  cloth, keeping the herd in on fog days once a goat is lost (weather lore), a second pen when the herd is capped,
  goats browsing coppice near the village. Wolves could also try the pen on hungry winter nights.
- The first herder is often an adult founder for a few years until a child turns 7; that adult does no other work.
- Late game the woods within 20 tiles of the hearth are cut out: on seed 4242 timber falls from ~3000
  to 0 in Y97-100 with 98 houses burning 0.3 a day each. Charcoal, coppicing near the village, or
  shared longhouses (fewer hearths) would answer it; so would letting woodcutters walk farther.
- Hunting is done (tech 'hunting', SIM_VERSION 6; w.hides, fauna.hunt/sb/sw, p.haul, task keys h0/h1,
  yearly `hunted`). Hunters pin both herds at the floor of 2 most of the year, yet boars still raid
  ~10-20 nights a year (two boars are enough). Answers it invites:
  - Fences / hedges (still open above): the only real fix for raids now that hunting is capped.
  - Tanning: hides only cut winter firewood (up to 30%) and wear out by 40% a year; a tannery could
    turn them into leather (clothing for the frail in cold snaps, boat skins, water bags).
  - Hunter as a lasting role: the same pairs keep going out; skill could grow with each kill.
  - Deer on the meadows would give a non-dangerous quarry and keep grass open (see grass vanishing).
  - If the wolf pack is held at 2 too long, a lone wolf could turn bold (attacks by day) as a twist.
- Fences are done (tech 'fencing', SIM_VERSION 7; f.fence, fauna.fences/held/turned/broke, task key g<fieldId>,
  yearly `fences` standing). Raid nights fall to ~3-4 a year. Answers it invites:
  - Hedges: plant a living hawthorn hedge that takes years to grow but never rots (slow, cheap, lasting).
  - Boars that are shut out of the grain could turn hungry and bold, or root up the gardens near the houses.
  - Pigs: once the fences stand, piglets caught at the lair could be penned and fattened (first livestock).
  - A fence/raids row in the graph panel would show the boar years at a glance.
  - Fences cost timber every year (~20% rot + storms); late-game timber shortages could leave fences unmended.
- Midsummer is done (tech 'midsummer', SIM_VERSION 8; w.fest: y last year held, on day, n count, k ring slots;
  task k 'fest' with ring index r). Festival pairing rarely fires because daily pairing already finds most
  matches; the live world has a lone castaway woman and no single men. Answers it invites:
  - A harvest festival in autumn (thanksgiving at the granary) or a midwinter fire that lifts spirits in cold snaps.
  - Games at the festival: a footrace or spear throw whose winner is named in the chronicle (seeds a hunter/hero role).
  - Visitors: a boat from another isle that comes for the midsummer fire, bringing a bride/groom or trade goods.
  - A thin year (no feast, small fire) could lower births the next year; a lavish one could raise them.
  - Festival memory: elders recall "the year of the great storm midsummer" in later entries.
- Follow card is done (render.js only: follow/track/cam, known id->name cache, card #who). Answers it invites:
  - Dead parents loaded from the save show no name (dead people are dropped from w.people). A small
    w.ancestry ring {id, name, mother, father, died} in the sim would give real family trees and
    "granddaughter of the first settler" lines; needs a SIM_VERSION bump.
  - Per-person memory: count of fish caught, boars taken, houses built, so the card can say
    "the best hunter on Hais" and the chronicle can name heroes.
  - Mood or hunger on the card once the sim tracks it per person.
  - A shareable link (#follow=Name) so people can watch the same islander across visits.
- Fever is done (SIM_VERSION 9; w.fever {k outbreaks, n/d this outbreak, all cases, lost deaths, who}, p.sick until-tick,
  p.imm until-tick, yearly `sick`). Constants FEVER_* in sim.js. ~60-90 outbreaks per 100 years, most 1-10 cases, a big one
  (50-100 cases) every decade or two late game; ~3.5% of cases die, mostly under-3s and over-55s. Answers it invites:
  - Herbal medicine: a herb-woman/healer role who gathers willow bark and feverfew from the woods (wild stock), halving
    fever deaths and shortening WOUND_DAYS; learned after the first fever deaths.
  - Nursing: a healthy housemate staying home to tend the sick cuts the risk (costs a worker).
  - Isolation: a sick hut away from the houses, so spread is per hut, not per house (cuts FEVER_HOUSE).
  - Crowding matters: more houses (or stone longhouses) lower the outbreak odds; tie house building to it.
  - Mourning: the chronicle could name the dead of a bad fever year; a burial ground on the map.
  - A yearly `sick` row in the graph panel would show the fever years at a glance.
- Boats were considered and skipped for now: the shallows sit at 0-20 fish all year (every idle adult fishes),
  but food is already 10-20k in store, so more catch adds nothing. Boats become worth it once food is tight,
  or as transport (a second settlement, trade, visitors at midsummer).
- Footpaths are done (SIM_VERSION 10; w.wear[MAP*MAP] 0..60, PATH_AT 24, w.paths count, tech 'paths'; walk()/tread()
  in sim.js, drawPath() in render.js). Answers it invites:
  - Roads: lay stone or log corduroy on the busiest paths (needs stone/quarry); faster still, never grass over.
  - Paths through forest: woodcutters' tracks could wear forest edges into rides; wolves could follow paths at night.
  - Snow slows walking off-path (2 tiles/h) so winter tracks matter more; trodden snow already shows grey.
  - Bridges or stepping stones where a path meets a stream (no rivers yet; rivers would be a big terrain change).
  - Wayside things along old paths: a cairn where someone died, a shrine, a bench for elders.
  - Paths keep grass open but only along tracks; grass still vanishes elsewhere (see grass vanishing).
- Burying ground is done (SIM_VERSION 11; w.yard {x,y,n buried ever,sunk}, w.graves [{id,n,x sex,b,d,why,m,f,s slot}] max 50,
  p.mourn [day, slot]; task k 'mourn'; gravePos() exported). Note: footpaths were invisible in the browser until this visit
  because build.mjs did not export PATH_AT/WEAR_SEEN; it now exports every `export const/function` and fails if render.js
  uses a missing S.* name. Answers it invites:
  - Family trees: graves keep m/f ids, so the follow card could walk back generations ("granddaughter of Goulys").
  - Elders' stories: on the anniversary of a big fever or wolf death, an elder recalls the dead by name in the chronicle.
  - Visiting graves: widows/widowers walk to the grave now and then on quiet evenings; flowers at midsummer.
  - A cairn or marker where someone fell far from home (wolf kills, hunting deaths), drawn on the map.
  - A second, larger burying ground once the first fills (instead of reusing the oldest places), or a yew tree that grows over decades.
  - Grief: a widow(er) works less for a season, or a lost child makes parents wait longer for the next.
- Deer are done (SIM_VERSION 12; beasts k 'deer', fauna.mead/bed meadow and bedding spot, fauna.sd taken, fauna.dy [year, n],
  fauna.dw wolf kills; deer()/deerDay()/findMeadow() in sim.js; DEER_* constants). On test seeds the herd sits at 3-5 while
  grass is wide, then 2-3 once fields take the meadows (~Y30+). Answers it invites:
  - Grass still shrinks 550 -> ~90 tiles over 100 years; browsing only holds the herd's own meadow. Common grazing land
    (fields not allowed within N tiles of the meadow) or hay meadows would keep it, and give the deer a real future.
  - Antler and bone: needles, combs, picks; a bone-carver craft once deer are taken every autumn.
  - Tame the fawns: a hand-reared doe (first livestock) or goats/sheep later on the open grass.
  - Wolves follow the deer: when the herd is down to 2 in a hard winter, the pack could turn back to the village.
  - Deer could graze young grain at the edge of the fields in spring (a second reason for fences).
  - Children could watch the deer at dawn; a hunter who takes many becomes "the stalker" in the chronicle.
  - deer() scans every person each hour per deer (~4% of a late-game year); a per-hour list of adults
    outside the village would cut that if the herd grows.
- Ambience is done (render.js only: ambience() with surf[] from drawTerrain, house smoke, gulls[]). Answers it invites:
  - Smoke could follow the sim: no smoke from a house when the woodpile is empty (late-game timber shortage shows on screen).
  - A real wind in w.wx (direction per day) would let smoke, rain and storm damage all lean the same way.
  - Gulls could steal from the fish catch, or flock behind the sowers in spring; crows in the fields in autumn.
  - Fog days (a new weather kind) would hide the sea glints and muffle the surf; fishers stay in. (done, see below)
- Sea fog is done (SIM_VERSION 13; WEATHER.fog, w.stats.fogs count, yearly `fog` days, wx.b attacks / wx.x kills per spell;
  FOG_SPEED, FOG_BOLD in sim.js; fog banks in skyFx()). In fog: no fishing, no new hunts, 2 tiles/h off paths, wolves out by day.
  Test seeds: ~3-4 fog deaths per 100 years, a couple of them in the first decade on small islands. Answers it invites:
  - A fog horn or a beacon fire on the beach: people within earshot count as "not alone", so the wolf turns away.
  - Work in pairs on fog days (woodcutters go out two by two), or keep everyone inside the village ring until it lifts.
  - Lost in the fog: a child or elder wanders off and the village goes out searching (found by a path, or by the hearth smoke).
  - Fog lore: elders read a still, warm evening over cold sea and call people in early the next day.
  - A boat caught out in fog (once there are boats) drifts to another isle and brings back news.
- Herb lore is done (SIM_VERSION 14; tech 'herbs', w.heal {id, nm, s bundles, n tendings, k healers}, p.tend day tended,
  w.fever.t tendings this outbreak; HERB_* / HEAL_OLD in sim.js; task kinds 'tend' (key n<personId>) and 'herb').
  Test seeds learn it ~Y5-6; 4-5 healers per 100 years, all died before 62 so the "too stiff" handover never fired;
  100-yr pop on seed 20261114 rose ~151 -> 190. Answers it invites:
  - Why do healers die young? They walk alone to the wood's edge; check causes, maybe the healer takes a companion.
  - Big winter outbreaks (50-60 cases) empty the 30 bundles fast: a herb garden by the healer's house (spring
    planting, cap +20) or a drying shed would be the next step.
  - A healer's renown: count lives tended and name them in the chronicle at death ("Morlin, who nursed 300 through the fever").
  - Birth help: a healer at a birth lowers infant risk (a < 2), and childbed could become a real danger first.
  - Herbs for the cold: a warming brew cuts "died of the cold" for the frail in bitter snaps.
  - Coppicing was measured and skipped for now: on seed 4242 tall trees within 20 tiles fall 1000 -> 322 by Y100
    and timber stays ~2000, so the woods only run out after ~Y120. Worth doing before the live world reaches Y100.
- Rats are done, as a problem only (SIM_VERSION 15 -> 16; w.rats {n colony, y eaten this year, all, top, k arrivals,
  sw swarm flag, told}; rats() in sim.js, RAT_* constants; yearly `rats` eaten; drawRats() in render.js). They come
  from year 2 once 500+ grain lies in the open (or 4000+ in store), breed 5%/day while grain is heaped outside, 1.5%
  when it is all under a roof, die back in a winter with nothing left out. Cap min(150, 30 + 15/granary, food/80);
  each eats 0.05 grain a day; a swarm makes fevers up to 60% likelier to start. On test seeds they never die out:
  ~40-75 rats, ~1-2k grain a year, pop at Y90 close to the no-rat baseline. Answers it invites (none exist yet):
  - Staddle stones: granary posts on mushroom-shaped stones the rats cannot climb (needs stone; cuts RAT_PER_GRANARY
    and the dry-store breeding to ~0). The natural first answer.
  - Clay jars / pottery: sealed jars in every house (HOME_STORE up, rats can't reach it). Also the pottery idea above.
  - A rat-catcher role or children set to trapping (a daily cull), or terriers (first dog) that also help on fog days.
  - Cats off a visiting boat: once boats exist, a trader brings a cat; kittens spread through the houses.
  - Clearing the open heap: rats are what makes grain left outside hurt; building granaries fast enough starves them.
  - Rats in the healer's herbs, or a plague year: if they swarm past ~100, a deadlier fever could come with them.
- Lost in the fog is done (SIM_VERSION 18; w.lost {n ever, y this year, f found, d died, cur {id, x, y spot, t, seen, h search hours,
  o out overnight}}; task kinds 'lost' and 'search'; LOST_* in sim.js; yearly `lost`). Test seeds: ~25 per century, nearly all found in
  2-16 hours, no deaths in 100 years (the cold only bites on winter nights). Answers it invites:
  - A fog horn or a cow-horn at the hearth blown every hour in fog: lost ones walk toward it (shorter searches), and it could also
    count as "not alone" against wolves.
  - Children kept inside the village ring on fog days once one has been lost (fog lore); fewer searches later.
  - A dog (see terriers/guard dogs) that finds the lost by scent in an hour or two.
  - The finder's name could be remembered on the follow card ("found little Emser in the fog of year 4").
  - Whole-village searches pull every adult off work; late game (200+ people) a search party of ~10 would be enough.
- Fog horn is done (SIM_VERSION 19; tech 'foghorn', w.horn {hid keeper, f lost ones who walked home to it, d fog days blown},
  fauna.fa fog attacks ever, lost.cur.hh heard the horn; HORN_* in sim.js; hornOn() exported; task kind 'horn'; hornRings() in render.js).
  Test seeds learn it in Y1-2. Fog wolf deaths stay ~1-6 per century (woodcutters and hunters work past the 13-tile earshot);
  only 1-2 lost ones per century reach the hearth by the horn because searchers usually meet them first. Answers it invites:
  - Woodcutters go out in pairs on fog days, or stay inside earshot (the remaining fog deaths are all far out).
  - A horn on the beach for boats coming home in fog (once there are boats).
  - The keeper is the oldest islander: an elder role with its own name on the card ("keeper of the horn"), handed on at death.
  - Wolves learn the horn means people: a bold wolf could come right up to the sound on a hungry winter fog day.
  - A History count of horn days per year.
- The far isle is done (SIM_VERSION 20; tech 'farisle', w.isle {n, wed, gone, hides, grain, boat {bx,by beach, lx,ly landing, sx,sy offshore,
  st in|ashore|out, d day, gs [{nm, sex, a, x, y, k boat|walk|wait|fest|sleep, r ring, isl}]}}; ISLE_* / BOAT_SPEED / GUEST_SPEED in sim.js;
  boatComes/isleWed/isleFeast/boatLands/boatLeaves/isleHour; drawIsle() in render.js). Guests are not in w.people; a guest who weds is
  made a real person. Test seeds: first visit Y4-6, a wedding every few visits, first islander leaves ~Y13-38. Answers it invites:
  - Seafaring: the islanders learn to build their own dugout from the guests (a beached boat to copy), then fish deeper water or row over.
  - Trade goods beyond hides: flint, seed of a new crop, a cat for the rats, a dog for the fog, salt for curing fish.
  - Visits outside midsummer: a boat blown in by a storm, or a guest who comes back the next year to see their kin.
  - Rivalry: a thin year on the far isle could send a raiding boat for the granaries instead of dancers.
  - The landing beach is the shore tile nearest the hearth; a landing stage or a beacon there would give it a place on the map.
- Wolves at the pen are done, as a problem only (SIM_VERSION 21; goats.pr raids ever, pk taken, yp this year, gap torn wattle; penNight/penBack/
  penWaker/penRaid in sim.js, PEN_* constants; yearly `pens`; b.pen on the raiding wolf). Test seeds: ~3 pen nights and ~1 goat taken per winter.
  Nobody has an answer yet. Answers it invites:
  - A thorn-brush or blackthorn hedge around the pen (PEN_HOLD up to ~0.9), learned after the first goat taken from the pen.
  - A dog: a tamed wolf cub or a dog off the far isle's boat sleeps by the pen and barks (PEN_WAKE to ~1); also useful in fog and for the lost.
  - A watch fire or the herder sleeping in the lean-to on frost nights (costs a worker and wood; risk of a bite).
  - Bring the herd inside the houses in the worst cold (goats in the byre end of a longhouse).
  - Hunters track the raider back to the den after a pen night (a winter wolf hunt).
- Deeds and bynames are done (SIM_VERSION 22; p.dd {b,w,d,f,g,h,l,p,n, by}, w.by {deedKey: living holder id}, b.hands ids while a
  building goes up; DEEDS marks, deed()/nameThem()/unname() in sim.js; byname() and deedsText() exported; grave g.by/g.dd).
  Test seeds: ~23 bynames per century, mostly Reaper and Fisher late, Hunter/Wolf-slayer early; the Builder almost never fires because
  founders who raise the roofs earn a hunting name first, and late-game houses are rare. Answers it invites:
  - A skill effect: a named Hunter strikes more often, a Fisher lands more per cast, a Builder works faster (makes names matter in the sim).
  - Apprentices: a child who follows a named islander picks up the trade, and the name can pass down a family ("Hamor the Fisher's daughter").
  - Elders' stories: on long winter nights an elder retells a dead hero's deeds in the chronicle, years after the death.
  - Rivalry: two islanders close to the same mark race for it; a footrace or spear throw at midsummer settles it.
  - Bynames for bad deeds too: someone who loses a goat to the wolves or lets a fire go out gets a mocking name.
- Speed: on this machine seed 4242 ran ~2.9 s/yr at Y90-95 (307 people) even with deeds switched off (scripts/_bench.mjs compares);
  check whether earlier visits (goats, isle, pen, lost, horn) pushed the late-game cost up, and trim per-hour scans (aliveId, people.find).
- Dogs are done (SIM_VERSION 23; tech 'dogs', w.dogs {d [{id, nm, sex, b, own, x, y, lie}], n, k wolves turned, f lost found, p pen alarms,
  r rats, dead}; DOG_* in sim.js; cubFound/dogOwners/dogDay/dogHour/dogNear/dogBy; drawDogs() in render.js; yearly `dogs`).
  Test seeds: first cub Y3-4, 1-8 dogs, wolves rarely meet a dog (wolf attacks are rare once hunters thin the pack); the pen alarm
  and the rat catching do most of the work. The line can die out (litters need a bitch under 8) and a new cub refounds it. Answers it invites:
  - lone() ignores dogs: a wolf could hesitate to stalk anyone with a dog at heel (fewer attacks) instead of the dog fighting it.
  - Hunting dogs: a hunter with a dog strikes more often and finds deer faster (and the dog can be gored by a boar).
  - Sheepdog work: the goatherd's dog lets the herd graze farther (GOAT_REACH up) and turns goats out of the young grain.
  - A dog that loses its owner pines; a dog's grave beside its owner's; dogs howling with the wolves on winter nights.
  - Pups given to the far isle guests as gifts (trade), or a far-isle dog of a new coat brought in to breed.
  - Wolf blood: a dog that runs off to the pack one hungry winter, or a half-wolf litter that is wilder.
- The longest night is done (SIM_VERSION 24; tech 'tales', w.tale {y, on, n, id, told [keys], lore, k/j ring slots, kids}; TALE_* in sim.js;
  taleDay/teller/taleSpot/longNight/taleChoices/tellTale; taleNow() exported; task kind 'tale'). One chronicle tale per winter from Y2;
  late game most tales are graves of named Reapers because they die every year or two. Only the fog tale changes the sim. Answers it invites:
  - More lessons: a tale of a boar goring makes hunters take boars only in pairs of three; a tale of a cold death sends the frail to the
    biggest woodpile on bitter nights; a tale of the far isle makes the young restless (more leave with the boat).
  - Heroes inspire: a child who hears a named hunter's tale is likelier to take up the spear (a bias in pickTask for 14-20 year olds).
  - Tales that drift: a tale retold after 30+ years grows (the boar gets bigger, the number of wolves doubles) in the chronicle text.
  - Song and memory: once the tellers have told 20 tales, a song or a carved tally stick by the hearth keeps them (a visible object on the map).
  - Late-game the tale candidate list scans the whole chronicle every winter; cheap now (~once a year), but keep it that way.
- Raiders are done, as a problem only (SIM_VERSION 25; w.raid {n, g grain carried off, yg this year, d driven off, lean year, y last raid year,
  on night, cur {boat bx/by/lx/ly/sx/sy, gx/gy granary, st in|ashore|flee|out|gone, rs raiders [{nm, k boat|walk|wait|back|run, s sack}],
  ch chasers [{id, nm}], take, drop, woke, hurt, dog, dawn, tell}}; w.isle.feud year with no midsummer boat; RAID_* in sim.js; raidYear/
  raidTarget/raidNight/raidHour/raidAlarm/raidOver/raidTold; waker() shared with the pen; drawRaid() in render.js; yearly `stolen`).
  Test seeds: 5-12 raids per century, about half driven off (a dog by the granary does most of it); each costs 0-350 grain, small next to
  the 10-90k stores, so the real cost is the lost midsummer visit. Nobody has an answer yet. Answers it invites:
  - A night watch: once raided twice, an adult sits up by the granary on autumn nights (RAID_WAKE to ~0.6; costs a worker's morning).
  - A beacon or watch fire on the landing beach in autumn: the dugout is seen coming in and turns back before it lands.
  - A barred or stone granary door, or moving the next granary inland; raidTarget picks the one nearest the sea.
  - Peace: a gift of grain sent back with the midsummer boat in a lean year (the islanders learn the signs) stops the raid; kin ties
    already cut RAID_LEAN, so a "peace-weaving" wedding could end raids for a generation.
  - A raider caught in the scuffle (left behind with a twisted ankle) who is kept over the winter and either weds in or is rowed home.
  - Revenge as a twist: once the islanders have boats, young hotheads row over to the far isle after a raid.
- Pottery is done (SIM_VERSION 26; tech 'pottery', w.pot {id, nm, k, kx/ky kiln tile (BUILD), cx/cy clay bank, c clay, wet, sd, j, made, broke,
  f, lf}; POT_* / JAR_HOLD in sim.js; sealed() exported; learnPottery/potDay/potTask/fireKiln/pickPotter; drawKiln() and the kiln fire in
  render.js; yearly `jars`). Rats now only count and eat loose grain (food - sealed). Test seeds learn it Y3-4; ~45 jars in the first year,
  then 50-56 held. Late game (40-70k grain) 60 jars seal only a sliver, so rats come back to full strength; POT_MAX could scale with granaries.
  The kiln burns 6 timber a firing (~2-3 a year). Over 100 years rat losses fell 24k->19k, 85k->32k, 94k->20k and Y100 pop went
  230->245, 199->332, 237->260 (seeds 20261114, 777, 4242; scripts/_potpop.mjs). Seed 777 grows fastest and its jars fall to 11 by
  Y100 because timber runs out and the kiln cannot be fired: the late-game wood shortage now hits pottery too. Answers it invites:
  - Cooking pots and porridge: a pot on every hearth stretches grain (less eaten per head) or feeds the sick better (ties to herbs).
  - A tiled or clay-daubed granary floor, or staddle stones: the next answer to the rats once the stores outgrow the jars.
  - Pots as trade with the far isle (they have none): jars for hides, or a gift jar that eases the feud after a raid.
  - Raiders could smash jars or carry off sealed ones; a storm could crack the kiln; a wet spring delays the firing.
  - Beakers and decorated ware: each potter's mark on the sherds; graves get a pot (a visible offering in the burying ground).
  - A named potter (deed 'the Potter' after 200 jars) and an apprentice child who learns the coils.
  - Salt fish in sealed jars: preserved catch for winter once food is tight.
- The beach watch is done (SIM_VERSION 27; tech 'watch', w.watch {hid, last, x, y beach tile, n nights, s turned back, k rotation}; WATCH_* in sim.js;
  learnWatch/watchHour/watchSees/watchable; watchOn() exported; task kind 'watch'). About 110 watch nights a year for roughly one raid a decade,
  so it costs far more mornings than the grain it saves; fog raids (3x likelier) still get through most of the time. Answers it invites:
  - The watch grows lax: after 5+ quiet years the village could stop keeping it (or keep it only in fog), and the next raid hits hard.
  - A watcher who sees the boat could blow the fog horn or light a beacon so the whole village runs down (a fight on the beach).
  - Peace instead of watching: grain sent back with the midsummer boat in a lean year, or a wedding that ends raids for a generation.
  - Raiders who are turned back might try a second beach, out of sight of the fire (raidTarget picks the next-nearest granary).
  - The watcher is safe from wolves by the fire; if the driftwood runs out on a hungry winter fog night, that could change.
- Peace gifts are done (SIM_VERSION 28; tech 'gifts', w.raid.peace/pg/yv/gift; GIFT_*, ISLE_HUNGRY in sim.js; isleGift(); guest g.s sack;
  yearly `given`). Learned at the first thin-year midsummer after a raid. Test seeds: 4-5 gifts and 3-7 raids per century (was 5-12).
  Raids still come in lean years with no visit (40-60% chance the boat stays home) and in feud summers. Answers it invites:
  - Gratitude: guests who were given grain come back the next summer with something new (seed of a second crop, a dog of a new coat, flint).
  - A gift remembered: a year after a gift, the lean-year odds drop (they trust the island), or a gift-giver is named "the Open-handed".
  - Grudges: someone hurt in a raid refuses to give, and the eldest overrules them (a family feud seed for later visits).
  - Sending grain over unasked: once there are boats, the islanders could row a gift across in a lean year that the guests did not come.
  - `scripts/_giftprobe.mjs [years] [seed]` prints raids and gifts per 20 years.
- Snowmen are done (SIM_VERSION 29; w.snow {k, n, y, men [{id, x, y, s 0..3, m melting, nm, by}]}; snowDay/snowTask/snowDone in sim.js,
  drawSnowmen()/snowmanAt() in render.js; `scripts/_snowprobe.mjs` runs the live world 3 years). Only 3 stand at once, so they
  are all built in the first days of snow. Answers it invites:
  - Summer play to match: children paddle in the shallows on heatwave days, or race at midsummer (winner named in the chronicle).
  - Sledging on a hide down a slope; a child going through thin ice once there are ponds.
  - A storm or a dog knocks a snowman down; the children rebuild it on the next snow day.
  - Children who played together pair up more often later (a "friends" link per person).
  - Snow depth as state (builds on snow days, melts on warm ones) would let snow slow walking and show bare patches in a mild winter.
- Wildfire is done, as a problem only (SIM_VERSION 30; w.blaze {n, burnt, y, last, ash [[tile, tick, k 0 grass|1 trees|2 scorched]],
  cur {at, x, y, wd, b [[tile, hours]], t, s, f, r, g, hands, first, gt/gd}}; BLAZE_* / ASH_* in sim.js; blazeDay/ashDay/blazeStart/blazeHour/
  blazeOut/blazeOver/blazeFight; blazeOn() exported; task kind 'blaze'; drawAsh()/drawBlaze()/blazeAt() in render.js; yearly `burnt`).
  Summer only: a heatwave day from the 3rd (x2 after a dry spring) or a storm breaking a 3+ day heat spell. Every able adult beats at the
  flames nearest the hearth (within 22 tiles) from the 3rd hour; rain puts it out. Test seeds: ~20-40 fires a century, most 1-20 acres,
  a few 100-400 when a west-or-east wind drives one through a big unbroken wood far from the village. Burnt land is grass for a year or more,
  then saplings come back (ASH_TREE) and the normal creep refills it within ~3 years. Fields and roofs are rarely hit, because the beaters
  stand between the fire and the houses. `scripts/_blazeprobe.mjs [years] [seed] [live]`, `scripts/_blazedet.mjs` (save/load mid-fire). Answers it invites:
  - Firebreaks: after a big fire the village keeps a cleared strip between the woods and the fields (chop a ring of tiles each spring).
  - Slash-and-burn: grain sown on fresh ash yields more for 2-3 harvests; the islanders notice and later burn scrub on purpose (a tech).
  - Water lines: a bucket chain from the shore or a pond puts out tiles faster than branches; skins or jars as buckets (pottery).
  - Beasts flee the smoke: wolves and boars driven out of the burning wood into the open, deer onto the beach; a scorched den moves.
  - A fire-beater byname for whoever puts out the most tiles; the great fire as a winter tale with a lesson (stack wood away from the trees).
  - The kiln, the bonfire or the beach watch fire as a human cause of a fire in a dry summer.
- The dugout is done (SIM_VERSION 31; tech 'canoe', w.canoe {hid, nm, bx/by beach, lx/ly water, wk hours dug or -1, dd, ok, n, lost, d deep stock,
  t trips, f, y, at paddler id, sp}; CANOE_* / DEEP_* in sim.js; learnCanoe/canoeDay/canoeTask/canoeDig/paddle/canoeGround/seaLine; task kinds
  'dig' and 'paddle' (p.task.sea while afloat; act() hands it to paddle() before anything else, release() snaps them back to the beach);
  drawCanoe() and the afloat sprite in render.js; yearly `deep`; `scripts/_canoeprobe.mjs [years] [seed|live]`, `scripts/_canoebench.mjs`).
  Deep catch is capped by the regrowth (~1,150 fish a year), tiny next to late-game grain. Trips rank below chopping, so late-game islands with
  no timber hardly use the boat. Answers it invites:
  - A second or third boat as the village grows (one per 40 people), each a reserved key 'u0'..'u2'; two boats out together could go farther.
  - Caught out: a storm that blows up in the afternoon (weather is daily now; an hourly squall chance) and a search along the shore at dusk.
  - Rowing to the far isle: a gift sent over in a lean year without waiting for midsummer, a visit to kin married away, or revenge after a raid.
  - Smoked or salted deep-water fish in jars for winter (pottery), and a drying rack on the beach.
  - Seals or a whale washed up after a storm; a "Boatwright" byname once someone has hollowed two boats.
  - The paddler could spot the far isle's dugout coming in by night and warn the beach watch.
- Coppice is done (w.copse { s stool tiles, n cuts, y timber this year, nm, at }; isStool() mask in the cache; stools are
  FOREST tiles that never turn to grass when cut). Chop only picks trees with wood >= 6 and takes 4, so wild trees near the
  hearth were never cut to 0 before; now the last of a tree near the village is taken and the stump kept. Answers it invites:
  - Hazel rods from the coppice for fences and the goat pen (FENCE_COST could come from poles, not timber).
  - Woodcutters still walk past stools to wild trees farther out only when no stool is ready; a woodward who keeps a
    cutting rotation (one panel a year) would make the ring show visible age bands.
  - Field sprawl itself is untouched (needFields ~2 per person, 500 fields at 230 people). Manuring with goat dung or
    rotation would shrink it; houses could also stop being built when the woodpile cannot heat them.
  - Fire through the coppice kills the stools (they drop out of the list); real stools resprout after fire.
- Families view is done (render.js kinFolk/drawFamilies; w.roll keeps sunk graves and far-isle leavers; graves keep pt).
  Answers it invites:
  - Kinship in the sim: mate() only blocks siblings; after 3-4 generations cousins will marry. An elder's rule against
    it (or a far-isle bride brought home for it) would be a story and a reason for the isle boat.
  - Family names: the eldest line could take a house name ("of Vidor's hearth") that shows in tales and on graves.
  - Heirlooms: a byname holder's spear or crook passes to a child, who gets a head start on the same deed.
  - The tree shows infant deaths plainly († aged 0): a midwife or herb lore for childbirth could cut them.
  - w.roll grows by ~100 bytes per sunk grave (~60 KB a century at 300 people); drop `why` from roll entries if save
    size starts to matter.
- Hedges are done (SIM_VERSION 34; w.hedge {n, y, k boars turned, nm, at, held, th}, f.hg planting tick, fauna.br fences broken
  before learning; hedged() exported, HEDGE_GROW exported; hedgeTask/learnHedges in sim.js; drawHedges()/hedgeAt() in render.js;
  `scripts/_hedgeprobe.mjs [years] [seed|live]`). Nearly every exposed field is hedged in the first autumn, so the boars lose
  almost all their raids ~3 years later. Answers it invites:
  - Boars shut out of the grain turn hungry: they root up the burying ground or the gardens by the houses, or grow bold and charge.
  - Haws and sloes from the hedges as autumn wild food; birds nest in them (more gulls/finches on screen in spring).
  - Hedge laying: an old hedge grows gappy after ~20 years unless someone lays it in winter (a craft and a byname, "the Hedger").
  - Wolves or deer could use hedgerows as cover to come close to the village; a fire runs along a hedge line in a dry summer.
  - Fences now only matter for the 3 years a hedge grows; timber saved on fences could show in History.
- Whales are done (SIM_VERSION 35; w.whale {n, g, last, cur, bones}; whaleStorm/whaleTask/whaleCut/whaleDone/whaleDay in sim.js;
  drawWhales()/whaleAt() and whale gulls in render.js; `scripts/_whaleprobe.mjs [years] [seed|live]`). ~1 whale every 5-8 years.
  Late game only 4-10 of 280 people cut, because only idle adults pick it. Answers it invites:
  - Whale oil: render the blubber in pots (pottery) into lamp oil kept for winter, so it saves real fuel in the cold months.
  - Whalebone: ribs as rafters for a bigger house or a longhouse, or a whalebone arch over the path to the burying ground.
  - Scavengers: wolves and boars come down to the carcass at night (a danger for late cutters, and a chance for the hunters).
  - A whale seen from the dugout in calm water: the boldest paddler tries to drive one into the shallows (high risk).
  - Rotting whale brings flies and a fever if it is left near the houses.
  - The far isle hears of a whale and its dugout comes for a share (trade, or a quarrel).
- Late frost is done, as a problem only (SIM_VERSION 36; w.frost {n, k, y, last}, f.fr tick killed, w.wx.fk/fn this spell; frostNight/frostTold
  in sim.js, FROST_* constants; workLists hides f.fr fields from sowing while the cold holds; yearly `frosted`; frostAt() and black rimed rows
  in render.js; `scripts/_frostprobe.mjs [years] [seed|live]`, `scripts/_frostbench.mjs`). About one spring in two loses some fields; at
  Y90-95 on seed 4242 pop is ~224 instead of ~270 without it. Nobody has an answer yet. Answers it invites:
  - Weather lore: after the first frost the eldest learns to read a still, clear evening sky and the village holds back the sowing a few
    days (sow only after doy ~20), or waits to sow until a cold snap has passed (normal fallow fields are still sown in the cold today).
  - Straw or smudge fires: on a frost night the young set damp fires along the rows; the smoke keeps the frost off (costs timber and a night's sleep).
  - Seed corn: resowing is free now. A kept seed store (in jars) that a bad frost can empty would make a double frost really bite.
  - Hedges as shelter: hedged fields could be nipped less (a windbreak), giving the hawthorn a second use.
  - A frost tale on the longest night that teaches the children not to sow before the blackthorn flowers.
- The shallows are done (SIM_VERSION 37; w.wade {b bathing tile, n spells, c cockle bed, g ever, y this year, nm, at, s scares, sy, sn rescuer};
  learnWade/wadeTask/wadeDone/wadeDay in sim.js, WADE_* constants; the bathing beach must be within 24 tiles of the hearth by a dry line;
  `scripts/_wadeprobe.mjs [years] [seed|live]`, `scripts/_wadebench.mjs` HEAD vs working copy). Cockles are tiny next to grain. Answers it invites:
  - A rescuer byname ("the Swimmer") after two rescues, or a deed tally for it; the rescued child remembers it in a tale when grown.
  - Swimming as a skill: children who waded every summer could later be the ones chosen to paddle the dugout, or survive a capsize.
  - Older children (10-13) could fish with a hand line off the rocks beside the bathers; a dog splashing with them.
  - A real danger: a drowning would be a heavy event; only worth it once there is something to answer it (a rule, a watcher on the beach).
  - The cockle bed could run out in a crowded late game, sending the children farther along the beach (or to the far shore).
  - Shell necklaces worn at midsummer (a colour on the dancers' sprites), or shells pressed into the clay of the pots as a pattern.
- Smudge fires are done (SIM_VERSION 38; w.smudge {n nights, f fires, s saved, y this year, nm, at, on [{x, y, id}], last, k};
  learnSmudge/smudgeHour/smudgeLit/smudgeTold in sim.js, SMUDGE_* constants; frostNight checks smudgeLit(); smudgeOn() exported;
  `scripts/_smudgeprobe.mjs [years] [seed|live]`). Learned after the second killing frost; saves about half of what a frost would kill.
  Answers it invites:
  - Crew is capped at 12 fires (fields nearest the hearth first), so at 200+ people with 400 fields most outer fields are still bare.
    A rota by household, or a horn call that wakes the whole village on the worst night, would scale it.
  - Smudging burns timber in spring; in a year the woodpile is bare there are no fires at all. Coppice poles could be kept for it.
  - A smudger who sits out every frost night could catch a chill (fever chance) or earn a byname ("the Smoker").
  - Weather lore is still open: reading a clear, still evening and lighting the fires on the first night instead of the second.
- The moon is done (SIM_VERSION 39; moonAge/moonLight/moonDark/moonName exported, MOON_DAYS 30, MOON_DARK 6, day 0 is a new moon, nothing
  saved for the phase; w.moon {s bright nights the watch slept, nm, at}; learnMoon in sim.js; drawMoon() in render.js). Raids come only on
  dark-moon (13 of 30) or fog nights, at RAID_NIGHT 0.05. Moon lore is learned at the first full moon of raid season after 20 watch nights.
  Answers it invites:
  - Fog is now the raiders' best chance under a bright moon. The fog horn or a second watcher on fog nights would close that gap.
  - Spring tides at new and full moon: the cockle bed refills faster, or a very low tide uncovers a wreck or a causeway.
  - Wolves at the full moon: a ring of pale eyes at the treeline, bolder pen raids; full-moon deer hunts.
  - Sowing by the moon (weather lore against late frost), midsummer set by a full moon, the moon count shown as a "month" in the top line.
  - (done in v180, see the end of this file) A lunar eclipse: a red moon, a frightened village.
- Grain rust is done, as a problem only (SIM_VERSION 40; w.rust {n, k, g grain lost, y, yr, last, cur {at, n, g, d}}, f.ru / f.rl;
  rustDay/rustBegins/rustCut/rustEnds in sim.js, RUST_* constants; yearly `rusted`; rustAt() and orange flecks in render.js;
  `scripts/_rustprobe.mjs [years] [seed|live]`). Spreads only to 4-side neighbour fields, so the big late-game blocks suffer most.
  Nobody has an answer yet. Answers it invites:
  - Rogueing: after the first big outbreak, the healer or the eldest walks the rows and pulls up spotted plants on the first day
    (stops spread from that field at the cost of some of its yield).
  - Hedges as breaks: rust does not cross a grown hawthorn hedge; field blocks broken up by hedges or grass strips lose less.
  - A second crop (beans, or a rust-proof barley off the far isle's boat) sown in alternate fields: a rotation that breaks the chain.
  - Burning the rusted stubble in autumn (the islanders notice that ash fields come up clean), tying in with slash-and-burn.
  - Storm tides were tried this visit and dropped: every field on all test seeds and the live world lies 10+ tiles from the sea,
    because fields grow out from the hearth. A coastal hazard would need to hit the beach things (dugout, watch fire, whale, kiln clay bank).
- Rogueing is done (SIM_VERSION 41; w.rogue {n, y, k, nm, at, told}, f.rg; ROGUE_* in sim.js, ROGUE_SEEN exported; rogueTask/rogueDone/
  learnRogue; rustEnds(w, stopped) and rustSummary; `scripts/_rogueprobe.mjs [years] [seed|live]`). Once learned it stops nearly every
  outbreak at 1-14 fields, so rust is now mostly a nuisance. Answers it invites:
  - Rust that comes back stronger: a strain that the rogueing cannot keep up with in a very wet summer, or rust in the stored seed corn.
  - Rogueing ranks just below sowing, so in a busy late game it takes many hands for a day; a named "Rogue-walker" byname for many fields.
  - The burning heaps could set off a wildfire in a dry, windy summer (the smoking heap is already drawn).
  - Still open from rust: hedges as breaks, a second crop in rotation, burning stubble.
- Housekeeping: scripts/_surgeprobe.mjs is a dead stub and scripts/_coastprobe.mjs (field distance to the sea) is a one-off; both can go.
- Bees are done (SIM_VERSION 42; w.bees {h hives [{x, y, c, a, s}], nm, at, hy, g, y, sw, sl, d, st, m, mw, ml, kp}; beeDay/learnBees/
  beeTask/honeyDone/meadPoured/findHiveSite in sim.js, BEE_* constants; hives are T.BUILD tiles beside the first log; `scripts/_beeprobe.mjs
  [years] [seed|live]`, `scripts/_beebench.mjs`, `scripts/_beeprof.mjs` times the bee functions alone, ~13 ms/yr at 300 people). Honey
  fills the store (240) in big villages and mead is poured almost every midsummer. Seed 4242 reached ~400 at Y100 (was ~260), but 777 and
  20261114 grew about as before, so check whether mead pairing is part of it. Answers it invites:
  - Wax: candles for the longest night (a warm glow in the windows) or a wax seal on the jar lids.
  - A bee keeper as a lasting role with a byname; "telling the bees" when a keeper dies (an old custom: the hives are told of every death).
  - Honey traded to the far isle at midsummer, or a jar of mead as a peace gift that works better than grain.
  - A wet summer (many rain days) starves the hives as well as rusting the grain: honey and harvest fail in the same year.
  - Bears or martens at the logs, or the boars knocking one over; wolves are no threat to bees.
  - Fields of clover or beans (a second crop) would feed the bees and the soil: ties into crop rotation.
- The lone wolf is done (SIM_VERSION 43; w.lone, beast kind 'lone' in w.beasts, loneDay/loneBed/loneWolf/loneHunt in sim.js, LONE_* constants;
  bite() and takeGoat() name it; quarry() sends every hunt after it once it has drawn blood; `scripts/_loneprobe.mjs [years] [seed|live]`,
  `scripts/_lonebench.mjs [seed] [from] [to]` times HEAD against the working copy). Hunters mostly kill it within 2-30 hunts. Answers it invites:
  - A pit trap or snare on its trail (a craft that catches it without the hunters walking into its bed), or a lure: a staked goat.
  - Working in pairs: once it has taken someone, woodcutters and far-field farmers go out two by two (fewer lone targets, slower work).
  - A dog that tracks it to its bed (dogs already follow scents in the fog) would raise the hunters' odds.
  - Its pelt as a lasting thing: a cloak worn by whoever killed it, shown on the sprite; a winter tale of each one by name.
  - Lone wolf names repeat over a century (5 names, only the last is skipped); more names, or "the second One-Ear".
  - While it lives the den is left alone, so the pack grows and the winter pen raids climb: watch whether that is too harsh.
- Rainbows are done, for show only (SIM_VERSION 44; w.bow {n, y, nm, at, c chases, k reached}, w.wx.bow {a, b hours, d side, x, y foot, r};
  bowComes/bowOn/bowTask/bowDone in sim.js, BOW_* constants, BOW_R exported; task 'bow'; drawBow()/bowSprite() in render.js; yearly `bows`;
  `scripts/_bowprobe.mjs [years] [seed|live]`). About 2-3 a year. Answers it invites:
  - Weather lore at last: an elder who has watched many rainbows learns "a rainbow in the morning, the rain comes back" (a west bow means
    more rain, so the harvest is hurried in) — the first real sky-reading, and a way into frost and storm lore.
  - The children's search could find something real now and then at the foot: a flint nodule, an amber lump (a midsummer gift or trade good).
  - A double rainbow once in a while (a second, fainter arc with the colours turned round) and a line in the chronicle for it.
  - The far isle has its own word for it, and a guest who weds in teaches it (a small kinship/language thread).
- Sky lore is done, for storms only (SIM_VERSION 45; w.lore {nm, at, n calls, h right, m missed, f false, s roofs held, y this year,
  g fields cut by firelight, on day called for, rd reader}; b.tie roped roof; w.wx.nx is tomorrow's weather, rolled a day early once
  learned; rollWx/learnLore/loreRead/loreMorning/prepTask in sim.js, LORE_* constants; tasks 'tie' and harvest with t.eve;
  `scripts/_loreprobe.mjs [years] [seed|live]`). Learned after a storm that tears a roof once the island has seen 100 storm days.
  Calls ~80% of storms, a false alarm now and then; roped roofs hold 85% of the time. Firelight reaping is rare: ripe grain is
  usually cut before a storm anyway. Answers it invites:
  - Now that w.wx.nx exists, the same reader can call other weather: a hard frost (stack wood, smudge on the first night instead of
    the second), fog (keep the goats in, nobody to the shore), a heatwave (the children to the shallows, water the young grain).
  - The reader's skill could grow with years of reading (LORE_HIT rising from 0.6), and a byname ("Weather-eye") after many right calls;
    when the reader dies, the next eldest starts less sure.
  - Storms still flatten tall green grain (Y11 on Hais: 14 fields). Staking, or sowing a shorter, stiffer grain, would answer it.
  - A storm called while the dugout or hunters are far out: a run to call them home.
- Muck is done (SIM_VERSION 46; w.muck {h heap, n, y, g extra grain, yg, nm, at}, f.mk; learnMuck/muckDay/muckCover/muckTask/muckDone in sim.js,
  MUCK_* constants, MUCK_FIELD/MUCK_CAP exported; heapRect/heapAt/muckAt in render.js; `scripts/_muckprobe.mjs [years] [seed|live]`).
  Small villages muck every field and the heap sits full; late game goats cap at 14, so only about half the fields get muck. Answers it invites:
  - A second pen (or pigs, or a byre for cattle off the far isle's boat) to feed a bigger heap as the village grows.
  - Seaweed carried up from the beach after a storm as a second muck for the far fields (ties the coast to the farm).
  - Night soil and a midden by every house: the heap grows with people, but a midden near the houses could bring sickness.
  - Fields sown many years running without muck could tire (yield falls each year), so muck or rotation matters more.
  - The muck heap as a rat and fly nest in a hot summer, or the dogs rolling in it (show only).
- Hard-years strip is done (render.js only: HARD rows, drawHardYears/hardCap/hardAt/hardGo; year entries have id hy<y>). Answers it invites:
  - A matching "good years" strip (births, harvest, honey, deep fish, midsummer guests) in green, or a toggle between the two.
  - The chronicle could name the hardest year in elders' tales ("the year of the 24 storms"), now that a score per year exists in the UI;
    moving hardScore into the sim would let tales and the eldest refer to it.
  - The year in progress has no column yet (yearly rows are written at year end); a partial column from w.stats would show it live.
  - Rows only cover what `hist.yearly` records; hunger or cold deaths are not split out of `deaths`. A `cold` count per year would help.
- Foot rot is done, as a problem only (SIM_VERSION 47; w.rot, g.lm / g.im; rotDay/rotBegins/rotEnds in sim.js, ROT_* constants; yearly `lame`,
  `rotDied`; muddied coats and flies in drawGoats(); `scripts/_rotprobe.mjs [years] [seed|live]`). Outbreaks usually reach most of the herd and kill
  1-5. Nobody has an answer yet, and it is not in the Hard-years strip. Answers it invites:
  - Hoof trimming: the herder pares the rotten horn with a flint and stands the lame in a trough of salt water or crushed oak bark (heal faster).
  - A sick fold: the first lame goat is penned apart (a second small wattle pen), which stops most of the spread. Ties to how rogueing and the healer work.
  - A raised floor or stone-laid floor in the pen, or moving the herd to a drier pen on higher ground after a bad year; fresh straw from the harvest.
  - Herbs for goats: the healer learns that the same willow-bark wash helps hooves.
  - Thinning: a smaller herd stays sound (the spread is scaled by herd size), so the village might choose to kill more for the pot in autumn.
  - A Hard-years cell for goats (lame + dead of rot + lost to wolves) would show bad herd years.
- Hoof paring and the sick fold are done (SIM_VERSION 48; w.pare {n, y, s outbreaks held to <= 3, nm, at, f fold tile | null, wash}, g.pf;
  foldSite/learnPare/pareTask/pareDone in sim.js, PARE_* constants; foldRect/drawFold/foldAt in render.js; `scripts/_pareprobe.mjs [years] [seed|live]`).
  Learned at the end of an outbreak once foot rot has killed 2 goats. Afterwards outbreaks are 1-4 goats and almost none die, so foot rot is
  mostly answered. What is left:
  - The fold is a second weak spot: a wolf at the pen in winter could go for the fold, where the lame goats cannot run.
  - A child herder cannot pare; a herder grown into the job could get a byname ("Goat-foot") after many hooves pared.
  - A wet year with two outbreaks at once, or a herd past GOAT_MAX, could fill the fold (cap it at 4 and leave the rest in the mud).
  - Goat numbers drift down late game on the test seeds (grass near the pen is ploughed or grows over): a second pen or a summer shieling
    on far grass would keep the herd (and the muck heap) up.
- Wolf-skin cloaks are done (SIM_VERSION 49; p.cl {nm, y, by, n hands passed}, w.cloak {n, h, g}, grave g.cl; cloakMade/cloakPass in sim.js;
  CLOAK_FUR in render.js; `scripts/_cloakprobe.mjs [years] [seed|live]`). On Hais 4 cloaks are made in 60 years, and on seed 20261114
  one is still worn after 76 years and 6 wearers. Answers it invites:
  - Cloaks never wear out. One that has passed through 5+ pairs of hands could fall apart one winter, with a line about who wore it first.
  - Spare pelts hang on the house wall (log only). They could be shown on the house sprite, or given as a midsummer gift to the far isle.
  - Lone wolf names repeat, so two "Pale-Eye" cloaks can be worn at once. More names, or "the second Pale-Eye", would fix the chronicle.
  - A cloak wearer could get warmth in hard frost (frail old wearers die of cold less), which matters more as the cloak passes to the old.
  - Snowmen already dress up as the Wolf-slayer; they could wear a little grey cloak drawn on the sprite too.
- Speed pass 2 is done (same world, sorted-key fingerprints match HEAD): seed 4242 Y80-83 went from ~3.8 to ~2.1 s/yr at ~210 people.
  The causes were not the newer hooks. Nearly every person, field and building had fallen into V8 dictionary mode because of `delete`,
  and the rest had 40+ hidden classes; fenceTask/hedgeTask also scanned every exposed field for each idle worker every hour.
  Rules for later visits:
  - Never `delete` a key on a person, field, building or goat in the step path: set it to undefined. Add any new key to personShape /
    fieldShape / buildingShape in sim.js (`node scripts/_keys.mjs [seed] [years]` lists the keys seen;
    `node --allow-natives-syntax scripts/_fastprops.mjs [seed] [year]` counts shapes, which should be 1 each).
  - `fingerprint()` now hashes keys in sorted order, so key order no longer matters; values still must match exactly.
  - `node scripts/_speedbench.mjs [seed] [from] [to]` times HEAD against the working copy on a loaded world and checks the worlds match;
    `node --cpu-prof scripts/_prof.mjs` plus `node scripts/_profsum.mjs <file>` gives self time, hot lines and inclusive time.
  What is left: act() itself (~50% inclusive), walk/tread (~12%), prowl/deer (~9%), GC (~7%). Goats, guests, beasts and tasks still
  have mixed shapes; tasks are new object literals with different keys per kind, so a common task shape would help. Idle adults still
  run the whole pickTask chain every 2 hours (half of daytime adult hours are idle, foraging or fishing).
- Squalls are done, as a problem only (SIM_VERSION 50; w.squall, task 'shore', t.sw on the paddle task; squallHour/shoreWatch in sim.js,
  SQUALL_* constants; drawSquall/squallSpot in render.js; `scripts/_squallprobe.mjs [years] [seed|live] [quiet]`). About 0.8 a year once the
  dugout is busy; on seed 4242 6 drowned in 60 years at the old double rate. Nobody has an answer yet. Answers it invites:
  - Sky lore for squalls: the reader (w.lore) already sees tomorrow's storm (w.wx.nx), which triples the odds; the eldest could keep the
    dugout in on those days, or learn the "anvil cloud" sign on hot mornings.
  - A float: an inflated goat skin or a lashed log tied in the dugout halves SQUALL_SINK (ties goats/hides to the sea).
  - A second dugout, or the far isle's boat at midsummer, could paddle out for the swimmer instead of everyone standing on the sand.
  - A rope and a strong swimmer at the landing: a byname ("Seal") for someone who has dragged three out of the surf.
  - A drowned islander has no body to bury now (bury() still makes a grave); a cairn or a "sea grave" stone on the beach would mark them.
  - Old paddlers (57+) still go out; a rule that the young take the boat would cut drownings and give the elders a reason to teach.
- Timing note: check.mjs on seed 20261114 now runs ~2.7 s/yr at ~350-430 people on this machine (HEAD ~11 ms per person-year, now ~8.4);
  the 1.5 s at 300 guide is not met at the top end, so another speed pass would help before the live world gets that big.
- Cheese is done (SIM_VERSION 51; w.cheese {r, p, c, n, y, e, ye, d, f, nm, mk, at, told}; rackSite/learnCheese/cheeseMilk/cheeseDay/
  cheeseTask/cheeseDone/cheeseFed in sim.js, CHEESE_* constants; drawRack/rackAt in render.js; `scripts/_cheeseprobe.mjs [years] [seed|live]`).
  The rack (60) sits full most of the year on Hais; only a long cold spell at 40+ people empties it. Answers it invites:
  - Rats get at the rack (the potter's jars could hold cheese too, or a cat comes ashore); a bad rat year leaves the frail without.
  - A second rack, or a cool cheese cave dug into the clay bank, once the village outgrows one rack.
  - Cheese as a gift: the far isle's raiders go for the rack, or a round sent home with hungry guests eases the feud.
  - Cheese in the paddler's and hunter's bag on long days (fewer turning back hungry), or a "Cheesemaker" byname after 200 rounds.
  - Whey fed to the dogs or the pigs; a kid's stomach (rennet) only comes from autumn kills, so a year with no kids killed means no cheese.
- Rooks and bird-scaring are done (SIM_VERSION 52; w.crow {b birds, n landings, e fields' worth eaten, g, y, st stripped, ys, s scared, wait, cur, up,
  sc, nm, k}; crowHour/crowEat/crowUp/crowScare/crowYear/learnScare in sim.js, CROW_* constants, crowsDown() exported; task 'scare'; drawRooks()
  in render.js; `scripts/_crowprobe.mjs [years] [seed|live]`). Sowing now clears f.lost (old crop losses no longer carry onto a resown field).
  One flock only, so at 300+ people and 500 fields it is a small nuisance (1-3% of the harvest). Answers it invites:
  - A scarecrow: an old cloak or hides on a cross of poles in a field keeps the flock off it for a season, then they get used to it (a craft
    the eldest invents after the children grow up or when there are too few of them; a pixel figure in the fields, maybe in a wolf-skin).
  - Slings: older children (10-13) who scared many flocks learn to sling stones and now and then kill one (rook pie; a "Slinger" byname).
  - A rookery: the flock's nest trees in the woods could be shown on the map (a ring of black nests), and woodcutters felling them drive the
    flock off for good, at the cost of timber and a few years of more seed-eating birds.
  - A second flock (or gulls off the beach) once there are 100+ fields, so the late game feels it too.
  - Children out scaring can't wade, chase rainbows or mind goats at the same time; a busy spring could show the tension.
- Good-years strip is done (render.js only: GOOD rows, STRIPS {hard, good}, drawStrip/stripCap/stripAt/stripGo, sb layouts; canvas #gband,
  caption #gbcap, class .yr.gl). Larder mixes units (cheese rounds + honey/4 + coppice timber/10) and sea adds cockles/4. Answers it invites:
  - Midsummer guests, far-isle weddings and mead are not in `hist.yearly`; recording them (sim, yearly keys) would give a "feast" row.
  - Harvest and births grow with the population, so late years always look best. Per-head rows (harvest / pop) would make a small
    good year stand out.
  - A tale on the longest night could name the best year ("the year of the eleven births") the way the hard year could be named.
- Fog signs are done (SIM_VERSION 53; w.lore.fl/fnm/fg/fn/fh/fm/ff/fk/fc; fogRead/fogKept (exported)/learnFog in sim.js, FOG_* constants;
  w.wx.gl counts goats taken in this fog spell; `scripts/_fogprobe.mjs [years] [seed|live]`). Calls ~70% of fogs; on a kept day the goats
  stay penned and strays are mostly stopped. Penned goats get no extra food and give milk as usual. Answers it invites:
  - Kept-in goats could eat hay or spare grain (a cost), and a long fog spell could leave them hungry and bleating.
  - Woodcutters and foragers still go out to the treeline in fog; on a called day they could work in pairs or stay by the fields.
  - The beach watch could be doubled on a called fog night in a lean raid year (raiders favour fog).
  - The reader's skill (FOG_HIT, LORE_HIT) could grow with years of right calls, with a byname ("Weather-eye").
  - Heat and frost are still uncalled; the same evening fire could call them next.
- The bear is done (SIM_VERSION 55; w.bear {n, y, r, yr, hc, cc, k, dv, m, last {nm, look, y, how}, cur {id, nm, look, at, t, r, hc, cc, k, dv, m,
  back}}; beast k 'bear' with b.raid/hv/eat/hc/cc/sp; bearDay/bearGoes/bear/bearNightEnds/bearPrey in sim.js, BEAR_* constants; h.tp a split log;
  deed 'u'; yearly `bear`; BEAR/BEAR_UP sprites and HIVE_DOWN in render.js). From year 5, once there is honey or cheese, a late summer
  (doy 150, 50%, 3+ years apart) may bring a named bear over the bar; it lies up in a thicket (loneBed) and on ~12% of quiet nights goes for the
  heaviest log or the cheese rack until a waker (dog makes it likely) drives it off; it may split a log (hive dies) or swipe (a wound only).
  It leaves at doy 282, and often the same bear comes back. Answers it invites:
  - A bear hunt: hunters with spears and dogs at its thicket in autumn; a bearskin (a warmer bed than hides), claws as a necklace, a byname
    ("Bear-killer"). It should be dangerous: a real chance someone dies. A bear killed never comes back by name.
  - Logs raised on a platform or hung in a tree, or a thorn ring round the bee garden (the hedge craft), so it can't reach the comb.
  - A bear pit dug on its path, with a sharpened stake; or the beach watch fire moved up by the hives in bear summers.
  - Leaving it a gift (a comb on a stone at the edge of the woods) so it stays out of the village: a superstition the tale-teller tells.
  - The cheese could go in the potter's jars or a clay-sealed pit by the houses, out of its reach.
  - The bear and the lone wolf could meet; the wolves keep away from its thicket.
- Seals are done (SIM_VERSION 56; w.seal {x, y haul-out sand tile, dx, dy, n, p pups, e/ye fish eaten, k/yk taken, d wary until day, s skins,
  fl float tick, fn, fs, b bites, nm, at, h, hn}; sealSite/sealsCome/learnSealing/sealDay/sealFloat/sealTask/sealDone in sim.js, SEAL_* and
  FLOAT_* constants; task 'seal' (key zs), haul 'seal'; techs 'seals' and 'sealing'; yearly `seals`, `sealsTaken`, `sealFish`; drawSeals/sealSand
  and the float on the dugout in render.js). After 40 dugout trips a herd of 5 hauls out on the sand beach farthest from the hearth (within 26
  tiles); it eats 1 deep fish per 5 seals a day, all year, and pups at doy 285. Once 500 fish are gone the best fisher/hunter learns to take them
  in early winter (40%, then the herd keeps off for 9 days, never below 8). Test runs: herd swings 11-16, ~3 taken a winter, dugout catch falls
  from ~900 to ~300-480 a year. The first skin becomes a float once a squall has been seen: a swimmer's chance of drowning drops to 35%.
  Answers it invites:
  - The dugout catch stays low for good with 12+ seals. A second dugout, nets (a craft that lands more per trip), or a bolder cull rule
    once the catch fails (keep 5 instead of 8) would answer it. Or the seals could move on if they are taken every winter for years.
  - Seal oil: blubber rendered in the potter's jars into lamp oil for the longest night (a warm light in the windows), or to proof the dugout.
  - Sealskin for more than floats: boots for the winter woodcutters, a skin boat (a curragh) once timber is scarce late game.
  - A pup taken in by the children as a pet that follows them into the shallows; or a "Seal" byname for someone who swam ashore twice.
  - Orca or a shark chasing the herd in once a decade (the seals scatter and the dugout stays in).
  - Spare skins go to w.hides (winter warmth); hides already wear out 40% a year, so the effect is small.
- Housekeeping: scripts/.deerpeek.mjs is an old committed probe and can go, and so can scripts/_bear.mjs, _sea.mjs, _seal.mjs,
  _seal2.mjs, _st.mjs and _race.mjs (the last visit could not delete files).
- The midsummer race is done (SIM_VERSION 57; w.fest.race {d, sx/sy start, ex/ey stake, lx/ly lane step, rs [[id, share run by 18:00]], win, nm},
  w.fest.rn, w.fest.rl {nm, y, a}; raceCourse/raceStart/racePos/raceEnd/raceWed in sim.js, RACE_* constants, raceNow() exported; deed 'r' and
  byname "the Swift"; raceStake() and OAK wreath in render.js). Positions are set by the hour (not walked), so runners do not wear paths.
  Answers it invites:
  - Other games at the same fire: a spear throw at a straw boar (the winner joins the next hunt), or a tug of war between the two ends of the village.
  - Far-isle guests could run too; a guest who beats the island's Swift is a story, and a rivalry for the next summer.
  - A fall on the course (a twisted ankle: a few days laid up), or an old Swift who keeps running past 30 and is beaten by a child.
  - The Swift as a runner in the sim: sent to call the hunters or the dugout home when a storm is called, or to wake the village in a raid.
  - The course runs over open grass; late game, when fields fill the land near the hearth, raceCourse may find no clear run and the race lapses.
    A kept green (no fields within N tiles of the fire) would save it and the dancing ground.
- The bear visit left render.js with two `const RCOL` declarations, so the bundled page threw a SyntaxError and showed nothing until this
  visit renamed the bear one to BEARCOL. build.mjs now compiles the bundle (node:vm Script) and fails if it does not parse; `node --check
  src/render.js` catches the same thing. Nothing yet runs render.js itself, so a runtime error in a draw function would still blank the page:
  a smoke test that runs one frame against a stub canvas would close that gap.
- Scarecrows are done (SIM_VERSION 58; w.crow.m [{x, y, f, d fright left, n turned, by, hd hide, t}], mk, mt, my, mv, mo, mnm, mat;
  learnScarecrow/scareTurn/scareSite/scareTask/scareDone in sim.js, SCARE_* constants; task 'crowman' (key zk, t.o index of a found-out one
  being moved or -1); drawScarecrows/scarecrowAt in render.js; yearly `crowTurned`). On the live world rook losses fall to ~30-60 grain a year.
  Because the children scare far less now, the flock no longer thins (CROW_THIN) and climbs toward 40. Answers it invites:
  - Late game 8 scarecrows cover only a part of 500+ fields; a second flock (or the gulls) would make them matter again.
  - Snowmen and scarecrows: the children dress a scarecrow in the Wolf-slayer's old cloak, or name them like the snowmen.
  - A storm could blow one down (it lies in the rows until someone stands it up again); the bear or boars could knock one over.
  - Scarecrows in the History good-years strip (crowTurned is recorded but not shown).
- Housekeeping: scripts/_scareprobe.mjs (runs the live world N years and prints rooks/scarecrow numbers) is a throwaway this visit could
  not delete; it can go with .deerpeek.mjs, _bear.mjs, _sea.mjs, _seal.mjs, _seal2.mjs, _st.mjs and _race.mjs.
- Whooping cough is done, as a problem only (SIM_VERSION 59; w.cough {k, n, d, all, lost, y, yd, end, who, nu nursing parent ids}, p.cg tick
  the cough ends, p.cgi had it; coughDay/coughs in sim.js, coughOpen/coughKept exported, COUGH_* constants; tech 'cough'; yearly `coughs`,
  `coughDied`; doorstep sprite in render.js). Only island-born people who never had it can catch it (p.mother != null or under 14); grown-ups
  catch it at 0.3x and never die of it. Seed 4242: an outbreak every 5-9 years, ~2 babies lost each at 100+ people. Answers it invites:
  - Honey and thyme: a spoon of honey in warm water eases the fits (the bees are there already); the healer could learn it after the first
    baby dies, halving the risk for a tended child, at a cost in honey.
  - Keeping the coughers apart: one house (or a hut by the woods) for the whooping children, so it does not reach the babies in other houses.
  - Far-isle guests bringing it at midsummer, or carrying it home (the far isle's children die, and its people blame Hais).
  - A mother who lost a baby to it could take the healer's basket later, or tell the cough tale on the longest night.
  - The parents sitting up lose sleep too: tired workers the next day, slower harvests in a bad outbreak.
- Housekeeping: scripts/_cough.mjs (live/seed cough probe), _bench.mjs and _oldsim.mjs (a copy of the old sim.js for a speed check) are
  throwaways this visit could not delete either; delete them with the older ones listed above.
- Standing stones are done (SIM_VERSION 60; w.stones {cx, cy, sx, sy, s [{k, y, n, nm, g grave id, t}], cur {x, y, px, py, k, ids, w, h,
  up, d, nm, g, ld}, n, y, hurt, at, nm, done}; STONE_RING slots exported with stoneOn/stoneSlot; the 37 tiles within d2 <= 10 of the
  centre are T.BUILD so nothing is built or sown inside; task 'stone' with t.pull; deed 's' shows in tales and graves). The ring has no
  effect beyond the haul and the feast. Answers it invites:
  - Midwinter sunrise: once closed, the village walks out before dawn on the shortest day and watches the sun come up between two stones
    (a yearly gathering like the tale night); the sky reader could count the year by it and time the sowing against late frost.
  - The midsummer dance or weddings held in the ring; far-isle guests who see it and want one of their own (or envy it).
  - A stone that topples in a storm or a wet winter, or a haul that breaks a rope on a slope and rolls back; a second outer ring or a
    heel stone once the first is closed, for a bigger island with more hands.
  - A byname for whoever hauls the most (the Stone-raiser), and stones in the History good-years strip.
  - The haul takes up to 10 of the grown-ups for 3-5 days and picks the strongest; late game at 200+ people it barely shows. Several crews
    at once, or bigger stones (more haulers, slower), would keep it a village event.
- Housekeeping: this visit could not delete scripts/_stones.mjs (stone haul probe) or scripts/_bench2.mjs (speed check with the stones
  switched off) either; delete them with the ones listed above. On this machine seed 777 runs ~1.6-1.8 s/yr at 150-270 people with or
  without the stones, so the slowness comes from the machine, not this change.
- Feuds are done (SIM_VERSION 61; w.quarrel {k, cur {a, b house ids, ai, bi, an, bn heads, d, why, n spats, f fights}, end, y, yf, f, m,
  br [bruised ids], cup}; quarrelDay/quarrelBegin/quarrelSpat/quarrelMend/quarrelGrave in sim.js, QUARREL_* constants; quarrelHouses and
  quarrelBruised exported; apart() blocks matches() across the two houses; techs 'feud' and 'peacecup'; thorn() in render.js). Only one
  feud runs at a time, and the sides are fixed by house id. Ideas it opens up:
  - A feud that does not end: one house packs up and builds a hamlet on the far side of the island (a second hearth, its own fields).
  - Blood-price: the house that struck the blow pays goats, cheese or hides, and the elders count it out at the fire.
  - Lovers across the thorn branch: a couple from the two houses meet in secret, or run off on the dugout to the far isle.
  - Feuding houses will not help each other: no hands at each other's roof-raising, separate harvest crews, a slower village.
  - Far-isle guests taking sides at midsummer; or the far isle as the other party, with a feud between whole islands.
  - Tales: the eldest tells the story of the first feud and the first peace cup on the longest night.
- Housekeeping: deleting files is still blocked on this machine, so scripts/_*.mjs and scripts/.deerpeek.mjs are all still there.
- Incomers are done (SIM_VERSION 62; w.inc {n households, p people, y, on day due, lean, cur boat {.., st 'in'|'beached', gs [{nm, sex, a,
  r 'f'|'m'|'c'}], k 'house'|'pair'|'widow', why, d, nm, ids}, last}; p.fi year came over; incBoat exported; drawInc and the shell bead in
  render.js; yearly `came`). Once ashore they are ordinary islanders; nothing else treats them differently yet. Ideas it opens up:
  - Strangers' ways: the newcomers keep a far-isle custom (a different midsummer song, shell beads, a way of smoking fish) that the island
    slowly takes up, or a skill Hais lacks (weaving, a better net) arriving with them as a new tech.
  - Distrust: in the first years their house is the first one blamed when comb or grain goes missing (a feud seed tied to p.fi), until a
    marriage or a shared hardship settles it.
  - Kin on both shores: a household with family left behind makes the far isle less likely to raid (like isleWed), and the guests at
    midsummer ask after them by name.
  - A crowded Hais (70+) turns them away with a sack of grain; the far isle remembers who was refused.
  - The runaway pair: the girl's father paddles over at midsummer to fetch her back.
- The bear pit is done (SIM_VERSION 63; w.bear.pd/pit/kl/skin, b.vp/b.pit on the beast; pitSite/pitTask/pitDone/pitCover/pitStep/pitKill/
  pitChild, PIT_* in sim.js; tech 'bearpit'; pit is a BUILD tile). A wary bear (C.wise, remembered in last.wise) can dodge it for years.
  Answers it invites:
  - The bearskin: worn by the one who took it (like the wolf cloak), or laid on the eldest's bed so the old stay warm in cold snaps.
  - Bear's grease for the healer (wounds heal faster) or for the dugout seams; claws strung as a necklace worn at midsummer.
  - A fence of thorn round the pit after a child falls in, or the children taught a rhyme about it in the winter tale.
  - A wary bear that keeps dodging could earn a legend ("the bear that cannot be taken") told on the longest night.
  - Boars or a lone wolf could also go into a covered pit; the far isle could ask for a bearskin as a peace gift.
- Spinning and the loom are done (SIM_VERSION 64; w.loom {id, nm, k, at, by, h, y, wv, b, n, yb, wo, cv}; learnLoom/loomDay/loomTask/
  loomDone, loomAt/loomCover/spinning exported; drawLoom/loomRect in render.js). Hair comes only from goats, and the herd is capped near 14,
  so a big late-game village cannot cover every bed. Answers it invites:
  - Sheep (a ram and ewes off a far-isle boat, or traded for a bearskin): wool, many times the hair a goat gives.
  - Flax in a wet field by the spring: linen for shirts and sails, retted in the stream (a smell, a new field kind).
  - Dyes: woad blue, onion-skin yellow, madder red; dyed cloaks for the midsummer dancers, a coloured shirt per household on the sprites.
  - A sail for the dugout (faster trips to the far isle, or a second, bigger boat); fishing nets instead of lines.
  - Cloth as a gift or trade with the far isle; a blanket sent home with hungry guests; a shroud for the dead in the burying ground.
  - A second loom once the village passes ~20 houses, or girls apprenticed to the weaver (a byname, "the Weaver").
  - Moths in the blankets in a damp year, or a winter fire in the weaver's house that takes the loom and the web.
- Lovers across the thorn branch are done (SIM_VERSION 65; quarrel cur.lv {f, m, fn, mn, fh, mh, d, n, on, x, y, at, s, k, go}, w.quarrel.el
  {f, m: {nm, sex, b, mo, fa, cg}, y, an, bn, w}, pr [f, m] promised, ran, back; drawTryst/trystNow in render.js). Young islanders pair
  off at 17 within months, so single teens are rare; that is why the love feud is chosen at quarrelBegin rather than waited for. Answers it invites:
  - A child of the secret match born before the bowl is shared (talk at the spring, the grandmothers come round).
  - The runaways' child, raised on the far isle, could carry far-isle ways home (shell beads, a song, a better net).
  - A pair caught at the stones could be blamed for a stone that falls or a bad harvest ("they have angered the dead").
  - The tale on the longest night: the eldest tells of the pair who ran off and came home.
  - Lovers could use the island's own dugout if no guests come, and the island goes without it until they bring it back.
- Housekeeping: scripts/_love.mjs and scripts/_love2.mjs (lovers probes) also could not be deleted. Earlier: deleting files is still blocked on this machine; scripts/_loom.mjs (loom probe) joins the scripts/_*.mjs and
  scripts/.deerpeek.mjs that should all be deleted. check.mjs ran 1.5-2.5 s/yr here on all three seeds; verify on the live world 866 ms/yr.
- Storm tides are done, as a problem only (SIM_VERSION 66; w.surge {n, k, y, yt, s salted now, g driftwood, b dugouts, last, lv level, nm, at};
  f.sa wet days left, f.sw; seaReach(w) in sim.js rebuilds genesis heights and gives each tile the lowest sea that can run to it, cached,
  never saved; surgeDay/saltWash, SURGE_*/SALT_*; surgeWet exported; drawTide/saltAt in render.js). Village fields start at height ~700
  and the tide reaches 230-360, so early on only the beach suffers; coastal fields from ~Y40 do. Answers it invites:
  - Tide lore: the sky reader learns that a storm at new or full moon brings the sea up, and the dugout is hauled up to the houses on
    those nights (sky lore and moon lore already exist; this would close the dugout losses).
  - A sea bank: a turf-and-stone dyke along the low edge of the fields, built a stretch each winter; it raises the level the sea must reach.
  - Seaweed: the wrack line is hauled up in baskets and spread on the fields (like goat muck, a yield bonus), giving the tide a gift too.
  - Salt pans: sea water left in clay pans on the rocks to dry; salt for curing fish and meat, for the cheese, or to trade with the far isle.
  - Samphire and sea beet on the salted ground as a famine food; a salt-tolerant grain (barley) brought by incomers for low fields.
  - needFields still counts salted fields as if they will crop, so the village does not clear more land after a big tide; a lean year
    after one could make it clear inland fields, adding to sprawl.
- Housekeeping: scripts/_surge.mjs and scripts/_surge2.mjs (tide probes) could not be deleted either. check.mjs here: 20261114 2.2 s/yr,
  777 2.7 s/yr at ~390 people, 4242 1.5 s/yr; verify on the live world 934 ms/yr.
- Ale is done (SIM_VERSION 67; w.ale {id brewer, a jugs, v vat ready day, hh harvest homes, hd/hy this year's, wa cups for water, ws};
  aleAt/aleNight/brewing exported; learnAle/aleDay/brewTask/brewDone/harvestHome/alePoured/aleWater, ALE_* in sim.js; quarrelHomes() and
  quarrelBegin(..., ale)/quarrelSpat(..., ale) for ale-started and ale-fuelled feuds; drawVat/drawVatFroth/vatAt and the straw figure by
  the hearth in render.js). The harvest home falls anywhere from summer day 1 to late autumn, whenever no field is still growing. Answers it invites:
  - A drought drains the jugs in days (0.5 a head a day, one 20-jug vat every 4 days). A second vat, or brewing ahead when the spring runs low.
  - Drunkenness: a reveller who wanders off from the harvest home into the fog or the woods (the search party), or falls in the fire.
  - Ale for trade with the far isle at midsummer (jugs for hides), or as the wage for helping raise a house.
  - Barley as a second crop for brewing, sown on the low or salted ground (ties to the storm tides).
  - Bog myrtle or hops from the woods, found by the healer: ale that keeps through the summer (ALE_SOUR drops).
  - The straw figure could be ploughed into the first furrow in spring (a sowing rite), or burnt on the midsummer fire.
- Housekeeping: scripts/_ale.mjs (ale probe) could not be deleted here either; verify on the live world 931 ms/yr with ale.
- The night at the stones is done (SIM_VERSION 68; w.vigil {n sat, r ran, k nights, d, y, nm, at, cur {d, on [{id, x, y, nm stone for}],
  ld eldest id, ln, ran [names]}}; p.vg year sat, p.vr times ran; vigilFire/vigilOn/vigilWas exported; vigilShy blocks matches()).
  Lovers go to the beach instead of the stones on a vigil night. Answers it invites:
  - The youth at the stones sees the lovers across the thorn branch (or the far-isle raiders' dugout on a dark night) and has to choose
    whether to tell.
  - A vision: one who sits it out comes home with a dream the eldest reads (a good harvest, a death, a name for a newborn).
  - The sat-it-out could take a grown name or a first spear; the hunters take only those who have sat it out.
  - A youth who runs twice is teased into a feud seed between houses, or slips off on the far-isle boat for shame.
  - The winter tale: the eldest tells of their own night at the stones, or of the first one who ran.
  - Incomers' children who sat the far isle's own rite instead (a night on a sea stack, a swim) and refuse to sit Hais's.
- Housekeeping: scripts/_vg.mjs (vigil probe) could not be deleted either; it is gitignored like the other scripts/_*.mjs.
- The well is done (SIM_VERSION 69; w.well {d, h, yr, nm, at, n, c, hit, sp, bl}; the spring level w.spring.l may now go below 0, down to
  -d*WELL_RING; wellDeep/wellWork/WELL_DEPTHS exported; waterNow() in render.js feeds the Spring/Well row and the spring/pool tooltip).
  Once it is 4 rings deep, failures come back past ~55 people (draw grows with pop). Answers it invites:
  - A second well on the far side of the village once it is crowded (halves the draw on each), or a cistern of clay jars filled in winter.
  - Bad water: a dead rat or a lamb fallen into the well, a fever that follows (the healer reads it; a wattle cover over the shaft).
  - A child who falls in, and the rope rescue; a well-dressing at midsummer, flowers on the well head.
  - The well as the gossip place: feuds started or mended at the well (quarrel spots already include "by the spring").
  - The spring row shows the level as % of the whole depth; a small level gauge drawn on the well head would show it on the map.
- Housekeeping: scripts/_well.mjs and scripts/_peek.mjs (well probes) could not be deleted either (gitignored).
- Castaways are done (SIM_VERSION 70; w.wreck {n, s saved, dr dead, last, cur, hulks[], tl, lo}; p.cw tick carried in, p.cf tale index;
  wreckStorm/wreckSeen/wreckHour/wreckReach/wreckLift/wreckHome/wreckDay/wreckAct, WRECK_* in sim.js; wreckNow/wreckFrom exported; task 'wreck';
  deed `c`; drawWrecks/wreckAt and the carried figure in render.js). The old invisible "X, a castaway, washes ashore" event at the hearth
  now only fires below 12 people (the empty-island safety net). In winter the cold often wins (life 12-23 h from midnight, the walk
  takes 6-9 h after the 07:00 find). Answers it invites:
  - A beach walk at first light after every autumn gale (or the dog finds them): finds come at dawn instead of 07:00, fewer die of cold.
  - The castaway's tale is a seed: a square sail of stitched hides (faster dugout, reach the far isle in a day), whale-oil stone lamps
    (light for the loom on winter evenings), amber beads to trade with the far isle.
  - A castaway's own people come looking a few years later: a strange boat off the point, friendly or not.
  - The castaway brings a sickness the island has never had (like the cough, but for everyone).
  - Planks of split oak are better than adzed logs: a plank boat once the island has a castaway who knows how.
  - The Nameless graves could get a carved post on the beach where they were found.
- Housekeeping: scripts/_wreck.mjs (wreck probe) could not be deleted either (gitignored).
- Lying snow is done (SIM_VERSION 71; w.lie {d 0..LIE_MAX, t, f}; LIE_FULL/LIE_MAX exported; snowCover/scenePal/tilePal and the BARE
  winter palette in render.js; only grass, sand, trees, stools, paths, ash and field ground are drawn per tile, everything else
  switches on the scene palette at half cover). Snowmen need depth >= 3 and slump in a thaw. Answers it invites:
  - Footprints and tracks in fresh snow: wolf and deer trails the hunters follow (hunts go better the morning after a snowfall).
  - Deep snow slows walking off the paths (like fog) and keeps the goats in the pen on hay.
  - Snow on roofs: a heavy fall can break an old roof; houses shovelled off; drifts against the lee walls drawn on the map.
  - A sledge: children on the slope, and later timber and stone hauled on runners over the snow.
  - Meltwater in the thaw tops up the spring (SPRING_GAIN from lying snow) and floods the low fields if a storm tide follows.
  - Snow could fall in late autumn or early spring in rare cold years (WX_ODDS change; drifts the sun cannot reach).
- Speed: check.mjs at 100 years ran ~1.9-2.3 s/yr averaged over the whole run here (pop 243-337 at Y100); the live world verifies at
  ~1.1 s/yr. Worth a profiling pass on late-game years before more per-hour systems are added.
- Housekeeping: scripts/_lie.mjs (snow probe) could not be deleted (gitignored).
- Tracks in the snow are done (SIM_VERSION 72; w.trk {pr [[id, x0, y0, x1, y1 quarter tiles, kind, tick]], n, t, k, wl, ww};
  TRK_* and trkFresh/trackHour/trackRead/trailOf in sim.js, drawTracks in render.js). Wolf warnings set fauna.fear for the day.
  Answers it invites:
  - At year end the herds sit just under the hunting floor (2 wolves, 2 boars, 3 deer vs HUNT_KEEP 3, DEER_KEEP 4) on every seed:
    spring young are hunted back down by autumn, so a winter hunt on a trail is rare (4 in 40 years on seed 4242). A winter that
    starts with a bigger pack (a wolf crossing the ice from the far isle?) would put trail hunts on screen.
  - Follow a trail to the den: after a warning, two hunters track the pack home through the snow and find the den moved closer.
  - Children's footprints and the trodden black paths could be drawn the same way; a lost child found by following prints.
  - w.trk.ww (where the last warning was) is saved but not drawn yet: a marker or tooltip on the map there.
- Speed, measured properly: this machine runs the job under a 50% CPU quota (cgroup cpu.max 50000/100000), so wall-clock
  timings from check.mjs and verify.mjs are about 2x real. On a seed-4242 world at Y85 (223 people) real CPU was ~1.8 s/yr
  including GC and compiler threads (wall 3.6 s). Use process.cpuUsage() when benchmarking here. The cost is spread over act()
  (~45%, every person every hour), pickTask (~12%) and GC (~15%); there is no single hot spot left. Sleepers at night still run
  the whole of act() each hour, which is the obvious next cut.
- Housekeeping: probes scripts/_prof, _top, _lines, _shape, _inst, _heap, _gcsum, _gct, _spike, _cg, _trk.mjs and
  scripts/.prof/ could not be deleted (gitignored).
- The thorn fold is done (SIM_VERSION 73; w.thorn {b loads, n, k turned, y, nm, at}; learnThorn/thornDay/thornTask/thornDone/thornTurned
  in sim.js, THORN_* constants, THORN_FULL exported; task 'thorn' keys tf0/tf1; thornRect/drawThorn/thornAt in render.js). Pen losses
  on the live world drop from ~1 a year to ~0, so wolves at the pen are now mostly solved. Answers it invites:
  - Hungry wolves shut out of the pen: with deer scarce and the goats out of reach, a bold winter wolf could turn on the dogs, the
    hearth-side woodpile workers, or the far fields at dusk.
  - A wolf caught in the brush: now and then one is tangled at dawn and the hunters finish it (a pelt, a story, a byname).
  - Fire: a dry heap of cut thorn by the pen is tinder; a spark from a smudge fire or the kiln could set the pen alight.
  - The fold could grow into a living blackthorn hedge (slips heeled into the brush), with sloes for the autumn store and sloe mead.
  - Housekeeping: scripts/_thorn.mjs (live-world probe) could not be deleted (gitignored).
- Tired soil is done (f.sl 0..100, SOIL_* in sim.js; muck now puts back up to 15, nearest the pen first; once muck
  is known no new ground is broken while stores hold half a year, and at most 3 + pop/10 new fields a year).
  Answers it invites:
  - Crop rotation: beans or vetch on a tired field one year in three (puts strength back, a second crop to eat).
  - Folding the goats on the far fields over winter (muck dropped where it lies, no carrying), once the thorn fold allows.
  - Seaweed carried up from the beach after storms as muck for the fields nearest the shore.
  - Salt from storm tides could tire the soil as well as killing the crop.
  - A deliberate fallow: leave the worst field unsown for a year when the stores are deep.
- Storm weed is done (SIM_VERSION 75; w.muck.wr, f.wk, WRACK_* and wrackStrand/wrackStorm/wrackTask/wrackDone in sim.js;
  wrackTiles/drawWrack/wrackAt in render.js; probe scripts/_wrack.mjs). On Hais every field lies 13-16 tiles from the sea, so
  each basket is a day's walk. Answers it invites:
  - A sledge or a pair of baskets on a yoke (two fields a trip), or a weed heap by the fields that rots down over winter.
  - Fields broken on the shore side once weed is known (findFieldSite could favour ground near the strand).
  - Children sent down to gather it with the waders; gulls and flies over a big heap; a stink if it lies by the houses.
  - Weed as winter fodder for the goats when the snow lies (they eat it on real islands), so fewer goats starve or go thin.
  - Burnt weed ash (kelp) for the potter's glaze, much later.
  - Housekeeping: scripts/_wrack.mjs, _wrack2.mjs, _wrack3.mjs (probes) could not be deleted.
- Trades are done (p.sk skill, p.skb teacher, T.ap apprentice, T.gn generations in the line, b.tr house known by it,
  potShed + moveKiln). Answers they invite:
  - Town 2 can read skill: a master potter's spare jars, a master weaver's spare cloth are what the house swaps.
  - Skill for the healer (fewer fevers lost), the herder (more kids, less foot rot) and the dugout paddler.
  - A grudge when the trade skips the family (the master's own child passed over for a more skilled apprentice).
  - The shed and the kiln are drawn on any free tile next to the house; a shared yard behind trade houses would
    keep them tidier as the village fills in.
- Swaps between houses are done (w.swap; b.gd { j, c, a } goods in each house, b.gp/b.gq grain and cheese put by in
  trade houses, b.sd/b.dk; swapTask/swapTrade/swapDay/pantrySupper/houseGuard in sim.js). Answers they invite:
  - Ale is most of the flow (a jug per house per bitter night). Jars and blankets only move when a house is new or one
    breaks or wears. Smoked fish, honey or hides as more swap goods would make it more even.
  - Prices are fixed (SWAP_PRICE). Town 3 could make them follow scarcity: dear ale in a thin year, cheap jars when
    the stack is high. Skill could raise the price of a master's work.
  - Favours ("a day at the harvest") are counted (w.swap.f) but never called in. The trade house could later ask for
    hands on its own fields, or a house that owes too much could fall out with it (a quarrel cause).
  - In a hungry spring the trade houses eat from their own store while the rest go short: a source of envy or a
    quarrel, or a trade house that shares its store out could win goodwill.
  - The landing (Town 3) could take a trade house's spare goods once every house has what it wants.
- The trading jetty is done (w.land; tech 'landing'; tasks 'jetty', 'barter'; p.am amber; yearly `boats`, `traded`).
  Answers it invites:
  - Hides are hardly ever bought: hunting keeps w.hides above homes + 2. Cloaks, beds or a tanner could raise the want,
    or the far isle could start asking for hides back in a thin year.
  - Market day (Town 4) can hang off it: the boat that comes nearest the full moon stays the night and lays out on the
    green by the hearth instead of under the lean-to.
  - Salt runs out by winter (0.05 a day, at most 8 bought on hand). A salting day after the autumn kill, or salted
    cheese that keeps through the winter, would make it count in the hungry months.
  - The far isle's harvest (w.land.fq) is rolled each summer. It could follow the island's own weather instead (a
    storm summer here is a storm summer there), and a run of thin years could bring more incomers.
  - A storm while a boat is tied up could smash the jetty (w.land.b back down) or keep the traders the night.
- Market day is done (w.mkt, SIM_VERSION 79; mktHour/mktOpen/mktVisit/stallTask in sim.js; task 'stall', swap tasks
  with mk, q 'b' for just looking; yearly `markets`, `mswaps`). Answers it invites:
  - Most houses come only to look (they are already stocked). Cheese, honey, goat hair or hides could go on the
    trestles too, so there is more to buy; a herder's or beekeeper's trestle.
  - The far-isle traders could buy straight off the island trestles (a blanket or a jar for a hide), not only through
    the one haggler.
  - Market day is a natural place for matches, quarrels and making up (the peace cup), and for the town crier / the
    eldest to give news. Town 5's meeting hall could stand on the green beside the trestles.
  - On worlds where the jetty is far from the hearth the far isle walks a long way up; a path from the jetty to the
    green (trodden faster on market days) would show the trade route on the map.
- The street and the hall are done (w.street: x0/y0/dx/dy/len/n, hall hx/hy/hp/hb, nt/nc; tile T.ROAD; streetPlan,
  streetPlot, streetDay, streetTask, hallAt in sim.js; tech 'street'). Answers they invite:
  - The street is one straight line. When it is blocked (stones, fields, shore) a second street could branch off
    at right angles from its far end or from the hearth on the other side, so the town becomes a crossroads.
  - The tiles between the hearth and the first stretch are left as they are (houses or fields stood there). If one
    of them is ever cleared (a house burns, a field is given up) the street could be joined to the hearth.
  - The hall stands empty most of the year. It could hold the market in rain or snow, the harvest home, a wake for
    the dead the night before burial, or the incomers' first nights instead of sleeping "where there is space".
  - A hall fire could catch the thatch on the longest night (sparks, a packed hall), giving the wildfire code a
    reason to reach the village.
  - Houses along the street are closer together than the old ring: crowding there could spread fever and cough
    faster, and neighbours on the street are the natural people to fall out (feuds) or marry.
  - The street drives straight through woods on some seeds; the trees on the plots go to timber. A visible "town
    edge" (a fence or ditch at the far stake) would show where the village ends.
- The wake is done (w.street.wk, nw, wl; wakeCall/wakeHour/wakeText in sim.js; task 'wake'). Answers it invites:
  - Most wakes in the live-world probe are for babies under two. Infant deaths look high: a midwife, the healer
    sitting with new mothers, or warmer houses for winter births could bring that down (check the yearly history).
  - Quarrellers who both sit up at a wake could make up there (quarrelMend), the way they do on the longest night.
  - The dead could be laid out on a bier in the hall (seen through the door) and carried down the street to the
    burying ground next morning in a small procession, instead of everyone walking there on their own.
  - What is said at a wake could be remembered: the line becomes a tale choice for later longest nights.
- The midwife is done (w.heal.mw {n births, v visits, y yearly, l newborns lost}, p.mw last day looked in on;
  NEWBORN_RISK/INFANT_RISK/MW_GUARD in sim.js; yearly `infants`, `mwSeen`). Answers it invites:
  - There is no danger to the mother at all. A small childbed risk that the midwife cuts would give births weight.
  - The healer is one person: a newborn on the far side of the street can wait while she gathers herbs or
    tends the sick. An apprentice midwife (a daughter of the healer, like the craft apprentices) could share it.
  - Most deaths under two after the first 40 days are now fever and whooping cough. Goat milk or cheese for
    weaned babies, or keeping babies away from a coughing house, would be the next link.
  - A baby who lives past forty days could be named at the hearth (a naming day), instead of named at birth.
- Speed: on an idle machine seed 4242 runs ~1.9 s per year at ~200 people around Y80 (check.mjs averages
  ~2 s/yr over 100 years). That is above the 1.5 s target and was so before the midwife; worth a profiling visit.
- Trades are done (w.jobs; p.tr, p.ty, p.sk[farm|wood|build|fish|hunt|herd]; jobTask/jobFirst/jobHands/jobPractise,
  thatchTask in sim.js). Follow-ups:
  - Woodcutters keep the pile at 1.5x woodTarget, so timber reaches 3000-4000 by Y100 on test seeds. Part 2 (woodyard,
    firewood vs seasoned timber) should give that wood a use or slow the felling.
  - Fishers practise far more often than anyone (about 200 casts a year) and the beach is everyone's fallback. A fisher
    trade could own the shore once the dugout or nets come, and others fish only in lean times.
  - The spring change of trade rarely fires (gap must be 1.5 people each way). A widow or a hurt hunter could change
    trade too. A craft master's apprentice could keep their work trade until the craft passes to them.
  - A skilled builder's houses could last longer between roofs; a master farmer could read the soil and leave a
    tired field fallow before it fails.
  - Fresh thatch (b.th) holds a storm roof half the time. Could be drawn as a paler gold roof for a year.
- Woodyard is done (w.wy: lg logs, fw firewood, gr green stacks [[day, n]], sh woodshed; p.lg logs on the shoulder;
  fuelOf/burnFuel/logsIn/fuelIn in sim.js; seasoned timber is still w.timber). Answers it invites:
  - Green timber could be used in a hurry (a storm-torn roof, a house for a couple waiting) at the cost of a roof that
    sags and needs mending sooner.
  - Seasoned oak for the dugout and the hall posts (longer seasoning), hazel rods for fences straight from the copse.
  - A woodcutter could take a child along to carry the small stuff; a sledge or a hand cart once the street is laid.
  - The firewood stack could catch from a spark in a dry summer (ties into the wildfire).
  - Charcoal burning at the yard for the kiln (hotter firing, fewer cracked jars).
- Making room is done (homesDay: couples under two roofs come together; a full house with a young couple sends one
  grown, unpaired housemate out; p.lv; yearly leftHome/joined). Probe findings on what still holds births back (live
  world, 10 years): ~1/3 of eligible woman-days are the 2-year spacing, ~1/4 are single women (few men of the right
  age on a small island), ~8% the food bar (food < pop*250 right after winter, though harvests are big). Ideas:
  - The food bar could look at the coming harvest or at the stores after the harvest, not the spring low.
  - Widows and widowers could remarry more readily; a matchmaker at midsummer or the far isle's boat.
    (Done for "nobody on the island to marry": word over the water at the jetty. Still open: the 14-year age gap
    rule in matches() keeps older widowers from marrying young islanders; a dowry or bride-gift in hides or amber
    could pay for the match, and the answer could depend on the far isle's harvest year L.fq.)
- Word over the water could go the other way: when Hais is crowded and the far isle sends word, a grown islander
  could go over to marry there (w.isle.gone already exists), and families on both shores could visit each other.
- check.mjs on seed 20261114 averages ~3 s/yr over 100 years at ~300 people, well above the 1.5 s target; a speed
  pass is due.
  - Houses with a loft or a lean-to (HOUSE_CAP 6 -> 8) once the woodyard has seasoned timber to spare.
  - Grown children who left could still eat at their mother's fire, and visit; old parents could move in with a child.
  - Couples have still been found under two roofs; the cause is unknown (maybe an old migration or a rare pairing path).
- Speed findings (seed 20261114 saved at Y95, ~320 people): on this host wall time is ~2x CPU time, so check.mjs
  ms/year overstates the cost. The same year costs ~5 s CPU in a fresh process but ~1.3-1.8 s once V8 is warm: act,
  pickTask, finish and swapTask are recompiled 10-30 times in the first year ("Maps became deprecated", "dependency
  change": const fields turning mutable, Smi x/y turning double). personShape already fixes key order; giving x/y/px/py
  a double from the start, or splitting act into smaller functions, might cut the warm-up. Measure with
  process.cpuUsage(), not wall time.
- Fostering is done (childrenHome: a little one goes back to a living mother with room; a house with nobody 16+ gives
  its children to kin, else to the house with room; p.fo, p.fy; yearly `fostered`). Follow-ups:
  - A baby under two whose mother dies could need a nursing mother (a woman with a child under two) or goat milk, or
    face the infant risk doubled.
  - Foster children could take the fosterer's trade, or be named "foster-son of X" in tales.
  - The old (60+) living alone could move in with a grown child, and be looked after in bitter weather.
  - Teenagers 14-15 left alone keep their house; they could be fostered too if it matters.
- Yard fire is done (w.wy.fi, sk, fn, fx, fb trough, fl; yardFireHour/yardFight; a wildfire beside the yard lights it,
  sparks from the yard light the woods). Follow-ups:
  - A summer fire can leave the firewood short going into winter; the yard could send everyone to cut and split in
    autumn after a fire (a "wood bee"), or the houses could keep a small stack of their own by the door.
  - The woodshed burns with the yard; a stone or turf-roofed shed, or moving the seasoned timber away from the
    firewood, would stop one fire taking everything.
  - Sparks from the kiln on firing days or the midsummer bonfire could also catch the yard.
- Births probe (live world, Y18-21): the food bar in lifeAndDeath (food < pop*250) blocks ~30% of eligible
  woman-days, always the months before harvest, though harvests refill stores to 450+ days. Looking at days left to
  the harvest instead would lift births without making food tight.
- Causes of death are now told (quietDeath; yearly `old`, `mishaps`). Answers they invite:
  - Elders past 55 could step back from heavy trades (an "elder" role: minding children, teaching the trade,
    sitting with the sky-reader), so old age shows in what people do, not just when they die.
  - Mishaps at a trade could fall more on the unskilled (p.sk), so practice keeps woodcutters and fishers alive.
  - Children drowned in the spring pool could lead the elders to fence it or set a child to watch the little ones.
  - The deaths line could be a small stacked bar by cause (infant / old / sickness / beasts / sea / cold).
- Births now follow the harvest calendar (birthBar: days to HARVEST_DOY 80 + 90 cushion, 160 after a dry spring, capped
  at 250; birthWait/harvestIn exported; Grain row shows days a head and the lean gap). Correction to the births probe
  above: on the live world stores at the spring low are only 45-65 days a head (harvests are big, but rats, ale, swaps,
  trade and spoilage eat most of it by spring), so the lean gap is real. `scripts/_births.mjs [years] [live]` prints
  per year: births, the lowest days a head and when, harvest day, ready mother-days and how many the bar blocked.
  Answers it invites:
  - A real hungry gap: in a year when the stores will not reach the harvest, rations could be cut early (half bowls
    in late spring) rather than running out, and the eldest could send everyone to the shore and the woods for wild food.
  - Where the grain goes between autumn and spring is worth a ledger (rats, ale, swaps, far-isle trade, spoilage) on
    the Grain tooltip; brewing could pause when the stores look short for the spring.
  - An early crop (beans or a spring barley ripening ~day 50) would close the gap and give the bees and soil something.
- Food ledger is done (w.stats.gl booked by gl(w, k, n) at every change to w.food; yearly `led` {h,f,m,w,k in;
  e,r,t,a,x,g,s,d,b out; o = anything unbooked, 0 so far}; history chart #fband). Any new code that adds to or takes
  from w.food should call gl() too, or the 'o' remainder will show it. `scripts/_ledger.mjs [years] [seed]` prints it.
  What it shows, and answers it invites:
  - Rot is the biggest loss: 2,400-3,800 a year on Hais (15-20% of what goes out), 10-14k by Y29 on seed 4242 when
    stores pile far past the granaries. More granaries when the rot shows, or the eldest cutting fields once stores
    pass a year's need, or pickling/salting, would turn it into something.
  - Goats eat 1.5 grain a day each all winter (~1,750 for 13 goats) and give ~1,300 milk; hay cut from the meadows in
    summer could feed them instead of the stores.
  - A Grain row hint ("last year a fifth of the food rotted") could lift the ledger onto the main panel.
- verify.mjs on this host: the live world now runs ~1.5 s/yr wall time at 40-85 people, right at the limit, on a busy
  machine (CPU time is about half of wall). The speed pass noted above is getting urgent.
  Update (Y22 visit): before any change verify read 1550-1600 ms/yr wall at ~790 ms/yr CPU with load average 0.24 on
  12 cores, so the gap is a CPU quota on the host, not other load. Running two sims at once doubles the wall time.
  Profile (15 live years): act ~49% inclusive, pickTask ~21% (jobTask 14%, fish 12%, jobFirst 10% of it), GC ~12-15%,
  step's own line calling act ~8-12%. Task objects come in many shapes, so every t.k / t.x / t.h read is megamorphic;
  one shared task shape ({k, key, x, y, h, b, q, ...} always in the same order), like personShape, is the likeliest
  big win. `scripts/_prof.mjs`, `_incl.mjs`, `_under.mjs <fn>`, `_lines.mjs [fns]` were the probes used.
- Hay is done (w.hay; hayTask/hayEat/hayDay; HAY_TILE 30 goat-days a mown tile, stack filled to 100 days a goat).
  Answers it invites:
  - The goat cap (goatCap: grass/12, max 14) could follow the hay instead: as many goats as the stack can winter.
  - A wet summer with few dry days could leave the stack short, and the goats back on grain; a hay-fire from a
    stack put up damp (it heats inside) would be a fitting summer hazard next to the woodyard fire.
  - Hay could bed the sick fold and the pen in a wet spell, slowing foot rot.
  - The deer meadow and mown grass could compete: deer grazing the aftermath, hunters waiting by the stack.
- Speed pass 2 (Y25 visit): verify had reached 1649 ms/yr wall on the live world (CPU ~1100 ms/yr; this host runs at about
  half a core, so wall is ~2x CPU). Now ~1350 ms/yr wall, ~930 CPU, same fingerprint. Findings:
  - GC is small (~10 ms/yr of scavenges); most of the "garbage collector" share in a profile is loading the save.
  - About 15% of CPU is V8 compiling in the background (`node --single-threaded` runs ~17% faster). act() alone was
    recompiled ~45 times in 6 years, mostly "wrong map" deopts: task objects come in ~15 shapes, and w.wx / w.smudge
    gain keys over time. One task maker with a fixed key order ({k, key, x, y, h, b, q, f, o, ...}) and full shapes
    for w.wx, w.smudge, w.watch would cut that further.
  - Any object read every hour must never see `delete` (it turns into a slow dictionary) and should be created with
    every key it will ever hold. The lookup cache in cacheOf() now lists its keys: add new cache keys there.
  - Probes: `scripts/_bench.mjs [runs] [years]` (fresh processes, CPU and fingerprint), `_opts.mjs` (optimize/deopt
    counts), `_deopt.mjs [years] [n] [fns]` (deopt reasons by source line), `_self.mjs` / `_lines.mjs` / `_under.mjs`
    (read a --cpu-prof profile), `_shape.mjs` (keys outside the shared shapes), `_pk.mjs` (pickTask outcomes; needs a
    temporary counter). pickTask runs only ~28k times a year on Hais (half of them end idle), so the per-hour path
    in act() and walk() is where the time is.
- Damp in the stores is done (w.damp {y, ys, ly, lys, ts, m}; dampOf in quarters of the base rate; JAR_SPOIL 0.25;
  yearly `keptDry`). What the probe showed, and answers it invites:
  - Jars save only ~400-700 a year on Hais: POT_MAX 60 jars hold 6,000 at most. The real loss is the open heap over
    granary room (SPOIL_OPEN 0.2%/day): 5-20k a year in a 15-year live probe as stores pass 20-30k. needGranary stops
    at 1 + pop/12 granaries; letting it follow the open heap, or a pit store / clamp for the surplus, would cut it.
  - Wet weather could also slow the harvest (sheaves left standing in the rain sprout), and a bad damp year could send
    the potter to fire more jars (POT_MAX following the stores).
  - A smoke loft over the hearth (grain dried in the smoke) would be a fitting next store.
- Verify margin (Y25 visit): the live world runs 1300-1540 ms/yr wall on this host from the trajectory alone (650-760 ms
  CPU); a different random path through the same 15 years moves it ~15% (a fever plus a feud in one autumn costs
  ~500 ms). Sample profiles are unreliable here: the host throttles, so single samples stretch to 90 ms. One shared task
  shape is still the way to real headroom.
- Rationing is done (w.ration {s, d, ld, n, m, lo}; rationPlan/rationDay/bowlWord in sim.js; yearly `rationed` and
  `starved`). The famine path (verify's own rng path: 50 of 81 starved in spring Y34) now runs 260 + 76 days on
  four-fifths to nine-tenths bowls and nobody starves; 10 rng paths over 15 years had 0 starvation deaths. Answers it invites:
  - The dogs and goats still eat full grain shares while the people are on measured bowls (~1,400 a year). Cutting the
    dogs' bowl, or killing an old goat for the pot in a rationed winter, would be the next lever.
  - A lean year could send word to the far isle for grain (w.isle kin), or set the potter to fire fewer jars.
  - Harvests stay flat at ~20-30k while pop grows 50 -> 90: the fields stop growing with the people. Worth a look.
  - Verify margin: without the famine the verify path keeps ~94 people instead of ~49, so it now runs ~1450-1490 ms/yr
    wall (CPU ~735 ms; this host runs wall at about twice CPU). act() is ~60% of the step; a shared task shape or a
    night fast path for sleepers at home is the way to headroom. Idle adults resting 4 h instead of 2 gave nothing.
- Hay in the swath is done (w.hay.w swaths {i, v, d, s}; wt/hd damp stack heating; fn/fb/ft stack fires; HAY_HEAT 0.25).
  Answers it invites:
  - After the first stack fire, the herder could learn to test the stack (a stick pushed in, pulled out hot) and pull
    the hot middle apart in the day, or build small cocks in the field that shed rain, so swaths lose less.
  - Rooks or deer on the lying swaths; children set to turn the hay with forks (a summer job for 8-13 year olds).
  - A burning stack throwing sparks onto the pen wattle or the thorn fold, like the woodyard fire.
- Children turning the hay is done (task 'turn', TURN_AGE 7, swath s.t; w.hay tn/ty/tk; yearly `hayTurned`). Answers it invites:
  - The children could also rake the swaths into small cocks on an evening before rain (a cock sheds the wet, so it
    loses less than a lying swath), instead of only the grown-ups' hayRush onto the stack.
  - Turning skill: a child who turns many swaths could become the next herder (pickHerder already prefers a 7-13 year
    old); or a child who turns hay well makes "the hay-child" nickname at the fire.
  - Probe: rain-soaked hay barely moved in 6 years (0-250 goat-days lost a summer). Most loss is from multi-day wet
    spells soaking swaths cut the day before; checking the sky lore before mowing (no mowing on an evening the storm is
    called) would cut it further.
- Ideas still open from the rationing visit: dogs and goats eat full grain shares while people are on measured bowls.
- Granaries follow the open heap (w.heap {n, m, nm}; heapGranary caps the stores at pop x 360). Answers it invites:
  - Rot is still 2-8k a year on the live probe after the big harvests (Y39-40 harvest 45-55k): the heap jumps
    faster than one granary at a time. A harvest-time rush (several granaries staked in one autumn) or a turf clamp
    for the overflow would close it.
  - Rats could follow the open heap (more rats while grain lies out), and the dogs could be set to guard it.
  - The open heap sprite sits on the first free grass tile beside a granary; a house or field built there moves it.
- Verify margin is still the tightest limit: ~1460-1500 ms/yr wall on the live world (one run hit exactly 1500 and
  failed). The next visit should seriously consider the shared task shape or a night fast path before adding anything.
- Warm-up pass done (no behaviour change, fingerprints identical). Verify had reached 1526 ms/yr and failed; now ~1290.
  Most of the excess was the first simulated year (2.5 s CPU vs ~0.5 s for later years): V8 compiled act() 10 times
  and threw away 10 more compiles because loaded JSON objects kept changing field kinds. migrate() now runs loosen(w)
  so every key starts open, and act()/finish() are split into small pieces (gatherAct, warnedAct, mournAct, idleTask,
  arrive, harvestDone, buildDone, chopDone, clearDone, fenceDone, finishMore) so a first-time branch recompiles only
  its own piece. Findings for the next speed visit:
  - A night fast path (skip act() for sleepers already lying at home) was tried and measured: no gain. act() on a
    sleeper is cheap; the cost is the daytime path.
  - Task objects still come from ~60 literal sites with different shapes, so t.x/t.y/t.k reads in act/walk are
    megamorphic (~3% on one line alone). A taskShape(k, x, y, h, ...) builder like personShape is the next real win.
  - This host runs wall at ~2x CPU (throttled); measure with process.cpuUsage() and scripts/_*.mjs, not wall time.
  - Tracing: `node --trace-opt --trace-deopt-verbose` piped into a small counter shows which functions recompile.
- Ash feeds the ground (w.blaze af/ag/ay/ak/at/al; ASH_RICH 60, ASH_PULL 4, ASH_SEEN 115; fields with f.sl > 100). Answers it invites:
  - Deliberate burning: once the ash is known, burn a strip of woods or old grass on a still, damp day to clear it for
    fields (swidden). Risky: a wind shift could set the village alight, which ties into the blaze code.
  - Hearth and woodyard ash carried to the fields in baskets (a small soil boost, like the wrack), or the woodyard
    fire's ash spread on the nearest fields.
  - Ash only counts while the burn shows (ASH_KEEP 3 years). On the live probe the big Y23 burn expired before the
    fields reached it, so only 8 ash fields were broken in 15 years. A longer memory of where the woods burned, or
    breaking ash ground ahead of need once it is known, would make it matter more.
  - Fireweed and bramble on old burns could feed the bees (honey) or draw deer to graze (easier hunting).
- Resting fields are done (w.lea: n ever, y this year, g soil given back, m/nm first; f.rs = year resting; leaYear in
  sim.js runs at the new year). Answers it invites:
  - The goats could graze the resting fields (hay meadow spared, dung straight onto the ground, more soil back).
  - Clover on the lea could feed the bees (more honey in a rest year) or draw deer and rabbits to the field edge.
  - A proper rotation (grain, then beans or clover, then grain) once the island has a second crop.
  - Rot still runs 3-9k a year after big harvests: the open heap swells in the weeks after the harvest. Feasts,
    more trade with the far isle, or fattening pigs on spoiling grain could use the surplus before it goes.
  - Resting fields are often mucked while bare (muck targets fallow ground), so the clover adds little on top.
    Sending the muck to sown fields first would spread the gain wider.
- Pigs are done (w.pigs: x/y sty, s sow birth ticks, y young, f fatness, fd fed today, o loose pig on a field; PIG_* in
  sim.js; killing day at PIG_KILL_DOY, farrow at doy 20). Answers they invite:
  - Pannage: a swineherd (a child, like the goat herder) drives the pigs into the oak woods in autumn. Pigs rooting
    under the trees eat acorns and keep saplings down, so the woods near the village thin out.
  - Wolves and the bear at the sty in winter (a fat pig is easier than a goat); the dogs or the thorn fold could guard it.
  - Pigs could turn over a resting field or a new clearing before sowing (rooted ground breaks easier, dung on it).
  - Smoked hams and bacon as a winter store that does not rot like grain (pork now goes straight into w.food), and
    lard for lamps or the far isle trade.
  - A boar from the woods breaks into the sty in autumn: wilder litters next spring, or a fight with the sows.
  - Pigs only get out ~2 times in 15 years on the live probe; the sty wattle could wear out like the goat pen (P.gap).
- Sky reading is a skill now (p.sk.sky, w.lore.ri reader, ap apprentice). Answers it invites:
  - elder(w) is still used ~60 times, so the eldest (Morceem on Hais) names nearly every discovery and runs the
    jetty, the market and the street. Other roles could go to the most practised hand the same way (the trader to
    whoever has made the most deals, the tale-teller to whoever knows the most tales).
  - A pupil who passes the master (apprentice over 14 with more skill than the reader) could take the evening
    reading over while the old reader is still alive; a quarrel over it would fit the feud system.
  - The reader could be drawn at the shore edge of the hearth at dusk with the apprentice beside them.
  - A new reader's bad years show only as more unwarned storms; flattened fields per year could be compared
    against reader skill in the yearly history.
- Goats graze the lea now (LEA_REACH 12 from the pen; f.lg goat-hours, dung dug under with the clover). Answers it invites:
  - goatCap only counts grass by the pen, so the herd still shrinks as the woods and fields close in (17 -> 12 on the live
    probe). Resting fields in reach could count as grazing in the autumn cull, so a rest year carries more goats.
  - When only one rested field is in reach the whole herd sits on it all summer (6,700 goat-hours on one field in Y39).
    Overgrazing could strip the clover and give less back, or send the herder farther afield.
  - The elders could rest fields near the pen first once grazing is known, so the dung reaches the worn ground.
  - Wolves or the bear could take a goat out on the far lea, away from the pen and the watch fire.
- The wild boar comes to the sty now (pigBoar; w.pigs.w boar-blooded young, ws boar-blooded sows = the newest ws in s,
  sv served this rut; PIG_WILD_OUT break-outs in any season with grain up). On the live probe break-outs climb to
  11-16 a year by Y37 once 2 wild sows are kept. Answers it invites:
  - A stronger sty: a stake-and-rail or turf-banked sty, or ringing the snouts of the boar-blooded pigs so they cannot
    root under the wattle (cuts PIG_WILD_OUT).
  - Culling the wild blood: keep back only tame gilts at killing day once the elders see which ones break out.
  - Keeping a tame boar of their own, so the sows are served at home and the wild boar finds them already in pig.
  - A dog kept at the sty in the rut (the dogs already drive the boar off 35% of the time when free).
  - The boar's trail: hunters only spear it if there are 3+ boars (HUNT_KEEP); on Hais the herd sits at 2, so it is
    never taken. A named old boar that comes back every rut, like the lone wolf or the bear, would fit.
- The jetty has a trader now (w.land.tr, p.sk.trade; haggle() scales the rate 0.9..1.2; the boat waits for the trader
  until TRADE_WAIT and for any bargain until LAND_LATE). Answers it invites:
  - An apprentice who goes down with the trader, like the sky reader's, so a skilled trader's death is not a reset.
  - A practised trader could ask the far isle for what the island lacks (more hides before winter, an axe when the
    axes wear out) so the boats bring it, or learn their harvest early and hold grain back for a thin year's price.
  - Haggling too hard could sour the far isle: a master trader who keeps knocking grain off might see fewer boats,
    or a quarrel at the lean-to that feeds the feud system.
  - The trader could be drawn on the jetty end at the boat's arrival, a hand raised.
  - Most bargains are still small (want-limited): the island only buys hides, axes, salt and amber up to a few kept
    in hand. A wider list (good flint, seed corn after a blight, a ram or billy for the herd) would give the skill weight.
  - When the stores are under LAND_KEEP x pop, a deal is paid half in jars and jugs and the rest is never asked for
    (landTrade pays no grain then). The far isle could refuse, or take a promise to be paid after harvest.
  - Name clash: wordMatch can bring a far-isle partner with the same name as the islander they meet ("Dorol came
    over to meet Dorol"); makeName should skip the name of the one sent for.
- The goat cull counts the resting clover now (goatGraze: LEA_CARRY tiles per resting field in reach; w.lea.gc/gs/gsy).
  Answers it invites:
  - The extra goats are kept on grain in winter because the hay stack is cut from the same shrinking grass and runs out
    by spring on Hais. Hay could also be cut from the clover on the lea before it is dug under (clover hay).
  - The herd now swings with the rest years (8 -> 12-14 -> 8). The elders could keep the spared ones only if they
    mean to rest fields again next year, or sell the surplus kids to the far isle at the jetty instead of the pot.
  - goatGraze still counts grass in a fixed 17x17 square; open ground that the herder actually reaches (GOAT_REACH,
    line of land) would be fairer for a pen near the shore.
- Tempers are done (p.tm 'h'|'c'|'b'|'t'|null, TEMPER in sim.js; feuds, blows, the peace cup and the stones use it).
  Answers it invites:
  - Bold islanders could be first out with a brand at the sty, the pen and the bear, and hurt more often; the timid
    could stay in on fog days. (Done at sea: see the far ground below.)
  - A quick temper at the harvest home ale (aleQuarrel) and in the midsummer race (a shove at the hazel stake).
  - Matches: two quick tempers under one roof quarrel at home; an even-tempered partner calms one (tm softens).
  - Tales could remember tempers ("Duten, who never let a thing go"); the eulogy at the wake could name it.
  - Hot tempers drift with family size (27% of the live probe by Y52 vs 18% drawn); watch for a feuding dynasty.
- The far ground is done (w.canoe fd/ft/ff/fy/fn/fw; FAR_* constants, farLanded in sim.js; task.far; yearly `far`;
  probe scripts/_farprobe.mjs [years]). Timid islanders never take the dugout out; bold ones go 1-3 tiles past the
  ordinary grounds when the far stock holds 12+. On the live probe ~20 far trips and ~270 fish a year. Answers it invites:
  - Nothing draws the far ground yet: a faint line of gulls or darker water out past the grounds would show it.
  - A bold paddler drowned on the far ground could make the next bold ones wary for a year (kin first).
  - The far ground is never fished out by seals; seals following the bold out there would close the loop.
  - The timid could still dig the dugout and mend it, or keep the fire on the landing for whoever is out.
  - The bold at the far ground might sight the far isle's boats or a whale first and bring word in.
- Ergot / the cold fire is done (w.ergot { k, n, d, all, lost, y, yd, t spurred grain in store, g, sy, h, who }, f.eg wet
  days in the ear, p.eg 1 while ill or the tick they are spared until; ERGOT_* in sim.js). Nothing stops it yet. Answers it invites:
  - Picking the spurs: after a second outbreak the healer ties the cold fire to the black spurs. Children sit at the
    threshing floor and pick them out (a task, like the hay turners), cutting w.ergot.t; skill could grow with practice.
  - Sieve or winnow: a basket sieve or winnowing in the wind takes out most spurs at a small cost in grain.
  - Spurred grain fed to the pigs or brewed into ale instead (it should still poison them: a sick sow, a bad brew).
  - A wet ripening could send the reapers out early (sky lore: cut before the spell), so fewer fields reach ERGOT_WET.
  - Survivors of a long case could lose toes or fingers (lame, slower walking) and be named for it in tales.
  - Late world (300+ people, 600+ fields) has big outbreaks of 40-80 cases; a fix above would trim those.
  - The fits and visions could tie into tempers (a quick temper raving starts a spat) or the stones vigil (seen as an omen).
- Spur picking is done (w.ergot pk/pn/p heap/pg/py/pw/ps/pf; task 'spur', spurTask/pickDone/spurHeap; yearly `picked`; probe
  scripts/_spurprobe.mjs [years]). Blamed after the second outbreak ends; children 7-13 and the old pick 12 grain a sitting.
  Answers it invites:
  - Picking skill: a child who sits at the heap every year misses fewer (PICK_SLIP falls with practice), and is named for sharp eyes.
  - The burnt spurs (w.ergot.pw) could go to the healer instead: a little ergot eases a hard birth (the midwife) but kills in excess.
  - The heap lies open by the granary: rats and rooks could eat at it, and rain on it could spoil it.
  - In a big late-world year (40-80 cases before) the heap can reach several thousand grain; a winnowing basket for adults
    on wet days would clear it faster.
- The far ground is now drawn (render.js farWater/farBirds/farAt; S.farGround(w) read-only; summary farLeft). Its centre is
  CANOE_OUT+2 tiles straight out from the landing. On the live world it sits under 12 fish nearly all year (FAR_REGEN 1/day
  against ~20 trips of 14-25 fish), so the bold drain it the day it refills. Answers it invites:
  - Resting the far ground: after a run of poor trips the bold agree to leave it a season (or the elders forbid it), and
    the gulls and glints come back on screen as it fills toward FAR_CAP.
  - The gulls could be the sign the bold read: they only paddle out on days the flock is up (fd high), not at fd 12.
  - Seals following the bold out to the far ground (as before) would now be visible as heads in the dark patch.
- Resting the far ground is done (w.canoe fp poor run, fr rest start tick or -1, rn rests ever, rb who called the first, ry rests this year;
  FAR_BREED 40 doubles regen, FAR_POOR_RUN 3 trips that empty it, FAR_REST_TO 100; probe scripts/_restprobe.mjs [years]).
  Answers it invites:
  - A quick-tempered or hungry bold paddler could break the rest early (a spat at the landing fire, ties to the feud system).
  - The near deep water (K.d) is fished the same way; once the far ground rests, the near water takes all the boats. It could rest too.
  - Seals or the far isle's dugout could find the rested ground full and fish it first (a reason for the trader or a quarrel).
  - The rest still holds through winter, when nothing refills; the bold could call it off at the spring equinox instead.
- Tempers change now (p.tw [old, year, cause f|r|g|n|m|a]; w.temper {n, y, k causes seen}; TEMPER_SHAKEN/NERVE/GRIEF/NAMED/MELLOW/OLD;
  probe scripts/_temperprobe.mjs [years] [seed|live]; scripts/_detprobe.mjs [seed] [years] finds the first tick where save/load
  and a straight run part ways). On the live probe grief and mellowing do most of it, ~1 a year. Answers it invites:
  - Grief makes quick tempers faster than mellowing removes them (h 31 -> 35 of ~140 in 30 years); watch for a drift.
  - The longest-night tale can pick a temper line as its text ("Wenar has had a short fuse"); taleChoices could skip them.
  - A soured widow(er) could start the next feud, or refuse the peace cup; a mauled hunter could stop hunting (quarry pick).
  - The card could show the whole temper history, not only the last change; children could take after the changed temper.
  - Other caches keyed by day (cacheOf: treesDay and the like) may hide the same mid-day save/load trap as soilWorth did.
- Tempers on the hunt are done (HUNT_FIERCE; timid skip wolf/boar/lone hunts; bold lead x1.2 kill, x1.4 harm; w.fauna su
  step-ups, sh last timid hunter noted, bk bold kills; summary huntShaken/huntStepped/huntBold; probe scripts/_huntprobe.mjs [years]).
  The step-up is rare on the live world (two bold hunters by trade); seed 4242 sees it in year 3. Answers it invites:
  - The trade picker could steer the timid away from the hunt (and toward the loom or the fields) when a new hunter is chosen.
  - Quick tempers keep climbing on the live probe (7 -> 24 of ~97 in 15 years): grief and inheritance outrun mellowing. Tune it.
  - A bold lead gored at the den could make the whole village warier for a season (fewer fierce hunts, the pack grows).
  - The timid could be the best at deer: a quiet stalker gets closer to the herd (deer odds up for 't').
- The year in progress now has a live column on the history strips (S.yearRow(w, y) builds the yearly record, read-only
  for the running year; render.js stripYears/yrs, h.now/h.fr). Answers it invites:
  - The "Year N · in progress" entry in the history list still shows only people, births and deaths; it could use the same
    yearRow text as finished years ("so far").
  - A faint "same day last year" tick per strip row would show whether this year is running ahead of or behind the last.
  - Tempers still need watching: quick tempers climbed 7 -> 24 of ~97 in 15 years on the live probe (grief and
    inheritance outrun mellowing). An even-tempered partner calming a quick one at home would counter the drift.
- Heap grain to the boats is done (SIM_VERSION 112; w.land.hp/yh, LAND_MUSTY, yearly `heapSold`; `scripts/_heapprobe.mjs [years]`).
  Only ~300 of a 2-5k heap goes over a year, because the island only buys what it wants (hides, salt, axes, amber). Answers it invites:
  - The far isle could take more musty grain in a thin year over there (feed for their pigs), or the island could send it as a peace gift.
  - (done in v201, hens are sold there now) The market on the green often ends "nobody needed anything" with 13-16 houses there; house wants may be too easily met.
  - The open heap still rots ~50% a year: a seasonal threshing-floor cover (hides, thatch) or pigs fed straight off the heap would cut it.
- Gappy hedges are done, as a problem only (SIM_VERSION 113; f.gp tick found gappy, gappy(f) exported, HEDGE_OLD exported; w.hedge gp found
  ever, gt/gf told flags, gb fields rooted through holes ever, gy this year, gn tonight; hedgeDay/hedgeWatcher in sim.js; yearly `gappy`,
  `gapRaids`; probe scripts/_gapprobe.mjs [years] [seed|live]). Only cleared by fire (f.gp goes with f.hg). Nobody has an answer yet. Answers it invites:
  - Hedge laying: in winter someone cuts the old stems half through and bends them over along the line (pleachers), stakes and binds
    them; the hedge is thick again (clear f.gp, set f.hg to "laid" so it ages again from that winter). Learned after a few gap raids;
    a "Hedger" byname for many laid. The natural answer.
  - Until then the farmers could stuff the holes with dead thorn brush (like the thorn fold): cheap, rots in a year or two.
  - Gaps could let the goats into the grain too (goat nibbling still treats a gappy hedge as whole), and deer in spring.
  - Raids are 2-8 nights a year on the live probe; with only 2 boars held by HUNT_KEEP that is mild. A herd that grows when
    the grain is easy to reach again would make the old hedges bite harder.
  - The live hedges were planted ~Y1-12, so with HEDGE_OLD at 20 years the first gaps come ~Y32 on Hais. Hedge laying fits best
    once a few gap raids have happened there.
- History years are grouped now (render.js yearText; probe scripts/_yeartext.mjs prints the live world's last years as text).
  New yearly keys need a phrase added to a group in yearText, or they stay invisible. Answers it invites:
  - SPEED IS URGENT: verify measured 1587 ms/yr (fail) then 1414 ms/yr on a rerun with the sim unchanged; the live world
    grows to ~100 people in that run. A speed pass (per-hour scans, pickTask for idle adults) should come before the next big system.
  - `keptDry` in yearRow is last year's count (w.damp.lys), so the year in progress hides it; yearRow could carry this year's ys.
  - Tempers drift slowly toward quick on the live probe (h 9 -> 31, c 12 -> 25 of ~150 over 30 years); grief makes h,
    nothing makes c. A widow(er) who remarries could lose the grief temper, or a long-lived even temper could pass to a foster child.
  - A click on a group label could filter the whole History list to that group across years (e.g. only "sickness").
- Grief eases now (griefEases in sim.js, TEMPER_HEAL 0.1/yr, x TEMPER_HEAL_KIN 2.5 with a partner at home or a baby born since;
  cause 'e'; probe scripts/_griefprobe.mjs [years] [seed|live]). Live probe 30 years: h 9 -> 22, c 12 -> 29 of 161. Answers it invites:
  - The partner who bore the worst of it could be named in a tale, or the pair grow closer (fewer quarrels at that door).
  - Grief over a lost child could also delay the next child (ties to the grief/mourning ideas above).
- Speed findings this visit (scripts/_hourcost.mjs prints step time by hour of day; scripts/_taskcount.mjs counts new tasks per kind):
  at ~90 people night hours cost ~7 ms/yr each; the cost is in hour 0 (daily, ~170 ms/yr), hour 6 (everyone wakes and picks a task,
  ~160 ms/yr) and the even daytime hours. A year sees ~45k child idle picks and ~22k adult idle picks (each a full pickTask chain).
  The profile is flat (no function over ~5% self), so a real 2x needs structural work: longer idle rests for adults with nothing
  to do (behaviour changes slightly), fewer per-hour scans of everyone by deer/dogs/goats, and cheaper pickTask early-outs.
  Verify sits at ~1380 ms/yr with Hais at 62 -> 96 people; once the live start passes ~100 it will fail without this.
- Cold-start speed pass done (wxShape, beastShape, goatShape, newTask/taskShape in sim.js; fingerprints unchanged). Findings:
  - Most of verify's cost was the FIRST years after load, not the steady state: year 1 took 3.7 s cold vs 1.1 s for the same year
    run again in a warm process (scripts/_warm.mjs, _warm2.mjs by month). With --no-opt cold and warm are equal, so it is all JIT:
    ~250 Turbofan compiles in the cold year (~1.8 s, `node --no-concurrent-recompilation --turbo-stats`), half of them recompiles
    after "wrong map" deopts when an object gains a key. Now year 1 is ~3.1 s, years 2-3 ~1.5-1.8 s, steady years ~0.9 s at 90 people.
  - Tools: `node --trace-deopt-verbose scripts/_prof.mjs 2` then `node scripts/_deoptsum.mjs <saved output>` lists deopts by source
    line; `scripts/_keys.mjs <path> [years]` lists the key sets objects take on (e.g. `beasts`, `goats.herd`, `people[].task`);
    `scripts/_steadyprof.mjs 5 5` profiles warm years only; `scripts/_coldprof.mjs` compares cold vs warm per function.
  - Any new object kept in w and read every hour (a herd, a beast, w.wx) should be built through a *Shape() with every key it can
    ever hold, and reshaped in migrate(), or it costs recompiles on every load. Remaining cold deopts are mostly one-off
    "insufficient type feedback" on rare branches; goatHour still recompiles on herder.task.k (17 task shapes).
  - Steady state is still the flat per-person-hour cost (act ~200-290 ms/yr self, walk ~110 ms/yr at 87 people). The next real
    gain needs fewer act() calls or less work per call: e.g. people asleep at home could skip act() until dawn unless an alarm
    is up, or idle adults could rest 3-4 h instead of 2 (measured ~2% only).

- Hedge laying is done (f.ly, w.hedge.ln). Laid hedges all go thin again together ~20 years later (live: ~Y52), so a
  wave of holes will come back at once. A hedger trade or skill (faster, neater laying) or hazel binders from the coppice
  could tie it to other systems. Holes found in spring still let boars in for one summer before they are laid.
- Frost signs are done (w.lore zl/znm/zt/zn/zh/zw/zs, w.smudge.wz; frostRead/frostWasted/smudgeEve in sim.js; FROST_LORE_WASTE/HIT/FALSE;
  probe scripts/_frostlore.mjs [years] [seed|live]). The reader only judges whether tonight's fires are needed. Answers it invites:
  - The reader could also call a snap the evening before it starts, so the sowing waits (fields sown in the cold are killed anyway).
  - A misread that costs many fields could shake the reader's standing (the next smudge evening the young go out anyway).
  - The yearly history has no count of spared nights; a `spared` key would need a phrase in render.js yearText.

- Honey and thyme for the whooping cough are done (SIM_VERSION 117; w.cough cu, cn, sh, st, hs, ht, yh, yt, td; COUGH_HONEY/THYME/DOSES;
  yearly `coughHoney`, `coughThyme`; probe scripts/_thymeprobe.mjs [years] [seed|live]; scripts/_whyprobe.mjs [years] tallies death causes
  by age band on the live world). Answers it invites:
  - An outbreak uses ~100 honey and can empty the store just before midsummer mead; the keeper could hold back a "cough jar" in autumn.
  - Babies under 1 get only the steam and still die most. Keeping them in a house with no coughing child (with a grandmother) would help.
  - "fell from a tree at the edge of the woods" (ages 6-13) is just text over the base daily risk, yet it is the top cause for that age
    on the live probe (7 of 95 deaths in 30 years). Tie it to children playing by the woods, or lower the base risk for children.
- The longest night now names the year's dead. Chronicle quotes in the tales are still bare first sentences out of context; tales could prefer "firsts" (first bear, first fire) and tell them whole. Also many years lose 3-5 babies/children to fever; the yearly naming makes that visible and a later visit could look at infant care in winter.

- Tree climbing is done (SIM_VERSION 118; w.climb n f b d yf yb yd y sh ln lt lk; climbOk/climbToday/climbTask/climbDone, KID_RISK, CLIMB_*; temper cause 'l';
  yearly fell/broke; probe scripts/_climbprobe.mjs [years] [seed|live], scripts/_kidtasks.mjs tallies child tasks at 15:00). Answers it invites:
  - A broken arm is bound by a parent in text only; the healer (w.heal) could set it and shorten the 14 days.
  - Children climb only on clear or hot days and only in the afternoon; most child afternoons are still plain wandering (idle ~60%).
  - A favourite climbing tree could be spared by the woodcutters, or a felled one mourned by the children; a rope swing later.
  - A child up a tree could be the first to see a wreck, a sail or a wolf at the wood edge (ties to the watch).
- The herd dog is done (SIM_VERSION 119; w.goats dg/dh/yd/df/dt, dog hd; DOG_HERD, DOG_HOLD, herdDog/dogHerdTold in sim.js; yearly `dogHerd`;
  `scripts/_dogherdprobe.mjs [years] [seed|live]`). Only one dog knows the herd at a time, so its death leaves a gap. Answers it invites:
  - A young dog learns from the old one (hours out with the herd dog count too), so the work passes down the line.
  - A trained herd dog lets the goats graze farther (GOAT_REACH up) and barks at the pen on wolf nights even when the herder sleeps elsewhere.
  - A child herder who goes off to climb trees or wade leaves the herd to the dog; a bold child could skip herding more often.
  - A byname for a dog that keeps the herd many seasons, told in a longest-night tale.
- Laid grain is done (SIM_VERSION 120; w.laid {n, g, y, yg, r, yr, nm, at}, f.flat now also marks a laid planted/ripe field; LAID_* in sim.js;
  layDown/laidWet/learnLaid, laidNow exported; yearly `laidGrain`, `laidRot`; probe scripts/_laidprobe.mjs [years] [seed|live]).
  Laid fields are reaped in plain nearest-first order. Answers it invites:
  - Reap the laid fields first after a storm, while the rain holds off (the sky reader could call "cut the laid ones before the rain").
  - Staking or a shorter, stiffer grain off the far isle's boat would stop the laying itself; mucked fields with rich soil could lay more often (real lodging).
  - Laid grain that sprouted could go to the pigs or the brewer (sprouted grain is half-way to malt) instead of being dug back in.
  - Rooks and boars could go for laid fields first (the ears are on the ground).
- Childbed is done, as a problem only (SIM_VERSION 121; w.cb {n, d, y, yd, wn, g, p, k, nm, at, told}, p.cb tick the danger ends, p.nk nurse id or
  CB_GOAT/CB_PAP; hardBirth/wetNurse/motherless/feedOrphan/orphanDay/childbedDeath in sim.js, CB_* constants; childbedNow exported; yearly
  `hardBirths`, `childbed`; probe scripts/_cbprobe.mjs [years] [seed|live]). Live probe: ~1 hard birth in 9, ~1 mother lost per 30 years. Answers it invites:
  - Ergot against the bleeding: the healer learns that a pinch of the spurs the children pick out of the grain (w.ergot) stops a childbed bleed
    (CB_RISK down sharply), but too much is poison. This links two systems that already exist.
  - A widower with a motherless baby and small children could remarry sooner, or the baby could be fostered into the wet nurse's house.
  - Milk-kin: a child nursed by another woman is "milk brother/sister" to her children; they could never marry, and stand together in feuds.
  - The goat-fed baby needs milk all year; a nanny kept in kid for it, or cheese held back, ties the herd to the nursery.
  - The midwife's skill could grow with births attended (CB_MW falling from 0.7), passed to an apprentice like sky reading.
  - Childbed only shows in the Herbs row, which needs the herbs tech; a new world shows nothing on screen before herb lore.
- The midwife's hands are done (SIM_VERSION 122; w.heal mh/ap/an/mk/pt; MW_HANDS, MW_PUPIL_AGE, mwGuard/cbMw/mwPupil/midwifeOf in sim.js;
  probe scripts/_mwprobe.mjs [years] prints the pupil and handover lines from the live world). Answers it invites:
  - The pupil could learn the herbs too (gathering with the healer), so a taught healer tends fevers better than one who just picks up the basket.
  - Healer and pupil could split the newborn visits on busy days.
  - Newborn and small-child deaths still come mostly from winter cold and fever (live probe: 43 of 87 deaths in 30 years were under 6).
    A warm lying-in corner by the hearth in winter could tie to the firewood yard.
  - A healer with many births could earn a byname ('the Midwife') and a longest-night tale about the hardest birth she turned.
- Fever houses are done (SIM_VERSION 123; w.lodge {at, nm, on, n, k, c, y, yk}, p.lh lodging house id; LODGE_* and lodgeDay/lodgeHost/lodgeHome
  in sim.js; yearly `lodged`, `lodgedWell`; probe scripts/_why.mjs [years] tallies live deaths by cause and age band). Answers it invites:
  - Babies under 1 stay with the mother and still die of fever most ("fell into a fever one night" in quietDeath is INFANT_RISK, not the
    fever itself). A wet nurse or grandmother could take a baby out too if the mother is the one who is sick.
  - The same rule could serve the whooping cough (it passes in the house as well), but the cough also spreads where children play.
  - A house that takes children in often could be remembered ("Fenfen's house, where the little ones go"); a grandmother who catches
    the fever from a lodger would be a sad story worth a line.
  - Winter cold is now the biggest killer of 1-5 year olds on the live probe (4 in 30 years); a warm corner by the hearth for the small
    ones on bitter nights would tie to the firewood yard.
- Salted hay is done (SIM_VERSION 124; w.hay sl, sk, sw, sn, sb, sy, sc; HAY_SALT_PER/HEAT/KEEP/BACK, haySalt/saltBack in sim.js; yearly `haySalt`;
  probe scripts/_saltprobe.mjs [years] [seed|live]). Learned at the first rush after a stack fire with a basket on hand. Answers it invites:
  - In summers with no boats (feud, lean year) the salt runs out and the stack burns again; salt panned from seawater on the beach
    (a shallow clay pan, boiled over driftwood) would free the island from the boats, and is a natural use for the kiln clay.
  - Goats that lick salted hay could milk better or go lame less (a salt lick by the pen).
  - The trader keeps 8+3 baskets but meat uses ~18 a year, so the store is often near empty by midsummer; SALT_KEEP could grow with the pigs.
- The salt pan is done (SIM_VERSION 125; tech 'saltpan', w.pan {x, y, nm, at, b, st 0 empty|1 brine|2 crust, d, n, yy, f, k, wa, ml, sc}; PAN_* and
  panDay/panTask/panDone/panSanded/panSummary in sim.js; drawSaltPan/panWord in render.js; yearly `saltMade`; probe scripts/_panprobe.mjs [years] [seed|live]).
  ~8-10 baskets a year; spring salt holds at 2-4 instead of 0. Answers it invites:
  - The trader still buys salt up to SALT_KEEP + HAY_SALT_KEEP in summer, so the pan mostly saves grain. A "winter keep" (buy and rake to ~15 by
    autumn) would carry the store through to the boats; or the pan's surplus could go over to the far isle as a trade good.
  - In spring and summer saltBack keeps 2 baskets for the hay, and spoilage only halves above that, so 2.0 in hand still spoils at the full rate.
  - Salt fish: a herring-like run salted down in jars for winter, now that the island makes its own salt (ties pottery, dugout and the pan).
  - Boiling brine over driftwood in a clay pot in autumn and winter (the kiln clay) when the sun is too weak; costs timber.
  - The pan could get its own keeper and a byname ("the Salter"), or children sent down to rake it.
  - Cost: the pan state changes once a day; panTask in pickTask returns early unless a digging spell or a crust is waiting (verify 1282 ms/yr).
- Bitter nights in the hall are done (SIM_VERSION 126; w.bench {nm, at, n, k, y, yk, yr, d, ids, sp}; BENCH_* and benchHour/benchBed/coldLost in sim.js,
  benchTonight exported; yearly `hallNights`, `hallSlept`; probes scripts/_benchprobe.mjs [years] [seed|live], scripts/_benchcmp.mjs [years] [seed|live] [old|new]).
  Only on 'cold' winter days. When the woodyard is bare (stats.cold) there is no wood for the long fire either. Answers it invites:
  - Houses whose sleepers are all in the hall could skip their own hearth that night (one fire saves wood, the real reason for the custom).
  - Crowding and disease: a fever or the cough could pass along the benches. The healer keeps the sick out, but someone not yet showing it could get in.
  - A bench-keeper who sits up feeding the long fire all night (a worker lost the next morning), or an old one telling stories to children who cannot sleep.
  - The hay ran out 41 days short in Y28 on the live world after the Y26 stack fire; later winters mostly last because the herd is culled to fit.
- The aftermath is done (SIM_VERSION 127; w.hay mt/m2/af/ak/an/ay/nb; afterTile/afterReady/learnAfter in sim.js, AFTER_* constants, AFTER_TICKS
  exported; render.js stubble greens back after AFTER_TICKS; yearly `hayAfter`; `scripts/_hayprobe.mjs [years] [seed|live]` prints the stack every 10 days).
  Cause of the short stacks: only ~51 grass tiles within HAY_REACH of the pen, and rain and storms take ~25% of the stack between the cut and winter. Answers it invites:
  - A thatched cap or a raised hay barn would cut HAY_RAIN/HAY_STORM (the summer log already says the stack is thatched, but it still loses ~1% a storm day).
  - hayWant uses the summer herd (kids included), but 4-7 are culled at doy 280; sizing it on goatCap would stop the over-mowing.
  - Mowing the clover leys (w.lea) or hedge banks for hay once the near meadow is cut twice; or a reach that grows with the herd.
  - A hay meadow kept shut from the goats in spring (the herd grazes it bare now), so the first cut is heavier.
- Spells of years are done (SIM_VERSION 129; w.clim {k usual|hard|wet|dry|kind, y, n, kn year named, nm, past [{k, a, b, nm}]}; SPELLS, WX_SPELL,
  SPELL_* in sim.js; climYear/spellNamed/spellEnds; spellNow() exported; yearly `sp`; spell bar under the History strips;
  `scripts/_spellprobe.mjs [years] [seed|live]`). Spells run 3-5 years with 3-7 ordinary years between. Answers it invites:
  - The far isle (owner request part 2) could share the spell: wet years there too mean a thin year over the water and hungry boats.
  - Dry years push the spring and the well through heat days and w.harvest; watch whether they bring too many wildfires.
  - Long summers raise more children, so the ordinary years after them feel lean ("the island will pay for them"); that could be made real.
  - An elder who has lived through two spells of a kind could name the next one in its first year instead of the second.
  - Hard winters could freeze the shallows (no cockles, no fishing for days) and bring the wolves in closer.
- Far isle fortunes are done (SIM_VERSION 130; w.isle.fo {p, g 0..3, m -6..6, q, y, lean, ln, run, sh, why, pf, ps, hb, gv, h}; isleYear/foMood/
  foPeople/foPeaceDay in sim.js, FO_* constants; FO_STORE/foMoodWord/foShut exported; isleFoText() heads the Far isle row; yearly isleQ/isleMood/isleP;
  `scripts/_foprobe.mjs [years] [seed|live]`). Their harvest is the mean of w.harvest and their own roll under the same spell; famine is a thin or
  poor year on bare barns. A hungry far isle only raids at mood <= 0, so raids fell to ~2 a century on seed 4242 (first one Y70) and the raid-driven
  techs (watch, gifts, moon) come later on new worlds. Mood sits at its kin baseline (max 2) most years. Answers it invites:
  - Mood rarely moves without a famine: small yearly events (a dowry quarrel, a guest insulted at the feast, a far-isle boat lost that Hais
    searches for) would let it wander. A History strip of their harvest and mood beside the spell bar would show both shores side by side.
  - The far isle's head count only changes the guest count and the incomer odds; a crowded far isle could found a camp on a far beach of Hais.
  - The peace gift needs the dugout; without one the sea stays shut until it times out. A peace match for the eldest's grandchild could be
    sought on purpose (word sent with a trader) instead of left to chance at the feast.
  - Hais could ask the far isle for grain or seed corn in its own thin year, repaid when the far isle is short.
- The changing land is done (SIM_VERSION 131; w.terra {sc [[tile, stage, tick]], n/y, s/ys, d/dy, m/my, ml, f/fy, ago [{y, s}]}, f.sn last sown;
  scrubStart/scrubDay/duneBlow/marram/wildField/terraYear/landTold in sim.js, SCRUB_* / DUNE_* / MARRAM / WILD_YEARS / TERRA_* constants;
  landSince/landThen/scrubOf exported; drawScrub/scrubTip and the Then view (buildThen/drawThen/thenCaption, #thenbtn, #then) in render.js;
  yearly woods/open/sand/scrub/newWood/dunes/marram/wilded and a 'land' group in History; `scripts/_landprobe.mjs [years] [seed|live] [wild]`,
  `scripts/_landcmp.mjs base|new [seed]` compares against HEAD). Woods creep back ~3 tiles a year through bramble -> gorse -> thicket; dunes and
  marram each move ~4 tiles a year and sand stays within ~290-320. Every field is sown every year on all test seeds, so wildField only fires
  in a shrinking village (forced in the probe). Answers it invites:
  - Scrub as a resource: blackberries in autumn (wild food), gorse cut for kindling or the kiln, thorn brash for the goat pen or a dead hedge.
  - Goats and pigs could browse scrub back on their grazing (today only paths, mowing and the plough clear it).
  - The dunes only move on the landward side; real coast change (sand bars, a lost landing) would need w.shore and seaReach rebuilt.
  - Field sprawl still eats the woods (forest ~75-200 tiles at Y100 on test seeds, same as before); the Then view shows it plainly.
  - The old furrows of a field gone wild could still show under the brambles for years, or a marker stone where it was given up.
- Wishes, bad blood and the choosing are done (SIM_VERSION 132; w.amb {ch, cn, cy, cv, hv, ct, cs, n, k, f, rv [{a, b, h, y, m}], wl [{id, k, y, r, b, t, s}],
  wp [[id, k, year, ok]]}; WISH_* / RIVAL_WIN / ISLE_WISH* / CHOOSE_* / RV_* in sim.js; wishDay/pickWish/wishCheck/wishEnd/choose/standing/rvHeat/
  rivalYear; elder() now returns the chosen eldest; wishWords/wishWas/eldestWords/badBloodNow/choosingWho exported; `scripts/_wishprobe.mjs
  [years] [seed|live] [lines]`, `scripts/_wishbench.mjs head|new [years]`). Wishes live in w.amb, not on the person: adding p.wi/p.wd to people
  cost ~10% in verify (person objects changing shape in act()). Live probe: ~2-4 choosings and ~15 wishes per 15 years; rival wishes and boar
  wishes are the common ones; choosings go roughly 26-8-5 to a byname holder. Answers it invites:
  - The eldest could do something with the seat: settle a quarrel sooner, say who gets the next house, or pick the trade for a young one.
  - A choosing lost by a hot temper could start a feud at once (the loser's house walks out), not only add bad blood.
  - More kinds of wish: a great catch from the dugout, a child named after a dead parent, to be buried beside someone, to run the race.
  - The far-isle wish only comes true at midsummer with guests; a wisher could also row over in the dugout on a calm day and come back.
  - Rivals now only compare deed scores; the midsummer race between two rivals' children, or a spear-throw, would make it a visible contest.
  - The hall or the hearth could show the eldest's seat on the map (a carved stool) and who sits in it.
- Shore ice is done (SIM_VERSION 133; w.ice {on, d, wd, n, y, ys, yr, g, f, s, sy, sn}; ICE_* and iceDay/iceTask/iceDone in sim.js; ICE_WIDE/iceOn
  exported; summary iceNow/iceDays/iceFreezes/iceThrough/sliders; render.js iceRings/drawIce, 'slide' sprite, header and Shallows row; yearly `iced`,
  `slid`; `scripts/_iceprobe.mjs [years] [seed|live]`). Freezes after 4 winter cold days in a row, ~1.4 times a winter, 0-50 days a year (most in
  hard winters); a child goes through about once in 8 years and is always pulled out. Answers it invites:
  - Fishing through a hole in the ice (a Develop: a bone hook on a line, a few fish a day where shore fishing now stops).
  - Seals hauling out on the ice edge in hard winters, easier to club but further out; or a bear walking in over the frozen bar.
  - The salt pan and the spring could freeze too; the goats' trough already does in the hard-winters text but not in the sim.
  - A child who went through could turn timid near water (p.tm), or the rescuer earn a byname after two saves.
  - Ice that holds across the bar to the far isle in a very hard winter, so someone could walk over (or raiders could).
- The rookery is done (SIM_VERSION 134; w.crow.rk tile, rl/rnm learned, rn/ry/rg robbed and food, rm moves; rookSite/rookDay/robToday/
  rookTask/robDone/robLearn in sim.js; climb tasks carry rk 0|1; drawRookery/rookeryAt in render.js; summary `rookery`; yearly `robbed`;
  probe scripts/_rookprobe.mjs [years]). Live probe: 1-8 nests a year, flock 25-37. Answers it invites:
  - Woodcutters could spare the rookery trees (an old saying that the village's luck leaves with the rooks), or fell them on purpose to
    drive the flock off for a few years, at the cost of a sulky elder and a run of bad omens in the chronicle.
  - Rooks follow the plough: in a spring with few seed fields they eat wireworms and leatherjackets, so a field they walked over yields a
    little more (a reason not to drive them off entirely).
  - A "Climber" byname for the child who robs the most nests; a broken-armed child's sibling taking over.
  - A second rookery forming once the flock has been at its cap for years, so the late game has two flocks.
- Standing water is done, as a problem only (SIM_VERSION 135; w.wet {r soak, on, pk, pd, py, t0, n, k, g, yd, yy, cy, nm, at}, f.wl days under water;
  soakOf (cached per tile: hollow depth + below-neighbours + flatness from the genesis heights, kept with seaReach) / wetDay / wetEnds, WET_* in sim.js;
  wetNow and WET_DROWN exported; yearly drowned/soaked; render.js water in the furrows, wetAt tooltip, Standing water row; probe scripts/_wetprobe.mjs
  [years] [seed|live]). Live probe: 70-110 water days in the wet years, 0-50 otherwise; late game the 12% cap binds (~50-80 fields drowned in a wet spring
  at 700 fields). Nobody has an answer yet. Answers it invites:
  - Drainage ditches: dug along the low edge of the worst fields in winter (a craft, a byname "the Ditcher"); a ditched field takes water only at a
    much higher soak. Ditches could be drawn as dark lines and need clearing every few years or they silt up.
  - Ridge and furrow: ploughing the low fields into high ridges so the crown stays dry even when the furrows stand in water (half the loss).
  - Stop breaking new ground on the flat wet land once it has drowned twice (findFieldSite could read soakOf), or put it down to hay meadow.
  - Wet ground and the goats: foot rot and liver fluke on the sodden pasture in the wet years; ducks or geese off the far isle on the standing water.
  - Frogs and midges in a wet summer (show only), or a fever that follows a long wet spell near the houses.
- Ditches are done (SIM_VERSION 136; w.wet dat/dn/dg/dc/dy/dh/hy/dk, f.dt; DITCH_* and ditchList/ditchTask/ditchDone/learnDitch in sim.js;
  ditchDrop/ditchSide/DITCH_SILT/DITCH_GONE exported; drawDitch/ditchAt in render.js; yearly `ditched`, `ditchHeld`; probe scripts/_ditchprobe.mjs [years]).
  Only fields with soakOf >= 105 (the least soak that can ever flood) are ditched, so ~15-25 fields on Hais. Drownings fall to ~a quarter. Answers it invites:
  - The silt thrown up when a ditch is cleaned could count as muck for that field (a small soil bonus every five years).
  - New ground: findFieldSite could skip flat wet land, or the village could break it knowing it will have to ditch it.
  - A child or a drunk reveller falling into a full ditch at night; a goat stuck in one; frogs in the ditches in spring (show only).
  - Ditches only drain a field's own water; a main drain to the shore (a long work, several crews) could lower the whole flat.
  - A "Ditcher" byname for someone who cuts many; skill (p.sk.farm) could make the cut faster.
  - Ditched fields could dry out worse in the dry years (lower yield in a drought), a reason to dam them in summer.
- Rooks behind the sowers are done (SIM_VERSION 137; w.crow pl {f,x,y,t,h}, pn/py/pg, pk/pnm learned; f.gb bits 1 grubby turf, 2 walked; GRUB_*/PLOUGH_*
  and ploughFollow/grubCut/grubMul/ploughHour in sim.js; robNests halves once pk is set; summary crowPlough/grubbedYear/grubSaved/grubKnown/grubby;
  yearly `grubbed`; probe scripts/_grubprobe.mjs [years] [seed|live]). Grubby turf unwalked -10%, walked old ground +3%. Live: seen ~Y44. Answers it invites:
  - Scarecrows stood in a field at the sowing could keep the rooks off the grubs too: a reason to pull them up in early spring.
  - Starlings or gulls following the plough near the shore; a gull flock that walks the beach-side fields instead.
  - A wet spring that keeps the flock in the trees through the sowing leaves the new ground grubby: a thin year on new fields only.
  - The children could gather the grubs themselves for the hens or the pigs (swill), if the rooks are gone.
  - Woodcutters sparing the rookery trees once the village knows what the rooks are worth.
- Fishing through the ice is done (SIM_VERSION 138; w.ice fl/fnm/fh/fg/fy/fk/fsy; ICEFISH_* and learnIceFish/iceFishTask/iceFishDone in sim.js,
  iceFishing exported; task 'icefish' keys ih<tile>; yearly `iceFish`; probe scripts/_icefishprobe.mjs [years] [seed|live]). Learned at the
  second freeze; ~15-55 fish a winter on the live probe, tiny next to grain. Answers it invites:
  - A fisher who sits the holes every winter could earn a byname ("Ice-eye"), or the children could be sent to keep the holes chipped open.
  - Seals hauling out on the ice edge in hard winters, or a seal coming up through a fishing hole to breathe (a scare, or a skin).
  - Smoked or salted winter catch in jars, now that the island has salt and a catch in the hungriest months.
  - Wolves walking out on the ice at dusk to a lone fisher; the horn or a dog would matter there.
  - The person who went through could turn timid near water (p.tm), like the sliding children.
- Ringed snouts are done (SIM_VERSION 139; w.pigs rl/rnm/ru/rn/yrn/rh/yrh; RING_* and ringLearn/ringRound/ringer in sim.js; summary pigRingKnown/
  pigRinged/pigRingHeld*; yearly `ringed`, `ringHeld`; ringC in drawPigs; probes scripts/_ringprobe.mjs [years], scripts/_ringbase.mjs [years]
  compares HEAD vs working copy on the live world). Break-outs fall ~8x, pork ~14%. Answers it invites:
  - Ringed pigs cannot clear ground: pigs turned onto a resting field or new clearing to root it over (unringed tame ones only) would make
    the choice of which pigs to ring matter.
  - Culling the wild blood is still open: with break-outs answered, the elders might keep back tame gilts and let the line go tame again.
  - Pannage under the oaks in autumn: ringed pigs can still pick up acorns, so a swineherd child could take them into the woods.
  - A pig that tears its ring out twice could be marked for the killing day first (a small story on the follow card).
- The ague is done, as a problem with a partial answer (SIM_VERSION 140; p.ag tick it ends, w.ague {k,n,d,all,lost,y,yd,h,who} | null;
  AGUE_* and agueDay/agueFalls/agueEnds in sim.js, agueFit/agueSeason/AGUE_BREEDS exported; fit days keep people home via `kept` in act;
  healerTend counts fit days; drawMidges and the ague figure in render.js; summary ague/agueFit/agues/agueAll/agueLost; yearly `ague`/`agueDied`;
  probe scripts/_agueprobe.mjs [years] [reach] [breed]). Stale water (wl >= 5) within 3 tiles of a house, doy 45-225. Live: ~19 cases in the
  wet Y40, 0-11 a year after. The first outbreak's end blames "the bad air off the standing water". Answers it invites:
  - Once the ague has come twice, the healer or the eldest could see that it is the houses by the water: ditch the fields nearest the houses
    first (ditchList ordering), or stop raising new houses within reach of flat wet ground (house siting reads soakOf).
  - Smoke against midges: a smouldering doorway fire of damp straw at dusk in an ague summer (reuses the smudge look; costs firewood).
  - Relapses: an old ague that comes back in a later summer without new bites, so some islanders carry it for years (a byname, "the Shaker").
  - Ducks or frogs on the standing water eating the larvae; a heron on the flooded fields (show only).
  - Farmers who work the wet fields could be bitten too, not only those who sleep near them.
- Pannage is done (SIM_VERSION 141; w.pigs pl/pnm/ph/pt/ms/pdy/pd/ypd/pg/px/ypx; MAST_* and mastSite/mastHerd/mastDay/mastLearn/mastTask/
  mastDone in sim.js, mastOut exported; task 'oaks' given in idleTask to the swineherd; summary pigPanKnown/pigPanOut/pigMast/pigPanDays/
  pigPanLost/pigPanHerd; yearly `pannage`, `mast`, `pigWoods`; probe scripts/_panprobe.mjs [years]). The stand uses rookTree (wood >= 8),
  so it can be the rookery stand. Live: learned Y40, 28-64 days out a year, +5-15 fatness at the killing day. Answers it invites:
  - Woodcutters sparing the pannage stand (and the rookery) once the village knows what the oaks give; felling it moves the pigs farther out.
  - A mast year could feed the wild boars too: more piglets in the woods next spring, more raids on the fields the summer after.
  - Gathering acorns into sacks in a mast year for the pigs in winter, or for people in a famine (leached acorn meal).
  - A dog sent out with the swineherd could turn the wolves, as the herd dog does for the goats.
  - The swineherd could earn a byname after many autumns, or a child could get lost in the woods following a stray pig.

- Doorway smudges are done (SIM_VERSION 142; w.ague sm/snm/sn/sy/st/sty/on; agueSmokeLearn in sim.js, AGUE_SMOKE/AGUE_STRAW/AGUE_SHORT; agueSmoking
  exported; door pots in frame() in render.js; summary agueSmoke/agueSmokeKnown/agueTurned; yearly agueSmoke/agueTurned; probe scripts/_doorsmoke.mjs
  [years] [seed]). The ague is mild on Hais (~1 case a year after Y41), so the smoke saves little; it matters more if the wet years come back. Answers it invites:
  - A house that smokes its door every evening could catch the thatch in a dry, windy spell (ties to the yard fire and the wildfire).
  - Smoke that drives the midges onto the next house along: unsmoked houses just outside reach could take more bites.
  - Bog myrtle or tansy from the healer burnt with the straw (a stronger smoke, a herb the healer must gather).
  - Still open from the ague: ditch the fields nearest the houses first, and stop building houses within reach of flat wet ground.
- Log check (scripts/_dupes.mjs [years] counts repeated log lines on the live world): ~250 lines a year, mostly weather; fog, storm calls and
  hard frost lead. Nothing else is spammy now that the spurred-grain line waits for the last spurred field.
  (It still repeated in the live Y40 as new spurred sheaves came in after the heap emptied; v143 tells it once a year, w.ergot pe.)
- Mast litters for the wild boars are done (SIM_VERSION 143; w.fauna ms/my/mn/mk; mastRoll/mastLitter, MAST_LITTER/MAST_PIGLETS/MAST_OVER/MAST_RAID
  in sim.js; yearly `boarLitter`; probe scripts/_mastboar.mjs [years]). The hunters keep the herd at HUNT_KEEP, so a mast litter is gone within
  a year or two; the raids the summer after are the visible part. Answers it invites:
  - Hunters who read the acorns: after a mast autumn they go out for the young boars in spring, before the grain is up.
  - More boars near the sty in a mast year: more chances for a wild boar to get at the sows (PIG_BOAR_*), more boar-blooded litters.
  - Wolves following the boar litters: a fat spring for the pack, more cubs the year after a mast.
  - A boar sprite with striped piglets trotting behind it at the forest edge in the spring after a mast.
- Salt and axes out of the granary are done (SIM_VERSION 144; w.land dl/dnm/dm/dg/dgy, DEAR_* and dearLearn in sim.js; summary land.dearKnown/
  dearYear/dearAll; yearly `dearSold`; probes scripts/_dearprobe.mjs, scripts/_headcmp.mjs [years] compares HEAD on the live world). Careful:
  w.land.dy is the jetty's direction. Note: ~30k grain at midsummer is only about one year's eating on Hais (it ends the wet Y41 near 9k), so
  the 450-a-head keep is about right; do not loosen it for bulk grain. Answers it invites:
  - A hungry far isle (thin year, lean barns) gets nothing from Hais in the wet years. Selling or lending grain to it against next year's
    harvest ("grain back in a good year") would give the far-isle mood something to remember and let a later visit add debts that go unpaid.
  - The salt pan could be worked harder when the boats bring none (a second pan, or boiling seawater over a fire at the cost of firewood).
  - Hides and amber pile up only from spare grain; a bride with no amber could be a small story when the keep blocks it.
- The wind is done (SIM_VERSION 145; w.wx.wd 0..3 = DIRS4 direction it blows toward, WIND_NAME[wd] where it comes from; WIND_FROM weights
  per weather kind, WIND_VEER, windRoll/windOf in sim.js; windV/wrap in render.js; probe scripts/_windprobe.mjs [years] [seed]). Used by the
  wildfire (start and turning), woodyard sparks, storm weed (WRACK_ONSHORE/OFFSHORE), and on screen by smoke, rain, snow and fog. Answers it invites:
  - Sky lore could read the wind: a wind backing south-west at dusk is already in the frost-signs text; the reader could call rain or a
    frost from it, or a still evening before fog.
  - The dugout: an offshore wind makes the paddle home slow and squalls likelier to carry a swimmer out; an onshore one is safe.
  - Storm tides: a gale blowing onto the low shore at a spring tide is what really drives the sea in (surgeDay could read wd).
  - Fog comes in on a light sea wind: fog days could only start with a wind off the sea toward the village.
  - Roofs: storm damage could fall on the houses on the windward edge of the village first; a hedge or the hall as a windbreak.
  - The log line for a fire turning is rare; a compass or wind vane drawn by the hearth would show the wind at a glance.
  - The jetty spam: in the wet years "Hais has no grain, jars or ale to spare" is logged at every boat (4 in one summer on the live world);
    tell it once a season.
- The sail is done (SIM_VERSION 146; w.canoe sl/snm/sa/sn/sy/sx/syx/sr, task gh/rg; SAIL_*, OFF_ROW/OFF_SWIM, sailDay/sailLanded/windSea in
  sim.js, drawSail in render.js; yearly `sailed`/`sailFish`; probes scripts/_sailprobe.mjs [years] on the live world, scripts/_sailseed.mjs
  [seed] [years]). New worlds must get SAIL_FRESH in learnCanoe (an undefined sl skips the discovery). The deep water and far ground are
  usually fished thin, so the sail adds speed more than fish. Answers it invites:
  - A third ground only a sail can reach on a wind off the land, or a crossing to the far isle in the island's own boat.
  - Trading under sail: the far isle's boats come oftener on a fair wind and stay away on a foul one (barter days could read windSea).
  - A bigger planked boat (from the wreck) that carries two, or goods and settlers.
  - Sky lore for the boat: the eldest calls the wind for the morning, and the timid go out only when it blows onto the beach.
- Storm tides follow the wind (SIM_VERSION 147; w.surge.wd wind of the last tide, -1 before it was kept, ls dugouts spared in the lee;
  SURGE_TILT, tideLevel(lv, wd, fx, fy, x, y) exported, tideAt in sim.js; drawTide caches a per-tile level in render.js; probes
  scripts/_tidewind.mjs [years] [seed|live], scripts/_tidehead.mjs [seed] [years] compares HEAD). Answers it invites:
  - Tide lore: the reader already sees tomorrow's storm (w.wx.nx) and the moon; with the wind known too, the dugout could be carried up
    to the houses only on the nights a gale will blow onto the landing at a spring tide (the losses that are left).
  - A second landing on the other side of the island, so there is always a lee beach to run the boat to.
  - The windward fields drown again and again late game (19-73 fields a tide on seed 20261114 after Y65). A sea bank along that shore,
    built a stretch each winter, would be the answer; the side to build on is the one the gales come from most.
  - Driftwood and storm weed could also land on the windward beaches only (wrack already reads the wind for its strand).
- Shelter from the wind is done (SIM_VERSION 148; w.lee n/y/nm/at, storm spell le/rw; LEE_REACH/EACH/MAX/PICK, leeOf/leeHeld in sim.js;
  yearly `lee`; probe scripts/_leeprobe.mjs [years] [seed]). Storms now go for the roofs with nothing upwind. Answers it invites:
  - A shelter belt: leave (or plant) a strip of trees on the side the gales come from most; the fellers skip those tiles.
  - Hedges and the hall as windbreaks for the houses next to them; new houses sited in the lee of old ones.
  - Draw a torn roof with its thatch blown the way the wind went, so the windward edge reads on screen after a storm.
- The wind vane is done (render.js drawVane/vaneRect/vaneAt, WIND_FROM; b.dmg 2..5 keeps the gale that tore a roof, 1 for fire or older damage).
  Answers it invites:
  - Sky lore could read the vane: a wind backing round to the south-west at dusk is the sign the reader already names for frost and rain.
  - The vane itself could blow down in a big gale (lying in the ring until someone stands it up), or be dyed once there are dyes.
  - Straw from torn roofs could be raked up for the muck heap or the pigs' bedding instead of only lying there until the roof is mended.
- Minding is done (SIM_VERSION 149; w.mind {on [[minder id, house id]], n, y, nm, at}; MIND_* and mindPost/mindDay/mindWork/mindTask in sim.js,
  mindingOf/mindedBy exported; task 'mind' (no key); yearly `minded`; stool sprite and card text in render.js; probe scripts/_mindprobe.mjs
  [years] [seed|live]). One minder per house a day; on the live world it is 1-3 a day because few islanders are past 58 yet. Answers it invites:
  - A minder could keep the little ones of two neighbouring houses at once (one door, more children) once the old are few and the young many.
  - Teaching at the door: a minded child of 5-6 picks up a first skill from the minder's old trade (p.sk starts above zero).
  - A minder who nods off on a warm afternoon: the one day a child slips off to the pool (a search, or a near miss in the chronicle).
  - Stories at the door in the day, not only on the longest night: the minder's tales could seed the children's later bynames or fears (p.tm).
  - Mothers freed by a minder could go back to the work sooner after a birth; now nothing keeps a mother home, so there is no gain to show yet.
- Roof fires are done, as a problem only (SIM_VERSION 150; w.hf {n, rb, sv, yr/y/yb, sk, sb, cur {at, h, wd, b [[id, hours, hands, fallen]], r, s, g,
  hands, seen, nm, gn}}; HF_* and hfDay/hfLight/hfHour/hfFall/hfOver/hfFight in sim.js, hfOn() exported; task 'hfire'; drawRoofFire() in render.js;
  yearly `roofFires`/`roofsBurnt`; probe scripts/_hf.mjs [years]). Live probe: 8 fires in 20 years, 5 roofs lost and 5 saved; test seeds 4-9 a
  century, the worst taking 4-5 roofs and a granary on a dry winter wind. Granaries catch too (400 grain each). Nobody has an answer yet. Answers it invites:
  - Fire hooks: a long pole with a hook kept by the hearth to drag burning thatch off before it falls in (fewer roofs lost, HF_FALL up).
  - A firebreak in the street: after a fire that takes 3+ roofs, new houses go up three tiles apart (HF_REACH stops at 2), or a granary is
    never built beside a house again.
  - Clay daub over the smoke hole, or a wicker spark-catcher above the hearth (HF_SPARK down) once the potter's clay is known.
  - A fire watch on bitter, still winter nights when the hearths are banked high, like the sky reader's storm calls.
  - Wetting the thatch: the children carry water up from the well and throw it on the downwind roofs (ties in the well and the yard trough).
  - The burnt-out family is taken in by kin instead of sleeping by the hearth (the fostering code already moves children).
- Soaking the downwind roofs is done (SIM_VERSION 151; w.hf wl/wnm/ws/wn, cur wt [[id, buckets]]/wk/wc; HF_SOAK/HF_SOAK_MAX/HF_WETTERS/
  HF_WET_AGE and hfWet/hfWetLearn/hfSoaked in sim.js; task 'hwet'; soaked thatch and the jar sprite in render.js; summary roofFire.soak*;
  probes scripts/_soakprobe.mjs [years] [seed], scripts/_soakhead.mjs [years] [seed] compares HEAD). Learned at the first lost roof. On seed
  20261114 leaps per fire went 1.07 -> 0.91 and roofs lost 59 -> 38 per century. The roof that catches first still nearly always falls in
  (HF_BEAT 0.15 an hour against HF_FALL 3), so fire hooks or ladders are still the obvious next answer. Answers it invites:
  - Leaps in the first hour come before anyone can carry water; a jar of water kept by every door (pottery) would soak the neighbours at once.
  - A dry spring leaves the buckets half full; a long drought with a roof fire is the worst case, and the trough or well could matter more.
  - Children carrying water at night could fall or be scalded; a child who carries at many fires could earn a byname later.
  - The soaked thatch could take longer to dry and rot sooner (a roof that needs mending earlier), a small cost to the answer.
- Spring hunts for the young of the mast are done (SIM_VERSION 152; w.fauna yb ids of the last mast litter, cleared at the next doy 45, ml/mnm learned,
  mh/mq taken; MAST_LEARN_RAIDS/MAST_YOUNG_GAP/ODDS/HARM, mastYoung/mastHunt/mastHuntLearn in sim.js; mastYoungIds exported; SQUEAKER sprite in
  render.js; yearly youngBoars; probe scripts/_mastHunt.mjs [years] [seed|live]). MAST_RAID now needs live young. Answers it invites:
  - The young boars could be seen by day at the forest edge in spring (they are only drawn on night raids now), trotting behind the sows.
  - A young boar caught alive instead of speared could go into the sty (more boar-blooded pigs), or be kept as a pet by the children.
  - Wolves following the boar litters: a fat spring for the pack, more cubs the year after a mast.
  - Spring hunts take the hunters off the sowing; a hard spring with a mast litter could leave fields unsown.
- The trade learned at the door is done (SIM_VERSION 153; w.mind tg/tn; DOOR_* and doorDay/doorOf in sim.js; card row 'door' in render.js).
  A child kept 200+ days by one minder leans to the minder's trade at 14 (pull 0.9, between kin 1.2 and housemate 0.6). Answers it invites:
  - A minder with no trade (an old craft master, the old healer) could pass on the craft or the herbs instead: the next potter or herb-woman chosen from the door.
  - The minder's fears and tales (p.tm, the fog, the wolves) could pass to the children the same way, not only the trade.
  - A child who takes the door trade could be named after the minder in the chronicle ("Lobrika, who was Hamor's at the door") when they earn a byname.
- Shared minding is done (SIM_VERSION 154; w.mind sh/ys/snm/sat, MIND_SHARE 2 houses, MIND_MAX 5 little ones, MIND_NEAR 3 tiles; extra
  [minder, house] entries in w.mind.on after the own and kin ones, so minderOf still finds the minder's own door first; mindingAll exported;
  yearly `mindShared`). Only minders who already keep a house share; an old one with no little ones of their own or kin never minds. Answers it invites:
  - An old widow(er) with no grandchildren could take in a neighbour's little ones alone (a fourth pass in mindDay), and be fed for it.
  - A crowded door (5 little ones) could make the minder nod off sooner: the slip-off to the pool idea fits here.
  - (done in v187, see the end of this file) Children kept at one door together could become friends.
  - Mothers freed by a minder still gain nothing in the sim; going back to the work sooner after a birth would make minding pay.

- The fire hook is done (SIM_VERSION 155; w.hf hl/hnm/hn, cur.hk [names]; HF_HOOK 0.5 an hour with 2+ hands, half alone, from the second hour;
  HF_HOOK_LEFT 0.9; b.burnt 2 stripped roof, drawn as a black mat at the foot with the pole on the eaves; probes scripts/_hook.mjs, scripts/_hook2.mjs
  [years] [seed] print hands per roof per hour). Learned at the second lost roof once soaking is known. Hourly traces show the real gap: most
  fires have 0 hands for the first 2-3 hours (asleep, walking), so the first roof still falls before anyone gets there. Answers it invites:
  - A fire watch on bitter, still winter nights (hearths banked high): whoever sits up raises the shout at once, so hands arrive in hour 1.
  - Neighbours of the burning house wake first and run straight to it; a dog barking at the smoke could wake a house.
  - A child who carries the hook to the fire could earn a byname; the hook could break (ash pole snaps) and need remaking.
  - A stripped roof rethatched in a rush with damp straw could catch sooner next time.
- Wolves on the mast litter are done (SIM_VERSION 156; w.fauna wy/wq/wn/cy/cn/ck/cb; WOLF_YOUNG 0.012/day spring-autumn of the mast year,
  never below HUNT_KEEP boars; WOLF_FED_CUBS [1,2], WOLF_FED_OVER 1 past the wolf cap; WCUB sprite in render.js; probe
  scripts/_wolfmast.mjs [years] [seed] [v] [head]). Without the herd guard the boars fell to 1 and never bred again: keep that guard. Answers it invites:
  - The fed cubs could be the ones that turn into the lone wolf (a big litter means one more young wolf driven out of the den).
  - A hunter who finds the wallow kill could follow the prints to the den and take the cubs in spring (den hunting), or bring one home as a second dog.
  - The pack lies up a day after a kill; a fed summer could also mean fewer stalkings of people that season, so the mast is a mixed blessing.
  - The fed cubs leave at doy 300 only one a year; a hard winter on an over-full pack could drive it to the goat pen harder (WOLF_DEER, pen raids scaled by pack size).
- The dozing minder is done (SIM_VERSION 157; w.mind.dz {n, y, f found, wt hauled out, d drowned, el/en eyes learned, eg caught by the eyes, ey [[minder, child]]
  today, cur {id, m, x, y, k 0 shore 1 pool 2 woods, t, s, wk, at, hs}}; DZ_* and dozeGoal/dozeEyes/dozeHour/strayAct/dozeLearn in sim.js; dozing/strayOf/eyesOf
  exported; tasks 'stray', 'seek', 'eyes'; yearly `strays`; probes scripts/_doze.mjs [years] [seed|live], _doze2.mjs (minder-hours), _doze3.mjs (eyes placement)).
  The big children often start far off at the hearth, so the eyes count from the moment they set off for the door. Answers it invites:
  - A wattle hurdle across the path from a door to the water (once a child has drowned there), or houses by the shore never minded at.
  - A child who keeps the eyes many summers could earn a byname, or become the next minder-like role (the village's child-keeper).
  - A dog lying by the minder's door could bark when a little one goes (the dogs already find lost ones in the fog).
  - The minded child who was hauled out of the water could fear it later (p.tm), and never wade for cockles.
- The whooping hall is done (SIM_VERSION 158; w.cough wl/wn/wi/wk/wy/wo/wb/wv, careful: w.cough.hs is the honey spent; COUGH_HALL_* / COUGH_CRADLE,
  hallBeds/hallSpared/coughBed in sim.js, coughHall exported; yearly `coughHall`; probes scripts/_coughhall.mjs [years] [seed|live], scripts/_coughcmp.mjs
  [years] [runs] [head|new]). Trace finding: by the time the cough comes back (COUGH_GAP 4 years) the big children have all had it, so nearly every case
  is a baby or toddler born since. They catch it from each other at play, so the hall children matter less than keeping the babies in. Answers it invites:
  - A coughing baby under 2 stays at home with its mother, so a house with two little ones still passes it from cradle to cradle. Taking the
    well baby to a grandmother's house (like the fever lodging) would close that gap.
  - The old who sit up in the hall could catch a chill, or one of them could become known for it (a byname, a tale on the longest night).
  - An outbreak while the hall is in use for a wake, the market in rain, or the harvest home: where do the whooping go?
  - Islands with no hall never learn this. A hut by the woods for the whooping could do the same on a village with no street.
- Old dogs by the doors are done (SIM_VERSION 159; w.mind.dz db barks, dn first dog, cur.dg; DOG_DOOR exported, DOG_DOOR_R, DZ_BARK, DZ_SHIRT;
  mindDoors/dogDoor in dogHour, dozeDog/dozeShout/dozeBark in sim.js; summary strays.barked/barkFirst/doorDogs; grey muzzle and stool tooltip in
  render.js; probes scripts/_doordog.mjs [years] [seed|live], scripts/_doordog2.mjs [days]). Old dogs no longer walk at their owner's heel by day,
  so an old dog's owner is now alone against wolves in the afternoon. Answers it invites:
  - The first barked stray on the live world still reached the water: the hands were 5 hours away in the fields. The awake minder could hobble
    after the child too, or the dog could stand between the child and the water.
  - Only dogs of 8+ count, and on a small island there may be none for years; a pup raised at the door (a "door dog") could be kept for it.
  - A dog that barks at many strays could be remembered at its death ("the old dog who kept the doors"), or get a grave by its owner's.
  - Young dogs left at heel and old ones at the doors: the hunters' and woodcutters' guard against wolves thins as the pack of dogs ages.
- The drying kiln is done (SIM_VERSION 160; w.dk {x, y, nm, at, b, g parched in store, l loose at end of yesterday, n, yy, s, sa, fw, ly, ls};
  PARCH_* and parchSite/learnParch/parchOf/parchTask/parchDone in sim.js, parchSummary/PARCH_WORK exported; task 'parch' (key kd, farm practice);
  drawParch() and the kiln tip in render.js; yearly `parched`, `parchSaved`; probe scripts/_damp.mjs [years] [seed|live]). Note: w.damp.y counts
  open-heap rot too, so most of the "damp" loss in a big harvest year is the heap outside the granaries, which the kiln cannot help. Answers it invites:
  - Kiln fires: drying kilns often burnt down (a spark through the straw floor). A firing could set the kiln roof or the granary beside it
    alight, tying it into the roof-fire code (w.hf), and a watcher could be kept on the batch.
  - Parched grain for the brewer: malt is sprouted grain dried on a kiln, so ale could use the kiln (better ale, or ale that keeps longer).
  - Parched grain does not sprout, so the seed corn must be kept back unparched; parching it all by mistake one year would leave bare fields.
  - Peat or seaweed as kiln fuel once the woods near the village are cut out (the firewood guard stops firings late game).
  - A kiln-keeper with skill: fewer scorched batches, or a "the Dryer" byname after many firings.
- Kiln fires are done (SIM_VERSION 161; w.dk bf floor burnt, fr fires, fg scorched, fc granaries set alight, ft last fire; KILN_* and kilnCatch in sim.js;
  probe scripts/_kilnfire.mjs [years] [seed|live]). Nothing cures them yet; a kiln fire becomes a w.hf roof fire on the granary beside it. Answers it invites:
  - After the second kiln fire, a child or the firer keeps a jar of water and a wet sack by the flue (KILN_CATCH x0.3), or the kiln is moved a tile off the granary.
  - A floor of flat stones or clay tiles over the rods (after pottery skill grows), which cannot catch at all.
  - Firers who have burnt a floor could be wary for life (per-person, p.dd), or a careful firer could earn a byname.
  - A kiln fire in a heat spell with an east wind is the worst case: watch whether it ever takes houses with it.
- The hobbling minder is done (SIM_VERSION 162; w.mind.dz mg/mn, DZ_HOBBLE/DZ_STIFF, hobble() in sim.js; probe scripts/_hobble.mjs
  [years] [seed|live]; the older probes named above are gone). The minder leaves the other little ones at the door while away. Answers it invites:
  - A second little one at the empty door could slip off too while the minder is gone (two strays at once), or the eyes child stays with them.
  - An old one who wades in after a child could take a chill (fever odds) or fall; a minder who saved one could be named for it at the wake.
  - The minder's pace could slow in the heat or with a hurt hip; a stick by every stool (a small craft) could be what makes it work.
- The cheese trestle is done (SIM_VERSION 163; stall kind 'q', CHEESE_SELL 30, HOUSE_CHEESE 2, cheeseKeeper/cheeseWant in sim.js; w.mkt.q/qt, tk.q;
  b.dq day a house ate its own round while the rack was bare, read by houseGuard; probe scripts/_cheesemkt.mjs [years]). Trade houses paid in cheese
  now eat their rounds only above 2 or when the rack is bare. Answers it invites:
  - Milk is still the limit: the rack refills to 60 every summer. A second press or a herder's apprentice would turn more milk into rounds.
  - Honey, hides or goat hair could go on the trestles too, so the market has more to sell.
  - Rats or a damp house could spoil a round on the shelf; a jar to keep it in (pottery) would answer that.
  - The jetty spam is still open: "no grain to spare over the keep, so the salt is paid for out of the granary" is logged at every boat in the wet years.
- Houses keep their own grain (v164, w.hh; b.gp is a house's share of w.food, f.ho a field's house; TITHE 0.1, DOLE 0.6).
  On the live world (probe, 4 years) 10-15 of ~25 houses go bare each year from late autumn, the big families first;
  lone old couples with 5-11 fields sit on 1,500-4,000 days of grain. Notes for part 2/3:
  - Hoards are huge: the richest bins hold years of grain while the common store hits 0 in late winter. Rot in a
    house bin (hoarders' grain rots), lending and gifts are the natural answer.
  - Adults of a bare house sit at hunger ~6.4 on the dole (illness risk doubled) for months. Working a rich house's
    fields for a share, or asking the eldest, should lift that.
  - The whole village still reaps every field; only the grain is split. Sending a house's own hands to its own
    fields first would make a house with few hands slow to bring its crop in.
  - (done in v167: births weigh the house's own bin, see the end of this file)
  - Feasts, trades, brewing and the dogs still gate on the whole store and draw on the houses through hhClamp once
    the common store is empty. Gating them on commonGrain() would make the common store matter more.
  - Fresh worlds start split from day one (hhStart in genesis); new couples get fields only at New Year (HH_LOW
    rebalance), so a house built in spring lives on the dole until then.
- rationPlan now counts late grain still standing after the harvest instead of skipping rationing while any field
  grows. On seed 20261114 the old rule let a run of dry years end in a famine (221 -> 10 at Y81).
- Lending between houses is done (SIM_VERSION 165; w.hh.dl debts, ak, nt diary notes; p.dd.gv / p.dd.rf in standing;
  yearly lent/given/turnedAway/stolen/fieldsForDebt/hoardRot). Left from the owner request: working in a richer house's
  fields for a share of the sheaves (a hand from a crowded house reaps for a full one), and a family deep in debt and
  turned away leaving for the far isle. On Hais the same 5-6 crowded houses (6 mouths, 7 fields) borrow every winter
  and repay every summer; the real fix is shareFields weighting mouths as well as hands. Fields taken for debt can be
  handed back at the New Year by shareFields (HH_OVER), which part 3 (inheritance) should reconsider.
- Heirs and portions are done (SIM_VERSION 166; w.hh oc [[house, ids, head name]] rebuilt daily, yi/li/yf/lf/yw; b.ih [name, year];
  hhHeirs/hhSettle/hhHeirsOf/hhCarry in sim.js, HEIR_TELL, WED_FIELD; hhWealth (exported) and hhSpread; houseWealth() in render.js;
  yearly spread/topFields/inherited/heirFields/portions and a 'wealth' row in the hard-years strip; probe scripts/_heirs.mjs [years] [seed|live] [log|quiet]).
  The New Year reshare (HH_OVER 1.5, HH_LOW 0.5) still caps any holding at 1.5x its fair share, so wealth in ground cannot pile up far;
  it is mostly grain that runs down the family lines. Answers it invites:
  - Raise HH_OVER for inherited ground (an heir keeps what came down to them), and watch topFields: a real landed family over generations.
  - Portions are large (a couple can carry 1,000+ grain into a new house), so young couples rarely start bare now. A dowry custom or a
    bride-price in goats/hides would make marriage between a rich and a poor house a story.
  - The rich could take on hands from poor houses at the harvest for a share of the sheaves (still open from part 2), or hire a herd boy.
  - Heirs who quarrel over a split holding (a feud seed via quarrelBegin), or an eldest son who takes it all once the island is crowded.
- A house's own bin decides births (SIM_VERSION 167; houseFed/hhBirthShape/hhBirthTold in sim.js, BIN_HOPE 0.5; w.hh bq/lq/br/lr;
  birthWait returns 0/1/2, 2 = waiting on the bin alone; yearly `binWait`, `fullBirths`; probe scripts/_binbirth.mjs [years] [live|seed] [head]).
  A house counts its bin plus its mouths' part of the common store. When the island's stores are enough it needs half the cushion
  (BIN_HOPE), and when they are not it needs the whole cushion. A first try with the whole cushion every time cut seed 777 at Y100
  from 355 to 145; at 0.5 it reaches 352. Live world: 2-8 wives a year wait on their bin, and full houses rarely have a child in a lean spring.
  Answers it invites:
  - A waiting couple could ask to borrow for a child (hhLend only lends against hunger now), or work a rich house's harvest for sheaves.
  - Rich houses with many children grow crowded and split; poor ones shrink. Watch topFields and spread over decades for a landed line.
  - The bin-wait count could show in the hard-years strip (a 'cradles' row), next to 'wealth'.
  - A woman from a poor house marrying into a rich one would have her children sooner: matches could start to weigh the bin (a dowry seed).
- The reaper's sheaf is done (SIM_VERSION 168; w.hh sv/sd/sn/sa/sb/sk/sp; SHEAF 0.1, SHEAF_SHORT 180, sheafPays/hhSheaf/sheafTold in sim.js,
  sheafFor exported for the follow card; yearly `sheaves`, `reapedOff`; probe scripts/_sheaf.mjs [years]). A reaper of 14+ from a house whose bin
  is under 180 days a mouth, and under half the owner's, takes 1/10 of the field's grain out of the owner's part, or takes it off what the house
  owes the owner. No sheaf across a feud or bad blood. Live probe: ~700-1,400 grain a year to ~17 short houses, 30-80 of debts reaped off;
  lending stays at 10-25 loans a year. Answers it invites:
  - Reapers still go to the nearest ripe field. A short house's hands could go first to fuller fields (a bias in the harvest pick), and a
    house with few hands could hire them, so a rich old couple's crop comes in last when nobody wants their sheaf.
  - Nearly every house is "short" in the first days of the harvest, because all bins are low before the new grain. Measuring
    shortness on what the house will reap (its fields still standing) would keep the sheaf for the really poor.
  - A generous owner (even temper) could give two sheaves in ten, and a hard one could refuse after a quarrel; the sheaf could ease bad
    blood (rvHeat -1) after a good year of reaping together.
  - Gleaning: children and the old of a bare house walk the cut fields for the dropped ears (a small extra, the poorest only).
- Word from over the water is done (SIM_VERSION 169; w.isle.aw [{id, nm, x, b, y left, m, f, pt spouse, ks [[name, born year, sex]], wd widowed,
  dd died year, hy heard, vy/v visits}], awn/awv/awh; AW_* and awayWord/awayVisit/awayHome in sim.js; guests g.hm 1 the away-one, 2 their family,
  g.kn; probe scripts/_away.mjs [years] [seed|live] [widow]). Only midsummer boats bring word; jetty traders do not. Answers it invites:
  - Visitors could bring a far-isle custom, or a grandchild who stays for a summer; a grown child born over there could come to Hais to marry.
  - Kin on both shores could lower the raid odds or ease a shut sea (foMood) more than one visit does.
  - (checked: the midsummer boat stays away by chance alone, ISLE_COME 0.4; fuel, feud and mood were all fine on Hais)
- Word at the jetty is done (SIM_VERSION 171; w.isle.awj, away-ones gain tk year of the last token and tg what it was, w.land.cur.ask {a, id, st};
  KW_ODDS/KW_VISIT/KW_COME, kinCall/kinWordAct/kinToken/awayNews in sim.js, kinAsking exported; task 'kinword'; probe scripts/_kin.mjs [years] [seed|live]).
  The jetty is 6-7 hours from the village on Hais, so anyone called down must set out when the boat is sighted, not when it ties up. Answers it invites:
  - Tokens the other way: a far-isle keepsake that stays in the house (shown in the house tooltip, handed down with the bin, laid in a grave).
  - A call nobody can answer (kin sick, or none left): the traders leave the news with the eldest, or the name goes unanswered on the beach.
  - A far-isle grandchild of 17+ who comes over with the token to find their kin, and may stay to marry.
  - The haggling line is logged for nearly every boat (15-25 a summer) and crowds the log. Tell only the first of the season, big bargains
    and price swings, and sum up the rest when the boats stop in autumn.
- Gleaning is done (SIM_VERSION 172; w.glean {l [[field id, x, y, grain lying]], g poor houses today, y/a grain this year/ever, ps [[person,
  house, grain]], nm, at}; GLEAN_* and gleanLeft/gleanDay/gleanTask/gleanDone/gleanTold in sim.js, gleanOf exported; task 'glean' keys
  le<fieldId> (never start a key with g or q: release() reads those as fence and hedge claims); yearly `gleaned`; probe scripts/_glean.mjs
  [years] [seed|live]). Poor means under 240 days a mouth, counting the house's own grain still standing. Live probe: 125-1,270 grain a year,
  9-15 gleaners from 4-9 houses. Answers it invites:
  - The tenth sheaf could use the same measure of poor (bin plus standing grain), so it stops paying nearly every house early in the harvest.
  - An owner with a quick temper could chase a child off the stubble (bad blood), or one who leaves the edges ragged could gain standing.
  - Rooks and gulls on the fresh stubble take the ears first, so the children scare them off before they glean.
  - A child who gleans the most for years could earn a byname, or lean to the farm trade at 14.
- Whose ground is whose is done (render.js only: land/landAt/ringLand/drawLand/drawLandCard/houseTitle/landTip, landPin; diorama.js isoHover
  returns the house pointed at; card #land shares its corner and styles with #who). Answers it invites:
  - Reapers go to the nearest ripe field, not their own house's. With the ground ringed this is now visible, and a house's hands could
    lean to its own fields first.
  - A Ground view that colours every field by rich, middling or poor house at once, or boundary stones drawn between holdings.
  - The card could show the house's debts and rank (now only in the hover words), and what it reaped last year.
- Swapping fields is done (SIM_VERSION 173; w.hh zs/za/zg/zt/zk/zb; BALK_* and balkDay/balkGrain/ownSides in sim.js, holdings exported;
  drawBalks in render.js, joined earth in diorama.js; yearly `fieldSwaps`, `balkGrain`). On Hais 13 of 288 touching field sides belonged
  to one house; the probe gives ~75 after 5 years and a third of them after 10. The gain is ~1% of the harvest. Answers it invites:
  - (done in v179, see the end of this file) The New Year reshare could give the field nearest the poor house's door.
  - A house's hands could lean to their own ground at the harvest now that it lies together (watch the tenth sheaf: it pays only on others').
  - Rust crosses the balks as easily as ploughed ground. A balk could slow it, so broad fields yield more but catch the rust worse.
  - Ditches, hedges and muck belong to nobody; a house with its ground in one piece could tend its own.
  - A stubborn head who will not swap the one field in the middle of a neighbour's piece: bad blood, or a price in grain.
  - Late game timber still falls to 0 around Y97-100 on seeds 20261114 and 4242.
- Own ground first is done (SIM_VERSION 174; w.hh og/on began, cr [[house, fields cut, by own hands]], cl [[house, day]] grain all in, ht year told;
  OWN_* and fieldFor/ownDay/ownCut in sim.js, fieldOf exported for the follow card; yearly `ownCut`, `helpCut`; probe scripts/_own.mjs [years] [off]).
  It covers sowing too. Starts on the first morning with ripe grain once 8 houses are lived in. Live probe: 48% of the fields are cut by their
  owners in the first year, 58-64% after; the tenth sheaf falls from ~1,000 grain a year to ~250-600. Answers it invites:
  - A late house could call for hands before a storm the sky reader has seen; the evening reaping (prepTask) still takes the nearest field.
  - Fields resown after a late frost make the "last house" of the year very late (30-50 days behind). Tell those apart from slow reapers.
  - Seed 20261114 has 70 couples waiting for a house at Y100, with timber at 0 and the island full: bigger houses or fewer posts would answer it.
- The first sheaf is done (SIM_VERSION 175; w.hh fs {h, y, d, n, r, nm}, fk, hn/hp [[helping house, owner house, fields]] this/last harvest,
  p.dd.hl fields cut for others; FIRST_STAND, LENT_TRUST/COOL/MOST in sim.js, firstIn exported; firstSheaf in render.js, isoSheaf in diorama.js;
  yearly `firstIn`). A first try with LENT_TRUST 0.25 and extra gifts cut the houses turned away at every door from 19 to 7 in 15 live years,
  which took the bite out of a bare bin; keep it near 0.1. Answers it invites:
  - A house of two or three with 5-6 fields wins as often as a big one. Two houses that race every year could become rivals (rvHeat +1).
  - A house first in three years running could sell its seed at the market, or be asked by the others when to cut.
  - The old sheaf could go to the hens, or be ploughed into the first furrow in spring, instead of just coming down.
  - Help is spread thin: most pairs are one field, because a hand goes to the nearest neighbour. Hands could go first to a house that helped theirs.
- The trading season and the fever lodging are summed up (SIM_VERSION 176; w.land.sn, SEASON_FRESH/seasonTold/BARGAIN_TELL 20 in sim.js;
  w.lodge hl, mo). First boat, first empty boat, hard bargains and the first house of an outbreak are told; the rest comes in one line at
  the end. A called storm or fog that comes true is no longer told twice. Text only: the island lives the same life as before. Still open:
  - Most repeated lines a year on Hais: "Fog by morning" (~16, storm calls look alike), market day ends (~7, mostly 0-2 things sold),
    snowmen, hard frost and heat starts (~5 each), hedges laid (~4), bitter nights in the hall (~4), "goes away with nothing but a promise" (~3).
  - Bug: when there is no spare grain and jars or jugs alone pay, the goods can cost less than they should, down to nothing ("for a
    promise"; seed 777 got 10 baskets of salt free in Y16). landTrade counts all the jars in the purse but pays at most half in them.
  - The season line could say how the year compares with the last ("twice the salt of last summer"), or name a year with no boats.
- Speed: a shortcut in act() for people asleep in bed, hourly lists for layTask and a cheaper balkDay were tried again and gave nothing that
  could be measured, so they were left out. About a third of the time goes to recompiling, not to the simulation. Cost follows the number of people
  (~10.7 ms a person a year on the live world), so the 1,500 ms limit will be met as Hais grows past ~140 on average.
- The lax beach watch is done (SIM_VERSION 177; w.watch dz tonight's watcher sleeps, nod found asleep since the last boat, off year given up, ck year last
  weighed, go hour to set out; WATCH_* and watchWeigh/watchKnew in sim.js, watchDoze/watchElder/watchQuiet exported; quiet years count from w.raid.y).
  Watchers used to leave at 19:00 and arrive hours after the raiders had landed, so nearly no boat was ever turned back; now they leave from noon on.
  About a third still arrive after 21:00, because they start from far fields. With a friendly far isle no raid ever comes, so the relit fire and the
  raid on an empty beach are rare. Answers it invites:
  - (done in v178, see the end of this file) The one who remembers tells the raid on the longest night.
  - A pair of lovers could light the cold ring of stones.
  - The horn and the bear fire could grow lax the same way after quiet years; the next fog or bear then finds nobody ready.
  - A watcher who slept through a raid could lose standing (p.dd) or carry a mocking name.
  - The watcher could be picked from those already near the beach (fishers), so fewer arrive late.
- The tale of the raiders is done (SIM_VERSION 178; w.watch.tl {y, at, g hands it passed through, n, nm, ids who heard it}, w.tale.rd tonight's tale is this
  one; WATCH_HEARD/WATCH_FRESH/RAID_TALE_GAP/RAID_PLAY, raidTeller/raidTale/watchHearer in sim.js, raidPlay exported). Told once a watcher has been found
  asleep or the watch is given up, then every 12 years. In a forced probe with no witness left and a hungry, unfriendly far isle, a hearer got the
  watch lit again. The hearers do not keep the watch going long on Hais: 41 quiet years make even them nod off. Answers it invites:
  - The other lessons could be handed down the same way: the fog tale (w.tale.lore) never fades now, although nobody alive may have seen a fog death.
  - A tale that has grown too far (four dugouts, 2,240 grain) could make the young distrust the far isle: a lower mood at midsummer, or a refused match.
  - The far isle could have its own tale of the raids; a guest at midsummer tells it from the other side (the hunger, the empty bins).
  - The witness could die before telling it. Then the watch has no reason left at all; the log could say so at the wake.
  - The children who play the watcher could be the ones picked for the beach at 16, and nod off least.
- The New Year share minds where the fields lie (SIM_VERSION 179; w.hh.rs {at, nm, l [[field id, old house, its head then, new house]], j};
  NEW_NEAR and lieFor/partWith/fieldHome/reshareTold in sim.js, fieldWas exported; green stakes in ringLand, wasTip in render.js; probe
  scripts/_share.mjs [years] [old]). A house short of ground may take from any of the bigger holdings, not only the biggest. Live probe
  at Y61, both with 288 fields: 52% of touching sides belong to one house (40% with the old share), 108 pieces (138). Answers it invites:
  - Soil is not weighed: a house can be handed worn-out strips. A head with bad blood towards the eldest could suspect it was done on purpose.
  - A field a house has mucked and ditched for years is hard to give up: a sour New Year (rvHeat), or a gift of grain with the marker stone.
  - Fields are only shared by hands. Weighting mouths a little would help the crowded houses that borrow every winter.
  - New houses could be built beside the family's own ground instead of only along the street.
- The red moon is done (SIM_VERSION 180; w.ecl {n, t, y, on, fr, hush, mk, id, nm, at}; ECL_* and eclHour/eclGap/eclNext/eclCounter in sim.js, moonRed/eclNow/eclShade
  exported; redK, redWord and the pots in render.js, the moon also drawn in diorama.js on that night; summary redMoon; probe scripts/_red.mjs [years] [seed|live]).
  Every 83rd full moon (moon 59, 142, ... from the first day) in the same nights on every island; cloud, rain, snow and fog hide it. The steps are fright, a guess after two
  marks, proof after three. Marks need moon lore (w.moon), which waits for the beach watch. Answers it invites:
  - A foretelling under solid cloud could cost the counter some standing, and one that comes true could add to it (standing() reads p.dd only).
  - The far isle sees the same moon: a guest at midsummer asks what Hais did that night, or the counter's marks go over as a gift.
  - A child born on the night of a red moon could carry it as a byname, or be watched for luck all their life.
  - The proved count could be cut into a stone of the ring, so it outlives the granary doorpost.
  - The sun could go dark once in a century or so: a far bigger fright, by day, with the birds going quiet.
  - (done, see the end of this file) The diorama has no moon on ordinary nights.
- The carrying is done (SIM_VERSION 181; w.street.bi, nb; BIER_* and bierCall/bierCrew/bierHour/bierLaid/bierEnd/bierAct in sim.js, bierNow and
  graveOpen exported; bierSpots/drawBier in render.js; fw() keeps task 'bier' in step for the whole hour). Only deaths with a wake get it.
  The crew is called at 6:00, before the day's work scatters people: called at 8:00, one burying in four waited hours for a mother out in the
  fields. Live probe: 47 buryings in 12 years, filled between 12:00 and 15:00, 1 held up by weather, 3 with a bearer from a house on bad terms.
  Answers it invites:
  - (done in v184, see the end of this file) The dead's own dog could follow the bier and lie by the grave for some days.
  - (done in v196, see the end of this file) The people working near the path could stop and stand while the bier goes by; now only the walkers leave their work.
  - (done in v182, see below) Something laid in the grave: a hunter's spear, a potter's jar, a string of amber.
  - (second ground done in v183, see below) A cairn for the oldest names, once their places have been dug again.
  - Anyone who took a corner across bad blood could be spoken of in the hall at the next choosing of the eldest (standing() reads p.dd only).
- Grave gifts are done (SIM_VERSION 182; g.gv {k, by} on each grave, w.yard gn laid and gf dug up again; GRAVE_GIFTS (exported, text and colour), giftKind/
  giftGiver/layGift/giftFound/amberHeir in sim.js; giftIn in render.js). The gift follows craft, then byname, then trade; children get toys. It starts at
  the second burying walked from the hall, so islands without a hall never have it. Live probe: 114 gifts in 25 years. Amber now goes to a grown daughter
  who has none, or is laid in the grave (~1 in 7 gifts), and a daughter can still take it when the place is dug again. Answers it invites:
  - (done in v183, see below) The burying ground was the weak spot: places were dug again after 7-15 years, and a line was logged each time.
  - The eldest could name a gift on the longest night ("the spear with the snapped point"), or a child could ask what lies under a sign on a stone.
  - A robbed grave: an empty bin, a string of amber in the ground, and bad blood when it is seen round somebody's neck.
  - The tools cost nothing. An axe or a spear in the ground could mean one less in the store (w.land.x), so a poor year brings poorer gifts.
- New burying grounds are done (SIM_VERSION 183; w.yard.m [{x, y, t, nm}], ry; YARD2_W, YARD_MORE 3, YARD_FAR2, GRAVE_REST in sim.js; findYard2Site,
  openGround, graveKin and gravePlace; grave slots 50-99 are in the second ground, and so on, and gravePos() knows them all; yardPlots/drawYew/yewAt/
  yewTip in render.js; probes scripts/_ground.mjs [years] [seed] [from year], scripts/_bierlate.mjs [years]). An old place is dug again only when no
  parent, child, brother, sister, widow or widower is alive; named islanders keep theirs until all four grounds are full. Answers it invites:
  - The land near the hearth is all fields, so the second ground lies ~15 tiles out and the bier gets there at 14:00-16:00. A house could give up a field
    nearer in, for standing or for the place beside the wall.
  - The yew does nothing yet: a bow stave for the hunters, berries that sicken a goat or a child, a sprig on the hurdle, a storm that brings it down.
  - A couple could lie side by side: now each takes the next free place, though the widow's may be in another ground than her husband's.
  - The oldest ground slowly empties of memory: a year when nobody visits it any more could let the goats in to graze between the stones.
- The diorama's nights, weather and visitors are done (diorama.js and render.js only, same world; isoVisitors/isoGreen/isoFires/isoFog in diorama.js;
  visitorTip/beastTip/potFire/watchFire/bowNow/moonSpot in render.js serve both looks). isoVisitors calls drawIsle, drawRaid, drawInc and drawLandBoat
  for the places, so a new boat only has to be added there. Anything drawn only on sc or tc in render.js is still missing from the diorama. Still missing
  (the beach, hedges, fences, ditches, muck, vane, torn roofs, hauled stone and most hover words came later, see the end of this file):
  - Rats, bees and midges; the rookery's nests and the birds in flight; footprints in the snow; the bear pit's cover; the race stake.
  - (done, see the end of this file) People stand taller than a house door when the village is seen close; 0.8 of the size would sit better beside the houses.
- The dog at the grave is done (SIM_VERSION 184; vg/vu/vt/vl/vh on each dog, w.dogs.gv {n, b, nm}, g.dg; DOG_VIGIL/DOG_NIGHTS/DOG_PINE and
  dogMourns/dogWatch/dogFetcher/dogRise/dogBuried in sim.js; dogWatchText/graveDogText in render.js; lying dogs in the diorama). Live probe: 7 watches
  in 14 years, 1 dog buried at an owner's feet. Owners alone gave only 2, because grown dogs mostly belong to people in their prime; that is why the
  dog of the house also stays a few nights for anyone past the cradle. Answers it invites:
  - The bowl of scraps is only told: a child of the family could walk out to the dog each evening (a short task, seen on the map).
  - In a storm or hard frost somebody could carry a hide out to it, or the dog could take harm from the cold.
  - A dog killed by a wolf or a bear is not buried anywhere yet; it could get the same small stone.
  - A dog on a grave at night could bark at a wolf near the wall and wake the houses on that side.
  - The diorama has no hover words for dogs, so the watch can only be read there from the grave and the Dogs row.
- Doubt in the storm calls is done (SIM_VERSION 185; w.lore dt doubt 0..6, db houses that leave the roof bare tonight, dn/dy roofs lost that way, dk, sh [[head id, year]];
  DOUBT_* and doubters/doubtTorn in sim.js, roofBare/roofShame exported; yearly doubtTorn; ropes and stones on roofs now in the diorama too, isoRoped; probe
  scripts/_doubt.mjs [years]). A false alarm adds 2 doubt, a right call takes 1 away 4 times in 10. Live probe, 25 years: 269 calls, somebody leaves a
  roof bare on 114 of them (3 houses on average), 9 roofs lost. The bold and the quick-tempered doubt most, the timid never. Answers it invites:
  - The reader could grow careful after being laughed at: fewer false alarms, but more storms that come unwarned.
  - Fog and frost calls have no doubters yet: a house that lets its little ones out on a called fog day, or a smudger who lights the straw anyway.
  - A neighbour or a grown child could climb up at 22:00 and rope the doubter's roof for them (good blood), or refuse to help mend it afterwards.
  - Two people who both read the sky (reader and apprentice) could disagree in front of the fire, and the houses pick a side.
  - The far isle's traders could be asked what they make of the sky on a day a boat is in.
- Speed: stirring(w) and calledOut() in sim.js hold the rare calls that take people out of the day (lost ones, fires, wrecks, the watch, the vigil). Add a
  new one to BOTH, or nobody answers it. step() skips people who lay asleep and still in the last hour, 01:00-05:00, unless something is stirring. Verify
  pays for person-years: a lucky, bigger Hais fails the limit at the same cost per head, so compare ms per person-year (~10) before blaming a change.
- Dyes are done (SIM_VERSION 186; w.dye {nm, at, k colours known 1..3, kt, pl bundles, nx, n, y, m, c, h [[house id, colour 1..6, tick]]}; DYE_* and
  dyeDay/dyeNext/dyePick/dyeTask/dyeDone in sim.js, DYES/houseDye/dyeSummary exported; task 'dye' key dy, q 0 while picking, else the colour; DYE_COL/dyeCol in
  render.js; yearly `dyed`; probe scripts/_dye.mjs [years]). The colour belongs to the house, so whoever marries in changes theirs. Answers it invites:
  - The blanket on the loom, the blankets carried home from a swap, the wind vane and the sail are still drawn undyed.
  - Dyed cloth for the far isle: guests at midsummer who ask for a red shawl, or a dyed blanket as a dearer thing at the jetty.
  - A ribbon of the mother's colour kept by a daughter who marries out, and laid in the grave with her (grave gifts).
  - Woad and madder could be sown in a small plot by the weaver's house. Rain could spoil cloth hung on the wall; a bad batch could come out brown.
  - Two houses both sure that red was theirs first: a cause for a feud. Now they only avoid each other's colour once there is bad blood.
  - A rich house could wear a dearer colour to show off, and a poor one go without when the weaver wants something for the work.
- Friends from one door are done (SIM_VERSION 187; w.mind.fr {pg [[a, b, days]] still counting, l [{a, b, an, bn, mn minder, t, d}], n, y, m feuds ended, at}; FRIEND_* and friendDay/
  friendsMade/friendTask/friendWait/friendsAcross/friendsMend/friendGone in sim.js, friendOf/friendWords/friendPlay exported; ballAt/drawCatch in render.js, the same ball in
  diorama.js; yearly friends). Live probe: 10-19 pairs in 15-20 years, 0-2 of them marry. Feuds between two friends' houses are rare (none in 35 probe years). Answers it invites:
  - Grown friends do nothing together yet: they could work side by side, help first at each other's harvest, or lend grain to each other's house before anyone else.
  - A friend could lay the ball or the half hazel stick in the grave (grave gifts), or name a child after the one who died.
  - Friends could sit the night at the stones together, or one run out into the fog after the other.
  - Two friends who want the same match, or a friend who sails to the far isle and sends word back at the jetty.
  - A big child with no friend could find one at the scaring, the wading or the ice; now only a shared door makes them.
  - When nobody feuds between friends' houses for decades, the friendship could instead stop a feud from starting (skip such a pair in quarrelBegin).
- The diorama's hedges, fields and beach are done (diorama.js and render.js only, same world; isoFieldState paints the cached ground, isoEdges/isoHedge/isoRail the
  edges of closed blocks, isoBeach the seals, whales, wrecks and weed, isoTorn/isoStraw the roofs, isoYardThings the muck heap and vane, isoHaul the stone). The hover words
  of the pixel map were lifted out of frame() into functions (hedgeTip, sealTip, whaleTip, wreckTip, dogTip, goatTip, hallTip and so on) that isoHover and isoThingTip call.
  Add new hover words as such a function, not inline. Still missing from the diorama:
  - (the woodyard, scrub, hay swaths, rookery, gulls, bees, bear pit, sea ice and snow prints are done, see the end of this file) Rats and midges, the thorn fold, the sick fold,
    trade signs, jars under the granaries, the feud's thorn branch, ropes on granaries.
  - Hover words for the standing stones, the kiln and the thorn and sick folds are still inline in frame().
  - A field in the diorama gives only its stage; the words on soil, muck and rest are in the muckAt branch of frame() and could be lifted out too.
  - Hedges could shelter birds in both looks: a wren or two flitting along a grown hedge in spring.
- Company at the stones is done (SIM_VERSION 188; w.vigil.sb {n, h frights held, nm, at, l [[sitter, companion, names, year]]}, w companion id on w.vigil.cur.on; BESIDE_* and
  besideWho/besideGoes/besideHome in sim.js, besideWords exported; sitters now sit in the diorama too; probe scripts/_beside.mjs [years] [seed|live]). Whoever has run twice gets a
  companion: a friend first, then somebody who once ran too. Live probe, 25 years: 11 such nights, 9 came home grown, 2 ran again, 2 lost their timid temper. Answers it invites:
  - The two could stay close afterwards: help first at each other's harvest, a place at the wake, a word at the grave ("she sat with me at the stones").
  - A companion from a house with bad blood could cool it, as a bearer at a burying does; now the houses are not looked at.
  - (from the friends' list) Friends could go to the stones on the same night even when neither has run.
  - A whole row of children running on one night (4 of 5 in one probe year, with a wolf about) could make the village wait for a quieter moon.
  - An old one on the longest night could tell of the night they ran, so the young know they are not the first.
- The sworn house is done (SIM_VERSION 189; b.sw id of who raises it and has it kept for them, b.rz [name, year] who raised it alone, W.d 1 and W.s [day begun] on the wish, w.amb.o raised
  so far; SWORN_* and swornTask/swornDone/swornDay/roofUp/oathBound in sim.js, swornHouse exported; swornMark/swornTip in render.js, isoSworn in diorama.js). Unfinished sworn houses are left out of
  workLists().raw, so nobody else builds on them. Before, the vow stopped nobody from marrying and gave nothing to do. Live probe, 15 years, 4 runs each: 9-10 sworn houses, wishes come true 20-25 (13-21),
  the same people, births and houses. A first try with a new plot every time left 5-11 houses empty; now an empty house is stripped and raised again first. Answers it invites:
  - A friend from the same door or a brother could carry timber to the plot in the evening, or tease from the fence; now everyone stays away.
  - A sworn house standing ready for years could draw a match over the water: word at the jetty goes to whoever has waited longest, not to whoever has a roof.
  - A gale that takes the roof of a sworn house before anyone has moved in could shake the one who raised it (temper, or a new vow).
  - The other wishes still mostly fail: a boar wish has 6 years and one or two boars a year are taken; the far isle only at midsummer.
- Long-lived blood and the old one's seat are done (SIM_VERSION 190; w.seat {x, y, at, nm, by, id, ln, n, m}; bloodOf/seatDay/seatKidTask in sim.js, seated/seatKids/bloodWords/SEAT_AGE/
  WHITE_AGE/STICK_AGE exported; drawSeat/seatTip/sitsOld/withStick in render.js, isoStick in diorama.js). Blood is hashed from the ids of the islander and both parents, so nothing is saved. Before,
  nobody on Hais had passed 65; in live probes of 30 years the oldest dead were 71 and 76. The oldest is nearly always a minder too, so they mind the little ones from the seat on dry days. Answers it invites:
  - The stories do nothing yet: a child who listened for a season could heed the fog better, keep a calmer temper, or ask for a byname like the one in the story.
  - An old one who lived through the last hard winters or dry years could call them a year early, from the seat.
  - The very old (72 and up) can now really stray into the fog, and the searchers could look by the seat first, or a child be told to keep an eye on them.
  - Islanders with a stick still walk as fast as the young; slower legs would show, but the walk home from the far fields gets long.
  - Long-lived houses could be known for it: a match sought there, or envy from a house that buries its people at fifty.
- Rain under the eaves is done (SIM_VERSION 191; rw loads standing, rc ever, ry this year, rn who, ra when, rf on w.spring; EAVES_* and eaveHouses/eavesDay in sim.js, eavesNow exported; eaveJar/eavesTip in
  render.js, isoEaveJar in diorama.js; yearly `eaves`; probe scripts/_water.mjs [years] [seed|live] [quiet]). Carriers were never the trouble: all 26 thirsty days in 20 live years were storm days,
  when nobody could go out at all, with the rain running off every roof. Now 1 thirsty day and no deaths of thirst (26 and 10 before). Seed 777, 60 years: 1 death instead of 4. Answers it invites:
  - The well is at the bedrock (4 rings) and still dry for about 35 days every year; at 150 people 30 of them walk to the pool each dry day. A second well, or a clay-lined tank by the hall, would be the next step.
  - The jars stand there without anyone setting them out: children could carry them out when the first drops fall, and bring them in again.
  - A house with its roof torn off catches nothing now but drinks the common share; neighbours could be seen to bring it a jar.
  - Standing water could breed midges and carry the ague in a hot spell; now half of it is only thrown out.
  - Thirst is now nearly harmless. A drought with no rain at all and a shrinking pool would bring the danger back.
- Hens and the fox are done (SIM_VERSION 192; w.hens, shape noted above hensShape; HEN_* and FOX_*, henDay/foxDay/foxHour/foxAtDoor in sim.js, hensAt/feathersAt exported; houseHens/drawFox/foxTip/
  henTip in render.js, isoHens in diorama.js; tech `fox`; yearly `hens`, `eggs`, `foxTook`; probe scripts/_fox.mjs [years] [live|seed]). The fox is an open threat: only a dog at the door stops it.
  Live probe, 15 years: hens 9 to 110 at 3 to 30 doors, eggs up to about 1,060 food a year, the first fox in the winter of Y49, 2 to 11 hens taken a year, caught by a dog in Y51, another in Y55. Answers it invites:
  - A snare or pit at the gap the fox uses, found by following the prints in snow (w.trk has the pit already). Its skin could be a collar for the one who caught it.
  - Houses that lost hens have no dog: a neighbour's dog could be lent for the night, or a pup asked for.
  - (done in v201, see the end of this file) A hen as a gift to a poor house (now pairs only go to a house that can feed them), at a wedding, or to end bad blood.
  - (hens are sold since v201, eggs are not) Eggs on the market trestle or for the traders; feathers for a warm bed in winter; the old sheaf to the hens in spring.
  - A vixen with kits in spring, when two foxes cross in one winter; then hens could really run out.
- Speed notes from the same visit. Cost swings by about 10% between histories of the same code, so compare over several (add a number to w.rng after migrating) before blaming a change.
  A building's progress is now counted once: call upTouch(w) wherever b.progress changes in the step path, or housesUp and storeCap go stale.
- Henhouses are done (SIM_VERSION 193; cn, cp, cs, cx, cm, lo on w.hens, op on the fox; COOP_*, coopDay/coopKeeper in sim.js, coopAt/coopKeeper/coopOpen/coopForgot exported; coopTip/hatchOpen in render.js,
  isoCoop in diorama.js). Live probes, 2 runs of 20 years: 29 and 42 built, about half the doors with hens have one, 72 and 39 nights at a shut hatch, 6 and 2 left open, 27 and 37 hens taken. Answers it invites:
  - Nobody is seen shutting the hatch: the child could walk round to it at dusk, and the one who forgot once could go out a second time.
  - A fox turned away night after night could dig under the wattle, so the floor wants stones; or it comes by day, when the hens are out.
  - A feast night, the market or a storm could make forgetting likelier, and a grandparent could ask at supper whether the hatch is down.
  - The child who forgot could be given a chick by a friend's house, or grow up careful (temper).
  - A neighbour who has hazel to spare could weave one for a poor house that has just lost its hens.
- Speed: every key put on the cache object of cacheOf(w) must be listed in its literal. Ten were missing, and adding them saved about 7% in the live check.
- Crossings to the far isle are done (SIM_VERSION 194; w.cross {at, n, ly, l}; CROSS_*, crossDawn/crossOff/crossing/crossHome in sim.js, crossNow/crossedOf exported; a 'paddle' task with isl 1 out, 2 there, 3 home;
  the far fire is drawn in the people loops of render.js and diorama.js). Live, 4 runs of 15 years: 5 to 7 trips. It is always one night so far, because the first calm morning comes at once. Answers it invites:
  - (done in v195, see below) The far side can hold the boat for days, and kin keep a fire on the beach at home.
  - One who has been over could fall for somebody there, and word go over with the traders (wordFor) by name.
  - They could bring something back: a seed, a tune, a way of tying nets, or news of a thin harvest before the boats tell it.
  - A wisher who marries still gives it up; a couple could go together.
  - The boar wish is now the one that mostly fails.
- The answering fire is done (SIM_VERSION 195; kn, kd, kw, hu, kf, nl on w.cross; CROSS_HELD/CROSS_KIN, crossHour/kinFireAct/crossDusk in sim.js, kinFire/kinWaiting exported; task 'kinfire'; fire and glow in
  render.js, isoFires in diorama.js). Kin are called from 13:00 on the day of the crossing and camp on the sand until the boat is in. Live, 4 runs of 15 years: 3 to 7 trips, 0 to 2 night landings. Answers it invites:
  - The crossing itself is still safe. A squall on the way home, with the fire the only thing to steer by, would put something at stake.
  - Nobody brings the two on the beach anything to eat; a child of the house could walk down with a pot on the second evening.
  - Two from houses with bad blood who sit at the same fire for a week could come home on better terms (rvHeat).
  - For one who has no kin able to go, the far spark is unanswered; a neighbour or the eldest could go down instead.
- Speed: the engine keeps a world loaded from JSON with 128 or more top-level keys as a hash table. w.cross was the 128th key, and the live check rose from about 1,250 to 1,750 ms a year
  with no other change. worldShape() in sim.js now writes the loaded world out as a literal of 96 keys plus named stores. Add every new top-level key to its second list, or better, hang new state on an
  object that is already there. Check with node --allow-natives-syntax and %HasFastProperties(w). w.res is still a hash table, because claims are deleted from it all day.
- Standing still for the dead is done (SIM_VERSION 196; hk, hm on w.street, hu/hs/tb on w.street.bi, rs on its dead, st on each grave; BIER_SEEN/BIER_SNUB/BIER_FROM/BIER_BUSY, bierPass/bierStood in sim.js, bierSeen exported; BOWED in
  render.js, also used by diorama.js). They keep their task and only lose the hour. Live, 3 runs of 15 years: 50 to 57 buryings, about 15 standing at a time, a turned back in 0 to 2 buryings. Answers it invites:
  - Dogs, goats and the far-isle traders at the landing take no notice; a dog could sit down by its owner, and a trader could take off a cap.
  - A turned back could be thrown at that house at the next choosing of the eldest, or answered when it buries one of its own.
  - Small children could tag on behind the walkers for a stretch, until somebody calls them back.
  - A grave that nobody stood still for could be tended by one person who was sorry about it later.
- Grown friends still do nothing together, but the first live pair is only grown around Y57, so that idea can wait until then. Probe the ages in w.mind.fr.l first.
- The village pond is done (SIM_VERSION 197; w.spring.pd, shape noted above POND_W; pondDay/pondSite/pondThought/pondTask/pondKid/pondDrawn/pondSlid in sim.js, pondStale exported; drawPond/drawDucks/pondTip in render.js, the pool in isoProps in
  diorama.js; tasks 'pond' (q 0 dig, 1 tread) and 'pslide'; a 'water' task with q 1 came from the pond; yearly `pond`). It needs a well at the bedrock and pottery. Live, 12 years: drawn empty in 5 of them, 220 to 375 loads in a dry year. Answers it invites:
  - People and goats on their way elsewhere walk straight across it. walk() knows only the sea; a tile to go round would fix it for houses too, but costs time in the hottest function.
  - (done in v198, see below) The ducks were only drawn, and only on the pixel map.
  - Somebody small could fall in (mindTask strays), or go through thin ice; now both only happen at the shore.
  - It silts up: every ten years or so it could want digging out, with the black mud carried to the fields as muck.
  - The goats could drink there and foul it, so that a hurdle is set round it; and the weaver could rinse dyed cloth in it and turn it red for a day.
  - A second, larger one higher up could water the fields nearest to it in a dry spring.
- The ducks on the pond are done (SIM_VERSION 198; w.spring.pd.du, shape noted above DUCK_FROM; duckDay/duckHour/duckWard/duckTask/duckSeen/ducksEat in sim.js, ducksAt exported; duckSpots/drawDucks/duckWords/
  duckWalkTip in render.js, drawn in diorama.js from the same duckSpots; tasks 'ducks' (a child on the edge) and 'dwalk' (beside the ducklings); yearly `ducks`). Live, 2 runs of 12-13 years: 4 nests taken in one,
  54 young raised, 3 walks to the pool, 13 midge nights kept off. Answers it invites:
  - Nobody eats a duck yet: one for the pot in a thin autumn, a snare in the reeds, and a quarrel with the children about it.
  - The child who left the nest alone could be known for it, or the one who took the eggs could stand guard over the next nest.
  - A dog off its rope could run into the line on the way to the pool; now the walk is nearly always safe with a child beside it.
  - Eggs could be set under a broody hen (w.hens), and the ducklings then follow the hen to a door and alarm her by swimming.
  - The day the ducks leave could be a sign for the sky reader: early ducks, hard winter.
- Speed: balkDay looked at every pair of fields through Maps once a year (about 3% of all time); it now rules pairs out from one table. tread() and lineOfLand() use whole numbers when both ends are on the map.
- The open table is done (SIM_VERSION 199; w.hh.ot, shape noted above TABLE_GAP; tableDay/tableSpot/tableHour/tableServe/tableAct in sim.js, tableNow/tableOf exported; drawBoard/boardTip/tableTip in render.js,
  isoBoard in diorama.js; task 'table' with q the seat; yearly tables, tableGrain). Only a bin HOARD_DAYS deep and more sets one out, mostly in summer after the harvest. Live, 2 runs of 12 years: 2 to 18 tables a year. Answers it invites:
  - A guest house that does well a few years later could ask its old host back, and a host who falls on hard times be fed in turn.
  - Single people from two houses on one log: a match could start there, as at midsummer.
  - The house that sets most tables could be known for it (a byname, or hands at the choosing beyond the grain given).
  - A rich house with a quick temper at its head never does it: children could be heard saying so, or a poor house look hard at the shut door.
  - A fever could go round the board. Dogs and hens could wait under it for crusts, and the ale or a round of cheese come out on a good night.
- Speed: people who lay asleep and still are now skipped at 22:00 and 23:00 too (not on a night a storm is called). The same trick for those settled by the hearth at 19:00 and 20:00 saved only 1% and changed the world, so it was left out.
- The woodyard, rough ground, hay, rookery, gulls, bees, bear pit, sea ice and snow prints are in the diorama (drawing only; isoWoodyard, isoScrub, isoMown, isoRookery, isoBirds, isoHives, isoPit, isoIce in diorama.js). Both looks now share
  mownGround, beeSpots, eachPrint, gullSpots and rookTrees in render.js, and the hover words lifted out of frame(): rookeryTip, woodyardTip, hiveTip, graveTip, springTip and eleven more. Answers it invites:
  - Put rats, midges over stale water, and the far fishing ground with its gulls into the diorama the same way (give back the spots from the map's function, then draw them).
  - (done, see below) The hall in the diorama has no firelight in its shutters on the longest night or at a wake, and no smoke from the ridge.
  - (done, see the end of this file) The jetty, houses and fields look the same after heavy snow as after light snow; drifts against walls and icicles on the eaves would show a hard winter.
  - (done, see below) Folk splitting wood or chopping have no tool in hand in the diorama: everyone at work only stands there. The pixel map has a small motion for each trade.
- Work in the diorama is done (drawing only, same world; isoWork, isoCarry, isoBack, isoSits, isoOff and isoAfloat in diorama.js). isoPen draws in body units (x to the side they face, y up from the feet), isoBlow
  is one blow of a tool, ISO_STOOP says how far a trade bends. isoOff moves climbers, waders, sliders and ice fishers to where they really are. A new task needs a branch in work() for the pixel map and one in isoWork
  for the diorama. People shrink to 0.78 of their size when seen close (isoTall). Answers it invites:
  - Still bare in the diorama: wreath and flower crowns at midsummer, wolf-skin cloak, amber and shell beads, bandage, newcomers' bundles, the raiders' game, the horn's rings, a baby or a castaway carried up from a wreck.
  - Fishers at the near shore stand with their backs to the land and the line behind them; a figure seen from behind (no face) would show which way people look.
  - The hall is drawn three tiles long but takes up two on the map, so a goat in the street can seem to stand on its roof.
  - The far-isle guests and raiders have no work poses in the diorama yet (isoVisitor only walks, dances or sleeps).
- The dugout taken in the night is done (SIM_VERSION 200; w.watch.th, shape noted above thiefShape; THIEF_*, thiefNight/thiefSets/thiefHour/thiefTold/thiefBack/thiefLost in sim.js, boatTaken exported; w.raid.cur with bt 1 is their boat,
  tow 1 once they have the dugout; w.isle.boat.tow at midsummer, its guests with tk 1 are the three; towed() in render.js serves both looks; yearly boatTaken). Only while the watch is given up and the far isle is friendly. Once it has happened, the
  watch sits at the landing beach instead of below the granary, unless the far isle is hungry and unfriendly. Live, 5 runs of 14 years: 7 times, always brought back. Answers it invites:
  - Nothing but the watch stops it: a dog sleeping by the boat, a rope to a post with a clapper on it, or the dugout hauled up to the dunes for the winter.
  - Children of Hais could dare each other to do the same back, and the eldest would have to row over with them and say sorry.
  - One of the three could stay the summer to work it off, and make a friend or a match; now one can only be pledged at the dance like any guest.
  - Somebody could be blamed first: a hot-tempered house whose son was out that night, until midsummer clears it.
  - The tale of the raiders could gain this night as a second, funnier one.
- Speed, not seen again at v201 (seed 20261114: 1,000 ms CPU at Y60 with 166 people, 1,440 at Y80 with 260, 2,030 at Y90 with 344, rising evenly; no failed searches, houses and fields still find ground). Earlier note: seed 20261114 takes 6,000 to 8,300 ms a year (CPU) between Y80 and Y100 at about 340 people, against 1,500 from Y60 to Y80 at nearly the same number. It was there before v200. Forest is down to
  80 tiles and timber is 0 by then, so look first at searches for wood or free ground that fail and are tried again. Seeds 777 and 4242 average 2,300 and 3,200 ms a year (wall time). Profile Y85 to Y90 before Hais gets that big.
- The hen trestle is done (SIM_VERSION 201; stall kind 'h'; sn sold ever, sy this year, gn pairs given on w.hens; h on w.mkt.tk and w.swap.yk; HEN_SPARE, HEN_POOR, henWant/henSeller/henKeeper/henIn in sim.js; yearly `hensSold`).
  A hen comes from the house with the most of them, and the grain goes there, whoever stands at the trestle. Once hens are sold, the spring pair goes only to a house too poor to buy. Live, 12 years: about 95 sold, 12 pairs given,
  2 of 97 market days with nothing sold at all. Hens reach about 145 at 36 doors in Y57, then the fox brings them down to about 60. The diorama now shows the goods on every trestle. Answers it invites:
  - A hen could get loose out of the crate and run across the green with the children after it.
  - A cock: no chicks at a door where no cock is kept, one lent between houses, and the crowing at dawn as a cause for bad blood.
  - A basket of eggs on the trestle for a house with somebody sick or in childbed.
  - A house that was given a pair could give one back, or on to the next poor house, a few years later.
  - Hens in a year of a hen plague, or a hawk by day now that the henhouses keep the fox out at night.
- Deep snow is done (drawing only, same world; pile = snowPile() in render.js gives on, deep, drift and ice for both looks, set at the start of each drawing; snowCap/houseDrift/snowTip in render.js, isoThatch/isoIcicles/isoDrift in
  diorama.js). A new thatched roof in the diorama should use isoThatch, not isoRoof, so that snow lies on it. Answers it invites:
  - The sim does not know the drifts: somebody could dig out the door in the morning (a short task), and an old one living alone be snowed in until a neighbour comes.
  - A heavy slab could slide off or break an old roof in a thaw; then a house that swept its roof in time would be glad of it.
  - Icicles could fall when a cold spell breaks, or children snap them off to suck or to fence with.
  - The hall, the granaries and the hedges have no drifts against them, and the sand stays bare however deep the snow lies.
- Small text fault: the first open table's chronicle entry (tableDay, sim.js) lacks a space between two sentences ("the bottom of the bins.He lays"). Fix it on the next visit that changes sim.js.
