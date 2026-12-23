// Words, dates and colours that sit on top of the film. Times are seconds from the start of each chapter.
const Y=new Date().getFullYear();
// Era colours follow the International Chronostratigraphic Chart.
export const ERA={dust:'#c9b58f',theia:'#ae027e',rain:'#ae027e',life:'#f0047f',oxygen:'#f73563',snowball:'#fecc5c',cambrian:'#7fa056',devonian:'#cb8c37',carboniferous:'#67a599',dying:'#f04028',jurassic:'#34b2c9',cretaceous:'#7fc64e',impact:'#7fc64e',mammals:'#fd9a52',humans:'#ffe619',civilisation:'#fef2ec',epilogue:'#ffffff'};
export const DEEP=[[4567,'#ae027e','Hadean'],[4031,'#f0047f','Archean'],[2500,'#f73563','Proterozoic'],[538.8,'#7fa056','Cambrian'],[486.9,'#009270','Ordovician'],[443.1,'#b3e1b6','Silurian'],[419.6,'#cb8c37','Devonian'],[358.9,'#67a599','Carboniferous'],[298.9,'#f04028','Permian'],[251.9,'#812b92','Triassic'],[201.4,'#34b2c9','Jurassic'],[143.1,'#7fc64e','Cretaceous'],[66,'#fd9a52','Paleogene'],[23.04,'#ffe619','Neogene'],[2.58,'#f9f97f','Quaternary']];
// Years ago, through each chapter
export const CLOCK={
 dust:[[0,4.568e9],[38,4.54e9]],theia:[[0,4.51e9],[32,4.49e9]],rain:[[0,4.48e9],[42,4.35e9]],life:[[0,4.1e9],[36,3.7e9]],oxygen:[[0,3.5e9],[17,2.6e9],[34,2.35e9]],snowball:[[0,7.17e8],[23,6.61e8],[32,6.35e8]],
 cambrian:[[0,5.2e8],[25,5.08e8],[44,5.05e8]],devonian:[[0,3.8e8],[23,3.75e8],[46,3.745e8]],carboniferous:[[0,3.12e8],[21,3.02e8],[33,3e8]],dying:[[0,2.5194e8],[33,2.5185e8]],jurassic:[[0,2.51e8],[13.2,1.54e8],[50,1.52e8]],
 cretaceous:[[0,6.62e7],[21,6.605e7],[38,6.6043e7]],impact:[[0,6.6043e7],[44,6.6043e7]],mammals:[[0,6.6e7],[21.4,5.4e7],[23,1.2e7],[26.8,4e6],[31.4,1.2e5],[33.2,2.2e4],[48,2e4]],
 humans:[[0,3.7e6],[20.2,3.66e6],[21.6,4e5],[32.8,3.9e5],[34.4,67800],[52,67800]],civilisation:[[0,12000],[8.4,9000],[10.4,4580],[18.8,4550],[20.6,100],[30.6,Y-1950],[31.6,Y-1968],[50,Y-1968]],epilogue:[[0,0],[46,0]]};
export const CARD={dust:[1.6,7.6],epilogue:null};
// [from, to, name, detail, italic]
export const SPEC={
 theia:[[8.9,12.9,'Theia','A lost world about the size of Mars'],[24.6,31.2,'The Moon','Gathered from the debris']],
 life:[[13.6,20.4,'Alkaline vents','One leading idea for where life began'],[23,30,'First cells','An artist’s reconstruction']],
 oxygen:[[9.6,16.8,'Stromatolites','Mounds built by photosynthesising microbes'],[24.8,32,'The Great Oxidation','Under way by about 2.4 billion years ago']],
 snowball:[[7.2,13,'Sturtian glaciation','717 to 661 million years ago']],
 cambrian:[[11.4,18,'Trilobite','Among the first animals with complex eyes'],[26.6,34,'Anomalocaris','Roughly 40 centimetres long',1]],
 devonian:[[9.6,13.7,'Dunkleosteus','About 3.4 metres long',1],[35.6,42.6,'Tiktaalik','Between fish and four-legged animals',1]],
 carboniferous:[[12.2,20.4,'Meganeura','Wingspan about 70 centimetres',1]],
 dying:[[8.2,16,'The Siberian Traps','Lava across millions of square kilometres']],
 jurassic:[[7,12.6,'Pangaea divides','Plate positions from Merdith et al., 2021'],[27.4,35.4,'Brachiosaurids','Browsers of the treetops']],
 cretaceous:[[8.4,18.6,'Tyrannosaurus rex','Western North America',1]],
 impact:[[13.8,20.4,'Chicxulub','Yucatán, Mexico']],
 mammals:[[12.2,20.6,'Early placental mammal','No bigger than a shrew'],[33.4,42,'Woolly mammoth','Near the height of the last ice age']],
 humans:[[10.6,18.8,'Laetoli, Tanzania','Footprints 3.66 million years old'],[36,43.6,'Muna, Sulawesi','Hand stencil at least 67,800 years old']],
 civilisation:[[10.4,17.8,'Giza, Egypt','About 2560 BC'],[33.4,41,'Earthrise','First photographed in colour by people in 1968']]};
export const CAP={
 dust:[[5,2.9,'Before there was a world, there was dust.'],[10.5,6.5,'Four and a half billion years ago, the ashes of older stars were circling a newborn sun.'],[27,6.7,'Grain met grain. Stone met stone. And, over millions of years, gravity built a planet.']],
 theia:[[2,5.4,'The young Earth was not alone. A world the size of Mars shared its path.'],[18.5,6.6,'The collision melted our planet. And from the ring of fire it left behind came the Moon.']],
 rain:[[2.5,7.6,'This was the surface. The ground was barely ground, and the Moon hung many times closer than it does today.'],[16,3.9,'Then the planet cooled. And the sky began to fall.'],[24,4,'It may have rained for thousands of years. For millions.'],[32,3.8,'And when at last the clouds opened, there was an ocean.']],
 life:[[3,5.5,'In the dark, where seawater met hot rock, chemistry found a way to copy itself.'],[13.5,3.6,'No one knows exactly where it began. Or when.'],[22,7.5,'But everything alive today, every tree, every whale, every one of us, descends from something like this.']],
 oxygen:[[2.5,4.2,'For most of its history, life on Earth was too small to see.'],[8.5,6.2,'Yet these living stones, built by microbes, breathed out something new. Oxygen.'],[19,5.8,'The iron in the oceans turned to rust. And, slowly, the sky turned blue.']],
 snowball:[[3,5.7,'Seven hundred million years ago, the ice came. And it did not stop at the poles.'],[15,5.5,'For more than fifty million years, the Earth may have been frozen from pole to pole.'],[24,2.7,'Beneath the ice, life waited.']],
 cambrian:[[3,3.8,'And when the ice was gone, the sea filled with animals.'],[11,3.4,'Eyes. Armour. Limbs. Appetites.'],[14.4,5.7,'Almost every kind of animal body we know today first appears in seas like this one.'],[27,6,'This is Anomalocaris. One of the first great hunters the world had ever seen.']],
 devonian:[[3,5,'One hundred and forty million years later, the hunters had jaws.'],[10,6.1,'Dunkleosteus wore its skull as armour. Its teeth were blades of living bone.'],[24.5,6.2,'But in the shallows, something was trying a different idea. Fins, strong enough to push.'],[35.5,5.6,'Tiktaalik. Every animal that ever walked on land began with a step like this.']],
 carboniferous:[[3,6.6,'The land was already green. Forests of giant clubmoss had filled the air with oxygen.'],[12,4,'Insects flew on wings seventy centimetres across.'],[22,3.8,'We are still burning these forests. We call them coal.']],
 dying:[[3,2.2,'Then, Siberia opened.'],[8,8.3,'The eruptions went on for hundreds of thousands of years. The air thickened. The oceans grew hot, and lost their breath.'],[21.5,7.3,'More than eighty percent of marine species vanished. It is the closest life has ever come to ending.']],
 jurassic:[[2.5,6.4,'The survivors inherited a single, vast continent. And then that, too, broke apart.'],[15,2.9,'Into this new world walked giants.'],[27,7.8,'Sauropods. The largest animals ever to walk the Earth. A single one could outweigh a whole herd of elephants.']],
 cretaceous:[[3,7.9,'For more than one hundred and sixty million years, the dinosaurs ruled the land. This was one of the last.'],[21,3.2,'That spring, there was a new star in the sky.'],[27.5,3.1,'It did not move. It only grew brighter.']],
 impact:[[3,2.4,'It was ten kilometres wide.'],[21,5.4,'The day ended in fire. The darkness that followed lasted for years.'],[33,3.3,'Three quarters of all species were gone.']],
 mammals:[[3.5,3.7,'But beneath the ash, something small was still awake.'],[11.5,8,'Mammals had lived in the shadow of the dinosaurs for more than a hundred million years. Now, the shadow was gone.'],[24,4,'They became whales, and bats, and horses, and lions.'],[32,3.3,'And when the ice returned, they walked into it.']],
 humans:[[3.5,2.4,'In Africa, an ape stood up.'],[10,6.5,'Their footprints are still there, pressed into volcanic ash, three point seven million years old.'],[21,5.9,'Their descendants learned to hold fire. And, around it, to tell each other stories.'],[34,7.6,'Almost sixty-eight thousand years ago, someone pressed a hand to the wall of a cave, and blew pigment around it.'],[45,1.9,'I was here.']],
 civilisation:[[3,3.4,'Twelve thousand years ago, we planted seeds.'],[9,4.9,'And the fields became villages. The villages became kingdoms.'],[20,2.4,'And the kingdoms became this.'],[32,7.4,'And then, for the first time in four and a half billion years, something born of the Earth looked back at it.']],
 epilogue:[[3,5.3,'If this film had run to true scale, from the first dust until today,'],[9.5,4.5,'the entire history of our species would have been a single frame.'],[18,2.4,'The story is not finished.'],[22,3.1,'It has only just learned to tell itself.']]};
export const CREDITS=[
 ['About the picture','Everything you saw was drawn live in your browser: no video, no stills. Creatures were sculpted for this film from published anatomy. Colours, sounds and behaviour of extinct animals are informed guesses.'],
 ['Narration','A synthetic voice (Kokoro, Apache 2.0).'],
 ['Score','Composed for this film and played on sampled instruments from VSCO 2 Community Edition (CC0).'],
 ['Moving continents','Plate model by Merdith et al., Earth-Science Reviews, 2021 (CC BY 4.0), via the GPlates Web Service.'],
 ['Earth and Moon','Imagery courtesy of NASA.'],
 ['Human figures','Based on MakeHuman (CC0), re-proportioned for Australopithecus.'],
 ['Surfaces','ambientCG (CC0) and Babylon.js Assets (CC BY 4.0).'],
 ['Tools and type','three.js (MIT). Marcellus and Instrument Sans (SIL Open Font License).'],
 ['Dates','Period boundaries and timeline colours follow the International Chronostratigraphic Chart.'],
 ['The single frame','Homo sapiens is about 300,000 years old. At true scale that is about a twentieth of a second of this film: one frame at 24 frames per second.']];
