import {additions} from './sapphire.js';

// A reef is a selection of species present there, not the species' whole range.
export const seas = [
  ['A','Atlantic Ocean','Florida Keys',0,'reef','queen','reef','elk','yellow','four'],
  ['C','Caribbean Sea','Bonaire',130,'caribbean','parrot','nurse','fan','school','fairy'],
  ['P','Pacific Ocean','Great Barrier Reef',240,'pacific','clown','black','table','stripe','palette'],
  ['I','Indian Ocean','Maldives',340,'indian','powder','zebra','bubble','goat','regal'],
  ['R','Red Sea','Egypt',450,'redsea','red','white','nest','hump','purple']
].map(([id,name,reef,cost,art,...first])=>({id,name,reef,cost,art,first}));

// Weights are example individuals or whole colonies, not species averages.
// Lifespans are approximate, including reported maxima and broad estimates.
const rows = [
 ['queen','Queen Angelfish','AC',1200,15,26,'angel','148cec ffc310 00f3ff','The little blue ring on its forehead looks like a crown.'],
 ['french','French Angelfish','AC',1500,15,21,'angel','222e49 ffda42 9db6c5','Young fish clean much larger fishes.'],
 ['tang','Atlantic Blue Tang','AC',420,12,14,'disk','215ef2 54f4ff 0e19a6','These algae grazers start life bright yellow.'],
 ['four','Foureye Butterflyfish','AC',110,'3+',16,'disk','fff6d6 ffbb04 342d40','A false eye near the tail can fool a predator.'],
 ['spot','Spotfin Butterflyfish','A',140,'3+',14,'disk','fffbd7 ffb70a 382944','Look for the black dot at the back of the dorsal fin.'],
 ['wrasse','Bluehead Wrasse','AC',75,3,12,'slim','00dfc9 17a7fb 25167d','Large males have vivid blue heads and black bands.'],
 ['sergeant','Sergeant Major','AC',180,6,12,'disk','ffe637 ffda2f 142245','Five dark bars cross its sides.'],
 ['yellow','Yellowtail Snapper','AC',1400,19,16,'catch','60b6ec ffd400 fefae4','Its yellow stripe runs right into its forked tail.'],
 ['gray','Gray Snapper','AC',2300,30,18,'catch','a7a5a0 e77f54 f4ddcd','Young fish like the shelter of mangrove roots.'],
 ['school','Schoolmaster Snapper','AC',1800,42,16,'catch','f79536 ffe009 fff1b0','Schools often rest under ledges by day.'],
 ['pork','Porkfish','A',570,10,14,'slim','ffd73a ffab00 232e39','This member of the grunt family can make sounds.'],
 ['parrot','Stoplight Parrotfish','AC',2100,9,24,'slim','0fd6af ff674d ffd935','Its beak scrapes algae from rocks.'],
 ['chromis','Blue Chromis','AC',35,5,10,'small','008fff 094ac9 5cecff','It darts above the reef to eat tiny drifting animals.'],
 ['fairy','Royal Gramma','C',12,6,20,'small','9422ff ffcc05 f74bac','It can swim upside down under ledges.'],
 ['doctor','Doctorfish','C',630,15,14,'disk','448dba f0faff 134569','Look for the thin vertical lines on its sides.'],
 ['squirrel','Squirrelfish','AC',310,8,17,'slim','ff5629 ff821f fff1c2','Its big eyes help it see in dim light.'],
 ['nurse','Nurse Shark','AC',88000,25,38,'shark','b39776 b79a79 ffefc8','It can pump water over its gills while resting.'],
 ['reef','Caribbean Reef Shark','AC',49000,25,40,'shark','5987a7 4b7695 ffffff','A powerful swimmer with a pale underside.'],
 ['trigger','Queen Triggerfish','C',2300,12,27,'disk','29cabc ffbe18 2935a5','It can lock a fin upright to stay in a rock crevice.'],
 ['elk','Elkhorn Coral','AC',48000,'100+',24,'coral','ff9350 fff3af d34943','Its flattened arms look like antlers.'],
 ['brain','Grooved Brain Coral','AC',68000,'100+',20,'coral','ffbb35 bdf16d ac591d','Grooves wind across its surface like a maze.'],
 ['fan','Common Sea Fan','AC',850,'20+',18,'coral','ec5295 ffb0f7 b54385','It spreads across the current to catch food.'],
 ['pillar','Pillar Coral','C',55000,'100+',30,'coral','eca24b fce888 ab4e1c','Tiny tentacles wave on tall columns even in daylight.'],
 ['star','Boulder Star Coral','AC',72000,'100+',22,'coral','65d484 fcda41 128569','Tiny star-shaped cups shelter the polyps.'],
 ['longnose','Longnose Butterflyfish','PIR',130,18,16,'disk','ffde00 ffd800 202136','Its long snout reaches into small gaps.'],
 ['regal','Regal Angelfish','PIR',580,15,25,'angel','ff9715 1561b7 ffe346','Its stripes curve as it grows.'],
 ['emperor','Emperor Angelfish','PIR',1200,14,28,'angel','0655ee ffda11 081251','Young fish have circles instead of long stripes.'],
 ['palette','Palette Surgeonfish','PI',500,20,20,'disk','035aff ffd81a 071435','A dark pattern loops around its bright blue sides.'],
 ['clown','Orange Clownfish','P',25,10,26,'small','ff6100 ff9500 24182d','It shelters among sea anemone tentacles.'],
 ['maldives','Maldives Anemonefish','I',30,10,24,'small','ff8020 ffba27 472129','Its pelvic fins are dark, like little black boots.'],
 ['red','Two-band Anemonefish','R',55,10,25,'small','ff8100 ffb521 64221e','Two pale bands stand out on its orange body.'],
 ['thread','Threadfin Butterflyfish','PIR',210,'3+',16,'disk','fff8e8 ffcd05 10172d','A fine filament trails from the dorsal fin.'],
 ['green','Blue-green Chromis','PIR',24,5,11,'small','21e6c2 05aece cbf8cb','Its scales shimmer between green and blue.'],
 ['idol','Moorish Idol','PI',180,5,26,'angel','ffe61c ffffff 1e1d2c','Its long dorsal fin ripples like a ribbon.'],
 ['stripe','Bluestripe Snapper','PIR',570,6,17,'catch','ffae00 ffc806 4fd3ff','Four bright blue lines run along its body.'],
 ['goat','Yellowstripe Goatfish','PIR',630,5,14,'catch','60cec6 ffe024 f5fceb','It feels for food in sand with two chin whiskers.'],
 ['hump','Humpback Red Snapper','PIR',1700,24,19,'catch','ea4247 f55739 ffa28d','A deep groove separates its rounded tail lobes.'],
 ['powder','Powder Blue Tang','I',320,15,21,'disk','37c8ff ffe70a 172947','It grazes on algae in sunny shallows.'],
 ['sail','Sailfin Tang','P',800,20,18,'disk','684343 ffb440 fff3b8','It can spread its fins into tall sails.'],
 ['banner','Red Sea Bannerfish','R',130,8,21,'angel','ffae00 fffae3 101424','A white pennant extends above its back.'],
 ['purple','Purple Tang','R',300,15,23,'disk','492dcb ffd40d 140b53','Look for a yellow tail on a violet body.'],
 ['white','Whitetip Reef Shark','PIR',24000,25,35,'shark','69808d a2b7bd ffffff','White tips mark its dorsal fin and tail.'],
 ['whale','Whale Shark','PIR',6000000,'70+',55,'shark','386692 2b536b ffffff','The biggest fish in the world filters tiny food from water.'],
 ['black','Blacktip Reef Shark','PIR',19000,15,37,'shark','998c75 58626c fffbe6','Its black fin tips are easy to spot in shallow lagoons.'],
 ['zebra','Zebra Shark','PI',28000,25,39,'shark','e5ba71 c79c67 432b25','Striped pups grow into spotted adults.'],
 ['flower','Cauliflower Coral','PIR',6500,'10+',18,'coral','ff7792 fcdda2 f94771','Each bumpy branch is home to tiny polyps.'],
 ['table','Table Coral','PI',28000,'10+',20,'coral','f38740 ffc99d d34e28','Wide flat branches spread out to collect light.'],
 ['bubble','Bubble Coral','PIR',4800,'10+',22,'coral','3cdacd ccfef9 2889a8','Its soft round bubbles expand during the day.'],
 ['mush','Mushroom Coral','PI',1200,'10+',21,'coral','ff678a ffd886 93294e','One large polyp can live on the sand on its own.'],
 ['nest','Bird’s Nest Coral','PIR',3700,'10+',23,'coral','f974ae ffddb3 e64787','Thin pointed branches weave together like a nest.']
];
export const species=Object.fromEntries(rows.map(([id,name,zones,grams,life,value,shape,colors,fact])=>
 [id,{id,name,zones,grams,life,value,shape,colors:colors.split(' ').map(c=>'#'+c),fact,
  kind:shape==='shark'?'Shark':shape==='coral'?'Coral':'Fish'}]));
export const list=Object.values(species);
export const region=id=>seas.find(s=>s.id===id);
// The original list remains the complete World 1 index, including on older saves.
const sapphire=additions.map(([id,name,zones,grams,life,value,shape,palette,pattern,rare,fact,fishbase])=>{
 const colors=palette.split(' ').map(hex=>'#'+hex);
 return species[id]={id,name,zones,grams,life,value,shape,colors,pattern,rare,fact,fishbase,kind:'Fish'};
});
const full=[...list,...sapphire];
export const worldSpecies=(world=1)=>world===2?full:list;
export const localSpecies=(id,world=1)=>worldSpecies(world).filter(s=>s.zones.includes(id));
export const toys=[['ring','Hoop','Swim through a bright ring'],['ball','Beach ball','Bounce a ball together'],['bubbles','Bubble wand','Make a trail of bubbles'],['star','Starfish kite','Chase a spinning star']];
export const paints=[['Sunbeam','#ffb200',0],['Lagoon','#00c7bf',4],['Berry','#fa396b',6],['Violet','#a36aff',8]];
// One wanderer per habitat, away from the landing point.
for(const [id,habitat] of Object.entries({trigger:'cave',sail:'cave',maldives:'cave',banner:'cave',whale:'outer reef'})){
 Object.assign(species[id],{rare:habitat,value:species[id].value*4});
}
