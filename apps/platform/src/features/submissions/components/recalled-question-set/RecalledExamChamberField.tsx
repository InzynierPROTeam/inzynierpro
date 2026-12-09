import type { DistrictChamber } from '@inzpro/api-contracts/modules/exam-calendar/responses'
import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import { maximumPageLimit, PageLimit } from '@inzpro/domain/common/pagination'
import { districtChambersQueryOptions } from '@inzpro/queries/modules/exam-calendar/queries'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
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

import type { RecalledQuestionSetFormApi } from '../../hooks/useRecalledQuestionSetForm'

type RecalledExamChamberFieldProps = {
  form: RecalledQuestionSetFormApi
  generalChamberId: UserQualificationPath['generalChamberId']
  disabled: boolean
}

export const RecalledExamChamberField: React.FC<RecalledExamChamberFieldProps> = ({
  form,
  generalChamberId,
  disabled,
}) => (
  <Field>
    <FieldLabel htmlFor="recalled-set-chamber">Izba okręgowa</FieldLabel>
    <SuspenseQueryWrapper
      fallback={<RecalledExamChamberSelectSkeleton />}
      errorFallback={() => <RecalledExamChamberSelectError />}
    >
      <SuspenseQuery
        options={districtChambersQueryOptions(apiHttpClient, {
          query: { generalChamberId, limit: PageLimit.make(maximumPageLimit) },
        })}
        isDataEmpty={() => false}
      >
        {chambers => (
          <RecalledExamChamberSelect
            form={form}
            chambers={chambers.data}
            disabled={disabled}
          />
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  </Field>
)

const RecalledExamChamberSelectSkeleton = () => <Skeleton className="h-9 rounded-3xl" />

const RecalledExamChamberSelectError = () => <FieldError>Nie udało się wczytać izb.</FieldError>

const noChamberValue = ''

type RecalledExamChamberSelectProps = {
  form: RecalledQuestionSetFormApi
  chambers: ReadonlyArray<DistrictChamber>
  disabled: boolean
}

const RecalledExamChamberSelect: React.FC<RecalledExamChamberSelectProps> = ({
  form,
  chambers,
  disabled,
}) => {
  const items = [
    { value: noChamberValue, label: 'Nie wybrano izby' },
    ...chambers.map(chamber => ({ value: chamber.id, label: chamber.name })),
  ]

  return (
    <form.Field name="districtChamberId">
      {field => (
        <Select
          items={items}
          value={field.state.value ?? noChamberValue}
          onValueChange={value => field.handleChange(value === noChamberValue ? null : value)}
          disabled={disabled}
        >
          <SelectTrigger
            id="recalled-set-chamber"
            className="w-full"
          >
            <SelectValue />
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
    </form.Field>
  )
}
