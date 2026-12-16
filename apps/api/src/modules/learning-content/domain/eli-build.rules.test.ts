import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { Option, Schema } from 'effect'
import { expect, test } from 'vitest'

import { EliBuildWarning } from './eli-build.model.js'
import { warningIdentity, compareEliSections, validateEliSections } from './eli-build.rules.js'
import { DocumentSection } from './reference-document.model.js'

const section = (address: string, marker: string | null = null) =>
  Schema.decodeSync(DocumentSection)({
    address,
    parentAddress: null,
    title: null,
    marker,
    status: 'in_force',
    content: null,
  })

test('checks gaps after letter suffixes, emptiness and a count from the PDF', () => {
  const sections = ['art:1', 'art:1_1', 'art:1_2', 'art:1a', 'art:1c', 'art:2', 'art:4'].map(
    address => section(address),
  )

  const result = validateEliSections(sections, Option.some(8))

  expect(result).toMatchObject({
    warnings: expect.arrayContaining([
      {
        resolutionAddress: Option.none(),
        handled: false,
        kind: 'numbering_gap',
        address: Option.some('art:1c'),
      },
      {
        resolutionAddress: Option.none(),
        handled: false,
        kind: 'numbering_gap',
        address: Option.some('art:4'),
      },
      {
        resolutionAddress: Option.none(),
        handled: false,
        kind: 'empty_unit',
        address: Option.some('art:1'),
      },
      {
        resolutionAddress: Option.none(),
        handled: false,
        kind: 'article_count_mismatch',
        address: Option.none(),
      },
    ]),
  })
  expect(result.warnings).not.toContainEqual({
    resolutionAddress: Option.none(),
    handled: false,
    kind: 'numbering_gap',
    address: Option.some('art:2'),
  })
})

test('detects an address shared by two imported units', () => {
  const duplicate = section('art:1')
  expect(validateEliSections([duplicate, duplicate], Option.some(2)).duplicate).toEqual(
    Option.some('art:1'),
  )
})

test('compares by stable address and detects content or display changes', () => {
  const editionId = DocumentEditionId.make('018fd208-f303-734c-98fa-0d8cbd2fafdb')
  const same = section('art:1')
  const previous = [same, section('art:2'), section('art:3')]
  const next = [section('art:1'), section('art:2', 'Art. 2.'), section('art:4')]

  expect(compareEliSections(editionId, previous, next)).toEqual({
    previousEditionId: editionId,
    added: ['art:4'],
    changed: ['art:2'],
    removed: ['art:3'],
  })
})

test('checks Roman-numbered divisions in source order', () => {
  const sections = ['cz:i', 'cz:ii', 'cz:iv'].map(address => section(address))
  const { warnings } = validateEliSections(sections, Option.none())

  expect(warnings.filter(warning => warning.kind === 'numbering_gap')).toEqual([
    {
      resolutionAddress: Option.none(),
      handled: false,
      kind: 'numbering_gap',
      address: Option.some('cz:iv'),
    },
  ])
})

test('an inserted sibling does not change the remaining units', () => {
  const editionId = DocumentEditionId.make('018fd208-f303-734c-98fa-0d8cbd2fafdb')
  const previous = ['art:1', 'art:2', 'art:3'].map(address => section(address))
  const next = ['art:1', 'art:1a', 'art:2', 'art:3'].map(address => section(address))

  expect(compareEliSections(editionId, previous, next)).toEqual({
    previousEditionId: editionId,
    added: ['art:1a'],
    changed: [],
    removed: [],
  })
})

test('warning identity tracks the unit and instruction independently of resolution', () => {
  const warning = Schema.decodeSync(EliBuildWarning)({ kind: 'empty_unit', address: 'art:1' })
  expect(warning.handled).toBe(false)
  const key = warningIdentity(warning)
  expect(warningIdentity({ ...warning, handled: true })).toBe(key)
  expect(warningIdentity({ ...warning, address: Option.some(section('art:2').address) })).not.toBe(
    key,
  )
  expect(warningIdentity({ ...warning, instruction: 'Zmiana' })).not.toBe(key)
})
