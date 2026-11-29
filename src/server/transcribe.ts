import { env } from 'cloudflare:workers'
import type { Word } from '../core/types'

/** About ten seconds of compressed speech: a readback, never a monologue. Keeps each call cheap. */
export const MAX_AUDIO_BYTES = 400_000

export interface Transcript {
  text: string
  words: Word[]
}

/** Lite Whisper on Workers AI. The model only hears the audio; it is never told what was expected. */
export async function transcribe(audio: Uint8Array): Promise<Transcript> {
  const out = await env.AI.run('@cf/openai/whisper', { audio: [...audio] })
  const words = (out.words ?? []).flatMap((w) =>
    w.word ? [{ text: w.word.trim(), start: w.start, end: w.end }] : [],
  )
  return { text: out.text.trim(), words }
}

/** Per-visitor cap so a busy demo can't drain the daily Workers AI allowance. */
export async function allowed(request: Request): Promise<boolean> {
  const key = request.headers.get('cf-connecting-ip') ?? 'local'
  const { success } = await env.STT_LIMIT.limit({ key })
  return success
}
