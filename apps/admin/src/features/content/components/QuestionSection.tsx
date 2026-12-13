import { CatalogueQuestionNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { getWrittenQuestionQueryOptions } from '@inzpro/queries/modules/content-catalogue/queries'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import {
  DefaultErrorFallback,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { questionRouteApi } from '../utils/routes'
import { QuestionMissing, QuestionProfile, QuestionProfileSkeleton } from './QuestionProfile'

export const QuestionSection = () => (
  <section className="app-layout-section gap-5">
    <BackLink fallback={{ to: '/content/written-questions' }} />
    <SuspenseQueryWrapper
      fallback={<QuestionProfileSkeleton />}
      errorFallback={props =>
        Schema.is(CatalogueQuestionNotFound)(props.error) ? (
          <QuestionMissing />
        ) : (
          <DefaultErrorFallback {...props} />
        )
      }
    >
      <QuestionContent />
    </SuspenseQueryWrapper>
  </section>
)

const QuestionContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = questionRouteApi.useParams()

  return (
    <SuspenseQuery
      options={getWrittenQuestionQueryOptions(apiHttpClient, session.user.id, { params })}
      isDataEmpty={() => false}
    >
      {question => <QuestionProfile question={question} />}
    </SuspenseQuery>
  )
}
