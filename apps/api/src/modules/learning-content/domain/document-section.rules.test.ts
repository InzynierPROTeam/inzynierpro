import {
  DocumentSectionAddress,
  SectionPosition,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { Option } from 'effect'
import { expect, test } from 'vitest'

import { placeUnit, inDocumentOrder, withSiblingPositions } from './document-section.rules.js'
import type { DocumentSection } from './reference-document.model.js'

const unit = (address: string, parentAddress?: string): DocumentSection => ({
  address: DocumentSectionAddress.make(address),
  parentAddress: Option.map(Option.fromNullishOr(parentAddress), parent =>
    DocumentSectionAddress.make(parent),
  ),
  title: Option.none(),
  marker: Option.none(),
  status: 'in_force',
  content: Option.none(),
})

test('units read in document order: each unit followed by its descendants, siblings in position order', () => {
  const ordered = inDocumentOrder([
    unit('rozdz:1'),
    unit('rozdz:2'),
    unit('art:1', 'rozdz:1'),
    unit('art:3', 'rozdz:2'),
    unit('art:2', 'rozdz:1'),
    unit('art:1/ust:1', 'art:1'),
    unit('art:1/ust:1/pkt:1', 'art:1/ust:1'),
    unit('art:1/ust:2', 'art:1'),
  ])

  expect(ordered.map(section => section.address)).toEqual([
    'rozdz:1',
    'art:1',
    'art:1/ust:1',
    'art:1/ust:1/pkt:1',
    'art:1/ust:2',
    'art:2',
    'rozdz:2',
    'art:3',
  ])
})

test('each unit is numbered among the units that share its parent, in the order given', () => {
  const positioned = withSiblingPositions(
    [
      { address: 'rozdz:1', parentAddress: null },
      { address: 'art:1', parentAddress: 'rozdz:1' },
      { address: 'art:1/ust:1', parentAddress: 'art:1' },
      { address: 'art:1/ust:2', parentAddress: 'art:1' },
      { address: 'art:2', parentAddress: 'rozdz:1' },
      { address: 'rozdz:2' },
      { address: 'art:3', parentAddress: 'rozdz:2' },
    ],
    section => section.parentAddress ?? null,
  )

  expect(positioned.map(({ address, position }) => [address, position])).toEqual([
    ['rozdz:1', 1],
    ['art:1', 1],
    ['art:1/ust:1', 1],
    ['art:1/ust:2', 2],
    ['art:2', 2],
    ['rozdz:2', 2],
    ['art:3', 1],
  ])
})

test('independent articles can move into divisions but cannot invert the hierarchy or create cycles', () => {
  const chapter = unit('rozdz:1')
  const article = unit('art:1')
  const sections = [chapter, article, unit('art:1/ust:1', 'art:1')]
  expect(
    placeUnit(sections, Option.none(), unit('cz:1', 'rozdz:1'), SectionPosition.make(1)),
  ).toEqual(Option.none())
  expect(
    placeUnit(
      sections,
      Option.some(article.address),
      unit('art:1/ust:2', 'art:1'),
      SectionPosition.make(1),
    ),
  ).toEqual(Option.none())

  const moved = Option.getOrThrow(
    placeUnit(
      sections,
      Option.some(article.address),
      unit('art:2', 'rozdz:1'),
      SectionPosition.make(1),
    ),
  )

  expect(moved.sections).toEqual([chapter, unit('art:2', 'rozdz:1'), unit('art:2/ust:1', 'art:2')])
})
