// Single source of truth for store identity, links, and catalog data.
// Update this file to verify partner details or swap to a backup florist.
export const STORE = {
  brandName: 'SunnyRose Florist',
  shortName: 'SunnyRose',
  whatsappNumber: '6282313344190',
  whatsappUrl(text = '') {
    const base = 'https://wa.me/' + this.whatsappNumber
    return text ? base + '?text=' + encodeURIComponent(text) : base
  },
  mapsUrl: 'https://share.google/j2diwQa1Up3wHyavK',
  catalogUrl: 'https://linktr.ee/sunnyrose.florist',
  // [name, kindIndex, paperHint, ribbonHint, assetKey, priceIdr]
  presets: [
    ['Bright Aster', 0, 0, 0, 'sunny-0', 80000],
    ['Blue Hydrangea', 0, 1, 1, 'sunny-1', 70000],
    ['Artifisial F', 2, 2, 2, 'sunny-2', 135000],
    ['Snack D', 1, 1, 1, 'sunny-3', 55000],
    ['Snack C', 1, 3, 3, 'sunny-4', 35000],
    ['Artifisial G', 2, 4, 1, 'sunny-5', 200000],
    ['Snow Rose', 0, 5, 4, 'sunny-6', 70000]
  ],
  defaultOrder: [2, 5, 0, 1, 6, 3, 4],
  kinds: ['Bunga segar', 'Buket camilan', 'Bunga artifisial'],
  descriptions: [
    'Aster merah muda segar berpadu foil holografik berkilau dengan pita kotak kuning yang ceria.',
    'Hortensia biru lembut berpadu gerbera warna-warni dalam balutan kertas kraft dan pita biru muda.',
    'Rangkaian bunga artifisial merah muda awet dalam balutan kertas Korea bertingkat dan pita kotak merah.',
    'Aneka camilan bernuansa biru disusun rapi dengan kertas kraft berserat, koran vintage, dan pita satin biru.',
    'Camilan warna-warni favorit dalam balutan kertas merah marun satin mengilap dan pita champagne emas.',
    'Rangkaian bunga artifisial putih-krem elegan berbingkai lis emas, organza biru es, dan pita satin.',
    'Mawar putih segar beraksen hijau lembut dengan balutan kertas putih salju dan pita kotak hijau.'
  ],
  shortDescriptions: [
    'Aster pink · foil holo',
    'Hortensia biru · kertas kraft',
    'Artifisial pink · pita kotak',
    'Camilan biru · kertas kraft',
    'Camilan mix · marun satin',
    'Artifisial putih · lis emas',
    'Mawar putih · pita hijau'
  ]
}
