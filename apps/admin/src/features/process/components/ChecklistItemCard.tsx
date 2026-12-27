import type {
  ManagedChecklistItem,
  ManagedProcessStage,
} from '@inzpro/api-contracts/modules/admin-process/responses'
import { Link } from '@tanstack/react-router'
import { EditRecordLink } from '~admin/features/chambers/components/EditRecordLink'
import { RecordActions } from '~admin/features/chambers/components/RecordActions'
import { RecordCard } from '~admin/features/chambers/components/RecordCard'
import { m } from '~admin/paraglide/messages.js'

import { useCheckChecklistItemMutation } from '../hooks/useCheckChecklistItemMutation'
import { processRouteApi } from '../utils'

type ChecklistItemCardProps = {
  item: ManagedChecklistItem
  stages: ReadonlyArray<ManagedProcessStage>
}

export const ChecklistItemCard = ({ item, stages }: ChecklistItemCardProps) => {
  const routeParams = processRouteApi.useParams()
  const check = useCheckChecklistItemMutation()
  const params = { itemId: item.id }

  return (
    <RecordCard
      title={`${item.sortOrder}. ${item.text}`}
      summary={stages.find(({ id }) => id === item.stageId)?.name ?? m['process.noStage']()}
      published={item.published}
      checkedAt={item.checkedAt}
      actions={
        <>
          <EditRecordLink
            link={
              <Link
                to="/chamber-process/$generalChamberId/items/$itemId"
                params={{ ...routeParams, itemId: item.id }}
              />
            }
          />
          <RecordActions
            name={item.text}
            pending={check.isPending}
            check={() => check.mutateAsync({ params })}
          />
        </>
      }
    />
  )
}
