import type { WrittenRevision } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { Badge } from '@inzpro/ui/components/badge'
import { RichText } from '@inzpro/ui/components/rich-text'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { CircleCheck } from 'lucide-react'
import { cx } from 'tailwind-variants'
import { m } from '~admin/paraglide/messages.js'

import { ReferenceList } from './ReferenceList'
import { VerificationStatus } from './VerificationStatus'

type RevisionContentProps = {
  revision: WrittenRevision
  changed?: { body: boolean; answers: boolean; explanation: boolean; references: boolean }
}

export const RevisionContent: React.FC<RevisionContentProps> = ({ revision, changed }) => (
  <div className="flex min-w-0 flex-col gap-5 [overflow-wrap:anywhere]">
    <RevisionPart
      title={m['content.body']()}
      changed={changed?.body}
    >
      <p className="whitespace-pre-line">{revision.body}</p>
    </RevisionPart>
    <RevisionPart
      title={m['content.answers']()}
      changed={changed?.answers}
    >
      <ol className="flex flex-col gap-1">
        {revision.answers.map((answer, index) => (
          <li
            key={answer.id}
            className={cx(
              'flex items-start gap-3 rounded-xl px-3 py-2',
              answer.isCorrect && 'bg-success/10 font-medium',
            )}
          >
            <span className="text-muted-foreground w-4 shrink-0 text-center">{index + 1}.</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span>{answer.text}</span>
              {revision.answerCount > 0 && (
                <span className="text-muted-foreground text-xs font-normal">
                  {m['content.selected']({ count: answer.selectionCount })}
                </span>
              )}
            </span>
            {answer.isCorrect && (
              <CircleCheck
                role="img"
                aria-label={m['content.correctAnswer']()}
                className="text-success mt-0.5 size-4 shrink-0"
              />
            )}
          </li>
        ))}
      </ol>
    </RevisionPart>
    <RevisionPart
      title={m['content.explanation']()}
      changed={changed?.explanation}
    >
      <RichText
        content={revision.explanation.content}
        assets={revision.explanation.assets}
      />
    </RevisionPart>
    {(revision.references.length > 0 || changed?.references) && (
      <RevisionPart
        title={m['content.references']()}
        changed={changed?.references}
      >
        <ReferenceList references={revision.references} />
      </RevisionPart>
    )}
    {revision.verification && <VerificationStatus verification={revision.verification} />}
  </div>
)

type RevisionPartProps = {
  title: string
  changed: boolean | undefined
  children: React.ReactNode
}

const RevisionPart: React.FC<RevisionPartProps> = ({ title, changed, children }) => (
  <div className="flex min-w-0 flex-col gap-2">
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground text-xs font-medium">{title}</span>
      {changed && <Badge variant="outline">{m['content.changed']()}</Badge>}
    </div>
    {children}
  </div>
)

export const RevisionContentSkeleton = () => (
  <div className="flex min-w-0 flex-col gap-5">
    <div className="flex flex-col gap-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-6 w-full" />
    </div>
    <div className="flex flex-col gap-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
    <div className="flex flex-col gap-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-16 w-full" />
    </div>
  </div>
)
