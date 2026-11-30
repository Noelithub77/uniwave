import { Radio } from '../audio/radio'
import { checkReadback, type Hearback } from '../core/compare'
import { parseClearance } from '../core/parse'
import type { ElementKind, Mask, Word } from '../core/types'
import { clip, clipUrl, type ClipId } from '../scenes/clips'
import { ON_FREQUENCY } from '../scenes/lines'
import { Mic, type Engine, type Heard } from '../speech/mic'
import { CAPTIONS, captionTimes, type CaptionId } from './captions'

export type Light = 'day' | 'golden' | 'night'
export type Field = 'runway' | 'hudson' | 'sydney' | 'azores'
export type PlaneState = 'hold' | 'creep' | 'brake' | 'lineup'
export type TrafficState = 'none' | 'final' | 'landed'
export type Role = 'tower' | 'pilot'

export interface Transmission {
  key: number
  role: Role
  station: string
  words: Word[]
  masks: Mask[]
  /** Audio clock time the first word starts; words reveal in step. Null shows every word at once. */
  startedAt: number | null
  /** The user's own transmission while the mic is still open. */
  live?: boolean
}

export interface Check {
  key: number
  result: Hearback
  /** The transmissions compared, so a balloon only marks its own words. */
  towerKey?: number
  pilotKey?: number
  at: number
  /** When a contradiction was put right; stops the divergence timer. */
  resolvedAt?: number
}

export interface Cue {
  key: number
  line: string
  station: string
  /** When the scripted line plays by itself. Null while the user holds the mic. */
  deadline: number | null
  /** What the last attempt left out. */
  missing: string[]
}

/** What the story is telling the viewer right now. */
export interface Caption {
  key: number
  text: string
  /** Story clock time it started writing in. */
  at: number
}

export interface StageState {
  scene: number
  started: boolean
  paused: boolean
  muted: boolean
  /** Background music on or off, apart from the radio. */
  music: boolean
  light: Light
  field: Field
  plane: PlaneState
  traffic: TrafficState
  speaking: Role | null
  tower: Transmission | null
  pilot: Transmission | null
  check: Check | null
  cue: Cue | null
  caption: Caption | null
  sandbox: boolean
  /** Which role the user is speaking as right now, if any. */
  talking: Role | null
  /** Sandbox only: when the example plays by itself unless the user starts first. */
  autoAt: number | null
  engine: Engine | null
  /** Sound is allowed. Browsers hold it back until the first tap or key press. */
  audible: boolean
  /** The story has finished. */
  ended: boolean
}

export interface NeedItem {
  kind: ElementKind | 'phrase'
  value: string
  label: string
}

export interface Scene {
  id: string
  title: string
  light: Light
  field?: Field
  clips: ClipId[]
  run(d: Director, signal: AbortSignal): Promise<void>
}

const MUSIC_URL = '/audio/music.mp3'
const WHOOSHES = ['/audio/whoosh-1.mp3', '/audio/whoosh-2.mp3', '/audio/whoosh-3.mp3']

/** Seconds an interactive beat waits for the user before it plays by itself. */
export const COOLDOWN = 5

const BLANK: Omit<StageState, 'scene' | 'started' | 'paused' | 'muted' | 'music' | 'light' | 'engine' | 'audible' | 'caption'> = {
  field: 'runway',
  plane: 'hold',
  traffic: 'none',
  speaking: null,
  tower: null,
  pilot: null,
  check: null,
  cue: null,
  sandbox: false,
  talking: null,
  autoAt: null,
  ended: false,
}

const seconds = () => performance.now() / 1000

class Aborted extends Error {}

export class Director {
  private state: StageState
  private listeners = new Set<() => void>()
  private radio: Radio | null = null
  private mic: Mic | null = null
  private run: AbortController | null = null
  private turn: { need: NeedItem[]; station: string; accept: (w: Word[]) => void; auto: () => void } | null = null
  private keys = 0
  private touched = false
  /** The story clock: wall time since start, minus time spent paused. */
  private origin: number | null = null
  private pausedAt: number | null = null
  private pausedFor = 0

  constructor(readonly scenes: Scene[]) {
    this.state = { ...BLANK, scene: 0, started: false, paused: false, muted: false, music: true, light: scenes[0].light, engine: null, audible: false, caption: null }
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l)
    return () => this.listeners.delete(l)
  }

  get = () => this.state

  set(patch: Partial<StageState>) {
    this.state = { ...this.state, ...patch }
    for (const l of this.listeners) l()
  }

  now(): number {
    if (this.origin === null) return 0
    return (this.pausedAt ?? seconds()) - this.origin - this.pausedFor
  }

  /** Speech energy for the waves and mouths. While the browser holds sound back, a gentle stand-in. */
  energy(): number {
    if (this.radio?.running) return this.radio.energy()
    if (!this.state.speaking) return 0
    const t = this.now()
    return 0.25 + 0.35 * Math.abs(Math.sin(t * 11) * Math.sin(t * 3.7))
  }

  /** Starts from the start screen's click, so sound and music begin with it. */
  start(scene = 0) {
    if (!this.radio) {
      const radio = new Radio()
      radio.onState(() => this.set({ audible: radio.running }))
      this.radio = radio
      this.mic = new Mic(radio.ctx)
    }
    this.origin ??= seconds()
    this.set({ started: true })
    this.unlock()
    this.radio?.startMusic(MUSIC_URL)
    for (const url of WHOOSHES) void this.radio?.load(url)
    this.goto(scene)
  }

  /** Call from any tap or key press: browsers only allow sound after one. */
  unlock() {
    if (this.radio && !this.state.paused && !this.radio.running) void this.radio.resume().catch(() => {})
  }

  goto(index: number) {
    const scene = this.scenes[index]
    if (!scene) return
    this.run?.abort()
    this.radio?.stop()
    this.mic?.cancel()
    this.turn = null
    this.touched = false
    if (this.radio?.running && this.state.scene !== index) void this.radio.effect(WHOOSHES[index % WHOOSHES.length]).catch(() => {})
    const run = new AbortController()
    this.run = run
    if (this.state.paused) void this.togglePause()
    this.set({ ...BLANK, scene: index, light: scene.light, field: scene.field ?? 'runway' })
    const next = this.scenes[index + 1]
    for (const id of [...scene.clips, ...(next?.clips ?? [])]) void this.radio?.load(clipUrl(id))
    scene
      .run(this, run.signal)
      .then(() => {
        if (!run.signal.aborted && index + 1 < this.scenes.length) this.goto(index + 1)
      })
      .catch((e: unknown) => {
        if (!(e instanceof Aborted)) throw e
      })
  }

  async togglePause() {
    if (!this.radio) return
    const paused = !this.state.paused
    if (paused) this.pausedAt = seconds()
    else if (this.pausedAt !== null) {
      this.pausedFor += seconds() - this.pausedAt
      this.pausedAt = null
    }
    this.set({ paused })
    await (paused ? this.radio.pause() : this.radio.resume()).catch(() => {})
  }

  toggleMute() {
    const muted = !this.state.muted
    this.radio?.setMuted(muted)
    this.set({ muted })
  }

  toggleMusic() {
    const music = !this.state.music
    this.radio?.setMusic(music)
    this.set({ music })
  }

  // Scene helpers. Each throws `Aborted` once its scene has been left.

  private guard(signal: AbortSignal) {
    if (signal.aborted) throw new Aborted()
  }

  /** Waits on the story clock, so pausing holds the story too. */
  wait(seconds: number, signal: AbortSignal): Promise<void> {
    const end = this.now() + seconds
    return new Promise((resolve, reject) => {
      const tick = () => {
        if (signal.aborted) return reject(new Aborted())
        if (this.now() >= end) return resolve()
        requestAnimationFrame(tick)
      }
      tick()
    })
  }

  async say(id: ClipId, signal: AbortSignal): Promise<Word[]> {
    this.guard(signal)
    const c = clip(id)
    const role: Role = c.speaker === 'tower' ? 'tower' : 'pilot'
    const t: Transmission = { key: ++this.keys, role, station: c.station, words: c.words, masks: c.masks, startedAt: null }
    const show = () => this.set({ [role]: { ...t, startedAt: this.now() + 0.04 }, speaking: role })
    if (this.radio?.running) await this.radio.play(clipUrl(id), show)
    else {
      show()
      await this.wait(c.duration + 0.2, signal)
    }
    this.guard(signal)
    this.set({ speaking: null })
    return c.words
  }

  check(controller: Word[], pilot: ClipId, station: string): Check {
    const p = clip(pilot)
    const check: Check = {
      key: ++this.keys,
      result: checkReadback(controller, p.words, p.masks, { callsigns: ON_FREQUENCY[station] }),
      at: this.now(),
      towerKey: this.state.tower?.key,
      pilotKey: this.state.pilot?.key,
    }
    this.set({ check })
    return check
  }

  resolve() {
    const c = this.state.check
    if (c && c.resolvedAt === undefined) this.set({ check: { ...c, resolvedAt: this.now() } })
  }

  /** Writes a caption in and waits until it has been read. It stays until the next one. */
  async tell(id: CaptionId, signal: AbortSignal) {
    this.show(id)
    await this.wait(captionTimes(CAPTIONS[id]).done, signal)
  }

  /** Writes a caption in without waiting, for one that rides over the action. */
  show(id: CaptionId) {
    this.set({ caption: { key: ++this.keys, text: CAPTIONS[id], at: this.now() } })
  }

  /**
   * An interactive beat: the user speaks the line as the controller. The beat moves on the moment
   * the needed details are heard, even mid-sentence. Left alone for the cooldown, the line plays.
   */
  speak(id: ClipId, need: NeedItem[], signal: AbortSignal): Promise<Word[]> {
    this.guard(signal)
    const c = clip(id)
    const cue: Cue = { key: ++this.keys, line: c.text, station: c.station, deadline: this.now() + COOLDOWN, missing: [] }
    this.set({ cue })
    return new Promise((resolve, reject) => {
      let done = false
      const finish = (words: Word[]) => {
        if (done) return
        done = true
        this.turn = null
        this.set({ cue: null })
        resolve(words)
      }
      const auto = () => {
        if (done) return
        this.turn = null
        this.set({ cue: null })
        this.say(id, signal).then(finish, reject)
      }
      this.turn = { need, station: c.station, accept: finish, auto }
      const tick = () => {
        if (done) return
        if (signal.aborted) return reject(new Aborted())
        const deadline = this.state.cue?.deadline
        if (deadline != null && this.now() >= deadline) return auto()
        requestAnimationFrame(tick)
      }
      tick()
    })
  }

  /** Resolves true as soon as the user acts, false once the cooldown passes untouched. */
  idle(signal: AbortSignal): Promise<boolean> {
    this.set({ autoAt: this.now() + COOLDOWN })
    return new Promise((resolve, reject) => {
      const tick = () => {
        if (signal.aborted) return reject(new Aborted())
        if (this.touched || this.now() >= (this.state.autoAt ?? 0)) {
          this.set({ autoAt: null })
          return resolve(this.touched)
        }
        requestAnimationFrame(tick)
      }
      tick()
    })
  }

  /** Plays the scripted line now instead of speaking it. */
  sendWithoutMic() {
    this.turn?.auto()
  }

  /** Push to talk, pressed or released, as the controller or (in the sandbox) the pilot. */
  async talk(down: boolean, role: Role = 'tower') {
    if (!this.radio || !this.mic) return
    this.touched = true
    this.unlock()
    this.radio.key(down)
    if (!down) {
      if (this.state.talking) this.mic.stop()
      this.set({ talking: null })
      return
    }
    const station = this.turn?.station ?? (role === 'tower' ? 'Controller' : 'Pilot')
    const key = ++this.keys
    this.set({
      talking: role,
      cue: this.state.cue && { ...this.state.cue, deadline: null, missing: [] },
      [role]: { key, role, station, words: [], masks: [], startedAt: null, live: true },
      ...(this.state.sandbox && role === 'tower' ? { pilot: null, check: null } : {}),
    })
    try {
      await this.mic.start((h) => this.hear(h, role, key))
    } catch {
      this.set({ talking: null, [role]: null })
    }
  }

  private hear(h: Heard, role: Role, key: number) {
    const t = this.state[role]
    if (!t || t.key !== key) return
    this.set({ [role]: { ...t, words: h.words, masks: h.masks, live: !h.final }, engine: h.engine })
    if (this.state.sandbox) {
      if (h.final) this.sandboxCheck()
      return
    }
    const turn = this.turn
    if (!turn) return
    const missing = missingOf(h, turn.need, turn.station)
    if (!missing.length) {
      if (!h.final) this.mic?.stop()
      this.set({ talking: null })
      turn.accept(h.words)
      return
    }
    if (h.final && this.state.cue) this.set({ cue: { ...this.state.cue, missing, deadline: this.now() + COOLDOWN } })
  }

  /** The sandbox: whatever the user says or types, as either side. */
  typed(role: Role, text: string, byUser = true) {
    if (byUser) this.touched = true
    const t: Transmission = { key: ++this.keys, role, station: role === 'tower' ? 'Controller' : 'Pilot', words: parseClearance(text).words, masks: [], startedAt: null }
    this.set({ [role]: t, ...(role === 'tower' ? { pilot: null, check: null } : {}) })
    this.sandboxCheck()
  }

  private sandboxCheck() {
    const { tower, pilot } = this.state
    if (!tower || !pilot || tower.live || pilot.live) return
    this.set({ check: { key: ++this.keys, result: checkReadback(tower.words, pilot.words, pilot.masks), at: this.now(), towerKey: tower.key, pilotKey: pilot.key } })
  }

  clearSandbox() {
    this.set({ tower: null, pilot: null, check: null })
  }
}

function missingOf(h: Heard, need: NeedItem[], station: string): string[] {
  const parsed = parseClearance(h.words, { callsigns: ON_FREQUENCY[station] })
  const plain = h.text.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ')
  return need
    .filter((n) => (n.kind === 'phrase' ? !plain.includes(n.value) : !parsed.elements.some((e) => e.kind === n.kind && e.value === n.value)))
    .map((n) => n.label)
}
