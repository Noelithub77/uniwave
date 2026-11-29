import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

interface CfLogin {
  token: string
  expires: number
}

function readLogin(): CfLogin | null {
  const candidates = [
    process.env.APPDATA && join(process.env.APPDATA, 'xdg.config', 'cloudflare', 'config', 'default.json'),
    join(homedir(), '.config', 'cloudflare', 'config', 'default.json'),
  ].filter((p): p is string => Boolean(p))
  for (const p of candidates) {
    if (!existsSync(p)) continue
    const parsed: unknown = JSON.parse(readFileSync(p, 'utf8'))
    if (!parsed || typeof parsed !== 'object' || !('oauth_token' in parsed) || typeof parsed.oauth_token !== 'string') continue
    const expires = 'expiration_time' in parsed && typeof parsed.expiration_time === 'string' ? Date.parse(parsed.expiration_time) : Infinity
    return { token: parsed.oauth_token, expires }
  }
  return null
}

/**
 * CLOUDFLARE_API_TOKEN, else the cf CLI's stored login token, so wrangler and scripts need no second
 * login. That OAuth token lasts an hour and only the cf CLI refreshes it, so refresh it when it is close.
 */
export function cfToken(): string {
  if (process.env.CLOUDFLARE_API_TOKEN) return process.env.CLOUDFLARE_API_TOKEN
  let login = readLogin()
  if (login && login.expires - Date.now() < 5 * 60_000) {
    execFileSync('cf', ['auth', 'whoami'], { stdio: 'ignore', shell: process.platform === 'win32' })
    login = readLogin()
  }
  if (!login) throw new Error('No Cloudflare token: set CLOUDFLARE_API_TOKEN or run `cf auth login`.')
  return login.token
}
