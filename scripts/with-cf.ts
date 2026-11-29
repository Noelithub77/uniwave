/** Runs a command (vite dev, wrangler deploy) with the Cloudflare token resolved by `cfToken`. */
import { spawnSync } from 'node:child_process'
import { cfToken } from './cf-auth.ts'

const [cmd, ...args] = process.argv.slice(2)
if (!cmd) throw new Error('Usage: node scripts/with-cf.ts <command> [...args]')
const { status } = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, CLOUDFLARE_API_TOKEN: cfToken() } })
process.exit(status ?? 1)
