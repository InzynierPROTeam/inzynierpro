import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { useNavigate } from '@tanstack/react-router'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { createQualificationScope } from '../actions'
import { NewEntryForm } from './NewEntryForm'

export const NewScopeSection = () => {
  const navigate = useNavigate()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/qualification-scopes' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['pathCatalogue.addScope']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <NewEntryForm
        create={createQualificationScope}
        onCreated={() => navigate({ to: '/qualification-scopes', replace: true })}
      />
    </section>
  )
}
