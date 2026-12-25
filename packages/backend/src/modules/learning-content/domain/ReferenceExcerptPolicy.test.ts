import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  type DocumentSectionStatus,
  repealedSection,
} from '@inzpro/domain/modules/learning-content/document-section-status'
import { paragraphs, RichContent } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'
import { expect, test } from 'vitest'
import type { DocumentSection } from '~backend/modules/sources/public.js'

import type { ReferenceExcerpt } from './QuestionReference.js'
import * as ReferenceExcerptPolicy from './ReferenceExcerptPolicy.js'

const unit = (
  address: string,
  text: string | null,
  status: DocumentSectionStatus = 'in_force',
  content: RichContent | null = text === null ? null : paragraphs(text),
): DocumentSection => ({
  address: DocumentSectionAddress.make(address),
  parentAddress: Option.map(
    Option.fromNullishOr(address.includes('/') ? address.slice(0, address.lastIndexOf('/')) : null),
    parent => DocumentSectionAddress.make(parent),
  ),
  title: Option.none(),
  marker: Option.none(),
  status,
  content: Option.fromNullishOr(content),
})

const excerptOf = (cited: string, sections: ReadonlyArray<DocumentSection>) =>
  ReferenceExcerptPolicy.referenceExcerpt(DocumentSectionAddress.make(cited), sections)

const outline = ({ items }: ReferenceExcerpt) =>
  items.map(item => (item.kind === 'unit' ? item.section.address : `[…] in ${item.parentAddress}`))

const investorDuties = [
  unit('art:18', null),
  unit('art:18/ust:1', 'Do obowiązków inwestora należy zapewnienie:'),
  unit('art:18/ust:1/pkt:1', 'opracowania projektu budowlanego,'),
  unit('art:18/ust:1/pkt:2', 'objęcia kierownictwa budowy,'),
  unit('art:18/ust:1/pkt:3', 'opracowania planu bezpieczeństwa,'),
  unit('art:18/ust:1/pkt:4', 'wykonania i odbioru robót budowlanych,'),
  unit('art:18/ust:1/txt:1', '– przez osoby o odpowiednich kwalifikacjach zawodowych.'),
  unit('art:18/ust:2', 'Inwestor może ustanowić inspektora nadzoru.'),
  unit('art:18/ust:3', 'Inwestor może zobowiązać projektanta.'),
]

const longPoint = 'obowiązek projektanta '.repeat(30)

const designerDuties = [
  unit('art:20', null),
  unit('art:20/ust:1', 'Do podstawowych obowiązków projektanta należy:'),
  unit('art:20/ust:1/pkt:1', 'opracowanie projektu budowlanego;'),
  unit('art:20/ust:1/pkt:1a', longPoint),
  unit('art:20/ust:1/pkt:2', 'uzyskanie wymaganych opinii;'),
  unit('art:20/ust:1/pkt:3', longPoint),
  unit('art:20/ust:1/pkt:4', 'sprawowanie nadzoru autorskiego w zakresie:'),
  unit('art:20/ust:1/pkt:4/lit:a', 'stwierdzania zgodności realizacji z projektem,'),
  unit('art:20/ust:1/pkt:4/lit:b', 'uzgadniania rozwiązań zamiennych.'),
  unit('art:20/ust:2', 'Projektant ma prawo wstępu na teren budowy.'),
]

test('a short enumeration is shown whole with the lead-in and closing text of its parent', () => {
  const excerpt = excerptOf('art:18/ust:1/pkt:4', investorDuties)

  expect(outline(excerpt)).toEqual([
    'art:18',
    'art:18/ust:1',
    'art:18/ust:1/pkt:1',
    'art:18/ust:1/pkt:2',
    'art:18/ust:1/pkt:3',
    'art:18/ust:1/pkt:4',
    'art:18/ust:1/txt:1',
    '[…] in art:18',
  ])
  expect(excerpt.includesSiblings).toBe(true)
})

test('a long enumeration keeps only the cited unit, with omissions marked before and after it', () => {
  const excerpt = excerptOf('art:20/ust:1/pkt:2', designerDuties)

  expect(outline(excerpt)).toEqual([
    'art:20',
    'art:20/ust:1',
    '[…] in art:20/ust:1',
    'art:20/ust:1/pkt:2',
    '[…] in art:20/ust:1',
    '[…] in art:20',
  ])
  expect(excerpt.includesSiblings).toBe(false)
})

test('the first unit of a long enumeration has an omission only after it', () => {
  expect(outline(excerptOf('art:20/ust:1/pkt:1', designerDuties))).toEqual([
    'art:20',
    'art:20/ust:1',
    'art:20/ust:1/pkt:1',
    '[…] in art:20/ust:1',
    '[…] in art:20',
  ])
})

test('the cited unit keeps all its nested units', () => {
  expect(outline(excerptOf('art:20/ust:1/pkt:4', designerDuties))).toEqual([
    'art:20',
    'art:20/ust:1',
    '[…] in art:20/ust:1',
    'art:20/ust:1/pkt:4',
    'art:20/ust:1/pkt:4/lit:a',
    'art:20/ust:1/pkt:4/lit:b',
    '[…] in art:20',
  ])
})

test('short sibling paragraphs are shown with their nested units', () => {
  expect(outline(excerptOf('art:18/ust:2', investorDuties))).toEqual(
    investorDuties.map(section => section.address),
  )
})

test('a whole cited article is shown alone', () => {
  const excerpt = excerptOf('art:18', investorDuties)

  expect(outline(excerpt)).toEqual(investorDuties.map(section => section.address))
  expect(excerpt.includesSiblings).toBe(false)
})

test('a unit without siblings is shown with its ancestors and nothing to emphasise', () => {
  const excerpt = excerptOf('par:12/ust:1', [
    unit('par:12', null),
    unit('par:12/ust:1', 'Budynek należy sytuować w odległości od granicy.'),
  ])

  expect(outline(excerpt)).toEqual(['par:12', 'par:12/ust:1'])
  expect(excerpt.includesSiblings).toBe(false)
})

test('repealed units are shown among siblings without counting towards their length', () => {
  const excerpt = excerptOf('art:20/ust:1/pkt:2', [
    unit('art:20', null),
    unit('art:20/ust:1', 'Do podstawowych obowiązków projektanta należy:'),
    unit('art:20/ust:1/pkt:1', 'opracowanie projektu budowlanego;'),
    unit('art:20/ust:1/pkt:1a', longPoint, repealedSection),
    unit('art:20/ust:1/pkt:2', 'uzyskanie wymaganych opinii;'),
  ])

  expect(outline(excerpt)).toEqual([
    'art:20',
    'art:20/ust:1',
    'art:20/ust:1/pkt:1',
    'art:20/ust:1/pkt:1a',
    'art:20/ust:1/pkt:2',
  ])
  expect(excerpt.includesSiblings).toBe(true)
})

test('an enumeration with a table is omitted however short its text', () => {
  const table = Schema.decodeUnknownSync(RichContent)({
    version: 1,
    doc: {
      type: 'doc',
      content: [
        {
          type: 'table',
          content: [
            {
              type: 'tableRow',
              content: [{ type: 'tableCell', content: [{ type: 'paragraph' }] }],
            },
          ],
        },
      ],
    },
  })

  expect(
    outline(
      excerptOf('par:12/ust:1/pkt:1', [
        unit('par:12', null),
        unit('par:12/ust:1', 'Odległość nie mniejsza niż:'),
        unit('par:12/ust:1/pkt:1', '4 m;'),
        unit('par:12/ust:1/pkt:2', null, 'in_force', table),
      ]),
    ),
  ).toEqual(['par:12', 'par:12/ust:1', 'par:12/ust:1/pkt:1', '[…] in par:12/ust:1'])
})

test('a unit missing from the edition has no excerpt', () => {
  expect(outline(excerptOf('art:99', investorDuties))).toEqual([])
})
