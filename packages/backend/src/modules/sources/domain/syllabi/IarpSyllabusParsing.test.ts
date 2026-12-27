import { describe, expect, it } from '@effect/vitest'
import { Option } from 'effect'

import * as IarpSyllabusParsing from './IarpSyllabusParsing.js'

const document = (...lines: ReadonlyArray<string>) => [
  {
    width: 595,
    texts: lines.map((text, index) => ({ x: 70, y: 800 - index * 14, width: 100, text })),
  },
]

const permissions = (marking: string) =>
  [
    'Projektowania bez ograniczeń',
    'Kierowania robotami budowlanymi bez ograniczeń',
    'Projektowania i kierowania robotami budowlanymi bez ograniczeń',
    'Projektowania w ograniczonym zakresie',
    'Kierowania robotami budowlanymi w ograniczonym zakresie',
    'Projektowania i kierowania robotami budowlanymi w ograniczonym zakresie',
  ].map((description, index) => `${index + 1}) ${description} – ${marking}`)

describe('IARP list', () => {
  const read = IarpSyllabusParsing.parse(
    document(
      'Objaśnienia:',
      '1. Ustawa z dnia 7 lipca 1994 r. – Prawo budowlane (t.j. Dz.U. z 2026 r. poz. 524 ze zm.)',
      'Wymagana znajomość do:',
      ...permissions('S.'),
      '2. Ustawa z dnia 19 lipca 2019 r. o zapewnieniu dostępności osobom ze szczególnymi',
      'potrzebami (Dz.U. z 2024 r. poz. 1411) – Rozdział I w zakresie dostępności',
      'Wymagana znajomość do:',
      ...permissions('O').slice(0, 5),
      '6. Projektowania i kierowania robotami budowlanymi w ograniczonym zakresie - O',
      'aktualnych na dzień 31 sierpnia 2026 r.',
    ),
  )

  it('reads numbered items with their citation and amendment mode', () => {
    expect(read.stateDate).toEqual(Option.some('2026-08-31'))
    expect(read.rows.map(({ title, reference }) => ({ title, reference }))).toEqual([
      {
        title: 'Ustawa z dnia 7 lipca 1994 r. – Prawo budowlane',
        reference: { kind: 'act', identifier: 'DU/2026/524', amendments: { mode: 'by_date' } },
      },
      {
        title:
          'Ustawa z dnia 19 lipca 2019 r. o zapewnieniu dostępności osobom ze szczególnymi potrzebami',
        reference: { kind: 'act', identifier: 'DU/2024/1411', amendments: { mode: 'none' } },
      },
    ])
  })

  it('reads the depth of each permission line and the scope note', () => {
    expect(read.rows.map(row => row.paths.map(path => Option.getOrThrow(path.depth)))).toEqual([
      Array(6).fill('detailed'),
      Array(6).fill('general'),
    ])
    expect(read.rows[0]?.paths[1]?.codes).toEqual({
      specialization: 'architektoniczna',
      kind: 'kierowanie',
      scope: 'bez-ograniczen',
    })
    expect(read.rows.map(row => row.partialScope)).toEqual([
      Option.none(),
      Option.some('Rozdział I w zakresie dostępności'),
    ])
  })

  it('keeps the items of a list that skips numbers', () => {
    const skipping = IarpSyllabusParsing.parse(
      document(
        '1. Ustawa (Dz.U. z 2025 r. poz. 1)',
        ...permissions('O'),
        '4. Ustawa (Dz.U. z 2025 r. poz. 2)',
        'Wymagana znajomość do:',
        '1) Projektowanie bez ograniczeń – O',
      ),
    )

    expect(skipping.rows.map(row => [row.paths.length, row.problems])).toEqual([
      [6, []],
      [1, ['unknownMarking']],
    ])
  })

  it('flags unreadable citations and unknown markings', () => {
    const unreadable = IarpSyllabusParsing.parse(
      document('1. Kodeks Etyki Zawodowej Architektów', ...permissions('X')),
    )

    expect(unreadable.rows[0]?.problems).toEqual([
      'unreadableCitation',
      'unknownMarking',
      'noApplicability',
    ])
  })
})
