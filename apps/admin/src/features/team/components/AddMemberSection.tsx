import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { teamRouteApi } from '../utils'
import { AddMemberForm } from './AddMemberForm'

export const AddMemberSection = () => {
  const navigate = teamRouteApi.useNavigate()

  const showTeam = () => void navigate({ to: '/team' })

  return (
    <section className="app-layout-section gap-4">
      <BackLink fallback={{ to: '/team' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['team.add']()}</SectionHeaderTitle>
          <SectionHeaderDescription>{m['team.addDescription']()}</SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
      <div className="w-full max-w-md">
        <AddMemberForm onAdded={showTeam} />
      </div>
    </section>
  )
}
