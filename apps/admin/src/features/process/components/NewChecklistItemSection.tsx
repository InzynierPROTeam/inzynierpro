import { ChecklistItemPayload } from '@inzpro/api-contracts/modules/admin-process/requests'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { useCreateChecklistItemMutation } from '../hooks/useCreateChecklistItemMutation'
import { nextOrder } from '../lib/next-order'
import { ChecklistItemForm } from './ChecklistItemForm'
import { ManagedProcessData } from './ManagedProcessData'

const route = getRouteApi('/_authenticated/_staff/chambers/process/$generalChamberId_/add-item')

export const NewChecklistItemSection = () => {
  const params = route.useParams()
  const navigate = useNavigate()
  const create = useCreateChecklistItemMutation()

  return (
    <section className="app-layout-section max-w-3xl gap-6">
      <BackLink fallback={{ to: '/chambers/process/$generalChamberId', params }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['process.addItem']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <ManagedProcessData params={params}>
        {({ stages, checklistItems }) => (
          <ChecklistItemForm
            stages={stages}
            defaultOrder={nextOrder(checklistItems)}
            pending={create.isPending}
            save={async entry => {
              await create.mutateAsync({
                params,
                payload: Schema.decodeSync(ChecklistItemPayload)(entry),
              })
              await navigate({ to: '/chambers/process/$generalChamberId', params })
            }}
          />
        )}
      </ManagedProcessData>
    </section>
  )
}
