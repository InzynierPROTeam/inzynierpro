import { DistrictChamberPayload } from '@inzpro/api-contracts/modules/admin-chambers/requests'
import { districtChamberOwner } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { m } from '~admin/paraglide/messages.js'

import { useCheckDistrictChamberMutation } from '../hooks/useCheckDistrictChamberMutation'
import { useEditDistrictChamberMutation } from '../hooks/useEditDistrictChamberMutation'
import { chamberRouteApi } from '../utils'
import { ChamberForm } from './ChamberForm'
import { CheckedRecord } from './CheckedRecord'
import { DeleteChamber } from './DeleteChamber'
import { ManagedChambersData } from './ManagedChambersData'

export const ChamberSection = () => {
  const { chamberId } = chamberRouteApi.useParams()
  const mutation = useEditDistrictChamberMutation()
  const check = useCheckDistrictChamberMutation()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/chambers' }} />
      <ManagedChambersData>
        {chambers => {
          const chamber = chambers.districtChambers.find(({ id }) => id === chamberId)

          return chamber ? (
            <>
              <SectionHeader>
                <SectionHeaderContent>
                  <SectionHeaderTitle
                    className="wrap-anywhere"
                    render={<h1 />}
                  >
                    {chamber.name}
                  </SectionHeaderTitle>
                  <SectionHeaderDescription>{chamber.code}</SectionHeaderDescription>
                </SectionHeaderContent>
              </SectionHeader>
              <Button
                variant="outline"
                className="self-start"
                render={
                  <Link
                    to="/chambers/contacts/$ownerKind/$ownerId"
                    params={{ ownerKind: districtChamberOwner, ownerId: chamber.id }}
                  />
                }
              >
                {m['contacts.title']()}
              </Button>
              <CheckedRecord
                name={chamber.name}
                checkedAt={chamber.checkedAt}
                pending={check.isPending}
                check={() => check.mutateAsync({ params: { districtChamberId: chamber.id } })}
              />
              <ChamberForm
                key={chamber.id}
                entry={{
                  code: chamber.code,
                  name: chamber.name,
                  shortName: chamber.shortName,
                  sortOrder: chamber.sortOrder,
                  published: chamber.published,
                  sourceUrl: chamber.sourceUrl,
                }}
                pending={mutation.isPending}
                save={({ name, shortName, sortOrder, published, sourceUrl }) =>
                  mutation.mutateAsync({
                    params: { districtChamberId: chamber.id },
                    payload: Schema.decodeSync(DistrictChamberPayload)({
                      name,
                      shortName,
                      sortOrder,
                      published,
                      sourceUrl,
                    }),
                  })
                }
              />
              <DeleteChamber chamber={chamber} />
            </>
          ) : (
            <EmptyMessage title={m['chambers.notFound']()} />
          )
        }}
      </ManagedChambersData>
    </section>
  )
}
