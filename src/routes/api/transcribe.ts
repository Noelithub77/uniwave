import { createFileRoute } from '@tanstack/react-router'
import { MAX_AUDIO_BYTES, allowed, transcribe } from '../../server/transcribe'

/** POST raw recorded audio, get `{ text, words }`. Any failure is a quiet status the client falls back from. */
export const Route = createFileRoute('/api/transcribe')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const declared = Number(request.headers.get('content-length') ?? 0)
        if (declared > MAX_AUDIO_BYTES) return Response.json({ error: 'too long' }, { status: 413 })
        if (!(await allowed(request))) return Response.json({ error: 'busy' }, { status: 429 })
        const audio = new Uint8Array(await request.arrayBuffer())
        if (!audio.length || audio.length > MAX_AUDIO_BYTES) return Response.json({ error: 'bad size' }, { status: 413 })
        try {
          return Response.json(await transcribe(audio))
        } catch {
          return Response.json({ error: 'unavailable' }, { status: 503 })
        }
      },
    },
  },
})
