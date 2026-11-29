import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { cfToken } from './scripts/cf-auth.ts'

export default defineConfig(({ command }) => {
  // The AI binding reaches Cloudflare even in dev. Set the token here rather than in a wrapper
  // process, because on Windows a wrapper's vite child outlives it and keeps the port.
  if (command === 'serve') process.env.CLOUDFLARE_API_TOKEN ??= cfToken()
  return {
    resolve: { tsconfigPaths: true },
    server: { port: 3000, strictPort: true },
    // Without this the dev client gets React's CommonJS jsx-runtime unconverted and never hydrates.
    optimizeDeps: { include: ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-dom', 'react-dom/client', '@tanstack/react-router > @tanstack/react-store > use-sync-external-store/shim/with-selector', 'gsap', '@tabler/icons-react'] },
    plugins: [cloudflare({ viteEnvironment: { name: 'ssr' } }), tailwindcss(), tanstackStart(), viteReact()],
  }
})
