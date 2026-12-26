import { describe, expect, it } from '@effect/vitest'

import * as SyllabusMappingPolicy from './SyllabusMappingPolicy.js'

const path = (specialization: string, kind: string, scope: string) => ({
  specialization,
  kind,
  scope,
})

const road = (kind: string, scope: string) => path('inzynieryjna-drogowa', kind, scope)

describe('PIIB mapping', () => {
  it('maps design and construction letters, and combined paths take their union', () => {
    expect(SyllabusMappingPolicy.piibPaths('ID', ['P'])).toEqual([
      road('projektowanie', 'bez-ograniczen'),
      road('laczne', 'bez-ograniczen'),
    ])
    expect(SyllabusMappingPolicy.piibPaths('ID', ['W', 'Po'])).toEqual([
      road('kierowanie', 'bez-ograniczen'),
      road('laczne', 'bez-ograniczen'),
      road('projektowanie', 'w-ograniczonym-zakresie'),
      road('laczne', 'w-ograniczonym-zakresie'),
    ])
    expect(SyllabusMappingPolicy.piibPaths('ID', ['P', 'W', 'Po', 'Wo'])).toHaveLength(6)
  })

  it('ignores the master qualification', () => {
    expect(SyllabusMappingPolicy.piibPaths('Kb', ['M'])).toEqual([])
  })

  it.each([
    ['Kb', 'konstrukcyjno-budowlana'],
    ['ID', 'inzynieryjna-drogowa'],
    ['IM', 'inzynieryjna-mostowa'],
    ['IKl', 'inzynieryjna-kolejowa-obiekty-budowlane'],
    ['IKz', 'inzynieryjna-kolejowa-sterowanie-ruchem'],
    ['IH', 'inzynieryjna-hydrotechniczna'],
    ['IW', 'inzynieryjna-wyburzeniowa'],
    ['IT', 'instalacyjna-teletechniczna'],
    ['IS', 'instalacyjna-sanitarna'],
    ['IE', 'instalacyjna-elektryczna'],
  ] as const)('maps the column %s to %s', (column, specialization) => {
    expect(SyllabusMappingPolicy.piibPaths(column, ['W'])).toContainEqual(
      path(specialization, 'kierowanie', 'bez-ograniczen'),
    )
  })
})

describe('IARP mapping', () => {
  it.each([
    [1, 'projektowanie', 'bez-ograniczen'],
    [2, 'kierowanie', 'bez-ograniczen'],
    [3, 'laczne', 'bez-ograniczen'],
    [4, 'projektowanie', 'w-ograniczonym-zakresie'],
    [5, 'kierowanie', 'w-ograniczonym-zakresie'],
    [6, 'laczne', 'w-ograniczonym-zakresie'],
  ] as const)('maps permission line %i to %s %s', (line, kind, scope) => {
    expect(SyllabusMappingPolicy.iarpPaths(line)).toEqual(path('architektoniczna', kind, scope))
  })
})
