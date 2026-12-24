import { describe, expect, it } from '@effect/vitest'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Option, Schema } from 'effect'

import { followRelocations, relocationChain, retargetRelocations } from './RelocationRules.js'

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

describe('relocationChain', () => {
  const edition = (value: number) =>
    DocumentEditionId.make(`00000000-0000-7000-8000-00000000000${value}`)

  const older = edition(1)
  const middle = edition(2)
  const newer = edition(3)

  const recorded = (from: typeof older, source: string, target: string) => ({
    ...move(source, target),
    fromEditionId: Option.some(from),
  })

  it.each([
    {
      situation: 'goes back through the edition each move was recorded against',
      editions: [
        { id: middle, relocations: [recorded(older, 'art:1', 'art:2')] },
        { id: newer, relocations: [recorded(middle, 'art:2', 'art:3')] },
      ],
      chain: [[move('art:1', 'art:2')], [move('art:2', 'art:3')]],
    },
    {
      situation: 'leaves out an edition the newer one was not recorded against',
      editions: [
        { id: middle, relocations: [recorded(older, 'art:1', 'art:2')] },
        { id: newer, relocations: [recorded(older, 'art:1', 'art:3')] },
      ],
      chain: [[move('art:1', 'art:3')]],
    },
    {
      situation: 'applies only the moves recorded against the edition it came from',
      editions: [
        { id: middle, relocations: [] },
        {
          id: newer,
          relocations: [recorded(older, 'art:1', 'art:3'), recorded(middle, 'art:5', 'art:6')],
        },
      ],
      chain: [[move('art:1', 'art:3')]],
    },
    {
      situation: 'passes through the previous edition when one records nothing',
      editions: [
        { id: middle, relocations: [recorded(older, 'art:1', 'art:2')] },
        { id: newer, relocations: [] },
      ],
      chain: [[move('art:1', 'art:2')], []],
    },
    {
      situation: 'gives nothing when the moves start outside the compared editions',
      editions: [{ id: newer, relocations: [recorded(edition(4), 'art:1', 'art:2')] }],
      chain: [],
    },
  ])('$situation', ({ editions, chain }) => {
    expect(relocationChain(older, editions)).toEqual(chain)
  })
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
