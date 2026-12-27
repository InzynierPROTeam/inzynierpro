import type { PathCatalogue } from '@inzpro/api-contracts/modules/path-catalogue/responses'
import { joinWithDivider } from '@inzpro/utils/string'
import { m } from '~admin/paraglide/messages.js'

import { editQualificationKind, editQualificationScope, editSpecialization } from '../actions'
import { CatalogueCard } from './CatalogueCard'
import { CatalogueEntryForm } from './CatalogueEntryForm'

type CatalogueEntriesProps = { catalogue: PathCatalogue }

export const CatalogueEntries = ({ catalogue }: CatalogueEntriesProps) => (
  <div className="grid min-w-0 items-start gap-6 xl:grid-cols-3">
    <CatalogueCard title={m['pathCatalogue.specializations']()}>
      {catalogue.specializations.map(({ id, code, name, description, generalChamberId }) => (
        <CatalogueEntryForm
          key={id}
          code={joinWithDivider([
            code,
            catalogue.chambers.find(chamber => chamber.id === generalChamberId)?.shortName,
          ])}
          name={name}
          description={description}
          save={entry => editSpecialization({ params: { specializationId: id }, payload: entry })}
        />
      ))}
    </CatalogueCard>
    <CatalogueCard title={m['pathCatalogue.kinds']()}>
      {catalogue.kinds.map(({ id, code, name }) => (
        <CatalogueEntryForm
          key={id}
          code={code}
          name={name}
          save={entry =>
            editQualificationKind({ params: { kindId: id }, payload: { name: entry.name } })
          }
        />
      ))}
    </CatalogueCard>
    <CatalogueCard title={m['pathCatalogue.scopes']()}>
      {catalogue.scopes.map(({ id, code, name }) => (
        <CatalogueEntryForm
          key={id}
          code={code}
          name={name}
          save={entry =>
            editQualificationScope({ params: { scopeId: id }, payload: { name: entry.name } })
          }
        />
      ))}
    </CatalogueCard>
  </div>
)
