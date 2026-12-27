import { describe, expect, it } from '@effect/vitest'
import { Option } from 'effect'

import * as PiibSyllabusParsing from './PiibSyllabusParsing.js'
import type { PdfText } from './SyllabusReadingModel.js'

const columns = ['Kb', 'ID', 'IM', 'IKl', 'IKz', 'IH', 'IW', 'IT', 'IS', 'IE']
const columnX = (index: number) => 346 + index * 23

const at = (x: number, y: number, text: string): PdfText => ({
  x,
  y,
  width: text.length * 4,
  text,
})

const heading = (y: number, text: string): PdfText => ({ x: 235, y, width: 125, text })

const mark = (column: number, y: number, letter: string) => at(columnX(column), y, letter)

const page = (...texts: ReadonlyArray<PdfText>) => ({
  width: 595,
  texts: [
    ...columns.map((name, index) => at(columnX(index), 757, name)),
    ...['1', '2', '3'].map((number, index) => at(47 + index * 80, 742, number)),
    at(249, 30, 'Stan prawny na 01.01.2026 r.'),
    at(562, 50, '3'),
    ...texts,
  ],
})

const cover = { width: 595, texts: [at(100, 600, 'WYKAZ AKTÓW PRAWNYCH')] }

const act = (y: number) => [
  at(47, y, '1'),
  at(75, y, '1.1A'),
  at(118, y, 'Ustawa z dnia 07.07.1994 r. – Prawo budo-'),
  at(118, y - 10, 'wlane.'),
  at(118, y - 30, 't.j.: Dz.U.25.418'),
  at(118, y - 44, 'Zmiany: Dz.U.25.1080 art.41, Dz.U.24.474 par.1,'),
  at(118, y - 54, 'Dz.U.25.1847 art.1'),
  mark(0, y + 3, 'P'),
  mark(0, y - 8, 'W'),
  mark(1, y - 20, 'PO'),
  mark(9, y - 42, 'M'),
]

const paths = (row: { readonly paths: ReadonlyArray<{ codes: Record<string, string> }> }) =>
  row.paths.map(({ codes }) => `${codes['specialization']}/${codes['kind']}/${codes['scope']}`)

describe('PIIB acts', () => {
  const read = PiibSyllabusParsing.parse(
    [cover, page(heading(697, 'PRAWO BUDOWLANE'), ...act(671))],
    'legal_acts',
  )

  it('reads the state date, title, consolidated text and listed amendments', () => {
    expect(read.stateDate).toEqual(Option.some('2026-01-01'))
    expect(read.rows).toHaveLength(1)
    expect(read.rows[0]?.title).toBe('Ustawa z dnia 07.07.1994 r. – Prawo budowlane.')
    expect(read.rows[0]?.reference).toEqual({
      kind: 'act',
      identifier: 'DU/2025/418',
      amendments: {
        mode: 'listed',
        provisions: [
          { identifier: 'DU/2025/1080', article: '41' },
          { identifier: 'DU/2024/474', article: '1' },
          { identifier: 'DU/2025/1847', article: '1' },
        ],
      },
    })
    expect(read.rows[0]?.problems).toEqual([])
  })

  it('maps each column of the matrix to paths', () => {
    expect(read.rows[0] && paths(read.rows[0])).toEqual([
      'konstrukcyjno-budowlana/projektowanie/bez-ograniczen',
      'konstrukcyjno-budowlana/kierowanie/bez-ograniczen',
      'konstrukcyjno-budowlana/laczne/bez-ograniczen',
      'inzynieryjna-drogowa/projektowanie/w-ograniczonym-zakresie',
      'inzynieryjna-drogowa/laczne/w-ograniczonym-zakresie',
    ])
  })

  it('continues a row on the next page', () => {
    const split = PiibSyllabusParsing.parse(
      [
        page(at(47, 120, '7'), at(118, 120, 'Ustawa o wyrobach.'), mark(0, 120, 'P')),
        page(at(118, 700, 'Dz.U.21.1213'), heading(680, 'NORMALIZACJA')),
      ],
      'legal_acts',
    )

    expect(split.rows).toHaveLength(1)
    expect(split.rows[0]?.reference).toEqual({
      kind: 'act',
      identifier: 'DU/2021/1213',
      amendments: { mode: 'none' },
    })
  })

  it('flags what it cannot read instead of guessing', () => {
    const unreadable = PiibSyllabusParsing.parse(
      [
        page(
          at(47, 671, '1'),
          at(118, 671, 'Kodeks etyki.'),
          mark(0, 671, 'X'),
          at(47, 600, '2'),
          at(118, 600, 'Ustawa.'),
          at(118, 590, 'Dz.U.25.1'),
          at(118, 580, 'Zmiany: Dz.U.03.178.1745'),
          mark(2, 600, 'P'),
        ),
      ],
      'legal_acts',
    )

    expect(unreadable.rows.map(row => row.problems)).toEqual([
      ['unreadableCitation', 'unknownMarking', 'noApplicability'],
      ['unreadableAmendment'],
    ])
  })
})

describe('PIIB standards', () => {
  it('reads the catalogue number and the designation of a norm', () => {
    const read = PiibSyllabusParsing.parse(
      [
        page(
          at(50, 702, '1'),
          at(88, 703, '728'),
          at(86, 689, 'PKN'),
          at(126, 703, 'Rysunek budowlany.'),
          at(126, 676, 'PN-B-01025:2004'),
          at(126, 666, 'PN-B-01025:2004/AC:2007'),
          mark(0, 705, 'P'),
          at(50, 600, '2'),
          at(88, 600, '908'),
          at(86, 588, 'ITB'),
          at(126, 600, 'Warunki techniczne.'),
          mark(0, 600, 'W'),
        ),
      ],
      'standards',
    )

    expect(read.rows.map(({ title, reference }) => ({ title, reference }))).toEqual([
      {
        title: 'Rysunek budowlany.',
        reference: { kind: 'standard', catalogueNumber: 728, designation: 'PN-B-01025:2004' },
      },
      {
        title: 'Warunki techniczne.',
        reference: { kind: 'standard', catalogueNumber: 908, designation: 'ITB 908' },
      },
    ])
  })
})
