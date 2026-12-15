import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { newEditionRouteApi } from '../utils'
import { NewEditionForm } from './NewEditionForm'

export const NewEditionSection = () => (
  <section className="app-layout-section gap-6">
    <BackLink fallback={{ to: '/sources/$documentId', params: newEditionRouteApi.useParams() }} />
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['sources.addEdition']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <NewEditionForm />
  </section>
)
