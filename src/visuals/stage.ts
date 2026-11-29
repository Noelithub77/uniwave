import { person, PERSON_BOX } from './people.ts'
import { cockpitPanel, cockpitRoom, SEAT, towerDesk, towerRoom } from './rooms.ts'

/**
 * The conversation's frame: the controller in the tower cab on the left, the captain in the cockpit
 * on the right, facing each other. Shared by the app, the deck and the film.
 */
export const STAGE = { width: 1000, height: 460 }

const LEFT = { x: 10, y: 30 }
const RIGHT = { x: 530, y: 30 }
const mouthY = LEFT.y + SEAT.y + 116 * (SEAT.width / PERSON_BOX.width)

/** Where the two voice lines are strung, between the two headsets. */
export const WAVE_BOX = { x: 290, y: mouthY - 60, width: 420, height: 120 }

const seat = (svg: string) =>
  `<svg x="${SEAT.x}" y="${SEAT.y}" width="${SEAT.width}" height="${SEAT.height}" viewBox="0 0 ${PERSON_BOX.width} ${PERSON_BOX.height}" overflow="visible">${svg}</svg>`

/** Both rooms with their people. Each side is a `data-role` group so mouths and heads can move. */
export function stageSvg(): string {
  const controller = person({ outfit: 'controller', facing: 'right', skin: '#d9a07a', hairStyle: 'side' })
  const captain = person({ outfit: 'captain', facing: 'left', skin: '#b97f5a' })
  return `
    <g data-role="tower" transform="translate(${LEFT.x} ${LEFT.y})">${towerRoom('tw')}${seat(controller)}${towerDesk('tw')}</g>
    <g data-role="pilot" transform="translate(${RIGHT.x} ${RIGHT.y})">${cockpitRoom('ck')}${seat(captain)}${cockpitPanel('ck')}</g>`
}
