import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralFavoriteQuestionsInfiniteQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { ItemGroup } from '@inzpro/ui/components/item'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { NoOralFavoriteQuestions } from './NoOralFavoriteQuestions'
import { OralFavoriteQuestionItem } from './OralFavoriteQuestionItem'

type OralFavoriteQuestionListProps = { categoryId?: OralQuestionCategoryId }

export const OralFavoriteQuestionList: React.FC<OralFavoriteQuestionListProps> = ({
  categoryId,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper>
      <SuspenseInfiniteQuery
        options={oralFavoriteQuestionsInfiniteQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: { categoryId },
        })}
        isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
        noDataFallback={<NoOralFavoriteQuestions isCategory={categoryId !== undefined} />}
      >
        {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
          <div className="flex flex-col gap-4">
            <ItemGroup render={<ul />}>
              {data.pages
                .flatMap(page => page.data)
                .map(question => (
                  <OralFavoriteQuestionItem
                    key={question.questionId}
                    question={question}
                  />
                ))}
            </ItemGroup>
            <InfiniteQueryFooter
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              isFetchNextPageError={isFetchNextPageError}
              fetchNextPage={fetchNextPage}
            />
          </div>
        )}
      </SuspenseInfiniteQuery>
    </SuspenseQueryWrapper>
  )
}
