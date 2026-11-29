import { detectMasks } from '../core/signal'
import { splitWords } from '../core/tokens'
import type { Mask, Word } from '../core/types'

/**
 * Live push to talk. Browser speech recognition gives words while you are still talking, so the
 * story can react the moment the needed details are heard. On release the recording goes to lite
 * Whisper for a timed transcript, and its audio is checked for overlap and clipping. If the server
 * is busy, offline or over its limit, the browser's words stand. Without either, the user types.
 */

interface Recognizer {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: SpeechRecognitionEvent) => void) | null
  onerror: ((e: Event) => void) | null
  start(): void
  stop(): void
  abort(): void
}

declare global {
  interface Window {
    SpeechRecognition?: new () => Recognizer
    webkitSpeechRecognition?: new () => Recognizer
  }
}

export interface Heard {
  text: string
  words: Word[]
  masks: Mask[]
  final: boolean
  engine: Engine
}

export type Engine = 'browser' | 'whisper'

const MAX_SECONDS = 10

export function micSupport() {
  if (typeof window === 'undefined') return { speech: false, record: false }
  return {
    speech: Boolean(window.SpeechRecognition ?? window.webkitSpeechRecognition),
    record: typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia),
  }
}

export class Mic {
  private stream: MediaStream | null = null
  private recorder: MediaRecorder | null = null
  private recognizer: Recognizer | null = null
  private chunks: Blob[] = []
  private browserText = ''
  private timer = 0
  private onHeard: (h: Heard) => void = () => {}

  constructor(private ctx: AudioContext) {}

  /** Starts listening. The stream is kept after the first grant, so later presses start instantly. */
  async start(onHeard: (h: Heard) => void): Promise<void> {
    this.cancel()
    this.onHeard = onHeard
    this.browserText = ''
    this.chunks = []
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (Ctor) {
      const r = new Ctor()
      r.lang = 'en-IN'
      r.continuous = true
      r.interimResults = true
      r.onresult = (e) => {
        let text = ''
        for (const result of e.results) text += result[0].transcript
        this.browserText = text.trim()
        this.onHeard({ text: this.browserText, words: splitWords(this.browserText), masks: [], final: false, engine: 'browser' })
      }
      r.onerror = () => {}
      r.start()
      this.recognizer = r
    }
    if (micSupport().record) {
      this.stream ??= await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      const rec = new MediaRecorder(this.stream)
      rec.ondataavailable = (e) => e.data.size && this.chunks.push(e.data)
      rec.start()
      this.recorder = rec
    }
    this.timer = window.setTimeout(() => this.stop(), MAX_SECONDS * 1000)
  }

  /** Stops listening; the final, confirmed result arrives through the same callback. */
  stop() {
    window.clearTimeout(this.timer)
    this.recognizer?.stop()
    this.recognizer = null
    const rec = this.recorder
    this.recorder = null
    const onHeard = this.onHeard
    const fallback = (): Heard => ({ text: this.browserText, words: splitWords(this.browserText), masks: [], final: true, engine: 'browser' })
    if (!rec) return onHeard(fallback())
    rec.onstop = async () => {
      const blob = new Blob(this.chunks, { type: rec.mimeType })
      const [heard, masks] = await Promise.all([whisper(blob), masksOf(this.ctx, blob)])
      onHeard(heard && heard.words.length ? { ...heard, masks, final: true, engine: 'whisper' } : fallback())
    }
    rec.stop()
  }

  /** Drops whatever is in flight without reporting it. */
  cancel() {
    window.clearTimeout(this.timer)
    this.recognizer?.abort()
    this.recognizer = null
    if (this.recorder) {
      this.recorder.onstop = null
      this.recorder.stop()
      this.recorder = null
    }
  }
}

async function whisper(blob: Blob): Promise<{ text: string; words: Word[] } | null> {
  if (!blob.size) return null
  try {
    const res = await fetch('/api/transcribe', { method: 'POST', body: blob, headers: { 'content-type': blob.type }, signal: AbortSignal.timeout(6000) })
    if (!res.ok) return null
    const body: unknown = await res.json()
    if (!body || typeof body !== 'object' || !('text' in body) || typeof body.text !== 'string' || !('words' in body) || !Array.isArray(body.words)) return null
    const words = body.words.filter(isWord)
    return { text: body.text, words }
  } catch {
    return null
  }
}

function isWord(x: unknown): x is Word {
  return !!x && typeof x === 'object' && 'text' in x && typeof x.text === 'string'
}

/** Resamples the recording to 16 kHz and measures overlap and clipping, as the story clips were. */
async function masksOf(ctx: AudioContext, blob: Blob): Promise<Mask[]> {
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer())
    const off = new OfflineAudioContext(1, Math.ceil(decoded.duration * 16000), 16000)
    const src = new AudioBufferSourceNode(off, { buffer: decoded })
    src.connect(off.destination)
    src.start()
    const out = await off.startRendering()
    return detectMasks(out.getChannelData(0), 16000)
  } catch {
    return []
  }
}
