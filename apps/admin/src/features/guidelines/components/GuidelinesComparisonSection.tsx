import type { GuidelinesVersionsResponse } from '@inzpro/api-contracts/modules/editorial-guidelines/responses'
import type { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import {
  guidelinesVersionQueryOptions,
  guidelinesVersionsQueryOptions,
} from '@inzpro/queries/modules/editorial-guidelines/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { constFalse } from 'effect/Function'
import { SelectField } from '~admin/components/SelectField'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { SideBySide } from '~admin/features/content/components/SideBySide'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { comparableVersionsRequest, guidelinesRouteApi } from '../utils'
import { GuidelinesVersionView } from './GuidelinesVersionView'

const hasNothingToCompare = ({ meta }: GuidelinesVersionsResponse) => meta.total < 2

export const GuidelinesComparisonSection = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-4 empty:hidden">
      <SuspenseQueryWrapper fallback={<Skeleton className="h-20 w-full rounded-2xl" />}>
        <SuspenseQuery
          options={guidelinesVersionsQueryOptions(
            apiHttpClient,
            session.user.id,
            comparableVersionsRequest(),
          )}
          isDataEmpty={hasNothingToCompare}
          noDataFallback={null}
        >
          {versions => <Comparison versions={versions} />}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}

type ComparisonProps = {
  versions: GuidelinesVersionsResponse
}

const Comparison: React.FC<ComparisonProps> = ({ versions }) => {
  const { left, right } = guidelinesRouteApi.useSearch()
  const navigate = guidelinesRouteApi.useNavigate()

  const items = versions.data.map(({ number }) => ({
    value: String(number),
    label: m['guidelines.version']({ number }),
  }))

  const choose = (side: 'left' | 'right') => (value: string) =>
    void navigate({
      search: previous => ({
        ...previous,
        [side]: versions.data.find(({ number }) => String(number) === value)?.number,
      }),
      replace: true,
      resetScroll: false,
    })

  return (
    <>
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle>{m['guidelines.compare']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <div className="flex min-w-0 flex-col gap-3 md:flex-row">
        <SelectField
          className="min-w-0 md:flex-1"
          label={m['guidelines.compareFirst']()}
          value={left && String(left)}
          items={items}
          onChange={choose('left')}
        />
        <SelectField
          className="min-w-0 md:flex-1"
          label={m['guidelines.compareSecond']()}
          value={right && String(right)}
          items={items}
          onChange={choose('right')}
        />
      </div>
      {left !== undefined && right !== undefined && (
        <SideBySide
          first={<ComparedVersion number={left} />}
          second={<ComparedVersion number={right} />}
        />
      )}
    </>
  )
}

type ComparedVersionProps = {
  number: GuidelinesVersionNumber
}

const ComparedVersion: React.FC<ComparedVersionProps> = ({ number }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
      <SuspenseQuery
        options={guidelinesVersionQueryOptions(apiHttpClient, session.user.id, {
          params: { number },
        })}
        isDataEmpty={constFalse}
      >
        {version => <GuidelinesVersionView version={version} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
