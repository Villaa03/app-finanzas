// Genera los iconos PNG de la PWA sin dependencias externas.
// Uso: npm run icons
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = resolve(ROOT, 'public/icons')

// Paleta cálida alineada con los tokens del tema claro (#f6f1e8 / #b45f3a).
const BG = [246, 241, 232]
const ACCENT = [180, 95, 58]
const FG = [255, 250, 243]

// Bitmap 5x7 del signo peso/dólar estilizado.
const GLYPH = ['01110', '10100', '10110', '01100', '00101', '10101', '01110']

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

function encodePng(size, pixels) {
  const stride = size * 4 + 1
  const raw = Buffer.alloc(stride * size)
  for (let y = 0; y < size; y += 1) {
    raw[y * stride] = 0 // filtro "none"
    pixels.copy(raw, y * stride + 1, y * size * 4, (y + 1) * size * 4)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function insideRoundedRect(x, y, size, radius) {
  const min = radius
  const max = size - radius
  const cx = Math.min(Math.max(x, min), max)
  const cy = Math.min(Math.max(y, min), max)
  return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2
}

function drawIcon(size, { maskable = false } = {}) {
  const pixels = Buffer.alloc(size * size * 4)
  const radius = maskable ? 0 : size * 0.22
  const circleR = size * (maskable ? 0.22 : 0.3)
  const center = size / 2
  const unit = (circleR * 1.25) / 5
  const glyphTop = center - (7 * unit) / 2
  const glyphLeft = center - (5 * unit) / 2

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4
      let color = null
      if (insideRoundedRect(x + 0.5, y + 0.5, size, radius)) {
        color = BG
        if ((x + 0.5 - center) ** 2 + (y + 0.5 - center) ** 2 <= circleR ** 2) {
          color = ACCENT
          const gx = Math.floor((x + 0.5 - glyphLeft) / unit)
          const gy = Math.floor((y + 0.5 - glyphTop) / unit)
          if (gx >= 0 && gx < 5 && gy >= 0 && gy < 7 && GLYPH[gy][gx] === '1') color = FG
        }
      }
      if (color) {
        pixels[i] = color[0]
        pixels[i + 1] = color[1]
        pixels[i + 2] = color[2]
        pixels[i + 3] = 255
      }
    }
  }
  return encodePng(size, pixels)
}

mkdirSync(OUT, { recursive: true })
const files = [
  ['icon-192.png', drawIcon(192)],
  ['icon-512.png', drawIcon(512)],
  ['maskable-512.png', drawIcon(512, { maskable: true })],
  ['apple-touch-icon.png', drawIcon(180)],
  [resolve(ROOT, 'public/favicon.png'), drawIcon(64)],
]
for (const [name, buffer] of files) {
  const path = name.startsWith(ROOT) ? name : resolve(OUT, name)
  writeFileSync(path, buffer)
  console.log(`icono generado: ${path.replace(ROOT + '\\', '')}`)
}
