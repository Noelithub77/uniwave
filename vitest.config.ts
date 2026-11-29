import { defineConfig } from 'vitest/config'

/** Tests stay pure: no Cloudflare plugin, so they never need wrangler auth or a remote proxy. */
export default defineConfig({ resolve: { tsconfigPaths: true } })
