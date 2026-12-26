import { ExamBlueprintPayload } from '@inzpro/api-contracts/modules/exam-blueprints/requests'
import type { ManagedExamBlueprints } from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'

export type BlueprintSectionValue = {
  key: number
  name: string
  questionCount: string
  documentIds: ReadonlyArray<ReferenceDocumentId>
}

export type BlueprintFormValue = {
  durationMinutes: string
  passThreshold: string
  sections: Array<BlueprintSectionValue>
}

let issuedKeys = 0

export const emptySection = (): BlueprintSectionValue => ({
  key: ++issuedKeys,
  name: '',
  questionCount: '',
  documentIds: [],
})

export const toFormValue = (
  blueprint?: ManagedExamBlueprints['blueprints'][number],
): BlueprintFormValue => ({
  durationMinutes: blueprint ? String(blueprint.durationMinutes) : '',
  passThreshold: blueprint ? String(blueprint.passThreshold) : '',
  sections: blueprint
    ? blueprint.sections.map(section => ({
        ...emptySection(),
        name: section.name,
        questionCount: String(section.questionCount),
        documentIds: section.documents.map(({ id }) => id),
      }))
    : [emptySection()],
})

export const toPayload = (value: BlueprintFormValue) =>
  Schema.decodeSync(ExamBlueprintPayload)({
    durationMinutes: Number(value.durationMinutes),
    passThreshold: Number(value.passThreshold),
    sections: value.sections.map(section => ({
      name: section.name.trim(),
      questionCount: Number(section.questionCount),
      documentIds: section.documentIds,
    })),
  })

export const selectableDocuments = (
  documents: ManagedExamBlueprints['documents'],
  pathIds: ManagedExamBlueprints['blueprints'][number]['pathIds'],
  chosen: ReadonlyArray<ReferenceDocumentId>,
) =>
  documents.filter(
    document =>
      chosen.includes(document.id) || pathIds.every(pathId => document.pathIds.includes(pathId)),
  )
