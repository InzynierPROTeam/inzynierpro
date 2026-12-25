import { Effect, Layer, Option } from 'effect'
import { WorkItemNotFound, WorkItems } from '~backend/modules/editorial-work/public.js'
import { editor, staffChanges } from '~backend/modules/editorial-work/testing/WorkItemPorts.js'
import {
  appSource,
  idOf,
  itemIdOf,
  itemOf,
  reportSource,
} from '~backend/modules/editorial-work/testing/WorkItemSamples.js'
import { SubmissionOutcomes, SubmissionRedactions } from '~backend/modules/submissions/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

export const actorId = editor
export const itemId = itemIdOf(1)
export const targetId = itemIdOf(2)
export const redactionId = idOf(70)

export const items = [
  itemOf({ id: itemId, sources: [reportSource, appSource] }),
  itemOf({ id: targetId, status: 'in_progress' }),
]

type Options = { readonly redactable?: boolean }

export const processingStubs = ({ redactable = true }: Options = {}) => {
  const journal = makeJournal()
  const { entries, note } = journal

  const layer = Layer.mergeAll(
    journal.transaction,
    staffChanges(journal),
    Layer.mock(WorkItems)({
      lock: id =>
        note(`lock ${id}`).pipe(
          Effect.andThen(Effect.fromNullishOr(items.find(item => item.id === id))),
          Effect.mapError(() => new WorkItemNotFound()),
        ),
      apply: (_, item, command) => note(command._tag).pipe(Effect.as(item)),
    }),
    Layer.mock(SubmissionOutcomes)({
      apply: outcomes =>
        note(
          `outcomes ${outcomes.map(({ submission, status }) => `${submission.type}:${status}`).join(' ')}`,
        ),
    }),
    Layer.mock(SubmissionRedactions)({
      redact: (_, __, submission, { field }) =>
        note(`redact ${submission.type} ${field}`).pipe(
          Effect.as(redactable ? Option.some(redactionId) : Option.none()),
        ),
      restore: () =>
        note('restore').pipe(
          Effect.as(
            redactable
              ? Option.some({ sourceId: reportSource.id, position: 1, field: 'comment' as const })
              : Option.none(),
          ),
        ),
      move: (from, to, submission) =>
        note(
          `move redactions ${from} ${to} ${Option.match(submission, { onNone: () => 'all', onSome: ({ type }) => type })}`,
        ),
    }),
  )

  return { entries, layer }
}
