import type { DistrictChambersResponse } from '@inzpro/api-contracts/modules/exam-calendar/responses'
import type { SetDistrictChamberPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { districtChambersQueryOptions } from '@inzpro/queries/modules/exam-calendar/queries'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { apiHttpClient } from '~platform/lib/api-client'

const districtChambersLimit = PageLimit.make(100)

const noChamberLabel = 'Nie wybrano izby'

const noChamberValue = ''

const chamberOptions = (data: typeof DistrictChambersResponse.Type) => [
  { value: noChamberValue, label: noChamberLabel },
  ...data.data.map(chamber => ({ value: chamber.id, label: chamber.name })),
]

type DistrictChamberValue = typeof SetDistrictChamberPayload.Encoded.districtChamberId

type DistrictChamberSelectProps = {
  id: string
  path: UserQualificationPath
  value: DistrictChamberValue
  onValueChange: (value: DistrictChamberValue) => void
  disabled: boolean
}

export const DistrictChamberSelect: React.FC<DistrictChamberSelectProps> = ({
  id,
  path,
  value,
  onValueChange,
  disabled,
}) => (
  <SuspenseQueryWrapper fallback={<DistrictChamberSelectSkeleton />}>
    <SuspenseQuery
      options={{
        ...districtChambersQueryOptions(apiHttpClient, {
          query: { generalChamberId: path.generalChamberId, limit: districtChambersLimit },
        }),
        select: chamberOptions,
      }}
      isDataEmpty={() => false}
    >
      {items => (
        <Select
          items={items}
          value={value ?? noChamberValue}
          onValueChange={selected => onValueChange(selected === noChamberValue ? null : selected)}
          disabled={disabled}
        >
          <SelectTrigger
            id={id}
            className="w-full"
          >
            <SelectValue>
              {({ value: selected }) =>
                items.find(item => item.value === selected)?.label ??
                path.districtChamber?.name ??
                noChamberLabel
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {items.map(item => (
              <SelectItem
                key={item.value}
                value={item.value}
              >
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </SuspenseQuery>
  </SuspenseQueryWrapper>
)

const DistrictChamberSelectSkeleton = () => (
  <Skeleton
    aria-hidden
    className="h-9 w-full rounded-3xl"
  />
)
