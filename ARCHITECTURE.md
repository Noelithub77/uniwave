# Architecture

Uniwave checks one call at a time: the controller's clearance and the pilot's readback go through
five stages, and only a readback that differs from the clearance is flagged.

```mermaid
flowchart LR
  A[Hear<br/>push to talk] --> B[Transcribe<br/>timed words]
  B --> C[Meaning<br/>phrasing to intent]
  C --> D[Values<br/>exact rules]
  D --> E[Show<br/>verdict]
  A -. clipped or stepped-on audio .-> M[Masks]
  M --> D
```

## Stages

| Stage | Today (runs now) | Full system (target) |
|---|---|---|
| Hear | Push to talk in the browser, Web Audio | The tower's audio feed |
| Transcribe | Browser speech gives words at once; Whisper on Workers AI confirms in about 500 ms | Whisper small (int8) on the device through ONNX Runtime |
| Meaning | ICAO phrase table snaps near misses ("light up and wait") to standard wording | A small local embedding model maps phrasing to intent, about 5 ms |
| Values | Rules engine, 0.16 ms per verdict (measured) | The same rules engine |
| Show | Verdict and the two voice lines in the browser | The controller's screen |

Call to verdict is about 500 ms today. The full system targets under 50 ms, with no audio leaving the device.

The 0.16 ms figure is `checkReadback` over 20,000 calls on four real clearance and readback pairs,
on a Snapdragon X laptop.

## Target architecture (planned, not built)

The full system is one Rust core with no server. The same crate runs natively in the tower and as
WebAssembly in the browser, and its UI crate is the only frontend.

```mermaid
flowchart LR
  subgraph Train[Offline, once per release]
    T1[ATC speech set] --> T2[Fine-tune<br/>PyTorch + Hugging Face] --> T3[Evaluate] --> T4[Export<br/>ONNX, int8, signed]
  end
  subgraph Core[One Rust core, on the device]
    A[Audio] --> B[Transcribe] --> P[Pair by callsign] --> C[Meaning] --> D[Values] --> V[Verdict]
    R[ONNX Runtime via ort] --> B
    R --> C
    V --> L[Audit log]
  end
  T4 -->|signed model pack| R
  V --> U[Tower app or browser<br/>native or WASM + WebGPU]
```

| Part | Plan |
|---|---|
| Models | Whisper small and a sentence embedding model, fine-tuned on ATC speech, exported to ONNX and quantised to int8 |
| Runtime | `ort` (ONNX Runtime for Rust); Candle as the fallback, since it also builds for WASM |
| Browser | The core compiled to WASM with `wasm-bindgen`, using WebGPU where available |
| Audio | `cpal` for the tower feed and headset mic |
| Updates | Signed model packs, built on GitHub Actions |
| Audit | A local log of verdicts that exports to CSV and replays a shift, with no audio stored |

## Rules that hold in every version

- Numbers, callsigns, runways and actions are always compared by exact rules. Embeddings only decide
  which part of a clearance a phrase means, never whether a value is right.
- Speech to text is never told the expected clearance, so it cannot hear what it expects.
- Audio that is clipped or stepped on is masked and reported as unreadable, never guessed.
- A matching readback stays quiet.

## Files

| File | Role |
|---|---|
| `src/core/tokens.ts` | Spoken ICAO numbers and phrases become a token stream ("two three" to 23) |
| `src/core/parse.ts` | Tokens become clearance parts: callsign, action, runway, turn, heading, altitude, frequency, squawk, QNH |
| `src/core/compare.ts` | `checkReadback` compares the parts and returns the verdict |
| `src/core/signal.ts` | Finds clipping and overlapping carriers in the samples |
| `src/speech/mic.ts` | Live push to talk: browser speech first, Whisper on release |
| `src/server/transcribe.ts` | Whisper on Workers AI, size capped and rate limited per visitor |
| `src/routes/api/transcribe.ts` | `POST /api/transcribe`; any failure returns a status the client falls back from |
| `src/story/director.ts` | Plays the story scenes from precomputed clips and transcripts |
| `src/audio/radio.ts` | The VHF radio sound in Web Audio |

## Stack

| Layer | Used |
|---|---|
| App | TanStack Start, React, TypeScript, Tailwind, GSAP |
| Edge | Cloudflare Workers, Workers AI (Whisper), Workers rate limiting |
| Browser | Web Speech API, Web Audio |
| Quality | Vitest (35 tests, including the four real incidents) |
| Ship | Docker Compose, keyless |

## If a dependency fails

| Part | Fallback |
|---|---|
| Whisper on Workers AI | The browser's words stand; open-source Whisper can run on our own server |
| Browser speech | Whisper alone, about 500 ms later |
| Cloudflare Workers | `docker compose up` on any server, or the airport's own |
| Verdicts | Plain rules in our code, with no model or paid service to lose |
