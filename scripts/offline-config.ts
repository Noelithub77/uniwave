// Drops the Workers AI binding from the built worker config so the app runs with no Cloudflare login
// (Docker). /api/transcribe then answers 503 and the client keeps the browser's own speech recognition.
import { readFileSync, writeFileSync } from 'node:fs'

const file = process.argv[2] ?? 'dist/server/wrangler.json'
const config: unknown = JSON.parse(readFileSync(file, 'utf8'))
if (!config || typeof config !== 'object') throw new Error(`${file} is not a wrangler config`)
const rest = Object.fromEntries(Object.entries(config).filter(([key]) => key !== 'ai'))
writeFileSync(file, JSON.stringify(rest, null, 2))
console.log(`${file}: Workers AI binding removed`)
