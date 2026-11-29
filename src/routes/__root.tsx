/// <reference types="vite/client" />
import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import appCss from '../styles/app.css?url'

const DESCRIPTION = 'A voice-first readback checker for air traffic control, told as a comic. Two transmissions. One understanding.'

// Sets the light before first paint, so a dark-theme visitor never sees a daylight flash.
const THEME = `try{var t=localStorage.getItem('uniwave-theme');if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.dataset.light='night'}catch(e){}`

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Uniwave' },
      { name: 'description', content: DESCRIPTION },
      { property: 'og:title', content: 'Uniwave' },
      { property: 'og:description', content: DESCRIPTION },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
    ],
  }),
  shellComponent: Shell,
  component: Outlet,
})

function Shell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-light="night">
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
