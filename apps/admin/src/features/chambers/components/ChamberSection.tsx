import { districtChamberOwner } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { BackLink } from '~admin/components/BackLink'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { m } from '~admin/paraglide/messages.js'

import { useEditDistrictChamberMutation } from '../hooks/useEditDistrictChamberMutation'
import { chamberRouteApi } from '../utils'
import { ChamberForm } from './ChamberForm'
import { DeleteChamber } from './DeleteChamber'
import { ManagedChambersData } from './ManagedChambersData'

export const ChamberSection = () => {
  const { chamberId } = chamberRouteApi.useParams()
  const mutation = useEditDistrictChamberMutation()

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
              <ChamberForm
                key={chamber.id}
                entry={{
                  code: chamber.code,
                  name: chamber.name,
                  shortName: chamber.shortName,
                  sortOrder: chamber.sortOrder,
                  published: chamber.published,
                }}
                pending={mutation.isPending}
                save={({ name, shortName, sortOrder, published }) =>
                  mutation.mutateAsync({
                    params: { districtChamberId: chamber.id },
                    payload: { name, shortName, sortOrder, published },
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
