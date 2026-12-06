import { Card, CardContent, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '@inzpro/ui/components/item'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { formatDate, formatRelativeDate, getDaysUntil } from '@inzpro/utils/date'
import { BackLink } from '~platform/components/BackLink'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { examDatesOf } from '../utils'
import { NextStepTile } from './NextStepTile'

export const ExamSessionSection = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-8">
      <div className="flex flex-col gap-3">
        <BackLink fallback={{ to: '/start' }} />
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle render={<h1 />}>{selectedPath.goal.sessionName}</SectionHeaderTitle>
            <SectionHeaderDescription>
              Twoja sesja egzaminacyjna i kolejny krok w drodze do uprawnień.
            </SectionHeaderDescription>
          </SectionHeaderContent>
        </SectionHeader>
      </div>
      <Card
        role="region"
        aria-label="Terminy egzaminów"
      >
        <CardHeader>
          <CardTitle>
            <h2>Terminy egzaminów</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ItemGroup render={<ul />}>
            {examDatesOf(selectedPath).map(({ label, date, confirmed }) => (
              <Item
                key={label}
                render={<li />}
                variant="background-soft"
              >
                <ItemContent className="gap-1">
                  <ItemDescription>{label}</ItemDescription>
                  <ItemTitle className="text-base font-semibold">
                    {!confirmed && '~'}
                    {formatDate(date)}
                  </ItemTitle>
                </ItemContent>
                <ItemDescription>
                  {getDaysUntil(date) < 0 ? 'Za Tobą' : formatRelativeDate(date)}
                </ItemDescription>
              </Item>
            ))}
          </ItemGroup>
        </CardContent>
      </Card>
      <NextStepTile />
    </section>
  )
}
