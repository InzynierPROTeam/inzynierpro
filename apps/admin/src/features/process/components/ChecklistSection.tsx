import { Button } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { processRouteApi } from '../utils'
import { ChecklistItemCard } from './ChecklistItemCard'
import { ManagedProcessData } from './ManagedProcessData'

export const ChecklistSection = () => {
  const params = processRouteApi.useParams()

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className="text-lg font-medium">{m['process.checklist']()}</h2>
      <ManagedProcessData
        params={params}
        isDataEmpty={({ checklistItems }) => checklistItems.length === 0}
      >
        {({ stages, checklistItems }) => (
          <ul className="flex min-w-0 flex-col gap-3">
            {checklistItems.map(item => (
              <ChecklistItemCard
                key={item.id}
                item={item}
                stages={stages}
              />
            ))}
          </ul>
        )}
      </ManagedProcessData>
      <Button
        variant="outline"
        className="self-start"
        render={
          <Link
            to="/chambers/process/$generalChamberId/add-item"
            params={params}
          />
        }
      >
        <Plus />
        {m['process.addItem']()}
      </Button>
    </div>
  )
}
