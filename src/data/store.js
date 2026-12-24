// Single source of truth for store identity, links, and catalog data.
// Update this file to verify partner details or swap to a backup florist.
export const STORE = {
  brandName: 'Jasmine Bouquet',
  shortName: 'Jasmine',
  tagline: 'Florist & Studio Buket Purwokerto',
  verificationStatus: 'MENUNGGU KONFIRMASI',
  // Pin Google Maps dari pengguna (Unsoed berupa listing, UMP berupa koordinat).
  branches: [
    {name:'Unsoed', lat:-7.4066482, lng:109.2486487, maps:"https://maps.app.goo.gl/2fCuvwtkTAiShjqV8", street:'Jl. Gunung Muria No. 28',
      streetView:'https://www.google.com/maps/embed?pb=!3m2!1sid!2sid!4v1798083201580!5m2!1sid!2sid!6m8!1m7!1sn_k9qal3qV9ChQJ9TB_kmA!2m2!1d-7.406594092493074!2d109.24869957941993!3f204.588!4f-0.24351500000000215!5f0.7820865974627469', area:'Grendeng, Purwokerto'},
    {name:'UMP', lat:-7.415, lng:109.2734, maps:"https://maps.app.goo.gl/RDeidqij8TKvwdA76?g_st=iw", street:'Jl. Tegal Mulya III',
      streetView:'https://www.google.com/maps/embed?pb=!3m2!1sen!2sid!4v1798083199483!5m2!1sen!2sid!6m8!1m7!1sSlDHIo4QierSZODLnljxXg!2m2!1d-7.415042301153807!2d109.27334923959901!3f77!4f0!5f0.7820865974627469', area:'Dukuhwaluh, Banyumas'}
  ],
  branchIndex: 0,
  get address(){ return this.branches[this.branchIndex] },
  get mapsUrl(){ return this.address.maps },
  catalogUrl: 'https://www.instagram.com/jasmine_bouquett/',
  // Nomor dari katalog Money Bouquet, perlu verifikasi pemilik sebelum publikasi.
  whatsappNumber: '6282276123166',
  whatsappDisplay: '0822 7612 3166',
  whatsappUrl(text = '') {
    const message = text || 'Halo '+this.brandName+', boleh tanya info buket?'
    return 'https://wa.me/'+this.whatsappNumber+'?text='+encodeURIComponent(message+'\nCabang pilihan: '+this.address.name)
  },
  hours: {
    tz: 'Asia/Jakarta',
    openHour: 9,
    openMin: 0,
    closeHour: 17,
    closeMin: 0,
    cutoffSameDay: '16:30',
    daysNote: 'Estimasi jam operasional · menunggu konfirmasi final pemilik',
    verified: false
  },
  paymentMethods: [
    {
      label: 'Konfirmasi admin lebih dulu',
      detail: 'Stok bunga, revisi, ongkir, dan total akhir dikonfirmasi via WhatsApp sebelum pembayaran.'
    },
    {
      label: 'Metode pembayaran',
      detail: 'Tanyakan metode pembayaran yang tersedia langsung ke admin cabang.'
    },
    {
      label: 'DP & pembatalan',
      detail: 'Tanyakan ketentuan uang muka dan pembatalan kepada admin cabang pilihanmu.'
    }
  ],
  features: {
    showSameDayFilter: false,
    sameDayConfirmed: false,
    showAcrylicPanel: false,
    moneyBouquetRulesConfirmed: false,
    enableAssistant: true
  },
  kinds: ['Bunga segar', 'Buket camilan', 'Bunga artifisial'],
  categories: [
    { id: 'all', label: 'Semua' },
    { id: 'bunga-segar', label: 'Bunga Segar', studioTemplate: 'bunga' },
    { id: 'artifisial', label: 'Artifisial', studioTemplate: 'bunga' },
    { id: 'snack', label: 'Snack', studioTemplate: 'snack' },
    { id: 'uang', label: 'Uang', studioTemplate: 'money' },
    { id: 'bloombox', label: 'Bloombox', studioTemplate: 'bloombox' },
    { id: 'gift-box', label: 'Gift Box', studioTemplate: 'giftbox' }
  ],
  budgetRanges: [
    { id: 'all', label: 'Semua Budget', min: 0, max: Infinity },
    { id: 'under-60', label: '< Rp60rb', min: 0, max: 59999 },
    { id: '60-100', label: 'Rp60rb–100rb', min: 60000, max: 100000 },
    { id: 'over-100', label: '> Rp100rb', min: 100001, max: Infinity }
  ],
  // Contoh desain dan simulasi budget, bukan daftar harga resmi.
  catalog: [
    {
      id: 'bright-aster',
      name: 'Aster Merah Muda',
      kind: 0,
      category: 'bunga-segar',
      paperHint: 0,
      ribbonHint: 0,
      assetKey: 'sunny-0',
      priceIdr: 80000,
      sameDay: false,
      careType: 'segar',
      quizProfile: [0, 1, 0, 0],
      desc: 'Aster merah muda segar berpadu foil holografik berkilau dengan pita kotak kuning yang ceria.',
      shortDesc: 'Aster pink · foil holo'
    },
    {
      id: 'blue-hydrangea',
      name: 'Hortensia Biru',
      kind: 0,
      category: 'bunga-segar',
      paperHint: 1,
      ribbonHint: 1,
      assetKey: 'sunny-1',
      priceIdr: 70000,
      sameDay: false,
      careType: 'segar',
      quizProfile: [2, 0, 0, 1],
      desc: 'Hortensia biru lembut berpadu gerbera warna-warni dalam balutan kertas kraft dan pita biru muda.',
      shortDesc: 'Hortensia biru · kertas kraft'
    },
    {
      id: 'artifisial-f',
      name: 'Rosé Artifisial',
      kind: 2,
      category: 'artifisial',
      paperHint: 2,
      ribbonHint: 2,
      assetKey: 'sunny-2',
      priceIdr: 135000,
      sameDay: false,
      careType: 'artifisial',
      quizProfile: [1, 1, 2, 0],
      desc: 'Rangkaian bunga artifisial merah muda awet dalam balutan kertas Korea bertingkat dan pita kotak merah.',
      shortDesc: 'Artifisial pink · pita kotak'
    },
    {
      id: 'snack-d',
      name: 'Camilan Biru',
      kind: 1,
      category: 'snack',
      paperHint: 1,
      ribbonHint: 1,
      assetKey: 'sunny-3',
      priceIdr: 55000,
      sameDay: false,
      careType: 'snack',
      quizProfile: [0, 0, 1, 1],
      desc: 'Aneka camilan bernuansa biru disusun rapi dengan kertas kraft berserat, koran vintage, dan pita satin biru.',
      shortDesc: 'Camilan biru · kertas kraft'
    },
    {
      id: 'snack-c',
      name: 'Camilan Marun',
      kind: 1,
      category: 'snack',
      paperHint: 3,
      ribbonHint: 3,
      assetKey: 'sunny-4',
      priceIdr: 35000,
      sameDay: false,
      careType: 'snack',
      quizProfile: [1, 1, 1, 0],
      desc: 'Camilan warna-warni favorit dalam balutan kertas merah marun satin mengilap dan pita champagne emas.',
      shortDesc: 'Camilan mix · marun satin'
    },
    {
      id: 'artifisial-g',
      name: 'Krem Emas',
      kind: 2,
      category: 'artifisial',
      paperHint: 4,
      ribbonHint: 1,
      assetKey: 'sunny-5',
      priceIdr: 200000,
      sameDay: false,
      careType: 'artifisial',
      quizProfile: [2, 0, 2, 2],
      desc: 'Rangkaian bunga artifisial putih-krem elegan berbingkai lis emas, organza biru es, dan pita satin.',
      shortDesc: 'Artifisial putih · lis emas'
    },
    {
      id: 'snow-rose',
      name: 'Mawar Putih',
      kind: 0,
      category: 'bunga-segar',
      paperHint: 5,
      ribbonHint: 4,
      assetKey: 'sunny-6',
      priceIdr: 70000,
      sameDay: false,
      careType: 'segar',
      quizProfile: [1, 2, 0, 2],
      desc: 'Mawar putih segar beraksen hijau lembut dengan balutan kertas putih salju dan pita kotak hijau.',
      shortDesc: 'Mawar putih · pita hijau'
    }
  ],
  defaultOrder: [2, 5, 0, 1, 6, 3, 4],
  get presets() {
    // [name, kindIndex, paperHint, ribbonHint, assetKey, priceIdr]
    return this.catalog.map(item => [
      item.name,
      item.kind,
      item.paperHint,
      item.ribbonHint,
      item.assetKey,
      item.priceIdr
    ])
  },
  get descriptions() {
    return this.catalog.map(item => item.desc)
  },
  get shortDescriptions() {
    return this.catalog.map(item => item.shortDesc)
  },
  careTips: {
    segar: {
      label: 'Bunga Segar',
      summary: 'Agar kelopak tetap mekar dan segar lebih lama di suhu ruang.',
      bullets: [
        'Jauhkan dari sinar matahari langsung, kipas angin, atau hembusan AC yang kering.',
        'Semprot kabut air tipis pada kelopak secara berkala bila ruangan terasa hangat.',
        'Jika dipindah ke vas, potong ujung batang miring sekitar 1–2 cm lalu ganti air tiap 2 hari.',
        'Hindari menaruh dekat buah matang agar bunga tidak cepat layu.'
      ]
    },
    artifisial: {
      label: 'Bunga Artifisial',
      summary: 'Praktis, awet disimpan sebagai kenang-kenangan, dan mudah dibersihkan.',
      bullets: [
        'Simpan di tempat kering dan teduh agar warna kertas serta kelopak tidak mudah pudar.',
        'Bersihkan debu memakai kuas lembut atau embusan angin dingin bertekanan rendah.',
        'Hindari menindih kertas wrapping supaya bentuk lipatan tetap mengembang rapi.',
        'Tutup dengan plastik bening saat disimpan jangka panjang jika jarang dipajang.'
      ]
    },
    snack: {
      label: 'Buket Camilan',
      summary: 'Jaga kerenyahan dan bentuk kemasan camilan hingga momen diberikan.',
      bullets: [
        'Simpan di ruangan sejuk dan kering, terutama bila berisi cokelat atau wafer.',
        'Hindari paparan panas langsung seperti jok motor atau dasbor mobil di siang hari.',
        'Letakkan tegak agar susunan tusuk dan pita tetap rapi sebelum diserahkan.',
        'Cek kembali tanggal kedaluwarsa kemasan saat hendak dinikmati.'
      ]
    },
    uang: {
      label: 'Buket Uang',
      summary: 'Panduan aman merawat rangkaian uang kertas agar tetap rapi saat dilepas.',
      bullets: [
        'Jauhkan dari area lembap, percikan air, dan sinar matahari langsung.',
        'Lepas perekat atau selotip pelan-pelan dari satu sisi agar permukaan lembaran tidak terkelupas.',
        'Simpan tegak di tempat aman sampai waktu pemberian supaya lipatan kipas tidak tertekuk.',
        'Catatan: tampilan di Studio Buket hanya ilustrasi simulasi visual, bukan uang asli.'
      ]
    }
  }
}
