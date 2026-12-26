import { ExamBlueprintPayload } from '@inzpro/api-contracts/modules/exam-blueprints/requests'
import type { ManagedExamBlueprints } from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { maxExamSectionNameLength } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Schema } from 'effect'
import { requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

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

const positiveNumber = () =>
  Schema.String.check(
    Schema.isPattern(/^[1-9][0-9]{0,4}$/, { message: m['mockExamBlueprints.positiveNumber']() }),
  )

export const blueprintFormSchema = () =>
  Schema.Struct({
    durationMinutes: positiveNumber(),
    passThreshold: positiveNumber(),
    sections: Schema.mutable(
      Schema.Array(
        Schema.Struct({
          key: Schema.Finite,
          name: requiredText(maxExamSectionNameLength, m['mockExamBlueprints.nameRequired']()),
          questionCount: positiveNumber(),
          documentIds: Schema.Array(ReferenceDocumentId),
        }),
      ),
    ),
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
