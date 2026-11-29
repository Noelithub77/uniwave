/**
 * Builds the story's radio clips: Workers AI TTS (Aura-2) for each line, a mixed stepped-on take
 * where a second aircraft keys over the named words, then Whisper transcripts and signal masks
 * measured from the finished audio. Run with `pnpm voices`; needs ffmpeg on PATH.
 *
 * Auth: CLOUDFLARE_API_TOKEN, else the cf CLI's stored login token. `cf ai run` can't be used
 * because it returns `{}` for binary model output.
 */
import Cloudflare from 'cloudflare'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { detectMasks } from '../src/core/signal.ts'
import type { Mask, Word } from '../src/core/types.ts'
import { LINES, lineById, type Line } from '../src/scenes/lines.ts'

const ROOT = join(import.meta.dirname, '..')
const CACHE = join(ROOT, '.voices-cache')
const OUT = join(ROOT, 'public', 'voices')
const DATA = join(ROOT, 'src', 'scenes', 'clips.generated.json')
const SR = 16000
const TONE_HZ = 1150
/** Same light model the hosted app uses, so the story shows what live transcription really produces. */
const STT_MODEL = '@cf/openai/whisper'

function token(): string {
  if (process.env.CLOUDFLARE_API_TOKEN) return process.env.CLOUDFLARE_API_TOKEN
  const candidates = [
    process.env.APPDATA && join(process.env.APPDATA, 'xdg.config', 'cloudflare', 'config', 'default.json'),
    join(homedir(), '.config', 'cloudflare', 'config', 'default.json'),
  ].filter((p): p is string => Boolean(p))
  for (const p of candidates) {
    if (!existsSync(p)) continue
    const parsed: unknown = JSON.parse(readFileSync(p, 'utf8'))
    if (parsed && typeof parsed === 'object' && 'oauth_token' in parsed && typeof parsed.oauth_token === 'string') return parsed.oauth_token
  }
  throw new Error('No Cloudflare token: set CLOUDFLARE_API_TOKEN or run `cf auth login`.')
}

const client = new Cloudflare({ apiToken: token() })

/** `client.ai.run` (SDK 7.3.0) URL-encodes the slashes in model names and gets a 400, so post the path directly. */
const run = (account: string, model: string, body: Record<string, unknown>) =>
  client.post(`/accounts/${account}/ai/run/${model}`, { body }).asResponse()

async function accountId(): Promise<string> {
  if (process.env.CLOUDFLARE_ACCOUNT_ID) return process.env.CLOUDFLARE_ACCOUNT_ID
  for await (const acc of client.accounts.list()) return acc.id
  throw new Error('No Cloudflare account found for this token.')
}

async function tts(account: string, line: Line): Promise<Buffer> {
  const key = createHash('sha1').update(`aura-2-en|${line.voice}|${line.text}`).digest('hex').slice(0, 16)
  const file = join(CACHE, `${key}.mp3`)
  if (existsSync(file)) return readFileSync(file)
  const res = await run(account, '@cf/deepgram/aura-2-en', { text: line.text, speaker: line.voice, encoding: 'mp3' })
  if (!res.ok || !res.headers.get('content-type')?.startsWith('audio/')) throw new Error(`TTS failed for ${line.id}: ${res.status} ${await res.text()}`)
  const buf = Buffer.from(await res.arrayBuffer())
  writeFileSync(file, buf)
  return buf
}

interface WhisperWord {
  word: string
  start: number
  end: number
}

function isWhisperWord(x: unknown): x is WhisperWord {
  return !!x && typeof x === 'object' && 'word' in x && 'start' in x && 'end' in x && typeof x.word === 'string'
}

async function transcribe(account: string, audio: Buffer): Promise<{ text: string; words: Word[] }> {
  const res = await run(account, STT_MODEL, { audio: [...audio] })
  const body: unknown = await res.json()
  const result = body && typeof body === 'object' && 'result' in body ? body.result : null
  if (!res.ok || !result || typeof result !== 'object') throw new Error(`Whisper failed: ${res.status} ${JSON.stringify(body)}`)
  const text = 'text' in result && typeof result.text === 'string' ? result.text.trim() : ''
  const raw: unknown[] =
    'words' in result && Array.isArray(result.words)
      ? result.words
      : 'segments' in result && Array.isArray(result.segments)
        ? result.segments.flatMap((s: unknown) => (s && typeof s === 'object' && 'words' in s && Array.isArray(s.words) ? s.words : []))
        : []
  const words = raw.filter(isWhisperWord).map((w) => ({ text: w.word.trim(), start: round(w.start), end: round(w.end) }))
  return { text, words }
}

const round = (n: number) => Math.round(n * 100) / 100

function decode(file: string): Float32Array {
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 })
  return new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength / 4)
}

function mixStepOn(main: string, other: string, start: number, length: number, out: string) {
  const ms = Math.round(start * 1000)
  execFileSync('ffmpeg', [
    '-v', 'error', '-y', '-i', main, '-i', other,
    '-f', 'lavfi', '-i', `sine=frequency=${TONE_HZ}:sample_rate=24000:duration=${length.toFixed(2)}`,
    '-filter_complex',
    `[1:a]atrim=0:${(length + 0.25).toFixed(2)},afade=t=out:st=${length.toFixed(2)}:d=0.25,adelay=${ms}|${ms},volume=0.85[o];` +
      `[2:a]volume=0.7,afade=t=in:d=0.03,adelay=${ms}|${ms}[t];` +
      `[0:a][o][t]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95[m]`,
    '-map', '[m]', '-ac', '1', '-b:a', '64k', out,
  ])
}

interface Clip {
  station: string
  speaker: Line['speaker']
  text: string
  duration: number
  transcript: string
  words: Word[]
  masks: Mask[]
}

async function main() {
  mkdirSync(CACHE, { recursive: true })
  mkdirSync(OUT, { recursive: true })
  const account = await accountId()
  const only = process.argv.slice(2)
  const existing: Record<string, Clip> = existsSync(DATA) ? JSON.parse(readFileSync(DATA, 'utf8')) : {}
  const clips: Record<string, Clip> = { ...existing }

  for (const line of LINES) {
    if (only.length && !only.includes(line.id)) continue
    const dest = join(OUT, `${line.id}.mp3`)
    writeFileSync(dest, await tts(account, line))
    if (line.stepOn) {
      const clean = await transcribe(account, readFileSync(dest))
      const [a, b] = line.stepOn.words
      const from = clean.words[a]?.start
      const to = clean.words[b]?.end
      if (from === undefined || to === undefined) throw new Error(`No timings for words ${a}-${b} in ${line.id}: ${JSON.stringify(clean.words)}`)
      const otherFile = join(OUT, `${line.stepOn.line}.mp3`)
      writeFileSync(otherFile, await tts(account, lineById(line.stepOn.line)))
      const tmp = join(CACHE, `${line.id}.clean.mp3`)
      writeFileSync(tmp, readFileSync(dest))
      mixStepOn(tmp, otherFile, Math.max(0, from - 0.05), to - from + 0.1, dest)
    }
    const audio = readFileSync(dest)
    const samples = decode(dest)
    const masks = detectMasks(samples, SR).map((m) => ({ ...m, start: round(m.start), end: round(m.end) }))
    const heard = await transcribe(account, audio)
    clips[line.id] = {
      station: line.station,
      speaker: line.speaker,
      text: line.text,
      duration: round(samples.length / SR),
      transcript: heard.text,
      words: heard.words,
      masks,
    }
    console.log(`${line.id.padEnd(16)} ${clips[line.id].duration.toFixed(2)}s  masks:${masks.length}  "${heard.text}"`)
  }
  writeFileSync(DATA, JSON.stringify(clips, null, 1) + '\n')
}

await main()
