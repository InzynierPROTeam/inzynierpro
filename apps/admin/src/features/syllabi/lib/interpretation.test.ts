import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { expect, test } from 'vitest'

import {
  areCoveredUnits,
  emptyItem,
  readProvisions,
  toItem,
  toItemPayload,
  toProposedItem,
} from './interpretation'

const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')

test('an act with listed amendments reads back as it was saved', () => {
  const item = {
    ...emptyItem(),
    title: 'Building law',
    citation: 'Dz.U.25.418',
    mode: 'listed' as const,
    provisions: 'Dz.U.25.1080 art. 41\n\nDz.U.25.1847 art. 2',
    paths: [{ pathId, depth: '' as const }],
    coveredUnits: 'art:1\nart:2',
  }

  const payload = toItemPayload(item)

  expect(payload).toEqual({
    title: 'Building law',
    target: {
      kind: 'act',
      identifier: 'DU/2025/418',
      amendments: {
        mode: 'listed',
        provisions: [
          { identifier: 'DU/2025/1080', article: '41' },
          { identifier: 'DU/2025/1847', article: '2' },
        ],
      },
    },
    paths: [{ pathId, depth: null }],
    partialScope: null,
    coveredUnits: ['art:1', 'art:2'],
  })
  expect(toItemPayload(toItem({ ...payload, document: null, build: null }))).toEqual(payload)
})

test.each(['', 'art. 41', 'Dz.U.25.1080', 'Dz.U.25.1080 art. 41\nsomething else'])(
  'amendment lines are refused unless each names an act and an article: %j',
  text => {
    expect(readProvisions(text)._tag).toBe('None')
  },
)

test('covered units are addresses of the document', () => {
  expect(areCoveredUnits('art:1')).toBe(true)
  expect(areCoveredUnits('article one')).toBe(false)
})

test('a row read from the file keeps its problems until it is checked', () => {
  const item = toProposedItem({
    title: 'Code of ethics',
    target: null,
    document: null,
    paths: [{ pathId, depth: 'general' }],
    partialScope: null,
    problems: ['unreadableCitation'],
  })

  expect(item).toMatchObject({
    title: 'Code of ethics',
    citation: '',
    paths: [{ pathId, depth: 'general' }],
    problems: ['unreadableCitation'],
    verified: false,
  })
})
