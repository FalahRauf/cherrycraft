const fs = require('node:fs')
fs.mkdirSync('dist/assets', { recursive: true })
for (const file of fs.readdirSync('.')) {
  if (/^(index\.html|bundle\.js|.*\.min\.js|.*\.css)$/.test(file)) fs.copyFileSync(file, 'dist/' + file)
}
for (const file of fs.readdirSync('assets')) {
  if (/^(sunny-\d+\.(jpg|glb)|.*\.(woff2|webp|txt))$/.test(file)) fs.copyFileSync('assets/' + file, 'dist/assets/' + file)
}
