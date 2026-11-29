# Uniwave build plan

Round 2 of the Scaler × Wispr Flow hackathon, theme: public infrastructure and civic services.
Deliverables: live app on Cloudflare Workers, GitHub repo (private until done, then public), YouTube demo film (≤ 3 min, HyperFrames in `~/Nocs/video/projects/uniwave`), PDF pitch deck (`~/Nocs/ppt/projects/uniwave`), optional Docker image.

## Decisions

| Topic | Decision |
|---|---|
| Look | Comic strip layout: tower, cockpit and runway panels left to right, the Uniwave strip under them **[chosen]**. Rounded soft panels, fine-line SVG drawings animated with GSAP, no halftone, hard shadows or thick borders (neo-brutalism rejected). Light theme with a night tower dark theme. |
| Fonts | Nunito for everything (wordmark included, no italic switch) + JetBrains Mono for numbers. Playfair rejected. |
| Colour | Day to night arc **[chosen]**: lighting follows the stakes. Calm scenes in pastel daylight (page `#FFFCF7`, ink `#373B48`, tower mint, cockpit blue, runway sand, sky gradients and soft shadows), tension in golden hour, the masked-audio scene and the dark theme in night ops (slate `#151A24`, glowing runway and stop-bar lights). Signals only: crimson for contradiction, amber for missing or unreadable, tuned per light. |
| Logo | A · Merge: ink tile, paper and crimson waves braid then fuse into one flat line. Wordmark in Nunito 900. |
| Engine indicator | Behind an info menu, never a visible pill (see `AGENTS.md`). |
| Voices | Gemini TTS for every line **[chosen]**, with one voice and accent per station (Indian English for Ahmedabad). Generated once by `pnpm voices` and committed as static clips, VHF filter applied at runtime. Keys `GEMINI_API_KEY` and `GEMINI_API_KEY_2` live only in the gitignored `.env`. Aura-2 superseded. |
| Voice auth | Official `cloudflare` TypeScript SDK with `CLOUDFLARE_API_TOKEN`, else the cf CLI's stored login token. `cf ai run` (1.0.0-rc.6) returns `{}` for binary TTS output, so it can't be used. |
| Speech to text | Lite `@cf/openai/whisper` everywhere (story clips and live mic) **[chosen]**. Never primed with the expected clearance, which would recreate expectation bias. Near-miss phraseology ("light up and wait") snaps to ICAO wording and is shown as heard. |
| Latency and limits | Story scenes play precomputed clips, transcripts and masks, so they cost nothing at runtime. Live mic acts on browser Web Speech interim results at once; Whisper confirms about a second later on a capped clip. A quota or network error falls back to the browser result silently. |
| GitHub | Private repo until done, then flip public. |
| Docker | Last, built and smoke-tested on GitHub Actions (no local Docker). |

## Weeds raised

- `cf ai run` silently drops binary model output (returns `{}`): worked around with REST.
- `cloudflare` SDK 7.3.0 `client.ai.run` URL-encodes the slashes in model names and gets a 400: worked around with `client.post` on the raw path.
- Docker not installed locally: verification moved to GitHub Actions.
- Aura-2 has no Indian-English voice: resolved by switching to Gemini TTS.
- Gemini TTS free tier allows 3 requests a minute and 25 a day per key: the script retries 429s and moves to the second key on the daily cap, and reuses cached WAVs so reruns cost nothing.
- The cf OAuth token expires hourly and breaks `pnpm dev` and deploy (code 9109): `scripts/cf-auth.ts` now runs `cf auth whoami` to refresh it when under 5 minutes remain.
- `stage.tsx` and `Stage.tsx` collided on case-insensitive Windows: hooks moved to `src/ui/hooks.tsx`.
- Vite failed to rename `node_modules/.vite/deps` (EPERM) on Windows, leaving the page without scripts until the cache was cleared: the user is adding a Defender exclusion for the projects folder.
- `vite build` copies `.env` into `dist/server/.dev.vars` (gitignored, not deployed). Open.
