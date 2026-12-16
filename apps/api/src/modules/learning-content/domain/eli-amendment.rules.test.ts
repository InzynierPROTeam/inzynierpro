import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { paragraphs, plainText } from '@inzpro/rich-content/rich-content'
import { Option } from 'effect'
import { expect, test } from 'vitest'

import { applyEliInstruction } from './eli-amendment.rules.js'
import type { DocumentSection } from './reference-document.model.js'

const address = DocumentSectionAddress.make('art:5')

const section: DocumentSection = {
  address,
  parentAddress: Option.none(),
  title: Option.none(),
  marker: Option.none(),
  status: 'in_force',
  content: Option.some(paragraphs('Ala ma kota.')),
}

test('replaces only the unique named words and preserves historic section addresses after repeal', () => {
  const change = applyEliInstruction([section], {
    operation: 'words',
    address,
    before: 'kota',
    after: 'psa',
  })

  expect(change?.[0]?.content.pipe(Option.map(plainText), Option.getOrNull)).toBe('Ala ma psa.')
  expect(applyEliInstruction(change!, { operation: 'repeal', address })).toEqual([
    expect.objectContaining({ address, status: 'repealed', content: Option.none() }),
  ])
  expect(
    applyEliInstruction([section], { operation: 'words', address, before: 'a', after: 'b' }),
  ).toBeUndefined()
})

test('an amendment cannot insert a part into a chapter', () => {
  const chapter = { ...section, address: DocumentSectionAddress.make('rozdz:1') }

  const part = {
    ...section,
    address: DocumentSectionAddress.make('cz:1'),
    parentAddress: Option.some(chapter.address),
  }

  expect(
    applyEliInstruction([chapter], { operation: 'add', address: part.address, units: [part] }),
  ).toBeUndefined()
})
