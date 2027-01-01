import { type Permission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  RecalledQuestionPosition,
  RecalledQuestionSetId,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option } from 'effect'
import { CandidateConversions, WorkItems } from '~backend/modules/editorial-work/public.js'
import { idOf, itemIdOf, itemOf } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'
import {
  OralQuestionDrafts,
  WrittenQuestionDrafts,
} from '~backend/modules/learning-content/public.js'
import { StaffAccess, StaffChanges, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

export const actorId = UserId.make(idOf(9))
export const itemId = itemIdOf(1)
export const writtenQuestionId = WrittenQuestionId.make(idOf(2))
export const writtenRevisionId = QuestionRevisionId.make(idOf(3))
export const oralQuestionId = OralQuestionId.make(idOf(4))
export const oralRevisionId = OralRevisionId.make(idOf(5))

export const recall = {
  itemId,
  sourceId: RecalledQuestionSetId.make(idOf(6)),
  position: RecalledQuestionPosition.make(1),
}

export const version = QuestionDraftVersion.make(1)

export const writtenQuestion = {
  documentId: ReferenceDocumentId.make(idOf(7)),
  body: 'Pytanie',
  answers: [],
  explanation: paragraphs('Wyjaśnienie.'),
  references: [],
}

export const oralQuestion = {
  categoryId: OralQuestionCategoryId.make(idOf(8)),
  body: paragraphs('Pytanie'),
  answer: paragraphs('Odpowiedź.'),
  references: [],
}

const written = { questionId: writtenQuestionId, revisionId: writtenRevisionId, version }
const oral = { questionId: oralQuestionId, revisionId: oralRevisionId, version }

export const publishingStubs = ({
  handlesWork = true,
  published = true,
}: { handlesWork?: boolean; published?: boolean } = {}) => {
  const { entries, note, transaction } = makeJournal()

  const allow = (permission: Permission) =>
    note(`require ${permission}`).pipe(
      Effect.andThen(
        handlesWork || permission !== workItemsHandlePermission
          ? Effect.void
          : Effect.fail(new StaffPermissionMissing({ permission })),
      ),
    )

  const layer = Layer.mergeAll(
    transaction,
    Layer.mock(StaffAccess)({ require: (_, permission) => allow(permission) }),
    Layer.mock(StaffChanges)({
      lockAccess: note('lock access'),
      record: activity => note(`record ${activity.operation}`),
      perform: (_, permission, operation, changeOf) =>
        allow(permission).pipe(
          Effect.andThen(operation),
          Effect.tap(result => note(`record ${changeOf(result).operation}`)),
        ),
    }),
    Layer.mock(WorkItems)({
      lock: () => note('lock item').pipe(Effect.as(itemOf())),
      apply: (_, item, command) => note(command._tag).pipe(Effect.as(item)),
      publishFix: (_, { revisionId }) =>
        note(`publish fix ${revisionId}`).pipe(Effect.as(Option.some(itemId))),
    }),
    Layer.mock(CandidateConversions)({
      revert: (_, removedIds) => note(`revert ${removedIds.join(' ')}`),
    }),
    Layer.mock(WrittenQuestionDrafts)({
      discard: () => note('discard').pipe(Effect.as({ questionRemoved: !published })),
      create: (_, __, origin) => note(`create ${origin}`).pipe(Effect.as(written)),
      open: () => note('open').pipe(Effect.as(written)),
      publish: () => note('publish'),
    }),
    Layer.mock(OralQuestionDrafts)({
      discard: () => note('discard').pipe(Effect.as({ questionRemoved: !published })),
      create: (_, __, origin) => note(`create ${origin}`).pipe(Effect.as(oral)),
      open: () => note('open').pipe(Effect.as(oral)),
      publish: () => note('publish'),
    }),
  )

  return { entries, layer }
}
