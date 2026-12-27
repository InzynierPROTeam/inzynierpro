import { describe, expect, it } from '@effect/vitest'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option } from 'effect'

import * as SyllabusAdvisoryPolicy from './SyllabusAdvisoryPolicy.js'

const pathId = QualificationPathId.make('0198a000-0000-7000-8000-000000000040')
const act = ReferenceDocumentId.make('0198a000-0000-7000-8000-000000000010')
const added = ReferenceDocumentId.make('0198a000-0000-7000-8000-000000000011')

const id = (value: number) => WrittenQuestionId.make(`0198a000-0000-7000-8000-00000000008${value}`)

const question = (
  value: number,
  documentId: ReferenceDocumentId,
  addresses: ReadonlyArray<string> = [],
  assigned = true,
): SyllabusAdvisoryPolicy.PathQuestion => ({
  questionId: id(value),
  documentId,
  assigned,
  essential: addresses.map(address => DocumentSectionAddress.make(address)),
})

const scoped = (documentId: ReferenceDocumentId, coveredUnits: ReadonlyArray<string> = []) => ({
  documentId,
  editionId: Option.none(),
  depth: Option.none(),
  partialScope: Option.none(),
  coveredUnits: coveredUnits.map(address => DocumentSectionAddress.make(address)),
})

const path = (documents: ReadonlyArray<ReturnType<typeof scoped>>) => ({
  pathId,
  documents,
  addedDocumentIds: [added],
})

describe('SyllabusAdvisoryPolicy', () => {
  it('warns about a document the path has no question for', () => {
    expect(
      SyllabusAdvisoryPolicy.advisories(
        path([scoped(act), scoped(added)]),
        [question(1, act, [], false), question(2, added, [], false)],
        [],
      ),
    ).toEqual([
      {
        advisory: 'documentWithoutQuestions',
        pathId,
        documentId: Option.some(act),
        section: Option.none(),
        questionIds: [],
      },
    ])
  })

  it('lists the questions whose essential references fall outside the covered units', () => {
    expect(
      SyllabusAdvisoryPolicy.advisories(
        path([scoped(act, ['art:1', 'art:2'])]),
        [
          question(1, act, ['art:1/ust:2']),
          question(2, act, ['art:12']),
          question(3, act, ['art:2', 'art:3']),
          question(4, act),
        ],
        [],
      ),
    ).toMatchObject([{ advisory: 'outsidePartialScope', questionIds: [id(2), id(3)] }])
  })

  it('names the blueprint sections the new scope cannot fill', () => {
    const section = (name: string, questionCount: number) => ({
      name,
      questionCount,
      documentIds: [act],
    })

    expect(
      SyllabusAdvisoryPolicy.advisories(
        path([scoped(act)]),
        [question(1, act)],
        [section('Law', 1), section('Practice', 2)],
      ),
    ).toEqual([
      {
        advisory: 'invalidatedBlueprint',
        pathId,
        documentId: Option.none(),
        section: Option.some('Practice'),
        questionIds: [],
      },
    ])
  })
})
