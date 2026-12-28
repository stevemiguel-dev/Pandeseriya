// All tunable game content. Add breads, decor or neighbors here.
export const INGREDIENTS = {
  flour:  { name: 'Flour',  icon: '🌾', price: 4 },
  yeast:  { name: 'Yeast',  icon: '🫙', price: 2 },
  sugar:  { name: 'Sugar',  icon: '🍚', price: 2 },
  butter: { name: 'Butter', icon: '🧈', price: 7 },
  coconut:{ name: 'Niyog',  icon: '🥥', price: 6 },
  cheese: { name: 'Cheese', icon: '🧀', price: 9 },
};

export const RECIPES = {
  pandesal: { name: 'Pandesal', needs: { flour: 1, yeast: 1, sugar: 1 }, batch: 6, time: 10, price: 5, unlock: 0, color: 0xd9a05b,
    note: 'Soft, crumb-dusted, best dunked in kape.' },
  pandecoco: { name: 'Pan de Coco', needs: { flour: 1, yeast: 1, sugar: 1, coconut: 1 }, batch: 5, time: 16, price: 10, unlock: 4, color: 0xc9853f,
    note: 'Round bread with a sweet bukayo heart.' },
  spanish: { name: 'Spanish Bread', needs: { flour: 1, yeast: 1, butter: 1, sugar: 1 }, batch: 5, time: 20, price: 12, unlock: 10, stage: 2, color: 0xe0ac62,
    note: 'Rolled around buttery sugar filling.' },
  ensaymada: { name: 'Ensaymada', needs: { flour: 1, yeast: 1, butter: 1, sugar: 1, cheese: 1 }, batch: 4, time: 28, price: 24, unlock: 22, stage: 2, color: 0xeec46f,
    note: 'Coiled, buttered, showered in cheese.' },
};

export const DECOR = {
  halaman:   { name: 'Potted Halaman',   icon: '🪴', price: 60,  note: 'Leafy friends by the door.' },
  table:     { name: 'Kape Table Set',   icon: '🪑', price: 150, note: 'A table and two chairs for merienda.' },
  bangko:    { name: 'Bamboo Bangko',    icon: '🎋', price: 110, note: 'A bench out front for kuwentuhan.' },
  rug:       { name: 'Banig Mat',        icon: '🧶', price: 90,  note: 'Hand-woven, warm underfoot.' },
  shelf:     { name: 'Jar Shelf',        icon: '🫙', price: 130, note: 'Garapon of biscocho and candies.' },
  fan:       { name: 'Electric Fan',     icon: '🌀', price: 120, note: 'Sweet relief on hot afternoons.' },
  banderitas:{ name: 'Banderitas',       icon: '🎏', price: 100, note: 'Every day feels like fiesta.' },
  parol:     { name: 'Parol',            icon: '⭐', price: 180, note: 'A glowing star for the Pasko spirit.' },
  radio:     { name: 'Old Radio',        icon: '📻', price: 140, note: 'Lola-approved.' },
  muning:    { name: 'Muning the Cat',   icon: '🐈', price: 250, note: 'Adopts your sunniest corner.' },
  oven2:     { name: 'Second Oven',      icon: '🔥', price: 350, note: 'Bake two batches at once.' },
};

export const PAINTS = {
  cream:  { name: 'Gatas Cream',  hex: 0xf6e3bf, price: 0 },
  pandan: { name: 'Pandan Green', hex: 0xbfd8a6, price: 80 },
  ube:    { name: 'Ube Lilac',    hex: 0xcdb8df, price: 80 },
  mangga: { name: 'Mangga Gold',  hex: 0xf6cd72, price: 80 },
  dagat:  { name: 'Dagat Blue',   hex: 0xa9d3d6, price: 80 },
};

export const NEIGHBORS = [
  { id: 'nena', name: 'Aling Nena', role: 'Sari-sari store owner', likes: 'pandesal',
    look: { skin: 0xc68a5e, shirt: 0xe27d8f, pants: 0x6d5a8c, hair: 0x2f221c, style: 'bun', apron: 0xfff1d6, skirt: 0x6d5a8c, lashes: true },
    hello: ['Iha, pabili! Gising na ang buong kalye.', 'Narinig mo ba ang balita? Mamaya na, gutom ako.', 'Ang bango abot hanggang tindahan ko!'],
    thanks: ['Salamat! Bibilhin ko ulit bukas.', 'Ang lambot! Ikaw na talaga.'] },
  { id: 'tonyo', name: 'Mang Tonyo', role: 'Tricycle driver', likes: 'pandesal',
    look: { skin: 0xa86f48, shirt: 0x4f8fc0, pants: 0x4a4a52, hair: 0x241a16, style: 'cap', cap: 0xd8503c, towel: true, stubble: true },
    hello: ['Boss! Pang-almusal bago pumasada.', 'Isang biyahe muna sa panaderya!', 'Mainit ba? Yung pandesal, hindi ang panahon.'],
    thanks: ['Ayos! Libre kita ng sakay minsan.', 'Solb na ang umaga ko.'] },
  { id: 'bea', name: 'Bea', role: 'College student', likes: 'spanish',
    look: { skin: 0xd9a074, shirt: 0xffffff, pants: 0x35517a, hair: 0x3b2418, style: 'pony', bag: 0xf2a93b, skirt: 0x35517a, trim: 0x35517a, lashes: true, iris: '#7a4a2c' },
    hello: ['Ate, baon ko po for class!', 'Exam week... I need carbs.', 'Hi po! Amoy pa lang, gising na ako.'],
    thanks: ['Thank you po! Papasa na ‘ko nito.', 'Sarap! Ipo-post ko ‘to.'] },
  { id: 'pacing', name: 'Lola Pacing', role: 'Keeper of old recipes', likes: 'ensaymada',
    look: { skin: 0xbd8560, shirt: 0x9dc4a0, pants: 0x8a6f5a, hair: 0xd9d4cf, style: 'bun', glasses: true, elder: true, skirt: 0x8a6f5a },
    hello: ['Apo, ganyan din ang amoy noong dalaga pa ako.', 'Dahan-dahan sa pagmasa, ha?', 'Magandang araw, apo.'],
    thanks: ['Pagpalain ka. Masarap.', 'Parang gawa ng nanay ko.'] },
  { id: 'jun', name: 'Kuya Jun', role: 'Basketball coach', likes: 'pandecoco',
    look: { skin: 0xb77a50, shirt: 0xf0903c, pants: 0x3c6a55, hair: 0x1f1612, style: 'short', big: true },
    hello: ['Pang-merienda ng mga bata sa court!', 'Yo! May pan de coco ba?', 'Practice muna, kain mamaya.'],
    thanks: ['Champion ‘to!', 'Salamat, idol!'] },
  { id: 'liza', name: 'Teacher Liza', role: 'Grade 2 teacher', likes: 'pandecoco',
    look: { skin: 0xe0ae84, shirt: 0xf4c7cf, pants: 0x55606e, hair: 0x4a2c20, style: 'long', glasses: true, lashes: true, skirt: 0x55606e },
    hello: ['Good morning! Para sa faculty room.', 'Ang cute ng panaderya mo.', 'Recess ng teacher din ito.'],
    thanks: ['Very good! May star ka sa akin.', 'Thank you, ang bait mo.'] },
];
