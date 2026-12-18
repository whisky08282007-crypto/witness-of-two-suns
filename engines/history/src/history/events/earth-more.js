// Real-history track: Russia and Byzantium, Central Asia and Persia, Vietnam, and the Pacific, to 1919.
import { earthEvent as E, asItHappened as H } from './earth-helpers.js';

export default [
  // ---------------- Byzantium ----------------
  E({ id: 'by-hagia-sophia', date: 537, tags: ['building', 'faith'],
    title: 'Hagia Sophia',
    text: 'After the Nika riots burned half of Constantinople, Justinian orders a new church of Holy Wisdom. Two mathematicians, Anthemius and Isidore, design a dome that seems to float on light.',
    source: 'Procopius, On Buildings I.1; Mainstone, Hagia Sophia (1988).',
    choices: [
      H('It is finished in under six years. "Solomon, I have outdone you," Justinian is said to cry. It remains the largest cathedral on Earth for nearly a thousand years.', { faith: 8, knowledge: 4 }),
    ] }),
  E({ id: 'by-greek-fire', date: 678, tags: ['war', 'discovery'],
    title: 'Greek Fire',
    text: 'The Umayyad fleet is blockading Constantinople. A refugee engineer from Syria, Kallinikos, offers the emperor a liquid fire that burns on water.',
    source: 'Theophanes the Confessor, Chronographia; Haldon, "Greek Fire Revisited" (2006).',
    choices: [
      H('Siphons on Byzantine ships spray the fire over the Arab fleet. The siege breaks, and the formula is kept so secret it is eventually lost.', { stability: 6 }),
    ] }),
  E({ id: 'by-manzikert', date: 1071, tags: ['war'],
    title: 'Manzikert',
    text: 'Emperor Romanos IV leads the Byzantine army against the Seljuk sultan Alp Arslan in eastern Anatolia. Part of his rearguard, commanded by a rival family, may not be loyal.',
    source: 'Michael Attaleiates, History (an eyewitness); Haldon, The Byzantine Wars (2001).',
    choices: [
      { id: 'loyal', label: 'Keep the rearguard in the battle', hint: 'Byzantium holds Anatolia.', cost: 2,
        text: 'The rearguard holds. Alp Arslan accepts a truce, and Anatolia stays Byzantine.', effects: { stability: 6 } },
      H('Andronikos Doukas withdraws the reserve. The emperor is captured, and in the civil war that follows Turkish clans pour into Anatolia. Byzantium appeals to the West, and the Crusades begin.', { stability: -8, flags: ['crusades'] }),
    ] }),
  E({ id: 'by-1204', date: 1204, tags: ['war', 'faith'], big: true,
    title: 'The Fourth Crusade',
    text: 'Crusaders who owe Venice for their ships have been diverted, first to Zara, then to Constantinople, to put a pretender on the throne. He can\'t pay them.',
    source: 'Geoffrey of Villehardouin, The Conquest of Constantinople; Niketas Choniates, Historia; Phillips, The Fourth Crusade (2004).',
    choices: [
      { id: 'egypt', label: 'Turn the fleet toward Egypt as planned', hint: 'Constantinople is spared.', cost: 3,
        text: 'The Crusade sails for Egypt. Constantinople keeps its walls, its libraries and its strength.', effects: { stability: 4, knowledge: 4 } },
      H('Christian crusaders sack the greatest Christian city. Relics and bronze horses go to Venice; books and art burn. Byzantium never fully recovers.', { knowledge: -6, cohesion: -10, stability: -8 }),
    ] }),

  // ---------------- Russia ----------------
  E({ id: 'ru-vladimir', date: 988, tags: ['faith', 'politics'],
    title: 'The Baptism of Kiev',
    text: 'Prince Vladimir of Kiev has sent envoys to study the faiths of his neighbours. In Constantinople\'s Hagia Sophia, they report, "we knew not whether we were in heaven or on earth."',
    source: 'Primary Chronicle (Povest\' vremennykh let), entries for 986–988.',
    choices: [
      H('Vladimir is baptised, marries the emperor\'s sister and has the people of Kiev baptised in the Dnieper. Rus\' joins the Orthodox world.', { faith: 8, cohesion: 6, flags: ['great-faith'] }),
    ] }),
  E({ id: 'ru-kiev-1240', date: 1240, tags: ['war', 'collapse'],
    title: 'The Fall of Kiev',
    text: 'Batu Khan\'s Mongol army has crossed the frozen rivers and burned Ryazan and Vladimir. Now it surrounds Kiev.',
    source: 'Galician-Volhynian Chronicle; Giovanni da Pian del Carpine, Ystoria Mongalorum (he passed Kiev in 1246).',
    choices: [
      H('Kiev is sacked. Russian principalities pay tribute to the Golden Horde for two and a half centuries.', { pop: -0.02, stability: -8 }),
    ] }),
  E({ id: 'ru-ugra', date: 1480, tags: ['war', 'politics'],
    title: 'The Great Stand on the Ugra',
    text: 'Ivan III of Moscow has stopped paying tribute. Khan Akhmat of the Great Horde marches north, and the two armies face each other across the Ugra river for weeks.',
    source: 'Russian chronicles (Sofia, Vologda-Perm); Halperin, Russia and the Golden Horde (1985).',
    choices: [
      H('Neither side crosses. As winter comes, the Horde withdraws. Muscovite rule from the Horde is over, and Moscow begins to call itself the Third Rome.', { stability: 6, cohesion: 4 }),
    ] }),
  E({ id: 'ru-ivan-terrible', date: 1565, figure: 'ivan-iv', tags: ['politics'], big: true,
    title: 'The Oprichnina',
    text: 'Tsar Ivan IV, his beloved first wife dead (he believes poisoned), leaves Moscow and threatens to abdicate. He returns on one condition: a private state within the state, with its own black-clad army.',
    source: 'Heinrich von Staden\'s memoir; Prince Andrei Kurbsky\'s letters; de Madariaga, Ivan the Terrible (2005).',
    choices: [
      { id: 'refuse', label: 'Stiffen the boyars to refuse his terms', hint: 'No terror.', cost: 3,
        outcomes: [
          { w: 1, trait: { ruthlessness: -1.5 }, text: 'Ivan backs down and rules within limits. The reign stays harsh but not mad.', effects: { stability: 4 } },
          { w: 1, trait: { ruthlessness: 1.5 }, text: 'Ivan has the boyar leaders killed anyway.', effects: { stability: -6 } },
        ] },
      H('The oprichniki terrorise the country for seven years, culminating in the massacre of Novgorod. In 1581 Ivan kills his own son in a rage, and the dynasty ends with his successor.', { stability: -10, pop: -0.005, cohesion: -8 }),
    ] }),
  E({ id: 'ru-peter', date: 1703, figure: 'peter', tags: ['politics', 'industry'], big: true,
    title: 'A Window on Europe',
    text: 'Tsar Peter, who worked incognito as a shipwright in Holland, is fighting Sweden for the Baltic. On a marshy island in the Neva, he orders a fortress and a new capital.',
    source: 'Hughes, Russia in the Age of Peter the Great (1998); Massie, Peter the Great (1980).',
    choices: [
      { id: 'gentle', label: 'Spare the serfs who are dying in the marsh', hint: 'Slower but kinder.', cost: 2,
        text: 'Paid workers build St Petersburg more slowly. Far fewer die in the swamps.', effects: { cohesion: 4 } },
      H('Tens of thousands of conscripted serfs build St Petersburg; many die. Peter shaves the nobles\' beards, founds an academy of sciences and a navy, and wins the Baltic at Poltava.', { progress: 0.06, knowledge: 6, flags: ['russia-westernised'] }),
    ] }),
  E({ id: 'ru-pugachev', date: 1773, tags: ['war', 'politics'],
    title: 'Pugachev\'s Rebellion',
    text: 'A Don Cossack deserter, Yemelyan Pugachev, claims to be Peter III, Catherine the Great\'s murdered husband. Cossacks, serfs and Bashkirs flock to him.',
    source: 'Alexander, Autocratic Politics in a National Crisis (1969); Pushkin, The History of Pugachev (1834).',
    choices: [
      H('The rebellion is crushed and Pugachev executed in Moscow. Catherine tightens serfdom and decentralises rule to the nobles.', { stability: -6, cohesion: -6 }),
    ] }),
  E({ id: 'ru-decembrists', date: 1825, tags: ['politics'],
    title: 'The Decembrists',
    text: 'Officers who saw Paris in 1814 want a constitution. On the day Nicholas I is to take the oath, they march 3,000 soldiers into Senate Square and wait.',
    source: 'Mazour, The First Russian Revolution, 1825 (1937).',
    choices: [
      { id: 'act', label: 'Make the officers act instead of waiting', hint: 'A constitutional Russia.', cost: 3,
        text: 'The rebels seize the Winter Palace before loyal troops arrive. Russia gets a constitution and a parliament.', effects: { stability: -4, flags: ['democracy', 'reform'] } },
      H('They stand in the snow all day. At dusk Nicholas orders cannon to fire on them. Five leaders are hanged, and Nicholas rules for thirty years as a rigid autocrat.', { stability: 4, cohesion: -4 }),
    ] }),
  E({ id: 'ru-bloody-sunday', date: 1905, tags: ['politics'],
    title: 'Bloody Sunday',
    text: 'A priest, Father Gapon, leads a peaceful procession of workers with icons and the tsar\'s portrait to the Winter Palace, to petition for an eight-hour day and a constituent assembly.',
    source: 'Gapon\'s petition; Ascher, The Revolution of 1905 (1988).',
    choices: [
      { id: 'receive', label: 'Make the tsar come out and receive the petition', hint: 'Trust in the tsar survives.', cost: 3,
        text: 'Nicholas meets the delegation. A real parliament follows, and the dynasty wins time.', effects: { stability: 8, cohesion: 6 } },
      H('Guards open fire. Hundreds die in the snow. Strikes and mutinies spread across Russia; Nicholas grants a parliament, then hollows it out.', { stability: -10, cohesion: -8, flags: ['ideological-split'] }),
    ] }),

  // ---------------- Central Asia and Persia ----------------
  E({ id: 'ca-samarkand', date: 1420, tags: ['science'],
    title: 'Ulugh Beg\'s Observatory',
    text: 'Ulugh Beg, grandson of Timur and ruler of Samarkand, cares more for stars than war. He builds an observatory with a meridian arc forty metres long.',
    source: 'Ulugh Beg, Zij-i Sultani (1437); Krisciunas, "The Legacy of Ulugh Beg" (1992).',
    choices: [
      { id: 'protect', label: 'Protect him from his own son', hint: 'The observatory endures.', cost: 2,
        text: 'Ulugh Beg dies old. Samarkand remains a centre of astronomy for generations.', effects: { knowledge: 8, flags: ['astronomy'] } },
      H('His star catalogue of 1,018 stars is the best since Ptolemy. In 1449 his own son has him murdered, and the observatory is destroyed.', { knowledge: 6, flags: ['astronomy'] }),
    ] }),
  E({ id: 'pe-safavid', date: 1501, tags: ['faith', 'politics'],
    title: 'Shah Ismail',
    text: 'A fourteen-year-old leader of a Sufi order, Ismail, takes Tabriz with his red-capped Qizilbash followers and proclaims himself shah of Iran.',
    source: 'Newman, Safavid Iran (2006).',
    choices: [
      H('He makes Twelver Shi\'ism the religion of the state, often by force. Iran\'s distinct identity, and its long rivalry with the Ottomans, begins.', { faith: 8, stability: 6 }),
    ] }),
  E({ id: 'pe-nader', date: 1739, tags: ['war'],
    title: 'Nader Shah Sacks Delhi',
    text: 'Nader, a former bandit who restored Persia, defeats the Mughal army at Karnal. In Delhi, a rumour that he has been killed sparks attacks on his soldiers.',
    source: 'Axworthy, The Sword of Persia (2006).',
    choices: [
      H('Nader orders a massacre; tens of thousands die in a day. He leaves with the Peacock Throne and the Koh-i-Noor. The Mughal Empire never recovers.', { pop: -0.002, stability: -6 }),
    ] }),

  // ---------------- Vietnam ----------------
  E({ id: 'vn-trung', date: 40, tags: ['war', 'politics'],
    title: 'The Trung Sisters',
    text: 'The Han governor of Jiaozhi has executed the husband of Trưng Trắc, a Lạc noblewoman. She and her sister Trưng Nhị raise an army.',
    source: 'Hou Hanshu ch. 24 and 86; Taylor, The Birth of Vietnam (1983).',
    choices: [
      H('They drive out the Han and rule as queens for three years, until the general Ma Yuan returns with an army. They become Vietnam\'s great heroines of resistance.', { cohesion: 8 }),
    ] }),
  E({ id: 'vn-bach-dang', date: 1288, tags: ['war'],
    title: 'The Stakes of Bạch Đằng',
    text: 'For the third time, Kublai Khan\'s armies invade Đại Việt. General Trần Hưng Đạo has iron-tipped stakes driven into the bed of the Bạch Đằng river.',
    source: 'Đại Việt sử ký toàn thư; Yuanshi ch. 209.',
    choices: [
      H('The Mongol fleet is lured in at high tide and impaled as the water falls. Đại Việt remains independent.', { cohesion: 8, stability: 4 }),
    ] }),

  // ---------------- Oceania ----------------
  E({ id: 'oc-polynesia', date: 1000, tags: ['exploration'],
    title: 'The Navigators',
    text: 'Without compass or chart, Polynesian navigators read swells, stars and birds. Double-hulled canoes set out east from Samoa and Tonga into empty ocean.',
    source: 'Wilmshurst et al., PNAS 2011 (dating East Polynesian colonisation); Finney, Voyage of Rediscovery (1994).',
    choices: [
      H('Within three centuries they settle Hawaii, Rapa Nui and finally Aotearoa (New Zealand): the largest area ever settled by one people before modern times.', { knowledge: 6, flags: ['navigation'] }),
    ] }),
  E({ id: 'oc-first-fleet', date: 1788, tags: ['exploration', 'politics'],
    title: 'The First Fleet',
    text: 'Eleven ships carrying about 1,400 people, most of them convicts, arrive at Botany Bay and move on to Sydney Cove. The Eora people watch from the shore.',
    source: 'Journals of Arthur Phillip and Watkin Tench; Karskens, The Colony (2009).',
    choices: [
      { id: 'treaty', label: 'Make Phillip negotiate land with the Eora', hint: 'A treaty, not dispossession.', cost: 3,
        text: 'A treaty recognises Aboriginal land. Settlement is slower and far less violent.', effects: { cohesion: 8 } },
      H('Britain claims the continent as empty land. Smallpox reaches Sydney\'s Aboriginal people within a year; frontier wars follow for over a century.', { cohesion: -8, flags: ['colonies'] }),
    ] }),
  E({ id: 'oc-waitangi', date: 1840, tags: ['politics'],
    title: 'The Treaty of Waitangi',
    text: 'British officials bring a treaty to Māori chiefs at Waitangi. The English text cedes sovereignty; the Māori text, which most chiefs sign, speaks only of governance.',
    source: 'Te Tiriti o Waitangi (Māori text) and Treaty of Waitangi (English text); Orange, The Treaty of Waitangi (1987).',
    choices: [
      { id: 'one-text', label: 'Make sure both texts say the same thing', hint: 'An honest bargain.', cost: 2,
        text: 'The chiefs sign knowing exactly what they give and keep. The treaty is honoured.', effects: { cohesion: 10 } },
      H('About 540 chiefs sign. The difference between the texts leads to land wars in the 1860s and disputes that last into the present.', { cohesion: -4 }),
    ] }),
];
