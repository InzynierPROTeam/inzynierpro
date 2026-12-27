import { NewQualificationKindPayload } from '@inzpro/api-contracts/modules/path-catalogue/requests'
import { qualificationKindCodes } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { createQualificationKind } from '../actions'
import { FreeCodes } from './FreeCodes'
import { ManagedCatalogue } from './ManagedCatalogue'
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
      <ManagedCatalogue>
        {catalogue => (
          <FreeCodes
            codes={qualificationKindCodes}
            taken={catalogue.kinds}
          >
            {codes => (
              <NewEntryForm
                codes={codes}
                create={entry =>
                  createQualificationKind({
                    payload: Schema.decodeUnknownSync(NewQualificationKindPayload)(entry),
                  })
                }
                onCreated={() => navigate({ to: '/qualification-kinds', replace: true })}
              />
            )}
          </FreeCodes>
        )}
      </ManagedCatalogue>
    </section>
  )
}
