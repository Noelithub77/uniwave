# Uniwave build plan

Round 2 of the Scaler × Wispr Flow hackathon, theme: public infrastructure and civic services.
Deliverables: live app on Cloudflare Workers, GitHub repo (private until done, then public), YouTube demo film (≤ 3 min, HyperFrames in `~/Nocs/video/projects/uniwave`), PDF pitch deck (`~/Nocs/ppt/projects/uniwave`), optional Docker image.

## Decisions

| Topic | Decision |
|---|---|
| Look | C · Two people talking **[chosen]**: the controller in a tower cab and the captain in a cockpit face each other, speech bubbles above them and the two voice lines strung between. Curved pastel rooms, the airfield from above as a small inset. People come from one reusable builder (`src/visuals/people.ts`) so the film can reuse them. The earlier three-panel comic strip and neo-brutalism were rejected. Dark theme is a warm espresso night, never blue. |
| Story | Simple first, one idea per scene: they talk by radio, an order is said back and the lines join, one wrong word tears them, a cut-out leaves an amber gap, then real incidents one at a time, your turn, free play, the end. The old cold open of four incidents confused people. |
| Narration | Captions only, written in word by word **[chosen]**. Voices are kept for the radio calls. AI narration dropped: Gemini's daily cap, ElevenLabs' free API limits and no fitting Indian voice. |
| Start | Two buttons on the title card, **Watch the story** and **Try it yourself** **[chosen]**. Watch counts down 3 s (a number and a fill in the button) and then starts by itself; a click on either starts at once and is what lets the browser play sound. Without a click the story plays silently until the first tap, and the top bar shows "Tap for sound". |
| Music | The film's track, Tollef "Take Our Time" (NCS), loops quietly under the story, dips while a radio voice speaks, and the film's whooshes mark each scene change **[chosen]**. A music button sits beside mute; the credit is in the info menu. |
| Your turn | The scripted line plays by itself after a 5 s cooldown. |
| Incidents | Told short and true to the reports: place, year, what changed, lives lost. New York 2009 (NTSB AAR-10/05, 127.85 read back as 127.8, 9 died), Sydney 2020 (ATSB AO-2020-011, Singapore 231 left out "right" and turned left), Azores 1989 (Independent Air 1851, 3,000 ft read back as 2,000, 144 died), Adelaide 2016 (ATSB AO-2016-102, clipped "hold short" heard as cross). The earlier Qantas callsign and the second plane stepping on the Azores call were wrong and are fixed. |
| Pace | Same as the allpyq demo film: a caption word every 0.16 s, a 0.14 s breath after each phrase, and the story moves on once the last word lands. No holds after a screen has been read. |
| Frame | The whole stage fits one screen with no scroll: the scene shrinks to the height left over, and the mic sits beside the caption. |
| Fonts | Nunito for everything (wordmark included, no italic switch) + JetBrains Mono for numbers. Playfair rejected. |
| Colour | Day to night arc **[chosen]**: lighting follows the stakes. Calm scenes in pastel daylight (page `#FFFCF7`, ink `#373B48`, tower mint, cockpit blue, runway sand, sky gradients and soft shadows), tension in golden hour, the masked-audio scene and the dark theme in night ops (slate `#151A24`, glowing runway and stop-bar lights). Signals only: crimson for contradiction, amber for missing or unreadable, tuned per light. |
| Deck diagrams | Soft diagram palette **[chosen]**: sky, violet, teal and indigo for drawings such as the vector meaning space on the tech slide; crimson and amber stay reserved for contradiction and missing. |
| Target architecture | One Rust core on the device, no server **[chosen]** for the pitch: ONNX models through `ort`, native in the tower and WASM in the browser, the Rust UI as the only frontend, models fine-tuned offline in PyTorch and Hugging Face. Planned, not built; the deck's slide 5 draws it. |
| Logo | A · Merge: ink tile, paper and crimson waves braid then fuse into one flat line. Wordmark in Nunito 900. |
| Engine indicator | Behind an info menu, never a visible pill (see `AGENTS.md`). |
| Bubbles | Show the words as the checker understood them **[chosen]**: a dropped callsign digit or near-miss phrase ("Pull short") appears corrected, with a dotted underline and a tooltip of what Whisper heard. Raw text under a "They match" result read as a bug. |
| Voices | Gemini TTS for every line **[chosen]**, with one voice and accent per station (Indian English for Ahmedabad). Generated once by `pnpm voices` and committed as static clips, VHF filter applied at runtime. Keys `GEMINI_API_KEY` and `GEMINI_API_KEY_2` live only in the gitignored `.env`. Aura-2 superseded. |
| Voice auth | Official `cloudflare` TypeScript SDK with `CLOUDFLARE_API_TOKEN`, else the cf CLI's stored login token. `cf ai run` (1.0.0-rc.6) returns `{}` for binary TTS output, so it can't be used. |
| Speech to text | Lite `@cf/openai/whisper` everywhere (story clips and live mic) **[chosen]**. Never primed with the expected clearance, which would recreate expectation bias. Near-miss phraseology ("light up and wait") snaps to ICAO wording and is shown as heard. |
| Latency and limits | Story scenes play precomputed clips, transcripts and masks, so they cost nothing at runtime. Live mic acts on browser Web Speech interim results at once; Whisper confirms about 500 ms later on a capped clip. The full system targets under 50 ms (see `ARCHITECTURE.md`). A quota or network error falls back to the browser result silently. |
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
- Gemini TTS daily cap hit on both keys while trying a narrator voice: narration dropped instead of waiting for the reset.
- ElevenLabs free plan blocks library voices and Voice Design over the API (402), leaving only premade voices with no Indian accent: not used, key removed from `.env`.
- The dev page never hydrated because Vite served React's CommonJS `jsx-runtime` raw: fixed with `optimizeDeps.include`.
- On Windows a dev server spawned through a shell wrapper outlived its parent and kept port 3000, so the next one drifted to 3001: fixed with `strictPort` and by loading the cf token inside `vite.config.ts`.
- Files mix LF and CRLF endings with no `.gitattributes`, and Python on Windows silently writes CRLF, turning small edits into whole-file diffs. Open: proposed fix is a `.gitattributes` with `* text=auto eol=lf` and a one-time renormalise.
- The Sydney and Azores clips still hold the old audio (Qantas callsign, a stepped-on altitude) because both Gemini keys hit their daily cap. Open: run `pnpm voices` after the reset (about 1:30 pm IST), delete `public/voices/azores-other.mp3`, then update the two beats in `src/scenes/story.test.ts`.
