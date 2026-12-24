// Centralized catalog, geometries, palettes, templates, and helpers for Studio Buket Custom.
// All snack, accessory, and money entries are generic & trademark-free.
// Shape indices 0..14 preserve lossless compatibility with legacy v1/v2 ?racik= links.

export const STUDIO_TABS = [
  { id: 'picker', label: 'Isi Buket' },
  { id: 'holder', label: 'Wadah & Pita' },
  { id: 'card', label: 'Ucapan' }
]

export const PICKER_CATEGORIES = [
  { id: 'populer', label: 'Populer' },
  { id: 'bunga', label: 'Bunga' },
  { id: 'daun', label: 'Daun' },
  { id: 'snack', label: 'Snack' },
  { id: 'aksesoris', label: 'Aksesoris' },
  { id: 'uang', label: 'Uang' }
]

export const CONTAINERS = [
  { id: 'bouquet', label: 'Buket Tangan', desc: 'Balutan kertas lipat Korean linen' },
  { id: 'bloombox', label: 'Bloombox Tabung', desc: 'Silinder elegan lis emas' },
  { id: 'giftbox', label: 'Gift Box', desc: 'Kotak kado & kertas tisu' }
]

// Calibrated container geometries in 560x840 reference space.
// `bouquet` values match the pixel-aligned wrap_back/wrap_front split output.
export const CONTAINER_GEOM = {
  bouquet: {
    width: 560,
    height: 840,
    binding: [278, 551],
    waistWidth: 79,
    openingLeft: 29,
    openingRight: 529,
    openingPerDomeRadius: 2.25,
    rimHighest: 257,
    rimLowest: 370,
    top: 43,
    bottom: 796,
    left: 25,
    right: 535,
    interior: [
      [29, 257],
      [529, 257],
      [317, 551],
      [239, 551]
    ]
  },
  bloombox: {
    width: 560,
    height: 840,
    binding: [280, 498],
    waistWidth: 280,
    openingLeft: 132,
    openingRight: 428,
    openingPerDomeRadius: null,
    rimHighest: 422,
    rimLowest: 468,
    top: 392,
    bottom: 760,
    left: 124,
    right: 436,
    interior: [
      [132, 422],
      [428, 422],
      [422, 560],
      [138, 560]
    ]
  },
  giftbox: {
    width: 560,
    height: 840,
    binding: [280, 508],
    waistWidth: 320,
    openingLeft: 112,
    openingRight: 448,
    openingPerDomeRadius: null,
    rimHighest: 438,
    rimLowest: 486,
    top: 406,
    bottom: 766,
    left: 102,
    right: 468,
    interior: [
      [112, 438],
      [448, 438],
      [438, 580],
      [118, 580]
    ]
  }
}

export const PAPER_TYPES = [
  {
    id: 'matte',
    name: 'Cellophane Matte',
    mode: 'matte',
    colors: [
      { name: 'Blush Pink', hex: '#f4cad7' },
      { name: 'Putih Salju', hex: '#f7f5f0' },
      { name: 'Krem Hangat', hex: '#e8dbc6' },
      { name: 'Lilac Lembut', hex: '#ddd0eb' },
      { name: 'Sage Lembut', hex: '#cddbc8' },
      { name: 'Dusty Rose', hex: '#d499ab' },
      { name: 'Hitam Elegan', hex: '#38343a' }
    ]
  },
  {
    id: 'kraft',
    name: 'Kraft',
    mode: 'kraft',
    colors: [
      { name: 'Kraft Natural', hex: '#c89b6b' },
      { name: 'Kraft Krem', hex: '#dfc49d' },
      { name: 'Kraft Cokelat', hex: '#996d45' }
    ]
  },
  {
    id: 'gold',
    name: 'List Emas',
    mode: 'gold',
    colors: [
      { name: 'Putih Emas', hex: '#f5f2ec' },
      { name: 'Blush Emas', hex: '#f1cad5' },
      { name: 'Hitam Emas', hex: '#342f36' },
      { name: 'Marun Emas', hex: '#882436' },
      { name: 'Navy Emas', hex: '#2a3c5c' }
    ]
  },
  {
    id: 'satin',
    name: 'Satin / Holo',
    mode: 'satin',
    colors: [
      { name: 'Marun Satin', hex: '#942432' },
      { name: 'Krem Holo', hex: '#f0e7cb', holo: true },
      { name: 'Rose Gold', hex: '#d7969d' },
      { name: 'Biru Es', hex: '#9ec6e0' },
      { name: 'Champagne', hex: '#dec194' }
    ]
  }
]

export const TIE_STYLES = [
  { id: 'classic', name: 'Klasik' },
  { id: 'double', name: 'Ganda' },
  { id: 'minimal', name: 'Minimalis' }
]

export const TIE_MATS = [
  { id: 'satin', name: 'Satin' },
  { id: 'gingham', name: 'Gingham' },
  { id: 'organza', name: 'Organza' }
]

export const TIE_COLORS = [
  { name: 'Merah Marun', hex: '#b32d44' },
  { name: 'Pink Blush', hex: '#e991b1' },
  { name: 'Biru Muda', hex: '#8abce0' },
  { name: 'Kuning Mentega', hex: '#e6c94d' },
  { name: 'Hijau Sage', hex: '#8da484' },
  { name: 'Champagne', hex: '#d8b36d' },
  { name: 'Putih Gading', hex: '#f2ece2' },
  { name: 'Hitam', hex: '#322d31' }
]

export const ITEM_PALETTES = {
  bunga: [
    { name: 'Merah Mawar', hex: '#c23656', meaning: 'Kasih mendalam dan rasa hormat yang tulus.' },
    { name: 'Pink Blush', hex: '#ee9cb2', meaning: 'Perhatian lembut, manis, dan penuh syukur.' },
    { name: 'Putih Salju', hex: '#f5f1ea', meaning: 'Ketulusan, awal baru, dan kesan elegan.' },
    { name: 'Biru Pastel', hex: '#80add9', meaning: 'Ketenangan, kepercayaan, dan doa baik.' },
    { name: 'Kuning Mentega', hex: '#ebc848', meaning: 'Semangat ceria dan hangatnya persahabatan.' },
    { name: 'Lilac', hex: '#b993d4', meaning: 'Rasa kagum yang anggun dan berkesan.' },
    { name: 'Oranye Koral', hex: '#ec7c54', meaning: 'Energi hangat penuh optimisme dan syukur.' }
  ],
  daun: [
    { name: 'Sage Alami', hex: '#789682', meaning: 'Nuansa segar alami yang menyeimbangkan buket.' },
    { name: 'Hijau Pakis', hex: '#547338', meaning: 'Dasar rimbun supaya bunga utama makin menonjol.' },
    { name: 'Putih Mutiara', hex: '#f5f2eb', meaning: 'Aksen ringan seperti kabut lembut di sela bunga.' }
  ],
  snack: [
    { name: 'Biru Klasik', hex: '#3e72b5', meaning: 'Nuansa kemasan segar, ringan, dan modern.' },
    { name: 'Merah Ceria', hex: '#c9383c', meaning: 'Aksen berani untuk perayaan penuh energi.' },
    { name: 'Cokelat Malt', hex: '#6d422d', meaning: 'Kesan hangat, akrab, dan favorit banyak orang.' },
    { name: 'Kuning Madu', hex: '#e3b842', meaning: 'Cerah, ramah, dan langsung menarik perhatian.' },
    { name: 'Hijau Matcha', hex: '#638f52', meaning: 'Sentuhan earthy yang tenang dan kekinian.' },
    { name: 'Ungu Berry', hex: '#7a4a96', meaning: 'Kontras manis yang unik untuk hadiah teman.' },
    { name: 'Pink Stroberi', hex: '#df7c9c', meaning: 'Ceria dan manis, serasi dengan kertas pastel.' }
  ],
  aksesoris: [
    { name: 'Cokelat Teddy', hex: '#a8764d', meaning: 'Hangat dan menggemaskan sebagai kenangan.' },
    { name: 'Krem Boneka', hex: '#d7b998', meaning: 'Netral lembut, mudah dipadukan ke semua tema.' },
    { name: 'Emas Antik', hex: '#c49849', meaning: 'Aksen perayaan yang terasa rapi dan berkelas.' },
    { name: 'Dusty Rose', hex: '#cc8998', meaning: 'Sentuhan romantis lembut yang tidak mencolok.' }
  ]
}

export const MONEY_DENOMS = [
  { id: '5k', label: 'Rp5rb', fullLabel: 'Rp5.000', value: 5000, hex: '#c9a87a', accent: '#8e6b3f' },
  { id: '20k', label: 'Rp20rb', fullLabel: 'Rp20.000', value: 20000, hex: '#6fa893', accent: '#3d6f5d' },
  { id: '50k', label: 'Rp50rb', fullLabel: 'Rp50.000', value: 50000, hex: '#5b8ec2', accent: '#315b88' },
  { id: '100k', label: 'Rp100rb', fullLabel: 'Rp100.000', value: 100000, hex: '#cf6e7c', accent: '#963b4b' }
]

// Indices 0..14 match original Studio v1/v2 IDs; 15..17 are new photo/botanical shapes.
export const SHAPES = [
  {
    id: 'rose',
    idx: 0,
    name: 'Mawar',
    cat: 'bunga',
    role: 'focal',
    band: 1,
    stem: 'green',
    source: 'photo',
    spriteFile: 'flower_rose.webp',
    bloomCm: 8.8,
    defaultHex: '#f08d93',
    tintable: true,
    weight: 1.0,
    meaning: 'Simbol klasik kasih sayang, apresiasi, dan momen yang ingin dikenang.'
  },
  {
    id: 'aster',
    idx: 1,
    name: 'Aster',
    cat: 'bunga',
    role: 'secondary',
    band: 1,
    stem: 'green',
    source: 'photo',
    spriteFile: 'flower_aster.webp',
    bloomCm: 7.4,
    defaultHex: '#d5b9cf',
    tintable: true,
    weight: 0.8,
    meaning: 'Kelopak ceria yang kerap dipilih untuk doa baik dan persahabatan.'
  },
  {
    id: 'hydrangea',
    idx: 2,
    name: 'Hortensia',
    cat: 'bunga',
    role: 'focal',
    band: 1,
    stem: 'green',
    source: 'photo',
    spriteFile: 'flower_hydrangea.webp',
    bloomCm: 13.8,
    defaultHex: '#8eb8e5',
    tintable: true,
    weight: 1.45,
    meaning: 'Rimbun dan lembut, memberi kesan penuh serta rasa terima kasih tulus.'
  },
  {
    id: 'gerbera',
    idx: 3,
    name: 'Gerbera',
    cat: 'bunga',
    role: 'focal',
    band: 1,
    stem: 'green',
    source: 'photo',
    spriteFile: 'flower_gerbera.webp',
    bloomCm: 9.2,
    defaultHex: '#ef9274',
    tintable: true,
    weight: 1.0,
    meaning: 'Mekar terbuka yang memancarkan optimisme dan suasana hangat.'
  },
  {
    id: 'pompon',
    idx: 4,
    name: 'Anyelir',
    cat: 'bunga',
    role: 'secondary',
    band: 1,
    stem: 'green',
    source: 'photo',
    spriteFile: 'flower_carnation.webp',
    bloomCm: 7.8,
    defaultHex: '#efb8be',
    tintable: true,
    weight: 0.85,
    meaning: 'Kelopak bergelombang halus untuk menyeimbangkan fokus utama buket.'
  },
  {
    id: 'sunflower',
    idx: 5,
    name: 'Matahari',
    cat: 'bunga',
    role: 'focal',
    band: 1,
    stem: 'green',
    source: 'photo',
    spriteFile: 'flower_sunflower.webp',
    bloomCm: 11.4,
    defaultHex: '#ebc848',
    tintable: true,
    weight: 1.25,
    meaning: 'Identik dengan semangat baru, kelulusan, dan harapan cerah.'
  },
  {
    id: 'snack_bar',
    idx: 6,
    name: 'Cokelat Bar',
    cat: 'snack',
    role: 'focal',
    band: 1,
    stem: 'wood',
    source: 'vector',
    bloomCm: 10.6,
    defaultHex: '#6d422d',
    tintable: true,
    weight: 1.05,
    meaning: 'Ilustrasi cokelat batangan umum tanpa logo merek untuk buket camilan.'
  },
  {
    id: 'snack_pouch',
    idx: 7,
    name: 'Snack Pouch',
    cat: 'snack',
    role: 'focal',
    band: 1,
    stem: 'wood',
    source: 'vector',
    bloomCm: 11.6,
    defaultHex: '#3e72b5',
    tintable: true,
    weight: 1.2,
    meaning: 'Ilustrasi kemasan camilan gurih atau manis tanpa merek tertentu.'
  },
  {
    id: 'snack_box',
    idx: 8,
    name: 'Biskuit Box',
    cat: 'snack',
    role: 'focal',
    band: 1,
    stem: 'wood',
    source: 'vector',
    bloomCm: 11.0,
    defaultHex: '#c9383c',
    tintable: true,
    weight: 1.1,
    meaning: 'Ilustrasi kotak wafer atau biskuit stik sebagai titik fokus.'
  },
  {
    id: 'snack_candy',
    idx: 9,
    name: 'Permen Loli',
    cat: 'snack',
    role: 'secondary',
    band: 1,
    stem: 'wood',
    source: 'vector',
    bloomCm: 8.4,
    defaultHex: '#df7c9c',
    tintable: true,
    weight: 0.75,
    meaning: 'Aksen camilan manis mungil untuk mengisi celah rangkaian.'
  },
  {
    id: 'leaf_eucalyptus',
    idx: 10,
    name: 'Eucalyptus',
    cat: 'daun',
    role: 'greenery',
    band: 0,
    stem: 'green',
    source: 'photo',
    spriteFile: 'leaf_eucalyptus.webp',
    bloomCm: 11.0,
    defaultHex: '#789682',
    tintable: false,
    weight: 0.55,
    meaning: 'Daun pengisi silver-dollar agar siluet buket tampak jenjang dan seimbang.'
  },
  {
    id: 'leaf_babysbreath',
    idx: 11,
    name: "Baby's Breath",
    cat: 'daun',
    role: 'filler',
    band: 0,
    stem: 'green',
    source: 'photo',
    spriteFile: 'leaf_babysbreath.webp',
    bloomCm: 10.5,
    defaultHex: '#f5f2eb',
    tintable: false,
    weight: 0.55,
    meaning: 'Rangkaian bintang mungil putih yang memberi efek airy di sela bunga.'
  },
  {
    id: 'acc_bear',
    idx: 12,
    name: 'Boneka Mini',
    cat: 'aksesoris',
    role: 'front_acc',
    band: 2,
    stem: 'wood',
    source: 'vector',
    bloomCm: 12.6,
    defaultHex: '#a8764d',
    tintable: true,
    weight: 1.4,
    meaning: 'Aksen kenang-kenangan favorit untuk hadiah wisuda atau ulang tahun.'
  },
  {
    id: 'acc_topper',
    idx: 13,
    name: 'Topper Aksen',
    cat: 'aksesoris',
    role: 'front_acc',
    band: 2,
    stem: 'wood',
    source: 'vector',
    bloomCm: 9.8,
    defaultHex: '#c49849',
    tintable: true,
    weight: 0.65,
    meaning: 'Hiasan tusuk dekoratif untuk memberi penekanan momen perayaan.'
  },
  {
    id: 'money_fan',
    idx: 14,
    name: 'Kipas Uang',
    cat: 'uang',
    role: 'focal',
    band: 1,
    stem: 'wood',
    source: 'vector',
    bloomCm: 11.4,
    defaultHex: '#cf6e7c',
    tintable: false,
    weight: 1.15,
    meaning: 'Ilustrasi kipas uang contoh sebagai patokan susunan visual (bukan uang asli).'
  },
  {
    id: 'ranunculus',
    idx: 15,
    name: 'Ranunculus',
    cat: 'bunga',
    role: 'focal',
    band: 1,
    stem: 'green',
    source: 'photo',
    spriteFile: 'flower_ranunculus.webp',
    bloomCm: 7.8,
    defaultHex: '#c59ed6',
    tintable: true,
    weight: 0.85,
    meaning: 'Kelopak berlapis rapat yang memberi sentuhan anggun dan romantis.'
  },
  {
    id: 'tulip',
    idx: 16,
    name: 'Tulip',
    cat: 'bunga',
    role: 'secondary',
    band: 1,
    stem: 'green',
    source: 'photo',
    spriteFile: 'flower_tulip.webp',
    bloomCm: 7.2,
    defaultHex: '#ea6c4e',
    tintable: true,
    weight: 0.8,
    meaning: 'Siluet kuncup ramping yang segar, modern, dan penuh harapan.'
  },
  {
    id: 'leaf_fern',
    idx: 17,
    name: 'Pakis Hijau',
    cat: 'daun',
    role: 'greenery',
    band: 0,
    stem: 'green',
    source: 'photo',
    spriteFile: 'leaf_fern.webp',
    bloomCm: 11.0,
    defaultHex: '#547338',
    tintable: false,
    weight: 0.55,
    meaning: 'Daun pakis hijau alami untuk mempertegas bingkai belakang buket.'
  }
]

// 1-tap curated circular cards mirroring Bunchy's inviting quick-pick row
export const QUICK_FLOWER_PICKS = [
  { id: 'q_rose_pink', label: 'Mawar Pink', shapeId: 'rose', colorHex: '#ee9cb2', cat: 'bunga' },
  { id: 'q_rose_yellow', label: 'Mawar Kuning', shapeId: 'rose', colorHex: '#ebc848', cat: 'bunga' },
  { id: 'q_ranunc_lilac', label: 'Ranunculus Lilac', shapeId: 'ranunculus', colorHex: '#c59ed6', cat: 'bunga' },
  { id: 'q_tulip_orange', label: 'Tulip Oranye', shapeId: 'tulip', colorHex: '#ea6c4e', cat: 'bunga' },
  { id: 'q_rose_lilac', label: 'Mawar Lilac', shapeId: 'rose', colorHex: '#b993d4', cat: 'bunga' },
  { id: 'q_carn_pink', label: 'Anyelir Pink', shapeId: 'pompon', colorHex: '#efb8be', cat: 'bunga' },
  { id: 'q_rose_white', label: 'Mawar Putih', shapeId: 'rose', colorHex: '#f5f1ea', cat: 'bunga' },
  { id: 'q_rose_red', label: 'Mawar Merah', shapeId: 'rose', colorHex: '#c23656', cat: 'bunga' },
  { id: 'q_hydrangea_blue', label: 'Hortensia Biru', shapeId: 'hydrangea', colorHex: '#8eb8e5', cat: 'bunga' },
  { id: 'q_carn_white', label: 'Anyelir Putih', shapeId: 'pompon', colorHex: '#f5f1ea', cat: 'bunga' },
  { id: 'q_gerbera_peach', label: 'Gerbera Peach', shapeId: 'gerbera', colorHex: '#ef9274', cat: 'bunga' },
  { id: 'q_sunflower', label: 'Matahari', shapeId: 'sunflower', colorHex: '#ebc848', cat: 'bunga' },
  { id: 'q_aster_pink', label: 'Aster Pink', shapeId: 'aster', colorHex: '#ee9cb2', cat: 'bunga' },
  { id: 'q_eucalyptus', label: 'Eucalyptus', shapeId: 'leaf_eucalyptus', colorHex: '#789682', cat: 'daun' },
  { id: 'q_babysbreath', label: "Baby's Breath", shapeId: 'leaf_babysbreath', colorHex: '#f5f2eb', cat: 'daun' }
]

export const BACKDROPS = [
  { id: 'cream', label: 'Studio' },
  { id: 'toga', label: 'Toga' },
  { id: 'outdoor', label: 'Outdoor' }
]

export const BUDGET_HINTS = [
  'Belum ditentukan',
  '< Rp50.000',
  'Rp50.000–Rp100.000',
  'Rp100.000–Rp200.000',
  '> Rp200.000'
]

export const HARMONIES = [
  {
    id: 'pastel',
    name: 'Soft Pastel',
    desc: 'Krem hangat & pita sage lembut dengan aksen blush & lilac.',
    paperType: 0,
    paperColor: 2,
    tieStyle: 0,
    tieMat: 0,
    tieColor: 4,
    flowerHex: '#ee9cb2',
    accentHex: '#c59ed6'
  },
  {
    id: 'earth',
    name: 'Warm Earth',
    desc: 'Kraft natural hangat dengan satin champagne & nuansa peach.',
    paperType: 1,
    paperColor: 0,
    tieStyle: 0,
    tieMat: 0,
    tieColor: 5,
    flowerHex: '#ef9274',
    accentHex: '#f5f1ea'
  },
  {
    id: 'mono',
    name: 'Monokrom',
    desc: 'List emas putih berpadu pita hitam minimalis yang bersih.',
    paperType: 2,
    paperColor: 0,
    tieStyle: 2,
    tieMat: 0,
    tieColor: 7,
    flowerHex: '#f5f1ea',
    accentHex: '#d5b9cf'
  },
  {
    id: 'ceria',
    name: 'Ceria',
    desc: 'Kertas holo berkilau dengan gingham kuning mentega & koral.',
    paperType: 3,
    paperColor: 1,
    tieStyle: 0,
    tieMat: 1,
    tieColor: 3,
    flowerHex: '#ebc848',
    accentHex: '#ea6c4e'
  }
]

let uidCounter = 1
function mkItem(shapeId, colorHex = null, denomId = null) {
  const shape = SHAPES.find(s => s.id === shapeId)
  const item = {
    uid: uidCounter++,
    shapeId,
    colorHex: colorHex || shape?.defaultHex || '#ee9cb2'
  }
  if (denomId) item.denomId = denomId
  return item
}

function makeState(overrides = {}) {
  uidCounter = 1
  const items = (overrides.items || []).map((it, idx) => ({ ...it, uid: idx + 1 }))
  return {
    container: 'bouquet',
    paperType: 0,
    paperColor: 2,
    tieStyle: 0,
    tieMat: 0,
    tieColor: 4,
    backdrop: 'cream',
    autoGreenery: true,
    seed: 42,
    snackNote: '',
    note: '',
    surpriseGift: false,
    fulfillment: 'pickup',
    budgetHint: 'Belum ditentukan',
    ...overrides,
    items
  }
}

export const TEMPLATES = {
  kosong: () =>
    makeState({
      container: 'bouquet',
      paperType: 0,
      paperColor: 2,
      tieStyle: 0,
      tieMat: 0,
      tieColor: 4,
      seed: 7,
      items: []
    }),
  bunga: () =>
    makeState({
      container: 'bouquet',
      paperType: 0,
      paperColor: 2, // Krem Hangat linen
      tieStyle: 0,
      tieMat: 0,
      tieColor: 4, // Hijau Sage satin
      seed: 42,
      autoGreenery: true,
      items: [
        mkItem('rose', '#ee9cb2'),
        mkItem('rose', '#f08d93'),
        mkItem('rose', '#f5f1ea'),
        mkItem('rose', '#ee9cb2'),
        mkItem('pompon', '#efb8be'),
        mkItem('pompon', '#efb8be'),
        mkItem('pompon', '#f5f1ea'),
        mkItem('ranunculus', '#c59ed6'),
        mkItem('ranunculus', '#ee9cb2'),
        mkItem('rose', '#f08d93'),
        mkItem('aster', '#ee9cb2'),
        mkItem('leaf_babysbreath', '#f5f2eb'),
        mkItem('leaf_babysbreath', '#f5f2eb'),
        mkItem('leaf_eucalyptus', '#789682')
      ]
    }),
  snack: () =>
    makeState({
      container: 'bouquet',
      paperType: 1,
      paperColor: 0,
      tieStyle: 1,
      tieMat: 0,
      tieColor: 2,
      seed: 19,
      autoGreenery: false,
      items: [
        mkItem('snack_pouch', '#3e72b5'),
        mkItem('snack_pouch', '#c9383c'),
        mkItem('snack_box', '#e3b842'),
        mkItem('snack_bar', '#6d422d'),
        mkItem('snack_bar', '#3e72b5'),
        mkItem('snack_candy', '#df7c9c'),
        mkItem('snack_candy', '#7a4a96'),
        mkItem('leaf_babysbreath', '#f5f2eb')
      ]
    }),
  money: () =>
    makeState({
      container: 'bouquet',
      paperType: 2,
      paperColor: 2,
      tieStyle: 1,
      tieMat: 0,
      tieColor: 5,
      seed: 31,
      autoGreenery: true,
      items: [
        mkItem('money_fan', '#cf6e7c', '100k'),
        mkItem('money_fan', '#cf6e7c', '100k'),
        mkItem('money_fan', '#cf6e7c', '100k'),
        mkItem('money_fan', '#5b8ec2', '50k'),
        mkItem('money_fan', '#5b8ec2', '50k'),
        mkItem('rose', '#f5f1ea'),
        mkItem('leaf_babysbreath', '#f5f2eb'),
        mkItem('acc_topper', '#c49849')
      ]
    }),
  mix: () =>
    makeState({
      container: 'bouquet',
      paperType: 0,
      paperColor: 2,
      tieStyle: 0,
      tieMat: 1,
      tieColor: 0,
      seed: 55,
      autoGreenery: true,
      items: [
        mkItem('sunflower', '#ebc848'),
        mkItem('rose', '#f08d93'),
        mkItem('tulip', '#ea6c4e'),
        mkItem('snack_box', '#c9383c'),
        mkItem('snack_bar', '#6d422d'),
        mkItem('snack_candy', '#df7c9c'),
        mkItem('acc_bear', '#a8764d'),
        mkItem('leaf_babysbreath', '#f5f2eb')
      ]
    }),
  bloombox: () =>
    makeState({
      container: 'bloombox',
      paperType: 2,
      paperColor: 0,
      tieStyle: 2,
      tieMat: 0,
      tieColor: 5,
      seed: 64,
      autoGreenery: true,
      items: [
        mkItem('hydrangea', '#8eb8e5'),
        mkItem('rose', '#f5f1ea'),
        mkItem('rose', '#ee9cb2'),
        mkItem('pompon', '#efb8be'),
        mkItem('ranunculus', '#c59ed6'),
        mkItem('leaf_babysbreath', '#f5f2eb'),
        mkItem('acc_topper', '#c49849')
      ]
    }),
  giftbox: () =>
    makeState({
      container: 'giftbox',
      paperType: 0,
      paperColor: 2,
      tieStyle: 0,
      tieMat: 0,
      tieColor: 0,
      seed: 77,
      autoGreenery: true,
      items: [
        mkItem('acc_bear', '#a8764d'),
        mkItem('snack_bar', '#6d422d'),
        mkItem('rose', '#c23656'),
        mkItem('tulip', '#ea6c4e'),
        mkItem('snack_candy', '#df7c9c'),
        mkItem('pompon', '#f5f1ea'),
        mkItem('acc_topper', '#c49849')
      ]
    })
}

export const TEMPLATE_LIST = [
  { id: 'bunga', label: 'Bunga' },
  { id: 'snack', label: 'Snack' },
  { id: 'money', label: 'Money' },
  { id: 'mix', label: 'Mix' },
  { id: 'kosong', label: 'Kosong' }
]

// 7 factory functions mirroring STORE.catalog[0..6]
export const PRESET_TO_STUDIO = [
  // 0: Aster Merah Muda
  () =>
    makeState({
      container: 'bouquet',
      paperType: 3,
      paperColor: 1,
      tieStyle: 0,
      tieMat: 1,
      tieColor: 3,
      seed: 101,
      items: [
        mkItem('aster', '#ee9cb2'),
        mkItem('aster', '#ee9cb2'),
        mkItem('aster', '#d5b9cf'),
        mkItem('aster', '#ee9cb2'),
        mkItem('aster', '#f5f1ea'),
        mkItem('aster', '#ee9cb2'),
        mkItem('pompon', '#efb8be'),
        mkItem('leaf_babysbreath', '#f5f2eb')
      ]
    }),
  // 1: Hortensia Biru
  () =>
    makeState({
      container: 'bouquet',
      paperType: 1,
      paperColor: 0,
      tieStyle: 0,
      tieMat: 0,
      tieColor: 2,
      seed: 102,
      items: [
        mkItem('hydrangea', '#8eb8e5'),
        mkItem('hydrangea', '#8eb8e5'),
        mkItem('gerbera', '#ef9274'),
        mkItem('rose', '#f5f1ea'),
        mkItem('rose', '#f5f1ea'),
        mkItem('tulip', '#ebc848'),
        mkItem('leaf_babysbreath', '#f5f2eb')
      ]
    }),
  // 2: Rosé Artifisial
  () =>
    makeState({
      container: 'bouquet',
      paperType: 0,
      paperColor: 0,
      tieStyle: 1,
      tieMat: 1,
      tieColor: 0,
      seed: 103,
      items: [
        mkItem('rose', '#c23656'),
        mkItem('rose', '#c23656'),
        mkItem('rose', '#ee9cb2'),
        mkItem('rose', '#f5f1ea'),
        mkItem('pompon', '#efb8be'),
        mkItem('aster', '#ee9cb2'),
        mkItem('rose', '#f5f1ea'),
        mkItem('leaf_babysbreath', '#f5f2eb')
      ]
    }),
  // 3: Camilan Biru
  () =>
    makeState({
      container: 'bouquet',
      paperType: 1,
      paperColor: 0,
      tieStyle: 1,
      tieMat: 0,
      tieColor: 2,
      seed: 104,
      autoGreenery: false,
      items: [
        mkItem('snack_pouch', '#3e72b5'),
        mkItem('snack_pouch', '#3e72b5'),
        mkItem('snack_box', '#3e72b5'),
        mkItem('snack_bar', '#3e72b5'),
        mkItem('snack_bar', '#6d422d'),
        mkItem('snack_candy', '#3e72b5'),
        mkItem('leaf_babysbreath', '#f5f2eb')
      ]
    }),
  // 4: Camilan Marun
  () =>
    makeState({
      container: 'bouquet',
      paperType: 3,
      paperColor: 0,
      tieStyle: 1,
      tieMat: 0,
      tieColor: 5,
      seed: 105,
      autoGreenery: false,
      items: [
        mkItem('snack_pouch', '#c9383c'),
        mkItem('snack_box', '#e3b842'),
        mkItem('snack_bar', '#6d422d'),
        mkItem('snack_candy', '#df7c9c'),
        mkItem('snack_pouch', '#7a4a96'),
        mkItem('snack_bar', '#6d422d'),
        mkItem('snack_candy', '#e3b842')
      ]
    }),
  // 5: Krem Emas
  () =>
    makeState({
      container: 'bouquet',
      paperType: 2,
      paperColor: 0,
      tieStyle: 0,
      tieMat: 0,
      tieColor: 2,
      seed: 106,
      items: [
        mkItem('rose', '#f5f1ea'),
        mkItem('rose', '#f5f1ea'),
        mkItem('rose', '#f5f1ea'),
        mkItem('rose', '#f5f1ea'),
        mkItem('pompon', '#f5f1ea'),
        mkItem('pompon', '#f5f1ea'),
        mkItem('ranunculus', '#f5f1ea'),
        mkItem('leaf_babysbreath', '#f5f2eb')
      ]
    }),
  // 6: Mawar Putih
  () =>
    makeState({
      container: 'bouquet',
      paperType: 0,
      paperColor: 1,
      tieStyle: 0,
      tieMat: 1,
      tieColor: 4,
      seed: 107,
      items: [
        mkItem('rose', '#f5f1ea'),
        mkItem('rose', '#f5f1ea'),
        mkItem('rose', '#f5f1ea'),
        mkItem('rose', '#f5f1ea'),
        mkItem('pompon', '#f5f1ea'),
        mkItem('pompon', '#f5f1ea'),
        mkItem('leaf_eucalyptus', '#789682'),
        mkItem('leaf_babysbreath', '#f5f2eb')
      ]
    })
]

export const GREETING_RECIPIENTS = ['Sahabat', 'Pasangan', 'Keluarga', 'Dosen']
export const GREETING_TONES = ['Tulus', 'Lucu', 'Sopan']

export const GREETING_IDEAS = {
  Sahabat: {
    Tulus: [
      'Terima kasih sudah selalu ada di tiap bab cerita. Semoga langkah barumu penuh tenang dan bahagia.',
      'Bangga banget lihat perjalananmu sampai hari ini. Terus mekar di mana pun kamu berada, ya.',
      'Buket kecil ini cuma sebagian kecil dari rasa syukurku punya sahabat sebaik kamu.'
    ],
    Lucu: [
      'Selamat! Akhirnya bisa foto estetik pegang buket tanpa pura-pura jadi model.',
      'Bunganya cantik, yang nerima juga lumayan. Jangan lupa traktiran kecil-kecilan ya!',
      'Semoga harimu secerah buket ini dan saldo rekeningmu segera menyusul.'
    ],
    Sopan: [
      'Selamat atas pencapaian yang membanggakan. Semoga sukses dan sehat selalu menyertai langkah berikutnya.',
      'Turut berbahagia di hari spesialmu. Semoga segala rencana baik berjalan lancar.',
      'Terima kasih atas pertemanan yang baik selama ini. Doa terbaik selalu untukmu.'
    ]
  },
  Pasangan: {
    Tulus: [
      'Hari biasa pun selalu terasa spesial bersamamu. Terima kasih sudah pulang dan bertahan sejauh ini.',
      'Semoga warna buket ini bisa mewakili seberapa tenangnya hatiku setiap melihat senyummu.',
      'Tidak perlu menunggu momen besar untuk bilang terima kasih sudah mencintaiku dengan sabar.'
    ],
    Lucu: [
      'Buket ini buat kamu, biar yang paling wangi di ruangan tetap senyummu.',
      'Stok alasan sayangku ke kamu belum habis, jadi aku kirim bunga dulu saja ya.',
      'Tenang, bunganya nggak butuh perawatan ribet—cuma butuh dipajang dekat orang kesayangan.'
    ],
    Sopan: [
      'Terima kasih atas waktu, dukungan, dan perhatian tulus yang selalu kamu berikan.',
      'Selamat merayakan hari istimewamu. Semoga kebahagiaan dan keberkahan selalu menemani kita.',
      'Hadiah sederhana ini menjadi tanda terima kasih atas segala kebaikanmu selama ini.'
    ]
  },
  Keluarga: {
    Tulus: [
      'Terima kasih untuk rumah yang selalu hangat dan doa yang tidak pernah putus.',
      'Semoga bunga sederhana ini membawa sedikit senyum dan kebaikan ke meja rumah hari ini.',
      'Segala langkahku sampai di titik ini selalu berawal dari dukungan kalian.'
    ],
    Lucu: [
      'Hadiah buat keluarga tersayang, biar meja ruang tamu makin kelihatan rapi dan wangi.',
      'Buket ini bukti bahwa aku masih ingat hari spesial tanpa perlu diingatkan dua kali.',
      'Bunganya jangan dimakan ya, yang penting doanya panjang dan rezekinya lancar.'
    ],
    Sopan: [
      'Selamat di hari istimewa ini. Semoga senantiasa diberi kesehatan, ketenangan, dan panjang umur.',
      'Terima kasih atas kasih sayang serta bimbingan yang telah diberikan kepada kami.',
      'Doa terbaik untuk seluruh keluarga, semoga selalu dalam lindungan dan keberkahan.'
    ]
  },
  Dosen: {
    Tulus: [
      'Terima kasih atas kesabaran dan ilmu yang Bapak/Ibu bagikan. Semoga selalu sehat dan diberkahi.',
      'Bimbingan Bapak/Ibu sangat berarti bagi perjalanan belajar kami hingga tahap ini.',
      'Rangkaian sederhana ini sebagai wujud rasa terima kasih yang tulus dari kami.'
    ],
    Lucu: [
      'Terima kasih sudah sabar membaca revisi kami yang tak kalah banyak dari kelopak buket ini.',
      'Semoga buket ini tidak butuh tanda tangan ACC. Terima kasih banyak atas bimbingannya, Pak/Bu!',
      'Buket kecil pengganti kopi saat bimbingan. Sehat dan bahagia selalu, Bapak/Ibu.'
    ],
    Sopan: [
      'Terima kasih atas arahan, waktu, dan ilmu yang telah Bapak/Ibu berikan selama ini.',
      'Dengan hormat, kami menyampaikan apresiasi dan doa terbaik bagi kesehatan serta kesuksesan Bapak/Ibu.',
      'Semoga Bapak/Ibu senantiasa diberikan kelancaran dalam setiap karya dan pengabdian.'
    ]
  }
}

export function getShapeById(id) {
  return SHAPES.find(s => s.id === id) || null
}

function parseHexRgb(hex) {
  if (typeof hex !== 'string') return null
  const clean = hex.trim().replace(/^#/, '')
  const full = clean.length === 3 ? clean.split('').map(ch => ch + ch).join('') : clean
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null
  const val = parseInt(full, 16)
  return [(val >> 16) & 255, (val >> 8) & 255, val & 255]
}

function getAllNamedColors() {
  const paperColors = PAPER_TYPES.flatMap(pt => pt.colors.map(c => ({ name: c.name, hex: c.hex, meaning: '' })))
  const moneyColors = MONEY_DENOMS.map(d => ({
    name: `Ilustrasi ${d.fullLabel}`,
    hex: d.hex,
    meaning: `Simulasi pecahan ${d.fullLabel} sebagai referensi susunan visual (bukan uang asli).`
  }))
  return [
    ...ITEM_PALETTES.bunga,
    ...ITEM_PALETTES.daun,
    ...ITEM_PALETTES.snack,
    ...ITEM_PALETTES.aksesoris,
    ...moneyColors,
    ...TIE_COLORS.map(c => ({ name: c.name, hex: c.hex, meaning: '' })),
    ...paperColors
  ]
}

function closestEntry(hex, pool, maxDist = Infinity) {
  const rgb = parseHexRgb(hex)
  if (!rgb) return null
  const target = hex.trim().toLowerCase()
  const exact = pool.find(entry => entry.hex.toLowerCase() === target)
  if (exact) return exact
  let best = null
  let bestDist = Infinity
  for (const entry of pool) {
    const er = parseHexRgb(entry.hex)
    if (!er) continue
    const dist = Math.hypot(rgb[0] - er[0], rgb[1] - er[1], rgb[2] - er[2])
    if (dist < bestDist) {
      bestDist = dist
      best = entry
    }
  }
  return bestDist <= maxDist ? best : null
}

export function findColorName(hex) {
  const entry = closestEntry(hex, getAllNamedColors())
  return entry ? entry.name : ''
}

export function getColorMeaning(hex) {
  const pool = [
    ...ITEM_PALETTES.bunga,
    ...ITEM_PALETTES.daun,
    ...ITEM_PALETTES.snack,
    ...ITEM_PALETTES.aksesoris,
    ...MONEY_DENOMS.map(d => ({
      name: `Ilustrasi ${d.fullLabel}`,
      hex: d.hex,
      meaning: `Simulasi pecahan ${d.fullLabel} sebagai referensi susunan visual (bukan uang asli).`
    }))
  ]
  const entry = closestEntry(hex, pool, 48)
  return entry?.meaning || ''
}

export function computeScale(items = []) {
  const count = Array.isArray(items) ? items.length : 0
  if (!count) {
    return { level: 'Petite', pct: 0, count: 0, desc: 'Belum ada isi' }
  }
  if (count <= 6) {
    const pct = Math.round(14 + (count / 6) * 18)
    return { level: 'Petite', pct, count, desc: 'Ringan & manis · pas untuk hadiah sederhana' }
  }
  if (count <= 13) {
    const pct = Math.round(32 + ((count - 6) / 7) * 24)
    return { level: 'Compact', pct, count, desc: 'Proporsional & rapi · nyaman digenggam' }
  }
  if (count <= 21) {
    const pct = Math.round(56 + ((count - 13) / 8) * 24)
    return { level: 'Medium', pct, count, desc: 'Berisi & seimbang · ideal untuk momen spesial' }
  }
  const pct = Math.min(100, Math.round(80 + ((count - 21) / 9) * 20))
  return { level: 'Grand', pct, count, desc: 'Penuh & memukau · tampil mencolok saat difoto' }
}
