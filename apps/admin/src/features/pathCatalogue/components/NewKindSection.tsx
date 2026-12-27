import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { useNavigate } from '@tanstack/react-router'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { createQualificationKind } from '../actions'
import { NewEntryForm } from './NewEntryForm'

export const NewKindSection = () => {
  const navigate = useNavigate()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/qualification-kinds' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['pathCatalogue.addKind']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <NewEntryForm
        create={createQualificationKind}
        onCreated={() => navigate({ to: '/qualification-kinds', replace: true })}
      />
    </section>
  )
}
