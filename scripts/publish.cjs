const fs = require('node:fs')
const path = require('node:path')

const rootDir = path.resolve(__dirname, '..')
const distDir = path.join(rootDir, 'dist')
const distAssetsDir = path.join(distDir, 'assets')
const srcAssetsDir = path.join(rootDir, 'assets')

fs.mkdirSync(distAssetsDir, { recursive: true })

for (const file of fs.readdirSync(rootDir)) {
  if (/^(index\.html|styles\.css|bundle\.js|.*\.min\.js)$/.test(file)) {
    fs.copyFileSync(path.join(rootDir, file), path.join(distDir, file))
  }
}

for (const file of fs.readdirSync(srcAssetsDir)) {
  if (/^(sunny-\d+\.(jpg|glb)|.*\.(woff2|webp|txt))$/.test(file)) {
    fs.copyFileSync(path.join(srcAssetsDir, file), path.join(distAssetsDir, file))
  }
}

console.log('Published production bundle to dist/.')
