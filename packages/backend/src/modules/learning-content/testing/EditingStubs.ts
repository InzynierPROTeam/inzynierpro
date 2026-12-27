import type { Permission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import {
  OralCategoryPosition,
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option } from 'effect'
import { StaffChanges, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { ContentProposalRepository } from '../application/ports/ContentProposalRepository.js'
import type { KnowledgeCheck } from '../domain/knowledge-check/KnowledgeCheck.js'
import type {
  EditableOralQuestion,
  EditableWrittenQuestion,
  EssentialReference,
} from '../domain/QuestionDraft.js'

type StaffChange = ReturnType<
  Parameters<typeof StaffChanges.Service.perform<unknown, never, never>>[3]
>

const id = (number: number) => `40000000-0000-7000-8000-${String(number).padStart(12, '0')}`

export const actorId = UserId.make(id(1))
export const writtenId = WrittenQuestionId.make(id(2))
export const writtenRevisionId = QuestionRevisionId.make(id(3))

const proposalsAwaitingCheck = (awaiting: boolean) =>
  Layer.mock(ContentProposalRepository)({
    awaitsCompatibilityCheck: () => Effect.succeed(awaiting),
  })

export const noFlaggedProposals = proposalsAwaitingCheck(false)

export const flaggedProposals = proposalsAwaitingCheck(true)

export const writtenDraftId = QuestionRevisionId.make(id(4))
export const documentId = ReferenceDocumentId.make(id(5))
export const oralId = OralQuestionId.make(id(6))
export const oralRevisionId = OralRevisionId.make(id(7))
export const oralDraftId = OralRevisionId.make(id(8))
export const categoryId = OralQuestionCategoryId.make(id(9))
export const neighborId = OralQuestionId.make(id(10))
export const checkId = OralKnowledgeCheckId.make(id(11))
export const checkRevisionId = OralKnowledgeCheckRevisionId.make(id(12))
export const checkDraftId = OralKnowledgeCheckRevisionId.make(id(13))
export const firstPathId = QualificationPathId.make(id(14))
export const secondPathId = QualificationPathId.make(id(15))

export const version = QuestionDraftVersion.make(1)
export const explanation = paragraphs('Wyjaśnienie.')

const checkedEditionId = DocumentEditionId.make(id(16))

export const replacedEditionReference: EssentialReference = {
  position: QuestionReferencePosition.make(1),
  currentEditionId: Option.some(DocumentEditionId.make(id(17))),
  verifiedEditionId: Option.some(checkedEditionId),
  isCitedInCurrentEdition: true,
  isLocated: true,
}

const verified = { version, verified: true }

export const writtenQuestion: EditableWrittenQuestion = {
  id: writtenId,
  documentId,
  currentRevisionId: writtenRevisionId,
  substantiveRevisionId: writtenRevisionId,
  published: true,
  withdrawn: false,
  draft: Option.some({ ...verified, revisionId: writtenDraftId }),
}

export const oralQuestion: EditableOralQuestion = {
  id: oralId,
  categoryId,
  position: OralCategoryPosition.make(1),
  currentRevisionId: oralRevisionId,
  substantiveRevisionId: oralRevisionId,
  published: true,
  withdrawn: false,
  draft: Option.some({ ...verified, revisionId: oralDraftId }),
}

export const knowledgeCheck: KnowledgeCheck = {
  id: checkId,
  currentRevisionId: checkRevisionId,
  published: true,
  withdrawn: false,
  outdated: false,
  draft: Option.some({ revisionId: checkDraftId, version }),
}

export const makeRecorder = () => {
  const journal = makeJournal()
  const calls = new Map<string, ReadonlyArray<unknown>>()

  const answers =
    <A>(name: string, answer: A) =>
    (...args: ReadonlyArray<unknown>) =>
      journal.note(name).pipe(
        Effect.tap(() => Effect.sync(() => calls.set(name, args))),
        Effect.as(answer),
      )

  const noteChange = (change: StaffChange | Parameters<typeof StaffChanges.Service.record>[0]) =>
    journal.note(
      `activity ${change.operation} ${'resourceId' in change ? change.resourceId : 'none'}`,
    )

  const staff = ({ refused = false } = {}) =>
    Layer.merge(
      journal.transaction,
      Layer.mock(StaffChanges, {
        lockAccess: journal.note('lock access'),
        record: noteChange,
        perform: <A, E, R>(
          _: UserId,
          permission: Permission,
          operation: Effect.Effect<A, E, R>,
          changeOf: (result: A) => StaffChange,
        ) =>
          journal.note(`require ${permission}`).pipe(
            Effect.andThen(
              refused ? Effect.fail(new StaffPermissionMissing({ permission })) : Effect.void,
            ),
            Effect.andThen(operation),
            Effect.tap(result => noteChange(changeOf(result))),
          ),
      }),
    )

  return { entries: journal.entries, note: journal.note, calls, answers, staff }
}
