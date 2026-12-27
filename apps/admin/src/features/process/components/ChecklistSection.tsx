import { ChecklistItemPayload } from '@inzpro/api-contracts/modules/admin-process/requests'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { useCreateChecklistItemMutation } from '../hooks/useCreateChecklistItemMutation'
import { processRouteApi } from '../utils'
import { AddRecord } from './AddRecord'
import { ChecklistItemCard } from './ChecklistItemCard'
import { ChecklistItemForm } from './ChecklistItemForm'
import { ManagedProcessData } from './ManagedProcessData'

export const ChecklistSection = () => {
  const params = processRouteApi.useParams()
  const create = useCreateChecklistItemMutation()

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className="text-lg font-medium">{m['process.checklist']()}</h2>
      <ManagedProcessData>
        {({ stages, checklistItems }) => (
          <div className="flex min-w-0 flex-col gap-4">
            <ul className="flex min-w-0 flex-col gap-3">
              {checklistItems.map(item => (
                <ChecklistItemCard
                  key={item.id}
                  item={item}
                  stages={stages}
                />
              ))}
            </ul>
            <AddRecord label={m['process.addItem']()}>
              {close => (
                <ChecklistItemForm
                  stages={stages}
                  pending={create.isPending}
                  save={async entry => {
                    await create.mutateAsync({
                      params,
                      payload: Schema.decodeSync(ChecklistItemPayload)(entry),
                    })
                    close()
                  }}
                />
              )}
            </AddRecord>
          </div>
        )}
      </ManagedProcessData>
    </div>
  )
}
