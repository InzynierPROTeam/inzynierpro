import type { WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import {
  workStatusDismissed,
  workStatusDone,
  workStatusInProgress,
  workStatusMerged,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { Match } from 'effect'
import { ActionMenu } from '~admin/components/ActionMenu'
import { m } from '~admin/paraglide/messages.js'

import { StartWorkItem } from './StartWorkItem'

type EditionReviewActionsProps = { item: WorkItem }

export const EditionReviewActions = ({ item }: EditionReviewActionsProps) =>
  Match.value(item.status).pipe(
    Match.when(workStatusOpen, () => (
      <ActionMenu label={m['work.taskOptions']()}>
        <StartWorkItem id={item.id} />
      </ActionMenu>
    )),
    Match.whenOr(
      workStatusInProgress,
      workStatusDone,
      workStatusDismissed,
      workStatusMerged,
      () => null,
    ),
    Match.exhaustive,
  )
