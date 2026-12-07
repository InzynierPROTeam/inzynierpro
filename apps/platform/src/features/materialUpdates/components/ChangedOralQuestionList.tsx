import { changedOralQuestionsInfiniteQueryOptions } from '@inzpro/queries/modules/material-updates/queries'
import { ItemGroup } from '@inzpro/ui/components/item'
import { RichText } from '@inzpro/ui/components/rich-text'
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

export const ChangedOralQuestionList = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { materialUpdateId } = materialUpdateRouteApi.useParams()

  return (
    <section
      aria-labelledby="changed-oral-questions"
      className="flex flex-col gap-4"
    >
      <h2
        id="changed-oral-questions"
        className="text-xl font-semibold"
      >
        Pytania ustne
      </h2>
      <ItemGroup>
        <SuspenseQueryWrapper>
          <SuspenseInfiniteQuery
            options={changedOralQuestionsInfiniteQueryOptions(apiHttpClient, user.id, {
              params: { qualificationPathId: selectedPath.id, materialUpdateId },
              query: {},
            })}
            isDataEmpty={questions => questions.pages.every(page => page.data.length === 0)}
            noDataFallback={
              <p className="text-muted-foreground">Brak zmian w pytaniach ustnych.</p>
            }
          >
            {({ data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage }) => (
              <>
                {data.pages
                  .flatMap(page => page.data)
                  .map(question => (
                    <ChangedQuestionItem
                      key={question.questionId}
                      change={question.change}
                      source={question.category.name}
                      link={
                        question.isWithdrawn ? undefined : (
                          <Link
                            to="/ustny/pytanie/$questionId"
                            params={{ questionId: question.questionId }}
                          />
                        )
                      }
                    >
                      <RichText
                        content={question.body.content}
                        assets={question.body.assets}
                      />
                    </ChangedQuestionItem>
                  ))}
                <InfiniteQueryFooter
                  hasNextPage={hasNextPage}
                  isFetchingNextPage={isFetchingNextPage}
                  isFetchNextPageError={isFetchNextPageError}
                  fetchNextPage={() => void fetchNextPage()}
                />
              </>
            )}
          </SuspenseInfiniteQuery>
        </SuspenseQueryWrapper>
      </ItemGroup>
    </section>
  )
}
