import { NewQualificationScopePayload } from '@inzpro/api-contracts/modules/path-catalogue/requests'
import { qualificationScopeCodes } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { createQualificationScope } from '../actions'
import { FreeCodes } from './FreeCodes'
import { ManagedCatalogue } from './ManagedCatalogue'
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
      <ManagedCatalogue>
        {catalogue => (
          <FreeCodes
            codes={qualificationScopeCodes}
            taken={catalogue.scopes}
          >
            {codes => (
              <NewEntryForm
                codes={codes}
                create={entry =>
                  createQualificationScope({
                    payload: Schema.decodeUnknownSync(NewQualificationScopePayload)(entry),
                  })
                }
                onCreated={() => navigate({ to: '/qualification-scopes', replace: true })}
              />
            )}
          </FreeCodes>
        )}
      </ManagedCatalogue>
    </section>
  )
}
