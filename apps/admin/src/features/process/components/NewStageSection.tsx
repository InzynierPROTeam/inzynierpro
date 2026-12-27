import { NewProcessStagePayload } from '@inzpro/api-contracts/modules/admin-process/requests'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { useCreateProcessStageMutation } from '../hooks/useCreateProcessStageMutation'
import { nextOrder } from '../lib/next-order'
import { ManagedProcessData } from './ManagedProcessData'
import { StageForm } from './StageForm'

const route = getRouteApi('/_authenticated/_staff/chambers/process/$generalChamberId_/add-stage')

export const NewStageSection = () => {
  const params = route.useParams()
  const navigate = useNavigate()
  const create = useCreateProcessStageMutation()

  return (
    <section className="app-layout-section max-w-3xl gap-6">
      <BackLink fallback={{ to: '/chambers/process/$generalChamberId', params }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['process.addStage']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <ManagedProcessData params={params}>
        {({ stages }) => (
          <StageForm
            defaultOrder={nextOrder(stages)}
            pending={create.isPending}
            save={async entry => {
              await create.mutateAsync({
                params,
                payload: Schema.decodeSync(NewProcessStagePayload)(entry),
              })
              await navigate({ to: '/chambers/process/$generalChamberId', params })
            }}
          />
        )}
      </ManagedProcessData>
    </section>
  )
}
