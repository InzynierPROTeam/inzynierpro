import { describe, expect, it } from '@effect/vitest'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option } from 'effect'

import { actItem, documentItem } from '../../testing/SyllabusSamples.js'
import * as SyllabusScopeRules from './SyllabusScopeRules.js'

const id = (value: number) =>
  ReferenceDocumentId.make(`0198a000-0000-7000-8000-00000000070${value}`)

const otherPath = QualificationPathId.make('0198a000-0000-7000-8000-000000000799')

const edition = DocumentEditionId.make('0198a000-0000-7000-8000-000000000790')

const scoped = (value: number): SyllabusScopeRules.ScopeDocument => ({
  documentId: id(value),
  editionId: Option.none(),
  depth: Option.none(),
  partialScope: Option.none(),
  coveredUnits: [],
})

const ids = (documents: ReadonlyArray<SyllabusScopeRules.ScopeDocument>) =>
  documents.map(document => document.documentId)

describe('SyllabusScopeRules', () => {
  it('lists the documents of each path in list order with the depth of that path', () => {
    const actPath = actItem.paths[0]!.pathId

    const plans = SyllabusScopeRules.listedByPath(
      [
        {
          ...actItem,
          paths: [
            { pathId: actPath, depth: Option.some('general') },
            { pathId: otherPath, depth: Option.some('detailed') },
          ],
        },
        documentItem,
      ],
      item =>
        Option.some(
          item.target.kind === 'act'
            ? { documentId: id(1), editionId: Option.some(edition) }
            : { documentId: id(2), editionId: Option.none() },
        ),
    )

    expect(ids(plans.get(actPath) ?? [])).toEqual([id(1), id(2)])
    expect(plans.get(otherPath)).toEqual([
      { ...scoped(1), editionId: Option.some(edition), depth: Option.some('detailed') },
    ])
  })

  it('names a document listed twice once', () => {
    const plans = SyllabusScopeRules.listedByPath([documentItem, documentItem], () =>
      Option.some({ documentId: id(1), editionId: Option.none() }),
    )

    expect([...plans.values()].map(ids)).toEqual([[id(1)]])
  })

  it('leaves out an item whose document is not known yet', () => {
    expect(SyllabusScopeRules.listedByPath([documentItem], () => Option.none()).size).toBe(0)
  })

  it('takes the list order when the path had no documents', () => {
    expect(ids(SyllabusScopeRules.merge([], [scoped(2), scoped(1)]))).toEqual([id(2), id(1)])
  })

  it('keeps the order of the documents that stay and places new ones at their list position', () => {
    const merged = SyllabusScopeRules.merge(
      [scoped(3), scoped(1), scoped(4)],
      [scoped(5), scoped(1), scoped(2), scoped(3)],
    )

    expect(ids(merged)).toEqual([id(5), id(3), id(1), id(2)])
  })

  it('takes the new details of a document that stays', () => {
    const listed = { ...scoped(1), editionId: Option.some(edition) }

    expect(SyllabusScopeRules.merge([scoped(1)], [listed])).toEqual([listed])
  })
})
