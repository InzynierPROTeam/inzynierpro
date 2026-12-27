import { describe, expect, it } from '@effect/vitest'

import * as SyllabusPdfLines from './SyllabusPdfLines.js'

const at = (x: number, y: number, text: string) => ({ x, y, width: 10, text })

describe('syllabus PDF lines', () => {
  it('groups texts of one height from the top of the page, left to right', () => {
    const lines = SyllabusPdfLines.toLines([
      at(100, 500, 'budowlane.'),
      at(20, 502, 'Prawo'),
      at(20, 520, 'Ustawa'),
    ])

    expect(lines.map(line => SyllabusPdfLines.lineText(line.texts))).toEqual([
      'Ustawa',
      'Prawo budowlane.',
    ])
  })

  it('keeps a word drawn in adjacent pieces whole', () => {
    expect(SyllabusPdfLines.lineText([at(20, 500, 'budo'), at(30, 500, '-')])).toBe('budo-')
  })

  it('rejoins words split across lines', () => {
    expect(SyllabusPdfLines.joinLines(['obiektów budo-', 'wlanych', 'PN-B-', '01025'])).toBe(
      'obiektów budowlanych PN-B- 01025',
    )
  })
})
