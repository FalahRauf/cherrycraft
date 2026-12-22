const esbuild = require('esbuild')
const fs = require('node:fs')
const path = require('node:path')

const rootDir = path.resolve(__dirname, '..')
const jsDir = path.join(rootDir, 'src', 'js')
const stylesDir = path.join(rootDir, 'src', 'styles')

const base = {
  bundle: true,
  minify: true,
  loader: { '.webp': 'dataurl', '.jpg': 'dataurl' }
}

function split(key, code) {
  esbuild.buildSync({
    ...base,
    stdin: { contents: code, resolveDir: jsDir },
    outfile: path.join(rootDir, key + '.min.js')
  })
}

split('watercolor', "import art from './watercolor.js'; window.roseArt = art")
split('studio-kit', "import { createStudio } from './studio.js'; window.roseStudio = createStudio")
for (const name of ['model', 'fabric']) {
  split(name, "import { parts, occlusion } from './" + name + ".js'; window." + name + 'Kit = { parts, occlusion }')
}

// Indexed Int16 wing coordinates avoid Uint8 wraparound on ±1.35 tips.
const { parts, palette } = require(path.join(jsDir, 'wings.json'))
const base64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64')
const groups = parts.map(({ v, f, k, side }) => {
  const ids = new Map()
  const pos = []
  const col = []
  const indices = []
  f.forEach((face, i) => face.forEach(idx => {
    const key = idx * 10 + k[i]
    if (!ids.has(key)) {
      ids.set(key, col.length)
      pos.push(...v[idx].map(x => Math.max(-32767, Math.min(32767, Math.round(x * 10000)))))
      col.push(k[i])
    }
    indices.push(ids.get(key))
  }))
  return [side, base64(new Int16Array(pos)), base64(new Uint8Array(col)), base64(new Uint16Array(indices))]
})

esbuild.buildSync({
  ...base,
  entryPoints: [path.join(jsDir, 'app.js')],
  outfile: path.join(rootDir, 'bundle.js'),
  define: { BAKU_WINGS: JSON.stringify({ groups, palette }) }
})

// Concatenate ordered stylesheet layers into a single styles.css preserving cascade order.
const cssFiles = fs.readdirSync(stylesDir).filter(f => f.endsWith('.css')).sort()
const combinedCss = cssFiles
  .map(f => `/* --- ${f} --- */\n` + fs.readFileSync(path.join(stylesDir, f), 'utf8').trim())
  .join('\n\n')
fs.writeFileSync(path.join(rootDir, 'styles.css'), combinedCss + '\n', 'utf8')
console.log(`Built bundle.js, 4 chunks, and styles.css (${cssFiles.length} layers).`)
