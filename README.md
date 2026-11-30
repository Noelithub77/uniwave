<img src="public/brand/mark-light.svg" width="64" height="64" alt="">

# Uniwave

Two transmissions. One understanding.

Uniwave checks air traffic control readbacks. It listens to the controller's clearance and the pilot's
readback, compares them part by part (callsign, action, runway, numbers) with plain rules, and flags a
readback that contradicts the clearance, leaves something out, or could not be heard. The demo tells
four real incidents as an interactive comic, then lets you speak the readback yourself.

Live: https://uniwave.noelmcv7.workers.dev

## Run it

```sh
docker compose up --build
```

Then open http://localhost:3000. No keys or `.env` are needed. Without Cloudflare access, live speech
uses the browser's own recognition (Chrome or Edge) instead of Whisper on Workers AI.

## Develop

```sh
pnpm install
pnpm dev        # http://localhost:3000, uses Workers AI through your Cloudflare login
pnpm test       # unit tests for the readback rules
pnpm typecheck
```

`.env.example` lists the optional keys. They are only for regenerating the story voices
(`pnpm voices`).

## Stack

TanStack Start on Cloudflare Workers, Whisper on Workers AI, the Web Speech API, React, Tailwind and GSAP.
See [ARCHITECTURE.md](ARCHITECTURE.md) for the pipeline, latencies, files and fallbacks.
