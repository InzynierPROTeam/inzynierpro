import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralQuestionNotesInfiniteQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { ItemGroup } from '@inzpro/ui/components/item'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { NoQuestionNotes } from '~platform/features/questionNotes/components/NoQuestionNotes'
import { apiHttpClient } from '~platform/lib/api-client'

import { OralQuestionNoteListItem } from './OralQuestionNoteListItem'

type OralQuestionNoteListProps = { categoryId?: OralQuestionCategoryId }

export const OralQuestionNoteList: React.FC<OralQuestionNoteListProps> = ({ categoryId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper>
      <SuspenseInfiniteQuery
        options={oralQuestionNotesInfiniteQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: { categoryId },
        })}
        isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
        noDataFallback={<NoQuestionNotes isCategory={categoryId !== undefined} />}
      >
        {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
          <div className="flex flex-col gap-4">
            <ItemGroup render={<ul />}>
              {data.pages
                .flatMap(page => page.data)
                .map(question => (
                  <OralQuestionNoteListItem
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
