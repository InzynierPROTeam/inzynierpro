import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Option, Schema } from 'effect'
import { expect, test } from 'vitest'

import { compareEditionFragments } from './edition-impact.rules.js'
import { DocumentSection } from './reference-document.model.js'

const editionId = DocumentEditionId.make('21000000-0000-7000-8000-000000000001')

const section = (address: string) =>
  Schema.decodeSync(DocumentSection)({
    address,
    parentAddress: null,
    title: null,
    marker: null,
    status: 'in_force',
    content: null,
  })

test('compares a recorded relocation in the opposite direction', () => {
  const fragments = compareEditionFragments(
    editionId,
    [section('art:4')],
    [section('art:3')],
    [],
    [
      {
        fromAddress: Schema.decodeSync(DocumentSectionAddress)('art:3'),
        toAddress: Schema.decodeSync(DocumentSectionAddress)('art:4'),
        reason: 'Moved to article 4.',
      },
    ],
  )

  expect(fragments).toEqual([
    { beforeAddress: Option.some('art:4'), afterAddress: Option.some('art:3') },
  ])
})

test('keeps an unrelated added address separate from a preserved unit', () => {
  const fragments = compareEditionFragments(
    editionId,
    [section('art:4')],
    [section('art:3'), section('art:4')],
    [],
    [],
  )

  expect(fragments).toEqual([{ beforeAddress: Option.none(), afterAddress: Option.some('art:3') }])
})
