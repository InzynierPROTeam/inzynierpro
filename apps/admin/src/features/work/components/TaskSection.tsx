import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { createTaskRoute } from '../utils'
import { CreateTaskForm } from './CreateTaskForm'

export const TaskSection = () => {
  const navigate = createTaskRoute.useNavigate()
  const openTask = (id: WorkItemId) => void navigate({ to: '/work/$id', params: { id } })

  return (
    <section className="app-layout-section gap-5">
      <BackLink fallback={{ to: '/work' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['work.add']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <CreateTaskForm onCreated={openTask} />
    </section>
  )
}
