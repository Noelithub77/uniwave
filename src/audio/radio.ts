/**
 * A VHF radio in Web Audio. Clips play through a narrow voice band with a little saturation, keyed
 * by a push-to-talk click and released with a squelch tail over a faint hiss bed. Browsers keep the
 * context suspended until the first tap or key press, so the story runs silently until then.
 */
export class Radio {
  readonly ctx: AudioContext
  private master: GainNode
  private voice: AudioNode
  private analyser: AnalyserNode
  private noise: AudioBuffer
  private buffers = new Map<string, Promise<AudioBuffer>>()
  private current: { src: AudioBufferSourceNode; done: () => void } | null = null
  private level = new Float32Array(512)
  private music: GainNode
  private track: HTMLAudioElement | null = null
  private musicOn = true

  constructor() {
    this.ctx = new AudioContext({ latencyHint: 'interactive' })
    this.master = this.ctx.createGain()
    this.master.connect(this.ctx.destination)
    this.analyser = this.ctx.createAnalyser()
    this.analyser.fftSize = 512
    this.analyser.connect(this.master)

    const hp = new BiquadFilterNode(this.ctx, { type: 'highpass', frequency: 320, Q: 0.7 })
    const lp = new BiquadFilterNode(this.ctx, { type: 'lowpass', frequency: 3000, Q: 0.7 })
    const presence = new BiquadFilterNode(this.ctx, { type: 'peaking', frequency: 1800, gain: 4, Q: 1 })
    const drive = new WaveShaperNode(this.ctx, { curve: softClip(1.8) })
    hp.connect(lp).connect(presence).connect(drive).connect(this.analyser)
    this.voice = hp
    this.music = new GainNode(this.ctx, { gain: 0 })
    this.music.connect(this.master)

    this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate)
    const ch = this.noise.getChannelData(0)
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1
  }

  get running(): boolean {
    return this.ctx.state === 'running'
  }

  onState(listener: () => void) {
    this.ctx.addEventListener('statechange', listener)
  }

  /** Fetches and decodes ahead of time, so a line starts the instant its beat arrives. */
  load(url: string): Promise<AudioBuffer> {
    let p = this.buffers.get(url)
    if (!p) {
      p = fetch(url)
        .then((r) => r.arrayBuffer())
        .then((b) => this.ctx.decodeAudioData(b))
      this.buffers.set(url, p)
    }
    return p
  }

  /** Plays one transmission. Resolves when the squelch closes, or at once if stopped. */
  async play(url: string, onStart?: () => void): Promise<void> {
    const buffer = await this.load(url)
    this.stop()
    const t = this.ctx.currentTime + 0.03
    this.click(t, 0.18)
    const hiss = this.bed(t, t + buffer.duration + 0.05)
    const src = new AudioBufferSourceNode(this.ctx, { buffer })
    src.connect(this.voice)
    src.start(t + 0.04)
    this.duck(true)
    onStart?.()
    return new Promise((resolve) => {
      const done = () => {
        hiss.stop()
        this.duck(false)
        if (this.current?.src === src) this.current = null
        resolve()
      }
      this.current = { src, done }
      src.onended = () => {
        this.squelch(this.ctx.currentTime)
        done()
      }
    })
  }

  stop() {
    const c = this.current
    if (!c) return
    this.current = null
    c.src.onended = null
    c.src.stop()
    c.done()
  }

  /** Short click for the user's own push to talk. */
  key(down: boolean) {
    this.click(this.ctx.currentTime, down ? 0.12 : 0.08)
  }

  /** Speech energy right now, 0 to 1, for the waves. */
  energy(): number {
    this.analyser.getFloatTimeDomainData(this.level)
    let sum = 0
    for (const v of this.level) sum += v * v
    return Math.min(1, Math.sqrt(sum / this.level.length) * 4)
  }

  setMuted(muted: boolean) {
    this.master.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.02)
  }

  /**
   * The film's track as a quiet bed, streamed through a media element so it starts before the
   * whole file arrives. It dips while a radio voice speaks.
   */
  startMusic(url: string) {
    if (this.track) return
    const track = new Audio(url)
    track.loop = true
    this.ctx.createMediaElementSource(track).connect(this.music)
    this.track = track
    this.music.gain.setTargetAtTime(MUSIC, this.ctx.currentTime, 0.8)
    if (this.musicOn) void track.play().catch(() => {})
  }

  setMusic(on: boolean) {
    this.musicOn = on
    if (!this.track) return
    if (on && this.running) void this.track.play().catch(() => {})
    else if (!on) this.track.pause()
  }

  /** A one-shot sound effect, outside the radio's voice band. */
  async effect(url: string, gain = 0.35) {
    const buffer = await this.load(url)
    const src = new AudioBufferSourceNode(this.ctx, { buffer })
    src.connect(new GainNode(this.ctx, { gain })).connect(this.master)
    src.start()
  }

  pause() {
    this.track?.pause()
    return this.ctx.suspend()
  }

  async resume() {
    await this.ctx.resume()
    if (this.musicOn) void this.track?.play().catch(() => {})
  }

  private duck(on: boolean) {
    this.music.gain.setTargetAtTime(this.track ? (on ? MUSIC * 0.3 : MUSIC) : 0, this.ctx.currentTime, 0.12)
  }

  private click(t: number, gain: number) {
    const src = new AudioBufferSourceNode(this.ctx, { buffer: this.noise })
    const g = new GainNode(this.ctx, { gain: 0 })
    const bp = new BiquadFilterNode(this.ctx, { type: 'bandpass', frequency: 2400, Q: 1.2 })
    src.connect(bp).connect(g).connect(this.master)
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025)
    src.start(t, Math.random() * 0.5, 0.04)
  }

  private bed(from: number, to: number): AudioBufferSourceNode {
    const src = new AudioBufferSourceNode(this.ctx, { buffer: this.noise, loop: true })
    const g = new GainNode(this.ctx, { gain: 0 })
    const bp = new BiquadFilterNode(this.ctx, { type: 'bandpass', frequency: 2200, Q: 0.6 })
    src.connect(bp).connect(g).connect(this.master)
    g.gain.setTargetAtTime(0.012, from, 0.01)
    g.gain.setTargetAtTime(0, to, 0.02)
    src.start(from)
    src.stop(to + 0.2)
    return src
  }

  private squelch(t: number) {
    const src = new AudioBufferSourceNode(this.ctx, { buffer: this.noise })
    const g = new GainNode(this.ctx, { gain: 0 })
    const bp = new BiquadFilterNode(this.ctx, { type: 'bandpass', frequency: 1800, Q: 0.5 })
    src.connect(bp).connect(g).connect(this.master)
    g.gain.setValueAtTime(0.06, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
    src.start(t, Math.random() * 0.5, 0.2)
  }
}

/** Music level under the story; a voice pulls it down to under a third. */
const MUSIC = 0.22

function softClip(k: number): Float32Array<ArrayBuffer> {
  const n = 1024
  const curve = new Float32Array(new ArrayBuffer(n * 4))
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1
    curve[i] = Math.tanh(k * x) / Math.tanh(k)
  }
  return curve
}
