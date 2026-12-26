import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  documentWithoutQuestionsAdvisory,
  invalidatedBlueprintAdvisory,
  outsidePartialScopeAdvisory,
  type SyllabusAdvisory,
} from '@inzpro/domain/modules/learning-content/syllabus'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option } from 'effect'
import type { PlannedPathScope } from '~backend/modules/sources/public.js'

export type PathQuestion = {
  readonly questionId: WrittenQuestionId
  readonly documentId: ReferenceDocumentId
  readonly assigned: boolean
  readonly essential: ReadonlyArray<DocumentSectionAddress>
}

export type BlueprintSection = {
  readonly name: string
  readonly questionCount: number
  readonly documentIds: ReadonlyArray<ReferenceDocumentId>
}

export type SyllabusAdvice = {
  readonly advisory: SyllabusAdvisory
  readonly pathId: QualificationPathId
  readonly documentId: Option.Option<ReferenceDocumentId>
  readonly section: Option.Option<string>
  readonly questionIds: ReadonlyArray<WrittenQuestionId>
}

const isWithin = (address: string, unit: string) =>
  address === unit || address.startsWith(`${unit}/`)

export const advisories = (
  path: Pick<PlannedPathScope, 'pathId' | 'documents' | 'addedDocumentIds'>,
  questions: ReadonlyArray<PathQuestion>,
  sections: ReadonlyArray<BlueprintSection>,
): ReadonlyArray<SyllabusAdvice> => {
  const { pathId } = path
  const added = new Set(path.addedDocumentIds)
  const listed = new Set(path.documents.map(document => document.documentId))

  const eligible = questions.filter(
    question =>
      listed.has(question.documentId) && (question.assigned || added.has(question.documentId)),
  )

  return [
    ...path.documents.flatMap((document): ReadonlyArray<SyllabusAdvice> => {
      const asked = eligible.filter(question => question.documentId === document.documentId)

      if (asked.length === 0) {
        return [
          {
            advisory: documentWithoutQuestionsAdvisory,
            pathId,
            documentId: Option.some(document.documentId),
            section: Option.none(),
            questionIds: [],
          },
        ]
      }

      const outside =
        document.coveredUnits.length === 0
          ? []
          : asked.filter(question =>
              question.essential.some(
                address => !document.coveredUnits.some(unit => isWithin(address, unit)),
              ),
            )

      return outside.length === 0
        ? []
        : [
            {
              advisory: outsidePartialScopeAdvisory,
              pathId,
              documentId: Option.some(document.documentId),
              section: Option.none(),
              questionIds: outside.map(question => question.questionId),
            },
          ]
    }),
    ...sections.flatMap(section => {
      const documents = new Set(section.documentIds)
      const available = eligible.filter(question => documents.has(question.documentId))

      return available.length < section.questionCount
        ? [
            {
              advisory: invalidatedBlueprintAdvisory,
              pathId,
              documentId: Option.none(),
              section: Option.some(section.name),
              questionIds: [],
            },
          ]
        : []
    }),
  ]
}
