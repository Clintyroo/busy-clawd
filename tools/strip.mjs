import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
const crcT = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const chunk = (k, d) => { const b = Buffer.concat([Buffer.from(k), d]); const o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o }
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
export function strip(file, at, moments, { size = 3, across = 8, back = ['#1f1e1d', '#2a2927'], wide = 78, high = 48 } = {}) {
  const down = Math.ceil(moments.length / across), W = across * wide * size, H = down * high * size
  const px = Buffer.alloc((W * 3 + 1) * H)
  const fill = (x0, y0, x1, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) c.forEach((v, i) => (px[y * (W * 3 + 1) + 1 + x * 3 + i] = v)) }
  moments.forEach((t, n) => {
    const ox = (n % across) * wide * size, oy = Math.floor(n / across) * high * size
    fill(ox, oy, ox + wide * size, oy + high * size, rgb(typeof back === 'function' ? back(n) : back[(n + Math.floor(n / across)) % 2]))
    for (const [x, y, w, h, c] of at(t)) fill(ox + Math.max(0, Math.round(x * size)), oy + Math.max(0, Math.round(y * size)), ox + Math.min(wide * size, Math.round((x + w) * size)), oy + Math.min(high * size, Math.round((y + h) * size)), rgb(c))
  })
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(px)), chunk('IEND', Buffer.alloc(0))]))
}
