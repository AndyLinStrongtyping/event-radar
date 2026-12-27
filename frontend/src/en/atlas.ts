import { atlasEntries, type AtlasEntry } from '../collection-atlas';
import { venueById } from './venues';

type Text = Pick<AtlasEntry, 'title' | 'era' | 'imageNote' | 'relationship' | 'introduction' | 'observations' | 'question'> & { source: string; extension?: string; alt: string };
const concept = 'AI concept illustration. It shows the subject in general, not an exact copy of the real';
const texts: Record<string, Text> = {
  'npm-north': { title: 'The Zong Zhou bell', era: 'Late Western Zhou dynasty', alt: 'bronze bell', imageNote: `${concept} bell or its inscription.`, relationship: 'In the National Palace Museum collection. Check the object list to see whether it is on display.',
    introduction: 'This bell left more than sound behind. The words cast on its body record events of the Western Zhou, so reading it today is a little like opening a history book made of bronze.',
    observations: ['The loop at the top shows how it was hung.', 'Decoration and text each have their own place on the bell.', 'The museum\'s record explains the inscription. With that in hand, the shape has much more to say.'],
    question: 'That we can still read these words is part of the story too.', source: 'NPM digital archive: Zong Zhou bell (Chinese)' },
  'npm-south': { title: 'A Tang ewer with one handle, Changsha ware', era: 'Tang dynasty', alt: 'ceramic ewer with one handle', imageNote: `${concept} glaze or proportions.`, relationship: 'Listed in the museum\'s visitor handbook on tea culture. Not guaranteed to be on display.',
    introduction: 'Drinking tea is an everyday act, but the tools once looked different. Seen next to bowls and cup stands, this ewer is one piece of a Tang tea set.',
    observations: ['Spout and handle decide how well it lifts and pours.', 'See where the green glaze stops near the foot.', 'Put tea vessels from several periods together and the change in tea drinking becomes clear.'],
    question: 'Steeping whole leaves was not always the way to make tea. When the tea changed, the table changed with it.', source: 'Southern Branch visitor handbook (Chinese PDF)' },
  chimei: { title: 'Mechanical musicians: self-playing instruments', era: 'Age of mechanical music', alt: 'barrel organ', imageNote: `${concept} instruments at Chimei.`, relationship: 'Based on the museum\'s "mechanical musicians" area, not a list of single objects.',
    introduction: 'Nobody is at the keyboard, and still it plays. Music boxes and barrel organs hide a tune inside a machine; turn the mechanism and the prepared music comes out.',
    observations: ['The part that stores the tune and the part that makes the sound may be far apart.', 'Follow the movement from the power source to the note.', 'If there is a demonstration, listen and look for the moving parts. Check the times on site.'],
    question: 'On a phone, "play" is one tap. Here the whole process happens in front of you.', source: 'Chimei Museum: mechanical musicians (Chinese)' },
  nmns: { title: 'An ancient Egyptian mummy and coffin', era: 'Ancient Egypt; see the label for the date', alt: 'Egyptian coffin and mummy', imageNote: `${concept} mummy, coffin or painting.`, relationship: 'Part of the Life Science Hall at the museum.',
    introduction: 'How did ancient Egyptians think about death, and how did they preserve a body? The museum explains both with a male mummy, his coffin and images. The person in front of you once had a life of his own.',
    observations: ['Wrapping, coffin and display case come from different stages.', 'Pictures and writing on the coffin speak of identity and the afterlife.', 'The notes on research and care tell you what the outside cannot.'],
    question: 'Two stories meet here: how people preserved a body long ago, and how others study and look after it today.', source: 'National Museum of Natural Science: Life Science Hall (Chinese)' },
  ntm: { title: 'The Kangxi map of Taiwan', era: 'Qing dynasty, around 1700', alt: 'old painted map', imageNote: `${concept} geography or original map. Do not use it as a map.`, relationship: 'In the museum\'s collection and digital project. The original, copies and digital versions are different things.',
    introduction: 'Mountains, rivers, settlements and daily life share one long scroll. Unlike the map on your phone, it shows how people at the time pictured Taiwan.',
    observations: ['Zoom into the official digital version and compare how rivers, hills and villages are drawn.', 'Set it against a modern map and look at direction and distance.', 'Labels tell you whether you are looking at the original, a copy or a digital version.'],
    question: 'The same land is drawn differently in every age. What did this painter think was important?', source: 'National Taiwan Museum: Kangxi map project (Chinese)' },
  nmth: { title: 'Coins that linked Taiwan to the world', era: '17th to 19th century', alt: 'old coins', imageNote: `${concept} coins in the collection.`, relationship: 'Based on the museum\'s research on coins in Taiwan, not on one object.',
    introduction: 'A small coin can travel a long way. The museum uses coins that reached Taiwan in the 17th to 19th centuries to talk about trade and contact.',
    observations: ['With or without a hole, round or square, edges and letters all differ.', 'Once you know the type and date, ask how it came to Taiwan.', 'Where a coin was used and where this one was found are two separate stories.'],
    question: 'Look at the change in your pocket. What would someone read from it in a few hundred years?', source: 'National Museum of Taiwan History: coins (Chinese)' },
  nstm: { title: 'A manual telephone exchange', era: 'The age of telephone operators', alt: 'telephone switchboard', imageNote: `${concept} model or its wiring.`, relationship: 'Equipment introduced in the museum\'s telecom gallery.',
    introduction: 'Calling someone once needed a person in the middle. You cranked the phone, an operator answered and plugged in the line. This wall of sockets and cords was the crossroads for every call.',
    observations: ['Sockets, cords and signals each do one part of the job.', 'Asking for a call and connecting it were separate steps.', 'Behind the machine was an operator with a very busy day.'],
    question: 'Today we hardly notice what happens after we dial. Here you can see how much work one call took.', source: 'National Science and Technology Museum: telecom gallery (Chinese)' },
  ntsec: { title: 'Chip-making equipment', era: 'Modern semiconductor technology', alt: 'semiconductor equipment', imageNote: `${concept} machine or how it works.`, relationship: 'A way into the center\'s semiconductor hall. These are not antiques.',
    introduction: 'A chip is tiny, but making one is not. The hall takes the process apart, from materials to production to the lab, and shows what an industry often in the news really does.',
    observations: ['Materials, machines and finished chips together look like a small production line.', 'Choosing materials and controlling conditions are both part of the craft.', 'Every step needs different skills, so one chip is the work of many people.'],
    question: 'The result is almost too small to see, and the equipment behind it fills a room.', source: 'National Taiwan Science Education Center: semiconductor hall (Chinese)' },
  ntmofa: { title: 'Huang Tu-shui, Water Buffaloes', era: 'Original from 1930; the museum holds a bronze cast', alt: 'relief of water buffaloes', imageNote: `${concept} composition by Huang Tu-shui.`, relationship: 'The museum has a bronze cast. The plaster original is in Zhongshan Hall, Taipei.',
    introduction: 'Boys and water buffaloes bring the Taiwanese countryside into one relief. The bronze is in Taichung; the plaster original from 1930 is in Taipei\'s Zhongshan Hall.',
    observations: ['People, animals and plants overlap, which creates depth.', 'Move a little and the light changes the relief.', 'Bronze in Taichung, plaster in Taipei: you can see both on one trip.'],
    question: 'When the same design changes its material, what looks different to you?', source: 'Ministry of Culture collections: Water Buffaloes (Chinese)', extension: 'Taipei City: Zhongshan Hall and the plaster original (Chinese)' },
  nmmba: { title: 'Beluga whales: knowing the world by sound', era: 'Living marine mammal', alt: 'beluga whale', imageNote: 'AI illustration of a beluga in an old-photo style, not a historical or on-site picture.', relationship: 'Based on the museum\'s information about belugas. Check the notices for animals and programs.',
    introduction: 'You notice the shape first, but sound is a better way to understand a beluga. The museum writes about their calls, hearing and behavior, and how they sense the water around them.',
    observations: ['Watch how they swim, breathe and react to each other.', 'Making a sound, hearing one and echolocation are related but not the same.', 'The museum\'s notes on care show the days you do not see through the glass.'],
    question: 'We say "I see" when we understand. What would a beluga say?', source: 'Museum newsletter on beluga acoustics (Chinese PDF)' },
  'okinawa-churaumi': { title: 'The whale shark', era: 'Living fish', alt: 'whale shark', imageNote: 'AI illustration of a whale shark in an old-photo style. Do not use it to identify the species.', relationship: 'From the aquarium\'s species guide. A whale shark is a fish, not a whale.',
    introduction: 'It has "whale" in its name but it is a fish. Look for the gill slits on its sides, then compare it with a beluga.',
    observations: ['Gill slits are the clear difference from whales.', 'Spots, outline and movement all reward a slow look.', 'The guide describes the species; the notices tell you what you can see that day.'],
    question: 'A whale shark is a fish and a beluga is a mammal. Living in water does not make them the same kind of animal.', source: 'Okinawa Churaumi Aquarium: whale shark (Japanese)', extension: 'Japan\'s Ministry of Agriculture: whale shark (Japanese)' },
  'penghu-fossil': { title: 'The Penghu crocodile', era: 'Miocene, about 15 to 17 million years ago', alt: 'crocodile skeleton', imageNote: `${concept} skeleton.`, relationship: 'The star of the museum. It is not a dinosaur.',
    introduction: 'The long snout is hard to miss. This crocodile lived in the Miocene, long before the Ice Age animals of the Penghu Channel. Its skeleton also tells of digging, conservation and rebuilding.',
    observations: ['Snout, spine and armor plates each describe a different part of the body.', 'A complete skeleton on show can include supports and added pieces.', 'Set the date in your mind and the gap to other Penghu fossils becomes clear.'],
    question: 'A skeleton can look complete although not every bone was found together. The restoration notes are often as good as the fossil.', source: 'Penghu County: Penghu Fossil Museum (Chinese)' },
  'zuojhen-fossil': { title: 'The Hayasaka rhinoceros', era: 'Pleistocene', alt: 'rhinoceros skeleton', imageNote: `${concept} specimen or its anatomy.`, relationship: 'A rhinoceros fossil in the park\'s digital collection.',
    introduction: 'There are no wild rhinos in Taiwan today, yet the Cailiao River kept their fossils. Teeth, bones and field notes help us picture the animals that once lived here.',
    observations: ['Look beyond the horn to the teeth, legs and feet.', 'A fossil picked up in the riverbed tells less than one still in its layer.', 'The excavation notes explain what was found and what was added.'],
    question: 'Rhinos are odd-toed and deer are even-toed. Tapirs have four front toes and still count as odd-toed, because the axis that carries the weight matters more.', source: 'Zuojhen collection: rhinoceros molar (Chinese)', extension: 'The park: finding and conserving the rhinoceros (Chinese)' },
  ntt: { title: 'Curved walls and sound caves', era: 'Contemporary theater architecture', alt: 'theater with curved walls', imageNote: `${concept} building or structure.`, relationship: 'Here the building itself is the exhibit.',
    introduction: 'The theater is worth a walk even without a ticket. In Toyo Ito\'s design, continuous curves join wall and space, and the light and views keep changing as you move.',
    observations: ['Openings outside and curves inside seem to continue one shape.', 'Change your position and the same wall looks different.', 'Public areas are open under the house rules; theaters and some areas need a ticket or booking.'],
    question: 'Stand still, then follow the wall. Does the place feel the same?', source: 'National Taichung Theater: tours (Chinese)' },
};
const categories: Record<AtlasEntry['category'], string> = { 器物與歷史: 'Objects and history', 藝術與聲音: 'Art and sound', 科學與技術: 'Science and technology', 生命與化石: 'Life and fossils', 建築: 'Architecture' };

export type EnglishEntry = Omit<Text, 'source' | 'extension'> & { museum: string; venue: string; category: string; image: string; source: { title: string; url: string }; extension?: { title: string; url: string } };
export const englishEntries: EnglishEntry[] = atlasEntries.map((entry) => {
  const { source, extension, ...text } = texts[entry.museum]!;
  return { ...text, museum: entry.museum, venue: venueById.get(entry.museum)!.name, category: categories[entry.category], image: entry.image,
    source: { title: source, url: entry.source.url }, ...(entry.extension && extension ? { extension: { title: extension, url: entry.extension.url } } : {}) };
});
