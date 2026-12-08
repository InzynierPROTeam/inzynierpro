import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { questionNotesInfiniteQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { ItemGroup } from '@inzpro/ui/components/item'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { CircleAlert } from 'lucide-react'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import { QuestionDocumentLabel } from '~platform/components/QuestionDocumentLabel'
import { QuestionListItemSkeleton } from '~platform/components/QuestionListItem'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { NoQuestionNotes } from './NoQuestionNotes'
import { QuestionNoteListItem } from './QuestionNoteListItem'
import { QuestionNoteListItemFooterSkeleton } from './QuestionNoteListItemFooter'

type QuestionNoteListProps = { documentId?: ReferenceDocumentId }

export const QuestionNoteList: React.FC<QuestionNoteListProps> = ({ documentId }) => (
  <ItemGroup render={<ul />}>
    <SuspenseQueryWrapper
      fallback={<QuestionNoteListSkeleton documentId={documentId} />}
      errorFallback={({ reset }) => <QuestionNoteListError reset={reset} />}
    >
      <QuestionNoteListContent documentId={documentId} />
    </SuspenseQueryWrapper>
  </ItemGroup>
)

const QuestionNoteListContent: React.FC<QuestionNoteListProps> = ({ documentId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseInfiniteQuery
      options={questionNotesInfiniteQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id },
        query: { documentId },
      })}
      isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
      noDataFallback={<NoQuestionNotes isCategory={documentId !== undefined} />}
    >
      {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
        <>
          {data.pages
            .flatMap(page => page.data)
            .map(question => (
              <QuestionNoteListItem
                key={question.questionId}
                question={question}
                description={
                  documentId === undefined && <QuestionDocumentLabel document={question.document} />
                }
              />
            ))}
          {(hasNextPage || isFetchingNextPage || isFetchNextPageError) && (
            <li className="flex flex-col">
              <InfiniteQueryFooter
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                fetchNextPage={fetchNextPage}
              />
            </li>
          )}
        </>
      )}
    </SuspenseInfiniteQuery>
  )
}

const QuestionNoteListSkeleton: React.FC<QuestionNoteListProps> = ({ documentId }) => {
  const description = documentId === undefined && (
    <TextSkeleton
      size="xs"
      className="max-w-xs"
    />
  )

  return (
    <>
      <QuestionListItemSkeleton
        description={description}
        footer={<QuestionNoteListItemFooterSkeleton />}
      />
      <QuestionListItemSkeleton
        description={description}
        footer={<QuestionNoteListItemFooterSkeleton />}
      />
      <QuestionListItemSkeleton
        description={description}
        footer={<QuestionNoteListItemFooterSkeleton />}
      />
    </>
  )
}

type QuestionNoteListErrorProps = { reset: () => void }

const QuestionNoteListError: React.FC<QuestionNoteListErrorProps> = ({ reset }) => (
  <li>
    <Empty role="alert">
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <CircleAlert />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Nie udało się wczytać notatek</EmptyTitle>
        <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={reset}>Spróbuj ponownie</Button>
      </EmptyContent>
    </Empty>
  </li>
)
