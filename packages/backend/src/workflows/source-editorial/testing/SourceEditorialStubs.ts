import type { Permission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliBuildId, EliUnitCount } from '@inzpro/domain/modules/learning-content/eli-build'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Layer, Option } from 'effect'
import {
  type FragmentAddresses,
  type ReferenceCheck,
  ReferenceCheckRecords,
  ReferenceChecks,
  type WorkItem,
  WorkItemCommand,
  WorkItems,
} from '~backend/modules/editorial-work/public.js'
import { idOf, itemIdOf, itemOf } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'
import { EditionComparisons, type EditionReviews } from '~backend/modules/sources/public.js'
import { StaffAccess, StaffChanges, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

export const actorId = UserId.make(idOf(9))
export const itemId = itemIdOf(1)
export const fromEditionId = DocumentEditionId.make(idOf(2))
export const toEditionId = DocumentEditionId.make(idOf(3))
export const documentId = ReferenceDocumentId.make(idOf(4))
export const editions = { fromEditionId, toEditionId }

export const firstAddress = DocumentSectionAddress.make('art:1')
export const secondAddress = DocumentSectionAddress.make('art:2')

export const fragmentAt = (address: DocumentSectionAddress): FragmentAddresses => ({
  beforeAddress: Option.some(address),
  afterAddress: Option.some(address),
})

export const checkOf = (changes: Partial<ReferenceCheck> = {}): ReferenceCheck => ({
  ...editions,
  questionKind: writtenQuestionRevision,
  questionId: idOf(5),
  revisionId: idOf(6),
  itemId,
  fragments: [fragmentAt(firstAddress)],
  ...changes,
})

export const referenceItem = (changes: Partial<WorkItem> = {}) =>
  itemOf({ kind: 'reference_check', ...changes })

export type SourceEditorialState = {
  readonly permitted?: boolean
  readonly check?: Option.Option<ReferenceCheck>
  readonly items?: ReadonlyArray<WorkItem>
  readonly isRevisionCurrent?: boolean
  readonly published?: boolean
  readonly changed?: ReadonlyArray<FragmentAddresses>
  readonly cited?: ReadonlyArray<DocumentSectionAddress>
  readonly active?: ReadonlyArray<ReferenceCheck>
  readonly decided?: ReadonlyArray<FragmentAddresses>
}

export const sourceEditorialStubs = ({
  permitted = true,
  check = Option.some(checkOf()),
  items = [referenceItem()],
  isRevisionCurrent = true,
  published = true,
  changed = [fragmentAt(firstAddress)],
  cited = [firstAddress],
  active = [checkOf()],
  decided = [],
}: SourceEditorialState = {}) => {
  const { entries, note, transaction } = makeJournal()
  const decisions = [...decided]

  const allow = (permission: Permission) =>
    note(`require ${permission}`).pipe(
      Effect.andThen(
        permitted ? Effect.void : Effect.fail(new StaffPermissionMissing({ permission })),
      ),
    )

  const layer = Layer.mergeAll(
    transaction,
    Layer.mock(StaffAccess)({ require: (_, permission) => allow(permission) }),
    Layer.mock(StaffChanges)({
      lockAccess: note('lock staff access'),
      perform: (_, permission, operation, changeOf) =>
        allow(permission).pipe(
          Effect.andThen(operation),
          Effect.tap(result => note(`record ${changeOf(result).operation}`)),
        ),
    }),
    Layer.mock(EditionComparisons)({
      compare: () => note('compare').pipe(Effect.as({ documentId, published, fragments: changed })),
    }),
    Layer.mock(ReferenceCheckRecords)({
      find: () => note('find check').pipe(Effect.as(check)),
      isRevisionCurrent: () => Effect.succeed(isRevisionCurrent),
      essentialAddresses: () => Effect.succeed(cited),
      decisions: () =>
        Effect.sync(() =>
          decisions.map((fragment, index) => ({
            ...fragment,
            id: idOf(index + 20),
            itemId,
            reasoning: 'Bez wpływu.',
          })),
        ),
    }),
    Layer.mock(ReferenceChecks)({
      register: registration => note(`register ${registration.fragments.length}`),
      lockActive: () => note('lock active checks').pipe(Effect.as(active)),
      addDecision: (_, fragment) =>
        note('add decision').pipe(Effect.andThen(Effect.sync(() => void decisions.push(fragment)))),
      addVerification: () => note('add verification'),
    }),
    Layer.mock(WorkItems)({
      lock: id =>
        note(`lock ${id}`).pipe(Effect.as(items.find(item => item.id === id) ?? itemOf())),
      apply: (_, item, command) =>
        note(
          [
            command._tag,
            item.id,
            ...(WorkItemCommand.$is('Settle')(command) ? Option.toArray(command.reason) : []),
          ].join(' '),
        ).pipe(Effect.as(item)),
    }),
  )

  return { entries, layer }
}

export const refusalOf = <A, E extends { readonly _tag: string }, R>(
  operation: Effect.Effect<A, E, R>,
) => Effect.map(Effect.flip(operation), ({ _tag }) => _tag)

export const buildId = EliBuildId.make(idOf(30))

export const editionReview: Effect.Success<ReturnType<typeof EditionReviews.Service.read>> = {
  editionId: toEditionId,
  buildId,
  label: '2025',
  unitCount: EliUnitCount.make(2),
  amendingActs: [],
  addedCount: Option.none(),
  changedCount: Option.some(EliUnitCount.make(1)),
  removedCount: Option.none(),
  warnings: [],
}
