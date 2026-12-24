import { STORE } from '../data/store.js'
import { HARMONIES } from '../data/studio-catalog.js'

const QUICK_CHIPS = [
  'Wisuda',
  'Ulang Tahun',
  'Budget < Rp100rb',
  'Money Bouquet',
  'Jam Buka & Lokasi',
  'Cara Pesan'
]

function el(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function formatIdr(amount) {
  const n = Number(amount)
  if (!Number.isFinite(n)) return 'Tanya admin'
  return 'Rp' + Math.round(n).toLocaleString('id-ID')
}

function getWibNow() {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(new Date())
    const hour = Number(parts.find(p => p.type === 'hour')?.value ?? 0)
    const minute = Number(parts.find(p => p.type === 'minute')?.value ?? 0)
    return { hour, minute, total: hour * 60 + minute }
  } catch {
    const d = new Date()
    const total = (d.getUTCHours() * 60 + d.getUTCMinutes() + 420) % 1440
    return { hour: Math.floor(total / 60), minute: total % 60, total }
  }
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

function formatCutoff(cutoff) {
  const c = String(cutoff || '16:30').trim()
  return /wib/i.test(c) ? c : `${c} WIB`
}

function formatHoursSummary() {
  const h = STORE.hours
  if (!h?.verified) return 'Jam operasional belum tersedia — silakan konfirmasi ke admin.'
  const openStr = `${pad2(h.openHour)}.${pad2(h.openMin)}`
  const closeStr = `${pad2(h.closeHour)}.${pad2(h.closeMin)}`
  const now = getWibNow()
  const openMin = Number(h.openHour) * 60 + Number(h.openMin)
  const closeMin = Number(h.closeHour) * 60 + Number(h.closeMin)
  const isOpen = now.total >= openMin && now.total < closeMin
  const cutoff = formatCutoff(h.cutoffSameDay)
  const statusText = isOpen ? 'Saat ini perkiraan BUKA' : 'Saat ini perkiraan TUTUP'
  const days = h.daysNote ? ` · ${h.daysNote}` : ''
  const verifyNote = h.verified
    ? ''
    : ' (status jam operasional masih menunggu konfirmasi admin)'
  return `${statusText} (${pad2(now.hour)}.${pad2(now.minute)} WIB). Perkiraan jam: ${openStr}–${closeStr} WIB${days}, batas kirim hari sama ${cutoff}${verifyNote}.`
}

function formatAddressSummary() {
  const a = STORE.address
  if (STORE.branches) return STORE.branches.map(b => b.name + ' — ' + b.street + ', ' + b.area).join('\n') + '\nCabang pilihanmu: ' + a.name
  if (!a) return 'Silakan hubungi admin melalui WhatsApp untuk alamat lengkap toko.'
  const parts = [a.street, a.area].filter(Boolean).join(', ')
  const plus = a.plusCode ? ` (${a.plusCode})` : ''
  const landmark = a.landmark ? ` Patokan: ${a.landmark}.` : ''
  const delivery = a.deliveryNote ? ` ${a.deliveryNote}` : ''
  return `${parts}${plus}.${landmark}${delivery}`.trim()
}

function formatCareValue(val) {
  if (!val) return ''
  if (typeof val === 'string') return val
  if (Array.isArray(val)) return val.map(v => (typeof v === 'string' ? v : v?.text || '')).filter(Boolean).join(' ')
  if (typeof val === 'object') {
    if (Array.isArray(val.bullets) && val.bullets.length) return val.summary || val.bullets.slice(0, 2).join(' ')
    if (Array.isArray(val.tips)) return val.tips.join(' ')
    if (Array.isArray(val.items)) return val.items.join(' ')
    return val.summary || val.text || ''
  }
  return ''
}

function parseBudget(text) {
  const t = text.toLowerCase()
  const dotted = t.match(/(\d{1,3}(?:[.,]\d{3})+)/)
  if (dotted) {
    const val = Number(dotted[1].replace(/[.,]/g, ''))
    if (Number.isFinite(val) && val >= 1000) return val
  }
  const suffixed = t.match(/(\d+(?:[.,]\d+)?)\s*(rb|ribu|k)\b/)
  if (suffixed) {
    const val = parseFloat(suffixed[1].replace(',', '.')) * 1000
    if (Number.isFinite(val) && val >= 1000) return Math.round(val)
  }
  const plain = t.match(/(?:under|dibawah|di bawah|kurang dari|maks(?:imal)?|max|<=?|<|budget|harga|kisaran|sekitar|rp\.?)\s*(?:rp\.?\s*)?(\d{2,3})\b/)
  if (plain) {
    return Number(plain[1]) * 1000
  }
  if (/\b(murah|hemat|terjangkau|ekonomis|pelajar)\b/.test(t)) return 60000
  return null
}

function budgetToBucket(maxIdr, isOver = false) {
  if (isOver) return 'over-100'
  if (!Number.isFinite(maxIdr)) return 'all'
  if (maxIdr < 60000) return 'under-60'
  if (maxIdr <= 100000) return '60-100'
  return 'all'
}

function getCatalog() {
  return Array.isArray(STORE.catalog) ? STORE.catalog : []
}

function pickByNames(names) {
  const catalog = getCatalog()
  const out = []
  names.forEach(name => {
    const found = catalog.find(item => item.name?.toLowerCase() === name.toLowerCase())
    if (found) out.push(found)
  })
  return out
}

function formatCatalogList(items) {
  if (!items.length) return ''
  return items
    .slice(0, 4)
    .map(item => `• ${item.name} (simulasi ${formatIdr(item.priceIdr)}) — ${item.shortDesc || item.kind || ''}`)
    .join('\n')
}

function findHarmony(id) {
  if (!Array.isArray(HARMONIES)) return null
  return HARMONIES.find(h => h.id === id) || null
}

function flowerIconSvg() {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('width', '18')
  svg.setAttribute('height', '18')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('aria-hidden', 'true')

  const petals = [
    'M12 12c-1.8-3.8-1.8-7.2 0-8.5 1.8 1.3 1.8 4.7 0 8.5z',
    'M12 12c3.2-2.6 6.4-3.3 8.1-2-.6 2.1-3.8 3.2-8.1 2z',
    'M12 12c2.9 3.1 4.2 6.2 3.1 8-2.2-.3-4.1-3.3-3.1-8z',
    'M12 12c-1 4.7-2.9 7.7-5.1 8-1.1-1.8.2-4.9 5.1-8z',
    'M12 12c-4.3 1.2-7.5.1-8.1-2 1.7-1.3 4.9-.6 8.1 2z'
  ]
  petals.forEach(d => {
    const p = document.createElementNS(ns, 'path')
    p.setAttribute('d', d)
    p.setAttribute('fill', 'currentColor')
    p.setAttribute('opacity', '0.88')
    svg.appendChild(p)
  })
  const core = document.createElementNS(ns, 'circle')
  core.setAttribute('cx', '12')
  core.setAttribute('cy', '12')
  core.setAttribute('r', '2.1')
  core.setAttribute('fill', '#ba883b')
  svg.appendChild(core)
  return svg
}

function buildReply(rawText) {
  const text = rawText.trim()
  const t = text.toLowerCase()
  const catalog = getCatalog()
  const brand = STORE.shortName || STORE.brandName || 'kami'

  const budgetMax = parseBudget(t)
  const wantsOver100 = /\b(di\s*atas\s*100|>\s*(?:rp\.?\s*)?100|premium|grand|mewah)\b/.test(t)
  const wantsSameDay = STORE.features.sameDayConfirmed && /\b(same\s*day|sameday|hari ini|dadakan|kilat|cepat)\b/.test(t)

  // 1. Greeting
  if (/^(halo|hai|hi|hello|pagi|siang|sore|malam|permisi|assalam|p\b)/.test(t) && t.length < 36) {
    return {
      text: `Halo! Aku asisten lokal ${brand}. Tanyakan acara (wisuda, ultah, anniversary), patokan budget, jenis buket (snack, money, bunga segar/artifisial), warna, atau jam buka & cara pesan. Semua berjalan lokal di browser tanpa mengirim data.`,
      actions: [
        { label: 'Lihat Katalog ↗', type: 'goto', target: '#showcase-tour' },
        { label: 'Buka Studio ↗', type: 'goto', target: '#studio' }
      ]
    }
  }

  // 1b. Thanks
  if (/^(terima kasih|makasih|thanks|thank you|makasi|sip|oke|ok)\b/.test(t) && t.length < 40) {
    return {
      text: `Sama-sama! Kalau sudah siap merangkai atau butuh konfirmasi slot, kamu bisa langsung buka Studio Buket atau hubungi admin ${brand} via WhatsApp.`,
      actions: [
        { label: 'Buka Studio ↗', type: 'goto', target: '#studio' },
        { label: 'Chat Admin WA ↗', type: 'wa', text: `Halo ${STORE.brandName}, saya ingin konsultasi pesanan buket.` }
      ]
    }
  }

  // 2. Color / harmony matching
  const harmonyMap = [
    { id: 'pastel', rx: /\b(pastel|pink|merah muda|lilac|ungu muda|soft|lembut|peach)\b/ },
    { id: 'earth', rx: /\b(earth|kraft|cokelat|coklat|hangat|terracotta|beige|krem|natural)\b/ },
    { id: 'mono', rx: /\b(monokrom|mono|putih|hitam|elegan|minimalis|simpel|simple|classic|klasik)\b/ },
    { id: 'ceria', rx: /\b(ceria|kuning|matahari|cerah|colorful|warna.?warni|fresh)\b/ }
  ]
  const matchedHarmony = harmonyMap.find(m => m.rx.test(t))
  if (matchedHarmony && !/\b(wisuda|ultah|ulang tahun|money|uang|snack|jajan|buka|jam|lokasi|pesan|bayar)\b/.test(t)) {
    const harmony = findHarmony(matchedHarmony.id)
    const hName = harmony?.name || matchedHarmony.id
    const hDesc = harmony?.desc ? `\n${harmony.desc}` : ''
    return {
      text: `Untuk nuansa ${hName}, kami sudah menyiapkan palet harmonis siap pakai di Studio Buket.${hDesc}\nKamu juga bisa unggah foto baju di tab Color Match agar warna buket langsung serasi.`,
      actions: [
        { label: `Terapkan Palet ${hName} ↗`, type: 'harmony', id: matchedHarmony.id },
        { label: 'Buka Studio ↗', type: 'goto', target: '#studio' }
      ]
    }
  }

  // 3. Color Match / Outfit
  if (/\b(color\s*match|cocok.?in|outfit|baju|dress|kebaya|seragam|foto baju)\b/.test(t)) {
    return {
      text: 'Di Studio Buket ada fitur Color Match lokal (foto diproses langsung di browser tanpa diunggah ke server). Buka menu Wadah & Pita (Auto Color-Match), unggah foto outfit, lalu terapkan rekomendasi kertas & pita yang serasi dalam 1 klik.',
      actions: [
        { label: 'Buka Studio ↗', type: 'goto', target: '#studio' }
      ]
    }
  }

  // 4. Money Bouquet
  if (/\b(money|uang|duit|lembar|pecahan|buket uang)\b/.test(t)) {
    return {
      text: 'Untuk buket uang Jasmine, tanyakan pilihan warna pembungkus dan kombinasi bunga segar atau artifisial ke admin. Kamu bisa mencoba susunan pecahan Rp5.000, Rp20.000, Rp50.000, atau Rp100.000 di Studio Buket. Catatan penting: gambar uang di studio adalah ilustrasi simulasi/referensi visual saja (bukan uang asli), dan nominal jasa rangkai wajib dikonfirmasi ke admin.',
      actions: [
        { label: 'Coba Template Money ↗', type: 'template', id: 'money' },
        { label: 'Tanya Admin WA ↗', type: 'wa', text: `Halo ${STORE.brandName}, saya ingin konsultasi Money Bouquet.` }
      ]
    }
  }

  // 5. Occasion: Wisuda
  if (/\b(wisuda|lulus|sidang|toga|sempro|pendadaran|yudisium)\b/.test(t)) {
    const picks = pickByNames(['Rosé Artifisial', 'Hortensia Biru', 'Krem Emas'])
    const filtered = budgetMax ? picks.filter(i => Number(i.priceIdr) <= budgetMax) : picks
    const listText = formatCatalogList(filtered.length ? filtered : picks)
    const tip = 'Tips: di Studio Buket ada tombol latar "Toga" hitam supaya kamu bisa cek kontras warna buket terhadap toga wisuda!'
    const actions = [
      { label: 'Rangkai di Studio ↗', type: 'template', id: 'bunga' },
      { label: 'Lihat Katalog ↗', type: 'goto', target: '#showcase-tour' }
    ]
    if (budgetMax) {
      actions.unshift({ label: 'Filter Budget Ini ↗', type: 'filter', payload: { category: 'all', budget: budgetToBucket(budgetMax), sameDay: wantsSameDay } })
    }
    return {
      text: `Rekomendasi buket untuk momen wisuda:\n${listText || '• Rosé Artifisial\n• Hortensia Biru\n• Krem Emas'}\n\n${tip}`,
      actions
    }
  }

  // 6. Occasion: Ulang Tahun
  if (/\b(ultah|ulang tahun|birthday|hbd|milad)\b/.test(t)) {
    const picks = pickByNames(['Aster Merah Muda', 'Camilan Biru', 'Mawar Putih'])
    const listText = formatCatalogList(picks)
    return {
      text: `Untuk ulang tahun yang ceria & berkesan, ini beberapa inspirasi:\n${listText}\n\nDi ikon Kartu Ucapan pada Studio Buket tersedia generator ide kalimat otomatis sesuai penerima & nada.`,
      actions: [
        { label: 'Lihat Katalog ↗', type: 'goto', target: '#showcase-tour' },
        { label: 'Rangkai di Studio ↗', type: 'template', id: 'mix' }
      ]
    }
  }

  // 7. Occasion: Anniversary / Romantis
  if (/\b(anniv|anniversary|pasangan|pacar|valentine|romantis|doi|tunangan|lamaran)\b/.test(t)) {
    const picks = pickByNames(['Mawar Putih', 'Rosé Artifisial', 'Krem Emas'])
    return {
      text: `Pilihan bernuansa hangat & romantis:\n${formatCatalogList(picks)}\n\nKamu bisa memadukannya dengan palet Pastel di Studio Buket atau meminta kartu ucapan tulisan tangan/cetak.`,
      actions: [
        { label: 'Terapkan Palet Pastel ↗', type: 'harmony', id: 'pastel' },
        { label: 'Rangkai di Studio ↗', type: 'template', id: 'bunga' }
      ]
    }
  }

  // 8. Occasion: Dosen / Guru / Orang Tua
  if (/\b(dosen|guru|orang tua|ortu|ibu|mama|bunda|ayah|papa|keluarga|besuk|formal|pensiun)\b/.test(t)) {
    const picks = pickByNames(['Krem Emas', 'Mawar Putih', 'Hortensia Biru'])
    return {
      text: `Untuk figur yang dihormati seperti dosen, guru, atau orang tua, nuansa rapi & elegan sangat cocok:\n${formatCatalogList(picks)}\n\nCoba palet Monokrom atau Earth Tone untuk kesan berkelas.`,
      actions: [
        { label: 'Terapkan Palet Monokrom ↗', type: 'harmony', id: 'mono' },
        { label: 'Rangkai di Studio ↗', type: 'template', id: 'bunga' }
      ]
    }
  }

  // 9. Store info: Hours & Location
  if (/\b(buka|jam|tutup|operasional|lokasi|alamat|maps|dimana|di mana|unsoed|ump|cabang|dukuhwaluh|grendeng|purwokerto|patokan|rute)\b/.test(t)) {
    return {
      text: `Jam operasional:\n${formatHoursSummary()}\n\nAlamat:\n${formatAddressSummary()}`,
      actions: [
        { label: 'Buka Lokasi Toko ↗', type: 'goto', target: '#toko' },
        { label: 'Konfirmasi via WA ↗', type: 'wa', text: `Halo ${STORE.brandName}, apakah hari ini toko buka dan bisa pesan buket?` }
      ]
    }
  }

  // 10. Order, Payment, Shipping, Same Day
  if (/\b(cara pesan|pesan|order|bayar|pembayaran|qris|transfer|dp|ongkir|kirim|antar|kurir|gosend|grab|same\s*day|sameday|cutoff|batas|form)\b/.test(t)) {
    const payList = Array.isArray(STORE.paymentMethods) && STORE.paymentMethods.length
      ? STORE.paymentMethods.map(m => `• ${m.label}${m.detail ? `: ${m.detail}` : ''}`).join('\n')
      : '• Konfirmasi metode pembayaran langsung dengan admin WhatsApp.'
    return {
      text: `Alur pemesanan:\n1. Pilih katalog atau rangkai referensi di Studio Buket.\n2. Unduh PNG & kirim draf pesan ke WhatsApp admin.\n3. Lengkapi form & tunggu total termasuk ongkir.\n\nMetode pembayaran (cek status akhir ke admin):\n${payList}\n\nTanyakan jadwal ambil atau kirim hari ini kepada admin cabang pilihanmu.`,
      actions: [
        { label: 'Baca Panduan Lengkap ↗', type: 'goto', target: '#aturan-stage' },
        { label: 'Chat Admin WA ↗', type: 'wa', text: `Halo ${STORE.brandName}, saya ingin menanyakan cara pesan dan slot hari ini.` }
      ]
    }
  }

  // 11. Care tips
  if (/\b(rawat|perawatan|layu|tahan lama|awetkan|simpan|siram|air|vas)\b/.test(t)) {
    const tips = STORE.careTips || {}
    const lines = [
      tips.segar ? `• Bunga segar: ${formatCareValue(tips.segar)}` : '',
      tips.artifisial ? `• Artifisial: ${formatCareValue(tips.artifisial)}` : '',
      tips.snack ? `• Buket snack: ${formatCareValue(tips.snack)}` : '',
      tips.uang ? `• Money bouquet: ${formatCareValue(tips.uang)}` : ''
    ].filter(Boolean)
    return {
      text: lines.length
        ? `Ringkasan perawatan buket:\n${lines.join('\n')}`
        : 'Bunga segar umumnya bertahan 1–3 hari sesuai jenis & penyimpanan. Jauhkan dari panas langsung dan sinar matahari terik. Panduan lengkap tersedia di bagian Sebelum Memesan.',
      actions: [
        { label: 'Lihat Tab Perawatan ↗', type: 'goto', target: '#aturan-stage' }
      ]
    }
  }

  // 12. Product types: Bloombox / Gift box / Hampers
  if (/\b(bloom\s*box|bloombox|gift\s*box|giftbox|kotak|kado|hampers|parsel)\b/.test(t)) {
    const isHampers = /hampers|parsel/.test(t)
    const msg = isHampers
      ? 'Untuk hampers musiman, kamu juga bisa meninjau wadah Gift Box di Studio Buket. Tanyakan periode pemesanan ke admin.'
      : 'Di Studio Buket, ketuk ikon Wadah & Pita di bilah bawah untuk mengganti wadah dari Buket Tangan ke Bloombox atau Gift Box secara langsung.'
    const actions = [{ label: 'Buka Studio ↗', type: 'goto', target: '#studio' }]
    if (isHampers) actions.push({ label: 'Tanya admin ↗', type: 'wa', text: 'Halo, apakah bisa memesan hampers?' })
    return { text: msg, actions }
  }

  // 13. Snack / Jajan
  if (/\b(snack|jajan|cokelat|coklat|camilan|permen|chiki|makanan)\b/.test(t)) {
    let snacks = catalog.filter(i => i.category === 'snack')
    if (budgetMax) snacks = snacks.filter(i => Number(i.priceIdr) <= budgetMax)
    return {
      text: snacks.length
        ? `Pilihan buket camilan yang tersedia di katalog acuan:\n${formatCatalogList(snacks)}\n\nCatatan: merek camilan pada Studio Buket adalah ilustrasi generik — kamu bisa menuliskan merek pilihan di kolom catatan.`
        : 'Kamu bisa merangkai buket camilan sesuai isi favoritmu lewat Template Snack di Studio Buket.',
      actions: [
        { label: 'Filter Snack ↗', type: 'filter', payload: { category: 'snack', budget: budgetMax ? budgetToBucket(budgetMax) : 'all', sameDay: wantsSameDay } },
        { label: 'Template Snack ↗', type: 'template', id: 'snack' }
      ]
    }
  }

  // 14. Bunga Segar / Artifisial
  if (/\b(segar|fresh|mawar|aster|hortensia|hydrangea|gerbera|bunga hidup)\b/.test(t)) {
    let items = catalog.filter(i => i.category === 'bunga-segar')
    if (budgetMax) items = items.filter(i => Number(i.priceIdr) <= budgetMax)
    return {
      text: items.length
        ? `Pilihan bunga segar (umumnya tahan 1–3 hari):\n${formatCatalogList(items)}`
        : 'Belum ada bunga segar di rentang budget tersebut — coba tanyakan opsi custom ke admin atau rangkai versi ekonomis di Studio Buket.',
      actions: [
        { label: 'Filter Bunga Segar ↗', type: 'filter', payload: { category: 'bunga-segar', budget: budgetMax ? budgetToBucket(budgetMax, wantsOver100) : 'all', sameDay: wantsSameDay } },
        { label: 'Rangkai di Studio ↗', type: 'template', id: 'bunga' }
      ]
    }
  }

  if (/\b(artifisial|artificial|palsu|awet|tahan lama|plastik|flanel|satin)\b/.test(t)) {
    let items = catalog.filter(i => i.category === 'artifisial')
    if (budgetMax) items = items.filter(i => Number(i.priceIdr) <= budgetMax)
    return {
      text: items.length
        ? `Pilihan bunga artifisial yang awet disimpan:\n${formatCatalogList(items)}`
        : 'Belum ada bunga artifisial di rentang budget tersebut pada katalog acuan. Kamu bisa menyesuaikan ukuran & isi di Studio Buket.',
      actions: [
        { label: 'Filter Artifisial ↗', type: 'filter', payload: { category: 'artifisial', budget: budgetMax ? budgetToBucket(budgetMax, wantsOver100) : 'all', sameDay: wantsSameDay } },
        { label: 'Rangkai di Studio ↗', type: 'template', id: 'bunga' }
      ]
    }
  }

  // 15. Budget filter (numeric or keywords like "murah")
  if (budgetMax !== null || wantsOver100 || /\b(budget|harga|biaya|tarif|kisaran|rp)\b/.test(t)) {
    const cap = budgetMax ?? 100000
    const matches = wantsOver100
      ? catalog.filter(i => Number(i.priceIdr) > 100000 && (!wantsSameDay || i.sameDay))
      : catalog.filter(i => Number(i.priceIdr) <= cap && (!wantsSameDay || i.sameDay))
    const bucket = budgetToBucket(cap, wantsOver100)
    const rangeLabel = wantsOver100 ? 'di atas Rp100.000' : `di bawah ${formatIdr(cap)}`
    if (matches.length) {
      return {
        text: `Referensi katalog ${rangeLabel} (harga acuan, konfirmasi ulang ke admin):\n${formatCatalogList(matches)}`,
        actions: [
          { label: 'Filter Budget Ini ↗', type: 'filter', payload: { category: 'all', budget: bucket, sameDay: wantsSameDay } },
          { label: 'Rangkai di Studio ↗', type: 'goto', target: '#studio' }
        ]
      }
    }
    return {
      text: `Saat ini belum ada produk ${rangeLabel} pada katalog acuan. Kamu tetap bisa berdiskusi langsung dengan admin untuk alternatif buket mini atau custom sesuai anggaran.`,
      actions: [
        { label: 'Rangkai di Studio ↗', type: 'goto', target: '#studio' },
        { label: 'Tanya Admin WA ↗', type: 'wa', text: `Halo ${STORE.brandName}, apakah ada pilihan buket di kisaran budget ${formatIdr(cap)}?` }
      ]
    }
  }

  // 16. Polite fallback
  return {
    text: 'Maaf, aku belum menangkap maksudnya dengan pasti. Coba klik salah satu tombol cepat di atas (Wisuda, Budget < Rp100rb, Money Bouquet, Jam Buka & Lokasi, Cara Pesan), atau lanjutkan pertanyaan langsung ke admin WhatsApp.',
    actions: [
      { label: 'Buka Katalog ↗', type: 'goto', target: '#showcase-tour' },
      { label: 'Kirim ke WhatsApp ↗', type: 'wa', text: `Halo ${STORE.brandName}, saya ingin bertanya: ${text}` }
    ]
  }
}

export function initAssistant({ onFilterCatalog, onApplyStudioTemplate, onApplyHarmony, onGoTo } = {}) {
  if (typeof document === 'undefined') return null
  if (document.getElementById('florist-bot')) return document.getElementById('florist-bot')

  const root = el('div')
  root.id = 'florist-bot'

  // Collapsed pill button
  const toggleBtn = el('button', 'bot-toggle')
  toggleBtn.type = 'button'
  toggleBtn.setAttribute('aria-label', 'Konsultasi Buket')
  toggleBtn.setAttribute('aria-expanded', 'false')
  toggleBtn.setAttribute('aria-controls', 'bot-panel')
  toggleBtn.appendChild(flowerIconSvg())
  toggleBtn.appendChild(el('span', 'bot-toggle-label', 'Konsultasi Buket'))
  const dot = el('i', 'bot-online-dot')
  dot.setAttribute('aria-hidden', 'true')
  toggleBtn.appendChild(dot)

  // Expanded drawer panel
  const panel = el('div', 'bot-panel')
  panel.id = 'bot-panel'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-label', 'Asisten Florist')
  panel.setAttribute('data-lenis-prevent', '')
  panel.hidden = true

  // Header
  const head = el('div', 'bot-head')
  const headInfo = el('div', 'bot-head-info')
  headInfo.appendChild(el('strong', '', 'Asisten Florist'))
  headInfo.appendChild(el('small', '', 'Panduan cepat lokal · tanpa kirim data'))
  const closeBtn = el('button', 'bot-close', '×')
  closeBtn.type = 'button'
  closeBtn.setAttribute('aria-label', 'Tutup asisten florist')
  head.append(headInfo, closeBtn)

  // Log
  const log = el('div', 'bot-log')
  log.setAttribute('data-lenis-prevent', '')
  log.setAttribute('aria-live', 'polite')

  // Quick reply chips
  const chipsRow = el('div', 'bot-chips')
  QUICK_CHIPS.forEach(label => {
    const chip = el('button', 'bot-chip', label)
    chip.type = 'button'
    chip.addEventListener('click', () => handleUserMessage(label))
    chipsRow.appendChild(chip)
  })

  // Form
  const form = el('form', 'bot-form')
  const input = el('input', 'bot-input')
  input.type = 'text'
  input.maxLength = 180
  input.placeholder = 'Tanya budget, acara, atau warna…'
  input.setAttribute('aria-label', 'Tulis pertanyaan untuk asisten florist')
  const sendBtn = el('button', 'bot-send', 'Kirim')
  sendBtn.type = 'submit'
  form.append(input, sendBtn)

  panel.append(head, log, chipsRow, form)
  root.append(panel, toggleBtn)
  document.body.appendChild(root)

  let isOpen = false

  function scrollLogBottom() {
    requestAnimationFrame(() => {
      log.scrollTop = log.scrollHeight
    })
  }

  function appendMessage(role, text, actions = []) {
    const msg = el('div', `bot-msg ${role === 'user' ? 'is-user' : 'is-bot'}`)
    const body = el('div', 'bot-msg-text', text)
    msg.appendChild(body)

    if (Array.isArray(actions) && actions.length) {
      const actWrap = el('div', 'bot-actions')
      actions.forEach(act => {
        if (act.type === 'wa') {
          const link = el('a', 'bot-act-btn is-wa', act.label)
          link.href = typeof STORE.whatsappUrl === 'function'
            ? STORE.whatsappUrl(act.text || '')
            : '#'
          link.target = '_blank'
          link.rel = 'noopener'
          actWrap.appendChild(link)
          return
        }
        const btn = el('button', 'bot-act-btn', act.label)
        btn.type = 'button'
        btn.addEventListener('click', () => {
          if (act.type === 'filter') {
            onFilterCatalog?.(act.payload)
            onGoTo?.('#showcase-tour')
          } else if (act.type === 'template') {
            onApplyStudioTemplate?.(act.id)
            onGoTo?.('#studio')
          } else if (act.type === 'harmony') {
            onApplyHarmony?.(act.id)
            onGoTo?.('#studio')
          } else if (act.type === 'goto') {
            onGoTo?.(act.target)
          }
          if (window.innerWidth <= 900) setOpen(false, false)
        })
        actWrap.appendChild(btn)
      })
      msg.appendChild(actWrap)
    }

    log.appendChild(msg)
    scrollLogBottom()
  }

  function handleUserMessage(raw) {
    const cleaned = String(raw || '').trim()
    if (!cleaned) return
    appendMessage('user', cleaned)
    const reply = buildReply(cleaned)
    appendMessage('bot', reply.text, reply.actions)
  }

  // Initial welcome message
  appendMessage(
    'bot',
    `Halo! Aku asisten ${STORE.brandName}. Aku bisa bantu cari inspirasi buket dan lokasi cabang Unsoed atau UMP. Pilih topik di bawah atau ketik acara, budget, warna, hingga jam buka.`,
    [
      { label: 'Buka Studio ↗', type: 'goto', target: '#studio' },
      { label: 'Info Pemesanan ↗', type: 'goto', target: '#aturan-stage' }
    ]
  )

  function syncVisibility() {
    const pastHero = window.scrollY > window.innerHeight * 0.55
    root.classList.toggle('is-visible', isOpen || pastHero)
  }

  function setOpen(next, restoreFocus = true) {
    isOpen = Boolean(next)
    panel.hidden = !isOpen
    root.classList.toggle('is-open', isOpen)
    toggleBtn.setAttribute('aria-expanded', String(isOpen))
    syncVisibility()
    if (isOpen) {
      requestAnimationFrame(() => input.focus({ preventScroll: true }))
    } else if (restoreFocus) {
      toggleBtn.focus({ preventScroll: true })
    }
  }

  toggleBtn.addEventListener('click', () => setOpen(!isOpen))
  closeBtn.addEventListener('click', () => setOpen(false))

  form.addEventListener('submit', e => {
    e.preventDefault()
    const val = input.value
    if (!val.trim()) return
    input.value = ''
    handleUserMessage(val)
  })

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen) {
      setOpen(false)
    }
  })

  window.addEventListener('scroll', syncVisibility, { passive: true })
  window.addEventListener('resize', syncVisibility, { passive: true })
  syncVisibility()

  return {
    root,
    open: () => setOpen(true),
    close: () => setOpen(false)
  }
}
