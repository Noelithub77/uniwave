/** Writes the logo files (favicon and the light and night marks for the film and deck) from `src/visuals/logo.ts`. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { MARK_LIGHT, MARK_NIGHT, markSvg } from '../src/visuals/logo.ts'

const pub = join(import.meta.dirname, '..', 'public')
mkdirSync(join(pub, 'brand'), { recursive: true })
writeFileSync(join(pub, 'favicon.svg'), markSvg(MARK_LIGHT))
writeFileSync(join(pub, 'brand', 'mark-light.svg'), markSvg(MARK_LIGHT))
writeFileSync(join(pub, 'brand', 'mark-night.svg'), markSvg(MARK_NIGHT))
console.log('Wrote public/favicon.svg and public/brand/mark-*.svg')
