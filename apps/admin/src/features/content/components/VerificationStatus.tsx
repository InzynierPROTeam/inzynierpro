import type { DraftReview } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { RevisionVerification } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { mcpVerification } from '@inzpro/domain/modules/learning-content/question-draft'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { authorName } from '../utils/labels'

type VerificationStatusProps = {
  verification: RevisionVerification | null
  review: DraftReview | null
}

export const VerificationStatus: React.FC<VerificationStatusProps> = ({ verification, review }) => (
  <div className="flex min-w-0 flex-col gap-1 text-sm [overflow-wrap:anywhere]">
    {review && (
      <span className="text-muted-foreground">
        {review.origin === mcpVerification
          ? m['content.mcpReview']({ client: review.clientId ?? '' })
          : m['content.adminReview']()}
      </span>
    )}
    {review?.reasons.length ? (
      <div className="text-destructive">
        <strong>{m['content.reviewFailed']()}</strong>
        <ul className="list-inside list-disc">
          {review.reasons.map(reason => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      </div>
    ) : null}
    {review?.quotes.map(quote => (
      <figure key={quote.position}>
        <figcaption className="text-muted-foreground">
          {m['content.reviewQuote']({ address: quote.address })}
        </figcaption>
        <blockquote className="border-l-2 pl-3">{quote.quote}</blockquote>
      </figure>
    ))}
    {review?.noChecksReason && <span>{review.noChecksReason}</span>}
    {verification ? (
      <div className="flex min-w-0 flex-col gap-1 text-sm [overflow-wrap:anywhere]">
        <span className="text-success font-medium">
          {m['content.verifiedBy']({
            date: formatTime(verification.verifiedAt),
            name: authorName(verification.verifierName),
          })}
        </span>
        {verification.expertReasoning && (
          <span className="text-muted-foreground">
            {m['content.expertVerification']({ reasoning: verification.expertReasoning })}
          </span>
        )}
      </div>
    ) : (
      <span className="text-muted-foreground text-sm">{m['content.notVerified']()}</span>
    )}
  </div>
)
