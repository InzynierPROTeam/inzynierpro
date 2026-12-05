import { changedWrittenQuestionsInfiniteQueryOptions } from '@inzpro/queries/modules/material-updates/queries'
import { ItemGroup } from '@inzpro/ui/components/item'
import { Link } from '@tanstack/react-router'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { materialUpdateRouteApi } from '../utils'
import { ChangedQuestionItem } from './ChangedQuestionItem'

export const ChangedWrittenQuestionList = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { materialUpdateId } = materialUpdateRouteApi.useParams()

  return (
    <section
      aria-labelledby="changed-written-questions"
      className="flex flex-col gap-4"
    >
      <h2
        id="changed-written-questions"
        className="text-xl font-semibold"
      >
        Pytania pisemne
      </h2>
      <SuspenseQueryWrapper>
        <SuspenseInfiniteQuery
          options={changedWrittenQuestionsInfiniteQueryOptions(apiHttpClient, user.id, {
            params: { qualificationPathId: selectedPath.id, materialUpdateId },
            query: {},
          })}
          isDataEmpty={questions => questions.pages.every(page => page.data.length === 0)}
          noDataFallback={
            <p className="text-muted-foreground">Brak zmian w pytaniach pisemnych.</p>
          }
        >
          {({ data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage }) => (
            <div className="flex flex-col gap-6">
              <ItemGroup>
                {data.pages
                  .flatMap(page => page.data)
                  .map(question => (
                    <ChangedQuestionItem
                      key={question.questionId}
                      change={question.change}
                      source={question.document.title}
                      link={
                        question.isWithdrawn ? undefined : (
                          <Link
                            to="/nauka/pytanie/$questionId"
                            params={{ questionId: question.questionId }}
                          />
                        )
                      }
                    >
                      {question.body}
                    </ChangedQuestionItem>
                  ))}
              </ItemGroup>
              <InfiniteQueryFooter
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                fetchNextPage={() => void fetchNextPage()}
              />
            </div>
          )}
        </SuspenseInfiniteQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
