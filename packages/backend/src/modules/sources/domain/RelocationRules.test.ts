import { describe, expect, it } from '@effect/vitest'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Schema } from 'effect'

import { followRelocations, retargetRelocations } from './RelocationRules.js'

const address = (value: string) => DocumentSectionAddress.make(value)

const move = (from: string, to: string, reason = 'moved') => ({
  fromAddress: address(from),
  toAddress: address(to),
  reason,
})

describe('followRelocations', () => {
  it.each([
    {
      situation: 'a move continued in the next edition',
      editions: [[move('art:1', 'art:2')], [move('art:2', 'art:3', 'again')]],
      followed: [move('art:1', 'art:3', 'again')],
    },
    {
      situation: 'two units trading places in one edition',
      editions: [[move('art:1', 'art:2'), move('art:2', 'art:1')]],
      followed: [move('art:1', 'art:2'), move('art:2', 'art:1')],
    },
    {
      situation: 'a unit moved back',
      editions: [[move('art:1', 'art:2')], [move('art:2', 'art:1')]],
      followed: [],
    },
    {
      situation: 'an address reused after its unit left',
      editions: [[move('art:1', 'art:2')], [move('art:1', 'art:5')]],
      followed: [move('art:1', 'art:2')],
    },
  ])('follows $situation', ({ editions, followed }) => {
    expect(followRelocations(editions)).toEqual(followed)
  })

  const Article = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 5 }))

  it.prop(
    'starts every source once and never maps an address to itself',
    [Schema.Array(Schema.Tuple([Article, Article]))],
    ([moves]) => {
      const followed = followRelocations(
        moves.map(([from, to]) => [move(`art:${from}`, `art:${to}`)]),
      )

      expect(new Set(followed.map(row => row.fromAddress)).size).toBe(followed.length)
      expect(followed.filter(row => row.fromAddress === row.toAddress)).toEqual([])
    },
  )
})

describe('retargetRelocations', () => {
  it('retargets moved destinations, drops a move that returns home and ignores the rest', () => {
    expect(
      retargetRelocations(
        [move('art:1', 'art:2'), move('art:3', 'art:4'), move('art:5', 'art:6')],
        new Map([
          [address('art:2'), address('art:8')],
          [address('art:4'), address('art:3')],
        ]),
      ),
    ).toEqual({ retargeted: [move('art:1', 'art:8')], dropped: [address('art:3')] })
  })
})
