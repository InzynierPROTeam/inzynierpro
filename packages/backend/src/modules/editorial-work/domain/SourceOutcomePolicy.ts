import {
  type EditorReply,
  inReviewSubmission,
  receivedSubmission,
  rejectedSubmission,
  resolvedSubmission,
  type SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import {
  type WorkStatus,
  workStatusDismissed,
  workStatusDone,
  workStatusInProgress,
} from '@inzpro/domain/modules/work-items/work-item'
import { Array as Arr, Option } from 'effect'

import type { WorkItem, WorkSourceRef } from './WorkItem.js'
import type { ReplyOverride } from './WorkItemDecider.js'
import { answersSubmissions } from './WorkItemKinds.js'

export type SourceOutcome = {
  readonly source: WorkSourceRef
  readonly status: SubmissionStatus
  readonly reply: Option.Option<EditorReply>
}

const submissionStatusByWorkStatus = {
  open: receivedSubmission,
  in_progress: inReviewSubmission,
  done: resolvedSubmission,
  dismissed: rejectedSubmission,
} as const satisfies Record<Exclude<WorkStatus, 'merged'>, SubmissionStatus>

export const statusOutcomes = (
  item: WorkItem,
  status: Exclude<WorkStatus, 'merged'>,
  reply: Option.Option<EditorReply>,
  overrides: ReadonlyArray<ReplyOverride>,
): ReadonlyArray<SourceOutcome> => {
  const closing = status === workStatusDone || status === workStatusDismissed

  if (closing && !answersSubmissions(item.kind, item.sources.length)) {
    return []
  }

  return item.sources.map(({ type, id }) => ({
    source: { type, id },
    status: submissionStatusByWorkStatus[status],
    reply: Option.match(
      Arr.findFirst(overrides, override => override.sourceId === id),
      { onNone: () => reply, onSome: override => Option.some(override.reply) },
    ),
  }))
}

export const transferOutcomes = (
  sources: ReadonlyArray<WorkSourceRef>,
  to: WorkItem,
): ReadonlyArray<SourceOutcome> =>
  sources.map(({ type, id }) => ({
    source: { type, id },
    status: to.status === workStatusInProgress ? inReviewSubmission : receivedSubmission,
    reply: Option.none(),
  }))

export const detachOutcome = ({ type, id }: WorkSourceRef, reply: EditorReply): SourceOutcome => ({
  source: { type, id },
  status: rejectedSubmission,
  reply: Option.some(reply),
})
