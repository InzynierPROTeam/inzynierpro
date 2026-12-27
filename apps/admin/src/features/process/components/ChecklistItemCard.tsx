import { ChecklistItemPayload } from '@inzpro/api-contracts/modules/admin-process/requests'
import type {
  ManagedChecklistItem,
  ManagedProcessStage,
} from '@inzpro/api-contracts/modules/admin-process/responses'
import { Schema } from 'effect'
import { RecordActions } from '~admin/features/chambers/components/RecordActions'
import { RecordCard } from '~admin/features/chambers/components/RecordCard'
import { m } from '~admin/paraglide/messages.js'

import { useCheckChecklistItemMutation } from '../hooks/useCheckChecklistItemMutation'
import { useEditChecklistItemMutation } from '../hooks/useEditChecklistItemMutation'
import { ChecklistItemForm } from './ChecklistItemForm'

type ChecklistItemCardProps = {
  item: ManagedChecklistItem
  stages: ReadonlyArray<ManagedProcessStage>
}

export const ChecklistItemCard = ({ item, stages }: ChecklistItemCardProps) => {
  const edit = useEditChecklistItemMutation()
  const check = useCheckChecklistItemMutation()
  const params = { itemId: item.id }

  return (
    <RecordCard
      title={`${item.sortOrder}. ${item.text}`}
      summary={stages.find(({ id }) => id === item.stageId)?.name ?? m['process.noStage']()}
      published={item.published}
      checkedAt={item.checkedAt}
      actions={
        <RecordActions
          name={item.text}
          pending={check.isPending}
          check={() => check.mutateAsync({ params })}
        />
      }
    >
      <ChecklistItemForm
        item={item}
        stages={stages}
        pending={edit.isPending}
        save={async entry =>
          edit.mutateAsync({ params, payload: Schema.decodeSync(ChecklistItemPayload)(entry) })
        }
      />
    </RecordCard>
  )
}
