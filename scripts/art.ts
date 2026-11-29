/**
 * Writes the shared drawings as standalone SVGs for the deck and the film:
 * `pnpm art <dir> [day|golden|night]`. Colour tokens are resolved from `src/visuals/lights.css`
 * for the chosen light, so each file renders on its own.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Verdict } from '../src/core/types.ts'
import { person, PERSON_BOX } from '../src/visuals/people.ts'
import { STAGE, stageSvg, WAVE_BOX } from '../src/visuals/stage.ts'
import { waveSvg } from '../src/visuals/wave.ts'

const [dir, light = 'day'] = process.argv.slice(2)
if (!dir || !['day', 'golden', 'night'].includes(light)) {
  console.error('Usage: pnpm art <dir> [day|golden|night]')
  process.exit(1)
}

const css = readFileSync(join(import.meta.dirname, '..', 'src', 'visuals', 'lights.css'), 'utf8')
const block = css.split('}').find((b) => b.includes(`[data-light='${light}']`))
if (!block) throw new Error(`No ${light} block in lights.css`)
const tokens = new Map([...block.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
const resolveTokens = (svg: string) =>
  svg.replace(/var\(--([a-z0-9-]+)\)/g, (all, name: string) => {
    const value = tokens.get(name)
    if (value === undefined) throw new Error(`Unknown token ${all}`)
    return value
  })

const svg = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`

const WAVES: Record<string, Verdict[]> = {
  match: ['agrees', 'agrees', 'agrees'],
  contradiction: ['agrees', 'contradicts', 'agrees'],
  missing: ['agrees', 'missing', 'agrees'],
  unreadable: ['agrees', 'unreadable', 'agrees'],
}

const out = resolve(dir)
mkdirSync(out, { recursive: true })
const files: Record<string, string> = {
  'stage.svg': svg(STAGE.width, STAGE.height, stageSvg()),
  'controller.svg': svg(PERSON_BOX.width, PERSON_BOX.height, person({ outfit: 'controller', facing: 'right', skin: '#d9a07a', hairStyle: 'side' })),
  'captain.svg': svg(PERSON_BOX.width, PERSON_BOX.height, person({ outfit: 'captain', facing: 'left', skin: '#b97f5a' })),
  ...Object.fromEntries(Object.entries(WAVES).map(([name, v]) => [`wave-${name}.svg`, waveSvg(WAVE_BOX.width, WAVE_BOX.height, v)])),
}
for (const [name, body] of Object.entries(files)) writeFileSync(join(out, name), resolveTokens(body))
console.log(JSON.stringify({ dir: out, light, files: Object.keys(files), wave: WAVE_BOX }))
