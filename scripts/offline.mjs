import { readFileSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
const mime = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
}
const text = (path) => readFileSync(path, 'utf8')
const notices = [
  'three',
  '@fontsource/barlow',
  '@fontsource/barlow-condensed',
  '@fontsource/ibm-plex-mono',
]
  .map((pkg) => pkg + '\n' + text('node_modules/' + pkg + '/LICENSE'))
  .join('\n\n')
writeFileSync('dist/THIRD_PARTY.txt', notices)
const embed = (path) =>
  'data:' + mime[extname(path)] + ';base64,' + readFileSync('dist' + path).toString('base64')
let html = text('dist/index.html')
  .replace(/<link rel="preload"[^>]*>/, '')
  .replace(
    /<link rel="stylesheet"[^>]*href="([^"]+)">/,
    (_, path) => '<style>' + text('dist' + path) + '</style>',
  )
  .replace(
    /<script type="module"[^>]*src="([^"]+)"><\/script>/,
    (_, path) =>
      '<script type="module">' + text('dist' + path).replaceAll('</script', '<\\/script') + '</script>',
  )
  .replace(/\/assets\/[\w.-]+\.woff2?|\/(?:summit|sky)\.png|\/(?:title|mark)\.svg/g, embed)
  .replace(
    '</body>',
    () => '<pre hidden>' + notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</pre></body>',
  )
if (html.includes('src="/assets/') || html.includes('href="/assets/'))
  throw Error('Unexpected external resources')
writeFileSync('Gravity Break.html', html)
