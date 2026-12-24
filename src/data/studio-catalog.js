// Centralized catalog, palettes, templates, and helpers for Studio Buket Custom.
// All snack, accessory, and money entries are generic & trademark-free.

export const STUDIO_TABS = [
  { id: 'cover', label: 'Cover' },
  { id: 'bunga', label: 'Bunga' },
  { id: 'snack', label: 'Snack' },
  { id: 'aksesoris', label: 'Aksesoris' },
  { id: 'uang', label: 'Uang' },
  { id: 'pita', label: 'Pita' },
  { id: 'ucapan', label: 'Ucapan' }
]

export const CONTAINERS = [
  { id: 'bouquet', label: 'Buket Tangan', desc: 'Balutan kertas berlapis' },
  { id: 'bloombox', label: 'Bloombox Tabung', desc: 'Silinder elegan lis emas' },
  { id: 'giftbox', label: 'Gift Box', desc: 'Kotak kado & kertas tisu' }
]

export const PAPER_TYPES = [
  {
    id: 'matte',
    name: 'Cellophane Matte',
    mode: 'matte',
    src: 5,
    colors: [
      { name: 'Blush Pink', hex: '#f5cad8' },
      { name: 'Putih Salju', hex: '#f7f6f2' },
      { name: 'Krem Hangat', hex: '#efe1c4' },
      { name: 'Lilac Lembut', hex: '#dfd0ee' },
      { name: 'Sage Lembut', hex: '#cddbc9' },
      { name: 'Dusty Rose', hex: '#d699ab' },
      { name: 'Hitam Elegan', hex: '#3a3538' }
    ]
  },
  {
    id: 'kraft',
    name: 'Kraft',
    mode: 'kraft',
    src: 1,
    colors: [
      { name: 'Kraft Natural', hex: '#c99c6b' },
      { name: 'Kraft Krem', hex: '#e0c49a' },
      { name: 'Kraft Cokelat', hex: '#9c6f46' }
    ]
  },
  {
    id: 'gold',
    name: 'List Emas',
    mode: 'gold',
    src: 4,
    colors: [
      { name: 'Putih Emas', hex: '#f4f3ef' },
      { name: 'Blush Emas', hex: '#f2cbd6' },
      { name: 'Hitam Emas', hex: '#332f33' },
      { name: 'Marun Emas', hex: '#8c2233' },
      { name: 'Navy Emas', hex: '#2a3c5c' }
    ]
  },
  {
    id: 'satin',
    name: 'Satin / Holo',
    mode: 'satin',
    src: 3,
    colors: [
      { name: 'Marun Satin', hex: '#94212e' },
      { name: 'Krem Holo', hex: '#efe8c8', holo: true },
      { name: 'Rose Gold', hex: '#d9979e' },
      { name: 'Biru Es', hex: '#9dc6e0' },
      { name: 'Champagne', hex: '#dfc396' }
    ]
  }
]

export const TIE_STYLES = [
  { id: 'classic', name: 'Klasik', key: 'tie_classic' },
  { id: 'double', name: 'Ganda', key: 'tie_double' },
  { id: 'minimal', name: 'Minimalis', key: 'tie_minimal' }
]

export const TIE_MATS = [
  { id: 'satin', name: 'Satin' },
  { id: 'gingham', name: 'Gingham' },
  { id: 'organza', name: 'Organza' }
]

export const TIE_COLORS = [
  { name: 'Merah Marun', hex: '#b82942' },
  { name: 'Pink Blush', hex: '#eb8eb1' },
  { name: 'Biru Muda', hex: '#8fc2e3' },
  { name: 'Kuning Mentega', hex: '#e6cb45' },
  { name: 'Hijau Sage', hex: '#7eb84c' },
  { name: 'Champagne', hex: '#dbb56b' },
  { name: 'Putih Gading', hex: '#f4efe6' },
  { name: 'Hitam', hex: '#2f2a2d' }
]

export const ITEM_PALETTES = {
  bunga: [
    { name: 'Merah Mawar', hex: '#c23656', meaning: 'Kasih mendalam dan rasa hormat yang tulus.' },
    { name: 'Pink Blush', hex: '#eb8eb1', meaning: 'Perhatian lembut, manis, dan penuh syukur.' },
    { name: 'Putih Salju', hex: '#f6f2eb', meaning: 'Ketulusan, awal baru, dan kesan elegan.' },
    { name: 'Biru Pastel', hex: '#6f9fd6', meaning: 'Ketenangan, kepercayaan, dan doa baik.' },
    { name: 'Kuning Mentega', hex: '#ebd05c', meaning: 'Semangat ceria dan hangatnya persahabatan.' },
    { name: 'Lilac', hex: '#b896d4', meaning: 'Rasa kagum yang anggun dan berkesan.' },
    { name: 'Peach Hangat', hex: '#eca484', meaning: 'Apresiasi akrab tanpa terasa berlebihan.' }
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
    { name: 'Sage Eucalyptus', hex: '#6a8564', meaning: 'Daun pengisi alami agar buket terasa lega.' },
    { name: 'Putih Mutiara', hex: '#f5f1e8', meaning: 'Detail ringan yang melembutkan tepian warna.' },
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

export const SHAPES = [
  {
    id: 'rose',
    idx: 0,
    name: 'Mawar',
    cat: 'bunga',
    band: 1,
    stem: 'green',
    source: 'raster',
    rasterKey: 'piece4',
    diam: 222,
    defaultHex: '#f6f2eb',
    tintable: true,
    weight: 1.1,
    meaning: 'Simbol klasik kasih sayang, apresiasi, dan momen yang ingin dikenang.'
  },
  {
    id: 'aster',
    idx: 1,
    name: 'Aster',
    cat: 'bunga',
    band: 1,
    stem: 'green',
    source: 'raster',
    rasterKey: 'piece0',
    diam: 214,
    defaultHex: '#eb8eb1',
    tintable: true,
    weight: 0.95,
    meaning: 'Kelopak ceria yang kerap dipilih untuk doa baik dan persahabatan.'
  },
  {
    id: 'hydrangea',
    idx: 2,
    name: 'Hortensia',
    cat: 'bunga',
    band: 1,
    stem: 'green',
    source: 'raster',
    rasterKey: 'piece1',
    diam: 272,
    defaultHex: '#6f9fd6',
    tintable: true,
    weight: 1.45,
    meaning: 'Rimbun dan lembut, memberi kesan penuh serta rasa terima kasih tulus.'
  },
  {
    id: 'gerbera',
    idx: 3,
    name: 'Gerbera',
    cat: 'bunga',
    band: 1,
    stem: 'green',
    source: 'raster',
    rasterKey: 'piece2',
    diam: 224,
    defaultHex: '#eca484',
    tintable: true,
    weight: 1.1,
    meaning: 'Mekar terbuka yang memancarkan optimisme dan suasana hangat.'
  },
  {
    id: 'pompon',
    idx: 4,
    name: 'Pompon',
    cat: 'bunga',
    band: 1,
    stem: 'green',
    source: 'raster',
    rasterKey: 'piece5',
    diam: 208,
    defaultHex: '#f6f2eb',
    tintable: true,
    weight: 0.9,
    meaning: 'Bentuk mungil membulat untuk menyeimbangkan fokus utama buket.'
  },
  {
    id: 'sunflower',
    idx: 5,
    name: 'Matahari',
    cat: 'bunga',
    band: 1,
    stem: 'green',
    source: 'vector',
    diam: 232,
    defaultHex: '#ebd05c',
    tintable: true,
    weight: 1.2,
    meaning: 'Identik dengan semangat baru, kelulusan, dan harapan cerah.'
  },
  {
    id: 'snack_bar',
    idx: 6,
    name: 'Cokelat Bar',
    cat: 'snack',
    band: 1,
    stem: 'wood',
    source: 'vector',
    diam: 220,
    defaultHex: '#6d422d',
    tintable: true,
    weight: 1.05,
    meaning: 'Ilustrasi cokelat batangan umum untuk buket camilan.'
  },
  {
    id: 'snack_pouch',
    idx: 7,
    name: 'Snack Pouch',
    cat: 'snack',
    band: 1,
    stem: 'wood',
    source: 'vector',
    diam: 238,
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
    band: 1,
    stem: 'wood',
    source: 'vector',
    diam: 224,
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
    band: 1,
    stem: 'wood',
    source: 'vector',
    diam: 198,
    defaultHex: '#df7c9c',
    tintable: true,
    weight: 0.8,
    meaning: 'Aksen camilan manis mungil untuk mengisi celah rangkaian.'
  },
  {
    id: 'leaf_eucalyptus',
    idx: 10,
    name: 'Eucalyptus',
    cat: 'aksesoris',
    band: 0,
    stem: 'green',
    source: 'vector',
    diam: 248,
    defaultHex: '#6a8564',
    tintable: true,
    weight: 0.7,
    meaning: 'Daun pengisi belakang agar siluet buket tampak jenjang dan seimbang.'
  },
  {
    id: 'leaf_babysbreath',
    idx: 11,
    name: "Baby's Breath",
    cat: 'aksesoris',
    band: 0,
    stem: 'green',
    source: 'vector',
    diam: 234,
    defaultHex: '#f5f1e8',
    tintable: true,
    weight: 0.65,
    meaning: 'Rangkaian titik mungil yang memberi efek ringan di sela bunga utama.'
  },
  {
    id: 'acc_bear',
    idx: 12,
    name: 'Boneka Mini',
    cat: 'aksesoris',
    band: 2,
    stem: 'wood',
    source: 'vector',
    diam: 214,
    defaultHex: '#a8764d',
    tintable: true,
    weight: 1.35,
    meaning: 'Aksen kenang-kenangan favorit untuk hadiah wisuda atau ulang tahun.'
  },
  {
    id: 'acc_topper',
    idx: 13,
    name: 'Topper Aksen',
    cat: 'aksesoris',
    band: 2,
    stem: 'wood',
    source: 'vector',
    diam: 192,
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
    band: 1,
    stem: 'wood',
    source: 'vector',
    diam: 242,
    defaultHex: '#cf6e7c',
    tintable: false,
    weight: 1.15,
    meaning: 'Ilustrasi kipas uang contoh sebagai patokan susunan visual (bukan uang asli).'
  }
]

export const POSITIONS_16 = [
  [355, 240],
  [550, 214],
  [745, 242],
  [265, 336],
  [455, 294],
  [648, 292],
  [835, 342],
  [254, 434],
  [392, 386],
  [550, 356],
  [708, 388],
  [846, 438],
  [330, 504],
  [478, 466],
  [624, 468],
  [768, 508]
]

export const BACKDROPS = [
  { id: 'cream', label: 'Studio Krem' },
  { id: 'toga', label: 'Toga Hitam' },
  { id: 'outdoor', label: 'Outdoor Terang' }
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
    desc: 'Cellophane blush & organza lembut dengan aksen lilac.',
    paperType: 0,
    paperColor: 0,
    tieStyle: 1,
    tieMat: 2,
    tieColor: 1,
    flowerHex: '#eb8eb1',
    accentHex: '#b896d4'
  },
  {
    id: 'earth',
    name: 'Warm Earth',
    desc: 'Kraft natural hangat dengan satin champagne & eucalyptus.',
    paperType: 1,
    paperColor: 0,
    tieStyle: 0,
    tieMat: 0,
    tieColor: 5,
    flowerHex: '#eca484',
    accentHex: '#6a8564'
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
    flowerHex: '#f6f2eb',
    accentHex: '#6a8564'
  },
  {
    id: 'ceria',
    name: 'Ceria',
    desc: 'Kertas holo berkilau dengan gingham kuning mentega & biru.',
    paperType: 3,
    paperColor: 1,
    tieStyle: 0,
    tieMat: 1,
    tieColor: 3,
    flowerHex: '#ebd05c',
    accentHex: '#6f9fd6'
  }
]

function makeItem(shapeId, x, y, k = 1, colorHex = null, a = null, denomId = null) {
  const shape = SHAPES.find(s => s.id === shapeId)
  const item = {
    shapeId,
    x,
    y,
    k,
    a: a === null ? Number(((x - 550) * 0.065).toFixed(1)) : a,
    colorHex: colorHex || shape?.defaultHex || '#f6f2eb'
  }
  if (denomId) item.denomId = denomId
  return item
}

function makeState(overrides = {}) {
  return {
    container: 'bouquet',
    paperType: 0,
    paperColor: 0,
    tieStyle: 1,
    tieMat: 0,
    tieColor: 1,
    backdrop: 'cream',
    snackNote: '',
    note: '',
    surpriseGift: false,
    fulfillment: 'pickup',
    budgetHint: 'Belum ditentukan',
    items: [],
    ...overrides
  }
}

export const TEMPLATES = {
  kosong: () =>
    makeState({
      container: 'bouquet',
      paperType: 0,
      paperColor: 1,
      tieStyle: 0,
      tieMat: 0,
      tieColor: 5,
      items: []
    }),
  bunga: () =>
    makeState({
      container: 'bouquet',
      paperType: 0,
      paperColor: 0,
      tieStyle: 1,
      tieMat: 2,
      tieColor: 1,
      items: [
        makeItem('leaf_eucalyptus', 320, 265, 1.08, '#6a8564', -24),
        makeItem('leaf_eucalyptus', 780, 270, 1.08, '#6a8564', 24),
        makeItem('leaf_babysbreath', 545, 224, 1.02, '#f5f1e8', 0),
        makeItem('rose', 435, 315, 1.05, '#c23656'),
        makeItem('rose', 665, 322, 1.05, '#eb8eb1'),
        makeItem('rose', 550, 392, 1.08, '#f6f2eb', 0),
        makeItem('aster', 350, 416, 0.96, '#eb8eb1'),
        makeItem('pompon', 748, 422, 0.96, '#f6f2eb'),
        makeItem('acc_topper', 605, 255, 0.92, '#c49849', 10)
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
      items: [
        makeItem('leaf_babysbreath', 330, 285, 0.95, '#f5f1e8', -16),
        makeItem('leaf_babysbreath', 775, 290, 0.95, '#f5f1e8', 16),
        makeItem('snack_pouch', 370, 300, 1.04, '#3e72b5'),
        makeItem('snack_pouch', 725, 306, 1.04, '#c9383c'),
        makeItem('snack_box', 550, 258, 1.06, '#e3b842', 0),
        makeItem('snack_bar', 452, 418, 1.02, '#6d422d'),
        makeItem('snack_bar', 654, 420, 1.02, '#3e72b5'),
        makeItem('snack_candy', 330, 456, 0.95, '#df7c9c'),
        makeItem('snack_candy', 762, 458, 0.95, '#7a4a96')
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
      items: [
        makeItem('leaf_babysbreath', 318, 342, 0.98, '#f5f1e8', -18),
        makeItem('leaf_babysbreath', 782, 342, 0.98, '#f5f1e8', 18),
        makeItem('money_fan', 385, 285, 0.98, '#cf6e7c', -18, '100k'),
        makeItem('money_fan', 550, 245, 1.04, '#cf6e7c', 0, '100k'),
        makeItem('money_fan', 715, 285, 0.98, '#cf6e7c', 18, '100k'),
        makeItem('money_fan', 462, 392, 0.96, '#5b8ec2', -8, '50k'),
        makeItem('money_fan', 638, 392, 0.96, '#5b8ec2', 8, '50k'),
        makeItem('rose', 550, 458, 0.92, '#f6f2eb', 0),
        makeItem('acc_topper', 690, 456, 0.9, '#c49849', 12)
      ]
    }),
  mix: () =>
    makeState({
      container: 'bouquet',
      paperType: 0,
      paperColor: 2,
      tieStyle: 1,
      tieMat: 1,
      tieColor: 0,
      items: [
        makeItem('leaf_eucalyptus', 315, 270, 1.04, '#6a8564', -22),
        makeItem('leaf_eucalyptus', 785, 274, 1.04, '#6a8564', 22),
        makeItem('sunflower', 550, 250, 1.04, '#ebd05c', 0),
        makeItem('snack_box', 392, 318, 0.98, '#c9383c'),
        makeItem('snack_bar', 712, 326, 0.98, '#6d422d'),
        makeItem('rose', 442, 434, 0.98, '#eca484'),
        makeItem('acc_bear', 610, 412, 0.98, '#a8764d', 6),
        makeItem('snack_candy', 748, 458, 0.9, '#df7c9c'),
        makeItem('acc_topper', 326, 444, 0.88, '#c49849', -12)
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
      items: [
        makeItem('leaf_eucalyptus', 330, 320, 0.98, '#6a8564', -24),
        makeItem('leaf_eucalyptus', 770, 320, 0.98, '#6a8564', 24),
        makeItem('leaf_babysbreath', 550, 258, 1.02, '#f5f1e8', 0),
        makeItem('hydrangea', 420, 368, 0.98, '#6f9fd6'),
        makeItem('rose', 672, 365, 1.02, '#f6f2eb'),
        makeItem('rose', 550, 336, 1.04, '#eb8eb1', 0),
        makeItem('pompon', 550, 452, 0.96, '#f6f2eb', 0),
        makeItem('acc_topper', 642, 268, 0.88, '#c49849', 12)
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
      items: [
        makeItem('leaf_babysbreath', 335, 340, 0.92, '#f5f1e8', -16),
        makeItem('leaf_babysbreath', 765, 340, 0.92, '#f5f1e8', 16),
        makeItem('acc_bear', 415, 360, 1.04, '#a8764d', -6),
        makeItem('snack_bar', 668, 346, 0.98, '#6d422d', 12),
        makeItem('rose', 552, 326, 0.96, '#c23656', 0),
        makeItem('snack_candy', 715, 444, 0.92, '#df7c9c', 14),
        makeItem('pompon', 550, 446, 0.94, '#f6f2eb', 0),
        makeItem('acc_topper', 392, 265, 0.88, '#c49849', -10)
      ]
    })
}

export const TEMPLATE_LIST = [
  { id: 'kosong', label: 'Kosong' },
  { id: 'bunga', label: 'Bunga' },
  { id: 'snack', label: 'Snack' },
  { id: 'money', label: 'Money' },
  { id: 'mix', label: 'Mix' }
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
      items: [
        makeItem('aster', 360, 245, 1.08, '#eb8eb1'),
        makeItem('aster', 580, 218, 1.08, '#eb8eb1'),
        makeItem('aster', 775, 265, 1.08, '#eb8eb1'),
        makeItem('aster', 255, 389, 1.04, '#eb8eb1'),
        makeItem('aster', 835, 412, 1.04, '#eb8eb1'),
        makeItem('aster', 435, 420, 1.06, '#eb8eb1'),
        makeItem('aster', 654, 435, 1.06, '#eb8eb1'),
        makeItem('aster', 533, 327, 1.08, '#eb8eb1')
      ]
    }),
  // 1: Hortensia Biru
  () =>
    makeState({
      container: 'bouquet',
      paperType: 1,
      paperColor: 0,
      tieStyle: 1,
      tieMat: 0,
      tieColor: 2,
      items: [
        makeItem('hydrangea', 385, 375, 1.12, '#6f9fd6'),
        makeItem('hydrangea', 715, 370, 1.12, '#6f9fd6'),
        makeItem('hydrangea', 550, 435, 1.1, '#6f9fd6'),
        makeItem('gerbera', 495, 340, 1.0, '#eca484'),
        makeItem('gerbera', 360, 265, 0.98, '#ebd05c'),
        makeItem('rose', 605, 224, 1.0, '#f6f2eb')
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
      items: [
        makeItem('rose', 360, 245, 1.0, '#c23656'),
        makeItem('aster', 580, 218, 1.0, '#eb8eb1'),
        makeItem('rose', 775, 265, 1.0, '#f6f2eb'),
        makeItem('rose', 265, 386, 0.98, '#c23656'),
        makeItem('aster', 825, 412, 0.98, '#eb8eb1'),
        makeItem('rose', 435, 420, 1.0, '#f6f2eb'),
        makeItem('rose', 654, 432, 1.0, '#c23656')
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
      items: [
        makeItem('snack_pouch', 360, 252, 1.02, '#3e72b5'),
        makeItem('snack_pouch', 575, 226, 1.02, '#3e72b5'),
        makeItem('snack_box', 768, 272, 1.0, '#3e72b5'),
        makeItem('snack_bar', 278, 392, 0.98, '#3e72b5'),
        makeItem('snack_bar', 816, 412, 0.98, '#3e72b5'),
        makeItem('snack_pouch', 438, 422, 1.0, '#3e72b5'),
        makeItem('snack_candy', 654, 435, 0.96, '#3e72b5')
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
      items: [
        makeItem('snack_pouch', 360, 252, 1.02, '#c9383c'),
        makeItem('snack_box', 575, 226, 1.02, '#e3b842'),
        makeItem('snack_bar', 768, 272, 1.0, '#6d422d'),
        makeItem('snack_candy', 284, 392, 0.98, '#df7c9c'),
        makeItem('snack_pouch', 812, 414, 1.0, '#7a4a96'),
        makeItem('snack_bar', 438, 422, 1.0, '#6d422d'),
        makeItem('snack_candy', 654, 436, 0.96, '#e3b842')
      ]
    }),
  // 5: Krem Emas
  () =>
    makeState({
      container: 'bouquet',
      paperType: 2,
      paperColor: 0,
      tieStyle: 1,
      tieMat: 0,
      tieColor: 2,
      items: [
        makeItem('rose', 360, 248, 1.0, '#f6f2eb'),
        makeItem('rose', 575, 220, 1.02, '#f6f2eb'),
        makeItem('rose', 770, 266, 1.0, '#f6f2eb'),
        makeItem('pompon', 268, 388, 0.98, '#f6f2eb'),
        makeItem('rose', 822, 412, 0.98, '#f6f2eb'),
        makeItem('pompon', 438, 420, 1.0, '#f6f2eb'),
        makeItem('rose', 654, 434, 1.02, '#f6f2eb'),
        makeItem('pompon', 536, 326, 0.98, '#f6f2eb')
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
      items: [
        makeItem('leaf_eucalyptus', 318, 282, 1.0, '#6a8564', -20),
        makeItem('leaf_eucalyptus', 782, 286, 1.0, '#6a8564', 20),
        makeItem('rose', 432, 270, 1.02, '#f6f2eb'),
        makeItem('rose', 668, 276, 1.02, '#f6f2eb'),
        makeItem('rose', 550, 344, 1.06, '#f6f2eb', 0),
        makeItem('pompon', 362, 418, 0.96, '#f6f2eb'),
        makeItem('pompon', 738, 422, 0.96, '#f6f2eb'),
        makeItem('pompon', 548, 462, 0.96, '#f6f2eb', 0)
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
  const weight = items.reduce((sum, item) => {
    const shape = getShapeById(item?.shapeId)
    const w = shape ? shape.weight : 1
    const k = typeof item?.k === 'number' ? item.k : 1
    return sum + w * k
  }, 0)

  if (weight <= 4.5) {
    const pct = Math.min(32, Math.max(15, Math.round(15 + (weight / 4.5) * 17)))
    return { level: 'Petite', pct, count, desc: 'Ringan & manis · pas untuk hadiah sederhana' }
  }
  if (weight <= 8.5) {
    const pct = Math.min(58, Math.max(33, Math.round(33 + ((weight - 4.5) / 4.0) * 25)))
    return { level: 'Compact', pct, count, desc: 'Proporsional & rapi · nyaman digenggam' }
  }
  if (weight <= 13) {
    const pct = Math.min(82, Math.max(59, Math.round(59 + ((weight - 8.5) / 4.5) * 23)))
    return { level: 'Medium', pct, count, desc: 'Berisi & seimbang · ideal untuk momen spesial' }
  }
  const pct = Math.min(100, Math.max(83, Math.round(83 + ((weight - 13) / 7.0) * 17)))
  return { level: 'Grand', pct, count, desc: 'Penuh & memukau · tampil mencolok saat difoto' }
}
