import { ExamSessionPayload } from '@inzpro/api-contracts/modules/admin-chambers/requests'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { CheckedRecord } from '~admin/features/chambers/components/CheckedRecord'
import { ManagedChambersData } from '~admin/features/chambers/components/ManagedChambersData'
import { m } from '~admin/paraglide/messages.js'

import { useCheckExamSessionMutation } from '../hooks/useCheckExamSessionMutation'
import { useEditExamSessionMutation } from '../hooks/useEditExamSessionMutation'
import { examSessionRouteApi } from '../utils'
import { DeleteExamSession } from './DeleteExamSession'
import { ExamSessionForm } from './ExamSessionForm'

export const ExamSessionSection = () => {
  const { sessionId } = examSessionRouteApi.useParams()
  const mutation = useEditExamSessionMutation()
  const check = useCheckExamSessionMutation()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/exam-sessions' }} />
      <ManagedChambersData>
        {chambers => {
          const session = chambers.sessions.find(({ id }) => id === sessionId)

          return session ? (
            <>
              <SectionHeader>
                <SectionHeaderContent>
                  <SectionHeaderTitle
                    className="wrap-anywhere"
                    render={<h1 />}
                  >
                    {session.name}
                  </SectionHeaderTitle>
                  <SectionHeaderDescription>
                    {m['examSessions.notifyHint']()}
                  </SectionHeaderDescription>
                </SectionHeaderContent>
              </SectionHeader>
              <CheckedRecord
                name={session.name}
                checkedAt={session.checkedAt}
                pending={check.isPending}
                check={() => check.mutateAsync({ params: { sessionId: session.id } })}
              />
              <ExamSessionForm
                key={session.id}
                entry={session}
                pending={mutation.isPending}
                save={async entry =>
                  mutation.mutateAsync({
                    params: { sessionId: session.id },
                    payload: Schema.decodeSync(ExamSessionPayload)({
                      name: entry.name,
                      writtenAt: entry.writtenAt,
                      isConfirmed: entry.isConfirmed,
                      oralPlanningAt: entry.oralPlanningAt,
                      selectionClosesAt: entry.selectionClosesAt,
                      published: entry.published,
                      sourceUrl: entry.sourceUrl,
                    }),
                  })
                }
              />
              <DeleteExamSession session={session} />
            </>
          ) : (
            <EmptyMessage title={m['examSessions.notFound']()} />
          )
        }}
      </ManagedChambersData>
    </section>
  )
}
